import { Link, useNavigate } from 'react-router-dom';
import Icon from '../components/icons/Icon.jsx';
import KpiCard from '../components/KpiCard.jsx';
import Logo from '../components/Logo.jsx';
import SearchBar from '../components/SearchBar.jsx';
import StationCard from '../components/StationCard.jsx';
import { useStations } from '../context/StationsContext.jsx';
import { formatKw } from '../utils/format.js';
import { fastCount, locatedCount, maxPower, totalStations } from '../utils/stats.js';
import styles from './Home.module.css';

export default function Home() {
  const navigate = useNavigate();
  const { stations, stationsWithDistance, query, setQuery, openSheet, activeFilterCount } = useStations();

  // Indicateurs calculés automatiquement avec reduce() / filter() (voir utils/stats.js)
  const kpis = [
    { icon: 'ev_station', value: String(totalStations(stations)), label: 'stations recensées' },
    { icon: 'location_on', value: String(locatedCount(stations)), label: 'localisées sur la carte' },
    { icon: 'bolt', value: String(fastCount(stations)), label: 'en courant continu (DC/mixte)' },
    { icon: 'power', value: formatKw(maxPower(stations)), label: 'puissance max' },
  ];

  // Seules les stations ayant des coordonnées peuvent être triées par distance.
  const nearby = stationsWithDistance.filter((station) => station.hasLocation).slice(0, 2);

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
