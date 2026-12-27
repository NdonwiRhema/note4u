import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Coins,
  Download,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { NotePaperPreview } from '@/features/note-rendering/components/NotePaperPreview';
import { ShareNoteButton } from '@/features/note-rendering/components/ShareNoteButton';
import { TokenBalance } from '@/features/wallet/components/TokenBalance';
import { MessageEditor } from './MessageEditor';
import {
  HANDWRITING_STYLES,
  NOTE_LIMITS,
  NOTE_TEMPLATES,
  type HandwritingStyleId,
  type NoteTemplateId,
} from '@/lib/constants/noteTemplates';
import { buildNoteFileName, formatTokenCount } from '@/lib/helpers/format';
import { cn } from '@/lib/utils/cn';
import type { NoteDraftFields } from '@/features/note-creation/types/creation';
import type {
  GeneratedNoteImage,
  NoteImageFormat,
} from '@/features/note-rendering/types/note';

export interface RenderStepProps {
  recipientName: string;
  editedNote: NoteDraftFields;
  templateId: NoteTemplateId;
  fontStyleId: HandwritingStyleId;
  tokenBalance: number;
  generating: boolean;
  errorMessage: string | null;
  generatedNote: GeneratedNoteImage | null;
  onEditedNoteChange: (next: NoteDraftFields) => void;
  onTemplateChange: (id: NoteTemplateId) => void;
  onFontStyleChange: (id: HandwritingStyleId) => void;
  onImageFormatChange: () => void;
  onGenerate: (previewElement: HTMLDivElement, format: NoteImageFormat) => void;
  onOpenDownloadModal: () => void;
  onOpenTopUp: () => void;
  onBack: () => void;
  onCreateAnother: () => void;
}

