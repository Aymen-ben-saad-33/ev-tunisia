/**
 * Vérifications hors-ligne du domaine « véhicule utilisateur ».
 * Autonome : `node scripts/check-user-vehicle.mjs`, ou à fusionner dans scripts/check.mjs.
 */
import assert from 'node:assert/strict';
import {
  accuracyToPixels,
  bearingDeg,
  createFixTween,
  describeUserVehicleFr,
  distanceMeters,
  headingToCompassFr,
  metersPerPixel,
  normalizeAngle,
  normalizeFix,
  resolveHeading,
  shortestAngleDelta,
} from '../src/features/navigation/domain/userVehicle.js';
import {
  CAR_LENGTH_METERS,
  MODEL_YAW_OFFSET,
  YAW_SIGN,
  computeAccuracyRingRadiusMeters,
  computeCarVisualScale,
  headingToModelYawRad,
} from '../src/features/navigation/domain/userCar3dMath.js';
import {
  leafletToMapLibreCamera,
  mapLibreToLeafletCamera,
} from '../src/features/navigation/domain/camera.js';

const approx = (actual, expected, eps, msg) =>
  assert.ok(Math.abs(actual - expected) <= eps, `${msg ?? ''} attendu ${expected}±${eps}, reçu ${actual}`);

const tunis = { lat: 36.8065, lng: 10.1815 };
let passed = 0;
const test = (name, fn) => {
  fn();
  passed += 1;
  console.log('✓', name);
};

test('angles : normalisation et plus court chemin', () => {
  assert.equal(normalizeAngle(-90), 270);
  assert.equal(normalizeAngle(450), 90);
  assert.equal(shortestAngleDelta(350, 10), 20);
  assert.equal(shortestAngleDelta(10, 350), -20);
  assert.equal(shortestAngleDelta(0, 180), -180);
});

test('distance et cap (lat, lng — jamais lng, lat)', () => {
  approx(distanceMeters(tunis, { lat: tunis.lat + 0.1, lng: tunis.lng }), 11119, 30);
  approx(bearingDeg(tunis, { lat: tunis.lat + 0.01, lng: tunis.lng }), 0, 0.01);
  approx(bearingDeg(tunis, { lat: tunis.lat, lng: tunis.lng + 0.01 }), 90, 0.1);
  approx(bearingDeg(tunis, { lat: tunis.lat - 0.01, lng: tunis.lng }), 180, 0.01);
  approx(bearingDeg(tunis, { lat: tunis.lat, lng: tunis.lng - 0.01 }), 270, 0.1);
});

test('normalizeFix : GeolocationPosition, objets et tuples', () => {
  const pos = {
    timestamp: 1700000000000,
    coords: { latitude: 36.8, longitude: 10.18, accuracy: 12, heading: 450, speed: 8 },
  };
  assert.deepEqual(normalizeFix(pos), {
    lat: 36.8, lng: 10.18, accuracy: 12, heading: 90, speed: 8, timestamp: 1700000000000,
  });
  const bare = normalizeFix({ lat: 36.8, lon: 10.18, heading: NaN, speed: null }, 5);
  assert.equal(bare.heading, null);
  assert.equal(bare.speed, null);
  assert.equal(bare.accuracy, null);
  assert.equal(bare.timestamp, 5);
  assert.deepEqual(normalizeFix([36.8, 10.18], 1), {
    lat: 36.8, lng: 10.18, accuracy: null, heading: null, speed: null, timestamp: 1,
  });
  assert.equal(normalizeFix(null), null);
  assert.equal(normalizeFix({ lat: 91, lng: 0 }), null);
  assert.equal(normalizeFix({ lat: 'x', lng: 0 }), null);
});

test('resolveHeading : cap GPS, cap déduit, bruit ignoré', () => {
  const driving = normalizeFix({ lat: 36.8, lng: 10.18, heading: 90, speed: 12 });
  assert.deepEqual(
    (({ heading, known }) => ({ heading, known }))(resolveHeading({ anchor: null, fix: driving, lastHeading: 0 })),
    { heading: 90, known: true },
  );

  // Heading présent mais vitesse quasi nulle : on ne l'utilise pas.
  const idle = normalizeFix({ lat: 36.8, lng: 10.18, heading: 270, speed: 0.1 });
  const r1 = resolveHeading({ anchor: null, fix: idle, lastHeading: 33 });
  assert.equal(r1.heading, 33);
  assert.equal(r1.known, false);

  // Déplacement de ~11 m vers le nord sans heading : cap déduit ≈ 0°.
  const a = normalizeFix({ lat: 36.8, lng: 10.18, accuracy: 5 });
  const b = normalizeFix({ lat: 36.8001, lng: 10.18, accuracy: 5 });
  const r2 = resolveHeading({ anchor: a, fix: b, lastHeading: 200 });
  approx(r2.heading, 0, 0.01);
  assert.equal(r2.known, true);

  // ~1 m seulement : bruit, on garde le cap et l'ancre (les petits pas s'accumulent).
  const c = normalizeFix({ lat: 36.800009, lng: 10.18, accuracy: 5 });
  const r3 = resolveHeading({ anchor: a, fix: c, lastHeading: 200 });
  assert.equal(r3.heading, 200);
  assert.equal(r3.anchor, a);

  // Mauvaise précision (40 m) : le seuil monte à 14 m, 11 m ne fait pas tourner la voiture.
  const bad = normalizeFix({ lat: 36.8001, lng: 10.18, accuracy: 40 });
  assert.equal(resolveHeading({ anchor: a, fix: bad, lastHeading: 200 }).heading, 200);
});

