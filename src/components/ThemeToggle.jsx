import Icon from './icons/Icon.jsx';

/** Contrôle segmenté iOS (Clair / Sombre) préservant la préférence ev-tunisia-theme. */
export default function ThemeToggle({ theme, onToggle, className = '' }) {
  const isDark = theme === 'dark';

  const selectTheme = (next) => {
    if ((next === 'dark') !== isDark) onToggle();
  };

  return (
    <div className={className} role="group" aria-label="Choisir l’apparence">
      <button
        type="button"
        data-active={!isDark ? 'true' : 'false'}
        aria-pressed={!isDark}
        onClick={() => selectTheme('light')}
      >
        <Icon name="light_mode" size={18} />
        <span>Clair</span>
      </button>
      <button
        type="button"
        data-active={isDark ? 'true' : 'false'}
        aria-pressed={isDark}
        onClick={() => selectTheme('dark')}
      >
        <Icon name="dark_mode" size={18} />
        <span>Sombre</span>
      </button>
    </div>
  );
}
