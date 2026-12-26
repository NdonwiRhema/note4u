import { Check } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import type { ProductCatalogItem } from '@/lib/config/products';
import { cn } from '@/lib/utils/cn';

export interface TierCardProps {
  product: ProductCatalogItem;
  isCurrentTier?: boolean;
  loading?: boolean;
  onSelect: (productId: string) => void;
}

export function TierCard({ product, isCurrentTier, loading, onSelect }: TierCardProps) {
  return (
    <div
      className={cn(
        'flex flex-col rounded-[var(--radius-lg)] border bg-ivory p-5 transition-shadow hover:shadow-[var(--shadow-sm)]',
        product.featured ? 'border-amber shadow-[var(--shadow-xs)]' : 'border-border',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-display text-2xl font-medium text-ink">{product.name}</h3>
        <div className="flex items-center gap-1.5">
          {isCurrentTier && <Badge tone="success">Current</Badge>}
          {!isCurrentTier && product.featured && <Badge tone="amber">Popular</Badge>}
        </div>
      </div>

      <p className="mt-1.5 min-h-[2.5rem] text-xs leading-relaxed text-muted">
        {product.description}
      </p>

      <div className="mt-4 border-y border-border py-3.5">
        <p className="font-display text-3xl font-medium text-ink">{product.displayPriceLabel}</p>
        <p className="mt-1 text-xs font-medium text-wood">{product.tokenGrantLabel}</p>
      </div>

      <ul className="mt-4 flex-1 space-y-2 text-xs text-ink-soft">
        {product.highlights.map((highlight) => (
          <li key={highlight} className="flex items-start gap-2">
            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber" aria-hidden="true" />
            <span>{highlight}</span>
          </li>
        ))}
      </ul>

      <Button
        variant={product.featured ? 'primary' : 'outline'}
        size="sm"
        fullWidth
        loading={loading}
        className="mt-5"
        onClick={() => onSelect(product.id)}
      >
        {product.productType === 'one_time' ? 'Buy token pack' : 'Continue with plan'}
      </Button>
    </div>
  );
}
