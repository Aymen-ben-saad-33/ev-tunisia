import { Link, useLocation } from 'react-router-dom';
import Icon from './icons/Icon.jsx';
import { TAB_ITEMS } from './navItems.js';
import styles from './BottomNav.module.css';

/** Navigation mobile : 4 onglets, l'onglet actif utilise l'icône pleine. */
export default function BottomNav() {
  const { pathname } = useLocation();
  return (
    <nav className={styles.nav} aria-label="Navigation principale">
      <ul className={styles.list}>
        {TAB_ITEMS.map((item) => {
          const active = item.isActive(pathname);
          return (
            <li key={item.to} className={styles.item}>
              <Link to={item.to} className={`${styles.link} ${active ? styles.active : ''}`} aria-current={active ? 'page' : undefined}>
                <span className={styles.pill}><Icon name={item.icon} size={24} filled={active} /></span>
                <span className="type-label-s">{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
