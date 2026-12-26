import { getAnalytics, isSupported, type Analytics } from 'firebase/analytics';
import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { envConfig } from '@/lib/config/env';

let cachedApp: FirebaseApp | null = null;
let analyticsInitStarted = false;
let cachedAnalytics: Analytics | null = null;

export function getFirebaseApp(): FirebaseApp | null {
  if (!envConfig.isFirebaseConfigured) {
    return null;
  }
  if (cachedApp) {
    return cachedApp;
  }
  cachedApp = getApps().length > 0 ? getApp() : initializeApp(envConfig.firebase);

  if (
    !analyticsInitStarted &&
    envConfig.firebase.measurementId &&
    typeof window !== 'undefined'
  ) {
    analyticsInitStarted = true;
    void isSupported()
      .then((supported) => {
        if (supported && cachedApp) {
          cachedAnalytics = getAnalytics(cachedApp);
        }
      })
      .catch(() => {
        // Non-fatal in environments where analytics is blocked or unsupported
      });
  }

  return cachedApp;
}

export function getFirebaseAnalytics(): Analytics | null {
  return cachedAnalytics;
}
