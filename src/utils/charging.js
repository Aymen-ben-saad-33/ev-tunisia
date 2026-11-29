export function calculateChargeEstimate({
  batteryCapacityKWh,
  currentSocPercent,
  targetSocPercent,
  powerKw,
  rateTndPerKWh,
}) {
  if (!Number.isFinite(batteryCapacityKWh) || batteryCapacityKWh <= 0) {
    throw new RangeError('La capacité de batterie doit être supérieure à zéro.');
  }
  if (!Number.isFinite(currentSocPercent) || currentSocPercent < 0 || currentSocPercent > 100) {
    throw new RangeError('La charge actuelle doit être comprise entre 0 et 100 %.');
  }
  if (!Number.isFinite(targetSocPercent) || targetSocPercent <= currentSocPercent || targetSocPercent > 100) {
    throw new RangeError('La charge cible doit dépasser la charge actuelle sans dépasser 100 %.');
  }
  if (!Number.isFinite(rateTndPerKWh) || rateTndPerKWh < 0) {
    throw new RangeError('Le tarif doit être un nombre positif ou nul.');
  }
  if (powerKw != null && (!Number.isFinite(powerKw) || powerKw <= 0)) {
    throw new RangeError('La puissance choisie doit être supérieure à zéro.');
  }

  const energyKWh = batteryCapacityKWh * ((targetSocPercent - currentSocPercent) / 100);

  return {
    energyKWh,
    costTnd: energyKWh * rateTndPerKWh,
    timeMinutes: powerKw == null ? null : (energyKWh / powerKw) * 60,
  };
}
