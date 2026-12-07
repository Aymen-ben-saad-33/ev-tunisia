import { COMPATIBILITY_STATUS, getStationCompatibility } from './vehicle.js';

const normalize = (text = '') =>
  String(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

export function filterStations(stations, {
  query = '',
  type = 'all',
  minPower = 0,
  operator = 'all',
  governorate = 'all',
  access = 'all',
  compatibleOnly = false,
  vehicle = null,
} = {}) {
  const q = normalize(query);
  const accessValues = {
    public: ['public', 'public_operator_listed'],
    clients: ['customers_only'],
    restricted: ['membership_required', 'private_notice_required'],
  };
  const applyVehicleFilter = Boolean(compatibleOnly && vehicle?.connectors?.length);
  return stations
    .filter((station) => !q || [station.name, station.operator, station.locality, station.governorate]
      .some((value) => normalize(value).includes(q)))
    .filter((station) => type === 'all' || station.chargerType === type)
    .filter((station) => minPower === 0 || (
      station.maxPowerKw != null
      && station.maxPowerKw >= minPower
    ))
    .filter((station) => operator === 'all' || station.operator === operator)
    .filter((station) => governorate === 'all' || station.governorate === governorate)
    .filter((station) => !access || access === 'all' || accessValues[access]?.includes(station.access))
    .filter((station) => !applyVehicleFilter || getStationCompatibility(station, vehicle)?.status === COMPATIBILITY_STATUS.COMPATIBLE);
}

export const getOperators = (stations) =>
  [...new Set(stations.map((station) => station.operator))].sort((a, b) => a.localeCompare(b, 'fr'));

export const getGovernorates = (stations) =>
  [...new Set(stations.map((station) => station.governorate))].sort((a, b) => a.localeCompare(b, 'fr'));

export const countActiveFilters = ({ type, minPower, operator, governorate, access, compatibleOnly = false }) =>
  [
    type !== 'all',
    minPower > 0,
    operator !== 'all',
    governorate !== 'all',
    Boolean(access && access !== 'all'),
    Boolean(compatibleOnly),
  ].filter(Boolean).length;
