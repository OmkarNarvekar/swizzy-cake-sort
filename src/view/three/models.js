// Procedural models: no art files. Everything is built from simple shapes.
import * as THREE from 'three';
import { FLAVOUR } from '../../content/flavours.js';

export const CELL = 1.24;           // board cell spacing (world units)
export const SLICE_R = 0.52;
export const SPONGE_H = 0.27;
export const FROST_H = 0.085;
export const CAKE_TOP = SPONGE_H + FROST_H;   // top of the frosting, above the plate
export const PLATE_TOP = 0.055;
export const GAP = 0.035;          // gap between wedges until a cake completes
const ARC = Math.PI / 3;

// ---------- art style ----------
// 'cel3d' (glossy 3D) or 'comic' (flat toon bands + ink pass). Set before the view is built.
export let STYLE = 'cel3d';
export function setStyle(s) { STYLE = s === 'comic' ? 'comic' : 'cel3d'; }

// ---------- shared caches ----------
const matCache = new Map();
export function mat(color, opts = {}) {
  const k = color + JSON.stringify(opts);
  if (!matCache.has(k) && STYLE === 'comic') {
    const { transparent, opacity, side, emissive } = opts;
    const o = { gradientMap: comicRamp() };
    if (transparent) o.transparent = true;
    if (opacity != null) o.opacity = opacity;
    if (side != null) o.side = side;
    if (emissive != null) o.emissive = emissive;
    matCache.set(k, new THREE.MeshToonMaterial({ color, ...o }));
  }
  if (!matCache.has(k)) {
    // Glossy candy look for props; characters use toon() instead.
    const { gloss, ...rest } = opts;
    matCache.set(k, gloss
      ? new THREE.MeshPhysicalMaterial({ color, roughness: 0.45, clearcoat: 0.8, clearcoatRoughness: 0.25, ...rest })
      : new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0, ...rest }));
  }
  return matCache.get(k);
}

// Cel-shaded material (3 soft bands) for characters, plus a light "inked" outline.
let toonRamp = null;
const toonCache = new Map();
let comicRampTex = null;
function comicRamp() {   // two hard bands: lit and shadow, like flat print colours
  if (!comicRampTex) {
    comicRampTex = new THREE.DataTexture(new Uint8Array([170, 170, 170, 255, 255, 255, 255, 255]), 2, 1);
    comicRampTex.minFilter = comicRampTex.magFilter = THREE.NearestFilter;
    comicRampTex.needsUpdate = true;
  }
  return comicRampTex;
}
export function toon(color, opts = {}) {
  if (!toonRamp) {
    toonRamp = new THREE.DataTexture(new Uint8Array([150, 150, 150, 255, 215, 215, 215, 255, 255, 255, 255, 255]), 3, 1);
    toonRamp.minFilter = toonRamp.magFilter = THREE.NearestFilter;
    toonRamp.needsUpdate = true;
  }
  const k = color + JSON.stringify(opts);
  if (!toonCache.has(k)) toonCache.set(k, new THREE.MeshToonMaterial({ color, gradientMap: STYLE === 'comic' ? comicRamp() : toonRamp, ...opts }));
  return toonCache.get(k);
}
const OUTLINE = new THREE.MeshBasicMaterial({ color: 0xfff1d6, side: THREE.BackSide });   // light border (cats)
export const INK = new THREE.MeshBasicMaterial({ color: 0x3a2622, side: THREE.BackSide });  // dark comic ink (everything else)
/** Inverted-hull outline: a slightly bigger back-faced copy behind each chunky part. */
export function addOutlines(root, thickness = 0.035, material = OUTLINE) {
  const meshes = [];
  root.traverse((m) => { if (m.isMesh && !m.userData.noOutline) meshes.push(m); });
  for (const m of meshes) {
    const s = m.scale;
    const o = new THREE.Mesh(m.geometry, material);
    o.userData.noOutline = true;
    o.scale.set(1 + thickness / s.x, 1 + thickness / s.y, 1 + thickness / s.z);
    m.add(o);
  }
}

