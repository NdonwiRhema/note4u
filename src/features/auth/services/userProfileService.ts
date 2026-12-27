import { doc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { APP_ERROR_CODES, AppError } from '@/lib/constants/errorCodes';
import { getFirebaseDb } from '@/lib/firebase/firestore';

const SIGNUP_BONUS_TOKENS = 5;

export async function ensureUserProfile(user: {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
}): Promise<void> {
  const db = getFirebaseDb();
  if (!db) {
    throw new AppError(
      APP_ERROR_CODES.CONFIG_MISSING,
      'Firestore is not configured, so your account could not be initialized.',
    );
  }

  const userRef = doc(db, 'users', user.uid);
  const bonusRef = doc(userRef, 'tokenTransactions', 'signup_bonus');

  try {
    await runTransaction(db, async (transaction) => {
      const userSnapshot = await transaction.get(userRef);
      if (userSnapshot.exists()) return;

      const timestamp = serverTimestamp();
      transaction.set(userRef, {
        uid: user.uid,
        displayName: user.displayName?.trim().slice(0, 80) || 'Friend',
        email: user.email,
        photoURL: user.photoURL,
        tokenBalance: SIGNUP_BONUS_TOKENS,
        reservedTokens: 0,
        subscriptionStatus: 'none',
        polarCustomerId: null,
        activeProductId: null,
        activeSubscriptionId: null,
        tierId: 'free',
        createdAt: timestamp,
        updatedAt: timestamp,
      });
      transaction.set(bonusRef, {
        type: 'signup_bonus',
        amount: SIGNUP_BONUS_TOKENS,
        balanceAfter: SIGNUP_BONUS_TOKENS,
        referenceId: 'signup_bonus',
        idempotencyKey: 'signup_bonus',
        createdAt: timestamp,
        metadata: {},
      });
    });
  } catch (error) {
    const errorCode =
      typeof error === 'object' && error !== null && 'code' in error ? error.code : null;
    if (errorCode === 'permission-denied') {
      throw new AppError(
        APP_ERROR_CODES.UNKNOWN,
        'Firestore denied account setup. Deploy the current firestore.rules to the Firebase project configured for this app, then sign in again.',
        { retryable: true },
      );
    }
    throw error;
  }
}
