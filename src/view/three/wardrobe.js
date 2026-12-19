// 3D builders for cat outfits (see content/cosmetics.js for names and prices).
// Each builder returns a Group placed in the cat's head / face / neck anchor.
import * as THREE from 'three';
import { mat, toon } from './models.js';

const G = {
  ball: new THREE.SphereGeometry(1, 16, 12),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 24),
  cone: new THREE.ConeGeometry(1, 1, 20),
  torus: (r, t, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, 8, 32, arc),
};
const mesh = (geo, color, s = [1, 1, 1], p = [0, 0, 0], r = [0, 0, 0], opts) => {
  const m = new THREE.Mesh(geo, opts ? mat(color, opts) : toon(color));
  m.scale.set(...s); m.position.set(...p); m.rotation.set(...r); m.castShadow = true;
  return m;
};
const group = (...kids) => { const g = new THREE.Group(); g.add(...kids); return g; };
const GOLD = { metalness: 0.6, roughness: 0.3, emissive: 0x4a3000 };

export const BUILD = {
  // ----- head -----
  party: () => group(mesh(G.cone, 0xff5c8a, [0.17, 0.42, 0.17], [0.05, 0.2, 0], [0, 0, -0.15]), mesh(G.ball, 0xffe14a, [0.07, 0.07, 0.07], [0.08, 0.42, 0]),
    ...[0, 1, 2].map((i) => mesh(G.ball, [0x5fd3ff, 0xffe14a, 0x8fe3c0][i], [0.03, 0.03, 0.03], [Math.cos(i * 2) * 0.1 + 0.04, 0.08 + i * 0.09, 0.12]))),
  bow: () => group(mesh(G.cone, 0xff5c8a, [0.11, 0.18, 0.07], [-0.12, 0.02, 0.05], [0, 0, Math.PI / 2]), mesh(G.cone, 0xff5c8a, [0.11, 0.18, 0.07], [0.12, 0.02, 0.05], [0, 0, -Math.PI / 2]), mesh(G.ball, 0xff2f6d, [0.06, 0.06, 0.06], [0, 0.02, 0.06])),
  sprout: () => group(mesh(G.cyl, 0x3bb273, [0.015, 0.16, 0.015], [0, 0.06, 0]), mesh(G.ball, 0x5fd68a, [0.09, 0.03, 0.05], [-0.07, 0.15, 0], [0, 0, 0.5]), mesh(G.ball, 0x5fd68a, [0.09, 0.03, 0.05], [0.07, 0.15, 0], [0, 0, -0.5])),
  beanie: () => group(mesh(new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0x5fa8ff, [0.4, 0.26, 0.38], [0, -0.06, 0]), mesh(G.torus(0.37, 0.05), 0xffffff, [1, 1, 1], [0, -0.06, 0], [Math.PI / 2, 0, 0]), mesh(G.ball, 0xffffff, [0.09, 0.09, 0.09], [0, 0.22, 0])),
  flowers: () => group(mesh(G.torus(0.3, 0.035), 0x3bb273, [1, 1, 1], [0, -0.02, 0], [Math.PI / 2, 0, 0]),
    ...[0, 1, 2, 3, 4, 5, 6].map((i) => { const a = i / 7 * Math.PI * 2; return mesh(G.ball, [0xff8fb1, 0xffe14a, 0xffffff, 0xc59bff][i % 4], [0.06, 0.06, 0.06], [Math.cos(a) * 0.3, 0.0, Math.sin(a) * 0.3]); })),
  chef: () => group(mesh(G.cyl, 0xffffff, [0.24, 0.2, 0.24], [0, 0.04, 0]), ...[[-0.12, 0], [0.12, 0], [0, 0.1], [0, -0.1], [0, 0]].map(([x, z]) => mesh(G.ball, 0xffffff, [0.16, 0.13, 0.16], [x, 0.22, z]))),
  santa: () => group(mesh(G.cone, 0xe0242e, [0.3, 0.5, 0.3], [0.04, 0.22, 0], [0, 0, -0.35]), mesh(G.torus(0.3, 0.07), 0xffffff, [1, 1, 1], [0, -0.02, 0], [Math.PI / 2, 0, 0]), mesh(G.ball, 0xffffff, [0.08, 0.08, 0.08], [0.2, 0.42, 0])),
  propeller: () => { const prop = group(mesh(G.ball, 0xff5c8a, [0.2, 0.015, 0.04], [0.1, 0, 0]), mesh(G.ball, 0x5fd3ff, [0.2, 0.015, 0.04], [-0.1, 0, 0])); prop.position.y = 0.26; prop.userData.spin = 14;
    return group(mesh(new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0xffe14a, [0.36, 0.22, 0.34], [0, -0.04, 0]), mesh(G.cyl, 0xff5c8a, [0.02, 0.1, 0.02], [0, 0.2, 0]), prop); },
  cowboy: () => group(mesh(G.cyl, 0x9a5a2a, [0.55, 0.03, 0.5], [0, -0.02, 0]), mesh(G.cyl, 0xa8683a, [0.24, 0.26, 0.22], [0, 0.12, 0]), mesh(G.cyl, 0x5a2a12, [0.245, 0.05, 0.225], [0, 0.04, 0])),
  witch: () => group(mesh(G.cyl, 0x4b2a78, [0.5, 0.025, 0.5], [0, -0.02, 0]), mesh(G.cone, 0x5b3592, [0.27, 0.6, 0.27], [0.03, 0.28, 0], [0, 0, -0.2]), mesh(G.cyl, 0x8fe3c0, [0.255, 0.05, 0.255], [0, 0.03, 0])),
  tophat: () => group(mesh(G.cyl, 0x1e1b26, [0.42, 0.025, 0.42], [0, -0.02, 0]), mesh(G.cyl, 0x1e1b26, [0.22, 0.38, 0.22], [0, 0.18, 0]), mesh(G.cyl, 0xe0242e, [0.225, 0.07, 0.225], [0, 0.04, 0])),
  bunny: () => group(...[-1, 1].map((sx) => group(mesh(G.ball, 0xffffff, [0.08, 0.3, 0.05], [sx * 0.12, 0.25, 0], [0, 0, -sx * 0.15]), mesh(G.ball, 0xffb3c1, [0.045, 0.22, 0.02], [sx * 0.12, 0.25, 0.035], [0, 0, -sx * 0.15])))),
  halo: () => { const h = group(mesh(G.torus(0.25, 0.035), 0xffd23f, [1, 1, 1], [0, 0, 0], [Math.PI / 2, 0, 0], { ...GOLD, emissive: 0xffb000, emissiveIntensity: 0.6 })); h.position.y = 0.3; h.userData.bob = true; return group(h); },
  crown: () => group(mesh(G.cyl, 0xffc93c, [0.24, 0.12, 0.24], [0, 0.04, 0], [0, 0, 0], GOLD),
    ...[0, 1, 2, 3, 4].map((i) => { const a = i / 5 * Math.PI * 2; return mesh(G.cone, 0xffc93c, [0.06, 0.14, 0.06], [Math.cos(a) * 0.2, 0.16, Math.sin(a) * 0.2], [0, 0, 0], GOLD); }),
    mesh(G.ball, 0xe0243c, [0.04, 0.04, 0.03], [0, 0.05, 0.24], [0, 0, 0], { roughness: 0.2 }), mesh(G.ball, 0x3a7bff, [0.03, 0.03, 0.03], [0.17, 0.05, 0.17], [0, 0, 0], { roughness: 0.2 })),
  // ----- face (anchor sits between the eyes, just in front of the face) -----
  shades: () => group(...[-1, 1].map((sx) => mesh(G.cyl, 0x15121c, [0.12, 0.03, 0.09], [sx * 0.17, 0, 0.05], [Math.PI / 2, 0, 0], { roughness: 0.15 })), mesh(G.cyl, 0x15121c, [0.012, 0.14, 0.012], [0, 0.02, 0.06], [0, 0, Math.PI / 2])),
  round: () => group(...[-1, 1].map((sx) => mesh(G.torus(0.1, 0.012), 0x8a5a2a, [1, 1, 1], [sx * 0.17, 0, 0.06], [0, 0, 0], GOLD)), mesh(G.cyl, 0x8a5a2a, [0.01, 0.1, 0.01], [0, 0.01, 0.07], [0, 0, Math.PI / 2])),
  hearts: () => group(...[-1, 1].map((sx) => group(mesh(G.ball, 0xff3d8b, [0.065, 0.065, 0.02], [sx * 0.17 - 0.035, 0.02, 0.06]), mesh(G.ball, 0xff3d8b, [0.065, 0.065, 0.02], [sx * 0.17 + 0.035, 0.02, 0.06]), mesh(G.cone, 0xff3d8b, [0.085, 0.09, 0.02], [sx * 0.17, -0.05, 0.06], [Math.PI, 0, 0])))),
  stars: () => group(...[-1, 1].map((sx) => mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.025, 5), 0xffd23f, [1, 1, 1], [sx * 0.17, 0, 0.06], [Math.PI / 2, 0, 0], GOLD))),
  monocle: () => group(mesh(G.torus(0.1, 0.015), 0xffc93c, [1, 1, 1], [0.17, 0, 0.06], [0, 0, 0], GOLD), mesh(G.cyl, 0xffc93c, [0.006, 0.35, 0.006], [0.26, -0.18, 0.02], [0, 0, 0.3], GOLD)),
  stache: () => group(...[-1, 1].map((sx) => mesh(G.torus(0.06, 0.022, Math.PI), 0x1e1b26, [1, 1, 1], [sx * 0.06, -0.24, 0.03], [0, 0, sx > 0 ? Math.PI : 0]))),
  // ----- neck (anchor at the top of the chest; ring centred on the body) -----
  bell: () => group(mesh(G.torus(0.33, 0.035), 0xe0242e, [1, 1, 0.9], [0, 0, -0.12], [Math.PI / 2, 0, 0]), mesh(G.ball, 0xffd23f, [0.07, 0.07, 0.07], [0, -0.07, 0.21], [0, 0, 0], GOLD)),
  bowtie: () => group(mesh(G.cone, 0x5f5fff, [0.08, 0.13, 0.05], [-0.08, 0, 0.21], [0, 0, Math.PI / 2]), mesh(G.cone, 0x5f5fff, [0.08, 0.13, 0.05], [0.08, 0, 0.21], [0, 0, -Math.PI / 2]), mesh(G.ball, 0x3a3acc, [0.04, 0.04, 0.04], [0, 0, 0.23])),
  bandana: () => group(mesh(G.torus(0.33, 0.04), 0xe0242e, [1, 1, 0.9], [0, 0, -0.12], [Math.PI / 2, 0, 0]), mesh(G.cone, 0xe0242e, [0.18, 0.22, 0.04], [0, -0.1, 0.2], [Math.PI + 0.25, 0, 0])),
  scarf: () => group(mesh(G.torus(0.33, 0.07), 0x5fd3ff, [1, 1, 0.9], [0, 0, -0.12], [Math.PI / 2, 0, 0]), mesh(G.cyl, 0x5fd3ff, [0.07, 0.3, 0.03], [0.14, -0.15, 0.2], [0.2, 0, 0.15]), mesh(G.cyl, 0xffffff, [0.071, 0.05, 0.031], [0.13, -0.08, 0.205], [0.2, 0, 0.15])),
  pearls: () => group(...Array.from({ length: 14 }, (_, i) => { const a = i / 14 * Math.PI * 2; return mesh(G.ball, 0xfff8ee, [0.035, 0.035, 0.035], [Math.cos(a) * 0.33, Math.sin(a) * 0.02 - 0.02, Math.sin(a) * 0.3 - 0.12], [0, 0, 0], { roughness: 0.15 }); })),
  medal: () => group(mesh(G.cone, 0x3a7bff, [0.1, 0.22, 0.02], [0, -0.06, 0.21], [Math.PI, 0, 0]), mesh(G.cyl, 0xffc93c, [0.08, 0.02, 0.08], [0, -0.2, 0.24], [Math.PI / 2 - 0.2, 0, 0], GOLD)),
  cape: () => group(mesh(G.torus(0.33, 0.03), 0xe0242e, [1, 1, 0.9], [0, 0, -0.12], [Math.PI / 2, 0, 0]), mesh(new THREE.CylinderGeometry(0.34, 0.5, 0.75, 16, 1, true, Math.PI * 0.6, Math.PI * 0.8), 0xe0242e, [1, 1, 1], [0, -0.38, -0.12], [0, 0, 0], { side: THREE.DoubleSide })),
};


