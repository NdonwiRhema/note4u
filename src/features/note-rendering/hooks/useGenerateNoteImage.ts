import { useMutation, useQueryClient } from '@tanstack/react-query';
import { requestNoteImageGeneration } from '@/features/note-rendering/services/noteRenderService';
import type {
  GenerateNoteImageRequest,
  GenerateNoteImageResponse,
} from '@/features/note-rendering/types/note';

export function useGenerateNoteImage() {
  const queryClient = useQueryClient();

  return useMutation<GenerateNoteImageResponse, Error, GenerateNoteImageRequest>({
    mutationFn: (payload) => requestNoteImageGeneration(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['saved-notes'] });
      void queryClient.invalidateQueries({ queryKey: ['token-transactions'] });
    },
  });
}
