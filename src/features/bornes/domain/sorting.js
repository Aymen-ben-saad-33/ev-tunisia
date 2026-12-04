export function sortByDistance(stations) {
  return [...stations].sort((a, b) => (
    (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity)
  ));
}
