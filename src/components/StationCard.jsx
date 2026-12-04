import { memo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Icon from './icons/Icon.jsx';
import TypeBadge from './TypeBadge.jsx';
import AccessBadge from './AccessBadge.jsx';
import { formatConnectors, formatDistance, formatPower } from '../shared/utils/format.js';
import styles from './StationCard.module.css';

/**
 * Carte d'une borne.
 *  - avec `to`       : la carte est un lien (page détail)
 *  - avec `onSelect` : la carte est un bouton (sélection sur la carte)
 */
function StationCard({ station, to, onSelect, selected = false }) {
  const location = useLocation();
  const { name, locality, governorate, powerKw, connectors, distanceKm, chargerType, mapReady, access } = station;
  const body = (
    <>
      <span className={styles.iconBox} aria-hidden="true"><Icon name="ev_station" size={24} /></span>
      <span className={styles.content}>
        <span className={`${styles.title} type-label-m`}>{name}</span>
        <span className={`${styles.location} type-body-s text-muted`}>
          {locality} · {governorate}{distanceKm != null ? ` · ${formatDistance(distanceKm)}` : ''}
        </span>
        <span className={styles.meta}>
          <span className={`${styles.metaItem} type-body-s`}><Icon name="bolt" size={16} />{formatPower(powerKw)}</span>
          <span className={`${styles.metaItem} type-body-s`}><Icon name="power" size={16} />{formatConnectors(connectors)}</span>
          <AccessBadge access={access} />
        </span>
      </span>
      <span className={styles.typeBadge}>
        <TypeBadge chargerType={chargerType} hasLocation={mapReady} />
      </span>
    </>
  );
  const cls = `${styles.card} ${selected ? styles.selected : ''}`;
  if (to) return <Link to={to} state={{ backgroundLocation: location }} className={cls}>{body}</Link>;
  return <button type="button" className={cls} onClick={() => onSelect(station.id)} aria-pressed={selected}>{body}</button>;
}

export default memo(StationCard);
