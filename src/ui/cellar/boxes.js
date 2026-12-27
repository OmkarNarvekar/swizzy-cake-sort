// Mystery Boxes: open one present, then see what was in the other two.
// Each present keeps its colour and its pedestal for good, and they all shut again before the next pick.
import { sfx } from '../../core/audio.js';
import { btn } from '../casino/kit.js';
import { wrapBoxes } from '../../game/cellar/rules.js';
import { toyImage } from './art.js';
import { INK, clamp, coin, createStage, glow, inkText, lerp, rand, rays, shadow, wobble } from './engine.js';
import { createGame, label, xText } from './kit.js';

const W = 360, B = 84;                                  // a present is about B wide
const WRAP = [['#ff5d9e', '#c42c6c', '#ffe066', '#d9a81c'], ['#4fb3d9', '#2a7fa6', '#ffffff', '#c9dbe8'], ['#8b5bd6', '#5f36a3', '#8fe3c0', '#4fae8b']];

export function createBoxes(ctx) {
  const t = createGame(ctx, { id: 'boxes', title: 'Mystery Boxes', help: [
    'Tap a present to bet your chip and open it. The number inside times your bet is what comes back.',
    'Usually one present is a winner, one gives a little back and one is just crumbs.',
    'About one time in a hundred, a present holds x25.',
  ] });
  let H = 420, busy = false, hurry = null, leak = 0, dim = 0, rayK = 0, moths = [];
  const S = createStage({ W, label: 'Three presents', reduceMotion: () => ctx.save().settings.reduceMotion, step, draw, backdrop, resized: () => { H = S.H; } });
  t.mid.append(S.el);
  const again = btn('', () => pick(ctx.rng.int(3), true), 'cas-main');
  t.actions(again);
  const home = (i) => ({ x: W / 2 + (i - 1) * 112, y: H - (i === 1 ? 62 : 84) });
  // dy: off its pedestal; lid: 0 shut to 1 gone; x: what is inside once it is open
  const boxes = [0, 1, 2].map((i) => ({ i, dy: 0, s: 1, a: 0, sq: wobble(0, 380, 12), lid: 0, dir: 1, open: false, mine: false, x: 0, rise: wobble(0, 170, 11) }));
  boxes.forEach((b, i) => { b.el = S.area(`Present ${i + 1}`, () => { const p = home(i); return [p.x - 54, p.y - 116, 108, 150]; }, () => pick(i)); });

  function step(dt, real) {
    for (const b of boxes) { b.sq.step(dt); b.rise.step(dt); }
    dim = lerp(dim, leak > 0 ? 1 : 0, 1 - Math.exp(-real * 7));
    for (const m of moths) { m.t += dt; m.x += Math.sin(m.t * 5) * 60 * dt + m.vx * dt; m.y -= 46 * dt; } moths = moths.filter((m) => m.t < 3);
  }
  const at = (b) => { const p = home(b.i); return { x: p.x, y: p.y + b.dy }; };

  /** A tap: opens a shut present. While the opened ones are on show it shuts them early, and `then` goes on to open one. */
  function pick(i, then = false) { if (hurry) hurry(then ? i : -1); else open(i); }
  /** What was inside sinks back, then the lids fly home. */
  async function close() {
    sfx.play('whoosh'); for (const b of boxes) b.rise.to = 0;
    await S.run(0.24);
    const ray = rayK;
    await Promise.all(boxes.map(async (b, n) => {
      const s = b.s; await S.run(n * 0.07);
      await S.run(0.34, (k) => { b.lid = 1 - k; b.s = lerp(s, 1, k); if (b.mine) rayK = ray * (1 - k); });
      Object.assign(b, { open: false, mine: false }); b.rise.at = b.rise.v = 0; land(b, 5);
    }));
  }
  function land(b, v) { const p = at(b); b.sq.v = v; sfx.play('land'); S.jolt(3); S.puff(6, { x: p.x, y: p.y }, { up: true, v: 90, flat: 0.5, r: 5, life: 0.4, w: B }); }
  function lift(b, x, mine) {
    const p = at(b); b.open = true; b.mine = mine; b.x = x; b.dir = b.i === 1 ? (Math.random() < 0.5 ? -1 : 1) : b.i - 1; b.sq.v = 9; b.rise.to = 1;
    S.run(mine ? 0.7 : 0.4, (k) => { b.lid = k; });
    S.puff(mine ? 26 : 7, { x: p.x, y: p.y - 66 }, { kind: 'paper', up: true, v: mine ? 300 : 150, g: 520, r: 4, life: 1, cols: [WRAP[b.i][0], WRAP[b.i][2], '#fff'] });
  }

  async function open(i) {
    if (busy) return;
    const bet = ctx.bet(t); if (!bet) return;
    busy = S.busy = true; update();
    const inside = wrapBoxes(ctx.rng), x = inside[i], r = ctx.pay(t, bet, x), b = boxes[i], p = home(i);
    t.say('Shake, shake…');
    // it hops, swells and strains at its lid; the same show whatever is inside
    b.sq.v = 6;
    sfx.play('boing', { p: 1.1 }); await S.run(0.08); leak = 0.01;
    await S.run(0.26, (k) => { b.dy = -Math.sin(Math.PI * k) * 60; b.s = 1 + 0.42 * k; b.a = Math.sin(Math.PI * 2 * k) * 0.14; });
    b.a = 0; land(b, 9);
    S.focus(1.18, p.x, p.y - 64, 3);
    for (let n = 0; n < 3; n++) { sfx.play('knock'); b.sq.v = -5 - n * 2; const s = n % 2 ? 1 : -1; await S.run(0.17, (k) => { b.a = Math.sin(k * Math.PI * 3) * (0.05 + n * 0.03) * s; b.dy = -Math.sin(Math.PI * k) * (5 + n * 6); leak = (n + k) / 3; }); S.puff(4, { x: p.x, y: p.y - 92 }, { kind: 'star', up: true, v: 110, g: 0, r: 6, life: 0.4, cols: ['#ffe066', '#fff'], w: 90 }); }
    b.a = 0; S.slow(0.4); S.focus(1.4, p.x, p.y - 64, 8); sfx.play('almost'); b.sq.to = 0.24;
    await S.run(0.13); S.slow(1); b.sq.to = 0;
    // bang
    leak = 0; lift(b, x, true); S.hitStop(0.07); S.focus(1, W / 2, H / 2, 10); S.jolt(x > 2.5 ? 18 : x > 1 ? 11 : 5); sfx.play('boom'); S.ring({ x: p.x, y: p.y - 74 }, 150, '#fff', 0.4);
    const top = { x: p.x, y: p.y - 84 };
    if (x > 1) {
      S.run(0.4, (k) => { rayK = k; }); sfx.play('tada'); S.puff(x > 2.5 ? 70 : 34, top, { kind: 'coin', dir: -Math.PI / 2, spread: 1.3, v: 420, g: 900, r: 8, life: 1.5, wait: 0.5 }); S.confetti(top, x > 2.5 ? 100 : 36, { up: true });
      if (x >= 25) sfx.play('honk');
    } else if (x) { sfx.play('coin'); S.puff(x === 1 ? 8 : 4, top, { kind: 'coin', dir: -Math.PI / 2, spread: 0.7, v: 260, g: 800, r: 7, life: 1.1 }); }
    else { sfx.play('bloop'); S.puff(16, top, { kind: 'crumb', up: true, v: 130, g: 600, r: 4, life: 1, cols: ['#c98a52', '#e0b07a', '#8a5a34'] }); S.puff(9, top, { v: 60, r: 11, life: 0.9, g: -20 }); moths.push({ x: p.x, y: p.y - 92, t: 0, vx: rand(-14, 14) }); }
    r.reveal(x ? `${xText(x)}! ${ctx.outcome(r)}` : `Just crumbs. ${ctx.outcome(r)}`);
    await S.run(0.62);
    for (const k of [0, 1, 2]) if (k !== i) { lift(boxes[k], inside[k], false); sfx.play('pop', { combo: k + 1 }); await S.run(0.12); }
    await S.run(0.2);
    // time to look, or a tap to move on; then they shut, ready for the next pick
    const next = await new Promise((go) => { hurry = go; update(); S.run(2.2).then(() => go(-1)); });
    hurry = null; update();
    await close();
    busy = S.busy = false; update();
    if (next >= 0 && t.shown) open(next);
  }

  // ---------- drawing ----------
  function backdrop(c) {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#243a7a'); g.addColorStop(0.7, '#6a3f98'); g.addColorStop(1, '#4a2470'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 34; i++) { c.fillStyle = ['#ffffff16', '#ffe06620', '#ff8fb120'][i % 3]; c.beginPath(); c.arc((i * 71) % W, (i * 47) % (H - 60), 3 + (i % 5) * 2.4, 0, 7); c.fill(); }
    // bunting
    c.strokeStyle = '#ffffff80'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 8); c.quadraticCurveTo(W / 2, 46, W, 8); c.stroke();
    for (let i = 0; i < 10; i++) { const k = (i + 0.5) / 10, bx = k * W, by = 8 + 38 * 2 * k * (1 - k); c.beginPath(); c.moveTo(bx - 12, by - 1); c.lineTo(bx + 12, by - 1); c.lineTo(bx, by + 21); c.closePath(); c.fillStyle = ['#ff5d9e', '#ffe066', '#8fe3c0', '#8fd3ff'][i % 4]; c.fill(); }
    c.fillStyle = '#331a52'; c.fillRect(0, H - 44, W, 44);
    for (const i of [0, 2, 1]) { const p = home(i); c.beginPath(); c.moveTo(p.x - 46, p.y); c.lineTo(p.x + 46, p.y); c.lineTo(p.x + 40, H + 4); c.lineTo(p.x - 40, H + 4); c.closePath(); const pg = c.createLinearGradient(p.x - 46, 0, p.x + 46, 0); pg.addColorStop(0, '#fff'); pg.addColorStop(0.5, '#f0dcf5'); pg.addColorStop(1, '#a98cc4'); c.fillStyle = pg; c.fill(); c.strokeStyle = INK; c.lineWidth = 2.6; c.stroke(); c.beginPath(); c.ellipse(p.x, p.y, 52, 10, 0, 0, 7); c.fillStyle = '#fff'; c.fill(); c.stroke(); }
  }
  function bow(x, col, dark) { for (const s of [-1, 1]) { x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(s * 12, -24, s * 36, -22, s * 30, -6); x.bezierCurveTo(s * 28, 4, s * 12, 3, 0, 0); x.fillStyle = col; x.fill(); x.stroke(); x.beginPath(); x.moveTo(s * 5, -4); x.quadraticCurveTo(s * 16, -12, s * 22, -9); x.strokeStyle = dark; x.lineWidth = 2; x.stroke(); x.strokeStyle = INK; x.lineWidth = 2.8; } x.beginPath(); x.arc(0, -3, 6, 0, 7); x.fillStyle = col; x.fill(); x.stroke(); }
  function present(x, b) {
    const [col, dark, rib, ribD] = WRAP[b.i], p = at(b), idle = b.open || busy ? 0 : Math.max(0, Math.sin(S.time * 2.4 - b.i * 1.1)) ** 6, q = clamp(b.sq.at, -0.35, 0.45), hw = B / 2 - 4, hh = 56;
    x.save(); x.translate(p.x, p.y - 3 - idle * 7); x.rotate(b.a); x.scale(b.s * (1 + q * 0.5), b.s * (1 - q)); x.lineJoin = 'round';
    if (b.open) {
      // the dark inside, then whatever comes up out of it
      x.beginPath(); x.ellipse(0, -hh, hw, 9, 0, 0, 7); x.fillStyle = '#2a1440'; x.fill(); x.strokeStyle = INK; x.lineWidth = 2.8; x.stroke();
      const up = b.rise.at, big = b.mine ? 1 : 0.8; x.save(); x.beginPath(); x.rect(-200, -400, 400, 400 - hh + 6); x.clip(); x.translate(0, -hh + 34 - up * 66 + (b.mine ? Math.sin(S.time * 3) * 3 : 0)); x.scale(big, big);
      if (b.x >= 25) { const w = toyImage('swan'); glow(x, 0, 0, 66, '#ffe066', 0.9); if (w.ready) x.drawImage(w.cv, -36, -40, 72, 75); }
      else if (b.x > 1) { for (const [cx, cy] of [[-15, 9], [15, 9], [0, 7], [-8, -4], [9, -4], [0, -15]]) coin(x, cx, cy, 13); }
      else if (b.x) { coin(x, 0, 2, b.x === 1 ? 17 : 12); }
      else { x.fillStyle = '#c98a52'; for (const [cx, cy, r] of [[-13, 8, 5], [2, 4, 7], [14, 9, 4], [-3, 13, 4]]) { x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); x.lineWidth = 1.6; x.stroke(); } }
      x.restore();
    }
    // body, side shade, ribbon
    x.beginPath(); x.roundRect(-hw, -hh, hw * 2, hh, [3, 3, 9, 9]); x.fillStyle = col; x.fill(); x.save(); x.clip(); x.fillStyle = '#ffffff26'; for (let i = 0; i < 9; i++) { x.beginPath(); x.arc(-hw + 8 + ((i * 27) % (hw * 2)), -hh + 9 + ((i * 19) % hh), 3.4, 0, 7); x.fill(); } x.fillStyle = dark; x.globalAlpha *= 0.55; x.fillRect(hw - 13, -hh, 14, hh); x.fillRect(-hw, -hh, hw * 2, 7); x.restore();
    x.fillStyle = rib; x.fillRect(-9, -hh, 18, hh); x.fillStyle = ribD; x.fillRect(5, -hh, 4, hh); x.beginPath(); x.roundRect(-hw, -hh, hw * 2, hh, [3, 3, 9, 9]); x.strokeStyle = INK; x.lineWidth = 2.8; x.stroke();
    // lid: shut, straining with light underneath, or on its way out
    const k = b.lid, crack = b.s > 1 ? leak : 0;
    if (k < 1) {
      if (crack) { for (let i = 0; i < 9; i++) { const a = -Math.PI * (0.08 + (i / 8) * 0.84), len = (26 + ((i * 37) % 30)) * crack * (0.8 + Math.sin(S.time * 24 + i * 2) * 0.2); x.beginPath(); x.moveTo(-hw + (i / 8) * hw * 2 - 4, -hh); x.lineTo(-hw + (i / 8) * hw * 2 + Math.cos(a) * len, -hh + Math.sin(a) * len - 12); x.lineTo(-hw + (i / 8) * hw * 2 + 4, -hh); x.fillStyle = '#fff3a8cc'; x.fill(); } }
      x.save(); x.globalAlpha *= clamp((1 - k) * 3, 0, 1); x.translate(b.dir * 120 * k, -hh - crack * 6 + (-190 * k + 210 * k * k)); x.rotate(b.dir * k * 5 + (crack ? Math.sin(S.time * 50) * 0.03 * crack : 0));
      x.beginPath(); x.roundRect(-hw - 6, -17, hw * 2 + 12, 19, 5); x.fillStyle = col; x.fill(); x.fillStyle = '#ffffff40'; x.fillRect(-hw - 4, -15, hw * 2 + 8, 4); x.fillStyle = rib; x.fillRect(-10, -17, 20, 19); x.beginPath(); x.roundRect(-hw - 6, -17, hw * 2 + 12, 19, 5); x.strokeStyle = INK; x.lineWidth = 2.8; x.stroke(); x.translate(0, -17); bow(x, rib, ribD); x.restore();
    }
    if (b.open) { x.translate(0, -hh / 2 + 2); const s = clamp(b.rise.at, 0, 1.3); x.scale(s, s); inkText(x, b.x ? xText(b.x) : 'Crumbs', 0, 0, b.x ? (b.mine ? 30 : 24) : 17, b.mine && b.x > 1 ? '#ffe066' : '#fff'); }
    x.restore();
  }
  function draw(x) {
    const mine = boxes.find((b) => b.mine || b.s > 1), rest = boxes.filter((b) => b !== mine);
    for (const b of rest) { shadow(x, at(b).x, Math.max(at(b).y, home(b.i).y - 24), 40, 0.25); present(x, b); }
    if (dim > 0.01) { x.fillStyle = `rgba(18,6,36,${dim * 0.62})`; x.fillRect(-20, -20, W + 40, H + 40); }
    if (mine) {
      const p = at(mine);
      if (rayK > 0) rays(x, p.x, p.y - 100, H, rayK * 0.75, S.calm() ? 0 : S.time * 0.6);
      if (leak > 0 || rayK > 0) glow(x, p.x, p.y - 84, 150, '#fff0a0', leak * 0.8 + rayK * 0.6);
      shadow(x, p.x, home(mine.i).y + 4, 58, 0.35); present(x, mine);
    }
    for (const m of moths) { x.save(); x.translate(m.x, m.y); x.globalAlpha = Math.min(1, (3 - m.t) * 2); const f = Math.abs(Math.sin(m.t * 22)); x.fillStyle = '#d9cbb8'; x.strokeStyle = INK; x.lineWidth = 1.8; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(s * 7 * f, -2, 8 * f + 1, 7, s * 0.5, 0, 7); x.fill(); x.stroke(); } x.beginPath(); x.ellipse(0, 0, 2.6, 7, 0, 0, 7); x.fillStyle = '#8a6f5a'; x.fill(); x.stroke(); x.restore(); }
  }
  function update() { boxes.forEach((b) => { b.el.disabled = busy && !hurry; }); again.disabled = busy && !hurry; again.replaceChildren(...label('Pick one for me', ctx.chip)); }
  toyImage('swan');
  t.say('Pick a present, any present.');
  return { ...t, refresh: () => { t.refresh(); update(); if (t.shown) S.start(() => t.shown); }, leave() {} };
}
