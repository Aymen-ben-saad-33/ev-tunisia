import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { cn } from '@/lib/utils';
import Chip from './Chip.jsx';
import { useStations } from '../features/bornes/index.js';
import styles from './FilterChips.module.css';

export const TYPE_OPTIONS = [
  { id: 'all', label: 'Toutes' },
  { id: 'AC', label: 'AC' },
  { id: 'DC', label: 'DC' },
  { id: 'MIXED', label: 'Mixte' },
];

/** Raccourcis de filtre par type — adaptateur sur shadcn/ui ToggleGroup. */
export default function FilterChips() {
  const { type, setType } = useStations();
  return (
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
  );
}