function sectorShape(r) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.absarc(0, 0, r, 0, ARC, false);
  s.lineTo(0, 0);
  return s;
}
function wedge(r, h, bevel) {
  const g = new THREE.ExtrudeGeometry(sectorShape(r), { depth: h, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 12 });
  g.rotateX(-Math.PI / 2);
  return g;
}

const GEO = {};
function geo() {
  if (GEO.sponge) return GEO;
  GEO.sponge = wedge(SLICE_R - 0.03, SPONGE_H - 0.02, 0.022);
  GEO.cream = wedge(SLICE_R - 0.035, 0.025, 0.012);
  GEO.frost = wedge(SLICE_R - 0.012, FROST_H - 0.02, 0.028);
  GEO.ball = new THREE.SphereGeometry(1, 16, 12);
  GEO.cyl = new THREE.CylinderGeometry(1, 1, 1, 18);
  GEO.cone = new THREE.ConeGeometry(1, 1, 16);
  GEO.chip = new THREE.BoxGeometry(0.05, 0.035, 0.05);
  GEO.sprinkle = new THREE.CapsuleGeometry(0.012, 0.05, 2, 6);
  GEO.plate = new THREE.LatheGeometry(
    // a real plate: foot ring, flat well, sloped rim and a rounded lip (top surface out, underside back in)
    [[0, 0.055], [0.46, 0.055], [0.53, 0.08], [0.61, 0.135], [0.665, 0.16], [0.68, 0.155], [0.672, 0.14], [0.6, 0.105], [0.48, 0.045], [0.4, 0.03], [0.39, 0], [0.33, 0], [0.32, 0.03], [0, 0.035]].map(([x, y]) => new THREE.Vector2(x, y)),
    40,
  );
  return GEO;
}

// ---------- sprites (letters, emoji badges) ----------
const texCache = new Map();
export function badgeTexture(text, { bg = '#ff3d8b', fg = '#fff', glow = '#ff9ccc', emoji = false } = {}) {
  const k = text + bg + fg + emoji;
  if (texCache.has(k)) return texCache.get(k);
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  if (!emoji) {
    // Letter tile styled like the SWIZZY sign: dark tile, thick white rim, big bright letter.
    const r = 18, x0 = 12, y0 = 12, w = 104;
    const tile = () => { x.beginPath(); x.moveTo(x0 + r, y0); x.arcTo(x0 + w, y0, x0 + w, y0 + w, r); x.arcTo(x0 + w, y0 + w, x0, y0 + w, r); x.arcTo(x0, y0 + w, x0, y0, r); x.arcTo(x0, y0, x0 + w, y0, r); x.closePath(); };
    x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 8; x.shadowOffsetY = 4;
    tile(); x.fillStyle = '#2a233c'; x.fill();
    x.shadowColor = 'transparent';
    x.lineWidth = 8; x.strokeStyle = '#fff'; x.stroke();
    x.font = '900 82px "Arial Rounded MT Bold", "Arial Black", system-ui, sans-serif';
    x.shadowColor = bg; x.shadowBlur = 14; x.fillStyle = '#ffe14a';
  } else {
    x.font = '84px system-ui, "Apple Color Emoji", sans-serif';
  }
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(text, 64, emoji ? 70 : 69);
  if (!emoji) { x.shadowBlur = 0; x.lineWidth = 3; x.strokeStyle = '#fff7c2'; x.strokeText(text, 64, 69); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  texCache.set(k, t);
  return t;
}
export function badge(text, opts, scale = 0.36) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: badgeTexture(text, opts), depthTest: false, transparent: true, toneMapped: false }));
  s.scale.setScalar(scale);
  s.renderOrder = 10;
  s.layers.set(1);   // overlay layer: drawn crisp on top, never through the comic ink pass
  return s;
}

