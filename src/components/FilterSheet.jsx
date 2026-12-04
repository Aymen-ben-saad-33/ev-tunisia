import { useEffect, useRef } from 'react';
import Button from './Button.jsx';
import Chip from './Chip.jsx';
import Icon from './icons/Icon.jsx';
import { TYPE_OPTIONS } from './FilterChips.jsx';
import { useStations } from '../features/bornes/index.js';
import styles from './FilterSheet.module.css';

const POWER_OPTIONS = [
  { value: 0, label: 'Toutes' },
  { value: 22, label: '≥ 22 kW' },
  { value: 50, label: '≥ 50 kW' },
  { value: 100, label: '≥ 100 kW' },
];

const ACCESS_OPTIONS = [
  { value: 'all', label: 'Tous' },
  { value: 'public', label: 'Accès public' },
  { value: 'clients', label: 'Réservé aux clients' },
  { value: 'restricted', label: 'Adhésion / Autorisation' },
];

/** Bottom sheet modale des filtres avancés (Échap pour fermer, focus piégé dans la fenêtre). */
export default function FilterSheet() {
  const {
    sheetOpen, closeSheet, type, setType, minPower, setMinPower, operator, setOperator,
    governorate, setGovernorate, access, setAccess, operators, governorates,
    resetFilters, filteredStations,
  } = useStations();
  const dialogRef = useRef(null);
  const closeRef = useRef(null);

  useEffect(() => {
    if (!sheetOpen) return undefined;
    const previous = document.activeElement;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();

    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); closeSheet(); return; }
      if (e.key !== 'Tab' || !dialogRef.current) return;
      // éléments atteignables au clavier (un seul radio par groupe : celui qui est coché)
      const items = [...dialogRef.current.querySelectorAll('button, input, a[href]')]
        .filter((el) => !el.disabled && !(el.type === 'radio' && !el.checked));
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      previous?.focus?.();
    };
  }, [sheetOpen, closeSheet]);

  if (!sheetOpen) return null;
  const n = filteredStations.length;

  return (
    <div className={styles.backdrop} onMouseDown={(e) => { if (e.target === e.currentTarget) closeSheet(); }}>
      <div ref={dialogRef} className={styles.sheet} role="dialog" aria-modal="true" aria-labelledby="filters-title">
        <span className={styles.handle} aria-hidden="true" />
        <div className={styles.head}>
          <h2 id="filters-title" className="type-h-l">Filtres</h2>
          <button ref={closeRef} type="button" className={styles.close} onClick={closeSheet} aria-label="Fermer les filtres">
            <Icon name="close" size={20} />
          </button>
        </div>

        <div className={styles.body}>
          <section className={styles.group} aria-labelledby="f-type">
            <h3 id="f-type" className="type-label-m">Type de borne</h3>
            <div className={styles.chips}>
              {TYPE_OPTIONS.map((option) => (
                <Chip key={option.id} selected={type === option.id} onClick={() => setType(option.id)}>{option.label}</Chip>
              ))}
            </div>
          </section>

          <fieldset className={styles.group}>
            <legend className="type-label-m">Puissance minimale</legend>
            <div className={styles.radios}>
              {POWER_OPTIONS.map((o) => (
                <label key={o.value} className={styles.radio}>
                  <input type="radio" name="minPower" value={o.value} checked={minPower === o.value} onChange={() => setMinPower(o.value)} />
                  <span className={styles.mark} aria-hidden="true" />
                  <span className="type-body-l">{o.label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <section className={styles.group} aria-labelledby="f-operator">
            <h3 id="f-operator" className="type-label-m">Opérateur</h3>
            <div className={styles.chips}>
              <Chip selected={operator === 'all'} onClick={() => setOperator('all')}>Tous</Chip>
              {operators.map((name) => (
                <Chip key={name} selected={operator === name} onClick={() => setOperator(name)}>{name}</Chip>
              ))}
            </div>
          </section>

          <section className={styles.group} aria-labelledby="f-access">
            <h3 id="f-access" className="type-label-m">Accès</h3>
            <div className={styles.chips} role="group" aria-label="Filtrer par accès">
              {ACCESS_OPTIONS.map((option) => (
                <Chip
                  key={option.value}
                  selected={access === option.value}
                  className={styles.accessChip}
                  onClick={() => setAccess(option.value)}
                >
                  {option.label}
                </Chip>
              ))}
            </div>
          </section>

          <section className={styles.group} aria-labelledby="f-governorate">
            <h3 id="f-governorate" className="type-label-m">Gouvernorat</h3>
            <div className={styles.chips}>
              <Chip selected={governorate === 'all'} onClick={() => setGovernorate('all')}>Tous</Chip>
              {governorates.map((name) => (
                <Chip key={name} selected={governorate === name} onClick={() => setGovernorate(name)}>{name}</Chip>
              ))}
            </div>
          </section>

        </div>

        <div className={styles.actions}>
          <Button variant="secondary" block onClick={resetFilters}>Réinitialiser</Button>
          <Button block onClick={closeSheet}>Afficher {n} {n === 1 ? 'station' : 'stations'}</Button>
        </div>
      </div>
    </div>
  );
}
