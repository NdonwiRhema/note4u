import { getGenerativeModel } from 'firebase/ai';
import { getFirebaseAi } from '@/lib/ai/firebaseAi';
import { envConfig } from '@/lib/config/env';
import { APP_ERROR_CODES, AppError } from '@/lib/constants/errorCodes';
import { MESSAGE_GENERATION_CONFIG } from '@/features/message-generation/config/modelConfig';
import {
  buildMessageGenerationPrompt,
  SYSTEM_MESSAGE_WRITING_INSTRUCTION,
} from '@/features/message-generation/prompts/messageGenerationPrompt';
import { messageOptionsResponseSchema } from '@/features/message-generation/schemas/messageOptionsSchema';
import type {
  MessageGenerationInput,
  MessageGenerationResult,
} from '@/features/message-generation/types/message';

function extractJsonObject(rawText: string): unknown {
  const trimmed = rawText.trim();
  if (!trimmed) {
    throw new AppError(
      APP_ERROR_CODES.AI_EMPTY_RESPONSE,
      'The writing assistant returned an empty response. Please try again.',
      { retryable: true },
    );
  }
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch?.[1]?.trim() ?? trimmed;
  try {
    return JSON.parse(candidate) as unknown;
  } catch {
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start >= 0 && end > start) {
      return JSON.parse(candidate.slice(start, end + 1)) as unknown;
    }
    throw new AppError(
      APP_ERROR_CODES.AI_INVALID_RESPONSE,
      'We received an unexpected format while drafting your note. Please try again.',
      { retryable: true },
    );
  }
}

export function parseAndValidateMessageOptions(rawText: string) {
  const parsedJson = extractJsonObject(rawText);
  const validation = messageOptionsResponseSchema.safeParse(parsedJson);
  if (!validation.success) {
    throw new AppError(
      APP_ERROR_CODES.AI_INVALID_RESPONSE,
      'The drafted notes did not match our quality format. Please generate another set.',
      { retryable: true },
    );
  }
  return validation.data.options;
}

export function classifyAiError(error: unknown): AppError {
  if (error instanceof AppError) {
    return error;
  }
  const rawMessage = error instanceof Error ? error.message : String(error);
  const text = rawMessage.toLowerCase();

  // Check permission / API enablement / App Check errors BEFORE rate limits,
  // because URLs like ":generateContent" contain the substring "rate".
  if (text.includes('app check') || text.includes('appcheck')) {
    return new AppError(
      APP_ERROR_CODES.AI_UNAVAILABLE,
      'App verification prevented message drafting. Refresh the page and confirm App Check settings in Firebase Console.',
      { retryable: false },
    );
  }
  if (
    /\b403\b/.test(text) ||
    text.includes('forbidden') ||
    text.includes('permission_denied') ||
    text.includes('has not been used') ||
    text.includes('is disabled') ||
    text.includes('api_key_invalid') ||
    text.includes('requests to this api')
  ) {
    const projectLabel = envConfig.firebase.projectId
      ? ` for project "${envConfig.firebase.projectId}"`
      : '';
    return new AppError(
      APP_ERROR_CODES.AI_UNAVAILABLE,
      `Firebase AI Logic returned 403 Forbidden. Enable AI Logic (Gemini Developer API) in the Firebase Console${projectLabel}, and check API key referrer restrictions if enabled.`,
      { retryable: false },
    );
  }
  if (
    /\b429\b/.test(text) ||
    /\bquota\b/.test(text) ||
    /\brate[\s_-]?limit/.test(text) ||
    /\bresource[\s_-]?exhausted\b/.test(text) ||
    text.includes('too many requests')
  ) {
    return new AppError(
      APP_ERROR_CODES.AI_RATE_LIMIT,
      'Our writing assistant is momentarily busy. Please pause a few seconds and try again.',
      { retryable: true },
    );
  }
  if (
    text.includes('failed to fetch') ||
    text.includes('networkerror') ||
    text.includes('offline') ||
    text.includes('err_internet')
  ) {
    return new AppError(
      APP_ERROR_CODES.NETWORK_ERROR,
      'We lost our connection while drafting your note. Check your internet and retry.',
      { retryable: true },
    );
  }
  return new AppError(
    APP_ERROR_CODES.AI_UNAVAILABLE,
    'We could not draft message options right now. Please try again in a moment.',
    { retryable: true },
  );
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function generateMessageOptions(input: MessageGenerationInput): Promise<MessageGenerationResult> {
  const ai = getFirebaseAi();
  if (!ai) {
    throw new AppError(
      APP_ERROR_CODES.CONFIG_MISSING,
      'Firebase AI Logic is not configured yet. Add your public Firebase keys to .env and enable Firebase AI Logic in the console.',
      { retryable: false },
    );
  }

  const model = getGenerativeModel(ai, {
    model: MESSAGE_GENERATION_CONFIG.model,
    systemInstruction: SYSTEM_MESSAGE_WRITING_INSTRUCTION,
    generationConfig: {
      temperature: MESSAGE_GENERATION_CONFIG.temperature,
      topP: MESSAGE_GENERATION_CONFIG.topP,
      maxOutputTokens: MESSAGE_GENERATION_CONFIG.maxOutputTokens,
      responseMimeType: 'application/json',
    },
  });

  const prompt = buildMessageGenerationPrompt(input);
  let lastError: AppError | null = null;

  for (let attempt = 0; attempt <= MESSAGE_GENERATION_CONFIG.maxRetries; attempt += 1) {
    try {
      const result = await model.generateContent(prompt);
      const rawText = result.response.text();
      const options = parseAndValidateMessageOptions(rawText);
      return {
        options,
        promptVersion: MESSAGE_GENERATION_CONFIG.promptVersion,
        model: MESSAGE_GENERATION_CONFIG.model,
      };
    } catch (error) {
      const classified = classifyAiError(error);
      lastError = classified;
      if (!classified.retryable || attempt === MESSAGE_GENERATION_CONFIG.maxRetries) {
        throw classified;
      }
      await wait(MESSAGE_GENERATION_CONFIG.retryDelayMs * (attempt + 1));
    }
  }

  throw (
    lastError ??
    new AppError(APP_ERROR_CODES.AI_UNAVAILABLE, 'Unable to generate message options.', {
      retryable: true,
    })
  );
}
