import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import Icon from './icons/Icon.jsx';

/**
 * Contrôle segmenté d’inspiration iOS (Clair | Sombre).
 * Adaptateur sur shadcn/ui ToggleGroup préservant ev-tunisia-theme.
 */
export default function ThemeToggle({ theme, onToggle, className = '' }) {
  const isDark = theme === 'dark';

  const selectTheme = (next) => {
    if (!next) return;
    if ((next === 'dark') !== isDark) onToggle();
  };

  return (
    <ToggleGroup
      type="single"
      value={isDark ? 'dark' : 'light'}
      onValueChange={selectTheme}
      spacing={2}
      className={className}
      aria-label="Choisir l’apparence"
    >
      <ToggleGroupItem value="light" asChild>
        <button
          type="button"
          data-active={!isDark ? 'true' : 'false'}
          aria-pressed={!isDark}
        >
          <Icon name="light_mode" size={16} />
          <span>Clair</span>
        </button>
      </ToggleGroupItem>
      <ToggleGroupItem value="dark" asChild>
        <button
          type="button"
          data-active={isDark ? 'true' : 'false'}
          aria-pressed={isDark}
        >
          <Icon name="dark_mode" size={16} />
          <span>Sombre</span>
        </button>
      </ToggleGroupItem>
    </ToggleGroup>
  );
}
