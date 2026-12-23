// Video poker, jacks or better.
import { h } from '../dom.js';
import { sfx } from '../../core/audio.js';
import { wait } from '../../core/tween.js';
import { CASINO } from '../../content/casino.js';
import { dealPoker, drawPoker, rankHand } from '../../game/casino/poker.js';
import { btn, cardEl, createBets, createTable, dealTo, flip, fmt, roundButtons } from './kit.js';

export function createPoker(ctx) {
  const t = createTable(ctx, { id: 'poker', title: 'Video Poker', help: [
    'You get five cards. Tap the ones to keep, then draw: the rest are swapped once.',
    'The table shows what each hand gives back per coin bet. Jacks or better returns your bet, and everything above it is a win.',
    'Pixie is the queen, Oreo is the king and the swan is the jack.',
    'Not sure? Keep any pair, or four cards of the same suit.',
  ] });
  const rows = {};
  const table = h('div', { class: 'pk-table' }, ...CASINO.poker.map((p) => (rows[p.id] = h('div', {}, h('span', {}, p.name), h('b')))));
  const hand = h('div', { class: 'hand pk-hand' });
  const book = createBets(ctx, t, { onChange: () => update() });
  const betRow = h('div', { class: 'spots g1' }, book.spot('hand', ['Tap to add to your bet'], 'big'));
  t.mid.append(h('div', { class: 'felt pk' }, table, hand), betRow);
  let st = null, held = [], busy = false;
  let update = () => {};
  const idle = () => { const base = roundButtons(ctx, t, book, 'DEAL', deal); update = () => { base(); prizes(book.total()); }; update(); };
  const prizes = (bet) => { for (const p of CASINO.poker) rows[p.id].lastChild.textContent = bet ? fmt(p.x * bet) : '×' + p.x; };
  const light = (rank) => { for (const id in rows) rows[id].classList.toggle('on', rank?.id === id); };
  const slot = (el, i) => h('button', { class: 'pk-slot', onclick: () => hold(i) }, el, h('span', { class: 'pk-held' }, 'KEEP'));
  hand.append(...Array.from({ length: 5 }, (_, i) => slot(cardEl(null, { down: true }), i)));
  idle();
  t.say('Place a bet and see what you get.');

  function hold(i) {
    if (!st || st.over || busy) return;
    held[i] = !held[i]; hand.children[i].classList.toggle('held', held[i]);
    sfx.play(held[i] ? 'pap' : 'clear');
  }

  async function deal() {
    busy = true; held = [false, false, false, false, false];
    book.last = { ...book.bets }; book.locked = true; update();
    st = dealPoker(ctx.rng, book.total());
    prizes(st.bet); light(null);
    betRow.style.visibility = 'hidden';
    hand.replaceChildren();
    for (let i = 0; i < 5; i++) {
      const s = slot('', i); hand.append(s);
      s.firstChild.remove();
      const c = await dealTo(s, st.cards[i], { pause: 0.16 }); s.prepend(c);
    }
    const now = rankHand(st.cards); light(now);
    t.say(now ? `${now.name} already! Tap the cards to keep, then draw.` : 'Tap the cards to keep, then draw.');
    busy = false;
    t.actions(btn('DRAW', draw, 'mint cas-main'));
  }

  async function draw() {
    if (busy || !st) return;
    busy = true;
    drawPoker(st, held);
    const r = ctx.settle(st.bet, st.returned);
    for (let i = 0; i < 5; i++) {
      if (held[i]) continue;
      const c = cardEl(st.cards[i], { down: true });
      hand.children[i].firstChild.replaceWith(c);
      await wait(0.12);
      await flip(c, 0.22);
    }
    light(st.rank);
    t.say(st.rank ? `${st.rank.name}! ${ctx.outcome(r)}` : `Nothing this time. ${ctx.outcome(r)}`, r.net > 0 ? 'win' : '');
    st = null; busy = false; book.bets = {}; book.locked = false; betRow.style.visibility = '';
    idle(); book.refresh(); ctx.celebrate(t, r);
  }
  return { ...t, waiting: () => !!st && !st.over, refresh: () => { book.refresh(); if (!book.locked) update(); }, leave: () => { if (!book.locked) book.clear(); } };
}
