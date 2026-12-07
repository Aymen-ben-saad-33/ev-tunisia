import { routeToGeoJSON } from '../domain/camera.js';

export const OPENFREEMAP_STYLES = {
  light: 'https://tiles.openfreemap.org/styles/liberty',
  dark: 'https://tiles.openfreemap.org/styles/dark',
};

export const ROUTE_SOURCE_ID = 'ev-tunisia-route';
export const ROUTE_CASING_LAYER_ID = 'ev-tunisia-route-casing';
export const ROUTE_CORE_LAYER_ID = 'ev-tunisia-route-core';
export const DARK_BUILDINGS_LAYER_ID = 'ev-tunisia-buildings-3d-dark';

const EV_ROUTE_CORE_COLOR = '#40E182';
const EV_ROUTE_CASING_LIGHT = '#084C26';
const EV_ROUTE_CASING_DARK = '#0D7A3E';

export function getMapStyleUrl(theme) {
  return theme === 'dark' ? OPENFREEMAP_STYLES.dark : OPENFREEMAP_STYLES.light;
}

let cachedWebGLSupport = null;

/**
 * Safely checks whether the current browser environment can create a WebGL rendering context.
 * Returns false without throwing in SSR or non-WebGL environments so Leaflet fallback engages cleanly.
 * Result is cached in browser sessions to avoid creating temporary WebGL contexts on every route visit.
 */
export function isWebGLSupported() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (cachedWebGLSupport !== null) return cachedWebGLSupport;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2')
      || canvas.getContext('webgl')
      || canvas.getContext('experimental-webgl');
    if (!gl) {
      cachedWebGLSupport = false;
      return false;
    }
    // Release the probe context immediately so we do not consume a WebGL slot
    const loseExt = gl.getExtension?.('WEBGL_lose_context');
    loseExt?.loseContext?.();
    cachedWebGLSupport = true;
    return true;
  } catch {
    cachedWebGLSupport = false;
    return false;
  }
}

/**
 * Finds the first symbol/label layer that appears AFTER all road line layers so EV Tunisia
 * route lines render cleanly ABOVE road asphalt and UNDER street/city labels in both light & dark styles.
 */
export function findFirstLabelLayerId(map) {
  const layers = map?.getStyle?.()?.layers;
  if (!Array.isArray(layers)) return undefined;
  let lastRoadLineIndex = -1;
  for (let i = 0; i < layers.length; i += 1) {
    const layer = layers[i];
    if (layer.type === 'line' && /road|highway|transport|bridge|tunnel|motorway|trunk|primary|street/i.test(layer.id)) {
      lastRoadLineIndex = i;
    }
  }
  const afterRoads = layers.slice(lastRoadLineIndex + 1);
  const labelLayer = afterRoads.find((layer) => layer.type === 'symbol' && layer.layout?.['text-field'])
    ?? afterRoads.find((layer) => layer.type === 'symbol');
  return labelLayer?.id;
}

/**
 * Attaches/updates real-data dark 3D buildings, subtle horizon sky blend, and EV Tunisia route layers.
 * Idempotent: safe to call on initial `load`, `style.load`, theme switches, and route updates.
 */
export function applyEvTunisiaStyleEnhancements(map, { theme = 'light', route = null } = {}) {
  if (!map || !map.getStyle?.()?.layers?.length) return;

  const isDark = theme === 'dark';
  const beforeLabelId = findFirstLabelLayerId(map);

  // 1. Subtle horizon fog / sky blend matching EV Tunisia theme background
  try {
    if (typeof map.setSky === 'function') {
      map.setSky({
        'sky-color': isDark ? '#141716' : '#EBF3EE',
        'sky-horizon-blend': 0.55,
        'horizon-color': isDark ? '#1E2320' : '#F4F6F5',
        'horizon-fog-blend': 0.75,
        'fog-color': isDark ? '#181B1A' : '#F4F6F5',
        'fog-ground-blend': 0.5,
      });
    }
  } catch {
    // Sky API is optional enhancement; ignore if unsupported by GPU/style
  }

  // 2. Real OSM 3D building extrusions in dark mode (OpenFreeMap liberty already ships `building-3d`)
  if (isDark && map.getSource('openmaptiles') && !map.getLayer('building-3d') && !map.getLayer(DARK_BUILDINGS_LAYER_ID)) {
    try {
      map.addLayer(
        {
          id: DARK_BUILDINGS_LAYER_ID,
          type: 'fill-extrusion',
          source: 'openmaptiles',
          'source-layer': 'building',
          minzoom: 14,
          filter: ['!', ['has', 'hide_3d']],
          paint: {
            'fill-extrusion-base': ['get', 'render_min_height'],
            'fill-extrusion-height': ['get', 'render_height'],
            'fill-extrusion-color': '#2E3531',
            'fill-extrusion-opacity': 0.82,
          },
        },
        beforeLabelId
      );
    } catch {
      // Ignore if vector source schema differs
    }
  }

  // 3. EV Tunisia GeoJSON route source + casing + #40E182 core under street labels
  const geojson = routeToGeoJSON(route);
  const existingSource = map.getSource(ROUTE_SOURCE_ID);

  if (existingSource) {
    existingSource.setData(geojson);
  } else {
    map.addSource(ROUTE_SOURCE_ID, {
      type: 'geojson',
      data: geojson,
    });
  }

  if (!map.getLayer(ROUTE_CASING_LAYER_ID)) {
    map.addLayer(
      {
        id: ROUTE_CASING_LAYER_ID,
        type: 'line',
        source: ROUTE_SOURCE_ID,
        layout: {
          'line-join': 'round',
          'line-cap': 'round',
        },
        paint: {
          'line-color': isDark ? EV_ROUTE_CASING_DARK : EV_ROUTE_CASING_LIGHT,
          'line-width': [
            'interpolate',
            ['linear'],
            ['zoom'],
            10, 10,
            14, 14,
            17, 22,
          ],
          'line-opacity': isDark ? 0.85 : 0.65,
        },
      },
      beforeLabelId
    );
  } else {
    map.setPaintProperty(
      ROUTE_CASING_LAYER_ID,
      'line-color',
      isDark ? EV_ROUTE_CASING_DARK : EV_ROUTE_CASING_LIGHT
    );
  }

  if (!map.getLayer(ROUTE_CORE_LAYER_ID)) {
    map.addLayer(
      {
        id: ROUTE_CORE_LAYER_ID,
        type: 'line',
        source: ROUTE_SOURCE_ID,
        layout: {
          'line-join': 'round',
          'line-cap': 'round',
        },
        paint: {
          'line-color': EV_ROUTE_CORE_COLOR,
          'line-width': [
            'interpolate',
            ['linear'],
            ['zoom'],
            10, 6,
            14, 8.5,
            17, 13,
          ],
          'line-opacity': 1,
        },
      },
      beforeLabelId
    );
  }

  map.setPaintProperty(
    ROUTE_CORE_LAYER_ID,
    'line-dasharray',
    route?.fallback ? [2, 2] : undefined
  );
}
