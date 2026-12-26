import { initializeAppCheck, ReCaptchaV3Provider, type AppCheck } from 'firebase/app-check';
import { envConfig } from '@/lib/config/env';
import { getFirebaseApp } from './client';

let cachedAppCheck: AppCheck | null = null;

/**
 * Initializes Firebase App Check when a public reCAPTCHA v3 site key is configured.
 * In local emulator development, App Check debug tokens can be enabled via browser global
 * (`self.FIREBASE_APPCHECK_DEBUG_TOKEN = true`) before boot.
 */
export function getFirebaseAppCheck(): AppCheck | null {
  if (cachedAppCheck) return cachedAppCheck;
  const app = getFirebaseApp();
  if (!app || !envConfig.appCheckSiteKey) {
    return null;
  }
  if (typeof window === 'undefined') {
    return null;
  }
  cachedAppCheck = initializeAppCheck(app, {
    provider: new ReCaptchaV3Provider(envConfig.appCheckSiteKey),
    isTokenAutoRefreshEnabled: true,
  });
  return cachedAppCheck;
}
