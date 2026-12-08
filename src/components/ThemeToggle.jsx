import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import Icon from './icons/Icon.jsx';

/**
 * Contrôle segmenté d’inspiration iOS (Clair | Sombre | Système).
 * Adaptateur sur shadcn/ui ToggleGroup préservant ev-tunisia-theme.
 */
export default function ThemeToggle({
  theme,
  preference = null,
  onSelect = null,
  onToggle = null,
  className = '',
}) {
  const supportsSystem = typeof onSelect === 'function';
  const currentValue = supportsSystem
    ? (preference ?? theme ?? 'system')
    : (theme === 'dark' ? 'dark' : 'light');

  const handleChange = (next) => {
    if (!next || next === currentValue) return;
    if (supportsSystem) onSelect(next);
    else if (onToggle) onToggle();
  };

  return (
    <ToggleGroup
      type="single"
      value={currentValue}
      onValueChange={handleChange}
      spacing={2}
      className={className}
      aria-label="Choisir l’apparence"
    >
      <ToggleGroupItem value="light" asChild>
        <button
          type="button"
          data-active={currentValue === 'light' ? 'true' : 'false'}
          aria-pressed={currentValue === 'light'}
        >
          <Icon name="light_mode" size={16} />
          <span>Clair</span>
        </button>
      </ToggleGroupItem>
      <ToggleGroupItem value="dark" asChild>
        <button
          type="button"
          data-active={currentValue === 'dark' ? 'true' : 'false'}
          aria-pressed={currentValue === 'dark'}
        >
          <Icon name="dark_mode" size={16} />
          <span>Sombre</span>
        </button>
      </ToggleGroupItem>
      {supportsSystem && (
        <ToggleGroupItem value="system" asChild>
          <button
            type="button"
            data-active={currentValue === 'system' ? 'true' : 'false'}
            aria-pressed={currentValue === 'system'}
          >
            <span>Système</span>
          </button>
        </ToggleGroupItem>
      )}
    </ToggleGroup>
  );
}
