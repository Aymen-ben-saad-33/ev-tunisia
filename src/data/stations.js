import inventory from '../../tunisia_ev_charging_dataset/tunisia_ev_charging_inventory_updated.json';
import mapReadyGeoJson from '../../tunisia_ev_charging_dataset/tunisia_ev_charging_map_ready.geojson?raw';
import { normalizeStations } from './normalizeStations.js';

const mapReadyIds = new Set(
  JSON.parse(mapReadyGeoJson).features.map((feature) => feature.properties.station_id)
);
const stations = normalizeStations(inventory.stations, mapReadyIds);

export default stations;
