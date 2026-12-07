import { lazy, Suspense, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { loadStationsTable, loadStatsCharts } from '../app/routePrefetch.js';
import Button from '../components/Button.jsx';
import { inventoryMetadata, useStations } from '../features/bornes/index.js';
import { uniqueSiteCountNote } from '../features/statistiques/index.js';
import { computeNetworkStats } from '../features/statistiques/domain/computeNetworkStats.js';
import StatsKpiCards from '../features/statistiques/components/StatsKpiCards.jsx';
import useMediaQuery from '../hooks/useMediaQuery.js';
import { formatDate } from '../shared/utils/format.js';
import styles from './Stats.module.css';

const StatsChartsSection = lazy(loadStatsCharts);
const StationsDataTable = lazy(loadStationsTable);
const FORMATTED_UPDATE_DATE = formatDate(inventoryMetadata.generated_on);

function ChartsSkeleton() {
  return (
    <>
      <div className={styles.chartSkeletonCard} aria-hidden="true">
        <Skeleton className="h-6 w-56 rounded-[var(--radius-control)]" />
        <Skeleton className="h-4 w-80 max-w-full rounded-[var(--radius-control)]" />
        <Skeleton className="h-[210px] w-full rounded-[var(--radius-control)]" />
      </div>
      <div className={styles.insights} aria-hidden="true">
        <div className={styles.chartSkeletonCard}>
          <Skeleton className="h-6 w-48 rounded-[var(--radius-control)]" />
          <Skeleton className="h-[176px] w-full rounded-[var(--radius-control)]" />
        </div>
        <div className={styles.chartSkeletonCard}>
          <Skeleton className="h-6 w-48 rounded-[var(--radius-control)]" />
          <Skeleton className="h-[176px] w-full rounded-[var(--radius-control)]" />
        </div>
      </div>
    </>
  );
}

function TableSkeleton() {
  return (
    <div className={styles.tableSkeletonCard} aria-hidden="true">
      <Skeleton className="h-6 w-48 rounded-[var(--radius-control)]" />
      <Skeleton className="h-11 w-full rounded-[var(--radius-control)]" />
      <Skeleton className="h-[320px] w-full rounded-[var(--radius-control)]" />
    </div>
  );
}

/** Statistiques du réseau calculées sur toutes les stations. */
export default function Stats() {
  const { stations } = useStations();
  const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const isWide = useMediaQuery('(min-width: 720px)');
  const isTabletOrDesktop = useMediaQuery('(min-width: 768px)');

  const stats = useMemo(() => computeNetworkStats(stations), [stations]);
  const {
    total,
    fast,
    standard,
    duplicateDisclosure,
    governorateCount,
    topGovernorates,
    acCount,
    dcCount,
    mixedCount,
    connectors,
  } = stats;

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
        updateDate={FORMATTED_UPDATE_DATE}
      />

      <Suspense fallback={<ChartsSkeleton />}>
        <StatsChartsSection
          stats={stats}
          isWide={isWide}
          prefersReducedMotion={prefersReducedMotion}
        />
      </Suspense>

      <section aria-label="Inventaire détaillé des bornes">
        {isTabletOrDesktop ? (
          <Suspense fallback={<TableSkeleton />}>
            <StationsDataTable
              stations={stations}
              isTabletOrDesktop={isTabletOrDesktop}
            />
          </Suspense>
        ) : (
          <Card className={styles.mobileInventoryCard} aria-labelledby="inventory-table-title">
            <CardHeader className={styles.cardHeading}>
              <h2 id="inventory-table-title" className={`${styles.cardTitleHeading} type-h-m`}>
                Inventaire des bornes
              </h2>
              <CardDescription className="type-body-s">
                {stations.length} stations répertoriées en Tunisie. Consultez la liste filtrable adaptée au mobile.
              </CardDescription>
            </CardHeader>
            <CardContent className={styles.mobileInventoryActions}>
              <Button as={Link} to="/bornes" variant="primary" icon="ev_station" block>
                Voir la liste des bornes
              </Button>
            </CardContent>
          </Card>
        )}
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
            <p className={`${styles.updateDate} type-body-s`}>Dernière mise à jour <strong className="type-label-s">{FORMATTED_UPDATE_DATE}</strong></p>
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
