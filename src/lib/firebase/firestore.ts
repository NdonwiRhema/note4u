import { connectFirestoreEmulator, getFirestore, type Firestore } from 'firebase/firestore';
import { envConfig } from '@/lib/config/env';
import { getFirebaseApp } from './client';

let cachedDb: Firestore | null = null;
let emulatorConnected = false;

export function getFirebaseDb(): Firestore | null {
  if (cachedDb) return cachedDb;
  const app = getFirebaseApp();
  if (!app) return null;

  const db = getFirestore(app);
  if (envConfig.useEmulators && !emulatorConnected) {
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
    emulatorConnected = true;
  }

  cachedDb = db;
  return db;
}
