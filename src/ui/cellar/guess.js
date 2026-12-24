// Oreo or Pixie: which cat is under the cloche? Every right guess doubles the prize.
import { h } from '../dom.js';
import { sfx } from '../../core/audio.js';
import { btn, cat } from '../casino/kit.js';
import { CELLAR } from '../../content/cellar.js';
import { guessX, hideCat } from '../../game/cellar/rules.js';
import { INK, clamp, coin, createStage, lerp, pill, rand, rays, shadow, wobble } from './engine.js';
import { createGame, label, xText } from './kit.js';
import { drawCat, drawHead } from './puppets.js';

const NAME = { oreo: 'Oreo', pixie: 'Pixie' }, W = 360, CW = 178, CH = 122;   // cloche width and height
const PILE = 9, COLS = [-150, -124, 124, 150];                                // coins per stack, and where the stacks stand

export function createGuess(ctx) {
  const max = CELLAR.guess.max;
  const t = createGame(ctx, { id: 'guess', title: 'Oreo or Pixie', help: [
    'Guess which cat is hiding under the cloche. It is always half and half.',
    'Every right guess doubles the prize. Take it any time, or guess again.',
    `A wrong guess loses the bet. ${max} right in a row pay out by themselves at ${xText(guessX(max))}.`,
  ] });
  let H = 420;
  const S = createStage({ W, label: 'A silver cloche on a stage', reduceMotion: () => ctx.save().settings.reduceMotion, step, draw, over, backdrop, resized: () => { H = S.H; S.floor = base() + 26; } });
  const pick = (who) => h('button', { class: 'gu-pick ' + who, onclick: () => guess(who) }, cat(who), NAME[who]);
  const picks = [pick('pixie'), pick('oreo')];
  t.mid.append(S.el, h('div', { class: 'gu-picks' }, ...picks));
  const take = btn('', () => cash(), 'mint cas-main');
  t.actions(take);

  let bet = 0, right = 0, busy = false, history = [], coins = [], miss = null, cheer = 0;
  const lid = { x: 0, y: 0, a: 0, sq: wobble(0, 420, 13), rock: wobble(0, 300, 7) };
  const star = { who: null, up: 0, sq: wobble(0, 320, 12), eyes: 'open', mouth: 'w', paws: 0, x: 0, a: 0 };
  let light = 0.35, beat = 0;      // how tight the spotlight is, and the ladder's bounce
  const base = () => H - 52;

  function step(dt, real) {
    lid.sq.step(dt); lid.rock.step(dt); star.sq.step(dt); beat = Math.max(0, beat - dt * 3); cheer = Math.max(0, cheer - dt);
    light = lerp(light, busy && !star.who ? 0.86 : 0.35, 1 - Math.exp(-real * 5));
    for (const c of coins) {
      if (c.wait > 0) { c.wait -= dt; continue; }
      if (c.loose) { c.vy += 1300 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.a += c.w * dt; if (c.y > 20 && c.vy > 0) { c.y = 20; c.vy *= -0.4; c.vx *= 0.75; } c.life -= dt; continue; }
      if (c.y < c.ty) { c.vy += 1700 * dt; c.y += c.vy * dt; if (c.y >= c.ty) { c.y = c.ty; c.sq = 1; if (Math.random() < 0.35) sfx.play('coin'); } }
      c.sq = Math.max(0, c.sq - dt * 6);
    }
    coins = coins.filter((c) => !c.loose || c.life > 0);
  }
  /** The prize as real coins: they double with every right guess until the stage is full. */
  function stack(n) {
    const have = coins.filter((c) => !c.loose).length;
    for (let i = have; i < Math.min(n, PILE * COLS.length); i++) { const k = i % COLS.length, up = Math.floor(i / COLS.length); coins.push({ x: COLS[k] + rand(-1.5, 1.5), y: -H - rand(0, 40), ty: -up * 7.5, vy: 260, sq: 0, a: 0, wait: (i - have) * 0.022 }); }
  }
  const scatter = (dir) => { for (const c of coins) Object.assign(c, { loose: true, wait: 0, y: c.y < c.ty ? c.ty : c.y, vx: rand(-150, 150) + (dir || 0), vy: rand(-380, -120), w: rand(-12, 12), life: rand(0.9, 1.4) }); };

  async function cover() {
    if (!star.who) return;
    await S.run(0.16, (k) => { star.up = 0; star.sq.at = 0.45 * k; });
    const x0 = lid.x, y0 = lid.y, a0 = lid.a;
    await S.run(0.17, (k) => { lid.x = lerp(x0, 0, k); lid.y = lerp(y0, 0, k * k); lid.a = lerp(a0, 0, k); });
    star.who = null; lid.sq.v = 6; sfx.play('clack'); sfx.play('thump'); S.jolt(5);
    for (const s of [-1, 1]) S.puff(6, { x: W / 2 + s * CW * 0.5, y: base() }, { dir: s > 0 ? -0.2 : Math.PI + 0.2, v: 150, r: 5, life: 0.45 });
  }

  async function guess(who) {
    if (busy) return;
    const first = !bet;
    if (first) { const b = ctx.bet(t); if (!b) return; bet = b; right = 0; history = []; miss = null; if (coins.length) scatter(); }
    busy = S.busy = true; update();
    await cover();
    if (first) { stack(1); }
    const is = hideCat(ctx.rng);
    t.say(`${NAME[who]}, you say…`);
    // three knocks from inside, each bigger; then not a sound
    const nerve = clamp(right / 6, 0, 1), dir = Math.random() < 0.5 ? -1 : 1;
    S.focus(1.12 + nerve * 0.12, W / 2, base() - 50, 3);
    for (let i = 0; i < 3; i++) {
      const s = i % 2 ? -dir : dir; lid.rock.v = s * (3 + i * 1.6); lid.sq.v = -3 - i; sfx.play('knock');
      S.puff(3, { x: W / 2 + s * CW * 0.45, y: base() }, { up: true, v: 70, r: 4, life: 0.35 });
      await S.run(0.17, (k) => { lid.y = -Math.sin(Math.PI * k) * (4 + i * 5); });
    }
    lid.y = 0; if (right > 1) sfx.play('almost');
    S.focus(1.26 + nerve * 0.24, W / 2, base() - 60, 5);
    await S.run(0.14 + nerve * 0.3);
    // off it comes
    const hit = is === who; let r = null;
    if (!hit) { r = ctx.pay(t, bet, 0); bet = 0; }
    star.who = is; star.eyes = 'wide'; star.mouth = 'o'; star.paws = 1; star.sq.at = 0.5; star.sq.v = -9; star.a = 0;
    S.hitStop(0.06); S.jolt(9); S.focus(1.05, W / 2, base() - 80, 9); sfx.play('pop', { combo: right + 1 }); sfx.play(is === 'oreo' ? 'mrrp' : 'meow', { p: is === 'oreo' ? 0.85 : 1.18 });
    S.puff(16, { x: W / 2, y: base() - 30 }, { v: 220, r: 9, life: 0.55, cols: ['#fff', '#ffe9f2'] }); S.ring({ x: W / 2, y: base() - 50 }, 130, '#fff', 0.35);
    S.run(0.42, (k) => { lid.x = dir * 88 * k; lid.y = -Math.sin(Math.PI * (0.12 + k * 0.5)) * Math.min(150, H * 0.42) * Math.min(1, k * 2.4); lid.a = dir * (0.5 * k + Math.sin(k * 6) * 0.16); }, S.ease.outCubic);
    await S.run(0.4, (k) => { star.up = Math.sin(Math.PI * k) * 62; });
    star.sq.v = 8; sfx.play('land');
    if (!hit) {
      history.push({ who: is, bad: true }); beat = 1;
      star.eyes = 'happy'; star.mouth = 'blep'; star.paws = 0; miss = who; S.focus();
      sfx.play('chatter'); scatter(); S.jolt(6); S.shout(NAME[is] + '!', W / 2, 58, { size: 32, col: '#ff8fb1', life: 1.3, front: true });
      r.reveal(`It was ${NAME[is]}! ${ctx.outcome(r)}`);
      await S.run(0.6); busy = S.busy = false; update(); return;
    }
    right++; history.push({ who: is }); beat = 1; cheer = 0.9; star.eyes = 'happy'; star.mouth = 'grin'; S.focus();
    stack(2 ** right); sfx.play('hop', { i: right * 2 });
    S.shout(xText(guessX(right)), W / 2, 52, { size: 40 + right * 3, life: 1, front: true }); S.puff(8 + right * 3, { x: W / 2, y: base() - 60 }, { kind: 'star', v: 240, g: 0, r: 8, life: 0.6, cols: ['#ffe066', '#fff', '#ff8fb1'] });
    if (right > 2) S.confetti({ x: W / 2, y: base() }, 8 * right);
    if (right === max) { busy = false; return cash(); }
    t.say(`${NAME[is]} it is! Guess again for ${xText(guessX(right + 1))}?`);
    await S.run(0.3); star.paws = 0;
    busy = S.busy = false; update();
  }
  async function cash() {
    if (busy || !bet) return;
    busy = S.busy = true; update();
    const n = guessX(right), r = ctx.pay(t, bet, n); bet = 0; cheer = 2; star.eyes = 'happy'; star.mouth = 'grin'; star.paws = 1;
    // the stacks leap up and pour out
    sfx.play('swoosh'); scatter(); for (const c of coins) c.vy *= 1.5;
    S.jolt(5); if (n > 1) { S.confetti({ x: W / 2, y: base() }, Math.min(110, 24 + right * 10)); S.shout(xText(n), W / 2, H * 0.36, { size: 60, life: 1.7, front: true, tilt: -0.06 }); }
    r.reveal(`${right} right! ${ctx.outcome(r)}`);
    await S.run(0.6); star.paws = 0; busy = S.busy = false; update();
  }

  // ---------- drawing ----------
  function backdrop(c) {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#3a1450'); g.addColorStop(1, '#7a2560'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    // curtains
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const w = 26, cx = s < 0 ? i * w : W - (i + 1) * w, cg = c.createLinearGradient(cx, 0, cx + w, 0); cg.addColorStop(0, '#a01d4c'); cg.addColorStop(0.45, '#e23c74'); cg.addColorStop(1, '#8a1640'); c.fillStyle = cg; c.beginPath(); const bulge = H - 60 - i * 18; c.moveTo(cx, 0); c.lineTo(cx + w, 0); c.quadraticCurveTo(cx + w - s * i * 3, H * 0.5, cx + w + s * -i * 5, bulge); c.lineTo(cx - s * i * 5, bulge); c.quadraticCurveTo(cx - s * i * 3, H * 0.5, cx, 0); c.fill(); }
    for (let i = 0; i < 7; i++) { c.beginPath(); c.ellipse((i + 0.5) * (W / 7), 0, W / 13, 24, 0, 0, 7); c.fillStyle = i % 2 ? '#c42c60' : '#e23c74'; c.fill(); c.strokeStyle = '#ffc93c'; c.lineWidth = 3; c.stroke(); }
    // stage floor
    c.fillStyle = '#5b2a3a'; c.fillRect(0, base() - 8, W, 80); const f = c.createLinearGradient(0, base() - 8, 0, H); f.addColorStop(0, '#b06a40'); f.addColorStop(1, '#6b3626'); c.fillStyle = f; c.fillRect(0, base() - 8, W, 80);
    c.strokeStyle = '#00000026'; c.lineWidth = 2; for (let i = -4; i <= 4; i++) { c.beginPath(); c.moveTo(W / 2 + i * 34, base() - 8); c.lineTo(W / 2 + i * 62, H); c.stroke(); }
  }
  function cloche(x) {
    x.save(); x.translate(W / 2 + lid.x, base() + lid.y + (lid.x && !busy ? Math.sin(S.time * 2) * 3 : 0)); x.rotate(lid.a + lid.rock.at * 0.09); const q = clamp(lid.sq.at, -0.3, 0.4); x.scale(1 + q * 0.4, 1 - q * 0.5);
    const hw = CW / 2;
    x.beginPath(); x.moveTo(-hw + 9, -8); x.bezierCurveTo(-hw + 6, -CH * 1.18, hw - 6, -CH * 1.18, hw - 9, -8); x.closePath();
    const g = x.createLinearGradient(-hw, 0, hw, 0); for (const [k, c] of [[0, '#8d9bb8'], [0.16, '#eef3fb'], [0.34, '#c3cee2'], [0.6, '#8fa0c0'], [0.8, '#dfe7f5'], [1, '#76859f']]) g.addColorStop(k, c); x.fillStyle = g; x.fill();
    x.save(); x.clip();
    // the room reflected in the metal, and a glint that never stops
    x.fillStyle = '#e23c7438'; x.beginPath(); x.ellipse(0, 4, hw, 34, 0, 0, 7); x.fill(); x.strokeStyle = '#ffffffd0'; x.lineWidth = 9; x.lineCap = 'round'; x.beginPath(); x.moveTo(-hw + 26, -28); x.bezierCurveTo(-hw + 24, -64, -hw + 40, -82, -hw + 58, -92); x.stroke();
    const gl = ((S.time * 0.35) % 1.7) * CW - hw * 1.3; x.fillStyle = '#ffffff4a'; x.beginPath(); x.moveTo(gl, 0); x.lineTo(gl + 24, 0); x.lineTo(gl + 58, -CH); x.lineTo(gl + 34, -CH); x.fill(); x.restore();
    x.beginPath(); x.moveTo(-hw + 9, -8); x.bezierCurveTo(-hw + 6, -CH * 1.18, hw - 6, -CH * 1.18, hw - 9, -8); x.strokeStyle = INK; x.lineWidth = 3.4; x.stroke();
    x.beginPath(); x.roundRect(-hw, -11, CW, 13, 6.5); const b = x.createLinearGradient(0, -11, 0, 2); b.addColorStop(0, '#fff'); b.addColorStop(1, '#93a2be'); x.fillStyle = b; x.fill(); x.stroke();
    x.beginPath(); x.arc(0, -CH * 0.94 - 7, 10, 0, 7); x.fillStyle = '#ffc93c'; x.fill(); x.stroke(); x.beginPath(); x.arc(-3, -CH * 0.94 - 10, 3, 0, 7); x.fillStyle = '#fff'; x.fill();
    x.restore();
  }
  function draw(x) {
    const b = base();
    if (cheer > 0) rays(x, W / 2, b - 60, H, Math.min(1, cheer) * 0.6, S.calm() ? 0 : S.time * 0.5);
    // spotlight cone and its pool
    x.save(); x.globalAlpha = 0.5; const g = x.createLinearGradient(0, 0, 0, b); g.addColorStop(0, '#fff3c44d'); g.addColorStop(1, '#fff3c41f'); x.fillStyle = g; x.beginPath(); x.moveTo(W / 2 - 18, -6); x.lineTo(W / 2 + 18, -6); x.lineTo(W / 2 + 118, b + 8); x.lineTo(W / 2 - 118, b + 8); x.fill(); x.restore();
    for (let i = 0; i < 9; i++) { const k = (S.time * 0.05 + i * 0.137) % 1; x.globalAlpha = 0.5 * Math.sin(Math.PI * k); x.fillStyle = '#fff3c4'; x.beginPath(); x.arc(W / 2 + Math.sin(i * 9 + S.time * 0.3) * 70 * (0.4 + k), b * (1 - k), 1.5, 0, 7); x.fill(); } x.globalAlpha = 1;
    x.beginPath(); x.ellipse(W / 2, b + 4, 112, 15, 0, 0, 7); x.fillStyle = '#ffe9b0'; x.globalAlpha = 0.4; x.fill(); x.globalAlpha = 1;
    x.beginPath(); x.ellipse(W / 2, b + 2, 98, 10, 0, 0, 7); x.fillStyle = '#fffaf2'; x.fill(); x.strokeStyle = INK; x.lineWidth = 2.6; x.stroke();
    // coins, bottom of each stack first
    for (const c of coins) { if (c.wait > 0) continue; x.save(); x.translate(W / 2 + c.x, b + 10 + c.y); if (c.loose) { x.globalAlpha = Math.min(1, c.life * 3); x.scale(Math.max(0.2, Math.abs(Math.cos(c.a))), 1); coin(x, 0, 0, 11); } else { x.scale(1 + c.sq * 0.25, 1 - c.sq * 0.3); x.beginPath(); x.roundRect(-12, -4, 24, 8, 4); x.fillStyle = '#e59a12'; x.fill(); x.strokeStyle = '#8a5200'; x.lineWidth = 1.6; x.stroke(); x.beginPath(); x.ellipse(0, -4, 12, 4.2, 0, 0, 7); x.fillStyle = '#ffd95c'; x.fill(); x.stroke(); } x.restore(); }
    if (star.who) { const bob = cheer > 0 && !star.up ? Math.abs(Math.sin(S.time * 10)) * 10 : 0; shadow(x, W / 2, b + 2, 40 - star.up * 0.2); drawCat(x, { who: star.who, x: W / 2, y: b - star.up - bob, s: 0.72, sq: clamp(star.sq.at, -0.4, 0.5), eyes: star.eyes, mouth: star.mouth, paws: star.paws ? [0.9 + Math.sin(S.time * 20) * 0.1, 0.9 - Math.sin(S.time * 20) * 0.1] : [0, 0], tail: Math.sin(S.time * 5) * 0.6 }); }
    if (!star.who || lid.x || lid.y) cloche(x);
    if (!star.who && !busy) { const p = 1 + Math.sin(S.time * 4) * 0.08; x.save(); x.translate(W / 2, b - 52); x.scale(p, p); pill(x, 0, 0, '?', 26); x.restore(); }
  }
  function over(x) {
    // the dark closes in while nobody knows
    const g = x.createRadialGradient(W / 2, H * 0.62, H * 0.24, W / 2, H * 0.62, H * 0.78); g.addColorStop(0, '#16062400'); g.addColorStop(1, `rgba(22,6,36,${light})`); x.fillStyle = g; x.fillRect(0, 0, W, H);
    // the ladder: who it was each time, and what the next one pays
    const n = max, gap = Math.min(33, (W - 24) / n);
    for (let i = 0; i < n; i++) {
      const cx = W / 2 + (i - (n - 1) / 2) * gap, now = i === history.length - 1, up = now ? beat : 0; x.save(); x.translate(cx, H - 16 - up * 12); x.scale(1 + up * 0.5, 1 + up * 0.5);
      x.beginPath(); x.arc(0, 0, 12.5, 0, 7); const q = history[i]; x.fillStyle = q ? (q.bad ? '#ff8fb1' : '#ffe066') : i === history.length && !miss ? '#ffffff44' : '#00000055'; x.fill(); x.lineWidth = 2; x.strokeStyle = q ? INK : '#ffffff40'; x.stroke();
      if (q) { x.scale(0.165, 0.165); drawHead(x, q.who, { eyes: q.bad ? 'half' : 'happy' }); } else { x.fillStyle = '#ffffffb0'; x.font = `800 ${guessX(i + 1) > 99 ? 7.5 : 9}px ui-rounded, system-ui, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(guessX(i + 1), 0, 0.5); }
      x.restore();
    }
  }
  function update() {
    picks.forEach((p) => { p.disabled = busy; });
    take.disabled = busy || !bet;
    take.replaceChildren(...(bet ? label('Take it', bet * guessX(right)) : ['Tap a cat to bet', ...label('', ctx.chip).slice(1)]));
  }
  t.say('Who is under there?');
  return { ...t, refresh: () => { t.refresh(); update(); if (t.shown) S.start(() => t.shown); }, waiting: () => !!bet, leave() {} };
}
