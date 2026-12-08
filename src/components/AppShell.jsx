import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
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

function getRouteTransitionKey(pathname) {
  // Garde la même clé entre /carte et /bornes (même vue Explore) pour éviter tout clignotement
  if (pathname.startsWith('/carte') || pathname.startsWith('/bornes')) return 'explore';
  if (pathname.startsWith('/statistiques')) return 'statistiques';
  if (pathname.startsWith('/parametres') || pathname.startsWith('/profil')) return 'parametres';
  return 'home';
}

/** Structure de l'application : SideNav (desktop) / BottomNav (mobile) + contenu de la page. */
export default function AppShell() {
  const { pathname } = useLocation();
  const { tripMode } = useStations();
  const [theme, setTheme] = useState(getInitialTheme);
  const mainRef = useRef(null);
  const lastSavedThemeRef = useRef(null);
  const isDriving = tripMode === 'driving' || tripMode === 'paused' || tripMode === 'arrived';
  // La page détail et le mode conduite masquent la BottomNav pour libérer l'écran
  const hideNav = /^\/bornes\/[^/]+/.test(pathname) || isDriving;
  const transitionKey = getRouteTransitionKey(pathname);

  // Ne réinitialise le scroll que lors d'un changement de section principale (évite les sauts entre /carte, /bornes et la modale détail)
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [transitionKey]);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    if (lastSavedThemeRef.current === theme) return;
    lastSavedThemeRef.current = theme;
    try {
      if (window.localStorage.getItem('ev-tunisia-theme') !== theme) {
        window.localStorage.setItem('ev-tunisia-theme', theme);
      }
    } catch (error) {
      console.warn('Impossible d’enregistrer la préférence de thème.', error);
    }
  }, [theme]);

  const toggleTheme = useCallback(
    () => setTheme((current) => (current === 'dark' ? 'light' : 'dark')),
    []
  );
  const outletContext = useMemo(
    () => ({ theme, onToggleTheme: toggleTheme }),
    [theme, toggleTheme]
  );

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
          <div key={transitionKey} className={styles.pageStage}>
            <Outlet context={outletContext} />
          </div>
        </main>
        {!hideNav && <BottomNav />}
        <FilterSheet />
        <Toaster theme={theme} position="top-center" />
      </div>
    </TooltipProvider>
  );
}
