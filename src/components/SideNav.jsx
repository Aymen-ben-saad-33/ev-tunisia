import { memo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { prefetchRoute } from '../app/routePrefetch.js';
import Icon from './icons/Icon.jsx';
import Logo from './Logo.jsx';
import { NAV_ITEMS } from './navItems.js';
import styles from './SideNav.module.css';

/** Navigation latérale (affichée à partir de 1024 px, à la place de la BottomNav). */
function SideNav() {
  const { pathname } = useLocation();
  return (
    <aside className={styles.side}>
      <Link to="/" className={styles.logo} aria-label="EV Tunisia — Accueil"><Logo height={30} /></Link>
      <nav aria-label="Navigation principale">
        <ul className={styles.list}>
          {NAV_ITEMS.map((item) => {
            const active = item.isActive(pathname);
            return (
              <li key={item.to}>
                <Link
                  to={item.to}
                  className={`${styles.link} ${active ? styles.active : ''} type-label-m`}
                  aria-current={active ? 'page' : undefined}
                  onPointerEnter={() => prefetchRoute(item.to)}
                  onFocus={() => prefetchRoute(item.to)}
                >
                  <Icon name={item.icon} size={24} filled={active} />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <p className={`${styles.foot} type-body-s text-subtle`}>
        Localisez · Trouvez · Rechargez
      </p>
    </aside>
  );
}

export default memo(SideNav);
