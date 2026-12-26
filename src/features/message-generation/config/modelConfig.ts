import { envConfig } from '@/lib/config/env';

/**
 * Centralized Gemini client-side model configuration for Firebase AI Logic.
 * Update model names, temperature, token limits, and prompt version here
 * without touching feature components.
 */
export const MESSAGE_GENERATION_CONFIG = {
  model: envConfig.geminiModelOverride || 'gemini-2.5-flash',
  promptVersion: 'v1.0.0',
  defaultOptionCount: 3 as const,
  temperature: 0.72,
  topP: 0.9,
  maxOutputTokens: 1200,
  maxRetries: 1,
  retryDelayMs: 650,
} as const;
