export type ProductTierId = 'starter' | 'creator';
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
  regionalPriceLabel: string;
  currency: string;
  isPlaceholderPricing: boolean;
  featured?: boolean;
  active: boolean;
  highlights: readonly string[];
}

/**
 * Public display catalog for repeatable one-time token packs.
 * Authoritative Polar product IDs and token grants are enforced on the server.
 */
export const PRODUCT_CATALOG: readonly ProductCatalogItem[] = [
  {
    id: 'tier_starter_50_pack',
    tierId: 'starter',
    name: 'Starter Pack',
    description: 'A repeatable one-time pack for sharing heartfelt notes.',
    productType: 'one_time',
    grantCadence: 'once',
    tokenGrantLabel: '50 note credits per purchase',
    displayPriceLabel: '$10 / €10 / £10',
    regionalPriceLabel: '₹149 in India · currency localized at checkout',
    currency: 'USD/EUR/GBP/INR',
    isPlaceholderPricing: false,
    active: true,
    highlights: [
      'One-time purchase; buy again to refill',
      'High-res 1600×1600 PNG exports',
      'Exact handwritten text fidelity',
    ],
  },
  {
    id: 'tier_creator_500_pack',
    tierId: 'creator',
    name: 'Creator Pack',
    description: 'A larger repeatable pack for frequent note creation.',
    productType: 'one_time',
    grantCadence: 'once',
    tokenGrantLabel: '500 note credits per purchase',
    displayPriceLabel: '$25 / €25 / £25',
    regionalPriceLabel: '₹399 in India · currency localized at checkout',
    currency: 'USD/EUR/GBP/INR',
    isPlaceholderPricing: false,
    featured: true,
    active: true,
    highlights: [
      'One-time purchase; buy again to refill',
      'All paper & handwriting styles',
      'More credits for frequent note creation',
    ],
  },
] as const;

export const ACTIVE_PRODUCTS = PRODUCT_CATALOG.filter((item) => item.active);
