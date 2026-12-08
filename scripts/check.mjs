import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calculateChargeEstimate, getChargeEstimateError, shouldShowChargeCurveWarning } from '../src/features/bornes/domain/charging.js';
import { distanceKm } from '../src/features/bornes/domain/distance.js';
import { countActiveFilters, filterStations } from '../src/features/bornes/domain/filters.js';
import { normalizeStations } from '../src/features/bornes/domain/normalizeStations.js';
import { sortByDistance } from '../src/features/bornes/domain/sorting.js';
import { DEFAULT_TUNIS_ORIGIN, OSRM_BASE_URL, canReroute, configureRoutingRuntime, fetchDrivingRoute, fetchRoadMatrix, markReroute, resetRoutingState } from '../src/features/bornes/services/routingService.js';
import {
  buildRouteSteps,
  computeBearingDeg,
  computeNavigationProgress,
  formatManeuver,
  formatStepDistance,
  hasArrivedAtDestination,
  haversineMeters,
  isPositionOffRoute,
  projectPointOnPolyline,
} from '../src/features/bornes/domain/navigation.js';
import {
  CAMERA_MIN_UPDATE_INTERVAL_MS,
  computeDrivingPadding,
  computeDrivingZoom,
  normalizeBearing,
  routeToGeoJSON,
  shortestAngleDelta,
  shouldApplyCameraUpdate,
  smoothBearing,
} from '../src/features/navigation/domain/camera.js';
import { getMapStyleUrl, isWebGLSupported } from '../src/features/navigation/services/mapStyleService.js';
import {
  COMPATIBILITY_STATUS,
  LEGACY_AMBIGUOUS_GBT,
  VEHICLE_CONNECTORS,
  VEHICLE_CONNECTOR_GROUPS,
  VEHICLE_STORAGE_KEY,
  clearVehicleProfile,
  getStationCompatibility,
  loadVehicleProfile,
  normalizeConnectorId,
  partitionStationsByCompatibility,
  saveVehicleProfile,
  validateVehicleInput,
} from '../src/features/bornes/domain/vehicle.js';
import { FALLBACK_ROAD_FACTOR, MAX_CANDIDATES, RECOMMEND_MODES, recommendStations, selectRecommendationCandidates } from '../src/features/bornes/domain/recommend.js';
import {
  countByType,
  highPowerCount,
  locatedCount,
  lowPowerCount,
  totalStations,
} from '../src/features/statistiques/domain/kpis.js';
import {
  getPossibleDuplicateDisclosure,
  uniqueSiteCountNote,
} from '../src/features/statistiques/domain/inventoryDisclosure.js';
import {
  formatArrivalTime,
  formatConnectors,
  formatDate,
  formatDistance,
  formatDuration,
  formatDurationValue,
  formatEnergyValue,
  formatKw,
  formatPower,
  formatTndValue,
} from '../src/shared/utils/format.js';

const inventoryUrl = new URL('../tunisia_ev_charging_dataset/tunisia_ev_charging_inventory_updated.json', import.meta.url);
const mapReadyUrl = new URL('../tunisia_ev_charging_dataset/tunisia_ev_charging_map_ready.geojson', import.meta.url);
const inventory = JSON.parse(readFileSync(inventoryUrl, 'utf8'));
const mapReadyGeoJson = JSON.parse(readFileSync(mapReadyUrl, 'utf8'));
assert.equal(mapReadyGeoJson.type, 'FeatureCollection');
assert.ok(Array.isArray(mapReadyGeoJson.features));
const mapReadyIds = mapReadyGeoJson.features.map((feature) => feature.properties.station_id);
const stations = normalizeStations(inventory.stations, new Set(mapReadyIds));

assert.equal(inventory.stations.length, inventory.metadata.record_count);
assert.equal(inventory.metadata.records_with_coordinates, inventory.stations.length);
assert.equal(mapReadyIds.length, inventory.stations.length);
assert.equal(new Set(mapReadyIds).size, mapReadyIds.length);
assert.deepEqual([...mapReadyIds].sort(), inventory.stations.map((station) => station.station_id).sort());
assert.equal(totalStations(stations), 31);
assert.equal(new Set(stations.map((station) => station.id)).size, stations.length);
const stationIds = new Set(stations.map((station) => station.id));
const validAccess = new Set([
  'public',
  'public_operator_listed',
  'customers_only',
  'membership_required',
  'private_notice_required',
]);
const validAvailability = new Set(['operational', 'out_of_service', 'unknown']);
assert.ok(stations.every((station) => (
  station.id
  && station.name
  && ['AC', 'DC', 'MIXED'].includes(station.chargerType)
  && Number.isFinite(station.lat) && station.lat >= -90 && station.lat <= 90
  && Number.isFinite(station.lng) && station.lng >= -180 && station.lng <= 180
  && validAccess.has(station.access)
  && validAvailability.has(station.availability)
  && Array.isArray(station.powerKw)
  && station.powerKw.every((power) => Number.isFinite(power) && power > 0)
  && Array.isArray(station.connectors)
  && station.connectors.every((connector) => typeof connector === 'string' && connector.length > 0)
  && station.source.name
  && new URL(station.source.url).protocol === 'https:'
)));
assert.equal(locatedCount(stations), inventory.metadata.records_with_coordinates);
assert.ok(mapReadyGeoJson.features.every((feature) => {
  const coordinates = feature.geometry?.coordinates;
  if (feature.geometry?.type !== 'Point' || !Array.isArray(coordinates) || coordinates.length !== 2) return false;
  const [lng, lat] = coordinates;
  const station = stations.find((entry) => entry.id === feature.properties.station_id);
  return stationIds.has(feature.properties.station_id)
    && Number.isFinite(lng) && Number.isFinite(lat)
    && station
    && Math.abs(station.lng - lng) < 1e-6
    && Math.abs(station.lat - lat) < 1e-6
    && station.mapReady;
}));
assert.deepEqual(
  Object.fromEntries(countByType(stations).map(({ type, count }) => [type, count])),
  { AC: 20, DC: 10, MIXED: 1 }
);
assert.equal(highPowerCount(stations, 50), 8);
assert.equal(lowPowerCount(stations, 50), 21);
assert.equal(filterStations(stations, { type: 'AC' }).length, 20);
assert.equal(filterStations(stations, { type: 'DC' }).length, 10);
assert.equal(filterStations(stations, { access: 'public' }).length, 21);
assert.equal(filterStations(stations, { access: 'clients' }).length, 5);
assert.equal(filterStations(stations, { access: 'restricted' }).length, 5);
assert.deepEqual(
  stations.filter((station) => station.maxPowerKw == null).map((station) => station.id).sort(),
  ['TN-045', 'TN-052']
);
assert.equal(totalStations(stations) - highPowerCount(stations, 50) - lowPowerCount(stations, 50), 2);
assert.equal(filterStations(stations, { minPower: 50 }).length, 8);
assert.equal(filterStations(stations, { query: 'Grombalia' }).length, 2);

