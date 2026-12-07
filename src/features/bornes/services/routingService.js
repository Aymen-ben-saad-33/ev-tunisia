import { distanceKm } from '../domain/distance.js';

// Single configurable base URL for all OSRM requests (route & table).
// Production deployments should point this to a self-hosted OSRM instance or commercial router.
export const OSRM_BASE_URL = 'https://router.project-osrm.org';

export const REQUEST_TIMEOUT_MS = 8000;
export const CACHE_TTL_MS = 5 * 60 * 1000;
export const CACHE_MAX_ENTRIES = 60;
export const MIN_REQUEST_INTERVAL_MS = 1000;
export const MIN_REROUTE_INTERVAL_MS = 15000;

export const DEFAULT_TUNIS_ORIGIN = {
  lat: 36.8065,
  lng: 10.1815,
  label: 'Tunis (centre)',
};

const responseCache = new Map();
let lastRequestAt = null;
let lastRerouteAt = null;
let clockFn = () => Date.now();
let sleepFn = (ms, signal) => new Promise((resolve, reject) => {
  if (signal?.aborted) {
    reject(signal.reason ?? new DOMException('Aborted', 'AbortError'));
    return;
  }
  const timer = setTimeout(() => {
    signal?.removeEventListener('abort', onAbort);
    resolve();
  }, ms);
  function onAbort() {
    clearTimeout(timer);
    reject(signal.reason ?? new DOMException('Aborted', 'AbortError'));
  }
  signal?.addEventListener('abort', onAbort, { once: true });
});

/** Allows deterministic unit tests with a fake clock / sleep implementation. */
export function configureRoutingRuntime({ now, sleep } = {}) {
  clockFn = typeof now === 'function' ? now : () => Date.now();
  if (typeof sleep === 'function') {
    sleepFn = sleep;
  } else if (sleep === null) {
    sleepFn = (ms, signal) => new Promise((resolve, reject) => {
      if (signal?.aborted) {
        reject(signal.reason ?? new DOMException('Aborted', 'AbortError'));
        return;
      }
      const timer = setTimeout(() => {
        signal?.removeEventListener('abort', onAbort);
        resolve();
      }, ms);
      function onAbort() {
        clearTimeout(timer);
        reject(signal.reason ?? new DOMException('Aborted', 'AbortError'));
      }
      signal?.addEventListener('abort', onAbort, { once: true });
    });
  }
}

export function resetRoutingState() {
  responseCache.clear();
  lastRequestAt = null;
  lastRerouteAt = null;
}

export function canReroute(now = clockFn()) {
  if (lastRerouteAt == null) return true;
  return (now - lastRerouteAt) >= MIN_REROUTE_INTERVAL_MS;
}

export function markReroute(now = clockFn()) {
  lastRerouteAt = now;
}

function roundCoord(value) {
  return Number(value).toFixed(4);
}

function getCached(key) {
  const entry = responseCache.get(key);
  if (!entry) return null;
  if ((clockFn() - entry.timestamp) > CACHE_TTL_MS) {
    responseCache.delete(key);
    return null;
  }
  return entry.value;
}

function setCached(key, value) {
  if (responseCache.size >= CACHE_MAX_ENTRIES && !responseCache.has(key)) {
    const oldestKey = responseCache.keys().next().value;
    if (oldestKey !== undefined) responseCache.delete(oldestKey);
  }
  responseCache.set(key, { value, timestamp: clockFn() });
}

function createRequestSignal(callerSignal, timeoutMs = REQUEST_TIMEOUT_MS) {
  const timeoutController = new AbortController();
  const timer = setTimeout(() => {
    timeoutController.abort(new DOMException('Request timeout', 'TimeoutError'));
  }, timeoutMs);

  if (!callerSignal) {
    return {
      signal: timeoutController.signal,
      cleanup: () => clearTimeout(timer),
    };
  }

  if (callerSignal.aborted) {
    clearTimeout(timer);
    timeoutController.abort(callerSignal.reason);
    return {
      signal: timeoutController.signal,
      cleanup: () => {},
    };
  }

  if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.any === 'function') {
    return {
      signal: AbortSignal.any([callerSignal, timeoutController.signal]),
      cleanup: () => clearTimeout(timer),
    };
  }

  const onCallerAbort = () => timeoutController.abort(callerSignal.reason);
  callerSignal.addEventListener('abort', onCallerAbort, { once: true });
  return {
    signal: timeoutController.signal,
    cleanup: () => {
      clearTimeout(timer);
      callerSignal.removeEventListener('abort', onCallerAbort);
    },
  };
}

