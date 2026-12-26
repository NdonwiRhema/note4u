import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils/cn';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  elevated?: boolean;
}

export function Card({ className, elevated = false, ...props }: CardProps) {
  return (
    <div
      className={cn(
        'rounded-[var(--radius-lg)] border border-border bg-ivory',
        elevated ? 'shadow-[var(--shadow-md)]' : 'shadow-[var(--shadow-xs)]',
        className,
      )}
      {...props}
    />
  );
}
