import { HttpsError } from 'firebase-functions/v2/https';
import { FieldValue } from 'firebase-admin/firestore';
import { db } from '../firebaseAdmin';

/**
 * Enforces a fixed-window per-user rate limit inside Firestore so expensive
 * callable endpoints (image generation, checkout creation) cannot be abused.
 */
export async function enforceRateLimit(
  uid: string,
  bucket: string,
  maxRequests: number,
  windowSeconds = 60,
): Promise<void> {
  const bucketRef = db.collection('users').doc(uid).collection('rateLimits').doc(bucket);
  const nowMs = Date.now();
  const windowMs = windowSeconds * 1000;

  await db.runTransaction(async (tx) => {
    const snap = await tx.get(bucketRef);
    const data = snap.data() as { windowStartMs?: number; count?: number } | undefined;

    if (!data || typeof data.windowStartMs !== 'number' || nowMs - data.windowStartMs >= windowMs) {
      tx.set(bucketRef, {
        windowStartMs: nowMs,
        count: 1,
        updatedAt: FieldValue.serverTimestamp(),
      });
      return;
    }

    const currentCount = typeof data.count === 'number' ? data.count : 0;
    if (currentCount >= maxRequests) {
      throw new HttpsError(
        'resource-exhausted',
        'Too many requests in a short time. Please pause briefly and try again.',
      );
    }

    tx.update(bucketRef, {
      count: currentCount + 1,
      updatedAt: FieldValue.serverTimestamp(),
    });
  });
}
