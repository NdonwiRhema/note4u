import { useState } from 'react';
import { Coins, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { Badge } from '@/components/ui/Badge';
import { useToast } from '@/components/feedback/ToastProvider';
import { useTokenTransactions } from '@/features/wallet/hooks/useWalletData';
import { TokenTransactionList } from '@/features/wallet/components/TokenTransactionList';
import { TierCard } from '@/features/billing/components/TierCard';
import { createPolarCheckoutSession } from '@/features/billing/services/billingService';
import { ACTIVE_PRODUCTS } from '@/lib/config/products';
import { formatTokenCount } from '@/lib/helpers/format';

export function WalletPage() {
  const { user, profile } = useAuth();
  const { pushToast } = useToast();
  const { data: transactions = [], isLoading } = useTokenTransactions(user?.uid);
  const [checkoutLoadingId, setCheckoutLoadingId] = useState<string | null>(null);

  const handleCheckout = async (productId: string) => {
    setCheckoutLoadingId(productId);
    try {
      const session = await createPolarCheckoutSession(productId);
      window.location.assign(session.checkoutUrl);
    } catch (error) {
      pushToast({
        tone: 'error',
        title: 'Could not open checkout',
        description:
          error instanceof Error
            ? error.message
            : 'Verify Polar secrets and product IDs in Firebase Functions.',
      });
    } finally {
      setCheckoutLoadingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-[var(--container-max)] space-y-10 px-4 py-10 sm:px-6 lg:px-8">
      {/* Balance Summary */}
      <section className="flex flex-col justify-between gap-6 rounded-[var(--radius-xl)] border border-border bg-ivory p-6 shadow-[var(--shadow-xs)] sm:flex-row sm:items-center sm:p-8">
        <div className="space-y-2">
          <p className="text-xs font-medium tracking-[0.14em] text-amber uppercase">
            Wallet & billing
          </p>
          <div className="flex items-center gap-3">
            <Coins className="h-7 w-7 text-amber" aria-hidden="true" />
            <h1 className="font-display text-4xl font-medium text-ink sm:text-5xl">
              {formatTokenCount(profile?.tokenBalance ?? 0)}
            </h1>
          </div>
          <p className="text-sm text-muted">
            Current tier:{' '}
            <span className="font-medium text-ink capitalize">{profile?.tierId ?? 'free'}</span>
            {profile?.subscriptionStatus && profile.subscriptionStatus !== 'none' && (
              <>
                {' '}
                · <Badge tone={profile.subscriptionStatus === 'active' ? 'success' : 'warning'}>{profile.subscriptionStatus}</Badge>
              </>
            )}
          </p>
        </div>

        <div className="flex max-w-xs items-start gap-2.5 rounded-[var(--radius-md)] border border-border bg-paper/80 p-3.5 text-xs leading-relaxed text-muted">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-success)]" aria-hidden="true" />
          <span>
            Balances and purchases are verified exclusively by our server through Polar webhooks.
          </span>
        </div>
      </section>

      {/* Plans & Token Packs */}
      <section className="space-y-4">
        <div className="space-y-1">
          <h2 className="font-display text-3xl font-medium text-ink">Token packs & plans</h2>
          <p className="text-sm text-muted">
            Choose a one-time pack or a recurring monthly allowance. Replace placeholder prices
            once Polar products are connected.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {ACTIVE_PRODUCTS.map((product) => (
            <TierCard
              key={product.id}
              product={product}
              isCurrentTier={profile?.tierId === product.tierId && profile.subscriptionStatus === 'active'}
              loading={checkoutLoadingId === product.id}
              onSelect={(id) => void handleCheckout(id)}
            />
          ))}
        </div>
      </section>

      {/* Ledger */}
      <section className="space-y-4">
        <div className="space-y-1">
          <h2 className="font-display text-3xl font-medium text-ink">Token activity ledger</h2>
          <p className="text-sm text-muted">
            An immutable audit trail of purchases, render holds, completed charges, and refunds.
          </p>
        </div>
        <TokenTransactionList transactions={transactions} loading={isLoading} />
      </section>
    </div>
  );
}
