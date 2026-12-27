import { FieldValue } from 'firebase-admin/firestore';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { z } from 'zod';
import {
  HANDWRITING_STYLE_IDS,
  NOTE_TEMPLATE_IDS,
  SERVER_LIMITS,
  THEME_IDS,
} from '../../config/constants';
import { db, storage } from '../../shared/firebaseAdmin';
import { logInfo } from '../../shared/logging/safeLogger';
import { deriveGenerationId, sanitizeMultiLine, sanitizeSingleLine } from '../../shared/utils/ids';
import { enforceRateLimit } from '../../shared/utils/rateLimit';
import { appendLedgerEntryInTx } from '../wallet/ledgerService';

const noteImageRequestSchema = z.object({
  requestId: z.string().trim().regex(/^[a-zA-Z0-9_-]{8,80}$/),
  recipientName: z.string().trim().max(SERVER_LIMITS.recipientNameMaxLength).nullable(),
  salutation: z.string().trim().max(SERVER_LIMITS.salutationMaxLength).nullable(),
  messageText: z.string().trim().min(1).max(SERVER_LIMITS.messageMaxLength),
  closing: z.string().trim().max(SERVER_LIMITS.closingMaxLength).nullable(),
  signOff: z.string().trim().max(SERVER_LIMITS.signOffMaxLength).nullable(),
  themeId: z.enum(THEME_IDS),
  templateId: z.enum(NOTE_TEMPLATE_IDS),
  fontStyleId: z.enum(HANDWRITING_STYLE_IDS),
  imageFormat: z.enum(['png', 'jpeg']),
  width: z.literal(1600),
  height: z.literal(1600),
});

const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024;

export const saveNoteImage = onCall({ cors: true }, async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Please sign in to save your note.');
  }

  const parsed = noteImageRequestSchema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError(
      'invalid-argument',
      parsed.error.issues[0]?.message ?? 'Invalid note image request.',
    );
  }

  const uid = request.auth.uid;
  const payload = parsed.data;
  await enforceRateLimit(uid, 'saveNoteImage', SERVER_LIMITS.maxGenerationsPerMinute, 60);

  const recipientName = sanitizeSingleLine(
    payload.recipientName,
    SERVER_LIMITS.recipientNameMaxLength,
  );
  const salutation = sanitizeSingleLine(payload.salutation, SERVER_LIMITS.salutationMaxLength);
  const messageText = sanitizeMultiLine(payload.messageText, SERVER_LIMITS.messageMaxLength);
  const closing = sanitizeSingleLine(payload.closing, SERVER_LIMITS.closingMaxLength);
  const signOff = sanitizeSingleLine(payload.signOff, SERVER_LIMITS.signOffMaxLength);

  if (!messageText) {
    throw new HttpsError('invalid-argument', 'Message text cannot be empty.');
  }

  const extension = payload.imageFormat === 'jpeg' ? 'jpeg' : 'png';
  const storagePath = `users/${uid}/notes/${payload.requestId}.${extension}`;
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
    metadata.metadata?.requestId !== payload.requestId
  ) {
    throw new HttpsError('invalid-argument', 'The uploaded note image is invalid.');
  }

  const generationId = deriveGenerationId(uid, payload.requestId);
  const generationRef = db.collection('users').doc(uid).collection('generations').doc(generationId);
  const userRef = db.collection('users').doc(uid);
  const imageUrl = `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodeURIComponent(storagePath)}?alt=media&token=${encodeURIComponent(downloadToken)}`;
  const tokenCost = SERVER_LIMITS.noteImageTokenCost;

  const tokenBalanceAfter = await db.runTransaction(async (transaction) => {
    const [userSnapshot, generationSnapshot] = await Promise.all([
      transaction.get(userRef),
      transaction.get(generationRef),
    ]);

    if (generationSnapshot.exists) {
      const existing = generationSnapshot.data() ?? {};
      if (existing.status === 'completed' && typeof existing.imageUrl === 'string') {
        const existingBalance = userSnapshot.data()?.tokenBalance;
        return typeof existingBalance === 'number' ? existingBalance : 0;
      }
      throw new HttpsError(
        'failed-precondition',
        'This note request already exists and cannot be charged again.',
      );
    }

    const currentBalance = userSnapshot.data()?.tokenBalance;
    if (!userSnapshot.exists || typeof currentBalance !== 'number') {
      throw new HttpsError('failed-precondition', 'Your wallet is not ready yet. Please try again.');
    }
    if (currentBalance < tokenCost) {
      throw new HttpsError(
        'failed-precondition',
        'Insufficient tokens. Please add tokens to save this note.',
      );
    }

    const nextBalance = currentBalance - tokenCost;
    transaction.update(userRef, {
      tokenBalance: nextBalance,
      updatedAt: FieldValue.serverTimestamp(),
    });
    transaction.create(generationRef, {
      requestId: payload.requestId,
      status: 'completed',
      themeId: payload.themeId,
      recipientName,
      salutation,
      messageText,
      closing,
      signOff,
      templateId: payload.templateId,
      fontStyleId: payload.fontStyleId,
      storagePath,
      imageUrl,
      imageWidth: payload.width,
      imageHeight: payload.height,
      imageFormat: payload.imageFormat,
      tokenCost,
      createdAt: FieldValue.serverTimestamp(),
      completedAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
      failureCode: null,
    });
    appendLedgerEntryInTx(transaction, {
      uid,
      type: 'generation_charge',
      amount: -tokenCost,
      balanceAfter: nextBalance,
      referenceId: generationId,
      idempotencyKey: `generation:${generationId}`,
      metadata: { imageFormat: payload.imageFormat },
    });

    return nextBalance;
  });

  logInfo('note.image_saved', {
    uid,
    generationId,
    imageFormat: payload.imageFormat,
  });

  return {
    generationId,
    status: 'completed',
    imageUrl,
    width: payload.width,
    height: payload.height,
    imageFormat: payload.imageFormat,
    tokenCost,
    tokenBalanceAfter,
  };
});
