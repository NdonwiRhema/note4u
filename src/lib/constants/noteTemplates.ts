export const NOTE_TEMPLATE_IDS = ['warm-ivory-walnut', 'linen-cream-mahogany'] as const;
export type NoteTemplateId = (typeof NOTE_TEMPLATE_IDS)[number];

export const HANDWRITING_STYLE_IDS = ['kalam', 'caveat', 'patrick'] as const;
export type HandwritingStyleId = (typeof HANDWRITING_STYLE_IDS)[number];

export interface NoteTemplateOption {
  id: NoteTemplateId;
  label: string;
  description: string;
  paperColor: string;
  woodAccent: string;
  defaultInkColor: string;
  previewImageUrl: string;
}

export interface HandwritingStyleOption {
  id: HandwritingStyleId;
  label: string;
  description: string;
  cssClass: string;
}

export const NOTE_TEMPLATES: readonly NoteTemplateOption[] = [
  {
    id: 'warm-ivory-walnut',
    label: 'Warm Ivory on Walnut',
    description: 'Textured cotton paper resting on dark polished walnut.',
    paperColor: '#F7F1E6',
    woodAccent: '#4C2B1B',
    defaultInkColor: '#231E1B',
    previewImageUrl: '/images/blank-note-paper.jpg',
  },
  {
    id: 'linen-cream-mahogany',
    label: 'Linen Cream on Mahogany',
    description: 'Subtle linen grain paired with deep warm mahogany.',
    paperColor: '#F4EDE1',
    woodAccent: '#3E2118',
    defaultInkColor: '#211C1A',
    previewImageUrl: '/images/blank-note-paper.jpg',
  },
] as const;

export const HANDWRITING_STYLES: readonly HandwritingStyleOption[] = [
  {
    id: 'kalam',
    label: 'Steady Pen',
    description: 'Natural, clear everyday cursive handwriting.',
    cssClass: 'font-handwriting-kalam',
  },
  {
    id: 'caveat',
    label: 'Gentle Script',
    description: 'Flowing, intimate handwritten cadence.',
    cssClass: 'font-handwriting-caveat',
  },
  {
    id: 'patrick',
    label: 'Quiet Print',
    description: 'Warm, crisp handwritten print for maximum clarity.',
    cssClass: 'font-handwriting-patrick',
  },
] as const;

export const DEFAULT_TEMPLATE_ID: NoteTemplateId = 'warm-ivory-walnut';
export const DEFAULT_HANDWRITING_STYLE_ID: HandwritingStyleId = 'kalam';

export const NOTE_LIMITS = {
  recipientNameMaxLength: 50,
  intentionMinLength: 10,
  intentionMaxLength: 1200,
  salutationMaxLength: 60,
  messageMaxLength: 520,
  closingMaxLength: 80,
  signOffMaxLength: 50,
  noteImageTokenCost: 1,
} as const;
