export const ROUTES = {
  home: '/',
  auth: '/auth',
  create: '/create',
  notes: '/notes',
  wallet: '/wallet',
  billingReturn: '/billing/return',
  terms: '/terms',
  privacy: '/privacy',
  contact: '/contact',
} as const;

export type AppRoute = (typeof ROUTES)[keyof typeof ROUTES];
