// The Crumb Cellar's little 2D engine: one canvas "stage" per game.
// It owns the clock (slow motion, hit-stop), the camera (zoom, shake), particles, floating text and tap areas.
// A game supplies step(dt), draw(x) in world units, and optionally over(x) for things in front of the camera.
import { h } from '../dom.js';
import { ease } from '../../core/tween.js';

export const INK = '#3a2622';
export const FONT = 'ui-rounded, system-ui, sans-serif';
export const CONFETTI = ['#ff5d9e', '#ffe066', '#2de2e6', '#8fe3c0', '#d3b6ff', '#ffffff'];
export const lerp = (a, b, k) => a + (b - a) * k;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const inCubic = (k) => k * k * k;
export const rand = (a, b) => a + Math.random() * (b - a);

/** A value on a spring: poke .v to make it wobble, set .to to move it. */
export function wobble(at = 0, stiff = 260, damp = 14) {
  return { at, v: 0, to: at, stiff, damp, step(dt) { this.v += ((this.to - this.at) * this.stiff - this.v * this.damp) * dt; this.at += this.v * dt; return this.at; } };
}

/**
 * W: world width; the height follows the element's shape. reduceMotion(): no zoom, shake, slow motion or spinning rays.
 * backdrop(c, W, H) paints what never moves, once per size.
 */
