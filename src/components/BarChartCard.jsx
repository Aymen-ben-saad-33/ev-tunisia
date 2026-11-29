import { useId } from 'react';
import { maxValue } from '../utils/stats.js';
import styles from './BarChartCard.module.css';

/** Graphique en barres horizontales (simples div) : rows = [{ label, value }]. */
export default function BarChartCard({ title, rows, unit = '' }) {
  const titleId = useId();
  const max = maxValue(rows.map((r) => r.value));
  return (
    <section className={styles.card} aria-labelledby={titleId}>
      <h2 id={titleId} className="type-label-m">{title}</h2>
      <ul className={styles.list}>
        {rows.map((r, index) => (
          <li key={r.label} className={styles.row}>
            <span className={`${styles.label} type-body-s text-muted`}>{r.label}</span>
            <span className={styles.track} aria-hidden="true">
              <span
                className={styles.bar}
                style={{
                  width: `${max ? (r.value / max) * 100 : 0}%`,
                  '--bar-color': `var(--chart-ordinal-${(index % 6) + 1})`,
                }}
              />
            </span>
            <span className={`${styles.value} type-label-s`}>{r.value}<span className="visually-hidden"> {unit}</span></span>
          </li>
        ))}
      </ul>
    </section>
  );
}
