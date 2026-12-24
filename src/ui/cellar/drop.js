// Sprinkle Drop: Pixie paws a cherry off the shelf and it bounces through the pegs into a prize cup.
// The path is dealt first; every bounce between two pegs is then a true arc under gravity.
import { sfx } from '../../core/audio.js';
import { btn } from '../casino/kit.js';
import { CELLAR } from '../../content/cellar.js';
import { dropCherry } from '../../game/cellar/rules.js';
import { FONT, INK, clamp, createStage, glow, lerp, rand, rays, shadow, spotlight, wobble } from './engine.js';
import { createGame, label, xText } from './kit.js';
import { drawCat, drawCherry } from './puppets.js';

const { rows, cups } = CELLAR.drop;
const W = 360, DX = W / cups.length, SHELF = 70, CUP = 42, R = 8.5, PEG = 4.6, G = 1500;
const MAX = 8;                                            // cherries in the air at once
const COLOR = (x) => (x >= 10 ? ['#ff5d9e', '#b3245f', '#fff'] : x >= 3 ? ['#ffa040', '#b9651a', '#3a1d08'] : x >= 1 ? ['#ffe066', '#c79a1c', '#3a2c08'] : ['#cbb8e8', '#8069a8', '#2a1a40']);

export function createDrop(ctx) {
  const t = createGame(ctx, { id: 'drop', title: 'Sprinkle Drop', help: [
    'Drop a cherry and see which cup it bounces into. The number on the cup times your bet is what comes back.',
    'Every peg is a coin toss, so most cherries land near the middle. An edge cup catches about 1 in 128.',
    `You can have up to ${MAX} cherries falling at once.`,
  ] });
  let H = 420, falling = 0, win = null, blink = 2;
  const S = createStage({ W, label: 'A board of pegs over nine prize cups', reduceMotion: () => ctx.save().settings.reduceMotion, step, draw, over, backdrop, resized: () => { H = S.H; }, onTap: () => drop() });
  t.mid.append(S.el);
  const go = btn('', () => drop(), 'cas-main');
  t.actions(go);
  const rowY = (r) => SHELF + 26 + (r * (H - SHELF - 26 - CUP - 20)) / (rows - 1);
  const pegs = [];
  // cherries bounce on the middle r + 1 pegs of a row; one more on each side frames it where there is room
  for (let r = 0; r < rows; r++) for (let i = -1; i <= r + 1; i++) { const off = i - r / 2; if (Math.abs(off) < cups.length / 2 - 0.2) pegs.push({ r, i, x: W / 2 + off * DX, hit: 0, dx: wobble(0, 700, 16), dy: wobble(0, 700, 16) }); }
  const bowl = cups.map((x, i) => ({ x, cx: (i + 0.5) * DX, sq: wobble(0, 340, 11), glow: 0, name: xText(x).replace('x0.', 'x.') }));
  const cat = { paw: 0, sq: wobble(0, 300, 13), eyes: 'open', cheer: 0 };
  let balls = [];

  function step(dt) {
    for (const p of pegs) { p.dx.step(dt); p.dy.step(dt); p.hit = Math.max(0, p.hit - dt * 2.6); }
    for (const b of bowl) { b.sq.step(dt); b.glow = Math.max(0, b.glow - dt * 1.4); }
    cat.sq.step(dt); cat.cheer = Math.max(0, cat.cheer - dt); if ((blink -= dt) < -0.12) blink = rand(1.5, 4);
    for (const b of balls) { b.sq.step(dt); b.trail.unshift([b.x, b.y]); b.trail.length = Math.min(b.trail.length, 9); }
  }
  /** A ballistic hop from where the cherry is to (tx, ty) in dur seconds. */
  const arc = (b, tx, ty, dur) => { const x0 = b.x, y0 = b.y, vy = (ty - y0 - 0.5 * G * dur * dur) / dur, spin = ((tx - x0) / 14) * 2 + rand(-0.6, 0.6), a0 = b.a; return S.run(dur, (k) => { const s = k * dur; b.x = x0 + (tx - x0) * k; b.y = y0 + vy * s + 0.5 * G * s * s; b.a = a0 + spin * k; }); };

  async function drop() {
    if (falling >= MAX) return;
    const bet = ctx.bet(t); if (!bet) return;
    const d = dropCherry(ctx.rng), r = ctx.pay(t, bet, d.x);   // booked now, shown when it lands
    falling++; S.busy = true; update();
    const b = { x: W / 2 - 20, y: SHELF - R - 1, a: 0, sq: wobble(0, 420, 13), trail: [] };
    balls.push(b);
    // a little push, the way cats do
    cat.eyes = 'half'; S.run(0.2, (k) => { cat.paw = Math.sin(Math.PI * k); }); sfx.play('pap', { p: 1.2 });
    await S.run(0.1); await S.run(0.13, (k) => { b.x = W / 2 - 20 + 20 * k; b.a = k * 2; }); sfx.play('bloop'); cat.eyes = 'open';
    let right = 0, dur = 0.21;
    for (let row = 0; row < rows; row++) {
      const px = W / 2 + (right - row / 2) * DX, side = d.path[row] ? 1 : -1, py = rowY(row);
      await arc(b, px + side * 2.6, py - R - PEG + 1, dur); dur = clamp(0.2 + (rowY(1) - rowY(0)) / 260, 0.26, 0.38) + rand(-0.015, 0.015);
      const peg = pegs.find((p) => p.r === row && p.i === right);
      peg.hit = 1; peg.dx.v = -side * 70; peg.dy.v = 120; b.sq.v = 9;
      sfx.play('hop', { i: row }); S.puff(4, { x: px, y: py - PEG }, { kind: 'spark', v: 120, g: 200, r: 4, life: 0.25, cols: ['#fff', '#ffe066', '#ff8fb1'] });
      // one toss away from the big cup: everyone holds their breath
      if (row === rows - 1 && (right === 0 || right === rows - 1) && falling === 1) { S.slow(0.35); S.focus(1.7, px, py + 14, 10); sfx.play('almost'); }
      right += d.path[row];
    }
    const cup = bowl[d.cup];
    await arc(b, cup.cx + rand(-3, 3), H - CUP + 4, 0.3);
    S.slow(1); balls = balls.filter((q) => q !== b); falling--;
    // plop
    const big = d.x >= 10, good = d.x >= 1;
    cup.sq.v = big ? 14 : 9; cup.glow = 1; S.hitStop(big ? 0.12 : 0.02); S.jolt(big ? 14 : good ? 4 : 1.5); sfx.play('splash');
    S.puff(good ? 16 : 7, { x: cup.cx, y: H - CUP }, { kind: 'paper', dir: -Math.PI / 2, spread: 1.1, v: good ? 230 : 130, g: 620, r: 3.4, life: 0.8, cols: [COLOR(d.x)[0], '#fff', '#ff8fb1', '#8fd3ff'] });
    S.shout(xText(d.x), clamp(cup.cx, big ? 78 : 40, W - (big ? 78 : 40)), H - CUP - (big ? 44 : 26), { size: big ? 60 : d.x >= 3 ? 36 : good ? 26 : 19, col: good ? '#ffe066' : '#e6dcf5', life: big ? 1.8 : 0.9 });
    if (d.x >= 3) { cat.cheer = big ? 2.4 : 1; cat.sq.v = 8; }
    if (big) { win = { x: cup.cx, k: 1 }; S.confetti({ x: cup.cx, y: H - 30 }, 90, { v: 560 }); S.run(2, (k) => { win.k = 1 - k; }).then(() => { win = null; }); }
    if (falling <= 1) S.focus();
    r.reveal(`${xText(d.x)}! ${ctx.outcome(r)}`);
    if (!falling) S.busy = false;
    update();
  }

  // ---------- drawing ----------
  function backdrop(c) {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2d3f86'); g.addColorStop(0.5, '#5a3f98'); g.addColorStop(1, '#a8488c'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.save(); c.translate(W / 2, SHELF); for (let i = -7; i <= 7; i++) { c.rotate(0); c.beginPath(); c.moveTo(0, 0); c.lineTo(i * 70 - 18, H); c.lineTo(i * 70 + 18, H); c.fillStyle = '#ffffff09'; c.fill(); } c.restore();
    for (let i = 0; i < 40; i++) { c.save(); c.translate((i * 97) % W, SHELF + ((i * 61) % (H - SHELF))); c.rotate(i); c.fillStyle = ['#ff8fb1', '#ffe066', '#8fd3ff', '#8fe3c0'][i % 4] + '2e'; c.fillRect(-7, -2.4, 14, 4.8); c.restore(); }
    // shelf
    c.fillStyle = '#00000030'; c.fillRect(W / 2 - 104, SHELF + 8, 98, 6); c.beginPath(); c.roundRect(W / 2 - 108, SHELF, 102, 10, 4); c.fillStyle = '#c98a52'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2.6; c.stroke();
  }
  function draw(x) {
    if (win) rays(x, win.x, H - CUP, H, win.k, S.calm() ? 0 : S.time * 0.6);
    // Pixie and her bowl of cherries
    const hopUp = cat.cheer > 0 ? Math.abs(Math.sin(S.time * 10)) * 9 : 0;
    drawCat(x, { who: 'pixie', x: W / 2 - 66, y: SHELF - hopUp, s: 0.37, sq: cat.sq.at, eyes: cat.cheer > 0 ? 'happy' : blink < 0 ? 'closed' : cat.eyes, mouth: cat.cheer > 0 ? 'grin' : 'w', lookX: 0.8, lookY: balls.length ? 1 : 0.3, head: 0.06 + cat.paw * 0.08, paws: cat.cheer > 0 ? [1, 1] : [0, 0], tail: Math.sin(S.time * 2.6) * 0.5, flip: false });
    if (cat.paw > 0) { x.lineCap = 'round'; for (const [w, col] of [[11, INK], [7.5, '#ee8f40']]) { x.beginPath(); x.moveTo(W / 2 - 54, SHELF - 17); x.quadraticCurveTo(W / 2 - 42, SHELF - 20, W / 2 - 54 + cat.paw * 27, SHELF - 10); x.strokeStyle = col; x.lineWidth = w; x.stroke(); } x.beginPath(); x.arc(W / 2 - 54 + cat.paw * 27, SHELF - 10, 5.4, 0, 7); x.fillStyle = '#fffaf3'; x.fill(); x.lineWidth = 2; x.strokeStyle = INK; x.stroke(); }
    if (falling < MAX && cat.paw < 0.05) drawCherry(x, W / 2 - 20, SHELF - R - 1, R, Math.sin(S.time * 2) * 0.12);
    for (const p of pegs) {
      const py = rowY(p.r) + p.dy.at, qx = p.x + p.dx.at;
      if (p.hit > 0) glow(x, qx, py, 26, '#fff0a0', p.hit * 0.9);
      x.beginPath(); x.arc(qx, py + 2.4, PEG, 0, 7); x.fillStyle = '#1b0f3a66'; x.fill();
      x.beginPath(); x.arc(qx, py, PEG * (1 + p.hit * 0.5), 0, 7); x.fillStyle = p.hit > 0.3 ? '#ffe066' : '#fff3dc'; x.fill(); x.strokeStyle = INK; x.lineWidth = 1.6; x.stroke();
      x.beginPath(); x.arc(qx - 1.4, py - 1.5, 1.4, 0, 7); x.fillStyle = '#fff'; x.fill();
    }
    for (const b of balls) {
      b.trail.forEach(([tx, ty], i) => { x.globalAlpha = 0.3 * (1 - i / 9); x.beginPath(); x.arc(tx, ty, R * (1 - i / 11), 0, 7); x.fillStyle = '#ff8fb1'; x.fill(); }); x.globalAlpha = 1;
      drawCherry(x, b.x, b.y, R, b.a, clamp(b.sq.at, -0.3, 0.35));
    }
    // cupcake cups, in front of whatever drops in
    for (const c of bowl) {
      const [col, dark, ink] = COLOR(c.x), w = DX - 5, top = H - CUP + 6;
      if (c.glow > 0) glow(x, c.cx, top, 54, col, c.glow);
      x.save(); x.translate(c.cx, H - 3); x.scale(1 + clamp(c.sq.at, -0.4, 0.4) * 0.6, 1 - clamp(c.sq.at, -0.4, 0.4));
      const hh = CUP - 9; x.beginPath(); x.moveTo(-w / 2, -hh); for (let i = 0; i < 5; i++) { x.quadraticCurveTo(-w / 2 + (i + 0.5) * (w / 5), -hh - 5, -w / 2 + (i + 1) * (w / 5), -hh); } x.lineTo(w / 2 - 5, 0); x.lineTo(-w / 2 + 5, 0); x.closePath(); const g = x.createLinearGradient(0, -hh, 0, 0); g.addColorStop(0, col); g.addColorStop(1, dark); x.fillStyle = g; x.fill();
      x.strokeStyle = '#ffffff40'; x.lineWidth = 1.6; for (let i = 1; i < 5; i++) { x.beginPath(); x.moveTo(-w / 2 + i * (w / 5), -hh + 2); x.lineTo((-w / 2 + 5) + i * ((w - 10) / 5), -2); x.stroke(); }
      x.beginPath(); x.moveTo(-w / 2, -hh); for (let i = 0; i < 5; i++) x.quadraticCurveTo(-w / 2 + (i + 0.5) * (w / 5), -hh - 5, -w / 2 + (i + 1) * (w / 5), -hh); x.lineTo(w / 2 - 5, 0); x.lineTo(-w / 2 + 5, 0); x.closePath(); x.strokeStyle = INK; x.lineWidth = 2.4; x.stroke();
      x.font = `900 13.5px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = ink; x.fillText(c.name, 0, -hh / 2 + 1); x.restore();
    }
  }
  function over(x) { spotlight(x, W, H, W / 2, H / 2, H * 0.55, clamp((S.zoom - 1.1) * 1.3, 0, 0.75)); }
  function update() { go.disabled = falling >= MAX; go.replaceChildren(...label('Drop a cherry', ctx.chip)); }
  t.say('Tap as fast as you like.');
  return { ...t, refresh: () => { t.refresh(); update(); if (t.shown) S.start(() => t.shown); }, leave() {} };
}
