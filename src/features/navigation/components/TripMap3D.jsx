import { useEffect, useRef, useState } from 'react';
import { Map as MapLibreMap, Marker, NavigationControl, setWorkerUrl } from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import 'maplibre-gl/dist/maplibre-gl.css';
import { renderToStaticMarkup } from 'react-dom/server';
import Pin from '../../../components/Pin.jsx';
import { useDrivingCamera } from '../hooks/useDrivingCamera.js';
import { applyEvTunisiaStyleEnhancements, getMapStyleUrl } from '../services/mapStyleService.js';
import styles from './TripMap3D.module.css';

// Configure MapLibre v6 worker asset URL explicitly so Vite dev & production (base './') load it reliably
setWorkerUrl(maplibreWorkerUrl);

const TUNISIA_MAX_BOUNDS = [[5.5, 29.0], [13.5, 39.0]];
const STYLE_LOAD_TIMEOUT_MS = 10000;

function createDestinationElement(label) {
  const el = document.createElement('div');
  el.className = styles.destMarker;
  el.setAttribute('aria-label', label || 'Destination');
  el.innerHTML = renderToStaticMarkup(<Pin type="selected" />);
  return el;
}

function createOriginElement() {
  const el = document.createElement('div');
  el.className = styles.originMarker;
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<span class="${styles.originHalo}"></span><span class="${styles.originCore}"></span>`;
  return el;
}

function createVehicleElement() {
  const el = document.createElement('div');
  el.className = styles.vehicleMarker;
  el.dataset.vehicle3d = 'true';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `
    <span class="${styles.vehicleHalo}"></span>
    <span class="${styles.vehiclePuck}">
      <svg viewBox="0 0 24 24" width="20" height="20" fill="#FFFFFF" aria-hidden="true">
        <path d="M12 2.5L19.5 20L12 16.2L4.5 20L12 2.5Z" />
      </svg>
    </span>
  `;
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
  const originMarkerRef = useRef(null);
  const vehicleMarkerRef = useRef(null);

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
      originMarkerRef.current?.remove();
      vehicleMarkerRef.current?.remove();
      destMarkerRef.current = null;
      originMarkerRef.current = null;
      vehicleMarkerRef.current = null;
      mapRef.current = null;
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

  // 6. Departure Origin Marker (Preview only; replaced by directional vehicle puck while driving)
  const isDrivingMode = tripMode === 'driving' || tripMode === 'paused';
  useEffect(() => {
    const map = mapRef.current;
    const showOrigin = !isDrivingMode
      && tripMode !== 'arrived'
      && routeOrigin
      && Number.isFinite(routeOrigin.lat)
      && Number.isFinite(routeOrigin.lng);

    if (!map || !showOrigin) {
      originMarkerRef.current?.remove();
      originMarkerRef.current = null;
      return;
    }

    if (!originMarkerRef.current) {
      originMarkerRef.current = new Marker({
        element: createOriginElement(),
        anchor: 'center',
      })
        .setLngLat([routeOrigin.lng, routeOrigin.lat])
        .addTo(map);
    } else {
      originMarkerRef.current.setLngLat([routeOrigin.lng, routeOrigin.lat]);
    }
  }, [isDrivingMode, tripMode, routeOrigin?.lat, routeOrigin?.lng]);

  // 7. Directional EV Tunisia Vehicle Puck (lies flat on the 3D road plane in driving mode)
  useEffect(() => {
    const map = mapRef.current;
    const showVehicle = isDrivingMode
      && vehiclePosition
      && Number.isFinite(vehiclePosition.lat)
      && Number.isFinite(vehiclePosition.lng);

    if (!map || !showVehicle) {
      vehicleMarkerRef.current?.remove();
      vehicleMarkerRef.current = null;
      return;
    }

    if (!vehicleMarkerRef.current) {
      vehicleMarkerRef.current = new Marker({
        element: createVehicleElement(),
        anchor: 'center',
        rotationAlignment: 'map',
        pitchAlignment: 'map',
      })
        .setLngLat([vehiclePosition.lng, vehiclePosition.lat])
        .setRotation(vehiclePosition.heading ?? 0)
        .addTo(map);
    } else {
      vehicleMarkerRef.current.setLngLat([vehiclePosition.lng, vehiclePosition.lat]);
      vehicleMarkerRef.current.setRotation(vehiclePosition.heading ?? 0);
    }
  }, [isDrivingMode, vehiclePosition?.lat, vehiclePosition?.lng, vehiclePosition?.heading]);

  // 8. Camera controller (Overview / First-Person 3D Driving Perspective / Arrival)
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
    <div
      ref={containerRef}
      className={styles.mapContainer}
      data-map-engine="maplibre-3d"
      data-map-perspective={mapPerspective}
      aria-label="Carte de navigation 3D"
    />
  );
}
