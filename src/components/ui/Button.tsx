import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils/cn';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'outline' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-ink text-ivory hover:bg-ink-soft active:scale-[0.99] shadow-xs disabled:bg-ink/40 disabled:text-ivory/80',
  secondary:
    'bg-amber text-ivory hover:bg-amber-hover active:scale-[0.99] shadow-xs disabled:bg-amber/45',
  outline:
    'border border-border-strong bg-ivory/80 text-ink hover:bg-bg-muted hover:border-muted/50 disabled:opacity-50',
  ghost: 'bg-transparent text-ink hover:bg-bg-muted/80 disabled:opacity-45',
  danger:
    'bg-[var(--color-danger)] text-white hover:opacity-90 disabled:opacity-50',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'min-h-9 px-3.5 py-2 text-sm rounded-[var(--radius-sm)] gap-1.5',
  md: 'min-h-11 px-5 py-2.5 text-sm rounded-[var(--radius-md)] gap-2',
  lg: 'min-h-12 px-6 py-3 text-[15px] rounded-[var(--radius-md)] gap-2.5',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      loading = false,
      fullWidth = false,
      disabled,
      type = 'button',
      children,
      ...props
    },
    ref,
  ) => {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || loading}
        className={cn(
          'inline-flex shrink-0 cursor-pointer items-center justify-center whitespace-nowrap font-medium leading-none transition-all duration-150 select-none disabled:cursor-not-allowed [&_svg]:shrink-0',
          variantClasses[variant],
          sizeClasses[size],
          fullWidth && 'w-full',
          className,
        )}
        {...props}
      >
        {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {children}
      </button>
    );
  },
);

Button.displayName = 'Button';
