import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '@/components/feedback/ToastProvider';
import { RenderStep } from '@/features/note-creation/components/RenderStep';
import type { GeneratedNoteImage } from '@/features/note-rendering/types/note';
import {
  DEFAULT_HANDWRITING_STYLE_ID,
  DEFAULT_TEMPLATE_ID,
} from '@/lib/constants/noteTemplates';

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

describe('RenderStep image format selection', () => {
  it('renews the request when the format changes, but not when the selected format is clicked', async () => {
    const user = userEvent.setup();
    const onImageFormatChange = vi.fn();

    render(
      <RenderStep
        recipientName=""
        editedNote={{ salutation: '', body: 'A heartfelt note', closing: '', signOff: '' }}
        templateId={DEFAULT_TEMPLATE_ID}
        fontStyleId={DEFAULT_HANDWRITING_STYLE_ID}
        tokenBalance={5}
        generating={false}
        errorMessage={null}
        generatedNote={null}
        onEditedNoteChange={vi.fn()}
        onTemplateChange={vi.fn()}
        onFontStyleChange={vi.fn()}
        onImageFormatChange={onImageFormatChange}
        onGenerate={vi.fn()}
        onOpenDownloadModal={vi.fn()}
        onOpenTopUp={vi.fn()}
        onBack={vi.fn()}
        onCreateAnother={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'PNG' }));
    expect(onImageFormatChange).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'JPEG' }));
    expect(onImageFormatChange).toHaveBeenCalledOnce();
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
      imageFile: new File(['note'], 'note.png', { type: 'image/png' }),
    };

    render(
      <ToastProvider>
        <RenderStep
          recipientName=""
          editedNote={{ salutation: '', body: 'A heartfelt note', closing: '', signOff: '' }}
          templateId={DEFAULT_TEMPLATE_ID}
          fontStyleId={DEFAULT_HANDWRITING_STYLE_ID}
          tokenBalance={4}
          generating={false}
          errorMessage={null}
          generatedNote={generatedNote}
          onEditedNoteChange={vi.fn()}
          onTemplateChange={vi.fn()}
          onFontStyleChange={vi.fn()}
          onImageFormatChange={vi.fn()}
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
