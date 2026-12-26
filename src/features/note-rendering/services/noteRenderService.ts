import { httpsCallable } from 'firebase/functions';
import { APP_ERROR_CODES, AppError, mapUnknownErrorMessage } from '@/lib/constants/errorCodes';
import { getFirebaseFunctions } from '@/lib/firebase/functions';
import type {
  GenerateNoteImageRequest,
  GenerateNoteImageResponse,
} from '@/features/note-rendering/types/note';

export async function requestNoteImageGeneration(
  payload: GenerateNoteImageRequest,
): Promise<GenerateNoteImageResponse> {
  const functions = getFirebaseFunctions();
  if (!functions) {
    throw new AppError(
      APP_ERROR_CODES.CONFIG_MISSING,
      'Firebase Cloud Functions are not configured yet. Connect your Firebase project in .env to render the final image.',
    );
  }

  try {
    const callable = httpsCallable<GenerateNoteImageRequest, GenerateNoteImageResponse>(
      functions,
      'generateNoteImage',
      { timeout: 120_000 },
    );
    const result = await callable(payload);
    return result.data;
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';
    if (code.includes('failed-precondition') && String((error as { message?: unknown }).message).toLowerCase().includes('token')) {
      throw new AppError(
        APP_ERROR_CODES.INSUFFICIENT_TOKENS,
        'You do not have enough tokens to render this note. Add tokens to continue.',
      );
    }
    if (code.includes('invalid-argument')) {
      throw new AppError(
        APP_ERROR_CODES.MESSAGE_TOO_LONG,
        mapUnknownErrorMessage(
          error,
          'Your note text is slightly too long to stay legible on the square sheet. Try shortening a few words.',
        ),
      );
    }
    throw new AppError(
      APP_ERROR_CODES.IMAGE_GENERATION_FAILED,
      mapUnknownErrorMessage(
        error,
        'We could not finish rendering your note. Any reserved tokens are automatically refunded.',
      ),
      { retryable: true },
    );
  }
}
