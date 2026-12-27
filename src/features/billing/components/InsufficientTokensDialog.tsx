import { Link } from 'react-router-dom';
import { Coins, ArrowRight } from 'lucide-react';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/feedback/ToastProvider';
import { TierCard } from './TierCard';
import { logFirebaseAnalyticsEvent } from '@/lib/firebase/client';
import { ACTIVE_PRODUCTS } from '@/lib/config/products';
import { ROUTES } from '@/lib/constants/routes';
import { formatTokenCount } from '@/lib/helpers/format';

export interface InsufficientTokensDialogProps {
  open: boolean;
  onClose: () => void;
  currentBalance: number;
  requiredTokens: number;
}

export function InsufficientTokensDialog({
  open,
  onClose,
  currentBalance,
  requiredTokens,
}: InsufficientTokensDialogProps) {
  const { pushToast } = useToast();

  const handlePaymentOptionClick = (productId: string) => {
    const product = ACTIVE_PRODUCTS.find((item) => item.id === productId);
    void logFirebaseAnalyticsEvent('payment_option_clicked', {
      product_id: productId,
      tier: product?.tierId ?? 'unknown',
    });
    pushToast({
      tone: 'info',
      title: 'Payments are coming soon',
      description: 'We are actively working to enable purchases and upgrades.',
    });
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="You need more tokens to render"
      description={`This note takes ${formatTokenCount(requiredTokens)}, and your balance is ${formatTokenCount(currentBalance)}.`}
      maxWidthClass="max-w-3xl"
    >
      <div className="space-y-5">
        <div className="flex items-center gap-2.5 rounded-[var(--radius-md)] border border-amber/30 bg-[var(--color-amber-soft)] px-4 py-3 text-xs text-wood">
          <Coins className="h-4 w-4 shrink-0 text-amber" aria-hidden="true" />
          <span>
            Your drafted message stays safely here. Payments and upgrades are not available yet;
            we are actively working on them.
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {ACTIVE_PRODUCTS.slice(0, 2).map((product) => (
            <TierCard
              key={product.id}
              product={product}
              onSelect={handlePaymentOptionClick}
            />
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <Link
            to={ROUTES.wallet}
            onClick={onClose}
            className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-medium text-ink hover:text-amber"
          >
            See credit packs & token history
            <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </Link>
          <Button variant="ghost" size="sm" onClick={onClose}>
            Keep editing
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
