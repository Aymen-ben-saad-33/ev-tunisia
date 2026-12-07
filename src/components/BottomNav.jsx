import { memo, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { prefetchRoute } from '../app/routePrefetch.js';
import Icon from './icons/Icon.jsx';
import { NAV_ITEMS } from './navItems.js';
import styles from './BottomNav.module.css';

/**
 * Navigation mobile flottante en capsule de verre (icônes uniquement, style Apple Maps).
 * Les destinations restent définies uniquement dans navItems.js.
 */
function BottomNav() {
  const { pathname } = useLocation();
  const [canAnimate, setCanAnimate] = useState(false);

  // Pas d'animation au premier rendu : active la glisse après la première frame peinte
  useEffect(() => {
    const raf = window.requestAnimationFrame(() => setCanAnimate(true));
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const activeIndex = NAV_ITEMS.findIndex((item) => item.isActive(pathname));
  const hasActive = activeIndex >= 0;

  return (
    <nav className={styles.nav} aria-label="Navigation principale">
      <ul
        className={styles.list}
        style={{
          '--nav-count': NAV_ITEMS.length,
          '--nav-index': hasActive ? activeIndex : 0,
        }}
      >
        {hasActive && (
          <li
            aria-hidden="true"
            className={`${styles.indicator} ${canAnimate ? styles.indicatorAnimated : ''}`}
          />
        )}
        {NAV_ITEMS.map((item) => {
          const active = item.isActive(pathname);
          return (
            <li key={item.to} className={styles.item}>
              <Link
                to={item.to}
                className={`${styles.link} ${active ? styles.active : ''}`}
                aria-label={item.label}
                aria-current={active ? 'page' : undefined}
                onPointerDown={() => prefetchRoute(item.to)}
                onFocus={() => prefetchRoute(item.to)}
              >
                <Icon name={item.icon} size={24} filled={active} />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export default memo(BottomNav);
