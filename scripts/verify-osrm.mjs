import { readFileSync } from 'node:fs';
import { normalizeStations } from '../src/features/bornes/domain/normalizeStations.js';
import { recommendStations, selectRecommendationCandidates } from '../src/features/bornes/domain/recommend.js';
import {
  DEFAULT_TUNIS_ORIGIN,
  OSRM_BASE_URL,
  fetchDrivingRoute,
  fetchRoadMatrix,
  resetRoutingState,
} from '../src/features/bornes/services/routingService.js';

const inventoryUrl = new URL('../tunisia_ev_charging_dataset/tunisia_ev_charging_inventory_updated.json', import.meta.url);
const mapReadyUrl = new URL('../tunisia_ev_charging_dataset/tunisia_ev_charging_map_ready.geojson', import.meta.url);
const inventory = JSON.parse(readFileSync(inventoryUrl, 'utf8'));
const mapReadyGeoJson = JSON.parse(readFileSync(mapReadyUrl, 'utf8'));
const mapReadyIds = new Set(mapReadyGeoJson.features.map((f) => f.properties.station_id));
const stations = normalizeStations(inventory.stations, mapReadyIds);

async function main() {
  resetRoutingState();
  const origin = DEFAULT_TUNIS_ORIGIN;
  const { candidates } = selectRecommendationCandidates({
    origin,
    stations,
    mode: 'recommended',
    includeRestricted: false,
  });

  console.log(`OSRM base URL: ${OSRM_BASE_URL}`);
  console.log(`Origin: ${origin.label} (${origin.lat}, ${origin.lng})`);
  console.log(`6 nearest public candidates: ${candidates.map((s) => s.id).join(', ')}`);

  // 1. Live OSRM table request
  const t0 = performance.now();
  const matrix = await fetchRoadMatrix(origin, candidates);
  const tableMs = Math.round(performance.now() - t0);
  const reachedCount = Object.values(matrix).filter((v) => v != null).length;
  console.log(`\n[1] OSRM table request: ${tableMs} ms (reached ${reachedCount}/${candidates.length})`);

  const ranked = recommendStations({
    origin,
    stations,
    mode: 'recommended',
    includeRestricted: false,
    roadMatrix: matrix,
  });
  for (const item of ranked.items) {
    console.log(
      `  #${item.rank} ${item.id} (${item.station.name}): ${item.durationMin} min, ${item.distanceKm.toFixed(1)} km, ${item.powerText}, estimate=${item.isEstimate} | [${item.reasons.join(' · ')}]`
    );
  }

  // 2. Live OSRM route request with steps=true to #1
  const top = ranked.items[0]?.station;
  if (!top) {
    console.log('\nNo top station to route to.');
    return;
  }

  const t1 = performance.now();
  const route = await fetchDrivingRoute(origin, top, { steps: true });
  const routeMs = Math.round(performance.now() - t1);

  console.log(`\n[2] OSRM route (steps=true) to ${top.id} (${top.name}): ${routeMs} ms (includes 1s global throttle wait if <1s since table)`);
  console.log(`  fallback: ${route.fallback}`);
  console.log(`  distanceKm: ${route.distanceKm?.toFixed(2)}, durationMinutes: ${route.durationMinutes?.toFixed(1)}, geometry points: ${route.coordinates.length}`);

  const steps = route.steps ?? [];
  const maneuverPairs = [...new Set(steps.map((s) => `${s.maneuver?.type ?? 'unknown'}${s.maneuver?.modifier ? `:${s.maneuver.modifier}` : ''}`))];
  console.log(`  steps count: ${steps.length}`);
  console.log(`  maneuver type[:modifier] values seen: ${maneuverPairs.join(', ') || '(none)'}`);
  if (steps.length > 0) {
    console.log('  sample steps:');
    for (const step of steps.slice(0, 6)) {
      console.log(`    - type=${step.maneuver?.type}, modifier=${step.maneuver?.modifier ?? 'none'}, exit=${step.maneuver?.exit ?? 'none'}, name="${step.name || ''}", dist=${Math.round(step.distance)}m`);
    }
  }
}

main().catch((err) => {
  console.error('verify-osrm failed:', err);
  process.exit(1);
});
