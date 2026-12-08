import { InputGroup, InputGroupInput } from '@/components/ui/input-group';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import Icon from './icons/Icon.jsx';
import styles from './SearchBar.module.css';

/** Barre de recherche + bouton « Filtres avancés » — adaptateur sur shadcn/ui InputGroup + Tooltip. */
export default function SearchBar({
  value,
  onChange,
  onSubmit,
  onOpenFilters,
  filterCount = 0,
  placeholder = 'Station, ville ou opérateur…',
}) {
  const handleSubmit = (e) => { e.preventDefault(); onSubmit?.(value); };
  const filterLabel = filterCount
    ? `Filtres avancés (${filterCount} actif${filterCount > 1 ? 's' : ''})`
    : 'Filtres avancés';

  return (
    <form role="search" onSubmit={handleSubmit}>
      <InputGroup className={cn('h-auto', styles.bar)}>
        <Icon name="search" size={20} className={styles.icon} />
        <InputGroupInput
          className={cn(styles.input, 'type-body-m')}
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          aria-label="Rechercher une station, un opérateur, une localité ou un gouvernorat"
          autoComplete="off"
          enterKeyHint="search"
        />
        {value && (
          <Tooltip>
            <TooltipTrigger asChild>
              <button type="button" className={styles.iconBtn} onClick={() => onChange('')} aria-label="Effacer la recherche">
                <Icon name="close" size={18} />
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom">Effacer la recherche</TooltipContent>
          </Tooltip>
        )}
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              className={styles.filterBtn}
              onClick={onOpenFilters}
              aria-label={filterLabel}
            >
              <Icon name="tune" size={20} />
              {filterCount > 0 && <span className={`${styles.count} type-label-s`} aria-hidden="true">{filterCount}</span>}
            </button>
          </TooltipTrigger>
          <TooltipContent side="bottom">{filterLabel}</TooltipContent>
        </Tooltip>
      </InputGroup>
    </form>
  );
}
