// Canvas puppets for the Crumb Cellar: Oreo and Pixie, posable, in the game's inky style.
import { INK, lerp } from './engine.js';

const COAT = {
  oreo: { fur: '#2b2a33', dark: '#1b1a21', ear: '#2b2a33', line: '#0f0e14', whisker: '#e8e4ee' },
  pixie: { fur: '#ee8f40', dark: '#cf7026', ear: '#3a2618', line: INK, whisker: '#fff' },
};
const PINK = '#ffb3c1', WHITE = '#fffaf3';
const blob = (x, cx, cy, rx, ry, col, line, w = 3, rot = 0) => { x.beginPath(); x.ellipse(cx, cy, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, 7); x.fillStyle = col; x.fill(); if (line) { x.strokeStyle = line; x.lineWidth = w; x.stroke(); } };

/** Just the head, about 120 wide, centred on 0,0. f: see drawCat. */
export function drawHead(x, who, f = {}) {
  const c = COAT[who], eyes = f.eyes || 'open', lx = f.lookX || 0, ly = f.lookY || 0, earL = f.earL || 0, earR = f.earR || 0;
  x.lineJoin = x.lineCap = 'round';
  for (const [s, tw] of [[-1, earL], [1, earR]]) {
    x.save(); x.translate(s * 38, -30); x.rotate(tw * s);
    x.beginPath(); x.moveTo(-s * 20, 6); x.quadraticCurveTo(s * 2, -36, s * 14, -42); x.quadraticCurveTo(s * 24, -18, s * 21, 16); x.closePath(); x.fillStyle = who === 'pixie' && s < 0 ? c.ear : c.fur; x.fill(); x.strokeStyle = c.line; x.lineWidth = 3.4; x.stroke();
    x.beginPath(); x.moveTo(-s * 8, 0); x.quadraticCurveTo(s * 6, -24, s * 12, -28); x.quadraticCurveTo(s * 17, -12, s * 14, 6); x.closePath(); x.fillStyle = PINK; x.fill(); x.restore();
  }
  blob(x, 0, 0, 60, 51, c.fur, c.line, 3.4);
  if (f.puffed) { x.beginPath(); for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2, r = i % 2 ? 1.02 : 1.17; x.lineTo(Math.cos(a) * 60 * r, Math.sin(a) * 51 * r); } x.closePath(); x.fillStyle = c.fur; x.fill(); x.stroke(); }
  x.save(); x.beginPath(); x.ellipse(0, 0, 58, 49, 0, 0, 7); x.clip();
  if (who === 'pixie') blob(x, 36, -20, 19, 14, '#3a2618');
  blob(x, 0, 27, 36, 26, WHITE); blob(x, 0, -28, 9, 26, WHITE);
  x.globalAlpha *= 0.16; blob(x, -14, -30, 34, 13, '#fff', null, 0, -0.3); x.restore();
  x.save(); x.globalAlpha *= 0.75; blob(x, -40, 16, 8, 5.5, '#ff8fb1'); blob(x, 40, 16, 8, 5.5, '#ff8fb1'); x.restore();
  for (const s of [-1, 1]) {
    const ex = s * 25, ey = -4; let kind = eyes;
    if (eyes === 'peek') kind = s > 0 ? 'half' : 'closed';
    x.strokeStyle = who === 'oreo' ? '#fff' : INK; x.lineWidth = 4.4;
    if (kind === 'closed') { x.beginPath(); x.arc(ex, ey - 3, 10, 0.35, Math.PI - 0.35); x.stroke(); }
    else if (kind === 'happy') { x.beginPath(); x.arc(ex, ey + 6, 10, Math.PI + 0.3, -0.3); x.stroke(); }
    else if (kind === 'x') { x.beginPath(); x.moveTo(ex - 8, ey - 8); x.lineTo(ex + 8, ey + 8); x.moveTo(ex + 8, ey - 8); x.lineTo(ex - 8, ey + 8); x.stroke(); }
    else {
      const wide = kind === 'wide', rx = wide ? 15 : 11.5, ry = wide ? 17 : 13.5;
      blob(x, ex, ey, rx, ry, who === 'oreo' || wide ? '#d8f28a' : '#1b1b22', INK, 2.4);
      const pr = wide ? 0.34 : 0.72; blob(x, ex + lx * 4, ey + ly * 4, rx * pr, ry * (wide ? 0.42 : 0.82), '#14131a');
      blob(x, ex + lx * 4 + 3.4, ey + ly * 4 - 4.5, 3.4, 3.6, '#fff'); if (!wide) blob(x, ex + lx * 4 - 3, ey + ly * 4 + 4, 1.7, 1.7, '#ffffffbb');
      if (kind === 'half' || kind === 'angry') { x.save(); x.beginPath(); x.ellipse(ex, ey, rx + 2, ry + 2, 0, 0, 7); x.clip(); x.translate(ex, ey - (kind === 'half' ? 2 : 7)); x.rotate(kind === 'angry' ? s * -0.42 : 0); x.fillStyle = c.fur; x.fillRect(-22, -30, 44, 30); x.beginPath(); x.moveTo(-22, 0); x.lineTo(22, 0); x.strokeStyle = c.line; x.lineWidth = 3; x.stroke(); x.restore(); }
    }
  }
  x.beginPath(); x.moveTo(-6, 13); x.quadraticCurveTo(0, 10, 6, 13); x.quadraticCurveTo(3, 20, 0, 20); x.quadraticCurveTo(-3, 20, -6, 13); x.fillStyle = '#ff7d97'; x.fill();
  x.strokeStyle = INK; x.lineWidth = 2.8;
  const m = f.mouth || 'w';
  if (m === 'o' || m === 'shout') { const r = m === 'shout' ? 13 : 7; blob(x, 0, 24 + r * 0.7, r * 0.9, r, '#8c2140', INK, 2.6); if (m === 'shout') { blob(x, 0, 24 + r * 1.3, r * 0.55, r * 0.35, '#ff8fa3'); x.fillStyle = '#fff'; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * 9, 25); x.lineTo(s * 4, 25); x.lineTo(s * 6.5, 32); x.fill(); } } }
  else if (m === 'grin') { x.beginPath(); x.moveTo(-15, 22); x.quadraticCurveTo(0, 28, 15, 22); x.quadraticCurveTo(10, 40, 0, 40); x.quadraticCurveTo(-10, 40, -15, 22); x.fillStyle = '#8c2140'; x.fill(); x.stroke(); blob(x, 0, 36, 6.5, 3.6, '#ff8fa3'); }
  else { x.beginPath(); x.moveTo(0, 20); x.quadraticCurveTo(-6, 30, -13, 24); x.moveTo(0, 20); x.quadraticCurveTo(6, 30, 13, 24); x.stroke(); if (m === 'blep') { x.beginPath(); x.ellipse(0, 31, 5.5, 7.5, 0, 0, 7); x.fillStyle = '#ff7d97'; x.fill(); x.stroke(); } }
  x.strokeStyle = c.whisker; x.lineWidth = 2; const wh = f.whisk || 0;
  for (const s of [-1, 1]) for (const k of [0, 1, 2]) { x.beginPath(); x.moveTo(s * 36, 16 + k * 5); x.quadraticCurveTo(s * 54, 12 + k * 6 + wh, s * 72, 8 + k * 9 + wh * 2); x.stroke(); }
}

