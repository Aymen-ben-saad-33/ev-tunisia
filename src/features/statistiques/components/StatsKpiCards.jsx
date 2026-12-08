import { memo } from 'react';
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import styles from '../../../pages/Stats.module.css';

/**
 * Rangée d’indicateurs clés inspirée du bloc shadcn dashboard-01 (SectionCards).
 * Aucune tendance ni variation inventée : données réelles de l’inventaire uniquement.
 */
function StatsKpiCards({
  total,
  fastCount,
  standardCount,
}) {
  const items = [
    {
      id: 'fast',
      label: 'Bornes ≥ 50 kW',
      value: String(fastCount),
      detail: `Sur ${total} stations (${standardCount} < 50 kW)`,
      accent: true,
    },
  ];

  return (
    <section className={styles.kpiGrid} aria-label="Indicateurs clés de l’inventaire">
      {items.map((item) => (
        <Card
          key={item.id}
          data-kpi={item.id}
          className={styles.kpiCard}
        >
          <CardHeader className={styles.kpiCardHeader}>
            <CardDescription className={`${styles.kpiLabel} type-body-s`}>
              {item.label}
            </CardDescription>
            <CardTitle
              className={`${styles.kpiValue} ${item.compactValue ? styles.kpiValueDate : 'type-kpi'} ${item.accent ? styles.kpiValueAccent : ''}`}
            >
              {item.value}
            </CardTitle>
          </CardHeader>
          <CardFooter className={`${styles.kpiFooter} type-body-s`}>
            {item.detail}
          </CardFooter>
        </Card>
      ))}
    </section>
  );
}

export default memo(StatsKpiCards);