export function createStage({ W = 360, cls = '', label = '', reduceMotion = () => false, step = () => {}, draw = () => {}, over = () => {}, backdrop = null, resized = () => {}, onTap = null }) {
  const cv = h('canvas', { class: 'cl-canvas ' + cls, role: 'img', 'aria-label': label });
  const x = cv.getContext('2d'), el = h('div', { class: 'ce-stage' }, cv);
  let px = 1, still = null, bits = [], texts = [], anims = [], areas = [];
  let speed = 1, freeze = 0, shake = 0, running = false, last = 0, alive = () => false;
  const cam = { z: 1, x: W / 2, y: 200 }, look = { z: 1, x: W / 2, y: 200, rate: 7 };

  const s = {
    el, cv, x, W, H: 420, time: 0, busy: false, floor: Infinity, ease,
    get px() { return px; }, get zoom() { return cam.z; },
    calm: reduceMotion,
    /** Animates in stage time, so slow motion slows it too. Resolves when done. */
    run: (dur, fn = () => {}, e = ease.linear) => new Promise((done) => anims.push({ t: 0, dur: Math.max(dur, 1e-4), fn, e, done })),
    jolt(n) { if (!reduceMotion()) shake = Math.max(shake, n); },
    slow(v) { speed = reduceMotion() ? 1 : v; },
    hitStop(sec) { freeze = Math.max(freeze, sec); },
    /** Camera: zoom z on a point. rate: how quickly it gets there. */
    focus(z = 1, fx = W / 2, fy = s.H / 2, rate = 7) { look.z = reduceMotion() ? Math.min(1, z) : z; look.x = fx; look.y = fy; look.rate = rate; },
    cut() { cam.z = look.z; cam.x = look.x; cam.y = look.y; },
    /**
     * n particles at a point. kind: dust, star, paper, crumb, coin, ring, spark. up: only upwards. v speed, g gravity,
     * r size, life seconds, cols colours, front: in front of the camera.
     */
    puff(n, at, o = {}) {
      if (reduceMotion()) n = Math.ceil(n / 3);
      for (let i = 0; i < n; i++) {
        const a = o.dir != null ? o.dir + (Math.random() - 0.5) * (o.spread ?? 0.8) : o.up ? -Math.PI * Math.random() : Math.random() * 7, v = (o.v ?? 90) * (0.4 + Math.random());
        bits.push({ x: at.x + (Math.random() - 0.5) * (o.w || 0), y: at.y + (Math.random() - 0.5) * (o.h || 0), vx: Math.cos(a) * v, vy: Math.sin(a) * v * (o.flat || 1), g: o.g ?? 60, r: (o.r || 5) * (0.6 + Math.random() * 0.8), a: Math.random() * 6, w: (Math.random() - 0.5) * 14, life: -(o.wait || 0) * Math.random(), max: (o.life || 0.6) * (0.7 + Math.random() * 0.6), kind: o.kind || 'dust', col: o.cols ? o.cols[i % o.cols.length] : '#fff3dc', front: !!o.front });
      }
      if (bits.length > 420) bits.splice(0, bits.length - 420);
    },
    ring(at, r = 60, col = '#fff', life = 0.4) { bits.push({ x: at.x, y: at.y, vx: 0, vy: 0, g: 0, r, a: 0, w: 0, life: 0, max: life, kind: 'ring', col }); },
    confetti(at, n = 40, o = {}) { s.puff(n, at, { kind: 'paper', up: true, v: 460, r: 5, g: 620, life: 1.7, cols: CONFETTI, front: true, ...o }); },
    /** Chunky outlined text that slams in, hangs and floats off. */
    shout(text, tx, ty, o = {}) { texts.push({ text, x: tx, y: ty, size: o.size || 34, col: o.col || '#ffe066', t: 0, life: o.life || 1.1, rise: o.rise ?? 26, tilt: o.tilt ?? (Math.random() - 0.5) * 0.16, front: !!o.front }); },
    clearTexts() { texts = []; },
    /** An invisible button over part of the world, so taps, keyboards and screen readers all work. rect() -> [x, y, w, h] */
    area(name, rect, fn) { const b = h('button', { class: 'ce-area', 'aria-label': name, onclick: fn }); areas.push({ b, rect }); el.append(b); place(); return b; },
    /** Where a pointer event is in the world, seen through the camera. */
    point(e) { const b = cv.getBoundingClientRect(), v = lens(); return { x: v.cx + (((e.clientX - b.left) / b.width) * W - W / 2) / v.z, y: v.cy + (((e.clientY - b.top) / b.height) * s.H - s.H / 2) / v.z }; },
    repaint() { still = null; },
    /** Runs while isShown() is true, and always finishes a round that has started (busy). */
    start(isShown) { alive = isShown; if (running) return; running = true; last = performance.now(); requestAnimationFrame(tick); },
  };
  if (onTap) cv.addEventListener('click', (e) => onTap(s.point(e)));

  function place() { for (const { b, rect } of areas) { const [ax, ay, aw, ah] = rect(); b.style.cssText = `left:${(ax / W) * 100}%;top:${(ay / s.H) * 100}%;width:${(aw / W) * 100}%;height:${(ah / s.H) * 100}%`; } }
  function resize() {
    const w = cv.clientWidth, hh = cv.clientHeight;
    if (!w || !hh) return;
    const d = Math.min(2, window.devicePixelRatio || 1), cw = Math.round(w * d), ch = Math.round(hh * d);
    if (cv.width !== cw || cv.height !== ch || !px) {
      cv.width = cw; cv.height = ch; px = cw / W;
      const was = s.H; s.H = ch / px; still = null;
      if (look.z === 1) { look.y = cam.y = s.H / 2; }
      resized(s.H - was); place();
    }
    if (!still && backdrop) { still = document.createElement('canvas'); still.width = cv.width; still.height = cv.height; const c = still.getContext('2d'); c.scale(px, px); backdrop(c, W, s.H); }
  }
  function advance(real) {
    if (freeze > 0) { freeze -= real; real *= 0.04; }
    const dt = real * speed;
    s.time += dt;
    for (const a of [...anims]) { a.t += dt; const k = Math.min(1, a.t / a.dur); a.fn(a.e(k), k); if (k >= 1) { anims.splice(anims.indexOf(a), 1); a.done(); } }
    step(dt, real);
    for (const b of bits) {
      b.life += dt; if (b.life < 0) continue;
      b.vy += b.g * dt; b.vx *= 1 - dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt;
      if (b.y > s.floor - b.r * 0.6 && b.vy > 0 && (b.kind === 'coin' || b.kind === 'crumb')) { b.y = s.floor - b.r * 0.6; b.vy *= -0.42; b.vx *= 0.7; b.w *= 0.5; }
    }
    bits = bits.filter((b) => b.life < b.max);
    for (const t of texts) t.t += dt;
    texts = texts.filter((t) => t.t < t.life);
    const f = 1 - Math.exp(-real * look.rate);
    cam.z = lerp(cam.z, look.z, f); cam.x = lerp(cam.x, look.x, f); cam.y = lerp(cam.y, look.y, f);
    shake *= Math.exp(-real * 9);
  }
  function drawBits(front) {
    for (const b of bits) {
      if (b.front !== front || b.life < 0) continue;
      const k = 1 - b.life / b.max;
      x.save(); x.globalAlpha = Math.min(1, k * 1.8); x.translate(b.x, b.y);
      if (b.kind === 'ring') { x.beginPath(); x.arc(0, 0, b.r * (1 - k * k), 0, 7); x.strokeStyle = b.col; x.lineWidth = 7 * k; x.stroke(); x.restore(); continue; }
      if (b.kind === 'spark') { x.rotate(Math.atan2(b.vy, b.vx)); x.strokeStyle = b.col; x.lineWidth = b.r * 0.5; x.lineCap = 'round'; x.beginPath(); x.moveTo(-b.r * 2 * k, 0); x.lineTo(b.r * k, 0); x.stroke(); x.restore(); continue; }
      x.rotate(b.a); x.fillStyle = b.col;
      if (b.kind === 'paper') { x.scale(1, Math.cos(b.a * 2)); x.fillRect(-b.r, -b.r * 0.6, b.r * 2, b.r * 1.2); }
      else if (b.kind === 'star') { x.beginPath(); for (let i = 0; i < 8; i++) { const r = (i % 2 ? 0.35 : 1) * b.r * k, a = (i * Math.PI) / 4; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.fill(); }
      else if (b.kind === 'crumb') { x.beginPath(); x.ellipse(0, 0, b.r, b.r * 0.75, 0, 0, 7); x.fill(); x.strokeStyle = INK; x.lineWidth = 1.4; x.stroke(); }
      else if (b.kind === 'coin') { x.rotate(-b.a * 0.7); x.scale(Math.max(0.25, Math.abs(Math.cos(b.a * 1.5))), 1); coin(x, 0, 0, b.r); }
      else { x.globalAlpha = k * 0.55; x.beginPath(); x.arc(0, 0, b.r * (1.6 - k * 0.6), 0, 7); x.fill(); }
      x.restore();
    }
  }
  function drawTexts(front) {
    for (const t of texts) {
      if (t.front !== front) continue;
      const k = t.t / t.life, pop = t.t < 0.3 ? ease.outBack(t.t / 0.3) : 1;
      x.save(); x.globalAlpha = clamp((1 - k) * 4, 0, 1); x.translate(t.x, t.y - t.rise * ease.outCubic(k)); x.rotate(t.tilt); x.scale(lerp(2, 1, clamp(t.t / 0.14, 0, 1)) * pop, lerp(2, 1, clamp(t.t / 0.14, 0, 1)) * pop);
      inkText(x, t.text, 0, 0, t.size, t.col); x.restore();
    }
  }
  /** Zoom about a point, never past the edges. */
  function lens() { const z = Math.max(1, cam.z), hw = W / 2 / z, hh = s.H / 2 / z; return { z, cx: clamp(cam.x, hw, W - hw), cy: clamp(cam.y, hh, s.H - hh) }; }
  function render() {
    resize();
    const H = s.H;
    x.setTransform(px, 0, 0, px, 0, 0); x.globalAlpha = 1;
    x.clearRect(0, 0, W, H);
    const { z, cx, cy } = lens();
    x.translate(W / 2 + (Math.random() - 0.5) * shake, H / 2 + (Math.random() - 0.5) * shake); x.scale(z, z); x.translate(-cx, -cy);
    if (still) { if (shake > 0.5) x.drawImage(still, -shake, -shake, W + shake * 2, H + shake * 2); x.drawImage(still, 0, 0, W, H); }
    draw(x); drawBits(false); drawTexts(false);
    x.setTransform(px, 0, 0, px, 0, 0);
    over(x); drawBits(true); drawTexts(true);
  }
  function tick(now) {
    if (!alive() && !s.busy) { running = false; return; }
    advance(clamp((now - last) / 1000, 0.001, 0.034)); last = now;
    if (alive()) render();
    requestAnimationFrame(tick);
  }
  return s;
}

// ---------- shared brushes ----------
export function inkText(x, text, tx, ty, size, col = '#ffe066', w = 0.24) {
  x.font = `900 ${size}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  x.strokeStyle = INK; x.lineWidth = size * w; x.strokeText(text, tx, ty + size * 0.05); x.fillStyle = col; x.fillText(text, tx, ty);
}
export function pill(c, cx, cy, text, size, bg = '#fffaf2', ink = INK) {
  c.font = `900 ${size}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  const w = c.measureText(text).width + size * 0.9, hh = size * 1.4;
  c.beginPath(); c.roundRect(cx - w / 2, cy - hh / 2, w, hh, hh / 2); c.fillStyle = bg; c.fill(); c.lineWidth = 1.6; c.strokeStyle = INK; c.stroke();
  c.fillStyle = ink; c.fillText(text, cx, cy + size * 0.06);
}
export function coin(x, cx, cy, r) {
  x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fillStyle = '#ffc93c'; x.fill(); x.strokeStyle = '#a86400'; x.lineWidth = r * 0.22; x.stroke();
  x.beginPath(); x.arc(cx, cy, r * 0.62, 0, 7); x.strokeStyle = '#e59a12'; x.lineWidth = r * 0.16; x.stroke();
  x.beginPath(); x.arc(cx, cy, r * 0.72, 3.6, 4.7); x.strokeStyle = '#fff6c8'; x.lineWidth = r * 0.22; x.lineCap = 'round'; x.stroke();
}
/** Turning light rays behind something worth looking at. */
export function rays(x, cx, cy, R, alpha, turn, cols = ['#ffe06666', '#ff8fb166']) {
  if (alpha <= 0) return;
  x.save(); x.translate(cx, cy); x.rotate(turn); x.globalAlpha *= alpha;
  for (let i = 0; i < 12; i++) { x.rotate(Math.PI / 6); x.beginPath(); x.moveTo(0, 0); x.lineTo(-R * 0.14, -R); x.lineTo(R * 0.14, -R); x.fillStyle = cols[i % 2]; x.fill(); }
  x.restore();
}
export function glow(x, cx, cy, r, col, alpha = 1) {
  const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, col); g.addColorStop(1, col.slice(0, 7) + '00');
  x.save(); x.globalAlpha *= clamp(alpha, 0, 1); x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2); x.restore();
}
/** Dims everything outside a circle: attention, please. */
export function spotlight(x, W, H, cx, cy, r, alpha) {
  if (alpha <= 0.01) return;
  const g = x.createRadialGradient(cx, cy, r * 0.55, cx, cy, r * 1.5); g.addColorStop(0, 'rgba(24,10,36,0)'); g.addColorStop(1, `rgba(24,10,36,${alpha})`); x.fillStyle = g; x.fillRect(0, 0, W, H);
}
export const shadow = (x, cx, cy, rx, a = 0.28) => { x.beginPath(); x.ellipse(cx, cy, Math.max(0, rx), Math.max(0, rx * 0.2), 0, 0, 7); x.fillStyle = `rgba(20,8,30,${a})`; x.fill(); };
