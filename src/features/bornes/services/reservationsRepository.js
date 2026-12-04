export function reservationStorageKey(stationId) {
  return `ev-tunisia:virtual-reservation:${stationId}`;
}

export function getSavedEstimation(stationId) {
  const key = reservationStorageKey(stationId);
  const stored = window.localStorage.getItem(key);
  if (!stored) return null;

  let estimate;
  try {
    estimate = JSON.parse(stored);
  } catch (error) {
    if (error instanceof SyntaxError) return null;
    throw error;
  }

  return estimate?.stationId === stationId
    && Number.isFinite(estimate.batteryCapacityKWh)
    && Number.isFinite(estimate.currentSocPercent)
    && Number.isFinite(estimate.targetSocPercent)
    && Number.isFinite(estimate.rateTndPerKWh)
    ? estimate
    : null;
}

export function saveEstimation(stationId, estimate) {
  const key = reservationStorageKey(stationId);
  window.localStorage.setItem(key, JSON.stringify({
    ...estimate,
    stationId,
    savedAt: new Date().toISOString(),
  }));
}
