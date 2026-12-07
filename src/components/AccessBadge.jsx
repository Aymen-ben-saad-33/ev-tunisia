import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import styles from './AccessBadge.module.css';

const ACCESS_DETAILS = {
  public_operator_listed: { label: 'Public', style: styles.public, variant: 'default' },
  public: { label: 'Public', style: styles.public, variant: 'default' },
  customers_only: { label: 'Clients', style: styles.clients, variant: 'secondary' },
  membership_required: { label: 'Adhésion', style: styles.restricted, variant: 'secondary' },
  private_notice_required: { label: 'Autorisation', style: styles.restricted, variant: 'secondary' },
  unknown: { label: 'À confirmer', style: styles.unknown, variant: 'secondary' },
};

/** Adaptateur mince au-dessus de shadcn/ui Badge (@/components/ui/badge). */
export default function AccessBadge({ access }) {
  const { label, style, variant } = ACCESS_DETAILS[access] ?? ACCESS_DETAILS.unknown;
  return (
    <Badge
      variant={variant}
      className={cn('h-auto', styles.badge, style, 'type-label-s')}
      data-access-badge="true"
    >
      {label}
    </Badge>
  );
}
