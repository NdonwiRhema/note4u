import { FieldValue, type Transaction } from 'firebase-admin/firestore';
import { db } from '../../shared/firebaseAdmin';

export type LedgerEntryType =
  | 'signup_bonus'
  | 'purchase'
  | 'reservation'
  | 'generation_charge'
  | 'refund'
  | 'admin_adjustment';

export interface AppendLedgerInput {
  uid: string;
  type: LedgerEntryType;
  amount: number;
  balanceAfter: number;
  referenceId: string;
  idempotencyKey: string;
  metadata?: Record<string, string | number | boolean>;
}

export function ledgerDocRef(uid: string, idempotencyKey: string) {
  const safeId = idempotencyKey.replace(/[^a-zA-Z0-9:_-]/g, '_').slice(0, 120);
  return db.collection('users').doc(uid).collection('tokenTransactions').doc(safeId);
}

export function appendLedgerEntryInTx(tx: Transaction, input: AppendLedgerInput): void {
  const ref = ledgerDocRef(input.uid, input.idempotencyKey);
  tx.set(ref, {
    type: input.type,
    amount: input.amount,
    balanceAfter: input.balanceAfter,
    referenceId: input.referenceId,
    idempotencyKey: input.idempotencyKey,
    createdAt: FieldValue.serverTimestamp(),
    metadata: input.metadata ?? {},
  });
}
