import { ArrowDownLeft, ArrowUpRight, CheckCircle2, RotateCcw } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { formatDateTime } from '@/lib/helpers/format';
import type { TokenTransaction, TokenTransactionType } from '@/features/wallet/types/wallet';

const TX_META: Record<
  TokenTransactionType,
  { label: string; icon: typeof ArrowUpRight; tone: 'neutral' | 'amber' | 'success' | 'warning' }
> = {
  signup_bonus: { label: 'Welcome tokens', icon: ArrowDownLeft, tone: 'success' },
  purchase: { label: 'Tokens added', icon: ArrowDownLeft, tone: 'success' },
  reservation: { label: 'Note render hold', icon: ArrowUpRight, tone: 'amber' },
  generation_charge: { label: 'Render finalized', icon: CheckCircle2, tone: 'neutral' },
  refund: { label: 'Reservation refunded', icon: RotateCcw, tone: 'warning' },
  admin_adjustment: { label: 'Balance adjustment', icon: CheckCircle2, tone: 'neutral' },
};

export function TokenTransactionList({
  transactions,
  loading,
}: {
  transactions: TokenTransaction[];
  loading: boolean;
}) {
  if (loading) {
    return (
      <div className="space-y-2.5">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-14 animate-pulse rounded-[var(--radius-md)] border border-border bg-bg-muted/60"
          />
        ))}
      </div>
    );
  }

  if (transactions.length === 0) {
    return (
      <div className="rounded-[var(--radius-md)] border border-dashed border-border-strong bg-paper/60 px-5 py-8 text-center">
        <p className="text-sm font-medium text-ink">No token activity yet</p>
        <p className="mt-1 text-xs text-muted">
          Purchases, note reservations, and automatic refunds will appear here as an audit log.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-[var(--radius-lg)] border border-border bg-ivory">
      <ul className="divide-y divide-border">
        {transactions.map((tx) => {
          const meta = TX_META[tx.type];
          const Icon = meta.icon;
          const sign = tx.amount > 0 ? `+${tx.amount}` : tx.amount === 0 ? '0' : String(tx.amount);
          return (
            <li
              key={tx.id}
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 text-sm"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-bg-muted text-wood">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-ink">{meta.label}</span>
                    <Badge tone={meta.tone} className="text-[11px]">
                      {tx.type.replace('_', ' ')}
                    </Badge>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-muted">
                    {formatDateTime(tx.createdAt)}
                  </p>
                </div>
              </div>

              <div className="text-right">
                <p
                  className={
                    tx.amount > 0
                      ? 'font-semibold text-[var(--color-success)]'
                      : tx.amount < 0
                        ? 'font-semibold text-ink'
                        : 'font-medium text-muted'
                  }
                >
                  {sign}
                </p>
                <p className="text-[11px] text-muted">Balance: {tx.balanceAfter}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
