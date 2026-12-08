import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  OFF_ROUTE_SUSTAINED_MS,
  buildRouteSteps,
  computeBearingDeg,
  computeNavigationProgress,
  hasArrivedAtDestination,
  haversineMeters,
  isPositionOffRoute,
  projectPointOnPolyline,
} from '../domain/navigation.js';
import { canReroute } from '../services/routingService.js';

const LOW_ACCURACY_THRESHOLD_M = 80;
const REJECT_ACCURACY_THRESHOLD_M = 180;
const SIGNAL_STALE_MS = 18000;
const MIN_MOVEMENT_BEARING_M = 5;

/**
 * Real-time in-app driving navigation hook.
 * Starts continuous GPS tracking ONLY when `active && !paused`, keeps zero location history,
 * handles GPS errors / low accuracy / tab visibility / Screen Wake Lock, detects sustained
 * off-route deviations with throttled rerouting, and detects destination arrival.
 */
export function useDrivingNavigation({
  active = false,
  paused = false,
  route = null,
  destination = null,
  initialPosition = null,
  onLocationUpdate = null,
  onReroute = null,
  onArrive = null,
}) {
  const [position, setPosition] = useState(null);
  const [gpsStatus, setGpsStatus] = useState('idle');
  const [gpsMessage, setGpsMessage] = useState('');
  const [rerouteStatus, setRerouteStatus] = useState('idle');
  const [rerouteMessage, setRerouteMessage] = useState('');
  const [following, setFollowing] = useState(true);
  const [recenterCount, setRecenterCount] = useState(0);
  const [tabInactive, setTabInactive] = useState(false);
  const [watchEpoch, setWatchEpoch] = useState(0);

  const lastAcceptedRef = useRef(null);
  const derivedHeadingRef = useRef(null);
  const lastFixAtRef = useRef(null);
  const wakeLockRef = useRef(null);

  const routeRef = useRef(route);
  const destinationRef = useRef(destination);
  const onRerouteRef = useRef(onReroute);
  const onArriveRef = useRef(onArrive);
  const onLocationUpdateRef = useRef(onLocationUpdate);

  const offRouteSinceRef = useRef(null);
  const offRouteTimerRef = useRef(null);
  const reroutingRef = useRef(false);

  useEffect(() => { routeRef.current = route; }, [route]);
  useEffect(() => { destinationRef.current = destination; }, [destination]);
  useEffect(() => { onRerouteRef.current = onReroute; }, [onReroute]);
  useEffect(() => { onArriveRef.current = onArrive; }, [onArrive]);
  useEffect(() => { onLocationUpdateRef.current = onLocationUpdate; }, [onLocationUpdate]);

  const clearOffRouteTimer = useCallback(() => {
    if (offRouteTimerRef.current != null) {
      window.clearTimeout(offRouteTimerRef.current);
      offRouteTimerRef.current = null;
    }
  }, []);

  const triggerReroute = useCallback(async (coords) => {
    if (!onRerouteRef.current || reroutingRef.current) return;
    if (!canReroute()) {
      setRerouteStatus('off_route');
      setRerouteMessage('Écart d’itinéraire détecté — recalcul imminent…');
      return;
    }

    reroutingRef.current = true;
    setRerouteStatus('rerouting');
    setRerouteMessage('Recalcul de l’itinéraire en cours…');

    try {
      const outcome = await onRerouteRef.current(coords);
      if (outcome?.status === 'updated') {
        offRouteSinceRef.current = null;
        clearOffRouteTimer();
        setRerouteStatus('idle');
        setRerouteMessage('');
      } else if (outcome?.status === 'failed') {
        setRerouteStatus('reroute_failed');
        setRerouteMessage('Nouvel itinéraire indisponible — trajet précédent conservé.');
      } else if (outcome?.status === 'throttled') {
        setRerouteStatus('off_route');
        setRerouteMessage('Écart d’itinéraire détecté — recalcul imminent…');
      }
    } finally {
      reroutingRef.current = false;
    }
  }, [clearOffRouteTimer]);

  // Reset state cleanly when exiting driving mode
  useEffect(() => {
    if (!active) {
      clearOffRouteTimer();
      offRouteSinceRef.current = null;
      reroutingRef.current = false;
      setPosition(null);
      setGpsStatus('idle');
      setGpsMessage('');
      setRerouteStatus('idle');
      setRerouteMessage('');
      setFollowing(true);
      lastAcceptedRef.current = null;
      derivedHeadingRef.current = null;
      lastFixAtRef.current = null;
      return;
    }

    if (initialPosition && Number.isFinite(initialPosition.lat) && Number.isFinite(initialPosition.lng)) {
      setPosition((current) => current ?? {
        lat: initialPosition.lat,
        lng: initialPosition.lng,
        heading: null,
        speed: null,
        accuracy: null,
        timestamp: Date.now(),
        seeded: true,
      });
    }
    setFollowing(true);
    setRecenterCount((c) => c + 1);
  }, [active, initialPosition?.lat, initialPosition?.lng, clearOffRouteTimer]);

  // Track browser tab visibility (suspend staleness alarms when inactive, re-acquire wake lock on return)
  useEffect(() => {
    if (!active || typeof document === 'undefined') return undefined;

    const handleVisibility = () => {
      const hidden = document.visibilityState === 'hidden';
      setTabInactive(hidden);
      if (!hidden) {
        lastFixAtRef.current = Date.now();
      }
    };

    handleVisibility();
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [active]);

  // Screen Wake Lock while actively driving in foreground (progressive enhancement)
  useEffect(() => {
    const releaseWakeLock = async () => {
      if (wakeLockRef.current) {
        try {
          await wakeLockRef.current.release();
        } catch {
          // Ignore release failures when tab is closing/hidden
        }
        wakeLockRef.current = null;
      }
    };

    if (!active || paused || tabInactive || typeof navigator === 'undefined' || !navigator.wakeLock) {
      releaseWakeLock();
      return undefined;
    }

    let cancelled = false;
    navigator.wakeLock.request('screen')
      .then((sentinel) => {
        if (cancelled) {
          sentinel.release().catch(() => {});
        } else {
          wakeLockRef.current = sentinel;
        }
      })
      .catch(() => {
        // Wake Lock is optional; silently degrade when unsupported or denied
      });

    return () => {
      cancelled = true;
      releaseWakeLock();
    };
  }, [active, paused, tabInactive]);

  // Continuous geolocation watcher — ONLY when active && !paused
  useEffect(() => {
    if (!active || paused) {
      clearOffRouteTimer();
      return undefined;
    }

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsStatus('unavailable');
      setGpsMessage('La géolocalisation n’est pas disponible sur cet appareil.');
      return undefined;
    }

    setGpsStatus((prev) => (prev === 'tracking' ? prev : 'acquiring'));
    setGpsMessage('');
    lastFixAtRef.current = Date.now();

    const handleSuccess = (geoPos) => {
      const { latitude, longitude, heading, speed, accuracy } = geoPos.coords;
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return;

      const now = Date.now();
      lastFixAtRef.current = now;

      // Reject extreme GPS noise spikes once a valid live fix already exists
      if (
        Number.isFinite(accuracy)
        && accuracy > REJECT_ACCURACY_THRESHOLD_M
        && lastAcceptedRef.current
        && !lastAcceptedRef.current.seeded
      ) {
        setGpsStatus('low_accuracy');
        setGpsMessage(`Signal GPS imprécis (±${Math.round(accuracy)} m).`);
        return;
      }

      const nextPoint = { lat: latitude, lng: longitude };
      const prev = lastAcceptedRef.current;

      let resolvedHeading = derivedHeadingRef.current;
      const hasReliableDeviceHeading = (
        Number.isFinite(heading)
        && heading >= 0
        && heading <= 360
        && (speed == null || !Number.isFinite(speed) || speed >= 0.8)
      );

      if (hasReliableDeviceHeading) {
        resolvedHeading = heading;
      } else if (prev && haversineMeters(prev, nextPoint) >= MIN_MOVEMENT_BEARING_M) {
        const movedBearing = computeBearingDeg(prev, nextPoint);
        if (movedBearing != null) resolvedHeading = movedBearing;
      }

      derivedHeadingRef.current = resolvedHeading;

      const nextFix = {
        lat: latitude,
        lng: longitude,
        heading: resolvedHeading,
        speed: Number.isFinite(speed) ? speed : null,
        accuracy: Number.isFinite(accuracy) ? accuracy : null,
        timestamp: Number.isFinite(geoPos.timestamp) ? geoPos.timestamp : now,
        seeded: false,
      };

      lastAcceptedRef.current = nextFix;
      setPosition(nextFix);
      onLocationUpdateRef.current?.(nextFix);

      if (Number.isFinite(accuracy) && accuracy > LOW_ACCURACY_THRESHOLD_M) {
        setGpsStatus('low_accuracy');
        setGpsMessage(`Précision GPS faible (±${Math.round(accuracy)} m).`);
      } else {
        setGpsStatus('tracking');
        setGpsMessage('');
      }

      // 1. Check destination arrival first
      const dest = destinationRef.current;
      if (dest) {
        const arrival = hasArrivedAtDestination({
          position: nextFix,
          destination: dest,
          accuracy: nextFix.accuracy,
        });
        if (arrival.arrived) {
          clearOffRouteTimer();
          offRouteSinceRef.current = null;
          setRerouteStatus('idle');
          setRerouteMessage('');
          onArriveRef.current?.();
          return;
        }
      }

      // 2. Check sustained off-route deviation on active road routes
      const currentRoute = routeRef.current;
      if (currentRoute && !currentRoute.fallback && currentRoute.coordinates?.length >= 2) {
        const projection = projectPointOnPolyline(nextFix, currentRoute.coordinates);
        const deviated = isPositionOffRoute({
          distanceFromRouteMeters: projection?.distanceFromRouteMeters,
          accuracy: nextFix.accuracy,
        });

        if (deviated) {
          if (offRouteSinceRef.current == null) {
            offRouteSinceRef.current = now;
            setRerouteStatus('off_route');
            setRerouteMessage('Écart d’itinéraire détecté…');
          }

          const elapsedOffRoute = now - offRouteSinceRef.current;
          if (elapsedOffRoute >= OFF_ROUTE_SUSTAINED_MS) {
            clearOffRouteTimer();
            triggerReroute({ lat: latitude, lng: longitude });
          } else if (offRouteTimerRef.current == null) {
            offRouteTimerRef.current = window.setTimeout(() => {
              offRouteTimerRef.current = null;
              const latest = lastAcceptedRef.current;
              if (latest && !latest.seeded && offRouteSinceRef.current != null) {
                triggerReroute({ lat: latest.lat, lng: latest.lng });
              }
            }, OFF_ROUTE_SUSTAINED_MS - elapsedOffRoute);
          }
        } else if (offRouteSinceRef.current != null || !reroutingRef.current) {
          clearOffRouteTimer();
          offRouteSinceRef.current = null;
          setRerouteStatus((current) => (current === 'idle' ? current : 'idle'));
          setRerouteMessage((current) => (current === '' ? current : ''));
        }
      }
    };

    const handleError = (error) => {
      if (error?.code === 1) {
        setGpsStatus('denied');
        setGpsMessage('Autorisez la localisation pour suivre votre véhicule en temps réel.');
      } else if (error?.code === 2) {
        setGpsStatus('unavailable');
        setGpsMessage('Position GPS momentanément indisponible.');
      } else {
        setGpsStatus('signal_lost');
        setGpsMessage('Signal GPS faible ou temporairement perdu…');
      }
    };

    const watchId = navigator.geolocation.watchPosition(handleSuccess, handleError, {
      enableHighAccuracy: true,
      maximumAge: 2000,
      timeout: 12000,
    });

    const staleInterval = window.setInterval(() => {
      if (document.visibilityState === 'hidden') return;
      if (lastFixAtRef.current && (Date.now() - lastFixAtRef.current) > SIGNAL_STALE_MS) {
        setGpsStatus((current) => (current === 'denied' || current === 'unavailable' ? current : 'signal_lost'));
        setGpsMessage('Signal GPS temporairement perdu…');
      }
    }, 5000);

    return () => {
      clearOffRouteTimer();
      navigator.geolocation.clearWatch(watchId);
      window.clearInterval(staleInterval);
    };
  }, [active, paused, watchEpoch, clearOffRouteTimer, triggerReroute]);

  const steps = useMemo(() => buildRouteSteps(route), [route]);

  const progress = useMemo(
    () => computeNavigationProgress({ position, route, steps }),
    [position, route, steps]
  );

  const vehiclePosition = useMemo(() => {
    if (!position) return null;
    const effectiveHeading = position.heading ?? progress?.segmentBearingDeg ?? 0;
    return {
      ...position,
      heading: effectiveHeading,
    };
  }, [position, progress?.segmentBearingDeg]);

  const handleManualPan = useCallback(() => {
    if (active) setFollowing(false);
  }, [active]);

  const recenter = useCallback(() => {
    setFollowing(true);
    setRecenterCount((c) => c + 1);
  }, []);

  const retryLocation = useCallback(() => {
    setGpsStatus('acquiring');
    setGpsMessage('');
    setWatchEpoch((epoch) => epoch + 1);
  }, []);

  const retryReroute = useCallback(() => {
    const latest = lastAcceptedRef.current;
    if (latest && !latest.seeded) {
      triggerReroute({ lat: latest.lat, lng: latest.lng });
    }
  }, [triggerReroute]);

  return {
    vehiclePosition,
    gpsStatus,
    gpsMessage,
    rerouteStatus,
    rerouteMessage,
    tabInactive,
    following,
    recenterCount,
    steps,
    progress,
    handleManualPan,
    recenter,
    retryLocation,
    retryReroute,
  };
}
