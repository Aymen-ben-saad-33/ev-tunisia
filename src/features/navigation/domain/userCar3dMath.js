import { metersPerPixel, normalizeAngle } from './userVehicle.js';

export const CAR_LENGTH_METERS = 4.4;

/**
 * Calibrated orientation constants for `public/assets/models/ev-tunisia-car.glb`.
 * Transform: T(mercator) * S(s, -s, s) * Rx(PI/2) * Ry(yaw)
 * With YAW_SIGN = -1, clockwise compass heading (0=N, 90=E, 180=S, 270=W) rotates clockwise on the map.
 * MODEL_YAW_OFFSET is calibrated (0 or Math.PI) so the car's nose points along travel direction.
 */
export const MODEL_YAW_OFFSET = Math.PI;
export const YAW_SIGN = -1;

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

/**
 * Computes visualScale so the 4.4 m 3D car stays ~90–120 px long across zooms 15–19.
 */
export function computeCarVisualScale({
  lat,
  zoom,
  targetPx = 104,
  carLengthMeters = CAR_LENGTH_METERS,
  minScale = 1,
  maxScale = 40,
}) {
  if (!Number.isFinite(lat) || !Number.isFinite(zoom)) return minScale;
  const mpp = metersPerPixel(lat, zoom, 512);
  if (!Number.isFinite(mpp) || mpp <= 0) return minScale;
  return clamp((targetPx * mpp) / carLengthMeters, minScale, maxScale);
}

/**
 * Converts a compass heading in degrees (0° = North, clockwise) to model Ry yaw in radians.
 */
export function headingToModelYawRad(
  headingDeg,
  { yawOffset = MODEL_YAW_OFFSET, yawSign = YAW_SIGN } = {},
) {
  const deg = Number.isFinite(headingDeg) ? normalizeAngle(headingDeg) : 0;
  return yawOffset + yawSign * ((deg * Math.PI) / 180);
}

/**
 * Clamps the true metric GPS accuracy radius to [carFootprint * 1.2, 150 m].
 * Returns null when accuracy is missing or invalid.
 */
export function computeAccuracyRingRadiusMeters({
  accuracyMeters,
  visualScale = 1,
  carLengthMeters = CAR_LENGTH_METERS,
  minFactor = 1.2,
  maxMeters = 150,
}) {
  if (!Number.isFinite(accuracyMeters) || accuracyMeters <= 0) return null;
  const footprintRadiusM = (carLengthMeters * Math.max(1, visualScale)) / 2;
  const minRadiusM = footprintRadiusM * minFactor;
  return clamp(accuracyMeters, minRadiusM, Math.max(minRadiusM, maxMeters));
}
