import { Share2 } from 'lucide-react';
import { buildWhatsAppShareUrl } from '@/lib/helpers/share';
import { cn } from '@/lib/utils/cn';

export interface ShareNoteButtonProps {
  imageUrl: string;
  className?: string;
  fullWidth?: boolean;
}

export function ShareNoteButton({
  imageUrl,
  className,
  fullWidth = false,
}: ShareNoteButtonProps) {
  return (
    <a
      href={buildWhatsAppShareUrl(imageUrl, window.location.origin)}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        'inline-flex min-h-12 shrink-0 cursor-pointer items-center justify-center gap-2.5 whitespace-nowrap rounded-[var(--radius-md)] bg-amber px-6 py-3 text-[15px] leading-none font-medium text-ivory shadow-xs transition-all duration-150 select-none hover:bg-amber-hover active:scale-[0.99]',
        fullWidth && 'w-full',
        className,
      )}
    >
      <Share2 className="h-4 w-4" aria-hidden="true" />
      Share on WhatsApp
    </a>
  );
}
