// Don't Wake Oreo: Pixie tiptoes over the floor tiles. One of them has Oreo's tail under it.
import { sfx } from '../../core/audio.js';
import { btn } from '../casino/kit.js';
import { CELLAR } from '../../content/cellar.js';
import { hideTail, tilesX } from '../../game/cellar/rules.js';
import { FONT, INK, clamp, coin, createStage, glow, inkText, lerp, rand, shadow, spotlight, wobble } from './engine.js';
import { createGame, label, xText } from './kit.js';
import { drawCat, drawSleeper } from './puppets.js';

const W = 360, COLS = 4, GAP = 7, EDGE = 12, NAP = 112;   // NAP: height of the napping corner above the tiles

export function createTiptoe(ctx) {
  const N = CELLAR.tiles, ROWS = N / COLS;
  const t = createGame(ctx, { id: 'tiptoe', title: 'Don’t Wake Oreo', help: [
    `Oreo is asleep, and his tail is under one of the ${N} tiles. Tap a tile to step on it.`,
    'Every quiet step raises the prize. Take it any time.',
    `Step on his tail and he wakes up: the bet is gone. All ${N - 1} quiet tiles pay ${xText(tilesX(N - 1))}.`,
  ] });
  let H = 420;
  const S = createStage({ W, label: 'Oreo asleep above a floor of tiles', reduceMotion: () => ctx.save().settings.reduceMotion, step, draw, over, backdrop, resized: () => { H = S.H; if (!pix.on) Object.assign(pix, home()); } });
  t.mid.append(S.el);
  const take = btn('', () => cash(), 'mint cas-main');
  t.actions(take);

  let bet = 0, safe = 0, tail = -1, busy = false, blink = 2;
  const tiles = Array.from({ length: N }, () => ({ face: 'wood', flip: 0, press: wobble(0, 500, 17), text: '', glow: 0 }));
  const oreo = { awake: 0, eyes: 'closed', mouth: 'w', bubble: 1, hold: 0, twitch: 0, up: 0, sq: wobble(0, 300, 12), puffed: false };
  const pix = { x: 34, y: 104, up: 0, a: 0, sq: wobble(0, 320, 14), eyes: 'open', mouth: 'w', paws: [0, 0], flip: false, on: false, gone: false, sack: 0, s: 0.36 };
  let zs = [], zt = 0, flash = 0;
  const box = (i) => { const w = (W - EDGE * 2 - GAP * (COLS - 1)) / COLS, hh = (H - NAP - 12 - GAP * (ROWS - 1)) / ROWS; return [EDGE + (i % COLS) * (w + GAP), NAP + Math.floor(i / COLS) * (hh + GAP), w, hh]; };
  const spot = (i) => { const [bx, by, w, hh] = box(i); return { x: bx + w / 2, y: by + hh * 0.72 }; };
  function home() { return { x: 36, y: 100 }; }
  tiles.forEach((q, i) => { q.b = S.area(`Tile ${i + 1}`, () => box(i), () => walk(i)); });

  function step(dt) {
    for (const q of tiles) q.press.step(dt);
    pix.sq.step(dt); oreo.sq.step(dt); flash = Math.max(0, flash - dt * 4);
    if ((blink -= dt) < -0.12) blink = rand(1.5, 4);
    if (!oreo.awake && !oreo.hold && (zt -= dt) < 0) { zt = 0.75; zs.push({ x: 196, y: 38, t: 0, s: rand(0.8, 1.25) }); }
    for (const z of zs) z.t += dt; zs = zs.filter((z) => z.t < 2.2);
  }
  /** One soft hop in an arc. */
  async function hop(to, dur, high = 30) {
    const x0 = pix.x, y0 = pix.y;
    pix.flip = to.x < x0 - 4; pix.sq.v = 5; await S.run(0.06);
    pix.paws = [0.35, 0.35]; sfx.play('hop', { i: 0 });
    await S.run(dur, (k) => { pix.x = lerp(x0, to.x, k); pix.y = lerp(y0, to.y, k); pix.up = Math.sin(Math.PI * k) * high; pix.a = Math.sin(Math.PI * 2 * k) * 0.12 * (to.x < x0 ? -1 : 1); });
    pix.paws = [0, 0]; pix.up = 0; pix.a = 0; pix.sq.v = 7;
  }
  async function turn(i, face, text = '', dur = 0.22) {
    const q = tiles[i];
    await S.run(dur / 2, (k) => { q.flip = k; }); q.face = face; q.text = text; await S.run(dur / 2, (k) => { q.flip = 1 - k; });
  }

  async function walk(i) {
    if (busy || (bet && tiles[i].face !== 'wood')) return;
    if (!bet) { const b = ctx.bet(t); if (!b) return; bet = b; await fresh(); }
    busy = S.busy = true; update();
    const q = tiles[i], at = spot(i), nerve = clamp(safe / 8, 0, 1);
    pix.on = true; pix.eyes = 'open';
    await hop(at, 0.24 + Math.hypot(at.x - pix.x, at.y - pix.y) / 1500);
    q.press.v = 9; sfx.play('pap', { p: 0.8 }); sfx.play('creak');
    S.puff(5, { x: at.x, y: at.y + 2 }, { up: true, v: 60, flat: 0.4, r: 4, life: 0.4 });
    // did he hear? He stirs every time
    oreo.hold = 1; oreo.twitch = 1; pix.eyes = 'wide'; pix.paws = [0.75, 0.75];
    S.slow(0.6); S.focus(1.12 + nerve * 0.3, lerp(at.x, 190, 0.45), lerp(at.y, 60, 0.5));
    await S.run(0.12 + nerve * 0.05);
    oreo.eyes = 'peek'; if (safe > 2) sfx.play('almost');
    await S.run(0.14 + nerve * 0.2);
    S.slow(1);
    if (i === tail) return wake(i, at);
    // safe: back to sleep, and the tile pays
    safe++; oreo.hold = 0; oreo.eyes = 'closed'; pix.eyes = 'happy'; pix.paws = [0, 0]; S.focus();
    turn(i, 'safe', xText(tilesX(safe)), 0.2); q.glow = 1; S.run(0.7, (k) => { q.glow = 1 - k; });
    sfx.play('hop', { i: safe }); sfx.play('coin');
    S.puff(3 + Math.min(6, safe), { x: at.x, y: at.y - 14 }, { kind: 'coin', up: true, v: 210, g: 700, r: 6, life: 0.7 }); S.ring(at, 46, '#cdf7e5', 0.35);
    S.shout(xText(tilesX(safe)), clamp(at.x, 44, 316), Math.max(40, at.y - 58), { size: 22 + safe * 1.6 });
    if (safe === N - 1) { busy = false; return cash(); }
    t.say(safe === 1 ? 'Shh… he didn’t hear that.' : `Shh… next step is ${xText(tilesX(safe + 1))}.`);
    await S.run(0.12);
    busy = S.busy = false; update();
  }

  async function wake(i, at) {
    const r = ctx.pay(t, bet, 0); bet = 0;
    turn(i, 'tail', '', 0.12); tiles[i].press.v = -14; pix.sq.v = 10; pix.mouth = 'o';
    sfx.play('squeak', { p: 1.4 }); S.hitStop(0.12); S.jolt(4);
    await S.run(0.13);
    // bubble pops, he shoots up in a puff of fur
    oreo.bubble = 0; S.puff(12, { x: 160, y: 62 }, { kind: 'spark', v: 200, g: 0, r: 7, life: 0.3, cols: ['#d2efff', '#fff'] }); sfx.play('pop');
    oreo.awake = 1; oreo.eyes = 'wide'; oreo.mouth = 'shout'; oreo.puffed = true; oreo.sq.v = -9; zs = [];
    flash = 0.8; S.jolt(16); S.focus(1.22, 170, 70, 16); sfx.play('longmeow', { p: 0.85 }); sfx.play('hiss');
    S.shout('MROW!', 88, 56, { size: 32, col: '#ff8fb1', tilt: -0.14, life: 1.2 });
    S.puff(20, { x: 196, y: 60 }, { v: 230, r: 8, life: 0.7, cols: ['#2b2a33', '#4a4856', '#fff'] });
    S.run(0.5, (k) => { oreo.up = Math.sin(Math.PI * Math.min(1, k * 1.15)) * 12; });
    await S.run(0.42);
    // and Pixie leaves in a hurry
    S.focus(1); sfx.play('meow', { p: 1.4 }); pix.paws = [1, 1]; pix.mouth = 'shout';
    const x0 = pix.x, y0 = pix.y, dir = at.x > W / 2 ? 1 : -1;
    S.run(0.7, (k) => { pix.x = x0 + dir * 260 * k; pix.up = Math.sin(Math.PI * k * 0.8) * 170; pix.a = dir * k * 11; }).then(() => { pix.gone = true; });
    await S.run(0.3); oreo.eyes = 'angry'; oreo.mouth = 'w'; oreo.up = 0;
    r.reveal(`MROW! ${ctx.outcome(r)}`);
    await S.run(0.5); oreo.puffed = false; sfx.play('mrrp', { p: 0.8 });
    busy = S.busy = false; pix.y = y0; update();
  }

  async function cash() {
    if (busy || !bet) return;
    busy = S.busy = true; update();
    const x = tilesX(safe), r = ctx.pay(t, bet, x); bet = 0;
    // she scoops up every tile's coins, then slips out past him
    pix.eyes = 'happy'; pix.sack = 0.01; S.focus();
    tiles.forEach((q, i) => { if (q.face !== 'safe') return; const p = spot(i); q.press.v = -8; for (let k = 0; k < 2; k++) loot.push({ x0: p.x, y0: p.y, t: -i * 0.03 - k * 0.05 }); });
    sfx.play('swoosh');
    await S.run(0.6, (k) => { pix.sack = k; });
    turn(tail, 'tail', '', 0.3); sfx.play('scratch'); S.puff(6, spot(tail), { up: true, v: 80, r: 4 });
    t.say('Phew. It was there!');
    pix.eyes = 'open';
    await S.run(0.35);
    pix.flip = false; const dir = 1, y0 = pix.y;
    for (let i = 0; i < 3; i++) await hop({ x: pix.x + (W + 40 - pix.x) / (3 - i) * dir, y: lerp(y0, 96, (i + 1) / 3) }, 0.19, 22);
    pix.gone = true; oreo.mouth = 'blep'; sfx.play('purr');
    if (x > 1) { S.confetti({ x: W - 30, y: 110 }, 14 + safe * 5, { dir: -2.4, spread: 1.1, up: false }); S.shout(xText(x), W / 2, H * 0.52, { size: 52 + safe * 2, life: 1.5, front: true }); sfx.play('tada'); S.jolt(4); }
    r.reveal(`You snuck away! ${ctx.outcome(r)}`);
    await S.run(0.35);
    busy = S.busy = false; update();
  }
  let loot = [];

  /** Turns every tile back over and lets Pixie in again. */
  async function fresh() {
    busy = S.busy = true; update(); safe = 0; tail = hideTail(ctx.rng);
    const used = tiles.map((q, i) => i).filter((i) => tiles[i].face !== 'wood');
    used.forEach((i, k) => setTimeout(() => turn(i, 'wood', '', 0.2), k * 25));
    if (oreo.awake) { oreo.awake = 0; oreo.sq.v = 8; sfx.play('yawn', { p: 0.8 }); S.puff(8, { x: 196, y: 96 }, { up: true, v: 90, flat: 0.4 }); }
    Object.assign(oreo, { eyes: 'closed', mouth: 'w', bubble: 1, hold: 0, up: 0, puffed: false });
    if (pix.gone || used.length) { Object.assign(pix, home(), { x: -30, gone: false, a: 0, up: 0, eyes: 'open', mouth: 'w', paws: [0, 0], sack: 0 }); await hop(home(), 0.2, 16); }
    pix.mouth = 'w'; loot = [];
    if (used.length) await S.run(0.12);
    busy = S.busy = false;
  }

  // ---------- drawing ----------
  function backdrop(c) {
    let g = c.createLinearGradient(0, 0, 0, NAP); g.addColorStop(0, '#2f2355'); g.addColorStop(1, '#5a3a78'); c.fillStyle = g; c.fillRect(0, 0, W, NAP);
    c.fillStyle = '#ffffff0c'; for (let i = 0; i < 12; i++) c.fillRect(i * 32, 0, 16, NAP);
    // moonlit window
    c.beginPath(); c.roundRect(288, 12, 54, 56, [27, 27, 5, 5]); c.fillStyle = '#7fa8e8'; c.fill(); c.strokeStyle = '#f3e2c4'; c.lineWidth = 5; c.stroke(); c.beginPath(); c.arc(322, 32, 9, 0, 7); c.fillStyle = '#fff6c8'; c.fill(); c.fillStyle = '#7fa8e8'; c.beginPath(); c.arc(318, 30, 8, 0, 7); c.fill(); c.lineWidth = 3; c.beginPath(); c.moveTo(315, 14); c.lineTo(315, 68); c.moveTo(289, 44); c.lineTo(341, 44); c.stroke();
    c.beginPath(); c.moveTo(290, 70); c.lineTo(340, 70); c.lineTo(290, NAP); c.lineTo(170, NAP); c.fillStyle = '#a9c8ff1c'; c.fill();
    c.fillStyle = '#4a2c46'; c.fillRect(0, NAP - 10, W, H); g = c.createLinearGradient(0, NAP - 10, 0, H); g.addColorStop(0, '#5b3546'); g.addColorStop(1, '#2f1830'); c.fillStyle = g; c.fillRect(0, NAP - 10, W, H);
    // cushion
    shadow(c, 198, 105, 92, 0.35); c.beginPath(); c.ellipse(198, 96, 88, 15, 0, 0, 7); c.fillStyle = '#e84d86'; c.fill(); c.strokeStyle = INK; c.lineWidth = 3; c.stroke(); c.beginPath(); c.ellipse(198, 91, 76, 9, 0, 0, 7); c.fillStyle = '#ff8fb1'; c.fill();
  }
  function tile(x, q, i) {
    const [bx, by, w, hh] = box(i), sink = q.press.at * 22, k = Math.cos(q.flip * Math.PI / 2), D = 6;
    x.save(); x.translate(bx + w / 2, by + hh / 2);
    x.beginPath(); x.roundRect(-w / 2, -hh / 2 + 2, w, hh, 10); x.fillStyle = '#1f0f22'; x.fill();
    x.translate(0, clamp(sink, -10, D)); x.scale(Math.max(0.03, k), 1);
    const wood = (i + Math.floor(i / COLS)) % 2, [top, side, line] = q.face === 'safe' ? ['#8fe3c0', '#3f9c7d', '#c9f7e6'] : q.face === 'tail' ? ['#ff9cbc', '#b8456f', '#ffd0de'] : wood ? ['#d6a06a', '#8a5a34', '#e9bd8c'] : ['#c28a55', '#7b4f2a', '#dca873'];
    x.beginPath(); x.roundRect(-w / 2, -hh / 2, w, hh - 1, 10); x.fillStyle = side; x.fill(); x.strokeStyle = INK; x.lineWidth = 2.4; x.stroke();
    x.beginPath(); x.roundRect(-w / 2 + 1.2, -hh / 2 + 1.2, w - 2.4, hh - D - 1.5, 9); x.fillStyle = top; x.fill();
    x.save(); x.clip();
    if (q.face === 'wood') { x.strokeStyle = '#00000017'; x.lineWidth = 2; for (let r = 0; r < 4; r++) { const gy = -hh / 2 + 9 + r * (hh / 4); x.beginPath(); x.moveTo(-w / 2, gy); x.bezierCurveTo(-w / 6, gy - 5 + (i % 3) * 3, w / 6, gy + 6, w / 2, gy + 1); x.stroke(); } }
    if (q.face === 'tail') { x.lineCap = 'round'; const wag = Math.sin(S.time * (oreo.awake ? 26 : 3)) * 6; for (const [lw, col] of [[25, '#0f0e14'], [19, '#2b2a33']]) { x.beginPath(); x.moveTo(-w * 0.55, hh * 0.22); x.bezierCurveTo(-6, hh * 0.42, w * 0.34, hh * 0.16, 14 + wag, -hh * 0.16); x.strokeStyle = col; x.lineWidth = lw; x.stroke(); } x.beginPath(); x.arc(14 + wag, -hh * 0.16, 8.5, 0, 7); x.fillStyle = '#fffaf3'; x.fill(); }
    x.fillStyle = line; x.fillRect(-w / 2, -hh / 2, w, 4); x.restore();
    if (q.face === 'safe') { x.fillStyle = '#2f7f65'; x.font = `900 17px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(q.text, 0, -hh / 2 + 15); if (hh > 50) coin(x, 0, hh * 0.1, 7.5); }
    if (q.glow > 0) { x.beginPath(); x.roundRect(-w / 2, -hh / 2, w, hh, 10); x.fillStyle = `rgba(255,255,230,${q.glow * 0.7})`; x.fill(); }
    x.restore();
  }
  function draw(x) {
    // light on the tiles she can still choose
    tiles.forEach((q, i) => tile(x, q, i));
    const breath = oreo.hold ? 0.55 : 0.5 + 0.5 * Math.sin(S.time * 1.9), tw = oreo.twitch * Math.sin(S.time * 40) * 0.25;
    if (oreo.twitch > 0) oreo.twitch = Math.max(0, oreo.twitch - 0.03);
    if (oreo.awake) drawCat(x, { who: 'oreo', x: 198, y: 94 - oreo.up, s: 0.52, sq: oreo.sq.at, eyes: oreo.eyes, mouth: oreo.mouth, puffed: oreo.puffed, earL: oreo.eyes === 'angry' ? 0.5 : 0, earR: oreo.eyes === 'angry' ? 0.5 : 0, paws: oreo.puffed ? [0.9, 0.9] : [0, 0], tail: Math.sin(S.time * 9) * 0.6 });
    else {
      drawSleeper(x, { who: 'oreo', x: 204, y: 93, s: 0.74, breath, eyes: oreo.eyes, mouth: oreo.mouth, earR: tw, earL: -tw * 0.5 });
      if (oreo.bubble) { const r = 5 + breath * 9; x.beginPath(); x.arc(172 - r * 0.6, 70 - r * 0.2, r, 0, 7); x.fillStyle = '#d2efff88'; x.fill(); x.strokeStyle = '#ffffffcc'; x.lineWidth = 1.8; x.stroke(); x.beginPath(); x.arc(170 - r * 0.9, 67 - r * 0.5, r * 0.22, 0, 7); x.fillStyle = '#fff'; x.fill(); }
    }
    for (const z of zs) { const k = z.t / 2.2; x.save(); x.globalAlpha = Math.sin(Math.PI * k); x.translate(z.x + Math.sin(k * 7) * 9 + k * 26, z.y - k * 40 + 6); x.rotate(Math.sin(k * 6) * 0.25); inkText(x, 'Z', 0, 0, (10 + k * 13) * z.s, '#d2efff', 0.2); x.restore(); }
    for (const c of loot) { c.t += 0.016; const k = clamp(c.t / 0.42, 0, 1); if (c.t < 0 || k >= 1) continue; coin(x, lerp(c.x0, pix.x + 14, k), lerp(c.y0, pix.y - 26, k) - Math.sin(Math.PI * k) * 34, 6.5); }
    loot = loot.filter((c) => c.t < 0.42);
    if (!pix.gone) {
      shadow(x, pix.x, pix.y + 1, 20 * (1 - pix.up / 220), 0.35);
      if (pix.sack) { x.save(); x.translate(pix.x + (pix.flip ? 20 : -20), pix.y - pix.up - 24); x.scale(0.5 + pix.sack * 0.5, 0.5 + pix.sack * 0.5); x.beginPath(); x.moveTo(-5, -14); x.bezierCurveTo(-24, 2, -18, 20, 0, 20); x.bezierCurveTo(18, 20, 24, 2, 5, -14); x.lineTo(9, -20); x.lineTo(-9, -20); x.closePath(); x.fillStyle = '#c98a52'; x.fill(); x.strokeStyle = INK; x.lineWidth = 2.6; x.stroke(); coin(x, 0, 4, 7); x.restore(); }
      drawCat(x, { who: 'pixie', x: pix.x, y: pix.y - pix.up, s: pix.s, a: pix.a, sq: pix.sq.at, flip: pix.flip, eyes: pix.eyes === 'open' && blink < 0 ? 'closed' : pix.eyes, mouth: pix.mouth, paws: pix.paws, tail: Math.sin(S.time * 4) * 0.4, lookX: 0.4, lookY: -0.2 });
    }
  }
  function over(x) {
    spotlight(x, W, H, W / 2, H * 0.45, H * 0.62, clamp((S.zoom - 1.04) * 2, 0, 0.7));
    if (flash > 0 && !S.calm()) { x.fillStyle = `rgba(255,240,245,${flash * 0.8})`; x.fillRect(0, 0, W, H); }
    if (!oreo.awake && !busy) glow(x, 315, 40, 60, '#a9c8ff', 0.25);
  }
  function update() {
    take.disabled = busy || !bet || !safe;
    take.replaceChildren(...(bet && safe ? label('Sneak away with', Math.round(bet * tilesX(safe))) : ['Tap a tile to bet', ...label('', bet || ctx.chip).slice(1)]));
  }
  t.say('Tiptoe over the tiles.');
  return { ...t, refresh: () => { t.refresh(); update(); if (t.shown) S.start(() => t.shown); }, waiting: () => !!bet, leave() {} };
}
