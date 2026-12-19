// Looks for the puzzle twists: gift boxes, double-decker plates, cherry pops,
// sleepy kittens, frosted cells, locked cells and the rush-order ribbon.
import * as THREE from 'three';
import * as M from './models.js';

const G = {
  box: new THREE.BoxGeometry(1, 1, 1),
  ball: new THREE.SphereGeometry(1, 16, 12),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 20),
  torus: new THREE.TorusGeometry(1, 0.28, 8, 20),
  cone: new THREE.ConeGeometry(1, 1, 12),
};
function part(parent, geo, color, s, p, r = [0, 0, 0], opts) {
  const m = new THREE.Mesh(geo, opts ? M.mat(color, opts) : M.toon(color));
  m.scale.set(...s); m.position.set(...p); m.rotation.set(...r);
  m.castShadow = true; parent.add(m); return m;
}

/** A round pill label (distinct from the dark SWIZZY letter tiles). */
const pillCache = new Map();
export function pill(text, bg = '#ff5c8a', scale = 0.4) {
  const k = text + bg;
  if (!pillCache.has(k)) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    x.beginPath(); x.arc(64, 64, 52, 0, Math.PI * 2); x.fillStyle = bg; x.fill(); x.lineWidth = 9; x.strokeStyle = '#fff'; x.stroke();
    x.font = '900 60px "Arial Rounded MT Bold", "Arial Black", system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText(text, 64, 68);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; pillCache.set(k, t);
  }
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: pillCache.get(k), depthTest: false, transparent: true, toneMapped: false }));
  sp.scale.setScalar(scale); sp.renderOrder = 10; sp.layers.set(1);
  return sp;
}

const GIFT_COLS = [[0xff5c8a, 0xffd23f], [0x5fd3ff, 0xffffff], [0x8a5cf6, 0xffc93c], [0x3bb273, 0xff5c8a]];
/** A wrapped box sitting over the plate. */
export function giftBox(n = 0) {
  const [paper, ribbon] = GIFT_COLS[n % GIFT_COLS.length];
  const g = new THREE.Group();
  const lid = new THREE.Group(); g.add(lid);
  part(g, G.box, paper, [0.9, 0.5, 0.9], [0, 0.3, 0]);
  part(g, G.box, ribbon, [0.92, 0.51, 0.16], [0, 0.3, 0]);
  part(g, G.box, ribbon, [0.16, 0.51, 0.92], [0, 0.3, 0]);
  part(lid, G.box, paper, [0.98, 0.14, 0.98], [0, 0.6, 0]);
  part(lid, G.box, ribbon, [1.0, 0.15, 0.17], [0, 0.6, 0]);
  part(lid, G.box, ribbon, [0.17, 0.15, 1.0], [0, 0.6, 0]);
  for (const sx of [-1, 1]) part(lid, G.torus, ribbon, [0.14, 0.14, 0.18], [sx * 0.13, 0.76, 0], [0, 0, sx * 0.5]);
  part(lid, G.ball, ribbon, [0.07, 0.07, 0.07], [0, 0.72, 0]);
  part(g, G.box, 0xffffff, [0.05, 0.05, 0.05], [0, 0.95, 0]).visible = false;
  g.userData.lid = lid;
  return g;
}
/** A second dish stacked under the plate, plus a little "x2" flag. */
export function doubleDeck() {
  const g = new THREE.Group();
  const dish = part(g, G.cyl, 0xfff2dc, [0.62, 0.08, 0.62], [0, -0.06, 0]);
  dish.receiveShadow = true;
  part(g, G.torus, 0xff5c8a, [0.62, 0.62, 0.1], [0, -0.03, 0], [Math.PI / 2, 0, 0]);
  const flag = pill('×2', '#ff5c8a', 0.36); flag.position.set(0.5, 0.55, 0.3); g.add(flag);
  g.userData.flag = flag;
  return g;
}
/** A giant glossy cherry sitting on an empty plate. */
export function cherryTop() {
  const g = new THREE.Group();
  for (const sx of [-1, 1]) {
    part(g, G.ball, 0xe0243c, [0.2, 0.19, 0.2], [sx * 0.13, 0.24, 0], [0, 0, 0], { roughness: 0.15, metalness: 0.1, emissive: 0x3a0008 });
    part(g, G.ball, 0xffffff, [0.04, 0.03, 0.03], [sx * 0.13 - 0.06, 0.34, 0.14], [0, 0, 0], { emissive: 0xffffff });
    const st = part(g, G.cyl, 0x3f7d2a, [0.015, 0.32, 0.015], [sx * 0.07, 0.5, 0]); st.rotation.z = -sx * 0.45;
  }
  part(g, G.ball, 0x4fb85e, [0.12, 0.03, 0.06], [0.1, 0.66, 0], [0, 0, 0.3]);
  return g;
}