const duplicates = getPossibleDuplicateDisclosure(stations);
assert.equal(duplicates.count, 4);
assert.equal(
  duplicates.text,
  '4 correspondances possibles sont signalées dans les détails et restent à confirmer.'
);
assert.equal(
  uniqueSiteCountNote,
  'Les totaux décrivent les stations recensées, pas un nombre vérifié de sites uniques.'
);
assert.deepEqual(
  stations.filter((station) => station.possibleDuplicateOf != null).map((station) => station.id).sort(),
  ['TN-042', 'TN-043', 'TN-044', 'TN-047']
);

const thresholdStations = [
  { id: 'below', maxPowerKw: 49.9 },
  { id: 'at-threshold', maxPowerKw: 50 },
  { id: 'unknown', maxPowerKw: null },
];
assert.equal(highPowerCount(thresholdStations, 50), 1);
assert.equal(lowPowerCount(thresholdStations, 50), 1);
assert.equal(countActiveFilters({
  type: 'DC',
  minPower: 50,
  operator: 'TotalEnergies',
  governorate: 'Tunis',
  access: 'public',
}), 5);

const validEstimateInputs = {
  batteryCapacityKWh: 60,
  currentSocPercent: 20,
  targetSocPercent: 80,
  powerKw: 50,
  rateTndPerKWh: 0.6,
};
assert.equal(getChargeEstimateError(validEstimateInputs), null);
const estimate = calculateChargeEstimate(validEstimateInputs);
assert.ok(Math.abs(estimate.energyKWh - 36) < 1e-10);
assert.ok(Math.abs(estimate.costTnd - 21.6) < 1e-10);
assert.ok(Math.abs(estimate.timeMinutes - 43.2) < 1e-10);
assert.equal(calculateChargeEstimate({ ...validEstimateInputs, powerKw: null }).timeMinutes, null);
assert.equal(
  calculateChargeEstimate({ ...validEstimateInputs, currentSocPercent: 0, rateTndPerKWh: 0 }).costTnd,
  0
);
assert.equal(
  getChargeEstimateError({ ...validEstimateInputs, batteryCapacityKWh: 200 }),
  null
);

const invalidEstimateInputs = [
  { batteryCapacityKWh: null },
  { batteryCapacityKWh: 0 },
  { batteryCapacityKWh: -1 },
  { batteryCapacityKWh: 201 },
  { currentSocPercent: -1 },
  { currentSocPercent: 101 },
  { targetSocPercent: 20 },
  { targetSocPercent: 19 },
  { targetSocPercent: 101 },
  { rateTndPerKWh: -0.01 },
  { powerKw: 0 },
  { powerKw: -1 },
  { powerKw: Number.POSITIVE_INFINITY },
];
for (const invalidFields of invalidEstimateInputs) {
  const inputs = { ...validEstimateInputs, ...invalidFields };
  assert.ok(getChargeEstimateError(inputs), `Expected invalid calculator inputs: ${JSON.stringify(invalidFields)}`);
  assert.throws(() => calculateChargeEstimate(inputs), RangeError);
}
assert.equal(shouldShowChargeCurveWarning({ currentSocPercent: 20, targetSocPercent: 80 }), false);
assert.equal(shouldShowChargeCurveWarning({ currentSocPercent: 20, targetSocPercent: 81 }), true);
assert.equal(shouldShowChargeCurveWarning({ currentSocPercent: 90, targetSocPercent: 85 }), false);
assert.equal(shouldShowChargeCurveWarning({ currentSocPercent: 20, targetSocPercent: 101 }), false);

