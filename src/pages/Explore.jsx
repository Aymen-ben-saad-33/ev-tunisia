import { useCallback, useEffect, useState } from 'react';
import EmptyState from '../components/EmptyState.jsx';
import DataNotice from '../components/DataNotice.jsx';
import FilterChips from '../components/FilterChips.jsx';
import Icon from '../components/icons/Icon.jsx';
import SearchBar from '../components/SearchBar.jsx';
import StationCard from '../components/StationCard.jsx';
import StationMap from '../components/StationMap.jsx';
import StationSheet from '../components/StationSheet.jsx';
import ViewToggle from '../components/ViewToggle.jsx';
import { useStations } from '../context/StationsContext.jsx';
import useMediaQuery from '../hooks/useMediaQuery.js';
import useOnline from '../hooks/useOnline.js';
import { plural } from '../utils/format.js';
import styles from './Explore.module.css';

/**
 * Pages /carte (mode "map") et /bornes (mode "list").
 *  - mobile : carte plein écran OU liste
 *  - desktop (>= 1024 px) : deux panneaux, liste à gauche et carte à droite
 */
export default function Explore({ mode }) {
  const {
    filteredStations, selectedStation, selectedId, select, resetFilters,
    query, setQuery, openSheet, sheetOpen, activeFilterCount, userLocation, setUserLocation,
  } = useStations();
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const online = useOnline();
  const [map, setMap] = useState(null);
  const [notice, setNotice] = useState('');
  const [locating, setLocating] = useState(false);

  // Le message d'information disparaît tout seul
  useEffect(() => {
    if (!notice) return undefined;
    const t = setTimeout(() => setNotice(''), 7000);
    return () => clearTimeout(t);
  }, [notice]);

  // Échap ferme la fiche de la borne sélectionnée (si la fenêtre de filtres n'est pas ouverte)
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape' && !sheetOpen && selectedId != null) select(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sheetOpen, selectedId, select]);

  // « Ma position » : géolocalisation, avec gestion du refus
  const locate = useCallback(() => {
    if (!navigator.geolocation) { setNotice("La géolocalisation n'est pas prise en charge par cet appareil."); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserLocation(loc);
        setLocating(false);
        map?.flyTo([loc.lat, loc.lng], 11);
      },
      (err) => {
        setLocating(false);
        setNotice(err.code === 1
          ? 'Localisation refusée. Autorisez-la dans les réglages du navigateur pour voir les bornes proches de vous.'
          : 'Impossible de récupérer votre position. Réessayez dans un instant.');
      },
      { timeout: 10000 }
    );
  }, [map, setUserLocation]);

  const total = filteredStations.length;
  const summary = plural(total, 'station', 'stations');

  const controls = (
    <>
      <SearchBar value={query} onChange={setQuery} onOpenFilters={openSheet} filterCount={activeFilterCount} />
      <FilterChips />
    </>
  );

  // Liste des bornes (.map) ou état vide
  const list = total ? (
    <ul className={styles.list}>
      {filteredStations.map((s) => (
        <li key={s.id}>
          {isDesktop
            ? <StationCard station={s} selected={s.id === selectedId} onSelect={() => select(s.id)} />
            : <StationCard station={s} to={`/bornes/${s.id}`} />}
        </li>
      ))}
    </ul>
  ) : (
    <EmptyState variant="no-results" onAction={resetFilters} />
  );

  // Zone carte : carte + bouton « Ma position » + fiche de la borne sélectionnée
  const mapArea = online ? (
    <>
      <StationMap stations={filteredStations} selectedId={selectedId} onSelect={select} userLocation={userLocation} onMap={setMap} offsetY={isDesktop ? 0 : 110} />
      <div className={styles.bottomStack}>
        <button type="button" className={styles.fab} onClick={locate} disabled={locating} aria-label="Ma position">
          <Icon name="my_location" size={24} />
        </button>
        {selectedStation ? (
          <StationSheet station={selectedStation} onClose={() => select(null)} />
        ) : total === 0 ? (
          <div className={styles.emptyWrap}><EmptyState compact variant="no-results" onAction={resetFilters} /></div>
        ) : null}
      </div>
    </>
  ) : (
    <div className={styles.offline}><EmptyState variant="offline" onAction={() => window.location.reload()} /></div>
  );

  const noticeEl = notice ? <p role="status" className={`${styles.notice} type-body-s`}>{notice}</p> : null;

  // ---------- Desktop : deux panneaux ----------
  if (isDesktop) {
    return (
      <div className={styles.twoPane}>
        <section className={styles.panel} aria-label="Liste des bornes">
          <header>
            <h1 className="type-h-l">Bornes de recharge</h1>
            <p className="type-body-s text-muted" aria-live="polite">{summary}</p>
          </header>
          <DataNotice />
          {controls}
          <div className={styles.panelList}>{list}</div>
        </section>
        <section className={styles.mapPane} aria-label="Carte des bornes">
          {mapArea}
          {noticeEl && <div className={styles.deskNotice}>{noticeEl}</div>}
        </section>
      </div>
    );
  }

  // ---------- Mobile : carte plein écran ----------
  if (mode === 'map') {
    return (
      <div className={styles.mapScreen}>
        <h1 className="visually-hidden">Carte des bornes de recharge</h1>
        {mapArea}
        <div className={styles.topOverlay}>
          {controls}
          <DataNotice />
          {noticeEl}
        </div>
      </div>
    );
  }

  // ---------- Mobile : liste ----------
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1 className="type-h-l">Bornes</h1>
          <p className="type-body-s text-muted" aria-live="polite">{summary}</p>
        </div>
        <ViewToggle current="list" />
      </header>
      <DataNotice />
      {controls}
      {list}
    </div>
  );
}