// ---------- toppings ----------
function topping(type, fl) {
  const G = geo();
  const g = new THREE.Group();
  const add = (geom, color, sx, sy, sz, x, y, z, o = {}) => {
    const m = new THREE.Mesh(geom, mat(color, o));
    m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m;
  };
  const dark = new THREE.Color(fl.frosting).multiplyScalar(0.7).getHex();
  switch (type) {
    case 'cookie':
      add(G.cyl, 0x1e1412, 0.11, 0.035, 0.11, 0, 0.03, 0).rotation.x = 0.5; add(G.cyl, 0xf6f1ea, 0.09, 0.02, 0.09, 0, 0.05, 0.012).rotation.x = 0.5;
      for (let i = 0; i < 4; i++) add(G.chip, 0x1e1412, 1, 1, 1, Math.cos(i * 1.7) * 0.13, 0.012, Math.sin(i * 1.7) * 0.1).rotation.y = i;
      break;
    case 'cherry': add(G.ball, 0xd7263d, 0.07, 0.07, 0.07, 0, 0.06, 0, { roughness: 0.3 }); break;
    case 'chips': for (let i = 0; i < 3; i++) add(G.chip, 0x3a2418, 1, 1, 1, (i - 1) * 0.07, 0.015, (i % 2) * 0.05).rotation.y = i; break;
    case 'swirl': add(G.cone, new THREE.Color(fl.frosting).lerp(new THREE.Color(0xffffff), 0.35).getHex(), 0.08, 0.13, 0.08, 0, 0.06, 0); break;
    case 'berry': add(G.ball, dark, 0.045, 0.045, 0.045, -0.04, 0.035, 0); add(G.ball, dark, 0.04, 0.04, 0.04, 0.04, 0.03, 0.03); break;
    case 'nut': add(G.ball, 0x8bbf4a, 0.04, 0.03, 0.05, -0.03, 0.025, 0); add(G.ball, 0x8bbf4a, 0.035, 0.03, 0.045, 0.04, 0.025, 0.02); break;
    case 'drizzle': add(G.ball, dark, 0.1, 0.02, 0.06, 0, 0.012, 0); break;
    case 'sprinkles': {
      const cs = [0xff5d8f, 0x4cc9f0, 0xffd166, 0x06d6a0, 0x9b5de5];
      for (let i = 0; i < 6; i++) { const m = add(G.sprinkle, cs[i % 5], 1, 1, 1, Math.cos(i * 2.1) * 0.08, 0.012, Math.sin(i * 2.1) * 0.06); m.rotation.set(Math.PI / 2, 0, i); }
      break;
    }
    case 'candle':
      add(G.cyl, 0xfff3f8, 0.022, 0.11, 0.022, 0, 0.06, 0); add(G.ball, 0xffb020, 0.028, 0.045, 0.028, 0, 0.14, 0, { emissive: 0xff8a00 });
      add(G.sprinkle, 0xff5d8f, 1, 1, 1, 0.07, 0.012, 0.03).rotation.set(Math.PI / 2, 0, 1); add(G.sprinkle, 0x4cc9f0, 1, 1, 1, -0.07, 0.012, 0.02).rotation.set(Math.PI / 2, 0, 2);
      break;
    case 'star': add(G.ball, 0xffd23f, 0.06, 0.06, 0.06, 0, 0.05, 0, { emissive: 0x9a6a00 }); add(G.ball, 0xffffff, 0.025, 0.025, 0.025, 0.06, 0.03, 0.03); add(G.ball, 0xffffff, 0.02, 0.02, 0.02, -0.06, 0.025, -0.02); break;
    case 'rainbow': [0xff4f7b, 0xffc400, 0x4fe3ad, 0x5b63ff].forEach((c, i) => add(G.ball, c, 0.035, 0.035, 0.035, (i - 1.5) * 0.05, 0.03, 0)); break;
    case 'feather': add(G.cone, 0xffffff, 0.05, 0.16, 0.03, 0, 0.08, 0).rotation.z = 0.5; add(G.ball, 0xffd23f, 0.03, 0.03, 0.03, 0.05, 0.03, 0.03); break;
    case 'holly': add(G.ball, 0x2f8f3a, 0.06, 0.015, 0.03, -0.03, 0.02, 0).rotation.y = 0.6; add(G.ball, 0x2f8f3a, 0.06, 0.015, 0.03, 0.03, 0.02, 0).rotation.y = -0.6; add(G.ball, 0xd7263d, 0.025, 0.025, 0.025, 0, 0.04, 0.01); break;
    case 'cane': add(G.cyl, 0xffffff, 0.02, 0.1, 0.02, 0, 0.05, 0).rotation.z = 0.3; add(G.cyl, 0xe0145a, 0.022, 0.025, 0.022, -0.012, 0.07, 0).rotation.z = 0.3; add(G.cyl, 0xe0145a, 0.022, 0.025, 0.022, 0.005, 0.03, 0).rotation.z = 0.3; break;
    default: add(G.ball, dark, 0.05, 0.05, 0.05, 0, 0.04, 0);
  }
  return g;
}

