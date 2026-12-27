import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { SERVER_LIMITS } from '../../config/constants';
import { db, storage } from '../../shared/firebaseAdmin';
import { logInfo } from '../../shared/logging/safeLogger';
import { deriveGenerationId, sanitizeMultiLine, sanitizeSingleLine } from '../../shared/utils/ids';
import { enforceRateLimit } from '../../shared/utils/rateLimit';
import { commitTokensForGeneration } from '../wallet/commitTokens';
import { noteImageSchema, type NoteImageInput } from './schemas/noteImageSchema';

const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024;

function matchesSavedPayload(
  existing: Record<string, unknown>,
  payload: NoteImageInput,
  clean: {
    recipientName: string | null;
    salutation: string | null;
    messageText: string;
    closing: string | null;
    signOff: string | null;
  },
): boolean {
  return (
    existing.requestId === payload.requestId &&
    existing.themeId === payload.themeId &&
    existing.recipientName === clean.recipientName &&
    existing.salutation === clean.salutation &&
    existing.messageText === clean.messageText &&
    existing.closing === clean.closing &&
    existing.signOff === clean.signOff &&
    existing.templateId === payload.templateId &&
    existing.fontStyleId === payload.fontStyleId &&
    existing.imageFormat === payload.imageFormat
  );
}

export const saveNoteImage = onCall({ cors: true }, async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Please sign in to save your note.');
  }

  const parsed = noteImageSchema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError(
      'invalid-argument',
      parsed.error.issues[0]?.message ?? 'Invalid note image request.',
    );
  }

  const uid = request.auth.uid;
  const payload = parsed.data;
  await enforceRateLimit(uid, 'saveNoteImage', SERVER_LIMITS.maxGenerationsPerMinute, 60);

  const clean = {
    recipientName: sanitizeSingleLine(
      payload.recipientName,
      SERVER_LIMITS.recipientNameMaxLength,
    ),
    salutation: sanitizeSingleLine(payload.salutation, SERVER_LIMITS.salutationMaxLength),
    messageText: sanitizeMultiLine(payload.messageText, SERVER_LIMITS.messageMaxLength),
    closing: sanitizeSingleLine(payload.closing, SERVER_LIMITS.closingMaxLength),
    signOff: sanitizeSingleLine(payload.signOff, SERVER_LIMITS.signOffMaxLength),
  };
  if (!clean.messageText) {
    throw new HttpsError('invalid-argument', 'Message text cannot be empty.');
  }

  const generationId = deriveGenerationId(uid, payload.requestId);
  const generationRef = db.collection('users').doc(uid).collection('generations').doc(generationId);
  const generationSnapshot = await generationRef.get();
  const generation = generationSnapshot.data();
  if (!generationSnapshot.exists || !generation) {
    throw new HttpsError(
      'failed-precondition',
      'Reserve the note image before uploading it.',
    );
  }
  if (!matchesSavedPayload(generation, payload, clean)) {
    throw new HttpsError(
      'failed-precondition',
      'This note request ID was already used with different content.',
    );
  }

  const extension = payload.imageFormat === 'jpeg' ? 'jpeg' : 'png';
  const storagePath = `users/${uid}/notes/${generationId}/note.${extension}`;
  if (
    generation.storagePath !== storagePath ||
    generation.status !== 'reserved'
  ) {
    if (generation.status === 'completed' && typeof generation.imageUrl === 'string') {
      return {
        generationId,
        status: 'completed',
        imageUrl: generation.imageUrl,
        width: typeof generation.imageWidth === 'number' ? generation.imageWidth : payload.width,
        height: typeof generation.imageHeight === 'number' ? generation.imageHeight : payload.height,
        imageFormat: generation.imageFormat === 'jpeg' ? 'jpeg' : 'png',
        tokenCost: SERVER_LIMITS.noteImageTokenCost,
        tokenBalanceAfter: Number((await db.collection('users').doc(uid).get()).data()?.tokenBalance ?? 0),
        replayed: true,
      };
    }
    throw new HttpsError('failed-precondition', 'This note reservation is no longer active.');
  }

  const bucket = storage.bucket();
  const file = bucket.file(storagePath);
  const [exists] = await file.exists();
  if (!exists) {
    throw new HttpsError('failed-precondition', 'The exported note image was not uploaded.');
  }

  const [metadata] = await file.getMetadata();
  const expectedContentType = payload.imageFormat === 'jpeg' ? 'image/jpeg' : 'image/png';
  const imageSize = Number(metadata.size);
  const downloadToken = metadata.metadata?.firebaseStorageDownloadTokens;
  if (
    metadata.contentType !== expectedContentType ||
    !Number.isFinite(imageSize) ||
    imageSize <= 0 ||
    imageSize > MAX_IMAGE_SIZE_BYTES ||
    typeof downloadToken !== 'string' ||
    metadata.metadata?.requestId !== payload.requestId ||
    metadata.metadata?.generationId !== generationId
  ) {
    throw new HttpsError('invalid-argument', 'The uploaded note image is invalid.');
  }

  const imageUrl = `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodeURIComponent(storagePath)}?alt=media&token=${encodeURIComponent(downloadToken)}`;
  const tokenBalanceAfter = await commitTokensForGeneration({
    uid,
    generationId,
    tokenCost: SERVER_LIMITS.noteImageTokenCost,
    storagePath,
    imageUrl,
    width: payload.width,
    height: payload.height,
    imageFormat: payload.imageFormat,
  });

  logInfo('note.image_saved', { uid, generationId, imageFormat: payload.imageFormat });
  return {
    generationId,
    status: 'completed',
    imageUrl,
    width: payload.width,
    height: payload.height,
    imageFormat: payload.imageFormat,
    tokenCost: SERVER_LIMITS.noteImageTokenCost,
    tokenBalanceAfter,
  };
});