const previousFetch = globalThis.fetch;
try {
  globalThis.fetch = async () => { throw new Error('Network unavailable'); };
  const fallbackRoute = await fetchDrivingRoute(DEFAULT_TUNIS_ORIGIN, { lat: 37.2603063, lng: 9.8301351 });
  assert.equal(fallbackRoute.fallback, true);
  assert.equal(fallbackRoute.coordinates.length, 2);
  assert.ok(fallbackRoute.distanceKm > 50 && fallbackRoute.distanceKm < 80);
  assert.equal(fallbackRoute.durationMinutes, null);
} finally {
  if (previousFetch === undefined) delete globalThis.fetch;
  else globalThis.fetch = previousFetch;
}

assert.equal(formatEnergyValue(36), '36');
assert.equal(formatEnergyValue(36.56), '36,6');
assert.equal(formatTndValue(21.6), '21,60');
assert.equal(formatKw(50), '50 kW');
assert.equal(formatPower([50, 11]), '50 kW · 11 kW');
assert.equal(formatConnectors(['CCS2', 'Type 2']), 'CCS2 · Type 2');
assert.equal(formatDuration(98), '1 h 38 min');
assert.equal(formatDurationValue(98), '1 h 38');
assert.equal(formatDuration(43), '43 min');
assert.equal(formatDistance(9.86), '9,9 km');
assert.equal(formatDate('2026-11-29'), '29 novembre 2026');

assert.equal(distanceKm({ lat: 36.8, lng: 10.1 }, { lat: 36.8, lng: 10.1 }), 0);
const withDistance = [
  { id: 'a', distanceKm: 5 },
  { id: 'b', distanceKm: null },
  { id: 'c', distanceKm: 1 },
  { id: 'd', distanceKm: 3 },
];
assert.deepEqual(sortByDistance(withDistance).map((station) => station.id), ['c', 'd', 'a', 'b']);
assert.deepEqual(withDistance.map((station) => station.id), ['a', 'b', 'c', 'd']);

// ---- Phase 1 : Recommendation engine & routingService offline tests ----
// 1. Default candidates are public only (21 stations); TN-048 (Clients) excluded by default, included with includeRestricted
const tn048 = stations.find((s) => s.id === 'TN-048');
assert.ok(tn048 && tn048.access === 'customers_only');
const nearTn048Origin = { lat: tn048.lat, lng: tn048.lng };
const publicPool = stations.filter((s) => s.mapReady && (s.access === 'public' || s.access === 'public_operator_listed'));
assert.equal(publicPool.length, 21);

const recPublicOnly = recommendStations({ origin: nearTn048Origin, stations });
assert.equal(recPublicOnly.reason, null);
assert.ok(recPublicOnly.items.length > 0 && recPublicOnly.items.length <= MAX_CANDIDATES);
assert.ok(recPublicOnly.items.every((item) => item.access === 'public' || item.access === 'public_operator_listed'));
assert.ok(!recPublicOnly.items.some((item) => item.id === 'TN-048'));

const recWithRestricted = recommendStations({
  origin: nearTn048Origin,
  stations,
  includeRestricted: true,
});
assert.ok(recWithRestricted.items.some((item) => item.id === 'TN-048'));

// 2. Connector filter keeps unknown-connector stations with connectorUnknown: true
const tn022 = stations.find((s) => s.id === 'TN-022');
assert.ok(tn022 && tn022.connectors.length === 0);
const recCcsNearTn022 = recommendStations({
  origin: { lat: tn022.lat, lng: tn022.lng },
  stations,
  connector: 'CCS2',
});
const tn022Pick = recCcsNearTn022.items.find((item) => item.id === 'TN-022');
assert.ok(tn022Pick, 'Unknown-connector station TN-022 must be kept when filtering by CCS2');
assert.equal(tn022Pick.connectorUnknown, true);
assert.ok(tn022Pick.reasons.includes('Connecteur à vérifier'));
assert.ok(recCcsNearTn022.items.every((item) => item.connectorUnknown || item.station.connectors.includes('CCS2')));

// 3. "Recharge rapide" returns only maxPowerKw >= 50; empty case returns reason: 'no_fast_station'
const recFast = recommendStations({
  origin: DEFAULT_TUNIS_ORIGIN,
  stations,
  mode: RECOMMEND_MODES.FAST,
});
assert.equal(recFast.reason, null);
assert.ok(recFast.items.length > 0 && recFast.items.length <= MAX_CANDIDATES);
assert.ok(recFast.items.every((item) => item.station.maxPowerKw >= 50));

const slowOnlyStations = stations.filter((s) => s.maxPowerKw != null && s.maxPowerKw < 50);
const recFastEmpty = recommendStations({
  origin: DEFAULT_TUNIS_ORIGIN,
  stations: slowOnlyStations,
  mode: RECOMMEND_MODES.FAST,
});
assert.deepEqual(recFastEmpty, { items: [], reason: 'no_fast_station' });

