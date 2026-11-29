import fs from 'node:fs';
import { normalizeStations } from '../src/data/normalizeStations.js';
import { filterStations } from '../src/utils/filters.js';
import { fastCount, locatedCount, maxPower, totalStations } from '../src/utils/stats.js';
import { calculateChargeEstimate } from '../src/utils/charging.js';
import { formatAccess, formatConnectors, formatDate, formatPower } from '../src/utils/format.js';

const source = JSON.parse(fs.readFileSync(new URL('../tunisia_ev_charging_dataset/tunisia_ev_charging_inventory_updated.json', import.meta.url), 'utf8'));
const map = JSON.parse(fs.readFileSync(new URL('../tunisia_ev_charging_dataset/tunisia_ev_charging_map_ready.geojson', import.meta.url), 'utf8'));
const mapReadyIds = new Set(map.features.map((feature) => feature.properties.station_id));
const stations = normalizeStations(source.stations, mapReadyIds);
const normalizedFromInventoryFlag = normalizeStations(source.stations);
let failed = 0;
const eq = (label, actual, expected) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) failed += 1;
  console.log(`${ok ? '✔' : '✘'} ${label}${ok ? '' : ` -> obtenu ${JSON.stringify(actual)}, attendu ${JSON.stringify(expected)}`}`);
};

const sourceMapReadyIds = source.stations
  .filter((station) => station.map_ready)
  .map((station) => station.station_id)
  .sort();
const inventoryIds = source.stations.map((station) => station.station_id).sort();
const geoJsonIds = [...mapReadyIds].sort();
const mapCoordinatesMatch = map.features.every((feature) => {
  const station = source.stations.find((item) => item.station_id === feature.properties.station_id);
  return station
    && station.latitude === feature.geometry.coordinates[1]
    && station.longitude === feature.geometry.coordinates[0];
});

eq('métadonnées : 31 fiches', source.metadata.record_count, 31);
eq('métadonnées : 31 fiches avec coordonnées', source.metadata.records_with_coordinates, 31);
eq('métadonnées : aucune fiche sans coordonnées', source.metadata.records_without_coordinates, 0);
eq('31 fiches recensées', totalStations(stations), 31);
eq('31 fiches incluses dans le GeoJSON', locatedCount(stations), 31);
eq('toutes les fiches ont une position GPS', stations.every((station) => station.hasLocation), true);
eq('GeoJSON : 31 identifiants uniques', mapReadyIds.size, 31);
eq('GeoJSON et champ map_ready concordent', geoJsonIds, sourceMapReadyIds);
eq('inventaire et GeoJSON contiennent les mêmes identifiants', inventoryIds, geoJsonIds);
eq('coordonnées GeoJSON identiques à l’inventaire', mapCoordinatesMatch, true);
eq('normalisation autonome du champ map_ready', normalizedFromInventoryFlag.filter((station) => station.mapReady).length, 31);
eq('aucune fiche sans coordonnées GPS', stations.filter((station) => !station.hasLocation).length, 0);
eq('11 fiches DC/mixte', fastCount(stations), 11);
eq('puissance maximale 150 kW', maxPower(stations), 150);
eq('puissance >= 100 kW -> 1', filterStations(stations, { minPower: 100 }).length, 1);
eq('sfax -> 5', filterStations(stations, { query: 'sfax' }).length, 5);
eq('shell -> 3', filterStations(stations, { query: 'shell' }).length, 3);
eq('gabes -> 1', filterStations(stations, { query: 'gabes' }).length, 1);
eq('sousse -> 4', filterStations(stations, { query: 'sousse' }).length, 4);
eq('tunis -> 8', filterStations(stations, { query: 'tunis' }).length, 8);
eq('DC/mixte -> 11', filterStations(stations, { type: 'DC' }).length + filterStations(stations, { type: 'MIXED' }).length, 11);
eq('puissance >= 50 kW -> 8', filterStations(stations, { minPower: 50 }).length, 8);
eq('TotalEnergies -> 12', filterStations(stations, { operator: 'TotalEnergies' }).length, 12);
eq('connecteurs inconnus', formatConnectors([]), 'Non communiqués');
eq('puissances distinctes', formatPower([50, 11]), '50 kW · 11 kW');
const estimate = calculateChargeEstimate({
  batteryCapacityKWh: 60,
  currentSocPercent: 20,
  targetSocPercent: 80,
  powerKw: 50,
  rateTndPerKWh: 0.6,
});
eq('énergie de recharge estimée', estimate.energyKWh, 36);
eq('coût indicatif arrondi', Number(estimate.costTnd.toFixed(2)), 21.6);
eq('durée de recharge estimée', Number(estimate.timeMinutes.toFixed(1)), 43.2);
eq('durée indisponible sans puissance publiée', calculateChargeEstimate({
  batteryCapacityKWh: 60,
  currentSocPercent: 20,
  targetSocPercent: 80,
  powerKw: null,
  rateTndPerKWh: 0.6,
}).timeMinutes, null);
let invalidChargeRangeRejected = false;
try {
  calculateChargeEstimate({
    batteryCapacityKWh: 60,
    currentSocPercent: 80,
    targetSocPercent: 80,
    powerKw: 50,
    rateTndPerKWh: 0.6,
  });
} catch (error) {
  invalidChargeRangeRejected = error instanceof RangeError;
}
eq('rejet d’une cible de charge non supérieure', invalidChargeRangeRejected, true);
eq('date française', formatDate('2026-11-29'), '29 novembre 2026');
eq('accès adhérent explicite', formatAccess('membership_required'), 'Adhérents uniquement');
eq('accès non précisé explicite', formatAccess('unknown'), 'À confirmer');

if (failed) {
  console.error(`\n${failed} vérification(s) en échec`);
  process.exit(1);
}
console.log('\nToutes les vérifications sont OK');
