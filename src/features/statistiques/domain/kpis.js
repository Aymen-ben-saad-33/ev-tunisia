export const totalStations = (stations) => stations.length;

export const locatedCount = (stations) => stations.filter((station) => station.mapReady).length;

export const countByType = (stations) => {
  const counts = stations.reduce((acc, station) => {
    const type = station.chargerType;
    acc[type] = (acc[type] || 0) + 1;
    return acc;
  }, {});
  return Object.entries(counts)
    .map(([type, count]) => ({ type, count }))
    .sort((a, b) => b.count - a.count || a.type.localeCompare(b.type));
};

export const highPowerCount = (stations, threshold = 50) =>
  stations.filter((station) => {
    const power = station.maxPowerKw;
    return power != null && power >= threshold;
  }).length;

export const lowPowerCount = (stations, threshold = 50) =>
  stations.filter((station) => {
    const power = station.maxPowerKw;
    return power != null && power < threshold;
  }).length;

export const countByGovernorate = (stations) => {
  const counts = stations.reduce((acc, station) => {
    acc[station.governorate] = (acc[station.governorate] || 0) + 1;
    return acc;
  }, {});
  return Object.entries(counts)
    .map(([governorate, count]) => ({ governorate, count }))
    .sort((a, b) => b.count - a.count || a.governorate.localeCompare(b.governorate, 'fr'));
};

export const countByOperator = (stations) => {
  const counts = stations.reduce((acc, station) => {
    acc[station.operator] = (acc[station.operator] || 0) + 1;
    return acc;
  }, {});
  return Object.entries(counts)
    .map(([operator, count]) => ({ operator, count }))
    .sort((a, b) => b.count - a.count || a.operator.localeCompare(b.operator, 'fr'));
};
