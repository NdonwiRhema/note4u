import { useMutation, useQueryClient } from '@tanstack/react-query';
import { requestNoteImageGeneration } from '@/features/note-rendering/services/noteRenderService';
import type { GeneratedNoteImage } from '@/features/note-rendering/types/note';
import type { GenerateNoteImageInput } from '@/features/note-rendering/services/noteRenderService';

export function useGenerateNoteImage() {
  const queryClient = useQueryClient();

  return useMutation<GeneratedNoteImage, Error, GenerateNoteImageInput>({
    mutationFn: (input) => requestNoteImageGeneration(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['saved-notes'] });
      void queryClient.invalidateQueries({ queryKey: ['token-transactions'] });
    },
  });
}
