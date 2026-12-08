import { haversineMeters } from '../../bornes/domain/navigation.js';

export const OVERVIEW_PITCH_DEG = 20;
export const DRIVING_PITCH_DEG = 60;
export const ARRIVAL_PITCH_DEG = 45;
export const CAMERA_MIN_UPDATE_INTERVAL_MS = 400;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

/**
 * Converts a Leaflet 2D camera (256px tile scale) to a pixel-matched MapLibre 3D camera
 * (512px tile scale: maplibreZoom = leafletZoom - 1) starting flat at pitch 0, bearing 0.
 */
export function leafletToMapLibreCamera(camera) {
  if (!camera || !Number.isFinite(camera.lat) || !Number.isFinite(camera.lng)) return null;
  const zoom = Number.isFinite(camera.zoom) ? clamp(camera.zoom - 1, 4, 19) : 12;
  return {
    lat: camera.lat,
    lng: camera.lng,
    zoom,
    pitch: 0,
    bearing: 0,
  };
}

/**
 * Converts a MapLibre 3D camera (512px tile scale) back to a pixel-matched Leaflet 2D camera
 * (256px tile scale: leafletZoom = maplibreZoom + 1).
 */
export function mapLibreToLeafletCamera(camera) {
  if (!camera || !Number.isFinite(camera.lat) || !Number.isFinite(camera.lng)) return null;
  const zoom = Number.isFinite(camera.zoom) ? clamp(camera.zoom + 1, 5, 19) : 13;
  return {
    lat: camera.lat,
    lng: camera.lng,
    zoom,
  };
}

/** Normalizes any bearing in degrees into [0, 360). */
export function normalizeBearing(deg) {
  if (!Number.isFinite(deg)) return 0;
  return ((deg % 360) + 360) % 360;
}

/** Returns shortest signed angular delta in (-180, 180] from `fromDeg` to `toDeg`. */
export function shortestAngleDelta(fromDeg, toDeg) {
  if (!Number.isFinite(fromDeg) || !Number.isFinite(toDeg)) return 0;
  const diff = ((toDeg - fromDeg + 540) % 360) - 180;
  return diff === -180 ? 180 : diff;
}

/**
 * Smooths heading transitions and suppresses noisy GPS compass jitter when slow or inaccurate.
 * Holds `currentBearing` steady if `targetBearing` is unavailable (e.g., GPS loss).
 */
export function smoothBearing({
  currentBearing = 0,
  targetBearing = null,
  speedMps = null,
  accuracyMeters = null,
} = {}) {
  const safeCurrent = normalizeBearing(currentBearing);
  if (!Number.isFinite(targetBearing)) return safeCurrent;

  const safeTarget = normalizeBearing(targetBearing);
  const delta = shortestAngleDelta(safeCurrent, safeTarget);
  const absDelta = Math.abs(delta);

  const isSlowOrStationary = Number.isFinite(speedMps) && speedMps < 2;
  const isInaccurate = Number.isFinite(accuracyMeters) && accuracyMeters > 50;

  if ((isSlowOrStationary || isInaccurate) && absDelta < 6) {
    return safeCurrent;
  }

  // Blend smoothly to avoid abrupt camera whips when GPS heading jumps
  const factor = isInaccurate ? 0.35 : 0.65;
  return normalizeBearing(safeCurrent + delta * factor);
}

/**
 * Computes driving zoom adapted to vehicle speed and GPS accuracy.
 * Keeps highway look-ahead wide and caps zoom when GPS accuracy is poor.
 */
export function computeDrivingZoom({ speedMps = null, accuracyMeters = null } = {}) {
  let zoom = 17.0;
  if (Number.isFinite(speedMps) && speedMps >= 0) {
    const speedKmh = speedMps * 3.6;
    if (speedKmh > 75) zoom = 15.6;
    else if (speedKmh >= 35) zoom = 16.4;
    else zoom = 17.2;
  }

  if (Number.isFinite(accuracyMeters) && accuracyMeters > 60) {
    zoom = Math.min(zoom, 15.8);
  }
  return zoom;
}

/**
 * Computes MapLibre camera padding so the vehicle focal point sits near bottom-center
 * (~74% down the open road corridor) without ever exceeding the viewport height.
 */
export function computeDrivingPadding({
  viewportHeight = 800,
  topPanelHeight = 84,
  bottomPanelHeight = 140,
} = {}) {
  const safeVH = Math.max(240, viewportHeight);
  const maxTotalPad = Math.floor(safeVH * 0.82);

  const baseTop = Math.max(0, topPanelHeight) + 12;
  const baseBottom = Math.max(0, bottomPanelHeight) + 20;
  const openCorridor = Math.max(80, safeVH - baseTop - baseBottom);

  // Pushing top padding down by ~48% of the open corridor anchors the focal point near 74% down
  let top = Math.round(baseTop + openCorridor * 0.48);
  let bottom = Math.round(baseBottom);

  if (top + bottom > maxTotalPad) {
    const scale = maxTotalPad / (top + bottom);
    top = Math.floor(top * scale);
    bottom = Math.floor(bottom * scale);
  }

  return { top, bottom, left: 16, right: 16 };
}

/**
 * Decides whether a throttled driving camera update should fire, preventing micro-jitter.
 */
export function shouldApplyCameraUpdate({
  prevCenter = null,
  nextCenter = null,
  prevBearing = 0,
  nextBearing = 0,
  prevZoom = 16,
  nextZoom = 16,
  elapsedMs = CAMERA_MIN_UPDATE_INTERVAL_MS,
  force = false,
} = {}) {
  if (!nextCenter || !Number.isFinite(nextCenter.lat) || !Number.isFinite(nextCenter.lng)) {
    return false;
  }
  if (force || !prevCenter) return true;
  if (elapsedMs < CAMERA_MIN_UPDATE_INTERVAL_MS) return false;

  const movedMeters = haversineMeters(prevCenter, nextCenter);
  const bearingDelta = Math.abs(shortestAngleDelta(prevBearing, nextBearing));
  const zoomDelta = Math.abs(nextZoom - prevZoom);

  return movedMeters >= 3 || bearingDelta >= 4 || zoomDelta >= 0.25;
}

/** Converts Leaflet [lat, lng] route coordinates to a GeoJSON Feature<LineString> ([lng, lat]). */
export function routeToGeoJSON(route) {
  const coords = Array.isArray(route?.coordinates)
    ? route.coordinates
      .filter((pt) => Array.isArray(pt) && pt.length >= 2 && Number.isFinite(pt[0]) && Number.isFinite(pt[1]))
      .map(([lat, lng]) => [lng, lat])
    : [];

  return {
    type: 'Feature',
    properties: {
      fallback: Boolean(route?.fallback),
    },
    geometry: {
      type: 'LineString',
      coordinates: coords,
    },
  };
}
