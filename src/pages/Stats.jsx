import { useMemo } from 'react';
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
import { inventoryMetadata, useStations } from '../features/bornes/index.js';
import {
  countByGovernorate,
  countByOperator,
  countByType,
  getPossibleDuplicateDisclosure,
  highPowerCount,
  lowPowerCount,
  totalStations,
  uniqueSiteCountNote,
} from '../features/statistiques/index.js';
import StatsKpiCards from '../features/statistiques/components/StatsKpiCards.jsx';
import StatsDimensionChart from '../features/statistiques/components/StatsDimensionChart.jsx';
import StationsDataTable from '../features/statistiques/components/StationsDataTable.jsx';
import useMediaQuery from '../hooks/useMediaQuery.js';
import { formatDate } from '../shared/utils/format.js';
import styles from './Stats.module.css';

const accessLabels = {
  public: 'Accès public',
  clients: 'Réservées aux clients',
  restricted: 'Adhésion ou autorisation',
  unknown: 'Accès non précisé',
};

const chargerTypeLabels = {
  AC: 'AC (courant alternatif)',
  DC: 'DC (courant continu)',
  MIXED: 'Mixte (AC & DC)',
};

const accessChartConfig = {
  value: {
    label: 'Stations',
  },
  public: {
    label: accessLabels.public,
    color: 'var(--chart-1)',
  },
  clients: {
    label: accessLabels.clients,
    color: 'var(--chart-2)',
  },
  restricted: {
    label: accessLabels.restricted,
    color: 'var(--chart-3)',
  },
  unknown: {
    label: accessLabels.unknown,
    color: 'var(--chart-4)',
  },
};

const powerChartConfig = {
  count: {
    label: 'Stations',
  },
  fast: {
    label: 'Rapide ≥ 50 kW',
    color: 'var(--chart-1)',
  },
  standard: {
    label: 'Standard < 50 kW',
    color: 'var(--chart-2)',
  },
  unknown: {
    label: 'Puissance non précisée',
    color: 'var(--chart-3)',
  },
};

const percentage = (value, total) => (total ? Math.round((value / total) * 100) : 0);

