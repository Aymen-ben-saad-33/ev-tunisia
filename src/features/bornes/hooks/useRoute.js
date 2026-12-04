import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_TUNIS_ORIGIN, fetchDrivingRoute } from '../services/routingService.js';

export function useRoute({ destination, userLocation, onUserLocation }) {
  const [customOrigin, setCustomOrigin] = useState(null);
  const [route, setRoute] = useState(null);
  const [loading, setLoading] = useState(false);
  const [locatingOrigin, setLocatingOrigin] = useState(false);
  const [originError, setOriginError] = useState('');
  const [pickingOrigin, setPickingOrigin] = useState(false);

  const origin = customOrigin ?? (
    userLocation ? { ...userLocation, label: 'Votre position' } : null
  );

  const requestUserOrigin = useCallback(() => {
    if (!navigator.geolocation) {
      setOriginError('Géolocalisation indisponible. Choisissez un point de départ sur la carte ou partez de Tunis.');
      setPickingOrigin(true);
      return;
    }
    setLocatingOrigin(true);
    setOriginError('');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const loc = { lat: position.coords.latitude, lng: position.coords.longitude };
        setCustomOrigin(null);
        setPickingOrigin(false);
        setLocatingOrigin(false);
        onUserLocation(loc);
      },
      (error) => {
        setLocatingOrigin(false);
        setPickingOrigin(true);
        setOriginError(
          error.code === 1
            ? 'Position refusée. Cliquez sur la carte pour choisir votre départ ou partez de Tunis.'
            : 'Position introuvable. Cliquez sur la carte pour choisir votre départ ou partez de Tunis.'
        );
      },
      { timeout: 8000 }
    );
  }, [onUserLocation]);

  // Clear route state when destination is cleared
  useEffect(() => {
    if (!destination) {
      setRoute(null);
      setLoading(false);
      setLocatingOrigin(false);
      setOriginError('');
      setPickingOrigin(false);
    }
  }, [destination]);

  // Auto-request geolocation when a destination is selected and no origin exists yet
  useEffect(() => {
    if (!destination || origin || locatingOrigin || originError) return;
    requestUserOrigin();
  }, [destination, origin, locatingOrigin, originError, requestUserOrigin]);

  // Fetch OSRM driving route whenever origin & destination are both available
  useEffect(() => {
    if (!destination || !origin) {
      setRoute(null);
      return undefined;
    }
    const controller = new AbortController();
    setLoading(true);
    fetchDrivingRoute(origin, destination, { signal: controller.signal })
      .then((result) => {
        setRoute(result);
        setLoading(false);
      })
      .catch((error) => {
        if (error?.name !== 'AbortError') setLoading(false);
      });
    return () => controller.abort();
  }, [destination?.id, origin?.lat, origin?.lng]);

  const useTunisOrigin = useCallback(() => {
    setCustomOrigin(DEFAULT_TUNIS_ORIGIN);
    setOriginError('');
    setPickingOrigin(false);
  }, []);

  const pickOriginOnMap = useCallback((coords) => {
    setCustomOrigin({
      lat: coords.lat,
      lng: coords.lng,
      label: 'Point de départ choisi',
    });
    setOriginError('');
    setPickingOrigin(false);
  }, []);

  const startPickingOrigin = useCallback(() => {
    setPickingOrigin(true);
  }, []);

  const resetCustomOrigin = useCallback(() => {
    setCustomOrigin(null);
  }, []);

  return {
    origin,
    route,
    loading: loading || locatingOrigin,
    locatingOrigin,
    originError,
    pickingOrigin,
    requestUserOrigin,
    useTunisOrigin,
    pickOriginOnMap,
    startPickingOrigin,
    resetCustomOrigin,
  };
}
