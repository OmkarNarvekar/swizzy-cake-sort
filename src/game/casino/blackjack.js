// Blackjack against Oreo, who stands on every 17. One split, double any first two cards,
// and a five-card hand that hasn't bust wins on the spot.
import { CASINO } from '../../content/casino.js';
import { createShoe } from './cards.js';

const val = (c) => Math.min(c.r, 10);
export function handTotal(cards) {
  const hard = cards.reduce((n, c) => n + val(c), 0);
  const soft = cards.some((c) => c.r === 1) && hard + 10 <= 21;
  return { total: soft ? hard + 10 : hard, soft };
}
const tot = (cards) => handTotal(cards).total;
export const isNatural = (cards) => cards.length === 2 && tot(cards) === 21;

export function dealBlackjack(rng, bet, shoe = createShoe(rng, CASINO.blackjack.decks)) {
  const a = shoe.draw(), d1 = shoe.draw(), b = shoe.draw(), d2 = shoe.draw();
  const st = { shoe, dealer: [d1, d2], hands: [{ cards: [a, b], bet, done: false }], active: 0, split: false, over: false, dealerPlays: false };
  if (isNatural(st.dealer) || isNatural(st.hands[0].cards)) { st.hands[0].done = true; finish(st); }
  return st;
}

export function actions(st) {
  const h = st.hands[st.active];
  if (st.over || !h) return { hit: false, stand: false, double: false, split: false };
  const two = h.cards.length === 2;
  return { hit: true, stand: true, double: two, split: two && !st.split && val(h.cards[0]) === val(h.cards[1]) };
}

/** kind: 'hit' | 'stand' | 'double' | 'split'. Double and split need another h.bet staked first. */
export function act(st, kind) {
  if (!actions(st)[kind]) return false;
  const h = st.hands[st.active];
  if (kind === 'split') {
    st.split = true;
    const moved = h.cards.pop();
    h.cards.push(st.shoe.draw());
    st.hands.push({ cards: [moved, st.shoe.draw()], bet: h.bet, done: false });
    for (const x of st.hands) if (tot(x.cards) === 21) x.done = true;
  } else if (kind === 'stand') h.done = true;
  else {
    if (kind === 'double') { h.bet *= 2; h.done = true; }
    h.cards.push(st.shoe.draw());
    if (tot(h.cards) >= 21 || h.cards.length >= CASINO.blackjack.charlie) h.done = true;
  }
  st.active = st.hands.findIndex((x) => !x.done);
  if (st.active < 0) finish(st);
  return true;
}

const isCharlie = (h) => h.cards.length >= CASINO.blackjack.charlie && tot(h.cards) <= 21;

function finish(st) {
  st.over = true; st.active = -1;
  const natural = !st.split && isNatural(st.hands[0].cards);
  // Oreo only draws if a hand is still waiting on him.
  st.dealerPlays = !natural && !isNatural(st.dealer) && st.hands.some((h) => tot(h.cards) <= 21 && !isCharlie(h));
  if (st.dealerPlays) while (tot(st.dealer) < 17) st.dealer.push(st.shoe.draw());
  const d = tot(st.dealer);
  for (const h of st.hands) {
    const p = tot(h.cards);
    if (natural) h.result = isNatural(st.dealer) ? 'push' : 'blackjack';
    else if (p > 21) h.result = 'bust';
    else if (isCharlie(h)) h.result = 'charlie';
    else if (isNatural(st.dealer)) h.result = 'lose';
    else h.result = d > 21 || p > d ? 'win' : p === d ? 'push' : 'lose';
    h.returned = { push: h.bet, blackjack: h.bet + Math.ceil(h.bet * CASINO.blackjack.natural), win: h.bet * 2, charlie: h.bet * 2 }[h.result] || 0;
  }
}
