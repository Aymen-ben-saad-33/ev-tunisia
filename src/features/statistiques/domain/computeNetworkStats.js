import {
  countByGovernorate,
  countByOperator,
  countByType,
  getPossibleDuplicateDisclosure,
  highPowerCount,
  lowPowerCount,
  totalStations,
} from '../index.js';

export const ACCESS_LABELS = {
  public: 'Accès public',
  clients: 'Réservées aux clients',
  restricted: 'Adhésion ou autorisation',
  unknown: 'Accès non précisé',
};

export const AVAILABILITY_LABELS = {
  operational: 'En service',
  out_of_service: 'Hors service',
  unknown: 'Statut à confirmer',
};

export const CHARGER_TYPE_LABELS = {
  AC: 'AC (courant alternatif)',
  DC: 'DC (courant continu)',
  MIXED: 'Mixte (AC & DC)',
};

const statsCache = new WeakMap();

/**
 * Calcule une seule fois toutes les statistiques dérivées de l'inventaire normalisé.
 * Mis en cache par référence de tableau pour éviter tout recalcul lors des retours sur /statistiques.
 */
export function computeNetworkStats(stations) {
  if (Array.isArray(stations) && statsCache.has(stations)) {
    return statsCache.get(stations);
  }

  const list = Array.isArray(stations) ? stations : [];
  const total = totalStations(list);
  const fast = highPowerCount(list, 50);
  const standard = lowPowerCount(list, 50);
  const powerUnknown = Math.max(0, total - fast - standard);
  const duplicateDisclosure = getPossibleDuplicateDisclosure(list);

  const governorateRows = countByGovernorate(list);
  const governorateCount = governorateRows.filter(({ governorate }) => governorate !== 'Non précisé').length;
  const topGovernorates = governorateRows.slice(0, 5);

  const typeRows = countByType(list).map(({ type, count }) => ({
    type,
    label: CHARGER_TYPE_LABELS[type] ?? type,
    count,
    fill: `var(--color-${type})`,
  }));
  const acCount = typeRows.find(({ type }) => type === 'AC')?.count ?? 0;
  const dcCount = typeRows.find(({ type }) => type === 'DC')?.count ?? 0;
  const mixedCount = typeRows.find(({ type }) => type === 'MIXED')?.count ?? 0;

  const operatorRows = countByOperator(list);
  const topOperators = operatorRows.slice(0, 5).map(({ operator, count }) => ({
    operator: operator === 'Non precise (OCM)' ? 'Opérateur non précisé' : operator,
    count,
  }));
  const operatorCount = operatorRows.filter(({ operator }) => operator !== 'Non precise (OCM)').length;

  const connectorCounts = {};
  const accessCounts = {};
  const availabilityCounts = { operational: 0, out_of_service: 0, unknown: 0 };
  for (let i = 0; i < list.length; i += 1) {
    const station = list[i];
    if (Array.isArray(station.connectors)) {
      for (let j = 0; j < station.connectors.length; j += 1) {
        const connector = station.connectors[j];
        connectorCounts[connector] = (connectorCounts[connector] ?? 0) + 1;
      }
    }
    const access = station.access ?? 'unknown';
    accessCounts[access] = (accessCounts[access] ?? 0) + 1;
    const avail = station.availability in availabilityCounts ? station.availability : 'unknown';
    availabilityCounts[avail] += 1;
  }

  const connectors = Object.entries(connectorCounts).sort(
    (a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'fr')
  );

  const publicAccess = (accessCounts.public ?? 0) + (accessCounts.public_operator_listed ?? 0);
  const clientAccess = accessCounts.customers_only ?? 0;
  const typeRestricted = (accessCounts.membership_required ?? 0) + (accessCounts.private_notice_required ?? 0);
  const accessBreakdown = [
    { key: 'public', label: ACCESS_LABELS.public, value: publicAccess, fill: 'var(--color-public)' },
    { key: 'clients', label: ACCESS_LABELS.clients, value: clientAccess, fill: 'var(--color-clients)' },
    { key: 'restricted', label: ACCESS_LABELS.restricted, value: typeRestricted, fill: 'var(--color-restricted)' },
    {
      key: 'unknown',
      label: ACCESS_LABELS.unknown,
      value: Math.max(0, total - publicAccess - clientAccess - typeRestricted),
      fill: 'var(--color-unknown)',
    },
  ].filter(({ value }) => value > 0);

  const operationalCount = availabilityCounts.operational;
  const outOfServiceCount = availabilityCounts.out_of_service;
  const unknownAvailabilityCount = availabilityCounts.unknown;
  const availabilityBreakdown = [
    { key: 'operational', label: AVAILABILITY_LABELS.operational, value: operationalCount, fill: 'var(--color-operational)' },
    { key: 'out_of_service', label: AVAILABILITY_LABELS.out_of_service, value: outOfServiceCount, fill: 'var(--color-out_of_service)' },
    { key: 'unknown', label: AVAILABILITY_LABELS.unknown, value: unknownAvailabilityCount, fill: 'var(--color-unknown)' },
  ].filter(({ value }) => value > 0);

  const powerBreakdown = [
    { key: 'fast', shortLabel: '≥ 50 kW', label: 'Rapide ≥ 50 kW', count: fast, fill: 'var(--color-fast)' },
    { key: 'standard', shortLabel: '< 50 kW', label: 'Standard < 50 kW', count: standard, fill: 'var(--color-standard)' },
    ...(powerUnknown > 0
      ? [{ key: 'unknown', shortLabel: 'Non précisée', label: 'Puissance non précisée', count: powerUnknown, fill: 'var(--color-unknown)' }]
      : []),
  ];

  const result = {
    total,
    fast,
    standard,
    powerUnknown,
    duplicateDisclosure,
    governorateCount,
    topGovernorates,
    typeRows,
    acCount,
    dcCount,
    mixedCount,
    topOperators,
    operatorCount,
    connectors,
    publicAccess,
    clientAccess,
    typeRestricted,
    accessBreakdown,
    operationalCount,
    outOfServiceCount,
    unknownAvailabilityCount,
    availabilityBreakdown,
    powerBreakdown,
  };

  if (Array.isArray(stations)) {
    statsCache.set(stations, result);
  }
  return result;
}
