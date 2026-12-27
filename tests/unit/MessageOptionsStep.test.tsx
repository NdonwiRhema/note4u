import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MessageOptionsStep } from '@/features/note-creation/components/MessageOptionsStep';

describe('MessageOptionsStep', () => {
  it('lets the user choose a generated option and edit only the sign-off', () => {
    const onEditedNoteChange = vi.fn();
    const option = {
      id: 'option-1',
      toneLabel: 'Warm',
      salutation: 'Dear Maya,',
      body: 'I am grateful for you.',
      closing: 'With warmth,',
      signOff: '',
    };

    render(
      <MessageOptionsStep
        options={[option]}
        selectedOptionId={option.id}
        editedNote={{
          salutation: option.salutation ?? '',
          body: option.body,
          closing: option.closing ?? '',
          signOff: '',
        }}
        loading={false}
        errorMessage={null}
        onSelectOption={vi.fn()}
        onEditedNoteChange={onEditedNoteChange}
        onRegenerate={vi.fn()}
        onBack={vi.fn()}
        onContinue={vi.fn()}
      />,
    );

    const signOff = screen.getByRole('textbox', { name: /add your sign-off/i });
    expect(screen.getAllByRole('textbox')).toHaveLength(1);
    fireEvent.change(signOff, { target: { value: 'Sam' } });

    expect(onEditedNoteChange).toHaveBeenCalledWith({
      salutation: 'Dear Maya,',
      body: 'I am grateful for you.',
      closing: 'With warmth,',
      signOff: 'Sam',
    });
  });
});
