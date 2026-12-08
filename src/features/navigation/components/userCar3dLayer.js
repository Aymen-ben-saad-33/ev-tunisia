import {
  AdditiveBlending,
  BackSide,
  Camera,
  DoubleSide,
  FrontSide,
  Group,
  Matrix4,
  Mesh,
  NormalBlending,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector3,
  WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {
  createFixTween,
  normalizeFix,
  resolveHeading,
} from '../domain/userVehicle.js';
import {
  CAR_LENGTH_METERS,
  computeAccuracyRingRadiusMeters,
  computeCarVisualScale,
  headingToModelYawRad,
} from '../domain/userCar3dMath.js';

export const USER_CAR_3D_LAYER_ID = 'user-car-3d';

// EV Tunisia automotive PBR palette (sRGB values; converted to linear in shader)
const EV_GREEN = new Vector3(0.251, 0.882, 0.510);        // #40E182
const EV_GREEN_DEEP = new Vector3(0.051, 0.478, 0.243);   // #0D7A3E
const BODY_PAINT_LIGHT = new Vector3(0.078, 0.585, 0.310);
const BODY_PAINT_DARK = new Vector3(0.115, 0.720, 0.390);
const TIRE_RUBBER = new Vector3(0.095, 0.105, 0.102);
const RIM_ALLOY_LIGHT = new Vector3(0.760, 0.805, 0.785);
const RIM_ALLOY_DARK = new Vector3(0.810, 0.855, 0.835);

const DEFAULT_MODEL_URL = `${import.meta.env.BASE_URL}assets/models/ev-tunisia-car.glb`;

// Module-level GLB parse cache: fetched and decoded once per session
const modelCache = new Map();

async function loadCarTemplate(url = DEFAULT_MODEL_URL) {
  if (modelCache.has(url)) return modelCache.get(url);

  const promise = (async () => {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`GLB fetch failed (${response.status})`);
    }
    const arrayBuffer = await response.arrayBuffer();
    await MeshoptDecoder.ready;
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);

    const gltf = await new Promise((resolve, reject) => {
      loader.parse(arrayBuffer, '', resolve, reject);
    });

    if (!gltf?.scene) {
      throw new Error('Parsed GLB has no scene');
    }
    return gltf.scene;
  })().catch((err) => {
    modelCache.delete(url);
    throw err;
  });

  modelCache.set(url, promise);
  return promise;
}

