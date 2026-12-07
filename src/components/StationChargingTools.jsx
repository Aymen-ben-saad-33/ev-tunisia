import { useMemo, useState } from 'react';
import { Field, FieldLabel } from '@/components/ui/field';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import Icon from './icons/Icon.jsx';
import {
  calculateChargeEstimate,
  getChargeEstimateError,
  shouldShowChargeCurveWarning,
} from '../features/bornes/domain/charging.js';
import {
  formatDuration,
  formatDurationValue,
  formatEnergyValue,
  formatKw,
  formatTndValue,
} from '../shared/utils/format.js';
import styles from './StationChargingTools.module.css';

const parseNumber = (value) => (value === '' ? null : Number(value));

export default function StationChargingTools({ station, embedded = false }) {
  const powerOptions = useMemo(
    () => [...new Set(station.powerKw.filter((power) => Number.isFinite(power) && power > 0))],
    [station.powerKw]
  );
  const [batteryCapacity, setBatteryCapacity] = useState('60');
  const [currentSoc, setCurrentSoc] = useState('20');
  const [targetSoc, setTargetSoc] = useState('80');
  const [rate, setRate] = useState('0.60');
  const [selectedPower, setSelectedPower] = useState(
    powerOptions.length === 1 ? String(powerOptions[0]) : ''
  );

  const capacityValue = parseNumber(batteryCapacity);
  const currentSocValue = parseNumber(currentSoc);
  const targetSocValue = parseNumber(targetSoc);
  const rateValue = parseNumber(rate);
  const selectedPowerValue = parseNumber(selectedPower);
  const estimateInputs = {
    batteryCapacityKWh: capacityValue,
    currentSocPercent: currentSocValue,
    targetSocPercent: targetSocValue,
    powerKw: Number.isFinite(selectedPowerValue) ? selectedPowerValue : null,
    rateTndPerKWh: rateValue,
  };
  const validationError = getChargeEstimateError(estimateInputs);
  const showCurveWarning = shouldShowChargeCurveWarning(estimateInputs);
  const estimate = validationError ? null : calculateChargeEstimate(estimateInputs);

  const updateField = (setter) => (event) => {
    setter(event.target.value);
  };

  return (
    <section
      className={`${styles.section} ${embedded ? styles.embedded : ''}`}
      aria-labelledby="charge-tools-title"
    >
      <header className={styles.heading}>
        <h2 id="charge-tools-title" className="type-h-s">Calculer votre recharge</h2>
        <p className={`${styles.helper} type-caption text-muted`}>Indiquez la capacité de votre batterie et vos niveaux de charge.</p>
      </header>

      <div className={styles.fields}>
        <Field className={styles.field}>
          <FieldLabel className={`${styles.fieldLabel} type-label-s`} htmlFor="battery-capacity">Capacité (kWh)</FieldLabel>
          <span className={styles.inputWithSuffix}>
            <input
              id="battery-capacity"
              type="number"
              min="1"
              max="200"
              step="0.1"
              value={batteryCapacity}
              className="type-body-m"
              onChange={updateField(setBatteryCapacity)}
            />
            <span className={styles.suffix} aria-hidden="true">kWh</span>
          </span>
        </Field>
        <Field className={styles.field}>
          <FieldLabel className={`${styles.fieldLabel} type-label-s`} htmlFor="current-charge">Charge actuelle (%)</FieldLabel>
          <input
            id="current-charge"
            type="number"
            min="0"
            max="100"
            step="1"
            value={currentSoc}
            className="type-body-m"
            onChange={updateField(setCurrentSoc)}
          />
        </Field>
        <Field className={styles.field}>
          <FieldLabel className={`${styles.fieldLabel} type-label-s`} htmlFor="target-charge">Charge cible (%)</FieldLabel>
          <input
            id="target-charge"
            type="number"
            min="1"
            max="100"
            step="1"
            value={targetSoc}
            className="type-body-m"
            onChange={updateField(setTargetSoc)}
          />
        </Field>
        <Field className={styles.field}>
          <FieldLabel className={`${styles.fieldLabel} type-label-s`} htmlFor="charge-rate">Tarif (TND/kWh)</FieldLabel>
          <input
            id="charge-rate"
            type="number"
            min="0"
            step="0.01"
            value={rate}
            className="type-body-m"
            onChange={updateField(setRate)}
          />
        </Field>
      </div>

      {powerOptions.length > 1 ? (
        <div className={styles.powerField}>
          <FieldLabel className={`${styles.fieldLabel} type-label-s`} htmlFor="charge-power-select">Puissance utilisée</FieldLabel>
          <Select value={selectedPower} onValueChange={setSelectedPower}>
            <SelectTrigger id="charge-power-select" className="min-h-11 w-full rounded-[var(--radius-control)] border-transparent bg-[var(--surface-secondary)] text-foreground">
              <SelectValue placeholder="Choisir une puissance" />
            </SelectTrigger>
            <SelectContent position="popper" className="z-[1400]">
              {powerOptions.map((power) => (
                <SelectItem key={power} value={String(power)}>{formatKw(power)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : (
        <p className={`${styles.powerSummary} type-body-s text-muted`}>
          Puissance utilisée : <strong className="type-label-m">{powerOptions.length ? formatKw(powerOptions[0]) : 'Non communiquée'}</strong>
        </p>
      )}

      {showCurveWarning && (
        <p className={`${styles.curveWarning} type-caption`} role="status" aria-live="polite">
          <Icon name="warning" size={16} />
          <span>Au-delà de 80%, la puissance de charge ralentit fortement sur la plupart des véhicules. La durée réelle sera plus longue.</span>
        </p>
      )}

      {estimate ? (
        <dl className={styles.results} aria-label="Résultats estimatifs de recharge">
          <div className={styles.result}>
            <dt className="type-caption text-muted">Énergie</dt>
            <dd aria-label={`${formatEnergyValue(estimate.energyKWh)} kilowattheures`}>
              <span className={styles.resultAmount}>
                <strong className={`${styles.resultValue} type-label-m`}>{formatEnergyValue(estimate.energyKWh)}</strong>
                <span className={styles.resultUnit} aria-hidden="true">kWh</span>
              </span>
            </dd>
          </div>
          <div className={styles.result}>
            <dt className="type-caption text-muted">Coût estimé</dt>
            <dd aria-label={`${formatTndValue(estimate.costTnd)} dinars tunisiens`}>
              <span className={styles.resultAmount}>
                <strong className={`${styles.resultValue} type-label-m`}>{formatTndValue(estimate.costTnd)}</strong>
                <span className={styles.resultUnit} aria-hidden="true">TND</span>
              </span>
            </dd>
          </div>
          <div className={styles.result}>
            <dt className="type-caption">Durée théorique</dt>
            <dd aria-label={estimate.timeMinutes == null ? 'Puissance non disponible' : `Environ ${formatDuration(estimate.timeMinutes)}`}>
              {estimate.timeMinutes == null ? (
                <span className={`${styles.resultUnavailable} type-caption`}>Non estimable</span>
              ) : (
                <span className={styles.resultAmount}>
                  <strong className={`${styles.resultValue} type-label-m`}>{formatDurationValue(estimate.timeMinutes)}</strong>
                  <span className={styles.resultUnit} aria-hidden="true">min</span>
                </span>
              )}
            </dd>
          </div>
        </dl>
      ) : (
        <p className={`${styles.validation} type-caption`} role="status">
          {validationError}
        </p>
      )}
    </section>
  );
}
