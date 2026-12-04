import { useMemo } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import KpiCard from '../components/KpiCard.jsx';
import Logo from '../components/Logo.jsx';
import SearchBar from '../components/SearchBar.jsx';
import StationCard from '../components/StationCard.jsx';
import { useStations } from '../features/bornes/index.js';
import { countByType, highPowerCount as countHighPower } from '../features/statistiques/index.js';
import styles from './Home.module.css';

export default function Home() {
  const location = useLocation();
  const navigate = useNavigate();
  const { stations, stationsWithDistance, query, setQuery, openSheet, activeFilterCount } = useStations();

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
  const mapSamples = stationsWithDistance.filter((station) => station.mapReady).slice(0, 2);
  const exampleStation = stations[0];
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
        <div className={styles.mapVisual} aria-hidden="true">
          <span className={`${styles.mapRoute} ${styles.mapRouteOne}`} />
          <span className={`${styles.mapRoute} ${styles.mapRouteTwo}`} />
          <span className={`${styles.mapRoute} ${styles.mapRouteThree}`} />
          <span className={`${styles.mapPin} ${styles.mapPinOne}`} />
          <span className={`${styles.mapPin} ${styles.mapPinTwo}`} />
          <span className={`${styles.mapPin} ${styles.mapPinThree}`} />
          <span className={`${styles.mapPin} ${styles.mapPinFour}`} />
          <span className={`${styles.mapPin} ${styles.mapPinFive}`} />
          <span className={`${styles.mapPin} ${styles.mapPinSix}`} />
          <span className={`${styles.mapTag} type-label-s`}>APERÇU SCHÉMATIQUE</span>
          <span className={`${styles.mapLegend} type-body-s`}><span /> Repères des bornes</span>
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
        {exampleStation && (
          <Link to={`/bornes/${exampleStation.id}`} state={{ backgroundLocation: location }} className={`${styles.secondaryCta} type-label-m`}>
            Voir un exemple de station
          </Link>
        )}
      </section>

      <section aria-labelledby="map-preview-title" className={`${styles.nearby} ${styles.mapPreview}`}>
        <div className={styles.sectionHead}>
          <div>
            <h2 id="map-preview-title" className="type-h-m">Bornes géolocalisées</h2>
            <p className={`${styles.copy} type-body-m`}>{stations.filter((station) => station.mapReady).length} bornes figurent sur la carte.</p>
          </div>
          <Link to="/carte" className={`${styles.secondaryCta} type-label-m`}>Ouvrir la carte complète</Link>
        </div>
        <ul className={styles.list}>
          {mapSamples.map((s) => (
            <li key={s.id}><StationCard station={s} to={`/bornes/${s.id}`} /></li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="final-cta-title" className={styles.finalCta}>
        <h2 id="final-cta-title" className="type-h-m">Prêt à vérifier s’il y a une borne sur votre trajet ?</h2>
        <p className={`${styles.copy} type-body-m`}>Consultez les bornes recensées et leurs sources avant de partir.</p>
        <Link to="/carte" className={`${styles.primaryCta} type-label-m`}>Explorer la carte</Link>
      </section>
    </div>
  );
}
