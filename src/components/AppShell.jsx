import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import BottomNav from './BottomNav.jsx';
import FilterSheet from './FilterSheet.jsx';
import SideNav from './SideNav.jsx';
import styles from './AppShell.module.css';

/** Structure de l'application : SideNav (desktop) / BottomNav (mobile) + contenu de la page. */
export default function AppShell() {
  const { pathname } = useLocation();
  // La page détail a sa propre barre d'action fixe : on masque la BottomNav
  const hideNav = /^\/bornes\/[^/]+/.test(pathname);

  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);

  return (
    <div className={styles.shell}>
      <SideNav />
      <main className={`${styles.main} ${hideNav ? styles.noNav : ''}`}>
        <Outlet />
      </main>
      {!hideNav && <BottomNav />}
      <FilterSheet />
    </div>
  );
}
