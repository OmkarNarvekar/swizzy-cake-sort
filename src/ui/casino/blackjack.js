// Blackjack: you and Pixie against Oreo the dealer.
import { h } from '../dom.js';
import { sfx } from '../../core/audio.js';
import { wait } from '../../core/tween.js';
import { act, actions, dealBlackjack, handTotal, isNatural } from '../../game/casino/blackjack.js';
import { btn, cat, chipEl, createBets, createTable, dealTo, flip, roundButtons } from './kit.js';

const WORDS = { win: 'Win!', lose: 'Oreo wins', push: 'Push', bust: 'Bust', blackjack: 'Blackjack!', charlie: 'Five-card kitty!' };
const show = (cards) => { const v = handTotal(cards); return v.soft && v.total < 21 ? `${v.total - 10} or ${v.total}` : String(v.total); };

export function createBlackjack(ctx) {
  const t = createTable(ctx, { id: 'blackjack', title: 'Blackjack', help: [
    'Get closer to 21 than Oreo without going over. Faces count 10, aces count 1 or 11.',
    'Hit takes a card. Stand keeps your hand. Double doubles the bet for exactly one more card.',
    'Split turns two cards of the same value into two hands, with a second bet the same size (once per round).',
    'Oreo always draws to 16 and stands on 17. A tie gives your bet back.',
    'An ace with a ten-value card is a blackjack and pays 3 to 2.',
    'House special: reach five cards without going over and you win on the spot.',
  ] });
  const dealer = h('div', { class: 'hand' }), dealerN = h('span', { class: 'bj-n' });
  const you = h('div', { class: 'bj-hands' });
  const book = createBets(ctx, t, { onChange: () => update() });
  const betRow = h('div', { class: 'spots g1' }, book.spot('hand', ['Tap to bet on your hand'], 'big'));
  t.mid.append(h('div', { class: 'felt bj' },
    h('div', { class: 'bj-row' }, cat('oreo'), h('b', {}, 'Oreo deals'), dealerN), dealer,
    h('div', { class: 'bj-rule' }, 'Oreo stands on 17 · blackjack pays 3 to 2'),
    you, h('div', { class: 'bj-row' }, cat('pixie'), h('b', {}, 'You & Pixie'))), betRow);
  let st = null, busy = false, seats = [];
  let update = roundButtons(ctx, t, book, 'DEAL', deal);
  t.say('Tap the table to place a bet.');

  function seat(hand) {
    const cards = h('div', { class: 'hand' }), n = h('span', { class: 'bj-n' }), bet = h('span', { class: 'bj-bet' }), res = h('span', { class: 'bj-res' });
    const s = { el: h('div', { class: 'bj-hand' }, cards, h('div', { class: 'bj-row' }, bet, n, res)), cards, n, bet, res, hand };
    you.append(s.el); seats.push(s);
    return s;
  }
  function labels() {
    seats.forEach((s, i) => {
      s.n.textContent = show(s.hand.cards); s.bet.replaceChildren(chipEl(s.hand.bet));
      s.el.classList.toggle('active', !!st && !st.over && st.active === i && seats.length > 1);
    });
  }

  async function deal() {
    const bet = book.total();
    book.last = { ...book.bets }; book.locked = true; busy = true; update();
    st = dealBlackjack(ctx.rng, bet);
    betRow.style.visibility = 'hidden';
    dealer.replaceChildren(); you.replaceChildren(); seats = []; dealerN.textContent = '';
    const s = seat(st.hands[0]); s.bet.replaceChildren(chipEl(bet));
    t.say('Good luck!');
    await dealTo(s.cards, st.hands[0].cards[0]); await dealTo(dealer, st.dealer[0]);
    await dealTo(s.cards, st.hands[0].cards[1]); await dealTo(dealer, st.dealer[1], { down: true });
    dealerN.textContent = show([st.dealer[0]]);
    labels();
    busy = false;
    if (st.over) finish(); else turn();
  }

  function turn() {
    const a = actions(st), h0 = st.hands[st.active], rich = ctx.save().coins >= h0.bet;
    labels();
    t.say(seats.length > 1 ? `${st.active ? 'Second' : 'First'} hand: ${show(h0.cards)}. What next?` : `You have ${show(h0.cards)}. What next?`);
    const b = (kind, label, cls, on) => { const x = btn(label, () => move(kind), 'small ' + cls); x.disabled = !on; return x; };
    t.actions(b('hit', 'Hit', 'mint', true), b('stand', 'Stand', '', true), b('double', 'Double', 'light', a.double && rich), a.split ? b('split', 'Split', 'light', rich) : null);
  }

  async function move(kind) {
    if (busy || !st || st.over) return;
    const i = st.active, s = seats[i];
    if ((kind === 'double' || kind === 'split') && !ctx.stake(st.hands[i].bet)) return;
    busy = true;
    act(st, kind);
    if (kind === 'split') {
      const s2 = seat(st.hands[1]);
      s2.cards.append(s.cards.lastChild);
      await wait(0.25);
      await dealTo(s.cards, st.hands[0].cards[1]); await dealTo(s2.cards, st.hands[1].cards[1]);
    } else if (kind !== 'stand') await dealTo(s.cards, st.hands[i].cards.at(-1), { pause: 0.4 });
    labels();
    if (st.hands[i].done && handTotal(st.hands[i].cards).total > 21) { s.res.textContent = 'Bust'; sfx.play('hiss'); }
    busy = false;
    if (st.over) finish(); else turn();
  }

  async function finish() {
    busy = true;
    const done = st;
    const staked = done.hands.reduce((n, x) => n + x.bet, 0), returned = done.hands.reduce((n, x) => n + x.returned, 0);
    const r = ctx.settle(staked, returned);
    book.bets = {};
    t.actions(btn('…', () => {}, 'cas-main'));
    await wait(0.3);
    await flip(dealer.children[1], 0.5);
    dealerN.textContent = show(done.dealer.slice(0, 2));
    for (let i = 2; i < done.dealer.length; i++) { t.say('Oreo draws…'); await dealTo(dealer, done.dealer[i], { pause: 0.6 }); dealerN.textContent = show(done.dealer.slice(0, i + 1)); }
    const d = handTotal(done.dealer).total;
    seats.forEach((s) => { s.res.textContent = WORDS[s.hand.result]; s.el.classList.add(s.hand.returned > s.hand.bet ? 'won' : s.hand.returned ? 'push' : 'lost'); });
    const first = done.hands[0].result;
    const lead = seats.length > 1 ? `Oreo has ${d}.` : first === 'blackjack' ? 'Blackjack!' : first === 'charlie' ? 'Five-card kitty!' : first === 'bust' ? 'Over 21.'
      : isNatural(done.dealer) ? 'Oreo has blackjack.' : d > 21 ? `Oreo busts with ${d}!` : `Oreo has ${d}.`;
    t.say(`${lead} ${ctx.outcome(r)}`, r.net > 0 ? 'win' : '');
    sfx.play('meow', { p: r.net > 0 ? 1.15 : 0.85 });
    st = null; busy = false; book.locked = false; betRow.style.visibility = '';
    update = roundButtons(ctx, t, book, 'DEAL', deal);
    book.refresh(); ctx.celebrate(t, r); update();
  }
  return { ...t, waiting: () => !!st && !st.over, refresh: () => { book.refresh(); if (!book.locked) update(); else if (st && !st.over && !busy) turn(); }, leave: () => { if (!book.locked) book.clear(); } };
}
