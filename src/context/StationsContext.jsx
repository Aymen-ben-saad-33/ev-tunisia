import { createContext, useCallback, useContext, useMemo, useReducer, useState } from 'react';
import stations from '../data/stations.js';
import { countActiveFilters, filterStations, getGovernorates, getOperators } from '../utils/filters.js';
import { distanceKm } from '../utils/geo.js';

const StationsContext = createContext(null);

const initialState = {
  query: '',
  type: 'all',
  minPower: 0,
  operator: 'all',
  governorate: 'all',
  locatedOnly: false,
  selectedId: null,
};

function reducer(state, action) {
  switch (action.type) {
    case 'query': return { ...state, query: action.value };
    case 'type': return { ...state, type: action.value };
    case 'minPower': return { ...state, minPower: action.value };
    case 'operator': return { ...state, operator: action.value };
    case 'governorate': return { ...state, governorate: action.value };
    case 'locatedOnly': return { ...state, locatedOnly: action.value };
    case 'select': return { ...state, selectedId: action.id };
    case 'reset': return { ...initialState, selectedId: state.selectedId };
    // Afficher une borne sur la carte : on retire les filtres pour être sûr qu'elle soit visible
    case 'focus': return { ...initialState, selectedId: action.id };
    default: return state;
  }
}

export function StationsProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [userLocation, setUserLocation] = useState(null);
  const { query, type, minPower, operator, governorate, locatedOnly, selectedId } = state;

  const filters = useMemo(
    () => ({ query, type, minPower, operator, governorate, locatedOnly }),
    [query, type, minPower, operator, governorate, locatedOnly]
  );
  const operators = useMemo(() => getOperators(stations), []);
  const governorates = useMemo(() => getGovernorates(stations), []);

  // Avec la position de l'utilisateur : .map() ajoute la distance à chaque borne
  const stationsWithDistance = useMemo(
    () => stations.map((station) => ({
      ...station,
      distanceKm: userLocation && station.hasLocation ? distanceKm(userLocation, station) : null,
    })),
    [userLocation]
  );

  // filteredStations = filterStations(stations, filters)
  const filteredStations = useMemo(() => {
    const result = filterStations(stationsWithDistance, filters);
    return userLocation
      ? [...result].sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity))
      : result;
  }, [stationsWithDistance, filters, userLocation]);

  const selectedStation = useMemo(
    () => filteredStations.find((s) => s.id === selectedId) ?? null,
    [filteredStations, selectedId]
  );

  const setQuery = useCallback((value) => dispatch({ type: 'query', value }), []);
  const setType = useCallback((value) => dispatch({ type: 'type', value }), []);
  const setMinPower = useCallback((value) => dispatch({ type: 'minPower', value }), []);
  const setOperator = useCallback((value) => dispatch({ type: 'operator', value }), []);
  const setGovernorate = useCallback((value) => dispatch({ type: 'governorate', value }), []);
  const setLocatedOnly = useCallback((value) => dispatch({ type: 'locatedOnly', value }), []);
  const resetFilters = useCallback(() => dispatch({ type: 'reset' }), []);
  const select = useCallback((id) => dispatch({ type: 'select', id }), []);
  const focusStation = useCallback((id) => dispatch({ type: 'focus', id }), []);
  const openSheet = useCallback(() => setSheetOpen(true), []);
  const closeSheet = useCallback(() => setSheetOpen(false), []);

  const value = useMemo(
    () => ({
      stations, operators, governorates, stationsWithDistance, filters, ...filters,
      filteredStations, selectedId, selectedStation,
      activeFilterCount: countActiveFilters(filters),
      setQuery, setType, setMinPower, setOperator, setGovernorate, setLocatedOnly, resetFilters, select, focusStation,
      sheetOpen, openSheet, closeSheet, userLocation, setUserLocation,
    }),
    [operators, governorates, stationsWithDistance, filters, filteredStations, selectedId, selectedStation, setQuery, setType,
      setMinPower, setOperator, setGovernorate, setLocatedOnly, resetFilters, select, focusStation, sheetOpen, openSheet,
      closeSheet, userLocation]
  );

  return <StationsContext.Provider value={value}>{children}</StationsContext.Provider>;
}

export function useStations() {
  const ctx = useContext(StationsContext);
  if (!ctx) throw new Error('useStations doit être utilisé dans <StationsProvider>');
  return ctx;
}
