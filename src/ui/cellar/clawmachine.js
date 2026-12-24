// The Lucky Claw's machine: a small 2D physics toy box on a canvas.
// Toys are round bodies that rest, get shoved and tumble; the claw hangs from a trolley as a real pendulum.
// It knows nothing about bets: claw.js decides who wins and calls grab(toy, held).
import { sfx } from '../../core/audio.js';
import { ease } from '../../core/tween.js';
import { toyImage } from './art.js';
import { CONFETTI, INK, clamp, createStage, inCubic, lerp, pill, rays } from './engine.js';
import { xText } from './kit.js';

// The world is 360 units wide; its height follows the stage.
const W = 360, R = 27;
const FLOOR = 30, RAIL = 22;               // floor strip and rail heights
const CHUTE = 88, WALL_R = W - 5;          // the prize chute is on the left, the pit is the rest
const LEFT = CHUTE + 7, MID = (LEFT + WALL_R) / 2 + 2, SWING = (WALL_R - LEFT) / 2 - 22;
const GRAVITY = 1500, REST = 30;           // REST: cable length when the claw is up
const HOLD = 45;                           // hub to toy centre when the claw is closed around it

export function createClawMachine({ reduceMotion = () => false, onTap } = {}) {
  let toys = [], flyer = null, prize = null, H = 420;
  const S = createStage({
    W, label: 'Claw machine full of plush toys', reduceMotion, onTap: () => onTap?.(), backdrop: paintBackdrop, step, draw, over: drawFront,
    resized: (dh) => { H = S.H; for (const q of toys) q.y += dh; },
  });
  const { x, run, puff, jolt, slow, focus } = S;
  // tx trolley, len cable, th/om pendulum angle and speed, grip 0 open .. 1 closed on a toy .. 1.6 shut on nothing
  const claw = { tx: MID, vx: 0, len: REST, th: 0, om: 0, damp: 1.8, grip: 0.12, slack: 0, amp: 0, phase: 0, idle: true, toy: null, slide: 0, twist: 0 };

  const hub = () => ({ x: claw.tx + Math.sin(claw.th) * claw.len, y: RAIL + Math.cos(claw.th) * claw.len });

  function add(kind, at) {
    const toy = { kind, id: kind.id, x: at, y: -R - 10, vx: 0, vy: 0, a: (Math.random() - 0.5) * 1.2, w: 0, sq: 0, sv: 0, lean: (Math.random() - 0.5) * 0.24, tag: 1, held: false, onLand: null };
    toys.push(toy);
    return toy;
  }
  const remove = (toy) => { toys = toys.filter((q) => q !== toy); };

  // ---------- physics ----------
  function land(toy, v) {
    if (v < 130) return;
    toy.sv += Math.min(9, v / 70);
    if (toy.onLand) { const f = toy.onLand; toy.onLand = null; f(); }
    if (v > 260) { puff(5, { x: toy.x, y: toy.y + R * 0.9 }, { up: true, v: 70, flat: 0.4, life: 0.45 }); sfx.play('pap', { p: 0.6 + Math.random() * 0.3 }); }
  }
  function solve(dt) {
    const free = toys.filter((q) => !q.held), floor = H - FLOOR;
    for (const q of free) {
      q.vy += GRAVITY * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.a += q.w * dt;
      // plushies are bottom-heavy: they rock back upright
      const off = Math.atan2(Math.sin(q.a - q.lean), Math.cos(q.a - q.lean));
      q.w += (-off * 60 - q.w * 5) * dt;
    }
    for (let pass = 0; pass < 4; pass++) {
      for (let i = 0; i < free.length; i++) {
        const p = free[i];
        for (let j = i + 1; j < free.length; j++) {
          const q = free[j], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 0.01, over = R * 1.9 - d;
          if (over <= 0) continue;
          const nx = dx / d, ny = dy / d, rel = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny;
          p.x -= nx * over * 0.4; p.y -= ny * over * 0.4; q.x += nx * over * 0.4; q.y += ny * over * 0.4;
          if (rel < 0) {
            const k = -rel * 0.62; p.vx -= nx * k; p.vy -= ny * k; q.vx += nx * k; q.vy += ny * k;
            p.w -= ny * rel * 0.01; q.w -= ny * rel * 0.01;
            land(p.y < q.y ? p : q, -rel);
          }
        }
        if (p.x < LEFT + R) { p.x = LEFT + R; p.vx = Math.abs(p.vx) * 0.35; }
        if (p.x > WALL_R - R) { p.x = WALL_R - R; p.vx = -Math.abs(p.vx) * 0.35; }
        if (p.y > floor - R) { p.y = floor - R; const v = p.vy; p.vy = v > 90 ? -v * 0.28 : 0; p.vx *= 0.94; land(p, v); }
      }
    }
    for (const q of toys) { q.sv += (-q.sq * 320 - q.sv * 15) * dt; q.sq = clamp(q.sq + q.sv * dt, -0.3, 0.34); }
  }
  function swing(dt) {
    const before = claw.tx;
    if (claw.idle) { claw.amp = Math.min(1, claw.amp + dt * 0.9); claw.phase += dt * 1.55; claw.tx = MID + Math.sin(claw.phase) * SWING * claw.amp; }
    const v = (claw.tx - before) / dt, acc = clamp((v - claw.vx) / dt, -5000, 5000), L = Math.max(70, claw.len);
    claw.vx = v;
    claw.om += (-(GRAVITY / L) * Math.sin(claw.th) - claw.damp * claw.om - (acc / L) * 0.75) * dt;
    claw.th = clamp(claw.th + claw.om * dt, -0.6, 0.6);
    const toy = claw.toy;
    if (toy) {
      const c = hub(), d = HOLD + claw.slide;
      toy.x = c.x + Math.sin(claw.th) * d; toy.y = c.y + Math.cos(claw.th) * d;
      toy.a += (claw.th * -1.2 + claw.twist - toy.a) * Math.min(1, dt * 14);
    }
  }
  function step(dt, real) {
    for (let i = 0; i < 3; i++) { solve(dt / 3); swing(Math.max(1e-5, dt / 3)); }
    const f = 1 - Math.exp(-real * 7), aim = claw.idle ? aimed() : claw.target;
    for (const q of toys) q.tag = lerp(q.tag, q.held ? 0 : q === aim ? 1.4 : 1, q.held ? f * 3 : f);
  }

  // ---------- the grab ----------
  /** The toy under the claw: the nearest one, preferring those on top of the pile. */
  function aimed() {
    let best = null, score = Infinity;
    for (const q of toys) { if (q.held || q.y < RAIL + 90) continue; const s = Math.abs(q.x - claw.tx) + (q.y - (H - FLOOR - R)) * 0.3; if (s < score) { score = s; best = q; } }
    return best;
  }

  /**
   * Plays one grab. held: does the claw keep it? Calls shown() at the moment the result is clear,
   * and resolves once the machine is ready for another go.
   */
  async function grab(toy, held, shown) {
    S.busy = true; prize = null; claw.idle = false; claw.target = toy;
    // line up: slide over, open wide, a small hop up before the plunge
    const x0 = claw.tx, g0 = claw.grip;
    claw.damp = 9;
    sfx.play('motor', { dur: 0.3 });
    await run(0.34, (k) => { claw.tx = lerp(x0, toy.x, k); claw.grip = lerp(g0, -0.15, k); claw.len = REST - 7 * k; }, ease.outBack);
    // plunge, all the way to the toy
    const top = claw.len, bottom = () => toy.y - HOLD - RAIL;
    focus(1.22, toy.x, toy.y - 40);
    sfx.play('motor', { dur: 0.45, down: true });
    await run(0.44, (k) => { claw.tx = lerp(claw.tx, toy.x, 0.3); claw.len = lerp(top, bottom() + 4, k); }, inCubic);
    // contact: a beat of stillness, the toy squashes and its neighbours jump
    S.hitStop(0.07); jolt(5); sfx.play('thump');
    toy.sv = 11; claw.slack = 1;
    puff(12, { x: toy.x, y: H - FLOOR - 3 }, { up: true, v: 130, flat: 0.45 });
    for (const q of toys) if (q !== toy) { const d = q.x - toy.x; if (Math.abs(d) < R * 3.4) { q.vx += Math.sign(d || 1) * 95; q.vy -= 170; q.w += Math.sign(d || 1) * 4; } }
    await run(0.12);
    // the prongs swing in under it and squeeze
    const deep = claw.len;
    toy.held = true; claw.twist = 0;
    const from = { x: toy.x, y: toy.y };
    await run(0.24, (k) => { claw.grip = lerp(-0.15, 1, k); claw.len = deep + 3 * Math.sin(Math.PI * k); toy.x = lerp(from.x, hub().x, k); toy.y = lerp(from.y, hub().y + HOLD, k); }, inCubic);
    claw.toy = toy; claw.slide = 0;
    toy.sv = -7; jolt(3); sfx.play('clack'); sfx.play('squeak', { p: 0.8 });
    puff(6, { x: toy.x, y: toy.y }, { kind: 'star', v: 150, r: 6, life: 0.4, g: 0, cols: ['#ffe066', '#fff'] });
    await run(0.16);
    // the cable goes tight and strains before anything moves
    claw.damp = 1.5;
    await run(0.24, (k) => { claw.slack = 1 - k; claw.len = deep - 6 * k; claw.twist = Math.sin(k * 30) * 0.05; });
    const low = claw.len, h1 = held ? 0.62 : 0.5 + Math.random() * 0.25;
    sfx.play('motor', { dur: 1.1 });
    const follow = (z) => focus(z, claw.tx, hub().y + 20);
    claw.om += Math.random() < 0.5 ? 0.9 : -0.9;
    await run(0.75, (k) => { claw.len = lerp(low, REST, k * h1); follow(1.26); }, ease.inOutSine);
    // it starts to slide… every S.time, so nobody knows yet
    slow(0.4); follow(1.42); sfx.play('creak');
    const way = Math.random() < 0.5 ? 1 : -1;
    await run(0.24, (k) => { claw.grip = 1 - 0.3 * k; claw.slide = 9 * k; claw.twist = way * 0.42 * k + Math.sin(k * 25) * 0.05; }, ease.outQuad);
    await run(held ? 0.1 : 0.14, (k) => { claw.twist = way * 0.42 + Math.sin(k * 14) * 0.07; });
    return held ? win(toy, h1, low, shown) : slip(toy, way, shown);
  }

  async function slip(toy, way, shown) {
    claw.toy = null; toy.held = false; toy.vx = way * 45; toy.vy = 30; toy.w = way * 9;
    sfx.play('mew', { p: 1.35 }); claw.om -= way * 2.2;
    const hit = new Promise((done) => { toy.onLand = done; });
    run(0.12, (k) => { claw.grip = lerp(0.7, -0.2, k); }).then(() => run(0.5, (k) => { claw.grip = -0.2 + Math.sin(k * 22) * 0.25 * (1 - k); }));
    const l0 = claw.len;
    run(0.4, (k) => { claw.len = l0 - 16 * Math.sin(k * Math.PI) * (1 - k); });
    focus(1.24, toy.x, H - 110);
    await run(0.05); slow(1);
    await Promise.race([hit, run(1.2)]);
    jolt(4); puff(8, { x: toy.x, y: Math.min(toy.y + R, H - FLOOR) }, { up: true, v: 110, flat: 0.45 });
    for (const q of toys) if (q !== toy && Math.abs(q.x - toy.x) < R * 3) { q.vy -= 120; q.vx += Math.sign(q.x - toy.x) * 50; }
    shown();
    await run(0.45);
    if (toy.id === 'swan') {               // she only stays for one try
      remove(toy); flyer = { toy, t: 0, x: toy.x, y: toy.y }; sfx.play('honk');
      puff(10, toy, { kind: 'star', v: 120, r: 6, g: 0, cols: ['#ffe066', '#fff3b8'] });
      run(1.3, (k) => { flyer.t = k; }).then(() => { flyer = null; });
    }
    await home(claw.len);
  }

  async function win(toy, h1, low, shown) {
    // got it: the claw bites down again and hauls it up
    sfx.play('clack'); slow(1); toy.sv = -8; jolt(2);
    puff(8, toy, { kind: 'star', v: 170, r: 7, life: 0.5, g: 0, cols: ['#ffe066', '#fff', '#ff8fb1'] });
    const s0 = claw.slide, w0 = claw.twist;
    run(0.18, (k) => { claw.grip = lerp(0.7, 1, k); claw.slide = s0 * (1 - k); claw.twist = w0 * (1 - k); }, ease.outBack);
    const mid = claw.len;
    sfx.play('motor', { dur: 0.45 });
    await run(0.42, (k) => { claw.len = lerp(mid, REST, k); focus(1.12, claw.tx, 170); }, ease.inOutSine);
    // carry it to the chute; the toy trails behind the trolley
    const x0 = claw.tx, to = CHUTE / 2 + 1, far = (x0 - to) / 260;
    focus(1.08, W / 2 - 20, 180); sfx.play('motor', { dur: 0.4 + far * 0.5 });
    await run(0.4 + far * 0.5, (k) => { claw.tx = lerp(x0, to, k); }, ease.inOutSine);
    claw.damp = 7; await run(0.22);
    // let go: it drops down the chute and out
    claw.toy = null; sfx.play('whee');
    run(0.12, (k) => { claw.grip = lerp(1, -0.2, k); }); claw.om += 1.2;
    focus(1.06, 0, H - 150);
    const y0 = toy.y, a0 = toy.a, tx0 = toy.x;
    await run(0.42, (k) => { toy.x = lerp(tx0, to, Math.min(1, k * 2)); toy.y = lerp(y0, H + R, k * k); toy.a = a0 + k * 1.6; });
    remove(toy); jolt(5); sfx.play('tada');
    prize = { toy, t: 0, from: { x: to, y: H - 20 } };
    puff(26, { x: to, y: H - FLOOR }, { kind: 'paper', up: true, v: 420, r: 5, g: 620, life: 1.5, cols: CONFETTI });
    focus(1);
    shown();
    const mine = prize;
    run(0.5, (k) => { mine.t = k; }, ease.outBack);
    run(1.7).then(() => run(0.25, (k) => { mine.t = 1 - k; mine.out = true; })).then(() => { if (prize === mine) prize = null; });
    await home(REST);
  }

  /** Reel in, close up, and drift back into the idle swing. */
  async function home(len) {
    focus(1); slow(1); claw.target = null;
    const x0 = claw.tx, g0 = claw.grip;
    await run(0.4, (k) => { claw.len = lerp(len, REST, k); claw.tx = lerp(x0, MID, k); claw.grip = lerp(g0, 0.12, k); }, ease.inOutSine);
    claw.damp = 1.8; claw.phase = 0; claw.amp = 0; claw.idle = true; S.busy = false;
  }

  // ---------- drawing ----------
  /** Everything that never moves: back wall, a heap of toys out of reach, the floor and the chute. */
  function paintBackdrop(c) {
    let g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#3c2468'); g.addColorStop(0.55, '#7a3a93'); g.addColorStop(1, '#c04f92');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = '#ffffff0d'; for (let i = 0; i < 9; i++) for (let j = 0; j < H / 44; j++) { c.beginPath(); c.arc(i * 44 + (j % 2) * 22, j * 44 + 30, 5, 0, 7); c.fill(); }
    g = c.createRadialGradient(W / 2, 20, 10, W / 2, 20, H * 0.8); g.addColorStop(0, '#fff3b855'); g.addColorStop(1, '#fff3b800'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    // the heap behind, dimmed so the toys in reach stand out
    const ids = ['bear', 'bunny', 'frog', 'duck'];
    c.save(); c.beginPath(); c.rect(CHUTE, 0, W, H); c.clip();
    for (let row = 2; row >= 0; row--) for (let i = 0; i < 8; i++) {
      const im = toyImage(ids[(i * 3 + row * 2) % 4]); if (!im.ready) continue;
      const cx = LEFT + 8 + i * 39 + (row % 2) * 19, cy = H - FLOOR - 26 - row * 27 - ((i * 7) % 3) * 4;
      c.save(); c.translate(cx, cy); c.rotate((((i * 5 + row * 3) % 7) - 3) * 0.13); c.drawImage(im.cv, -25, -26, 50, 52); c.restore();
    }
    g = c.createLinearGradient(0, H - FLOOR - 125, 0, H); g.addColorStop(0, '#55286f00'); g.addColorStop(0.3, '#55286fb8'); g.addColorStop(1, '#451f5cd8'); c.fillStyle = g; c.fillRect(CHUTE, H - FLOOR - 125, W, 125 + FLOOR);
    c.restore();
    // floor
    c.fillStyle = '#ff5d9e'; c.fillRect(CHUTE, H - FLOOR, W, FLOOR); c.fillStyle = '#ff8fb9'; c.fillRect(CHUTE, H - FLOOR, W, 5);
    c.fillStyle = INK; c.fillRect(CHUTE, H - FLOOR - 2, W, 2.5);
    // chute
    g = c.createLinearGradient(0, H - 96, 0, H); g.addColorStop(0, '#2a143800'); g.addColorStop(0.35, '#2a1438'); g.addColorStop(1, '#120819'); c.fillStyle = g; c.fillRect(0, H - 96, CHUTE, 96);
  }
  function drawToy(q, size = R * 2.24) {
    const im = toyImage(q.id); if (!im.ready) return;
    x.save(); x.translate(q.x, q.y + R * 0.95); x.scale(1 + q.sq * 0.75, 1 - q.sq); x.translate(0, -R * 0.95); x.rotate(q.a);
    if (q.id === 'swan') { x.shadowColor = '#ffe066'; x.shadowBlur = (10 + Math.sin(S.time * 5) * 5) * S.px; }
    x.drawImage(im.cv, -size / 2, -size * 0.52, size, size * 1.04);
    x.restore();
  }
  /** One prong: shoulder, elbow, tip. side -1 / 1 for the outer pair, 0 for the one at the back. */
  function prong(side) {
    const k = clamp(claw.grip, -0.25, 1);
    const s = side || 0.16;
    const ex = lerp(41, 34, k) * s, ey = lerp(17, 27, k), tipx = lerp(46, 13, k) * s, tipy = lerp(56, 70, k);
    x.beginPath(); x.moveTo(8 * s, 6); x.quadraticCurveTo(ex * 1.12, 4 + ey * 0.2, ex, ey + 8); x.quadraticCurveTo(ex * 1.02, tipy - 12, tipx, tipy);
    x.lineCap = x.lineJoin = 'round';
    x.strokeStyle = INK; x.lineWidth = 11.5; x.stroke();
    x.strokeStyle = side ? '#cdd5e6' : '#8f98b3'; x.lineWidth = 7; x.stroke();
    if (side) { x.save(); x.translate(-1.2, -1); x.strokeStyle = '#ffffffcc'; x.lineWidth = 2; x.stroke(); x.restore(); }
    x.beginPath(); x.arc(tipx, tipy, 5.4, 0, 7); x.fillStyle = '#ff5d9e'; x.fill(); x.strokeStyle = INK; x.lineWidth = 2; x.stroke();
  }
  const atClaw = (fn) => { const c = hub(); x.save(); x.translate(c.x, c.y); x.rotate(-claw.th); fn(); x.restore(); };
  function drawClawBack() { atClaw(() => prong(0)); }
  function drawClawFront() {
    const c = hub(), sag = claw.slack * 15;
    for (const [w, col] of [[6, INK], [3, '#e4e9f5']]) { x.beginPath(); x.moveTo(claw.tx, RAIL); x.quadraticCurveTo((claw.tx + c.x) / 2 + sag, (RAIL + c.y) / 2, c.x, c.y - 14); x.strokeStyle = col; x.lineWidth = w; x.stroke(); }
    atClaw(() => {
      prong(-1); prong(1);
      const g = x.createLinearGradient(-17, 0, 17, 0); g.addColorStop(0, '#ff8fb9'); g.addColorStop(0.35, '#ff5d9e'); g.addColorStop(1, '#c2266c');
      x.beginPath(); x.roundRect(-17, -17, 34, 28, 10); x.fillStyle = g; x.fill(); x.strokeStyle = INK; x.lineWidth = 2.6; x.stroke();
      x.beginPath(); x.roundRect(-8, -24, 16, 9, 3); x.fillStyle = '#cdd5e6'; x.fill(); x.stroke();
      x.beginPath(); x.arc(0, -3, 6, 0, 7); x.fillStyle = claw.toy ? '#8fe3c0' : '#ffe066'; x.fill(); x.lineWidth = 2; x.stroke();
      x.beginPath(); x.roundRect(-12, -13, 9, 4, 2); x.fillStyle = '#ffffff99'; x.fill();
    });
  }
  function drawRail() {
    x.fillStyle = '#2a1438'; x.fillRect(-20, -40, W + 40, 40 + RAIL - 6); x.fillStyle = '#cdd5e6'; x.fillRect(-20, RAIL - 8, W + 40, 5); x.fillStyle = INK; x.fillRect(-20, RAIL - 3, W + 40, 2);
    for (let i = 0; i < 15; i++) { const on = (Math.floor(S.time * (S.busy ? 12 : 4)) + i) % 3 === 0; x.beginPath(); x.arc(12 + i * 24, 7, 3.6, 0, 7); x.fillStyle = on ? '#ffe066' : '#8a5a2c'; x.fill(); }
    x.beginPath(); x.roundRect(claw.tx - 20, RAIL - 13, 40, 15, 5); x.fillStyle = '#ffc93c'; x.fill(); x.strokeStyle = INK; x.lineWidth = 2.4; x.stroke();
    for (const s of [-10, 10]) { x.save(); x.translate(claw.tx + s, RAIL - 6); x.rotate(claw.tx * 0.12); x.beginPath(); x.arc(0, 0, 4, 0, 7); x.fillStyle = '#fff6e8'; x.fill(); x.lineWidth = 1.6; x.stroke(); x.beginPath(); x.moveTo(-3, 0); x.lineTo(3, 0); x.stroke(); x.restore(); }
  }
  /** The prize held up to the glass, with rays turning behind it. */
  function drawPrize() {
    const { toy, t, from, out } = prize, a = clamp(t, 0, 1), cx = W / 2, cy = H * 0.46;
    x.fillStyle = `rgba(42,20,56,${0.62 * a})`; x.fillRect(0, 0, W, H);
    rays(x, cx, cy, H * 0.62, 0.5 * a, reduceMotion() ? 0 : S.time * 0.5);
    const s = out ? a : t, y = out ? cy : lerp(from.y, cy, t) + Math.sin(S.time * 5) * 3;
    x.save(); x.globalAlpha = a; drawToy({ id: toy.id, x: out ? cx : lerp(from.x, cx, t), y, a: Math.sin(S.time * 4) * 0.1, sq: 0 }, 130 * Math.max(0.05, s));
    pill(x, cx, cy + 92, xText(toy.kind.x), 34 * Math.max(0.05, s), '#ffe066', INK); x.restore();
  }
  function draw() {
    const aim = claw.idle ? aimed() : null;
    if (aim) {                             // a soft beam from the claw to the toy it would go for
      const c = hub(), g = x.createLinearGradient(0, c.y + 40, 0, aim.y + R); g.addColorStop(0, '#fff3b800'); g.addColorStop(1, '#fff3b870');
      x.beginPath(); x.moveTo(c.x - 8, c.y + 40); x.lineTo(c.x + 8, c.y + 40); x.lineTo(aim.x + 30, aim.y + R); x.lineTo(aim.x - 30, aim.y + R); x.fillStyle = g; x.fill();
    }
    for (const q of toys) if (!q.held) { x.beginPath(); x.ellipse(q.x, H - FLOOR + 3, R * 0.85, 4, 0, 0, 7); x.fillStyle = '#3a262244'; x.fill(); }
    drawClawBack();
    const target = claw.target;
    for (const q of [...toys].sort((a, b) => a.y - b.y)) if (q !== target) drawToy(q);
    if (target && toys.includes(target)) drawToy(target);
    // low tags sit on the floor strip under each toy; toys higher up carry theirs
    for (const q of toys) if (q.y > 0 && q.tag > 0.1) pill(x, q.x, Math.min(q.y + R * 0.98, H - FLOOR + 13), xText(q.kind.x), 11.5 * q.tag, q.tag > 1.15 ? '#ffe066' : '#fffaf2', INK);
    drawClawFront(); drawRail();
    // the chute's glass front
    x.fillStyle = '#e6f6ff26'; x.fillRect(CHUTE - 1, H - 118, 7, 118); x.strokeStyle = '#ffffff99'; x.lineWidth = 1.5; x.strokeRect(CHUTE - 1, H - 118, 7, 140);
    x.fillStyle = '#ff5d9e'; x.beginPath(); x.roundRect(-8, H - 26, CHUTE + 6, 34, 6); x.fill(); x.strokeStyle = INK; x.lineWidth = 2.4; x.stroke();
    x.font = '900 13px ui-rounded, system-ui, sans-serif'; x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('PRIZE', CHUTE / 2 - 1, H - 12);
    if (flyer) { const k = flyer.t; drawToy({ id: 'swan', x: flyer.x + k * k * 90 * (flyer.x > W / 2 ? -1 : 1), y: flyer.y - k * (H + 40), a: Math.sin(k * 30) * 0.25, sq: Math.sin(k * 40) * 0.12 }); }
  }
  function drawFront() {
    if (prize) drawPrize();
    // glass
    x.fillStyle = '#ffffff0e'; x.beginPath(); x.moveTo(W * 0.62, 0); x.lineTo(W * 0.8, 0); x.lineTo(W * 0.45, H); x.lineTo(W * 0.27, H); x.fill(); x.beginPath(); x.moveTo(W * 0.85, 0); x.lineTo(W * 0.9, 0); x.lineTo(W * 0.55, H); x.lineTo(W * 0.5, H); x.fill();
  }
  return {
    el: S.el, aimed, grab,
    get toys() { return toys.map((q) => q.kind); },
    has: (id) => toys.some((q) => q.id === id),
    /** Drops a toy in from above. */
    add(kind, at = LEFT + R + Math.random() * (WALL_R - LEFT - 2 * R)) { return add(kind, at); },
    /** Fills the pit, already settled. */
    fill(kinds) { toys = []; kinds.forEach((k, i) => { const q = add(k, LEFT + R + (i * (WALL_R - LEFT - 2 * R)) / (kinds.length - 1)); q.y = H - FLOOR - R; q.a = q.lean; }); },
    start(isShown) { toyImage.onReady = S.repaint; S.start(isShown); },
  };
}
