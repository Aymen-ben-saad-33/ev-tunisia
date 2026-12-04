import { lazy, Suspense, useCallback, useEffect } from 'react';
import EmptyState from '../components/EmptyState.jsx';
import FilterChips from '../components/FilterChips.jsx';
import Icon from '../components/icons/Icon.jsx';
import SearchBar from '../components/SearchBar.jsx';
import StationCard from '../components/StationCard.jsx';
import StationSheet from '../components/StationSheet.jsx';
import { useGeolocation, useStations } from '../features/bornes/index.js';
import useMediaQuery from '../hooks/useMediaQuery.js';
import useOnline from '../hooks/useOnline.js';
import { plural } from '../shared/utils/format.js';
import styles from './Explore.module.css';

const StationMap = lazy(() => import('../components/StationMap.jsx'));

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
  const {
    locate,
    locating,
    notice,
    map,
    setMap,
  } = useGeolocation(setUserLocation);

  const closeSelectedStation = useCallback(() => {
    if (selectedId == null) return;
    const closedStationId = selectedId;
    select(null);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const marker = [...(map?.getContainer().querySelectorAll('[data-station-id]') ?? [])]
          .find((element) => element.dataset.stationId === closedStationId);
        marker?.focus({ preventScroll: true });
      });
    });
  }, [map, select, selectedId]);

  // Échap ferme la fiche de la borne sélectionnée (si la fenêtre de filtres n'est pas ouverte)
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape' && !sheetOpen && selectedId != null) closeSelectedStation(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sheetOpen, selectedId, closeSelectedStation]);

  const total = filteredStations.length;
  const summary = plural(total, 'borne de recharge', 'bornes de recharge');

  const controls = (
    <div className={styles.controls}>
      <SearchBar value={query} onChange={setQuery} onOpenFilters={openSheet} filterCount={activeFilterCount} />
      <FilterChips />
    </div>
  );

  // Liste des bornes (.map) ou état vide
  const list = total ? (
    <ul className={styles.list}>
      {filteredStations.map((s) => (
        <li key={s.id}>
          {isDesktop
            ? <StationCard station={s} selected={s.id === selectedId} onSelect={select} />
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
      <Suspense fallback={<div className={styles.mapLoading} role="status">Chargement de la carte…</div>}>
        <StationMap
          stations={filteredStations}
          selectedId={selectedId}
          onSelect={select}
          userLocation={userLocation}
          onMap={setMap}
          offsetY={isDesktop ? 0 : Math.round(window.innerHeight * 0.2)}
        />
      </Suspense>
      <div className={styles.bottomStack}>
        <button type="button" className={styles.fab} onClick={locate} disabled={locating} aria-label="Me localiser" title="Me localiser">
          <Icon name="my_location" size={24} />
        </button>
        {selectedStation ? (
          <StationSheet station={selectedStation} onClose={closeSelectedStation} />
        ) : total === 0 ? (
          <div className={styles.emptyWrap}><EmptyState compact variant="no-results" onAction={resetFilters} /></div>
        ) : null}
      </div>
    </>
  ) : (
    <div className={styles.offline}><EmptyState variant="offline" onAction={() => window.location.reload()} /></div>
  );

  const noticeEl = notice ? <p role="status" className={`${styles.notice} type-body-s`}>{notice}</p> : null;
  const mapControls = (
    <div className={`${styles.topOverlay} ${styles.desktopOverlay}`}>
      {controls}
      {noticeEl}
    </div>
  );

  // ---------- Desktop : deux panneaux ----------
  if (isDesktop) {
    return (
      <div className={`${styles.twoPane} ${mode === 'map' ? styles.mapOnly : ''}`}>
        {mode === 'list' && (
          <section className={styles.panel} aria-label="Liste des bornes">
            <header>
              <h1 className="type-h-l">Bornes de recharge</h1>
              <p className="type-body-s text-muted" aria-live="polite">{summary}</p>
            </header>
            {controls}
            <div className={styles.panelList}>{list}</div>
          </section>
        )}
        <section className={styles.mapPane} aria-label="Carte des bornes">
          {mode === 'map' && <h1 className="visually-hidden">Carte des bornes de recharge</h1>}
          {mapArea}
          {mode === 'map' ? mapControls : noticeEl && <div className={styles.deskNotice}>{noticeEl}</div>}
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
        <div className={`${styles.topOverlay} ${styles.mobileOverlay}`}>
          {controls}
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
      </header>
      {controls}
      {list}
    </div>
  );
}
