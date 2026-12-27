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
  if (/\b(400|401|403|404)\b/.test(text) || text.includes('api key')) {
    return new AppError(
      APP_ERROR_CODES.AI_UNAVAILABLE,
      'The Gemini API rejected the request. Check that the Google AI Studio key is valid, the model is available, and the key restrictions allow this site.',
      { retryable: false },
    );
  }
  if (
    text.includes('failed to fetch') ||
    text.includes('networkerror') ||
    text.includes('offline') ||
    text.includes('err_internet') ||
    (error instanceof Error && error.name === 'AbortError')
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function extractCandidateText(payload: unknown): string {
  if (!isRecord(payload) || !Array.isArray(payload.candidates)) return '';
  const firstCandidate = payload.candidates[0];
  if (!isRecord(firstCandidate) || !isRecord(firstCandidate.content)) return '';
  if (!Array.isArray(firstCandidate.content.parts)) return '';

  return firstCandidate.content.parts
    .map((part) =>
      isRecord(part) && part.thought !== true && typeof part.text === 'string' ? part.text : '',
    )
    .filter(Boolean)
    .join('\n');
}

async function requestGeminiContent(prompt: string): Promise<string> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 60_000);
  let response: Response;
  try {
    response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(MESSAGE_GENERATION_CONFIG.model)}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': envConfig.geminiApiKey,
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: SYSTEM_MESSAGE_WRITING_INSTRUCTION }],
          },
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            maxOutputTokens: MESSAGE_GENERATION_CONFIG.maxOutputTokens,
            responseMimeType: 'application/json',
          },
        }),
        signal: controller.signal,
      },
    );
  } finally {
    clearTimeout(timeoutId);
  }

  if (!response.ok) {
    throw new Error(`Gemini API request failed with status ${response.status}.`);
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new AppError(
      APP_ERROR_CODES.AI_INVALID_RESPONSE,
      'We received an unexpected response from Gemini. Please try again.',
      { retryable: true },
    );
  }

  const text = extractCandidateText(payload);
  if (!text.trim()) {
    throw new AppError(
      APP_ERROR_CODES.AI_EMPTY_RESPONSE,
      'Gemini returned an empty response. Please try again.',
      { retryable: true },
    );
  }
  return text;
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function generateMessageOptions(input: MessageGenerationInput): Promise<MessageGenerationResult> {
  if (!envConfig.geminiApiKey) {
    throw new AppError(
      APP_ERROR_CODES.CONFIG_MISSING,
      'Gemini is not configured. Add VITE_GEMINI_API_KEY to your local environment.',
      { retryable: false },
    );
  }

  const prompt = buildMessageGenerationPrompt(input);
  let lastError: AppError | null = null;

  for (let attempt = 0; attempt <= MESSAGE_GENERATION_CONFIG.maxRetries; attempt += 1) {
    try {
      const rawText = await requestGeminiContent(prompt);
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
