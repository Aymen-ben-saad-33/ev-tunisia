import { Link, useNavigate } from 'react-router-dom';
import KpiCard from '../components/KpiCard.jsx';
import Logo from '../components/Logo.jsx';
import SearchBar from '../components/SearchBar.jsx';
import StationCard from '../components/StationCard.jsx';
import Icon from '../components/icons/Icon.jsx';
import { useStations } from '../context/StationsContext.jsx';
import { filterStations } from '../utils/filters.js';
import { countByType } from '../utils/stats.js';
import styles from './Home.module.css';

export default function Home() {
  const navigate = useNavigate();
  const { stations, stationsWithDistance, query, setQuery, openSheet, activeFilterCount } = useStations();

  // Répartition par type et seuil de puissance calculés depuis l'inventaire.
  const typeCounts = Object.fromEntries(countByType(stations).map(({ type, count }) => [type, count]));
  const highPowerCount = filterStations(stations, { minPower: 50 }).length;
  const kpis = [
    { icon: 'power', value: String(typeCounts.AC ?? 0), label: 'bornes AC' },
    { icon: 'bolt', value: String(typeCounts.DC ?? 0), label: 'bornes DC' },
    { icon: 'ev_station', value: String(typeCounts.MIXED ?? 0), label: 'bornes mixtes' },
    { icon: 'speed', value: String(highPowerCount), label: 'puissance max ≥ 50 kW' },
  ];

  // Seules les stations ayant des coordonnées peuvent être triées par distance.
  const nearby = stationsWithDistance.filter((station) => station.mapReady).slice(0, 2);

  return (
    <div className={styles.page}>
      <header className={styles.mobileHeader}>
        <Logo height={44} />
      </header>

      <section className={styles.hero}>
        <h1 className="type-h-xl">Trouvez facilement les bornes de recharge en Tunisie</h1>
        <p className="type-body-m text-muted">Localisez · Trouvez · Rechargez</p>
      </section>

      <div className={styles.search}>
        <SearchBar value={query} onChange={setQuery} onSubmit={() => navigate('/bornes')} onOpenFilters={openSheet} filterCount={activeFilterCount} />
      </div>

      <section aria-label="Répartition des bornes par type et puissance" className={styles.kpis}>
        {kpis.map((k) => <KpiCard key={k.label} {...k} />)}
      </section>

      <div className={styles.dataNote}>
        <Icon name="info" size={16} />
        <p className="type-body-s text-muted">
          La disponibilité en temps réel n’est pas publiée : impossible de confirmer quelles bornes sont en service ou en panne. Vérifiez leur état auprès de l’opérateur.
        </p>
      </div>

      <section aria-labelledby="nearby-title" className={styles.nearby}>
        <div className={styles.sectionHead}>
          <h2 id="nearby-title" className="type-h-m">Bornes à proximité</h2>
          <Link to="/bornes" className="type-label-m">Voir tout</Link>
        </div>
        <ul className={styles.list}>
          {nearby.map((s) => (
            <li key={s.id}><StationCard station={s} to={`/bornes/${s.id}`} /></li>
          ))}
        </ul>
      </section>
    </div>
  );
}
