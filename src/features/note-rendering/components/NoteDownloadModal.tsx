import { useState } from 'react';
import { Copy, Download, Check } from 'lucide-react';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/feedback/ToastProvider';
import { ShareNoteButton } from './ShareNoteButton';
import { buildNoteFileName } from '@/lib/helpers/format';
import { triggerImageDownload } from '@/lib/helpers/share';
import type { NoteImageFormat } from '@/features/note-rendering/types/note';

export interface NoteDownloadModalProps {
  open: boolean;
  onClose: () => void;
  imageUrl: string;
  imageFile?: File;
  recipientName?: string | null;
  width?: number;
  height?: number;
  imageFormat?: NoteImageFormat;
}

export function NoteDownloadModal({
  open,
  onClose,
  imageUrl,
  imageFile,
  recipientName,
  width = 1600,
  height = 1600,
  imageFormat = 'png',
}: NoteDownloadModalProps) {
  const [downloading, setDownloading] = useState(false);
  const [copied, setCopied] = useState(false);
  const { pushToast } = useToast();

  const fileName = buildNoteFileName(recipientName, new Date(), imageFormat);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await triggerImageDownload(imageUrl, fileName);
      pushToast({
        tone: 'success',
        title: `${imageFormat.toUpperCase()} saved`,
        description: `${fileName} is ready to keep or send.`,
      });
    } catch {
      pushToast({
        tone: 'error',
        title: 'Download failed',
        description: 'Please try again or right-click the note image to save it.',
      });
    } finally {
      setDownloading(false);
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(imageUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
      pushToast({ tone: 'success', title: 'Image link copied' });
    } catch {
      pushToast({
        tone: 'error',
        title: 'Could not copy link',
        description: 'You can download the PNG directly instead.',
      });
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Your handwritten note"
      description={`${width}×${height} sRGB ${imageFormat.toUpperCase()} — ready to save or share.`}
      maxWidthClass="max-w-xl"
    >
      <div className="space-y-5">
        <div className="overflow-hidden rounded-[var(--radius-lg)] border border-border bg-wood/10 shadow-[var(--shadow-sm)]">
          <img
            src={imageUrl}
            alt="Final rendered handwritten note"
            className="aspect-square w-full object-cover"
          />
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row">
          <Button
            size="lg"
            fullWidth
            loading={downloading}
            onClick={() => void handleDownload()}
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Download {imageFormat.toUpperCase()}
          </Button>
          <ShareNoteButton
            imageUrl={imageUrl}
            imageFile={imageFile}
            fileName={fileName}
            fullWidth
            className="h-12"
          />
          <Button
            variant="outline"
            size="lg"
            onClick={() => void handleCopyLink()}
            aria-label="Copy image link"
            className="shrink-0 sm:w-auto"
          >
            {copied ? (
              <Check className="h-4 w-4 text-[var(--color-success)]" aria-hidden="true" />
            ) : (
              <Copy className="h-4 w-4" aria-hidden="true" />
            )}
            <span className="sm:hidden">Copy link</span>
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
