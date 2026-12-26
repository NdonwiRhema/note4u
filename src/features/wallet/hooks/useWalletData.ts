import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  deleteSavedNoteRecord,
  fetchSavedNotes,
  fetchTokenTransactions,
} from '@/features/wallet/services/walletService';

export function useTokenTransactions(uid: string | undefined) {
  return useQuery({
    queryKey: ['token-transactions', uid],
    queryFn: () => fetchTokenTransactions(uid!),
    enabled: Boolean(uid),
  });
}

export function useSavedNotes(uid: string | undefined) {
  return useQuery({
    queryKey: ['saved-notes', uid],
    queryFn: () => fetchSavedNotes(uid!),
    enabled: Boolean(uid),
  });
}

export function useDeleteSavedNote(uid: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (generationId: string) => deleteSavedNoteRecord(uid!, generationId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['saved-notes', uid] });
    },
  });
}
