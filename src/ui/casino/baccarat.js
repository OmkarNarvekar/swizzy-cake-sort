// Baccarat: Pixie's hand against Oreo's.
import { h } from '../dom.js';
import { icon } from '../icons.js';
import { sfx } from '../../core/audio.js';
import { wait } from '../../core/tween.js';
import { dealBaccarat, payBaccarat, total } from '../../game/casino/baccarat.js';
import { cat, createBets, createTable, dealTo, flip, fmt, roundButtons } from './kit.js';

const NAME = { pixie: 'Pixie', oreo: 'Oreo', tie: 'Tie' };

export function createBaccarat(ctx) {
  const t = createTable(ctx, { id: 'baccarat', title: 'Baccarat', help: [
    'Bet on whose hand ends closest to 9: Pixie, Oreo, or a tie. You never have to choose a card.',
    'Aces count 1, tens and faces count 0, and only the last digit matters, so 7 + 8 is 5.',
    'Both cats get two cards. An 8 or 9 wins right away. Otherwise a cat may draw a third card, following the usual casino rules.',
    'Pixie and Oreo pay 1 to 1 (no commission here). A tie pays 8 to 1, and gives Pixie and Oreo bets back.',
    'Pair bets pay 11 to 1 if that cat\'s first two cards match.',
  ] });
  const hand = {}, score = {}, side = {};
  const seat = (who) => (side[who] = h('div', { class: 'bac-side' },
    h('div', { class: 'bac-who' }, cat(who), h('b', {}, NAME[who]), (score[who] = h('span', { class: 'bac-n' }, '·'))),
    (hand[who] = h('div', { class: 'hand' }))));
  const beads = h('div', { class: 'beads', 'aria-label': 'Recent winners' });
  const book = createBets(ctx, t, { onChange: () => update() });
  t.mid.append(
    h('div', { class: 'felt bac-felt' }, seat('pixie'), seat('oreo')), beads,
    h('div', { class: 'spots g3' },
      book.spot('pixie', ['Pixie', h('small', {}, '1 to 1')], 'pixie big'),
      book.spot('tie', [icon('swan', 26), 'Tie', h('small', {}, '8 to 1')], 'big'),
      book.spot('oreo', ['Oreo', h('small', {}, '1 to 1')], 'oreo big')),
    h('div', { class: 'spots g2' },
      book.spot('pixiePair', ['Pixie pair', h('small', {}, '11 to 1')]),
      book.spot('oreoPair', ['Oreo pair', h('small', {}, '11 to 1')])));
  const update = roundButtons(ctx, t, book, 'DEAL', play);
  t.say('Who gets closest to 9? Place your chips.');

  async function play() {
    book.locked = true; update();
    const bets = book.bets, res = dealBaccarat(ctx.rng), back = payBaccarat(bets, res);
    const staked = book.total(), returned = Object.values(back).reduce((a, b) => a + b, 0);
    const r = ctx.settle(staked, returned);
    book.last = bets;
    for (const w of ['pixie', 'oreo']) { hand[w].replaceChildren(); score[w].textContent = '·'; side[w].classList.remove('won'); }
    t.say('Cards are coming…');
    const els = { pixie: [], oreo: [] };
    for (const i of [0, 1]) for (const w of ['pixie', 'oreo']) els[w].push(await dealTo(hand[w], res[w][i], { down: true }));
    for (const w of ['pixie', 'oreo']) {
      await flip(els[w][0], 0.3); await flip(els[w][1], 0.4);
      score[w].textContent = total(res[w].slice(0, 2));
    }
    if (res.natural) { t.say('A natural! No more cards.'); await wait(0.6); }
    for (const w of ['pixie', 'oreo']) if (res[w][2]) {
      t.say(`${NAME[w]} takes a third card…`);
      const c = await dealTo(hand[w], res[w][2], { down: true, pause: 0.7 });
      await flip(c, 0.5);
      score[w].textContent = res.totals[w];
    }
    if (res.winner !== 'tie') side[res.winner].classList.add('won');
    for (const id in back) book.mark(id, back[id] > bets[id] ? 'win' : back[id] ? 'push' : 'lose');
    beads.append(h('i', { class: res.winner, title: NAME[res.winner] }, { pixie: 'P', oreo: 'O', tie: 'T' }[res.winner]));
    while (beads.children.length > 16) beads.firstChild.remove();
    const line = res.winner === 'tie' ? `It's a tie at ${res.totals.pixie}!` : `${NAME[res.winner]} wins ${Math.max(res.totals.pixie, res.totals.oreo)} to ${Math.min(res.totals.pixie, res.totals.oreo)}.`;
    if (res.winner !== 'tie') sfx.play('meow', { p: res.winner === 'oreo' ? 0.85 : 1.15 });
    t.say(`${line} ${ctx.outcome(r)}`, r.net > 0 ? 'win' : '');
    book.bets = {}; book.locked = false; book.refresh(); ctx.celebrate(t, r); update();
  }
  return { ...t, refresh: () => { book.refresh(); update(); }, leave: () => book.clear() };
}
