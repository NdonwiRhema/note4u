import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '@/components/feedback/ToastProvider';
import { ShareNoteButton } from '@/features/note-rendering/components/ShareNoteButton';
import { envConfig } from '@/lib/config/env';
import { buildNoteShareCaption } from '@/lib/helpers/share';

const originalShare = Object.getOwnPropertyDescriptor(navigator, 'share');
const originalCanShare = Object.getOwnPropertyDescriptor(navigator, 'canShare');
const originalMaxTouchPoints = Object.getOwnPropertyDescriptor(navigator, 'maxTouchPoints');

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
  if (originalMaxTouchPoints) {
    Object.defineProperty(navigator, 'maxTouchPoints', originalMaxTouchPoints);
  } else {
    Reflect.deleteProperty(navigator, 'maxTouchPoints');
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
    const fetchImage = vi.fn();
    vi.stubGlobal('fetch', fetchImage);

    render(
      <ToastProvider>
        <ShareNoteButton
          imageUrl="https://example.test/note.png"
          imageFile={file}
          fileName="note.png"
        />
      </ToastProvider>,
    );

    await user.click(screen.getByRole('button', { name: 'Share note' }));

    expect(share).toHaveBeenCalledWith({
      files: [expect.any(File)],
      title: 'A note for you',
      text: buildNoteShareCaption(envConfig.appUrl),
    });
    expect(share.mock.calls[0]?.[0].files[0]).toEqual(file);
    expect(fetchImage).not.toHaveBeenCalled();
  });

  it('uses native sharing when canShare is unavailable', async () => {
    const user = userEvent.setup();
    const share = vi.fn().mockResolvedValue(undefined);
    const file = new File(['note'], 'note.png', { type: 'image/png' });

    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: share,
    });
    Reflect.deleteProperty(navigator, 'canShare');

    render(
      <ToastProvider>
        <ShareNoteButton
          imageUrl="https://example.test/note.png"
          imageFile={file}
          fileName="note.png"
        />
      </ToastProvider>,
    );

    await user.click(screen.getByRole('button', { name: 'Share note' }));

    expect(share).toHaveBeenCalledWith({
      files: [expect.any(File)],
      title: 'A note for you',
      text: buildNoteShareCaption(envConfig.appUrl),
    });
  });

  it('shares the image URL through the native sheet when file sharing is unsupported', async () => {
    const user = userEvent.setup();
    const share = vi.fn().mockResolvedValue(undefined);
    const file = new File(['note'], 'note.png', { type: 'image/png' });

    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: share,
    });
    Object.defineProperty(navigator, 'canShare', {
      configurable: true,
      value: vi.fn(() => false),
    });

    render(
      <ToastProvider>
        <ShareNoteButton
          imageUrl="https://example.test/note.png"
          imageFile={file}
          fileName="note.png"
        />
      </ToastProvider>,
    );

    await user.click(screen.getByRole('button', { name: 'Share note' }));

    expect(share).toHaveBeenCalledWith({
      title: 'A note for you',
      text: `${buildNoteShareCaption(envConfig.appUrl)}\n\nView the note image: https://example.test/note.png`,
    });
  });

  it('does not open an image popup on touch devices without native sharing', async () => {
    const user = userEvent.setup();
    Reflect.deleteProperty(navigator, 'share');
    Reflect.deleteProperty(navigator, 'canShare');
    Object.defineProperty(navigator, 'maxTouchPoints', {
      configurable: true,
      value: 5,
    });

    render(
      <ToastProvider>
        <ShareNoteButton
          imageUrl="https://example.test/note.png"
          imageFile={new File(['note'], 'note.png', { type: 'image/png' })}
          fileName="note.png"
        />
      </ToastProvider>,
    );

    await user.click(screen.getByRole('button', { name: 'Share note' }));

    expect(screen.getByText('Native sharing unavailable')).toBeInTheDocument();
    expect(
      screen.getByText('Open this page over HTTPS in a browser that supports native sharing.'),
    ).toBeInTheDocument();
  });
});
