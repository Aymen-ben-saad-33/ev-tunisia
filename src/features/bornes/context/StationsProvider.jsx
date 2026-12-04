import { useCallback, useMemo, useReducer, useState } from 'react';
import stations from '../services/stationsRepository.js';
import { countActiveFilters, filterStations, getGovernorates, getOperators } from '../domain/filters.js';
import { distanceKm } from '../domain/distance.js';
import { sortByDistance } from '../domain/sorting.js';
import { StationsContext } from './StationsContext.js';

const initialState = {
  query: '',
  type: 'all',
  minPower: 0,
  operator: 'all',
  governorate: 'all',
  access: 'all',
  selectedId: null,
};

function reducer(state, action) {
  switch (action.type) {
    case 'query': return { ...state, query: action.value };
    case 'type': return { ...state, type: action.value };
    case 'minPower': return { ...state, minPower: action.value };
    case 'operator': return { ...state, operator: action.value };
    case 'governorate': return { ...state, governorate: action.value };
    case 'access': return { ...state, access: action.value };
    case 'select': return { ...state, selectedId: action.id };
    case 'reset': return { ...initialState, selectedId: state.selectedId };
    case 'focus': return { ...initialState, selectedId: action.id };
    default: return state;
  }
}

export function StationsProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [userLocation, setUserLocation] = useState(null);
  const [routeStationId, setRouteStationId] = useState(null);
  const { query, type, minPower, operator, governorate, access, selectedId } = state;

  const filters = useMemo(
    () => ({ query, type, minPower, operator, governorate, access }),
    [query, type, minPower, operator, governorate, access]
  );
  const operators = useMemo(() => getOperators(stations), []);
  const governorates = useMemo(() => getGovernorates(stations), []);

  const stationsWithDistance = useMemo(
    () => stations.map((station) => ({
      ...station,
      distanceKm: userLocation && station.mapReady ? distanceKm(userLocation, station) : null,
    })),
    [userLocation]
  );

  const filteredStations = useMemo(() => {
    const result = filterStations(stationsWithDistance, filters);
    return userLocation ? sortByDistance(result) : result;
  }, [stationsWithDistance, filters, userLocation]);

  const selectedStation = useMemo(
    () => filteredStations.find((station) => station.id === selectedId) ?? null,
    [filteredStations, selectedId]
  );

  const routeStation = useMemo(
    () => stationsWithDistance.find((station) => station.id === routeStationId && station.mapReady) ?? null,
    [stationsWithDistance, routeStationId]
  );

  const setQuery = useCallback((value) => dispatch({ type: 'query', value }), []);
  const setType = useCallback((value) => dispatch({ type: 'type', value }), []);
  const setMinPower = useCallback((value) => dispatch({ type: 'minPower', value }), []);
  const setOperator = useCallback((value) => dispatch({ type: 'operator', value }), []);
  const setGovernorate = useCallback((value) => dispatch({ type: 'governorate', value }), []);
  const setAccess = useCallback((value) => dispatch({ type: 'access', value }), []);
  const resetFilters = useCallback(() => dispatch({ type: 'reset' }), []);
  const select = useCallback((id) => dispatch({ type: 'select', id }), []);
  const startRoute = useCallback((id) => {
    dispatch({ type: 'focus', id });
    setRouteStationId(id);
  }, []);
  const clearRoute = useCallback(() => setRouteStationId(null), []);
  const openSheet = useCallback(() => setSheetOpen(true), []);
  const closeSheet = useCallback(() => setSheetOpen(false), []);

  const value = useMemo(
    () => ({
      stations, operators, governorates, stationsWithDistance, ...filters,
      filteredStations, selectedId, selectedStation, routeStation,
      activeFilterCount: countActiveFilters(filters),
      setQuery, setType, setMinPower, setOperator, setGovernorate, setAccess, resetFilters, select,
      startRoute, clearRoute,
      sheetOpen, openSheet, closeSheet, userLocation, setUserLocation,
    }),
    [operators, governorates, stationsWithDistance, filters, filteredStations, selectedId, selectedStation, routeStation,
      setQuery, setType, setMinPower, setOperator, setGovernorate, setAccess, resetFilters, select,
      startRoute, clearRoute, sheetOpen, openSheet, closeSheet, userLocation]
  );

  return <StationsContext.Provider value={value}>{children}</StationsContext.Provider>;
}