const CAR_PBR_VERTEX_SHADER = `
  varying vec3 vNormal;
  varying vec3 vPos;

  void main() {
    vNormal = normalize(normal);
    vPos = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const CAR_PBR_FRAGMENT_SHADER = `
  precision highp float;

  uniform vec3 uBaseColor;
  uniform vec3 uAccentColor;
  uniform vec3 uViewDir;
  uniform float uMetallic;
  uniform float uRoughness;
  uniform float uClearcoat;
  uniform float uIsDark;

  varying vec3 vNormal;
  varying vec3 vPos;

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(uViewDir);

    // Ensure normal faces viewer if any sub-mesh has inverted winding
    if (dot(N, V) < 0.0) {
      N = -N;
    }

    // Work in linear color space for authentic automotive metallic paint contrast
    vec3 baseLin = pow(max(uBaseColor, vec3(0.001)), vec3(2.2));
    vec3 accentLin = pow(max(uAccentColor, vec3(0.001)), vec3(2.2));

    // Subtle ground-proximity ambient occlusion (grounds lower sills & wheel arches)
    float ao = mix(0.50, 1.0, smoothstep(0.0, 0.48, vPos.y));

    // 3-point automotive studio lighting in car-local space (Y = up)
    vec3 L1 = normalize(vec3(0.52, 0.82, 0.32));   // Crisp overhead sun / softbox key
    vec3 L2 = normalize(vec3(-0.72, 0.42, -0.55)); // Cool studio rim fill
    vec3 L3 = normalize(vec3(0.0, -1.0, 0.0));     // Road bounce

    float NdotL1 = max(dot(N, L1), 0.0);
    float NdotL2 = max(dot(N, L2), 0.0);
    float NdotV = max(dot(N, V), 0.001);

    // Hemisphere ambient (sky top -> dark asphalt bottom)
    float hemi = N.y * 0.5 + 0.5;
    vec3 skyCol = uIsDark > 0.5 ? vec3(0.14, 0.22, 0.18) : vec3(0.62, 0.70, 0.66);
    vec3 groundCol = uIsDark > 0.5 ? vec3(0.015, 0.03, 0.022) : vec3(0.09, 0.11, 0.10);
    vec3 ambient = mix(groundCol, skyCol, hemi) * (uIsDark > 0.5 ? 0.55 : 0.48) * ao;

    // Diffuse automotive body / rubber shading (metallic surfaces shift energy to specular)
    vec3 diffuseColor = baseLin * (1.0 - uMetallic * 0.65);
    vec3 diffuse = diffuseColor * (ambient + NdotL1 * 1.15 * ao + NdotL2 * 0.35 * ao);

    // Dual-lobe specular: broad metallic flake sheen + tight clearcoat highlight
    float specPower = mix(110.0, 10.0, clamp(uRoughness, 0.05, 1.0));
    vec3 H1 = normalize(L1 + V);
    vec3 H2 = normalize(L2 + V);
    float spec1 = pow(max(dot(N, H1), 0.0), specPower);
    float spec2 = pow(max(dot(N, H2), 0.0), specPower * 0.5) * 0.42;
    float coatSpec = pow(max(dot(N, H1), 0.0), 180.0) * uClearcoat * 0.65;

    // Schlick Fresnel reflection
    vec3 F0 = mix(vec3(0.04), baseLin, uMetallic);
    float fresnel = pow(1.0 - NdotV, 4.5);
    vec3 specTint = mix(vec3(1.0), baseLin, uMetallic * 0.72);
    vec3 specular = (F0 + (1.0 - F0) * fresnel) * specTint * (spec1 * 1.15 + spec2) + vec3(coatSpec);

    // Automotive studio horizon reflection sweep (creates sculpted hood/roof/fender shine)
    vec3 R = reflect(-V, N);
    float horizonBand = exp(-pow((R.y - 0.18) * 3.8, 2.0));
    float envUpper = smoothstep(-0.08, 0.48, R.y);
    vec3 envTop = uIsDark > 0.5 ? vec3(0.16, 0.42, 0.28) : vec3(0.75, 0.86, 0.80);
    vec3 envLow = uIsDark > 0.5 ? vec3(0.012, 0.035, 0.022) : vec3(0.10, 0.14, 0.12);
    vec3 envReflect = mix(envLow, envTop, envUpper) + vec3(horizonBand * (uIsDark > 0.5 ? 0.22 : 0.32));
    vec3 clearcoat = envReflect * (uClearcoat * (0.08 + 0.52 * fresnel)) * ao;

    // Subtle EV Tunisia lower-edge rim bounce on dark maps for instant silhouette separation
    float lowerBounce = max(dot(N, L3), 0.0) * (1.0 - clamp(vPos.y / 0.85, 0.0, 1.0));
    vec3 evBounce = accentLin * (lowerBounce * (uIsDark > 0.5 ? 0.16 : 0.03));

    vec3 color = diffuse + specular + clearcoat + evBounce;

    // ACES filmic tone mapping + sRGB gamma encoding
    color = (color * (2.51 * color + 0.03)) / (color * (2.43 * color + 0.59) + 0.14);
    color = pow(clamp(color, 0.0, 1.0), vec3(1.0 / 2.2));

    gl_FragColor = vec4(color, 1.0);
  }
`;

const GROUND_VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv * 2.0 - 1.0;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const GROUND_SHADOW_FRAGMENT_SHADER = `
  precision mediump float;

  uniform vec3 uAccentColor;
  uniform float uIsDark;
  uniform float uPulse;

  varying vec2 vUv;

  void main() {
    float r = length(vUv);
    if (r > 1.0) discard;

    // Grounded dark contact shadow directly under the chassis + subtle EV green perimeter halo
    float shadow = smoothstep(0.88, 0.18, r) * (uIsDark > 0.5 ? 0.52 : 0.36);
    float halo = smoothstep(1.0, 0.58, r) * smoothstep(0.35, 0.72, r) * (uIsDark > 0.5 ? 0.28 : 0.14) * uPulse;

    float a = clamp(shadow + halo, 0.0, 0.68);
    vec3 shadowCol = vec3(0.01, 0.03, 0.02);
    vec3 col = mix(shadowCol, uAccentColor, clamp(halo / max(a, 0.001), 0.0, 1.0));
    gl_FragColor = vec4(col * a, a);
  }