// ---------- extra pieces (round 2): Pixie's and Oreo's own wardrobes ----------
const half = (r = 1) => new THREE.SphereGeometry(r, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2);
const star5 = new THREE.CylinderGeometry(1, 1, 1, 5);
const heart = (color, s = 1, p = [0, 0, 0], r = [0, 0, 0], opts) => { const g = group(
  mesh(G.ball, color, [0.5, 0.5, 0.3], [-0.28, 0.12, 0], [0, 0, 0], opts), mesh(G.ball, color, [0.5, 0.5, 0.3], [0.28, 0.12, 0], [0, 0, 0], opts),
  mesh(G.cone, color, [0.66, 0.7, 0.3], [0, -0.36, 0], [Math.PI, 0, 0], opts)); g.scale.setScalar(s); g.position.set(...p); g.rotation.set(...r); return g; };
const ring = (r, t, color, opts) => mesh(G.torus(r, t), color, [1, 1, 0.9], [0, 0, -0.12], [Math.PI / 2, 0, 0], opts);
const wing = (color, sx, s, p, rz, opts) => mesh(G.ball, color, s.map((v, i) => i < 2 ? v * 1.4 : v), [sx * (p[0] + 0.08), p[1] + 0.05, p[2] - 0.14], [0.25, sx * 0.3, sx * rz], opts);
const GLASS = (c) => ({ transparent: true, opacity: 0.55, roughness: 0.1, side: THREE.DoubleSide, emissive: c });

