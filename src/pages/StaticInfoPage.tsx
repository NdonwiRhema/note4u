import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { ROUTES } from '@/lib/constants/routes';

interface StaticInfoPageProps {
  eyebrow: string;
  title: string;
  sections: readonly { heading: string; body: string }[];
}

export function StaticInfoPage({ eyebrow, title, sections }: StaticInfoPageProps) {
  return (
    <article className="mx-auto max-w-3xl space-y-8 px-4 py-14 sm:px-6 lg:px-8">
      <div className="space-y-2">
        <Link
          to={ROUTES.home}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted transition-colors hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back home
        </Link>
        <p className="pt-2 text-xs font-medium tracking-[0.14em] text-amber uppercase">{eyebrow}</p>
        <h1 className="font-display text-4xl font-medium text-ink sm:text-5xl">{title}</h1>
      </div>

      <div className="space-y-6 rounded-[var(--radius-xl)] border border-border bg-ivory p-6 shadow-[var(--shadow-xs)] sm:p-8">
        {sections.map((section) => (
          <section key={section.heading} className="space-y-2">
            <h2 className="font-display text-2xl font-medium text-ink">{section.heading}</h2>
            <p className="text-sm leading-relaxed text-muted">{section.body}</p>
          </section>
        ))}
      </div>
    </article>
  );
}
