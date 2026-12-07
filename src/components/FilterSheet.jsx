import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { cn } from '@/lib/utils';
import Button from './Button.jsx';
import Chip from './Chip.jsx';
import Icon from './icons/Icon.jsx';
import { TYPE_OPTIONS } from './FilterChips.jsx';
import { useStations } from '../features/bornes/index.js';
import styles from './FilterSheet.module.css';

const POWER_OPTIONS = [
  { value: '0', label: 'Toutes' },
  { value: '22', label: '≥ 22' },
  { value: '50', label: '≥ 50' },
  { value: '100', label: '≥ 100 kW' },
];

const ACCESS_OPTIONS = [
  { value: 'all', label: 'Tous' },
  { value: 'public', label: 'Accès public' },
  { value: 'clients', label: 'Réservé aux clients' },
  { value: 'restricted', label: 'Adhésion / Autorisation' },
];

// Nettoyage d'affichage uniquement (les valeurs de filtre et le jeu de données restent inchangés)
const OPERATOR_DISPLAY_LABELS = {
  'Non precise (OCM)': 'Non précisé (OCM)',
  'AGIL (selon intitule OCM)': 'AGIL (selon intitulé OCM)',
};

const formatOperatorLabel = (name) => OPERATOR_DISPLAY_LABELS[name] ?? name;

