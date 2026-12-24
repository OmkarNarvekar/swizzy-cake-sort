// The jackpot jar: a glass jar of real coins in the lobby, and the show when it bursts.
import { h, coinIco } from '../dom.js';
import { sfx } from '../../core/audio.js';
import { INK, clamp, coin, createStage, glow, lerp, rand, rays, shadow, wobble } from './engine.js';
import { drawCat } from './puppets.js';

const JW = 92, JH = 104, R = 8.6;                       // the jar's inside, and a coin in it
const jarShape = (x, w, hh) => { x.beginPath(); x.moveTo(-w / 2 + 13, -hh); x.bezierCurveTo(-w / 2, -hh + 9, -w / 2 - 2, -hh + 17, -w / 2 - 2, -hh + 28); x.lineTo(-w / 2 - 2, -16); x.quadraticCurveTo(-w / 2 - 2, 0, -w / 2 + 14, 0); x.lineTo(w / 2 - 14, 0); x.quadraticCurveTo(w / 2 + 2, 0, w / 2 + 2, -16); x.lineTo(w / 2 + 2, -hh + 28); x.bezierCurveTo(w / 2 + 2, -hh + 17, w / 2, -hh + 9, w / 2 - 13, -hh); x.closePath(); };
function glass(x, w, hh) {
  jarShape(x, w, hh); const g = x.createLinearGradient(-w / 2, 0, w / 2, 0); g.addColorStop(0, '#ffffff66'); g.addColorStop(0.2, '#ffffff0d'); g.addColorStop(0.8, '#ffffff05'); g.addColorStop(1, '#ffffff4d'); x.fillStyle = g; x.fill(); x.strokeStyle = INK; x.lineWidth = 3; x.stroke();
  x.strokeStyle = '#ffffffd8'; x.lineWidth = 5; x.lineCap = 'round'; x.beginPath(); x.moveTo(-w / 2 + 9, -hh + 32); x.lineTo(-w / 2 + 9, -hh * 0.42); x.moveTo(-w / 2 + 9, -hh * 0.3); x.lineTo(-w / 2 + 9, -hh * 0.27); x.stroke();
}
function cap(x, w, hh) { x.beginPath(); x.roundRect(-w / 2 + 7, -hh - 13, w - 14, 15, 5); x.fillStyle = '#ff5d9e'; x.fill(); x.strokeStyle = INK; x.lineWidth = 3; x.stroke(); x.fillStyle = '#ffffff70'; x.fillRect(-w / 2 + 13, -hh - 10, w - 40, 3); }

/** The lobby's jar. fill(0..1) sets how full it is; a tap makes the coins jump. */
export function createJar({ reduceMotion }) {
  let coins = [], want = 0, first = true;
  const tilt = wobble(0, 220, 8), lid = wobble(0, 260, 9), sq = wobble(0, 340, 12);
  const S = createStage({ W: 124, label: 'The jackpot jar, full of coins', reduceMotion, step, draw, onTap: poke });
  S.el.classList.add('jar-stage');
  function poke() {
    sfx.play('coin'); sfx.play('tinkle'); tilt.v = (Math.random() < 0.5 ? -1 : 1) * 2.6; sq.v = 5; lid.v = 90;
    for (const c of coins) { c.vy -= rand(90, 330); c.vx += rand(-110, 110); }
    S.puff(6, { x: 62, y: S.H - 110 }, { kind: 'star', up: true, v: 110, g: 40, r: 6, life: 0.6, cols: ['#ffe066', '#fff'] });
  }
  /** Coins are little round bodies: they pile up, settle and get jostled. */
  function step(dt) {
    tilt.step(dt); lid.step(dt); sq.step(dt);
    if (coins.length < want && (first || Math.random() < dt * 14)) coins.push({ x: rand(-20, 20), y: -JH - rand(0, 20), vx: rand(-30, 30), vy: 60, a: rand(0, 6) });
    if (coins.length > want) coins.length = want;
    const n = 2, d = dt / n, hw = JW / 2 - 2;
    for (let k = 0; k < n; k++) {
      for (const c of coins) { c.vy += 900 * d; c.vx += tilt.at * 900 * d; c.vx *= 1 - 0.8 * d; c.x += c.vx * d; c.y += c.vy * d; c.a += c.vx * d * 0.1; }
      for (let i = 0; i < coins.length; i++) {
        const p = coins[i];
        for (let j = i + 1; j < coins.length; j++) { const q = coins[j], dx = q.x - p.x, dy = q.y - p.y, m = Math.hypot(dx, dy) || 0.01, o = R * 1.72 - m; if (o <= 0) continue; const nx = dx / m, ny = dy / m; p.x -= nx * o * 0.5; p.y -= ny * o * 0.5; q.x += nx * o * 0.5; q.y += ny * o * 0.5; const rv = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny; if (rv < 0) { const f = rv * 0.56; p.vx += f * nx; p.vy += f * ny; q.vx -= f * nx; q.vy -= f * ny; } }
        if (p.x < -hw + R) { p.x = -hw + R; p.vx = Math.abs(p.vx) * 0.3; } if (p.x > hw - R) { p.x = hw - R; p.vx = -Math.abs(p.vx) * 0.3; }
        if (p.y > -R - 1) { p.y = -R - 1; if (p.vy > 0) p.vy *= -0.25; p.vx *= 0.9; } if (p.y < -JH + R && !first) { p.y = -JH + R; p.vy = Math.abs(p.vy) * 0.3; }
      }
    }
    if (first && coins.length >= want && S.time > 1) first = false;
  }
  function draw(x) {
    x.save(); x.translate(62, S.H - 7); shadow(x, 0, 2, 54, 0.4); glow(x, 0, -44, 72, '#ffd95c', 0.4 + Math.sin(S.time * 2) * 0.08);
    x.rotate(tilt.at * 0.16); x.scale(1 + sq.at * 0.3, 1 - sq.at * 0.3);
    for (const c of coins) { x.save(); x.translate(c.x, c.y); x.rotate(c.a); coin(x, 0, 0, R); x.restore(); }
    glass(x, JW, JH); x.save(); x.translate(0, Math.min(0, -Math.abs(lid.at))); x.rotate(tilt.at * 0.1); cap(x, JW, JH); x.restore(); x.restore();
  }
  return { el: S.el, start: S.start, bump: () => { sq.v = 4; }, fill(k) { want = Math.round(6 + 34 * clamp(k, 0, 1)); } };
}

