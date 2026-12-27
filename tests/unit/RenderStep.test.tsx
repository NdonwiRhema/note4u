import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '@/components/feedback/ToastProvider';
import { RenderStep } from '@/features/note-creation/components/RenderStep';
import type { GeneratedNoteImage } from '@/features/note-rendering/types/note';
import { DEFAULT_HANDWRITING_STYLE_ID } from '@/lib/constants/noteTemplates';

const originalScrollIntoView = Object.getOwnPropertyDescriptor(
  HTMLElement.prototype,
  'scrollIntoView',
);

afterEach(() => {
  if (originalScrollIntoView) {
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', originalScrollIntoView);
  } else {
    Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView');
  }
});

describe('RenderStep', () => {
  it('offers a message preview and render action without extra editing controls', async () => {
    const user = userEvent.setup();
    const onGenerate = vi.fn();

    render(
      <RenderStep
        editedNote={{ salutation: '', body: 'A heartfelt note', closing: '', signOff: '' }}
        fontStyleId={DEFAULT_HANDWRITING_STYLE_ID}
        tokenBalance={5}
        generating={false}
        errorMessage={null}
        generatedNote={null}
        onGenerate={onGenerate}
        onOpenDownloadModal={vi.fn()}
        onOpenTopUp={vi.fn()}
        onBack={vi.fn()}
        onCreateAnother={vi.fn()}
      />,
    );

    expect(screen.getByText('A heartfelt note')).toBeInTheDocument();
    expect(screen.queryByLabelText('Exact text to print')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Create handwritten note' }));
    expect(onGenerate).toHaveBeenCalledWith(expect.anything(), 'png');
  });

  it('scrolls the preview into view when an image is generated', () => {
    const scrollIntoView = vi.fn();
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
      configurable: true,
      value: scrollIntoView,
    });
    const generatedNote: GeneratedNoteImage = {
      generationId: 'generation-test',
      status: 'completed',
      imageUrl: 'https://example.test/note.png',
      width: 1600,
      height: 1600,
      imageFormat: 'png',
      tokenCost: 1,
      tokenBalanceAfter: 4,
      imageFile: new File(['image'], 'note.png', { type: 'image/png' }),
    };

    render(
      <ToastProvider>
        <RenderStep
          editedNote={{ salutation: '', body: 'A heartfelt note', closing: '', signOff: '' }}
          fontStyleId={DEFAULT_HANDWRITING_STYLE_ID}
          tokenBalance={4}
          generating={false}
          errorMessage={null}
          generatedNote={generatedNote}
          onGenerate={vi.fn()}
          onOpenDownloadModal={vi.fn()}
          onOpenTopUp={vi.fn()}
          onBack={vi.fn()}
          onCreateAnother={vi.fn()}
        />
      </ToastProvider>,
    );

    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
  });
});
