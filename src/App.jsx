import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import AppShell from './components/AppShell.jsx';
import Home from './pages/Home.jsx';

const Explore = lazy(() => import('./pages/Explore.jsx'));
const StationDetail = lazy(() => import('./pages/StationDetail.jsx'));
const Stats = lazy(() => import('./pages/Stats.jsx'));
const Profile = lazy(() => import('./pages/Profile.jsx'));

function RouteLoading() {
  return (
    <div className="mx-auto flex max-w-[720px] flex-col gap-4 p-6" role="status" aria-live="polite">
      <div className="flex items-center justify-center gap-2 text-muted-foreground">
        <Spinner size={18} />
        <span className="type-body-s">Chargement…</span>
      </div>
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
