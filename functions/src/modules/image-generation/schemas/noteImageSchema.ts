import { z } from 'zod';
import {
  HANDWRITING_STYLE_IDS,
  NOTE_TEMPLATE_IDS,
  SERVER_LIMITS,
  THEME_IDS,
} from '../../../config/constants';

export const noteImageSchema = z.object({
  requestId: z.string().trim().regex(/^[a-zA-Z0-9_-]{8,80}$/),
  recipientName: z.string().trim().max(SERVER_LIMITS.recipientNameMaxLength).nullable(),
  salutation: z.string().trim().max(SERVER_LIMITS.salutationMaxLength).nullable(),
  messageText: z.string().trim().min(1).max(SERVER_LIMITS.messageMaxLength),
  closing: z.string().trim().max(SERVER_LIMITS.closingMaxLength).nullable(),
  signOff: z.string().trim().max(SERVER_LIMITS.signOffMaxLength).nullable(),
  themeId: z.enum(THEME_IDS),
  templateId: z.enum(NOTE_TEMPLATE_IDS),
  fontStyleId: z.enum(HANDWRITING_STYLE_IDS),
  imageFormat: z.enum(['png', 'jpeg']),
  width: z.literal(1600),
  height: z.literal(1600),
});

export type NoteImageInput = z.infer<typeof noteImageSchema>;
