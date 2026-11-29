import fs from 'node:fs';
import { normalizeStations } from '../src/data/normalizeStations.js';
import { filterStations } from '../src/utils/filters.js';
import { fastCount, locatedCount, maxPower, totalStations } from '../src/utils/stats.js';
import { formatConnectors, formatDate, formatPower } from '../src/utils/format.js';

const source = JSON.parse(fs.readFileSync(new URL('../src/data/tunisia_ev_charging_inventory.json', import.meta.url), 'utf8'));
const stations = normalizeStations(source.stations);
let failed = 0;
const eq = (label, actual, expected) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) failed += 1;
  console.log(`${ok ? '✔' : '✘'} ${label}${ok ? '' : ` -> obtenu ${JSON.stringify(actual)}, attendu ${JSON.stringify(expected)}`}`);
};

eq('40 stations recensées', totalStations(stations), 40);
eq('10 stations localisées', locatedCount(stations), 10);
eq('carte : exactement 10 stations avec GPS', filterStations(stations, { locatedOnly: true }).length, 10);
eq('7 stations DC/mixte', fastCount(stations), 7);
eq('puissance maximale 60 kW', maxPower(stations), 60);
eq('sfax -> 6', filterStations(stations, { query: 'sfax' }).length, 6);
eq('shell -> 11', filterStations(stations, { query: 'shell' }).length, 11);
eq('gabes -> 3', filterStations(stations, { query: 'gabes' }).length, 3);
eq('sousse -> 5', filterStations(stations, { query: 'sousse' }).length, 5);
eq('tunis -> 8', filterStations(stations, { query: 'tunis' }).length, 8);
eq('DC/mixte -> 7', filterStations(stations, { type: 'DC' }).length + filterStations(stations, { type: 'MIXED' }).length, 7);
eq('DC/mixte localisées -> 3', filterStations(stations, { type: 'DC', locatedOnly: true }).length + filterStations(stations, { type: 'MIXED', locatedOnly: true }).length, 3);
eq('puissance >= 50 kW -> 5', filterStations(stations, { minPower: 50 }).length, 5);
eq('puissance >= 50 kW localisées -> 3', filterStations(stations, { minPower: 50, locatedOnly: true }).length, 3);
eq('TotalEnergies -> 13', filterStations(stations, { operator: 'TotalEnergies' }).length, 13);
eq('connecteurs inconnus', formatConnectors([]), 'Non communiqués');
eq('puissances multiples', formatPower([50, 11]), '50 kW + 11 kW');
eq('date française', formatDate('2026-11-12'), '12 novembre 2026');
eq('station sans coordonnées conservée sans emplacement', stations.filter((station) => !station.hasLocation).length, 30);
eq('gouvernorat inconnu normalisé', stations.find((station) => station.governorate === 'Non précisé')?.governorate, 'Non précisé');

if (failed) {
  console.error(`\n${failed} vérification(s) en échec`);
  process.exit(1);
}
console.log('\nToutes les vérifications sont OK');
