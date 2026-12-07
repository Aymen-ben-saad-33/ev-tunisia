import { memo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Item } from '@/components/ui/item';
import { cn } from '@/lib/utils';
import { prefetchRoute } from '../app/routePrefetch.js';
import Icon from './icons/Icon.jsx';
import TypeBadge from './TypeBadge.jsx';
import AccessBadge from './AccessBadge.jsx';
import CompatibilityBadge from './CompatibilityBadge.jsx';
import StationMetaLine, {
  ACCESS_LABELS,
  TYPE_LABELS,
  formatCompactConnectors,
  formatCompactPower,
} from './StationMetaLine.jsx';
import { formatConnectors, formatDistance, formatPower } from '../shared/utils/format.js';
import styles from './StationCard.module.css';

/**
 * Carte d'une borne — adaptateur mince au-dessus de shadcn/ui Item (@/components/ui/item).
 *  - avec `to`       : la carte est un lien (page détail)
 *  - avec `onSelect` : la carte est un bouton (sélection sur la carte)
 *  - `variant`       : "default" | "compact" (ligne uniforme 3 lignes sur /bornes)
 */
function StationCard({
  station,
  to,
  onSelect,
  selected = false,
  variant = 'default',
  showCompatibility = false,
}) {
  const location = useLocation();
  const { name, locality, governorate, powerKw, connectors, distanceKm, chargerType, mapReady, access, compatibility } = station;
  const placeText = `${locality} · ${governorate}${distanceKm != null ? ` · ${formatDistance(distanceKm)}` : ''}`;

  const isCompact = variant === 'compact';

  const accessibleName = isCompact
    ? [
        name,
        placeText,
        TYPE_LABELS[chargerType] ?? TYPE_LABELS.UNKNOWN,
        powerKw?.length ? formatCompactPower(powerKw) : 'Puissance non précisée',
        connectors?.length ? formatCompactConnectors(connectors) : 'Connecteurs non communiqués',
        ACCESS_LABELS[access] ?? ACCESS_LABELS.unknown,
        showCompatibility ? compatibility?.label ?? null : null,
      ].filter(Boolean).join(', ')
    : undefined;

  const body = isCompact ? (
    <>
      <span className={styles.compactTop}>
        <span className={`${styles.compactTitle} type-label-m`}>{name}</span>
        <span className={styles.compactAccess}>
          <AccessBadge access={access} />
        </span>
      </span>
      <span className={`${styles.compactPlace} type-body-s text-muted`}>{placeText}</span>
      <span className={styles.compactBottom}>
        <StationMetaLine chargerType={chargerType} powerKw={powerKw} connectors={connectors} className={styles.compactMetaLine} />
        {showCompatibility && compatibility && <CompatibilityBadge compatibility={compatibility} compact />}
      </span>
    </>
  ) : (
    <>
      <span className={styles.iconBox} aria-hidden="true"><Icon name="ev_station" size={22} /></span>
      <span className={styles.content}>
        <span className={`${styles.title} type-label-m`}>{name}</span>
        <span className={`${styles.location} type-body-s text-muted`}>{placeText}</span>
      </span>
      <span className={styles.typeBadge}>
        <TypeBadge chargerType={chargerType} hasLocation={mapReady} />
      </span>
      <span className={styles.meta}>
        <span className={`${styles.metaItem} type-body-s`}><Icon name="bolt" size={16} />{formatPower(powerKw)}</span>
        <span className={`${styles.metaItem} type-body-s`}><Icon name="power" size={16} />{formatConnectors(connectors)}</span>
        <AccessBadge access={access} />
        {showCompatibility && compatibility && <CompatibilityBadge compatibility={compatibility} />}
      </span>
    </>
  );

  const cls = cn(styles.card, isCompact && styles.compact, selected && styles.selected);
  if (to) {
    return (
      <Item asChild variant="default" className={cls}>
        <Link
          to={to}
          state={{ backgroundLocation: location }}
          aria-label={accessibleName}
          data-station-id={station.id}
          onPointerEnter={() => prefetchRoute(to)}
          onFocus={() => prefetchRoute(to)}
        >
          {body}
        </Link>
      </Item>
    );
  }
  return (
    <Item asChild variant="default" className={cls}>
      <button
        type="button"
        onClick={() => onSelect(station.id)}
        aria-pressed={selected}
        aria-label={accessibleName}
        data-station-id={station.id}
      >
        {body}
      </button>
    </Item>
  );
}

export default memo(StationCard);
