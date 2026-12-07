import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { cn } from '@/lib/utils';
import Chip from './Chip.jsx';
import Icon from './icons/Icon.jsx';
import { useStations } from '../features/bornes/index.js';
import styles from './FilterChips.module.css';

export const TYPE_OPTIONS = [
  { id: 'all', label: 'Toutes' },
  { id: 'AC', label: 'AC' },
  { id: 'DC', label: 'DC' },
  { id: 'MIXED', label: 'Mixte' },
];

/** Raccourcis de filtre par type + filtre rapide « Compatible avec mon véhicule » si un véhicule est enregistré. */
export default function FilterChips() {
  const { type, setType, vehicle, compatibleOnly, setCompatibleOnly } = useStations();

  return (
    <div className={styles.wrap}>
      <ToggleGroup
        type="single"
        value={type}
        onValueChange={(next) => { if (next) setType(next); }}
        aria-label="Filtrer par type de borne"
        className={cn('w-full', styles.row)}
      >
        {TYPE_OPTIONS.map((option) => (
          <ToggleGroupItem key={option.id} value={option.id} asChild>
            <Chip selected={type === option.id}>
              {option.label}
            </Chip>
          </ToggleGroupItem>
        ))}
      </ToggleGroup>

      {vehicle && (
        <button
          type="button"
          className={`${styles.vehicleBtn} ${compatibleOnly ? styles.vehicleBtnActive : ''} type-label-s`}
          onClick={() => setCompatibleOnly(!compatibleOnly)}
          aria-pressed={compatibleOnly}
          data-vehicle-filter-chip="true"
        >
          <Icon name="electric_car" size={16} />
          <span>Compatible avec mon véhicule</span>
          {compatibleOnly && <Icon name="check" size={14} className={styles.vehicleCheck} />}
        </button>
      )}
    </div>
  );
}
