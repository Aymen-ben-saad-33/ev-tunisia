import { useEffect, useRef, useState } from 'react';
import {
  AdditiveBlending,
  Box3,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  Clock,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  HemisphereLight,
  Line,
  LineBasicMaterial,
  LineLoop,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PointLight,
  Points,
  PointsMaterial,
  RingGeometry,
  Scene,
  Shape,
  SphereGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import Icon from '../icons/Icon.jsx';
import { CITIES, GOV, NETWORK_LINKS, OUT, ROUTE_PRESETS } from './tunisia3dData.js';
import styles from './EVHero3D.module.css';

const MODEL_URL = `${import.meta.env.BASE_URL}assets/models/ev-tunisia-car.glb`;
const K = 0.82;
const P = (lo, la, y = 0.235) => new Vector3((lo - 9.55) * K, y, -(la - 33.8));
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (x, a, b) => {
  const t = cl((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

// Module-level GLB cache so the hero car is fetched & decoded once per session
let heroCarPromise = null;
function loadHeroCarTemplate() {
  if (heroCarPromise) return heroCarPromise;
  heroCarPromise = (async () => {
    const res = await fetch(MODEL_URL);
    if (!res.ok) throw new Error(`GLB fetch failed (${res.status})`);
    const buf = await res.arrayBuffer();
    await MeshoptDecoder.ready;
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    const gltf = await new Promise((resolve, reject) => {
      loader.parse(buf, '', resolve, reject);
    });
    if (!gltf?.scene) throw new Error('GLB has no scene');
    return gltf.scene;
  })().catch((err) => {
    heroCarPromise = null;
    throw err;
  });
  return heroCarPromise;
}

function getQualityTier() {
  if (typeof window === 'undefined') return 'MEDIUM';
  const cores = navigator.hardwareConcurrency || 4;
  if (window.innerWidth < 640 || cores <= 2) return 'LOW';
  if (window.innerWidth < 1200 || cores <= 4) return 'MEDIUM';
  return 'ULTRA';
}

function getThemePalette(theme) {
  if (theme === 'light') {
    return {
      accent: 0x168A4A,
      accentBright: 0x2BC96D,
      accentSoft: 0x0D7A3E,
      hemiSky: 0xebfff3,
      hemiGround: 0xb9dcc7,
      hemiIntensity: 1.15,
      dirIntensity: 0.9,
      // Pure emerald-sage shades (zero brown/orange)
      govNorth: 0xb6dfc8,
      govCenter: 0xc8e8d6,
      govSouth: 0xd8f0e2,
      gridOpacity: 0.11,
      tire: 0x18261f,
      stationDark: 0x1e352a,
      sparkColor: 0x168A4A,
    };
  }
  return {
    accent: 0x40E182,
    accentBright: 0x70FFAE,
    accentSoft: 0x0D7A3E,
    hemiSky: 0xbfe8d0,
    hemiGround: 0x0c1511,
    hemiIntensity: 0.95,
    dirIntensity: 0.82,
    // Pure dark forest-emerald shades (replaces legacy 0x2b2418 brown with deep emerald)
    govNorth: 0x0f2a1d,
    govCenter: 0x0e241a,
    govSouth: 0x0c1e16,
    gridOpacity: 0.06,
    tire: 0x06100b,
    stationDark: 0x1b2b23,
    sparkColor: 0xcffff0,
  };
}

function pointInTunisia(x, y) {
  let inside = false;
  for (let i = 0, j = OUT.length - 1; i < OUT.length; j = i++) {
    const a = OUT[i];
    const b = OUT[j];
    if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) {
      inside = !inside;
    }
  }
  return inside;
}

function buildChargingStationMesh(darkMat, disposables) {
  const group = new Group();
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 640;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#e8edeb';
    ctx.fillRect(0, 0, 256, 640);
    ctx.fillStyle = '#121a16';
    ctx.fillRect(0, 540, 256, 100);
    ctx.fillStyle = '#07100c';
    ctx.fillRect(26, 28, 204, 230);
    ctx.strokeStyle = '#40E182';
    ctx.lineWidth = 5;
    ctx.strokeRect(26, 28, 204, 230);
    ctx.fillStyle = '#40E182';
    ctx.textAlign = 'center';
    ctx.font = '700 22px Inter, sans-serif';
    ctx.fillText('EV TUNISIA', 128, 130);
    ctx.font = '500 16px Inter, sans-serif';
    ctx.fillText('Prêt à charger', 128, 170);
    ctx.fillStyle = '#1c2622';
    ctx.textAlign = 'left';
    ctx.font = '500 46px Inter, sans-serif';
    ctx.fillText('320', 120, 330);
    ctx.font = '500 18px Inter, sans-serif';
    ctx.fillText('kW', 196, 314);
    for (let r = 0; r < 5; r += 1) {
      for (let q = 0; q < 7; q += 1) {
        ctx.fillRect(22 + q * 13, 452 + r * 9, 9, 4);
      }
    }
    ctx.fillStyle = '#3fd17b';
    ctx.beginPath();
    ctx.moveTo(100, 390);
    ctx.lineTo(176, 390);
    ctx.lineTo(250, 470);
    ctx.lineTo(176, 550);
    ctx.lineTo(100, 550);
    ctx.lineTo(174, 470);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new CanvasTexture(c);
  const wm = new MeshStandardMaterial({ color: 0xe8edeb, metalness: 0.5, roughness: 0.35 });
  const gm = new MeshStandardMaterial({ color: 0x3fd17b, roughness: 0.4 });
  const fr = new MeshStandardMaterial({ map: tex, metalness: 0.3, roughness: 0.4 });
  const bodyGeom = new BoxGeometry(0.12, 0.34, 0.075);
  const body = new Mesh(bodyGeom, [gm, wm, wm, wm, fr, wm]);
  body.position.y = 0.17;
  group.add(body);

  const cableCurve = new CatmullRomCurve3(
    [[0.062, 0.28, 0], [0.1, 0.22, 0.02], [0.11, 0.1, 0.04], [0.09, 0.05, 0.06], [0.075, 0.1, 0.05]]
      .map((a) => new Vector3(...a)),
  );
  const cbGeom = new TubeGeometry(cableCurve, 24, 0.006, 6);
  const cnGeom = new BoxGeometry(0.02, 0.05, 0.03);
  const cb = new Mesh(cbGeom, darkMat);
  const cn = new Mesh(cnGeom, darkMat);
  cn.position.set(0.075, 0.1, 0.05);
  group.add(cb, cn);

  disposables.textures.push(tex);
  disposables.materials.push(wm, gm, fr);
  disposables.geometries.push(bodyGeom, cbGeom, cnGeom);

  return group;
}

/**
 * Native Three.js cinematic advertising scene for the EV Tunisia homepage.
 * Extracted from `EV Tunisia · Aperçu 3D (1).html` with emerald-only palette,
 * responsive container framing, live theme sync, visibility throttling, and full GPU cleanup.
 */
export default function EVHero3D({ theme = 'dark' }) {
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const themeControllerRef = useRef(null);
  const interactionRef = useRef({
    azOffset: 0,
    elevOffset: 0,
    dragging: false,
    lastX: 0,
    lastY: 0,
    elapsed: 0,
    renderNow: null,
  });
  const [webglFailed, setWebglFailed] = useState(false);

  // Sync theme live without restarting the cinematic timeline or recreating WebGL
  useEffect(() => {
    themeControllerRef.current?.(theme);
  }, [theme]);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return undefined;
    interactionRef.current.elapsed = 0;

    let renderer;
    try {
      renderer = new WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        premultipliedAlpha: false,
        powerPreference: 'default',
      });
      renderer.setClearColor(0x000000, 0);
    } catch {
      setWebglFailed(true);
      return undefined;
    }

    const quality = getQualityTier();
    const maxDpr = quality === 'LOW' ? 1.25 : quality === 'MEDIUM' ? 1.5 : 2;
    const particleCount = quality === 'LOW' ? 750 : quality === 'MEDIUM' ? 1400 : 2400;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));

    const disposables = { geometries: [], materials: [], textures: [] };
    const trackGeom = (g) => { disposables.geometries.push(g); return g; };
    const trackMat = (m) => { disposables.materials.push(m); return m; };

    const palette = getThemePalette(theme);
    const scene = new Scene();
    scene.background = null;
    const camera = new PerspectiveCamera(38, 1, 0.1, 100);

    const hemiLight = new HemisphereLight(palette.hemiSky, palette.hemiGround, palette.hemiIntensity);
    const dirLight = new DirectionalLight(0xffffff, palette.dirIntensity);
    dirLight.position.set(3, 6, 4);
    scene.add(hemiLight, dirLight);

    // ---- 1. Tunisia 3D Extruded Map (Emerald-only palette, zero brown/orange) ----
    const mapGroup = new Group();
    scene.add(mapGroup);
    const govBorderMat = trackMat(new LineBasicMaterial({ color: palette.accent, transparent: true, opacity: 0 }));
    const govEntries = [];

    GOV.forEach(([, coords], gi) => {
      const pts = [];
      let avgLat = 0;
      for (let i = 0; i < coords.length; i += 2) {
        pts.push(new Vector2((coords[i] - 9.55) * K, coords[i + 1] - 33.8));
        avgLat += coords[i + 1];
      }
      avgLat /= coords.length / 2;
      const zone = avgLat > 35.6 ? 'north' : avgLat > 33.6 ? 'center' : 'south';
      const baseHex = zone === 'north' ? palette.govNorth : zone === 'center' ? palette.govCenter : palette.govSouth;

      const extrudeGeom = trackGeom(
        new ExtrudeGeometry(new Shape(pts), { depth: 0.15 + 0.07 * cl((avgLat - 31) / 6), bevelEnabled: false }),
      );
      extrudeGeom.rotateX(-Math.PI / 2);

      const shadeOffset = ((gi % 3) - 1) * 0.012;
      const mat = trackMat(
        new MeshStandardMaterial({
          color: new Color(baseHex).offsetHSL(0, 0, shadeOffset),
          roughness: 0.55,
          metalness: 0.32,
        }),
      );
      govEntries.push({ mat, zone, shadeOffset });
      mapGroup.add(new Mesh(extrudeGeom, mat));

      const loopGeom = trackGeom(new BufferGeometry().setFromPoints(pts.map((v) => new Vector3(v.x, 0.222, -v.y))));
      mapGroup.add(new LineLoop(loopGeom, govBorderMat));
    });

    const outlineMat = trackMat(new LineBasicMaterial({ color: palette.accent, transparent: true }));
    const outlinePts = [...OUT, OUT[0]];
    const outlineGeom = trackGeom(new BufferGeometry().setFromPoints(outlinePts.map(([lo, la]) => P(lo, la, 0.24))));
    const outlineLine = new Line(outlineGeom, outlineMat);
    mapGroup.add(outlineLine);

    // ---- 2. City Network Beacons & Energy Connections ----
    const dotGeom = trackGeom(new SphereGeometry(0.035, 12, 8));
    const dotMat = trackMat(new MeshBasicMaterial({ color: palette.accent, transparent: true, opacity: 0.7 }));
    const pillarGeom = trackGeom(new CylinderGeometry(0.008, 0.008, 0.14, 6).translate(0, 0.07, 0));
    const ringCityGeom = trackGeom(new RingGeometry(0.09, 0.105, 32).rotateX(-Math.PI / 2));
    const beacons = [];

    CITIES.forEach(([lo, la]) => {
      const d = new Mesh(dotGeom, dotMat);
      d.position.copy(P(lo, la));
      const p = new Mesh(pillarGeom, dotMat);
      p.position.copy(P(lo, la));
      const ringMat = trackMat(new MeshBasicMaterial({ color: palette.accent, transparent: true, side: DoubleSide }));
      const r = new Mesh(ringCityGeom, ringMat);
      r.position.copy(P(lo, la, 0.25));
      mapGroup.add(d, p, r);
      beacons.push({ p, r, d: Math.hypot(lo - 10.18, la - 36.8) });
    });

    const netMat = trackMat(new LineBasicMaterial({ color: palette.accent, transparent: true, opacity: 0 }));
    const netVerts = [];
    NETWORK_LINKS.forEach(([a, b]) => {
      netVerts.push(P(...CITIES[a], 0.236), P(...CITIES[b], 0.236));
    });
    const netGeom = trackGeom(new BufferGeometry().setFromPoints(netVerts));
    mapGroup.add(new LineSegments(netGeom, netMat));

    // ---- 3. Animated Dynamic Route (cycles car start & borne destination every loop) ----
    const N = 240;
    let curve = new CatmullRomCurve3(ROUTE_PRESETS[0].map(([lo, la]) => P(lo, la)), false, 'centripetal');
    let tubeGeom = trackGeom(new TubeGeometry(curve, N, 0.026, 6, false));
    const routeMat = trackMat(new MeshBasicMaterial({ color: palette.accent, transparent: true }));
    const ghostMat = trackMat(new MeshBasicMaterial({ color: palette.accent, transparent: true }));
    const routeMesh = new Mesh(tubeGeom, routeMat);
    const ghostMesh = new Mesh(tubeGeom, ghostMat);
    scene.add(ghostMesh, routeMesh);

    const headGeom = trackGeom(new SphereGeometry(0.07, 16, 12));
    const headMat = trackMat(new MeshBasicMaterial({ color: palette.sparkColor, transparent: true }));
    const headMesh = new Mesh(headGeom, headMat);
    scene.add(headMesh);

    let startPt = curve.getPointAt(0);
    let endPt = curve.getPointAt(1);
    const ringGeom = trackGeom(new RingGeometry(0.2, 0.225, 48).rotateX(-Math.PI / 2));
    const startRingMat = trackMat(new MeshBasicMaterial({ color: palette.accent, transparent: true, side: DoubleSide }));
    const chargeRingMat = trackMat(new MeshBasicMaterial({ color: palette.accent, transparent: true, side: DoubleSide }));
    const startRing = new Mesh(ringGeom, startRingMat);
    const chargeRing = new Mesh(ringGeom, chargeRingMat);
    startRing.position.copy(startPt);
    chargeRing.position.copy(endPt);
    scene.add(startRing, chargeRing);

    const startDotMat = trackMat(new MeshBasicMaterial({ color: palette.sparkColor }));
    const startDot = new Mesh(dotGeom, startDotMat);
    startDot.scale.setScalar(1.6);
    startDot.position.copy(startPt);
    scene.add(startDot);

    // ---- 4. 3D EV Charging Station directly at the route endpoint (borne point) ----
    const stationGroup = new Group();
    const darkMat = trackMat(new MeshStandardMaterial({ color: palette.stationDark, roughness: 0.4, metalness: 0.6 }));
    const statusMat = trackMat(new MeshBasicMaterial({ color: palette.accent, transparent: true }));
    const statusLedGeom = trackGeom(new BoxGeometry(0.052, 0.04, 0.042));
    const statusLed = new Mesh(statusLedGeom, statusMat);
    statusLed.position.set(0, 0.3, 0.045);
    stationGroup.add(buildChargingStationMesh(darkMat, disposables), statusLed);
    stationGroup.position.copy(endPt);
    stationGroup.position.y = 0.23;
    scene.add(stationGroup);

    // ---- 5. EV Tunisia 3D Car matching the exact 3D map PBR car colors (userCar3dLayer.js) ----
    const isLightInitial = theme === 'light';
    const carBodyMat = trackMat(
      new MeshStandardMaterial({
        color: isLightInitial ? 0x14954f : 0x1db863,
        roughness: 0.24,
        metalness: 0.62,
        transparent: true,
        opacity: 0,
      }),
    );
    const carGlassMat = trackMat(
      new MeshStandardMaterial({
        color: 0x0c1511,
        roughness: 0.12,
        metalness: 0.88,
        transparent: true,
        opacity: 0,
      }),
    );
    const carRimMat = trackMat(
      new MeshStandardMaterial({
        color: isLightInitial ? 0xc2cdc8 : 0xcfdad5,
        roughness: 0.25,
        metalness: 0.85,
        transparent: true,
        opacity: 0,
      }),
    );
    const tireMat = trackMat(
      new MeshStandardMaterial({
        color: 0x181b1a,
        roughness: 0.85,
        metalness: 0.08,
        transparent: true,
        opacity: 0,
      }),
    );
    const lineMat = trackMat(new LineBasicMaterial({ color: palette.accent, transparent: true, opacity: 0 }));

    const carGroup = new Group();
    scene.add(carGroup);
    const carLight = new PointLight(palette.accent, 0, 2.4);
    carLight.position.y = 0.18;
    carGroup.add(carLight);
    const faceGroup = new Group();
    carGroup.add(faceGroup);

    const addFallbackCar = () => {
      const bGeom = trackGeom(new BoxGeometry(0.2, 0.06, 0.5));
      const cGeom = trackGeom(new BoxGeometry(0.16, 0.05, 0.2));
      const b = new Mesh(bGeom, carBodyMat);
      const c = new Mesh(cGeom, carGlassMat);
      b.position.y = 0.05;
      c.position.set(0, 0.1, -0.02);
      faceGroup.add(b, c);
    };

    let disposed = false;
    loadHeroCarTemplate()
      .then((template) => {
        if (disposed) return;
        const m = template.clone(true);
        const drop = [];
        m.traverse((o) => {
          if (o.isLineSegments || o.isLine) {
            drop.push(o);
            return;
          }
          if (o.isMesh) {
            const matName = String(o.material?.name ?? '').toLowerCase();
            if (matName.includes('tire') || matName.includes('rubber')) {
              o.material = tireMat;
            } else if (matName.includes('rim') || matName.includes('wheel') || matName.includes('alloy')) {
              o.material = carRimMat;
            } else if (matName.includes('glass') || matName.includes('window') || matName.includes('windshield')) {
              o.material = carGlassMat;
            } else {
              o.material = carBodyMat;
            }
          }
        });
        drop.forEach((o) => o.parent?.remove(o));

        const bb = new Box3().setFromObject(m);
        const sz = bb.getSize(new Vector3());
        const center = bb.getCenter(new Vector3());
        const s = 0.46 / Math.max(sz.x, sz.z, 0.001);
        if (sz.x > sz.z) m.rotation.y = Math.PI / 2;
        m.position.set(-center.x, -bb.min.y, -center.z);
        const wrap = new Group();
        wrap.add(m);
        wrap.scale.setScalar(s);
        faceGroup.add(wrap);
        if (!loopActive) interactionRef.current.renderNow?.();
      })
      .catch(() => {
        if (!disposed) {
          addFallbackCar();
          if (!loopActive) interactionRef.current.renderNow?.();
        }
      });

    // ---- 6. Headlights, Particles, Trail & Charging Cable ----
    const hlMat = trackMat(new MeshBasicMaterial({ color: 0xeafff3, transparent: true, opacity: 0 }));
    const hlGroup = new Group();
    const bulbGeom = trackGeom(new SphereGeometry(0.014, 10, 8));
    [-0.07, 0.07].forEach((x) => {
      const b = new Mesh(bulbGeom, hlMat);
      b.position.set(x, 0.06, 0.285);
      hlGroup.add(b);
    });
    const coneGeom = trackGeom(new ConeGeometry(0.15, 0.7, 20, 1, true));
    const coneMat = trackMat(
      new MeshBasicMaterial({
        color: palette.accent,
        transparent: true,
        opacity: 0,
        blending: AdditiveBlending,
        depthWrite: false,
        side: DoubleSide,
      }),
    );
    const cone = new Mesh(coneGeom, coneMat);
    cone.rotation.x = -Math.PI / 2;
    cone.position.set(0, 0.06, 0.64);
    hlGroup.add(cone);
    carGroup.add(hlGroup);

    const pa = new Float32Array(particleCount * 3);
    const pb = new Float32Array(particleCount * 3);
    const pg = trackGeom(new BufferGeometry());
    for (let n = 0; n < particleCount;) {
      const lo = 7.5 + Math.random() * 4.1;
      const la = 30.2 + Math.random() * 7.2;
      if (!pointInTunisia(lo, la)) continue;
      const q = P(lo, la, 0.27);
      const r = 3 + Math.random() * 6;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      pb.set([q.x, q.y, q.z], n * 3);
      pa.set([r * Math.sin(ph) * Math.cos(th), 0.6 + Math.abs(r * Math.cos(ph)), r * Math.sin(ph) * Math.sin(th)], n * 3);
      n += 1;
    }
    pg.setAttribute('position', new BufferAttribute(new Float32Array(pa), 3));
    const ptMat = trackMat(
      new PointsMaterial({
        color: palette.accentBright,
        size: 0.04,
        transparent: true,
        opacity: 0,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
    );
    const pts = new Points(pg, ptMat);
    pts.frustumCulled = false;
    scene.add(pts);

    const sp0Geom = trackGeom(new SphereGeometry(0.07, 12, 8));
    const sp0Mat = trackMat(new MeshBasicMaterial({ color: palette.sparkColor, transparent: true }));
    const sp0 = new Mesh(sp0Geom, sp0Mat);
    sp0.position.set(0, 0.8, 0);
    scene.add(sp0);

    const r0Geom = trackGeom(new RingGeometry(0.97, 1, 64).rotateX(-Math.PI / 2));
    const r0Mat = trackMat(new MeshBasicMaterial({ color: palette.accent, transparent: true, side: DoubleSide }));
    const r0 = new Mesh(r0Geom, r0Mat);
    r0.position.y = 0.4;
    scene.add(r0);

    const TN = quality === 'LOW' ? 45 : 90;
    const trP = new Float32Array(TN * 3);
    const trC = new Float32Array(TN * 3);
    const trL = new Float32Array(TN);
    const trG = trackGeom(new BufferGeometry());
    let trI = 0;
    trG.setAttribute('position', new BufferAttribute(trP, 3));
    trG.setAttribute('color', new BufferAttribute(trC, 3));
    const trailMat = trackMat(
      new PointsMaterial({
        size: 0.03,
        vertexColors: true,
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
    );
    const trail = new Points(trG, trailMat);
    trail.frustumCulled = false;
    scene.add(trail);

    const computeCarStopU = (c) => cl(1 - 0.38 / Math.max(0.8, c.getLength()), 0.72, 0.94);
    let carStopU = computeCarStopU(curve);
    let parkPt = curve.getPointAt(carStopU);

    const buildCableCurve = (stationPos, carParkPos) => {
      const p0 = stationPos.clone().add(new Vector3(0, 0.15, 0));
      const p1 = carParkPos.clone().add(new Vector3(0, 0.08, 0));
      return new CatmullRomCurve3([
        p0,
        p0.clone().lerp(p1, 0.5).add(new Vector3(0, -0.03, 0)),
        p1,
      ]);
    };
    let cabCurve = buildCableCurve(stationGroup.position, parkPt);
    let cabGeom = trackGeom(new TubeGeometry(cabCurve, 32, 0.007, 6, false));
    const cabMat = trackMat(new MeshStandardMaterial({ color: 0x1d2824, roughness: 0.5, metalness: 0.4 }));
    const cab = new Mesh(cabGeom, cabMat);
    scene.add(cab);

    const flowGeom = trackGeom(new SphereGeometry(0.016, 8, 6));
    const flowMat = trackMat(new MeshBasicMaterial({ color: palette.sparkColor }));
    const flowOrbs = [0, 1, 2, 3, 4].map(() => {
      const m = new Mesh(flowGeom, flowMat);
      scene.add(m);
      return m;
    });

    const sparkGeom = trackGeom(new SphereGeometry(0.06, 12, 8));
    const sparkMat = trackMat(new MeshBasicMaterial({ color: palette.sparkColor, transparent: true }));
    const spark = new Mesh(sparkGeom, sparkMat);
    mapGroup.add(spark);

    const sweepGeom = trackGeom(new RingGeometry(0.98, 1, 96).rotateX(-Math.PI / 2));
    const sweepMat = trackMat(new MeshBasicMaterial({ color: palette.accent, transparent: true, side: DoubleSide }));
    const sweep = new Mesh(sweepGeom, sweepMat);
    sweep.position.copy(P(10.18, 36.8, 0.25));
    scene.add(sweep);

    let tTGeom = trackGeom(new TubeGeometry(curve, N, 0.011, 5, false));
    const tTMat = trackMat(new MeshBasicMaterial({ color: palette.sparkColor, transparent: true }));
    const tT = new Mesh(tTGeom, tTMat);
    scene.add(tT);

    const beamGeom = trackGeom(new CylinderGeometry(0.09, 0.13, 0.9, 24, 1, true));
    const beamMat = trackMat(new MeshBasicMaterial({ color: palette.accent, transparent: true, opacity: 0, side: DoubleSide, depthWrite: false }));
    const beam = new Mesh(beamGeom, beamMat);
    beam.position.copy(stationGroup.position).add(new Vector3(0, 0.45, 0));
    scene.add(beam);

    // Swap car start position, borne destination, route tube, and charging cable cleanly on every loop repeat
    const swapTrackedGeom = (oldGeom, nextGeom) => {
      const idx = disposables.geometries.indexOf(oldGeom);
      if (idx >= 0) disposables.geometries.splice(idx, 1);
      oldGeom.dispose();
      return trackGeom(nextGeom);
    };

    let activeCycle = 0;
    const applyRoute = (routeIdx) => {
      const coords = ROUTE_PRESETS[routeIdx % ROUTE_PRESETS.length];
      curve = new CatmullRomCurve3(coords.map(([lo, la]) => P(lo, la)), false, 'centripetal');
      startPt = curve.getPointAt(0);
      endPt = curve.getPointAt(1);
      carStopU = computeCarStopU(curve);
      parkPt = curve.getPointAt(carStopU);

      tubeGeom = swapTrackedGeom(tubeGeom, new TubeGeometry(curve, N, 0.026, 6, false));
      routeMesh.geometry = tubeGeom;
      ghostMesh.geometry = tubeGeom;

      tTGeom = swapTrackedGeom(tTGeom, new TubeGeometry(curve, N, 0.011, 5, false));
      tT.geometry = tTGeom;

      startRing.position.copy(startPt);
      startDot.position.copy(startPt);
      chargeRing.position.copy(endPt);
      stationGroup.position.copy(endPt);
      stationGroup.position.y = 0.23;
      beam.position.copy(stationGroup.position).add(new Vector3(0, 0.45, 0));
      sweep.position.set(endPt.x, 0.25, endPt.z);

      cabCurve = buildCableCurve(stationGroup.position, parkPt);
      cabGeom = swapTrackedGeom(cabGeom, new TubeGeometry(cabCurve, 32, 0.007, 6, false));
      cab.geometry = cabGeom;
    };

    // Live theme updater (never restarts timeline)
    themeControllerRef.current = (nextTheme) => {
      const pal = getThemePalette(nextTheme);
      hemiLight.color.setHex(pal.hemiSky);
      hemiLight.groundColor.setHex(pal.hemiGround);
      hemiLight.intensity = pal.hemiIntensity;
      dirLight.intensity = pal.dirIntensity;

      govEntries.forEach(({ mat, zone, shadeOffset }) => {
        const hex = zone === 'north' ? pal.govNorth : zone === 'center' ? pal.govCenter : pal.govSouth;
        mat.color.setHex(hex).offsetHSL(0, 0, shadeOffset);
      });

      govBorderMat.color.setHex(pal.accent);
      outlineMat.color.setHex(pal.accent);
      dotMat.color.setHex(pal.accent);
      netMat.color.setHex(pal.accent);
      routeMat.color.setHex(pal.accent);
      ghostMat.color.setHex(pal.accent);
      startRingMat.color.setHex(pal.accent);
      chargeRingMat.color.setHex(pal.accent);
      statusMat.color.setHex(pal.accent);
      const isLightNext = nextTheme === 'light';
      carBodyMat.color.setHex(isLightNext ? 0x14954f : 0x1db863);
      carRimMat.color.setHex(isLightNext ? 0xc2cdc8 : 0xcfdad5);
      lineMat.color.setHex(pal.accent);
      darkMat.color.setHex(pal.stationDark);
      coneMat.color.setHex(pal.accent);
      ptMat.color.setHex(pal.accentBright);
      r0Mat.color.setHex(pal.accent);
      sweepMat.color.setHex(pal.accent);
      beamMat.color.setHex(pal.accent);
      carLight.color.setHex(pal.accent);
      headMat.color.setHex(pal.sparkColor);
      startDotMat.color.setHex(pal.sparkColor);
      sp0Mat.color.setHex(pal.sparkColor);
      sparkMat.color.setHex(pal.sparkColor);
      tTMat.color.setHex(pal.sparkColor);
      flowMat.color.setHex(pal.sparkColor);
      beacons.forEach((b) => b.r.material.color.setHex(pal.accent));
    };

    // ---- 7. Animation Loop (Container-responsive + Visibility-aware) ----
    const LOOP = 14;
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const targetVec = new Vector3();

    const updateExtras = (el, T, u, a) => {
      const pr = reducedMotion ? 1 : cl((el - 1.6) / 1.4);
      const count = Math.max(2, Math.floor(pr * outlinePts.length));
      outlineLine.geometry.setDrawRange(0, count);
      spark.visible = pr < 1;
      if (spark.visible) {
        const f = pr * (outlinePts.length - 1);
        const i = Math.min(outlinePts.length - 2, Math.floor(f));
        const w = f - i;
        const A0 = outlinePts[i];
        const B0 = outlinePts[i + 1];
        spark.position.set(
          (A0[0] + (B0[0] - A0[0]) * w - 9.55) * K,
          0.25,
          -(A0[1] + (B0[1] - A0[1]) * w - 33.8),
        );
      }

      netMat.opacity = 0.34 * (reducedMotion ? 1 : sm(el, 3.4, 4.6));
      beacons.forEach((b) => {
        const ph = (((el * 0.55 - b.d * 0.3) % 1) + 1) % 1;
        const ap = reducedMotion ? 1 : sm(el, 3.2 + b.d * 0.22, 3.8 + b.d * 0.22);
        b.r.scale.setScalar(0.3 + ph * 1.4);
        b.r.material.opacity = ap * (1 - ph) * 0.72;
        b.p.scale.y = Math.max(0.001, ap);
      });

      const sp = (el % 7) / 7;
      sweep.scale.setScalar(0.2 + sp * 7);
      sweepMat.opacity = (1 - sp) * 0.32 * (reducedMotion ? 0 : sm(el, 3.4, 3.8));

      const outFade = 1 - sm(T, 12.2, 13.4);
      tT.geometry.setDrawRange(0, Math.floor(cl(u * carStopU) * N) * 30);
      tTMat.opacity = 0.9 * (T >= 5.2 ? 1 : 0) * outFade;

      const cw = T > 10 ? sm(T, 10.5, 11.5) * (1 - sm(T, 12.8, 13.8)) : 0;
      beamMat.opacity = 0.22 * cw;
      beam.scale.y = 0.6 + 0.4 * cw;
      carLight.intensity = 1.6 * a;

      mapGroup.visible = reducedMotion || el > 1.4;
      govBorderMat.opacity = 0.42 * (reducedMotion ? 1 : sm(el, 1.6, 2.8));

      const pe = reducedMotion ? 1 : sm(el, 0.5, 3.0);
      const ee = pe * pe * (3 - 2 * pe);
      const pp = pg.attributes.position.array;
      for (let i = 0; i < particleCount * 3; i += 1) {
        pp[i] = pa[i] + (pb[i] - pa[i]) * ee;
      }
      pg.attributes.position.needsUpdate = true;

      pts.visible = !reducedMotion && el < 4.4;
      ptMat.opacity = 0.9 * sm(el, 0.2, 0.7) * (1 - sm(el, 2.9, 4.1));

      sp0.visible = !reducedMotion && el < 0.9;
      sp0.scale.setScalar(0.4 + sm(el, 0, 0.45) * 1.2);

      r0.visible = !reducedMotion && el > 0.35 && el < 1.9;
      const rr = cl((el - 0.35) / 1.4);
      r0.scale.setScalar(0.1 + rr * 10);
      r0Mat.opacity = (1 - rr) * 0.8;

      hlMat.opacity = a;
      coneMat.opacity = 0.09 * a;

      if (u > 0.001 && u < 0.999 && a > 0.5) {
        for (let s = 0; s < 2; s += 1) {
          const i = trI++ % TN;
          trP[i * 3] = carGroup.position.x + (Math.random() - 0.5) * 0.08;
          trP[i * 3 + 1] = 0.26 + Math.random() * 0.06;
          trP[i * 3 + 2] = carGroup.position.z + (Math.random() - 0.5) * 0.08;
          trL[i] = 1;
        }
      }
      for (let i = 0; i < TN; i += 1) {
        trL[i] = Math.max(0, trL[i] - 0.02);
        trC[i * 3] = 0.25 * trL[i];
        trC[i * 3 + 1] = 0.88 * trL[i];
        trC[i * 3 + 2] = 0.5 * trL[i];
      }
      trG.attributes.position.needsUpdate = true;
      trG.attributes.color.needsUpdate = true;

      const cd = T < 13 ? sm(T, 10.8, 11.6) : 1 - sm(T, 13, 13.8);
      cab.geometry.setDrawRange(0, Math.floor(cd * 32) * 36);
      cab.visible = cd > 0.02;

      flowOrbs.forEach((m, idx) => {
        m.visible = T > 11.6 && T < 13;
        m.position.copy(cabCurve.getPoint((el * 0.9 + idx / 5) % 1));
      });
    };

    const renderFrame = (el) => {
      const intro = reducedMotion ? 1 : sm(el, 1.8, 3.6);
      const t = el - 4.8;
      const cycleIndex = t < 0 ? 0 : Math.floor(t / LOOP);
      if (cycleIndex !== activeCycle) {
        activeCycle = cycleIndex;
        applyRoute(cycleIndex);
      }
      const T = t < 0 ? -1 : t % LOOP;

      mapGroup.scale.y = 0.05 + 0.95 * (1 + 2.7 * Math.pow(intro - 1, 3) + 1.7 * Math.pow(intro - 1, 2));
      outlineMat.opacity = reducedMotion ? 1 : sm(el, 1.5, 1.9);
      dotMat.opacity = 0.72 * intro;

      const out = 1 - sm(T, 12.2, 13.4);
      const a = T < 0 ? 0 : sm(T, 0.3, 1.5) * out;
      const p = cl((T - 2) / 3.5);
      const draw = sm(p, 0, 1);
      const u = sm(cl((T - 5.2) / 6), 0, 1);
      const ra = (T >= 2 ? 1 : 0) * out;

      tubeGeom.setDrawRange(0, Math.max(0, Math.floor(draw * N) * 36));
      routeMat.opacity = ra;
      ghostMat.opacity = 0.14 * ra * (T >= 1.5 ? 1 : 0);
      headMesh.visible = ra > 0.01 && draw < 1 && draw > 0;
      headMesh.position.copy(curve.getPointAt(Math.max(draw, 0.001)));

      const pu = (el % 1.6) / 1.6;
      const sa = intro * (T < 0 ? 0 : sm(T, 0.6, 1.2)) * out * 0.9;
      startRing.scale.setScalar(0.6 + pu * 1.4);
      startRingMat.opacity = sa * (1 - pu);
      startDot.visible = sa > 0.02;

      const ch = T > 11.2 && T < 13.2 ? (T - 11.2) / 2 : 0;
      chargeRing.scale.setScalar(0.5 + ch * 3.5);
      chargeRingMat.opacity = ch ? 0.9 * (1 - ch) : 0;

      statusMat.opacity = 0.35 + 0.65 * sm(T, 10, 11.5) * (1 - sm(T, 12.6, 13.8));
      stationGroup.visible = intro > 0.3;

      carGroup.visible = a > 0.01;
      const carFading = a < 0.995;
      [carBodyMat, carGlassMat, carRimMat, tireMat].forEach((mat) => {
        if (mat.transparent !== carFading) {
          mat.transparent = carFading;
          mat.needsUpdate = true;
        }
        mat.opacity = a;
      });
      lineMat.opacity = 0;

      // Park the car cleanly behind/before the borne (never intersecting stationGroup)
      const q = Math.max(u * carStopU, 0.0005);
      const tan = curve.getTangentAt(q);
      carGroup.position.copy(curve.getPointAt(q));
      carGroup.rotation.y = Math.atan2(tan.x, tan.z);

      // Controlled subtle cinematic camera framing (-38% zoom & rotation amplitude)
      const user = interactionRef.current;
      const hk = reducedMotion ? 0 : 1 - sm(el, 0, 3.2);
      const k = sm(T, 5, 7) * (1 - sm(T, 11.4, 13));
      const kr = reducedMotion ? 0 : sm(T, -0.4, 0.3) * (1 - sm(T, 3, 4.2));
      const az = 0.041 * Math.sin(el * 0.14) + hk * 0.168 + kr * T * 0.062 + user.azOffset;
      const elev = cl(1.02 - 0.035 * k + hk * 0.125 - kr * 0.096 + user.elevOffset, 0.38, 1.48);
      const mobileFactor = cl((0.85 - camera.aspect) / 0.35, 0, 1);
      const fit = Math.max(0.92, 1.05 / Math.max(camera.aspect, 0.65));
      const dist = (11.4 - 0.88 * k + hk * 0.58) * (1 - 0.088 * kr) * fit * 1.14;

      // Full-height desktop right-aligned framing with zero edge clipping
      const rightBias = (-2.65 + 0.48 * mobileFactor) * (1 - k * 0.128);
      targetVec.set(0, 0.12, 0).lerp(startPt, kr * 0.51).lerp(carGroup.position, k * 0.51);
      targetVec.x += rightBias;
      camera.position.set(
        targetVec.x + Math.sin(az) * Math.cos(elev) * dist,
        targetVec.y + Math.sin(elev) * dist,
        targetVec.z + Math.cos(az) * Math.cos(elev) * dist,
      );
      camera.lookAt(targetVec);

      updateExtras(el, T, u, a);
      renderer.setClearColor(0x000000, 0);
      renderer.render(scene, camera);
    };

    interactionRef.current.renderNow = () => {
      renderFrame(reducedMotion ? 9.5 : interactionRef.current.elapsed);
    };

    let inViewport = true;
    let pageHidden = document.hidden;
    let loopActive = false;
    let contextLost = false;

    const syncSize = () => {
      const w = Math.max(1, stage.clientWidth);
      const h = Math.max(1, stage.clientHeight);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      if (!loopActive && !contextLost) {
        renderFrame(reducedMotion ? 9.5 : interactionRef.current.elapsed);
      }
    };
    syncSize();

    const resizeObserver = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(syncSize)
      : null;
    resizeObserver?.observe(stage);

    const clock = new Clock();
    const tick = () => {
      const dt = Math.min(clock.getDelta(), 0.1);
      interactionRef.current.elapsed += dt;
      renderFrame(interactionRef.current.elapsed);
    };

    const syncLoop = () => {
      if (reducedMotion || disposed) return;
      const shouldRun = !pageHidden && inViewport && !contextLost;
      if (shouldRun && !loopActive) {
        loopActive = true;
        clock.getDelta();
        renderer.setAnimationLoop(tick);
      } else if (!shouldRun && loopActive) {
        loopActive = false;
        renderer.setAnimationLoop(null);
      }
    };

    const io = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(([entry]) => {
        inViewport = entry?.isIntersecting ?? true;
        syncLoop();
      }, { threshold: 0 })
      : null;
    io?.observe(stage);

    const handleVisibility = () => {
      pageHidden = document.hidden;
      syncLoop();
    };
    const handlePageHide = () => {
      pageHidden = true;
      syncLoop();
    };
    const handlePageShow = () => {
      pageHidden = document.hidden;
      syncLoop();
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('pageshow', handlePageShow);

    const handleContextLost = (ev) => {
      ev.preventDefault();
      contextLost = true;
      syncLoop();
    };
    const handleContextRestored = () => {
      contextLost = false;
      syncSize();
      if (reducedMotion) {
        renderFrame(9.5);
      } else {
        syncLoop();
      }
    };
    canvas.addEventListener('webglcontextlost', handleContextLost, false);
    canvas.addEventListener('webglcontextrestored', handleContextRestored, false);

    let staticTimer = null;
    if (reducedMotion) {
      interactionRef.current.elapsed = 9.5;
      renderFrame(9.5);
      staticTimer = window.setTimeout(() => renderFrame(9.5), 750);
    } else {
      syncLoop();
    }

    return () => {
      disposed = true;
      loopActive = false;
      themeControllerRef.current = null;
      interactionRef.current.renderNow = null;
      if (staticTimer) window.clearTimeout(staticTimer);
      renderer.setAnimationLoop(null);
      resizeObserver?.disconnect();
      io?.disconnect();
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('pageshow', handlePageShow);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);
      disposables.geometries.forEach((g) => g.dispose());
      disposables.materials.forEach((m) => m.dispose());
      disposables.textures.forEach((t) => t.dispose());
      renderer.dispose();
    };
    // Intentionally initialize WebGL once per mount; theme updates via themeControllerRef
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handlePointerDown = (event) => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    interactionRef.current.dragging = true;
    interactionRef.current.lastX = event.clientX;
    interactionRef.current.lastY = event.clientY;
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const handlePointerMove = (event) => {
    const user = interactionRef.current;
    if (!user.dragging) return;
    const dx = event.clientX - user.lastX;
    const dy = event.clientY - user.lastY;
    user.lastX = event.clientX;
    user.lastY = event.clientY;
    user.azOffset = cl(user.azOffset - dx * 0.008, -Math.PI, Math.PI);
    user.elevOffset = cl(user.elevOffset + dy * 0.004, -0.45, 0.38);
    user.renderNow?.();
  };

  const handlePointerEnd = () => {
    interactionRef.current.dragging = false;
  };

  return (
    <div
      ref={stageRef}
      className={styles.stage}
      role="img"
      aria-label="Carte 3D interactive de la Tunisie avec véhicule électrique et borne de recharge"
    >
      {webglFailed ? (
        <div className={styles.fallback} aria-hidden="true">
          <Icon name="ev_station" size={40} />
        </div>
      ) : (
        <canvas
          ref={canvasRef}
          className={styles.canvas}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
        />
      )}
    </div>
  );
}
