import { useState } from 'react';
import { motion } from 'framer-motion';
import { NotePaperPreview } from '@/features/note-rendering/components/NotePaperPreview';
import { HANDWRITING_STYLES, type HandwritingStyleId } from '@/lib/constants/noteTemplates';
import { cn } from '@/lib/utils/cn';

const SAMPLE_NOTES = [
  {
    id: 'quiet-pride',
    label: 'Recognition',
    salutation: 'Dear Arun,',
    body: "You carry so much with such calm that people rarely notice the weight. I see the care you put into things even when nobody is keeping score.\n\nThank you for showing up the way you do.",
    closing: 'Rooting for you always,',
    signOff: null,
  },
  {
    id: 'fresh-start',
    label: 'New beginnings',
    salutation: 'Dear You,',
    body: "You don't have to step into January with every answer folded neatly. It is enough to begin softly, keep what feels honest, and let the rest take its time.",
    closing: 'Here is to a kinder year.',
    signOff: null,
  },
  {
    id: 'belonging',
    label: 'Belonging',
    salutation: 'Dear Elena,',
    body: "Whenever you walk into a room, things feel a little less hurried and a little more human. I'm glad our paths stayed close this year.",
    closing: 'Always glad you are here.',
    signOff: '— Tess',
  },
] as const;

export function ExampleNotePreview() {
  const [selectedNoteIndex, setSelectedNoteIndex] = useState(0);
  const [fontStyleId, setFontStyleId] = useState<HandwritingStyleId>('kalam');

  const activeNote = SAMPLE_NOTES[selectedNoteIndex] ?? SAMPLE_NOTES[0];

  return (
    <section id="example-note" className="scroll-mt-20 border-b border-border/70 bg-ivory/50">
      <div className="mx-auto max-w-[var(--container-max)] px-4 py-16 sm:px-6 sm:py-22 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.6 }}
            className="mx-auto w-full max-w-[440px] lg:col-span-5 lg:max-w-none"
          >
            <NotePaperPreview
              salutation={activeNote.salutation}
              body={activeNote.body}
              closing={activeNote.closing}
              signOff={activeNote.signOff}
              fontStyleId={fontStyleId}
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.6, delay: 0.08 }}
            className="space-y-7 lg:col-span-7"
          >
            <div className="space-y-3">
              <p className="text-xs font-medium tracking-[0.16em] text-amber uppercase">
                No clichés, no props
              </p>
              <h2 className="font-display text-4xl font-medium tracking-tight text-ink sm:text-5xl">
                Just paper, wood, and the exact words you chose.
              </h2>
              <p className="max-w-xl text-[15px] leading-relaxed text-muted sm:text-base">
                Image models misspell handwriting and invent flourishes. We keep the paper scene
                pure and place your exact approved words onto the sheet deterministically, so
                every comma and name arrives intact.
              </p>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-medium tracking-wide text-muted uppercase">
                Preview a sentiment
              </p>
              <div className="flex flex-wrap gap-2">
                {SAMPLE_NOTES.map((note, index) => (
                  <button
                    key={note.id}
                    type="button"
                    onClick={() => setSelectedNoteIndex(index)}
                    className={cn(
                      'cursor-pointer rounded-full border px-4 py-2 text-sm font-medium transition-colors',
                      selectedNoteIndex === index
                        ? 'border-ink bg-ink text-ivory'
                        : 'border-border-strong bg-ivory text-ink hover:bg-bg-muted',
                    )}
                  >
                    {note.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-medium tracking-wide text-muted uppercase">
                Handwriting voice
              </p>
              <div className="grid gap-2.5 sm:grid-cols-3">
                {HANDWRITING_STYLES.map((style) => (
                  <button
                    key={style.id}
                    type="button"
                    onClick={() => setFontStyleId(style.id)}
                    className={cn(
                      'cursor-pointer rounded-[var(--radius-md)] border px-3.5 py-3 text-left transition-all',
                      fontStyleId === style.id
                        ? 'border-amber bg-[var(--color-amber-soft)] shadow-xs'
                        : 'border-border bg-ivory hover:border-border-strong',
                    )}
                  >
                    <span className={cn('block text-xl leading-tight text-ink', style.cssClass)}>
                      {style.label}
                    </span>
                    <span className="mt-1 block text-xs text-muted">{style.description}</span>
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
