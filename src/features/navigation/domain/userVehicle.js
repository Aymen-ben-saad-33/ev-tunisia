/**
 * Domaine pur du marqueur « véhicule de l'utilisateur ».
 * Aucune dépendance DOM ni bibliothèque cartographique : testable depuis scripts/check.mjs.
 */

const EARTH_RADIUS_M = 6371008.8;
const EARTH_CIRCUMFERENCE_M = 40075016.686;

/** En dessous de cette vitesse (m/s), le `heading` du GPS est du bruit. */
const MIN_HEADING_SPEED_MS = 0.8;
/** Déplacement minimal (m) pour déduire un cap depuis deux positions. */
const MIN_MOVE_FOR_BEARING_M = 4;

const toRad = (deg) => (deg * Math.PI) / 180;
const toDeg = (rad) => (rad * 180) / Math.PI;
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const finiteOrNull = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);

/* ------------------------------------------------------------------ angles */

export const normalizeAngle = (deg) => ((deg % 360) + 360) % 360;

/** Plus court chemin angulaire de `from` vers `to`, dans ]-180, 180]. */
export const shortestAngleDelta = (from, to) =>
  ((normalizeAngle(to) - normalizeAngle(from) + 540) % 360) - 180;

/* --------------------------------------------------------------- géométrie */

export function distanceMeters(a, b) {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Cap initial (0° = nord, sens horaire) de a vers b. */
export function bearingDeg(a, b) {
  const p1 = toRad(a.lat);
  const p2 = toRad(b.lat);
  const dLng = toRad(b.lng - a.lng);
  const y = Math.sin(dLng) * Math.cos(p2);
  const x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dLng);
  return normalizeAngle(toDeg(Math.atan2(y, x)));
}

/** Mètres par pixel écran. tileSize : 256 (Leaflet) ou 512 (MapLibre, zoom décalé de 1). */
export const metersPerPixel = (lat, zoom, tileSize) =>
  (EARTH_CIRCUMFERENCE_M * Math.cos(toRad(lat))) / (tileSize * 2 ** zoom);

/**
 * Rayon de précision en pixels, borné : le minimum garde un halo lisible quand le GPS est
 * excellent, le maximum évite un disque géant quand la précision est mauvaise.
 */
export const accuracyToPixels = (accuracyM, mpp, { min = 26, max = 180 } = {}) =>
  clamp(accuracyM / mpp, min, max);

/* -------------------------------------------------------------- fix GPS */

/**
 * Accepte un GeolocationPosition, { lat, lng | lon | latitude, longitude, accuracy, heading, speed },
 * ou un tuple [lat, lng]. Retourne null si les coordonnées sont invalides.
 * Ne crée jamais de valeur : un cap ou une précision absents restent `null`.
 */
