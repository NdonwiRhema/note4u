import { z } from 'zod';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';
import { SERVER_LIMITS } from '../../config/constants';
import { getPolarProductId, getProductByInternalId } from '../../config/products';
import { enforceRateLimit } from '../../shared/utils/rateLimit';
import { shouldEnforceAppCheck } from '../../shared/utils/ids';
import { logError, logInfo } from '../../shared/logging/safeLogger';
import { getAppUrl, getPolarClient } from './polarService';

const polarAccessTokenSecret = defineSecret('POLAR_ACCESS_TOKEN');

const checkoutInputSchema = z.object({
  productId: z.string().trim().min(1).max(80),
});

export const createCheckout = onCall(
  {
    enforceAppCheck: shouldEnforceAppCheck(),
    secrets: [polarAccessTokenSecret],
    cors: true,
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Please sign in before purchasing tokens.');
    }

    const parsed = checkoutInputSchema.safeParse(request.data);
    if (!parsed.success) {
      throw new HttpsError('invalid-argument', 'Invalid product selection.');
    }

    const uid = request.auth.uid;
    await enforceRateLimit(uid, 'createCheckout', SERVER_LIMITS.maxCheckoutsPerMinute, 60);

    const product = getProductByInternalId(parsed.data.productId);
    if (!product) {
      throw new HttpsError('not-found', 'The selected token pack or plan is not available.');
    }

    const polarProductId = getPolarProductId(product);
    if (!polarProductId) {
      throw new HttpsError(
        'failed-precondition',
        `Polar product ID is not configured yet (${product.polarProductIdEnvVar}).`,
      );
    }

    let accessToken = '';
    try {
      accessToken = polarAccessTokenSecret.value();
    } catch {
      accessToken = process.env.POLAR_ACCESS_TOKEN?.trim() || '';
    }

    if (!accessToken) {
      throw new HttpsError(
        'failed-precondition',
        'Polar checkout is not configured yet on the server.',
      );
    }

    try {
      const polar = getPolarClient(accessToken);
      const appUrl = getAppUrl();
      const checkout = await polar.checkouts.create({
        products: [polarProductId],
        success_url: `${appUrl}/billing/return`,
        customer_email: request.auth.token.email ?? undefined,
        external_customer_id: uid,
        metadata: {
          firebaseUid: uid,
          internalProductId: product.internalId,
          tierId: product.tierId,
        },
      });

      logInfo('billing.checkout_created', {
        uid,
        internalProductId: product.internalId,
        checkoutId: checkout.id,
      });

      return {
        checkoutId: checkout.id,
        checkoutUrl: checkout.url,
      };
    } catch (error) {
      logError('billing.checkout_failed', error, { uid, internalProductId: product.internalId });
      throw new HttpsError('internal', 'Could not create checkout session right now.');
    }
  },
);
