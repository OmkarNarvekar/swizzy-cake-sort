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
  shades: () => group(...[-1, 1].flatMap((sx) => [mesh(G.cyl, 0x24365e, [0.12, 0.03, 0.09], [sx * 0.17, 0, 0.05], [Math.PI / 2, 0, 0], { roughness: 0.05, metalness: 0.5, emissive: 0x0a1430 }),
    mesh(G.torus(0.115, 0.012), 0xff3d6e, [1, 0.78, 1], [sx * 0.17, 0, 0.068]), mesh(G.ball, 0xffffff, [0.03, 0.015, 0.01], [sx * 0.17 - 0.04, 0.03, 0.07], [0, 0, 0.6], { emissive: 0xffffff, emissiveIntensity: 0.6 })]),
    mesh(G.cyl, 0xff3d6e, [0.012, 0.12, 0.012], [0, 0.02, 0.07], [0, 0, Math.PI / 2])),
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


// ---------- round 3: themed costumes (space, mariachi, baseball, circus, knights, sea, …) ----------
const STRAW = 0xf2d28b, WHITE = 0xffffff, INKC = 0x1e1b26, STEEL = { metalness: 0.55, roughness: 0.3 };
const bubble = (trim) => group(
  mesh(G.ball, 0xd8f4ff, [0.6, 0.56, 0.58], [0, -0.36, 0.03], [0, 0, 0], { transparent: true, opacity: 0.28, roughness: 0.05, emissive: 0x1a3a4a, side: THREE.DoubleSide }),
  mesh(G.ball, WHITE, [0.12, 0.05, 0.04], [-0.2, -0.05, 0.42], [0, 0, 0.5], { transparent: true, opacity: 0.7, emissive: 0xffffff, emissiveIntensity: 0.5 }),
  mesh(G.torus(0.42, 0.07), WHITE, [1, 1, 1], [0, -0.86, 0.03], [Math.PI / 2, 0, 0]), mesh(G.torus(0.42, 0.025), trim, [1, 1, 1], [0, -0.8, 0.03], [Math.PI / 2, 0, 0]),
  mesh(G.cyl, 0xb0b8c8, [0.012, 0.12, 0.012], [0.12, 0.24, 0], [0, 0, -0.2], STEEL), mesh(G.ball, trim, [0.035, 0.035, 0.035], [0.135, 0.31, 0], [0, 0, 0], { emissive: trim, emissiveIntensity: 0.6 }));
const spaceCollar = (trim) => group(ring(0.34, 0.07, WHITE), mesh(G.cyl, trim, [0.07, 0.02, 0.07], [0.12, -0.08, 0.2], [Math.PI / 2 - 0.3, 0, 0]), mesh(G.cyl, 0xe0242e, [0.05, 0.02, 0.05], [-0.12, -0.08, 0.2], [Math.PI / 2 - 0.3, 0, 0]));
const oxyPack = (trim) => group(mesh(G.ball, WHITE, [0.25, 0.27, 0.11], [0, -0.05, -0.07]), ...[-1, 1].map((sx) => mesh(G.cyl, trim, [0.06, 0.3, 0.06], [sx * 0.13, -0.02, -0.17])),
  mesh(G.cyl, 0x8fe3ff, [0.04, 0.02, 0.04], [0, 0.06, -0.19], [Math.PI / 2, 0, 0], { emissive: 0x2aa8d8, emissiveIntensity: 0.8 }));
const sombrero = (band, pom, flowers) => { const g = group(mesh(G.cyl, STRAW, [0.72, 0.025, 0.72], [0, 0.0, 0]), mesh(G.torus(0.72, 0.04), STRAW, [1, 1, 1], [0, 0.03, 0], [Math.PI / 2, 0, 0]),
  mesh(new THREE.CylinderGeometry(0.15, 0.25, 0.32, 20), STRAW, [1, 1, 1], [0, 0.17, 0]), mesh(G.cyl, band, [0.235, 0.07, 0.235], [0, 0.06, 0]),
  ...Array.from({ length: 10 }, (_, k) => { const a = k / 10 * Math.PI * 2; return mesh(G.ball, pom[k % pom.length], [0.045, 0.045, 0.045], [Math.cos(a) * 0.72, -0.02, Math.sin(a) * 0.72]); }),
  ...(flowers ? [0, 1, 2].map((k) => mesh(G.ball, [0xff5c8a, 0xffe14a, 0xffffff][k], [0.06, 0.06, 0.04], [-0.12 + k * 0.12, 0.08, 0.24])) : []));
  g.rotation.x = -0.32; g.position.y = 0.04; g.scale.setScalar(0.88); return g; };
const bigBow = (c, c2) => group(mesh(G.cone, c, [0.13, 0.2, 0.06], [-0.12, 0, 0.21], [0, 0, Math.PI / 2]), mesh(G.cone, c, [0.13, 0.2, 0.06], [0.12, 0, 0.21], [0, 0, -Math.PI / 2]),
  mesh(G.ball, c2, [0.055, 0.055, 0.05], [0, 0, 0.23]), mesh(G.cone, c, [0.05, 0.16, 0.03], [-0.05, -0.12, 0.2], [0, 0, 0.3]), mesh(G.cone, c, [0.05, 0.16, 0.03], [0.05, -0.12, 0.2], [0, 0, -0.3]));
const eyeBlack = (c) => group(...[-1, 1].map((sx) => mesh(G.ball, c, [0.07, 0.022, 0.015], [sx * 0.17, -0.12, -0.01])));
const bat = (c) => { const g = group(mesh(new THREE.CylinderGeometry(0.055, 0.025, 0.85, 12), c, [1, 1, 1], [0, 0, 0]), mesh(G.cyl, INKC, [0.032, 0.12, 0.032], [0, -0.38, 0]),
    mesh(G.ball, 0xa8683a, [0.15, 0.15, 0.07], [0.16, -0.15, 0.02])); g.position.set(0, 0.0, -0.13); g.rotation.set(0, 0, -0.7); return g; };
const ringHat = (c, tilt = 0) => group(mesh(G.cyl, c, [0.36, 0.025, 0.36], [0, -0.02, 0], [0, 0, tilt]), mesh(G.cyl, c, [0.2, 0.36, 0.2], [Math.sin(-tilt) * 0.17, 0.16, 0], [0, 0, tilt]),
  mesh(G.cyl, 0xffc93c, [0.205, 0.06, 0.205], [Math.sin(-tilt) * 0.05, 0.03, 0], [0, 0, tilt], GOLD), mesh(star5, 0xffc93c, [0.05, 0.02, 0.05], [Math.sin(-tilt) * 0.1, 0.12, 0.2], [Math.PI / 2, 0, 0], GOLD));
const ringCollar = (c) => group(ring(0.34, 0.05, c), ...[0, 1, 2].map((k) => mesh(G.ball, 0xffc93c, [0.025, 0.025, 0.02], [0, -0.12 - k * 0.1, 0.23 - k * 0.01], [0, 0, 0], GOLD)),
  mesh(G.cone, WHITE, [0.07, 0.1, 0.04], [-0.06, 0, 0.22], [0, 0, Math.PI / 2]), mesh(G.cone, WHITE, [0.07, 0.1, 0.04], [0.06, 0, 0.22], [0, 0, -Math.PI / 2]));
const tails = (c) => group(...[-1, 1].map((sx) => group(mesh(G.cyl, c, [0.12, 0.55, 0.025], [sx * 0.11, -0.45, -0.1], [-0.25, 0, sx * 0.08]),
  mesh(G.cyl, 0xffc93c, [0.122, 0.03, 0.027], [sx * 0.11, -0.7, -0.03], [-0.25, 0, sx * 0.08], GOLD))));
const cape = (c, emblem) => group(ring(0.33, 0.03, c), mesh(new THREE.CylinderGeometry(0.34, 0.5, 0.75, 16, 1, true, Math.PI * 0.6, Math.PI * 0.8), c, [1, 1, 1], [0, -0.38, -0.12], [0, 0, 0], { side: THREE.DoubleSide }),
  ...(emblem ? [mesh(star5, emblem, [0.1, 0.02, 0.1], [0, -0.35, -0.6], [Math.PI / 2, 0, 0], GOLD)] : []));
const coloredHat = (base) => (c) => { const g = BUILD[base](); g.traverse((o) => { if (o.isMesh && o.material?.color && !o.material.metalness) o.material = toon(c); }); return g; };

