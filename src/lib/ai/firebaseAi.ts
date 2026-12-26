import { getAI, GoogleAIBackend, type AI } from 'firebase/ai';
import { getFirebaseAppCheck } from '@/lib/firebase/appCheck';
import { getFirebaseApp } from '@/lib/firebase/client';

let cachedAi: AI | null = null;

/**
 * Initializes the supported Firebase AI Logic client SDK backed by the Gemini Developer API.
 * App Check is initialized beforehand when configured so production calls are attested.
 * No privileged Gemini API key is embedded in browser code.
 */
export function getFirebaseAi(): AI | null {
  if (cachedAi) return cachedAi;
  const app = getFirebaseApp();
  if (!app) return null;

  getFirebaseAppCheck();
  cachedAi = getAI(app, { backend: new GoogleAIBackend() });
  return cachedAi;
}
