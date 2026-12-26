import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { NotePaperPreview } from '@/features/note-rendering/components/NotePaperPreview';
import { ROUTES } from '@/lib/constants/routes';

export function HeroSection() {
  return (
    <section className="relative overflow-hidden border-b border-border/70">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 h-[420px] w-[780px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(184,121,61,0.12),transparent_68%)]"
      />
      <div className="mx-auto grid max-w-[var(--container-max)] items-center gap-12 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-12 lg:gap-10 lg:px-8 lg:py-24">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-6 lg:col-span-6"
        >
          <p className="inline-flex items-center gap-2 rounded-full border border-border-strong bg-ivory/80 px-3.5 py-1 text-xs font-medium tracking-[0.14em] text-wood uppercase">
            <span className="h-1.5 w-1.5 rounded-full bg-amber" aria-hidden="true" />
            New Year Notes
          </p>

          <h1 className="font-display text-5xl leading-[1.04] font-medium tracking-tight text-ink sm:text-6xl lg:text-[4.25rem]">
            Some things deserve to be said.
          </h1>

          <p className="max-w-lg text-base leading-relaxed text-muted sm:text-lg">
            Turn what you wish someone knew into a little handwritten note they&apos;ll want to
            keep.
          </p>

          <div className="flex flex-col gap-2.5 pt-1 min-[420px]:flex-row min-[420px]:flex-wrap min-[420px]:items-center min-[420px]:gap-3">
            <Link to={ROUTES.create} className="w-full min-[420px]:w-auto">
              <Button size="lg" className="w-full min-[420px]:w-auto">
                Write a note
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>
            <a href="#example-note" className="w-full min-[420px]:w-auto">
              <Button variant="outline" size="lg" className="w-full min-[420px]:w-auto">
                See an example
              </Button>
            </a>
          </div>

          <p className="text-xs text-muted">
            Your words stay the source of truth. Draft freely before you choose a single line.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.78, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto w-full max-w-[490px] lg:col-span-6 lg:max-w-none"
        >
          <NotePaperPreview
            salutation="Dear Maya,"
            body={
              "I hope this year gives you a little more room to breathe. You have a quiet way of making ordinary days feel steadier just by being there.\n\nI just didn't want another year to begin without saying that out loud."
            }
            closing="With warmth,"
            signOff="— Sam"
            fontStyleId="kalam"
            animate
            caption="Square 1600×1600 PNG · Warm ivory cotton paper on dark polished walnut"
          />
        </motion.div>
      </div>
    </section>
  );
}
