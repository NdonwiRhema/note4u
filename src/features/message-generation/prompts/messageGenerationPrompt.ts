import { EMOTIONAL_THEMES_MAP } from '@/lib/constants/themes';
import { MESSAGE_GENERATION_CONFIG } from '@/features/message-generation/config/modelConfig';
import type { MessageGenerationInput } from '@/features/message-generation/types/message';

export const SYSTEM_MESSAGE_WRITING_INSTRUCTION =
  "You are helping a sender express a sincere wish to another person. The sender's input is the source of truth. Preserve the intended meaning and any personal observation they supplied. Do not invent personal facts, shared memories, hardships, achievements, personality traits, or relationship context. Do not imply that the sender knows more about the recipient than they do. Write with emotional depth through precision and restraint, not through dramatic language. Produce concise, natural messages suitable for handwriting on a small square note. Avoid clichés and generic New Year filler. Return the requested number of distinct alternatives in the requested structured format.";

const TONE_DIRECTIONS = [
  'Gentle and heartfelt',
  'Deep and reflective',
  'Short and powerful',
  'Warm and hopeful',
] as const;

export function buildMessageGenerationPrompt(input: MessageGenerationInput): string {
  const theme = EMOTIONAL_THEMES_MAP.get(input.themeId);
  const count = input.optionCount ?? MESSAGE_GENERATION_CONFIG.defaultOptionCount;
  const tones = TONE_DIRECTIONS.slice(0, count);
  const recipientLine = input.recipientName?.trim()
    ? `Recipient first name (optional to use naturally, do not force): ${input.recipientName.trim()}`
    : 'Recipient first name: Not provided (do not invent a name; salutation may be "Dear You," or null).';

  const variationLine = input.variationSeed
    ? `Freshness cue: Offer a distinctly worded new set of drafts (${input.variationSeed}).`
    : '';

  return [
    `Create exactly ${count} distinct, concise New Year note options as valid JSON.`,
    '',
    'Sender context:',
    recipientLine,
    `Emotional theme: ${theme ? `${theme.label} — ${theme.tagline}` : input.themeId}`,
    `What the sender wants the person to know: """${input.intention.trim()}"""`,
    variationLine,
    '',
    'Suggested distinct tones (one per option):',
    ...tones.map((tone, i) => `- opt-${i + 1}: ${tone}`),
    '',
    'Strict writing rules:',
    '- Preserve the sender’s core sentiment without inventing facts, struggles, trauma, history, or relationship roles.',
    '- Keep each message concise enough to fit cleanly on a square handwritten paper sheet (roughly 25–70 words total, maximum 480 characters in "body").',
    '- Use natural paragraph breaks (\\n\\n) only when helpful; 1 or 2 short paragraphs max.',
    '- Avoid clichés ("new year, new you", "chase your dreams", "you’ve got this"), excessive exclamation marks, or theatrical poetry.',
    '- Salutation, closing, and signOff are optional; use null if omitting feels more natural. Never invent a sender name.',
    '',
    'Return ONLY a JSON object with this exact shape:',
    '{',
    '  "options": [',
    '    {',
    '      "id": "opt-1",',
    '      "toneLabel": "Gentle and heartfelt",',
    '      "salutation": "Dear Maya," | null,',
    '      "body": "Concise sincere message...",',
    '      "closing": "Short closing line" | null,',
    '      "signOff": null',
    '    }',
    '  ]',
    '}',
  ]
    .filter(Boolean)
    .join('\n');
}