test('échelle : mètres/pixel et rayon de précision borné', () => {
  approx(metersPerPixel(0, 0, 256), 156543.03, 0.1);
  approx(metersPerPixel(0, 1, 512), 156543.03 / 4, 0.1);
  // Zoom MapLibre = zoom Leaflet − 1 : même échelle réelle au sol.
  approx(metersPerPixel(36.8, 5, 512), metersPerPixel(36.8, 6, 256), 1e-6);
  assert.ok(metersPerPixel(36.8, 15, 256) < metersPerPixel(0, 15, 256), 'rétrécit avec la latitude');
  assert.equal(accuracyToPixels(1, 10), 26); // plancher
  assert.equal(accuracyToPixels(10000, 1), 180); // plafond
  assert.equal(accuracyToPixels(500, 10), 50);
});

test('libellé accessible en français', () => {
  assert.equal(headingToCompassFr(0), 'nord');
  assert.equal(headingToCompassFr(359), 'nord');
  assert.equal(headingToCompassFr(135), 'sud-est');
  assert.equal(describeUserVehicleFr(), 'Ma position');
  assert.equal(
    describeUserVehicleFr({ heading: 92, accuracy: 11.6 }),
    'Ma position, cap 92° est, précision ± 12 m',
  );
});

test('tween : glisse, prend le plus court chemin, snappe les grands sauts', () => {
  const queue = [];
  let clock = 0;
  const frames = [];
  const tween = createFixTween((s) => frames.push(s), {
    raf: (cb) => (queue.push(cb), queue.length),
    caf: () => { queue.length = 0; },
    now: () => clock,
  });
  const flush = (t) => { const q = queue.splice(0); q.forEach((cb) => cb(t)); };

  tween.push({ lat: 36.8, lng: 10.18, heading: 350 });
  assert.equal(frames.length, 1, 'premier fix appliqué immédiatement');

  clock = 1000;
  tween.push({ lat: 36.8001, lng: 10.18, heading: 10 });
  assert.equal(frames.length, 1, 'rien n\'est appliqué avant la frame');
  flush(1500); // mi-parcours (durée 1000 ms)
  const mid = frames.at(-1);
  approx(mid.lat, 36.80005, 1e-9);
  approx(mid.heading, 0, 1e-9, 'cap : 350 → 10 passe par 0, pas par 180');
  flush(2000);
  assert.equal(frames.at(-1).lat, 36.8001);
  assert.equal(queue.length, 0, 'plus de frame une fois arrivé');

  clock = 2000;
  tween.push({ lat: 37.5, lng: 10.18, heading: 0 }); // ~78 km : téléportation
  assert.equal(frames.at(-1).lat, 37.5);
  assert.equal(queue.length, 0);
});

test('voiture 3D : visualScale, yaw et rayon de précision métrique', () => {
  const s18 = computeCarVisualScale({ lat: 36.8065, zoom: 18, targetPx: 92 });
  const px18 = (CAR_LENGTH_METERS * s18) / metersPerPixel(36.8065, 18, 512);
  approx(px18, 92, 0.5, 'longueur écran à zoom 18');

  const s12 = computeCarVisualScale({ lat: 36.8065, zoom: 12, targetPx: 92 });
  const px12 = (CAR_LENGTH_METERS * s12) / metersPerPixel(36.8065, 12, 512);
  approx(px12, 92, 0.5, 'longueur écran constante en aperçu itinéraire zoom 12');

  const s10 = computeCarVisualScale({ lat: 36.8065, zoom: 10, targetPx: 92 });
  const px10 = (CAR_LENGTH_METERS * s10) / metersPerPixel(36.8065, 10, 512);
  approx(px10, 92, 0.5, 'longueur écran constante en aperçu régional zoom 10');

  // Bornes [1, 4000]
  assert.equal(computeCarVisualScale({ lat: 36.8065, zoom: 24 }), 1);
  assert.equal(computeCarVisualScale({ lat: 36.8065, zoom: 2 }), 4000);

  // Mapping cap -> yaw (sens horaire cohérent)
  approx(headingToModelYawRad(0), MODEL_YAW_OFFSET, 1e-9);
  approx(headingToModelYawRad(90) - headingToModelYawRad(0), YAW_SIGN * (Math.PI / 2), 1e-9);
  approx(headingToModelYawRad(180) - headingToModelYawRad(0), YAW_SIGN * Math.PI, 1e-9);

  // Rayon de précision métrique borné à [empreinte * 1.2, 150 m]
  assert.equal(computeAccuracyRingRadiusMeters({ accuracyMeters: null, visualScale: 5 }), null);
  const minR = (CAR_LENGTH_METERS * 5 / 2) * 1.2;
  approx(computeAccuracyRingRadiusMeters({ accuracyMeters: 5, visualScale: 5 }), minR, 1e-9);
  assert.equal(computeAccuracyRingRadiusMeters({ accuracyMeters: 500, visualScale: 5 }), 150);
  assert.equal(computeAccuracyRingRadiusMeters({ accuracyMeters: 45, visualScale: 5 }), 45);
});

test('transition 2D ↔ 3D : conversion caméra Leaflet / MapLibre sans décalage', () => {
  const cam2d = { lat: 36.8065, lng: 10.1815, zoom: 14 };
  const cam3d = leafletToMapLibreCamera(cam2d);
  assert.deepEqual(cam3d, { lat: 36.8065, lng: 10.1815, zoom: 13, pitch: 0, bearing: 0 });

  const back2d = mapLibreToLeafletCamera(cam3d);
  assert.deepEqual(back2d, { lat: 36.8065, lng: 10.1815, zoom: 14 });

  assert.equal(leafletToMapLibreCamera(null), null);
  assert.equal(mapLibreToLeafletCamera(null), null);
});

console.log(`\n${passed} groupes de vérifications OK`);
