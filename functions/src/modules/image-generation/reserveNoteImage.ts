import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { SERVER_LIMITS } from '../../config/constants';
import { db } from '../../shared/firebaseAdmin';
import { logInfo } from '../../shared/logging/safeLogger';
import { deriveGenerationId, sanitizeMultiLine, sanitizeSingleLine } from '../../shared/utils/ids';
import { enforceRateLimit } from '../../shared/utils/rateLimit';
import { reserveTokensForGeneration } from '../wallet/reserveTokens';
import { noteImageSchema, type NoteImageInput } from './schemas/noteImageSchema';

function matchesReservedPayload(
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

export const reserveNoteImage = onCall({ cors: true }, async (request) => {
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
  await enforceRateLimit(uid, 'reserveNoteImage', SERVER_LIMITS.maxGenerationsPerMinute, 60);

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
  const extension = payload.imageFormat === 'jpeg' ? 'jpeg' : 'png';
  const storagePath = `users/${uid}/notes/${generationId}/note.${extension}`;
  const reservation = await reserveTokensForGeneration({
    uid,
    generationId,
    requestId: payload.requestId,
    tokenCost: SERVER_LIMITS.noteImageTokenCost,
    generationPayload: {
      ...clean,
      themeId: payload.themeId,
      templateId: payload.templateId,
      fontStyleId: payload.fontStyleId,
      imageFormat: payload.imageFormat,
      imageWidth: payload.width,
      imageHeight: payload.height,
      storagePath,
      imageUrl: null,
    },
  });

  if (reservation.replayed) {
    const existing = reservation.existingPayload;
    if (!existing || !matchesReservedPayload(existing, payload, clean)) {
      throw new HttpsError(
        'failed-precondition',
        'This note request ID was already used with different content.',
      );
    }

    if (reservation.status === 'completed' && reservation.existingImageUrl) {
      return {
        generationId,
        status: 'completed',
        storagePath: reservation.existingStoragePath ?? storagePath,
        imageUrl: reservation.existingImageUrl,
        width: reservation.existingWidth ?? payload.width,
        height: reservation.existingHeight ?? payload.height,
        imageFormat: reservation.existingImageFormat ?? payload.imageFormat,
        tokenCost: SERVER_LIMITS.noteImageTokenCost,
        tokenBalanceAfter: reservation.tokenBalanceAfter,
        replayed: true,
      };
    }

    if (reservation.status !== 'reserved') {
      throw new HttpsError(
        'failed-precondition',
        'This note reservation is no longer active. Start a new note export.',
      );
    }
  }

  const generationSnapshot = await db
    .collection('users')
    .doc(uid)
    .collection('generations')
    .doc(generationId)
    .get();
  const reservedStoragePath = generationSnapshot.data()?.storagePath;
  if (typeof reservedStoragePath !== 'string') {
    throw new HttpsError('internal', 'The note image reservation is incomplete.');
  }

  logInfo('note.image_reserved', { uid, generationId, imageFormat: payload.imageFormat });
  return {
    generationId,
    status: 'reserved',
    storagePath: reservedStoragePath,
    imageUrl: null,
    width: payload.width,
    height: payload.height,
    imageFormat: payload.imageFormat,
    tokenCost: SERVER_LIMITS.noteImageTokenCost,
    tokenBalanceAfter: reservation.tokenBalanceAfter,
    replayed: reservation.replayed,
  };
});
