// Swizzy's favourite flowers: lilies, tulips, sunflowers, gardenias, orchids and hydrangeas.
// Each flower is built from a few simple shapes; whole patches are then baked into one mesh per
// colour so dozens of flowers cost only a handful of draw calls on a phone.
import * as THREE from 'three';
import * as M from './models.js';

const G = {
  ball: new THREE.SphereGeometry(1, 10, 8),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 7),
  cone: new THREE.ConeGeometry(1, 1, 7),
  pot: new THREE.CylinderGeometry(1, 0.75, 1, 14),
};
const STEM = 0x3f9e4d, LEAF = 0x4fb85e, DARK_LEAF = 0x2f7d47;

function part(g, geo, color, s, p, r = [0, 0, 0]) {
  const m = new THREE.Mesh(geo, M.toon(color));
  m.scale.set(...s); m.position.set(...p); m.rotation.set(...r);
  g.add(m); return m;
}
const stem = (g, h, color = STEM, x = 0, z = 0) => part(g, G.cyl, color, [0.018, h, 0.018], [x, h / 2, z]);
const leaf = (g, y, ang, len = 0.16, color = LEAF) => {
  const l = part(g, G.ball, color, [0.035, len, 0.012], [Math.cos(ang) * len * 0.55, y + len * 0.4, Math.sin(ang) * len * 0.55]);
  l.rotation.set(0, -ang, 0); l.rotateZ(-0.7); return l;
};

/** Pick a colour for a kind of flower (pseudo-random but stable from n). */
const PAL = {
  tulip: [0xff3b5c, 0xffd23f, 0xff7ab8, 0xff8c42, 0xb06bff, 0xffffff],
  lily: [0xffffff, 0xffb3cf, 0xffd9a0, 0xff8fb1],
  orchid: [0xc86bff, 0xff7ab8, 0xffffff, 0xe0a8ff],
  hydrangea: [0x7aa8ff, 0xb48cff, 0xff9fcf, 0x8fd0ff],
};
const pick = (kind, n) => PAL[kind][n % PAL[kind].length];

