import { useEffect, useRef } from 'react';
import { LngLatBounds } from 'maplibre-gl';
import {
  ARRIVAL_PITCH_DEG,
  DRIVING_PITCH_DEG,
  OVERVIEW_PITCH_DEG,
  computeDrivingPadding,
  computeDrivingZoom,
  shouldApplyCameraUpdate,
  smoothBearing,
} from '../domain/camera.js';

const prefersReducedMotion = () => (
  typeof window !== 'undefined'
  && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
);

/**
 * Controls the MapLibre GL JS camera across Trip Overview, First-Person 3D Driving Perspective,
 * and Destination Arrival — with heading smoothing, speed-adaptive zoom, throttling, and
 * reduced-motion support.
 */
export function useDrivingCamera({
  mapRef,
  mapReady,
  tripMode,
  mapPerspective,
  route,
  destination,
  vehiclePosition,
  following,
  recenterCount,
  refitKey,
  allowAutoRefit,
  topPadding,
  bottomPadding,
  isDesktop,
}) {
  const lastUpdateAtRef = useRef(0);
  const lastCameraRef = useRef({ center: null, bearing: 0, zoom: 16 });
  const prevModeKeyRef = useRef('');
  const prevRouteRef = useRef(null);
  const prevRefitRef = useRef(refitKey);
  const prevRecenterRef = useRef(recenterCount);
  const fittedBottomRef = useRef(null);

  const isFirstPersonDriving = (tripMode === 'driving' || tripMode === 'paused')
    && mapPerspective === 'driving';
  const isOverview = tripMode === 'preview'
    || ((tripMode === 'driving' || tripMode === 'paused') && mapPerspective === 'overview');
  const isArrived = tripMode === 'arrived';

  // 1. Overview camera (Trip Preview OR user-selected Overview during active driving)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !isOverview || !route?.coordinates?.length) return undefined;

    const modeKey = `overview:${tripMode}:${mapPerspective}`;
    const modeChanged = prevModeKeyRef.current !== modeKey;
    const routeChanged = prevRouteRef.current !== route;
    const manualRefit = prevRefitRef.current !== refitKey;
    const paddingSettled = allowAutoRefit && (
      fittedBottomRef.current === null
      || Math.abs(fittedBottomRef.current - bottomPadding) >= 20
    );

    if (!modeChanged && !routeChanged && !manualRefit && !paddingSettled) return undefined;

    const bounds = new LngLatBounds();
    for (const [lat, lng] of route.coordinates) {
      if (Number.isFinite(lat) && Number.isFinite(lng)) bounds.extend([lng, lat]);
    }
    if (bounds.isEmpty()) return undefined;

    const frameId = requestAnimationFrame(() => {
      if (!mapRef.current) return;
      map.resize();
      const containerH = map.getContainer()?.clientHeight || 600;
      const safeTop = Math.min(topPadding, Math.floor(containerH * 0.3));
      const safeBottom = Math.min(bottomPadding, Math.floor(containerH * 0.58));
      const reduced = prefersReducedMotion();

      map.fitBounds(bounds, {
        padding: {
          top: safeTop,
          bottom: safeBottom,
          left: isDesktop ? 48 : 32,
          right: isDesktop ? 76 : 32,
        },
        pitch: reduced ? 0 : OVERVIEW_PITCH_DEG,
        bearing: 0,
        maxZoom: 15.2,
        duration: reduced ? 0 : 900,
      });

      prevModeKeyRef.current = modeKey;
      prevRouteRef.current = route;
      prevRefitRef.current = refitKey;
      fittedBottomRef.current = bottomPadding;
    });

    return () => cancelAnimationFrame(frameId);
  }, [
    mapRef,
    mapReady,
    isOverview,
    tripMode,
    mapPerspective,
    route,
    refitKey,
    allowAutoRefit,
    topPadding,
    bottomPadding,
    isDesktop,
  ]);

  // 2. First-Person 3D Driving Perspective camera (heading-up, pitched 60°, vehicle anchored bottom-center)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !isFirstPersonDriving || !following || !vehiclePosition) return undefined;
    if (!Number.isFinite(vehiclePosition.lat) || !Number.isFinite(vehiclePosition.lng)) return undefined;

    const modeKey = `driving:${mapPerspective}`;
    const force = prevModeKeyRef.current !== modeKey || prevRecenterRef.current !== recenterCount;
    const now = Date.now();
    const elapsedMs = now - lastUpdateAtRef.current;

    const nextBearing = force && Number.isFinite(vehiclePosition.heading)
      ? vehiclePosition.heading
      : smoothBearing({
        currentBearing: lastCameraRef.current.bearing,
        targetBearing: vehiclePosition.heading,
        speedMps: vehiclePosition.speed,
        accuracyMeters: vehiclePosition.accuracy,
      });

    const nextZoom = computeDrivingZoom({
      speedMps: vehiclePosition.speed,
      accuracyMeters: vehiclePosition.accuracy,
    });

    const shouldUpdate = shouldApplyCameraUpdate({
      prevCenter: lastCameraRef.current.center,
      nextCenter: vehiclePosition,
      prevBearing: lastCameraRef.current.bearing,
      nextBearing,
      prevZoom: lastCameraRef.current.zoom,
      nextZoom,
      elapsedMs,
      force,
    });

    if (!shouldUpdate) return undefined;

    const frameId = requestAnimationFrame(() => {
      if (!mapRef.current) return;
      map.resize();
      const viewportHeight = map.getContainer()?.clientHeight || 720;
      const padding = computeDrivingPadding({
        viewportHeight,
        topPanelHeight: topPadding,
        bottomPanelHeight: bottomPadding,
      });
      const reduced = prefersReducedMotion();
      const targetCamera = {
        center: [vehiclePosition.lng, vehiclePosition.lat],
        zoom: nextZoom,
        pitch: DRIVING_PITCH_DEG,
        bearing: nextBearing,
        padding,
      };

      if (reduced) {
        map.jumpTo(targetCamera);
      } else {
        map.easeTo({
          ...targetCamera,
          duration: force ? 900 : 480,
          essential: true,
        });
      }

      lastUpdateAtRef.current = now;
      lastCameraRef.current = {
        center: { lat: vehiclePosition.lat, lng: vehiclePosition.lng },
        bearing: nextBearing,
        zoom: nextZoom,
      };
      prevModeKeyRef.current = modeKey;
      prevRecenterRef.current = recenterCount;
    });

    return () => cancelAnimationFrame(frameId);
  }, [
    mapRef,
    mapReady,
    isFirstPersonDriving,
    mapPerspective,
    following,
    vehiclePosition?.lat,
    vehiclePosition?.lng,
    vehiclePosition?.heading,
    vehiclePosition?.speed,
    vehiclePosition?.accuracy,
    recenterCount,
    topPadding,
    bottomPadding,
  ]);

  // 3. Arrival camera — gently focuses the destination charging station above ArrivalCard
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !isArrived || !destination) return undefined;
    if (!Number.isFinite(destination.lat) || !Number.isFinite(destination.lng)) return undefined;

    const modeKey = `arrived:${destination.id}`;
    if (prevModeKeyRef.current === modeKey) return undefined;

    const frameId = requestAnimationFrame(() => {
      if (!mapRef.current) return;
      map.resize();
      const reduced = prefersReducedMotion();
      const targetCamera = {
        center: [destination.lng, destination.lat],
        zoom: 17,
        pitch: reduced ? 0 : ARRIVAL_PITCH_DEG,
        bearing: lastCameraRef.current.bearing,
        padding: {
          top: 56,
          bottom: Math.min(bottomPadding + 24, Math.floor((map.getContainer()?.clientHeight || 720) * 0.55)),
          left: 24,
          right: 24,
        },
      };

      if (reduced) map.jumpTo(targetCamera);
      else map.easeTo({ ...targetCamera, duration: 700, essential: true });

      prevModeKeyRef.current = modeKey;
    });

    return () => cancelAnimationFrame(frameId);
  }, [mapRef, mapReady, isArrived, destination?.id, destination?.lat, destination?.lng, bottomPadding]);
}
