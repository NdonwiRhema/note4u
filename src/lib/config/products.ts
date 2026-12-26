export type ProductTierId = 'starter' | 'creator' | 'plus' | 'studio';
export type ProductType = 'one_time' | 'subscription';
export type GrantCadence = 'once' | 'monthly';

export interface ProductCatalogItem {
  id: string;
  tierId: ProductTierId;
  name: string;
  description: string;
  productType: ProductType;
  grantCadence: GrantCadence;
  tokenGrantLabel: string;
  displayPriceLabel: string;
  currency: string;
  isPlaceholderPricing: boolean;
  featured?: boolean;
  active: boolean;
  highlights: readonly string[];
}

/**
 * Public display catalog for token packs and subscriptions.
 * Authoritative Polar product IDs, prices, and token grants are enforced strictly
 * on the server in `functions/src/config/products.ts`.
 * Replace placeholder pricing labels once Polar products are finalized.
 */
export const PRODUCT_CATALOG: readonly ProductCatalogItem[] = [
  {
    id: 'tier_starter_pack',
    tierId: 'starter',
    name: 'Starter Pack',
    description: 'A single-purchase pack for sharing a few heartfelt notes this season.',
    productType: 'one_time',
    grantCadence: 'once',
    tokenGrantLabel: '5 note tokens (placeholder)',
    displayPriceLabel: '$—',
    currency: 'USD',
    isPlaceholderPricing: true,
    active: true,
    highlights: [
      'One-time purchase, no renewal',
      'High-res 1600×1600 PNG exports',
      'Exact handwritten text fidelity',
    ],
  },
  {
    id: 'tier_creator_monthly',
    tierId: 'creator',
    name: 'Creator',
    description: 'For sending thoughtful notes across birthdays, milestones, and holidays.',
    productType: 'subscription',
    grantCadence: 'monthly',
    tokenGrantLabel: '15 tokens / month (placeholder)',
    displayPriceLabel: '$— / mo',
    currency: 'USD',
    isPlaceholderPricing: true,
    featured: true,
    active: true,
    highlights: [
      'Monthly token allowance via Polar',
      'All paper & handwriting styles',
      'Cancel anytime from billing',
    ],
  },
  {
    id: 'tier_plus_monthly',
    tierId: 'plus',
    name: 'Plus',
    description: 'Generous monthly allowance for close circles, communities, and teams.',
    productType: 'subscription',
    grantCadence: 'monthly',
    tokenGrantLabel: '40 tokens / month (placeholder)',
    displayPriceLabel: '$— / mo',
    currency: 'USD',
    isPlaceholderPricing: true,
    active: true,
    highlights: [
      'Larger monthly token allowance',
      'Priority background generation',
      'Saved note archive & re-downloads',
    ],
  },
  {
    id: 'tier_studio_monthly',
    tierId: 'studio',
    name: 'Studio',
    description: 'Built for studios, hosts, and small brands crafting personal keepsakes.',
    productType: 'subscription',
    grantCadence: 'monthly',
    tokenGrantLabel: '100 tokens / month (placeholder)',
    displayPriceLabel: '$— / mo',
    currency: 'USD',
    isPlaceholderPricing: true,
    active: true,
    highlights: [
      'Highest monthly token allowance',
      'Full commercial-safe font rendering',
      'Dedicated audit ledger history',
    ],
  },
] as const;

export const ACTIVE_PRODUCTS = PRODUCT_CATALOG.filter((item) => item.active);