Object.assign(BUILD, {
  // ----- Pixie · head -----
  tiara: () => group(mesh(G.torus(0.3, 0.025, Math.PI), 0xffd23f, [1, 1, 1], [0, -0.02, 0.02], [-0.25, 0, 0], GOLD),
    ...[-1, 0, 1].map((k) => mesh(G.cone, 0xffd23f, [0.045, k ? 0.1 : 0.16, 0.03], [k * 0.15, k ? 0.06 : 0.09, 0.26 - Math.abs(k) * 0.05], [0, 0, 0], GOLD)),
    mesh(G.ball, 0xff4f9a, [0.045, 0.045, 0.03], [0, 0.04, 0.3], [0, 0, 0], { roughness: 0.1 }),
    ...[-1, 1].map((k) => mesh(G.ball, 0x7fe0ff, [0.03, 0.03, 0.02], [k * 0.15, 0.02, 0.26], [0, 0, 0], { roughness: 0.1 }))),
  pwitch: () => group(mesh(G.cyl, 0xd94f9a, [0.5, 0.025, 0.5], [0, -0.02, 0]), mesh(G.cone, 0xff6fb5, [0.27, 0.6, 0.27], [0.05, 0.28, 0], [0, 0, -0.3]),
    mesh(G.cyl, 0xffd23f, [0.255, 0.05, 0.255], [0, 0.03, 0]), mesh(star5, 0xffd23f, [0.06, 0.02, 0.06], [0.08, 0.22, 0.18], [Math.PI / 2, 0, 0], GOLD)),
  sunhat: () => group(mesh(G.cyl, 0xf2d28b, [0.62, 0.02, 0.62], [0, -0.02, 0]), mesh(half(), 0xf2d28b, [0.28, 0.2, 0.27], [0, -0.01, 0]),
    mesh(G.cyl, 0xff6f91, [0.285, 0.05, 0.275], [0, 0.03, 0]), mesh(G.ball, 0xffffff, [0.07, 0.07, 0.05], [0.2, 0.05, 0.18]), mesh(G.ball, 0xffd23f, [0.03, 0.03, 0.03], [0.21, 0.06, 0.22])),
  beret: () => group(mesh(G.ball, 0xff5c8a, [0.36, 0.1, 0.34], [0.06, 0.0, 0], [0, 0, -0.25]), mesh(G.cyl, 0xff5c8a, [0.02, 0.06, 0.02], [0.08, 0.1, 0], [0, 0, -0.25])),
  strawberry: () => group(mesh(half(), 0xff3b5c, [0.34, 0.32, 0.32], [0, -0.04, 0]),
    ...Array.from({ length: 10 }, (_, i) => { const a = i / 10 * Math.PI * 2, y = 0.06 + (i % 3) * 0.06; const r = Math.sqrt(Math.max(0, 1 - ((y + 0.04) / 0.32) ** 2)); return mesh(G.ball, 0xffe14a, [0.018, 0.026, 0.018], [Math.cos(a) * 0.335 * r, y, Math.sin(a) * 0.315 * r]); }),
    ...[0, 1, 2, 3, 4].map((i) => { const a = i / 5 * Math.PI * 2; return mesh(G.ball, 0x3bb273, [0.1, 0.02, 0.05], [Math.cos(a) * 0.08, 0.27, Math.sin(a) * 0.08], [0, -a, 0.3]); }),
    mesh(G.cyl, 0x3bb273, [0.02, 0.08, 0.02], [0, 0.32, 0])),
  unicorn: () => group(mesh(G.cone, 0xfff1b8, [0.07, 0.32, 0.07], [0, 0.12, 0.17], [0.35, 0, 0], { roughness: 0.3, emissive: 0x3a2a00 }),
    ...[0, 1, 2].map((i) => mesh(G.torus(0.06 - i * 0.015, 0.008), 0xffc93c, [1, 1, 1], [0, 0.04 + i * 0.07, 0.15 + i * 0.025], [Math.PI / 2 + 0.35, 0, 0], GOLD)),
    ...[0xff8fb1, 0xc59bff, 0x7fe0ff].map((c, i) => mesh(G.ball, c, [0.06, 0.06, 0.06], [-0.2 + i * 0.03, -0.02 - i * 0.05, -0.12 - i * 0.04]))),
  princess: () => group(mesh(G.cone, 0xff8fc8, [0.16, 0.55, 0.16], [0.04, 0.24, -0.02], [-0.15, 0, -0.12]), mesh(G.ball, 0xffd23f, [0.04, 0.04, 0.04], [0.1, 0.51, -0.06], [0, 0, 0], GOLD),
    mesh(G.cyl, 0xffd23f, [0.165, 0.04, 0.165], [0, 0.0, 0], [0, 0, 0], GOLD),
    mesh(new THREE.CylinderGeometry(0.02, 0.28, 0.6, 12, 1, true, Math.PI * 0.75, Math.PI * 0.5), 0xffe6f4, [1, 1, 1], [0.08, 0.05, -0.12], [0.3, 0, -0.1], { transparent: true, opacity: 0.6, side: THREE.DoubleSide })),
  earmuffs: () => group(mesh(G.torus(0.33, 0.025, Math.PI), 0xff6fb5, [1, 1, 1], [0, -0.1, 0], [0, 0, 0]),
    ...[-1, 1].map((sx) => mesh(G.ball, 0xffd6ea, [0.13, 0.13, 0.11], [sx * 0.34, -0.12, 0]))),
  // ----- Pixie · face -----
  cateye: () => group(...[-1, 1].map((sx) => group(mesh(G.torus(0.1, 0.022), 0xff3d8b, [1.1, 0.85, 1], [sx * 0.17, 0, 0.06]),
    mesh(G.cone, 0xff3d8b, [0.04, 0.09, 0.02], [sx * 0.29, 0.07, 0.06], [0, 0, -sx * 0.9]),
    mesh(G.cyl, 0xffd6ea, [0.1, 0.01, 0.08], [sx * 0.17, 0, 0.055], [Math.PI / 2, 0, 0], GLASS(0x552244)))),
    mesh(G.cyl, 0xff3d8b, [0.012, 0.1, 0.012], [0, 0.01, 0.07], [0, 0, Math.PI / 2])),
  lilac: () => group(...[-1, 1].map((sx) => group(mesh(G.torus(0.105, 0.018), 0xb58bff, [1, 1, 1], [sx * 0.17, 0, 0.06]),
    mesh(star5, 0xffffff, [0.025, 0.01, 0.025], [sx * 0.17 + 0.07, 0.07, 0.07], [Math.PI / 2, 0, 0], { emissive: 0xffffff, emissiveIntensity: 0.5 }))),
    mesh(G.cyl, 0xb58bff, [0.012, 0.1, 0.012], [0, 0.01, 0.07], [0, 0, Math.PI / 2])),
  mask: () => group(...[-1, 1].map((sx) => group(mesh(G.ball, 0x9a5cf6, [0.17, 0.12, 0.03], [sx * 0.17, 0.02, 0.04], [0, 0, sx * 0.25]),
    mesh(G.ball, 0x1b1b22, [0.07, 0.06, 0.02], [sx * 0.17, 0.0, 0.065]), mesh(G.ball, 0xffd23f, [0.025, 0.025, 0.02], [sx * 0.29, 0.1, 0.05], [0, 0, 0], GOLD)))),
  cheeks: () => group(...[-1, 1].map((sx) => heart(0xff4f9a, 0.07, [sx * 0.24, -0.13, -0.02], [0, sx * 0.3, 0])), heart(0xff8fb1, 0.045, [0.12, 0.17, 0.0])),
  // ----- Pixie · neck -----
  lei: () => group(...Array.from({ length: 12 }, (_, i) => { const a = i / 12 * Math.PI * 2; return mesh(G.ball, [0xff8fb1, 0xffe14a, 0xffffff, 0xc59bff][i % 4], [0.07, 0.05, 0.07], [Math.cos(a) * 0.34, -0.03, Math.sin(a) * 0.31 - 0.12]); })),
  choker: () => group(ring(0.32, 0.03, 0xff5c8a), heart(0xff2f6d, 0.08, [0, -0.08, 0.22], [0.2, 0, 0], { roughness: 0.2 })),
  ruff: () => group(...Array.from({ length: 16 }, (_, i) => { const a = i / 16 * Math.PI * 2; return mesh(G.ball, 0xffffff, [0.08, 0.05, 0.08], [Math.cos(a) * 0.33, (i % 2) * 0.02, Math.sin(a) * 0.3 - 0.12]); }),
    mesh(G.ball, 0xff8fb1, [0.05, 0.05, 0.04], [0, 0, 0.21])),
  pbell: () => group(ring(0.33, 0.035, 0xff6fb5), mesh(G.ball, 0xffd23f, [0.07, 0.07, 0.07], [0, -0.07, 0.21], [0, 0, 0], GOLD)),
  pscarf: () => group(ring(0.33, 0.07, 0xff8fc8), mesh(G.cyl, 0xff8fc8, [0.07, 0.3, 0.03], [-0.14, -0.15, 0.2], [0.2, 0, -0.15]), mesh(G.cyl, 0xffffff, [0.071, 0.05, 0.031], [-0.13, -0.08, 0.205], [0.2, 0, -0.15])),
  // ----- Pixie · back (anchor sits on the cat's back, -z is behind her) -----
  fairy: () => group(...[-1, 1].flatMap((sx) => [wing(0xc8f4ff, sx, [0.32, 0.18, 0.02], [0.24, 0.15, -0.05], 0.5, GLASS(0x2a5560)), wing(0xffd6f0, sx, [0.22, 0.12, 0.02], [0.2, -0.08, -0.05], -0.4, GLASS(0x552244))])),
  butterfly: () => group(...[-1, 1].flatMap((sx) => [wing(0xff8c42, sx, [0.3, 0.24, 0.02], [0.24, 0.15, -0.05], 0.4), wing(0xff5c8a, sx, [0.2, 0.15, 0.02], [0.2, -0.1, -0.05], -0.5),
    mesh(G.ball, 0x2a1c14, [0.05, 0.05, 0.03], [sx * 0.3, 0.2, -0.1])])),
  angel: () => group(...[-1, 1].flatMap((sx) => [0, 1, 2].map((k) => wing(0xffffff, sx, [0.28 - k * 0.05, 0.08, 0.03], [0.2 + k * 0.02, 0.2 - k * 0.1, -0.05 - k * 0.01], 0.6 - k * 0.3)))),
  tutu: () => group(...Array.from({ length: 14 }, (_, i) => { const a = i / 14 * Math.PI * 2; return mesh(G.cone, i % 2 ? 0xffb3d9 : 0xff8fc8, [0.1, 0.14, 0.05], [Math.cos(a) * 0.5, -0.38, Math.sin(a) * 0.46 + 0.38], [Math.PI / 2 + 0.6, 0, -a + Math.PI / 2], { side: THREE.DoubleSide }); })),
  bunnypack: () => group(mesh(G.ball, 0xffd6ea, [0.2, 0.22, 0.1], [0, -0.05, -0.06]), ...[-1, 1].map((sx) => mesh(G.ball, 0xffd6ea, [0.05, 0.14, 0.03], [sx * 0.08, 0.22, -0.06], [0, 0, -sx * 0.2])),
    ...[-1, 1].map((sx) => mesh(G.ball, 0x1b1b22, [0.02, 0.02, 0.01], [sx * 0.06, 0.0, -0.16])), mesh(G.ball, 0xff8fb1, [0.025, 0.018, 0.01], [0, -0.04, -0.16])),
  balloon: () => { const b = group(heart(0xff3d6e, 0.32, [0, 0, 0], [0, Math.PI, 0], { roughness: 0.2 })); b.position.set(0.3, 0.62, -0.1); b.userData.float = true;
    return group(mesh(G.cyl, 0xffffff, [0.005, 0.62, 0.005], [0.15, 0.28, -0.05], [0, 0, -0.45]), b); },
  // ----- Oreo · head -----
  pirate: () => group(
    mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.14, 28, 1, false, -Math.PI / 2, Math.PI), 0x1e1b26, [1, 0.75, 1], [0, -0.04, 0], [-Math.PI / 2, 0, 0]),
    mesh(G.torus(0.44, 0.022, Math.PI), 0xffc93c, [1, 0.75, 1], [0, -0.04, 0.075], [0, 0, 0], GOLD),
    mesh(G.ball, 0xffffff, [0.075, 0.07, 0.03], [0, 0.13, 0.085]), ...[-1, 1].map((sx) => mesh(G.ball, 0x1e1b26, [0.018, 0.02, 0.01], [sx * 0.03, 0.135, 0.11])),
    ...[-1, 1].map((sx) => mesh(G.cyl, 0xffffff, [0.014, 0.17, 0.01], [0, 0.04, 0.085], [0, 0, sx * 0.9]))),
  viking: () => group(mesh(half(), 0x9aa3b5, [0.37, 0.27, 0.35], [0, -0.06, 0], [0, 0, 0], { metalness: 0.5, roughness: 0.35 }),
    mesh(G.cyl, 0xb07a3c, [0.375, 0.05, 0.355], [0, -0.04, 0]),
    ...[-1, 1].map((sx) => mesh(G.cone, 0xfff4dc, [0.07, 0.3, 0.07], [sx * 0.38, 0.12, 0], [0, 0, -sx * 0.9]))),
  cap: () => group(mesh(half(), 0x2f6fe0, [0.36, 0.2, 0.34], [0, -0.05, 0]), mesh(G.cyl, 0x2f6fe0, [0.2, 0.02, 0.2], [0, -0.04, -0.4]), mesh(G.ball, 0xffffff, [0.04, 0.03, 0.04], [0, 0.15, 0]),
    mesh(G.ball, 0xffd23f, [0.07, 0.06, 0.02], [0, 0.04, 0.33], [0, 0, 0], GOLD)),
  wizard: () => group(mesh(G.cyl, 0x2b3a8f, [0.5, 0.025, 0.5], [0, -0.02, 0]), mesh(G.cone, 0x3446b0, [0.27, 0.62, 0.27], [0.03, 0.29, 0], [0, 0, -0.15]),
    ...[[0.1, 0.18, 0.18], [-0.08, 0.36, 0.12], [0.02, 0.08, 0.25]].map((p) => mesh(star5, 0xffd23f, [0.045, 0.015, 0.045], p, [Math.PI / 2, 0, 0], GOLD))),
  // ----- Oreo · face -----
  eyepatch: () => group(mesh(G.ball, 0x15121c, [0.11, 0.1, 0.03], [0.17, 0, 0.05]), mesh(G.torus(0.36, 0.01), 0x15121c, [1, 1, 1], [0, 0.02, -0.32], [0.35, 0, 0.2])),
  aviators: () => group(...[-1, 1].map((sx) => group(mesh(G.ball, 0x2b2b33, [0.12, 0.1, 0.02], [sx * 0.17, -0.01, 0.05], [0, 0, sx * 0.1], { roughness: 0.05, metalness: 0.4 }),
    mesh(G.torus(0.11, 0.01), 0xffc93c, [1.1, 0.95, 1], [sx * 0.17, -0.01, 0.055], [0, 0, 0], GOLD))), mesh(G.cyl, 0xffc93c, [0.008, 0.12, 0.008], [0, 0.05, 0.06], [0, 0, Math.PI / 2], GOLD)),
  goggles: () => group(mesh(G.torus(0.36, 0.035), 0xff8c42, [1, 1, 1], [0, 0.03, -0.3], [0.2, 0, 0]), ...[-1, 1].map((sx) => group(mesh(G.cyl, 0xff8c42, [0.11, 0.06, 0.11], [sx * 0.16, 0.02, 0.05], [Math.PI / 2, 0, 0]),
    mesh(G.cyl, 0x8fe3ff, [0.085, 0.065, 0.085], [sx * 0.16, 0.02, 0.06], [Math.PI / 2, 0, 0], { roughness: 0.05, emissive: 0x0a3040 })))),
  // ----- Oreo · neck -----
  tie: () => group(ring(0.33, 0.025, 0xffffff), mesh(G.cone, 0xe0242e, [0.06, 0.06, 0.03], [0, -0.01, 0.22], [Math.PI, 0, 0]), mesh(G.cone, 0xe0242e, [0.07, 0.34, 0.03], [0, -0.2, 0.22], [Math.PI, 0, 0]),
    mesh(G.cyl, 0xffd23f, [0.071, 0.02, 0.031], [0, -0.14, 0.225])),
  // ----- Oreo · back -----
  jetpack: () => { const flames = [-1, 1].map((sx) => { const f = mesh(G.cone, 0xff8c42, [0.06, 0.18, 0.06], [sx * 0.11, -0.34, -0.14], [Math.PI, 0, 0], { emissive: 0xff5a00, emissiveIntensity: 0.8 }); f.userData.flicker = true; return f; });
    return group(...[-1, 1].map((sx) => mesh(G.cyl, 0xc9d1de, [0.09, 0.38, 0.09], [sx * 0.11, 0, -0.14], [0, 0, 0], { metalness: 0.6, roughness: 0.3 })),
      ...[-1, 1].map((sx) => mesh(G.cone, 0xe0242e, [0.09, 0.1, 0.09], [sx * 0.11, 0.24, -0.14])), mesh(G.cyl, 0x5a5f6e, [0.04, 0.22, 0.04], [0, 0, -0.1], [0, 0, Math.PI / 2]), ...flames); },
  backpack: () => group(mesh(G.ball, 0x2f6fe0, [0.22, 0.24, 0.12], [0, -0.06, -0.07]), mesh(G.ball, 0xffd23f, [0.14, 0.09, 0.06], [0, -0.14, -0.15]),
    mesh(G.torus(0.06, 0.015, Math.PI), 0x1e1b26, [1, 1, 1], [0, 0.18, -0.07])),
  guitar: () => { const g = group(mesh(G.ball, 0xc96a2a, [0.17, 0.17, 0.06], [0, -0.12, 0]), mesh(G.ball, 0xc96a2a, [0.13, 0.13, 0.06], [0, 0.06, 0]), mesh(G.cyl, 0x1e1b26, [0.045, 0.01, 0.045], [0, 0.02, -0.06], [Math.PI / 2, 0, 0]),
    mesh(G.cyl, 0x5a2a12, [0.03, 0.45, 0.015], [0, 0.35, 0]), mesh(G.ball, 0x5a2a12, [0.05, 0.07, 0.02], [0, 0.6, 0])); g.position.set(0, -0.05, -0.12); g.rotation.set(0, Math.PI, 0.7); return g; },
  batwings: () => group(...[-1, 1].flatMap((sx) => [0, 1, 2].map((k) => mesh(G.cone, 0x8a5cd6, [0.12, 0.4 - k * 0.06, 0.02], [sx * (0.2 + k * 0.12), 0.14 - k * 0.05, -0.16], [0.2, 0, sx * (1.9 - k * 0.25)])))),
  starballoon: () => { const b = group(mesh(star5, 0x3a7bff, [0.3, 0.1, 0.3], [0, 0, 0], [Math.PI / 2, 0, 0], { roughness: 0.2, emissive: 0x0a1a40 })); b.position.set(-0.3, 0.62, -0.1); b.userData.float = true;
    return group(mesh(G.cyl, 0xffffff, [0.005, 0.62, 0.005], [-0.15, 0.28, -0.05], [0, 0, 0.45]), b); },
});

/** Dress a cat: outfit = { head, face, neck, back } of item ids (or null). */
export function dressCat(cat, outfit = {}) {
  const slot = cat.userData.slot;
  if (!slot) return;
  for (const k of Object.keys(slot)) {
    slot[k].clear();
    const id = outfit[k];
    if (id && BUILD[id]) slot[k].add(BUILD[id]());
  }
}

/** Little per-frame touches (spinning propeller, bobbing halo, floating balloon, jet flames). */
export function animateOutfit(cat, t) {
  const slot = cat.userData.slot;
  if (!slot) return;
  for (const k in slot) slot[k].traverse((o) => {
    const u = o.userData;
    if (u.spin) o.rotation.y = t * u.spin;
    if (u.bob) o.position.y = 0.3 + Math.sin(t * 3) * 0.03;
    if (u.float) { u.y0 ??= o.position.y; o.position.y = u.y0 + Math.sin(t * 2) * 0.05; o.rotation.z = Math.sin(t * 1.3) * 0.15; }
    if (u.flicker) o.scale.y = 0.15 + Math.random() * 0.08;
  });
}
