import { memo, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from '@/components/ui/card';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import {
  ToggleGroup,
  ToggleGroupItem,
} from '@/components/ui/toggle-group';
import styles from '../../../pages/Stats.module.css';

const DIMENSIONS = [
  { id: 'governorate', label: 'Gouvernorat' },
  { id: 'operator', label: 'Opérateur' },
  { id: 'type', label: 'Type' },
  { id: 'access', label: 'Accès' },
];

const RANK_FILLS = [
  'var(--chart-1)',
  'var(--chart-5)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
];

const chartConfig = {
  count: {
    label: 'Stations',
    color: 'var(--chart-1)',
  },
  AC: {
    label: 'AC (courant alternatif)',
    color: 'var(--chart-2)',
  },
  DC: {
    label: 'DC (courant continu)',
    color: 'var(--chart-1)',
  },
  MIXED: {
    label: 'Mixte (AC & DC)',
    color: 'var(--chart-3)',
  },
  public: {
    label: 'Accès public',
    color: 'var(--chart-1)',
  },
  clients: {
    label: 'Réservées aux clients',
    color: 'var(--chart-2)',
  },
  restricted: {
    label: 'Adhésion ou autorisation',
    color: 'var(--chart-3)',
  },
  unknown: {
    label: 'Accès non précisé',
    color: 'var(--chart-4)',
  },
};

const truncateAxisLabel = (value, maxLength) => (
  value.length > maxLength ? `${value.slice(0, maxLength - 1)}…` : value
);

const percentage = (value, total) => (total ? Math.round((value / total) * 100) : 0);

/**
 * Graphique interactif par dimension (motif ChartAreaInteractive de dashboard-01,
 * adapté à une répartition catégorielle sans série temporelle inventée).
 * Fusionne les anciennes cartes Gouvernorat et Opérateur.
 */
function StatsDimensionChart({
  total,
  topGovernorates,
  topOperators,
  operatorCount,
  typeRows,
  accessBreakdown,
  isWide,
  animateCharts,
  prefersReducedMotion = false,
}) {
  const [dimension, setDimension] = useState('governorate');
  const [userSwitched, setUserSwitched] = useState(false);

  const view = useMemo(() => {
    if (dimension === 'operator') {
      return {
        title: 'Répartition par opérateur',
        description: 'Les cinq principaux gestionnaires ou lieux d’accueil associés aux stations.',
        unitSingular: 'station',
        unitPlural: 'stations',
        axisWidth: isWide ? 156 : 112,
        maxChars: isWide ? 20 : 13,
        data: topOperators.map(({ operator, count }, index) => ({
          key: operator,
          label: operator,
          count,
          fill: RANK_FILLS[index % RANK_FILLS.length],
        })),
        insight: `${operatorCount} noms de gestionnaires ou de lieux d’accueil sont identifiés; une station reste attribuée à un opérateur non précisé. Les moyens d’accès et de paiement peuvent varier.`,
        srTitle: 'Données par opérateur',
      };
    }

    if (dimension === 'type') {
      const acCount = typeRows.find(({ type }) => type === 'AC')?.count ?? 0;
      const dcCount = typeRows.find(({ type }) => type === 'DC')?.count ?? 0;
      const mixedCount = typeRows.find(({ type }) => type === 'MIXED')?.count ?? 0;
      return {
        title: 'Répartition par type de borne',
        description: 'Courant alternatif (AC), courant continu (DC) et sites mixtes.',
        unitSingular: 'borne',
        unitPlural: 'bornes',
        axisWidth: isWide ? 156 : 112,
        maxChars: isWide ? 22 : 14,
        data: typeRows.map(({ type, label, count }) => ({
          key: type,
          label,
          count,
          fill: `var(--color-${type})`,
        })),
        insight: `L’inventaire compte ${acCount} bornes AC (${percentage(acCount, total)} %), ${dcCount} bornes DC (${percentage(dcCount, total)} %) et ${mixedCount} site mixte AC/DC.`,
        srTitle: 'Données par type de borne',
      };
    }

    if (dimension === 'access') {
      const pub = accessBreakdown.find(({ key }) => key === 'public')?.value ?? 0;
      const clients = accessBreakdown.find(({ key }) => key === 'clients')?.value ?? 0;
      const restricted = accessBreakdown.find(({ key }) => key === 'restricted')?.value ?? 0;
      return {
        title: 'Répartition par condition d’accès',
        description: 'Conditions d’accès indiquées par les opérateurs et lieux d’accueil.',
        unitSingular: 'station',
        unitPlural: 'stations',
        axisWidth: isWide ? 168 : 116,
        maxChars: isWide ? 24 : 14,
        data: accessBreakdown.map(({ key, label, value }) => ({
          key,
          label,
          count: value,
          fill: `var(--color-${key})`,
        })),
        insight: `${percentage(pub, total)} % des stations affichent un accès public, ${percentage(clients, total)} % sont réservées aux clients${restricted > 0 ? ` et ${percentage(restricted, total)} % nécessitent une adhésion ou une autorisation` : ''}.`,
        srTitle: 'Données par condition d’accès',
      };
    }

    const first = topGovernorates[0];
    const second = topGovernorates[1];
    return {
      title: 'Répartition par gouvernorat',
      description: 'Les cinq gouvernorats qui regroupent le plus de stations.',
      unitSingular: 'borne',
      unitPlural: 'bornes',
      axisWidth: isWide ? 110 : 84,
      maxChars: 18,
      data: topGovernorates.map(({ governorate, count }, index) => ({
        key: governorate,
        label: governorate,
        count,
        fill: RANK_FILLS[index % RANK_FILLS.length],
      })),
      insight: first && second
        ? `${first.governorate} arrive en tête. Avec ${second.governorate}, ces deux gouvernorats regroupent ${first.count + second.count} stations.`
        : 'La répartition territoriale évolue avec les stations recensées.',
      srTitle: 'Données par gouvernorat',
    };
  }, [accessBreakdown, dimension, isWide, operatorCount, topGovernorates, topOperators, total, typeRows]);

  const ariaSummary = `${view.title} : ${view.data
    .map(({ label, count }) => `${label} : ${count} ${count > 1 ? view.unitPlural : view.unitSingular}`)
    .join(', ')}`;

  const chartHeight = Math.max(156, view.data.length * 42);

  return (
    <Card className={styles.interactiveCard} aria-labelledby="dimension-chart-title">
      <CardHeader className={styles.interactiveHeader}>
        <div className={styles.interactiveHeading}>
          <h2 id="dimension-chart-title" className={`${styles.cardTitleHeading} type-h-m`}>
            {view.title}
          </h2>
          <CardDescription className="type-body-s">
            {view.description}
          </CardDescription>
        </div>

        <ToggleGroup
          type="single"
          value={dimension}
          onValueChange={(next) => {
            if (next) {
              setUserSwitched(true);
              setDimension(next);
            }
          }}
          aria-label="Choisir la dimension du graphique"
          className={styles.dimensionToggle}
        >
          {DIMENSIONS.map((item) => (
            <ToggleGroupItem
              key={item.id}
              value={item.id}
              className={styles.dimensionToggleItem}
            >
              {item.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </CardHeader>

      <CardContent className={styles.interactiveContent}>
        <div className={styles.chartStage} role="img" aria-label={ariaSummary}>
          <ChartContainer
            config={chartConfig}
            className={styles.interactiveChartContainer}
            style={{ height: `${chartHeight}px` }}
          >
            <BarChart
              key={dimension}
              data={view.data}
              layout="vertical"
              margin={{ top: 4, right: 44, left: 4, bottom: 4 }}
              barCategoryGap="24%"
            >
              <CartesianGrid horizontal={false} stroke="var(--border-hairline)" strokeDasharray="3 3" />
              <XAxis type="number" hide domain={[0, 'dataMax']} />
              <YAxis
                dataKey="label"
                type="category"
                tickLine={false}
                axisLine={false}
                width={view.axisWidth}
                tickFormatter={(value) => truncateAxisLabel(value, view.maxChars)}
                tick={{ fill: 'var(--text-primary)', fontSize: 12, fontWeight: 600 }}
              />
              <ChartTooltip
                cursor={{ fill: 'var(--surface-secondary)', opacity: 0.6 }}
                content={
                  <ChartTooltipContent
                    hideLabel
                    formatter={(value, _name, item) => (
                      <div className={styles.tooltipRow}>
                        <span>{item.payload.label}</span>
                        <strong>
                          {value} {value > 1 ? view.unitPlural : view.unitSingular} ({percentage(value, total)} %)
                        </strong>
                      </div>
                    )}
                  />
                }
              />
              <Bar
                dataKey="count"
                radius={[0, 6, 6, 0]}
                barSize={20}
                isAnimationActive={userSwitched ? !prefersReducedMotion : animateCharts}
                animationDuration={220}
              >
                <LabelList
                  dataKey="count"
                  position="right"
                  offset={8}
                  className={styles.barValueLabel}
                />
              </Bar>
            </BarChart>
          </ChartContainer>
        </div>

        <ol className="sr-only" aria-label={view.srTitle} aria-live="polite">
          {view.data.map(({ key, label, count }) => (
            <li key={key}>
              {label} : {count} {count > 1 ? view.unitPlural : view.unitSingular} ({percentage(count, total)} %)
            </li>
          ))}
        </ol>

        <p className={`${styles.insight} type-body-s`}>{view.insight}</p>
      </CardContent>
    </Card>
  );
}

export default memo(StatsDimensionChart);
