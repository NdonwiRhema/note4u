import { onSchedule } from 'firebase-functions/v2/scheduler';
import { Timestamp } from 'firebase-admin/firestore';
import { db, storage } from '../../shared/firebaseAdmin';
import { SERVER_LIMITS } from '../../config/constants';
import { logError, logInfo } from '../../shared/logging/safeLogger';
import { refundTokensForGeneration } from '../wallet/refundTokens';

/**
 * Reconciliation safety net: refunds token reservations stuck in `reserved` or
 * `processing` beyond the timeout window (e.g. from unexpected process termination).
 */
export const reconcileStaleGenerations = onSchedule('every 15 minutes', async () => {
  const cutoff = Timestamp.fromMillis(
    Date.now() - SERVER_LIMITS.staleReservationMinutes * 60 * 1000,
  );

  const staleSnap = await db
    .collectionGroup('generations')
    .where('status', 'in', ['reserved', 'processing'])
    .where('createdAt', '<', cutoff)
    .limit(50)
    .get();

  let refundedCount = 0;

  for (const docSnap of staleSnap.docs) {
    const uid = docSnap.ref.parent.parent?.id;
    const tokenCost = Number(docSnap.data().tokenCost ?? SERVER_LIMITS.noteImageTokenCost);
    if (!uid) continue;

    try {
      const refunded = await refundTokensForGeneration({
        uid,
        generationId: docSnap.id,
        tokenCost,
        failureCode: 'STALE_RESERVATION_TIMEOUT',
      });
      if (refunded) {
        refundedCount += 1;
        const storagePath = docSnap.data().storagePath;
        if (typeof storagePath === 'string') {
          try {
            await storage.bucket().file(storagePath).delete({ ignoreNotFound: true });
          } catch (cleanupError) {
            logError('reconcile.image_cleanup_failed', cleanupError, {
              uid,
              generationId: docSnap.id,
            });
          }
        }
      }
    } catch (error) {
      logError('reconcile.refund_error', error, { uid, generationId: docSnap.id });
    }
  }

  if (refundedCount > 0) {
    logInfo('reconcile.completed', { refundedCount });
  }
});
