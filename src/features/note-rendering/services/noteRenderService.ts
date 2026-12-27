import { FirebaseError } from 'firebase/app';
import { httpsCallable } from 'firebase/functions';
import { getMetadata, ref, uploadBytes } from 'firebase/storage';
import { toBlob } from 'html-to-image';
import type {
  GeneratedNoteImage,
  GenerateNoteImageRequest,
  GenerateNoteImageResponse,
  NoteImageFormat,
  ReserveNoteImageResponse,
} from '@/features/note-rendering/types/note';
import { APP_ERROR_CODES, AppError, mapUnknownErrorMessage } from '@/lib/constants/errorCodes';
import { buildNoteFileName } from '@/lib/helpers/format';
import { getFirebaseFunctions } from '@/lib/firebase/functions';
import { getFirebaseStorage } from '@/lib/firebase/storage';

const OUTPUT_SIZE = 1600;

export interface GenerateNoteImageInput {
  request: GenerateNoteImageRequest;
  previewElement: HTMLElement;
}

async function renderPreview(
  element: HTMLElement,
  format: NoteImageFormat,
): Promise<Blob> {
  await document.fonts.ready;
  const bounds = element.getBoundingClientRect();
  if (bounds.width <= 0 || bounds.height <= 0) {
    throw new AppError(
      APP_ERROR_CODES.IMAGE_GENERATION_FAILED,
      'The note preview is not visible yet. Please try again.',
    );
  }

  const blob = await toBlob(element, {
    width: bounds.width,
    height: bounds.height,
    pixelRatio: OUTPUT_SIZE / bounds.width,
    type: format === 'jpeg' ? 'image/jpeg' : 'image/png',
    quality: format === 'jpeg' ? 0.92 : 1,
    cacheBust: true,
    style: {
      borderRadius: '0',
      boxShadow: 'none',
    },
  });

  if (!blob) {
    throw new AppError(
      APP_ERROR_CODES.IMAGE_GENERATION_FAILED,
      'We could not export the note preview. Please try again.',
      { retryable: true },
    );
  }
  return blob;
}

function isInsufficientTokens(error: unknown): boolean {
  return (
    error instanceof FirebaseError &&
    error.code === 'functions/failed-precondition' &&
    error.message.toLowerCase().includes('insufficient tokens')
  );
}

function mapSaveError(
  error: unknown,
  fallbackMessage = 'We could not finish saving your note. Please try again.',
): AppError {
  if (isInsufficientTokens(error)) {
    return new AppError(
      APP_ERROR_CODES.INSUFFICIENT_TOKENS,
      'You do not have enough tokens to save this note. Add tokens to continue.',
    );
  }

  if (error instanceof FirebaseError && error.code === 'functions/not-found') {
    return new AppError(
      APP_ERROR_CODES.IMAGE_GENERATION_FAILED,
      'The note export service is not deployed. Deploy the Firebase Functions and try again.',
    );
  }

  if (error instanceof FirebaseError && error.code.startsWith('storage/')) {
    const serverResponse = error.customData?.serverResponse;
    const status =
      'status' in error && typeof error.status === 'number' && error.status > 0
        ? ` HTTP ${error.status}`
        : '';
    const detail =
      typeof serverResponse === 'string' && serverResponse.trim()
        ? ` ${serverResponse.trim().slice(0, 400)}`
        : '';
    return new AppError(
      APP_ERROR_CODES.IMAGE_GENERATION_FAILED,
      `Firebase Storage failed (${error.code}${status}).${detail || ` ${fallbackMessage}`}`,
      { retryable: true },
    );
  }

  if (error instanceof FirebaseError && error.code === 'functions/permission-denied') {
    return new AppError(
      APP_ERROR_CODES.IMAGE_GENERATION_FAILED,
      'You are not authorized to save this note. Please sign in again and retry.',
    );
  }

  if (error instanceof FirebaseError && error.code === 'functions/invalid-argument') {
    return new AppError(
      APP_ERROR_CODES.MESSAGE_TOO_LONG,
      mapUnknownErrorMessage(
        error,
        'Your note text is slightly too long to stay legible on the square sheet. Try shortening a few words.',
      ),
    );
  }

  return new AppError(
    APP_ERROR_CODES.IMAGE_GENERATION_FAILED,
    mapUnknownErrorMessage(error, fallbackMessage),
    { retryable: true },
  );
}

export async function requestNoteImageGeneration({
  request,
  previewElement,
}: GenerateNoteImageInput): Promise<GeneratedNoteImage> {
  const storage = getFirebaseStorage();
  const functions = getFirebaseFunctions();
  if (!storage || !functions) {
    throw new AppError(
      APP_ERROR_CODES.CONFIG_MISSING,
      'Firebase Storage and Functions are not configured yet. Connect your Firebase project to save the note.',
    );
  }

  const imageBlob = await renderPreview(previewElement, request.imageFormat);
  const imageFile = new File(
    [imageBlob],
    buildNoteFileName(request.recipientName, new Date(), request.imageFormat),
    { type: imageBlob.type },
  );
  let reservation: ReserveNoteImageResponse;
  try {
    const reserveNoteImage = httpsCallable<GenerateNoteImageRequest, ReserveNoteImageResponse>(
      functions,
      'reserveNoteImage',
    );
    reservation = (await reserveNoteImage(request)).data;
  } catch (error) {
    throw mapSaveError(error);
  }

  if (reservation.status === 'completed' && reservation.imageUrl) {
    return {
      generationId: reservation.generationId,
      status: 'completed',
      imageUrl: reservation.imageUrl,
      width: reservation.width,
      height: reservation.height,
      imageFormat: reservation.imageFormat,
      tokenCost: reservation.tokenCost,
      tokenBalanceAfter: reservation.tokenBalanceAfter,
      replayed: true,
      imageFile,
    };
  }
  if (reservation.status !== 'reserved') {
    throw new AppError(
      APP_ERROR_CODES.IMAGE_GENERATION_FAILED,
      'This note reservation is no longer active. Start a new note export.',
    );
  }

  const noteRef = ref(storage, reservation.storagePath);
  let uploaded = false;
  try {
    await getMetadata(noteRef);
    uploaded = true;
  } catch (error) {
    if (!(error instanceof FirebaseError) || error.code !== 'storage/object-not-found') {
      throw mapSaveError(error);
    }
  }

  if (!uploaded) {
    try {
      await uploadBytes(noteRef, imageBlob, {
        contentType: imageBlob.type,
        customMetadata: { 
          requestId: request.requestId,
          generationId: reservation.generationId,
        },
      });
    } catch (error) {
      throw mapSaveError(
        error,
        'The image upload did not finish. Retry this note to continue the existing token reservation; incomplete uploads are refunded automatically.',
      );
    }
  }

  try {
    const saveNote = httpsCallable<GenerateNoteImageRequest, GenerateNoteImageResponse>(
      functions,
      'saveNoteImage',
    );
    const result = await saveNote(request);
    return { ...result.data, imageFile };
  } catch (error) {
    throw mapSaveError(error);
  }
}
