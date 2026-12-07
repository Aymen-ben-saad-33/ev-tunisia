import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import BottomNav from './BottomNav.jsx';
import FilterSheet from './FilterSheet.jsx';
import SideNav from './SideNav.jsx';
import { useStations } from '../features/bornes/index.js';
import styles from './AppShell.module.css';

function getInitialTheme() {
  try {
    const savedTheme = window.localStorage.getItem('ev-tunisia-theme');
    if (savedTheme === 'light' || savedTheme === 'dark') return savedTheme;
  } catch (error) {
    console.warn('Impossible de lire la préférence de thème enregistrée.', error);
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/** Structure de l'application : SideNav (desktop) / BottomNav (mobile) + contenu de la page. */
export default function AppShell() {
  const { pathname } = useLocation();
  const { tripMode } = useStations();
  const [theme, setTheme] = useState(getInitialTheme);
  const mainRef = useRef(null);
  const isDriving = tripMode === 'driving' || tripMode === 'paused' || tripMode === 'arrived';
  // La page détail et le mode conduite masquent la BottomNav pour libérer l'écran
  const hideNav = /^\/bornes\/[^/]+/.test(pathname) || isDriving;

  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem('ev-tunisia-theme', theme);
    } catch (error) {
      console.warn('Impossible d’enregistrer la préférence de thème.', error);
    }
  }, [theme]);

  const toggleTheme = () => setTheme((current) => current === 'dark' ? 'light' : 'dark');

  return (
    <TooltipProvider delayDuration={300}>
      <div className={styles.shell}>
        <button
          type="button"
          className={`${styles.skipLink} type-label-m`}
          onClick={() => mainRef.current?.focus()}
        >
          Aller au contenu principal
        </button>
        <SideNav />
        <main ref={mainRef} tabIndex={-1} className={`${styles.main} ${hideNav ? styles.noNav : ''}`}>
          <Outlet context={{ theme, onToggleTheme: toggleTheme }} />
        </main>
        {!hideNav && <BottomNav />}
        <FilterSheet />
        <Toaster theme={theme} position="top-center" />
      </div>
    </TooltipProvider>
  );
}
