import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { FieldValue } from 'firebase-admin/firestore';
import { db, storage } from '../../shared/firebaseAdmin';
import { SERVER_MODELS } from '../../config/models';
import type { ServerNoteTemplateConfig } from '../../config/templates';
import { logInfo, logWarn } from '../../shared/logging/safeLogger';

export interface BackgroundResult {
  buffer: Buffer;
  source: 'cache' | 'gemini' | 'fallback';
}

const memoryCache = new Map<string, Buffer>();

async function loadFallbackBuffer(template: ServerNoteTemplateConfig): Promise<Buffer> {
  const assetPath = path.resolve(__dirname, '../../../assets', template.fallbackAssetFile);
  return readFile(assetPath);
}

async function fetchFromStorageCache(cacheKey: string): Promise<Buffer | null> {
  const memHit = memoryCache.get(cacheKey);
  if (memHit) return memHit;

  const metaRef = db.collection('noteBackgrounds').doc(cacheKey);
  const metaSnap = await metaRef.get();
  if (!metaSnap.exists) return null;

  const storagePath = String(metaSnap.data()?.storagePath ?? '');
  if (!storagePath) return null;

  const bucket = storage.bucket();
  const file = bucket.file(storagePath);
  const [exists] = await file.exists();
  if (!exists) return null;

  const [downloaded] = await file.download();
  memoryCache.set(cacheKey, downloaded);
  return downloaded;
}

async function saveToStorageCache(cacheKey: string, buffer: Buffer): Promise<void> {
  const storagePath = `backgrounds/${cacheKey}.png`;
  const bucket = storage.bucket();
  const file = bucket.file(storagePath);
  await file.save(buffer, {
    contentType: 'image/png',
    resumable: false,
    metadata: {
      cacheControl: 'public, max-age=31536000, immutable',
    },
  });

  await db.collection('noteBackgrounds').doc(cacheKey).set({
    storagePath,
    cacheKey,
    model: SERVER_MODELS.imageGenerationModel,
    version: SERVER_MODELS.backgroundCacheVersion,
    createdAt: FieldValue.serverTimestamp(),
  });

  memoryCache.set(cacheKey, buffer);
}

/**
 * Retrieves or generates a blank paper-on-polished-wood background image.
 * Never places message text in the image generation prompt.
 * Falls back cleanly to the approved bundled asset if Gemini image generation fails
 * or `GEMINI_API_KEY` is not configured.
 */
export async function getOrCreateNoteBackground(
  template: ServerNoteTemplateConfig,
  geminiApiKey?: string | null,
): Promise<BackgroundResult> {
  const cacheKey = template.backgroundCacheKey;

  try {
    const cached = await fetchFromStorageCache(cacheKey);
    if (cached) {
      return { buffer: cached, source: 'cache' };
    }
  } catch (error) {
    logWarn('background.cache_lookup_failed', {
      cacheKey,
      reason: error instanceof Error ? error.message : String(error),
    });
  }

  const resolvedApiKey = geminiApiKey?.trim() || process.env.GEMINI_API_KEY?.trim() || '';
  if (resolvedApiKey) {
    try {
      const { GoogleGenAI } = await import('@google/genai');
      const ai = new GoogleGenAI({ apiKey: resolvedApiKey });
      const response = await ai.models.generateImages({
        model: SERVER_MODELS.imageGenerationModel,
        prompt: template.backgroundPrompt,
        config: {
          numberOfImages: 1,
          aspectRatio: '1:1',
          outputMimeType: 'image/png',
        },
      });

      const base64Bytes = response.generatedImages?.[0]?.image?.imageBytes;
      if (base64Bytes) {
        const buffer = Buffer.from(base64Bytes, 'base64');
        await saveToStorageCache(cacheKey, buffer).catch((err) => {
          logWarn('background.cache_save_failed', {
            cacheKey,
            reason: err instanceof Error ? err.message : String(err),
          });
        });
        logInfo('background.gemini_generated', { cacheKey });
        return { buffer, source: 'gemini' };
      }
    } catch (error) {
      logWarn('background.gemini_fallback', {
        cacheKey,
        reason: error instanceof Error ? error.message : String(error),
      });
    }
  }

  const fallbackBuffer = await loadFallbackBuffer(template);
  return { buffer: fallbackBuffer, source: 'fallback' };
}
