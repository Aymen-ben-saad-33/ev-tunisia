import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import KpiCard from '../components/KpiCard.jsx';
import Logo from '../components/Logo.jsx';
import SearchBar from '../components/SearchBar.jsx';
import { useStations } from '../features/bornes/index.js';
import { countByType, highPowerCount as countHighPower } from '../features/statistiques/index.js';
import styles from './Home.module.css';

export default function Home() {
  const navigate = useNavigate();
  const { stations, query, setQuery, openSheet, activeFilterCount } = useStations();

  const typeCounts = useMemo(
    () => Object.fromEntries(countByType(stations).map(({ type, count }) => [type, count])),
    [stations]
  );
  const highPowerCount = useMemo(() => countHighPower(stations, 50), [stations]);
  const kpis = useMemo(() => [
    { icon: 'power', value: String(typeCounts.AC ?? 0), label: 'bornes AC' },
    { icon: 'bolt', value: String(typeCounts.DC ?? 0), label: 'bornes DC' },
    { icon: 'ev_station', value: String(typeCounts.MIXED ?? 0), label: 'bornes mixtes' },
    { icon: 'speed', value: String(highPowerCount), label: 'puissance max ≥ 50 kW' },
  ], [typeCounts, highPowerCount]);
  return (
    <div className={styles.page}>
      <header className={styles.mobileHeader}>
        <Logo height={44} />
      </header>

      <section className={styles.hero} aria-labelledby="home-title">
        <div className={styles.heroContent}>
          <p className={`${styles.eyebrow} type-label-s`}>Recharge électrique · Tunisie</p>
          <h1 id="home-title" className="type-h-xl">Trouvez votre borne de recharge en Tunisie.</h1>
          <p className={`${styles.heroSubtitle} type-body-m text-muted`}>
            Un inventaire indépendant et transparent pour préparer vos trajets en véhicule électrique.
          </p>
          <Link to="/carte" className={`${styles.primaryCta} type-label-m`}>
            Explorer la carte interactive
          </Link>
        </div>
      </section>

      <div className={styles.search}>
        <SearchBar value={query} onChange={setQuery} onSubmit={() => navigate('/bornes')} onOpenFilters={openSheet} filterCount={activeFilterCount} />
      </div>

      <section aria-label="Répartition des bornes par type et puissance" className={styles.kpis}>
        {kpis.map((k) => <KpiCard key={k.label} {...k} />)}
      </section>

      <section aria-labelledby="steps-title" className={styles.contentSection}>
        <h2 id="steps-title" className="type-h-m">Comment trouver une borne</h2>
        <ol className={styles.steps}>
          <li><strong className="type-label-m">Recherchez</strong><span className="type-body-m">par ville, localité, gouvernorat ou opérateur.</span></li>
          <li><strong className="type-label-m">Comparez</strong><span className="type-body-m">puissance, connecteurs, accès et sources sur chaque borne.</span></li>
          <li><strong className="type-label-m">Vérifiez</strong><span className="type-body-m">auprès de l’opérateur les informations qui peuvent évoluer.</span></li>
        </ol>
      </section>
    </div>
  );
}
