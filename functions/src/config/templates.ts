import type { NOTE_TEMPLATE_IDS, HANDWRITING_STYLE_IDS } from './constants';

export type ServerNoteTemplateId = (typeof NOTE_TEMPLATE_IDS)[number];
export type ServerHandwritingStyleId = (typeof HANDWRITING_STYLE_IDS)[number];

export interface PaperBoundsNormalized {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ServerNoteTemplateConfig {
  id: ServerNoteTemplateId;
  backgroundCacheKey: string;
  backgroundPrompt: string;
  fallbackAssetFile: string;
  /** Exact measured normalized bounding box of the blank paper sheet inside the square frame. */
  paperBounds: PaperBoundsNormalized;
  inkColor: string;
  accentTint?: { r: number; g: number; b: number; alpha: number };
}

export interface ServerHandwritingFontConfig {
  id: ServerHandwritingStyleId;
  svgFontFamily: string;
  /** Approximate average glyph width relative to fontSize (em). */
  avgCharWidthFactor: number;
  lineHeightMultiplier: number;
  minFontSizePx: number;
  maxFontSizePx: number;
}

/**
 * Exact bounds measured from `functions/assets/blank-note-paper.jpg` (1024x1024):
 * x=250/1024 (0.2441), y=142/1024 (0.1387), w=522/1024 (0.5098), h=744/1024 (0.7266).
 */
const DEFAULT_PAPER_BOUNDS: PaperBoundsNormalized = {
  x: 0.2441,
  y: 0.1387,
  width: 0.5098,
  height: 0.7266,
};

export const SERVER_NOTE_TEMPLATES: Record<ServerNoteTemplateId, ServerNoteTemplateConfig> = {
  'warm-ivory-walnut': {
    id: 'warm-ivory-walnut',
    backgroundCacheKey: 'warm-ivory-walnut-v1',
    backgroundPrompt:
      'Pure overhead top-down photograph of a single completely blank warm ivory textured cotton paper sheet with crisp straight edges centered on a bare polished dark walnut wood table. Dark polished wood clearly visible around all four sides (generous margin). Soft natural warm sunlight from upper left, subtle contact shadow under paper edges. Completely blank paper with zero text, zero lines, zero marks. Absolutely no pen, pencil, hand, candle, envelope, flowers, or props.',
    fallbackAssetFile: 'blank-note-paper.jpg',
    paperBounds: DEFAULT_PAPER_BOUNDS,
    inkColor: '#231E1B',
  },
  'linen-cream-mahogany': {
    id: 'linen-cream-mahogany',
    backgroundCacheKey: 'linen-cream-mahogany-v1',
    backgroundPrompt:
      'Pure overhead top-down photograph of a single completely blank soft linen-cream paper sheet with crisp straight edges centered on a bare polished dark mahogany wood table. Dark mahogany wood clearly visible around all four sides (generous margin). Soft warm cinematic lighting, natural contact shadow. Completely blank paper with zero text, zero marks, zero props, no pen, no hand, no candle.',
    fallbackAssetFile: 'blank-note-paper.jpg',
    paperBounds: DEFAULT_PAPER_BOUNDS,
    inkColor: '#211C1A',
    accentTint: { r: 62, g: 30, b: 22, alpha: 0.08 },
  },
};

export const SERVER_HANDWRITING_FONTS: Record<ServerHandwritingStyleId, ServerHandwritingFontConfig> = {
  kalam: {
    id: 'kalam',
    svgFontFamily: 'Kalam, "Segoe Print", "Bradley Hand", "Comic Sans MS", cursive',
    avgCharWidthFactor: 0.62,
    lineHeightMultiplier: 1.56,
    minFontSizePx: 26,
    maxFontSizePx: 46,
  },
  caveat: {
    id: 'caveat',
    svgFontFamily: 'Caveat, "Brush Script MT", "Segoe Script", cursive',
    avgCharWidthFactor: 0.56,
    lineHeightMultiplier: 1.5,
    minFontSizePx: 28,
    maxFontSizePx: 52,
  },
  patrick: {
    id: 'patrick',
    svgFontFamily: '"Patrick Hand", "Segoe Print", "Trebuchet MS", cursive',
    avgCharWidthFactor: 0.6,
    lineHeightMultiplier: 1.55,
    minFontSizePx: 26,
    maxFontSizePx: 46,
  },
};
