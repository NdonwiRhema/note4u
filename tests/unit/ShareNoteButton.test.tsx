import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '@/components/feedback/ToastProvider';
import { ShareNoteButton } from '@/features/note-rendering/components/ShareNoteButton';
import { envConfig } from '@/lib/config/env';
import { buildNoteShareCaption } from '@/lib/helpers/share';

const originalShare = Object.getOwnPropertyDescriptor(navigator, 'share');
const originalCanShare = Object.getOwnPropertyDescriptor(navigator, 'canShare');

afterEach(() => {
  if (originalShare) {
    Object.defineProperty(navigator, 'share', originalShare);
  } else {
    Reflect.deleteProperty(navigator, 'share');
  }
  if (originalCanShare) {
    Object.defineProperty(navigator, 'canShare', originalCanShare);
  } else {
    Reflect.deleteProperty(navigator, 'canShare');
  }
  vi.unstubAllGlobals();
});

describe('ShareNoteButton', () => {
  it('shares the image with the pass-it-on caption and site URL', async () => {
    const user = userEvent.setup();
    const share = vi.fn().mockResolvedValue(undefined);
    const file = new File(['note'], 'note.png', { type: 'image/png' });

    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: share,
    });
    Object.defineProperty(navigator, 'canShare', {
      configurable: true,
      value: vi.fn(() => true),
    });
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        blob: () => Promise.resolve(file),
      }),
    );

    render(
      <ToastProvider>
        <ShareNoteButton imageUrl="https://example.test/note.png" fileName="note.png" />
      </ToastProvider>,
    );

    await user.click(screen.getByRole('button', { name: 'Share note' }));

    expect(share).toHaveBeenCalledWith({
      files: [expect.any(File)],
      title: 'A note for you',
      text: buildNoteShareCaption(envConfig.appUrl),
      url: envConfig.appUrl,
    });
    expect(share.mock.calls[0]?.[0].files[0]).toEqual(file);
  });
});
