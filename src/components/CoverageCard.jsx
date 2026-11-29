import { formatPercent } from '../utils/format.js';
import styles from './CoverageCard.module.css';

export default function CoverageCard({ located, total, percent }) {
  return (
    <section className={styles.card} aria-labelledby="coverage-title">
      <div className={styles.head}>
        <h2 id="coverage-title" className="type-label-m">Couverture GPS</h2>
        <span className="type-label-m">{located} / {total} ({formatPercent(percent)})</span>
      </div>
      <div className={styles.track} role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={located}
        aria-label={`${located} stations localisées sur ${total}`}>
        <span className={styles.fill} style={{ width: `${percent}%` }} />
      </div>
    </section>
  );
}
