export type ServerTierId = 'starter' | 'creator' | 'plus' | 'studio';
export type ServerProductType = 'one_time' | 'subscription';
export type ServerGrantCadence = 'once' | 'monthly';

export interface ServerProductConfig {
  internalId: string;
  tierId: ServerTierId;
  displayName: string;
  productType: ServerProductType;
  grantCadence: ServerGrantCadence;
  /** Token grant applied ONLY after verified Polar webhook payment. Configure before launch. */
  tokenGrantAmount: number;
  /** Environment variable holding the real Polar product ID (never hardcoded). */
  polarProductIdEnvVar: string;
  active: boolean;
}

/**
 * Authoritative server-side product-to-entitlement mapping.
 * Clients only send `internalId`; Polar product IDs and token grants are strictly
 * controlled here on the backend.
 *
 * Inactive legacy mappings remain available to resolve previously created Polar orders.
 */
export const SERVER_PRODUCTS: readonly ServerProductConfig[] = [
  {
    internalId: 'tier_starter_pack',
    tierId: 'starter',
    displayName: 'Starter Pack',
    productType: 'one_time',
    grantCadence: 'once',
    tokenGrantAmount: 5,
    polarProductIdEnvVar: 'POLAR_PRODUCT_ID_STARTER',
    active: false,
  },
  {
    internalId: 'tier_creator_monthly',
    tierId: 'creator',
    displayName: 'Creator',
    productType: 'subscription',
    grantCadence: 'monthly',
    tokenGrantAmount: 15,
    polarProductIdEnvVar: 'POLAR_PRODUCT_ID_CREATOR',
    active: false,
  },
  {
    internalId: 'tier_starter_50_pack',
    tierId: 'starter',
    displayName: 'Starter Pack',
    productType: 'one_time',
    grantCadence: 'once',
    tokenGrantAmount: 50,
    polarProductIdEnvVar: 'POLAR_PRODUCT_ID_STARTER_PACK',
    active: true,
  },
  {
    internalId: 'tier_creator_500_pack',
    tierId: 'creator',
    displayName: 'Creator Pack',
    productType: 'one_time',
    grantCadence: 'once',
    tokenGrantAmount: 500,
    polarProductIdEnvVar: 'POLAR_PRODUCT_ID_CREATOR_PACK',
    active: true,
  },
  {
    internalId: 'tier_plus_monthly',
    tierId: 'plus',
    displayName: 'Plus',
    productType: 'subscription',
    grantCadence: 'monthly',
    tokenGrantAmount: 40,
    polarProductIdEnvVar: 'POLAR_PRODUCT_ID_PLUS',
    active: false,
  },
  {
    internalId: 'tier_studio_monthly',
    tierId: 'studio',
    displayName: 'Studio',
    productType: 'subscription',
    grantCadence: 'monthly',
    tokenGrantAmount: 100,
    polarProductIdEnvVar: 'POLAR_PRODUCT_ID_STUDIO',
    active: false,
  },
] as const;

export function getProductByInternalId(internalId: string): ServerProductConfig | undefined {
  return SERVER_PRODUCTS.find((p) => p.internalId === internalId && p.active);
}

export function getPolarProductId(config: ServerProductConfig): string | null {
  const value = process.env[config.polarProductIdEnvVar]?.trim();
  if (!value || value.startsWith('POLAR_PRODUCT_ID_')) return null;
  return value;
}

export function getProductByPolarId(polarProductId: string): ServerProductConfig | undefined {
  return SERVER_PRODUCTS.find((config) => getPolarProductId(config) === polarProductId);
}
