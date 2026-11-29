import Icon from './icons/Icon.jsx';

export default function ThemeToggle({ theme, onToggle, className = '', compact = false }) {
  const isDark = theme === 'dark';
  const targetTheme = isDark ? 'clair' : 'sombre';

  return (
    <button
      type="button"
      className={className}
      onClick={onToggle}
      aria-label={`Activer le mode ${targetTheme}`}
      aria-pressed={isDark}
      title={`Activer le mode ${targetTheme}`}
    >
      <Icon name={isDark ? 'light_mode' : 'dark_mode'} size={20} />
      <span>{compact ? 'Thème' : `Mode ${targetTheme}`}</span>
    </button>
  );
}
