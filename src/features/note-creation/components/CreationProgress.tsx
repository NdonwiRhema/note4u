import { Check } from 'lucide-react';
import { cn } from '@/lib/utils/cn';
import type { CreationStage } from '@/features/note-creation/types/creation';

const STAGES: readonly { id: CreationStage; step: number; label: string }[] = [
  { id: 'intention', step: 1, label: 'Your intention' },
  { id: 'options', step: 2, label: 'Choose the words' },
  { id: 'render', step: 3, label: 'Create the note' },
];

export interface CreationProgressProps {
  stage: CreationStage;
  onNavigate?: (stage: CreationStage) => void;
  canVisitOptions: boolean;
  canVisitRender: boolean;
}

export function CreationProgress({
  stage,
  onNavigate,
  canVisitOptions,
  canVisitRender,
}: CreationProgressProps) {
  const activeIndex = STAGES.findIndex((item) => item.id === stage);

  return (
    <nav aria-label="Note creation steps" className="mb-8">
      <ol className="flex items-center gap-2 sm:gap-4">
        {STAGES.map((item, index) => {
          const isCompleted = index < activeIndex;
          const isActive = item.id === stage;
          const isReachable =
            item.id === 'intention' ||
            (item.id === 'options' && canVisitOptions) ||
            (item.id === 'render' && canVisitRender);

          return (
            <li key={item.id} className="flex flex-1 items-center gap-2 sm:gap-3">
              <button
                type="button"
                disabled={!isReachable || !onNavigate}
                onClick={() => isReachable && onNavigate?.(item.id)}
                className={cn(
                  'group flex items-center gap-2 rounded-full py-1 pr-2 text-left transition-colors',
                  isReachable && onNavigate ? 'cursor-pointer' : 'cursor-default',
                )}
              >
                <span
                  className={cn(
                    'flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold transition-all',
                    isCompleted && 'border-amber bg-amber text-ivory',
                    isActive && 'border-ink bg-ink text-ivory shadow-xs',
                    !isCompleted && !isActive && 'border-border-strong bg-ivory text-muted',
                  )}
                >
                  {isCompleted ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : item.step}
                </span>
                <span
                  className={cn(
                    'hidden text-xs font-medium sm:inline',
                    isActive ? 'text-ink' : isCompleted ? 'text-wood' : 'text-muted',
                  )}
                >
                  {item.label}
                </span>
              </button>

              {index < STAGES.length - 1 && (
                <span
                  aria-hidden="true"
                  className={cn(
                    'h-px flex-1 transition-colors',
                    index < activeIndex ? 'bg-amber' : 'bg-border-strong',
                  )}
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
