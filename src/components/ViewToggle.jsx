import { Link } from 'react-router-dom';
import Icon from './icons/Icon.jsx';
import styles from './ViewToggle.module.css';

/** Contrôle segmenté Carte / Liste. */
export default function ViewToggle({ current }) {
  const items = [
    { id: 'map', to: '/carte', label: 'Carte', icon: 'map' },
    { id: 'list', to: '/bornes', label: 'Liste', icon: 'filter_list' },
  ];
  return (
    <nav className={styles.toggle} aria-label="Mode d'affichage">
      {items.map((i) => (
        <Link key={i.id} to={i.to} className={`${styles.item} ${current === i.id ? styles.on : ''} type-label-s`} aria-current={current === i.id ? 'page' : undefined}>
          <Icon name={i.icon} size={18} />
          {i.label}
        </Link>
      ))}
    </nav>
  );
}
