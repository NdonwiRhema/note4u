import { FieldValue } from 'firebase-admin/firestore';
import { onRequest } from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';
import { webhooks } from '@polar-sh/sdk/2026-10';
import { db } from '../../shared/firebaseAdmin';
import { getProductByInternalId, getProductByPolarId } from '../../config/products';
import { logError, logInfo, logWarn } from '../../shared/logging/safeLogger';
import { grantTokensFromVerifiedPurchase, updateSubscriptionState } from './tokenGrantService';

const polarWebhookSecret = defineSecret('POLAR_WEBHOOK_SECRET');

function readFirebaseUid(metadata: unknown, externalCustomerId?: string | null): string | null {
  if (typeof metadata === 'object' && metadata !== null && 'firebaseUid' in metadata) {
    const val = (metadata as Record<string, unknown>).firebaseUid;
    if (typeof val === 'string' && val.trim().length > 0) return val.trim();
  }
  if (typeof externalCustomerId === 'string' && externalCustomerId.trim().length > 0) {
    return externalCustomerId.trim();
  }
  return null;
}

function readInternalProductId(metadata: unknown): string | null {
  if (typeof metadata === 'object' && metadata !== null && 'internalProductId' in metadata) {
    const val = (metadata as Record<string, unknown>).internalProductId;
    if (typeof val === 'string' && val.trim().length > 0) return val.trim();
  }
  return null;
}

function mapPolarSubscriptionStatus(
  rawStatus: string | null | undefined,
): 'active' | 'past_due' | 'canceled' | 'expired' {
  switch (rawStatus) {
    case 'active':
    case 'trialing':
      return 'active';
    case 'past_due':
    case 'unpaid':
      return 'past_due';
    case 'canceled':
      return 'canceled';
    default:
      return 'expired';
  }
}

/**
 * Polar webhook endpoint.
 * - Verifies Standard Webhook signatures against `req.rawBody` via `@polar-sh/sdk`.
 * - Deduplicates deliveries using `polarWebhookEvents/{webhookId}`.
 * - Grants tokens exclusively on verified `order.paid` events.
 */
