import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import Icon from './icons/Icon.jsx';
import styles from './TypeBadge.module.css';

const TYPE_DETAILS = {
  AC: { label: 'AC', icon: 'power', style: 'ac' },
  DC: { label: 'DC', icon: 'bolt', style: 'dc' },
  MIXED: { label: 'Mixte', icon: 'ev_station', style: 'mixed' },
  UNKNOWN: { label: 'Type inconnu', icon: 'info', style: 'unknown' },
};

/** Adaptateur mince au-dessus de shadcn/ui Badge (@/components/ui/badge). */
export default function TypeBadge({ chargerType, hasLocation = true, showLocationStatus = true }) {
  const type = TYPE_DETAILS[chargerType] ?? TYPE_DETAILS.UNKNOWN;
  return (
    <span className={styles.group}>
      <Badge variant="ghost" className={cn('h-auto rounded-none p-0 hover:bg-transparent', styles.badge, styles[type.style], 'type-label-s')}>
        <Icon name={type.icon} size={16} />
        {type.label}
      </Badge>
      {showLocationStatus && !hasLocation && (
        <Badge variant="secondary" className={cn('h-auto', styles.position, 'type-label-s')}>
          Position non vérifiée
        </Badge>
      )}
    </span>
  );
}