/**
 * A whole cat sitting up, about 150 tall at scale 1, feet at 0,0.
 * p: { who, x, y, s, a (lean), sq (squash), eyes: open closed happy wide half peek angry x, mouth: w o shout grin blep,
 *      lookX, lookY, head (tilt), nod, tail (swing), paws: [left, right] lifts 0..1, earL, earR, puffed, flip }
 */
export function drawCat(x, p) {
  const c = COAT[p.who], s = p.s || 1, sq = p.sq || 0, paws = p.paws || [0, 0];
  x.save(); x.translate(p.x, p.y); x.rotate(p.a || 0); x.scale(s * (1 + sq * 0.7) * (p.flip ? -1 : 1), s * (1 - sq)); x.lineJoin = x.lineCap = 'round';
  // tail
  const tw = p.tail || 0, fat = p.puffed ? 25 : 15;
  for (const [w, col] of [[fat + 6, c.line], [fat, c.fur]]) { x.beginPath(); x.moveTo(26, -14); x.bezierCurveTo(68, -8, 70 + tw * 14, -44, 58 + tw * 30, -70); x.strokeStyle = col; x.lineWidth = w; x.stroke(); }
  blob(x, 58 + tw * 30, -70, fat * 0.42, fat * 0.42, WHITE);
  // body
  x.beginPath(); x.moveTo(-30, -66); x.bezierCurveTo(-50, -34, -48, 0, -28, 0); x.lineTo(28, 0); x.bezierCurveTo(48, 0, 50, -34, 30, -66); x.closePath(); x.fillStyle = c.fur; x.fill(); x.strokeStyle = c.line; x.lineWidth = 3.4; x.stroke();
  x.beginPath(); x.moveTo(-15, -68); x.bezierCurveTo(-27, -34, -20, -8, 0, -8); x.bezierCurveTo(20, -8, 27, -34, 15, -68); x.closePath(); x.fillStyle = WHITE; x.fill();
  blob(x, -25, -5, 16, 9, WHITE, c.line, 3); blob(x, 25, -5, 16, 9, WHITE, c.line, 3);
  const arm = (i) => {
    const side = i ? 1 : -1, k = paws[i], hx = side * lerp(13, 46, k), hy = lerp(-15, -104, k);
    for (const [w, col] of [[21, c.line], [15, c.fur]]) { x.beginPath(); x.moveTo(side * 23, -52); x.quadraticCurveTo(side * lerp(28, 50, k), lerp(-34, -66, k), hx, hy); x.strokeStyle = col; x.lineWidth = w; x.stroke(); }
    blob(x, hx, hy, 10.5, 9.5, WHITE, c.line, 2.8);
    if (k > 0.6) { blob(x, hx, hy + 1, 3.6, 3, '#ff9ab0'); }
  };
  if (paws[0] <= 0.5) arm(0); if (paws[1] <= 0.5) arm(1);
  x.save(); x.translate(0, -100 + (p.nod || 0)); x.rotate(p.head || 0); drawHead(x, p.who, p); x.restore();
  if (paws[0] > 0.5) arm(0); if (paws[1] > 0.5) arm(1);
  x.restore();
}

