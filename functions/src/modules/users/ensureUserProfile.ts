import { FieldValue } from 'firebase-admin/firestore';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { db } from '../../shared/firebaseAdmin';
import { shouldEnforceAppCheck } from '../../shared/utils/ids';
import { logInfo } from '../../shared/logging/safeLogger';

/**
 * Idempotently creates the user's Firestore profile document on first sign-in.
 * Works cleanly with Firebase Auth v2 client flows without requiring legacy v1 Auth triggers.
 * Only initializes non-privileged defaults (tokenBalance = 0, tierId = 'free').
 */
export const ensureUserProfile = onCall(
  {
    enforceAppCheck: shouldEnforceAppCheck(),
    cors: true,
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Authentication required.');
    }

    const uid = request.auth.uid;
    const token = request.auth.token;
    const userRef = db.collection('users').doc(uid);

    const created = await db.runTransaction(async (tx) => {
      const snap = await tx.get(userRef);
      if (snap.exists) {
        return false;
      }

      tx.set(userRef, {
        uid,
        displayName: typeof token.name === 'string' && token.name.trim() ? token.name.trim().slice(0, 80) : 'Friend',
        email: typeof token.email === 'string' ? token.email : null,
        photoURL: typeof token.picture === 'string' ? token.picture : null,
        tokenBalance: 0,
        reservedTokens: 0,
        subscriptionStatus: 'none',
        polarCustomerId: null,
        activeProductId: null,
        activeSubscriptionId: null,
        tierId: 'free',
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });
      return true;
    });

    if (created) {
      logInfo('user.profile_created', { uid });
    }

    return { ok: true, created };
  },
);
