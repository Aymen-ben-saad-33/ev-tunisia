import styles from './AccessBadge.module.css';

const ACCESS_DETAILS = {
  public_operator_listed: { label: 'Public', style: styles.public },
  public: { label: 'Public', style: styles.public },
  customers_only: { label: 'Clients', style: styles.clients },
  membership_required: { label: 'Adhésion', style: styles.restricted },
  private_notice_required: { label: 'Autorisation', style: styles.restricted },
  unknown: { label: 'À confirmer', style: styles.unknown },
};

export default function AccessBadge({ access }) {
  const { label, style } = ACCESS_DETAILS[access] ?? ACCESS_DETAILS.unknown;
  return (
    <span className={`${styles.badge} ${style} type-label-s`} data-access-badge="true">
      {label}
    </span>
  );
}
