import { envConfig } from '@/lib/config/env';

/**
 * Centralized configuration for direct Gemini API message generation.
 * Update the model, token limits, and prompt version here
 * without touching feature components.
 */
export const MESSAGE_GENERATION_CONFIG = {
  model: envConfig.geminiModelOverride || 'gemini-3.8-flash',
  promptVersion: 'v1.0.0',
  defaultOptionCount: 3 as const,
  maxOutputTokens: 1200,
  maxRetries: 1,
  retryDelayMs: 650,
} as const;
