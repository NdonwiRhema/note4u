import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { EMOTIONAL_THEMES } from '@/lib/constants/themes';
import { ROUTES } from '@/lib/constants/routes';

export function ThemeShowcase() {
  return (
    <section id="themes" className="scroll-mt-20 border-b border-border/70 bg-ivory/45">
      <div className="mx-auto max-w-[var(--container-max)] px-4 py-16 sm:px-6 sm:py-22 lg:px-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-xl space-y-3">
            <p className="text-xs font-medium tracking-[0.16em] text-amber uppercase">
              Emotional themes
            </p>
            <h2 className="font-display text-4xl font-medium tracking-tight text-ink sm:text-5xl">
              Start from what they truly need to hear.
            </h2>
          </div>
          <Link
            to={ROUTES.create}
            className="text-sm font-medium text-ink underline decoration-amber/70 underline-offset-4 transition-colors hover:text-amber"
          >
            Choose a theme and begin
          </Link>
        </div>

        <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {EMOTIONAL_THEMES.map((theme, index) => (
            <motion.div
              key={theme.id}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.4, delay: Math.min(index * 0.03, 0.24) }}
            >
              <Link
                to={`${ROUTES.create}?theme=${theme.id}`}
                className="group block h-full rounded-[var(--radius-md)] border border-border bg-ivory p-4 transition-all hover:border-amber/60 hover:shadow-[var(--shadow-sm)]"
              >
                <p className="font-display text-xl font-medium text-ink transition-colors group-hover:text-wood">
                  {theme.label}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted">{theme.tagline}</p>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