export function normalizeFix(input, fallbackTimestamp = Date.now()) {
  if (!input) return null;
  const c = Array.isArray(input) ? { lat: input[0], lng: input[1] } : (input.coords ?? input);

  const lat = finiteOrNull(c.latitude ?? c.lat);
  const lng = finiteOrNull(c.longitude ?? c.lng ?? c.lon);
  if (lat == null || lng == null || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;

  const heading = finiteOrNull(c.heading ?? c.bearing);
  const speed = finiteOrNull(c.speed);
  const accuracy = finiteOrNull(c.accuracy);

  return {
    lat,
    lng,
    accuracy: accuracy != null && accuracy > 0 ? accuracy : null,
    heading: heading != null ? normalizeAngle(heading) : null,
    speed: speed != null && speed >= 0 ? speed : null,
    timestamp: finiteOrNull(input.timestamp ?? c.timestamp) ?? fallbackTimestamp,
  };
}

/**
 * Choisit le cap à afficher.
 *  1. `heading` du GPS si on roule vraiment (ou si la vitesse est inconnue) ;
 *  2. sinon cap déduit de l'ancre → position courante si on s'est assez déplacé (le seuil
 *     tient compte de la précision, pour ne pas faire tourner la voiture sur du bruit) ;
 *  3. sinon on garde le dernier cap.
 * `anchor` n'avance que lorsqu'un cap a été établi, de sorte que les petits déplacements
 * successifs s'additionnent au lieu d'être ignorés un par un.
 */
export function resolveHeading({ anchor, fix, lastHeading = 0 }) {
  if (fix.heading != null && (fix.speed == null || fix.speed >= MIN_HEADING_SPEED_MS)) {
    return { heading: fix.heading, anchor: fix, known: true };
  }
  if (anchor) {
    const noiseFloor = Math.max(MIN_MOVE_FOR_BEARING_M, (fix.accuracy ?? 0) * 0.35);
    if (distanceMeters(anchor, fix) >= noiseFloor) {
      return { heading: bearingDeg(anchor, fix), anchor: fix, known: true };
    }
    return { heading: lastHeading, anchor, known: false };
  }
  return { heading: lastHeading, anchor: fix, known: false };
}

/* ------------------------------------------------------------ libellé a11y */

const COMPASS_FR = ['nord', 'nord-est', 'est', 'sud-est', 'sud', 'sud-ouest', 'ouest', 'nord-ouest'];

export const headingToCompassFr = (deg) =>
  COMPASS_FR[Math.round(normalizeAngle(deg) / 45) % 8];

export function describeUserVehicleFr({ heading = null, accuracy = null } = {}) {
  const parts = ['Ma position'];
  if (heading != null) {
    parts.push(`cap ${Math.round(normalizeAngle(heading)) % 360}° ${headingToCompassFr(heading)}`);
  }
  if (accuracy != null) parts.push(`précision ± ${Math.round(accuracy)} m`);
  return parts.join(', ');
}

/* ----------------------------------------------------------- interpolation */

/**
 * Glisse de la position affichée vers chaque nouveau fix, sans état React ni re-render.
 * La durée suit l'intervalle réel entre deux fixes (bornée), donc le mouvement est continu.
 * Un saut > snapMeters (téléportation, reprise après mise en veille) est appliqué sans animation.
 *
 * `raf` / `caf` / `now` sont injectables pour les tests.
 */
export function createFixTween(
  apply,
  {
    minMs = 250,
    maxMs = 1200,
    snapMeters = 400,
    raf = globalThis.requestAnimationFrame?.bind(globalThis),
    caf = globalThis.cancelAnimationFrame?.bind(globalThis),
    now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()),
  } = {},
) {
  let cur = null;
  let from = null;
  let to = null;
  let startedAt = 0;
  let duration = 1;
  let lastPushAt = 0;
  let handle = 0;

  const tick = (t) => {
    handle = 0;
    const k = clamp((t - startedAt) / duration, 0, 1);
    cur = {
      lat: from.lat + (to.lat - from.lat) * k,
      lng: from.lng + (to.lng - from.lng) * k,
      heading: normalizeAngle(from.heading + shortestAngleDelta(from.heading, to.heading) * k),
    };
    apply(cur);
    if (k < 1) handle = raf(tick);
  };

  const stop = () => {
    if (handle && caf) caf(handle);
    handle = 0;
  };

  return {
    push(target) {
      const t = now();
      if (!cur || !raf || distanceMeters(cur, target) > snapMeters) {
        stop();
        cur = { lat: target.lat, lng: target.lng, heading: normalizeAngle(target.heading) };
        lastPushAt = t;
        apply(cur);
        return;
      }
      duration = clamp(t - lastPushAt, minMs, maxMs);
      lastPushAt = t;
      from = cur;
      to = { lat: target.lat, lng: target.lng, heading: normalizeAngle(target.heading) };
      startedAt = t;
      if (!handle) handle = raf(tick);
    },
    stop,
    get current() {
      return cur;
    },
  };
}
