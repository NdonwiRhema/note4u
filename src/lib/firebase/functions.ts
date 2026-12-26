import { connectFunctionsEmulator, getFunctions, type Functions } from 'firebase/functions';
import { envConfig } from '@/lib/config/env';
import { getFirebaseApp } from './client';

let cachedFunctions: Functions | null = null;
let emulatorConnected = false;

export function getFirebaseFunctions(): Functions | null {
  if (cachedFunctions) return cachedFunctions;
  const app = getFirebaseApp();
  if (!app) return null;

  const fns = getFunctions(app, envConfig.functionsRegion);
  if (envConfig.useEmulators && !emulatorConnected) {
    connectFunctionsEmulator(fns, '127.0.0.1', 5001);
    emulatorConnected = true;
  }

  cachedFunctions = fns;
  return fns;
}
