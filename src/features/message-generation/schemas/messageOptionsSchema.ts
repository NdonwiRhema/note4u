import { z } from 'zod';
import { NOTE_LIMITS } from '@/lib/constants/noteTemplates';

export const messageOptionSchema = z.object({
  id: z.string().trim().min(1).max(40),
  toneLabel: z.string().trim().min(2).max(48),
  salutation: z
    .string()
    .trim()
    .max(NOTE_LIMITS.salutationMaxLength)
    .nullable()
    .transform((val) => (val && val.length > 0 ? val : null)),
  body: z
    .string()
    .trim()
    .min(10, 'Generated message is too short.')
    .max(NOTE_LIMITS.messageMaxLength, 'Generated message is too long for a square note.'),
  closing: z
    .string()
    .trim()
    .max(NOTE_LIMITS.closingMaxLength)
    .nullable()
    .transform((val) => (val && val.length > 0 ? val : null)),
  signOff: z
    .string()
    .trim()
    .max(NOTE_LIMITS.signOffMaxLength)
    .nullable()
    .transform((val) => (val && val.length > 0 ? val : null)),
});

export const messageOptionsResponseSchema = z.object({
  options: z.array(messageOptionSchema).min(2).max(4),
});

export type ValidatedMessageOptionsResponse = z.infer<typeof messageOptionsResponseSchema>;
