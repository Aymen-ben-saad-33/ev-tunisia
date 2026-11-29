import styles from './Chip.module.css';

/** Chip de filtre (bouton à bascule). */
export default function Chip({ selected = false, onClick, children }) {
  return (
    <button type="button" className={`${styles.chip} ${selected ? styles.selected : ''}`} aria-pressed={selected} onClick={onClick}>
      {children}
    </button>
  );
}
