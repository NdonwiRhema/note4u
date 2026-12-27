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
  existingStoragePath?: string | null;
  existingWidth?: number | null;
  existingHeight?: number | null;
  existingImageFormat?: 'png' | 'jpeg';
  existingPayload?: Record<string, unknown>;
  tokenBalanceAfter: number;
}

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
      'Insufficient tokens. Please add tokens to save this note.',
    );
  }
  return {
    nextBalance: safeBalance - tokenCost,
    nextReserved: safeReserved + tokenCost,
  };
}

export async function reserveTokensForGeneration(
  input: ReserveTokensInput,
): Promise<ReserveTokensResult> {
  const userRef = db.collection('users').doc(input.uid);
  const generationRef = userRef.collection('generations').doc(input.generationId);

  return db.runTransaction(async (transaction) => {
    const [userSnapshot, generationSnapshot] = await Promise.all([
      transaction.get(userRef),
      transaction.get(generationRef),
    ]);
    const userData = userSnapshot.data() as
      | { tokenBalance?: number; reservedTokens?: number }
      | undefined;
    const currentBalance =
      typeof userData?.tokenBalance === 'number' ? userData.tokenBalance : 0;
    const currentReserved =
      typeof userData?.reservedTokens === 'number' ? userData.reservedTokens : 0;

    if (generationSnapshot.exists) {
      const existing = generationSnapshot.data() as Record<string, unknown>;
      return {
        replayed: true,
        status: String(existing.status ?? 'pending'),
        existingImageUrl: typeof existing.imageUrl === 'string' ? existing.imageUrl : null,
        existingStoragePath:
          typeof existing.storagePath === 'string' ? existing.storagePath : null,
        existingWidth: typeof existing.imageWidth === 'number' ? existing.imageWidth : null,
        existingHeight: typeof existing.imageHeight === 'number' ? existing.imageHeight : null,
        existingImageFormat: existing.imageFormat === 'jpeg' ? 'jpeg' : 'png',
        existingPayload: existing,
        tokenBalanceAfter: currentBalance,
      };
    }

    if (!userSnapshot.exists) {
      throw new HttpsError('failed-precondition', 'Your wallet is not ready yet. Please try again.');
    }

    const { nextBalance, nextReserved } = computeReservationBalances(
      currentBalance,
      currentReserved,
      input.tokenCost,
    );

    transaction.update(userRef, {
      tokenBalance: nextBalance,
      reservedTokens: nextReserved,
      updatedAt: FieldValue.serverTimestamp(),
    });
    transaction.create(generationRef, {
      ...input.generationPayload,
      requestId: input.requestId,
      status: 'reserved',
      tokenCost: input.tokenCost,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
      completedAt: null,
      failureCode: null,
    });
    appendLedgerEntryInTx(transaction, {
      uid: input.uid,
      type: 'reservation',
      amount: -input.tokenCost,
      balanceAfter: nextBalance,
      referenceId: input.generationId,
      idempotencyKey: `reserve:${input.generationId}`,
      metadata: { requestId: input.requestId },
    });

    return {
      replayed: false,
      status: 'reserved',
      tokenBalanceAfter: nextBalance,
    };
  });
}
