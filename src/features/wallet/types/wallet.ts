export type TokenTransactionType =
  | 'signup_bonus'
  | 'purchase'
  | 'reservation'
  | 'generation_charge'
  | 'refund'
  | 'admin_adjustment';

export interface TokenTransaction {
  id: string;
  type: TokenTransactionType;
  amount: number;
  balanceAfter: number;
  referenceId: string;
  idempotencyKey: string;
  createdAt: Date | null;
  metadata?: Record<string, unknown>;
}
