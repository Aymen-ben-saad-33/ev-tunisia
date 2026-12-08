import { useEffect, useRef } from 'react';
import './user-vehicle.css';
import {
  attachLeafletUserVehicle,
  attachMapLibreUserVehicle,
} from './userVehicleController.js';

/**
 * Les deux composants ne rendent rien dans React (`return null`) : le marqueur vit dans la
 * couche DOM de la carte. Un fix GPS ne provoque donc AUCUN re-render au-delà du parent qui
 * le possède ; l'interpolation tourne dans requestAnimationFrame, hors cycle React.
 *
 * `fix` : GeolocationPosition, { lat, lng, accuracy, heading, speed } ou [lat, lng].
 */
function useVehicleController(create, enabled, fix, deps) {
  const fixRef = useRef(fix);
  fixRef.current = fix;
  const controllerRef = useRef(null);

  // Cycle de vie : (re)création quand la carte, la taille ou l'image changent.
  useEffect(() => {
    if (!enabled) return undefined;
    const controller = create();
    controllerRef.current = controller;
    controller.update(fixRef.current); // rejoue le dernier fix sur le nouveau marqueur
    return () => {
      controller.destroy();
      controllerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, ...deps]);

  // Chaque nouveau fix : on pousse vers le tween, sans toucher au marqueur.
  useEffect(() => {
    controllerRef.current?.update(fix);
  }, [fix]);
}

/**
 * Leaflet 2D. À monter DANS <MapContainer> via un petit wrapper (voir StationMap.jsx) :
 *   <LeafletUserVehicleMarker L={L} map={useMap()} fix={userFix} />
 */
export function LeafletUserVehicleMarker({ L, map, fix, size = 72, imageSrc = null }) {
  useVehicleController(
    () => attachLeafletUserVehicle({ L, map, size, imageSrc }),
    Boolean(L && map),
    fix,
    [L, map, size, imageSrc],
  );
  return null;
}

/**
 * MapLibre 3D. `maplibre` = module maplibre-gl chargé dynamiquement par TripMap3D,
 * `map` = l'instance maplibregl.Map (en state, pas seulement en ref, pour déclencher l'effet).
 */
export function MapLibreUserVehicleMarker({ maplibre, map, fix, size = 88, imageSrc = null }) {
  useVehicleController(
    () => attachMapLibreUserVehicle({ maplibre, map, size, imageSrc }),
    Boolean(maplibre && map),
    fix,
    [maplibre, map, size, imageSrc],
  );
  return null;
}
