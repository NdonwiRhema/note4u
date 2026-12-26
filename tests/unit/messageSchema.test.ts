import { describe, expect, it } from 'vitest';
import { buildMessageGenerationPrompt, SYSTEM_MESSAGE_WRITING_INSTRUCTION, } from '@/features/message-generation/prompts/messageGenerationPrompt';
import {
  classifyAiError,
  parseAndValidateMessageOptions,
} from '@/features/message-generation/services/geminiMessageService';
import { APP_ERROR_CODES, AppError } from '@/lib/constants/errorCodes';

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

  it('classifies 403 generateContent errors as non-retryable unavailable (not rate limit)', () => {
    const err = classifyAiError(
      new Error(
        'Error fetching from https://firebasevertexai.googleapis.com/v1beta/projects/high-demo-simulation/models/gemini-2.5-flash:generateContent: [403 Forbidden] Firebase AI Logic API has not been used.',
      ),
    );
    expect(err.code).toBe(APP_ERROR_CODES.AI_UNAVAILABLE);
    expect(err.retryable).toBe(false);
    expect(err.message).toContain('403 Forbidden');
  });

  it('classifies 429 rate-limit errors as retryable AI_RATE_LIMIT', () => {
    const err = classifyAiError(new Error('[429 Too Many Requests] quota exceeded'));
    expect(err.code).toBe(APP_ERROR_CODES.AI_RATE_LIMIT);
    expect(err.retryable).toBe(true);
  });
});
