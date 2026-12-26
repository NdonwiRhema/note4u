import { randomUUID } from 'node:crypto';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { db, storage } from '../../shared/firebaseAdmin';
import { SERVER_LIMITS } from '../../config/constants';
import { SERVER_NOTE_TEMPLATES } from '../../config/templates';
import { deriveGenerationId, sanitizeMultiLine, sanitizeSingleLine, shouldEnforceAppCheck, } from '../../shared/utils/ids';
import { enforceRateLimit } from '../../shared/utils/rateLimit';
import { logError, logInfo } from '../../shared/logging/safeLogger';
import { reserveTokensForGeneration } from '../wallet/reserveTokens';
import { commitTokensForGeneration } from '../wallet/commitTokens';
import { refundTokensForGeneration } from '../wallet/refundTokens';
import { generateNoteImageSchema } from './schemas/generateNoteImageSchema';
import { getOrCreateNoteBackground } from './noteBackgroundService';
import { composeStillNoteImage } from './noteCompositionService';
import { TextOverflowError } from './textLayoutService';


export const generateNoteImage = onCall(
  {
    enforceAppCheck: shouldEnforceAppCheck(),
    secrets: ["GEMINI_API_KEY",],
    memory: '1GiB',
    timeoutSeconds: 120,
    cors: true,
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Please sign in to generate a handwritten note.');
    }

    const uid = request.auth.uid;
    const parsed = generateNoteImageSchema.safeParse(request.data);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message ?? 'Invalid note request payload.';
      throw new HttpsError('invalid-argument', firstIssue);
    }

    await enforceRateLimit(uid, 'generateNoteImage', SERVER_LIMITS.maxGenerationsPerMinute, 60);

    const payload = parsed.data;
    const recipientName = sanitizeSingleLine(payload.recipientName, SERVER_LIMITS.recipientNameMaxLength);
    const salutation = sanitizeSingleLine(payload.salutation, SERVER_LIMITS.salutationMaxLength);
    const messageText = sanitizeMultiLine(payload.messageText, SERVER_LIMITS.messageMaxLength);
    const closing = sanitizeSingleLine(payload.closing, SERVER_LIMITS.closingMaxLength);
    const signOff = sanitizeSingleLine(payload.signOff, SERVER_LIMITS.signOffMaxLength);

    if (!messageText) {
      throw new HttpsError('invalid-argument', 'Message text cannot be empty.');
    }

    const generationId = deriveGenerationId(uid, payload.requestId);
    const tokenCost = SERVER_LIMITS.noteImageTokenCost;

    // 1. Atomically enforce idempotency and reserve tokens before doing any expensive work.
    const reservation = await reserveTokensForGeneration({
      uid,
      generationId,
      requestId: payload.requestId,
      tokenCost,
      generationPayload: {
        themeId: payload.themeId,
        recipientName,
        salutation,
        messageText,
        closing,
        signOff,
        templateId: payload.templateId,
        fontStyleId: payload.fontStyleId,
        storagePath: null,
        imageUrl: null,
        imageWidth: null,
        imageHeight: null,
        backgroundSource: null,
      },
    });

    if (reservation.replayed) {
      if (reservation.status === 'completed' && reservation.existingImageUrl) {
        return {
          generationId,
          status: 'completed',
          imageUrl: reservation.existingImageUrl,
          width: reservation.existingWidth ?? SERVER_LIMITS.outputWidth,
          height: reservation.existingHeight ?? SERVER_LIMITS.outputHeight,
          tokenCost,
          tokenBalanceAfter: reservation.tokenBalanceAfter,
          replayed: true,
        };
      }
      if (reservation.status === 'reserved' || reservation.status === 'processing') {
        throw new HttpsError(
          'aborted',
          'This note is already being rendered. Please wait a moment and try again.',
        );
      }
      throw new HttpsError(
        'failed-precondition',
        'This request previously failed and any reserved tokens were released. Please try again.',
      );
    }

    const generationRef = db.collection('users').doc(uid).collection('generations').doc(generationId);

    try {
      await generationRef.update({ status: 'processing' });

      // 2. Obtain blank paper-on-wood background (cache -> Gemini -> approved fallback).
      const template = SERVER_NOTE_TEMPLATES[payload.templateId];
      let geminiKey: string | null = null;
      try {
        geminiKey = process.env.GEMINI_API_KEY as string;
      } catch {
        geminiKey = process.env.GEMINI_API_KEY ?? null;
      }

      const background = await getOrCreateNoteBackground(template, geminiKey);

      // 3. Deterministically render exact text onto the blank paper sheet.
      const rendered = await composeStillNoteImage({
        backgroundBuffer: background.buffer,
        templateId: payload.templateId,
        fontStyleId: payload.fontStyleId,
        sections: {
          salutation,
          body: messageText,
          closing,
          signOff,
        },
        width: SERVER_LIMITS.outputWidth,
        height: SERVER_LIMITS.outputHeight,
      });

      // 4. Persist final 1600x1600 sRGB PNG to Firebase Storage.
      const storagePath = `users/${uid}/notes/${generationId}.png`;
      const downloadToken = randomUUID();
      const bucket = storage.bucket();
      const file = bucket.file(storagePath);

      await file.save(rendered.buffer, {
        contentType: rendered.contentType,
        resumable: false,
        metadata: {
          cacheControl: 'private, max-age=86400',
          metadata: {
            firebaseStorageDownloadTokens: downloadToken,
            generationId,
          },
        },
      });

      const encodedPath = encodeURIComponent(storagePath);
      const imageUrl = `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodedPath}?alt=media&token=${downloadToken}`;

      // 5. Commit token deduction atomically.
      const tokenBalanceAfter = await commitTokensForGeneration({
        uid,
        generationId,
        tokenCost,
        storagePath,
        imageUrl,
        width: rendered.width,
        height: rendered.height,
        backgroundSource: background.source,
      });

      logInfo('note.generation_completed', {
        uid,
        generationId,
        templateId: payload.templateId,
        fontStyleId: payload.fontStyleId,
        backgroundSource: background.source,
      });

      return {
        generationId,
        status: 'completed',
        imageUrl,
        width: rendered.width,
        height: rendered.height,
        tokenCost,
        tokenBalanceAfter,
      };
    } catch (error) {
      const failureCode =
        error instanceof TextOverflowError ? 'MESSAGE_TOO_LONG' : 'RENDER_PIPELINE_FAILED';

      await refundTokensForGeneration({
        uid,
        generationId,
        tokenCost,
        failureCode,
      }).catch((refundErr) => {
        logError('note.refund_failed', refundErr, { uid, generationId });
      });

      logError('note.generation_failed', error, { uid, generationId, failureCode });

      if (error instanceof TextOverflowError) {
        throw new HttpsError('invalid-argument', error.message);
      }

      throw new HttpsError(
        'internal',
        'We could not finish rendering your note. Your reserved token has been refunded.',
      );
    }
  },
);