export const polarWebhook = onRequest(
  {
    secrets: [polarWebhookSecret],
    cors: false,
  },
  async (req, res) => {
    if (req.method !== 'POST') {
      res.status(405).send('Method Not Allowed');
      return;
    }

    let secret = '';
    try {
      secret = polarWebhookSecret.value();
    } catch {
      secret = process.env.POLAR_WEBHOOK_SECRET?.trim() || '';
    }

    if (!secret) {
      logError('webhook.missing_secret', new Error('POLAR_WEBHOOK_SECRET is not set'));
      res.status(500).send('Webhook configuration missing');
      return;
    }

    const webhookId = String(req.header('webhook-id') ?? '');
    const webhookHeaders: Record<string, string> = {
      'webhook-id': webhookId,
      'webhook-timestamp': String(req.header('webhook-timestamp') ?? ''),
      'webhook-signature': String(req.header('webhook-signature') ?? ''),
    };

    const rawBody = req.rawBody ?? Buffer.from(JSON.stringify(req.body ?? {}), 'utf-8');

    let event: Awaited<ReturnType<typeof webhooks.validateEvent>>;
    try {
      event = await webhooks.validateEvent(rawBody, webhookHeaders, secret);
    } catch (error) {
      if (error instanceof webhooks.PolarWebhookVerificationError) {
        logWarn('webhook.signature_invalid', { webhookId });
        res.status(403).send('Invalid signature');
        return;
      }
      if (error instanceof webhooks.PolarWebhookUnknownTypeError) {
        res.status(202).send('Ignored unknown event type');
        return;
      }
      logError('webhook.validation_error', error, { webhookId });
      res.status(400).send('Invalid webhook payload');
      return;
    }

    const eventKey = webhookId || `${event.type}:${Date.now()}`;
    const eventRef = db.collection('polarWebhookEvents').doc(eventKey);

    try {
      const alreadyProcessed = await db.runTransaction(async (tx) => {
        const snap = await tx.get(eventRef);
        if (snap.exists && snap.data()?.status === 'processed') {
          return true;
        }
        tx.set(eventRef, {
          eventId: eventKey,
          eventType: event.type,
          status: 'processing',
          receivedAt: FieldValue.serverTimestamp(),
        });
        return false;
      });

      if (alreadyProcessed) {
        res.status(200).send('Duplicate event ignored');
        return;
      }

      switch (event.type) {
        case 'order.paid': {
          const order = event.data as unknown as Record<string, unknown>;
          const orderId = String(order.id ?? '');
          const customer = (order.customer ?? {}) as Record<string, unknown>;
          const firebaseUid = readFirebaseUid(
            order.metadata,
            typeof customer.external_id === 'string' ? customer.external_id : null,
          );
          const internalProductId = readInternalProductId(order.metadata);
          const polarProductId =
            typeof order.product_id === 'string' ? order.product_id : null;

          const product =
            (internalProductId ? getProductByInternalId(internalProductId) : undefined) ??
            (polarProductId ? getProductByPolarId(polarProductId) : undefined);

          if (!firebaseUid || !product || !orderId) {
            logWarn('webhook.order_missing_mapping', {
              webhookId: eventKey,
              hasUid: Boolean(firebaseUid),
              hasProduct: Boolean(product),
            });
            break;
          }

          await grantTokensFromVerifiedPurchase({
            firebaseUid,
            purchaseId: `order_${orderId}`,
            idempotencyKey: `polar_order:${orderId}`,
            product,
            polarCustomerId: typeof order.customer_id === 'string' ? order.customer_id : null,
            polarSubscriptionId:
              typeof order.subscription_id === 'string' ? order.subscription_id : null,
            polarOrderId: orderId,
            amountCents: typeof order.total_amount === 'number' ? order.total_amount : null,
            currency: typeof order.currency === 'string' ? order.currency : null,
          });
          logInfo('webhook.order_granted', { firebaseUid, orderId, tierId: product.tierId });
          break;
        }

        case 'subscription.active':
        case 'subscription.updated':
        case 'subscription.canceled':
        case 'subscription.revoked':
        case 'subscription.uncanceled': {
          const sub = event.data as unknown as Record<string, unknown>;
          const customer = (sub.customer ?? {}) as Record<string, unknown>;
          const firebaseUid = readFirebaseUid(
            sub.metadata,
            typeof customer.external_id === 'string' ? customer.external_id : null,
          );
          if (!firebaseUid) break;

          const internalProductId = readInternalProductId(sub.metadata);
          const polarProductId = typeof sub.product_id === 'string' ? sub.product_id : null;
          const product =
            (internalProductId ? getProductByInternalId(internalProductId) : undefined) ??
            (polarProductId ? getProductByPolarId(polarProductId) : undefined);

          const mappedStatus =
            event.type === 'subscription.revoked'
              ? 'expired'
              : event.type === 'subscription.canceled'
                ? 'canceled'
                : event.type === 'subscription.active' || event.type === 'subscription.uncanceled'
                  ? 'active'
                  : mapPolarSubscriptionStatus(typeof sub.status === 'string' ? sub.status : null);

          await updateSubscriptionState({
            firebaseUid,
            polarCustomerId: typeof sub.customer_id === 'string' ? sub.customer_id : null,
            polarSubscriptionId: typeof sub.id === 'string' ? sub.id : null,
            status: mappedStatus,
            product,
          });
          logInfo('webhook.subscription_updated', {
            firebaseUid,
            eventType: event.type,
            status: mappedStatus,
          });
          break;
        }

        default:
          break;
      }

      await eventRef.update({
        status: 'processed',
        processedAt: FieldValue.serverTimestamp(),
      });
      res.status(200).send('OK');
    } catch (error) {
      await eventRef.set(
        {
          status: 'failed',
          failedAt: FieldValue.serverTimestamp(),
        },
        { merge: true },
      );
      logError('webhook.processing_failed', error, { webhookId: eventKey, eventType: event.type });
      res.status(500).send('Webhook processing failed');
    }
  },
);
