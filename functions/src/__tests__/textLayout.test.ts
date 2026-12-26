import { describe, expect, it } from 'vitest';
import {
  computeNoteTextLayout,
  TextOverflowError,
  wrapParagraph,
} from '../modules/image-generation/textLayoutService';
import { SERVER_HANDWRITING_FONTS, SERVER_NOTE_TEMPLATES } from '../config/templates';

describe('textLayoutService', () => {
  const template = SERVER_NOTE_TEMPLATES['warm-ivory-walnut'];
  const font = SERVER_HANDWRITING_FONTS.kalam;

  it('wraps long paragraphs without losing words', () => {
    const text = 'I hope this new year gives you quiet mornings and room to breathe gently.';
    const lines = wrapParagraph(text, 24);
    expect(lines.length).toBeGreaterThan(2);
    expect(lines.join(' ')).toBe(text);
  });

  it('fits text inside the measured paper safe bounds', () => {
    const layout = computeNoteTextLayout(
      {
        salutation: 'Dear Maya,',
        body: 'I hope this year gives you a little more room to breathe. You make ordinary days steadier.',
        closing: 'With warmth,',
        signOff: '— Sam',
      },
      1600,
      1600,
      template.paperBounds,
      font,
    );

    expect(layout.fontSizePx).toBeGreaterThanOrEqual(font.minFontSizePx);
    expect(layout.fontSizePx).toBeLessThanOrEqual(font.maxFontSizePx);
    expect(layout.totalTextHeight).toBeLessThanOrEqual(layout.box.height);

    for (const line of layout.lines) {
      expect(line.x).toBeGreaterThanOrEqual(layout.box.left);
      expect(line.y).toBeGreaterThanOrEqual(layout.box.top);
      expect(line.y).toBeLessThanOrEqual(layout.box.top + layout.box.height + layout.fontSizePx);
    }
  });

  it('throws TextOverflowError instead of shrinking below legibility threshold', () => {
    const massiveText = Array.from(
      { length: 36 },
      () => 'Extraordinarily generous and thoughtful sentence',
    ).join(' ');
    expect(() =>
      computeNoteTextLayout(
        { body: massiveText },
        1600,
        1600,
        template.paperBounds,
        font,
      ),
    ).toThrow(TextOverflowError);
  });
});