`;

const ACCURACY_FRAGMENT_SHADER = `
  precision mediump float;

  uniform vec3 uColor;
  uniform vec3 uDeepColor;
  uniform float uIsDark;
  uniform float uPulsePhase;
  uniform float uAnimate;

  varying vec2 vUv;

  void main() {
    float r = length(vUv);
    if (r > 1.0) discard;

    float fill = (1.0 - smoothstep(0.92, 1.0, r)) * (uIsDark > 0.5 ? 0.10 : 0.09);
    float border = smoothstep(0.935, 0.97, r) * (1.0 - smoothstep(0.985, 1.0, r)) * (uIsDark > 0.5 ? 0.65 : 0.55);

    float wave = 0.0;
    if (uAnimate > 0.5) {
      float waveR = mix(0.28, 1.0, uPulsePhase);
      float ringDist = abs(r - waveR);
      wave = (1.0 - smoothstep(0.0, 0.045, ringDist)) * (1.0 - uPulsePhase) * 0.38;
    }

    float a = clamp(fill + border + wave, 0.0, 0.80);
    if (uIsDark > 0.5) {
      gl_FragColor = vec4(uColor, a);
    } else {
      vec3 col = mix(uColor, uDeepColor, clamp(border + 0.35, 0.0, 1.0));
      gl_FragColor = vec4(col * a, a);
    }
  }