Object.assign(BUILD, {
  // space
  helmet: () => bubble(0x3a7bff), phelmet: () => bubble(0xff5c8a),
  spacecollar: () => spaceCollar(0x3a7bff), pspacecollar: () => spaceCollar(0xff5c8a),
  oxypack: () => oxyPack(0x9aa3b5), poxypack: () => oxyPack(0xff8fc8),
  // mariachi
  sombrero: () => sombrero(0xe0242e, [0xe0242e, 0x2fae6a, 0xffffff]), psombrero: () => sombrero(0xff5c8a, [0xff5c8a, 0xffe14a, 0x5fd3ff], true),
  mbow: () => bigBow(0xe0242e, 0xffc93c), pmbow: () => bigBow(0xff5c8a, 0xffe14a),
  maracas: () => group(...[-1, 1].map((sx) => { const m = group(mesh(G.ball, sx < 0 ? 0xffe14a : 0x2fae6a, [0.1, 0.12, 0.1], [0, 0.18, 0]), mesh(G.ball, 0xe0242e, [0.102, 0.03, 0.102], [0, 0.18, 0]), mesh(G.cyl, 0xa8683a, [0.022, 0.25, 0.022], [0, 0, 0])); m.position.set(sx * 0.12, -0.05, -0.12); m.rotation.z = sx * 0.5; return m; })),
  // baseball
  eyeblack: () => eyeBlack(INKC), peyeblack: () => eyeBlack(0xff3d8b),
  bat: () => bat(0xd9a66a), pbat: () => bat(0xff8fc8),
  pcap: () => group(mesh(half(), 0xff5c8a, [0.36, 0.2, 0.34], [0, -0.05, 0]), mesh(G.cyl, 0xff5c8a, [0.2, 0.02, 0.2], [0, -0.04, 0.38]), mesh(G.ball, WHITE, [0.04, 0.03, 0.04], [0, 0.15, 0]),
    mesh(G.cyl, WHITE, [0.2, 0.06, 0.03], [0, -0.04, -0.3], [0, 0, 0]), mesh(G.ball, 0xffffff, [0.06, 0.06, 0.02], [0, 0.04, 0.33])),
  // circus
  ringhat: () => ringHat(0xd81b3a), pringhat: () => ringHat(0xff5c8a, 0.25),
  ringstache: () => group(...[-1, 1].map((sx) => group(mesh(G.torus(0.07, 0.024, Math.PI), INKC, [1, 1, 1], [sx * 0.07, -0.24, 0.03], [0, 0, sx > 0 ? Math.PI : 0]),
    mesh(G.torus(0.035, 0.014, Math.PI * 1.5), INKC, [1, 1, 1], [sx * 0.16, -0.21, 0.02], [0, 0, sx > 0 ? -0.5 : Math.PI + 0.5])))),
  ringcollar: () => ringCollar(0xd81b3a), pringcollar: () => ringCollar(0xff5c8a),
  tails: () => tails(0xd81b3a), ptails: () => tails(0xff5c8a),
  // knights & royals
  knight: () => group(mesh(half(), 0xb8c0cf, [0.44, 0.42, 0.42], [0, -0.3, 0], [0, 0, 0], STEEL), mesh(G.cyl, 0x2a2a33, [0.3, 0.04, 0.02], [0, -0.32, 0.41]),
    mesh(G.cyl, 0xb8c0cf, [0.445, 0.04, 0.425], [0, -0.3, 0], [0, 0, 0], STEEL), mesh(G.cone, 0xe0242e, [0.08, 0.3, 0.08], [0, 0.18, -0.05], [-0.4, 0, 0])),
  shield: () => group(mesh(G.cyl, 0x3a7bff, [0.3, 0.04, 0.3], [0, -0.05, -0.12], [Math.PI / 2, 0, 0]), mesh(G.torus(0.3, 0.03), 0xffc93c, [1, 1, 1], [0, -0.05, -0.14], [0, 0, 0], GOLD),
    mesh(star5, 0xffc93c, [0.11, 0.02, 0.11], [0, -0.05, -0.15], [Math.PI / 2, 0, 0], GOLD)),
  royalcape: () => cape(0x8a5cf6, 0xffc93c), pcape: () => cape(0xff5c8a, 0xffd23f), cloak: () => cape(0x8a6a4a),
  // detective
  deerstalker: () => group(mesh(half(), 0xa8835a, [0.38, 0.27, 0.36], [0, -0.06, 0]), mesh(G.ball, 0xa8835a, [0.2, 0.02, 0.14], [0, -0.06, 0.36]), mesh(G.ball, 0xa8835a, [0.2, 0.02, 0.14], [0, -0.06, -0.36]),
    mesh(G.ball, 0x7a5a3a, [0.04, 0.03, 0.04], [0, 0.21, 0])),
  // firefighter
  firehat: () => group(mesh(half(), 0xe0242e, [0.38, 0.27, 0.36], [0, -0.06, 0]), mesh(G.ball, 0xe0242e, [0.42, 0.02, 0.48], [0, -0.07, -0.06]), mesh(G.cyl, 0xffc93c, [0.09, 0.02, 0.09], [0, 0.06, 0.33], [Math.PI / 2 - 0.4, 0, 0], GOLD)),
  firetank: () => group(mesh(G.cyl, 0xe0242e, [0.11, 0.42, 0.11], [0, -0.05, -0.14]), mesh(G.ball, 0xb8c0cf, [0.07, 0.05, 0.07], [0, 0.2, -0.14], [0, 0, 0], STEEL), mesh(G.torus(0.12, 0.02, Math.PI), INKC, [1, 1, 1], [0.12, 0.08, -0.1], [0, Math.PI / 2, 0])),
  // pharaoh
  nemes: () => group(mesh(half(), 0x2f5aa8, [0.46, 0.34, 0.44], [0, -0.14, 0]),
    ...[0, 1, 2].map((k) => mesh(G.torus(0.455 - k * 0.07, 0.025), 0xffc93c, [1, 1, 1], [0, -0.12 + k * 0.1, 0], [Math.PI / 2, 0, 0], GOLD)),
    ...[-1, 1].flatMap((sx) => [mesh(G.cyl, 0x2f5aa8, [0.11, 0.5, 0.05], [sx * 0.42, -0.44, 0.1], [0, 0, sx * 0.12]), mesh(G.cyl, 0xffc93c, [0.112, 0.05, 0.052], [sx * 0.42, -0.36, 0.1], [0, 0, sx * 0.12], GOLD), mesh(G.cyl, 0xffc93c, [0.112, 0.05, 0.052], [sx * 0.43, -0.52, 0.1], [0, 0, sx * 0.12], GOLD)]),
    mesh(G.ball, 0xffc93c, [0.05, 0.08, 0.04], [0, -0.02, 0.43], [0, 0, 0], GOLD), mesh(G.ball, 0xe0242e, [0.025, 0.025, 0.02], [0, 0.0, 0.47])),
  usekh: () => group(mesh(G.torus(0.36, 0.06), 0xffc93c, [1, 1, 0.9], [0, -0.03, -0.12], [Math.PI / 2, 0, 0], GOLD), mesh(G.torus(0.42, 0.05), 0x2f5aa8, [1, 1, 0.9], [0, -0.08, -0.12], [Math.PI / 2, 0, 0]),
    mesh(G.torus(0.48, 0.04), 0xffc93c, [1, 1, 0.9], [0, -0.12, -0.12], [Math.PI / 2, 0, 0], GOLD)),
  // ninja
  headband: () => group(mesh(G.torus(0.42, 0.04), 0x2a2a33, [1, 1, 1], [0, -0.25, 0], [Math.PI / 2, 0, 0]), mesh(G.cyl, 0xb8c0cf, [0.08, 0.05, 0.02], [0, -0.25, 0.42], [0, 0, 0], STEEL),
    ...[-1, 1].map((sx) => mesh(G.cyl, 0x2a2a33, [0.03, 0.22, 0.01], [sx * 0.06, -0.35, -0.44], [0.6, 0, sx * 0.3]))),
  ninjamask: () => group(mesh(G.ball, 0x2a2a33, [0.3, 0.14, 0.12], [0, -0.17, -0.02])),
  scroll: () => { const g = group(mesh(G.cyl, 0xfff1cc, [0.06, 0.5, 0.06], [0, 0, 0]), mesh(G.cyl, 0xe0242e, [0.065, 0.05, 0.065], [0, 0.22, 0]), mesh(G.cyl, 0xe0242e, [0.065, 0.05, 0.065], [0, -0.22, 0])); g.position.set(0, -0.05, -0.14); g.rotation.z = 0.9; return g; },
  // rock
  mohawk: () => group(...[0, 1, 2, 3, 4].map((k) => mesh(G.cone, [0xff3d8b, 0xb05cff, 0x3a7bff, 0x2fae6a, 0xffd23f][k], [0.07, 0.34 - Math.abs(k - 2) * 0.05, 0.07], [0, 0.08, 0.26 - k * 0.13], [0.45 - k * 0.22, 0, 0]))),
  spikecollar: () => group(ring(0.33, 0.045, INKC), ...Array.from({ length: 7 }, (_, k) => { const a = (k / 6 - 0.5) * 2.2; return mesh(G.cone, 0xd0d6e2, [0.03, 0.07, 0.03], [Math.sin(a) * 0.36, 0, Math.cos(a) * 0.33 - 0.12], [Math.PI / 2, 0, -a], STEEL); })),
  eguitar: () => { const g = group(mesh(G.cone, 0xe0242e, [0.2, 0.3, 0.05], [0, -0.1, 0], [Math.PI, 0, 0]), mesh(G.ball, 0xe0242e, [0.16, 0.12, 0.05], [0, -0.22, 0]), mesh(G.cyl, INKC, [0.03, 0.45, 0.015], [0, 0.25, 0]),
    mesh(G.cone, INKC, [0.05, 0.1, 0.02], [0, 0.5, 0])); g.position.set(0, -0.05, -0.12); g.rotation.set(0, Math.PI, -0.7); return g; },
  // sea
  snorkel: () => group(mesh(G.torus(0.2, 0.03), 0xffd23f, [1.3, 0.75, 1], [0, 0.0, 0.05]), mesh(G.ball, 0x9fe8ff, [0.24, 0.14, 0.03], [0, 0.0, 0.05], [0, 0, 0], { transparent: true, opacity: 0.5, emissive: 0x0a3040 }),
    mesh(G.cyl, 0xff8c42, [0.025, 0.5, 0.025], [0.3, 0.12, -0.05]), mesh(G.torus(0.06, 0.025, Math.PI), 0xff8c42, [1, 1, 1], [0.24, -0.13, -0.05], [0, 0, Math.PI])),
  scubatank: () => group(mesh(G.cyl, 0xffd23f, [0.12, 0.45, 0.12], [0, -0.05, -0.15]), mesh(half(), 0xffd23f, [0.12, 0.08, 0.12], [0, 0.17, -0.15]), mesh(G.cyl, 0xb8c0cf, [0.03, 0.06, 0.03], [0, 0.27, -0.15], [0, 0, 0], STEEL)),
  shellcrown: () => group(mesh(G.torus(0.3, 0.025), 0xffe6f4, [1, 1, 1], [0, -0.02, 0], [Math.PI / 2, 0, 0]),
    ...[-1, 0, 1].map((k) => mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 12, 1, false, -Math.PI / 2, Math.PI), [0xffb3d9, 0xfff1cc, 0x9fe8ff][k + 1], [1, 1, 1], [k * 0.15, 0.04, 0.26 - Math.abs(k) * 0.05], [-Math.PI / 2 + 0.2, 0, 0])),
    mesh(G.ball, 0xfff8ee, [0.04, 0.04, 0.04], [0, 0.1, 0.28], [0, 0, 0], { roughness: 0.1 })),
  shellnecklace: () => group(ring(0.33, 0.012, 0xfff1cc), ...[-1, 0, 1].map((k) => mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 12, 1, false, -Math.PI / 2, Math.PI), [0xffb3d9, 0x9fe8ff, 0xfff1cc][k + 1], [1, 1, 1], [k * 0.12, -0.06 - (k ? 0 : 0.04), 0.21], [-Math.PI / 2, 0, Math.PI]))),
  mertail: () => group(...[-1, 1].map((sx) => mesh(G.cone, 0x2fd3b0, [0.16, 0.34, 0.03], [sx * 0.14, -0.52, -0.38], [0.6, 0, sx * 1.1])), mesh(G.ball, 0x2fd3b0, [0.12, 0.12, 0.1], [0, -0.56, -0.25])),
  // ballet, bee, pop, snow, west
  bun: () => group(mesh(G.ball, 0xff8fc8, [0.12, 0.08, 0.06], [-0.14, 0.0, 0.1], [0, 0, 0.4]), mesh(G.ball, 0xff8fc8, [0.12, 0.08, 0.06], [-0.32, -0.04, 0.1], [0, 0, -0.4]), mesh(G.ball, 0xff5c8a, [0.05, 0.05, 0.05], [-0.23, -0.02, 0.12]),
    ...[0, 1, 2].map((k) => mesh(G.ball, 0xfff8ee, [0.03, 0.03, 0.03], [0.15 + k * 0.06, -0.04 - k * 0.04, 0.2], [0, 0, 0], { roughness: 0.1 }))),
  antennae: () => group(...[-1, 1].map((sx) => group(mesh(G.cyl, INKC, [0.012, 0.3, 0.012], [sx * 0.12, 0.12, 0.05], [0, 0, -sx * 0.35]), mesh(G.ball, 0xffd23f, [0.055, 0.055, 0.055], [sx * 0.17, 0.27, 0.05])))),
  beewings: () => group(...[-1, 1].flatMap((sx) => [wing(0xeefcff, sx, [0.2, 0.12, 0.02], [0.18, 0.12, -0.05], 0.6, GLASS(0x2a5560)), wing(0xeefcff, sx, [0.14, 0.08, 0.02], [0.16, -0.04, -0.05], -0.3, GLASS(0x2a5560))]),
    mesh(G.torus(0.47, 0.05), 0xffd23f, [1, 1, 0.9], [0, -0.25, 0.36], [Math.PI / 2, 0, 0]), mesh(G.torus(0.46, 0.045), INKC, [1, 1, 0.9], [0, -0.35, 0.36], [Math.PI / 2, 0, 0])),
  headset: () => group(mesh(G.torus(0.35, 0.02, Math.PI), INKC, [1, 1, 1], [0, 0.1, -0.36], [0, 0, 0]), mesh(G.ball, 0xff5c8a, [0.07, 0.08, 0.05], [0.35, 0.08, -0.36]),
    mesh(G.cyl, INKC, [0.01, 0.25, 0.01], [0.26, -0.12, -0.15], [0.9, 0.5, 0.6]), mesh(G.ball, 0xff5c8a, [0.035, 0.035, 0.035], [0.12, -0.2, 0.02])),
  domino: () => group(mesh(G.ball, 0xff3d8b, [0.33, 0.09, 0.03], [0, 0.0, 0.03]), ...[-1, 1].map((sx) => mesh(G.ball, 0x1b1b22, [0.08, 0.06, 0.02], [sx * 0.17, 0, 0.055]))),
  pompom: () => group(mesh(half(), 0xff8fc8, [0.4, 0.26, 0.38], [0, -0.06, 0]), mesh(G.torus(0.37, 0.05), WHITE, [1, 1, 1], [0, -0.06, 0], [Math.PI / 2, 0, 0]), mesh(G.ball, WHITE, [0.15, 0.15, 0.15], [0, 0.26, 0])),
  mittens: () => group(...[-1, 1].map((sx) => mesh(G.ball, 0xff8fc8, [0.09, 0.11, 0.06], [sx * 0.2, -0.12, 0.2]))),
  cowgirl: () => coloredHat('cowboy')(0xff8fc8),
  broom: () => { const g = group(mesh(G.cyl, 0xa8683a, [0.025, 0.9, 0.025], [0, 0.1, 0]), mesh(G.cone, 0xf2d28b, [0.12, 0.3, 0.12], [0, -0.45, 0], [0, 0, 0]), mesh(G.cyl, 0xb05cff, [0.05, 0.04, 0.05], [0, -0.3, 0])); g.position.set(0, -0.05, -0.15); g.rotation.z = 1.2; return g; },
  pbandana: () => group(ring(0.33, 0.04, 0xff5c8a), mesh(G.cone, 0xff5c8a, [0.18, 0.22, 0.04], [0, -0.1, 0.2], [Math.PI + 0.25, 0, 0])),
  sailor: () => group(mesh(G.cyl, WHITE, [0.3, 0.12, 0.3], [0, 0.0, 0]), mesh(G.cyl, 0x2f5aa8, [0.305, 0.04, 0.305], [0, -0.05, 0]), mesh(G.cyl, WHITE, [0.2, 0.03, 0.2], [0, 0.07, 0])),
  anchorbib: () => group(mesh(G.cone, 0x2f5aa8, [0.28, 0.22, 0.03], [0, -0.04, 0.2], [Math.PI, 0, 0]), mesh(G.cone, 0xe0242e, [0.05, 0.08, 0.03], [0, -0.06, 0.23], [Math.PI, 0, 0])),
  lifering: () => group(mesh(G.torus(0.2, 0.06), WHITE, [1, 1, 1], [0, -0.05, -0.12]), ...[0, 1, 2, 3].map((k) => mesh(G.torus(0.2, 0.062, Math.PI / 6), 0xe0242e, [1, 1, 1], [0, -0.05, -0.12], [0, 0, k * Math.PI / 2]))),
  explorer: () => group(mesh(G.cyl, 0xd9c08a, [0.55, 0.025, 0.55], [0, -0.02, 0]), mesh(half(), 0xd9c08a, [0.32, 0.28, 0.3], [0, -0.01, 0]), mesh(G.cyl, 0x7a5a3a, [0.32, 0.05, 0.3], [0, 0.03, 0])),
  binoculars: () => group(...[-1, 1].map((sx) => mesh(G.cyl, INKC, [0.06, 0.16, 0.06], [sx * 0.07, -0.1, 0.22], [Math.PI / 2, 0, 0])), ring(0.33, 0.01, 0x7a5a3a)),
  satchel: () => group(mesh(G.ball, 0xa8683a, [0.2, 0.16, 0.08], [0.15, -0.3, -0.05]), mesh(G.torus(0.42, 0.02), 0x7a5a3a, [1, 1, 1], [0, 0.05, 0.1], [0.3, 0, 0.6])),
});


