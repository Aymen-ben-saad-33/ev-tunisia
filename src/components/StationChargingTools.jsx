import { useEffect, useState } from 'react';
import Button from './Button.jsx';
import Icon from './icons/Icon.jsx';
import { calculateChargeEstimate } from '../utils/charging.js';
import { formatKw } from '../utils/format.js';
import styles from './StationChargingTools.module.css';

const numberFormatter = new Intl.NumberFormat('fr-TN', { maximumFractionDigits: 1 });
const currencyFormatter = new Intl.NumberFormat('fr-TN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const parseNumber = (value) => (value === '' ? null : Number(value));

function formatDuration(minutes) {
  const roundedMinutes = Math.ceil(minutes);
  const hours = Math.floor(roundedMinutes / 60);
  const remainder = roundedMinutes % 60;
  return hours ? `${hours} h ${remainder} min` : `${remainder} min`;
}

export default function StationChargingTools({ station }) {
  const powerOptions = [...new Set(station.powerKw.filter((power) => Number.isFinite(power) && power > 0))];
  const [batteryCapacity, setBatteryCapacity] = useState('60');
  const [currentSoc, setCurrentSoc] = useState('20');
  const [targetSoc, setTargetSoc] = useState('80');
  const [rate, setRate] = useState('0.60');
  const [selectedPower, setSelectedPower] = useState(
    powerOptions.length === 1 ? String(powerOptions[0]) : ''
  );
  const reservationStorageKey = `ev-tunisia:virtual-reservation:${station.id}`;
  const [reservationStatus, setReservationStatus] = useState('idle');

  useEffect(() => {
    try {
      setReservationStatus(window.localStorage.getItem(reservationStorageKey) ? 'reserved' : 'idle');
    } catch (error) {
      console.warn('Impossible de lire la réservation virtuelle enregistrée.', error);
      setReservationStatus('error');
    }
  }, [reservationStorageKey]);

  const capacityValue = parseNumber(batteryCapacity);
  const currentSocValue = parseNumber(currentSoc);
  const targetSocValue = parseNumber(targetSoc);
  const rateValue = parseNumber(rate);
  const selectedPowerValue = parseNumber(selectedPower);
  const validInputs = Number.isFinite(capacityValue)
    && capacityValue > 0
    && Number.isFinite(currentSocValue)
    && currentSocValue >= 0
    && currentSocValue <= 100
    && Number.isFinite(targetSocValue)
    && targetSocValue > currentSocValue
    && targetSocValue <= 100
    && Number.isFinite(rateValue)
    && rateValue >= 0;
  const estimate = validInputs
    ? calculateChargeEstimate({
      batteryCapacityKWh: capacityValue,
      currentSocPercent: currentSocValue,
      targetSocPercent: targetSocValue,
      powerKw: Number.isFinite(selectedPowerValue) ? selectedPowerValue : null,
      rateTndPerKWh: rateValue,
    })
    : null;

  const saveVirtualReservation = () => {
    try {
      window.localStorage.setItem(reservationStorageKey, new Date().toISOString());
      setReservationStatus('reserved');
    } catch (error) {
      console.warn('Impossible d’enregistrer la réservation virtuelle.', error);
      setReservationStatus('error');
    }
  };

  return (
    <section className={styles.section} aria-labelledby="charge-tools-title">
      <div>
        <h2 id="charge-tools-title" className="type-h-m">Calculer votre recharge</h2>
        <p className={`${styles.helper} type-body-s text-muted`}>
          Valeurs d’exemple modifiables selon votre véhicule. Les puissances publiées restent séparées : choisissez celle du connecteur utilisé.
        </p>
      </div>

      <div className={styles.fields}>
        <label className={`${styles.field} type-label-s`}>
          Capacité de la batterie (kWh)
          <input
            type="number"
            min="1"
            step="0.1"
            value={batteryCapacity}
            onChange={(event) => setBatteryCapacity(event.target.value)}
          />
        </label>
        <label className={`${styles.field} type-label-s`}>
          Charge actuelle (%)
          <input
            type="number"
            min="0"
            max="100"
            step="1"
            value={currentSoc}
            onChange={(event) => setCurrentSoc(event.target.value)}
          />
        </label>
        <label className={`${styles.field} type-label-s`}>
          Charge cible (%)
          <input
            type="number"
            min="1"
            max="100"
            step="1"
            value={targetSoc}
            onChange={(event) => setTargetSoc(event.target.value)}
          />
        </label>
        <label className={`${styles.field} type-label-s`}>
          Tarif indicatif (TND/kWh)
          <input
            type="number"
            min="0"
            step="0.01"
            value={rate}
            onChange={(event) => setRate(event.target.value)}
          />
        </label>
        <label className={`${styles.field} ${styles.wide} type-label-s`}>
          Puissance utilisée pour l’estimation
          <select
            value={selectedPower}
            onChange={(event) => setSelectedPower(event.target.value)}
            disabled={!powerOptions.length}
          >
            {powerOptions.length ? (
              <>
                {powerOptions.length > 1 && <option value="">Choisir une puissance</option>}
                {powerOptions.map((power) => (
                  <option key={power} value={power}>{formatKw(power)}</option>
                ))}
              </>
            ) : (
              <option value="">Puissance non communiquée</option>
            )}
          </select>
        </label>
      </div>

      <p className={`${styles.notice} type-body-s text-muted`}>
        <Icon name="info" size={18} />
        <span>
          Le tarif de 0,60 TND/kWh est une hypothèse modifiable, pas un prix confirmé par l’opérateur. La durée est théorique et ne tient pas compte des pertes, de la courbe de charge, de la limite du véhicule ni du partage de puissance.
        </span>
      </p>

      {estimate ? (
        <dl className={styles.results} aria-label="Résultats estimatifs de recharge">
          <div><dt>Énergie demandée</dt><dd>{numberFormatter.format(estimate.energyKWh)} kWh</dd></div>
          <div><dt>Coût indicatif</dt><dd>{currencyFormatter.format(estimate.costTnd)} TND</dd></div>
          <div>
            <dt>Durée théorique</dt>
            <dd>{estimate.timeMinutes == null ? 'Non estimable sans puissance' : `≈ ${formatDuration(estimate.timeMinutes)}`}</dd>
          </div>
        </dl>
      ) : (
        <p className={`${styles.validation} type-body-s`} role="status">
          Saisissez une capacité positive, une charge cible supérieure à la charge actuelle (entre 0 et 100 %) et un tarif positif ou nul.
        </p>
      )}

      <div className={styles.reservation}>
        <Button
          variant="secondary"
          block
          disabled={reservationStatus === 'reserved'}
          onClick={saveVirtualReservation}
          aria-label={reservationStatus === 'reserved'
            ? 'Réservation virtuelle enregistrée dans ce navigateur, non transmise à l’opérateur'
            : reservationStatus === 'error'
              ? 'Réessayer l’enregistrement de la réservation virtuelle'
              : 'Enregistrer une réservation virtuelle'}
          title="Réservation virtuelle locale uniquement; elle n’est pas transmise à l’opérateur."
        >
          {reservationStatus === 'reserved'
            ? 'Réservation virtuelle enregistrée'
            : reservationStatus === 'error'
              ? 'Réessayer la réservation'
              : 'Réservation'}
        </Button>
      </div>
    </section>
  );
}