// 4. "+5 min" power preference, confidence tie-break, and deterministic ordering in "Recommandée"
const syntheticStations = [
  {
    id: 'S-SLOW-NEAR', name: 'Slow Near', mapReady: true, lat: 36.81, lng: 10.18,
    access: 'public', powerKw: [22], maxPowerKw: 22, connectors: ['Type 2'],
    confidence: 'medium_for_pin_medium_for_specs',
  },
  {
    id: 'S-FAST-WITHIN5', name: 'Fast Within 5', mapReady: true, lat: 36.82, lng: 10.18,
    access: 'public', powerKw: [50], maxPowerKw: 50, connectors: ['CCS2'],
    confidence: 'medium_for_pin_medium_for_specs',
  },
  {
    id: 'S-FAST-BEYOND5', name: 'Fast Beyond 5', mapReady: true, lat: 36.83, lng: 10.18,
    access: 'public', powerKw: [150], maxPowerKw: 150, connectors: ['CCS2'],
    confidence: 'high_for_pin_medium_for_technical_specs',
  },
  {
    id: 'S-FAST-HIGHCONF', name: 'Fast High Conf', mapReady: true, lat: 36.825, lng: 10.18,
    access: 'public', powerKw: [50], maxPowerKw: 50, connectors: ['CCS2'],
    confidence: 'high_for_pin_medium_for_technical_specs',
  },
];
const syntheticMatrix = {
  'S-SLOW-NEAR': { durationMin: 10, distanceKm: 6 },
  'S-FAST-WITHIN5': { durationMin: 14, distanceKm: 9 },   // +4 min (within +5) & 50 kW
  'S-FAST-HIGHCONF': { durationMin: 15, distanceKm: 10 }, // +5 min (within +5), 50 kW, higher confidence!
  'S-FAST-BEYOND5': { durationMin: 16, distanceKm: 12 },  // +6 min (beyond +5)
};
const recOrder1 = recommendStations({
  origin: DEFAULT_TUNIS_ORIGIN,
  stations: syntheticStations,
  roadMatrix: syntheticMatrix,
});
const recOrder2 = recommendStations({
  origin: DEFAULT_TUNIS_ORIGIN,
  stations: [...syntheticStations].reverse(),
  roadMatrix: syntheticMatrix,
});
assert.deepEqual(
  recOrder1.items.map((item) => item.id),
  ['S-FAST-HIGHCONF', 'S-FAST-WITHIN5', 'S-SLOW-NEAR', 'S-FAST-BEYOND5']
);
assert.deepEqual(
  recOrder1.items.map((item) => item.id),
  recOrder2.items.map((item) => item.id),
  'Recommendation order must be deterministic regardless of input array order'
);
assert.deepEqual(recOrder1.items.map((item) => item.rank), [1, 2, 3, 4]);

// 5. Fallback sets isEstimate: true with 1.3x factor; unreachable (null) entry falls back per station
const partialMatrix = {
  'S-SLOW-NEAR': { durationMin: 10, distanceKm: 6 },
  'S-FAST-WITHIN5': null, // unreachable in OSRM table -> per-station fallback
};
const recPartial = recommendStations({
  origin: DEFAULT_TUNIS_ORIGIN,
  stations: syntheticStations.slice(0, 2),
  roadMatrix: partialMatrix,
});
const nearItem = recPartial.items.find((i) => i.id === 'S-SLOW-NEAR');
const nullItem = recPartial.items.find((i) => i.id === 'S-FAST-WITHIN5');
assert.equal(nearItem.isEstimate, false);
assert.equal(nearItem.durationMin, 10);
assert.equal(nullItem.isEstimate, true);
const expectedFallbackDist = distanceKm(DEFAULT_TUNIS_ORIGIN, syntheticStations[1]) * FALLBACK_ROAD_FACTOR;
assert.ok(Math.abs(nullItem.distanceKm - expectedFallbackDist) < 1e-10);
assert.equal(nullItem.durationMin, Math.round(expectedFallbackDist));

// 6. Coordinate order (OSRM lng,lat -> GeoJSON [lng,lat] -> Leaflet [lat,lng]), cache hit, and throttle spacing
let fakeNow = 100000;
const sleepCalls = [];
configureRoutingRuntime({
  now: () => fakeNow,
  sleep: async (ms) => {
    sleepCalls.push(ms);
    fakeNow += ms;
  },
});
resetRoutingState();