/** Bottom sheet modale des filtres avancés — 3 lignes compactes sans défilement sur mobile standard. */
export default function FilterSheet() {
  const {
    sheetOpen, closeSheet, type, setType, minPower, setMinPower, operator, setOperator,
    governorate, setGovernorate, access, setAccess, vehicle, compatibleOnly, setCompatibleOnly,
    operators, governorates, activeFilterCount, resetFilters, filteredStations,
  } = useStations();

  const n = filteredStations.length;
  const ctaLabel = n === 0
    ? 'Aucune borne'
    : n === 1
      ? 'Voir 1 borne'
      : `Voir ${n} bornes`;
  const liveAnnouncement = n === 0
    ? 'Aucune borne ne correspond aux filtres sélectionnés.'
    : n === 1
      ? '1 borne correspond aux filtres sélectionnés.'
      : `${n} bornes correspondent aux filtres sélectionnés.`;

  return (
    <Sheet open={sheetOpen} onOpenChange={(open) => { if (!open) closeSheet(); }}>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        className={cn('mx-auto w-full border-0 p-0', styles.sheet)}
      >
        <span className={styles.handle} aria-hidden="true" />

        <div className={styles.head}>
          <div className={styles.titleGroup}>
            <SheetTitle id="filters-title" className="type-h-m">Filtres</SheetTitle>
            {activeFilterCount > 0 && (
              <span className={`${styles.activeBadge} type-label-s`} aria-label={`${activeFilterCount} filtre${activeFilterCount > 1 ? 's' : ''} actif${activeFilterCount > 1 ? 's' : ''}`}>
                {activeFilterCount}
              </span>
            )}
          </div>
          <SheetDescription className="sr-only">
            Filtrer les bornes de recharge par type, puissance minimale, accès, opérateur et gouvernorat.
          </SheetDescription>
          <div className={styles.headActions}>
            <Button
              variant="tertiary"
              className={styles.resetBtn}
              onClick={resetFilters}
              disabled={activeFilterCount === 0}
              aria-label="Réinitialiser les filtres"
              data-filter-reset="true"
            >
              Réinitialiser
            </Button>
            <button
              type="button"
              className={styles.close}
              onClick={closeSheet}
              aria-label="Fermer les filtres"
            >
              <Icon name="close" size={18} />
            </button>
          </div>
        </div>

        <div className={styles.body}>
          {vehicle && (
            <button
              type="button"
              className={`${styles.vehicleToggle} ${compatibleOnly ? styles.vehicleToggleActive : ''}`}
              onClick={() => setCompatibleOnly(!compatibleOnly)}
              aria-pressed={compatibleOnly}
              data-vehicle-filter-sheet="true"
            >
              <span className={styles.vehicleToggleLead}>
                <span className={styles.vehicleToggleIcon} aria-hidden="true">
                  <Icon name="electric_car" size={18} />
                </span>
                <span className={styles.vehicleToggleCopy}>
                  <span className={`${styles.vehicleToggleTitle} type-label-m`}>
                    Compatible avec mon véhicule
                  </span>
                  <span className={`${styles.vehicleToggleSub} type-caption text-muted`}>
                    {vehicle.brand} {vehicle.model} · {vehicle.connectors.join(', ')}
                  </span>
                </span>
              </span>
              <span className={`${styles.vehicleSwitch} ${compatibleOnly ? styles.vehicleSwitchOn : ''}`} aria-hidden="true">
                {compatibleOnly && <Icon name="check" size={14} />}
              </span>
            </button>
          )}

          <fieldset className={styles.group}>
            <legend className={`${styles.legend} type-label-s`}>Type de borne</legend>
            <ToggleGroup
              type="single"
              value={type}
              onValueChange={(next) => { if (next) setType(next); }}
              aria-label="Type de borne"
              className={cn('w-full', styles.segmented)}
            >
              {TYPE_OPTIONS.map((option) => (
                <ToggleGroupItem key={option.id} value={option.id} asChild>
                  <Chip selected={type === option.id} className={styles.segment}>
                    {option.label}
                  </Chip>
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </fieldset>

          <fieldset className={styles.group}>
            <legend className={`${styles.legend} type-label-s`}>Puissance minimale</legend>
            <ToggleGroup
              type="single"
              value={String(minPower)}
              onValueChange={(next) => { if (next) setMinPower(Number(next)); }}
              aria-label="Puissance minimale"
              className={cn('w-full', styles.segmented)}
            >
              {POWER_OPTIONS.map((option) => (
                <ToggleGroupItem key={option.value} value={option.value} asChild>
                  <Chip selected={String(minPower) === option.value} className={styles.segment}>
                    {option.label}
                  </Chip>
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </fieldset>

          <fieldset className={styles.group}>
            <legend className={`${styles.legend} type-label-s`}>Accès</legend>
            <ToggleGroup
              type="single"
              value={access}
              onValueChange={(next) => { if (next) setAccess(next); }}
              aria-label="Accès"
              className={cn('w-full', styles.accessGrid)}
            >
              {ACCESS_OPTIONS.map((option) => (
                <ToggleGroupItem key={option.value} value={option.value} asChild>
                  <Chip selected={access === option.value} className={styles.accessChip}>
                    {option.label}
                  </Chip>
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </fieldset>

          <div className={styles.selectRow}>
            <fieldset className={styles.group}>
              <legend className={`${styles.legend} type-label-s`}>Opérateur</legend>
              <Select value={operator} onValueChange={setOperator}>
                <SelectTrigger
                  id="filter-operator-select"
                  aria-label="Opérateur"
                  className={cn('w-full', styles.selectTrigger)}
                >
                  <SelectValue placeholder="Tous" />
                </SelectTrigger>
                <SelectContent position="popper" className={cn('z-[1400]', styles.selectContent)}>
                  <SelectItem value="all">Tous</SelectItem>
                  {operators.map((name) => (
                    <SelectItem key={name} value={name}>
                      {formatOperatorLabel(name)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </fieldset>

            <fieldset className={styles.group}>
              <legend className={`${styles.legend} type-label-s`}>Gouvernorat</legend>
              <Select value={governorate} onValueChange={setGovernorate}>
                <SelectTrigger
                  id="filter-governorate-select"
                  aria-label="Gouvernorat"
                  className={cn('w-full', styles.selectTrigger)}
                >
                  <SelectValue placeholder="Tous" />
                </SelectTrigger>
                <SelectContent position="popper" className={cn('z-[1400]', styles.selectContent)}>
                  <SelectItem value="all">Tous</SelectItem>
                  {governorates.map((name) => (
                    <SelectItem key={name} value={name}>
                      {name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </fieldset>
          </div>
        </div>

        <p className="sr-only" role="status" aria-live="polite">
          {liveAnnouncement}
        </p>

        <div className={styles.footer}>
          <Button
            block
            onClick={closeSheet}
            disabled={n === 0}
            data-filter-cta="true"
            className={styles.ctaButton}
          >
            {ctaLabel}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
