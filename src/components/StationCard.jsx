import { Link } from 'react-router-dom';
import Icon from './icons/Icon.jsx';
import TypeBadge from './TypeBadge.jsx';
import { formatDistance, formatPower } from '../utils/format.js';
import styles from './StationCard.module.css';

/**
 * Carte d'une borne.
 *  - avec `to`       : la carte est un lien (page détail)
 *  - avec `onSelect` : la carte est un bouton (sélection sur la carte)
 */
export default function StationCard({ station, to, onSelect, selected = false }) {
  const { name, locality, governorate, powerKw, connectors, distanceKm, chargerType, hasLocation } = station;
  const body = (
    <>
      <span className={styles.iconBox}><Icon name="ev_station" size={28} /></span>
      <span className={styles.info}>
        <span className="type-label-m">{name}</span>
        <span className="type-body-s text-muted">
          {locality} · {governorate}{distanceKm != null ? ` · ${formatDistance(distanceKm)}` : ''}
        </span>
        <span className={`${styles.meta} type-body-s text-muted`}>
          <span className={styles.metaItem}><Icon name="bolt" size={16} />{formatPower(powerKw)}</span>
          <span className={styles.metaItem}><Icon name="power" size={16} />{connectors.length ? connectors.join(' · ') : 'Non communiqués'}</span>
        </span>
      </span>
      <TypeBadge chargerType={chargerType} hasLocation={hasLocation} />
    </>
  );
  const cls = `${styles.card} ${selected ? styles.selected : ''}`;
  if (to) return <Link to={to} className={cls}>{body}</Link>;
  return <button type="button" className={cls} onClick={onSelect} aria-pressed={selected}>{body}</button>;
}
