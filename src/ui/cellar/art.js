// Hand-drawn pieces for the Crumb Cellar (inline SVG, same inky style as icons.js).
import { h } from '../dom.js';
import { icon } from '../icons.js';

const INK = '#3a2622';
const svg = (box, inner, cls) => { const s = h('span', { class: 'ce-svg ' + cls }); s.innerHTML = `<svg viewBox="${box}"><g stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${inner}</g></svg>`; return s; };

const face = (y = 46) => `<circle cx="38" cy="${y}" r="3" fill="${INK}" stroke="none"/><circle cx="62" cy="${y}" r="3" fill="${INK}" stroke="none"/>`;
const blush = (y = 54) => `<circle cx="30" cy="${y}" r="5" fill="#ff8fb1" stroke="none" opacity=".7"/><circle cx="70" cy="${y}" r="5" fill="#ff8fb1" stroke="none" opacity=".7"/>`;
const body = (c, belly) => `<ellipse cx="50" cy="82" rx="27" ry="20" fill="${c}"/><ellipse cx="50" cy="86" rx="15" ry="12" fill="${belly}" stroke="none"/>`;
const head = (c) => `<ellipse cx="50" cy="48" rx="32" ry="27" fill="${c}"/>`;
const smile = '<path d="M44 57 Q47 61 50 57 Q53 61 56 57" fill="none"/>';
const TOYS = {
  bunny: `<ellipse cx="36" cy="17" rx="8" ry="19" fill="#fff"/><ellipse cx="64" cy="17" rx="8" ry="19" fill="#fff"/><ellipse cx="36" cy="18" rx="3.5" ry="12" fill="#ffb3cf" stroke="none"/><ellipse cx="64" cy="18" rx="3.5" ry="12" fill="#ffb3cf" stroke="none"/>${body('#fff', '#ffe3ee')}${head('#fff')}${face()}${blush()}${smile}`,
  bear: `<circle cx="25" cy="27" r="11" fill="#b9763f"/><circle cx="75" cy="27" r="11" fill="#b9763f"/>${body('#b9763f', '#f0cfa2')}${head('#b9763f')}<ellipse cx="50" cy="56" rx="13" ry="10" fill="#f0cfa2" stroke="none"/><ellipse cx="50" cy="52" rx="4" ry="3" fill="${INK}" stroke="none"/>${face(43)}${smile}`,
  duck: `<path d="M50 22 Q46 8 58 10" fill="none"/>${body('#ffd23f', '#fff0ae')}${head('#ffd23f')}${face(43)}${blush(52)}<ellipse cx="50" cy="55" rx="13" ry="6" fill="#ff9a3c"/>`,
  frog: `<circle cx="31" cy="25" r="12" fill="#6cc46a"/><circle cx="69" cy="25" r="12" fill="#6cc46a"/>${body('#6cc46a', '#d9f5c0')}${head('#6cc46a')}<circle cx="31" cy="24" r="4" fill="${INK}" stroke="none"/><circle cx="69" cy="24" r="4" fill="${INK}" stroke="none"/>${blush(50)}<path d="M36 52 Q50 64 64 52" fill="none"/>`,
  swan: `<path d="M14 66 Q18 98 54 96 Q90 94 90 62 Q74 74 60 68 Q72 50 68 32 Q62 12 44 16 Q30 22 36 36 L48 32 Q54 40 44 54 Q36 66 38 72 Q24 74 14 66 Z" fill="#ffd23f"/><path d="M36 34 L22 38 L36 26" fill="#ff7a3c"/><circle cx="45" cy="25" r="3" fill="${INK}" stroke="none"/><path d="M52 80 Q66 86 78 76" fill="none" stroke="#fff3b8"/><path d="M36 14 L38 4 L45 10 L52 3 L55 13" fill="#fff3b8"/>`,
};
export const toyEl = (id) => svg('0 0 100 104', TOYS[id], 'toy toy-' + id);
export const cherryEl = (cls = '') => svg('0 0 40 44', '<path d="M20 20 Q20 8 30 4" fill="none" stroke="#3f8f4a"/><circle cx="19" cy="28" r="13" fill="#ff2f5e"/><circle cx="14" cy="23" r="3.4" fill="#fff" stroke="none" opacity=".85"/>', 'cherry ' + cls);
export const clocheEl = () => svg('0 0 200 150', '<path d="M20 130 Q20 30 100 30 Q180 30 180 130 Z" fill="#dfe6f2"/><path d="M42 112 Q46 62 84 50" fill="none" stroke="#fff" stroke-width="9"/><circle cx="100" cy="20" r="11" fill="#ffc93c"/><rect x="10" y="127" width="180" height="13" rx="6.5" fill="#ffc93c"/>', 'cloche');
export const jarEl = (fill = 0.5) => {
  const y = 92 - 62 * Math.min(1, Math.max(0.1, fill));
  const coins = [[30, 0], [50, -3], [69, 1], [40, 13], [60, 12]].map(([x, d]) => `<ellipse cx="${x}" cy="${y + 4 + d}" rx="10" ry="6" fill="#ffd95c" stroke="#c77f00" stroke-width="2"/>`).join('');
  return svg('0 0 100 104', `<path d="M18 30 Q14 34 14 44 V84 Q14 98 28 98 H72 Q86 98 86 84 V44 Q86 34 82 30 Z" fill="#e6f6ff"/><path d="M17 ${y} H83 V84 Q83 95 72 95 H28 Q17 95 17 84 Z" fill="#ffc93c" stroke="none"/>${coins}<path d="M18 30 Q14 34 14 44 V84 Q14 98 28 98 H72 Q86 98 86 84 V44 Q86 34 82 30 Z" fill="none"/><path d="M25 46 V74" stroke="#fff" stroke-width="5"/><rect x="18" y="14" width="64" height="16" rx="6" fill="#ff5c8a"/>`, 'jar');
};

/** A toy as a bitmap for canvas games: { cv, ready }. toyImage.onReady fires as each one finishes loading. */
const bitmaps = {};
export function toyImage(id) {
  if (bitmaps[id]) return bitmaps[id];
  const w = 300, hh = 312, cv = document.createElement('canvas'), im = new Image(); cv.width = w; cv.height = hh;
  const bmp = (bitmaps[id] = { cv, ready: false });
  im.onload = () => { cv.getContext('2d').drawImage(im, 0, 0, w, hh); bmp.ready = true; toyImage.onReady?.(); };
  im.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${hh}" viewBox="0 0 100 104"><g stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${TOYS[id]}</g></svg>`);
  return bmp;
}
toyImage.onReady = null;

/** One of the game's icons as an image for canvases: { im, ready }. */
const pictures = {};
export function iconImage(name) {
  if (pictures[name]) return pictures[name];
  const p = (pictures[name] = { im: new Image(), ready: false });
  p.im.onload = () => { p.ready = true; };
  const el = icon(name).querySelector('svg').cloneNode(true); el.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); el.setAttribute('width', '200'); el.setAttribute('height', '200');
  p.im.src = 'data:image/svg+xml,' + encodeURIComponent(new XMLSerializer().serializeToString(el));
  return p;
}