export function RenderStep({
  recipientName,
  editedNote,
  templateId,
  fontStyleId,
  tokenBalance,
  generating,
  errorMessage,
  generatedNote,
  onEditedNoteChange,
  onTemplateChange,
  onFontStyleChange,
  onImageFormatChange,
  onGenerate,
  onOpenDownloadModal,
  onOpenTopUp,
  onBack,
  onCreateAnother,
}: RenderStepProps) {
  const previewRef = useRef<HTMLDivElement>(null);
  const previewColumnRef = useRef<HTMLDivElement>(null);
  const [imageFormat, setImageFormat] = useState<NoteImageFormat>('png');
  const tokenCost = NOTE_LIMITS.noteImageTokenCost;
  const hasEnoughTokens = tokenBalance >= tokenCost;
  const isBodyTooLong = editedNote.body.length > NOTE_LIMITS.messageMaxLength;
  const fileName = buildNoteFileName(
    recipientName,
    new Date(),
    generatedNote?.imageFormat ?? imageFormat,
  );

  useEffect(() => {
    if (generatedNote) {
      previewColumnRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    }
  }, [generatedNote]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.28 }}
      className="space-y-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <p className="text-xs font-medium tracking-[0.14em] text-amber uppercase">Step 3 of 3</p>
          <h1 className="font-display text-4xl font-medium tracking-tight text-ink sm:text-[2.6rem]">
            {generatedNote ? 'Your note is ready to keep.' : 'Set your words on paper.'}
          </h1>
        </div>
        <TokenBalance balance={tokenBalance} />
      </div>

      {/* Desktop two-column; Mobile single column with prominent preview */}
      <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
        {/* Preview Column (shown first on mobile, right side on desktop) */}
        <div
          ref={previewColumnRef}
          className="order-1 scroll-mt-24 space-y-4 lg:order-2 lg:col-span-6 lg:sticky lg:top-24"
        >
          <div className="relative">
            <NotePaperPreview
              salutation={editedNote.salutation}
              body={editedNote.body}
              closing={editedNote.closing}
              signOff={editedNote.signOff}
              fontStyleId={fontStyleId}
              imageUrl={generatedNote?.imageUrl}
              captureRef={previewRef}
              caption={
                generatedNote
                  ? `Rendered ${generatedNote.width}×${generatedNote.height} ${generatedNote.imageFormat.toUpperCase()}`
                  : 'Live preview — export as a 1600×1600 PNG or JPEG'
              }
            />
            {generating && (
              <div
                aria-live="polite"
                className="absolute inset-0 flex flex-col items-center justify-center rounded-[var(--radius-xl)] bg-wood-deep/65 p-6 text-center text-ivory backdrop-blur-[2px]"
              >
                <Loader2 className="h-8 w-8 animate-spin text-amber" aria-hidden="true" />
                <p className="mt-4 font-display text-2xl">Exporting your note…</p>
                <p className="mt-1.5 max-w-xs text-xs text-ivory/80">
                Exporting your preview and securely saving the finished image.
                </p>
              </div>
            )}
          </div>

          {generatedNote && (
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <Button size="lg" fullWidth onClick={onOpenDownloadModal}>
                <Download className="h-4 w-4" aria-hidden="true" />
                Preview & download {generatedNote.imageFormat.toUpperCase()}
              </Button>
              <ShareNoteButton
                imageUrl={generatedNote.imageUrl}
                imageFile={generatedNote.imageFile}
                fileName={fileName}
                fullWidth
                className="h-12"
              />
            </div>
          )}
        </div>

        {/* Controls Column */}
        <div className="order-2 space-y-5 lg:order-1 lg:col-span-6">
          {/* Style & Template */}
          <div className="space-y-4 rounded-[var(--radius-lg)] border border-border bg-ivory p-5 shadow-[var(--shadow-xs)]">
            <div className="space-y-2.5">
              <h2 className="text-xs font-medium tracking-wide text-muted uppercase">
                Handwriting style
              </h2>
              <div className="grid gap-2 sm:grid-cols-3">
                {HANDWRITING_STYLES.map((style) => (
                  <button
                    key={style.id}
                    type="button"
                    disabled={generating}
                    onClick={() => onFontStyleChange(style.id)}
                    className={cn(
                      'cursor-pointer rounded-[var(--radius-md)] border px-3 py-2.5 text-left transition-all disabled:cursor-not-allowed disabled:opacity-60',
                      fontStyleId === style.id
                        ? 'border-amber bg-[var(--color-amber-soft)]'
                        : 'border-border bg-paper/40 hover:border-border-strong',
                    )}
                  >
                    <span className={cn('block text-lg text-ink', style.cssClass)}>
                      {style.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5 border-t border-border pt-4">
              <h2 className="text-xs font-medium tracking-wide text-muted uppercase">
                Paper & wood
              </h2>
              <div className="grid gap-2 sm:grid-cols-2">
                {NOTE_TEMPLATES.map((template) => (
                  <button
                    key={template.id}
                    type="button"
                    disabled={generating}
                    onClick={() => onTemplateChange(template.id)}
                    className={cn(
                      'flex cursor-pointer items-center gap-3 rounded-[var(--radius-md)] border px-3 py-2.5 text-left transition-all disabled:cursor-not-allowed disabled:opacity-60',
                      templateId === template.id
                        ? 'border-amber bg-[var(--color-amber-soft)]'
                        : 'border-border bg-paper/40 hover:border-border-strong',
                    )}
                  >
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-black/10"
                      style={{ backgroundColor: template.woodAccent }}
                    >
                      <span
                        className="h-5 w-4 rounded-[1px]"
                        style={{ backgroundColor: template.paperColor }}
                      />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-xs font-medium text-ink">
                        {template.label}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Exact message editor */}
          <div className="space-y-3 rounded-[var(--radius-lg)] border border-border bg-ivory p-5 shadow-[var(--shadow-xs)]">
            <h2 className="text-xs font-medium tracking-wide text-muted uppercase">
              Exact text to print
            </h2>
            <MessageEditor value={editedNote} onChange={onEditedNoteChange} />
          </div>

          {/* Token Cost Notice */}
          <div className="rounded-[var(--radius-lg)] border border-border bg-ivory p-5 shadow-[var(--shadow-xs)]">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <p className="flex items-center gap-1.5 text-sm font-medium text-ink">
                  <Coins className="h-4 w-4 text-amber" aria-hidden="true" />
                  Cost to save image: {formatTokenCount(tokenCost)}
                </p>
                <p className="text-xs text-muted">
                  Your balance: {formatTokenCount(tokenBalance)}. One token is reserved after
                  export and charged when the image is saved; incomplete uploads are refunded.
                </p>
              </div>
              {!hasEnoughTokens && (
                <Button variant="outline" size="sm" onClick={onOpenTopUp} className="shrink-0">
                  Add tokens
                </Button>
              )}
            </div>

            {generatedNote && (
              <div className="mt-4 flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-success)]/25 bg-[var(--color-success-bg)] px-3.5 py-2.5 text-xs text-[var(--color-success)]">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Saved to your account. Changing text lets you render an updated copy.</span>
              </div>
            )}

            {errorMessage && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[var(--color-danger)]/25 bg-[var(--color-danger-bg)] px-3.5 py-2.5 text-xs text-[var(--color-danger)]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{errorMessage}</span>
              </div>
            )}

            {!generatedNote && (
              <div className="mt-4 space-y-2">
                <p className="text-xs font-medium text-muted">Image format</p>
                <div className="flex gap-2" role="group" aria-label="Image format">
                  {(['png', 'jpeg'] as const).map((format) => (
                    <button
                      key={format}
                      type="button"
                      aria-pressed={imageFormat === format}
                      disabled={generating}
                      onClick={() => {
                        if (format === imageFormat) return;
                        setImageFormat(format);
                        onImageFormatChange();
                      }}
                      className={cn(
                        'rounded-[var(--radius-md)] border px-3 py-2 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60',
                        imageFormat === format
                          ? 'border-amber bg-[var(--color-amber-soft)] text-ink'
                          : 'border-border bg-paper/40 text-muted hover:border-border-strong',
                      )}
                    >
                      {format.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
              {hasEnoughTokens ? (
                <Button
                  size="lg"
                  fullWidth
                  loading={generating}
                  disabled={!editedNote.body.trim() || isBodyTooLong}
                  onClick={() => {
                    if (previewRef.current) onGenerate(previewRef.current, imageFormat);
                  }}
                >
                  {generatedNote ? (
                    <>
                      <RefreshCw className="h-4 w-4" aria-hidden="true" />
                      Render updated version
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" aria-hidden="true" />
                      Create handwritten note
                    </>
                  )}
                </Button>
              ) : (
                <Button variant="secondary" size="lg" fullWidth onClick={onOpenTopUp}>
                  <Coins className="h-4 w-4" aria-hidden="true" />
                  Get tokens to render
                </Button>
              )}
            </div>
          </div>

          {/* Navigation actions */}
          <div className="flex flex-col-reverse items-stretch gap-2.5 pt-1 min-[420px]:flex-row min-[420px]:items-center min-[420px]:justify-between">
            <Button variant="ghost" size="sm" onClick={onBack}>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to options
            </Button>
            <Button variant="outline" size="sm" onClick={onCreateAnother}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Create another note
            </Button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
