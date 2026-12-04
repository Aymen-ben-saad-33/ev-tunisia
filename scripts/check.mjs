import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calculateChargeEstimate, getChargeEstimateError, shouldShowChargeCurveWarning } from '../src/features/bornes/domain/charging.js';
import { distanceKm } from '../src/features/bornes/domain/distance.js';
import { countActiveFilters, filterStations } from '../src/features/bornes/domain/filters.js';
import { normalizeStations } from '../src/features/bornes/domain/normalizeStations.js';
import { sortByDistance } from '../src/features/bornes/domain/sorting.js';
import {
  getSavedEstimation,
  reservationStorageKey,
  saveEstimation,
} from '../src/features/bornes/services/reservationsRepository.js';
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
assert.ok(stations.every((station) => (
  station.id
  && station.name
  && ['AC', 'DC', 'MIXED'].includes(station.chargerType)
  && Number.isFinite(station.lat) && station.lat >= -90 && station.lat <= 90
  && Number.isFinite(station.lng) && station.lng >= -180 && station.lng <= 180
  && validAccess.has(station.access)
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

const previousWindow = globalThis.window;
const storedValues = new Map();
try {
  globalThis.window = {
    localStorage: {
      getItem: (key) => storedValues.get(key) ?? null,
      setItem: (key, value) => storedValues.set(key, value),
    },
  };
  const savedInput = {
    batteryCapacityKWh: 60,
    currentSocPercent: 20,
    targetSocPercent: 80,
    rateTndPerKWh: 0.6,
  };
  saveEstimation('TN-001', savedInput);
  assert.deepEqual(
    Object.fromEntries(Object.entries(getSavedEstimation('TN-001')).filter(([key]) => key !== 'savedAt')),
    { ...savedInput, stationId: 'TN-001' }
  );
  storedValues.set(reservationStorageKey('TN-001'), '{invalid');
  assert.equal(getSavedEstimation('TN-001'), null);
  storedValues.set(reservationStorageKey('TN-001'), JSON.stringify({ ...savedInput, stationId: 'TN-002' }));
  assert.equal(getSavedEstimation('TN-001'), null);

  const storageError = new Error('Storage unavailable');
  globalThis.window.localStorage.getItem = () => { throw storageError; };
  assert.throws(() => getSavedEstimation('TN-001'), (error) => error === storageError);
  globalThis.window.localStorage.setItem = () => { throw storageError; };
  assert.throws(() => saveEstimation('TN-001', savedInput), (error) => error === storageError);
} finally {
  if (previousWindow === undefined) delete globalThis.window;
  else globalThis.window = previousWindow;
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

console.log('✅ check.mjs — inventaire, GeoJSON, calculs, validation et formatage vérifiés');
