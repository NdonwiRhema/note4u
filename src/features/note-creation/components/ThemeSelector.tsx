import { EMOTIONAL_THEMES, type EmotionalThemeId } from '@/lib/constants/themes';
import { cn } from '@/lib/utils/cn';

export interface ThemeSelectorProps {
  selectedThemeId: EmotionalThemeId | null;
  onSelect: (themeId: EmotionalThemeId) => void;
}

export function ThemeSelector({ selectedThemeId, onSelect }: ThemeSelectorProps) {
  return (
    <div role="radiogroup" aria-label="Emotional theme" className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
      {EMOTIONAL_THEMES.map((theme) => {
        const selected = theme.id === selectedThemeId;
        return (
          <button
            key={theme.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onSelect(theme.id)}
            className={cn(
              'cursor-pointer rounded-[var(--radius-md)] border px-3.5 py-3 text-left transition-all',
              selected
                ? 'border-amber bg-[var(--color-amber-soft)] shadow-xs ring-1 ring-amber/30'
                : 'border-border bg-ivory hover:border-border-strong hover:bg-bg-muted/40',
            )}
          >
            <p className={cn('text-sm font-medium', selected ? 'text-wood' : 'text-ink')}>
              {theme.label}
            </p>
            <p className="mt-0.5 text-xs leading-snug text-muted">{theme.tagline}</p>
          </button>
        );
      })}
    </div>
  );
}
