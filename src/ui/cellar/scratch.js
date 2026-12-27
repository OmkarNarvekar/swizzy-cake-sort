// Scratch Cakes: rub off the icing with a finger. Three of a kind wins, and any three cats count.
// The icing is a canvas of its own; whatever is rubbed away falls off as crumbs.
import { h, coinIco } from '../dom.js';
import { icon } from '../icons.js';
import { sfx } from '../../core/audio.js';
import { btn, cat } from '../casino/kit.js';
import { CELLAR } from '../../content/cellar.js';
import { alike, printCard, scratchHopes } from '../../game/cellar/rules.js';
import { iconImage } from './art.js';
import { CONFETTI, FONT, INK, clamp, coin, createStage, glow, inCubic, lerp, rand, rays, spotlight, wobble } from './engine.js';
import { createGame, label, xText } from './kit.js';
import { drawHead } from './puppets.js';

const PIC = { paw: () => icon('paw', 46), cake: () => icon('cake', 46), swan: () => icon('swan', 46), coin: coinIco, cats: () => h('span', { class: 'sc-mix' }, cat('oreo'), cat('pixie')), pixie: () => cat('pixie'), oreo: () => cat('oreo') };
const W = 360, SIZE = 480, CELL = SIZE / 3, BRUSH = 34, GRID = 6;   // icing pixels; GRID x GRID sample points per square
const ICING = ['#ff8fb1', '#ffa9c4', '#ffc4d6', '#ffe066', '#8fd3ff'];

/** One picture, about `s` wide, centred on 0,0. */
function drawPic(x, id, s) {
  if (id === 'cats') { for (const [who, k] of [['pixie', 1], ['oreo', -1]]) { x.save(); x.translate(k * s * 0.3, k * s * -0.06); drawPic(x, who, s * 0.72); x.restore(); } return; }
  if (id === 'coin') return coin(x, 0, 0, s * 0.42);
  if (id === 'oreo' || id === 'pixie') { x.save(); x.translate(0, s * 0.06); x.scale(s / 132, s / 132); drawHead(x, id, { eyes: 'happy', mouth: 'grin' }); x.restore(); return; }
  const p = iconImage(id); if (p.ready) x.drawImage(p.im, -s / 2, -s / 2, s, s);
}

