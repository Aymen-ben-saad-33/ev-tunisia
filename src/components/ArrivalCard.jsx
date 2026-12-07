import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Button from './Button.jsx';
import Icon from './icons/Icon.jsx';
import StationMetaLine from './StationMetaLine.jsx';
import styles from './ArrivalCard.module.css';

/** Confirmation d’arrivée à la borne sélectionnée (sans allégation de disponibilité temps réel). */
export default function ArrivalCard({ destination, onCloseTrip, onHeightChange }) {
  const location = useLocation();
  const cardRef = useRef(null);

  useEffect(() => {
    const node = cardRef.current;
    if (!node || !onHeightChange) return undefined;

    const report = () => onHeightChange(Math.round(node.getBoundingClientRect().height));
    report();

    if (typeof ResizeObserver === 'undefined') return () => onHeightChange(0);
    const observer = new ResizeObserver(report);
    observer.observe(node);
    return () => {
      observer.disconnect();
      onHeightChange(0);
    };
  }, [onHeightChange]);

  return (
    <section
      ref={cardRef}
      className={styles.card}
      aria-label={`Arrivée à ${destination.name}`}
      aria-live="polite"
    >
      <div className={styles.head}>
        <div className={styles.badge} aria-hidden="true">
          <Icon name="flag" size={20} />
        </div>
        <div className={styles.titleWrap}>
          <span className={`${styles.eyebrow} type-label-s`}>
            Vous êtes arrivé à destination
          </span>
          <h2 className={`${styles.title} type-card-title`}>{destination.name}</h2>
          <p className={`${styles.place} type-body-s text-muted`}>
            {destination.locality} · {destination.governorate}
            {destination.operator ? ` · ${destination.operator}` : ''}
          </p>
        </div>
      </div>

      <StationMetaLine
        chargerType={destination.chargerType}
        powerKw={destination.powerKw}
        connectors={destination.connectors}
        access={destination.access}
        showAccess
        className={styles.meta}
      />

      <p className={`${styles.honestNote} type-caption text-muted`}>
        Vérifiez la disponibilité et l’accès aux points de charge sur place auprès de l’opérateur.
      </p>

      <div className={styles.actions}>
        <Button
          as={Link}
          to={`/bornes/${destination.id}`}
          state={{ backgroundLocation: location }}
          variant="primary"
          className={styles.actionBtn}
        >
          Détails de la borne
        </Button>
        <Button
          variant="secondary"
          className={styles.actionBtn}
          onClick={onCloseTrip}
        >
          Fermer le trajet
        </Button>
      </div>
    </section>
  );
}