const requestedUrls = [];
const prevFetch2 = globalThis.fetch;
try {
  globalThis.fetch = async (url) => {
    requestedUrls.push(String(url));
    if (String(url).includes('/table/v1/driving/')) {
      return {
        ok: true,
        async json() {
          return {
            durations: [[600, null]],
            distances: [[8400, null]],
          };
        },
      };
    }
    return {
      ok: true,
      async json() {
        return {
          routes: [{
            distance: 8400,
            duration: 600,
            geometry: {
              type: 'LineString',
              coordinates: [
                [10.1815, 36.8065],
                [10.2658, 36.8492],
              ],
            },
          }],
        };
      },
    };
  };

  const samplePair = stations.slice(0, 2);
  const matrix1 = await fetchRoadMatrix(DEFAULT_TUNIS_ORIGIN, samplePair);
  assert.equal(requestedUrls.length, 1);
  assert.ok(requestedUrls[0].startsWith(`${OSRM_BASE_URL}/table/v1/driving/`));
  assert.ok(
    requestedUrls[0].includes(`${DEFAULT_TUNIS_ORIGIN.lng},${DEFAULT_TUNIS_ORIGIN.lat};${samplePair[0].lng},${samplePair[0].lat};${samplePair[1].lng},${samplePair[1].lat}`),
    'OSRM table URL must encode coordinates as lng,lat'
  );
  assert.deepEqual(matrix1[samplePair[0].id], { durationMin: 10, distanceKm: 8.4 });
  assert.equal(matrix1[samplePair[1].id], null);

  // Cache hit avoids a second network request
  const matrix2 = await fetchRoadMatrix(DEFAULT_TUNIS_ORIGIN, samplePair);
  assert.equal(requestedUrls.length, 1, 'Cached table request must not call fetch again');
  assert.deepEqual(matrix2, matrix1);

  // Route request immediately after (0ms elapsed) triggers >= 1s global throttle
  const routeRes = await fetchDrivingRoute(DEFAULT_TUNIS_ORIGIN, samplePair[0]);
  assert.equal(requestedUrls.length, 2);
  assert.equal(sleepCalls.length, 1);
  assert.equal(sleepCalls[0], 1000, 'Global 1s throttle must wait 1000ms between OSRM requests');
  assert.ok(
    requestedUrls[1].includes(`${DEFAULT_TUNIS_ORIGIN.lng},${DEFAULT_TUNIS_ORIGIN.lat};${samplePair[0].lng},${samplePair[0].lat}`),
    'OSRM route URL must encode coordinates as lng,lat'
  );
  assert.deepEqual(
    routeRes.coordinates,
    [[36.8065, 10.1815], [36.8492, 10.2658]],
    'GeoJSON [lng, lat] must convert to Leaflet [lat, lng]'
  );

  // Route cache hit avoids a third request
  const routeCached = await fetchDrivingRoute(DEFAULT_TUNIS_ORIGIN, samplePair[0]);
  assert.equal(requestedUrls.length, 2, 'Cached route request must not call fetch again');
  assert.deepEqual(routeCached, routeRes);

  // Reroute 15s throttle helper
  assert.equal(canReroute(), true);
  markReroute();
  assert.equal(canReroute(), false);
  fakeNow += 14999;
  assert.equal(canReroute(), false);
  fakeNow += 1;
  assert.equal(canReroute(), true);
} finally {
  if (prevFetch2 === undefined) delete globalThis.fetch;
  else globalThis.fetch = prevFetch2;
  configureRoutingRuntime({ now: null, sleep: null });
  resetRoutingState();
}

// ---- Phase 2 : Trip Preview arrival time formatting (Africa/Tunis) ----
// 2026-06-15T12:00:00Z = 13:00 Tunis, +45 min = 13:45
assert.equal(formatArrivalTime(45, Date.parse('2026-06-15T12:00:00Z')), '13:45');
assert.equal(formatArrivalTime(0, Date.parse('2026-06-15T23:05:00Z')), '00:05');
assert.equal(formatArrivalTime(null), null);
assert.equal(formatArrivalTime(-5), null);

// ---- Phase 3 : In-app Driving Mode navigation domain tests ----
assert.ok(Math.abs(haversineMeters({ lat: 36.8, lng: 10.18 }, { lat: 36.8, lng: 10.18 })) < 1e-6);
const bearingNorth = computeBearingDeg({ lat: 36.8, lng: 10.18 }, { lat: 36.81, lng: 10.18 });
assert.ok(bearingNorth != null && (bearingNorth < 1 || bearingNorth > 359));
const bearingEast = computeBearingDeg({ lat: 36.8, lng: 10.18 }, { lat: 36.8, lng: 10.19 });
assert.ok(bearingEast != null && Math.abs(bearingEast - 90) < 1);

assert.equal(formatStepDistance(14), '10 m');
assert.equal(formatStepDistance(260), '250 m');
assert.equal(formatStepDistance(1450), '1,5 km');

assert.equal(formatManeuver(null), null);
assert.equal(formatManeuver({ maneuver: { type: 'turn', modifier: 'right' }, name: 'Avenue Habib Bourguiba', distance: 250, duration: 20 }).instruction, 'Tournez à droite');
assert.equal(formatManeuver({ maneuver: { type: 'turn', modifier: 'left' }, name: '', distance: 120, duration: 10 }).instruction, 'Tournez à gauche');
assert.equal(formatManeuver({ maneuver: { type: 'roundabout', exit: 2 }, name: 'N1', distance: 80, duration: 8 }).instruction, 'Au rond-point, prenez la 2e sortie');
assert.equal(formatManeuver({ maneuver: { type: 'roundabout', exit: 1 }, name: 'N1', distance: 80, duration: 8 }).instruction, 'Au rond-point, prenez la 1re sortie');
assert.equal(formatManeuver({ maneuver: { type: 'off ramp', modifier: 'slight right' }, name: 'A1', distance: 150, duration: 12 }).instruction, 'Prenez la sortie à droite');
assert.equal(formatManeuver({ maneuver: { type: 'arrive' }, name: '', distance: 0, duration: 0 }).instruction, 'Vous êtes arrivé à destination');

// Polyline projection & live step advancement
const mockRoute = {
  coordinates: [
    [36.8000, 10.1800],
    [36.8050, 10.1800],
    [36.8100, 10.1800],
  ],
  distanceKm: 1.112,
  durationMinutes: 4,
  fallback: false,
  steps: [
    { maneuver: { type: 'depart', modifier: 'straight', location: [10.18, 36.8] }, name: 'Rue A', distance: 556, duration: 120 },
    { maneuver: { type: 'turn', modifier: 'right', location: [10.18, 36.805] }, name: 'Avenue B', distance: 556, duration: 120 },
    { maneuver: { type: 'arrive', location: [10.18, 36.81] }, name: '', distance: 0, duration: 0 },
  ],
};
const builtSteps = buildRouteSteps(mockRoute);
assert.equal(builtSteps.length, 3);
assert.deepEqual(buildRouteSteps({ ...mockRoute, fallback: true }), []);

