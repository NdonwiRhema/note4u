import { motion } from 'framer-motion';
import { Feather, MessageSquareHeart, Sparkles } from 'lucide-react';

const STEPS = [
  {
    number: '01',
    icon: MessageSquareHeart,
    title: 'Say what is on your heart',
    description:
      'Enter their name if you like, pick an emotional theme, and write honestly in your own words. Rough thoughts are completely welcome.',
  },
  {
    number: '02',
    icon: Sparkles,
    title: 'Choose the words that fit',
    description:
      'We shape three concise, grounded variations—never inventing memories or traits you didn’t share. Pick one and edit every word freely.',
  },
  {
    number: '03',
    icon: Feather,
    title: 'Keep or send the note',
    description:
      'Your exact message is typeset onto warm textured ivory paper resting on polished walnut. Download the crisp PNG or share straight from mobile.',
  },
] as const;

export function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-20 border-b border-border/70">
      <div className="mx-auto max-w-[var(--container-max)] px-4 py-16 sm:px-6 sm:py-22 lg:px-8">
        <div className="max-w-xl space-y-3">
          <p className="text-xs font-medium tracking-[0.16em] text-amber uppercase">
            How it works
          </p>
          <h2 className="font-display text-4xl font-medium tracking-tight text-ink sm:text-5xl">
            Three quiet steps from thought to keepsake.
          </h2>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {STEPS.map((step, index) => {
            const Icon = step.icon;
            return (
              <motion.div
                key={step.number}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.5, delay: index * 0.08 }}
                className="flex flex-col rounded-[var(--radius-lg)] border border-border bg-ivory p-6 shadow-[var(--shadow-xs)]"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-amber-soft)] text-wood">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="font-display text-2xl font-medium text-muted/60">
                    {step.number}
                  </span>
                </div>
                <h3 className="mt-5 font-display text-2xl font-medium text-ink">{step.title}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-muted">{step.description}</p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
