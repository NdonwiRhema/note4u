import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, PenLine, Trash2 } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { useToast } from '@/components/feedback/ToastProvider';
import { useDeleteSavedNote, useSavedNotes } from '@/features/wallet/hooks/useWalletData';
import { NoteDownloadModal } from '@/features/note-rendering/components/NoteDownloadModal';
import { EMOTIONAL_THEMES_MAP, type EmotionalThemeId } from '@/lib/constants/themes';
import { ROUTES } from '@/lib/constants/routes';
import { formatShortDate } from '@/lib/helpers/format';
import type { SavedNoteRecord } from '@/features/note-rendering/types/note';

export function SavedNotesPage() {
  const { user } = useAuth();
  const { pushToast } = useToast();
  const { data: notes = [], isLoading } = useSavedNotes(user?.uid);
  const deleteNoteMutation = useDeleteSavedNote(user?.uid);
  const [activeNote, setActiveNote] = useState<SavedNoteRecord | null>(null);

  const handleDelete = async (note: SavedNoteRecord) => {
    try {
      await deleteNoteMutation.mutateAsync(note.id);
      pushToast({ tone: 'success', title: 'Note record removed' });
    } catch {
      pushToast({
        tone: 'error',
        title: 'Could not remove note',
        description: 'Please try again in a moment.',
      });
    }
  };

  return (
    <div className="mx-auto max-w-[var(--container-max)] space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <p className="text-xs font-medium tracking-[0.14em] text-amber uppercase">Archive</p>
          <h1 className="font-display text-4xl font-medium text-ink">Your saved notes</h1>
          <p className="text-sm text-muted">
            Revisit, download, or share any note you have rendered.
          </p>
        </div>
        <Link to={ROUTES.create}>
          <Button>
            <PenLine className="h-4 w-4" aria-hidden="true" />
            Write a new note
          </Button>
        </Link>
      </div>

      {isLoading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((slot) => (
            <div
              key={slot}
              className="aspect-square animate-pulse rounded-[var(--radius-lg)] border border-border bg-bg-muted/60"
            />
          ))}
        </div>
      ) : notes.length === 0 ? (
        <div className="rounded-[var(--radius-xl)] border border-dashed border-border-strong bg-ivory/70 px-6 py-16 text-center">
          <h2 className="font-display text-3xl text-ink">Nothing on the table yet.</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
            Once you render your first handwritten note, it will rest here for easy downloads and
            sharing.
          </p>
          <Link to={ROUTES.create} className="mt-6 inline-block">
            <Button size="lg">Write your first note</Button>
          </Link>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {notes.map((note) => {
            const theme = EMOTIONAL_THEMES_MAP.get(note.themeId as EmotionalThemeId);
            return (
              <article
                key={note.id}
                className="flex flex-col overflow-hidden rounded-[var(--radius-lg)] border border-border bg-ivory shadow-[var(--shadow-xs)]"
              >
                {note.imageUrl ? (
                  <img
                    src={note.imageUrl}
                    alt={`Handwritten note${note.recipientName ? ` for ${note.recipientName}` : ''}`}
                    className="aspect-square w-full object-cover"
                  />
                ) : (
                  <div className="flex aspect-square items-center justify-center bg-bg-muted/50 p-6 text-center text-xs text-muted">
                    {note.status === 'refunded'
                      ? 'Render failed — token refunded'
                      : 'Processing or unavailable'}
                  </div>
                )}

                <div className="flex flex-1 flex-col gap-3 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-medium text-ink">
                      {note.recipientName ? `For ${note.recipientName}` : 'Personal note'}
                    </span>
                    <Badge
                      tone={
                        note.status === 'completed'
                          ? 'success'
                          : note.status === 'refunded'
                            ? 'warning'
                            : 'neutral'
                      }
                    >
                      {note.status}
                    </Badge>
                  </div>

                  <p className="line-clamp-2 text-xs leading-relaxed text-muted">
                    {note.messageText}
                  </p>

                  <div className="mt-auto flex items-center justify-between border-t border-border pt-3 text-xs text-muted">
                    <span>
                      {theme?.label ?? 'Note'} · {formatShortDate(note.createdAt)}
                    </span>
                    <div className="flex items-center gap-1">
                      {note.imageUrl && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setActiveNote(note)}
                          aria-label="Preview and download note"
                          className="h-8 px-2"
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => void handleDelete(note)}
                        aria-label="Delete note record"
                        className="h-8 px-2 text-[var(--color-danger)] hover:bg-[var(--color-danger-bg)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {activeNote?.imageUrl && (
        <NoteDownloadModal
          open={Boolean(activeNote)}
          onClose={() => setActiveNote(null)}
          imageUrl={activeNote.imageUrl}
          recipientName={activeNote.recipientName}
          width={activeNote.imageWidth ?? 1600}
          height={activeNote.imageHeight ?? 1600}
          imageFormat={activeNote.imageFormat}
        />
      )}
    </div>
  );
}