async function waitForThrottle(signal) {
  const now = clockFn();
  if (lastRequestAt != null) {
    const elapsed = now - lastRequestAt;
    if (elapsed < MIN_REQUEST_INTERVAL_MS) {
      await sleepFn(MIN_REQUEST_INTERVAL_MS - elapsed, signal);
    }
  }
  lastRequestAt = clockFn();
}

export async function fetchDrivingRoute(
  origin,
  destination,
  { signal, steps = false, isReroute = false } = {}
) {
  const destKey = destination.id ?? `${roundCoord(destination.lat)},${roundCoord(destination.lng)}`;
  const cacheKey = `route:${steps ? 'steps' : 'basic'}:${roundCoord(origin.lat)},${roundCoord(origin.lng)}->${destKey}`;

  if (!isReroute) {
    const cached = getCached(cacheKey);
    if (cached) return cached;
  } else {
    markReroute();
  }

  const params = new URLSearchParams({
    overview: 'full',
    geometries: 'geojson',
  });
  if (steps) params.set('steps', 'true');

  const url = `${OSRM_BASE_URL}/route/v1/driving/${origin.lng},${origin.lat};${destination.lng},${destination.lat}?${params.toString()}`;

  const { signal: requestSignal, cleanup } = createRequestSignal(signal);
  try {
    await waitForThrottle(requestSignal);
    const response = await fetch(url, { signal: requestSignal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    const route = data?.routes?.[0];
    const coords = route?.geometry?.coordinates;
    if (!route || !Array.isArray(coords) || coords.length < 2) {
      throw new Error('Aucun itinéraire routier disponible.');
    }

    const result = {
      coordinates: coords.map(([lng, lat]) => [lat, lng]),
      distanceKm: route.distance / 1000,
      durationMinutes: route.duration / 60,
      fallback: false,
      ...(steps ? { steps: route.legs?.[0]?.steps ?? [] } : {}),
    };

    setCached(cacheKey, result);
    return result;
  } catch (error) {
    if (signal?.aborted) throw error;
    if (error?.name === 'AbortError' && !requestSignal.aborted) throw error;
    return {
      coordinates: [
        [origin.lat, origin.lng],
        [destination.lat, destination.lng],
      ],
      distanceKm: distanceKm(origin, destination),
      durationMinutes: null,
      fallback: true,
      ...(steps ? { steps: [] } : {}),
    };
  } finally {
    cleanup();
  }
}

/**
 * Fetches road duration (minutes) and distance (km) from one origin to multiple candidate stations
 * using ONE OSRM table request. Unreachable (null) entries are preserved as `null` so each station
 * falls back individually in `recommendStations`.
 */
export async function fetchRoadMatrix(origin, stations, { signal } = {}) {
  if (!origin || !Array.isArray(stations) || stations.length === 0) {
    return {};
  }

  const destIds = stations.map((s) => s.id ?? `${roundCoord(s.lat)},${roundCoord(s.lng)}`).join(',');
  const cacheKey = `table:${roundCoord(origin.lat)},${roundCoord(origin.lng)}->${destIds}`;

  const cached = getCached(cacheKey);
  if (cached) return cached;

  const coordParts = [
    `${origin.lng},${origin.lat}`,
    ...stations.map((s) => `${s.lng},${s.lat}`),
  ];
  const destinationsParam = stations.map((_, index) => index + 1).join(';');
  const url = `${OSRM_BASE_URL}/table/v1/driving/${coordParts.join(';')}?sources=0&destinations=${destinationsParam}&annotations=duration,distance`;

  const { signal: requestSignal, cleanup } = createRequestSignal(signal);
  try {
    await waitForThrottle(requestSignal);
    const response = await fetch(url, { signal: requestSignal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    const durations = data?.durations?.[0];
    const distances = data?.distances?.[0];
    if (!Array.isArray(durations) || !Array.isArray(distances)) {
      throw new Error('Matrice OSRM invalide.');
    }

    const matrix = {};
    stations.forEach((station, index) => {
      const durSec = durations[index];
      const distM = distances[index];
      if (Number.isFinite(durSec) && Number.isFinite(distM)) {
        matrix[station.id] = {
          durationMin: durSec / 60,
          distanceKm: distM / 1000,
        };
      } else {
        matrix[station.id] = null;
      }
    });

    setCached(cacheKey, matrix);
    return matrix;
  } catch (error) {
    if (signal?.aborted) throw error;
    return {};
  } finally {
    cleanup();
  }
}
