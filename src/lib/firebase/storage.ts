import {
  connectStorageEmulator,
  getStorage,
  type FirebaseStorage,
} from 'firebase/storage';
import { envConfig } from '@/lib/config/env';
import { getFirebaseApp } from './client';

let cachedStorage: FirebaseStorage | null = null;
let emulatorConnected = false;

export function getFirebaseStorage(): FirebaseStorage | null {
  if (cachedStorage) return cachedStorage;
  const app = getFirebaseApp();
  if (!app) return null;

  const storage = getStorage(app);
  if (envConfig.useEmulators && !emulatorConnected) {
    connectStorageEmulator(storage, '127.0.0.1', 9199);
    emulatorConnected = true;
  }

  cachedStorage = storage;
  return storage;
}
