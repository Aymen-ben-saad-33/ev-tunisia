import { Link, useLocation } from 'react-router-dom';
import Icon from './icons/Icon.jsx';
import ThemeToggle from './ThemeToggle.jsx';
import { TAB_ITEMS } from './navItems.js';
import styles from './BottomNav.module.css';

/** Navigation mobile avec les onglets principaux et le basculement de thème. */
export default function BottomNav({ theme, onToggleTheme }) {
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
        <li className={styles.item}>
          <ThemeToggle
            theme={theme}
            onToggle={onToggleTheme}
            compact
            className={styles.themeButton}
          />
        </li>
      </ul>
    </nav>
  );
}