// ---------- slice ----------
export const BISECT = new THREE.Vector3(Math.cos(ARC / 2), 0, -Math.sin(ARC / 2));

/**
 * Slice object: Group pivoting at plate centre (rotate .y to choose a slot).
 * userData.body is offset along the bisector by GAP (closed to 0 when a cake completes).
 */
export function makeSlice(s) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  root.userData = { id: s.id, body, slice: s };
  dressSlice(root, s);
  setGap(root, GAP);
  return root;
}

export function dressSlice(root, s) {
  const G = geo();
  const body = root.userData.body;
  body.clear();
  root.userData.slice = s;
  const fl = s.f ? FLAVOUR[s.f] : { sponge: 0xfff6dd, frosting: 0xffffff, topping: 'sprinkles' };
  const gold = s.tag === 'gold';
  const sponge = new THREE.Mesh(G.sponge, mat(fl.sponge));
  sponge.castShadow = true;
  const cream = new THREE.Mesh(G.cream, mat(0xfff8ec));
  cream.position.y = SPONGE_H * 0.45;
  const frost = new THREE.Mesh(G.frost, gold ? mat(0xffc93c, { metalness: 0.55, roughness: 0.28, emissive: 0x553300 }) : mat(fl.frosting, { roughness: 0.55 }));
  frost.position.y = SPONGE_H;
  frost.castShadow = true;
  body.add(sponge, cream, frost);

  const top = topping(s.tag === 'wild' && !s.f ? 'sprinkles' : fl.topping, fl);
  top.position.copy(BISECT).multiplyScalar(SLICE_R * 0.62);
  top.position.y = SPONGE_H + FROST_H + 0.01;
  body.add(top);

  if (s.tag === 'letter') body.add(placeBadge(badge('SWIZZY'[s.li], {}, 0.52)));
  if (s.tag === 'wild' && !s.f) body.add(placeBadge(badge('🍨', { emoji: true }, 0.4)));
  if (gold) body.add(placeBadge(badge('🦢', { emoji: true }, 0.4)));
}
function placeBadge(b) {
  b.position.copy(BISECT).multiplyScalar(SLICE_R * 0.5);
  b.position.y = 0.8;
  b.userData.bob = Math.random() * 6;
  return b;
}

export function setGap(root, g) {
  root.userData.gap = g;
  root.userData.body.position.copy(BISECT).multiplyScalar(g);
}

// ---------- plate ----------
// Shared plate materials: changing the plate style recolours every plate at once.
let PM = null;
export function plateMats() {
  PM ||= { dish: mat(0xf3e2c4, { gloss: true, side: THREE.DoubleSide, name: 'plate-dish' }), rim: mat(0xd9835a, { gloss: true, name: 'plate-rim' }) };
  return PM;
}
export function setPlateStyle(style) { const m = plateMats(); m.dish.color.setHex(style.dish); m.rim.color.setHex(style.rim); }

export function makePlate(plate) {
  const G = geo();
  const group = new THREE.Group();
  const dish = new THREE.Mesh(G.plate, plateMats().dish);   // glazed ceramic (colour set by the plate style)
  dish.castShadow = true; dish.receiveShadow = true;
  const rim = new THREE.Mesh(G.rim ||= new THREE.TorusGeometry(0.585, 0.016, 6, 48), plateMats().rim);  // painted band
  rim.rotation.x = Math.PI / 2; rim.position.y = 0.117; rim.scale.z = 0.6;
  const holder = new THREE.Group();   // slices live here
  holder.position.y = PLATE_TOP;
  group.add(dish, rim, holder);
  const slices = new Map();
  plate.slices.forEach((s, i) => {
    const sl = makeSlice(s);
    sl.rotation.y = i * ARC;
    sl.userData.seat = i;
    holder.add(sl);
    slices.set(s.id, sl);
  });
  group.userData = { id: plate.id, holder, slices };
  return group;
}
export const slotAngle = (i) => i * ARC;

