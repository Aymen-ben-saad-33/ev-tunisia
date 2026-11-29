const dateFormatter = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

export const formatKw = (kw) => `${kw} kW`;
export const formatPower = (powers) => (
  powers?.length ? powers.map((power) => formatKw(power)).join(' + ') : 'Non précisée'
);
export const formatConnectors = (connectors) => (
  connectors?.length ? connectors.join(' · ') : 'Non communiqués'
);
export const formatAccess = (access) => ({
  public_operator_listed: 'Public (réseau opérateur)',
  public: 'Public',
  customers_only: 'Clients uniquement',
  membership_required: 'Adhérents uniquement',
  private_notice_required: 'Accès sur autorisation',
  unknown: 'À confirmer',
}[access] ?? 'À confirmer');
export const formatDate = (date) => (
  date ? dateFormatter.format(new Date(`${date}T00:00:00Z`)) : 'Non précisée'
);
export const formatPercent = (value) => `${value} %`;
export const formatDistance = (km) => (km < 10 ? `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }).format(km)} km` : `${Math.round(km)} km`);
export const plural = (count, one, many) => `${count} ${count > 1 ? many : one}`;
