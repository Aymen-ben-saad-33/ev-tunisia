import { useEffect, useRef, useState } from 'react';
import { Map as MapLibreMap, Marker, MercatorCoordinate, NavigationControl, setWorkerUrl } from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import 'maplibre-gl/dist/maplibre-gl.css';
import { renderToStaticMarkup } from 'react-dom/server';
import Pin from '../../../components/Pin.jsx';
import { MapLibreUserVehicleMarker } from '../../../components/user-vehicle/UserVehicleMarker.jsx';
import { useDrivingCamera } from '../hooks/useDrivingCamera.js';
import { applyEvTunisiaStyleEnhancements, getMapStyleUrl, isWebGLSupported } from '../services/mapStyleService.js';
import styles from './TripMap3D.module.css';

// Configure MapLibre v6 worker asset URL explicitly so Vite dev & production (base './') load it reliably
setWorkerUrl(maplibreWorkerUrl);

const MAPLIBRE_MARKER_API = { Marker, MercatorCoordinate };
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
  initialCamera = null,
  onCameraChange = null,
  onFirstPaint = null,
  topPadding = 84,
  bottomPadding = 240,
  isDesktop = false,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const destMarkerRef = useRef(null);
  const car3dRef = useRef(null);

  const [mapInstance, setMapInstance] = useState(null);
  const [mapReady, setMapReady] = useState(false);
  const [car3dReady, setCar3dReady] = useState(false);

  const themeRef = useRef(theme);
  const routeRef = useRef(route);
  const pickingRef = useRef(pickingOrigin);
  const onPickOriginRef = useRef(onPickOrigin);
  const onUserPanRef = useRef(onUserPan);
  const onFallbackRef = useRef(onFallback);
  const onCameraChangeRef = useRef(onCameraChange);
  const onFirstPaintRef = useRef(onFirstPaint);
  const initialCameraRef = useRef(initialCamera);
  const styleLoadedRef = useRef(false);
  const firstPaintNotifiedRef = useRef(false);
  const appliedThemeRef = useRef(theme);

  useEffect(() => { themeRef.current = theme; }, [theme]);
  useEffect(() => { routeRef.current = route; }, [route]);
  useEffect(() => { pickingRef.current = pickingOrigin; }, [pickingOrigin]);
  useEffect(() => { onPickOriginRef.current = onPickOrigin; }, [onPickOrigin]);
  useEffect(() => { onUserPanRef.current = onUserPan; }, [onUserPan]);
  useEffect(() => { onFallbackRef.current = onFallback; }, [onFallback]);
  useEffect(() => { onCameraChangeRef.current = onCameraChange; }, [onCameraChange]);
  useEffect(() => { onFirstPaintRef.current = onFirstPaint; }, [onFirstPaint]);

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

    const handoff = initialCameraRef.current;
    const hasHandoff = Boolean(handoff && Number.isFinite(handoff.lng) && Number.isFinite(handoff.lat));
    const initialCenter = hasHandoff
      ? [handoff.lng, handoff.lat]
      : (destination && Number.isFinite(destination.lng) && Number.isFinite(destination.lat)
        ? [destination.lng, destination.lat]
        : [10.1815, 36.8065]);
    const initialZoom = hasHandoff && Number.isFinite(handoff.zoom) ? handoff.zoom : 12;
    const initialPitch = hasHandoff ? (handoff.pitch ?? 0) : 20;
    const initialBearing = hasHandoff ? (handoff.bearing ?? 0) : 0;

    try {
      map = new MapLibreMap({
        container,
        style: getMapStyleUrl(themeRef.current),
        center: initialCenter,
        zoom: initialZoom,
        pitch: initialPitch,
        bearing: initialBearing,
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

    const reportCamera = () => {
      const center = map.getCenter?.();
      if (!center) return;
      onCameraChangeRef.current?.({
        lat: center.lat,
        lng: center.lng,
        zoom: map.getZoom(),
      });
    };

    const handleStyleLoad = () => {
      styleLoadedRef.current = true;
      window.clearTimeout(styleTimer);
      applyEvTunisiaStyleEnhancements(map, {
        theme: themeRef.current,
        route: routeRef.current,
      });
      setMapReady(true);
      if (!firstPaintNotifiedRef.current) {
        firstPaintNotifiedRef.current = true;
        requestAnimationFrame(() => {
          onFirstPaintRef.current?.();
        });
      }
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
    map.on('moveend', reportCamera);
    map.on('click', handleMapClick);

    const resizeObserver = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => map.resize())
      : null;
    resizeObserver?.observe(container);

    return () => {
      reportCamera();
      window.clearTimeout(styleTimer);
      resizeObserver?.disconnect();
      canvas?.removeEventListener('webglcontextlost', handleContextLost);
      destMarkerRef.current?.remove();
      destMarkerRef.current = null;
      mapRef.current = null;
      setMapInstance(null);
      setMapReady(false);
      firstPaintNotifiedRef.current = false;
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

  // 6. Active user/vehicle fix for the 3D EV car layer + DOM accessibility anchor (.uvm)
  const isDrivingMode = tripMode === 'driving' || tripMode === 'paused';
  const activeFix = isDrivingMode
    ? vehiclePosition
    : (tripMode !== 'arrived' ? routeOrigin : null);
  const hasActiveFix = Boolean(activeFix);
  const activeFixRef = useRef(activeFix);
  activeFixRef.current = activeFix;

  // Lazy-load Three.js 3D car custom layer only when a route preview or driving session has a fix
  useEffect(() => {
    if (!mapInstance || !hasActiveFix || !isWebGLSupported()) {
      car3dRef.current?.destroy();
      car3dRef.current = null;
      setCar3dReady(false);
      return undefined;
    }

    let cancelled = false;
    import('./userCar3dLayer.js')
      .then(({ attachMapLibreUserCar3D }) => {
        if (cancelled) return;
        const controller = attachMapLibreUserCar3D({
          maplibre: MAPLIBRE_MARKER_API,
          map: mapInstance,
          fix: activeFixRef.current,
          theme: themeRef.current,
          active: tripMode === 'driving',
          onReady: () => {
            if (!cancelled) setCar3dReady(true);
          },
          onError: () => {
            if (!cancelled) setCar3dReady(false);
          },
        });
        car3dRef.current = controller;
      })
      .catch(() => {
        if (!cancelled) setCar3dReady(false);
      });

    return () => {
      cancelled = true;
      car3dRef.current?.destroy();
      car3dRef.current = null;
      setCar3dReady(false);
    };
    // Mount once per mapInstance + activeFix presence; live updates flow through effects below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapInstance, hasActiveFix]);

  // Push live GPS fixes to the 3D car layer outside React render work
  useEffect(() => {
    if (activeFix) car3dRef.current?.update(activeFix);
  }, [activeFix]);

  // Sync light/dark theme and active driving pulse state to the 3D car layer
  useEffect(() => {
    car3dRef.current?.setTheme(theme);
  }, [theme]);

  useEffect(() => {
    car3dRef.current?.setActive(tripMode === 'driving');
  }, [tripMode]);

  // Toggle data-car3d on the .uvm DOM marker so SVG hides while 3D car renders and returns on fallback
  useEffect(() => {
    const uvm = containerRef.current?.querySelector('.uvm');
    if (!uvm) return undefined;
    if (car3dReady) {
      uvm.dataset.car3d = 'true';
    } else {
      delete uvm.dataset.car3d;
    }
    return () => {
      delete uvm.dataset.car3d;
    };
  }, [car3dReady, hasActiveFix, activeFix]);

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
