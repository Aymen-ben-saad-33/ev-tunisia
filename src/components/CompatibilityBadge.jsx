import Icon from './icons/Icon.jsx';
import { COMPATIBILITY_STATUS } from '../features/bornes/domain/vehicle.js';
import styles from './CompatibilityBadge.module.css';

const CONFIG = {
  [COMPATIBILITY_STATUS.COMPATIBLE]: {
    icon: 'check',
    className: styles.compatible,
    label: 'Compatible',
  },
  [COMPATIBILITY_STATUS.INCOMPATIBLE]: {
    icon: 'close',
    className: styles.incompatible,
    label: 'Non compatible',
  },
  [COMPATIBILITY_STATUS.UNKNOWN]: {
    icon: 'info',
    className: styles.unknown,
    label: 'Compatibilité inconnue',
  },
};

/** Indicateur de compatibilité connecteur avec le véhicule enregistré (3 états explicites). */
export default function CompatibilityBadge({ compatibility, compact = false }) {
  if (!compatibility?.status) return null;
  const entry = CONFIG[compatibility.status] ?? CONFIG[COMPATIBILITY_STATUS.UNKNOWN];

  return (
    <span
      className={`${styles.badge} ${entry.className} ${compact ? styles.compact : ''} type-caption`}
      data-compatibility-badge={compatibility.status}
    >
      <Icon name={entry.icon} size={12} className={styles.icon} />
      <span className={styles.label}>{entry.label}</span>
    </span>
  );
}
