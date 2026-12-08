import {
  accuracyToPixels,
  createFixTween,
  describeUserVehicleFr,
  metersPerPixel,
  normalizeFix,
  resolveHeading,
} from '../../features/navigation/domain/userVehicle.js';
import { createUserVehicleElement } from './userVehicleElement.js';

/*
 * Ce module n'importe NI leaflet NI maplibre-gl : la bibliothèque est injectée par l'appelant.
 * Ainsi le chunk TripMap3D (~1,1 Mo) n'embarque pas Leaflet et inversement, et la règle
 * « un seul moteur de carte actif » de l'architecture est préservée.
 */

/* ------------------------------------------------------------- adaptateurs */

function leafletAdapter({ L, map, element, size }) {
  let marker = null;
  return {
    tileSize: 256,
    place(lat, lng) {
      if (marker) {
        marker.setLatLng([lat, lng]);
        return;
      }
      marker = L.marker([lat, lng], {
        icon: L.divIcon({
          className: 'uvm-leaflet-icon', // remplace la classe par défaut (boîte blanche)
          html: element,
          iconSize: [size, size],
          iconAnchor: [size / 2, size / 2],
        }),
        interactive: false,
        keyboard: false,
        zIndexOffset: 1000,
      }).addTo(map);
    },
    zoom: () => map.getZoom(),
    onZoom(cb) {
      map.on('zoom zoomend', cb);
      return () => map.off('zoom zoomend', cb);
    },
    remove() {
      marker?.remove();
      marker = null;
    },
  };
}

function maplibreAdapter({ maplibre, map, element }) {
  let marker = null;
  return {
    tileSize: 512, // le zoom MapLibre est décalé de 1 par rapport à Leaflet
    place(lat, lng, heading) {
      if (marker) {
        marker.setRotation(heading).setLngLat([lng, lat]);
        return;
      }
      marker = new maplibre.Marker({
        element,
        anchor: 'center',
        // Couché sur le plan de la carte : s'incline avec le pitch et suit le bearing de la caméra.
        rotationAlignment: 'map',
        pitchAlignment: 'map',
        subpixelPositioning: true, // évite le « crantage » au pixel près pendant le glissement
      })
        .setLngLat([lng, lat])
        .setRotation(heading)
        .addTo(map);
    },
    zoom: () => map.getZoom(),
    onZoom(cb) {
      map.on('zoom', cb);
      return () => map.off('zoom', cb);
    },
    remove() {
      marker?.remove();
      marker = null;
    },
  };
}

/* ----------------------------------------------------------------- pilote */

function createDriver({ rotateInternally, size, imageSrc, buildAdapter }) {
  const ui = createUserVehicleElement({ size, imageSrc, rotateInternally });
  const adapter = buildAdapter(ui.element);

  let anchor = null;
  let lastHeading = 0;
  let headingKnown = false;
  let accuracy = null;
  let lastLat = null;
  let lastKey = '';

  // Appelé à chaque frame pendant ~1 s après un fix : uniquement des écritures de style,
  // aucune lecture de layout, aucun setState React.
  const tween = createFixTween(({ lat, lng, heading }) => {
    lastLat = lat;
    adapter.place(lat, lng, heading);
    ui.setHeading(heading);
  });

  const refreshAccuracy = () => {
    if (accuracy == null || lastLat == null) {
      ui.setAccuracyPx(null);
      return;
    }
    const mpp = metersPerPixel(lastLat, adapter.zoom(), adapter.tileSize);
    ui.setAccuracyPx(accuracyToPixels(accuracy, mpp));
  };
  const offZoom = adapter.onZoom(refreshAccuracy);

  return {
    /** Accepte un GeolocationPosition, { lat, lng, accuracy, heading, speed } ou [lat, lng]. */
    update(raw) {
      const fix = normalizeFix(raw);
      if (!fix) return;

      const key = `${fix.lat}|${fix.lng}|${fix.heading}|${fix.accuracy}|${fix.timestamp}`;
      if (key === lastKey) return; // le parent a re-rendu avec le même fix
      lastKey = key;

      const resolved = resolveHeading({ anchor, fix, lastHeading });
      anchor = resolved.anchor;
      lastHeading = resolved.heading;
      headingKnown = headingKnown || resolved.known;
      accuracy = fix.accuracy;

      tween.push({ lat: fix.lat, lng: fix.lng, heading: lastHeading });
      refreshAccuracy();
      ui.setLabel(
        describeUserVehicleFr({ heading: headingKnown ? lastHeading : null, accuracy }),
      );
    },
    destroy() {
      tween.stop();
      offZoom();
      adapter.remove();
      ui.destroy();
    },
  };
}

/* ------------------------------------------------------------ API publique */

/** Leaflet 2D. `L` = le module leaflet déjà importé par StationMap.jsx. */
export function attachLeafletUserVehicle({ L, map, size = 72, imageSrc = null }) {
  return createDriver({
    rotateInternally: true,
    size,
    imageSrc,
    buildAdapter: (element) => leafletAdapter({ L, map, element, size }),
  });
}

/** MapLibre 3D. `maplibre` = le module maplibre-gl déjà chargé (import dynamique) par TripMap3D. */
export function attachMapLibreUserVehicle({ maplibre, map, size = 88, imageSrc = null }) {
  return createDriver({
    rotateInternally: false,
    size,
    imageSrc,
    buildAdapter: (element) => maplibreAdapter({ maplibre, map, element }),
  });
}
