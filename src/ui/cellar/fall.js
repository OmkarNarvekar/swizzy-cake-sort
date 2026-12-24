// Falling through the trapdoor: a tunnel from kitchen floor to neon cellar, with both cats tumbling down it.
import { h } from '../dom.js';
import { sfx } from '../../core/audio.js';
import { INK, clamp, coin, createStage, glow, lerp } from './engine.js';
import { drawCat, drawCherry } from './puppets.js';

const DUR = 1.9, RINGS = 15;
const MIX = [['#8a5230', '#6b3b22'], ['#7a3f5c', '#5b2a55'], ['#a12a83', '#6a2475'], ['#ff5d9e', '#c42c6c']];

/** Covers root, plays, then calls landed() as the light takes over. A tap skips it. */
export function fallShow(root, landed) {
  let open = true, k = 0, white = 0, H = 700;
  const S = createStage({ W: 360, label: '', draw, over, resized: () => { H = S.H; }, onTap: () => finish() });
  const el = h('div', { class: 'fall', 'aria-hidden': 'true' }, S.el);
  root.append(el);
  let ended = false;
  function finish() { if (ended) return; ended = true; landed(); S.run(0.3, (q) => { el.style.opacity = 1 - q; }).then(() => { open = false; el.remove(); }); }
  function draw(x) {
    const cx = 180 + Math.sin(S.time * 2.1) * 26, cy = H * 0.5 + Math.cos(S.time * 1.7) * 30, far = Math.hypot(180, H / 2) * 1.5;
    x.fillStyle = '#2a1033'; x.fillRect(-40, -40, 440, H + 80);
    // plank rings rush past; their colour warms from wood to neon on the way down
    const go = S.time * 3.4 + k * k * 9;
    for (let i = 0; i <= RINGS; i++) {
      const z = i + 1 - (go % 1), n = Math.floor(go) + i, r = far / z ** 1.25, m = clamp(k * 3.6 + i / RINGS - 0.6, 0, 2.99), pair = MIX[Math.floor(m) + (m % 1 > (n % 3) / 3 ? 1 : 0)] || MIX[3];
      x.save(); x.translate(lerp(180, cx, clamp(z / 4, 0, 1)), lerp(H / 2, cy, clamp(z / 4, 0, 1))); x.rotate(n * 0.35 + S.time * 0.5);
      x.beginPath(); for (let q = 0; q < 12; q++) x.lineTo(Math.cos((q * Math.PI) / 6) * r, Math.sin((q * Math.PI) / 6) * r); x.closePath(); x.fillStyle = pair[n % 2]; x.fill(); x.strokeStyle = '#1d0a26'; x.lineWidth = clamp(16 / z, 1, 12); x.stroke();
      if (n % 3 === 0) for (let q = 0; q < 12; q++) { x.beginPath(); x.arc(Math.cos((q * Math.PI) / 6) * r * 0.93, Math.sin((q * Math.PI) / 6) * r * 0.93, clamp(20 / z, 1, 16), 0, 7); x.fillStyle = ['#ffe066', '#8fd3ff', '#ff8fb1'][q % 3]; x.fill(); }
      x.globalAlpha = clamp(z / RINGS, 0, 1) * 0.5; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fillStyle = '#1d0a26'; x.fill(); x.restore();
    }
    glow(x, cx, cy, 60 + k * k * 420, '#fff0b8', 0.6 + k * 0.4);
    // things from the kitchen fall with them
    for (let i = 0; i < 11; i++) { const z = 1 - ((S.time * 0.85 + i * 0.091 * 7) % 1), d = 1 / (z * 5 + 0.35), a = i * 2.4 + S.time * 0.4, r = 74 * d + 30; x.save(); x.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r); x.scale(d * 0.8, d * 0.8); x.rotate(S.time * (3 + (i % 4)) + i); if (i % 3 === 0) coin(x, 0, 0, 17); else if (i % 3 === 1) drawCherry(x, 0, 0, 15, 0); else { x.beginPath(); x.moveTo(-15, 0); x.lineTo(15, 0); x.lineTo(10, 18); x.lineTo(-10, 18); x.closePath(); x.fillStyle = '#4fb3d9'; x.fill(); x.strokeStyle = INK; x.lineWidth = 2.6; x.stroke(); x.beginPath(); x.ellipse(0, -5, 18, 12, 0, 0, 7); x.fillStyle = '#ff8fb1'; x.fill(); x.stroke(); } x.restore(); }
    const s = lerp(1.2, 0.36, k ** 1.4);
    for (const [who, d] of [['oreo', 1], ['pixie', -1]]) { const a = S.time * 1.6 + (d > 0 ? 0 : Math.PI), r = 86 * s; x.save(); x.translate(lerp(180, cx, k) + Math.cos(a) * r, lerp(H * 0.52, cy, k) + Math.sin(a) * r * 0.8); x.rotate(d * S.time * 2.6); drawCat(x, { who, x: 0, y: 62 * s, s, eyes: who === 'pixie' ? 'happy' : 'wide', mouth: who === 'pixie' ? 'grin' : 'shout', paws: [0.8 + Math.sin(S.time * 16) * 0.2, 0.8 - Math.sin(S.time * 16) * 0.2], tail: Math.sin(S.time * 12), puffed: who === 'oreo' }); x.restore(); }
  }
  function over(x) { if (white > 0) { x.fillStyle = `rgba(255,240,200,${white})`; x.fillRect(0, 0, 360, H); } }
  S.start(() => open);
  sfx.play('whee'); sfx.play('longmeow', { p: 1.1 });
  S.run(DUR, (q) => { k = q; white = clamp((q - 0.84) / 0.16, 0, 1); }).then(() => { if (!ended) { sfx.play('thump'); finish(); } });
}
