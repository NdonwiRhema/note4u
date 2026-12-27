import { FirebaseError } from 'firebase/app';
import { httpsCallable } from 'firebase/functions';
import { deleteObject, getMetadata, ref, uploadBytes } from 'firebase/storage';
import { toBlob } from 'html-to-image';
import type {
  GenerateNoteImageRequest,
  GenerateNoteImageResponse,
  NoteImageFormat,
} from '@/features/note-rendering/types/note';
import { APP_ERROR_CODES, AppError, mapUnknownErrorMessage } from '@/lib/constants/errorCodes';
import { createIdempotencyKey } from '@/lib/helpers/format';
import { getFirebaseFunctions } from '@/lib/firebase/functions';
import { getFirebaseStorage } from '@/lib/firebase/storage';

const OUTPUT_SIZE = 1600;

export interface GenerateNoteImageInput {
  uid: string;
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

function mapSaveError(error: unknown): AppError {
  if (isInsufficientTokens(error)) {
    return new AppError(
      APP_ERROR_CODES.INSUFFICIENT_TOKENS,
      'You do not have enough tokens to save this note. Add tokens to continue.',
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
    mapUnknownErrorMessage(
      error,
      'We could not finish saving your note. Please try again.',
    ),
    { retryable: true },
  );
}

export async function requestNoteImageGeneration({
  uid,
  request,
  previewElement,
}: GenerateNoteImageInput): Promise<GenerateNoteImageResponse> {
  const storage = getFirebaseStorage();
  const functions = getFirebaseFunctions();
  if (!storage || !functions) {
    throw new AppError(
      APP_ERROR_CODES.CONFIG_MISSING,
      'Firebase Storage and Functions are not configured yet. Connect your Firebase project to save the note.',
    );
  }

  const imageBlob = await renderPreview(previewElement, request.imageFormat);
  const extension = request.imageFormat === 'jpeg' ? 'jpeg' : 'png';
  const noteRef = ref(storage, `users/${uid}/notes/${request.requestId}.${extension}`);

  try {
    await getMetadata(noteRef);
  } catch (error) {
    if (!(error instanceof FirebaseError) || error.code !== 'storage/object-not-found') {
      throw mapSaveError(error);
    }

    await uploadBytes(noteRef, imageBlob, {
      contentType: imageBlob.type,
      customMetadata: {
        requestId: request.requestId,
        firebaseStorageDownloadTokens: createIdempotencyKey(),
      },
    });
  }

  try {
    const saveNote = httpsCallable<GenerateNoteImageRequest, GenerateNoteImageResponse>(
      functions,
      'saveNoteImage',
    );
    const result = await saveNote(request);
    return result.data;
  } catch (error) {
    if (isInsufficientTokens(error)) {
      try {
        await deleteObject(noteRef);
      } catch (cleanupError) {
        console.error('Could not remove an uncharged note image upload.', cleanupError);
      }
    }
    throw mapSaveError(error);
  }
}
