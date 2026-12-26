import { Check } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ACTIVE_PRODUCTS } from '@/lib/config/products';
import { NOTE_LIMITS } from '@/lib/constants/noteTemplates';
import { ROUTES } from '@/lib/constants/routes';
import { cn } from '@/lib/utils/cn';

export function PricingPreview() {
  return (
    <section id="pricing" className="scroll-mt-20">
      <div className="mx-auto max-w-[var(--container-max)] px-4 py-16 sm:px-6 sm:py-22 lg:px-8">
        <div className="mx-auto max-w-2xl space-y-3 text-center">
          <p className="text-xs font-medium tracking-[0.16em] text-amber uppercase">
            Simple token economy
          </p>
          <h2 className="font-display text-4xl font-medium tracking-tight text-ink sm:text-5xl">
            Draft freely. Spend a token only when you render.
          </h2>
          <p className="text-[15px] leading-relaxed text-muted">
            Generating message options costs nothing. Each final 1600×1600 handwritten note image
            uses {NOTE_LIMITS.noteImageTokenCost} token, backed by transactional safety and
            automatic refunds on failed renders.
          </p>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2">
          {ACTIVE_PRODUCTS.map((product) => (
            <div
              key={product.id}
              className={cn(
                'flex flex-col rounded-[var(--radius-lg)] border bg-ivory p-6 transition-shadow hover:shadow-[var(--shadow-sm)]',
                product.featured ? 'border-amber shadow-[var(--shadow-sm)]' : 'border-border',
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-display text-2xl font-medium text-ink">{product.name}</h3>
                {product.featured && <Badge tone="amber">Popular</Badge>}
              </div>
              <p className="mt-2 min-h-[2.75rem] text-xs leading-relaxed text-muted">
                {product.description}
              </p>

              <div className="mt-5 border-y border-border py-4">
                <p className="font-display text-3xl font-medium text-ink">
                  <span className="text-xl">{product.displayPriceLabel}</span>
                </p>
                <p className="mt-1 text-xs text-muted">{product.regionalPriceLabel}</p>
                <p className="mt-1 text-xs font-medium text-wood">{product.tokenGrantLabel}</p>
              </div>

              <ul className="mt-5 flex-1 space-y-2.5 text-xs text-ink-soft">
                {product.highlights.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <Link to={ROUTES.wallet} className="mt-6">
                <Button variant={product.featured ? 'primary' : 'outline'} fullWidth size="sm">
                  View in wallet
                </Button>
              </Link>
            </div>
          ))}
        </div>

        <p className="mt-6 text-center text-xs text-muted">
          Checkout is handled securely via Polar, which selects the configured currency using your
          location.
        </p>
      </div>
    </section>
  );
}
