// Sprinkle Drop: a cherry bounces through the pegs into a prize cup. Drop as many as you like at once.
import { h } from '../dom.js';
import { sfx } from '../../core/audio.js';
import { tween } from '../../core/tween.js';
import { btn } from '../casino/kit.js';
import { CELLAR } from '../../content/cellar.js';
import { dropCherry } from '../../game/cellar/rules.js';
import { cherryEl } from './art.js';
import { createGame, label, xText } from './kit.js';

const { rows, cups } = CELLAR.drop;
const DX = 100 / cups.length, TOP = 9, PEGS = 76;      // percent of the board
const rowY = (r) => TOP + ((r + 0.7) * PEGS) / rows;
const MAX = 8;                                         // cherries in the air at once
const tier = (x) => (x >= 10 ? 'top' : x >= 3 ? 'hi' : x >= 1 ? 'mid' : 'lo');

export function createDrop(ctx) {
  const t = createGame(ctx, { id: 'drop', title: 'Sprinkle Drop', help: [
    'Drop a cherry and see which cup it bounces into. The number on the cup times your bet is what comes back.',
    'Every peg is a coin toss, so most cherries land near the middle. An edge cup catches about 1 in 128.',
    `You can have up to ${MAX} cherries falling at once.`,
  ] });
  const cupEls = cups.map((x) => h('div', { class: 'dr-cup ' + tier(x) }, xText(x).replace('x0.', 'x.')));
  const board = h('div', { class: 'ce-stage dr-board' });
  // cherries bounce on the middle r + 1 pegs of a row; one more on each side frames it where there is room
  for (let r = 0; r < rows; r++) for (let i = -1; i <= r + 1; i++) {
    const off = i - r / 2;
    if (Math.abs(off) < cups.length / 2) board.append(h('i', { class: 'peg', style: `left:${50 + off * DX}%;top:${rowY(r)}%` }));
  }
  board.append(h('div', { class: 'dr-cups' }, ...cupEls));
  t.mid.append(board);
  const go = btn('', () => drop(), 'cas-main');
  t.actions(go);
  let falling = 0;

  async function drop() {
    if (falling >= MAX) return;
    const bet = ctx.bet(t);
    if (!bet) return;
    const d = dropCherry(ctx.rng), r = ctx.pay(t, bet, d.x);   // booked now, shown when it lands
    falling++; update();
    const el = cherryEl(); board.append(el);
    sfx.play('bloop');
    // stops: above the first peg, then beside one peg per row, then the cup
    const xs = [50, 50], ys = [1, rowY(0) - 5];
    let x = 50;
    d.path.forEach((right, i) => { x += (right ? 0.5 : -0.5) * DX; xs.push(x); ys.push(i < rows - 1 ? rowY(i + 1) - 5 : 93); });
    const hops = xs.length - 1;
    let last = -1;
    await tween({ dur: 0.28 * hops, ease: (k) => k, onUpdate: (k) => {
      const at = Math.min(k * hops, hops - 1e-6), i = Math.floor(at), f = at - i;
      if (i !== last) { if (i) { sfx.play(i < hops - 1 ? 'tick' : 'pap'); } last = i; }
      const lift = i ? 4.2 * Math.sin(Math.PI * Math.min(1, f * 1.6)) * (f < 0.625 ? 1 : 0) : 0;
      el.style.left = `${xs[i] + (xs[i + 1] - xs[i]) * f}%`;
      el.style.top = `${ys[i] + (ys[i + 1] - ys[i]) * f * f - lift}%`;
      el.style.setProperty('--r', `${(xs[i] - 50) * 12 + f * 60}deg`);
    } });
    el.remove(); falling--;
    const cup = cupEls[d.cup];
    cup.classList.remove('hit'); void cup.offsetWidth; cup.classList.add('hit');
    r.reveal(`${xText(d.x)}! ${ctx.outcome(r)}`); update();
  }
  function update() { go.disabled = falling >= MAX; go.replaceChildren(...label('Drop a cherry', ctx.chip)); }
  t.say('Tap as fast as you like.');
  return { ...t, refresh: () => { t.refresh(); update(); }, leave() {} };
}
