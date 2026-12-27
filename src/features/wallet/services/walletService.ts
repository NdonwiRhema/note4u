import {
  collection,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  doc,
  deleteDoc,
} from 'firebase/firestore';
import { getFirebaseDb } from '@/lib/firebase/firestore';
import { getFirebaseStorage } from '@/lib/firebase/storage';
import { FirebaseError } from 'firebase/app';
import { deleteObject, ref } from 'firebase/storage';
import { toDateFromUnknown } from '@/lib/helpers/format';
import type { TokenTransaction, TokenTransactionType } from '@/features/wallet/types/wallet';
import type { SavedNoteRecord, GenerationStatus } from '@/features/note-rendering/types/note';

function normalizeTxType(raw: unknown): TokenTransactionType {
  const value = String(raw ?? '');
  if (
    value === 'signup_bonus' ||
    value === 'purchase' ||
    value === 'reservation' ||
    value === 'generation_charge' ||
    value === 'refund' ||
    value === 'admin_adjustment'
  ) {
    return value;
  }
  return 'admin_adjustment';
}

function normalizeStatus(raw: unknown): GenerationStatus {
  const value = String(raw ?? '');
  if (
    value === 'pending' ||
    value === 'reserved' ||
    value === 'processing' ||
    value === 'completed' ||
    value === 'failed' ||
    value === 'refunded'
  ) {
    return value;
  }
  return 'pending';
}

export async function fetchTokenTransactions(uid: string): Promise<TokenTransaction[]> {
  const db = getFirebaseDb();
  if (!db) return [];
  const q = query(
    collection(db, 'users', uid, 'tokenTransactions'),
    orderBy('createdAt', 'desc'),
    limit(40),
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((item) => {
    const data = item.data() as Record<string, unknown>;
    return {
      id: item.id,
      type: normalizeTxType(data.type),
      amount: typeof data.amount === 'number' ? data.amount : 0,
      balanceAfter: typeof data.balanceAfter === 'number' ? data.balanceAfter : 0,
      referenceId: typeof data.referenceId === 'string' ? data.referenceId : '',
      idempotencyKey: typeof data.idempotencyKey === 'string' ? data.idempotencyKey : '',
      createdAt: toDateFromUnknown(data.createdAt),
      metadata:
        typeof data.metadata === 'object' && data.metadata !== null
          ? (data.metadata as Record<string, unknown>)
          : undefined,
    };
  });
}

export async function fetchSavedNotes(uid: string): Promise<SavedNoteRecord[]> {
  const db = getFirebaseDb();
  if (!db) return [];
  const q = query(
    collection(db, 'users', uid, 'generations'),
    orderBy('createdAt', 'desc'),
    limit(50),
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((item) => {
    const data = item.data() as Record<string, unknown>;
    return {
      id: item.id,
      requestId: typeof data.requestId === 'string' ? data.requestId : item.id,
      status: normalizeStatus(data.status),
      themeId: typeof data.themeId === 'string' ? data.themeId : 'other',
      recipientName: typeof data.recipientName === 'string' ? data.recipientName : null,
      salutation: typeof data.salutation === 'string' ? data.salutation : null,
      messageText: typeof data.messageText === 'string' ? data.messageText : '',
      closing: typeof data.closing === 'string' ? data.closing : null,
      signOff: typeof data.signOff === 'string' ? data.signOff : null,
      templateId: typeof data.templateId === 'string' ? data.templateId : 'warm-ivory-walnut',
      fontStyleId: typeof data.fontStyleId === 'string' ? data.fontStyleId : 'kalam',
      storagePath: typeof data.storagePath === 'string' ? data.storagePath : null,
      imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl : null,
      imageWidth: typeof data.imageWidth === 'number' ? data.imageWidth : null,
      imageHeight: typeof data.imageHeight === 'number' ? data.imageHeight : null,
      imageFormat: data.imageFormat === 'jpeg' ? 'jpeg' : 'png',
      tokenCost: typeof data.tokenCost === 'number' ? data.tokenCost : 1,
      createdAt: toDateFromUnknown(data.createdAt),
      completedAt: toDateFromUnknown(data.completedAt),
      failureCode: typeof data.failureCode === 'string' ? data.failureCode : null,
    };
  });
}

export async function deleteSavedNoteRecord(uid: string, generationId: string): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;
  const noteRef = doc(db, 'users', uid, 'generations', generationId);
  const noteSnapshot = await getDoc(noteRef);
  const storagePath = noteSnapshot.data()?.storagePath;

  if (typeof storagePath === 'string' && storagePath.startsWith(`users/${uid}/notes/`)) {
    const storage = getFirebaseStorage();
    if (!storage) {
      throw new Error('Firebase Storage is not configured, so the saved image could not be removed.');
    }
    try {
      await deleteObject(ref(storage, storagePath));
    } catch (error) {
      if (!(error instanceof FirebaseError) || error.code !== 'storage/object-not-found') {
        throw error;
      }
    }
  }

  await deleteDoc(noteRef);
}
