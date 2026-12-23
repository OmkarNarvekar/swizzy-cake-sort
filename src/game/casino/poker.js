// Five-card draw video poker, jacks or better.
import { CASINO } from '../../content/casino.js';
import { createShoe } from './cards.js';

/** Best hand in five cards: an entry of CASINO.poker, or null. */
export function rankHand(cards) {
  const counts = {};
  for (const c of cards) counts[c.r] = (counts[c.r] || 0) + 1;
  const groups = Object.values(counts).sort((a, b) => b - a);
  const flush = cards.every((c) => c.s === cards[0].s);
  const rs = cards.map((c) => c.r).sort((a, b) => a - b);
  const royalRun = rs.join() === '1,10,11,12,13';
  const straight = groups.length === 5 && (royalRun || rs[4] - rs[0] === 4);
  const highPair = Object.keys(counts).some((r) => counts[r] === 2 && (+r === 1 || +r >= 11));
  const id = flush && royalRun ? 'royal' : flush && straight ? 'sflush'
    : groups[0] === 4 ? 'four' : groups[0] === 3 && groups[1] === 2 ? 'full'
    : flush ? 'flush' : straight ? 'straight' : groups[0] === 3 ? 'three'
    : groups[0] === 2 && groups[1] === 2 ? 'twopair' : highPair ? 'jacks' : null;
  return CASINO.poker.find((p) => p.id === id) || null;
}

export function dealPoker(rng, bet, shoe = createShoe(rng)) {
  return { shoe, bet, cards: Array.from({ length: 5 }, () => shoe.draw()), over: false, rank: null, returned: 0 };
}

/** Swap every card that isn't held, then score. */
export function drawPoker(st, held) {
  if (st.over) return st;
  st.cards = st.cards.map((c, i) => (held[i] ? c : st.shoe.draw()));
  st.over = true;
  st.rank = rankHand(st.cards);
  st.returned = st.rank ? st.bet * st.rank.x : 0;
  return st;
}
