import { Navigate, Route, Routes } from 'react-router-dom';
import AppShell from './components/AppShell.jsx';
import Home from './pages/Home.jsx';
import Explore from './pages/Explore.jsx';
import StationDetail from './pages/StationDetail.jsx';
import Stats from './pages/Stats.jsx';
import Profile from './pages/Profile.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<Home />} />
        <Route path="carte" element={<Explore mode="map" />} />
        <Route path="bornes" element={<Explore mode="list" />} />
        <Route path="bornes/:id" element={<StationDetail />} />
        <Route path="statistiques" element={<Stats />} />
        <Route path="profil" element={<Profile />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
