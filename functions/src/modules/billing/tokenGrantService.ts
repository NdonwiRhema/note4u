import { FieldValue } from 'firebase-admin/firestore';
import { db } from '../../shared/firebaseAdmin';
import { appendLedgerEntryInTx, ledgerDocRef } from '../wallet/ledgerService';
import type { ServerProductConfig } from '../../config/products';

export interface GrantTokensFromPurchaseInput {
  firebaseUid: string;
  purchaseId: string;
  idempotencyKey: string;
  product: ServerProductConfig;
  polarCustomerId?: string | null;
  polarSubscriptionId?: string | null;
  polarOrderId?: string | null;
  amountCents?: number | null;
  currency?: string | null;
}

/**
 * Grants tokens atomically and records a verified Polar purchase record.
 * Strictly idempotent by `idempotencyKey` and `purchaseId`.
 */
export async function grantTokensFromVerifiedPurchase(
  input: GrantTokensFromPurchaseInput,
): Promise<boolean> {
  const userRef = db.collection('users').doc(input.firebaseUid);
  const purchaseRef = db.collection('polarPurchases').doc(input.purchaseId);
  const ledgerRef = ledgerDocRef(input.firebaseUid, input.idempotencyKey);

  return db.runTransaction(async (tx) => {
    const [userSnap, purchaseSnap, ledgerSnap] = await Promise.all([
      tx.get(userRef),
      tx.get(purchaseRef),
      tx.get(ledgerRef),
    ]);

    if (purchaseSnap.exists || ledgerSnap.exists) {
      return false;
    }

    const userData = userSnap.data() as { tokenBalance?: number; reservedTokens?: number } | undefined;
    const currentBalance = typeof userData?.tokenBalance === 'number' ? userData.tokenBalance : 0;
    const nextBalance = currentBalance + input.product.tokenGrantAmount;

    if (!userSnap.exists) {
      tx.set(userRef, {
        uid: input.firebaseUid,
        tokenBalance: nextBalance,
        reservedTokens: 0,
        tierId: input.product.tierId,
        activeProductId: input.product.internalId,
        polarCustomerId: input.polarCustomerId ?? null,
        activeSubscriptionId: input.polarSubscriptionId ?? null,
        subscriptionStatus: input.product.productType === 'subscription' ? 'active' : 'none',
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });
    } else {
      const updates: Record<string, unknown> = {
        tokenBalance: nextBalance,
        tierId: input.product.tierId,
        activeProductId: input.product.internalId,
        updatedAt: FieldValue.serverTimestamp(),
      };
      if (input.polarCustomerId) updates.polarCustomerId = input.polarCustomerId;
      if (input.polarSubscriptionId) {
        updates.activeSubscriptionId = input.polarSubscriptionId;
        updates.subscriptionStatus = 'active';
      }
      tx.update(userRef, updates);
    }

    tx.set(purchaseRef, {
      firebaseUid: input.firebaseUid,
      purchaseId: input.purchaseId,
      internalProductId: input.product.internalId,
      tierId: input.product.tierId,
      productType: input.product.productType,
      tokenGrantAmount: input.product.tokenGrantAmount,
      polarCustomerId: input.polarCustomerId ?? null,
      polarSubscriptionId: input.polarSubscriptionId ?? null,
      polarOrderId: input.polarOrderId ?? null,
      amountCents: input.amountCents ?? null,
      currency: input.currency ?? null,
      status: 'granted',
      createdAt: FieldValue.serverTimestamp(),
    });

    appendLedgerEntryInTx(tx, {
      uid: input.firebaseUid,
      type: 'purchase',
      amount: input.product.tokenGrantAmount,
      balanceAfter: nextBalance,
      referenceId: input.purchaseId,
      idempotencyKey: input.idempotencyKey,
      metadata: {
        tierId: input.product.tierId,
        productType: input.product.productType,
      },
    });

    return true;
  });
}

export async function updateSubscriptionState(input: {
  firebaseUid: string;
  polarCustomerId?: string | null;
  polarSubscriptionId?: string | null;
  status: 'active' | 'past_due' | 'canceled' | 'expired';
  product?: ServerProductConfig;
}): Promise<void> {
  const userRef = db.collection('users').doc(input.firebaseUid);
  const updates: Record<string, unknown> = {
    subscriptionStatus: input.status,
    updatedAt: FieldValue.serverTimestamp(),
  };
  if (input.polarCustomerId) updates.polarCustomerId = input.polarCustomerId;
  if (input.polarSubscriptionId) updates.activeSubscriptionId = input.polarSubscriptionId;
  if (input.product) {
    updates.tierId = input.product.tierId;
    updates.activeProductId = input.product.internalId;
  } else if (input.status === 'expired') {
    updates.tierId = 'free';
  }

  await userRef.set(updates, { merge: true });
}
