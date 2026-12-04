import styles from './Chip.module.css';

/** Chip de filtre (bouton à bascule). */
export default function Chip({ selected = false, onClick, children, className = '' }) {
  return (
    <button type="button" className={`${styles.chip} type-label-m ${selected ? styles.selected : ''} ${className}`} aria-pressed={selected} onClick={onClick}>
      {children}
    </button>
  );
}
