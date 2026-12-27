import { HttpsError } from 'firebase-functions/v2/https';
import { FieldValue } from 'firebase-admin/firestore';
import { db } from '../../shared/firebaseAdmin';
import { appendLedgerEntryInTx } from './ledgerService';

export interface CommitTokensInput {
  uid: string;
  generationId: string;
  tokenCost: number;
  storagePath: string;
  imageUrl: string;
  width: number;
  height: number;
  imageFormat: 'png' | 'jpeg';
}

export async function commitTokensForGeneration(input: CommitTokensInput): Promise<number> {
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
    const currentBalance = typeof userData?.tokenBalance === 'number' ? userData.tokenBalance : 0;
    const currentReserved =
      typeof userData?.reservedTokens === 'number' ? userData.reservedTokens : 0;
    const generationData = generationSnapshot.data();

    if (generationData?.status === 'completed') return currentBalance;
    if (generationData?.status !== 'reserved' || !userSnapshot.exists) {
      throw new HttpsError('failed-precondition', 'This note reservation is no longer active.');
    }

    transaction.update(userRef, {
      reservedTokens: Math.max(0, currentReserved - input.tokenCost),
      updatedAt: FieldValue.serverTimestamp(),
    });
    transaction.update(generationRef, {
      status: 'completed',
      storagePath: input.storagePath,
      imageUrl: input.imageUrl,
      imageWidth: input.width,
      imageHeight: input.height,
      imageFormat: input.imageFormat,
      completedAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
      failureCode: null,
    });
    appendLedgerEntryInTx(transaction, {
      uid: input.uid,
      type: 'generation_charge',
      amount: 0,
      balanceAfter: currentBalance,
      referenceId: input.generationId,
      idempotencyKey: `commit:${input.generationId}`,
      metadata: { imageFormat: input.imageFormat, tokenCost: input.tokenCost },
    });

    return currentBalance;
  });
}
