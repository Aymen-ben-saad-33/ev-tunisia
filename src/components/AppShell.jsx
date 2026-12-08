import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import BottomNav from './BottomNav.jsx';
import FilterSheet from './FilterSheet.jsx';
import SideNav from './SideNav.jsx';
import { useStations } from '../features/bornes/index.js';
import styles from './AppShell.module.css';

function getInitialThemePreference() {
  try {
    const saved = window.localStorage.getItem('ev-tunisia-theme');
    if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
  } catch (error) {
    console.warn('Impossible de lire la préférence de thème enregistrée.', error);
  }
  return 'system';
}

function getSystemDark() {
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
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
  const [themePreference, setThemePreferenceState] = useState(getInitialThemePreference);
  const [systemDark, setSystemDark] = useState(getSystemDark);
  const theme = themePreference === 'system' ? (systemDark ? 'dark' : 'light') : themePreference;
  const mainRef = useRef(null);
  const lastSavedPrefRef = useRef(null);
  const isDriving = tripMode === 'driving' || tripMode === 'paused' || tripMode === 'arrived';
  // La page détail et le mode conduite masquent la BottomNav pour libérer l'écran
  const hideNav = /^\/bornes\/[^/]+/.test(pathname) || isDriving;
  const transitionKey = getRouteTransitionKey(pathname);

  // Ne réinitialise le scroll que lors d'un changement de section principale (évite les sauts entre /carte, /bornes et la modale détail)
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [transitionKey]);

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return undefined;
    const onChange = (event) => setSystemDark(event.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.classList.toggle('dark', theme === 'dark');
    if (lastSavedPrefRef.current === themePreference) return;
    lastSavedPrefRef.current = themePreference;
    try {
      if (window.localStorage.getItem('ev-tunisia-theme') !== themePreference) {
        window.localStorage.setItem('ev-tunisia-theme', themePreference);
      }
    } catch (error) {
      console.warn('Impossible d’enregistrer la préférence de thème.', error);
    }
  }, [theme, themePreference]);

  const setThemePreference = useCallback((next) => {
    if (next === 'light' || next === 'dark' || next === 'system') {
      setThemePreferenceState(next);
    }
  }, []);

  const toggleTheme = useCallback(
    () => setThemePreferenceState((current) => {
      const resolved = current === 'system' ? (getSystemDark() ? 'dark' : 'light') : current;
      return resolved === 'dark' ? 'light' : 'dark';
    }),
    [],
  );

  const outletContext = useMemo(
    () => ({ theme, themePreference, setThemePreference, onToggleTheme: toggleTheme }),
    [theme, themePreference, setThemePreference, toggleTheme],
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
