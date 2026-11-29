// Indicateurs de l'inventaire : calculés avec reduce() / filter() / map().

export const totalStations = (stations) => stations.length;

/** filter() : fiches incluses dans le GeoJSON prêt pour la carte. */
export const locatedCount = (stations) => stations.filter((station) => station.mapReady).length;

/** filter() : bornes à courant continu, seules ou mixtes. */
export const fastCount = (stations) =>
  stations.filter((station) => station.chargerType === 'DC' || station.chargerType === 'MIXED').length;

/** reduce() : plus grande puissance par borne. */
export const maxPower = (stations) =>
  stations.reduce((max, station) => (
    station.maxPowerKw == null ? max : max == null ? station.maxPowerKw : Math.max(max, station.maxPowerKw)
  ), null);

/** reduce() -> { gouvernorat: nombre } puis .map() et .sort(). */
export const countByGovernorate = (stations) => {
  const counts = stations.reduce((acc, station) => {
    acc[station.governorate] = (acc[station.governorate] || 0) + 1;
    return acc;
  }, {});
  return Object.entries(counts)
    .map(([governorate, count]) => ({ governorate, count }))
    .sort((a, b) => b.count - a.count || a.governorate.localeCompare(b.governorate, 'fr'));
};

/** reduce() -> { type: nombre } puis .map() et .sort(). */
export const countByType = (stations) => {
  const counts = stations.reduce((acc, station) => {
    acc[station.chargerType] = (acc[station.chargerType] || 0) + 1;
    return acc;
  }, {});
  return Object.entries(counts)
    .map(([type, count]) => ({ type, count }))
    .sort((a, b) => b.count - a.count || a.type.localeCompare(b.type));
};

/** reduce() -> { opérateur: nombre } puis .map() et .sort() décroissant. */
export const countByOperator = (stations) => {
  const counts = stations.reduce((acc, station) => {
    acc[station.operator] = (acc[station.operator] || 0) + 1;
    return acc;
  }, {});
  return Object.entries(counts)
    .map(([operator, count]) => ({ operator, count }))
    .sort((a, b) => b.count - a.count || a.operator.localeCompare(b.operator, 'fr'));
};

export const coveragePercent = (stations) =>
  stations.length ? Math.round((locatedCount(stations) / stations.length) * 100) : 0;

/** reduce() : valeur maximale d'une série (pour la largeur des barres). */
export const maxValue = (values) => values.reduce((max, value) => (value > max ? value : max), 0);
