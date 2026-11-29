import inventory from './tunisia_ev_charging_inventory.json';
import { normalizeStations } from './normalizeStations.js';

const stations = normalizeStations(inventory.stations);

export default stations;