export function createScratch(ctx) {
  const t = createGame(ctx, { id: 'scratch', title: 'Scratch Cakes', min: CELLAR.scratchMin, help: [
    'Rub the icing off all nine squares. Three matching pictures win the prize shown beside them.',
    'Any three cats win too, in any mix of Oreo and Pixie. Three of the same cat win a lot more.',
    `A card costs at least ${CELLAR.scratchMin.toLocaleString('en-US')} coins.`,
    'There is only ever one winning three on a card, and about 2 cards in 5 win something.',
    'In a hurry? “Wipe it all” clears the rest for you.',
  ] });
  const prizes = h('div', { class: 'sc-prizes' }, ...[...CELLAR.scratch].reverse().map((s) => h('span', { 'data-id': s.id }, PIC[s.id](), xText(s.x))));
  let H = 420;
  const S = createStage({ W, label: 'A scratch card with nine squares', reduceMotion: () => ctx.save().settings.reduceMotion, step, draw, over, backdrop, resized: () => { H = S.H; } });
  S.cv.classList.add('sc-canvas');
  t.mid.append(prizes, S.el);
  const wipe = btn('Wipe it all', () => wipeAll(), 'light small'), buy = btn('', () => deal(), 'cas-main');
  t.actions(wipe, buy);
  const foil = document.createElement('canvas'); foil.width = foil.height = SIZE;
  const f = foil.getContext('2d');
  ['paw', 'cake', 'swan'].forEach(iconImage);

  let bet = 0, print = null, open = new Array(9).fill(false), dabs = [], busy = false, lastPt = null, lastSound = 0, wiping = false;
  // card: its place in the air; squares: how each picture sits; paw: Pixie's helping paw; prize: the winning picture held up
  const card = { x: 0, y: 0, a: 0, s: 1, sq: wobble(0, 380, 15), tilt: wobble(0, 160, 9), shine: 0, grey: 0 };
  const squares = Array.from({ length: 9 }, () => ({ pop: wobble(1, 420, 14), win: 0, lift: 0, pair: 0 }));
  const paw = { x: 0, y: 0, on: 0 };
  let prize = null;

  const side = () => Math.min(326, H - 26), mid = () => ({ x: W / 2, y: H / 2 });
  const cellAt = (i) => { const u = side() / 3, m = mid(); return { x: m.x + ((i % 3) - 1) * u, y: m.y + (Math.floor(i / 3) - 1) * u }; };
  const toFoil = (p) => { const u = side(), m = mid(); return [((p.x - m.x) / u + 0.5) * SIZE, ((p.y - m.y) / u + 0.5) * SIZE]; };
  const toWorld = (px, py) => { const u = side(), m = mid(); return { x: m.x + (px / SIZE - 0.5) * u, y: m.y + (py / SIZE - 0.5) * u }; };

  function step(dt, real) {
    card.sq.step(dt); card.tilt.step(dt); card.shine = Math.max(0, card.shine - dt * 1.3);
    for (const q of squares) q.pop.step(dt);
    paw.on = lerp(paw.on, (lastPt || wiping) && bet ? 1 : 0, 1 - Math.exp(-real * 16));
  }
  function ice(blank) {
    f.globalCompositeOperation = 'source-over'; f.clearRect(0, 0, SIZE, SIZE);
    const g = f.createLinearGradient(0, 0, SIZE, SIZE); g.addColorStop(0, '#ffa3c0'); g.addColorStop(0.5, '#ff8fb1'); g.addColorStop(1, '#f77aa2'); f.fillStyle = g; f.fillRect(0, 0, SIZE, SIZE);
    // piped swirls, one per square
    for (let i = 0; i < 9; i++) {
      const cx = ((i % 3) + 0.5) * CELL, cy = (Math.floor(i / 3) + 0.5) * CELL;
      f.strokeStyle = '#ffffff30'; f.lineWidth = 13; f.lineCap = 'round'; f.beginPath(); for (let a = 0; a < 13; a += 0.3) f.lineTo(cx + Math.cos(a) * a * 4.6, cy + Math.sin(a) * a * 4.6); f.stroke();
      if (!blank) { f.font = `900 74px ${FONT}`; f.textAlign = 'center'; f.textBaseline = 'middle'; f.fillStyle = '#c9436f66'; f.fillText('?', cx, cy + 8); f.fillStyle = '#fff'; f.fillText('?', cx, cy + 3); }
    }
    f.strokeStyle = '#d9587f55'; f.lineWidth = 4; f.setLineDash([12, 10]); f.beginPath(); for (const k of [1, 2]) { f.moveTo(k * CELL, 0); f.lineTo(k * CELL, SIZE); f.moveTo(0, k * CELL); f.lineTo(SIZE, k * CELL); } f.stroke(); f.setLineDash([]);
    for (let i = 0; i < 90; i++) { f.save(); f.translate(Math.random() * SIZE, Math.random() * SIZE); f.rotate(Math.random() * 3); f.fillStyle = CONFETTI[i % 6]; f.beginPath(); f.roundRect(-9, -3, 18, 6, 3); f.fill(); f.restore(); }
  }

  async function deal() {
    if (busy || bet) return;
    const b = ctx.bet(t); if (!b) return;
    const used = !!print; bet = b; busy = S.busy = true; update();
    [...prizes.children].forEach((p) => p.classList.remove('on', 'near'));
    // the old card is flicked away, the new one is slapped down
    if (used) { sfx.play('swoosh'); const x0 = card.x, y0 = card.y, a0 = card.a; await S.run(0.2, (k) => { card.x = lerp(x0, -430, k); card.y = y0 - 40 * k; card.a = a0 - 0.7 * k; }, inCubic); }
    print = printCard(ctx.rng); open = new Array(9).fill(false); dabs = open.map(() => new Set()); prize = null; card.grey = 0; ice();
    squares.forEach((q) => { q.pop.at = q.pop.to = 1; q.pop.v = q.win = q.lift = q.pair = 0; });
    const spin = rand(0.5, 0.9);
    sfx.play('whoosh');
    await S.run(0.24, (k) => { card.x = lerp(60, 0, k); card.y = lerp(-H, 0, k); card.a = spin * (1 - k); card.s = lerp(1.5, 1, k); }, inCubic);
    card.sq.v = 5; card.tilt.v = 1.2; card.shine = 1; sfx.play('thump'); S.jolt(7);
    const u = side() / 2; for (const [dx, dy] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) S.puff(6, { x: W / 2 + dx * u, y: H / 2 + dy * u }, { v: 130, r: 6, life: 0.5, w: dy ? u * 2 : 0, h: dx ? u * 2 : 0 });
    t.say('Rub off the icing.'); busy = S.busy = false; update();
  }
  /** Clears one square completely. */
  function bare(i) { f.globalCompositeOperation = 'destination-out'; f.fillRect((i % 3) * CELL, Math.floor(i / 3) * CELL, CELL, CELL); }
  function reveal(i) {
    if (open[i]) return;
    open[i] = true; bare(i);
    const mates = print.cells.map((id, j) => j).filter((j) => open[j] && alike(print.cells[j], print.cells[i])), at = cellAt(i), left = open.filter((o) => !o).length;
    squares[i].pop.at = 0.2; squares[i].pop.v = 6; card.tilt.v += ((i % 3) - 1) * 0.35; card.sq.v += 1;
    sfx.play('hop', { i: mates.length * 2 }); sfx.play('munch');
    S.puff(13, at, { kind: 'crumb', v: 190, g: 700, r: 5.5, life: 0.8, cols: ICING });
    S.ring(at, side() / 6, '#ffffffcc', 0.3);
    if (mates.length === 2) { mates.forEach((j) => { squares[j].pair = 1; squares[j].pop.v = 5; }); for (const id of scratchHopes(...mates.map((j) => print.cells[j]))) prizes.querySelector(`[data-id=${id}]`).classList.add('near'); }
    // the last square always gets the same held breath, whatever is under it
    if (!left) finish(i);
    else if (left === 1) { const k = open.indexOf(false), p = cellAt(k); t.say('One square left…'); S.focus(1.22, p.x, p.y, 4); sfx.play('almost'); }
  }
  function rub(px, py) {
    if (!bet || busy) return;
    const a = lastPt || [px, py], steps = Math.max(1, Math.ceil(Math.hypot(px - a[0], py - a[1]) / (BRUSH / 2)));
    f.globalCompositeOperation = 'destination-out'; f.lineCap = 'round'; f.lineWidth = BRUSH * 2;
    f.beginPath(); f.moveTo(a[0], a[1]); f.lineTo(px + 0.01, py); f.stroke();
    lastPt = [px, py];
    const at = toWorld(px, py); paw.x = at.x; paw.y = at.y;
    const step = CELL / GRID, full = []; let fresh = 0;
    for (let s = 0; s <= steps; s++) {
      const qx = a[0] + ((px - a[0]) * s) / steps, qy = a[1] + ((py - a[1]) * s) / steps;
      for (let gy = Math.max(0, Math.floor((qy - BRUSH) / step)); gy <= Math.min(GRID * 3 - 1, (qy + BRUSH) / step); gy++) for (let gx = Math.max(0, Math.floor((qx - BRUSH) / step)); gx <= Math.min(GRID * 3 - 1, (qx + BRUSH) / step); gx++) {
        if (Math.hypot((gx + 0.5) * step - qx, (gy + 0.5) * step - qy) > BRUSH) continue;
        const i = Math.floor(gy / GRID) * 3 + Math.floor(gx / GRID), key = gy * GRID * 3 + gx;
        if (open[i] || dabs[i].has(key)) continue;
        dabs[i].add(key); fresh++;
        if (dabs[i].size > GRID * GRID * 0.55) full.push(i);
      }
    }
    // icing curls off under the paw
    if (fresh) {
      S.puff(Math.min(5, 1 + fresh), at, { kind: 'crumb', up: true, v: 130, g: 800, r: 4, life: 0.75, cols: ICING, w: 24 });
      if (performance.now() - lastSound > 80) { lastSound = performance.now(); sfx.play('scratch'); }
    }
    full.forEach((i) => { if (!busy) reveal(i); });
  }
  const pt = (e) => toFoil(S.point(e));
  S.cv.addEventListener('pointerdown', (e) => { if (!bet) { deal(); return; } if (wiping) return; S.cv.setPointerCapture?.(e.pointerId); lastPt = null; rub(...pt(e)); });
  S.cv.addEventListener('pointermove', (e) => { if (lastPt && !wiping) rub(...pt(e)); });
  for (const ev of ['pointerup', 'pointercancel']) S.cv.addEventListener(ev, () => { if (!wiping) lastPt = null; });

  async function wipeAll() {
    if (!bet || busy || wiping) return;
    wiping = S.busy = true; update();
    // Pixie's paw does it, square by square
    for (let i = 0; i < 9 && bet && !busy; i++) if (!open[i]) {
      const cx = ((i % 3) + 0.5) * CELL, cy = (Math.floor(i / 3) + 0.5) * CELL, last = open.filter((o) => !o).length === 1;
      if (last) await S.run(0.3);
      lastPt = [cx - 60, cy - 46];
      await S.run(0.13, (k) => { if (!open[i] && !busy) rub(cx + Math.sin(k * 9) * 58, cy + lerp(-50, 50, k)); });
      reveal(i);
    }
    wiping = false; lastPt = null;
  }
  async function finish(last) {
    if (busy) return;
    busy = S.busy = true; lastPt = null; update();
    const r = ctx.pay(t, bet, print.x), won = print.win; bet = 0;
    const p = cellAt(last);
    S.slow(0.5); S.focus(1.3, p.x, p.y, 12); S.hitStop(0.08);
    await S.run(0.26); S.slow(1); S.focus();
    if (won) {
      const three = print.cells.map((id, i) => i).filter((i) => alike(print.cells[i], won));
      await S.run(0.12);
      for (const [n, i] of three.entries()) { squares[i].win = 1; squares[i].pop.v = 9; S.ring(cellAt(i), 62, '#ffe066', 0.45); S.puff(7, cellAt(i), { kind: 'star', v: 190, g: 0, r: 8, life: 0.5, cols: ['#ffe066', '#fff'] }); S.jolt(3 + n * 2); sfx.play('hop', { i: 3 + n * 3 }); await S.run(0.17); }
      [...prizes.children].forEach((q) => { q.classList.remove('near'); q.classList.toggle('on', q.dataset.id === won); });
      // all three leap off the card and become one
      sfx.play('swoosh'); await S.run(0.34, (k) => { for (const i of three) squares[i].lift = k; }, inCubic);
      prize = { id: won, k: 0, sq: 0 }; S.hitStop(0.06); S.jolt(print.x >= 5 ? 14 : 8); sfx.play('tada');
      S.confetti(mid(), print.x >= 5 ? 90 : 34, { up: false, v: 420 }); S.ring(mid(), 170, '#fff', 0.5);
      S.shout(xText(print.x), W / 2, H / 2 + 74, { size: print.x >= 5 ? 68 : 50, life: 2.2, front: true, tilt: -0.05 });
      r.reveal(`${won === 'cats' ? 'Three cats!' : 'Three of a kind!'} ${ctx.outcome(r)}`);
      await S.run(0.5, (k) => { prize.k = k; }, S.ease.outBack);
    } else {
      [...prizes.children].forEach((q) => q.classList.remove('near'));
      r.reveal(`No three this time. ${ctx.outcome(r)}`);
      // the card sags on one pin
      sfx.play('creak'); squares.forEach((q) => { q.pair = 0; });
      await S.run(0.5, (k) => { card.a = 0.05 * k; card.y = 5 * k; card.grey = Math.min(1, k); }, S.ease.outBack);
    }
    busy = S.busy = false; update();
  }

  // ---------- drawing ----------
  function backdrop(c) {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#7b3f8c'); g.addColorStop(1, '#3f1f57'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.save(); c.translate(W / 2, H / 2); c.rotate(Math.PI / 4); for (let i = -14; i < 14; i++) for (let k = -14; k < 14; k++) if ((i + k) % 2) { c.fillStyle = '#ffffff0b'; c.fillRect(i * 30, k * 30, 30, 30); } c.restore();
  }
  function draw(x) {
    const u = side(), cu = u / 3, m = mid();
    if (prize) rays(x, m.x, m.y, H, 0.6 * clamp(prize.k, 0, 1), S.calm() ? 0 : S.time * 0.5);
    x.save(); x.translate(m.x + card.x, m.y + card.y); x.rotate(card.a + card.tilt.at * 0.06); x.scale(card.s * (1 + card.sq.at * 0.25), card.s * (1 - card.sq.at * 0.25)); x.translate(-u / 2, -u / 2);
    x.beginPath(); x.roundRect(-5, 3 + (card.s - 1) * 60, u + 10, u + 12, 22); x.fillStyle = '#1b0a2a66'; x.fill();
    // golden scalloped frame
    x.fillStyle = '#ffc93c'; x.strokeStyle = INK; x.lineWidth = 3; x.beginPath(); x.roundRect(-8, -8, u + 16, u + 16, 24); x.fill(); x.stroke();
    x.save(); x.beginPath(); x.roundRect(0, 0, u, u, 17); x.clip(); x.fillStyle = '#fff6e8'; x.fillRect(0, 0, u, u);
    for (let i = 0; i < 9; i++) {
      const q = squares[i], cx = (i % 3) * cu, cy = Math.floor(i / 3) * cu;
      x.fillStyle = q.win ? '#ffe066' : q.pair ? '#fff0b8' : (i % 2 ? '#fff6e8' : '#ffeedd'); x.fillRect(cx, cy, cu + 1, cu + 1);
      if (print && !q.lift) { x.save(); x.translate(cx + cu / 2, cy + cu / 2); if (q.pair || q.win) x.rotate(Math.sin(S.time * (q.win ? 14 : 7) + i) * (q.win ? 0.13 : 0.06)); const s = clamp(q.pop.at, 0.05, 1.7) * (1 + q.win * 0.12); x.scale(s, s); drawPic(x, print.cells[i], cu * 0.64); x.restore(); }
    }
    x.strokeStyle = '#e6cfb3'; x.lineWidth = 2; x.beginPath(); for (const k of [1, 2]) { x.moveTo(k * cu, 0); x.lineTo(k * cu, u); x.moveTo(0, k * cu); x.lineTo(u, k * cu); } x.stroke();
    if (card.grey) { x.fillStyle = `rgba(70,40,90,${0.34 * card.grey})`; x.fillRect(0, 0, u, u); }
    // the icing casts a thin shadow, so its edge reads as thick
    x.save(); x.shadowColor = '#7a2b4a88'; x.shadowBlur = 5 * S.px; x.shadowOffsetY = 3 * S.px; x.drawImage(foil, 0, 0, u, u); x.restore();
    const idle = !bet && !print ? (S.time * 0.45) % 1.6 : 1 - card.shine;
    if (idle < 1) { x.save(); x.translate(lerp(-u * 0.5, u * 1.5, idle), 0); x.transform(1, 0, -0.45, 1, 0, 0); x.fillStyle = '#ffffff55'; x.fillRect(0, 0, 46, u * 1.1); x.fillRect(58, 0, 12, u * 1.1); x.restore(); }
    x.restore();
    x.beginPath(); x.roundRect(0, 0, u, u, 17); x.strokeStyle = INK; x.lineWidth = 2.6; x.stroke();
    x.restore();
    if (print) squares.forEach((q, i) => { if (!q.lift || q.lift >= 1) return; const a = cellAt(i); x.save(); x.translate(lerp(a.x, m.x, q.lift), lerp(a.y, m.y, q.lift) - Math.sin(Math.PI * q.lift) * 40); x.rotate(q.lift * Math.PI * 2); x.scale(1.1 + Math.sin(Math.PI * q.lift) * 0.5, 1.1 + Math.sin(Math.PI * q.lift) * 0.5); drawPic(x, print.cells[i], cu * 0.64); x.restore(); });
    if (prize) { x.globalAlpha = 0.45 * clamp(prize.k, 0, 1); x.fillStyle = '#4a2068'; x.beginPath(); x.roundRect(m.x - u / 2, m.y - u / 2, u, u, 17); x.fill(); x.globalAlpha = 1; glow(x, m.x, m.y - 20, 150, '#fff3b8', 0.8 * clamp(prize.k, 0, 1)); x.save(); x.translate(m.x, m.y - 24 + Math.sin(S.time * 3) * 4); x.rotate(Math.sin(S.time * 2.4) * 0.08); x.scale(prize.k, prize.k); drawPic(x, prize.id, 150); x.restore(); }
    if (paw.on > 0.03) {
      x.save(); x.translate(paw.x, paw.y + (1 - paw.on) * 50); x.rotate(-0.28 + Math.sin(S.time * 30) * 0.05); x.globalAlpha = paw.on; x.lineJoin = 'round'; x.strokeStyle = INK; x.lineWidth = 3;
      x.beginPath(); x.moveTo(-15, 8); x.lineTo(-19, 620); x.lineTo(21, 620); x.lineTo(15, 8); x.closePath(); x.fillStyle = '#ee8f40'; x.fill(); x.stroke();
      x.fillStyle = '#cf7026'; x.fillRect(-14, 46, 15, 6); x.fillRect(-14, 64, 11, 6); x.fillRect(-15, 120, 17, 6); x.fillRect(-15, 138, 12, 6);
      x.beginPath(); x.ellipse(0, 2, 21, 17, 0, 0, 7); x.fillStyle = '#fffaf3'; x.fill(); x.stroke(); x.lineWidth = 2.4; x.beginPath(); x.moveTo(-7, -13); x.lineTo(-7, -4); x.moveTo(7, -13); x.lineTo(7, -4); x.stroke(); x.restore();
    }
  }
  function over(x) { spotlight(x, W, H, W / 2, H / 2, H * 0.5, clamp((S.zoom - 1.03) * 2.6, 0, 0.6)); }
  function update() { wipe.disabled = !bet || busy || wiping; buy.disabled = !!bet || busy; buy.replaceChildren(...(bet ? ['Scratch away!'] : label('New card', t.chip()))); }
  ice(true);
  t.say('Tap the card to buy it.');
  return { ...t, refresh: () => { t.refresh(); update(); if (t.shown) S.start(() => t.shown); }, waiting: () => !!bet, leave() { if (!wiping) lastPt = null; } };
}
