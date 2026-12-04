import { memo } from 'react';
import Icon from './icons/Icon.jsx';
import styles from './KpiCard.module.css';

function KpiCard({ icon, value, label }) {
  return (
    <div className={styles.card}>
      <div className={styles.valueRow}>
        <span className={styles.iconBox}><Icon name={icon} size={20} /></span>
        <p className={`${styles.value} type-kpi`}>{value}</p>
      </div>
      <p className="type-body-s text-muted">{label}</p>
    </div>
  );
}

export default memo(KpiCard);
