const dateFormatter = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});
const arrivalTimeFormatter = new Intl.DateTimeFormat('fr-FR', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: 'Africa/Tunis',
});
const energyFormatter = new Intl.NumberFormat('fr-TN', { maximumFractionDigits: 1 });
const currencyFormatter = new Intl.NumberFormat('fr-TN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const formatKw = (kw) => `${kw} kW`;
export const formatEnergyValue = (kWh) => energyFormatter.format(kWh);
export const formatTndValue = (tnd) => currencyFormatter.format(tnd);
export const formatPower = (powers) => (
  powers?.length ? powers.map((power) => formatKw(power)).join(' · ') : 'Non précisée'
);
export const formatConnectors = (connectors) => (
  connectors?.length ? connectors.join(' · ') : 'Non communiqués'
);
export const formatDate = (date) => (
  date ? dateFormatter.format(new Date(`${date}T00:00:00Z`)) : 'Non précisée'
);
const durationParts = (minutes) => {
  const roundedMinutes = Math.round(minutes);
  return {
    hours: Math.floor(roundedMinutes / 60),
    minutes: roundedMinutes % 60,
  };
};
export const formatDuration = (minutes) => {
  const { hours, minutes: remainder } = durationParts(minutes);
  return hours ? `${hours} h ${remainder} min` : `${remainder} min`;
};
export const formatDurationValue = (minutes) => {
  const { hours, minutes: remainder } = durationParts(minutes);
  return hours ? `${hours} h ${remainder}` : String(remainder);
};
export const formatArrivalTime = (durationMinutes, nowMs = Date.now()) => {
  if (!Number.isFinite(durationMinutes) || durationMinutes < 0) return null;
  const arrivalDate = new Date(nowMs + Math.round(durationMinutes) * 60_000);
  return arrivalTimeFormatter.format(arrivalDate);
};
export const formatDistance = (km) => (km < 10 ? `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }).format(km)} km` : `${Math.round(km)} km`);
export const plural = (count, one, many) => `${count} ${count > 1 ? many : one}`;
