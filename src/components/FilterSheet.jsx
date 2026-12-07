import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { FieldLegend, FieldSet } from '@/components/ui/field';
import { cn } from '@/lib/utils';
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

/** Bottom sheet modale des filtres avancés — adaptateur sur shadcn/ui Sheet + Field. */
export default function FilterSheet() {
  const {
    sheetOpen, closeSheet, type, setType, minPower, setMinPower, operator, setOperator,
    governorate, setGovernorate, access, setAccess, operators, governorates,
    resetFilters, filteredStations,
  } = useStations();

  const n = filteredStations.length;

  return (
    <Sheet open={sheetOpen} onOpenChange={(open) => { if (!open) closeSheet(); }}>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        className={cn('mx-auto w-full border-0 p-0', styles.sheet)}
      >
        <span className={styles.handle} aria-hidden="true" />
        <div className={styles.head}>
          <SheetTitle id="filters-title" className="type-h-m">Filtres</SheetTitle>
          <SheetDescription className="visually-hidden">
            Filtrer les bornes de recharge par type, puissance minimale, opérateur, accès et gouvernorat.
          </SheetDescription>
          <button type="button" className={styles.close} onClick={closeSheet} aria-label="Fermer les filtres">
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

          <FieldSet className={styles.group}>
            <FieldLegend variant="label" className="type-label-m">Puissance minimale</FieldLegend>
            <div className={styles.radios}>
              {POWER_OPTIONS.map((o) => (
                <label key={o.value} className={styles.radio}>
                  <input type="radio" name="minPower" value={o.value} checked={minPower === o.value} onChange={() => setMinPower(o.value)} />
                  <span className={styles.mark} aria-hidden="true" />
                  <span className="type-body-l">{o.label}</span>
                </label>
              ))}
            </div>
          </FieldSet>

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
      </SheetContent>
    </Sheet>
  );
}
