import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildMessageGenerationPrompt, SYSTEM_MESSAGE_WRITING_INSTRUCTION, } from '@/features/message-generation/prompts/messageGenerationPrompt';
import {
  classifyAiError,
  generateMessageOptions,
  parseAndValidateMessageOptions,
} from '@/features/message-generation/services/geminiMessageService';
import { APP_ERROR_CODES, AppError } from '@/lib/constants/errorCodes';

vi.mock('@/lib/config/env', () => ({
  envConfig: { geminiApiKey: 'test-google-ai-studio-key', geminiModelOverride: null },
}));

afterEach(() => vi.unstubAllGlobals());

describe('message generation prompt & schema validation', () => {
  it('includes core honesty instructions and sender intention without inventing facts', () => {
    const prompt = buildMessageGenerationPrompt({
      recipientName: 'Maya',
      themeId: 'recognition',
      intention: 'I noticed how gently she supported our team this autumn.',
      optionCount: 3,
    });

    expect(SYSTEM_MESSAGE_WRITING_INSTRUCTION).toContain('source of truth');
    expect(SYSTEM_MESSAGE_WRITING_INSTRUCTION).toContain('Do not invent personal facts');
    expect(prompt).toContain('Maya');
    expect(prompt).toContain('Recognition');
    expect(prompt).toContain('I noticed how gently she supported our team this autumn.');
    expect(prompt).toContain('opt-3');
  });

  it('handles missing recipient name gracefully', () => {
    const prompt = buildMessageGenerationPrompt({
      themeId: 'peace',
      intention: 'Wishing you slower mornings this year.',
    });
    expect(prompt).toContain('Not provided');
    expect(prompt).toContain('do not invent a name');
  });

  it('parses fenced JSON responses into validated options', () => {
    const raw = [
      '```json',
      JSON.stringify({
        options: [
          {
            id: 'opt-1',
            toneLabel: 'Gentle and heartfelt',
            salutation: 'Dear Maya,',
            body: 'I hope this year brings you quieter mornings and more breathing room.',
            closing: 'With warmth,',
            signOff: '',
          },
          {
            id: 'opt-2',
            toneLabel: 'Short and powerful',
            salutation: null,
            body: 'You make ordinary days feel steadier just by being there.',
            closing: null,
            signOff: null,
          },
        ],
      }),
      '```',
    ].join('\n');

    const options = parseAndValidateMessageOptions(raw);
    expect(options).toHaveLength(2);
    expect(options[0]?.salutation).toBe('Dear Maya,');
    expect(options[0]?.signOff).toBeNull();
    expect(options[1]?.salutation).toBeNull();
  });

  it('rejects empty or malformed AI responses cleanly', () => {
    expect(() => parseAndValidateMessageOptions('')).toThrow(AppError);
    expect(() => parseAndValidateMessageOptions('not json at all')).toThrow(AppError);
    expect(() =>
      parseAndValidateMessageOptions(JSON.stringify({ options: [{ id: 'bad' }] })),
    ).toThrow(AppError);
  });

  it('classifies direct Gemini API permission errors as non-retryable', () => {
    const err = classifyAiError(
      new Error('Gemini API request failed with status 403.'),
    );
    expect(err.code).toBe(APP_ERROR_CODES.AI_UNAVAILABLE);
    expect(err.retryable).toBe(false);
    expect(err.message).toContain('Google AI Studio key');
  });

  it('classifies direct Gemini API authentication errors as non-retryable', () => {
    const err = classifyAiError(new Error('Gemini API request failed with status 401.'));
    expect(err.code).toBe(APP_ERROR_CODES.AI_UNAVAILABLE);
    expect(err.retryable).toBe(false);
    expect(err.message).toContain('key restrictions');
  });

  it('classifies 429 rate-limit errors as retryable AI_RATE_LIMIT', () => {
    const err = classifyAiError(new Error('[429 Too Many Requests] quota exceeded'));
    expect(err.code).toBe(APP_ERROR_CODES.AI_RATE_LIMIT);
    expect(err.retryable).toBe(true);
  });

  it('calls the Gemini Developer API REST endpoint directly with the browser key', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      options: [
                        {
                          id: 'opt-1',
                          toneLabel: 'Gentle and heartfelt',
                          salutation: null,
                          body: 'I hope this year gives you more quiet moments to feel proud of how far you have come.',
                          closing: null,
                          signOff: null,
                        },
                        {
                          id: 'opt-2',
                          toneLabel: 'Short and powerful',
                          salutation: null,
                          body: 'May the year ahead bring you steadier days and reasons to believe in yourself.',
                          closing: null,
                          signOff: null,
                        },
                      ],
                    }),
                  },
                ],
              },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    const result = await generateMessageOptions({
      themeId: 'peace',
      intention: 'Wishing you a calmer year.',
    });

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent'),
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({ 'x-goog-api-key': 'test-google-ai-studio-key' }),
      }),
    );
    expect(result.options).toHaveLength(2);
  });
});