export const FLOWERS = {
  tulip(n = 0) {
    const g = new THREE.Group(), c = pick('tulip', n), h = 0.36 + (n % 3) * 0.05;
    stem(g, h); leaf(g, 0.02, 0.3, 0.2); leaf(g, 0.04, 3.4, 0.18);
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; part(g, G.ball, c, [0.055, 0.09, 0.04], [Math.cos(a) * 0.03, h + 0.06, Math.sin(a) * 0.03], [Math.sin(a) * 0.25, -a, -Math.cos(a) * 0.25]); }
    part(g, G.ball, c, [0.05, 0.07, 0.05], [0, h + 0.05, 0]);
    return g;
  },
  lily(n = 0) {
    const g = new THREE.Group(), c = pick('lily', n), h = 0.42 + (n % 2) * 0.06;
    stem(g, h); leaf(g, 0.1, 1.1, 0.16); leaf(g, 0.2, 4.0, 0.14);
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2 + (n % 2) * 0.3;
      const p = part(g, G.cone, c, [0.035, 0.16, 0.015], [Math.cos(a) * 0.055, h + 0.06, Math.sin(a) * 0.055]);
      p.rotation.set(0, -a, 0); p.rotateZ(-1.0);
    }
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; part(g, G.ball, 0xff8c1a, [0.012, 0.012, 0.012], [Math.cos(a) * 0.025, h + 0.12, Math.sin(a) * 0.025]); }
    part(g, G.ball, 0xfff2a8, [0.025, 0.02, 0.025], [0, h + 0.03, 0]);
    return g;
  },
  sunflower(n = 0) {
    const g = new THREE.Group(), h = 0.6 + (n % 3) * 0.1, tilt = 0.5;
    part(g, G.cyl, STEM, [0.03, h, 0.03], [0, h / 2, 0]);
    leaf(g, h * 0.35, 0.2, 0.22, DARK_LEAF); leaf(g, h * 0.55, 3.3, 0.2, DARK_LEAF);
    const head = new THREE.Group(); head.position.set(0, h + 0.02, 0.02); head.rotation.x = tilt; g.add(head);
    const N = 14;
    for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2; const p = part(head, G.ball, i % 2 ? 0xffc21a : 0xffd84a, [0.045, 0.1, 0.012], [Math.cos(a) * 0.13, Math.sin(a) * 0.13, 0]); p.rotation.z = a - Math.PI / 2; }
    part(head, G.ball, 0x6b3a1a, [0.1, 0.1, 0.035], [0, 0, 0.012]);
    part(head, G.ball, 0x3f2210, [0.06, 0.06, 0.03], [0, 0, 0.03]);
    return g;
  },
  gardenia(n = 0) {
    const g = new THREE.Group(), h = 0.16 + (n % 2) * 0.05;
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + n; const l = part(g, G.ball, DARK_LEAF, [0.09, 0.03, 0.05], [Math.cos(a) * 0.12, 0.06 + (i % 2) * 0.05, Math.sin(a) * 0.12]); l.rotation.y = -a; }
    stem(g, h, DARK_LEAF);
    for (let ring = 0; ring < 3; ring++) {
      const k = 6 - ring, r = 0.075 - ring * 0.025;
      for (let i = 0; i < k; i++) { const a = i / k * Math.PI * 2 + ring * 0.5; const p = part(g, G.ball, ring === 2 ? 0xfff6dc : 0xffffff, [0.05 - ring * 0.008, 0.02, 0.035], [Math.cos(a) * r, h + 0.02 + ring * 0.022, Math.sin(a) * r]); p.rotation.set(0, -a, 0.35 + ring * 0.3); }
    }
    return g;
  },
  orchid(n = 0) {
    const g = new THREE.Group(), c = pick('orchid', n), h = 0.42;
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; const l = part(g, G.ball, DARK_LEAF, [0.05, 0.02, 0.15], [Math.cos(a) * 0.08, 0.03, Math.sin(a) * 0.08]); l.rotation.y = -a + Math.PI / 2; }
    // arching spike: a few segments leaning forward
    for (let i = 0; i < 4; i++) part(g, G.cyl, 0x5a7a3a, [0.01, 0.13, 0.01], [0, 0.06 + i * 0.12, i * i * 0.012], [i * 0.15, 0, 0]);
    for (let b = 0; b < 3; b++) {
      const bl = new THREE.Group(); bl.position.set((b - 1) * 0.06, h - b * 0.05, 0.05 + b * 0.05); bl.rotation.set(0.2, 0, 0); g.add(bl);
      for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + Math.PI / 2; const p = part(bl, G.ball, c, [0.035, 0.05, 0.01], [Math.cos(a) * 0.04, Math.sin(a) * 0.04, 0]); p.rotation.z = a - Math.PI / 2; }
      part(bl, G.ball, 0xffd23f, [0.022, 0.02, 0.02], [0, -0.012, 0.012]);
      part(bl, G.ball, 0xd6246e, [0.026, 0.02, 0.02], [0, -0.035, 0.01]);
    }
    return g;
  },
  hydrangea(n = 0) {
    const g = new THREE.Group(), c = pick('hydrangea', n), c2 = new THREE.Color(c).offsetHSL(0.03, 0, 0.08).getHex();
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const l = part(g, G.ball, LEAF, [0.1, 0.03, 0.06], [Math.cos(a) * 0.16, 0.12 + (i % 2) * 0.06, Math.sin(a) * 0.16]); l.rotation.y = -a; }
    stem(g, 0.2);
    const R = 0.15;
    for (let i = 0; i < 16; i++) {
      const y = 1 - (i + 0.5) / 16 * 1.4, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.4;
      part(g, G.ball, i % 3 ? c : c2, [0.055, 0.045, 0.055], [Math.cos(a) * r * R, 0.32 + y * R, Math.sin(a) * r * R]);
    }
    part(g, G.ball, c, [R * 0.92, R * 0.85, R * 0.92], [0, 0.31, 0]);
    return g;
  },
};
FLOWERS.grass = (n = 0) => {
  const g = new THREE.Group();
  const greens = [0x5cc46a, 0x3f9e4d, 0x7ad37e];
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2 + n, h = 0.16 + ((n + i * 3) % 4) * 0.04;
    const b = part(g, G.cone, greens[(n + i) % 3], [0.025, h, 0.012], [Math.cos(a) * 0.05, h / 2, Math.sin(a) * 0.05]);
    b.rotation.set(Math.sin(a) * 0.35, a, -Math.cos(a) * 0.35);
  }
  return g;
};
export const KINDS = Object.keys(FLOWERS).filter((k) => k !== 'grass');
/** Swizzy's mix: mostly lilies and orchids, a few sunflowers. */
const MIX = ['lily', 'orchid', 'tulip', 'lily', 'orchid', 'hydrangea', 'gardenia', 'lily', 'orchid', 'tulip', 'hydrangea', 'lily', 'orchid', 'sunflower'];

