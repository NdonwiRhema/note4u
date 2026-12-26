import type {
  PaperBoundsNormalized,
  ServerHandwritingFontConfig,
} from '../../config/templates';

export interface NoteTextSections {
  salutation?: string | null;
  body: string;
  closing?: string | null;
  signOff?: string | null;
}

export interface PositionedTextLine {
  text: string;
  x: number;
  y: number;
  kind: 'salutation' | 'body' | 'closing' | 'signOff';
}

export interface NoteTextLayout {
  fontSizePx: number;
  lineHeightPx: number;
  lines: PositionedTextLine[];
  box: {
    left: number;
    top: number;
    width: number;
    height: number;
  };
  totalTextHeight: number;
}

export class TextOverflowError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TextOverflowError';
  }
}

/**
 * Estimates horizontal advance width of a line without requiring native DOM metrics.
 * Adds slight conservatism for wide uppercase letters and punctuation.
 */
function estimateCharUnits(text: string): number {
  let units = 0;
  for (const ch of text) {
    if (ch === ' ') units += 0.42;
    else if ('ilI.,;:\'!|'.includes(ch)) units += 0.48;
    else if ('mwMW'.includes(ch)) units += 1.38;
    else if (ch >= 'A' && ch <= 'Z') units += 1.18;
    else units += 1.0;
  }
  return units;
}

export function wrapParagraph(paragraph: string, maxCharsPerLine: number): string[] {
  const words = paragraph.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (!current || estimateCharUnits(candidate) <= maxCharsPerLine) {
      current = candidate;
      continue;
    }

    lines.push(current);

    // Break extraordinarily long unbroken tokens cleanly so text never clips past paper edges.
    if (estimateCharUnits(word) > maxCharsPerLine) {
      let chunk = '';
      for (const ch of word) {
        if (estimateCharUnits(chunk + ch) > maxCharsPerLine && chunk.length > 0) {
          lines.push(chunk);
          chunk = ch;
        } else {
          chunk += ch;
        }
      }
      current = chunk;
    } else {
      current = word;
    }
  }

  if (current) {
    lines.push(current);
  }
  return lines;
}

/**
 * Computes a balanced, centered handwritten layout inside the blank paper sheet's
 * safe inner margins. Never shrinks below `font.minFontSizePx`; throws `TextOverflowError`
 * if the text cannot fit legibly.
 */
export function computeNoteTextLayout(
  sections: NoteTextSections,
  canvasWidth: number,
  canvasHeight: number,
  paperBounds: PaperBoundsNormalized,
  font: ServerHandwritingFontConfig,
): NoteTextLayout {
  const paperLeft = Math.round(paperBounds.x * canvasWidth);
  const paperTop = Math.round(paperBounds.y * canvasHeight);
  const paperWidth = Math.round(paperBounds.width * canvasWidth);
  const paperHeight = Math.round(paperBounds.height * canvasHeight);

  // Inner editorial margins so handwriting breathes away from paper edges.
  const padX = Math.round(paperWidth * 0.13);
  const padY = Math.round(paperHeight * 0.13);
  const box = {
    left: paperLeft + padX,
    top: paperTop + padY,
    width: paperWidth - padX * 2,
    height: paperHeight - padY * 2,
  };

  const bodyParagraphs = sections.body
    .split(/\r?\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (bodyParagraphs.length === 0) {
    throw new TextOverflowError('Please enter a message before rendering your note.');
  }

  for (let fontSize = font.maxFontSizePx; fontSize >= font.minFontSizePx; fontSize -= 2) {
    const lineHeightPx = Math.round(fontSize * font.lineHeightMultiplier);
    const paragraphGapPx = Math.round(fontSize * 0.72);
    const sectionGapPx = Math.round(fontSize * 0.85);
    const approxCharWidthPx = fontSize * font.avgCharWidthFactor;
    const maxCharsPerLine = Math.max(12, Math.floor(box.width / approxCharWidthPx));

    const entries: Array<{ text: string; kind: PositionedTextLine['kind']; gapBefore: number }> = [];

    if (sections.salutation?.trim()) {
      const salLines = wrapParagraph(sections.salutation.trim(), maxCharsPerLine);
      salLines.forEach((line, idx) => {
        entries.push({ text: line, kind: 'salutation', gapBefore: idx === 0 ? 0 : 0 });
      });
    }

    bodyParagraphs.forEach((paragraph, pIdx) => {
      const wrapped = wrapParagraph(paragraph, maxCharsPerLine);
      wrapped.forEach((line, lIdx) => {
        const gapBefore =
          lIdx === 0 && entries.length > 0
            ? pIdx === 0
              ? sectionGapPx
              : paragraphGapPx
            : 0;
        entries.push({ text: line, kind: 'body', gapBefore });
      });
    });

    if (sections.closing?.trim()) {
      const closingLines = wrapParagraph(sections.closing.trim(), maxCharsPerLine);
      closingLines.forEach((line, idx) => {
        entries.push({
          text: line,
          kind: 'closing',
          gapBefore: idx === 0 ? sectionGapPx : 0,
        });
      });
    }

    if (sections.signOff?.trim()) {
      const signLines = wrapParagraph(sections.signOff.trim(), maxCharsPerLine);
      signLines.forEach((line, idx) => {
        entries.push({
          text: line,
          kind: 'signOff',
          gapBefore: idx === 0 ? Math.round(fontSize * 0.45) : 0,
        });
      });
    }

    const totalTextHeight = entries.reduce(
      (sum, item, idx) => sum + item.gapBefore + (idx === 0 ? fontSize : lineHeightPx),
      0,
    );

    if (totalTextHeight <= box.height) {
      let cursorY = box.top + Math.round((box.height - totalTextHeight) / 2) + fontSize;
      const lines: PositionedTextLine[] = entries.map((item, idx) => {
        if (idx > 0) {
          cursorY += lineHeightPx + item.gapBefore;
        }
        return {
          text: item.text,
          x: box.left,
          y: cursorY,
          kind: item.kind,
        };
      });

      return {
        fontSizePx: fontSize,
        lineHeightPx,
        lines,
        box,
        totalTextHeight,
      };
    }
  }

  throw new TextOverflowError(
    'This message is slightly too long to stay legible on the square sheet. Please shorten it a little and try again.',
  );
}