const projMid = projectPointOnPolyline({ lat: 36.8025, lng: 10.1800 }, mockRoute.coordinates);
assert.ok(projMid.distanceFromRouteMeters < 1);
assert.ok(projMid.traveledMeters > 250 && projMid.traveledMeters < 300);

const prog1 = computeNavigationProgress({ position: { lat: 36.8025, lng: 10.1800 }, route: mockRoute, steps: builtSteps });
assert.equal(prog1.activeStep.instruction, 'Tournez à droite');
assert.equal(prog1.activeStep.roadName, 'Avenue B');
assert.ok(prog1.distanceToNextManeuverMeters > 250 && prog1.distanceToNextManeuverMeters < 300);
assert.ok(prog1.remainingMinutes > 2.8 && prog1.remainingMinutes < 3.2);

const prog2 = computeNavigationProgress({ position: { lat: 36.8075, lng: 10.1800 }, route: mockRoute, steps: builtSteps });
assert.equal(prog2.activeStep.instruction, 'Vous êtes arrivé à destination');
assert.ok(prog2.remainingKm < prog1.remainingKm);
assert.ok(prog2.remainingMinutes < prog1.remainingMinutes);

const fallbackProg = computeNavigationProgress({
  position: { lat: 36.8025, lng: 10.1800 },
  route: { ...mockRoute, fallback: true, durationMinutes: null, steps: [] },
});
assert.equal(fallbackProg.activeStep, null);
assert.equal(fallbackProg.remainingMinutes, null);

// ---- Phase 4 : Off-route & destination arrival detection tests ----
assert.equal(isPositionOffRoute({ distanceFromRouteMeters: 30, accuracy: 10 }), false);
assert.equal(isPositionOffRoute({ distanceFromRouteMeters: 75, accuracy: 15 }), true);
assert.equal(isPositionOffRoute({ distanceFromRouteMeters: 75, accuracy: 90 }), false, 'Accuracy larger than deviation must not false-trigger');
assert.equal(isPositionOffRoute({ distanceFromRouteMeters: 200, accuracy: 140 }), false, 'Coarse >100m GPS must not trigger off-route');

const destPt = { lat: 36.7333, lng: 10.2244 };
assert.equal(hasArrivedAtDestination({ position: { lat: 36.7333, lng: 10.2244, accuracy: 12 }, destination: destPt }).arrived, true);
assert.equal(hasArrivedAtDestination({ position: { lat: 36.7333, lng: 10.2244, accuracy: 12, seeded: true }, destination: destPt }).arrived, false, 'Seeded preview coordinates must never trigger arrival');
assert.equal(hasArrivedAtDestination({ position: { lat: 36.7333, lng: 10.2244, accuracy: 120 }, destination: destPt }).arrived, false, 'Inaccurate >75m GPS fix must not trigger arrival');
assert.equal(hasArrivedAtDestination({ position: { lat: 36.7345, lng: 10.2244, accuracy: 10 }, destination: destPt }).arrived, false);

// ---- Phase 3 (3D Driving View) : Camera math & fallback safety tests ----
assert.equal(normalizeBearing(-30), 330);
assert.equal(normalizeBearing(375), 15);
assert.equal(shortestAngleDelta(355, 5), 10);
assert.equal(shortestAngleDelta(5, 355), -10);

// Heading smoothing holds steady when GPS heading is unavailable or jittery at low speed
assert.equal(smoothBearing({ currentBearing: 142, targetBearing: null }), 142);
assert.equal(smoothBearing({ currentBearing: 142, targetBearing: 146, speedMps: 0.5, accuracyMeters: 12 }), 142);
const blended = smoothBearing({ currentBearing: 355, targetBearing: 15, speedMps: 15, accuracyMeters: 10 });
assert.ok(blended > 0 && blended < 15, `Expected shortest-path wrap blend in (0, 15), got ${blended}`);

// Speed & accuracy adaptive zoom
assert.equal(computeDrivingZoom({ speedMps: 5, accuracyMeters: 10 }), 17.2);
assert.equal(computeDrivingZoom({ speedMps: 15, accuracyMeters: 10 }), 16.4);
assert.equal(computeDrivingZoom({ speedMps: 30, accuracyMeters: 10 }), 15.6);
assert.equal(computeDrivingZoom({ speedMps: 5, accuracyMeters: 90 }), 15.8);

// Padding safely clamps on compact screens
const tinyPad = computeDrivingPadding({ viewportHeight: 400, topPanelHeight: 160, bottomPanelHeight: 220 });
assert.ok(tinyPad.top + tinyPad.bottom <= Math.floor(400 * 0.82));
const phonePad = computeDrivingPadding({ viewportHeight: 844, topPanelHeight: 72, bottomPanelHeight: 130 });
assert.ok(phonePad.top > phonePad.bottom, 'Driving padding should push focal center to bottom-center');

// Camera update throttle & deadband
assert.equal(shouldApplyCameraUpdate({
  prevCenter: { lat: 36.8, lng: 10.18 },
  nextCenter: { lat: 36.80001, lng: 10.18 },
  prevBearing: 160,
  nextBearing: 161,
  prevZoom: 16.5,
  nextZoom: 16.5,
  elapsedMs: 100,
}), false);
assert.equal(shouldApplyCameraUpdate({
  prevCenter: { lat: 36.8, lng: 10.18 },
  nextCenter: { lat: 36.8005, lng: 10.18 },
  prevBearing: 160,
  nextBearing: 160,
  prevZoom: 16.5,
  nextZoom: 16.5,
  elapsedMs: CAMERA_MIN_UPDATE_INTERVAL_MS,
}), true);

