import { z } from 'zod';
import {
  HANDWRITING_STYLE_IDS,
  NOTE_TEMPLATE_IDS,
  SERVER_LIMITS,
  THEME_IDS,
} from '../../../config/constants';

export const generateNoteImageSchema = z.object({
  requestId: z.string().trim().min(8).max(80),
  recipientName: z
    .string()
    .trim()
    .max(SERVER_LIMITS.recipientNameMaxLength)
    .nullable()
    .optional(),
  salutation: z
    .string()
    .trim()
    .max(SERVER_LIMITS.salutationMaxLength)
    .nullable()
    .optional(),
  messageText: z
    .string()
    .trim()
    .min(1, 'Please include a message to place on the note.')
    .max(SERVER_LIMITS.messageMaxLength, 'Message is too long to fit legibly on the note.'),
  closing: z
    .string()
    .trim()
    .max(SERVER_LIMITS.closingMaxLength)
    .nullable()
    .optional(),
  signOff: z
    .string()
    .trim()
    .max(SERVER_LIMITS.signOffMaxLength)
    .nullable()
    .optional(),
  themeId: z.enum(THEME_IDS),
  templateId: z.enum(NOTE_TEMPLATE_IDS),
  fontStyleId: z.enum(HANDWRITING_STYLE_IDS),
});

export type GenerateNoteImageInput = z.infer<typeof generateNoteImageSchema>;
