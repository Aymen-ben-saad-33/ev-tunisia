import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Skeleton } from '@/components/ui/skeleton';
import {
  loadExplore,
  loadProfile,
  loadStationDetail,
  loadStats,
} from './app/routePrefetch.js';
import AppShell from './components/AppShell.jsx';
import Home from './pages/Home.jsx';

const Explore = lazy(loadExplore);
const StationDetail = lazy(loadStationDetail);
const Stats = lazy(loadStats);
const Profile = lazy(loadProfile);

function RouteLoading() {
  return (
    <div
      className="mx-auto flex w-full max-w-[1160px] flex-col gap-4 px-4 py-6"
      role="status"
      aria-live="polite"
      aria-label="Chargement de la page"
    >
      <Skeleton className="h-9 w-56 rounded-[var(--radius-control)]" />
      <Skeleton className="h-28 w-full rounded-[var(--radius-card)]" />
      <Skeleton className="h-28 w-full rounded-[var(--radius-card)]" />
    </div>
  );
}

export default function App() {
  const location = useLocation();
  const isStationDetail = /^\/bornes\/[^/]+$/.test(location.pathname);
  const backgroundLocation = location.state?.backgroundLocation ?? (
    isStationDetail
      ? { ...location, pathname: '/bornes', search: '', hash: '' }
      : null
  );

  // Préchauffe en arrière-plan les pages légères après le premier rendu sans concurrencer le chargement initial ni le mode économie de données
  useEffect(() => {
    const conn = navigator.connection;
    if (conn?.saveData || conn?.effectiveType === '2g' || conn?.effectiveType === 'slow-2g') {
      return undefined;
    }
    const warmRoutes = () => {
      loadStats();
      loadProfile();
      loadExplore();
      loadStationDetail();
    };
    if (typeof window.requestIdleCallback === 'function') {
      const idleId = window.requestIdleCallback(warmRoutes, { timeout: 2600 });
      return () => window.cancelIdleCallback(idleId);
    }
    const timer = window.setTimeout(warmRoutes, 1800);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <>
      <Routes location={backgroundLocation || location}>
        <Route element={<AppShell />}>
          <Route index element={<Home />} />
          <Route path="carte" element={<Suspense fallback={<RouteLoading />}><Explore mode="map" /></Suspense>} />
          <Route path="bornes" element={<Suspense fallback={<RouteLoading />}><Explore mode="list" /></Suspense>} />
          <Route path="bornes/:id" element={<Suspense fallback={<RouteLoading />}><StationDetail /></Suspense>} />
          <Route path="statistiques" element={<Suspense fallback={<RouteLoading />}><Stats /></Suspense>} />
          <Route path="parametres" element={<Suspense fallback={<RouteLoading />}><Profile /></Suspense>} />
          <Route path="profil" element={<Navigate to="/parametres" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
      {isStationDetail && (
        <Routes>
          <Route path="bornes/:id" element={<Suspense fallback={<RouteLoading />}><StationDetail modal /></Suspense>} />
        </Routes>
      )}
    </>
  );
}
