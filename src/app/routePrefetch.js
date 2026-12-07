/**
 * Chargeurs dynamiques partagés entre React.lazy() et le préchargement au survol/focus.
 * Chaque promesse est mise en cache pour éviter tout chargement redondant.
 */
let explorePromise = null;
let stationDetailPromise = null;
let statsPromise = null;
let statsChartsPromise = null;
let stationsTablePromise = null;
let profilePromise = null;

export function loadExplore() {
  if (!explorePromise) explorePromise = import('../pages/Explore.jsx');
  return explorePromise;
}

export function loadStationDetail() {
  if (!stationDetailPromise) stationDetailPromise = import('../pages/StationDetail.jsx');
  return stationDetailPromise;
}

export function loadStats() {
  if (!statsPromise) statsPromise = import('../pages/Stats.jsx');
  return statsPromise;
}

export function loadStatsCharts() {
  if (!statsChartsPromise) {
    statsChartsPromise = import('../features/statistiques/components/StatsChartsSection.jsx');
  }
  return statsChartsPromise;
}

export function loadStationsTable() {
  if (!stationsTablePromise) {
    stationsTablePromise = import('../features/statistiques/components/StationsDataTable.jsx');
  }
  return stationsTablePromise;
}

export function loadProfile() {
  if (!profilePromise) profilePromise = import('../pages/Profile.jsx');
  return profilePromise;
}

/** Précharge le chunk de la destination ciblée au survol, au focus ou au toucher. */
export function prefetchRoute(pathname) {
  if (!pathname) return;
  if (pathname.startsWith('/carte') || pathname === '/bornes') {
    loadExplore();
  } else if (pathname.startsWith('/bornes/')) {
    loadStationDetail();
  } else if (pathname.startsWith('/statistiques')) {
    loadStats();
    loadStatsCharts();
  } else if (pathname.startsWith('/parametres') || pathname.startsWith('/profil')) {
    loadProfile();
  }
}
