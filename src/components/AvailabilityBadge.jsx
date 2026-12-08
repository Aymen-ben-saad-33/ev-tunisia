import styles from './AvailabilityBadge.module.css';

const STATUS_CONFIG = {
  operational: {
    label: 'En service',
    className: styles.operational,
    title: 'Station signalée en service selon la dernière source consultée',
  },
  out_of_service: {
    label: 'Hors service',
    className: styles.outOfService,
    title: 'Station signalée hors service ou en maintenance',
  },
  unknown: {
    label: 'Statut à confirmer',
    className: styles.unknown,
    title: 'État de fonctionnement non confirmé — vérifiez sur place',
  },
};

/** Indicateur d'état de fonctionnement de la borne (En service / Hors service / Statut à confirmer). */
export default function AvailabilityBadge({ availability = 'unknown' }) {
  const key = STATUS_CONFIG[availability] ? availability : 'unknown';
  const entry = STATUS_CONFIG[key];

  return (
    <span
      className={`${styles.badge} ${entry.className} type-label-s`}
      data-availability={key}
      title={entry.title}
    >
      <span className={styles.dot} aria-hidden="true" />
      <span>{entry.label}</span>
    </span>
  );
}

