import { Input, Textarea } from '@/components/ui/Field';
import { NOTE_LIMITS } from '@/lib/constants/noteTemplates';
import { estimateNoteWordCount } from '@/lib/helpers/format';
import type { NoteDraftFields } from '@/features/note-creation/types/creation';

export interface MessageEditorProps {
  value: NoteDraftFields;
  onChange: (next: NoteDraftFields) => void;
}

export function MessageEditor({ value, onChange }: MessageEditorProps) {
  const words = estimateNoteWordCount([value.salutation, value.body, value.closing, value.signOff]);
  const isBodyTooLong = value.body.length > NOTE_LIMITS.messageMaxLength;

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <div className="flex items-baseline justify-between">
          <label htmlFor="edit-salutation" className="text-xs font-medium text-ink">
            Salutation
          </label>
          <span className="text-[11px] text-muted">Optional</span>
        </div>
        <Input
          id="edit-salutation"
          value={value.salutation}
          maxLength={NOTE_LIMITS.salutationMaxLength}
          onChange={(e) => onChange({ ...value, salutation: e.target.value })}
          placeholder="Dear Maya,"
        />
      </div>

      <div className="space-y-1.5">
        <div className="flex items-baseline justify-between">
          <label htmlFor="edit-body" className="text-xs font-medium text-ink">
            Message
          </label>
          <span
            className={
              isBodyTooLong
                ? 'text-[11px] font-medium text-[var(--color-danger)]'
                : 'text-[11px] text-muted'
            }
          >
            {words} words · {value.body.length}/{NOTE_LIMITS.messageMaxLength} chars
          </span>
        </div>
        <Textarea
          id="edit-body"
          rows={5}
          value={value.body}
          onChange={(e) => onChange({ ...value, body: e.target.value })}
          placeholder="Write the exact words you want on the paper…"
        />
        {isBodyTooLong && (
          <p className="text-xs text-[var(--color-danger)]">
            Shorten this slightly so the handwriting remains comfortable and legible.
          </p>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <div className="flex items-baseline justify-between">
            <label htmlFor="edit-closing" className="text-xs font-medium text-ink">
              Closing line
            </label>
            <span className="text-[11px] text-muted">Optional</span>
          </div>
          <Input
            id="edit-closing"
            value={value.closing}
            maxLength={NOTE_LIMITS.closingMaxLength}
            onChange={(e) => onChange({ ...value, closing: e.target.value })}
            placeholder="With warmth,"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-baseline justify-between">
            <label htmlFor="edit-signoff" className="text-xs font-medium text-ink">
              Sign-off
            </label>
            <span className="text-[11px] text-muted">Optional</span>
          </div>
          <Input
            id="edit-signoff"
            value={value.signOff}
            maxLength={NOTE_LIMITS.signOffMaxLength}
            onChange={(e) => onChange({ ...value, signOff: e.target.value })}
            placeholder="— Sam"
          />
        </div>
      </div>
    </div>
  );
}
