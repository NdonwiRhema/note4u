import { Link } from 'react-router-dom';
import { PenLine } from 'lucide-react';
import { ROUTES } from '@/lib/constants/routes';

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-border bg-ivory/70">
      <div className="mx-auto flex max-w-[var(--container-max)] flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div className="space-y-1.5">
          <Link to={ROUTES.home} className="inline-flex items-center gap-2 text-ink">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-wood">
              <PenLine className="h-3.5 w-3.5 text-ivory" aria-hidden="true" />
            </span>
            <span className="font-display text-lg font-semibold">Note You Deserve</span>
          </Link>
          <p className="text-xs text-muted">
            Quiet, handwritten wishes made to be kept. © {year} Note You Deserve.
          </p>
        </div>

        <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-6 text-sm text-muted">
          <Link to={ROUTES.terms} className="transition-colors hover:text-ink">
            Terms
          </Link>
          <Link to={ROUTES.privacy} className="transition-colors hover:text-ink">
            Privacy
          </Link>
          <Link to={ROUTES.contact} className="transition-colors hover:text-ink">
            Contact
          </Link>
        </nav>
      </div>
    </footer>
  );
}