// ---------- scenery ----------
function roundedRect(w, d, r) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -d / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
  s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
export function makeSlab(w, d, h, color) {
  const g = new THREE.ExtrudeGeometry(roundedRect(w, d, 0.35), { depth: h, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 3, curveSegments: 8 });
  g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, mat(color, { roughness: 0.85 }));
  m.receiveShadow = true; m.castShadow = true;
  return m;
}

export function makeCellDisc() {
  const m = new THREE.Mesh(new THREE.CircleGeometry(0.54, 36), new THREE.MeshStandardMaterial({ color: 0x8a4e25, roughness: 0.9 }));
  m.rotation.x = -Math.PI / 2;
  m.receiveShadow = true;
  return m;
}

// ---------- cats ----------
/** opts: { fur, white, patch?, name } -> Group with userData.parts */
export function makeCat({ fur, white = 0xfdfaf5, patch = null, earTip = null, tailTip = null }) {
  const G = geo();
  const cat = new THREE.Group();
  const rig = new THREE.Group(); cat.add(rig); // rig gets squash/hop; cat gets placement
  const part = (geom, color, s, p, parent = rig, o, outline = true) => {
    const m = new THREE.Mesh(geom, o ? mat(color, o) : toon(color));
    m.scale.set(...s); m.position.set(...p); m.castShadow = true; parent.add(m);
    if (!outline || o) m.userData.noOutline = true;
    return m;
  };
  const body = part(G.ball, fur, [0.5, 0.55, 0.45], [0, 0.5, 0]);
  part(G.ball, white, [0.3, 0.36, 0.2], [0, 0.52, 0.3]);                 // chest
  const paws = [-1, 1].map((sx) => part(G.ball, white, [0.13, 0.1, 0.16], [sx * 0.18, 0.08, 0.36]));   // front paws (animated)
  part(G.ball, fur, [0.2, 0.16, 0.24], [-0.32, 0.12, 0.12]);              // haunches
  part(G.ball, fur, [0.2, 0.16, 0.24], [0.32, 0.12, 0.12]);
  if (patch) part(G.ball, patch, [0.22, 0.2, 0.18], [0.2, 0.72, -0.22]);   // back patch
  if (patch) part(G.ball, patch, [0.12, 0.1, 0.1], [-0.3, 0.35, -0.15]);

  const head = new THREE.Group(); head.position.set(0, 1.12, 0.05); rig.add(head);
  part(G.ball, fur, [0.46, 0.4, 0.42], [0, 0, 0], head);
  part(G.ball, white, [0.2, 0.14, 0.14], [0, -0.13, 0.32], head);         // muzzle
  part(G.ball, white, [0.1, 0.16, 0.06], [0, 0.08, 0.36], head);          // blaze
  part(G.ball, 0xff8fa3, [0.045, 0.035, 0.035], [0, -0.06, 0.44], head, undefined, false);  // nose
  const eyes = [-1, 1].map((sx) => {
    const e = new THREE.Group(); e.position.set(sx * 0.17, 0.05, 0.34); head.add(e);
    part(G.ball, 0x1b1b22, [0.085, 0.1, 0.06], [0, 0, 0], e, { roughness: 0.2 });
    part(G.ball, 0xffffff, [0.028, 0.028, 0.02], [0.025, 0.035, 0.05], e, { emissive: 0xffffff, emissiveIntensity: 0.4 });
    return e;
  });
  const ears = [-1, 1].map((sx) => {
    const e = new THREE.Group(); e.position.set(sx * 0.26, 0.3, 0); e.rotation.z = -sx * 0.3; head.add(e);
    part(G.cone, sx < 0 && earTip ? earTip : fur, [0.15, 0.28, 0.12], [0, 0.1, 0], e);
    part(G.cone, 0xffb3c1, [0.08, 0.18, 0.05], [0, 0.07, 0.06], e, undefined, false);
    return e;
  });
  // expression bits, hidden until an animation uses them
  const mouth = part(G.ball, 0x5a2030, [0.07, 0.055, 0.03], [0, -0.21, 0.36], head, undefined, false); mouth.visible = false;
  const tongue = part(G.ball, 0xff7a9a, [0.045, 0.05, 0.025], [0, -0.25, 0.37], head, undefined, false); tongue.visible = false;
  const blush = [-1, 1].map((sx) => { const b = part(G.ball, 0xff8fb1, [0.085, 0.05, 0.02], [sx * 0.24, -0.08, 0.33], head, undefined, false); b.visible = false; return b; });
  const slot = { body: new THREE.Group(), head: new THREE.Group(), face: new THREE.Group(), neck: new THREE.Group(), back: new THREE.Group() };   // wardrobe anchors
  slot.head.position.set(0, 0.36, 0); head.add(slot.head);
  slot.face.position.set(0, 0.05, 0.36); head.add(slot.face);
  slot.neck.position.set(0, 0.86, 0.12); rig.add(slot.neck);
  slot.back.position.set(0, 0.68, -0.36); rig.add(slot.back);
  rig.add(slot.body);
  // whiskers
  [-1, 1].forEach((sx) => [0, 1].forEach((k) => {
    const w = part(G.cyl, 0xffffff, [0.006, 0.22, 0.006], [sx * 0.24, -0.12 - k * 0.04, 0.33], head, undefined, false);
    w.rotation.z = Math.PI / 2 + sx * (0.1 + k * 0.15);
  }));

  const tailPivot = new THREE.Group(); tailPivot.position.set(0, 0.18, -0.38); rig.add(tailPivot);
  const curve = new THREE.CatmullRomCurve3([[0, 0, 0], [0.25, 0.05, -0.18], [0.45, 0.35, -0.2], [0.4, 0.75, -0.1]].map((p) => new THREE.Vector3(...p)));
  const tail = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.07, 8), toon(fur));
  tail.castShadow = true; tail.userData.noOutline = true; tailPivot.add(tail);
  const tailLine = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.095, 8), OUTLINE);
  tailLine.userData.noOutline = true; tailPivot.add(tailLine);
  if (tailTip) part(G.ball, tailTip, [0.08, 0.1, 0.08], [0.4, 0.76, -0.1], tailPivot);

  if (STYLE !== 'comic') addOutlines(rig);
  cat.userData = { isCat: true, rig, head, eyes, ears, tailPivot, body, paws, mouth, tongue, blush, slot, blink: 2 + Math.random() * 3, mood: 'idle', t: Math.random() * 10,
    rest: { head: head.position.clone(), paws: paws.map((p) => p.position.clone()), ears: ears.map((e) => e.rotation.z) } };
  return cat;
}

