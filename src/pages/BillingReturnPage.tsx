import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Loader2, Clock } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { Button } from '@/components/ui/Button';
import { ROUTES } from '@/lib/constants/routes';
import { formatTokenCount } from '@/lib/helpers/format';

/**
 * Return destination after Polar checkout redirect.
 * Never trusts query params as proof of payment — waits for the server-verified
 * Firestore profile balance / ledger update triggered by the signed Polar webhook.
 */
export function BillingReturnPage() {
  const { profile } = useAuth();
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const hasConfirmedTokens = (profile?.tokenBalance ?? 0) > 0;
  const timedOut = elapsedSeconds > 20 && !hasConfirmedTokens;

  return (
    <section className="flex min-h-[65svh] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-5 rounded-[var(--radius-xl)] border border-border bg-ivory p-8 text-center shadow-[var(--shadow-sm)]">
        {hasConfirmedTokens ? (
          <>
            <CheckCircle2 className="mx-auto h-10 w-10 text-[var(--color-success)]" aria-hidden="true" />
            <h1 className="font-display text-3xl text-ink">Your balance is ready.</h1>
            <p className="text-sm leading-relaxed text-muted">
              Current server-verified balance:{' '}
              <strong className="text-ink">{formatTokenCount(profile?.tokenBalance ?? 0)}</strong>.
            </p>
          </>
        ) : timedOut ? (
          <>
            <Clock className="mx-auto h-10 w-10 text-amber" aria-hidden="true" />
            <h1 className="font-display text-3xl text-ink">Still confirming payment</h1>
            <p className="text-sm leading-relaxed text-muted">
              Polar webhooks can occasionally take a moment to arrive. Your wallet will update
              automatically once payment verification completes.
            </p>
          </>
        ) : (
          <>
            <Loader2 className="mx-auto h-10 w-10 animate-spin text-amber" aria-hidden="true" />
            <h1 className="font-display text-3xl text-ink">Verifying with Polar…</h1>
            <p className="text-sm leading-relaxed text-muted">
              We wait for the signed webhook from Polar before crediting tokens to your account.
            </p>
          </>
        )}

        <div className="flex flex-col gap-2.5 pt-2 sm:flex-row">
          <Link to={ROUTES.create} className="flex-1">
            <Button fullWidth>Write a note</Button>
          </Link>
          <Link to={ROUTES.wallet} className="flex-1">
            <Button variant="outline" fullWidth>
              View wallet
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}
