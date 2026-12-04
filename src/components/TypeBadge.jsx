import Icon from './icons/Icon.jsx';
import styles from './TypeBadge.module.css';

const TYPE_DETAILS = {
  AC: { label: 'AC', icon: 'power', style: 'ac' },
  DC: { label: 'DC', icon: 'bolt', style: 'dc' },
  MIXED: { label: 'Mixte', icon: 'ev_station', style: 'mixed' },
  UNKNOWN: { label: 'Type inconnu', icon: 'info', style: 'unknown' },
};

export default function TypeBadge({ chargerType, hasLocation = true, showLocationStatus = true }) {
  const type = TYPE_DETAILS[chargerType] ?? TYPE_DETAILS.UNKNOWN;
  return (
    <span className={styles.group}>
      <span className={`${styles.badge} ${styles[type.style]} type-label-s`}>
        <Icon name={type.icon} size={20} />
        {type.label}
      </span>
      {showLocationStatus && !hasLocation && <span className={`${styles.position} type-label-s`}>Position non vérifiée</span>}
    </span>
  );
}
