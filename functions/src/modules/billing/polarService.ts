import { createPolar } from '@polar-sh/sdk/2026-10';

export function getPolarClient(accessToken: string) {
  const environment = process.env.POLAR_ENVIRONMENT === 'production' ? 'production' : 'sandbox';
  return createPolar({
    accessToken,
    environment,
  });
}

export function getAppUrl(): string {
  return (process.env.APP_URL?.trim() || 'http://localhost:5173').replace(/\/+$/, '');
}
