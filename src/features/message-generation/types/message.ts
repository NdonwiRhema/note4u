import type { EmotionalThemeId } from '@/lib/constants/themes';

export interface MessageOption {
  id: string;
  toneLabel: string;
  salutation: string | null;
  body: string;
  closing: string | null;
  signOff: string | null;
}

export interface MessageGenerationInput {
  recipientName?: string;
  intention: string;
  themeId: EmotionalThemeId;
  optionCount?: 3 | 4;
  variationSeed?: string;
}

export interface MessageGenerationResult {
  options: MessageOption[];
  promptVersion: string;
  model: string;
}
