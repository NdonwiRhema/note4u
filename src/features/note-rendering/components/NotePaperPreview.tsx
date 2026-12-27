import { motion } from 'framer-motion';
import type { Ref } from 'react';
import { cn } from '@/lib/utils/cn';
import { HANDWRITING_STYLES, type HandwritingStyleId } from '@/lib/constants/noteTemplates';

export interface NotePaperPreviewProps {
  salutation?: string | null;
  body: string;
  closing?: string | null;
  signOff?: string | null;
  fontStyleId?: HandwritingStyleId;
  imageUrl?: string | null;
  caption?: string;
  className?: string;
  animate?: boolean;
  captureRef?: Ref<HTMLDivElement>;
}

/**
 * Exact measured bounds of the blank cotton paper sheet inside
 * `public/images/blank-note-paper.jpg` (1024x1024).
 */
const PAPER_BOUNDS = {
  left: '24.41%',
  top: '13.87%',
  width: '50.98%',
  height: '72.66%',
} as const;

export function NotePaperPreview({
  salutation,
  body,
  closing,
  signOff,
  fontStyleId = 'kalam',
  imageUrl,
  caption,
  className,
  animate = false,
  captureRef,
}: NotePaperPreviewProps) {
  const fontClass =
    HANDWRITING_STYLES.find((style) => style.id === fontStyleId)?.cssClass ??
    'font-handwriting-kalam';

  const totalChars =
    (salutation?.length ?? 0) + body.length + (closing?.length ?? 0) + (signOff?.length ?? 0);

  const fontSizeClass =
    totalChars > 340
      ? 'text-[clamp(0.56rem,1.45vw,0.78rem)] leading-[1.48]'
      : totalChars > 220
        ? 'text-[clamp(0.64rem,1.65vw,0.88rem)] leading-[1.52]'
        : totalChars > 140
          ? 'text-[clamp(0.72rem,1.85vw,1.02rem)] leading-[1.56]'
          : 'text-[clamp(0.82rem,2.15vw,1.16rem)] leading-[1.58]';

  const paragraphs = body
    .split(/\r?\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <figure className={cn('w-full', className)}>
      <div
        ref={captureRef}
        className="relative aspect-square w-full overflow-hidden rounded-[var(--radius-xl)] wood-surface shadow-[var(--shadow-lg)]"
      >
        {imageUrl ? (
          <img
            src={imageUrl}
            alt="Generated handwritten note resting on polished dark wood"
            className="h-full w-full object-cover"
          />
        ) : (
          <>
            <img
              src="/images/blank-note-paper.jpg"
              alt="Warm ivory cotton paper resting on polished dark walnut wood"
              className="h-full w-full object-cover select-none"
              draggable={false}
            />
            <div
              style={{
                left: PAPER_BOUNDS.left,
                top: PAPER_BOUNDS.top,
                width: PAPER_BOUNDS.width,
                height: PAPER_BOUNDS.height,
              }}
              className="absolute flex flex-col justify-center overflow-hidden px-[8%] py-[10%]"
            >
              <motion.div
                initial={animate ? { opacity: 0, y: 6 } : false}
                animate={animate ? { opacity: 1, y: 0 } : undefined}
                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                className={cn(
                  fontClass,
                  fontSizeClass,
                  'space-y-[0.7em] break-words text-[#241E1A]/92',
                )}
              >
                {salutation?.trim() && <p className="text-[#1F1915]">{salutation.trim()}</p>}

                <div className="space-y-[0.65em]">
                  {paragraphs.map((paragraph, index) => (
                    <p key={index}>{paragraph}</p>
                  ))}
                </div>

                {closing?.trim() && <p className="pt-[0.25em]">{closing.trim()}</p>}

                {signOff?.trim() && <p className="pt-[0.15em] text-[#2B2420]">{signOff.trim()}</p>}
              </motion.div>
            </div>
          </>
        )}
      </div>
      {caption && (
        <figcaption className="mt-3 text-center text-xs text-muted">{caption}</figcaption>
      )}
    </figure>
  );
}
