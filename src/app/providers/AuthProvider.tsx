import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { envConfig } from '@/lib/config/env';
import { getFirebaseAuth } from '@/lib/firebase/auth';
import { getFirebaseDb } from '@/lib/firebase/firestore';
import { getFirebaseFunctions } from '@/lib/firebase/functions';
import { toDateFromUnknown } from '@/lib/helpers/format';
import {
  resetPassword as authResetPassword,
  signInWithEmail as authSignInWithEmail,
  signInWithGoogle as authSignInWithGoogle,
  signOutUser as authSignOutUser,
  signUpWithEmail as authSignUpWithEmail,
} from '@/features/auth/services/authService';
import type { UserProfile } from '@/features/auth/types/auth';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isConfigured: boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (displayName: string, email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function parseProfile(uid: string, data: Record<string, unknown>, fallbackUser: User): UserProfile {
  const rawBalance = typeof data.tokenBalance === 'number' ? data.tokenBalance : 0;
  const rawReserved = typeof data.reservedTokens === 'number' ? data.reservedTokens : 0;
  const rawStatus = String(data.subscriptionStatus ?? 'none');
  const subscriptionStatus =
    rawStatus === 'active' ||
    rawStatus === 'past_due' ||
    rawStatus === 'canceled' ||
    rawStatus === 'expired'
      ? rawStatus
      : 'none';
  const rawTier = String(data.tierId ?? 'free');
  const tierId =
    rawTier === 'starter' ||
    rawTier === 'creator' ||
    rawTier === 'plus' ||
    rawTier === 'studio'
      ? rawTier
      : 'free';

  return {
    uid,
    displayName:
      typeof data.displayName === 'string' && data.displayName.trim()
        ? data.displayName
        : fallbackUser.displayName ?? 'Friend',
    email: typeof data.email === 'string' ? data.email : fallbackUser.email,
    photoURL: typeof data.photoURL === 'string' ? data.photoURL : fallbackUser.photoURL,
    tokenBalance: Math.max(0, Math.floor(rawBalance)),
    reservedTokens: Math.max(0, Math.floor(rawReserved)),
    subscriptionStatus,
    tierId,
    activeProductId: typeof data.activeProductId === 'string' ? data.activeProductId : null,
    activeSubscriptionId:
      typeof data.activeSubscriptionId === 'string' ? data.activeSubscriptionId : null,
    createdAt: toDateFromUnknown(data.createdAt),
    updatedAt: toDateFromUnknown(data.updatedAt),
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(envConfig.isFirebaseConfigured);

  useEffect(() => {
    const auth = getFirebaseAuth();
    if (!auth) {
      setLoading(false);
      return;
    }

    let unsubscribeProfile: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, (firebaseUser) => {
      if (unsubscribeProfile) {
        unsubscribeProfile();
        unsubscribeProfile = null;
      }

      setUser(firebaseUser);
      if (!firebaseUser) {
        setProfile(null);
        setLoading(false);
        return;
      }

      // Ensure server-managed profile document exists (safe idempotent callable).
      const functions = getFirebaseFunctions();
      if (functions) {
        const ensureProfile = httpsCallable(functions, 'ensureUserProfile');
        void ensureProfile({}).catch(() => {
          // Non-fatal: Auth trigger may also create the profile document.
        });
      }

      const db = getFirebaseDb();
      if (!db) {
        setProfile(parseProfile(firebaseUser.uid, {}, firebaseUser));
        setLoading(false);
        return;
      }

      const profileRef = doc(db, 'users', firebaseUser.uid);
      unsubscribeProfile = onSnapshot(
        profileRef,
        (snapshot) => {
          if (snapshot.exists()) {
            setProfile(
              parseProfile(
                firebaseUser.uid,
                snapshot.data() as Record<string, unknown>,
                firebaseUser,
              ),
            );
          } else {
            setProfile(parseProfile(firebaseUser.uid, {}, firebaseUser));
          }
          setLoading(false);
        },
        () => {
          setProfile(parseProfile(firebaseUser.uid, {}, firebaseUser));
          setLoading(false);
        },
      );
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeProfile) unsubscribeProfile();
    };
  }, []);

  const signInWithGoogle = useCallback(async () => {
    await authSignInWithGoogle();
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    await authSignInWithEmail(email, password);
  }, []);

  const signUpWithEmail = useCallback(
    async (displayName: string, email: string, password: string) => {
      await authSignUpWithEmail(displayName, email, password);
    },
    [],
  );

  const resetPassword = useCallback(async (email: string) => {
    await authResetPassword(email);
  }, []);

  const signOut = useCallback(async () => {
    await authSignOutUser();
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      loading,
      isConfigured: envConfig.isFirebaseConfigured,
      signInWithGoogle,
      signInWithEmail,
      signUpWithEmail,
      resetPassword,
      signOut,
    }),
    [
      user,
      profile,
      loading,
      signInWithGoogle,
      signInWithEmail,
      signUpWithEmail,
      resetPassword,
      signOut,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
