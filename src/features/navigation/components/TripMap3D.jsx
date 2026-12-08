import { useEffect, useRef, useState } from 'react';
import { Map as MapLibreMap, Marker, NavigationControl, setWorkerUrl } from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import 'maplibre-gl/dist/maplibre-gl.css';
import { renderToStaticMarkup } from 'react-dom/server';
import Pin from '../../../components/Pin.jsx';
import { MapLibreUserVehicleMarker } from '../../../components/user-vehicle/UserVehicleMarker.jsx';
import { useDrivingCamera } from '../hooks/useDrivingCamera.js';
import { applyEvTunisiaStyleEnhancements, getMapStyleUrl } from '../services/mapStyleService.js';
import styles from './TripMap3D.module.css';

// Configure MapLibre v6 worker asset URL explicitly so Vite dev & production (base './') load it reliably
setWorkerUrl(maplibreWorkerUrl);

const MAPLIBRE_MARKER_API = { Marker };
const TUNISIA_MAX_BOUNDS = [[5.5, 29.0], [13.5, 39.0]];
const STYLE_LOAD_TIMEOUT_MS = 10000;

function createDestinationElement(label) {
  const el = document.createElement('div');
  el.className = styles.destMarker;
  el.setAttribute('aria-label', label || 'Destination');
  el.innerHTML = renderToStaticMarkup(<Pin type="selected" />);
  return el;
}

/**
 * Lazy-loaded MapLibre GL JS renderer for Trip Overview, First-Person 3D Driving Perspective,
 * and Destination Arrival. Reuses existing route, GPS, and HUD state with zero duplicated watchers,
 * and automatically triggers Leaflet fallback on WebGL or OpenFreeMap style failures.
 */
