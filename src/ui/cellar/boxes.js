// Mystery Boxes: open one present, then see what was in the other two.
import { h } from '../dom.js';
import { sfx } from '../../core/audio.js';
import { wait } from '../../core/tween.js';
import { btn } from '../casino/kit.js';
import { wrapBoxes } from '../../game/cellar/rules.js';
import { createGame, label, xText } from './kit.js';

export function createBoxes(ctx) {
  const t = createGame(ctx, { id: 'boxes', title: 'Mystery Boxes', help: [
    'Tap a present to bet your chip and open it. The number inside times your bet is what comes back.',
    'Usually one present is a winner, one gives a little back and one is just crumbs.',
    'About one time in a hundred, a present holds x25.',
  ] });
  const boxes = [0, 1, 2].map((i) => {
    const prize = h('b', { class: 'bx-prize' });
    const el = h('button', { class: 'bx b' + i, 'aria-label': `Present ${i + 1}`, onclick: () => open(i) }, prize, h('span', { class: 'bx-box' }), h('span', { class: 'bx-lid' }));
    return { el, prize };
  });
  t.mid.append(h('div', { class: 'ce-stage bx-stage' }, ...boxes.map((b) => b.el)));
  const again = btn('', () => open(ctx.rng.int(3)), 'cas-main');
  t.actions(again);
  let busy = false;

  const lift = (i, x, mine) => {
    const b = boxes[i];
    b.prize.replaceChildren(x ? xText(x) : 'Crumbs');
    b.el.classList.add('open'); if (mine) b.el.classList.add('mine'); if (x > 1) b.el.classList.add('good');
  };
  async function open(i) {
    if (busy) return;
    const bet = ctx.bet(t); if (!bet) return;
    busy = true; update();
    if (boxes[0].el.classList.contains('open')) { boxes.forEach((b) => { b.el.className = b.el.className.replace(/ (open|mine|good)/g, ''); }); sfx.play('land'); await wait(0.3); }
    const inside = wrapBoxes(ctx.rng), r = ctx.pay(t, bet, inside[i]);
    boxes[i].el.classList.add('shake'); sfx.play('scratch'); t.say('Shake, shake…');
    await wait(0.55);
    boxes[i].el.classList.remove('shake'); lift(i, inside[i], true); sfx.play('bloop');
    r.reveal(inside[i] ? `${xText(inside[i])}! ${ctx.outcome(r)}` : `Just crumbs. ${ctx.outcome(r)}`);
    await wait(0.6);
    [0, 1, 2].filter((k) => k !== i).forEach((k) => lift(k, inside[k])); sfx.play('swoosh');
    await wait(0.25);
    busy = false; update();
  }
  function update() { boxes.forEach((b) => { b.el.disabled = busy; }); again.disabled = busy; again.replaceChildren(...label('Pick one for me', ctx.chip)); }
  t.say('Pick a present, any present.');
  return { ...t, refresh: () => { t.refresh(); update(); }, leave() {} };
}
