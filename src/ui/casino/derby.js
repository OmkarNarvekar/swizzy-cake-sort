// The secret behind the curtain: swans, always in pairs, racing down the river.
import { h } from '../dom.js';
import { icon } from '../icons.js';
import { sfx } from '../../core/audio.js';
import { tween, ease } from '../../core/tween.js';
import { CASINO } from '../../content/casino.js';
import { payDerby, progress, runDerby } from '../../game/casino/derby.js';
import { createBets, createTable, roundButtons } from './kit.js';

const swan = (color, size) => { const s = icon('swan', size); s.innerHTML = s.innerHTML.replace('fill="#fff"', `fill="${color}"`); s.querySelector('svg').style.transform = 'scaleX(-1)'; return s; };

export function createDerby(ctx) {
  const t = createTable(ctx, { id: 'derby', title: 'Swan Derby', help: [
    'Five pairs of swans race down the river. Back as many pairs as you like.',
    'Favourites win more often and pay less. Midnight & Star don\'t win often, but they pay 11 to 1.',
    'You found the secret room, so the curtain stays open from now on.',
  ] });
  const book = createBets(ctx, t, { onChange: () => update() });
  const lanes = CASINO.derby.map((s) => {
    const pair = h('div', { class: 'db-pair' }, swan(s.color, 34), swan(s.color, 34)), place = h('span', { class: 'db-place' });
    return { pair, place, el: h('div', { class: 'db-lane' }, h('span', { class: 'db-name' }, s.name), pair, place) };
  });
  t.mid.append(h('div', { class: 'river' }, ...lanes.map((l) => l.el), h('div', { class: 'db-finish' })),
    h('div', { class: 'spots g1 dber' }, ...CASINO.derby.map((s) => book.spot(s.id, [swan(s.color, 26), h('b', {}, s.name), h('small', {}, `${s.pays} to 1`)], 'row'))));
  const update = roundButtons(ctx, t, book, 'RACE', race);
  t.say('Pick a pair, or a few.');

  async function race() {
    book.locked = true; update();
    t.mid.scrollTop = 0; // short phones: bring the river into view
    const res = runDerby(ctx.rng), win = CASINO.derby[res.winner], bets = book.bets, back = payDerby(bets, res.winner);
    const r = ctx.settle(book.total(), Object.values(back).reduce((a, b) => a + b, 0));
    book.last = bets;
    lanes.forEach((l) => { l.place.textContent = ''; l.el.classList.remove('won'); l.pair.style.left = '0%'; });
    t.say('Ready… steady… swim!');
    sfx.play('honk');
    const end = Math.max(...res.lanes.map((l) => l.time));
    let lead = -1, called = 0, placed = 0;
    await tween({ dur: end, ease: ease.linear, onUpdate: (_, raw) => {
      const now = raw * end, at = res.lanes.map((l) => progress(l, now));
      at.forEach((p, i) => {
        lanes[i].pair.style.left = `calc((100% - 72px) * ${Math.max(0, p)})`;
        lanes[i].pair.style.transform = `translateY(${Math.sin(now * 7 + i) * 2}px)`;
      });
      while (placed < res.order.length && now >= res.lanes[res.order[placed]].time) {
        const i = res.order[placed++]; lanes[i].place.textContent = ['1st', '2nd', '3rd', '4th', '5th'][placed - 1];
        if (placed === 1) { lanes[i].el.classList.add('won'); sfx.play('splash'); sfx.play('honk'); t.say(`${CASINO.derby[i].name} win it!`); }
      }
      const first = at.indexOf(Math.max(...at));
      if (!placed && first !== lead && now - called > 1.6 && now > 0.8) { lead = first; called = now; t.say(`${CASINO.derby[first].name} take the lead!`); sfx.play('splash'); }
    } });
    const s = ctx.save(); s.book.derby = (s.book.derby || 0) + 1; ctx.persist();
    for (const id in back) book.mark(id, back[id] ? 'win' : 'lose');
    t.say(`${win.name} win the race! ${ctx.outcome(r)}`, r.net > 0 ? 'win' : '');
    book.bets = {}; book.locked = false; book.refresh(); ctx.celebrate(t, r); update();
  }
  return { ...t, refresh: () => { book.refresh(); update(); }, leave: () => book.clear() };
}
