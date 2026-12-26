export interface EnvConfig {
  firebase: {
    apiKey: string;
    authDomain: string;
    projectId: string;
    storageBucket: string;
    messagingSenderId: string;
    appId: string;
    measurementId?: string;
  };
  appCheckSiteKey: string | null;
  functionsRegion: string;
  useEmulators: boolean;
  polarEnvironment: 'sandbox' | 'production';
  appUrl: string;
  geminiModelOverride: string | null;
  isFirebaseConfigured: boolean;
}

const rawEnv = import.meta.env;

function readString(key: string): string {
  const value = rawEnv[key];
  return typeof value === 'string' ? value.trim() : '';
}

const measurementId = readString('VITE_FIREBASE_MEASUREMENT_ID');

const firebase = {
  apiKey: readString('VITE_FIREBASE_API_KEY'),
  authDomain: readString('VITE_FIREBASE_AUTH_DOMAIN'),
  projectId: readString('VITE_FIREBASE_PROJECT_ID'),
  storageBucket: readString('VITE_FIREBASE_STORAGE_BUCKET'),
  messagingSenderId: readString('VITE_FIREBASE_MESSAGING_SENDER_ID'),
  appId: readString('VITE_FIREBASE_APP_ID'),
  ...(measurementId ? { measurementId } : {}),
};

const isFirebaseConfigured = Boolean(
  firebase.apiKey &&
    firebase.authDomain &&
    firebase.projectId &&
    firebase.appId &&
    !firebase.apiKey.startsWith('your_') &&
    !firebase.projectId.startsWith('your-'),
);

export const envConfig: EnvConfig = {
  firebase,
  appCheckSiteKey: readString('VITE_FIREBASE_APP_CHECK_SITE_KEY') || null,
  functionsRegion: readString('VITE_FIREBASE_FUNCTIONS_REGION') || 'us-central1',
  useEmulators: readString('VITE_USE_FIREBASE_EMULATORS') === 'true',
  polarEnvironment: readString('VITE_POLAR_ENVIRONMENT') === 'production' ? 'production' : 'sandbox',
  appUrl: readString('VITE_APP_URL') || (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173'),
  geminiModelOverride: readString('VITE_GEMINI_MODEL') || null,
  isFirebaseConfigured,
};
