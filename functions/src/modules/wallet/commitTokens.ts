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
  backgroundSource: 'cache' | 'gemini' | 'fallback';
}

export async function commitTokensForGeneration(input: CommitTokensInput): Promise<number> {
  const userRef = db.collection('users').doc(input.uid);
  const generationRef = userRef.collection('generations').doc(input.generationId);

  return db.runTransaction(async (tx) => {
    const [userSnap, genSnap] = await Promise.all([tx.get(userRef), tx.get(generationRef)]);
    const userData = userSnap.data() as { tokenBalance?: number; reservedTokens?: number } | undefined;
    const currentBalance = typeof userData?.tokenBalance === 'number' ? userData.tokenBalance : 0;
    const currentReserved =
      typeof userData?.reservedTokens === 'number' ? userData.reservedTokens : 0;

    if (genSnap.exists && genSnap.data()?.status === 'completed') {
      return currentBalance;
    }

    const nextReserved = Math.max(0, currentReserved - input.tokenCost);

    tx.update(userRef, {
      reservedTokens: nextReserved,
      updatedAt: FieldValue.serverTimestamp(),
    });

    tx.update(generationRef, {
      status: 'completed',
      storagePath: input.storagePath,
      imageUrl: input.imageUrl,
      imageWidth: input.width,
      imageHeight: input.height,
      backgroundSource: input.backgroundSource,
      completedAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
      failureCode: null,
    });

    appendLedgerEntryInTx(tx, {
      uid: input.uid,
      type: 'generation_charge',
      amount: 0,
      balanceAfter: currentBalance,
      referenceId: input.generationId,
      idempotencyKey: `commit:${input.generationId}`,
      metadata: {
        tokenCost: input.tokenCost,
        backgroundSource: input.backgroundSource,
      },
    });

    return currentBalance;
  });
}
