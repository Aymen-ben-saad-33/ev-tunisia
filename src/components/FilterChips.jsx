import Chip from './Chip.jsx';
import { useStations } from '../features/bornes/index.js';
import styles from './FilterChips.module.css';

export const TYPE_OPTIONS = [
  { id: 'all', label: 'Toutes' },
  { id: 'AC', label: 'AC' },
  { id: 'DC', label: 'DC' },
  { id: 'MIXED', label: 'Mixte' },
];

/** Raccourcis de filtre par type (partagés par Carte et Liste). */
export default function FilterChips() {
  const { type, setType } = useStations();
  return (
    <div className={styles.row} role="group" aria-label="Filtrer par type de borne">
      {TYPE_OPTIONS.map((option) => (
        <Chip key={option.id} selected={type === option.id} onClick={() => setType(option.id)}>{option.label}</Chip>
      ))}
    </div>
  );
}