// Route GeoJSON coordinate order ([lat, lng] -> [lng, lat]) & style URLs + safe WebGL probe in Node
const geo = routeToGeoJSON({ coordinates: [[36.8, 10.18], [36.73, 10.22]], fallback: false });
assert.deepEqual(geo.geometry.coordinates, [[10.18, 36.8], [10.22, 36.73]]);
assert.ok(getMapStyleUrl('light').endsWith('/liberty'));
assert.ok(getMapStyleUrl('dark').endsWith('/dark'));
assert.equal(isWebGLSupported(), false, 'Node environment without DOM/WebGL must safely report false');

// ---- Vehicle profile, versioned storage & connector compatibility tests ----
const invalidVehicle = validateVehicleInput({ brand: '', model: '', connectors: [], year: '1999', maxAcKw: '99' });
assert.equal(invalidVehicle.valid, false);
assert.ok(invalidVehicle.errors.brand && invalidVehicle.errors.model && invalidVehicle.errors.connectors);
assert.ok(invalidVehicle.errors.year && invalidVehicle.errors.maxAcKw);

const mockStoreMap = new Map();
const mockStorage = {
  getItem: (k) => (mockStoreMap.has(k) ? mockStoreMap.get(k) : null),
  setItem: (k, v) => mockStoreMap.set(k, String(v)),
  removeItem: (k) => mockStoreMap.delete(k),
};
const savedRes = saveVehicleProfile({
  brand: 'BYD',
  model: 'Atto 3',
  year: '2024',
  connectors: ['Type 2', 'CCS2'],
  maxAcKw: '11',
  maxDcKw: '88',
}, mockStorage);
assert.equal(savedRes.valid, true);
assert.ok(mockStoreMap.has(VEHICLE_STORAGE_KEY));
const reloadedVehicle = loadVehicleProfile(mockStorage);
assert.deepEqual(reloadedVehicle, {
  version: 1,
  brand: 'BYD',
  model: 'Atto 3',
  year: 2024,
  connectors: ['Type 2', 'CCS2'],
  maxAcKw: 11,
  maxDcKw: 88,
});

// Corrupted / outdated storage is ignored safely
mockStorage.setItem(VEHICLE_STORAGE_KEY, '{invalid-json');
assert.equal(loadVehicleProfile(mockStorage), null);
mockStorage.setItem(VEHICLE_STORAGE_KEY, JSON.stringify({ version: 0, brand: 'Old', model: 'Car', connectors: ['Type 2'] }));
assert.equal(loadVehicleProfile(mockStorage), null);
clearVehicleProfile(mockStorage);
assert.equal(loadVehicleProfile(mockStorage), null);

// Compatibility matching on real 31-station dataset
const ccsOnlyVehicle = { version: 1, brand: 'Test', model: 'EV', connectors: ['CCS2'] };
const unknownStation = stations.find((s) => s.connectors.length === 0);
const ccsStation = stations.find((s) => s.connectors.includes('CCS2'));
const type2OnlyStation = stations.find((s) => s.connectors.length > 0 && !s.connectors.includes('CCS2'));
assert.ok(unknownStation && ccsStation && type2OnlyStation);

assert.equal(getStationCompatibility(ccsStation, null), null);
assert.equal(getStationCompatibility(unknownStation, ccsOnlyVehicle).status, COMPATIBILITY_STATUS.UNKNOWN);
assert.equal(getStationCompatibility(ccsStation, ccsOnlyVehicle).status, COMPATIBILITY_STATUS.COMPATIBLE);
assert.equal(getStationCompatibility(type2OnlyStation, ccsOnlyVehicle).status, COMPATIBILITY_STATUS.INCOMPATIBLE);

const compatibleFiltered = filterStations(stations, { compatibleOnly: true, vehicle: ccsOnlyVehicle });
assert.ok(compatibleFiltered.length > 0);
assert.ok(compatibleFiltered.every((s) => s.connectors.includes('CCS2')));
assert.ok(!compatibleFiltered.some((s) => s.id === unknownStation.id), 'Unknown connector stations must never pass compatibleOnly filter');
assert.equal(countActiveFilters({ type: 'all', minPower: 0, operator: 'all', governorate: 'all', access: 'all', compatibleOnly: true }), 1);

// Categorized connector groups (AC vs DC) & strict GB/T AC / GB/T DC separation
assert.deepEqual(
  VEHICLE_CONNECTOR_GROUPS.map((g) => ({ id: g.id, ids: g.connectors.map((c) => c.id) })),
  [
    { id: 'AC', ids: ['Type 2', 'Type 1', 'GB/T AC'] },
    { id: 'DC', ids: ['CCS2', 'CHAdeMO', 'GB/T DC'] },
  ]
);
assert.equal(VEHICLE_CONNECTORS.length, 6);
assert.equal(normalizeConnectorId('gb/t ac'), 'GB/T AC');
assert.equal(normalizeConnectorId('GB/T DC'), 'GB/T DC');
assert.equal(normalizeConnectorId('GB/T'), LEGACY_AMBIGUOUS_GBT);

