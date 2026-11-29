import { Link, useNavigate } from 'react-router-dom';
import Icon from '../components/icons/Icon.jsx';
import KpiCard from '../components/KpiCard.jsx';
import Logo from '../components/Logo.jsx';
import SearchBar from '../components/SearchBar.jsx';
import StationCard from '../components/StationCard.jsx';
import { useStations } from '../context/StationsContext.jsx';
import { formatKw, formatTnd } from '../utils/format.js';
import { availableCount, averagePrice, totalPowerKw, totalStations } from '../utils/stats.js';
import styles from './Home.module.css';

export default function Home() {
  const navigate = useNavigate();
  const { stations, stationsWithDistance, userLocation, query, setQuery, openSheet, activeFilterCount } = useStations();

  // Indicateurs calculés automatiquement avec reduce() / filter() (voir utils/stats.js)
  const kpis = [
    { icon: 'ev_station', value: String(totalStations(stations)), label: 'Bornes en Tunisie' },
    { icon: 'bolt', value: formatKw(totalPowerKw(stations)), label: 'Puissance totale' },
    { icon: 'check_circle', value: String(availableCount(stations)), label: 'Bornes disponibles' },
    { icon: 'payments', value: formatTnd(averagePrice(stations)), label: 'Prix moyen par kWh' },
  ];

  // Bornes à proximité : les plus proches si la position est connue, sinon les premières disponibles
  const available = stationsWithDistance.filter((s) => s.available);
  const nearby = (userLocation ? [...available].sort((a, b) => a.distanceKm - b.distanceKm) : available).slice(0, 2);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <span className={styles.logo}><Logo height={24} /></span>
        <Link to="/profil" className={styles.avatar} aria-label="Profil"><Icon name="person" size={22} /></Link>
      </header>

      <section className={styles.hero}>
        <h1 className="type-h-xl">Trouvez facilement les bornes de recharge en Tunisie</h1>
        <p className="type-body-m text-muted">Localisez · Trouvez · Rechargez</p>
      </section>

      <div className={styles.search}>
        <SearchBar value={query} onChange={setQuery} onSubmit={() => navigate('/bornes')} onOpenFilters={openSheet} filterCount={activeFilterCount} />
      </div>

      <section aria-label="Chiffres clés du réseau" className={styles.kpis}>
        {kpis.map((k) => <KpiCard key={k.label} {...k} />)}
      </section>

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
      <p className="type-body-s text-subtle">Conçu et développé par Aymen Ben Saad</p>
    </div>
  );
}
