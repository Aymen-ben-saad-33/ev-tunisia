import { useCallback, useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { renderToStaticMarkup } from 'react-dom/server';
import { Circle, CircleMarker, MapContainer, Marker, Polyline, TileLayer, ZoomControl, useMap, useMapEvents } from 'react-leaflet';
import Pin, { PIN_TARGET_SIZE } from './Pin.jsx';

const TUNISIA_CENTER = [34.0, 9.5];
const TUNISIA_BOUNDS = [[29.0, 6.0], [39.0, 13.5]];
const PUBLIC_ACCESS = new Set(['public', 'public_operator_listed']);
const OSM_TILE_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

const readCssToken = (name, fallback) => {
  if (typeof window === 'undefined') return fallback;
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
};

const prefersReducedMotion = () => (
  typeof window !== 'undefined'
  && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
);

// Un divIcon par statut d’accès : le HTML vient du composant <Pin />.
const makeIcon = (type) => {
  const size = PIN_TARGET_SIZE;
  return L.divIcon({
    className: 'ev-pin',
    html: renderToStaticMarkup(<Pin type={type} />),
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
};
const ICONS = {
  public: makeIcon('public'),
  restricted: makeIcon('restricted'),
  selected: makeIcon('selected'),
};

/** Centre la carte sur la borne sélectionnée (décalée vers le haut pour laisser la place à la bottom sheet). */
function FlyToSelected({ station, offsetY, disabled, skipInitialId = null }) {
  const map = useMap();
  const prevIdRef = useRef(skipInitialId);
  useEffect(() => {
    if (!station || disabled) {
      prevIdRef.current = station?.id ?? null;
      return;
    }
    if (prevIdRef.current === station.id) return;
    prevIdRef.current = station.id;
    const zoom = Math.max(map.getZoom(), 10);
    const target = map.unproject(map.project([station.lat, station.lng], zoom).add([0, offsetY]), zoom);
    if (prefersReducedMotion()) {
      map.setView(target, zoom, { animate: false });
    } else {
      map.flyTo(target, zoom, { duration: 0.8 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [station?.id, disabled]);
  return null;
}

/** Ajuste le cadrage de la carte pour afficher l’ensemble de l’itinéraire dans la zone visible. */
function FitRouteBounds({
  route,
  disabled = false,
  paddingTopLeft,
  paddingBottomRight,
  refitKey,
  allowAutoRefit,
}) {
  const map = useMap();
  const padLeft = paddingTopLeft?.[0] ?? 36;
  const padTop = paddingTopLeft?.[1] ?? 76;
  const padRight = paddingBottomRight?.[0] ?? 36;
  const padBottom = paddingBottomRight?.[1] ?? 260;
  const prevRouteRef = useRef(null);
  const prevRefitRef = useRef(refitKey);
  const fittedBottomRef = useRef(null);

  useEffect(() => {
    if (disabled || !route?.coordinates?.length) {
      if (!route?.coordinates?.length) {
        prevRouteRef.current = null;
        fittedBottomRef.current = null;
      }
      return undefined;
    }

    const routeChanged = prevRouteRef.current !== route;
    const manualRefit = prevRefitRef.current !== refitKey;
    const paddingSettled = allowAutoRefit && (
      fittedBottomRef.current === null
      || Math.abs(fittedBottomRef.current - padBottom) >= 16
    );

    if (!routeChanged && !manualRefit && !paddingSettled) return undefined;

    const bounds = L.latLngBounds(route.coordinates);
    if (!bounds.isValid()) return undefined;

    const frameId = requestAnimationFrame(() => {
      map.invalidateSize({ animate: false });
      const size = map.getSize();
      const safePadLeft = Math.min(padLeft, Math.floor(size.x * 0.25));
      const safePadRight = Math.min(padRight, Math.floor(size.x * 0.25));
      const safePadTop = Math.min(padTop, Math.floor(size.y * 0.3));
      const safePadBottom = Math.min(padBottom, Math.floor(size.y * 0.62));

      map.stop();
      map.fitBounds(bounds, {
        paddingTopLeft: [safePadLeft, safePadTop],
        paddingBottomRight: [safePadRight, safePadBottom],
        maxZoom: 15,
        animate: !prefersReducedMotion(),
      });

      prevRouteRef.current = route;
      prevRefitRef.current = refitKey;
      fittedBottomRef.current = padBottom;
    });

    return () => cancelAnimationFrame(frameId);
  }, [map, disabled, route, refitKey, allowAutoRefit, padLeft, padTop, padRight, padBottom]);

  return null;
}

/** Suit le véhicule en mode conduite avec anticipation dans la direction du trajet. */
function FollowVehicleCamera({
  enabled,
  follow,
  position,
  recenterCount,
  paddingTop = 104,
  paddingBottom = 180,
}) {
  const map = useMap();
  const lastRecenterRef = useRef(recenterCount);
  const enteredRef = useRef(false);

  useEffect(() => {
    if (!enabled) {
      enteredRef.current = false;
      return undefined;
    }
    if (!follow || !position || !Number.isFinite(position.lat) || !Number.isFinite(position.lng)) {
      return undefined;
    }

    const forceRecenter = !enteredRef.current || lastRecenterRef.current !== recenterCount;
    const targetZoom = forceRecenter
      ? 16
      : Math.min(18, Math.max(15, map.getZoom()));

    const frameId = requestAnimationFrame(() => {
      map.invalidateSize({ animate: false });
      const size = map.getSize();
      const vehiclePx = map.project([position.lat, position.lng], targetZoom);

      const corridorOffsetY = Math.round((paddingBottom - paddingTop) / 2);
      const headingRad = ((position.heading ?? 0) * Math.PI) / 180;
      const lookAheadPx = Math.min(48, Math.round(size.y * 0.08));
      const lookAheadX = Math.sin(headingRad) * lookAheadPx;
      const lookAheadY = -Math.cos(headingRad) * lookAheadPx;

      const cameraCenterPx = vehiclePx.add([lookAheadX, corridorOffsetY + lookAheadY]);
      const cameraCenterLatLng = map.unproject(cameraCenterPx, targetZoom);

      const currentCenterPx = map.project(map.getCenter(), targetZoom);
      const deltaPx = currentCenterPx.distanceTo(cameraCenterPx);
      if (!forceRecenter && map.getZoom() === targetZoom && deltaPx < 6) {
        return;
      }

      map.setView(cameraCenterLatLng, targetZoom, {
        animate: !prefersReducedMotion(),
        duration: forceRecenter ? 0.65 : 0.45,
      });

      enteredRef.current = true;
      lastRecenterRef.current = recenterCount;
    });

    return () => cancelAnimationFrame(frameId);
  }, [
    map,
    enabled,
    follow,
    position?.lat,
    position?.lng,
    position?.heading,
    recenterCount,
    paddingTop,
    paddingBottom,
  ]);

  return null;
}

/** Centre la borne d’arrivée au-dessus de la carte de confirmation. */
function FocusArrivalDestination({ destination, paddingBottom = 220 }) {
  const map = useMap();
  useEffect(() => {
    if (!destination || !Number.isFinite(destination.lat) || !Number.isFinite(destination.lng)) return undefined;
    const frameId = requestAnimationFrame(() => {
      map.invalidateSize({ animate: false });
      const zoom = Math.max(map.getZoom(), 16);
      const offsetY = Math.round(paddingBottom / 2);
      const target = map.unproject(
        map.project([destination.lat, destination.lng], zoom).add([0, offsetY]),
        zoom
      );
      map.setView(target, zoom, {
        animate: !prefersReducedMotion(),
        duration: 0.55,
      });
    });
    return () => cancelAnimationFrame(frameId);
  }, [map, destination?.id, paddingBottom]);
  return null;
}

/** Affiche le vrai modèle de voiture 3D PBR (`ev-tunisia-car.glb`) sur la carte 2D Leaflet, avec repli discret sur point GPS si WebGL échoue. */
function UserCar3DLeafletLayer({ fix, theme }) {
  const map = useMap();
  const [car3dReady, setCar3dReady] = useState(false);
  const controllerRef = useRef(null);
  const fixRef = useRef(fix);
  const themeRef = useRef(theme);
  fixRef.current = fix;
  themeRef.current = theme;

  useEffect(() => {
    let cancelled = false;
    setCar3dReady(false);

    import('../features/navigation/components/userCar3dLayer.js')
      .then(({ attachLeafletUserCar3D }) => {
        if (cancelled) return;
        const controller = attachLeafletUserCar3D({
          L,
          map,
          fix: fixRef.current,
          theme: themeRef.current,
          onReady: () => {
            if (!cancelled) setCar3dReady(true);
          },
          onError: () => {
            if (!cancelled) setCar3dReady(false);
          },
        });
        controllerRef.current = controller;
      })
      .catch(() => {
        if (!cancelled) setCar3dReady(false);
      });

    return () => {
      cancelled = true;
      setCar3dReady(false);
      controllerRef.current?.destroy();
      controllerRef.current = null;
    };
  }, [map]);

  useEffect(() => {
    controllerRef.current?.update(fix);
  }, [fix]);

  useEffect(() => {
    controllerRef.current?.setTheme(theme);
  }, [theme]);

  const lat = fix?.lat ?? fix?.coords?.latitude ?? (Array.isArray(fix) ? fix[0] : null);
  const lng = fix?.lng ?? fix?.coords?.longitude ?? (Array.isArray(fix) ? fix[1] : null);
  const accuracy = fix?.accuracy ?? fix?.coords?.accuracy ?? null;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

  const primary = readCssToken('--color-primary', '#40E182');
  const clampedAccuracy = Number.isFinite(accuracy) && accuracy > 0
    ? Math.min(accuracy, 150)
    : null;

  return (
    <>
      {clampedAccuracy != null && (
        <Circle
          center={[lat, lng]}
          radius={clampedAccuracy}
          interactive={false}
          pathOptions={{
            color: primary,
            weight: 1.5,
            opacity: 0.45,
            fillColor: primary,
            fillOpacity: 0.12,
          }}
        />
      )}
      {!car3dReady && (
        <CircleMarker
          center={[lat, lng]}
          radius={7}
          interactive={false}
          pathOptions={{
            color: '#FFFFFF',
            weight: 2.5,
            fillColor: primary,
            fillOpacity: 1,
          }}
        />
      )}
    </>
  );
}

/** Met à jour la taille interne Leaflet au montage et lors d’un redimensionnement du conteneur. */
function MapResizeSync() {
  const map = useMap();
  useEffect(() => {
    const frameId = requestAnimationFrame(() => {
      map.invalidateSize({ animate: false });
    });
    const container = map.getContainer();
    if (!container || typeof ResizeObserver === 'undefined') {
      return () => cancelAnimationFrame(frameId);
    }
    const observer = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
    });
    observer.observe(container);
    return () => {
      cancelAnimationFrame(frameId);
      observer.disconnect();
    };
  }, [map]);
  return null;
}

/** Synchronise la caméra 2D (centre + zoom) pour assurer une transition 2D ↔ 3D sans saut. */
function CameraTracker({ onCameraChange }) {
  const map = useMap();
  const callbackRef = useRef(onCameraChange);
  callbackRef.current = onCameraChange;

  const report = useCallback(() => {
    try {
      if (!map?._loaded || !map?._mapPane) return;
      const center = map.getCenter();
      if (!center || !Number.isFinite(center.lat) || !Number.isFinite(center.lng)) return;
      callbackRef.current?.({
        lat: center.lat,
        lng: center.lng,
        zoom: map.getZoom(),
      });
    } catch {
      // Map may already be tearing down
    }
  }, [map]);

  useEffect(() => {
    report();
  }, [report]);

  useMapEvents({
    moveend: report,
    zoomend: report,
  });
  return null;
}

/** Détecte les déplacements manuels de l’utilisateur pour proposer le recentrage du trajet. */
function MapPanListener({ enabled, onUserPan }) {
  useMapEvents({
    dragstart() {
      if (enabled && onUserPan) onUserPan();
    },
  });
  return null;
}

/** Permet à l’utilisateur de cliquer sur la carte pour définir un point de départ. */
function OriginPicker({ enabled, onPick }) {
  const map = useMap();
  useEffect(() => {
    const container = map.getContainer();
    if (!container) return undefined;
    container.style.cursor = enabled ? 'crosshair' : '';
    return () => { container.style.cursor = ''; };
  }, [map, enabled]);

  useMapEvents({
    click(event) {
      if (enabled && onPick) {
        onPick({ lat: event.latlng.lat, lng: event.latlng.lng });
      }
    },
  });
  return null;
}

function SelectableMarker({ station, icon, selected, opacity = 1, zIndexOffset, onSelect }) {
  const markerRef = useRef(null);

  useEffect(() => {
    const element = markerRef.current?.getElement();
    if (!element) return undefined;

    element.setAttribute('aria-label', station.name);
    element.dataset.stationId = station.id;
    const handleKeyDown = (event) => {
      if ((event.key !== 'Enter' && event.key !== ' ') || event.repeat) return;
      event.preventDefault();
      event.stopPropagation();
      onSelect(station.id);
    };

    element.addEventListener('keydown', handleKeyDown);
    return () => element.removeEventListener('keydown', handleKeyDown);
  }, [icon, onSelect, station.id]);

  return (
    <Marker
      ref={markerRef}
      position={[station.lat, station.lng]}
      icon={icon}
      opacity={opacity}
      zIndexOffset={zIndexOffset ?? (selected ? 1000 : 0)}
      title={station.name}
      alt={station.name}
      eventHandlers={{ click: () => onSelect(station.id) }}
    />
  );
}

/** Carte Leaflet : un marqueur par borne, générés avec .map(). */
export default function StationMap({
  stations,
  selectedId,
  onSelect,
  userLocation,
  theme = 'light',
  initialCamera = null,
  onCameraChange = null,
  onMap,
  offsetY = 0,
  route = null,
  routeOrigin = null,
  pickingOrigin = false,
  onPickOrigin = null,
  tripView = false,
  drivingMode = false,
  arrivedDestination = null,
  arrivedPaddingBottom = 220,
  vehiclePosition = null,
  followVehicle = false,
  recenterCount = 0,
  drivingPaddingTop = 104,
  drivingPaddingBottom = 180,
  routeDestinationId = null,
  routePaddingTopLeft = null,
  routePaddingBottomRight = null,
  refitKey = 0,
  allowAutoRefit = true,
  onUserPan = null,
}) {
  const [tileError, setTileError] = useState(false);
  const handleTileError = useCallback(() => setTileError(true), []);
  const handleTileLoad = useCallback(() => setTileError(false), []);

  const selected = stations.find((s) => s.id === selectedId) ?? null;
  const destinationId = routeDestinationId ?? selectedId;
  const activeFix = (drivingMode && vehiclePosition)
    ? vehiclePosition
    : (routeOrigin ?? userLocation);

  const startCenter = initialCamera && Number.isFinite(initialCamera.lat) && Number.isFinite(initialCamera.lng)
    ? [initialCamera.lat, initialCamera.lng]
    : TUNISIA_CENTER;
  const startZoom = initialCamera && Number.isFinite(initialCamera.zoom)
    ? initialCamera.zoom
    : 6;

  return (
    <MapContainer
      ref={onMap}
      center={startCenter}
      zoom={startZoom}
      zoomSnap={0.25}
      minZoom={5}
      maxBounds={TUNISIA_BOUNDS}
      maxBoundsViscosity={0.8}
      zoomControl={false}
      attributionControl={false}
      style={{ width: '100%', height: '100%' }}
    >
      <TileLayer
        url={OSM_TILE_URL}
        maxZoom={19}
        eventHandlers={{
          tileerror: handleTileError,
          tileload: handleTileLoad,
        }}
      />
      {tileError && (
        <div className="leaflet-tile-error-banner type-caption" role="status" aria-live="polite">
          Certaines tuiles de carte n’ont pas pu charger. Vérifiez votre connexion.
        </div>
      )}
      <ZoomControl position="topright" />
      {route?.coordinates?.length >= 2 && (
        <>
          <Polyline
            positions={route.coordinates}
            pathOptions={{
              color: readCssToken('--ev-green-900', '#005429'),
              weight: 10,
              opacity: 0.45,
              lineCap: 'round',
              lineJoin: 'round',
            }}
          />
          <Polyline
            positions={route.coordinates}
            pathOptions={{
              color: readCssToken('--color-primary', '#40E182'),
              weight: 5.5,
              opacity: 1,
              dashArray: route.fallback ? '8 10' : undefined,
              lineCap: 'round',
              lineJoin: 'round',
            }}
          />
        </>
      )}
      {stations.filter((station) => station.mapReady).map((station) => {
        const isDestination = tripView && station.id === destinationId;
        const isSelected = isDestination || (!tripView && station.id === selectedId);
        const type = isSelected
          ? 'selected'
          : PUBLIC_ACCESS.has(station.access)
            ? 'public'
            : 'restricted';
        const markerOpacity = tripView && !isDestination ? 0.32 : 1;
        const markerZIndex = isDestination ? 1200 : (isSelected ? 1000 : 0);
        return (
          <SelectableMarker
            key={station.id}
            station={station}
            icon={ICONS[type]}
            selected={isSelected}
            opacity={markerOpacity}
            zIndexOffset={markerZIndex}
            onSelect={onSelect}
          />
        );
      })}
      {activeFix && <UserCar3DLeafletLayer fix={activeFix} theme={theme} />}
      <FlyToSelected
        station={selected}
        offsetY={offsetY}
        disabled={Boolean(route) || tripView || drivingMode || Boolean(arrivedDestination)}
        skipInitialId={initialCamera ? selectedId : null}
      />
      <CameraTracker onCameraChange={onCameraChange} />
      <FitRouteBounds
        route={route}
        disabled={drivingMode || Boolean(arrivedDestination)}
        paddingTopLeft={routePaddingTopLeft}
        paddingBottomRight={routePaddingBottomRight}
        refitKey={refitKey}
        allowAutoRefit={allowAutoRefit}
      />
      <FollowVehicleCamera
        enabled={drivingMode}
        follow={followVehicle}
        position={vehiclePosition}
        recenterCount={recenterCount}
        paddingTop={drivingPaddingTop}
        paddingBottom={drivingPaddingBottom}
      />
      <FocusArrivalDestination
        destination={arrivedDestination}
        paddingBottom={arrivedPaddingBottom}
      />
      <MapResizeSync />
      <MapPanListener enabled={tripView || drivingMode} onUserPan={onUserPan} />
      <OriginPicker enabled={pickingOrigin && !drivingMode} onPick={onPickOrigin} />
    </MapContainer>
  );
}
