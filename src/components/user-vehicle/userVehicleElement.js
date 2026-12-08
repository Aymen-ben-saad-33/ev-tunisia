import { buildUserVehicleSvg } from './userVehicleSvg.js';

const span = (className) => {
  const el = document.createElement('span');
  el.className = className;
  el.setAttribute('aria-hidden', 'true');
  return el;
};

/**
 * Élément DOM autonome, utilisable tel quel par Leaflet (L.divIcon) et MapLibre (Marker).
 *
 *   .uvm
 *   ├─ .uvm__accuracy   disque de précision GPS (rayon en px, mis à jour au zoom)
 *   ├─ .uvm__pulse      anneau qui pulse jusqu'au bord du disque
 *   ├─ .uvm__rotor      voiture (SVG inline ou <img> PNG) — c'est lui qui tourne en Leaflet
 *   └─ .uvm__dot        point vert de secours (affiché si data-fallback="true")
 *
 * @param {object}  [o]
 * @param {number}  [o.size=72]            côté de la boîte de la voiture, en px
 * @param {string}  [o.imageSrc]           PNG transparent optionnel ; sinon SVG inline (ne peut pas échouer au chargement)
 * @param {boolean} [o.rotateInternally]   true en Leaflet ; false en MapLibre (c'est Marker.setRotation qui tourne)
 */
export function createUserVehicleElement({
  size = 72,
  imageSrc = null,
  rotateInternally = true,
  label = 'Ma position',
} = {}) {
  const root = document.createElement('div');
  root.className = 'uvm';
  root.setAttribute('role', 'img');
  root.setAttribute('aria-label', label);
  root.style.setProperty('--uvm-size', `${size}px`);
  root.style.setProperty('--uvm-accuracy', `${Math.round(size * 0.8)}px`);

  const accuracy = span('uvm__accuracy');
  const pulse = span('uvm__pulse');
  const rotor = span('uvm__rotor');
  const dot = span('uvm__dot');
  root.append(accuracy, pulse, rotor, dot);
  root.dataset.accuracy = 'off';

  const showFallback = () => {
    root.dataset.fallback = 'true';
  };

  try {
    if (imageSrc) {
      const img = new Image();
      img.alt = '';
      img.decoding = 'async';
      img.draggable = false;
      img.addEventListener('error', showFallback, { once: true });
      img.src = imageSrc;
      rotor.appendChild(img);
    } else {
      // Chaîne constante générée par notre code : pas d'entrée utilisateur dans ce HTML.
      rotor.innerHTML = buildUserVehicleSvg();
    }
  } catch {
    showFallback();
  }

  return {
    element: root,

    /** Rotation CSS (Leaflet). No-op en MapLibre où la rotation est portée par le Marker. */
    setHeading(deg) {
      if (rotateInternally) rotor.style.transform = `rotate(${deg.toFixed(1)}deg)`;
    },

    /** Rayon de précision en px, ou null si inconnu (le disque est alors masqué). */
    setAccuracyPx(px) {
      if (px == null) {
        root.dataset.accuracy = 'off';
        return;
      }
      root.dataset.accuracy = 'on';
      root.style.setProperty('--uvm-accuracy', `${Math.round(px * 2)}px`);
    },

    setLabel(text) {
      root.setAttribute('aria-label', text);
    },

    destroy() {
      root.remove();
    },
  };
}
