import Icon from './icons/Icon.jsx';
import styles from './SearchBar.module.css';

/** Barre de recherche + bouton « Filtres avancés » (avec compteur de filtres actifs). */
export default function SearchBar({ value, onChange, onSubmit, onOpenFilters, filterCount = 0 }) {
  const handleSubmit = (e) => { e.preventDefault(); onSubmit?.(value); };
  return (
    <form className={styles.bar} role="search" onSubmit={handleSubmit}>
      <Icon name="search" size={24} className={styles.icon} />
      <input
        className={`${styles.input} type-body-m`}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Station, opérateur, localité ou gouvernorat…"
        aria-label="Rechercher une station, un opérateur, une localité ou un gouvernorat"
        autoComplete="off"
        enterKeyHint="search"
      />
      {value && (
        <button type="button" className={styles.iconBtn} onClick={() => onChange('')} aria-label="Effacer la recherche">
          <Icon name="close" size={20} />
        </button>
      )}
      <button type="button" className={styles.filterBtn} onClick={onOpenFilters}
        aria-label={filterCount ? `Filtres avancés (${filterCount} actif${filterCount > 1 ? 's' : ''})` : 'Filtres avancés'}>
        <Icon name="tune" size={24} />
        {filterCount > 0 && <span className={`${styles.count} type-label-s`} aria-hidden="true">{filterCount}</span>}
      </button>
    </form>
  );
}
