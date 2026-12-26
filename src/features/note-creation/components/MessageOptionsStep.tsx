import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, RefreshCw, AlertCircle, PencilLine } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { MessageOptionCard } from './MessageOptionCard';
import { MessageEditor } from './MessageEditor';
import type { MessageOption } from '@/features/message-generation/types/message';
import type { NoteDraftFields } from '@/features/note-creation/types/creation';

export interface MessageOptionsStepProps {
  options: MessageOption[];
  selectedOptionId: string | null;
  editedNote: NoteDraftFields;
  loading: boolean;
  errorMessage: string | null;
  onSelectOption: (option: MessageOption) => void;
  onEditedNoteChange: (next: NoteDraftFields) => void;
  onRegenerate: () => void;
  onBack: () => void;
  onContinue: () => void;
}

export function MessageOptionsStep({
  options,
  selectedOptionId,
  editedNote,
  loading,
  errorMessage,
  onSelectOption,
  onEditedNoteChange,
  onRegenerate,
  onBack,
  onContinue,
}: MessageOptionsStepProps) {
  const canContinue = Boolean(editedNote.body.trim().length >= 8 && !loading);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.28 }}
      className="mx-auto max-w-4xl space-y-8"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <p className="text-xs font-medium tracking-[0.14em] text-amber uppercase">Step 2 of 3</p>
          <h1 className="font-display text-4xl font-medium tracking-tight text-ink sm:text-[2.75rem]">
            Choose the words that feel true.
          </h1>
          <p className="max-w-xl text-[15px] text-muted">
            Select a draft below, then fine-tune any line before we lay it onto paper.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          loading={loading}
          onClick={onRegenerate}
          className="self-start sm:self-auto"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Write another set
        </Button>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-[var(--radius-lg)] border border-[var(--color-danger)]/25 bg-[var(--color-danger-bg)] p-4 text-sm text-[var(--color-danger)] sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
          <Button variant="outline" size="sm" onClick={onRegenerate} className="shrink-0">
            Try again
          </Button>
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 md:grid-cols-3" aria-busy="true" aria-label="Drafting message options">
          {[1, 2, 3].map((slot) => (
            <div
              key={slot}
              className="h-52 animate-pulse rounded-[var(--radius-lg)] border border-border bg-ivory p-5"
            >
              <div className="h-5 w-28 rounded-full bg-bg-muted" />
              <div className="mt-5 space-y-2.5">
                <div className="h-3.5 w-1/3 rounded bg-bg-muted" />
                <div className="h-3.5 w-full rounded bg-bg-muted" />
                <div className="h-3.5 w-11/12 rounded bg-bg-muted" />
                <div className="h-3.5 w-4/5 rounded bg-bg-muted" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          {options.map((option) => (
            <MessageOptionCard
              key={option.id}
              option={option}
              selected={option.id === selectedOptionId}
              onSelect={() => onSelectOption(option)}
            />
          ))}
        </div>
      )}

      {/* Optional inline editor once a draft exists or user wants to write directly */}
      <div className="space-y-4 rounded-[var(--radius-lg)] border border-border bg-ivory p-5 shadow-[var(--shadow-xs)] sm:p-6">
        <div className="flex items-center gap-2">
          <PencilLine className="h-4 w-4 text-amber" aria-hidden="true" />
          <h2 className="text-sm font-medium text-ink">
            {selectedOptionId ? 'Refine your chosen note' : 'Or write your exact words directly'}
          </h2>
        </div>
        <MessageEditor value={editedNote} onChange={onEditedNoteChange} />
      </div>

      <div className="flex flex-col-reverse items-stretch justify-between gap-3 sm:flex-row sm:items-center">
        <Button variant="ghost" onClick={onBack}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to intention
        </Button>
        <Button size="lg" disabled={!canContinue} onClick={onContinue}>
          Preview & create note
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </motion.div>
  );
}
