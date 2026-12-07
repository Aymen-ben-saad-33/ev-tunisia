import { forwardRef } from 'react';
import styles from './Chip.module.css';

/** Chip de filtre (bouton à bascule, compatible asChild avec Radix ToggleGroupItem). */
const Chip = forwardRef(function Chip({ selected = false, onClick, children, className = '', ...rest }, ref) {
  return (
    <button
      ref={ref}
      type="button"
      className={`${styles.chip} type-label-m ${selected ? styles.selected : ''} ${className}`}
      aria-pressed={selected}
      onClick={onClick}
      {...rest}
    >
      {children}
    </button>
  );
});

export default Chip;
