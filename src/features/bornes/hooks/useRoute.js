import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_TUNIS_ORIGIN, canReroute, fetchDrivingRoute } from '../services/routingService.js';

export function useRoute({ destination, userLocation, onUserLocation, freezeRoute = false }) {
  const [customOrigin, setCustomOrigin] = useState(null);
  const [route, setRoute] = useState(null);
  const [loading, setLoading] = useState(false);
  const [locatingOrigin, setLocatingOrigin] = useState(false);
  const [originError, setOriginError] = useState('');
  const [pickingOrigin, setPickingOrigin] = useState(false);
  const rerouteAbortRef = useRef(null);

  const origin = useMemo(() => {
    if (customOrigin) return customOrigin;
    return userLocation ? { ...userLocation, label: 'Votre position' } : null;
  }, [customOrigin, userLocation]);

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
        const { latitude, longitude, accuracy, heading, speed } = position.coords;
        const loc = {
          lat: latitude,
          lng: longitude,
          accuracy: Number.isFinite(accuracy) ? accuracy : null,
          heading: Number.isFinite(heading) ? heading : null,
          speed: Number.isFinite(speed) ? speed : null,
          timestamp: Number.isFinite(position.timestamp) ? position.timestamp : Date.now(),
        };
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
      rerouteAbortRef.current?.abort();
      rerouteAbortRef.current = null;
      setRoute(null);
      setLoading(false);
      setLocatingOrigin(false);
      setOriginError('');
      setPickingOrigin(false);
    }
  }, [destination]);

  useEffect(() => () => {
    rerouteAbortRef.current?.abort();
  }, []);

  // Auto-request geolocation when a destination is selected and no origin exists yet
  useEffect(() => {
    if (!destination || origin || locatingOrigin || originError) return;
    requestUserOrigin();
  }, [destination, origin, locatingOrigin, originError, requestUserOrigin]);

  // Fetch OSRM driving route whenever origin & destination are both available (frozen during active driving)
  useEffect(() => {
    if (freezeRoute) return undefined;
    if (!destination || !origin) {
      setRoute(null);
      return undefined;
    }
    const controller = new AbortController();
    setLoading(true);
    fetchDrivingRoute(origin, destination, { signal: controller.signal, steps: true })
      .then((result) => {
        setRoute(result);
        setLoading(false);
      })
      .catch((error) => {
        if (error?.name !== 'AbortError') setLoading(false);
      });
    return () => controller.abort();
  }, [freezeRoute, destination?.id, origin?.lat, origin?.lng]);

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

  /**
   * Controlled off-route recalculation respecting OSRM throttling (canReroute >= 15s).
   * Preserves the last valid road route if recalculation fails.
   */
  const rerouteFrom = useCallback(async (coords) => {
    if (!destination || !coords || !Number.isFinite(coords.lat) || !Number.isFinite(coords.lng)) {
      return { status: 'skipped' };
    }
    if (!canReroute()) {
      return { status: 'throttled' };
    }

    rerouteAbortRef.current?.abort();
    const controller = new AbortController();
    rerouteAbortRef.current = controller;

    try {
      const nextRoute = await fetchDrivingRoute(coords, destination, {
        signal: controller.signal,
        steps: true,
        isReroute: true,
      });
      if (controller.signal.aborted) return { status: 'aborted' };

      if (nextRoute && !nextRoute.fallback && nextRoute.coordinates?.length >= 2) {
        setRoute(nextRoute);
        return { status: 'updated', route: nextRoute };
      }

      // Preserve the previous valid route on OSRM failure instead of replacing with a straight line
      return { status: 'failed' };
    } catch (error) {
      if (error?.name === 'AbortError') return { status: 'aborted' };
      return { status: 'failed' };
    } finally {
      if (rerouteAbortRef.current === controller) {
        rerouteAbortRef.current = null;
      }
    }
  }, [destination]);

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
    rerouteFrom,
  };
}
