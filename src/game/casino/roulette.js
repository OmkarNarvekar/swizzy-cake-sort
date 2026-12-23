// Single-zero roulette. Bet ids: n0..n36, pink, blue, even, odd, low, high, d1..d3.
import { CASINO } from '../../content/casino.js';

export const WHEEL = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
const PINK = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
export const colorOf = (n) => (n === 0 ? 'mint' : PINK.has(n) ? 'pink' : 'blue');

export const spinRoulette = (rng) => rng.int(37);

export function wins(id, n) {
  if (id[0] === 'n') return +id.slice(1) === n;
  if (n === 0) return false;
  switch (id) {
    case 'pink': case 'blue': return colorOf(n) === id;
    case 'even': return n % 2 === 0;
    case 'odd': return n % 2 === 1;
    case 'low': return n <= 18;
    case 'high': return n >= 19;
    default: return Math.ceil(n / 12) === +id.slice(1); // dozens
  }
}
export function payRoulette(bets, n) {
  const P = CASINO.roulette, out = {};
  for (const id in bets) {
    const pays = id[0] === 'n' ? P.number : /^d\d$/.test(id) ? P.dozen : P.even;
    out[id] = wins(id, n) ? bets[id] * (1 + pays) : 0;
  }
  return out;
}
