// Cake roulette: strawberry pink, blueberry blue and one mint zero.
import { h } from '../dom.js';
import { sfx } from '../../core/audio.js';
import { tween, ease } from '../../core/tween.js';
import { WHEEL, colorOf, payRoulette, spinRoulette } from '../../game/casino/roulette.js';
import { createBets, createTable, drawWheel, roundButtons, wheelTarget } from './kit.js';

const HEX = { pink: '#ff5d9e', blue: '#4a5bd0', mint: '#2bb99a' };

export function createRoulette(ctx) {
  const t = createTable(ctx, { id: 'roulette', title: 'Cake Roulette', help: [
    'Guess where the ball lands. Put chips on as many spots as you like, then spin.',
    'A single number pays 35 to 1. A dozen (1–12, 13–24, 25–36) pays 2 to 1.',
    'Pink, blue, odd, even, 1–18 and 19–36 pay 1 to 1.',
    'If the ball lands on 0, only a chip on 0 wins.',
  ] });
  const cv = h('canvas', { width: '560', height: '560' });
  drawWheel(cv, WHEEL.map((n) => ({ label: String(n), color: HEX[colorOf(n)], ink: '#fff' })), { font: 26, hub: 0.6, flat: true });
  const ball = h('div', { class: 'rl-ball' }, h('i')), num = h('div', { class: 'rl-num' }, '?');
  const hist = h('div', { class: 'cr-hist', 'aria-label': 'Recent numbers' });
  const book = createBets(ctx, t, { onChange: () => update() });
  const cells = [];
  for (let d = 0; d < 3; d++) {
    for (let r = 0; r < 2; r++) {
      for (let c = 1; c <= 6; c++) { const n = d * 12 + r * 6 + c; cells.push(book.spot('n' + n, String(n), 'cell ' + colorOf(n))); }
      if (!r) cells.push(book.spot('d' + (d + 1), [`${d * 12 + 1}–${d * 12 + 12}`, h('small', {}, '2 to 1')], 'cell doz'));
    }
  }
  t.mid.append(
    h('div', { class: 'rl-top' }, h('div', { class: 'rl-wheel' }, cv, ball, num), hist),
    h('div', { class: 'rl-grid' }, book.spot('n0', '0', 'cell mint zero'), ...cells),
    h('div', { class: 'spots g6 rl-out' }, ...[['low', '1–18'], ['even', 'Even'], ['pink', 'Pink'], ['blue', 'Blue'], ['odd', 'Odd'], ['high', '19–36']].map(([id, l]) => book.spot(id, l, id))));
  const update = roundButtons(ctx, t, book, 'SPIN', spin);
  t.say('Pick a number, a colour, or a few of each.');
  let angle = 0;

  async function spin() {
    book.locked = true; update();
    t.mid.scrollTop = 0; // short phones: bring the wheel into view
    const n = spinRoulette(ctx.rng), bets = book.bets, back = payRoulette(bets, n);
    const r = ctx.settle(book.total(), Object.values(back).reduce((a, b) => a + b, 0));
    book.last = bets;
    num.textContent = ''; num.className = 'rl-num';
    t.say('Round and round it goes…');
    sfx.play('whee');
    const from = angle, to = wheelTarget(from, WHEEL.indexOf(n), 37, 3);
    let tick = 0;
    await tween({ dur: 3.6, ease: ease.outCubic, onUpdate: (k, raw) => {
      cv.style.transform = `rotate(${from + (to - from) * k}deg)`;
      const a = -360 * 5 * (1 - k), drop = raw < 0.7 ? 0 : ease.outBounce((raw - 0.7) / 0.3);
      ball.style.transform = `rotate(${a}deg)`;
      ball.style.setProperty('--in', drop);
      const s = Math.floor(-a / 40); if (s !== tick) { tick = s; sfx.play('tick'); }
    } });
    angle = to % 360;
    sfx.play('land');
    num.textContent = n; num.classList.add(colorOf(n));
    for (const id in back) book.mark(id, back[id] ? 'win' : 'lose');
    if (!bets['n' + n]) book.mark('n' + n, 'push');
    hist.prepend(h('i', { class: colorOf(n) }, String(n))); while (hist.children.length > 10) hist.lastChild.remove();
    const col = { pink: 'pink', blue: 'blue', mint: 'mint' }[colorOf(n)];
    t.say(`${n}, ${col}. ${ctx.outcome(r)}`, r.net > 0 ? 'win' : '');
    book.bets = {}; book.locked = false; book.refresh(); ctx.celebrate(t, r); update();
  }
  return { ...t, refresh: () => { book.refresh(); update(); }, leave: () => book.clear() };
}