/** A sleepy kitten curled up on a cushion: looks like Oreo or Pixie, small. */
export function napKitten(pal) {
  const g = new THREE.Group();
  part(g, G.cyl, 0xb06bff, [0.5, 0.1, 0.5], [0, 0.05, 0]);                    // cushion basket
  part(g, G.torus, 0xffc93c, [0.5, 0.5, 0.25], [0, 0.11, 0], [Math.PI / 2, 0, 0]);
  const cat = new THREE.Group(); cat.position.y = 0.12; cat.scale.setScalar(1.35); g.add(cat);
  const zz = M.badge('💤', { emoji: true }, 0.34); zz.position.set(0.3, 0.85, 0.1); g.add(zz); g.userData.zz = zz;
  part(cat, G.ball, pal.fur, [0.34, 0.2, 0.28], [0, 0.17, 0]);                  // curled body
  part(cat, G.ball, pal.white, [0.18, 0.1, 0.12], [0.04, 0.12, 0.2]);
  if (pal.patch) part(cat, G.ball, pal.patch, [0.1, 0.06, 0.1], [-0.15, 0.33, -0.05]);
  const head = new THREE.Group(); head.position.set(0.2, 0.2, 0.12); cat.add(head);
  part(head, G.ball, pal.fur, [0.17, 0.15, 0.16], [0, 0, 0]);
  part(head, G.ball, pal.white, [0.09, 0.06, 0.06], [0.02, -0.05, 0.12]);
  for (const sx of [-1, 1]) {
    part(head, G.cone, pal.earTip || pal.fur, [0.06, 0.1, 0.05], [sx * 0.09, 0.13, 0], [0, 0, -sx * 0.3]);
    const eye = part(head, G.torus, 0x2a1c14, [0.03, 0.03, 0.03], [sx * 0.06, 0.02, 0.145], [0, 0, Math.PI]); eye.scale.z = 0.02;
  }
  part(head, G.ball, 0xff8fb1, [0.02, 0.015, 0.015], [0.0, -0.02, 0.16]);
  const tail = part(cat, G.torus, pal.tailTip || pal.fur, [0.24, 0.24, 0.2], [-0.02, 0.07, 0.05], [Math.PI / 2, 0, 0]);
  tail.geometry = new THREE.TorusGeometry(1, 0.22, 8, 20, Math.PI * 1.2);
  g.userData.cat = cat; g.userData.head = head;
  return g;
}
/** A frosted, icy cell with an ice cream cone frozen inside. */
export function frostBlock() {
  const g = new THREE.Group();
  const ice = part(g, G.box, 0x8fdcff, [0.92, 0.55, 0.92], [0, 0.29, 0], [0, 0, 0], { roughness: 0.1, transparent: true, opacity: 0.8, emissive: 0x0f4a6a });
  ice.castShadow = false;
  const cone = new THREE.Group(); cone.position.y = 0.2; g.add(cone);
  part(cone, G.cone, 0xe0a060, [0.12, 0.3, 0.12], [0, 0.02, 0], [Math.PI, 0, 0]);
  part(cone, G.ball, 0xff9fcf, [0.15, 0.13, 0.15], [0, 0.22, 0]);
  part(cone, G.ball, 0x8fe3c0, [0.12, 0.1, 0.12], [0, 0.34, 0]);
  part(g, G.box, 0xffffff, [0.94, 0.06, 0.94], [0, 0.58, 0], [0, 0, 0], { roughness: 0.3 });   // snowy top
  for (let i = 0; i < 4; i++) part(g, G.cone, 0xeaffff, [0.05, 0.14, 0.05], [-0.33 + i * 0.22, 0.0, 0.47], [Math.PI, 0, 0], { roughness: 0.1, transparent: true, opacity: 0.85 });
  g.userData.ice = ice; g.userData.cone = cone;
  return g;
}
/** A locked cell: a wooden cover with a gold padlock. */
export function lockBlock() {
  const g = new THREE.Group();
  part(g, G.box, 0x9a5a2e, [0.95, 0.14, 0.95], [0, 0.07, 0]);
  for (const dz of [-0.24, 0.24]) part(g, G.box, 0x7a4220, [0.97, 0.16, 0.06], [0, 0.07, dz]);
  const lock = new THREE.Group(); lock.position.set(0, 0.32, 0.1); g.add(lock);
  part(lock, G.box, 0xffc93c, [0.3, 0.24, 0.12], [0, 0, 0], [0, 0, 0], { metalness: 0.6, roughness: 0.3 });
  const sh = part(lock, G.torus, 0xd8dbe6, [0.1, 0.12, 0.1], [0, 0.13, 0], [0, 0, 0], { metalness: 0.7, roughness: 0.25 });
  sh.geometry = new THREE.TorusGeometry(1, 0.22, 8, 16, Math.PI);
  part(lock, G.cyl, 0x3a2622, [0.035, 0.02, 0.035], [0, 0.01, 0.065], [Math.PI / 2, 0, 0]);
  g.userData.lock = lock;
  return g;
}
/** A golden key (flies from the baked letter cake to the lock). */
export function goldKey() {
  const g = new THREE.Group();
  const o = { metalness: 0.7, roughness: 0.25, emissive: 0x3a2400 };
  part(g, G.torus, 0xffc93c, [0.09, 0.09, 0.09], [-0.15, 0, 0], [0, 0, 0], o);
  part(g, G.box, 0xffc93c, [0.28, 0.04, 0.04], [0.04, 0, 0], [0, 0, 0], o);
  part(g, G.box, 0xffc93c, [0.04, 0.08, 0.04], [0.14, -0.04, 0], [0, 0, 0], o);
  part(g, G.box, 0xffc93c, [0.04, 0.06, 0.04], [0.08, -0.03, 0], [0, 0, 0], o);
  return g;
}
/** Rush order: a ribbon ring round the plate with a countdown flag. */
export function rushRibbon(moves) {
  const g = new THREE.Group();
  part(g, G.torus, 0x5fd3ff, [0.66, 0.66, 0.12], [0, 0.1, 0], [Math.PI / 2, 0, 0], { emissive: 0x0a3a5a });
  const flag = pill(String(moves), '#2a9df4', 0.4); flag.position.set(-0.5, 0.6, 0.3); g.add(flag);
  g.userData.flag = flag;
  return g;
}
export function setRushFlag(ribbon, moves) {
  ribbon.userData.flag.material.map = pill(String(moves), moves <= 1 ? '#ff3d5a' : '#2a9df4').material.map;
  ribbon.userData.flag.material.needsUpdate = true;
}
