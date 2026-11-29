import Icon from './icons/Icon.jsx';
import styles from './KpiCard.module.css';

export default function KpiCard({ icon, value, label }) {
  return (
    <div className={styles.card}>
      <span className={styles.iconBox}><Icon name={icon} size={20} /></span>
      <p className="type-kpi">{value}</p>
      <p className="type-body-s text-muted">{label}</p>
    </div>
  );
}