/** Statistiques du réseau calculées sur toutes les stations. */
export default function Stats() {
  const { stations } = useStations();
  const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const isWide = useMediaQuery('(min-width: 720px)');
  const isTabletOrDesktop = useMediaQuery('(min-width: 768px)');
  const animateCharts = !prefersReducedMotion;

  const total = totalStations(stations);
  const fast = highPowerCount(stations, 50);
  const standard = lowPowerCount(stations, 50);
  const powerUnknown = Math.max(0, total - fast - standard);
  const duplicateDisclosure = getPossibleDuplicateDisclosure(stations);

  const governorateRows = useMemo(() => countByGovernorate(stations), [stations]);
  const governorateCount = governorateRows.filter(({ governorate }) => governorate !== 'Non précisé').length;
  const topGovernorates = governorateRows.slice(0, 5);

  const typeRows = useMemo(
    () => countByType(stations).map(({ type, count }) => ({
      type,
      label: chargerTypeLabels[type] ?? type,
      count,
      fill: `var(--color-${type})`,
    })),
    [stations]
  );
  const acCount = typeRows.find(({ type }) => type === 'AC')?.count ?? 0;
  const dcCount = typeRows.find(({ type }) => type === 'DC')?.count ?? 0;
  const mixedCount = typeRows.find(({ type }) => type === 'MIXED')?.count ?? 0;

  const operatorRows = useMemo(() => countByOperator(stations), [stations]);
  const topOperators = useMemo(
    () => operatorRows.slice(0, 5).map(({ operator, count }) => ({
      operator: operator === 'Non precise (OCM)' ? 'Opérateur non précisé' : operator,
      count,
    })),
    [operatorRows]
  );
  const operatorCount = operatorRows.filter(({ operator }) => operator !== 'Non precise (OCM)').length;

  const connectorCounts = useMemo(
    () => stations.reduce((counts, station) => {
      station.connectors.forEach((connector) => {
        counts[connector] = (counts[connector] ?? 0) + 1;
      });
      return counts;
    }, {}),
    [stations]
  );
  const connectors = Object.entries(connectorCounts).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'fr'));
  const updateDate = formatDate(inventoryMetadata.generated_on);

  const accessCounts = useMemo(
    () => stations.reduce((counts, station) => {
      const access = station.access ?? 'unknown';
      counts[access] = (counts[access] ?? 0) + 1;
      return counts;
    }, {}),
    [stations]
  );
  const publicAccess = (accessCounts.public ?? 0) + (accessCounts.public_operator_listed ?? 0);
  const clientAccess = accessCounts.customers_only ?? 0;
  const typeRestricted = (accessCounts.membership_required ?? 0) + (accessCounts.private_notice_required ?? 0);
  const accessBreakdown = useMemo(
    () => [
      { key: 'public', label: accessLabels.public, value: publicAccess, fill: 'var(--color-public)' },
      { key: 'clients', label: accessLabels.clients, value: clientAccess, fill: 'var(--color-clients)' },
      { key: 'restricted', label: accessLabels.restricted, value: typeRestricted, fill: 'var(--color-restricted)' },
      { key: 'unknown', label: accessLabels.unknown, value: Math.max(0, total - publicAccess - clientAccess - typeRestricted), fill: 'var(--color-unknown)' },
    ].filter(({ value }) => value > 0),
    [clientAccess, publicAccess, total, typeRestricted]
  );

  const powerBreakdown = useMemo(
    () => [
      { key: 'fast', shortLabel: '≥ 50 kW', label: 'Rapide ≥ 50 kW', count: fast, fill: 'var(--color-fast)' },
      { key: 'standard', shortLabel: '< 50 kW', label: 'Standard < 50 kW', count: standard, fill: 'var(--color-standard)' },
      ...(powerUnknown > 0
        ? [{ key: 'unknown', shortLabel: 'Non précisée', label: 'Puissance non précisée', count: powerUnknown, fill: 'var(--color-unknown)' }]
        : []),
    ],
    [fast, powerUnknown, standard]
  );

  const accessAriaLabel = accessBreakdown
    .map(({ label, value }) => `${label} : ${value} (${percentage(value, total)}%)`)
    .join(', ');
  const powerAriaLabel = `${fast} bornes rapides de 50 kW ou plus, ${standard} bornes de moins de 50 kW, ${powerUnknown} sans puissance précisée`;

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1 className="type-h-l">L’inventaire en un coup d’œil</h1>
          <p className={`${styles.subtitle} type-body-m`}>Stations recensées, accès indiqué et puissances publiées.</p>
          <p className={`${styles.inventoryNote} type-body-s`} role="note">
            Inventaire non exhaustif : {duplicateDisclosure.text} {uniqueSiteCountNote}
          </p>
        </div>
      </header>

      <StatsKpiCards
        total={total}
        governorateCount={governorateCount}
        topGovernorate={topGovernorates[0]}
        acCount={acCount}
        dcCount={dcCount}
        mixedCount={mixedCount}
        fastCount={fast}
        standardCount={standard}
        updateDate={updateDate}
      />

      <StatsDimensionChart
        total={total}
        topGovernorates={topGovernorates}
        topOperators={topOperators}
        operatorCount={operatorCount}
        typeRows={typeRows}
        accessBreakdown={accessBreakdown}
        isWide={isWide}
        animateCharts={animateCharts}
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
                    animationDuration={450}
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
                  animationDuration={450}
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

      <section aria-label="Inventaire détaillé des bornes">
        <StationsDataTable
          stations={stations}
          isTabletOrDesktop={isTabletOrDesktop}
        />
      </section>

      <section className={styles.secondaryInsights} aria-label="Prises et sources de données">
        <article className={styles.card} aria-labelledby="connectors-title">
          <div className={styles.cardHeading}>
            <h2 id="connectors-title" className="type-h-m">Types de prises</h2>
            <p className="type-body-s">Connecteurs explicitement indiqués pour les stations.</p>
          </div>
          {connectors.length > 0 ? (
            <ul className={styles.connectorList} aria-label="Types de prises disponibles">
              {connectors.map(([connector, count]) => (
                <li className={styles.connectorRow} key={connector}>
                  <span className="type-label-m">{connector}</span>
                  <span className={styles.connectorMeta}>
                    <strong className="type-label-m">{count}</strong>
                    <small className="type-body-s">{count > 1 ? 'stations' : 'station'}</small>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className={`${styles.insight} type-body-s`}>Les connecteurs ne sont pas précisés dans l’inventaire. Type 2 est courant en AC; CCS en DC.</p>
          )}
          <p className={`${styles.insight} type-body-s`}>Vérifiez toujours la compatibilité de votre câble avant de vous déplacer.</p>
        </article>

        <article className={`${styles.card} ${styles.sourcesCard}`} aria-labelledby="sources-title">
          <div className={styles.sourceIntro}>
            <div className={styles.cardHeading}>
              <h2 id="sources-title" className="type-h-m">Transparence & sources</h2>
              <p className="type-body-s">Données agrégées à partir de sources communautaires et officielles.</p>
            </div>
            <p className={`${styles.updateDate} type-body-s`}>Dernière mise à jour <strong className="type-label-s">{updateDate}</strong></p>
          </div>
          <ul className={styles.sourceList} aria-label="Sources de l’inventaire">
            <li className="type-body-s">Open Charge Map <span>CC BY 4.0</span></li>
            <li className="type-body-s">BYD / Helios</li>
            <li className="type-body-s">TotalEnergies</li>
            <li className="type-body-s">charge.tn</li>
          </ul>
        </article>
      </section>
    </div>
  );
}
