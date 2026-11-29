import fs from 'node:fs';
import { normalizeStations } from '../src/data/normalizeStations.js';
import { filterStations } from '../src/utils/filters.js';
import { fastCount, locatedCount, maxPower, totalStations } from '../src/utils/stats.js';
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
const geoJsonIds = [...mapReadyIds].sort();
const mapCoordinatesMatch = map.features.every((feature) => {
  const station = source.stations.find((item) => item.station_id === feature.properties.station_id);
  return station
    && station.latitude === feature.geometry.coordinates[1]
    && station.longitude === feature.geometry.coordinates[0];
});

eq('métadonnées : 66 fiches', source.metadata.record_count, 66);
eq('66 fiches recensées', totalStations(stations), 66);
eq('31 fiches incluses dans le GeoJSON', locatedCount(stations), 31);
eq('carte : exactement 31 fiches cartographiables', filterStations(stations, { locatedOnly: true }).length, 31);
eq('GeoJSON : 31 identifiants uniques', mapReadyIds.size, 31);
eq('GeoJSON et champ map_ready concordent', geoJsonIds, sourceMapReadyIds);
eq('coordonnées GeoJSON identiques à l’inventaire', mapCoordinatesMatch, true);
eq('normalisation autonome du champ map_ready', normalizedFromInventoryFlag.filter((station) => station.mapReady).length, 31);
eq('35 fiches sans coordonnées GPS', stations.filter((station) => !station.hasLocation).length, 35);
eq('13 fiches DC/mixte', fastCount(stations), 13);
eq('puissance maximale 150 kW', maxPower(stations), 150);
eq('sfax -> 13', filterStations(stations, { query: 'sfax' }).length, 13);
eq('shell -> 12', filterStations(stations, { query: 'shell' }).length, 12);
eq('gabes -> 3', filterStations(stations, { query: 'gabes' }).length, 3);
eq('sousse -> 7', filterStations(stations, { query: 'sousse' }).length, 7);
eq('tunis -> 16', filterStations(stations, { query: 'tunis' }).length, 16);
eq('DC/mixte -> 13', filterStations(stations, { type: 'DC' }).length + filterStations(stations, { type: 'MIXED' }).length, 13);
eq('DC/mixte cartographiées -> 11', filterStations(stations, { type: 'DC', locatedOnly: true }).length + filterStations(stations, { type: 'MIXED', locatedOnly: true }).length, 11);
eq('puissance >= 50 kW -> 9', filterStations(stations, { minPower: 50 }).length, 9);
eq('puissance >= 50 kW cartographiées -> 8', filterStations(stations, { minPower: 50, locatedOnly: true }).length, 8);
eq('TotalEnergies -> 14', filterStations(stations, { operator: 'TotalEnergies' }).length, 14);
eq('connecteurs inconnus', formatConnectors([]), 'Non communiqués');
eq('puissances multiples', formatPower([50, 11]), '50 kW + 11 kW');
eq('date française', formatDate('2026-11-29'), '29 novembre 2026');
eq('accès adhérent explicite', formatAccess('membership_required'), 'Adhérents uniquement');
eq('accès non précisé explicite', formatAccess('unknown'), 'À confirmer');
eq('gouvernorat manquant normalisé', stations.find((station) => station.id === 'TN-064')?.governorate, 'Non précisé');

if (failed) {
  console.error(`\n${failed} vérification(s) en échec`);
  process.exit(1);
}
console.log('\nToutes les vérifications sont OK');
