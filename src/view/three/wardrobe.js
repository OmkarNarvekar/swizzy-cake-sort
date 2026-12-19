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

const BUILD = {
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

/** Dress a cat: outfit = { head, face, neck } of item ids (or null). */
export function dressCat(cat, outfit = {}) {
  const slot = cat.userData.slot;
  if (!slot) return;
  for (const k of ['head', 'face', 'neck']) {
    slot[k].clear();
    const id = outfit[k];
    if (id && BUILD[id]) slot[k].add(BUILD[id]());
  }
}

/** Little per-frame touches (spinning propeller, bobbing halo). */
export function animateOutfit(cat, t) {
  const slot = cat.userData.slot;
  if (!slot) return;
  slot.head.traverse((o) => {
    if (o.userData.spin) o.rotation.y = t * o.userData.spin;
    if (o.userData.bob) o.position.y = 0.3 + Math.sin(t * 3) * 0.03;
  });
}