// ---------- sway: flowers and grass lean away from cats and swans, and move in the breeze ----------
export const FLORA = { uTime: { value: 0 }, uPush: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0, 0)) } };
const swayCache = new Map();
function swayMat(base) {
  if (base.userData.flora) return base;
  if (swayCache.has(base)) return swayCache.get(base);
  const m = base.clone(); m.userData.flora = true;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = FLORA.uTime; sh.uniforms.uPush = FLORA.uPush;
    sh.vertexShader = 'uniform float uTime;\nuniform vec4 uPush[8];\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float hgt = max(transformed.y, 0.0);
      vec3 wp = (modelMatrix * vec4(transformed, 1.0)).xyz;
      vec2 off = vec2(sin(uTime * 1.7 + wp.x * 1.3 + wp.z * 0.7), cos(uTime * 1.3 + wp.z * 1.1)) * 0.035 * hgt;
      for (int i = 0; i < 8; i++) {
        vec2 d = wp.xz - uPush[i].xy;
        float dist = length(d);
        float k = uPush[i].w * smoothstep(uPush[i].z, 0.0, dist);
        off += (dist > 0.001 ? d / dist : vec2(0.0)) * k * 0.55 * hgt;
      }
      transformed.xz += off;
      transformed.y -= length(off) * 0.35;`);
  };
  m.customProgramCacheKey = () => 'flora-' + (base.type || '');
  swayCache.set(base, m);
  return m;
}

/** A little butterfly: two wings on a body; flap with userData.flap(t). */
export function butterfly(n = 0) {
  const cols = [[0xff8fb1, 0xffd23f], [0x8fd0ff, 0xffffff], [0xffc93c, 0xff5c8a], [0xb48cff, 0xfff1a8]][n % 4];
  const g = new THREE.Group();
  const wingGeo = new THREE.CircleGeometry(0.13, 12);
  const wings = [-1, 1].map((sx) => {
    const pivot = new THREE.Group(); g.add(pivot);
    const up = new THREE.Mesh(wingGeo, M.toon(cols[0], { side: THREE.DoubleSide })); up.scale.set(1, 0.8, 1); up.position.set(sx * 0.11, 0.03, 0); up.rotation.x = -Math.PI / 2;
    const lo = new THREE.Mesh(wingGeo, M.toon(cols[1], { side: THREE.DoubleSide })); lo.scale.set(0.6, 0.55, 1); lo.position.set(sx * 0.07, 0.0, 0.09); lo.rotation.x = -Math.PI / 2;
    pivot.add(up, lo); pivot.userData.sx = sx; return pivot;
  });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.14, 2, 6), M.toon(0x3a2622)); body.rotation.x = Math.PI / 2; g.add(body);
  g.userData.flap = (t) => { const a = Math.sin(t * 22) * 0.9; wings.forEach((w) => { w.rotation.z = w.userData.sx * a; }); };
  return g;
}

/** A terracotta (or painted) pot holding one flower. */
export function potted(kind, n = 0, potColor = 0xd9774a) {
  const g = new THREE.Group();
  part(g, G.pot, potColor, [0.14, 0.2, 0.14], [0, 0.1, 0]);
  part(g, G.cyl, new THREE.Color(potColor).offsetHSL(0, 0, -0.08).getHex(), [0.155, 0.05, 0.155], [0, 0.2, 0]);
  part(g, G.cyl, 0x5a3a22, [0.13, 0.01, 0.13], [0, 0.22, 0]);
  const f = FLOWERS[kind](n); f.position.y = 0.2; f.scale.setScalar(kind === 'sunflower' ? 0.8 : 1); g.add(f);
  return g;
}

/** A vase with a bouquet (for the dressing table). */
export function bouquet(kinds, n = 0, vase = 0x8fe3ff) {
  const g = new THREE.Group();
  part(g, G.pot, vase, [0.1, 0.24, 0.1], [0, 0.12, 0]);
  kinds.forEach((k, i) => { const f = FLOWERS[k](n + i); const a = i / kinds.length * Math.PI * 2; f.position.set(Math.cos(a) * 0.04, 0.16, Math.sin(a) * 0.04); f.rotation.set(Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25); f.scale.setScalar(0.75); g.add(f); });
  return g;
}

/** Bake a group of flowers into one mesh per material: same look, far fewer draw calls. */
export function bake(root) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const buckets = new Map();
  root.traverse((m) => {
    if (!m.isMesh) return;
    const geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld));
    if (!buckets.has(m.material)) buckets.set(m.material, []);
    buckets.get(m.material).push(geo);
  });
  const out = new THREE.Group();
  for (const [mat, geos] of buckets) {
    let n = 0; for (const g of geos) n += g.attributes.position.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
    let o = 0;
    for (const g of geos) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; g.dispose(); }
    const merged = new THREE.BufferGeometry();
    merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    merged.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    merged.computeBoundingSphere();
    const mesh = new THREE.Mesh(merged, swayMat(mat)); mesh.castShadow = true; mesh.receiveShadow = true;
    out.add(mesh);
  }
  out.position.copy(root.position); out.rotation.copy(root.rotation); out.scale.copy(root.scale);
  return out;
}

/** Scatter flowers over the given spots and bake them. spots: [[x, z, kind?, scale?], ...] */
export function patch(spots, y, { pots = false, seed = 0, size = 1, grass = 0 } = {}) {
  const g = new THREE.Group();
  const potCols = [0xd9774a, 0xffffff, 0x8fd0ff, 0xffd23f, 0xff8fb1];
  spots.forEach(([x, z, kind, s = 1], i) => {
    const k = kind || MIX[(i * 5 + seed) % MIX.length];
    const f = pots ? potted(k, i + seed, potCols[(i + seed) % potCols.length]) : FLOWERS[k](i + seed);
    f.position.set(x, y, z); f.rotation.y = ((i * 1.7 + seed) % 6.28) - 3.14; if (k === 'sunflower') f.rotation.y = (i % 3 - 1) * 0.4;
    f.scale.multiplyScalar(s * size);
    g.add(f);
  });
  // grass tufts scattered around the flowers
  if (grass) spots.forEach(([x, z], i) => { for (let j = 0; j < grass; j++) { const t = FLOWERS.grass(i * 3 + j); const a = (i * 2.4 + j * 2.1 + seed); t.position.set(x + Math.cos(a) * 0.3, y, z + Math.sin(a) * 0.25); t.scale.setScalar(size * (0.9 + (j % 2) * 0.3)); g.add(t); } });
  return bake(g);
}
