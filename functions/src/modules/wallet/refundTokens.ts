import { FieldValue } from 'firebase-admin/firestore';
import { db } from '../../shared/firebaseAdmin';
import { appendLedgerEntryInTx, ledgerDocRef } from './ledgerService';

export interface RefundTokensInput {
  uid: string;
  generationId: string;
  tokenCost: number;
  failureCode: string;
}

/**
 * Idempotently releases reserved tokens back to the user's spendable balance
 * on terminal failure or stale-reservation reconciliation.
 */
export async function refundTokensForGeneration(input: RefundTokensInput): Promise<boolean> {
  const userRef = db.collection('users').doc(input.uid);
  const generationRef = userRef.collection('generations').doc(input.generationId);
  const refundKey = `refund:${input.generationId}`;
  const refundRef = ledgerDocRef(input.uid, refundKey);

  return db.runTransaction(async (tx) => {
    const [userSnap, genSnap, refundSnap] = await Promise.all([
      tx.get(userRef),
      tx.get(generationRef),
      tx.get(refundRef),
    ]);

    if (refundSnap.exists) {
      return false;
    }

    const genStatus = String(genSnap.data()?.status ?? '');
    if (genStatus === 'completed' || genStatus === 'refunded') {
      return false;
    }

    const userData = userSnap.data() as { tokenBalance?: number; reservedTokens?: number } | undefined;
    const currentBalance = typeof userData?.tokenBalance === 'number' ? userData.tokenBalance : 0;
    const currentReserved =
      typeof userData?.reservedTokens === 'number' ? userData.reservedTokens : 0;

    const nextBalance = currentBalance + input.tokenCost;
    const nextReserved = Math.max(0, currentReserved - input.tokenCost);

    tx.update(userRef, {
      tokenBalance: nextBalance,
      reservedTokens: nextReserved,
      updatedAt: FieldValue.serverTimestamp(),
    });

    if (genSnap.exists) {
      tx.update(generationRef, {
        status: 'refunded',
        failureCode: input.failureCode,
        updatedAt: FieldValue.serverTimestamp(),
      });
    }

    appendLedgerEntryInTx(tx, {
      uid: input.uid,
      type: 'refund',
      amount: input.tokenCost,
      balanceAfter: nextBalance,
      referenceId: input.generationId,
      idempotencyKey: refundKey,
      metadata: {
        failureCode: input.failureCode,
      },
    });

    return true;
  });
}
