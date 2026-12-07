import { useCallback, useMemo, useReducer, useState } from 'react';
import stations from '../services/stationsRepository.js';
import { countActiveFilters, filterStations, getGovernorates, getOperators } from '../domain/filters.js';
import { distanceKm } from '../domain/distance.js';
import { sortByDistance } from '../domain/sorting.js';
import {
  clearVehicleProfile,
  getStationCompatibility,
  loadVehicleProfile,
  partitionStationsByCompatibility,
  saveVehicleProfile,
} from '../domain/vehicle.js';
import { StationsContext } from './StationsContext.js';

const initialState = {
  query: '',
  type: 'all',
  minPower: 0,
  operator: 'all',
  governorate: 'all',
  access: 'all',
  compatibleOnly: false,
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
    case 'compatibleOnly': return { ...state, compatibleOnly: Boolean(action.value) };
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
  const [tripMode, setTripMode] = useState('idle');
  const [mapPerspective, setMapPerspective] = useState('overview');
  const [vehicle, setVehicle] = useState(() => loadVehicleProfile());
  const { query, type, minPower, operator, governorate, access, compatibleOnly, selectedId } = state;

  const effectiveCompatibleOnly = Boolean(vehicle && compatibleOnly);

  const filters = useMemo(
    () => ({
      query,
      type,
      minPower,
      operator,
      governorate,
      access,
      compatibleOnly: effectiveCompatibleOnly,
    }),
    [query, type, minPower, operator, governorate, access, effectiveCompatibleOnly]
  );
  const operators = useMemo(() => getOperators(stations), []);
  const governorates = useMemo(() => getGovernorates(stations), []);

  const stationsWithDistance = useMemo(
    () => stations.map((station) => ({
      ...station,
      distanceKm: userLocation && station.mapReady ? distanceKm(userLocation, station) : null,
      compatibility: getStationCompatibility(station, vehicle),
    })),
    [userLocation, vehicle]
  );

  const baseFilteredStations = useMemo(() => {
    const result = filterStations(stationsWithDistance, {
      ...filters,
      compatibleOnly: false,
      vehicle: null,
    });
    return userLocation ? sortByDistance(result) : result;
  }, [stationsWithDistance, filters, userLocation]);

  const compatibilityGroups = useMemo(
    () => partitionStationsByCompatibility(baseFilteredStations, vehicle),
    [baseFilteredStations, vehicle]
  );

  const filteredStations = useMemo(
    () => (effectiveCompatibleOnly ? compatibilityGroups.compatible : baseFilteredStations),
    [effectiveCompatibleOnly, compatibilityGroups.compatible, baseFilteredStations]
  );

  const unknownCompatibleStations = compatibilityGroups.unknown;
  const incompatibleStations = compatibilityGroups.incompatible;

  const selectedStation = useMemo(
    () => baseFilteredStations.find((station) => station.id === selectedId) ?? null,
    [baseFilteredStations, selectedId]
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
  const setCompatibleOnly = useCallback((value) => dispatch({ type: 'compatibleOnly', value }), []);
  const saveVehicle = useCallback((input) => {
    const result = saveVehicleProfile(input);
    if (result.valid) setVehicle(result.vehicle);
    return result;
  }, []);
  const removeVehicle = useCallback(() => {
    clearVehicleProfile();
    setVehicle(null);
    dispatch({ type: 'compatibleOnly', value: false });
  }, []);
  const resetFilters = useCallback(() => dispatch({ type: 'reset' }), []);
  const select = useCallback((id) => dispatch({ type: 'select', id }), []);
  const startRoute = useCallback((id) => {
    dispatch({ type: 'focus', id });
    setRouteStationId(id);
    setTripMode('preview');
    setMapPerspective('overview');
  }, []);
  const clearRoute = useCallback(() => {
    setRouteStationId(null);
    setTripMode('idle');
    setMapPerspective('overview');
  }, []);
  const startDriving = useCallback(() => {
    setTripMode((current) => (current === 'idle' ? current : 'driving'));
    setMapPerspective('driving');
  }, []);
  const pauseDriving = useCallback(() => {
    setTripMode((current) => (current === 'driving' ? 'paused' : current));
  }, []);
  const resumeDriving = useCallback(() => {
    setTripMode((current) => (current === 'paused' ? 'driving' : current));
  }, []);
  const markArrived = useCallback(() => {
    setTripMode((current) => (current === 'driving' ? 'arrived' : current));
  }, []);
  const stopDriving = useCallback(() => {
    setTripMode((current) => (current === 'idle' ? 'idle' : 'preview'));
    setMapPerspective('overview');
  }, []);
  const toggleMapPerspective = useCallback(() => {
    setMapPerspective((current) => (current === 'driving' ? 'overview' : 'driving'));
  }, []);
  const openSheet = useCallback(() => setSheetOpen(true), []);
  const closeSheet = useCallback(() => setSheetOpen(false), []);

  const value = useMemo(
    () => ({
      stations, operators, governorates, stationsWithDistance, ...filters,
      filteredStations, unknownCompatibleStations, incompatibleStations,
      selectedId, selectedStation, routeStation, tripMode, mapPerspective,
      vehicle, saveVehicle, removeVehicle,
      activeFilterCount: countActiveFilters(filters),
      setQuery, setType, setMinPower, setOperator, setGovernorate, setAccess, setCompatibleOnly, resetFilters, select,
      startRoute, clearRoute, startDriving, pauseDriving, resumeDriving, markArrived, stopDriving,
      setTripMode, setMapPerspective, toggleMapPerspective,
      sheetOpen, openSheet, closeSheet, userLocation, setUserLocation,
    }),
    [operators, governorates, stationsWithDistance, filters, filteredStations, unknownCompatibleStations,
      incompatibleStations, selectedId, selectedStation, routeStation,
      tripMode, mapPerspective, vehicle, saveVehicle, removeVehicle, setQuery, setType, setMinPower, setOperator,
      setGovernorate, setAccess, setCompatibleOnly, resetFilters, select, startRoute, clearRoute, startDriving,
      pauseDriving, resumeDriving, markArrived, stopDriving, toggleMapPerspective, sheetOpen, openSheet, closeSheet,
      userLocation]
  );

  return <StationsContext.Provider value={value}>{children}</StationsContext.Provider>;
}
