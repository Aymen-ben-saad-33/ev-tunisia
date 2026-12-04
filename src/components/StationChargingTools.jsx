import { useEffect, useMemo, useState } from 'react';
import Button from './Button.jsx';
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
import { getSavedEstimation, saveEstimation } from '../features/bornes/services/reservationsRepository.js';
import styles from './StationChargingTools.module.css';

const parseNumber = (value) => (value === '' ? null : Number(value));

export default function StationChargingTools({ station }) {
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
  const [saveStatus, setSaveStatus] = useState('idle');

  useEffect(() => {
    try {
      const saved = getSavedEstimation(station.id);
      if (!saved) {
        setSaveStatus('idle');
        return;
      }
      const savedPowerIsAvailable = saved.powerKw == null || powerOptions.includes(saved.powerKw);
      setBatteryCapacity(String(saved.batteryCapacityKWh));
      setCurrentSoc(String(saved.currentSocPercent));
      setTargetSoc(String(saved.targetSocPercent));
      setRate(String(saved.rateTndPerKWh));
      setSelectedPower(saved.powerKw == null || !savedPowerIsAvailable ? '' : String(saved.powerKw));
      setSaveStatus(savedPowerIsAvailable ? 'saved' : 'idle');
    } catch (error) {
      console.warn('Impossible de lire l’estimation enregistrée localement.', error);
      setSaveStatus('error');
    }
  }, [station.id, powerOptions]);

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

  const saveCurrentEstimation = () => {
    try {
      saveEstimation(station.id, {
        batteryCapacityKWh: capacityValue,
        currentSocPercent: currentSocValue,
        targetSocPercent: targetSocValue,
        rateTndPerKWh: rateValue,
        powerKw: Number.isFinite(selectedPowerValue) ? selectedPowerValue : null,
        estimate,
      });
      setSaveStatus('saved');
    } catch (error) {
      console.warn('Impossible d’enregistrer l’estimation localement.', error);
      setSaveStatus('error');
    }
  };

  const updateField = (setter) => (event) => {
    setter(event.target.value);
    setSaveStatus('idle');
  };

  return (
    <section className={styles.section} aria-labelledby="charge-tools-title">
      <header className={styles.heading}>
        <h2 id="charge-tools-title" className="type-h-m">Calculer votre recharge</h2>
        <p className={`${styles.helper} type-body-s text-muted`}>Indiquez la capacité de votre batterie et vos niveaux de charge.</p>
      </header>

      <div className={styles.fields}>
        <div className={styles.field}>
          <label className={`${styles.fieldLabel} type-label-s`} htmlFor="battery-capacity">Capacité (kWh)</label>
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
        </div>
        <div className={styles.field}>
          <label className={`${styles.fieldLabel} type-label-s`} htmlFor="current-charge">Charge actuelle (%)</label>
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
        </div>
        <div className={styles.field}>
          <label className={`${styles.fieldLabel} type-label-s`} htmlFor="target-charge">Charge cible (%)</label>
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
        </div>
        <div className={styles.field}>
          <label className={`${styles.fieldLabel} type-label-s`} htmlFor="charge-rate">Tarif (TND/kWh)</label>
          <input
            id="charge-rate"
            type="number"
            min="0"
            step="0.01"
            value={rate}
            className="type-body-m"
            onChange={updateField(setRate)}
          />
        </div>
      </div>

      {powerOptions.length > 1 ? (
        <label className={styles.powerField}>
          <span className="type-label-s">Puissance utilisée</span>
          <select className="type-body-m" value={selectedPower} onChange={updateField(setSelectedPower)}>
            <option value="">Choisir une puissance</option>
            {powerOptions.map((power) => (
              <option key={power} value={power}>{formatKw(power)}</option>
            ))}
          </select>
        </label>
      ) : (
        <p className={`${styles.powerSummary} type-body-s text-muted`}>
          Puissance utilisée : <strong className="type-label-m">{powerOptions.length ? formatKw(powerOptions[0]) : 'Non communiquée'}</strong>
        </p>
      )}

      {showCurveWarning && (
        <p className={`${styles.curveWarning} type-body-s`} role="status" aria-live="polite">
          <Icon name="warning" size={20} />
          <span>Au-delà de 80%, la puissance de charge ralentit fortement sur la plupart des véhicules. La durée réelle sera plus longue.</span>
        </p>
      )}

      {estimate ? (
        <dl className={styles.results} aria-label="Résultats estimatifs de recharge">
          <div className={styles.result}>
            <dt className="type-body-s text-muted">Énergie</dt>
            <dd aria-label={`${formatEnergyValue(estimate.energyKWh)} kilowattheures`}>
              <span className={styles.resultAmount}>
                <strong className={`${styles.resultValue} type-label-m`}>{formatEnergyValue(estimate.energyKWh)}</strong>
                <span className={styles.resultUnit} aria-hidden="true">kWh</span>
              </span>
            </dd>
          </div>
          <div className={styles.result}>
            <dt className="type-body-s text-muted">Coût estimé</dt>
            <dd aria-label={`${formatTndValue(estimate.costTnd)} dinars tunisiens`}>
              <span className={styles.resultAmount}>
                <strong className={`${styles.resultValue} type-label-m`}>{formatTndValue(estimate.costTnd)}</strong>
                <span className={styles.resultUnit} aria-hidden="true">TND</span>
              </span>
            </dd>
          </div>
          <div className={styles.result}>
            <dt className="type-body-s">Durée théorique</dt>
            <dd aria-label={estimate.timeMinutes == null ? 'Puissance non disponible' : `Environ ${formatDuration(estimate.timeMinutes)}`}>
              {estimate.timeMinutes == null ? (
                <span className={`${styles.resultUnavailable} type-body-s`}>Non estimable</span>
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
        <p className={`${styles.validation} type-body-s`} role="status">
          {validationError}
        </p>
      )}

      <div className={styles.reservation}>
        <Button
          variant="secondary"
          block
          disabled={!estimate}
          onClick={saveCurrentEstimation}
          aria-label="Sauvegarder ce calcul"
        >
          Sauvegarder ce calcul
        </Button>
        {saveStatus === 'saved' && (
          <p className={`${styles.savedMessage} type-body-s`} role="note" aria-live="polite">
            Estimation enregistrée sur cet appareil uniquement. Aucune réservation n'est transmise à l'opérateur.
          </p>
        )}
        {saveStatus === 'error' && (
          <p className={`${styles.validation} type-body-s`} role="status">
            Le stockage local est indisponible sur cet appareil. Vérifiez les paramètres du navigateur puis réessayez.
          </p>
        )}
      </div>

      <p className={`${styles.disclaimer} type-body-s text-subtle`}>
        <Icon name="info" size={20} />
        <span>
          Estimation basée sur une courbe de charge linéaire simplifiée. Le tarif est indicatif; la durée réelle dépend aussi des pertes, de la courbe du véhicule, de sa limite de puissance et du partage de la borne.
        </span>
      </p>
    </section>
  );
}
