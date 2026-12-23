// Pooled particles: sprinkles, sparkles, confetti, crumbs.
import * as THREE from 'three';

const MAX = 260;

export function createParticles(scene) {
  const geos = {
    sprinkle: new THREE.CapsuleGeometry(0.025, 0.08, 2, 6),
    sparkle: new THREE.OctahedronGeometry(0.07),
    confetti: new THREE.PlaneGeometry(0.12, 0.07),
    crumb: new THREE.IcosahedronGeometry(0.06),
  };
  const pool = [];
  const live = [];
  for (let i = 0; i < MAX; i++) {
    const m = new THREE.Mesh(geos.sprinkle, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, side: THREE.DoubleSide }));
    m.visible = false;
    scene.add(m);
    pool.push(m);
  }

  function spawn(pos, { count = 16, colors = [0xff5d8f, 0x4cc9f0, 0xffd166, 0x06d6a0, 0x9b5de5], kind = 'sprinkle', speed = 3, up = 3, life = 0.9, gravity = 9, spread = 0.2, emissive = false, size = 1 } = {}) {
    for (let i = 0; i < count; i++) {
      const m = pool.pop();
      if (!m) return;
      m.geometry = geos[kind];
      m.material.color.setHex(colors[i % colors.length]);
      m.material.emissive.setHex(emissive ? colors[i % colors.length] : 0x000000);
      m.material.emissiveIntensity = emissive ? 0.8 : 0;
      m.position.set(pos.x + (Math.random() - 0.5) * spread, pos.y + (Math.random() - 0.5) * spread, pos.z + (Math.random() - 0.5) * spread);
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.4 + Math.random() * 0.6);
      m.userData = { v: new THREE.Vector3(Math.cos(a) * s, up * (0.6 + Math.random() * 0.6), Math.sin(a) * s), spin: new THREE.Vector3(Math.random() * 10, Math.random() * 10, Math.random() * 10), life, t: 0, size, g: gravity, drag: kind === 'confetti' ? 2.5 : 0.6 };
      m.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      m.scale.setScalar(size);
      m.visible = true;
      live.push(m);
    }
  }

  function update(dt) {
    for (let i = live.length - 1; i >= 0; i--) {
      const m = live[i], u = m.userData;
      u.t += dt;
      if (u.t >= u.life) { m.visible = false; live.splice(i, 1); pool.push(m); continue; }
      u.v.y -= u.g * dt;
      u.v.multiplyScalar(1 - u.drag * dt);
      m.position.addScaledVector(u.v, dt);
      m.rotation.x += u.spin.x * dt; m.rotation.y += u.spin.y * dt; m.rotation.z += u.spin.z * dt;
      const k = u.t / u.life;
      m.scale.setScalar(u.size * (k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1));
    }
  }

  return { spawn, update };
}
