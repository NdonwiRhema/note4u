export const THEME_IDS = [
  'self-worth',
  'new-beginnings',
  'courage',
  'peace',
  'happiness',
  'recognition',
  'possibility',
  'personal-growth',
  'belonging',
  'gratitude',
  'hope',
  'other',
] as const;

export const NOTE_TEMPLATE_IDS = ['warm-ivory-walnut', 'linen-cream-mahogany'] as const;
export const HANDWRITING_STYLE_IDS = ['kalam', 'caveat', 'patrick'] as const;

export const SERVER_LIMITS = {
  recipientNameMaxLength: 50,
  salutationMaxLength: 60,
  messageMaxLength: 520,
  closingMaxLength: 80,
  signOffMaxLength: 50,
  noteImageTokenCost: 1,
  outputWidth: 1600,
  outputHeight: 1600,
  maxGenerationsPerMinute: 6,
  maxCheckoutsPerMinute: 5,
  staleReservationMinutes: 15,
} as const;