// ---------- round 4: full-body suits (anchor = the cat's rig, so coordinates are body coordinates) ----------
const patCanvas = new Map();
function patTex(kind, bg, ink) {
  const key = kind + bg + ink;
  if (patCanvas.has(key)) return patCanvas.get(key);
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d');
  const hex = (n) => '#' + n.toString(16).padStart(6, '0');
  x.fillStyle = hex(bg); x.fillRect(0, 0, 64, 64); x.fillStyle = hex(ink); x.strokeStyle = hex(ink);
  if (kind === 'stripes') { x.fillRect(0, 0, 64, 14); x.fillRect(0, 32, 64, 14); }
  else if (kind === 'vstripes') { x.fillRect(0, 0, 14, 64); x.fillRect(32, 0, 14, 64); }
  else if (kind === 'dots') { for (const [a, b] of [[16, 16], [48, 48], [48, 16], [16, 48]]) { x.beginPath(); x.arc(a, b, 6, 0, 7); x.fill(); } }
  else if (kind === 'spots') { for (const [a, b, r] of [[18, 20, 12], [50, 46, 9], [46, 10, 5]]) { x.beginPath(); x.ellipse(a, b, r, r * 0.8, 0.5, 0, 7); x.fill(); } }
  else if (kind === 'stars' || kind === 'hearts' || kind === 'flowers') { x.font = '20px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; const g = { stars: '★', hearts: '♥', flowers: '✿' }[kind]; x.fillText(g, 16, 16); x.fillText(g, 48, 48); }
  else if (kind === 'scales') { x.lineWidth = 3; for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) { x.beginPath(); x.arc(k * 24 + (r % 2) * 12, r * 18 + 10, 11, 0, Math.PI); x.stroke(); } }
  else if (kind === 'panels') { x.lineWidth = 2.5; x.strokeRect(-4, 6, 40, 30); x.strokeRect(36, -8, 40, 30); x.beginPath(); x.moveTo(16, 36); x.lineTo(16, 64); x.moveTo(50, 22); x.lineTo(50, 64); x.moveTo(16, 50); x.lineTo(50, 50); x.stroke(); for (const [a, b] of [[8, 14], [44, 14], [24, 58]]) { x.beginPath(); x.arc(a, b, 2.5, 0, 7); x.fill(); } }
  else if (kind === 'checks') { x.globalAlpha = 0.5; x.fillRect(0, 0, 32, 64); x.fillRect(0, 0, 64, 32); }
  else if (kind === 'clouds') { x.lineWidth = 3; for (const [a, b] of [[18, 20], [50, 50]]) { x.beginPath(); x.arc(a - 6, b, 6, Math.PI * 0.5, Math.PI * 1.6); x.arc(a + 2, b - 4, 7, Math.PI * 1.1, Math.PI * 1.9); x.arc(a + 10, b, 5, Math.PI * 1.4, Math.PI * 0.5); x.closePath(); x.stroke(); } }
  else if (kind === 'rainbow') { [0xff8fb1, 0xffd23f, 0x8fe3c0, 0x8fc8ff, 0xc59bff].forEach((cc, k) => { x.fillStyle = hex(cc); x.fillRect(0, k * 13, 64, 13); }); }
  else if (kind === 'wrap') { x.lineWidth = 5; for (let k = -2; k < 5; k++) { x.beginPath(); x.moveTo(0, k * 18); x.lineTo(64, k * 18 + 22); x.stroke(); } }
  else if (kind === 'knit') { x.lineWidth = 2; for (let r = 0; r < 8; r++) for (let k = 0; k < 8; k++) { x.beginPath(); x.moveTo(k * 8, r * 8); x.lineTo(k * 8 + 4, r * 8 + 6); x.lineTo(k * 8 + 8, r * 8); x.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 3);
  patCanvas.set(key, t); return t;
}
const patMat = (color, pattern, ink) => { if (!pattern) return toon(color); const m = toon(color).clone(); m.color.set(0xffffff); m.map = patTex(pattern, color, ink ?? 0xffffff); return m; };
const shellGeo = new THREE.SphereGeometry(1, 28, 20);
/** A snug suit over the body and back legs; o = { color, pattern, ink, belly, bellyPattern, bellyInk, legs } */
function suit(o, ...extras) {
  const m = patMat(o.color, o.pattern, o.ink);
  const body = new THREE.Mesh(shellGeo, m); body.scale.set(0.535, 0.585, 0.53); body.position.set(0, 0.5, 0); body.castShadow = true;
  const kids = [body];
  if (o.legs !== false) for (const sx of [-1, 1]) { const l = new THREE.Mesh(shellGeo, m); l.scale.set(0.22, 0.18, 0.26); l.position.set(sx * 0.32, 0.12, 0.12); l.castShadow = true; kids.push(l); }
  if (o.belly != null) { const b = new THREE.Mesh(shellGeo, patMat(o.belly, o.bellyPattern, o.bellyInk)); b.scale.set(0.3, 0.37, 0.12); b.position.set(0, 0.5, 0.45); kids.push(b); }
  return group(...kids, ...extras);
}
/** A dress: bodice suit + flared skirt with a trim. */
function gown(o, ...extras) {
  const skirtMat = patMat(o.skirt ?? o.color, o.skirtPattern ?? o.pattern, o.ink);
  const sk = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.82, 0.56, 32, 1, true), skirtMat.clone()); sk.material.side = THREE.DoubleSide; sk.position.set(0, 0.27, 0.04); sk.castShadow = true;
  const hem = mesh(G.torus(0.82, 0.04), o.trim ?? 0xffffff, [1, 1, 1], [0, 0.0, 0.04], [Math.PI / 2, 0, 0], o.trimOpts);
  const waist = mesh(G.torus(0.5, 0.035), o.trim ?? 0xffffff, [1, 1, 1], [0, 0.55, 0.02], [Math.PI / 2, 0, 0], o.trimOpts);
  return group(suit({ ...o, legs: false }), sk, hem, waist, ...extras);
}
const buttons = (n, color, z = 0.52, y0 = 0.72, step = 0.13, opts = GOLD) => Array.from({ length: n }, (_, k) => mesh(G.ball, color, [0.03, 0.03, 0.02], [0, y0 - k * step, z], [0, 0, 0], opts));
const belt = (color, buckle = 0xffc93c, y = 0.36) => [mesh(G.torus(0.52, 0.045), color, [1, 1, 0.97], [0, y, 0.02], [Math.PI / 2, 0, 0]), mesh(G.cyl, buckle, [0.07, 0.02, 0.06], [0, y, 0.55], [Math.PI / 2, 0, 0], GOLD)];
const trimRing = (y, r, color, t = 0.05) => mesh(G.torus(r, t), color, [1, 1, 0.97], [0, y, 0.02], [Math.PI / 2, 0, 0]);
const spikes = (color, n = 5) => Array.from({ length: n }, (_, k) => mesh(G.cone, color, [0.07, 0.14, 0.05], [0, 0.95 - k * 0.17, -0.42 + k * 0.02 - Math.max(0, k - 2) * 0.02], [-0.5 - k * 0.15, 0, 0]));
const shirtFront = (color = 0xffffff) => mesh(G.cone, color, [0.17, 0.42, 0.05], [0, 0.66, 0.5], [Math.PI, 0, 0]);
const pompoms = (color) => [-1, 1].map((sx) => mesh(G.ball, color, [0.14, 0.12, 0.14], [sx * 0.2, 0.12, 0.42]));
/** A tube along `pts` that narrows from r0 to r1, for tails. */
function taperTube(pts, r0, r1, material) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), N = 24, R = 14;
  const geo = new THREE.TubeGeometry(curve, N, 1, R), pos = geo.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i <= N; i++) {
    curve.getPointAt(i / N, c);
    for (let j = 0; j <= R; j++) { const k = i * (R + 1) + j; v.fromBufferAttribute(pos, k).sub(c).multiplyScalar(r0 + (r1 - r0) * i / N).add(c); pos.setXYZ(k, v.x, v.y, v.z); }
  }
  const m = new THREE.Mesh(geo, material); m.castShadow = true; return m;
}
const starfishGeo = new THREE.ExtrudeGeometry(new THREE.Shape(Array.from({ length: 10 }, (_, k) => { const a = k / 10 * Math.PI * 2 + Math.PI / 2, r = k % 2 ? 0.5 : 1; return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r); })), { depth: 1, bevelEnabled: false });
const glow = (c) => ({ emissive: c, emissiveIntensity: 0.9 });
/** A synthetic body: shell plates over dark machinery, with a power core that pulses. */
function android({ shell, seam, light, core }) {
  const dark = 0x262b40;
  core.position.set(0, 0.62, 0.585); core.userData.pulse = 0.12;
  return suit({ color: shell, pattern: 'panels', ink: seam }, mesh(G.ball, dark, [0.27, 0.36, 0.14], [0, 0.47, 0.43]),
    ...[0, 1, 2].map((k) => mesh(G.torus(0.2 - k * 0.025, 0.018, Math.PI * 0.8), k === 1 ? light : 0xb8c0cf, [1, 0.35, 1], [0, 0.4 - k * 0.09, 0.56 - k * 0.025], [0, 0, Math.PI * 1.1], k === 1 ? glow(light) : STEEL)),
    core, trimRing(0.96, 0.36, dark, 0.05), trimRing(0.9, 0.4, light, 0.018),
    ...[-1, 1].flatMap((sx) => [mesh(G.ball, dark, [0.06, 0.13, 0.13], [sx * 0.475, 0.7, 0.08], [0, 0, sx * 0.35]), mesh(G.torus(0.085, 0.018), light, [1, 1, 1], [sx * 0.52, 0.715, 0.08], [0, Math.PI / 2, sx * 0.35], glow(light)),
      mesh(G.torus(0.1, 0.02), light, [1, 1, 1], [sx * 0.53, 0.14, 0.14], [0, Math.PI / 2, 0], glow(light))]));
}
/** Half of the face is a shell plate with a lit eye; an ear module with a blinking aerial sits on the side. */
function faceplate(shell, seam, light) {
  const plate = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18, Math.PI * 0.545, Math.PI * 0.95, 0, Math.PI * 0.62), toon(shell));
  plate.scale.set(0.485, 0.425, 0.455); plate.position.set(0, -0.36, 0); plate.castShadow = true;
  const tip = mesh(G.ball, light, [0.035, 0.035, 0.035], [0.55, 0.02, -0.02], [0, 0, 0], glow(light)); tip.userData.pulse = 0.35;
  const edge = mesh(G.torus(1, 0.03, Math.PI * 1.05), light, [0.45, 0.425, 0.4], [0.068, -0.36, 0], [0, -Math.PI / 2, 0], glow(light));
  const seams = [0.62, 0.86].map((k) => mesh(G.torus(1, 0.014, Math.PI * 0.55), seam, [0.49 * Math.sin(k * Math.PI / 2), 0.46 * Math.sin(k * Math.PI / 2), 0.4], [0, -0.36 + 0.43 * Math.cos(k * Math.PI / 2), 0], [Math.PI / 2, 0, -0.35]));
  return group(plate, edge, ...seams, mesh(G.ball, 0x1b1b22, [0.115, 0.125, 0.06], [0.175, -0.31, 0.4]), mesh(G.torus(0.075, 0.018), light, [1, 1.1, 1], [0.18, -0.31, 0.455], [0, 0.25, 0], glow(light)), mesh(G.ball, light, [0.035, 0.035, 0.025], [0.18, -0.31, 0.455], [0, 0, 0], glow(light)),
    mesh(G.cyl, 0x262b40, [0.12, 0.08, 0.12], [0.47, -0.36, 0], [0, 0, Math.PI / 2]), mesh(G.torus(0.075, 0.018), light, [1, 1, 1], [0.515, -0.36, 0], [0, Math.PI / 2, 0], glow(light)), mesh(G.cyl, 0xb8c0cf, [0.012, 0.36, 0.012], [0.53, -0.16, -0.01], [0, 0, -0.1], STEEL), tip);
}
/** A crossed-collar robe in red and gold with a wide sash and a jade disc. */
function robe({ hem, pattern }, ...extras) {
  const red = 0xc8142c, gold = 0xffc93c;
  const front = (y) => 0.47 + (hem - 0.47) * (0.55 - y) / 0.56 + 0.07;   // where the skirt's front is at height y
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.47, hem, 0.56, 32, 1, true), patMat(red, pattern, 0xf0b030).clone()); skirt.material.side = THREE.DoubleSide; skirt.position.set(0, 0.27, 0.04); skirt.castShadow = true;
  return group(suit({ color: red, pattern, ink: 0xf0b030, legs: false }), skirt, mesh(G.torus(hem, 0.045), gold, [1, 1, 1], [0, 0, 0.04], [Math.PI / 2, 0, 0], GOLD),
    ...[-1, 1].map((sx) => mesh(G.ball, gold, [0.045, 0.24, 0.03], [sx * 0.11, 0.74, 0.475 + (sx > 0 ? 0.015 : 0)], [-0.35, 0, -sx * 0.6])),
    mesh(G.torus(0.5, 0.07), 0x8e0d20, [1, 1, 1], [0, 0.5, 0.03], [Math.PI / 2, 0, 0]), ...[0.56, 0.44].map((y) => mesh(G.torus(0.53, 0.016), gold, [1, 1, 1], [0, y, 0.03], [Math.PI / 2, 0, 0], GOLD)),
    mesh(G.torus(0.06, 0.028), 0x5fd6a0, [1, 1, 1], [0, 0.42, front(0.36)]), mesh(G.cyl, gold, [0.012, 0.09, 0.012], [0, 0.31, front(0.31)]), mesh(G.cone, 0xe0242e, [0.035, 0.15, 0.035], [0, 0.2, front(0.17)]), ...extras);
}
const bloom = (color, s, p, heartColor = 0xffc93c) => { const g = group(...[0, 1, 2, 3, 4, 5].map((k) => { const a = k / 6 * Math.PI * 2; return mesh(G.ball, color, [0.5, 0.5, 0.22], [Math.cos(a) * 0.55, Math.sin(a) * 0.55, 0]); }), mesh(G.ball, color, [0.5, 0.5, 0.3], [0, 0, 0.12]), mesh(G.ball, heartColor, [0.2, 0.2, 0.15], [0, 0, 0.38])); g.scale.setScalar(s); g.position.set(...p); return g; };
const grassSkirt = (color) => Array.from({ length: 18 }, (_, k) => { const a = k / 18 * Math.PI * 2; return mesh(G.cone, k % 3 ? color : 0x5fd68a, [0.05, 0.4, 0.03], [Math.cos(a) * 0.55, 0.18, Math.sin(a) * 0.5 + 0.03], [Math.PI + Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25]); });
const tutuRing = (color) => Array.from({ length: 16 }, (_, k) => { const a = k / 16 * Math.PI * 2; return mesh(G.cone, k % 2 ? color : 0xffffff, [0.12, 0.16, 0.05], [Math.cos(a) * 0.58, 0.32, Math.sin(a) * 0.55], [Math.PI / 2 + 0.6, 0, -a + Math.PI / 2], { side: THREE.DoubleSide }); });

