import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ShareNoteButton } from '@/features/note-rendering/components/ShareNoteButton';

describe('ShareNoteButton', () => {
  it('opens a prefilled WhatsApp share link with the image and creation links', () => {
    render(
      <ShareNoteButton
        imageUrl="https://example.test/note.png"
        fullWidth
        className="h-12"
      />,
    );

    const link = screen.getByRole('link', { name: 'Share on WhatsApp' });
    const url = new URL(link.getAttribute('href') ?? '');
    const message = url.searchParams.get('text') ?? '';

    expect(url.origin + url.pathname).toBe('https://wa.me/');
    expect(message).toContain('https://example.test/note.png');
    expect(message).toContain(window.location.origin);
    expect(message).toContain('Pass on the goodness');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveClass('w-full', 'h-12');
  });
});
