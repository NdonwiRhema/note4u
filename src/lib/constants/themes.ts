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

export type EmotionalThemeId = (typeof THEME_IDS)[number];

export interface EmotionalTheme {
  id: EmotionalThemeId;
  label: string;
  tagline: string;
  promptHint: string;
}

export const EMOTIONAL_THEMES: readonly EmotionalTheme[] = [
  {
    id: 'self-worth',
    label: 'Self-worth',
    tagline: 'Remind them they are enough as they are.',
    promptHint: 'What quality or quiet effort in them deserves to be seen without conditions?',
  },
  {
    id: 'new-beginnings',
    label: 'New beginnings',
    tagline: 'Bless the chapter that is just opening.',
    promptHint: 'What fresh start or gentle permission do you want them to carry into the year?',
  },
  {
    id: 'courage',
    label: 'Courage',
    tagline: 'Steady someone standing before a leap.',
    promptHint: 'What step are they taking, or what quiet bravery do you respect in them?',
  },
  {
    id: 'peace',
    label: 'Peace',
    tagline: 'Wish them stillness and breathing room.',
    promptHint: 'What weight do you hope feels lighter for them in the months ahead?',
  },
  {
    id: 'happiness',
    label: 'Happiness',
    tagline: 'Hope for unhurried, ordinary joy.',
    promptHint: 'What simple lightness or laughter do you genuinely wish for their days?',
  },
  {
    id: 'recognition',
    label: 'Recognition',
    tagline: 'Name the effort others might walk past.',
    promptHint: 'What have you noticed them do with care that rarely gets thanked?',
  },
  {
    id: 'possibility',
    label: 'Possibility',
    tagline: 'Widen the horizon around their future.',
    promptHint: 'What feels possible for them that they might not quite see yet?',
  },
  {
    id: 'personal-growth',
    label: 'Personal growth',
    tagline: 'Honor how steadily they are becoming.',
    promptHint: 'What change or patience in how they show up stands out to you?',
  },
  {
    id: 'belonging',
    label: 'Belonging',
    tagline: 'Let them know there is always a seat.',
    promptHint: 'Why does their presence matter in your life or corner of the world?',
  },
  {
    id: 'gratitude',
    label: 'Gratitude',
    tagline: 'Put honest thanks into lasting words.',
    promptHint: 'What moment, kindness, or steadiness are you thankful for?',
  },
  {
    id: 'hope',
    label: 'Hope',
    tagline: 'Leave a small warm light ahead.',
    promptHint: 'What quiet reason to look forward do you want them to hold onto?',
  },
  {
    id: 'other',
    label: 'Something else',
    tagline: 'Describe the feeling in your own words.',
    promptHint: 'Write freely about what you hope they feel the moment they read this.',
  },
] as const;

export const EMOTIONAL_THEMES_MAP = new Map<EmotionalThemeId, EmotionalTheme>(
  EMOTIONAL_THEMES.map((theme) => [theme.id, theme]),
);
