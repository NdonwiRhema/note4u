import { useState } from 'react';
import { Share2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/feedback/ToastProvider';
import { envConfig } from '@/lib/config/env';
import {
  buildNoteShareCaption,
  canShareFiles,
  fetchImageAsFile,
  isAbortError,
  triggerImageDownload,
} from '@/lib/helpers/share';

export interface ShareNoteButtonProps {
  imageUrl: string;
  imageFile?: File;
  fileName: string;
  title?: string;
  className?: string;
  fullWidth?: boolean;
}

export function ShareNoteButton({
  imageUrl,
  imageFile,
  fileName,
  title = 'A note for you',
  className,
  fullWidth = false,
}: ShareNoteButtonProps) {
  const [sharing, setSharing] = useState(false);
  const { pushToast } = useToast();

  const handleShare = async () => {
    setSharing(true);
    try {
      const file = imageFile ?? (await fetchImageAsFile(imageUrl, fileName));
      const caption = buildNoteShareCaption(envConfig.appUrl);
      if (canShareFiles(file)) {
        await navigator.share({
          files: [file],
          title,
          text: caption,
        });
        return;
      }

      if (typeof navigator.share === 'function') {
        await navigator.share({
          title,
          text: `${caption}\n\nView the note image: ${imageUrl}`,
        });
        return;
      }

      if (navigator.maxTouchPoints > 0) {
        pushToast({
          tone: 'error',
          title: 'Native sharing unavailable',
          description: 'Open this page over HTTPS in a browser that supports native sharing.',
        });
        return;
      }

      // Graceful fallback when Web Share file sharing is unavailable (e.g. desktop browsers)
      await triggerImageDownload(imageUrl, fileName);
      pushToast({
        tone: 'info',
        title: 'Note downloaded instead',
        description: 'Direct image sharing isn’t supported in this browser, so we saved the PNG.',
      });
    } catch (error) {
      if (isAbortError(error)) {
        // User cancellation is normal behavior, not an error.
        return;
      }
      pushToast({
        tone: 'error',
        title: 'Could not share image',
        description: 'Download the image to share it manually.',
      });
    } finally {
      setSharing(false);
    }
  };

  return (
    <Button
      variant="secondary"
      loading={sharing}
      fullWidth={fullWidth}
      className={className}
      onClick={() => void handleShare()}
    >
      <Share2 className="h-4 w-4" aria-hidden="true" />
      Share note
    </Button>
  );
}
