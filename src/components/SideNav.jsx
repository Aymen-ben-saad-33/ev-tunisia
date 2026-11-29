import { Link, useLocation } from 'react-router-dom';
import Icon from './icons/Icon.jsx';
import Logo from './Logo.jsx';
import ThemeToggle from './ThemeToggle.jsx';
import { SIDE_ITEMS } from './navItems.js';
import styles from './SideNav.module.css';

/** Navigation latérale (affichée à partir de 1024 px, à la place de la BottomNav). */
export default function SideNav({ theme, onToggleTheme }) {
  const { pathname } = useLocation();
  return (
    <aside className={styles.side}>
      <Link to="/" className={styles.logo} aria-label="EV Tunisia — Accueil"><Logo height={28} /></Link>
      <nav aria-label="Navigation principale">
        <ul className={styles.list}>
          {SIDE_ITEMS.map((item) => {
            const active = item.isActive(pathname);
            return (
              <li key={item.to}>
                <Link to={item.to} className={`${styles.link} ${active ? styles.active : ''} type-label-m`} aria-current={active ? 'page' : undefined}>
                  <Icon name={item.icon} size={22} filled={active} />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <ThemeToggle
        theme={theme}
        onToggle={onToggleTheme}
        className={`${styles.themeToggle} type-label-m`}
      />
      <p className={`${styles.foot} type-body-s text-subtle`}>
        Localisez · Trouvez · Rechargez
        <br />
        Conçu et développé par Aymen Ben Saad
      </p>
    </aside>
  );
}
