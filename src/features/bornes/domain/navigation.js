import { formatDistance } from '../../../shared/utils/format.js';

const EARTH_RADIUS_M = 6371000;
const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

export const OFF_ROUTE_DISTANCE_M = 60;
export const OFF_ROUTE_SUSTAINED_MS = 8000;
export const OFF_ROUTE_MAX_ACCURACY_M = 100;
export const ARRIVAL_DISTANCE_M = 50;
export const ARRIVAL_MAX_ACCURACY_M = 75;

/** Great-circle distance in meters between two { lat, lng } points. */
export function haversineMeters(a, b) {
  if (!a || !b) return Number.POSITIVE_INFINITY;
  const dLat = (b.lat - a.lat) * DEG_TO_RAD;
  const dLng = (b.lng - a.lng) * DEG_TO_RAD;
  const lat1 = a.lat * DEG_TO_RAD;
  const lat2 = b.lat * DEG_TO_RAD;
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h = sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLng * sinLng;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Compass bearing in degrees [0, 360) from point A to point B, or null if coincident. */
export function computeBearingDeg(from, to) {
  if (!from || !to) return null;
  if (haversineMeters(from, to) < 1) return null;
  const lat1 = from.lat * DEG_TO_RAD;
  const lat2 = to.lat * DEG_TO_RAD;
  const dLng = (to.lng - from.lng) * DEG_TO_RAD;
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return ((Math.atan2(y, x) * RAD_TO_DEG) + 360) % 360;
}

/** Projects a point onto a Leaflet polyline [[lat, lng], ...] in meters. */
export function projectPointOnPolyline(point, coordinates) {
  if (!point || !Array.isArray(coordinates) || coordinates.length < 2) {
    return null;
  }

  const refLatRad = point.lat * DEG_TO_RAD;
  const metersPerDegLat = 111320;
  const metersPerDegLng = Math.max(1, 111320 * Math.cos(refLatRad));

  const toXY = (lat, lng) => ({
    x: (lng - point.lng) * metersPerDegLng,
    y: (lat - point.lat) * metersPerDegLat,
  });

  let totalMeters = 0;
  let bestDistSq = Number.POSITIVE_INFINITY;
  let bestSegmentIndex = 0;
  let bestT = 0;
  let bestTraveledMeters = 0;
  let bestClosestPoint = { lat: coordinates[0][0], lng: coordinates[0][1] };

  for (let i = 0; i < coordinates.length - 1; i += 1) {
    const [latA, lngA] = coordinates[i];
    const [latB, lngB] = coordinates[i + 1];
    const segLen = haversineMeters({ lat: latA, lng: lngA }, { lat: latB, lng: lngB });

    const a = toXY(latA, lngA);
    const b = toXY(latB, lngB);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const lenSq = dx * dx + dy * dy;

    let t = 0;
    if (lenSq > 1e-9) {
      // Point is at origin (0, 0) in local XY coordinates
      t = Math.max(0, Math.min(1, (-(a.x * dx + a.y * dy)) / lenSq));
    }

    const projX = a.x + t * dx;
    const projY = a.y + t * dy;
    const distSq = projX * projX + projY * projY;

    if (distSq < bestDistSq) {
      bestDistSq = distSq;
      bestSegmentIndex = i;
      bestT = t;
      bestTraveledMeters = totalMeters + segLen * t;
      bestClosestPoint = {
        lat: latA + t * (latB - latA),
        lng: lngA + t * (lngB - lngA),
      };
    }

    totalMeters += segLen;
  }

  const segStart = { lat: coordinates[bestSegmentIndex][0], lng: coordinates[bestSegmentIndex][1] };
  const segEnd = { lat: coordinates[bestSegmentIndex + 1][0], lng: coordinates[bestSegmentIndex + 1][1] };
  const segmentBearingDeg = computeBearingDeg(segStart, segEnd);

  const remainingMeters = Math.max(0, totalMeters - bestTraveledMeters);

  return {
    closestPoint: bestClosestPoint,
    segmentIndex: bestSegmentIndex,
    t: bestT,
    distanceFromRouteMeters: Math.sqrt(bestDistSq),
    traveledMeters: bestTraveledMeters,
    remainingMeters,
    totalMeters,
    segmentBearingDeg,
  };
}

function formatFrenchOrdinal(exitNumber) {
  if (!Number.isInteger(exitNumber) || exitNumber < 1) return null;
  return exitNumber === 1 ? '1re' : `${exitNumber}e`;
}

function iconForModifier(modifier) {
  switch (modifier) {
    case 'uturn': return 'turn_uturn';
    case 'sharp right':
    case 'right': return 'turn_right';
    case 'slight right': return 'turn_slight_right';
    case 'sharp left':
    case 'left': return 'turn_left';
    case 'slight left': return 'turn_slight_left';
    default: return 'turn_straight';
  }
}

/**
 * Converts a single real OSRM step object into a French maneuver instruction + EV Tunisia icon.
 * Never invents steps: returns null when the input step has no maneuver data.
 */
export function formatManeuver(step) {
  const maneuver = step?.maneuver;
  if (!maneuver || typeof maneuver.type !== 'string') return null;

  const type = maneuver.type;
  const modifier = maneuver.modifier ?? '';
  const exit = maneuver.exit;
  const roadName = typeof step.name === 'string' && step.name.trim() ? step.name.trim() : null;
  const location = Array.isArray(maneuver.location) && maneuver.location.length === 2
    ? { lat: maneuver.location[1], lng: maneuver.location[0] }
    : null;

  let instruction = 'Continuez tout droit';
  let icon = iconForModifier(modifier);

  if (type === 'arrive') {
    instruction = 'Vous êtes arrivé à destination';
    icon = 'flag';
  } else if (type === 'depart') {
    instruction = 'Prenez la route indiquée';
    icon = 'turn_straight';
  } else if (type === 'roundabout' || type === 'rotary' || type === 'roundabout turn') {
    const ordinal = formatFrenchOrdinal(exit);
    instruction = ordinal
      ? `Au rond-point, prenez la ${ordinal} sortie`
      : 'Traversez le rond-point';
    icon = 'roundabout';
  } else if (type === 'exit roundabout' || type === 'exit rotary') {
    instruction = 'Quittez le rond-point';
    icon = 'roundabout';
  } else if (type === 'off ramp') {
    if (modifier.includes('right')) {
      instruction = 'Prenez la sortie à droite';
      icon = 'turn_slight_right';
    } else if (modifier.includes('left')) {
      instruction = 'Prenez la sortie à gauche';
      icon = 'turn_slight_left';
    } else {
      instruction = 'Prenez la sortie indiquée';
      icon = 'turn_slight_right';
    }
  } else if (type === 'on ramp') {
    instruction = 'Empruntez la bretelle d’accès';
    icon = iconForModifier(modifier);
  } else if (type === 'merge') {
    instruction = 'Insérez-vous dans la circulation';
    icon = iconForModifier(modifier);
  } else if (type === 'fork') {
    if (modifier.includes('right')) {
      instruction = 'Restez à droite';
      icon = 'turn_slight_right';
    } else if (modifier.includes('left')) {
      instruction = 'Restez à gauche';
      icon = 'turn_slight_left';
    } else {
      instruction = 'Continuez tout droit';
      icon = 'turn_straight';
    }
  } else {
    // turn, end of road, continue, new name, notification
    switch (modifier) {
      case 'uturn':
        instruction = 'Faites demi-tour';
        break;
      case 'sharp right':
        instruction = 'Tournez franchement à droite';
        break;
      case 'right':
        instruction = 'Tournez à droite';
        break;
      case 'slight right':
        instruction = 'Serrez à droite';
        break;
      case 'sharp left':
        instruction = 'Tournez franchement à gauche';
        break;
      case 'left':
        instruction = 'Tournez à gauche';
        break;
      case 'slight left':
        instruction = 'Serrez à gauche';
        break;
      default:
        instruction = 'Continuez tout droit';
        icon = 'turn_straight';
        break;
    }
  }

  return {
    type,
    modifier,
    icon,
    instruction,
    roadName,
    distanceMeters: Number.isFinite(step.distance) ? step.distance : 0,
    durationSeconds: Number.isFinite(step.duration) ? step.duration : 0,
    location,
  };
}

/** Builds normalized French steps with cumulative start distances along the route. */
export function buildRouteSteps(route) {
  if (!route || route.fallback || !Array.isArray(route.steps) || route.steps.length === 0) {
    return [];
  }

  let cumulativeMeters = 0;
  const formatted = [];

  for (let i = 0; i < route.steps.length; i += 1) {
    const raw = route.steps[i];
    const step = formatManeuver(raw);
    if (!step) continue;
    formatted.push({
      ...step,
      index: formatted.length,
      startMeters: cumulativeMeters,
      endMeters: cumulativeMeters + step.distanceMeters,
    });
    cumulativeMeters += step.distanceMeters;
  }

  return formatted;
}

/** Formats a step distance cleanly in French (e.g. "30 m", "250 m", "1,4 km"). */
export function formatStepDistance(meters) {
  if (!Number.isFinite(meters) || meters < 0) return '';
  if (meters < 50) {
    const rounded = Math.max(10, Math.round(meters / 10) * 10);
    return `${rounded} m`;
  }
  if (meters < 1000) {
    const rounded = Math.round(meters / 50) * 50;
    if (rounded >= 1000) return '1 km';
    return `${rounded} m`;
  }
  return formatDistance(meters / 1000);
}

/**
 * Computes real-time route progress, remaining distance/duration, and next real OSRM maneuver.
 */
export function computeNavigationProgress({ position, route, steps }) {
  if (!route?.coordinates?.length) return null;

  const normalizedSteps = Array.isArray(steps) ? steps : buildRouteSteps(route);

  // If no live GPS position yet, return initial route totals cleanly
  if (!position || !Number.isFinite(position.lat) || !Number.isFinite(position.lng)) {
    const initialStep = normalizedSteps.length > 1 && normalizedSteps[0].type === 'depart'
      ? normalizedSteps[1]
      : (normalizedSteps[0] ?? null);
    const initialDistanceToNext = initialStep
      ? initialStep.startMeters
      : null;

    return {
      snappedPoint: null,
      distanceFromRouteMeters: 0,
      traveledMeters: 0,
      remainingMeters: (route.distanceKm ?? 0) * 1000,
      remainingKm: route.distanceKm ?? 0,
      remainingMinutes: route.fallback ? null : (route.durationMinutes ?? null),
      segmentBearingDeg: route.coordinates.length >= 2
        ? computeBearingDeg(
          { lat: route.coordinates[0][0], lng: route.coordinates[0][1] },
          { lat: route.coordinates[1][0], lng: route.coordinates[1][1] }
        )
        : null,
      activeStepIndex: initialStep ? initialStep.index : -1,
      activeStep: initialStep,
      distanceToNextManeuverMeters: initialDistanceToNext,
      upcomingSteps: initialStep ? normalizedSteps.slice(initialStep.index) : [],
    };
  }

  const projection = projectPointOnPolyline(position, route.coordinates);
  if (!projection) return null;

  const {
    closestPoint,
    distanceFromRouteMeters,
    traveledMeters,
    remainingMeters,
    totalMeters,
    segmentBearingDeg,
  } = projection;

  const ratioRemaining = totalMeters > 0 ? Math.max(0, Math.min(1, remainingMeters / totalMeters)) : 0;
  const remainingKm = totalMeters > 0
    ? remainingMeters / 1000
    : Math.max(0, route.distanceKm ?? 0);
  const remainingMinutes = !route.fallback && Number.isFinite(route.durationMinutes)
    ? Math.max(0, route.durationMinutes * ratioRemaining)
    : null;

  // Match the upcoming real maneuver step against traveledMeters
  let activeStepIndex = -1;
  let activeStep = null;
  let distanceToNextManeuverMeters = null;

  if (normalizedSteps.length > 0) {
    // Scale traveledMeters to OSRM step cumulative total to absorb tiny polyline rounding differences
    const stepsTotalMeters = normalizedSteps[normalizedSteps.length - 1].endMeters;
    const scaledTraveled = totalMeters > 0 && stepsTotalMeters > 0
      ? traveledMeters * (stepsTotalMeters / totalMeters)
      : traveledMeters;

    // Pick the first upcoming maneuver ahead of current position (skip 'depart' at 0m when next step exists)
    const startIdx = normalizedSteps.length > 1 && normalizedSteps[0].type === 'depart' ? 1 : 0;
    activeStepIndex = normalizedSteps.length - 1;

    for (let i = startIdx; i < normalizedSteps.length; i += 1) {
      const candidate = normalizedSteps[i];
      if (candidate.startMeters > scaledTraveled + 15 || i === normalizedSteps.length - 1) {
        activeStepIndex = i;
        break;
      }
    }

    activeStep = normalizedSteps[activeStepIndex];
    distanceToNextManeuverMeters = Math.max(0, activeStep.startMeters - scaledTraveled);
  }

  return {
    snappedPoint: closestPoint,
    distanceFromRouteMeters,
    traveledMeters,
    remainingMeters,
    remainingKm,
    remainingMinutes,
    segmentBearingDeg,
    activeStepIndex,
    activeStep,
    distanceToNextManeuverMeters,
    upcomingSteps: activeStepIndex >= 0 ? normalizedSteps.slice(activeStepIndex) : [],
  };
}

/**
 * Determines whether the current GPS position is genuinely off the planned route,
 * factoring in GPS accuracy to prevent noisy urban false positives.
 */
export function isPositionOffRoute({ distanceFromRouteMeters, accuracy = null } = {}) {
  if (!Number.isFinite(distanceFromRouteMeters)) return false;
  if (Number.isFinite(accuracy) && accuracy > OFF_ROUTE_MAX_ACCURACY_M) return false;
  const effectiveThreshold = Math.max(
    OFF_ROUTE_DISTANCE_M,
    Number.isFinite(accuracy) ? accuracy : 0
  );
  return distanceFromRouteMeters > effectiveThreshold;
}

/**
 * Determines whether the driver has arrived at the selected charging station
 * using a reasonable distance threshold and GPS accuracy safeguard.
 */
export function hasArrivedAtDestination({ position, destination, accuracy = null } = {}) {
  if (
    !position
    || position.seeded
    || !Number.isFinite(position.lat)
    || !Number.isFinite(position.lng)
    || !destination
    || !Number.isFinite(destination.lat)
    || !Number.isFinite(destination.lng)
  ) {
    return { arrived: false, distanceMeters: Number.POSITIVE_INFINITY };
  }

  const distanceMeters = haversineMeters(position, destination);
  const effectiveAccuracy = Number.isFinite(accuracy) ? accuracy : position.accuracy;
  if (Number.isFinite(effectiveAccuracy) && effectiveAccuracy > ARRIVAL_MAX_ACCURACY_M) {
    return { arrived: false, distanceMeters };
  }

  return {
    arrived: distanceMeters <= ARRIVAL_DISTANCE_M,
    distanceMeters,
  };
}
