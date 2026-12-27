import { describe, expect, it } from 'vitest';
import {
  buildNoteFileName,
  createIdempotencyKey,
  estimateNoteLines,
  estimateNoteWordCount,
  formatTokenCount,
} from '@/lib/helpers/format';
import { buildWhatsAppShareUrl } from '@/lib/helpers/share';

describe('shared formatting and share helpers', () => {
  it('formats singular and plural token counts cleanly', () => {
    expect(formatTokenCount(0)).toBe('0 tokens');
    expect(formatTokenCount(1)).toBe('1 token');
    expect(formatTokenCount(12)).toBe('12 tokens');
    expect(formatTokenCount(-4)).toBe('0 tokens');
  });

  it('builds safe filenames for note downloads', () => {
    const fixedDate = new Date(2026, 11, 26);
    expect(buildNoteFileName('Maya Rose!', fixedDate)).toBe('note-for-maya-rose-2026-12-26.png');
    expect(buildNoteFileName('', fixedDate)).toBe('note-you-deserve-2026-12-26.png');
  });

  it('estimates word and line counts accurately', () => {
    expect(estimateNoteWordCount(['Dear Maya,', 'Wishing you peace.', null])).toBe(5);
    expect(estimateNoteLines('Short line\nAnother short line', 30)).toBe(2);
    expect(estimateNoteLines('')).toBe(0);
  });

  it('creates unique UUID-like idempotency keys', () => {
    const a = createIdempotencyKey();
    const b = createIdempotencyKey();
    expect(a).not.toBe(b);
    expect(a.length).toBeGreaterThanOrEqual(32);
  });

  it('builds a WhatsApp link with the note image and pass-it-on call to action', () => {
    const url = new URL(buildWhatsAppShareUrl('https://example.test/note.png', 'https://note.test'));
    const message = url.searchParams.get('text') ?? '';

    expect(url.origin + url.pathname).toBe('https://wa.me/');
    expect(message).toContain('https://example.test/note.png');
    expect(message).toContain('https://note.test');
    expect(message).toContain('Pass on the goodness');
  });
});
