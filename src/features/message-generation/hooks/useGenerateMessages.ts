import { useMutation } from '@tanstack/react-query';
import { generateMessageOptions } from '@/features/message-generation/services/geminiMessageService';
import type {
  MessageGenerationInput,
  MessageGenerationResult,
} from '@/features/message-generation/types/message';

export function useGenerateMessages() {
  return useMutation<MessageGenerationResult, Error, MessageGenerationInput>({
    mutationFn: (input) => generateMessageOptions(input),
  });
}
