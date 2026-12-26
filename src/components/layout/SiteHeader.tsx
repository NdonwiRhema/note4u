import { Link } from 'react-router-dom';
import { Coins, PenLine } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { AccountMenu } from '@/features/auth/components/AccountMenu';
import { Button } from '@/components/ui/Button';
import { ROUTES } from '@/lib/constants/routes';
import { formatTokenCount } from '@/lib/helpers/format';

export interface SiteHeaderProps {
  minimal?: boolean;
}

export function SiteHeader({ minimal = false }: SiteHeaderProps) {
  const { user, profile } = useAuth();

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-paper/90 backdrop-blur-md safe-pt">
      <div className="mx-auto flex h-16 max-w-[var(--container-max)] items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6 lg:px-8">
        <Link
          to={ROUTES.home}
          className="group flex min-w-0 shrink items-center gap-2 text-ink focus-visible:rounded-md sm:gap-2.5"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[9px] bg-wood shadow-xs transition-transform group-hover:scale-[1.03] sm:h-8 sm:w-8 sm:rounded-[10px]">
            <PenLine className="h-3.5 w-3.5 text-ivory sm:h-4 sm:w-4" aria-hidden="true" />
          </span>
          <span className="truncate font-display text-[17px] leading-tight font-semibold tracking-tight min-[400px]:text-[19px] sm:text-2xl">
            Note You Deserve
          </span>
        </Link>

        {!minimal && (
          <nav
            aria-label="Primary navigation"
            className="hidden shrink-0 items-center gap-7 text-sm text-muted md:flex"
          >
            <a href="/#how-it-works" className="whitespace-nowrap transition-colors hover:text-ink">
              How it works
            </a>
            <a href="/#themes" className="whitespace-nowrap transition-colors hover:text-ink">
              Themes
            </a>
            <a href="/#pricing" className="whitespace-nowrap transition-colors hover:text-ink">
              Tokens
            </a>
          </nav>
        )}

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
          {user ? (
            <>
              <Link
                to={ROUTES.wallet}
                className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-border-strong bg-ivory px-3 py-1.5 text-xs font-medium text-wood transition-colors hover:bg-bg-muted sm:inline-flex"
              >
                <Coins className="h-3.5 w-3.5 shrink-0 text-amber" aria-hidden="true" />
                <span>{formatTokenCount(profile?.tokenBalance ?? 0)}</span>
              </Link>
              <AccountMenu />
            </>
          ) : (
            <>
              <Link
                to={ROUTES.auth}
                className="inline-flex min-h-9 shrink-0 items-center justify-center whitespace-nowrap rounded-[var(--radius-sm)] px-2 text-[13px] font-medium leading-none text-muted transition-colors hover:text-ink sm:px-3 sm:text-sm"
              >
                Sign in
              </Link>
              <Link to={ROUTES.create} className="shrink-0">
                <Button size="sm" className="px-2.5 text-[13px] sm:px-3.5 sm:text-sm">
                  Write a note
                </Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
