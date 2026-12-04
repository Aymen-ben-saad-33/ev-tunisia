import { distanceKm } from '../domain/distance.js';

const OSRM_DRIVING_URL = 'https://router.project-osrm.org/route/v1/driving';

export const DEFAULT_TUNIS_ORIGIN = {
  lat: 36.8065,
  lng: 10.1815,
  label: 'Tunis (centre)',
};

export async function fetchDrivingRoute(origin, destination, { signal } = {}) {
  const url = `${OSRM_DRIVING_URL}/${origin.lng},${origin.lat};${destination.lng},${destination.lat}?overview=full&geometries=geojson`;
  try {
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    const route = data?.routes?.[0];
    const coords = route?.geometry?.coordinates;
    if (!route || !Array.isArray(coords) || coords.length < 2) {
      throw new Error('Aucun itinéraire routier disponible.');
    }
    return {
      coordinates: coords.map(([lng, lat]) => [lat, lng]),
      distanceKm: route.distance / 1000,
      durationMinutes: route.duration / 60,
      fallback: false,
    };
  } catch (error) {
    if (error?.name === 'AbortError') throw error;
    return {
      coordinates: [
        [origin.lat, origin.lng],
        [destination.lat, destination.lng],
      ],
      distanceKm: distanceKm(origin, destination),
      durationMinutes: null,
      fallback: true,
    };
  }
}
