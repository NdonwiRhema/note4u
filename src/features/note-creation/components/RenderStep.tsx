import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Coins,
  Download,
  Loader2,
  Plus,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { NotePaperPreview } from '@/features/note-rendering/components/NotePaperPreview';
import { ShareNoteButton } from '@/features/note-rendering/components/ShareNoteButton';
import { TokenBalance } from '@/features/wallet/components/TokenBalance';
import { formatTokenCount } from '@/lib/helpers/format';
import type { NoteDraftFields } from '@/features/note-creation/types/creation';
import type { GeneratedNoteImage } from '@/features/note-rendering/types/note';
import {
  DEFAULT_HANDWRITING_STYLE_ID,
  NOTE_LIMITS,
  type HandwritingStyleId,
} from '@/lib/constants/noteTemplates';

export interface RenderStepProps {
  editedNote: NoteDraftFields;
  fontStyleId: HandwritingStyleId;
  tokenBalance: number;
  generating: boolean;
  errorMessage: string | null;
  generatedNote: GeneratedNoteImage | null;
  onGenerate: (previewElement: HTMLDivElement, format: 'png') => void;
  onOpenDownloadModal: () => void;
  onOpenTopUp: () => void;
  onBack: () => void;
  onCreateAnother: () => void;
}

export function RenderStep({
  editedNote,
  fontStyleId,
  tokenBalance,
  generating,
  errorMessage,
  generatedNote,
  onGenerate,
  onOpenDownloadModal,
  onOpenTopUp,
  onBack,
  onCreateAnother,
}: RenderStepProps) {
  const previewRef = useRef<HTMLDivElement>(null);
  const previewColumnRef = useRef<HTMLDivElement>(null);
  const tokenCost = NOTE_LIMITS.noteImageTokenCost;
  const hasEnoughTokens = tokenBalance >= tokenCost;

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
            {generatedNote ? 'Your note is ready.' : 'Review your note'}
          </h1>
        </div>
        <TokenBalance balance={tokenBalance} />
      </div>

      <div className="mx-auto max-w-3xl space-y-4">
        <div ref={previewColumnRef} className="scroll-mt-24 space-y-4">
          <div className="relative">
            <NotePaperPreview
              salutation={editedNote.salutation}
              body={editedNote.body}
              closing={editedNote.closing}
              signOff={editedNote.signOff}
              fontStyleId={fontStyleId || DEFAULT_HANDWRITING_STYLE_ID}
              imageUrl={generatedNote?.imageUrl}
              captureRef={previewRef}
              caption={generatedNote ? 'Your saved note' : 'Final message preview'}
            />
            {generating && (
              <div
                aria-live="polite"
                className="absolute inset-0 flex flex-col items-center justify-center rounded-[var(--radius-xl)] bg-wood-deep/65 p-6 text-center text-ivory backdrop-blur-[2px]"
              >
                <Loader2 className="h-8 w-8 animate-spin text-amber" aria-hidden="true" />
                <p className="mt-4 font-display text-2xl">Creating your note…</p>
              </div>
            )}
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[var(--color-danger)]/25 bg-[var(--color-danger-bg)] px-3.5 py-2.5 text-sm text-[var(--color-danger)]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}

          {generatedNote ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-success)]/25 bg-[var(--color-success-bg)] px-3.5 py-2.5 text-xs text-[var(--color-success)]">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Saved to your account.</span>
              </div>
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <Button size="lg" fullWidth onClick={onOpenDownloadModal}>
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Download image
                </Button>
                <ShareNoteButton imageUrl={generatedNote.imageUrl} fullWidth className="h-12" />
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="flex items-center gap-1.5 text-sm text-muted">
                <Coins className="h-4 w-4 text-amber" aria-hidden="true" />
                Rendering costs {formatTokenCount(tokenCost)}.
              </p>
              {hasEnoughTokens ? (
                <Button
                  size="lg"
                  fullWidth
                  loading={generating}
                  onClick={() => {
                    if (previewRef.current) onGenerate(previewRef.current, 'png');
                  }}
                >
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  Create handwritten note
                </Button>
              ) : (
                <div className="space-y-2">
                  <p className="text-sm text-muted">
                    You need more credits. Payments and upgrades are coming soon.
                  </p>
                  <Button variant="outline" size="lg" fullWidth onClick={onOpenTopUp}>
                    <Coins className="h-4 w-4" aria-hidden="true" />
                    View credit options
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>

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
    </motion.div>
  );
}
