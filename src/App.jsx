import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import AppShell from './components/AppShell.jsx';
import Home from './pages/Home.jsx';

const Explore = lazy(() => import('./pages/Explore.jsx'));
const StationDetail = lazy(() => import('./pages/StationDetail.jsx'));
const Stats = lazy(() => import('./pages/Stats.jsx'));
const Profile = lazy(() => import('./pages/Profile.jsx'));

function RouteLoading() {
  return <p className="type-body-s text-muted" role="status">Chargement…</p>;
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
          <Route path="profil" element={<Suspense fallback={<RouteLoading />}><Profile /></Suspense>} />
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