/** Oreo or Pixie curled up asleep, about 170 wide, resting on 0,0. breath: 0..1. */
export function drawSleeper(x, p) {
  const c = COAT[p.who], b = p.breath || 0;
  x.save(); x.translate(p.x, p.y); x.scale((p.s || 1) * (1 - b * 0.012), (p.s || 1) * (1 + b * 0.05)); x.lineJoin = x.lineCap = 'round';
  x.beginPath(); x.moveTo(-70, 0); x.bezierCurveTo(-96, -40, -48, -92, 22, -84); x.bezierCurveTo(84, -78, 100, -24, 78, 0); x.closePath(); x.fillStyle = c.fur; x.fill(); x.strokeStyle = c.line; x.lineWidth = 3.6; x.stroke();
  x.save(); x.globalAlpha *= 0.14; blob(x, 30, -62, 34, 12, '#fff', null, 0, 0.25); x.restore();
  blob(x, 58, -10, 25, 12, c.fur, c.line, 3.2); blob(x, 40, -5, 12, 7, WHITE, c.line, 2.8);
  x.save(); x.translate(-34, -40 + b * 1.6); x.rotate((p.head || 0) - 0.07); x.scale(0.94, 0.94); drawHead(x, p.who, p); x.restore();
  blob(x, -52, -2, 14, 8, WHITE, c.line, 2.8); blob(x, -18, -2, 14, 8, WHITE, c.line, 2.8);
  x.restore();
}
export function drawCherry(x, cx, cy, r, a = 0, sq = 0) {
  x.save(); x.translate(cx, cy); x.scale(1 + sq, 1 - sq); x.rotate(a); x.lineCap = 'round';
  x.beginPath(); x.moveTo(0, -r * 0.7); x.quadraticCurveTo(r * 0.1, -r * 1.7, r, -r * 2); x.strokeStyle = '#3f8f4a'; x.lineWidth = r * 0.26; x.stroke();
  const g = x.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r * 1.1); g.addColorStop(0, '#ff7d97'); g.addColorStop(0.45, '#ff2f5e'); g.addColorStop(1, '#b5123c');
  x.beginPath(); x.arc(0, 0, r, 0, 7); x.fillStyle = g; x.fill(); x.strokeStyle = INK; x.lineWidth = r * 0.2; x.stroke();
  x.beginPath(); x.ellipse(-r * 0.36, -r * 0.4, r * 0.24, r * 0.16, -0.6, 0, 7); x.fillStyle = '#ffffffdd'; x.fill(); x.restore();
}
