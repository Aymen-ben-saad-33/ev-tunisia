import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { renderToStaticMarkup } from 'react-dom/server';
import { CircleMarker, MapContainer, Marker, TileLayer, ZoomControl, useMap } from 'react-leaflet';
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
function FlyToSelected({ station, offsetY }) {
  const map = useMap();
  useEffect(() => {
    if (!station) return;
    const zoom = Math.max(map.getZoom(), 10);
    const target = map.unproject(map.project([station.lat, station.lng], zoom).add([0, offsetY]), zoom);
    map.flyTo(target, zoom, { duration: 0.8 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [station?.id]);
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
export default function StationMap({ stations, selectedId, onSelect, userLocation, onMap, offsetY = 0 }) {
  const selected = stations.find((s) => s.id === selectedId) ?? null;
  return (
    <>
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
        {stations.filter((station) => station.mapReady).map((station) => {
          const type = station.id === selectedId
            ? 'selected'
            : PUBLIC_ACCESS.has(station.access)
              ? 'public'
              : 'restricted';
          return <SelectableMarker key={station.id} station={station} icon={ICONS[type]} selected={type === 'selected'} onSelect={onSelect} />;
        })}
        {userLocation && (
          <CircleMarker center={[userLocation.lat, userLocation.lng]} radius={8} pathOptions={{ className: 'user-location' }} />
        )}
        <FlyToSelected station={selected} offsetY={offsetY} />
      </MapContainer>
    </>
  );
}
