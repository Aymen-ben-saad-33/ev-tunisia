import { memo } from 'react';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import Icon from './icons/Icon.jsx';
import styles from './KpiCard.module.css';

/** Adaptateur mince au-dessus de shadcn/ui Card (@/components/ui/card). */
function KpiCard({ icon, value, label }) {
  return (
    <Card className={cn('rounded-none ring-0 py-0', styles.card)}>
      <div className={styles.valueRow}>
        <span className={styles.iconBox}><Icon name={icon} size={16} /></span>
        <p className={`${styles.value} type-kpi`}>{value}</p>
      </div>
      <p className="type-body-s text-muted">{label}</p>
    </Card>
  );
}

export default memo(KpiCard);