`;

function createCarMaterial({ baseColor, metallic, roughness, clearcoat, isDark, side = BackSide }) {
  return new ShaderMaterial({
    vertexShader: CAR_PBR_VERTEX_SHADER,
    fragmentShader: CAR_PBR_FRAGMENT_SHADER,
    uniforms: {
      uBaseColor: { value: baseColor.clone() },
      uAccentColor: { value: EV_GREEN.clone() },
      uViewDir: { value: new Vector3(0, 0.6, 0.8).normalize() },
      uMetallic: { value: metallic },
      uRoughness: { value: roughness },
      uClearcoat: { value: clearcoat },
      uIsDark: { value: isDark ? 1.0 : 0.0 },
    },
    transparent: false,
    depthTest: true,
    depthWrite: true,
    side,
  });
}

function createGroundMaterial(isDark) {
  return new ShaderMaterial({
    vertexShader: GROUND_VERTEX_SHADER,
    fragmentShader: GROUND_SHADOW_FRAGMENT_SHADER,
    uniforms: {
      uAccentColor: { value: EV_GREEN.clone() },
      uIsDark: { value: isDark ? 1.0 : 0.0 },
      uPulse: { value: 1.0 },
    },
    transparent: true,
    depthTest: true,
    depthWrite: false,
    side: DoubleSide,
    blending: NormalBlending,
    premultipliedAlpha: true,
  });
}

function createAccuracyMaterial(isDark) {
  return new ShaderMaterial({
    vertexShader: GROUND_VERTEX_SHADER,
    fragmentShader: ACCURACY_FRAGMENT_SHADER,
    uniforms: {
      uColor: { value: EV_GREEN.clone() },
      uDeepColor: { value: EV_GREEN_DEEP.clone() },
      uIsDark: { value: isDark ? 1.0 : 0.0 },
      uPulsePhase: { value: 0.0 },
      uAnimate: { value: 0.0 },
    },
    transparent: true,
    depthTest: true,
    depthWrite: false,
    side: DoubleSide,
    blending: isDark ? AdditiveBlending : NormalBlending,
    premultipliedAlpha: !isDark,
  });
}

function applyThemeToMaterials(materials, theme) {
  const isDark = theme === 'dark';

  materials.body.uniforms.uBaseColor.value.copy(isDark ? BODY_PAINT_DARK : BODY_PAINT_LIGHT);
  materials.body.uniforms.uIsDark.value = isDark ? 1.0 : 0.0;

  materials.rim.uniforms.uBaseColor.value.copy(isDark ? RIM_ALLOY_DARK : RIM_ALLOY_LIGHT);
  materials.rim.uniforms.uIsDark.value = isDark ? 1.0 : 0.0;

  materials.tire.uniforms.uIsDark.value = isDark ? 1.0 : 0.0;

  materials.ground.uniforms.uIsDark.value = isDark ? 1.0 : 0.0;

  materials.accuracy.uniforms.uIsDark.value = isDark ? 1.0 : 0.0;
  materials.accuracy.blending = isDark ? AdditiveBlending : NormalBlending;
  materials.accuracy.premultipliedAlpha = !isDark;
  materials.accuracy.needsUpdate = true;
}

function prefersReducedMotion() {
  return typeof window !== 'undefined'
    && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

/**
 * Attaches the opaque PBR 3D EV car custom layer to MapLibre GL JS,
 * sharing MapLibre's single WebGL context and reusing userVehicle.js fix/heading/tween math.
 *
 * Line overlays (`creases`, `sections`, `edges`) are excluded so only smooth solid automotive
 * bodywork, grounded dark rubber tires, and satin metallic alloy rims are rendered.
 */
export function attachMapLibreUserCar3D({
  maplibre,
  map,
  fix = null,
  theme: initialTheme = 'light',
  active: initialActive = true,
  modelUrl = DEFAULT_MODEL_URL,
  onReady = null,
  onError = null,
}) {
  let destroyed = false;
  let currentTheme = initialTheme === 'dark' ? 'dark' : 'light';
  let isPulseActive = Boolean(initialActive);
  let modelReady = false;
  let renderer = null;

  const scene = new Scene();
  const camera = new Camera();
  camera.matrixAutoUpdate = false;

  const carRoot = new Group();
  carRoot.matrixAutoUpdate = false;
  carRoot.visible = false;
  scene.add(carRoot);

  const accuracyRoot = new Group();
  accuracyRoot.matrixAutoUpdate = false;
  accuracyRoot.visible = false;
  scene.add(accuracyRoot);

  const isDarkInitial = currentTheme === 'dark';

  const bodyMat = createCarMaterial({
    baseColor: isDarkInitial ? BODY_PAINT_DARK : BODY_PAINT_LIGHT,
    metallic: 0.42,
    roughness: 0.24,
    clearcoat: 0.85,
    isDark: isDarkInitial,
  });
  const rimMat = createCarMaterial({
    baseColor: isDarkInitial ? RIM_ALLOY_DARK : RIM_ALLOY_LIGHT,
    metallic: 0.85,
    roughness: 0.26,
    clearcoat: 0.35,
    isDark: isDarkInitial,
  });
  const tireMat = createCarMaterial({
    baseColor: TIRE_RUBBER,
    metallic: 0.04,
    roughness: 0.88,
    clearcoat: 0.0,
    isDark: isDarkInitial,
  });

  const groundMat = createGroundMaterial(isDarkInitial);
  const accuracyMat = createAccuracyMaterial(isDarkInitial);

  const materials = {
    body: bodyMat,
    rim: rimMat,
    tire: tireMat,
    ground: groundMat,
    accuracy: accuracyMat,
  };

  // Contact shadow + subtle EV green perimeter halo under the car
  const groundGeom = new PlaneGeometry(3.2, CAR_LENGTH_METERS * 1.42);
  groundGeom.rotateX(-Math.PI / 2);
  const groundMesh = new Mesh(groundGeom, groundMat);
  groundMesh.position.y = 0.01;
  groundMesh.renderOrder = 1;
  carRoot.add(groundMesh);

  // True metric GPS accuracy ring
  const accuracyGeom = new PlaneGeometry(2, 2);
  accuracyGeom.rotateX(-Math.PI / 2);
  const accuracyMesh = new Mesh(accuracyGeom, accuracyMat);
  accuracyMesh.position.y = 0.005;
  accuracyMesh.renderOrder = 0;
  accuracyRoot.add(accuracyMesh);

  let anchor = null;
  let lastHeading = 0;
  let lastKey = '';
  let currentAccuracy = null;
  let currentPose = null;
  let tweenRunning = false;
  let tweenStopTimer = null;

  const matTranslate = new Matrix4();
  const matScale = new Matrix4();
  const matRotX = new Matrix4().makeRotationX(Math.PI / 2);
  const matRotY = new Matrix4();
  const matModel = new Matrix4();
  const matAccTranslate = new Matrix4();
  const matAccScale = new Matrix4();
  const matAccModel = new Matrix4();
  const scratchViewDir = new Vector3();

  const tween = createFixTween(({ lat, lng, heading }) => {
    currentPose = { lat, lng, heading };
    tweenRunning = true;
    if (tweenStopTimer) window.clearTimeout(tweenStopTimer);
    tweenStopTimer = window.setTimeout(() => { tweenRunning = false; }, 120);
    if (!destroyed) map?.triggerRepaint?.();
  });

  const fail = (reason, err) => {
    if (destroyed) return;
    onError?.(reason, err);
    destroy();
  };

  const customLayer = {
    id: USER_CAR_3D_LAYER_ID,
    type: 'custom',
    renderingMode: '3d',

    onAdd(_map, gl) {
      try {
        if (!renderer) {
          renderer = new WebGLRenderer({
            canvas: map.getCanvas(),
            context: gl,
            antialias: true,
          });
          renderer.autoClear = false;
        }
      } catch (err) {
        fail('renderer_init_error', err);
      }
    },

    render(gl, args) {
      if (destroyed || !renderer || !modelReady || !currentPose) return;

      try {
        const rawMatrix = (ArrayBuffer.isView(args) || Array.isArray(args))
          ? args
          : (args?.defaultProjectionData?.mainMatrix
            ?? args?.modelViewProjectionMatrix
            ?? args?.projectionMatrix);
        if (!rawMatrix) return;

        const { lat, lng, heading } = currentPose;
        const merc = maplibre.MercatorCoordinate.fromLngLat([lng, lat], 0);
        const meterScale = merc.meterInMercatorCoordinateUnits();
        const zoom = map.getZoom();
        const visualScale = computeCarVisualScale({ lat, zoom });
        const s = meterScale * visualScale;

        // T(mercator) * S(s, -s, s) * Rx(PI/2) * Ry(yaw), lifted 0.02 * s above road
        const yaw = headingToModelYawRad(heading);
        matTranslate.makeTranslation(merc.x, merc.y, (merc.z ?? 0) + 0.02 * s);
        matScale.makeScale(s, -s, s);
        matRotY.makeRotationY(yaw);

        matModel
          .copy(matTranslate)
          .multiply(matScale)
          .multiply(matRotX)
          .multiply(matRotY);
        carRoot.matrix.copy(matModel);
        carRoot.matrixWorld.copy(matModel);
        carRoot.updateMatrixWorld(true);
        carRoot.visible = true;

        // Compute true view direction in car-local space for physically accurate Fresnel & specular
        const pitchRad = ((map.getPitch?.() ?? 55) * Math.PI) / 180;
        const relBearingRad = (((map.getBearing?.() ?? 0) - heading) * Math.PI) / 180;
        const sinPitch = Math.sin(pitchRad);
        scratchViewDir
          .set(Math.sin(relBearingRad) * sinPitch, Math.cos(pitchRad), -Math.cos(relBearingRad) * sinPitch)
          .normalize();
        bodyMat.uniforms.uViewDir.value.copy(scratchViewDir);
        rimMat.uniforms.uViewDir.value.copy(scratchViewDir);
        tireMat.uniforms.uViewDir.value.copy(scratchViewDir);

        // True metric GPS accuracy ring
        const ringRadiusM = computeAccuracyRingRadiusMeters({
          accuracyMeters: currentAccuracy,
          visualScale,
        });
        if (ringRadiusM != null) {
          const rs = meterScale * ringRadiusM;
          matAccTranslate.makeTranslation(merc.x, merc.y, (merc.z ?? 0) + 0.008 * s);
          matAccScale.makeScale(rs, -rs, meterScale);
          matAccModel.copy(matAccTranslate).multiply(matAccScale).multiply(matRotX);
          accuracyRoot.matrix.copy(matAccModel);
          accuracyRoot.matrixWorld.copy(matAccModel);
          accuracyRoot.updateMatrixWorld(true);
          accuracyRoot.visible = true;
        } else {
          accuracyRoot.visible = false;
        }

        const reduceMotion = prefersReducedMotion();
        const shouldPulse = isPulseActive && !reduceMotion;
        if (shouldPulse) {
          const phase = ((performance.now() % 2600) / 2600);
          groundMat.uniforms.uPulse.value = 0.88 + 0.16 * Math.sin(phase * Math.PI * 2);
          accuracyMat.uniforms.uPulsePhase.value = phase;
          accuracyMat.uniforms.uAnimate.value = 1.0;
        } else {
          groundMat.uniforms.uPulse.value = 1.0;
          accuracyMat.uniforms.uAnimate.value = 0.0;
        }

        camera.projectionMatrix.fromArray(rawMatrix);
        camera.matrixWorldInverse.identity();

        renderer.resetState();
        // Clear depth only so nearby 3D buildings never slice through the scaled navigation vehicle,
        // while keeping full depth testing active for clean self-occlusion of body, tires, and rims.
        gl.depthMask(true);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        renderer.render(scene, camera);

        if (tweenRunning || shouldPulse) {
          map.triggerRepaint();
        }
      } catch (err) {
        fail('render_error', err);
      }
    },

    onRemove() {
      // Renderer disposal handled in destroy() so style swaps can re-add cleanly
    },
  };

  let notifiedReady = false;
  const ensureLayerAdded = () => {
    if (destroyed || !map || !modelReady) return;
    try {
      if (map.getStyle?.() && !map.getLayer(USER_CAR_3D_LAYER_ID)) {
        map.addLayer(customLayer);
        map.triggerRepaint();
      }
      if (!notifiedReady && map.getLayer?.(USER_CAR_3D_LAYER_ID)) {
        notifiedReady = true;
        onReady?.();
      }
    } catch (err) {
      fail('add_layer_error', err);
    }
  };

  const handleStyleLoad = () => {
    if (destroyed) return;
    applyThemeToMaterials(materials, currentTheme);
    ensureLayerAdded();
  };

  const handleStyleData = () => {
    if (destroyed) return;
    if (!map.getLayer(USER_CAR_3D_LAYER_ID)) {
      ensureLayerAdded();
    }
  };

  const canvas = map?.getCanvas?.();
  const handleContextLost = () => {
    fail('webgl_context_lost');
  };

  map?.on?.('style.load', handleStyleLoad);
  map?.on?.('styledata', handleStyleData);
  canvas?.addEventListener?.('webglcontextlost', handleContextLost, false);

  // Load & decode GLB once, strip noisy wireframe line layers, attach opaque automotive PBR materials
  loadCarTemplate(modelUrl)
    .then((templateScene) => {
      if (destroyed) return;

      const visualGroup = templateScene.clone(true);
      const lineNodes = [];
      visualGroup.traverse((node) => {
        const lowerName = String(node.name ?? '').toLowerCase();
        if (node.isLineSegments || node.isLine || lowerName === 'creases' || lowerName === 'sections' || lowerName === 'edges') {
          lineNodes.push(node);
        } else if (node.isMesh) {
          const matName = String(node.material?.name ?? '').toLowerCase();
          if (matName === 'rim') {
            node.material = rimMat;
          } else if (matName === 'tire') {
            node.material = tireMat;
          } else {
            node.material = bodyMat;
          }
          node.renderOrder = 2;
          node.frustumCulled = false;
        }
      });
      for (const n of lineNodes) n.parent?.remove(n);
      carRoot.add(visualGroup);

      modelReady = true;
      ensureLayerAdded();
    })
    .catch((err) => {
      fail('glb_load_error', err);
    });

  const update = (raw) => {
    if (destroyed) return;
    const normalized = normalizeFix(raw);
    if (!normalized) return;

    const key = `${normalized.lat}|${normalized.lng}|${normalized.heading}|${normalized.accuracy}|${normalized.timestamp}`;
    if (key === lastKey) return;
    lastKey = key;

    const resolved = resolveHeading({ anchor, fix: normalized, lastHeading });
    anchor = resolved.anchor;
    lastHeading = resolved.heading;
    currentAccuracy = normalized.accuracy;

    tween.push({ lat: normalized.lat, lng: normalized.lng, heading: lastHeading });
  };

  const setTheme = (nextTheme) => {
    const normalized = nextTheme === 'dark' ? 'dark' : 'light';
    if (normalized === currentTheme) return;
    currentTheme = normalized;
    applyThemeToMaterials(materials, currentTheme);
    if (!destroyed) map?.triggerRepaint?.();
  };

  const setActive = (active) => {
    const next = Boolean(active);
    if (next === isPulseActive) return;
    isPulseActive = next;
    if (!destroyed) map?.triggerRepaint?.();
  };

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    tween.stop();
    if (tweenStopTimer) window.clearTimeout(tweenStopTimer);
    map?.off?.('style.load', handleStyleLoad);
    map?.off?.('styledata', handleStyleData);
    canvas?.removeEventListener?.('webglcontextlost', handleContextLost, false);

    try {
      if (map?.getLayer?.(USER_CAR_3D_LAYER_ID)) {
        map.removeLayer(USER_CAR_3D_LAYER_ID);
      }
    } catch {
      // Map may already be removed
    }

    groundGeom.dispose();
    accuracyGeom.dispose();
    bodyMat.dispose();
    rimMat.dispose();
    tireMat.dispose();
    groundMat.dispose();
    accuracyMat.dispose();

    if (renderer) {
      renderer.dispose();
      renderer = null;
    }
  }

  if (fix) update(fix);

  return { update, setTheme, setActive, destroy };
}

/**
 * Attaches the same opaque PBR 3D EV car (`ev-tunisia-car.glb`) to the 2D Leaflet map
 * via a crisp HiDPI transparent WebGL canvas marker. Reuses the module-level GLB cache
 * and userVehicle.js fix/heading/tween math, rendering on-demand only when heading/theme changes.
 */
export function attachLeafletUserCar3D({
  L,
  map,
  fix = null,
  theme: initialTheme = 'light',
  size = 112,
  modelUrl = DEFAULT_MODEL_URL,
  onReady = null,
  onError = null,
}) {
  let destroyed = false;
  let currentTheme = initialTheme === 'dark' ? 'dark' : 'light';
  let modelReady = false;
  let renderer = null;
  let marker = null;

  const container = document.createElement('div');
  container.style.width = `${size}px`;
  container.style.height = `${size}px`;
  container.style.pointerEvents = 'none';
  container.style.position = 'relative';
  container.setAttribute('data-user-car-3d-2d', 'true');

  const canvas = document.createElement('canvas');
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.display = 'block';
  container.appendChild(canvas);

  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.5, 40);
  camera.position.set(0, 9.2, 4.0);
  camera.lookAt(0, 0.35, 0);

  const carRoot = new Group();
  carRoot.visible = false;
  scene.add(carRoot);

  const isDarkInitial = currentTheme === 'dark';
  const bodyMat = createCarMaterial({
    baseColor: isDarkInitial ? BODY_PAINT_DARK : BODY_PAINT_LIGHT,
    metallic: 0.42,
    roughness: 0.24,
    clearcoat: 0.85,
    isDark: isDarkInitial,
    side: FrontSide,
  });
  const rimMat = createCarMaterial({
    baseColor: isDarkInitial ? RIM_ALLOY_DARK : RIM_ALLOY_LIGHT,
    metallic: 0.85,
    roughness: 0.26,
    clearcoat: 0.35,
    isDark: isDarkInitial,
    side: FrontSide,
  });
  const tireMat = createCarMaterial({
    baseColor: TIRE_RUBBER,
    metallic: 0.04,
    roughness: 0.88,
    clearcoat: 0.0,
    isDark: isDarkInitial,
    side: FrontSide,
  });
  const groundMat = createGroundMaterial(isDarkInitial);

  const groundGeom = new PlaneGeometry(3.2, CAR_LENGTH_METERS * 1.42);
  groundGeom.rotateX(-Math.PI / 2);
  const groundMesh = new Mesh(groundGeom, groundMat);
  groundMesh.position.y = 0.01;
  groundMesh.renderOrder = 1;
  carRoot.add(groundMesh);

  let anchor = null;
  let lastHeading = 0;
  let lastKey = '';
  let currentPose = null;

  const baseViewDir = new Vector3(0, 8.85, 4.0).normalize();
  const localViewDir = new Vector3();

  const renderCar = () => {
    if (destroyed || !renderer || !modelReady || !currentPose) return;
    const yaw = headingToModelYawRad(currentPose.heading);
    carRoot.rotation.y = yaw;
    carRoot.visible = true;

    // Transform world view vector into car-local space
    const cosY = Math.cos(-yaw);
    const sinY = Math.sin(-yaw);
    localViewDir.set(
      baseViewDir.x * cosY + baseViewDir.z * sinY,
      baseViewDir.y,
      -baseViewDir.x * sinY + baseViewDir.z * cosY,
    ).normalize();
    bodyMat.uniforms.uViewDir.value.copy(localViewDir);
    rimMat.uniforms.uViewDir.value.copy(localViewDir);
    tireMat.uniforms.uViewDir.value.copy(localViewDir);

    renderer.render(scene, camera);
  };

  const ensureMarker = (lat, lng) => {
    if (destroyed || !map || !L) return;
    if (!marker) {
      const icon = L.divIcon({
        className: 'ev-car3d-2d-marker',
        html: container,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
      });
      marker = L.marker([lat, lng], {
        icon,
        interactive: false,
        keyboard: false,
        zIndexOffset: 1100,
      }).addTo(map);
    } else {
      marker.setLatLng([lat, lng]);
    }
  };

  const tween = createFixTween(({ lat, lng, heading }) => {
    currentPose = { lat, lng, heading };
    ensureMarker(lat, lng);
    renderCar();
  });

  const fail = (reason, err) => {
    if (destroyed) return;
    onError?.(reason, err);
    destroy();
  };

  try {
    renderer = new WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'default',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(size, size, false);
    renderer.setClearColor(0x000000, 0);
  } catch (err) {
    fail('leaflet_3d_renderer_error', err);
    return { update: () => {}, setTheme: () => {}, destroy: () => {} };
  }

  loadCarTemplate(modelUrl)
    .then((templateScene) => {
      if (destroyed) return;
      const visualGroup = templateScene.clone(true);
      const lineNodes = [];
      visualGroup.traverse((node) => {
        const lowerName = String(node.name ?? '').toLowerCase();
        if (node.isLineSegments || node.isLine || lowerName === 'creases' || lowerName === 'sections' || lowerName === 'edges') {
          lineNodes.push(node);
        } else if (node.isMesh) {
          const matName = String(node.material?.name ?? '').toLowerCase();
          if (matName === 'rim') node.material = rimMat;
          else if (matName === 'tire') node.material = tireMat;
          else node.material = bodyMat;
          node.renderOrder = 2;
        }
      });
      for (const n of lineNodes) n.parent?.remove(n);
      carRoot.add(visualGroup);

      modelReady = true;
      if (currentPose) {
        ensureMarker(currentPose.lat, currentPose.lng);
        renderCar();
      }
      onReady?.();
    })
    .catch((err) => {
      fail('leaflet_3d_glb_error', err);
    });

  const update = (raw) => {
    if (destroyed) return;
    const normalized = normalizeFix(raw);
    if (!normalized) return;

    const key = `${normalized.lat}|${normalized.lng}|${normalized.heading}|${normalized.accuracy}|${normalized.timestamp}`;
    if (key === lastKey) return;
    lastKey = key;

    const resolved = resolveHeading({ anchor, fix: normalized, lastHeading });
    anchor = resolved.anchor;
    lastHeading = resolved.heading;

    tween.push({ lat: normalized.lat, lng: normalized.lng, heading: lastHeading });
  };

  const setTheme = (nextTheme) => {
    const normalized = nextTheme === 'dark' ? 'dark' : 'light';
    if (normalized === currentTheme) return;
    currentTheme = normalized;
    const isDark = currentTheme === 'dark';
    bodyMat.uniforms.uBaseColor.value.copy(isDark ? BODY_PAINT_DARK : BODY_PAINT_LIGHT);
    bodyMat.uniforms.uIsDark.value = isDark ? 1.0 : 0.0;
    rimMat.uniforms.uBaseColor.value.copy(isDark ? RIM_ALLOY_DARK : RIM_ALLOY_LIGHT);
    rimMat.uniforms.uIsDark.value = isDark ? 1.0 : 0.0;
    tireMat.uniforms.uIsDark.value = isDark ? 1.0 : 0.0;
    groundMat.uniforms.uIsDark.value = isDark ? 1.0 : 0.0;
    renderCar();
  };

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    tween.stop();
    if (marker) {
      marker.remove();
      marker = null;
    }
    groundGeom.dispose();
    bodyMat.dispose();
    rimMat.dispose();
    tireMat.dispose();
    groundMat.dispose();
    if (renderer) {
      renderer.dispose();
      renderer = null;
    }
  }

  if (fix) update(fix);

  return { update, setTheme, destroy };
}