/** The whole screen goes to the jar: it swells, cracks and showers coins while the number counts up. done() runs when it is dismissed. */
export function burstShow(root, won, reduceMotion, done) {
  const total = h('div', { class: 'big' }, '+0'), ok = h('button', { class: 'btn', onclick: () => { sfx.play('button'); open = false; el.remove(); done(); } }, 'Scoop it up');
  const words = h('div', { class: 'burst-words' }, h('h2', {}, 'The jar burst!'), total, h('div', { class: 'note' }, 'Every coin in the jackpot jar is yours.'), ok);
  let open = true, H = 700, swell = 0, cracks = 0, jarOn = true, rayK = 0, flash = 0, shards = [], drop = 0, party = false;
  const sq = wobble(0, 300, 9);
  const S = createStage({ W: 360, label: '', reduceMotion, step, draw, over, resized: () => { H = S.H; S.floor = H - 14; } });
  const el = h('div', { class: 'burst', role: 'dialog', 'aria-label': 'The jackpot jar burst' }, S.el, words);
  root.append(el);
  const cy = () => H * 0.5;
  function step(dt) {
    sq.step(dt); flash = Math.max(0, flash - dt * 2.4);
    for (const s of shards) { s.vy += 900 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.a += s.w * dt; }
    if (party && Math.random() < dt * 26) S.puff(1, { x: rand(0, 360), y: -14 }, { kind: 'coin', dir: Math.PI / 2, spread: 0.3, v: 90, g: 620, r: 11, life: 2.4 });
  }
  function draw(x) {
    const c = cy();
    x.fillStyle = `rgba(28,8,44,${0.88 * drop})`; x.fillRect(-20, -20, 400, H + 40);
    rays(x, 180, c, H, 0.7 * rayK, reduceMotion() ? 0 : S.time * 0.45);
    if (jarOn) {
      const j = swell * 7; glow(x, 180, c, 120 + swell * 130, '#ffd95c', 0.35 + swell * 0.6);
      x.save(); x.translate(180 + (reduceMotion() ? 0 : Math.sin(S.time * 70) * j), c + 110 - (1 - drop) * H); x.rotate(reduceMotion() ? 0 : Math.sin(S.time * 53) * 0.04 * swell); x.scale(2 * (1 + sq.at * 0.4 + swell * 0.16), 2 * (1 - sq.at * 0.4 + swell * 0.1));
      x.save(); jarShape(x, JW, JH); x.clip(); for (let r = 0; r < 9; r++) for (let i = 0; i < 6; i++) coin(x, -44 + i * 17 + (r % 2) * 8, -7 - r * 11.5 - Math.abs(Math.sin(S.time * 30 + i * 3 + r)) * swell * 4, 9.4); x.restore();
      glass(x, JW, JH); cap(x, JW, JH + Math.abs(Math.sin(S.time * 40)) * swell * 5);
      if (cracks) { x.strokeStyle = '#fff'; x.lineWidth = 2.2; x.lineJoin = 'round'; for (let k = 0; k < cracks; k++) { const s = [[-20, -70], [24, -46], [-4, -30]][k]; x.beginPath(); for (const [dx, dy] of [[-14, -16], [-5, -6], [-9, 3], [3, 0], [8, 13], [19, 9]]) x.lineTo(s[0] + dx * 1.3, s[1] + dy * 1.3); x.moveTo(s[0] + 4, s[1]); x.lineTo(s[0] + 14, s[1] - 15); x.stroke(); } }
      x.restore();
    }
    for (const s of shards) { x.save(); x.translate(s.x, s.y); x.rotate(s.a); x.beginPath(); x.moveTo(-s.r, s.r * 0.6); x.lineTo(s.r * 0.2, -s.r); x.lineTo(s.r, s.r * 0.7); x.closePath(); x.fillStyle = '#e6f6ffaa'; x.fill(); x.strokeStyle = '#ffffff'; x.lineWidth = 2; x.stroke(); x.restore(); }
    if (rayK > 0) for (const [who, s] of [['pixie', -1], ['oreo', 1]]) { const hop = Math.abs(Math.sin(S.time * 8 + s)) * 34 * (reduceMotion() ? 0 : 1); drawCat(x, { who, x: 180 + s * 92, y: H - 18 - hop + (1 - rayK) * 190, s: 0.95, eyes: 'happy', mouth: 'grin', paws: [1, 1], tail: Math.sin(S.time * 8) * 0.7, a: s * Math.sin(S.time * 8) * 0.06 }); }
  }
  function over(x) { if (flash > 0) { x.fillStyle = `rgba(255,250,225,${reduceMotion() ? 0 : flash})`; x.fillRect(0, 0, 360, H); } }
  (async () => {
    S.start(() => open);
    sfx.play('whoosh'); await S.run(0.34, (k) => { drop = k; }, S.ease.outBack); drop = 1; sq.v = 6; S.jolt(12); sfx.play('thump');
    await S.run(0.25);
    for (let i = 0; i < 3; i++) { sfx.play(i < 2 ? 'almost' : 'creak'); sfx.play('tinkle'); const a = swell; S.run(0.2, (k) => { swell = lerp(a, (i + 1) / 3, k); }); cracks = i + 1; sq.v = 7 + i * 2; S.jolt(6 + i * 5); S.puff(8, { x: 180 + rand(-50, 50), y: cy() - rand(0, 80) }, { kind: 'spark', v: 240, g: 0, r: 7, life: 0.3, cols: ['#fff', '#ffe066'] }); await S.run(0.4 - i * 0.06); }
    S.slow(0.3); await S.run(0.1); S.slow(1);
    if (!open) return;
    // everything at once
    jarOn = false; flash = 1; S.hitStop(0.09); S.jolt(34); sfx.play('smash'); sfx.play('boom'); sfx.play('win', { big: true });
    const at = { x: 180, y: cy() };
    for (let i = 0; i < 22; i++) shards.push({ x: 180 + rand(-50, 50), y: cy() + rand(-90, 90), vx: rand(-460, 460), vy: rand(-560, 60), a: rand(0, 6), w: rand(-12, 12), r: rand(7, 20) });
    S.puff(130, at, { kind: 'coin', dir: -Math.PI / 2, spread: 2.6, v: 720, g: 900, r: 12, life: 2.6, wait: 0.5 }); S.confetti(at, 90, { up: false, v: 700, life: 2.2 }); S.ring(at, 320, '#fff', 0.55);
    party = !reduceMotion(); words.classList.add('on'); ok.focus({ preventScroll: true });
    S.run(0.45, (k) => { rayK = k; }, S.ease.outBack);
    let tick = 0; await S.run(1.5, (k) => { total.replaceChildren('+' + Math.round(won * k).toLocaleString('en-US'), coinIco()); if (S.time - tick > 0.07) { tick = S.time; sfx.play('hop', { i: Math.floor(k * 14) }); } }, S.ease.outCubic);
    total.classList.add('pop'); sfx.play('tada'); S.jolt(10); S.confetti({ x: 180, y: H - 40 }, 70, { v: 700, w: 300 });
    await S.run(1.6); party = false;
  })();
  return () => { open = false; el.remove(); };
}
