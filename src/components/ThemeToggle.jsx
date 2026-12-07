import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import Icon from './icons/Icon.jsx';

/** Contrôle segmenté (Clair / Sombre) — adaptateur sur shadcn/ui ToggleGroup préservant ev-tunisia-theme. */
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
      className={className}
      aria-label="Choisir l’apparence"
    >
      <ToggleGroupItem value="light" asChild>
        <button type="button" data-active={!isDark ? 'true' : 'false'}>
          <Icon name="light_mode" size={18} />
          <span>Clair</span>
        </button>
      </ToggleGroupItem>
      <ToggleGroupItem value="dark" asChild>
        <button type="button" data-active={isDark ? 'true' : 'false'}>
          <Icon name="dark_mode" size={18} />
          <span>Sombre</span>
        </button>
      </ToggleGroupItem>
    </ToggleGroup>
  );
}
