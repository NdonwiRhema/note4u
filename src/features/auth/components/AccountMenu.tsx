import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Coins, FileText, LogOut, PenLine, User } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTES } from '@/lib/constants/routes';
import { formatTokenCount } from '@/lib/helpers/format';

export function AccountMenu() {
  const { user, profile, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  if (!user) return null;

  const displayName = profile?.displayName ?? user.displayName ?? 'Account';
  const initials = displayName
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleSignOut = async () => {
    setOpen(false);
    await signOut();
    navigate(ROUTES.home);
  };

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex cursor-pointer items-center gap-2 rounded-full border border-border-strong bg-ivory p-1 text-sm text-ink transition-colors hover:bg-bg-muted sm:py-1 sm:pr-3 sm:pl-1"
      >
        {user.photoURL ? (
          <img
            src={user.photoURL}
            alt=""
            className="h-7 w-7 rounded-full object-cover"
            referrerPolicy="no-referrer"
          />
        ) : (
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-wood text-xs font-medium text-ivory">
            {initials || <User className="h-3.5 w-3.5" />}
          </span>
        )}
        <span className="hidden max-w-[110px] truncate font-medium sm:inline">
          {displayName.split(' ')[0]}
        </span>
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-60 rounded-[var(--radius-lg)] border border-border bg-ivory p-2 shadow-[var(--shadow-md)]"
        >
          <div className="border-b border-border px-3 py-2.5">
            <p className="truncate text-sm font-medium text-ink">{displayName}</p>
            <p className="truncate text-xs text-muted">{user.email}</p>
            <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[var(--color-amber-soft)] px-2.5 py-0.5 text-xs font-medium text-wood">
              <Coins className="h-3 w-3 text-amber" aria-hidden="true" />
              {formatTokenCount(profile?.tokenBalance ?? 0)}
            </div>
          </div>

          <div className="mt-1 space-y-0.5">
            <Link
              to={ROUTES.create}
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-[var(--radius-sm)] px-3 py-2 text-sm text-ink transition-colors hover:bg-bg-muted"
            >
              <PenLine className="h-4 w-4 text-muted" aria-hidden="true" />
              Write a note
            </Link>
            <Link
              to={ROUTES.notes}
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-[var(--radius-sm)] px-3 py-2 text-sm text-ink transition-colors hover:bg-bg-muted"
            >
              <FileText className="h-4 w-4 text-muted" aria-hidden="true" />
              Saved notes
            </Link>
            <Link
              to={ROUTES.wallet}
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-[var(--radius-sm)] px-3 py-2 text-sm text-ink transition-colors hover:bg-bg-muted"
            >
              <Coins className="h-4 w-4 text-muted" aria-hidden="true" />
              Tokens & billing
            </Link>
          </div>

          <div className="mt-1 border-t border-border pt-1">
            <button
              type="button"
              role="menuitem"
              onClick={() => void handleSignOut()}
              className="flex w-full cursor-pointer items-center gap-2.5 rounded-[var(--radius-sm)] px-3 py-2 text-left text-sm text-[var(--color-danger)] transition-colors hover:bg-[var(--color-danger-bg)]"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
