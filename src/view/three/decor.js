// Extra scenery for the shop scenes: tall grass, fairy mushrooms, fireflies, lavender rows,
// cloud puffs, giant ice cream cones, lily pads, yarn balls. Static parts are baked (one mesh
// per colour) so a scene costs only a few draw calls; fireflies and clouds animate in update().
import * as THREE from 'three';
import * as M from './models.js';
import { FLOWERS, bake, patch } from './flowers.js';

const G = {
  ball: new THREE.SphereGeometry(1, 14, 10),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 14),
  cone: new THREE.ConeGeometry(1, 1, 14),
  torus: new THREE.TorusGeometry(1, 0.3, 8, 20),
};
function part(g, geo, color, s, p, r = [0, 0, 0], opts) {
  const m = new THREE.Mesh(geo, opts ? M.mat(color, opts) : M.toon(color));
  m.scale.set(...s); m.position.set(...p); m.rotation.set(...r); m.castShadow = true; g.add(m); return m;
}
function rng(seed) { let s = seed * 9301 + 49297; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

/** Spots around the play area that stay clear of the board and stream. */
function spots(L, n, seed, { margin = 0.4, far = true } = {}) {
  const r = rng(seed), out = [];
  for (let i = 0; i < n; i++) {
    const side = i % 3;
    if (side === 2 && far) out.push([-7 + r() * 14, L.stream - 1.0 - r() * 2.2]);
    else { const sx = side ? 1 : -1; out.push([sx * (L.bw / 2 + margin + r() * 3.5), -L.bd / 2 - 0.4 + r() * (L.tray - -L.bd / 2 + 1.2)]); }
  }
  return out;
}

const BUILD = {
  /** Thick meadow: lots of grass tufts and wildflowers. */
  meadow(L, y) { const s = spots(L, 70, 1); return patch(s.map(([x, z], i) => [x, z, i % 4 ? 'grass' : undefined, i % 4 ? 1.6 : 1]), y, { seed: 9, size: 1.3, grass: 1 }); },
  /** Clover with little white clover flowers. */
  clover(L, y) {
    const g = new THREE.Group();
    spots(L, 60, 2).forEach(([x, z], i) => {
      const c = new THREE.Group(); c.position.set(x, y, z); g.add(c);
      for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2 + i; part(c, G.ball, 0x3fae55, [0.09, 0.02, 0.09], [Math.cos(a) * 0.08, 0.1, Math.sin(a) * 0.08]); }
      part(c, G.cyl, 0x3f9e4d, [0.012, 0.1, 0.012], [0, 0.05, 0]);
      if (i % 3 === 0) { part(c, G.cyl, 0x3f9e4d, [0.01, 0.22, 0.01], [0.1, 0.11, 0]); part(c, G.ball, 0xfff6fb, [0.06, 0.06, 0.06], [0.1, 0.24, 0]); part(c, G.ball, 0xffc6e0, [0.03, 0.03, 0.03], [0.1, 0.29, 0]); }
    });
    return bake(g);
  },
  /** Fairy rings of spotty mushrooms. */
  mushrooms(L, y) {
    const g = new THREE.Group();
    const ring = (cx, cz, R, n, cap) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; const m = new THREE.Group(); m.position.set(cx + Math.cos(a) * R, y, cz + Math.sin(a) * R); m.scale.setScalar(0.8 + (i % 3) * 0.25); g.add(m);
      part(m, G.cyl, 0xfff6e8, [0.06, 0.22, 0.06], [0, 0.11, 0]); part(m, G.ball, cap, [0.17, 0.11, 0.17], [0, 0.24, 0]);
      for (let k = 0; k < 4; k++) { const b = k / 4 * Math.PI * 2 + i; part(m, G.ball, 0xffffff, [0.03, 0.02, 0.03], [Math.cos(b) * 0.1, 0.3, Math.sin(b) * 0.1]); } } };
    ring(-(L.bw / 2 + 1.6), -1.5, 0.9, 9, 0xe0243c); ring(L.bw / 2 + 1.7, 1.8, 0.8, 8, 0xb06bff); ring(-3.5, L.stream - 1.8, 0.8, 8, 0xff8c42); ring(3.8, L.stream - 1.9, 0.7, 7, 0xe0243c);
    g.add(bake(new THREE.Group().add(...spots(L, 20, 3).map(([x, z], i) => { const t = FLOWERS.grass(i); t.position.set(x, y, z); t.scale.setScalar(1.6); return t; }))));
    return bake(g);
  },
  /** Rows of lavender. */
  lavender(L, y) {
    const g = new THREE.Group();
    const bush = (x, z, n) => { const b = new THREE.Group(); b.position.set(x, y, z); g.add(b);
      for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + n; const h = 0.35 + (i % 3) * 0.07; part(b, G.cyl, 0x6f9e5a, [0.012, h, 0.012], [Math.cos(a) * 0.08, h / 2, Math.sin(a) * 0.08], [Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25]);
        part(b, G.ball, i % 2 ? 0x9b6bd6 : 0xb48cff, [0.035, 0.1, 0.035], [Math.cos(a) * 0.16, h + 0.02, Math.sin(a) * 0.16]); } };
    for (let row = 0; row < 3; row++) for (let i = 0; i < 16; i++) bush(-7.5 + i * 1.0 + (row % 2) * 0.5, L.stream - 1.1 - row * 0.7, i + row);
    for (const sx of [-1, 1]) for (let row = 0; row < 3; row++) for (let i = 0; i < 9; i++) bush(sx * (L.bw / 2 + 0.6 + row * 0.75), -L.bd / 2 + i * 1.05, i * 3 + row);
    return bake(g);
  },
  /** Big glossy ice cream cones and scoops dotted around. */
  icecream(L, y) {
    const g = new THREE.Group();
    const flav = [0xff9fcf, 0x8fe3c0, 0xfff1c4, 0x7a4a2a, 0xffd23f, 0xb48cff];
    spots(L, 14, 5, { margin: 0.9 }).forEach(([x, z], i) => {
      const c = new THREE.Group(); c.position.set(x, y, z); c.rotation.z = (i % 2 ? 0.12 : -0.1); c.scale.setScalar(1.1 + (i % 3) * 0.25); g.add(c);
      part(c, G.cone, 0xe0a060, [0.17, 0.5, 0.17], [0, 0.25, 0], [Math.PI, 0, 0]);
      for (let k = 0; k < 1 + (i % 3); k++) part(c, G.ball, flav[(i + k) % flav.length], [0.2, 0.17, 0.2], [0, 0.55 + k * 0.24, 0], [0, 0, 0], { roughness: 0.4 });
      part(c, G.ball, 0xe0243c, [0.05, 0.05, 0.05], [0, 0.72 + (i % 3) * 0.24, 0], [0, 0, 0], { roughness: 0.2 });
      for (let k = 0; k < 6; k++) { const a = k * 1.05; part(c, G.cyl, [0xff5c8a, 0x5fd3ff, 0xffd23f][k % 3], [0.012, 0.05, 0.012], [Math.cos(a) * 0.15, 0.62, Math.sin(a) * 0.15], [0.8, a, 0]); }
    });
    return bake(g);
  },
  /** Lily pads (some with blossoms) on and by the water. */
  lilypads(L, y) {
    const g = new THREE.Group();
    const r = rng(6);
    for (let i = 0; i < 22; i++) {
      const x = -8 + i * 0.75 + (r() - 0.5) * 0.3, z = L.stream + (r() - 0.5) * 1.0;
      const pad = part(g, new THREE.CircleGeometry(0.22 + r() * 0.1, 16, 0.3, Math.PI * 1.85), 0x3fae55, [1, 1, 1], [x, y + 0.03, z], [-Math.PI / 2, 0, r() * 6]);
      pad.material = M.toon(0x3fae55, { side: THREE.DoubleSide });
      if (i % 4 === 0) { const b = new THREE.Group(); b.position.set(x, y + 0.04, z); g.add(b); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; const p = part(b, G.ball, 0xffd6e8, [0.04, 0.07, 0.025], [Math.cos(a) * 0.05, 0.05, Math.sin(a) * 0.05]); p.rotation.set(0, -a, 0.6); } part(b, G.ball, 0xffd23f, [0.03, 0.02, 0.03], [0, 0.07, 0]); }
    }
    g.add(patch(spots(L, 30, 7).map(([x, z], i) => [x, z, i % 2 ? 'lily' : 'grass', i % 2 ? 1 : 1.5]), y, { seed: 2, size: 1.3 }));
    return bake(g);
  },
  /** Balls of yarn and paw-print stepping stones. */
  yarn(L, y) {
    const g = new THREE.Group();
    const cols = [0xff5c8a, 0x5fd3ff, 0xffd23f, 0xb48cff, 0x3bb273];
    spots(L, 12, 8, { margin: 0.8 }).forEach(([x, z], i) => {
      const c = cols[i % cols.length], b = new THREE.Group(); b.position.set(x, y + 0.2, z); g.add(b);
      part(b, G.ball, c, [0.22, 0.22, 0.22], [0, 0, 0]);
      for (let k = 0; k < 4; k++) part(b, G.torus, new THREE.Color(c).offsetHSL(0, 0, -0.12).getHex(), [0.22, 0.22, 0.04], [0, 0, 0], [k * 0.8, k * 0.5, 0]);
      const tail = part(b, G.cyl, c, [0.015, 0.6, 0.015], [0.3, -0.18, 0.1], [0, 0, Math.PI / 2.3]);
      tail.castShadow = false;
    });
    g.add(patch(spots(L, 24, 9).map(([x, z]) => [x, z, 'grass', 1.5]), y, { seed: 1, size: 1.2 }));
    return bake(g);
  },
  /** Fluffy cloud puffs floating low over the ground (animated bob). */
  clouds(L, y) {
    const g = new THREE.Group();
    spots(L, 14, 10, { margin: 1.0 }).forEach(([x, z], i) => {
      const c = new THREE.Group(); c.position.set(x, y + 0.3 + (i % 3) * 0.25, z); c.userData.bob = i; g.add(c);
      for (let k = 0; k < 4; k++) part(c, G.ball, 0xffffff, [0.3 - k * 0.04, 0.22 - k * 0.02, 0.26], [(k - 1.5) * 0.24, (k % 2) * 0.08, 0], [0, 0, 0], { roughness: 0.9, emissive: 0x2a2a3a });
    });
    g.userData.animate = (t) => g.children.forEach((c) => { c.position.y = y + 0.3 + (c.userData.bob % 3) * 0.25 + Math.sin(t * 0.8 + c.userData.bob) * 0.08; });
    return g;
  },
  /** Glowing fireflies drifting over the grass (animated). */
  fireflies(L, y) {
    const g = new THREE.Group();
    const geo = new THREE.SphereGeometry(0.035, 8, 6);
    const r = rng(11);
    for (let i = 0; i < 40; i++) {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xfff27a, transparent: true, toneMapped: false }));
      const [x, z] = spots(L, 1, 20 + i)[0];
      m.userData = { x, z, h: 0.4 + r() * 1.4, ph: r() * 10, sp: 0.4 + r() * 0.6 };
      g.add(m);
    }
    g.add(patch(spots(L, 40, 12).map(([x, z]) => [x, z, 'grass', 1.6]), y, { seed: 4, size: 1.2 }));
    g.userData.animate = (t) => g.children.forEach((m) => { const u = m.userData; if (u.h == null) return;
      m.position.set(u.x + Math.sin(t * u.sp + u.ph) * 0.6, y + u.h + Math.sin(t * 1.7 * u.sp + u.ph) * 0.25, u.z + Math.cos(t * u.sp * 0.8 + u.ph) * 0.5);
      m.material.opacity = 0.35 + 0.65 * Math.max(0, Math.sin(t * 2.4 + u.ph * 3)); });
    return g;
  },
};

/** Build (once) and cache a scene's decor group. */
const cache = new Map();
export function decor(kind, L, y) {
  if (!kind || !BUILD[kind]) return null;
  if (!cache.has(kind)) cache.set(kind, BUILD[kind](L, y));
  return cache.get(kind);
}
