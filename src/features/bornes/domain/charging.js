export function getChargeEstimateError({
  batteryCapacityKWh,
  currentSocPercent,
  targetSocPercent,
  powerKw,
  rateTndPerKWh,
}) {
  if (!Number.isFinite(batteryCapacityKWh) || batteryCapacityKWh <= 0) {
    return 'La capacité de batterie doit être supérieure à zéro.';
  }
  if (batteryCapacityKWh > 200) {
    return 'La capacité de batterie ne peut pas dépasser 200 kWh.';
  }
  if (!Number.isFinite(currentSocPercent) || currentSocPercent < 0 || currentSocPercent > 100) {
    return 'La charge actuelle doit être comprise entre 0 et 100 %.';
  }
  if (!Number.isFinite(targetSocPercent) || targetSocPercent <= currentSocPercent || targetSocPercent > 100) {
    return 'La charge cible doit dépasser la charge actuelle sans dépasser 100 %.';
  }
  if (!Number.isFinite(rateTndPerKWh) || rateTndPerKWh < 0) {
    return 'Le tarif doit être un nombre positif ou nul.';
  }
  if (powerKw != null && (!Number.isFinite(powerKw) || powerKw <= 0)) {
    return 'La puissance choisie doit être supérieure à zéro.';
  }
  return null;
}

export function shouldShowChargeCurveWarning({ currentSocPercent, targetSocPercent }) {
  return Number.isFinite(targetSocPercent)
    && targetSocPercent > 80
    && targetSocPercent <= 100
    && Number.isFinite(currentSocPercent)
    && targetSocPercent > currentSocPercent;
}

export function calculateChargeEstimate({
  batteryCapacityKWh,
  currentSocPercent,
  targetSocPercent,
  powerKw,
  rateTndPerKWh,
} = {}) {
  const validationError = getChargeEstimateError({
    batteryCapacityKWh,
    currentSocPercent,
    targetSocPercent,
    powerKw,
    rateTndPerKWh,
  });
  if (validationError) {
    throw new RangeError(validationError);
  }

  const energyKWh = batteryCapacityKWh * ((targetSocPercent - currentSocPercent) / 100);

  return {
    energyKWh,
    costTnd: energyKWh * rateTndPerKWh,
    timeMinutes: powerKw == null ? null : (energyKWh / powerKw) * 60,
  };
}
