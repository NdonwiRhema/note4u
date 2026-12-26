import { httpsCallable } from 'firebase/functions';
import { APP_ERROR_CODES, AppError, mapUnknownErrorMessage } from '@/lib/constants/errorCodes';
import { getFirebaseFunctions } from '@/lib/firebase/functions';

export interface CreateCheckoutResponse {
  checkoutId: string;
  checkoutUrl: string;
}

export async function createPolarCheckoutSession(
  productId: string,
): Promise<CreateCheckoutResponse> {
  const functions = getFirebaseFunctions();
  if (!functions) {
    throw new AppError(
      APP_ERROR_CODES.CONFIG_MISSING,
      'Billing is not configured yet. Connect your Firebase project and Polar secrets to start checkout.',
    );
  }

  try {
    const callable = httpsCallable<{ productId: string }, CreateCheckoutResponse>(
      functions,
      'createCheckout',
    );
    const result = await callable({ productId });
    return result.data;
  } catch (error) {
    throw new AppError(
      APP_ERROR_CODES.CHECKOUT_FAILED,
      mapUnknownErrorMessage(
        error,
        'We could not start checkout right now. Confirm Polar products are configured on the server.',
      ),
      { retryable: true },
    );
  }
}
