import { describe, expect, it } from 'vitest';
import { ACTIVE_PRODUCTS } from '@/lib/config/products';

describe('credit pack catalog', () => {
  it('exposes only the two repeatable one-time packs with requested localized prices and grants', () => {
    expect(ACTIVE_PRODUCTS).toHaveLength(2);
    expect(ACTIVE_PRODUCTS.map((product) => ({
      id: product.id,
      productType: product.productType,
      tokenGrantLabel: product.tokenGrantLabel,
      displayPriceLabel: product.displayPriceLabel,
      regionalPriceLabel: product.regionalPriceLabel,
    }))).toEqual([
      {
        id: 'tier_starter_50_pack',
        productType: 'one_time',
        tokenGrantLabel: '50 note credits per purchase',
        displayPriceLabel: '$10 / €10 / £10',
        regionalPriceLabel: '₹149 in India · currency localized at checkout',
      },
      {
        id: 'tier_creator_500_pack',
        productType: 'one_time',
        tokenGrantLabel: '500 note credits per purchase',
        displayPriceLabel: '$25 / €25 / £25',
        regionalPriceLabel: '₹399 in India · currency localized at checkout',
      },
    ]);
  });
});
