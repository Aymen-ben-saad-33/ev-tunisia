import { memo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Item } from '@/components/ui/item';
import { cn } from '@/lib/utils';
import Icon from './icons/Icon.jsx';
import TypeBadge from './TypeBadge.jsx';
import AccessBadge from './AccessBadge.jsx';
import { formatConnectors, formatDistance, formatPower } from '../shared/utils/format.js';
import styles from './StationCard.module.css';

/**
 * Carte d'une borne — adaptateur mince au-dessus de shadcn/ui Item (@/components/ui/item).
 *  - avec `to`       : la carte est un lien (page détail)
 *  - avec `onSelect` : la carte est un bouton (sélection sur la carte)
 */
function StationCard({ station, to, onSelect, selected = false }) {
  const location = useLocation();
  const { name, locality, governorate, powerKw, connectors, distanceKm, chargerType, mapReady, access } = station;
  const body = (
    <>
      <span className={styles.iconBox} aria-hidden="true"><Icon name="ev_station" size={22} /></span>
      <span className={styles.content}>
        <span className={`${styles.title} type-label-m`}>{name}</span>
        <span className={`${styles.location} type-body-s text-muted`}>
          {locality} · {governorate}{distanceKm != null ? ` · ${formatDistance(distanceKm)}` : ''}
        </span>
      </span>
      <span className={styles.typeBadge}>
        <TypeBadge chargerType={chargerType} hasLocation={mapReady} />
      </span>
      <span className={styles.meta}>
        <span className={`${styles.metaItem} type-body-s`}><Icon name="bolt" size={16} />{formatPower(powerKw)}</span>
        <span className={`${styles.metaItem} type-body-s`}><Icon name="power" size={16} />{formatConnectors(connectors)}</span>
        <AccessBadge access={access} />
      </span>
    </>
  );
  const cls = cn(styles.card, selected && styles.selected);
  if (to) {
    return (
      <Item asChild variant="default" className={cls}>
        <Link to={to} state={{ backgroundLocation: location }}>{body}</Link>
      </Item>
    );
  }
  return (
    <Item asChild variant="default" className={cls}>
      <button type="button" onClick={() => onSelect(station.id)} aria-pressed={selected}>{body}</button>
    </Item>
  );
}

export default memo(StationCard);
