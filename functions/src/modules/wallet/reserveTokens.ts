import { HttpsError } from 'firebase-functions/v2/https';
import { FieldValue } from 'firebase-admin/firestore';
import { db } from '../../shared/firebaseAdmin';
import { appendLedgerEntryInTx } from './ledgerService';

export interface ReserveTokensInput {
  uid: string;
  generationId: string;
  requestId: string;
  tokenCost: number;
  generationPayload: Record<string, unknown>;
}

export interface ReserveTokensResult {
  replayed: boolean;
  status: string;
  existingImageUrl?: string | null;
  existingWidth?: number | null;
  existingHeight?: number | null;
  tokenBalanceAfter: number;
}

/**
 * Pure helper for checking balance sufficiency (exported for unit tests).
 */
export function computeReservationBalances(
  currentBalance: number,
  currentReserved: number,
  tokenCost: number,
): { nextBalance: number; nextReserved: number } {
  if (!Number.isInteger(tokenCost) || tokenCost <= 0) {
    throw new Error('Token cost must be a positive integer.');
  }
  const safeBalance = Math.max(0, Math.floor(currentBalance));
  const safeReserved = Math.max(0, Math.floor(currentReserved));
  if (safeBalance < tokenCost) {
    throw new HttpsError(
      'failed-precondition',
      'Insufficient tokens. Please add tokens to render this note.',
    );
  }
  return {
    nextBalance: safeBalance - tokenCost,
    nextReserved: safeReserved + tokenCost,
  };
}

/**
 * Atomically checks request idempotency, verifies balance, reserves tokens,
 * and creates the generation document in `reserved` state.
 */
export async function reserveTokensForGeneration(
  input: ReserveTokensInput,
): Promise<ReserveTokensResult> {
  const userRef = db.collection('users').doc(input.uid);
  const generationRef = userRef.collection('generations').doc(input.generationId);

  return db.runTransaction(async (tx) => {
    const [userSnap, genSnap] = await Promise.all([tx.get(userRef), tx.get(generationRef)]);

    const userData = userSnap.data() as { tokenBalance?: number; reservedTokens?: number } | undefined;
    const currentBalance = typeof userData?.tokenBalance === 'number' ? userData.tokenBalance : 0;
    const currentReserved =
      typeof userData?.reservedTokens === 'number' ? userData.reservedTokens : 0;

    if (genSnap.exists) {
      const existing = genSnap.data() as Record<string, unknown>;
      const existingStatus = String(existing.status ?? 'pending');
      return {
        replayed: true,
        status: existingStatus,
        existingImageUrl: typeof existing.imageUrl === 'string' ? existing.imageUrl : null,
        existingWidth: typeof existing.imageWidth === 'number' ? existing.imageWidth : null,
        existingHeight: typeof existing.imageHeight === 'number' ? existing.imageHeight : null,
        tokenBalanceAfter: currentBalance,
      };
    }

    const { nextBalance, nextReserved } = computeReservationBalances(
      currentBalance,
      currentReserved,
      input.tokenCost,
    );

    if (!userSnap.exists) {
      tx.set(userRef, {
        uid: input.uid,
        tokenBalance: nextBalance,
        reservedTokens: nextReserved,
        subscriptionStatus: 'none',
        tierId: 'free',
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });
    } else {
      tx.update(userRef, {
        tokenBalance: nextBalance,
        reservedTokens: nextReserved,
        updatedAt: FieldValue.serverTimestamp(),
      });
    }

    tx.set(generationRef, {
      ...input.generationPayload,
      requestId: input.requestId,
      status: 'reserved',
      tokenCost: input.tokenCost,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
      completedAt: null,
      failureCode: null,
    });

    appendLedgerEntryInTx(tx, {
      uid: input.uid,
      type: 'reservation',
      amount: -input.tokenCost,
      balanceAfter: nextBalance,
      referenceId: input.generationId,
      idempotencyKey: `reserve:${input.generationId}`,
      metadata: {
        requestId: input.requestId,
      },
    });

    return {
      replayed: false,
      status: 'reserved',
      tokenBalanceAfter: nextBalance,
    };
  });
}
