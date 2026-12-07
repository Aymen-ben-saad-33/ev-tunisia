import { memo, useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Label,
  LabelList,
  Pie,
  PieChart,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import { ACCESS_LABELS } from '../domain/computeNetworkStats.js';
import StatsDimensionChart from './StatsDimensionChart.jsx';
import styles from '../../../pages/Stats.module.css';

const accessChartConfig = {
  value: { label: 'Stations' },
  public: { label: ACCESS_LABELS.public, color: 'var(--chart-1)' },
  clients: { label: ACCESS_LABELS.clients, color: 'var(--chart-2)' },
  restricted: { label: ACCESS_LABELS.restricted, color: 'var(--chart-3)' },
  unknown: { label: ACCESS_LABELS.unknown, color: 'var(--chart-4)' },
};

const powerChartConfig = {
  count: { label: 'Stations' },
  fast: { label: 'Rapide ≥ 50 kW', color: 'var(--chart-1)' },
  standard: { label: 'Standard < 50 kW', color: 'var(--chart-2)' },
  unknown: { label: 'Puissance non précisée', color: 'var(--chart-3)' },
};

const percentage = (value, total) => (total ? Math.round((value / total) * 100) : 0);

// Joue l'animation d'entrée des graphiques uniquement à la première visite de la session
let hasPlayedChartIntro = false;

function StatsChartsSection({ stats, isWide, prefersReducedMotion }) {
  const [playIntro] = useState(() => !prefersReducedMotion && !hasPlayedChartIntro);

  useEffect(() => {
    hasPlayedChartIntro = true;
  }, []);

  const animateCharts = !prefersReducedMotion && playIntro;
  const {
    total,
    fast,
    standard,
    powerUnknown,
    topGovernorates,
    topOperators,
    operatorCount,
    typeRows,
    publicAccess,
    clientAccess,
    typeRestricted,
    accessBreakdown,
    powerBreakdown,
  } = stats;

  const accessAriaLabel = accessBreakdown
    .map(({ label, value }) => `${label} : ${value} (${percentage(value, total)}%)`)
    .join(', ');
  const powerAriaLabel = `${fast} bornes rapides de 50 kW ou plus, ${standard} bornes de moins de 50 kW, ${powerUnknown} sans puissance précisée`;

  return (
    <>
      <StatsDimensionChart
        total={total}
        topGovernorates={topGovernorates}
        topOperators={topOperators}
        operatorCount={operatorCount}
        typeRows={typeRows}
        accessBreakdown={accessBreakdown}
        isWide={isWide}
        animateCharts={animateCharts}
        prefersReducedMotion={prefersReducedMotion}
      />

      <section className={styles.insights} aria-label="Accès et niveaux de puissance">
        <article className={styles.card} aria-labelledby="access-title">
          <div className={styles.cardHeading}>
            <h2 id="access-title" className="type-h-m">Disponibilité & accès</h2>
            <p className="type-body-s">Les conditions d’accès indiquées par les opérateurs.</p>
          </div>
          <div className={styles.donutLayout}>
            <div className={styles.donutStage} role="img" aria-label={`Conditions d’accès : ${accessAriaLabel}`}>
              <ChartContainer config={accessChartConfig} className={styles.donutChartContainer}>
                <PieChart>
                  <ChartTooltip
                    cursor={false}
                    content={
                      <ChartTooltipContent
                        hideLabel
                        nameKey="key"
                        formatter={(value, _name, item) => (
                          <div className={styles.tooltipRow}>
                            <span>{item.payload.label}</span>
                            <strong>{value} ({percentage(value, total)}%)</strong>
                          </div>
                        )}
                      />
                    }
                  />
                  <Pie
                    data={accessBreakdown}
                    dataKey="value"
                    nameKey="key"
                    innerRadius={52}
                    outerRadius={76}
                    paddingAngle={3}
                    cornerRadius={5}
                    strokeWidth={0}
                    isAnimationActive={animateCharts}
                    animationDuration={220}
                  >
                    <Label
                      content={({ viewBox }) => {
                        if (viewBox && 'cx' in viewBox && 'cy' in viewBox) {
                          return (
                            <text
                              x={viewBox.cx}
                              y={viewBox.cy}
                              textAnchor="middle"
                              dominantBaseline="middle"
                            >
                              <tspan
                                x={viewBox.cx}
                                y={viewBox.cy - 4}
                                className={styles.donutCenterValue}
                              >
                                {total}
                              </tspan>
                              <tspan
                                x={viewBox.cx}
                                y={viewBox.cy + 16}
                                className={styles.donutCenterSub}
                              >
                                stations
                              </tspan>
                            </text>
                          );
                        }
                        return null;
                      }}
                    />
                  </Pie>
                </PieChart>
              </ChartContainer>
            </div>
            <div className={styles.legend}>
              {accessBreakdown.map(({ key, label, value }) => (
                <div className={`${styles.legendRow} type-body-s`} data-access={key} key={key}>
                  <i className={styles[`accessKey${key}`]} aria-hidden="true" />
                  <span>{label}</span>
                  <strong className="type-label-s">{percentage(value, total)}%</strong>
                  <small className="type-body-s">{value} {value > 1 ? 'stations' : 'station'}</small>
                </div>
              ))}
            </div>
          </div>
          <p className={`${styles.insight} type-body-s`}>
            {percentage(publicAccess, total)}% des stations affichent un accès public; {percentage(clientAccess, total)}% sont réservées aux clients.
            {typeRestricted > 0 && ` ${percentage(typeRestricted, total)}% nécessitent une adhésion ou une autorisation.`}
          </p>
          <p className={`${styles.disclaimer} type-body-s`}>
            La disponibilité en temps réel n’est pas fournie par les opérateurs. Vérifiez l’état sur place.
          </p>
        </article>

        <article className={styles.card} aria-labelledby="power-title">
          <div className={styles.cardHeading}>
            <h2 id="power-title" className="type-h-m">Recharge rapide ou standard</h2>
            <p className="type-body-s">{fast} bornes rapides (≥ 50 kW) sur {total} stations.</p>
          </div>
          <div className={styles.chartStage} role="img" aria-label={powerAriaLabel}>
            <ChartContainer config={powerChartConfig} className={styles.powerChartContainer}>
              <BarChart
                data={powerBreakdown}
                layout="vertical"
                margin={{ top: 4, right: 32, left: 4, bottom: 4 }}
                barCategoryGap="28%"
              >
                <CartesianGrid horizontal={false} stroke="var(--border-hairline)" strokeDasharray="3 3" />
                <XAxis type="number" hide domain={[0, 'dataMax']} />
                <YAxis
                  dataKey="shortLabel"
                  type="category"
                  tickLine={false}
                  axisLine={false}
                  width={88}
                  tick={{ fill: 'var(--text-primary)', fontSize: 12, fontWeight: 600 }}
                />
                <ChartTooltip
                  cursor={{ fill: 'var(--surface-secondary)', opacity: 0.6 }}
                  content={
                    <ChartTooltipContent
                      hideLabel
                      nameKey="key"
                      formatter={(value, _name, item) => (
                        <div className={styles.tooltipRow}>
                          <span>{item.payload.label}</span>
                          <strong>{value} ({percentage(value, total)}%)</strong>
                        </div>
                      )}
                    />
                  }
                />
                <Bar
                  dataKey="count"
                  radius={[0, 6, 6, 0]}
                  barSize={20}
                  isAnimationActive={animateCharts}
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
          <div className={styles.powerLegend}>
            <div className="type-body-s"><i className={styles.fastKey} aria-hidden="true" /><span>Rapide ≥ 50 kW</span><strong className="type-label-m">{fast}</strong></div>
            <div className="type-body-s"><i className={styles.standardKey} aria-hidden="true" /><span>Standard &lt; 50 kW</span><strong className="type-label-m">{standard}</strong></div>
            {powerUnknown > 0 && (
              <div className="type-body-s"><i className={styles.unknownPowerKey} aria-hidden="true" /><span>Puissance non précisée</span><strong className="type-label-m">{powerUnknown}</strong></div>
            )}
          </div>
          <p className={`${styles.insight} type-body-s`}>
            Privilégiez les bornes DC pour les trajets longs et les bornes AC en ville ou lors d’un stationnement prolongé.
          </p>
        </article>
      </section>
    </>
  );
}

export default memo(StatsChartsSection);
