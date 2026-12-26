import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { ROUTES } from '@/lib/constants/routes';

export function NotFoundPage() {
  return (
    <section className="flex min-h-[65svh] items-center justify-center px-4 py-16 text-center">
      <div className="max-w-md space-y-4">
        <p className="text-xs font-medium tracking-[0.16em] text-amber uppercase">404</p>
        <h1 className="font-display text-4xl font-medium text-ink sm:text-5xl">
          This page wandered off the desk.
        </h1>
        <p className="text-sm text-muted">
          Let&apos;s bring you back to where your notes live.
        </p>
        <Link to={ROUTES.home} className="inline-block pt-2">
          <Button size="lg">Return home</Button>
        </Link>
      </div>
    </section>
  );
}
