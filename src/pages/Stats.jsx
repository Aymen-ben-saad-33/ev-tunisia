import BarChartCard from '../components/BarChartCard.jsx';
import CoverageCard from '../components/CoverageCard.jsx';
import DataNotice from '../components/DataNotice.jsx';
import KpiCard from '../components/KpiCard.jsx';
import { useStations } from '../context/StationsContext.jsx';
import { formatKw } from '../utils/format.js';
import { countByGovernorate, countByOperator, countByType, coveragePercent, fastCount, locatedCount, maxPower, totalStations } from '../utils/stats.js';
import styles from './Stats.module.css';

/** Statistiques du réseau : toujours calculées sur TOUTES les bornes. */
export default function Stats() {
  const { stations } = useStations();

  const total = totalStations(stations);
  const located = locatedCount(stations);
  const kpis = [
    { icon: 'ev_station', value: String(total), label: 'stations recensées' },
    { icon: 'location_on', value: String(located), label: 'localisées sur la carte' },
    { icon: 'bolt', value: String(fastCount(stations)), label: 'en courant continu (DC/mixte)' },
    { icon: 'power', value: formatKw(maxPower(stations)), label: 'puissance max' },
  ];
  const governorateRows = countByGovernorate(stations).map(({ governorate, count }) => ({ label: governorate, value: count }));
  const typeNames = { AC: 'AC', DC: 'DC rapide', MIXED: 'Mixte', UNKNOWN: 'Type inconnu' };
  const typeRows = countByType(stations).map(({ type, count }) => ({ label: typeNames[type], value: count }));
  const operatorRows = countByOperator(stations).map(({ operator, count }) => ({ label: operator, value: count }));

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1 className="type-h-l">Statistiques</h1>
          <p className="type-body-s text-muted">Réseau de recharge · Tunisie</p>
        </div>
        <span className={`${styles.tag} type-label-s`} title="Indicateurs calculés avec reduce()">reduce()</span>
      </header>

      <section aria-label="Chiffres clés" className={styles.kpis}>
        {kpis.map((k) => <KpiCard key={k.label} {...k} />)}
      </section>

      <DataNotice />

      <div className={styles.charts}>
        <BarChartCard title="Stations par gouvernorat" rows={governorateRows} unit="stations" />
        <BarChartCard title="Répartition par type" rows={typeRows} unit="stations" />
        <BarChartCard title="Répartition par opérateur" rows={operatorRows} unit="stations" />
        <CoverageCard located={located} total={total} percent={coveragePercent(stations)} />
      </div>
    </div>
  );
}
