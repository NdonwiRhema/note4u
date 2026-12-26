import { motion } from 'framer-motion';
import { Sparkles, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Field';
import { ThemeSelector } from './ThemeSelector';
import { NOTE_LIMITS } from '@/lib/constants/noteTemplates';
import { EMOTIONAL_THEMES_MAP, type EmotionalThemeId } from '@/lib/constants/themes';

const INTENTION_EXAMPLES = [
  'I want them to know I noticed how steadily they kept going this year, even on quiet days nobody applauded.',
  'I hope the new year brings them gentler mornings and less pressure to figure everything out at once.',
  'Thank you for being someone I can sit beside without having to explain myself.',
] as const;

export interface IntentionStepProps {
  recipientName: string;
  intention: string;
  themeId: EmotionalThemeId | null;
  onRecipientNameChange: (value: string) => void;
  onIntentionChange: (value: string) => void;
  onThemeChange: (themeId: EmotionalThemeId) => void;
  onSubmit: () => void;
  loading: boolean;
  errorMessage?: string | null;
}

export function IntentionStep({
  recipientName,
  intention,
  themeId,
  onRecipientNameChange,
  onIntentionChange,
  onThemeChange,
  onSubmit,
  loading,
  errorMessage,
}: IntentionStepProps) {
  const activeTheme = themeId ? EMOTIONAL_THEMES_MAP.get(themeId) : null;
  const trimmedLen = intention.trim().length;
  const isTooShort = trimmedLen < NOTE_LIMITS.intentionMinLength;
  const isTooLong = intention.length > NOTE_LIMITS.intentionMaxLength;
  const canContinue = Boolean(themeId && !isTooShort && !isTooLong && !loading);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.28 }}
      className="mx-auto max-w-3xl space-y-8"
    >
      {/* Conversational Header */}
      <div className="space-y-2">
        <p className="inline-flex items-center gap-1.5 text-xs font-medium tracking-[0.14em] text-amber uppercase">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Step 1 of 3
        </p>
        <h1 className="font-display text-4xl font-medium tracking-tight text-ink sm:text-[2.75rem]">
          What do you want them to know?
        </h1>
        <p className="max-w-2xl text-[15px] leading-relaxed text-muted">
          Write honestly in your own voice—no polish required. We only refine what you share and
          never invent details about your relationship.
        </p>
      </div>

      {/* Recipient name (optional) */}
      <div className="space-y-2 rounded-[var(--radius-lg)] border border-border bg-ivory p-5 shadow-[var(--shadow-xs)]">
        <div className="flex items-baseline justify-between gap-2">
          <label htmlFor="recipient-name" className="text-sm font-medium text-ink">
            Their first name
          </label>
          <span className="text-xs text-muted">Optional</span>
        </div>
        <Input
          id="recipient-name"
          value={recipientName}
          maxLength={NOTE_LIMITS.recipientNameMaxLength}
          onChange={(e) => onRecipientNameChange(e.target.value)}
          placeholder="e.g., Maya (or leave blank for a quiet, unnamed note)"
        />
        <p className="text-xs text-muted">
          Leaving this blank lets you address them gently as &ldquo;Dear You,&rdquo; or begin right
          into the note.
        </p>
      </div>

      {/* Emotional theme */}
      <div className="space-y-3 rounded-[var(--radius-lg)] border border-border bg-ivory p-5 shadow-[var(--shadow-xs)]">
        <div>
          <h2 className="text-sm font-medium text-ink">Choose an emotional theme</h2>
          <p className="mt-0.5 text-xs text-muted">
            This shapes the stillness and emphasis of the drafts.
          </p>
        </div>
        <ThemeSelector selectedThemeId={themeId} onSelect={onThemeChange} />
      </div>

      {/* Free-text intention */}
      <div className="space-y-3 rounded-[var(--radius-lg)] border border-border bg-ivory p-5 shadow-[var(--shadow-xs)]">
        <div className="flex items-baseline justify-between gap-2">
          <label htmlFor="intention-input" className="text-sm font-medium text-ink">
            Pour out what you wish they heard
          </label>
          <span
            className={
              isTooLong ? 'text-xs font-medium text-[var(--color-danger)]' : 'text-xs text-muted'
            }
          >
            {intention.length} / {NOTE_LIMITS.intentionMaxLength}
          </span>
        </div>

        <Textarea
          id="intention-input"
          rows={5}
          value={intention}
          onChange={(e) => onIntentionChange(e.target.value)}
          placeholder={
            activeTheme?.promptHint ??
            'Tell us in plain words what you want this person to feel when they read your note...'
          }
        />

        {isTooLong && (
          <p className="text-xs text-[var(--color-danger)]">
            Please shorten your note to {NOTE_LIMITS.intentionMaxLength} characters or fewer so we
            keep the essence clear.
          </p>
        )}

        <div className="space-y-1.5 pt-1">
          <p className="text-[11px] font-medium tracking-wide text-muted uppercase">
            Need a starting nudge?
          </p>
          <div className="flex flex-wrap gap-2">
            {INTENTION_EXAMPLES.map((example) => (
              <button
                key={example}
                type="button"
                onClick={() => onIntentionChange(example)}
                className="cursor-pointer rounded-[var(--radius-sm)] border border-border bg-paper/70 px-2.5 py-1.5 text-left text-xs text-ink-soft transition-colors hover:border-amber/50 hover:bg-bg-muted"
              >
                &ldquo;{example.slice(0, 62)}…&rdquo;
              </button>
            ))}
          </div>
        </div>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-[var(--radius-md)] border border-[var(--color-danger)]/25 bg-[var(--color-danger-bg)] px-4 py-3 text-sm text-[var(--color-danger)]"
        >
          {errorMessage}
        </div>
      )}

      <div className="flex flex-col-reverse items-stretch justify-between gap-3 sm:flex-row sm:items-center">
        <p className="text-xs text-muted">
          Drafting 3 message options is free. Tokens apply only when rendering the final image.
        </p>
        <Button size="lg" disabled={!canContinue} loading={loading} onClick={onSubmit}>
          Draft my note options
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </motion.div>
  );
}
