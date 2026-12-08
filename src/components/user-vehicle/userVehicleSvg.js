/**
 * Voiture électrique en fil de fer, vue du dessus, nez vers le HAUT (= cap 0° / nord).
 *
 * Pourquoi une vue du dessus et pas une vue 3/4 ? Le marqueur tourne avec le cap : une vue 3/4
 * tournée de 180° montrerait la voiture « à l'envers ». En vue du dessus, la rotation est exacte.
 * L'effet 3D oblique vient de MapLibre : avec pitchAlignment: 'map', le marqueur est couché sur
 * le plan de la carte et s'incline avec le pitch (55–65° en conduite).
 *
 * Le même SVG sert au rendu inline (taille 100 %) et à l'export PNG (scripts/export-user-vehicle.mjs).
 * viewBox 72×72, voiture centrée, marge de 4 px pour la lueur.
 */

const GREEN = '#40E182'; // identité EV Tunisia
const BRIGHT = '#C4FFDC'; // phares / feux : un cran plus clair que le vert
const INK = '#03150B'; // sous-couche sombre : contraste sur les tuiles claires

const BODY =
  'M31 7 Q36 5.5 41 7 C45 8 47.5 11.5 48 18 C48.3 22 49.5 25 50 29 L50.2 44 ' +
  'C49.8 49 48.5 53 48 57 C47.5 62 45 65 41 66.5 Q36 67.5 31 66.5 C27 65 24.5 62 24 57 ' +
  'C23.5 53 22.2 49 21.8 44 L22 29 C22.5 25 23.7 22 24 18 C24.5 11.5 27 8 31 7 Z';

const WHEELS = [
  [20.6, 13, 3.8, 10], // avant gauche
  [47.6, 13, 3.8, 10], // avant droite
  [20.8, 47, 3.8, 11], // arrière gauche
  [47.4, 47, 3.8, 11], // arrière droite
];
const MIRRORS = [
  [18.6, 29.2, 3.6, 4.2],
  [49.8, 29.2, 3.6, 4.2],
];

const WINDSHIELD = 'M28.6 27 Q36 24.6 43.4 27 L45.6 35.4 L26.4 35.4 Z';
const ROOF = 'M26.4 35.4 H45.6 L45.2 47 H26.8 Z';
const REAR_GLASS = 'M26.8 47 H45.2 L43.4 53.6 Q36 55.6 28.6 53.6 Z';

const HOOD_LINES =
  'M36 8.5 V24.6 M29.2 12.5 Q36 14.6 42.8 12.5 M31.4 17.5 V23 M40.6 17.5 V23';
const SIDE_LINES = 'M24.6 30 V43.6 M47.4 30 V43.6';
const TRUNK_LINES = 'M29.4 58.4 Q36 60 42.6 58.4';
const HEADLIGHTS = 'M26.2 12 L31 9.4 M45.8 12 L41 9.4';
const TAILLIGHTS = 'M26.8 63.4 L31.2 64.8 M45.2 63.4 L40.8 64.8';

/** Maillage « fil de fer » : lignes horizontales + verticales, clippées à la carrosserie. */
const MESH = (() => {
  let d = '';
  for (let y = 9; y <= 67; y += 3.6) d += `M18 ${y.toFixed(1)} H54 `;
  for (let x = 24.6; x <= 47.5; x += 3.7) d += `M${x.toFixed(1)} 4 V70 `;
  return d.trim();
})();

const rects = (list, extra = '') =>
  list
    .map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.6" ${extra}/>`)
    .join('');

let counter = 0;

/**
 * @param {{ size?: number|string, idPrefix?: string }} [options]
 *   size      : '100%' pour le rendu inline, un nombre (px) pour un fichier autonome.
 *   idPrefix  : fixe les ids internes (export déterministe). Par défaut : compteur unique.
 */
export function buildUserVehicleSvg({ size = '100%', idPrefix } = {}) {
  const id = idPrefix ?? `uvm${(counter += 1)}`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 72 72" width="${size}" height="${size}" aria-hidden="true" focusable="false">
<defs>
  <clipPath id="${id}-body"><path d="${BODY}"/></clipPath>
  <filter id="${id}-glow" filterUnits="userSpaceOnUse" x="0" y="0" width="72" height="72" color-interpolation-filters="sRGB">
    <feGaussianBlur in="SourceGraphic" stdDeviation="1.4" result="b"/>
    <feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
  </filter>
</defs>
<g fill="${INK}" stroke="${INK}" stroke-linejoin="round">
  <path d="${BODY}" fill-opacity=".4" stroke-opacity=".68" stroke-width="3.8"/>
  ${rects(WHEELS, 'fill-opacity=".7" stroke="none"')}
  ${rects(MIRRORS, 'fill-opacity=".6" stroke="none"')}
</g>
<g fill="${GREEN}" fill-opacity=".16" stroke="none">
  <path d="${WINDSHIELD}"/><path d="${REAR_GLASS}"/>
</g>
<g clip-path="url(#${id}-body)" fill="none" stroke="${GREEN}" stroke-width=".4" stroke-opacity=".4">
  <path d="${MESH}"/>
</g>
<g filter="url(#${id}-glow)" fill="none" stroke="${GREEN}" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round">
  <path d="${BODY}"/>
  ${rects(WHEELS)}
  ${rects(MIRRORS, 'stroke-width=".9"')}
  <path d="${WINDSHIELD}"/><path d="${ROOF}"/><path d="${REAR_GLASS}"/>
  <path d="${ROOF}" transform="translate(0 -1.8)" stroke-opacity=".4"/>
  <path d="${HOOD_LINES}" stroke-width=".8" stroke-opacity=".75"/>
  <path d="${SIDE_LINES}" stroke-width=".8" stroke-opacity=".6"/>
  <path d="${TRUNK_LINES}" stroke-width=".8" stroke-opacity=".75"/>
  <path d="${HEADLIGHTS}" stroke="${BRIGHT}" stroke-width="1.6"/>
  <path d="${TAILLIGHTS}" stroke="${BRIGHT}" stroke-width="1.3"/>
</g>
</svg>`;
}
