// Cake Tower: one tap, one more layer. Take the prize any time, or lose it when the tower topples.
// The tower is one bendy spring; every layer is jelly on top of it, and the camera climbs out of the cellar to the stars.
import { sfx } from '../../core/audio.js';
import { btn } from '../casino/kit.js';
import { addLayer, towerTop, towerX } from '../../game/cellar/rules.js';
import { INK, clamp, createStage, glow, inCubic, lerp, pill, rand, rays, shadow, wobble } from './engine.js';
import { createGame, label, xText } from './kit.js';
import { drawCat } from './puppets.js';
import { h } from '../dom.js';

const W = 360, LH = 36, BASE = 30;                        // layer height, and the stand's distance from the bottom
const FROST = [['#ff8fb1', '#ffc4d6'], ['#ffe066', '#fff3b0'], ['#8fe3c0', '#cdf7e5'], ['#8fd3ff', '#d2efff'], ['#d3b6ff', '#ebdcff'], ['#ffb877', '#ffdcb8']];
const SPRINKLE = ['#ff5d9e', '#fff', '#5b7bff', '#2bb99a', '#ffc93c'];
const width = (i) => 196 - i * 9;

export function createTower(ctx) {
  const t = createGame(ctx, { id: 'tower', title: 'Cake Tower', help: [
    'Each tap stacks another layer and raises the prize. Take it whenever you like.',
    'If the tower topples, the bet is gone. The first layer never falls.',
    'Every layer is a little shakier than the last: the second holds 85 times in 100, the twelfth 60 in 100.',
    `Twelve layers finish the cake and pay ${xText(towerX(towerTop))}.`,
  ] });
  let H = 420;
  const S = createStage({ W, label: 'A cake tower with Pixie on top', reduceMotion: () => ctx.save().settings.reduceMotion, step, draw, over, resized: () => { H = S.H; }, onTap: () => stackOne() });
  t.mid.append(S.el);
  const take = btn('', () => cash(), 'mint cas-main'), add = btn('', () => stackOne(), 'cas-main');
  t.actions(take, add);

  let bet = 0, layers = 0, busy = false;
  let stack = [], falling = null, debris = [], gold = 0;  // standing layers, the one in the air, the wreck, cash-out shine
  const bend = wobble(0, 60, 2.4), view = { y: 0, z: 1, alt: 0 }, cat = { up: 0, sq: wobble(0, 300, 13), eyes: 'open', mouth: 'w', arms: 0, x: 0, y: null, a: 0, hat: 0, cheer: 0 };
  let want = { y: 0, z: 1, alt: 0 }, leanAway = 0, blink = 2;

  // ---------- motion ----------
  const height = () => stack.length * LH;
  /** How far the tower leans at a height, and the angle there. */
  const lean = (up) => { const b = bend.at + leanAway; return { x: (b * up * up) / 330, a: (b * up * 2) / 330 }; };
  function step(dt, real) {
    const n = stack.length;
    bend.stiff = 70 / (1 + n * 0.22); bend.to = Math.sin(S.time * 1.7) * 0.004 * n * (S.calm() ? 0.3 : 1); bend.step(dt);
    for (const l of stack) l.sq.step(dt);
    cat.sq.step(dt);
    if ((blink -= dt) < -0.12) blink = rand(1.5, 4);
    const f = 1 - Math.exp(-real * 5);
    view.y = lerp(view.y, want.y, f); view.z = lerp(view.z, want.z, f); view.alt = lerp(view.alt, want.alt, f);
    for (const d of debris) {
      d.vy += 1700 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.a += d.spin * dt; d.sq.step(dt);
      const rest = -LH / 2 + (d.gone ? 900 : 0);
      if (d.y > rest && d.vy > 0) {
        if (d.vy > 220) { sfx.play('pap', { p: 0.5 + Math.random() * 0.4 }); S.puff(7, screen(d.x, d.y + 14), { kind: 'crumb', up: true, v: 210, g: 700, r: 5, life: 0.8, cols: [d.col[0], '#c98a52', '#fff3dc'] }); S.jolt(4); d.sq.v += 5; }
        d.y = rest; d.vy *= -0.3; d.vx *= 0.6; d.spin = (Math.round(d.a / Math.PI) * Math.PI - d.a) * 9;
      }
    }
  }
  /** Tower space (0,0 at the stand, y up is negative) to stage space, for particles. */
  const screen = (tx, ty) => ({ x: W / 2 + tx * view.z, y: H - BASE + (ty + view.y) * view.z });
  function follow() {
    const room = H - BASE - 62 - 84;                      // keep the top and the cat in view, with air above them
    want = { y: Math.max(0, height() - room), z: 1, alt: stack.length };
  }
  const topAt = () => { const l = lean(height()); return { x: l.x + (stack.at(-1)?.dx || 0), y: -height(), a: l.a }; };

  async function stackOne() {
    if (busy) return;
    if (!bet) { const b = ctx.bet(t); if (!b) return; bet = b; await clear(); }
    busy = S.busy = true; update();
    const holds = addLayer(layers, ctx.rng), n = stack.length, dir = Math.random() < 0.5 ? -1 : 1;
    const l = { col: FROST[n % FROST.length], w: width(n), dx: rand(-4, 4), sq: wobble(0, 420, 13), seed: Math.random() * 99, tag: xText(towerX(n + 1)), shine: 0 };
    // Pixie crouches and springs; the new layer slides in under her
    cat.sq.v = 5; await S.run(0.09);
    sfx.play('boing', { p: 1.1 + n * 0.05 }); cat.arms = 1; cat.eyes = 'wide';
    falling = { l, y: -260, a: dir * 0.3 };
    want.y += LH * 0.6;
    S.run(0.44, (k) => { cat.up = Math.sin(Math.PI * k) * 74 + LH * Math.min(1, k * 2); });
    await S.run(0.25, (k) => { falling.y = lerp(-300, 0, k); falling.a = dir * 0.3 * (1 - k); }, inCubic);
    // contact
    falling = null; stack.push(l); cat.up -= LH;
    S.hitStop(0.05); S.jolt(4 + n * 0.5); sfx.play('thump'); sfx.play('pop', { combo: n + 1 });
    stack.forEach((q, i) => { q.sq.v += 7 * 0.82 ** (n - i); });
    bend.v += dir * (0.1 + n * 0.028);
    const at = topAt();
    for (const s of [-1, 1]) S.puff(7, screen(at.x + (s * l.w) / 2, at.y + LH), { dir: s > 0 ? -0.3 : Math.PI + 0.3, spread: 0.9, v: 170, r: 5, g: 160, life: 0.55, cols: [l.col[0], l.col[1], '#fff'] });
    S.ring(screen(at.x, at.y + LH / 2), l.w * 0.62, '#ffffffcc', 0.35);
    follow();
    await S.run(0.19); cat.up = 0; cat.sq.v = 8; sfx.play('land'); bend.v += dir * 0.03;
    // will it hold? It teeters the same way whether it will or not
    const nerve = clamp((n - 1) / 8, 0, 1);
    if (n > 0) {
      const p = screen(at.x, at.y);
      S.slow(lerp(0.75, 0.42, nerve)); S.focus(1.1 + nerve * 0.28, p.x, p.y + 20); sfx.play(n > 4 ? 'almost' : 'creak');
      cat.arms = 1; bend.v += dir * (0.16 + nerve * 0.2);
      await S.run(0.2 + nerve * 0.16);
      S.slow(1);
    }
    if (!holds) return topple(dir);
    S.focus(); layers++; cat.arms = 0; cat.eyes = n > 3 ? 'happy' : 'open'; bend.v *= 0.35;
    const p = screen(at.x, at.y);
    if (n > 0) { S.shout(l.tag, clamp(p.x + (dir > 0 ? -1 : 1) * 104, 60, 300), Math.max(60, p.y + 6), { size: 26 + n * 1.6, col: n > 6 ? '#ff8fb1' : '#ffe066' }); S.puff(5 + n, p, { kind: 'star', v: 150, g: 0, r: 6, life: 0.5, cols: ['#ffe066', '#fff'] }); }
    if (layers === towerTop) { busy = false; t.say('The whole cake!'); await cash(); return; }
    t.say(layers === 1 ? 'Safe so far. One more layer?' : `${layers} layers. One more is ${xText(towerX(layers + 1))}.`);
    busy = S.busy = false; update();
  }

  async function topple(dir) {
    const r = ctx.pay(t, bet, 0); bet = 0;
    cat.eyes = 'wide'; cat.mouth = 'shout'; sfx.play('longmeow', { p: 1.25 });
    S.focus();
    await S.run(0.34, (k) => { leanAway = dir * 0.62 * k; }, inCubic);
    // every layer becomes its own falling thing
    sfx.play('smash'); S.jolt(9);
    debris = stack.map((l, i) => { const q = lean((i + 0.5) * LH); return { ...l, x: q.x + l.dx, y: -(i + 0.5) * LH, a: q.a, vx: dir * (40 + i * 26) + rand(-60, 60), vy: rand(-160, -40) - i * 10, spin: dir * rand(1, 5) }; });
    const c0 = topAt(); stack = []; leanAway = 0; bend.at = bend.v = 0;
    want = { y: 0, z: 1, alt: 0 };
    // Pixie sails off, lands on her feet, and wears some of it
    const to = clamp(c0.x + dir * 40, -120, 120), drop = 0.5 + layers * 0.035;
    await S.run(drop, (k) => { cat.x = lerp(c0.x, to, k); cat.y = lerp(c0.y, 0, k * k) - Math.sin(Math.PI * k) * 60; cat.a = dir * k * Math.PI * 2; });
    cat.a = 0; cat.y = 0; cat.sq.v = 12; cat.arms = 0; cat.hat = 1; cat.eyes = 'x'; cat.mouth = 'w'; sfx.play('splash'); S.jolt(6);
    S.puff(18, screen(to, -40), { kind: 'crumb', up: true, v: 260, g: 700, r: 5, life: 0.9, cols: ['#ff8fb1', '#fff', '#8fd3ff', '#c98a52'] });
    r.reveal(`Splat! ${ctx.outcome(r)}`);
    await S.run(0.55); cat.eyes = 'closed'; sfx.play('sneeze'); await S.run(0.3); cat.eyes = 'open'; cat.mouth = 'blep';
    busy = S.busy = false; layers = 0; update();
  }

  async function cash() {
    if (busy || !bet) return;
    busy = S.busy = true; update();
    const x = towerX(layers), r = ctx.pay(t, bet, x), n = stack.length; bet = 0;
    // pull back to show the whole cake, then light it from the bottom up
    const z = Math.min(1, (H - BASE - 20) / (n * LH + 86)); want = { y: 0, z, alt: n * 0.8 };
    S.focus(); cat.eyes = 'happy'; cat.mouth = 'grin';
    await S.run(0.35);
    for (let i = 0; i < n; i++) { const l = stack[i]; l.sq.v = -6; S.run(0.5, (k) => { l.shine = 1 - k; }); sfx.play('hop', { i }); S.puff(4, screen(l.dx, -(i + 0.5) * LH), { kind: 'star', v: 190, g: 0, r: 6, life: 0.5, cols: ['#ffe066', '#fff'], w: l.w * z }); await S.run(0.07); }
    cat.cheer = 1; cat.arms = 1; S.run(0.4, (k) => { gold = k; });
    if (x > 1) { sfx.play('tada'); S.jolt(5); S.confetti({ x: W / 2, y: H - 20 }, 24 + n * 6, { w: 200 }); const top = H - BASE - (n * LH + 86) * z; S.shout(xText(x), W / 2, top > 84 ? top - 34 : H * 0.45, { size: 58 + n * 2, life: 1.6, front: true, tilt: -0.06 }); }
    r.reveal(layers === 1 ? 'You kept your bet.' : `${layers} layers! ${ctx.outcome(r)}`);
    await S.run(0.5);
    busy = S.busy = false; layers = 0; update();
  }

  /** Sweeps the last round away. */
  async function clear() {
    layers = 0; busy = S.busy = true; update();
    S.run(0.2, (k) => { gold = Math.min(gold, 1 - k); });
    if (stack.length || debris.length) {
      sfx.play('whoosh');
      debris = [...debris, ...stack.map((l, i) => ({ ...l, x: l.dx, y: -(i + 0.5) * LH, a: 0, vx: 0, vy: 0, spin: 0 }))];
      for (const d of debris) Object.assign(d, { gone: true, vx: (d.x || 1) > 0 ? rand(200, 520) : rand(-520, -200), vy: rand(-420, -200), spin: rand(-8, 8) });
      const x0 = cat.y == null ? 0 : cat.x, y0 = cat.y == null ? -height() : cat.y; stack = []; cat.y = y0; cat.hat = 0;
      want = { y: 0, z: 1, alt: 0 };
      await S.run(0.32, (k) => { cat.x = lerp(x0, 0, k); cat.y = lerp(y0, 0, k) - Math.sin(Math.PI * k) * 40; });
      setTimeout(() => { debris = debris.filter((d) => !d.gone); }, 700);
    }
    Object.assign(cat, { y: null, x: 0, a: 0, up: 0, arms: 0, cheer: 0, hat: 0, eyes: 'open', mouth: 'w' }); bend.at = bend.v = 0;
    busy = S.busy = false;
  }

  // ---------- drawing ----------
  /** The way up: cellar wall, the floorboards, dusk, and then the stars. */
  function sky(x) {
    const up = view.alt * 66;
    const mix = clamp((up - 190) / 420, 0, 1), g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, up < 190 ? '#5b2a55' : `rgb(${lerp(124, 14, mix)},${lerp(76, 12, mix)},${lerp(150, 52, mix)})`); g.addColorStop(1, up < 190 ? '#8a4560' : `rgb(${lerp(255, 78, mix)},${lerp(150, 44, mix)},${lerp(140, 130, mix)})`);
    x.fillStyle = g; x.fillRect(-10, -10, W + 20, H + 20);
    if (up > 230) for (let i = 0; i < 46; i++) { const tw = 0.5 + 0.5 * Math.sin(S.time * 2.4 + i * 1.7); x.globalAlpha = clamp((up - 260 + (i % 9) * 14) / 160, 0, 1) * (0.35 + tw * 0.65); x.fillStyle = i % 5 ? '#fff' : '#ffe9a8'; x.beginPath(); x.arc((i * 83) % W, ((i * 57) % (H + 40)) + ((up * 0.22) % 60) - 30, i % 7 ? 1.4 : 2.6, 0, 7); x.fill(); } x.globalAlpha = 1;
    const at = (h0) => H - BASE - h0 + up;                  // where something this high up sits right now
    // clouds, moon, a ringed planet
    for (const [cx, h0, s] of [[60, 470, 1], [300, 520, 1.2], [180, 600, 0.8], [330, 660, 0.9]]) { const y = at(h0); if (y < -40 || y > H + 40) continue; x.fillStyle = '#ffffff59'; for (const [dx, dy, r] of [[-22, 0, 14], [0, -8, 19], [22, 0, 15]]) { x.beginPath(); x.arc(cx + dx * s + Math.sin(S.time * 0.3 + h0) * 8, y + dy * s, r * s, 0, 7); x.fill(); } }
    let y = at(790); if (y > -60) { glow(x, 290, y, 90, '#fff3b8', 0.4); x.beginPath(); x.arc(290, y, 30, 0, 7); x.fillStyle = '#fff3c4'; x.fill(); x.fillStyle = '#efd98c'; for (const [a, b, r] of [[-9, -6, 6], [8, 8, 8], [10, -12, 4]]) { x.beginPath(); x.arc(290 + a, y + b, r, 0, 7); x.fill(); } }
    y = at(980); if (y > -60) { x.save(); x.translate(62, y); x.rotate(-0.35); x.beginPath(); x.arc(0, 0, 20, 0, 7); x.fillStyle = '#ff8fb1'; x.fill(); x.beginPath(); x.ellipse(0, 0, 36, 8, 0, 0, 7); x.strokeStyle = '#ffe066'; x.lineWidth = 4; x.stroke(); x.beginPath(); x.arc(0, 0, 20, Math.PI, 0); x.fillStyle = '#ff8fb1'; x.fill(); x.restore(); }
    // cellar: bricks, a shelf of jars, a lamp, and the floorboards she climbs through
    const roof = at(420);
    if (roof < H + 30) {
      x.save(); x.beginPath(); x.rect(-10, roof, W + 20, H - roof + 20); x.clip();
      const b = x.createLinearGradient(0, roof, 0, H); b.addColorStop(0, '#5b2a55'); b.addColorStop(1, '#94506a'); x.fillStyle = b; x.fillRect(-10, roof, W + 20, H - roof + 20);
      x.strokeStyle = '#ffffff14'; x.lineWidth = 2; for (let r = 0; r < 18; r++) { const by = at(r * 26); x.beginPath(); x.moveTo(0, by); x.lineTo(W, by); for (let k = 0; k < 7; k++) { const bx = k * 62 + (r % 2) * 31; x.moveTo(bx, by); x.lineTo(bx, by - 26); } x.stroke(); }
      const sh = at(228); x.fillStyle = '#6e3f2a'; x.fillRect(0, sh, 82, 8); x.fillRect(W - 82, sh, 82, 8);
      [[18, '#ff8fb1'], [44, '#8fe3c0'], [68, '#ffe066'], [W - 64, '#8fd3ff'], [W - 36, '#ffb877'], [W - 13, '#d3b6ff']].forEach(([jx, col]) => { x.beginPath(); x.roundRect(jx - 10, sh - 26, 20, 26, 5); x.fillStyle = '#ffffff30'; x.fill(); x.beginPath(); x.roundRect(jx - 8, sh - 17, 16, 15, 4); x.fillStyle = col; x.fill(); x.fillStyle = '#c98a52'; x.fillRect(jx - 9, sh - 30, 18, 5); });
      const ly = at(330); x.strokeStyle = INK; x.lineWidth = 2.5; x.beginPath(); x.moveTo(300, roof); x.lineTo(300, ly); x.stroke(); glow(x, 300, ly + 10, 110, '#ffe9a8', 0.5 + Math.sin(S.time * 3) * 0.04); x.beginPath(); x.moveTo(282, ly + 8); x.lineTo(318, ly + 8); x.lineTo(308, ly - 8); x.lineTo(292, ly - 8); x.closePath(); x.fillStyle = '#ff5d9e'; x.fill(); x.stroke();
      x.restore();
      x.fillStyle = '#7a4526'; x.fillRect(-10, roof - 14, 110, 20); x.fillRect(W - 100, roof - 14, 110, 20); x.fillStyle = '#a7683d'; x.fillRect(-10, roof - 14, 110, 7); x.fillRect(W - 100, roof - 14, 110, 7);
    }
  }
  function layer(x, l, cx, cy, a) {
    const w = l.w, sq = l.sq.at;
    x.save(); x.translate(cx, cy); x.rotate(a); x.translate(0, LH / 2); x.scale(1 + sq * 0.6, 1 - sq); x.translate(0, -LH / 2);
    const hw = w / 2, hh = LH / 2;
    x.beginPath(); x.roundRect(-hw, -hh, w, LH, 9); const g = x.createLinearGradient(-hw, 0, hw, 0); g.addColorStop(0, '#e0a468'); g.addColorStop(0.25, '#d39355'); g.addColorStop(1, '#a9683a'); x.fillStyle = g; x.fill();
    x.fillStyle = '#fff3dc'; x.fillRect(-hw + 2, 5, w - 4, 5); x.fillStyle = l.col[0]; x.fillRect(-hw + 2, 7, w - 4, 2);
    // frosting with drips
    x.beginPath(); x.moveTo(-hw, -hh + 9); x.quadraticCurveTo(-hw, -hh, -hw + 9, -hh); x.lineTo(hw - 9, -hh); x.quadraticCurveTo(hw, -hh, hw, -hh + 9); x.lineTo(hw, -2);
    const k = Math.round(w / 21); for (let i = 0; i < k; i++) { const x1 = hw - (w * (i + 0.5)) / k, x2 = hw - (w * (i + 1)) / k, d = 3 + (((l.seed + i * 3.7) % 5)) + sq * 14; x.quadraticCurveTo(x1 + 7, d + 4, x1, d); x.quadraticCurveTo(x1 - 7, -6, x2, -4); }
    x.closePath(); const f = x.createLinearGradient(0, -hh, 0, 4); f.addColorStop(0, l.col[1]); f.addColorStop(0.5, l.col[0]); x.fillStyle = f; x.fill();
    x.beginPath(); x.roundRect(-hw + 8, -hh + 3, w * 0.42, 3.4, 2); x.fillStyle = '#ffffffb0'; x.fill();
    for (let i = 0; i < w / 13; i++) { const sx = -hw + 10 + ((i * 29 + l.seed * 7) % (w - 20)), sy = -hh + 7 + ((i * 11) % 8); if (Math.abs(sx) < 24) continue; x.save(); x.translate(sx, sy); x.rotate(i * 1.9); x.fillStyle = SPRINKLE[i % 5]; x.fillRect(-3.4, -1.2, 6.8, 2.4); x.restore(); }
    x.beginPath(); x.roundRect(-hw, -hh, w, LH, 9); x.strokeStyle = INK; x.lineWidth = 2.8; x.stroke();
    if (l.shine > 0) { x.fillStyle = `rgba(255,255,230,${l.shine * 0.8})`; x.fill(); }
    pill(x, 0, 0, l.tag, 12.5); x.restore();
  }
  function draw(x) {
    sky(x);
    if (gold > 0) rays(x, W / 2, H * 0.42, H, 0.55 * gold, S.calm() ? 0 : S.time * 0.4);
    x.save(); x.translate(W / 2, H - BASE); x.scale(view.z, view.z); x.translate(0, view.y);
    // the stand and the floor it is on
    x.fillStyle = '#4a2136'; x.fillRect(-W * 2, 12, W * 4, 400); x.fillStyle = '#6b3350'; x.fillRect(-W * 2, 12, W * 4, 4); shadow(x, 0, 16, 130, 0.4);
    x.beginPath(); x.moveTo(-20, 0); x.lineTo(-34, 16); x.lineTo(34, 16); x.lineTo(20, 0); x.fillStyle = '#e8d6c4'; x.fill(); x.strokeStyle = INK; x.lineWidth = 2.6; x.stroke();
    x.beginPath(); x.roundRect(-118, -1, 236, 9, 5); x.fillStyle = '#fff6e8'; x.fill(); x.stroke();
    stack.forEach((l, i) => { const up = (i + 0.5) * LH, q = lean(up); layer(x, l, q.x + l.dx, -up, q.a); });
    for (const d of debris) layer(x, d, d.x, d.y, d.a);
    if (falling) { const q = topAt(); layer(x, falling.l, q.x, q.y - LH / 2 + falling.y, falling.a); }
    // Pixie: on the tower, or wherever she landed
    const on = cat.y == null, q = on ? topAt() : { x: cat.x, y: cat.y, a: cat.a }, tilt = clamp(bend.at * 6 + bend.v * 0.5, -0.4, 0.4), bounce = cat.cheer ? Math.abs(Math.sin(S.time * 9)) * 12 : 0;
    const wave = Math.sin(S.time * 22) * 0.12;
    drawCat(x, { who: 'pixie', x: q.x, y: q.y - cat.up - bounce, s: 0.46, a: on ? q.a * 0.4 - tilt * 0.25 : q.a, sq: cat.sq.at * 0.8, eyes: cat.eyes === 'open' && blink < 0 ? 'closed' : cat.eyes, mouth: cat.mouth, tail: Math.sin(S.time * 3) * 0.5 - tilt * 2, head: -tilt * 0.6, lookY: on && busy ? 0.7 : 0, paws: cat.arms ? [0.55 + wave + tilt * 0.6 + cat.cheer * 0.4, 0.55 - wave - tilt * 0.6 + cat.cheer * 0.4] : [0, 0] });
    if (cat.hat) { x.save(); x.translate(q.x + 2, q.y - 64); x.rotate(0.14); x.beginPath(); x.moveTo(-22, 6); x.bezierCurveTo(-24, -8, -10, -10, -8, -14); x.bezierCurveTo(-2, -26, 10, -18, 10, -10); x.bezierCurveTo(24, -8, 24, 6, 20, 8); x.quadraticCurveTo(14, 18, 10, 7); x.quadraticCurveTo(0, 14, -6, 7); x.quadraticCurveTo(-14, 18, -22, 6); x.fillStyle = '#ffc4d6'; x.fill(); x.strokeStyle = INK; x.lineWidth = 2.6; x.stroke(); x.restore(); }
    x.restore();
  }
  function over(x) {
    // nerves: the edges close in as it gets higher
    const v = clamp((S.zoom - 1.05) * 2.2, 0, 0.6); if (v > 0) { const g = x.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.85); g.addColorStop(0, '#1c0a2800'); g.addColorStop(1, `rgba(28,10,40,${v})`); x.fillStyle = g; x.fillRect(0, 0, W, H); }
  }
  function update() {
    take.disabled = busy || !bet || !layers; add.disabled = busy;
    take.replaceChildren(...label('Take it', bet && layers ? Math.round(bet * towerX(layers)) : null).filter(Boolean));
    add.replaceChildren(...(bet ? ['Add a layer', h('small', {}, `for ${xText(towerX(Math.min(layers + 1, towerTop)))}`)] : label('Start a tower', ctx.chip)));
  }
  t.say('Pick a chip and start stacking.');
  return { ...t, refresh: () => { t.refresh(); update(); if (t.shown) S.start(() => t.shown); }, waiting: () => !!bet, leave() {} };
}
