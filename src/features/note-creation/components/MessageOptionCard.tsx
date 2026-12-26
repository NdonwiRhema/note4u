import { Check } from 'lucide-react';
import { cn } from '@/lib/utils/cn';
import type { MessageOption } from '@/features/message-generation/types/message';

export interface MessageOptionCardProps {
  option: MessageOption;
  selected: boolean;
  onSelect: () => void;
}

export function MessageOptionCard({ option, selected, onSelect }: MessageOptionCardProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={cn(
        'group flex w-full cursor-pointer flex-col rounded-[var(--radius-lg)] border p-5 text-left transition-all',
        selected
          ? 'border-amber bg-ivory shadow-[var(--shadow-sm)] ring-2 ring-amber/20'
          : 'border-border bg-ivory/85 hover:border-border-strong hover:bg-ivory',
      )}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <span
          className={cn(
            'rounded-full px-2.5 py-0.5 text-xs font-medium',
            selected ? 'bg-[var(--color-amber-soft)] text-wood' : 'bg-bg-muted text-muted',
          )}
        >
          {option.toneLabel}
        </span>
        <span
          className={cn(
            'flex h-6 w-6 items-center justify-center rounded-full border transition-colors',
            selected
              ? 'border-amber bg-amber text-ivory'
              : 'border-border-strong bg-paper text-transparent group-hover:border-muted',
          )}
        >
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </div>

      <div className="space-y-2.5 font-display text-[1.15rem] leading-relaxed text-ink">
        {option.salutation && <p className="font-medium">{option.salutation}</p>}
        {option.body
          .split(/\r?\n+/)
          .filter(Boolean)
          .map((paragraph, idx) => (
            <p key={idx} className="text-ink-soft">
              {paragraph}
            </p>
          ))}
        {option.closing && <p className="pt-1 text-ink">{option.closing}</p>}
        {option.signOff && <p className="text-muted">{option.signOff}</p>}
      </div>
    </button>
  );
}
