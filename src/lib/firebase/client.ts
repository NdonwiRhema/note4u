import { getAnalytics, isSupported, logEvent, type Analytics } from 'firebase/analytics';
import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { envConfig } from '@/lib/config/env';

let cachedApp: FirebaseApp | null = null;
let cachedAnalytics: Analytics | null = null;
let analyticsPromise: Promise<Analytics | null> | null = null;

function initializeAnalytics(app: FirebaseApp): Promise<Analytics | null> {
  if (!envConfig.firebase.measurementId || typeof window === 'undefined') {
    return Promise.resolve(null);
  }
  if (!analyticsPromise) {
    analyticsPromise = isSupported()
      .then((supported) => {
        if (!supported) return null;
        cachedAnalytics = getAnalytics(app);
        return cachedAnalytics;
      })
      .catch(() => null);
  }
  return analyticsPromise;
}

export function getFirebaseApp(): FirebaseApp | null {
  if (!envConfig.isFirebaseConfigured) {
    return null;
  }
  if (cachedApp) {
    return cachedApp;
  }
  cachedApp = getApps().length > 0 ? getApp() : initializeApp(envConfig.firebase);

  void initializeAnalytics(cachedApp);

  return cachedApp;
}

export function getFirebaseAnalytics(): Analytics | null {
  return cachedAnalytics;
}

export async function logFirebaseAnalyticsEvent(
  eventName: string,
  params?: Record<string, string | number | boolean>,
): Promise<void> {
  const app = getFirebaseApp();
  if (!app) return;
  const analytics = await initializeAnalytics(app);
  if (analytics) logEvent(analytics, eventName, params);
}