export default function TripMap3D({
  theme = 'light',
  tripMode = 'preview',
  mapPerspective = 'driving',
  destination = null,
  route = null,
  routeOrigin = null,
  vehiclePosition = null,
  following = true,
  recenterCount = 0,
  refitKey = 0,
  allowAutoRefit = true,
  pickingOrigin = false,
  onPickOrigin = null,
  onUserPan = null,
  onFallback = null,
  topPadding = 84,
  bottomPadding = 240,
  isDesktop = false,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const destMarkerRef = useRef(null);

  const [mapInstance, setMapInstance] = useState(null);
  const [mapReady, setMapReady] = useState(false);

  const themeRef = useRef(theme);
  const routeRef = useRef(route);
  const pickingRef = useRef(pickingOrigin);
  const onPickOriginRef = useRef(onPickOrigin);
  const onUserPanRef = useRef(onUserPan);
  const onFallbackRef = useRef(onFallback);
  const styleLoadedRef = useRef(false);
  const appliedThemeRef = useRef(theme);

  useEffect(() => { themeRef.current = theme; }, [theme]);
  useEffect(() => { routeRef.current = route; }, [route]);
  useEffect(() => { pickingRef.current = pickingOrigin; }, [pickingOrigin]);
  useEffect(() => { onPickOriginRef.current = onPickOrigin; }, [onPickOrigin]);
  useEffect(() => { onUserPanRef.current = onUserPan; }, [onUserPan]);
  useEffect(() => { onFallbackRef.current = onFallback; }, [onFallback]);

  // 1. Mount single MapLibre instance & wire error / WebGL fallback listeners
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    let map;
    let fallbackTriggered = false;
    const triggerFallback = (reason) => {
      if (fallbackTriggered) return;
      fallbackTriggered = true;
      onFallbackRef.current?.(reason);
    };

    const initialCenter = destination && Number.isFinite(destination.lng) && Number.isFinite(destination.lat)
      ? [destination.lng, destination.lat]
      : [10.1815, 36.8065];

    try {
      map = new MapLibreMap({
        container,
        style: getMapStyleUrl(themeRef.current),
        center: initialCenter,
        zoom: 12,
        pitch: 20,
        maxPitch: 70,
        maxBounds: TUNISIA_MAX_BOUNDS,
        attributionControl: false,
      });
    } catch {
      triggerFallback('init_error');
      return undefined;
    }

    mapRef.current = map;
    setMapInstance(map);
    appliedThemeRef.current = themeRef.current;
    styleLoadedRef.current = false;

    if (isDesktop) {
      map.addControl(new NavigationControl({ showCompass: false }), 'top-right');
    }

    const styleTimer = window.setTimeout(() => {
      if (!styleLoadedRef.current) {
        triggerFallback('style_timeout');
      }
    }, STYLE_LOAD_TIMEOUT_MS);

    const handleStyleLoad = () => {
      styleLoadedRef.current = true;
      window.clearTimeout(styleTimer);
      applyEvTunisiaStyleEnhancements(map, {
        theme: themeRef.current,
        route: routeRef.current,
      });
      setMapReady(true);
    };

    const handleError = (event) => {
      const msg = String(event?.error?.message ?? '');
      if (/worker failed to load/i.test(msg)) {
        triggerFallback('worker_error');
        return;
      }
      // Fall back on fatal initial style/network failure; transient single-tile hiccups recover naturally
      if (!styleLoadedRef.current) {
        const status = event?.error?.status;
        if (status >= 400 || /style|failed to fetch|network|webgl/i.test(msg) || !navigator.onLine) {
          triggerFallback('style_error');
        }
      }
    };

    const handleUserGesture = (event) => {
      if (event?.originalEvent) {
        onUserPanRef.current?.();
      }
    };

    const handleMapClick = (event) => {
      if (pickingRef.current && onPickOriginRef.current) {
        onPickOriginRef.current({ lat: event.lngLat.lat, lng: event.lngLat.lng });
      }
    };

    const canvas = map.getCanvas();
    const handleContextLost = (event) => {
      event.preventDefault();
      triggerFallback('webgl_context_lost');
    };
    canvas?.addEventListener('webglcontextlost', handleContextLost, false);

    map.on('style.load', handleStyleLoad);
    map.on('error', handleError);
    map.on('dragstart', handleUserGesture);
    map.on('rotatestart', handleUserGesture);
    map.on('pitchstart', handleUserGesture);
    map.on('click', handleMapClick);

    const resizeObserver = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => map.resize())
      : null;
    resizeObserver?.observe(container);

    return () => {
      window.clearTimeout(styleTimer);
      resizeObserver?.disconnect();
      canvas?.removeEventListener('webglcontextlost', handleContextLost);
      destMarkerRef.current?.remove();
      destMarkerRef.current = null;
      mapRef.current = null;
      setMapInstance(null);
      setMapReady(false);
      map.remove();
    };
    // Intentionally mount once per TripMap3D lifecycle; theme & route sync in effects below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDesktop]);

  // 2. Sync light / dark theme cleanly on the existing MapLibre instance
  useEffect(() => {
    const map = mapRef.current;
    if (!map || appliedThemeRef.current === theme) return;
    appliedThemeRef.current = theme;
    map.setStyle(getMapStyleUrl(theme));
  }, [theme]);

  // 3. Sync GeoJSON route geometry & casing whenever route updates (initial or off-route reroute)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    applyEvTunisiaStyleEnhancements(map, { theme, route });
  }, [mapReady, theme, route]);

  // 4. Cursor feedback when picking custom departure on map in Trip Preview
  useEffect(() => {
    const canvas = mapRef.current?.getCanvas();
    if (!canvas) return undefined;
    const activePick = pickingOrigin && tripMode === 'preview';
    canvas.style.cursor = activePick ? 'crosshair' : '';
    return () => { canvas.style.cursor = ''; };
  }, [pickingOrigin, tripMode]);

  // 5. Destination EV Tunisia Pin Marker
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !destination || !Number.isFinite(destination.lat) || !Number.isFinite(destination.lng)) {
      destMarkerRef.current?.remove();
      destMarkerRef.current = null;
      return;
    }

    if (!destMarkerRef.current) {
      destMarkerRef.current = new Marker({
        element: createDestinationElement(destination.name),
        anchor: 'center',
      })
        .setLngLat([destination.lng, destination.lat])
        .addTo(map);
    } else {
      destMarkerRef.current.setLngLat([destination.lng, destination.lat]);
    }
  }, [destination?.id, destination?.lat, destination?.lng, destination?.name]);

  // 6. Active user/vehicle fix for the 3D wireframe EV marker (lies flat on the 3D map plane)
  const isDrivingMode = tripMode === 'driving' || tripMode === 'paused';
  const activeFix = isDrivingMode
    ? vehiclePosition
    : (tripMode !== 'arrived' ? routeOrigin : null);

  // 7. Camera controller (Overview / First-Person 3D Driving Perspective / Arrival)
  useDrivingCamera({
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
  });

  return (
    <>
      <div
        ref={containerRef}
        className={styles.mapContainer}
        data-map-engine="maplibre-3d"
        data-map-perspective={mapPerspective}
        aria-label="Carte de navigation 3D"
      />
      {activeFix && (
        <MapLibreUserVehicleMarker
          maplibre={MAPLIBRE_MARKER_API}
          map={mapInstance}
          fix={activeFix}
        />
      )}
    </>
  );
}
