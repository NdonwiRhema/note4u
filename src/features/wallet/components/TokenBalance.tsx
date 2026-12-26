import { Coins } from 'lucide-react';
import { cn } from '@/lib/utils/cn';
import { formatTokenCount } from '@/lib/helpers/format';

export interface TokenBalanceProps {
  balance: number;
  className?: string;
}

export function TokenBalance({ balance, className }: TokenBalanceProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border border-amber/30 bg-[var(--color-amber-soft)] px-3 py-1 text-xs font-medium text-wood',
        className,
      )}
    >
      <Coins className="h-3.5 w-3.5 text-amber" aria-hidden="true" />
      <span>{formatTokenCount(balance)}</span>
    </span>
  );
}
