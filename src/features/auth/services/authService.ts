import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { APP_ERROR_CODES, AppError } from '@/lib/constants/errorCodes';
import { createGoogleProvider, getFirebaseAuth } from '@/lib/firebase/auth';
import { ensureUserProfile } from './userProfileService';

function requireAuth() {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new AppError(
      APP_ERROR_CODES.CONFIG_MISSING,
      'Firebase authentication is not configured yet. Add your public Firebase keys to .env to sign in.',
    );
  }
  return auth;
}

export async function signInWithGoogle(): Promise<void> {
  const auth = requireAuth();
  await signInWithPopup(auth, createGoogleProvider());
}

export async function signInWithEmail(email: string, password: string): Promise<void> {
  const auth = requireAuth();
  await signInWithEmailAndPassword(auth, email, password);
}

export async function signUpWithEmail(
  displayName: string,
  email: string,
  password: string,
): Promise<void> {
  const auth = requireAuth();
  const credential = await createUserWithEmailAndPassword(auth, email, password);
  if (displayName.trim()) {
    await updateProfile(credential.user, { displayName: displayName.trim() });
  }
  await ensureUserProfile(credential.user);
}

export async function resetPassword(email: string): Promise<void> {
  const auth = requireAuth();
  await sendPasswordResetEmail(auth, email);
}

export async function signOutUser(): Promise<void> {
  const auth = getFirebaseAuth();
  if (!auth) return;
  await signOut(auth);
}
