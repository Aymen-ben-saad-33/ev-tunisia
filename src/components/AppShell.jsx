import { useEffect, useLayoutEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import BottomNav from './BottomNav.jsx';
import FilterSheet from './FilterSheet.jsx';
import SideNav from './SideNav.jsx';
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
  const [theme, setTheme] = useState(getInitialTheme);
  // La page détail a sa propre barre d'action fixe : on masque la BottomNav
  const hideNav = /^\/bornes\/[^/]+/.test(pathname);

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
    <div className={styles.shell}>
      <SideNav theme={theme} onToggleTheme={toggleTheme} />
      <main className={`${styles.main} ${hideNav ? styles.noNav : ''}`}>
        <Outlet />
      </main>
      {!hideNav && <BottomNav theme={theme} onToggleTheme={toggleTheme} />}
      <FilterSheet />
    </div>
  );
}
