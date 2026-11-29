import { useEffect } from 'react';
import L from 'leaflet';
import { renderToStaticMarkup } from 'react-dom/server';
import { CircleMarker, MapContainer, Marker, TileLayer, ZoomControl, useMap } from 'react-leaflet';
import Pin, { PIN_SIZES } from './Pin.jsx';
import styles from './StationMap.module.css';

const TUNISIA_CENTER = [34.0, 9.5];
const TUNISIA_BOUNDS = [[29.0, 6.0], [39.0, 13.5]];

// Un divIcon par type : le HTML vient du composant <Pin />
const makeIcon = (type) => {
  const size = PIN_SIZES[type];
  return L.divIcon({ className: 'ev-pin', html: renderToStaticMarkup(<Pin type={type} />), iconSize: [size, size], iconAnchor: [size / 2, size / 2] });
};
const ICONS = { ac: makeIcon('ac'), fast: makeIcon('fast'), unknown: makeIcon('unknown'), selected: makeIcon('selected') };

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
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <ZoomControl position="topright" />
        {stations.filter((station) => station.hasLocation).map((station) => {
          const type = station.id === selectedId
            ? 'selected'
            : station.chargerType === 'AC'
              ? 'ac'
              : station.chargerType === 'DC' || station.chargerType === 'MIXED'
                ? 'fast'
                : 'unknown';
          return (
            <Marker
              key={station.id}
              position={[station.lat, station.lng]}
              icon={ICONS[type]}
              zIndexOffset={type === 'selected' ? 1000 : 0}
              title={station.name}
              alt={station.name}
              eventHandlers={{ click: () => onSelect(station.id) }}
            />
          );
        })}
        {userLocation && (
          <CircleMarker center={[userLocation.lat, userLocation.lng]} radius={8} pathOptions={{ className: 'user-location' }} />
        )}
        <FlyToSelected station={selected} offsetY={offsetY} />
      </MapContainer>
      <div className={`${styles.legend} type-body-s`} aria-label="Légende de la carte">
        <span className={styles.item}><span className={`${styles.swatch} ${styles.ac}`} />AC</span>
        <span className={styles.item}><span className={`${styles.swatch} ${styles.fast}`} />DC / Mixte</span>
        <span className={styles.item}><span className={`${styles.swatch} ${styles.selected}`} />Sélectionnée</span>
      </div>
    </>
  );
}