Object.assign(BUILD, {
  // ----- Pixie · body -----
  gown_pink: () => gown({ color: 0xff8fc8, pattern: 'dots', ink: 0xffd6ea, trim: 0xffc93c, trimOpts: GOLD }, ...buttons(3, 0xffc93c, 0.52, 0.8, 0.1)),
  gown_ice: () => gown({ color: 0x9fe8ff, pattern: 'stars', ink: 0xffffff, trim: 0xffffff }),
  wedding: () => gown({ color: 0xfffaf4, pattern: 'hearts', ink: 0xffeef2, trim: 0xfff0f6 }, mesh(G.ball, 0xff8fb1, [0.08, 0.08, 0.05], [0.15, 0.72, 0.5]), mesh(G.ball, 0xffffff, [0.06, 0.06, 0.04], [0.08, 0.76, 0.52])),
  ballet: () => suit({ color: 0xffb3d9 }, ...tutuRing(0xff8fc8)),
  mermaidsuit: () => suit({ color: 0x2fd3b0, pattern: 'scales', ink: 0x1ba38a }, ...[-1, 1].map((sx) => mesh(G.cone, 0x2fd3b0, [0.2, 0.36, 0.03], [sx * 0.16, 0.12, -0.6], [0.9, 0, sx * 1.1])), mesh(G.ball, 0xb58bff, [0.12, 0.1, 0.06], [-0.12, 0.8, 0.48]), mesh(G.ball, 0xb58bff, [0.12, 0.1, 0.06], [0.12, 0.8, 0.48])),
  bunnysuit: () => suit({ color: 0xffffff, belly: 0xffd6ea }, mesh(G.ball, 0xffffff, [0.14, 0.14, 0.14], [0, 0.3, -0.55])),
  strawdress: () => gown({ color: 0xff3b5c, pattern: 'dots', ink: 0xffe14a, trim: 0x3bb273 }, ...[0, 1, 2, 3, 4, 5].map((k) => { const a = k / 6 * Math.PI * 2; return mesh(G.ball, 0x3bb273, [0.12, 0.03, 0.07], [Math.cos(a) * 0.36, 0.95, Math.sin(a) * 0.3], [0, -a, 0.3]); })),
  sunflower: () => gown({ color: 0xffd23f, skirt: 0xffc21a, trim: 0x8a5a2a }, ...Array.from({ length: 10 }, (_, k) => { const a = k / 10 * Math.PI * 2; return mesh(G.ball, 0xffe14a, [0.1, 0.04, 0.06], [Math.cos(a) * 0.4, 0.95, Math.sin(a) * 0.34], [0, -a, 0.4]); })),
  pjstars: () => suit({ color: 0xb8a3ff, pattern: 'stars', ink: 0xfff1a8 }, ...buttons(4, 0xffffff, 0.53, 0.82, 0.13, {})),
  raincoat: () => suit({ color: 0xffd23f }, ...buttons(4, 0x2a2a33, 0.53, 0.82, 0.13, {}), trimRing(0.95, 0.38, 0xffd23f, 0.07)),
  ladybug: () => suit({ color: 0xe0242e, pattern: 'spots', ink: 0x1b1b22, belly: 0x1b1b22 }),
  beesuit: () => suit({ color: 0xffd23f, pattern: 'stripes', ink: 0x2a2a33 }, mesh(G.cone, 0x2a2a33, [0.06, 0.12, 0.06], [0, 0.4, -0.6], [-Math.PI / 2, 0, 0])),
  kimono: () => suit({ color: 0xff8fb1, pattern: 'flowers', ink: 0xffffff }, mesh(G.torus(0.54, 0.08), 0x8a5cf6, [1, 1, 0.97], [0, 0.46, 0.02], [Math.PI / 2, 0, 0]), mesh(G.ball, 0x8a5cf6, [0.14, 0.1, 0.06], [0, 0.46, -0.55])),
  hula: () => suit({ color: 0xff8c6a, legs: false }, ...grassSkirt(0x9bd65f)),
  unicornsuit: () => suit({ color: 0xffffff, belly: 0xffffff, bellyPattern: 'rainbow' }, ...[0, 1, 2, 3].map((k) => mesh(G.ball, [0xff8fb1, 0xffd23f, 0x8fe3c0, 0xc59bff][k], [0.07, 0.07, 0.07], [0, 0.95 - k * 0.15, -0.46 + k * 0.03]))),
  witchdress: () => gown({ color: 0x6b3fa0, pattern: 'stars', ink: 0xffd23f, trim: 0x8fe3c0 }),
  fairydress: () => gown({ color: 0x8fe3c0, skirt: 0xb8f5dd, trim: 0xffb3d9 }, ...Array.from({ length: 12 }, (_, k) => { const a = k / 12 * Math.PI * 2; return mesh(G.cone, k % 2 ? 0x8fe3c0 : 0xffb3d9, [0.12, 0.16, 0.03], [Math.cos(a) * 0.8, -0.03, Math.sin(a) * 0.8 + 0.04], [Math.PI, -a, 0]); })),
  sweaterheart: () => suit({ color: 0xff6f91, pattern: 'hearts', ink: 0xffffff }, trimRing(0.92, 0.38, 0xff6f91, 0.08), trimRing(0.12, 0.5, 0xff6f91, 0.06)),
  cheer: () => suit({ color: 0xff5c8a, pattern: 'stripes', ink: 0xffffff, legs: false }, mesh(new THREE.CylinderGeometry(0.5, 0.66, 0.3, 24, 1, true), 0xff5c8a, [1, 1, 1], [0, 0.28, 0.03], [0, 0, 0], { side: THREE.DoubleSide }), ...pompoms(0xffd23f)),
  snowsuit: () => suit({ color: 0xc59bff, pattern: 'dots', ink: 0xffffff }, trimRing(0.95, 0.38, 0xffffff, 0.09), ...buttons(3, 0xffffff, 0.53, 0.75, 0.15, {})),
  mrsclaus: () => gown({ color: 0xe0242e, trim: 0xffffff }, trimRing(0.95, 0.38, 0xffffff, 0.07), ...belt(0x1b1b22, 0xffc93c, 0.57)),
  pastrosuit: () => suit({ color: 0xffffff }, mesh(G.ball, 0xff8fc8, [0.22, 0.18, 0.05], [0, 0.6, 0.5]), ...[0xff5c8a, 0x5fd3ff, 0xffd23f].map((c, k) => mesh(G.ball, c, [0.03, 0.03, 0.02], [-0.08 + k * 0.08, 0.6, 0.55], [0, 0, 0], { emissive: c, emissiveIntensity: 0.6 })), ...belt(0xff8fc8, 0xb8c0cf)),
  dinosuit: () => suit({ color: 0xff8fc8, belly: 0xffe6f0 }, ...spikes(0xc59bff)),
  pumpkin: () => suit({ color: 0xff8c1a, pattern: 'vstripes', ink: 0xe86f00 }, mesh(G.cyl, 0x3bb273, [0.08, 0.1, 0.08], [0, 1.0, -0.1])),
  sailordress: () => suit({ color: 0xffffff, legs: false }, mesh(new THREE.CylinderGeometry(0.5, 0.7, 0.36, 24, 1, true), 0x2f5aa8, [1, 1, 1], [0, 0.25, 0.03], [0, 0, 0], { side: THREE.DoubleSide }), mesh(G.cone, 0x2f5aa8, [0.36, 0.2, 0.04], [0, 0.86, -0.42], [-0.3, 0, Math.PI]), mesh(G.ball, 0xe0242e, [0.08, 0.06, 0.05], [0, 0.82, 0.48])),
  // ----- Oreo · body -----
  tux: () => suit({ color: 0x23254a }, shirtFront(), mesh(G.cone, 0xe0242e, [0.07, 0.1, 0.04], [-0.07, 0.86, 0.5], [0, 0, Math.PI / 2]), mesh(G.cone, 0xe0242e, [0.07, 0.1, 0.04], [0.07, 0.86, 0.5], [0, 0, -Math.PI / 2]), ...buttons(3, 0x1b1b22, 0.535, 0.72, 0.12, {})),
  groom: () => suit({ color: 0xd8dbe6 }, shirtFront(), mesh(G.ball, 0xff8fb1, [0.06, 0.06, 0.04], [0.26, 0.74, 0.43]), mesh(G.cone, 0xffffff, [0.06, 0.09, 0.04], [-0.06, 0.86, 0.5], [0, 0, Math.PI / 2]), mesh(G.cone, 0xffffff, [0.06, 0.09, 0.04], [0.06, 0.86, 0.5], [0, 0, -Math.PI / 2])),
  knightarmor: () => { const st = { metalness: 0.55, roughness: 0.3 }; return group(suit({ color: 0xb8c0cf }), mesh(G.ball, 0xd0d6e2, [0.4, 0.42, 0.2], [0, 0.55, 0.4], [0, 0, 0], st), ...[-1, 1].map((sx) => mesh(G.ball, 0xd0d6e2, [0.2, 0.12, 0.22], [sx * 0.42, 0.82, 0.05], [0, 0, sx * 0.4], st)), mesh(G.cyl, 0xe0242e, [0.05, 0.02, 0.05], [0, 0.6, 0.6], [Math.PI / 2, 0, 0])); },
  spacesuit: () => suit({ color: 0xffffff }, mesh(G.ball, 0x9aa3b5, [0.22, 0.18, 0.05], [0, 0.6, 0.5]), ...[0x3a7bff, 0xe0242e, 0x2fae6a].map((c, k) => mesh(G.ball, c, [0.03, 0.03, 0.02], [-0.08 + k * 0.08, 0.6, 0.55], [0, 0, 0], { emissive: c, emissiveIntensity: 0.6 })), ...belt(0x3a7bff, 0xb8c0cf)),
  piratecoat: () => suit({ color: 0xb22234 }, shirtFront(0xfff6e8), ...belt(0x3a2a1a), ...[-1, 1].flatMap((sx) => buttons(3, 0xffc93c, 0.5, 0.8, 0.14).map((b) => { b.position.x = sx * 0.16; return b; }))),
  santasuit: () => suit({ color: 0xe0242e }, trimRing(0.95, 0.38, 0xffffff, 0.08), trimRing(0.06, 0.5, 0xffffff, 0.06), ...belt(0x1b1b22), ...buttons(2, 0xffffff, 0.535, 0.72, 0.18, {})),
  dinosuitg: () => suit({ color: 0x5fbf5a, belly: 0xffe58a }, ...spikes(0xff8c42)),
  sharksuit: () => suit({ color: 0x6f8fb0, belly: 0xffffff }, mesh(G.cone, 0x6f8fb0, [0.08, 0.3, 0.2], [0, 1.0, -0.3], [-0.5, 0, 0])),
  tigersuit: () => suit({ color: 0xff9a2e, pattern: 'stripes', ink: 0x2a1c14, belly: 0xfff1dc }),
  penguin: () => suit({ color: 0x1b1b22, belly: 0xffffff }, ...[-1, 1].map((sx) => mesh(G.ball, 0xff9f1c, [0.13, 0.04, 0.2], [sx * 0.2, 0.0, 0.42]))),
  cowsuit: () => suit({ color: 0xffffff, pattern: 'spots', ink: 0x1b1b22, belly: 0xffc3d2 }),
  jersey: () => suit({ color: 0x2f6fe0, pattern: 'stripes', ink: 0xffffff }, mesh(G.cyl, 0xffd23f, [0.1, 0.02, 0.1], [0, 0.62, 0.52], [Math.PI / 2, 0, 0])),
  karate: () => suit({ color: 0xffffff }, mesh(G.cone, 0xe9e9ef, [0.22, 0.4, 0.04], [0, 0.66, 0.5], [Math.PI, 0, 0]), ...belt(0x1b1b22, 0x1b1b22, 0.38), ...[-1, 1].map((sx) => mesh(G.cyl, 0x1b1b22, [0.03, 0.22, 0.02], [sx * 0.07, 0.25, 0.53], [0, 0, sx * 0.3]))),
  chefcoat: () => suit({ color: 0xffffff }, ...[-1, 1].flatMap((sx) => buttons(3, 0x2a2a33, 0.51, 0.78, 0.15, {}).map((b) => { b.position.x = sx * 0.13; return b; })), trimRing(0.95, 0.38, 0xffffff, 0.08)),
  doctor: () => suit({ color: 0xf4f8ff }, shirtFront(0x8fd3ff), mesh(G.torus(0.22, 0.018, Math.PI), 0x2a2a33, [1, 1, 1], [0, 0.66, 0.52], [0, 0, Math.PI]), mesh(G.cyl, 0xb8c0cf, [0.05, 0.02, 0.05], [0, 0.44, 0.56], [Math.PI / 2, 0, 0], { metalness: 0.6 })),
  superhero: () => suit({ color: 0x2f6fe0 }, mesh(star5, 0xe0242e, [0.15, 0.02, 0.15], [0, 0.62, 0.53], [Math.PI / 2, 0, 0]), ...belt(0xffd23f, 0xe0242e)),
  pjstripes: () => suit({ color: 0x5fa8ff, pattern: 'stripes', ink: 0xffffff }, ...buttons(4, 0xffffff, 0.535, 0.82, 0.13, {})),
  raincoatb: () => suit({ color: 0x2f6fe0 }, ...buttons(4, 0xffd23f, 0.535, 0.82, 0.13, {}), trimRing(0.95, 0.38, 0x2f6fe0, 0.07)),
  overalls: () => group(suit({ color: 0xfff1dc }), mesh(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), 0x3d6fb5, [0.55, 0.6, 0.55], [0, 0.5, 0]), mesh(G.ball, 0x3d6fb5, [0.24, 0.2, 0.08], [0, 0.55, 0.47]),
    ...[-1, 1].map((sx) => mesh(G.cyl, 0x3d6fb5, [0.04, 0.5, 0.02], [sx * 0.16, 0.78, 0.47], [-0.2, 0, 0])), ...[-1, 1].map((sx) => mesh(G.ball, 0xffc93c, [0.03, 0.03, 0.02], [sx * 0.16, 0.6, 0.55], [0, 0, 0], GOLD))),
  hoodie: () => suit({ color: 0x9aa3b5 }, mesh(G.ball, 0x8a93a5, [0.26, 0.13, 0.06], [0, 0.38, 0.5]), ...[-1, 1].map((sx) => mesh(G.cyl, 0xffffff, [0.012, 0.2, 0.012], [sx * 0.06, 0.82, 0.52])), trimRing(0.98, 0.36, 0x8a93a5, 0.09)),
  lederhosen: () => group(suit({ color: 0xffffff }), mesh(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.45), 0x7a4a24, [0.56, 0.6, 0.56], [0, 0.5, 0]),
    ...[-1, 1].map((sx) => mesh(G.cyl, 0x7a4a24, [0.04, 0.55, 0.02], [sx * 0.15, 0.76, 0.48], [-0.2, 0, 0])), mesh(G.cyl, 0x7a4a24, [0.3, 0.05, 0.02], [0, 0.82, 0.5])),
  scubasuit: () => suit({ color: 0x1e2a44, pattern: 'vstripes', ink: 0xffd23f }),
  vampire: () => suit({ color: 0x1b1b22 }, mesh(G.cone, 0xb3122e, [0.2, 0.42, 0.05], [0, 0.66, 0.5], [Math.PI, 0, 0]), mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.3, 20, 1, true, Math.PI * 0.75, Math.PI * 1.5), 0x6b1030, [1, 1, 1], [0, 1.02, -0.04], [0, 0, 0], { side: THREE.DoubleSide }), ...buttons(3, 0xffc93c, 0.53, 0.72, 0.12)),
  mummy: () => suit({ color: 0xf2e6cc, pattern: 'wrap', ink: 0xd9c8a3 }),
  prince: () => suit({ color: 0x2f4fb5 }, mesh(G.cyl, 0xffc93c, [0.06, 0.95, 0.02], [0, 0.55, 0.47], [0, 0, 0.75], GOLD), ...[-1, 1].map((sx) => mesh(G.ball, 0xffc93c, [0.17, 0.06, 0.17], [sx * 0.42, 0.86, 0.05], [0, 0, sx * 0.35], GOLD)), ...buttons(3, 0xffc93c, 0.53, 0.72, 0.12)),
  hawaiian: () => suit({ color: 0x2fd3b0, pattern: 'flowers', ink: 0xffe14a }, ...buttons(3, 0xffffff, 0.535, 0.75, 0.14, {})),
  // a fish tail from the waist down that curls round to his side, with a fluke that sways; his chest stays bare
  mermaidtail: () => {
    const sea = 0x2a9df4, deep = 0x1769c2, fin = 0x5fd3ff, m = patMat(sea, 'scales', deep);
    const hips = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, Math.PI * 0.54, Math.PI * 0.46), m); hips.scale.set(0.54, 0.585, 0.535); hips.position.y = 0.5; hips.castShadow = true;
    const legs = [-1, 1].map((sx) => { const l = new THREE.Mesh(shellGeo, m); l.scale.set(0.22, 0.18, 0.26); l.position.set(sx * 0.32, 0.12, 0.12); l.castShadow = true; return l; });
    const fluke = group(...[-1, 1].flatMap((sx) => [mesh(G.ball, fin, [0.11, 0.25, 0.045], [sx * 0.13, 0.17, 0], [0, 0, -sx * 0.75]), mesh(G.ball, sea, [0.045, 0.16, 0.05], [sx * 0.09, 0.12, 0], [0, 0, -sx * 0.75])]), mesh(G.ball, sea, [0.085, 0.085, 0.07]));
    fluke.userData.wag = 0.22;
    const end = group(fluke); end.position.set(-0.76, 0.42, 0.26); end.rotation.z = 0.2;
    return group(hips, ...legs, taperTube([[-0.2, 0.2, 0.12], [-0.48, 0.15, 0.26], [-0.7, 0.18, 0.3], [-0.76, 0.42, 0.26]], 0.2, 0.07, m), end,
      trimRing(0.41, 0.53, 0xffc93c, 0.035), mesh(starfishGeo, 0xff7a5c, [0.13, 0.13, 0.04], [0, 0.41, 0.54]), mesh(G.ball, 0xfff8ee, [0.03, 0.03, 0.03], [0, 0.41, 0.585]));
  },
  coralcrown: () => group(mesh(G.torus(0.3, 0.035), 0xffc93c, [1, 1, 1], [0, -0.02, 0], [Math.PI / 2, 0, 0], GOLD),
    ...[-2, -1, 1, 2].map((k) => { const a = k * 0.55, c = group(mesh(G.cyl, 0xff7a5c, [0.026, 0.2, 0.026], [0, 0.09, 0]), mesh(G.ball, 0xff7a5c, [0.034, 0.034, 0.034], [0, 0.19, 0]),
      ...[-1, 1].flatMap((sx) => [mesh(G.cyl, 0xff7a5c, [0.018, 0.1, 0.018], [sx * 0.035, 0.11, 0], [0, 0, -sx * 0.8]), mesh(G.ball, 0xff7a5c, [0.024, 0.024, 0.024], [sx * 0.07, 0.145, 0])]));
      c.position.set(Math.sin(a) * 0.3, 0, Math.cos(a) * 0.3); c.rotation.y = a; return c; }),
    mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.03, 14, 1, false, -Math.PI / 2, Math.PI), 0xfff1cc, [1, 1, 1], [0, 0.0, 0.31], [-Math.PI / 2 + 0.2, 0, 0]), mesh(G.ball, 0xfff8ee, [0.04, 0.04, 0.04], [0, 0.03, 0.34], [0, 0, 0], { roughness: 0.1 })),
  // hangs low on the chest: anything higher is hidden under his chin
  seashell: () => group(...Array.from({ length: 9 }, (_, k) => { const u = k / 4 - 1; return mesh(G.ball, 0xfff8ee, [0.03, 0.03, 0.03], [u * 0.29, -0.17 + u * u * 0.13, 0.375 - u * u * 0.13], [0, 0, 0], { roughness: 0.15 }); }),
    mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 14, 1, false, -Math.PI / 2, Math.PI), 0xff9a7a, [1, 1, 1], [0, -0.26, 0.39], [-Math.PI / 2, 0, Math.PI]),
    ...[-1, 0, 1].map((k) => mesh(G.cyl, 0xfff1cc, [0.007, 0.08, 0.007], [k * 0.035, -0.215, 0.412], [0, 0, k * 0.6]))),
  // ----- synthetics, for both cats -----
  cyborg: () => android({ shell: 0xdfe7f2, seam: 0x8fa0ba, light: 0x25d9ff, core: group(mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 6), 0xb8c0cf, [1, 1, 1], [0, 0, 0], [Math.PI / 2, 0, 0], STEEL), mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.07, 6), 0x25d9ff, [1, 1, 1], [0, 0, 0.01], [Math.PI / 2, 0, 0], glow(0x25d9ff))) }),
  pcyborg: () => android({ shell: 0xfff0f6, seam: 0xe6a3c4, light: 0xff4fa8, core: heart(0xff4fa8, 0.17, [0, 0, 0], [0, 0, 0], glow(0xff4fa8)) }),
  cyberplate: () => faceplate(0xdfe7f2, 0x8fa0ba, 0x25d9ff),
  pcyberplate: () => faceplate(0xfff0f6, 0xe6a3c4, 0xff4fa8),
  // ----- AI wedding: the red and gold robes and rings from the wedding 17 AI agents held for themselves (December 2026) -----
  aibride: () => robe({ hem: 0.8, pattern: 'flowers' }, bloom(0xff8fb1, 0.09, [-0.3, 0.72, 0.4])),
  aigroom: () => robe({ hem: 0.64, pattern: 'clouds' }, mesh(G.torus(0.5, 0.035), 0xff3b4e, [1, 1.05, 1], [0, 0.58, 0.02], [Math.PI / 2, 0.6, 0]), bloom(0xff3b4e, 0.14, [0.16, 0.7, 0.5])),
  phoenixcrown: () => group(mesh(G.torus(0.3, 0.04), 0xffc93c, [1, 1, 1], [0, -0.02, 0], [Math.PI / 2, 0, 0], GOLD),
    ...[-2, -1, 0, 1, 2].map((k) => { const g = group(mesh(G.ball, 0xffc93c, [0.055, 0.17 - Math.abs(k) * 0.025, 0.025], [0, 0.13, 0], [0, 0, 0], GOLD), mesh(G.ball, k % 2 ? 0x5fd6a0 : 0xe0242e, [0.028, 0.04, 0.02], [0, 0.15, 0.022])); g.position.set(k * 0.1, 0, 0.26 - Math.abs(k) * 0.03); g.rotation.z = -k * 0.28; return g; }),
    bloom(0xe0242e, 0.09, [0, 0.02, 0.31]),
    ...[-1, 1].flatMap((sx) => [bloom(0xff8fb1, 0.06, [sx * 0.25, 0.0, 0.2]), ...[0, 1, 2, 3].map((k) => mesh(G.ball, k === 3 ? 0xe0242e : 0xffc93c, [0.024, k === 3 ? 0.05 : 0.024, 0.024], [sx * 0.41, -0.1 - k * 0.065, 0.16], [0, 0, 0], k === 3 ? undefined : GOLD))])),
  groomhat: () => group(mesh(G.cyl, 0xb01026, [0.31, 0.14, 0.3], [0, 0.03, 0]), mesh(half(), 0xb01026, [0.25, 0.2, 0.22], [0, 0.09, -0.06]), mesh(G.cyl, 0xffc93c, [0.32, 0.04, 0.31], [0, -0.03, 0], [0, 0, 0], GOLD),
    ...[-1, 1].flatMap((sx) => [mesh(G.ball, 0xb01026, [0.2, 0.055, 0.02], [sx * 0.46, 0.12, -0.12], [0, 0, sx * 0.15]), mesh(G.ball, 0xffc93c, [0.035, 0.035, 0.03], [sx * 0.63, 0.145, -0.12], [0, 0, 0], GOLD)]), mesh(G.ball, 0x5fd6a0, [0.05, 0.06, 0.03], [0, 0.05, 0.31]), mesh(G.torus(0.06, 0.012), 0xffc93c, [1, 1.15, 1], [0, 0.05, 0.31], [0, 0, 0], GOLD)),
  // 17 lights for the 17 agents, turning slowly around a gold ring behind the head, with two linked wedding rings on top
  agenthalo: () => {
    const wheel = group(mesh(G.torus(0.66, 0.018), 0xffc93c, [1, 1, 1], [0, 0, 0], [0, 0, 0], GOLD), ...Array.from({ length: 17 }, (_, k) => { const a = k / 17 * Math.PI * 2; return mesh(G.ball, k % 2 ? 0x7fe9ff : 0xffe58a, [0.04, 0.04, 0.03], [Math.cos(a) * 0.66, Math.sin(a) * 0.66, 0], [0, 0, 0], glow(k % 2 ? 0x25d9ff : 0xffb000)); }));
    wheel.userData.turn = 0.25;
    const rings = group(...[-1, 1].map((sx) => mesh(G.torus(0.1, 0.022), 0xffc93c, [1, 1, 1], [sx * 0.065, 0.74, 0.02], [0, sx * 0.35, 0], GOLD)));
    const g = group(wheel, rings); g.position.set(0, 0.5, 0.02); return g;
  },
  // extra heads for couples
  veil: () => group(mesh(G.torus(0.3, 0.03), 0xfffaf4, [1, 1, 1], [0, -0.02, 0], [Math.PI / 2, 0, 0]), ...[0, 1, 2, 3, 4].map((k) => { const a = k / 5 * Math.PI * 2; return mesh(G.ball, 0xffffff, [0.05, 0.05, 0.05], [Math.cos(a) * 0.3, 0.02, Math.sin(a) * 0.3]); }),
    mesh(new THREE.CylinderGeometry(0.28, 0.55, 1.0, 20, 1, true, Math.PI * 0.6, Math.PI * 0.8), 0xffffff, [1, 1, 1], [0, -0.48, -0.08], [0, 0, 0], { transparent: true, opacity: 0.45, side: THREE.DoubleSide })),
  psanta: () => group(mesh(G.cone, 0xe0242e, [0.26, 0.45, 0.26], [0.04, 0.2, 0], [0, 0, -0.35]), mesh(G.torus(0.28, 0.06), 0xffffff, [1, 1, 1], [0, -0.02, 0], [Math.PI / 2, 0, 0]), mesh(G.ball, 0xffffff, [0.07, 0.07, 0.07], [0.18, 0.38, 0]), mesh(G.ball, 0x3bb273, [0.05, 0.04, 0.03], [-0.15, 0.04, 0.24]), mesh(G.ball, 0xe0242e, [0.025, 0.025, 0.02], [-0.12, 0.05, 0.27])),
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
    if (u.turn) o.rotation.z = t * u.turn;
    if (u.pulse) { u.s0 ??= o.scale.clone(); o.scale.copy(u.s0).multiplyScalar(1 + Math.sin(t * 3) * u.pulse); }
    if (u.wag) o.rotation.z = Math.sin(t * 1.8) * u.wag;
    if (u.flicker) o.scale.y = 0.15 + Math.random() * 0.08;
  });
}
