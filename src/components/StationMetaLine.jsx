import { cn } from '@/lib/utils';
import AccessBadge from './AccessBadge.jsx';
import TypeBadge from './TypeBadge.jsx';
import styles from './StationMetaLine.module.css';

export const TYPE_LABELS = {
  AC: 'AC',
  DC: 'DC',
  MIXED: 'Mixte',
  UNKNOWN: 'Type inconnu',
};

export const ACCESS_LABELS = {
  public_operator_listed: 'Public',
  public: 'Public',
  customers_only: 'Clients',
  membership_required: 'Adhésion',
  private_notice_required: 'Autorisation',
  unknown: 'À confirmer',
};

export const formatCompactPower = (powers) => {
  if (!powers?.length) return '—';
  if (powers.length === 1) return `${powers[0]} kW`;
  return `${powers.join(' / ')} kW`;
};

export const formatCompactConnectors = (connectors) => (
  connectors?.length ? connectors.join(' · ') : '—'
);

/**
 * Ligne méta compacte sur une seule ligne (sans retour à la ligne) partagée
 * entre la liste /bornes (StationCard compact) et la fiche carte (StationSheet).
 */
export default function StationMetaLine({
  chargerType,
  powerKw,
  connectors,
  access,
  showAccess = false,
  className = '',
}) {
  const hasPower = Boolean(powerKw?.length);
  const hasConnectors = Boolean(connectors?.length);

  return (
    <span className={cn(styles.metaLine, 'type-body-s', className)}>
      <span className={styles.type}>
        <TypeBadge chargerType={chargerType} showLocationStatus={false} />
      </span>
      <span className={styles.dot} aria-hidden="true">·</span>
      <span className={styles.power}>
        {hasPower ? formatCompactPower(powerKw) : (
          <>
            <span aria-hidden="true">—</span>
            <span className="sr-only">Puissance non précisée</span>
          </>
        )}
      </span>
      <span className={styles.dot} aria-hidden="true">·</span>
      <span className={styles.connectors}>
        {hasConnectors ? formatCompactConnectors(connectors) : (
          <>
            <span aria-hidden="true">—</span>
            <span className="sr-only">Connecteurs non communiqués</span>
          </>
        )}
      </span>
      {showAccess && (
        <span className={styles.access}>
          <AccessBadge access={access} />
        </span>
      )}
    </span>
  );
}
