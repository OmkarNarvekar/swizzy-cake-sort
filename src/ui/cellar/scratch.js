// Scratch Cakes: rub off the icing with a finger. Three of a kind wins.
import { h, coinIco } from '../dom.js';
import { icon } from '../icons.js';
import { sfx } from '../../core/audio.js';
import { wait } from '../../core/tween.js';
import { btn, cat } from '../casino/kit.js';
import { CELLAR } from '../../content/cellar.js';
import { printCard } from '../../game/cellar/rules.js';
import { createGame, label, xText } from './kit.js';

const PIC = { paw: () => icon('paw', 46), cake: () => icon('cake', 46), swan: () => icon('swan', 46), coin: coinIco, pixie: () => cat('pixie'), oreo: () => cat('oreo') };
const SIZE = 480, CELL = SIZE / 3, BRUSH = 34, GRID = 6;   // canvas pixels; GRID x GRID sample points per square

export function createScratch(ctx) {
  const t = createGame(ctx, { id: 'scratch', title: 'Scratch Cakes', help: [
    'Rub the icing off all nine squares. Three matching pictures win the prize shown beside them.',
    'There is only ever one winning picture on a card, and about 2 cards in 5 win something.',
    'In a hurry? “Wipe it all” clears the rest for you.',
  ] });
  const prizes = h('div', { class: 'sc-prizes' }, ...[...CELLAR.scratch].reverse().map((s) => h('span', { 'data-id': s.id }, PIC[s.id](), xText(s.x))));
  const cells = h('div', { class: 'sc-cells' }), cv = h('canvas', { width: String(SIZE), height: String(SIZE) });
  const card = h('div', { class: 'sc-card' }, cells, cv);
  t.mid.append(prizes, h('div', { class: 'ce-stage sc-stage' }, card));
  const x = cv.getContext('2d');
  const wipe = btn('Wipe it all', () => wipeAll(), 'light small'), buy = btn('', () => deal(), 'cas-main');
  t.actions(wipe, buy);
  let bet = 0, print = null, open = [], dabs = [], busy = false, lastPt = null, lastSound = 0;

  function ice(blank) {
    x.globalCompositeOperation = 'source-over';
    x.fillStyle = '#ff8fb1'; x.fillRect(0, 0, SIZE, SIZE);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      x.fillStyle = (r + c) % 2 ? '#ffa9c4' : '#ff9abb'; x.fillRect(c * CELL, r * CELL, CELL, CELL);
      if (!blank) { x.fillStyle = '#ffffffb0'; x.font = '900 64px ui-rounded, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', (c + 0.5) * CELL, (r + 0.52) * CELL); }
    }
    const cols = ['#ffe066', '#8fd3ff', '#fff', '#8fe3c0', '#d3b6ff'];
    for (let i = 0; i < 90; i++) { x.save(); x.translate(Math.random() * SIZE, Math.random() * SIZE); x.rotate(Math.random() * 3); x.fillStyle = cols[i % 5]; x.fillRect(-8, -2.5, 16, 5); x.restore(); }
  }
  function deal() {
    if (busy || bet) return;
    const b = ctx.bet(t); if (!b) return;
    bet = b; print = printCard(ctx.rng);
    open = new Array(9).fill(false); dabs = open.map(() => new Set());
    cells.replaceChildren(...print.cells.map((id) => h('div', { class: 'sc-cell' }, PIC[id]())));
    [...prizes.children].forEach((p) => p.classList.remove('on'));
    card.className = 'sc-card fresh'; ice();
    sfx.play('swoosh'); t.say('Rub off the icing.'); update();
  }
  /** Clears one square completely. */
  function bare(i) { x.globalCompositeOperation = 'destination-out'; x.fillRect((i % 3) * CELL, Math.floor(i / 3) * CELL, CELL, CELL); }
  function reveal(i) {
    if (open[i]) return;
    open[i] = true; bare(i);
    const same = print.cells.filter((id, j) => open[j] && id === print.cells[i]).length;
    cells.children[i].classList.add('pop'); sfx.play('hop', { i: same * 2 });
    const left = open.filter((o) => !o).length;
    if (!left) finish(); else if (left === 1) t.say('One square left…');
  }
  function rub(px, py) {
    if (!bet || busy) return;
    const a = lastPt || [px, py], steps = Math.max(1, Math.ceil(Math.hypot(px - a[0], py - a[1]) / (BRUSH / 2)));
    x.globalCompositeOperation = 'destination-out'; x.lineCap = 'round'; x.lineWidth = BRUSH * 2;
    x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(px + 0.01, py); x.stroke();
    lastPt = [px, py];
    if (performance.now() - lastSound > 90) { lastSound = performance.now(); sfx.play('lick'); }
    const step = CELL / GRID, full = [];
    for (let s = 0; s <= steps; s++) {
      const qx = a[0] + ((px - a[0]) * s) / steps, qy = a[1] + ((py - a[1]) * s) / steps;
      for (let gy = Math.max(0, Math.floor((qy - BRUSH) / step)); gy <= Math.min(GRID * 3 - 1, (qy + BRUSH) / step); gy++) for (let gx = Math.max(0, Math.floor((qx - BRUSH) / step)); gx <= Math.min(GRID * 3 - 1, (qx + BRUSH) / step); gx++) {
        if (Math.hypot((gx + 0.5) * step - qx, (gy + 0.5) * step - qy) > BRUSH) continue;
        const i = Math.floor(gy / GRID) * 3 + Math.floor(gx / GRID);
        dabs[i].add(gy * GRID * 3 + gx);
        if (dabs[i].size > GRID * GRID * 0.55) full.push(i);
      }
    }
    full.forEach((i) => { if (!busy) reveal(i); });
  }
  const pt = (e) => { const b = cv.getBoundingClientRect(); return [((e.clientX - b.left) / b.width) * SIZE, ((e.clientY - b.top) / b.height) * SIZE]; };
  cv.addEventListener('pointerdown', (e) => { if (!bet) { deal(); return; } cv.setPointerCapture?.(e.pointerId); lastPt = null; rub(...pt(e)); });
  cv.addEventListener('pointermove', (e) => { if (lastPt) rub(...pt(e)); });
  for (const ev of ['pointerup', 'pointercancel']) cv.addEventListener(ev, () => { lastPt = null; });

  async function wipeAll() {
    if (!bet || busy) return;
    wipe.disabled = true;
    for (let i = 0; i < 9; i++) if (!open[i]) { reveal(i); await wait(0.13); }
  }
  async function finish() {
    if (busy) return;
    busy = true; lastPt = null;
    const r = ctx.pay(t, bet, print.x);
    await wait(0.35);
    print.cells.forEach((id, i) => { if (id === print.win) cells.children[i].classList.add('win'); });
    [...prizes.children].forEach((p) => p.classList.toggle('on', p.dataset.id === print.win));
    card.className = 'sc-card';
    bet = 0; busy = false;
    r.reveal(print.win ? `Three of a kind! ${ctx.outcome(r)}` : `No three this time. ${ctx.outcome(r)}`); update();
  }
  function update() { wipe.disabled = !bet || busy; buy.disabled = !!bet || busy; buy.replaceChildren(...(bet ? ['Scratch away!'] : label('New card', ctx.chip))); }
  ice(true);
  t.say('Tap the card to buy it.');
  return { ...t, refresh: () => { t.refresh(); update(); }, waiting: () => !!bet, leave() { lastPt = null; } };
}
