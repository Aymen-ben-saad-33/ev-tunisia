import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { renderToStaticMarkup } from 'react-dom/server';
import { CircleMarker, MapContainer, Marker, Polyline, TileLayer, ZoomControl, useMap, useMapEvents } from 'react-leaflet';
import Pin, { PIN_TARGET_SIZE } from './Pin.jsx';

const TUNISIA_CENTER = [34.0, 9.5];
const TUNISIA_BOUNDS = [[29.0, 6.0], [39.0, 13.5]];
const PUBLIC_ACCESS = new Set(['public', 'public_operator_listed']);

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
function FlyToSelected({ station, offsetY, disabled }) {
  const map = useMap();
  useEffect(() => {
    if (!station || disabled) return;
    const zoom = Math.max(map.getZoom(), 10);
    const target = map.unproject(map.project([station.lat, station.lng], zoom).add([0, offsetY]), zoom);
    map.flyTo(target, zoom, { duration: 0.8 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [station?.id, disabled]);
  return null;
}

/** Ajuste le cadrage de la carte pour afficher l’ensemble de l’itinéraire. */
function FitRouteBounds({ route }) {
  const map = useMap();
  useEffect(() => {
    if (!route?.coordinates?.length) return;
    const bounds = L.latLngBounds(route.coordinates);
    if (!bounds.isValid()) return;
    map.fitBounds(bounds, {
      paddingTopLeft: [48, 128],
      paddingBottomRight: [48, 220],
      maxZoom: 14,
      animate: true,
    });
  }, [map, route]);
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

function SelectableMarker({ station, icon, selected, onSelect }) {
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
      zIndexOffset={selected ? 1000 : 0}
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
  onMap,
  offsetY = 0,
  route = null,
  routeOrigin = null,
  pickingOrigin = false,
  onPickOrigin = null,
}) {
  const selected = stations.find((s) => s.id === selectedId) ?? null;
  const activeOrigin = routeOrigin ?? userLocation;
  return (
    <MapContainer
      ref={onMap}
      center={TUNISIA_CENTER}
      zoom={6}
      minZoom={5}
      maxBounds={TUNISIA_BOUNDS}
      maxBoundsViscosity={0.8}
      zoomControl={false}
      style={{ width: '100%', height: '100%' }}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · Certaines positions : <a href="https://openchargemap.org" target="_blank" rel="noopener noreferrer">Open Charge Map Contributors</a> (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>)'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <ZoomControl position="topright" />
      {route?.coordinates?.length >= 2 && (
        <>
          <Polyline
            positions={route.coordinates}
            pathOptions={{
              color: '#084C26',
              weight: 9,
              opacity: 0.35,
              lineCap: 'round',
              lineJoin: 'round',
            }}
          />
          <Polyline
            positions={route.coordinates}
            pathOptions={{
              color: '#40E182',
              weight: 5,
              opacity: 0.95,
              dashArray: route.fallback ? '8 8' : undefined,
              lineCap: 'round',
              lineJoin: 'round',
            }}
          />
        </>
      )}
      {stations.filter((station) => station.mapReady).map((station) => {
        const type = station.id === selectedId
          ? 'selected'
          : PUBLIC_ACCESS.has(station.access)
            ? 'public'
            : 'restricted';
        return <SelectableMarker key={station.id} station={station} icon={ICONS[type]} selected={type === 'selected'} onSelect={onSelect} />;
      })}
      {activeOrigin && (
        <CircleMarker center={[activeOrigin.lat, activeOrigin.lng]} radius={8} pathOptions={{ className: 'user-location' }} />
      )}
      <FlyToSelected station={selected} offsetY={offsetY} disabled={Boolean(route)} />
      <FitRouteBounds route={route} />
      <OriginPicker enabled={pickingOrigin} onPick={onPickOrigin} />
    </MapContainer>
  );
}
