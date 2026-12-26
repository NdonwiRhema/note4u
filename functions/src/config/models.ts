/**
 * Centralized server-side model configuration for blank paper background generation.
 * Never place message text in the image prompt; exact text is composed separately.
 */
export const SERVER_MODELS = {
  imageGenerationModel: process.env.GEMINI_IMAGE_MODEL?.trim() || 'imagen-3.0-generate-002',
  backgroundCacheVersion: 'v1',
} as const;