export function makeBowl(name, color) {
  const g = new THREE.Group();
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.14, 24), mat(color, { roughness: 0.4 }));
  bowl.position.y = 0.07; bowl.castShadow = true;
  const food = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.02, 20), mat(0x9c6b3f));
  food.position.y = 0.13;
  g.add(bowl, food);
  const tag = badgeLabel(name);
  tag.position.set(0, 0.42, 0);
  g.add(tag);
  return g;
}
function badgeLabel(text) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 80;
  const x = c.getContext('2d');
  x.fillStyle = 'rgba(42,35,60,0.85)';
  x.beginPath(); x.roundRect(8, 8, 240, 64, 30); x.fill();
  x.fillStyle = '#fff'; x.font = '900 40px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(text, 128, 42);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true }));
  s.scale.set(0.62, 0.2, 1);
  return s;
}

// ---------- swans (always travel in pairs) ----------
/** Elegant mute swan facing +x. opts.gold for the golden swan. userData.seat holds a cake, userData.neck can bow. */
export function makeSwan({ gold = false } = {}) {
  const G = geo();
  const g = new THREE.Group();
  g.userData.isSwan = true;
  const white = gold ? 0xffcf3d : 0xffffff;
  const shade = gold ? 0xf2b400 : 0xeef3ff;
  const o = gold ? { roughness: 0.3, metalness: 0.5, emissive: 0x442a00 } : { roughness: 0.55 };
  const part = (geom, color, sc, p, r = [0, 0, 0], parent = g, opts = o) => {
    const m = new THREE.Mesh(geom, mat(color, opts));
    m.scale.set(...sc); m.position.set(...p); m.rotation.set(...r); m.castShadow = true; parent.add(m); return m;
  };
  part(G.ball, white, [0.62, 0.28, 0.4], [0, 0.14, 0]);                         // body
  part(G.ball, white, [0.3, 0.27, 0.3], [0.38, 0.22, 0]);                       // chest
  part(G.cone, white, [0.16, 0.34, 0.2], [-0.6, 0.34, 0], [0, 0, 0.95]);        // tail plume
  for (const sz of [-1, 1]) {                                                    // folded wings with raised tips
    part(G.ball, shade, [0.46, 0.17, 0.11], [-0.08, 0.32, sz * 0.29], [sz * -0.25, 0, 0.32]);
    part(G.cone, shade, [0.09, 0.3, 0.06], [-0.48, 0.48, sz * 0.25], [sz * -0.2, 0, 1.15]);
  }
  // tapered S-curve neck built from shrinking spheres
  const neckG = new THREE.Group(); g.add(neckG);
  const curve = new THREE.CatmullRomCurve3([[0.42, 0.28, 0], [0.62, 0.58, 0], [0.5, 0.92, 0], [0.62, 1.14, 0], [0.76, 1.17, 0]].map((p) => new THREE.Vector3(...p)));
  for (let i = 0; i <= 18; i++) {
    const t = i / 18, p = curve.getPoint(t), r = 0.11 - 0.05 * t;
    part(G.ball, white, [r, r, r], [p.x, p.y, p.z], [0, 0, 0], neckG);
  }
  const head = new THREE.Group(); head.position.set(0.78, 1.17, 0); neckG.add(head);
  part(G.ball, white, [0.12, 0.1, 0.095], [0, 0, 0], [0, 0, 0], head);
  part(G.cone, 0xff7a1a, [0.045, 0.17, 0.045], [0.15, -0.025, 0], [0, 0, -Math.PI / 2 - 0.2], head, { roughness: 0.4 });
  part(G.ball, 0x1b1b22, [0.04, 0.035, 0.035], [0.08, 0.02, 0], [0, 0, 0], head, { roughness: 0.3 }); // knob
  for (const sz of [-1, 1]) part(G.ball, 0x1b1b22, [0.022, 0.022, 0.022], [0.04, 0.035, sz * 0.075], [0, 0, 0], head, { roughness: 0.2 });
  const seat = new THREE.Group(); seat.position.set(-0.1, 0.42, 0); g.add(seat);
  g.userData.seat = seat;
  g.userData.neck = neckG;
  return g;
}

// ---------- visiting cats that gobble cakes ----------
export const VISITORS = [
  { name: 'Smokey', fur: 0x8b8f9c, white: 0xf2f2f2, patch: 0x5d616d, tailTip: 0x5d616d },
  { name: 'Snowball', fur: 0xfafafa, white: 0xffffff, patch: 0xc9ccd6, earTip: 0xc9ccd6 },
  { name: 'Biscuit', fur: 0xfffaf2, white: 0xffffff, patch: 0xf08a2c, earTip: 0x2b1d16, tailTip: 0xf08a2c },
  { name: 'Mocha', fur: 0xeedfc6, white: 0xfffaf2, patch: 0x6b4a3a, earTip: 0x4a3226, tailTip: 0x4a3226 },
  { name: 'Shadow', fur: 0x1a1a1f, white: 0x1a1a1f },
  { name: 'Ginger', fur: 0xd9731f, white: 0xffd9a8, patch: 0xb85a14, tailTip: 0xb85a14 },
];
