import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Field';
import { ThemeSelector } from './ThemeSelector';
import { NOTE_LIMITS } from '@/lib/constants/noteTemplates';
import { EMOTIONAL_THEMES_MAP, type EmotionalThemeId } from '@/lib/constants/themes';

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
      className="mx-auto max-w-3xl space-y-5"
    >
      <div className="space-y-2">
        <p className="text-xs font-medium tracking-[0.14em] text-amber uppercase">Step 1 of 3</p>
        <h1 className="font-display text-4xl font-medium tracking-tight text-ink sm:text-[2.75rem]">
          Create a heartfelt note
        </h1>
      </div>

      <div className="space-y-2">
        <div className="flex items-baseline justify-between gap-2">
          <label htmlFor="recipient-name" className="text-sm font-medium text-ink">
            Recipient name
          </label>
        </div>
        <Input
          id="recipient-name"
          value={recipientName}
          maxLength={NOTE_LIMITS.recipientNameMaxLength}
          onChange={(e) => onRecipientNameChange(e.target.value)}
          placeholder="Their name"
        />
      </div>

      <div className="space-y-3">
        <div>
          <h2 className="text-sm font-medium text-ink">Choose an emotional theme</h2>
        </div>
        <ThemeSelector selectedThemeId={themeId} onSelect={onThemeChange} />
      </div>

      <div className="space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <label htmlFor="intention-input" className="text-sm font-medium text-ink">
            Pour out your heart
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
          placeholder={activeTheme?.promptHint ?? 'Write what you want them to know...'}
        />

        {isTooLong && (
          <p className="text-xs text-[var(--color-danger)]">
            Please shorten your note to {NOTE_LIMITS.intentionMaxLength} characters or fewer so we
            keep the essence clear.
          </p>
        )}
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
        <Button size="lg" disabled={!canContinue} loading={loading} onClick={onSubmit}>
          Continue
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </motion.div>
  );
}
