// The secret under the title cake: its stand is the lid of a trapdoor.
// Knock on the stand three times and it tips back, light spills out, and the camera drops in.
import * as THREE from 'three';
import { tween, ease } from '../../core/tween.js';
import { sfx } from '../../core/audio.js';

const KNOCKS = 3, FORGET = 1.8;     // knocks needed, and the seconds before the lid settles again
const R = 1.24, HINGE_Z = -1.3;     // hole radius, and the back edge of the stand it swings on
const PEEK = [0, 0.05, 0.12], OPEN = 1.75; // how far the lid lifts per knock, and when open (radians)

/** A painted shaft: wooden walls, a ladder, and neon glow from the room below. */
function shaftTexture() {
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S;
  const x = c.getContext('2d'), m = S / 2;
  const disc = (cy, r, fill) => { x.fillStyle = fill; x.beginPath(); x.arc(m, cy, r, 0, Math.PI * 2); x.fill(); };
  // rings step down and shrink, so the flat disc reads as a deep well
  ['#7a4526', '#653720', '#50294a', '#4a2260', '#6a2475', '#a02a83'].forEach((col, i) => disc(m + i * 12, m - i * 24, col));
  const g = x.createRadialGradient(m, m + 66, 8, m, m + 66, 126);
  g.addColorStop(0, '#fff3b8'); g.addColorStop(0.45, '#ff7ab8'); g.addColorStop(1, 'rgba(255,61,139,0)');
  disc(m + 66, 126, g);
  x.strokeStyle = '#d99a62'; x.lineCap = 'round';
  x.lineWidth = 13; x.beginPath(); x.moveTo(m - 62, 22); x.lineTo(m - 26, m + 40); x.moveTo(m + 62, 22); x.lineTo(m + 26, m + 40); x.stroke();
  for (let i = 0; i < 6; i++) { const k = i / 5.4, w = 60 - 34 * k; x.lineWidth = 11 - 5 * k; x.beginPath(); x.moveTo(m - w, 48 + 232 * k); x.lineTo(m + w, 48 + 232 * k); x.stroke(); }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Bright at the bottom, gone at the top. */
function beamTexture() {
  const c = document.createElement('canvas'); c.width = 4; c.height = 64;
  const x = c.getContext('2d'), g = x.createLinearGradient(0, 64, 0, 0);
  g.addColorStop(0, '#ffb8d8'); g.addColorStop(0.35, '#a03c70'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, 4, 64);
  return new THREE.CanvasTexture(c);
}

/**
 * view: the ThreeView. parts: () => the objects standing on the lid right now (the cake changes when it is blown up).
 * onOpening fires when the lid gives way, onDrop once the camera is inside.
 */
export function createTrapdoor(view, group, parts) {
  const lid = new THREE.Group(); lid.position.z = HINGE_Z;
  const hole = new THREE.Mesh(new THREE.CircleGeometry(R, 48), new THREE.MeshBasicMaterial({ map: shaftTexture(), fog: false }));
  hole.rotation.x = -Math.PI / 2; hole.position.y = 0.02; hole.visible = false;
  // light from below: a soft column that brightens as the lid lifts
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.55, R * 0.9, 3.4, 40, 1, true), new THREE.MeshBasicMaterial({ map: beamTexture(), transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }));
  beam.position.y = 1.72; beam.visible = false;
  group.add(lid, hole, beam);
  const wp = (x, y, z) => group.localToWorld(new THREE.Vector3(x, y, z));
  /** Dust and sparkles squeeze out all round the rim. */
  const leak = (n, power) => { for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, p = wp(Math.cos(a) * R, 0.12, Math.sin(a) * R); view.particles.spawn(p, { kind: 'crumb', count: n, speed: 1.4 * power, up: 1.1 * power, colors: [0xf3e2c4, 0xe6cfb3, 0xffffff] }); view.particles.spawn(p, { kind: 'sparkle', count: n, speed: 1.2 * power, up: 2.2 * power, emissive: true, colors: [0xffe066, 0xff8fb1, 0xffffff] }); } };

  let knocks = 0, turn = 0, busy = false;   // turn: bumping it cancels whatever is still animating
  const restore = () => { lid.rotation.x = 0; lid.position.y = 0; beam.visible = false; beam.material.opacity = 0; lid.updateMatrixWorld(true); for (const o of [...lid.children]) group.attach(o); hole.visible = false; };
  const tilt = (angle, dur, e) => { const mine = turn, a0 = lid.rotation.x; return tween({ dur, ease: e, onUpdate: (k) => { if (mine !== turn) return; lid.rotation.x = a0 + (angle - a0) * k; beam.visible = lid.children.length > 0; beam.material.opacity = Math.min(0.3, Math.max(0, -lid.rotation.x) * 1.6); } }); };

  const door = {
    onOpening: null, onDrop: null,
    get opening() { return busy; },
    /** Put everything back at once. */
    reset() { turn++; knocks = 0; busy = false; if (lid.children.length) restore(); },
    async knock() {
      if (busy) return;
      const mine = ++turn;
      if (!knocks++) { for (const o of parts()) lid.attach(o); hole.visible = true; }
      sfx.play('knock');
      if (knocks >= KNOCKS) return open(mine);
      leak(knocks, 0.6 + knocks * 0.35);
      await tilt(-PEEK[knocks], 0.28, ease.outBack);
      await tween({ dur: FORGET });
      if (mine !== turn) return;
      await tilt(0, 0.25, ease.inQuad);
      if (mine === turn) { sfx.play('land'); door.reset(); }
    },
  };

  async function open(mine) {
    busy = true;
    door.onOpening?.();
    sfx.play('creak'); leak(4, 1.7);
    // it rattles against the hinge, then gives
    if (!view.reduceMotion) for (let i = 0; i < 3; i++) await tilt(-(0.1 + (i % 2) * 0.13 + i * 0.05), 0.09, ease.outQuad);
    if (mine !== turn) return;
    sfx.play('boom'); leak(6, 2.4);
    await tilt(-OPEN, 0.9, ease.outBounce);
    if (mine !== turn) return;
    sfx.play('whee');
    if (!view.reduceMotion) {
      view.catReact('hop');
      const at = hole.getWorldPosition(new THREE.Vector3());
      const base = view.camBase.clone(), target = view.camTarget.clone();
      const inside = at.clone().add(base.clone().sub(target).normalize().multiplyScalar(0.9));
      await tween({ dur: 0.85, ease: ease.inQuad, onUpdate: (k) => { if (mine === turn) { view.camBase.lerpVectors(base, inside, k); view.camTarget.lerpVectors(target, at, k); } } });
    }
    if (mine === turn) door.onDrop?.();
  }
  return door;
}