const gbtAcVehicle = { version: 1, brand: 'BYD', model: 'Seagull', connectors: ['GB/T AC'] };
const gbtDcVehicle = { version: 1, brand: 'BYD', model: 'Seagull', connectors: ['GB/T DC'] };
const gbtAcStation = { id: 'S-GBT-AC', connectors: ['GB/T AC'] };
const gbtDcStation = { id: 'S-GBT-DC', connectors: ['GB/T DC'] };
assert.equal(getStationCompatibility(gbtAcStation, gbtAcVehicle).status, COMPATIBILITY_STATUS.COMPATIBLE);
assert.equal(getStationCompatibility(gbtDcStation, gbtAcVehicle).status, COMPATIBILITY_STATUS.INCOMPATIBLE, 'GB/T AC must never match GB/T DC');
assert.equal(getStationCompatibility(gbtAcStation, gbtDcVehicle).status, COMPATIBILITY_STATUS.INCOMPATIBLE, 'GB/T DC must never match GB/T AC');
assert.equal(getStationCompatibility(gbtDcStation, gbtDcVehicle).status, COMPATIBILITY_STATUS.COMPATIBLE);

// Safe legacy GB/T storage migration (never silently expanded into both AC & DC)
mockStorage.setItem(VEHICLE_STORAGE_KEY, JSON.stringify({
  version: 1,
  brand: 'BYD',
  model: 'Dolphin',
  year: 2024,
  connectors: ['GB/T'],
  maxAcKw: 7,
  maxDcKw: 60,
}));
const legacyOnlyGbt = loadVehicleProfile(mockStorage);
assert.ok(legacyOnlyGbt, 'Legacy GB/T profile must stay readable');
assert.equal(legacyOnlyGbt.brand, 'BYD');
assert.equal(legacyOnlyGbt.model, 'Dolphin');
assert.deepEqual(legacyOnlyGbt.connectors, []);
assert.equal(legacyOnlyGbt.legacyAmbiguousGbt, true);
assert.equal(getStationCompatibility(gbtAcStation, legacyOnlyGbt).status, COMPATIBILITY_STATUS.UNKNOWN);
assert.equal(getStationCompatibility(gbtDcStation, legacyOnlyGbt).status, COMPATIBILITY_STATUS.UNKNOWN);

mockStorage.setItem(VEHICLE_STORAGE_KEY, JSON.stringify({
  version: 1,
  brand: 'BYD',
  model: 'Dolphin',
  year: 2024,
  connectors: ['Type 2', 'GB/T'],
  maxAcKw: 7,
  maxDcKw: 60,
}));
const legacyMixedGbt = loadVehicleProfile(mockStorage);
assert.deepEqual(legacyMixedGbt.connectors, ['Type 2']);
assert.equal(legacyMixedGbt.legacyAmbiguousGbt, true);
assert.equal(getStationCompatibility(type2OnlyStation, legacyMixedGbt).status, COMPATIBILITY_STATUS.COMPATIBLE);
assert.equal(getStationCompatibility(gbtDcStation, legacyMixedGbt).status, COMPATIBILITY_STATUS.INCOMPATIBLE);

// Explicit save clears legacyAmbiguousGbt flag
const upgradedGbt = saveVehicleProfile({
  brand: 'BYD',
  model: 'Dolphin',
  year: '2024',
  connectors: ['GB/T AC', 'GB/T DC'],
  maxAcKw: '7',
  maxDcKw: '60',
}, mockStorage);
assert.equal(upgradedGbt.valid, true);
const reloadedUpgraded = loadVehicleProfile(mockStorage);
assert.deepEqual(reloadedUpgraded.connectors, ['GB/T AC', 'GB/T DC']);
assert.equal(reloadedUpgraded.legacyAmbiguousGbt, undefined);
clearVehicleProfile(mockStorage);

// Pure 3-bucket compatibility partitioning on real 31-station dataset
const ccsPartition = partitionStationsByCompatibility(stations, ccsOnlyVehicle);
assert.equal(
  ccsPartition.compatible.length + ccsPartition.unknown.length + ccsPartition.incompatible.length,
  stations.length,
  'Every station must belong to exactly one compatibility bucket'
);
assert.equal(ccsPartition.unknown.length, 2, 'Dataset has 2 stations with missing connectors -> unknown');
assert.ok(ccsPartition.compatible.every((s) => s.connectors.includes('CCS2')));
assert.ok(ccsPartition.incompatible.every((s) => s.connectors.length > 0 && !s.connectors.includes('CCS2')));

// Type 1 / GB/T DC vehicle -> 0 confirmed compatible, 2 unknown, 29 incompatible
const gbtPartition = partitionStationsByCompatibility(stations, gbtDcVehicle);
assert.equal(gbtPartition.compatible.length, 0);
assert.equal(gbtPartition.unknown.length, 2);
assert.equal(gbtPartition.incompatible.length, 29);

// Combined AC/DC/Mixte + compatibility filter
const dcOnlyBase = filterStations(stations, { type: 'DC' });
const dcCcsPartition = partitionStationsByCompatibility(dcOnlyBase, ccsOnlyVehicle);
assert.ok(dcCcsPartition.compatible.length > 0);
assert.ok(dcCcsPartition.compatible.every((s) => s.chargerType === 'DC' && s.connectors.includes('CCS2')));

console.log('✅ check.mjs — inventaire, GeoJSON, calculs, validation, formatage, recommandations, routage, navigation, caméra 3D et profil véhicule vérifiés');
