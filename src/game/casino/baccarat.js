// Punto banco baccarat. Pixie is the "player" hand, Oreo is the "banker".
import { CASINO } from '../../content/casino.js';
import { createShoe } from './cards.js';

const val = (c) => (c.r >= 10 ? 0 : c.r);
export const total = (cards) => cards.reduce((n, c) => n + val(c), 0) % 10;

/** Does Oreo draw? third = Pixie's third card value, or null if she stood. */
export function bankerDraws(t, third) {
  if (third == null) return t <= 5;
  if (t <= 2) return true;
  if (t === 3) return third !== 8;
  if (t === 4) return third >= 2 && third <= 7;
  if (t === 5) return third >= 4 && third <= 7;
  if (t === 6) return third === 6 || third === 7;
  return false;
}

export function dealBaccarat(rng, shoe = createShoe(rng, CASINO.baccarat.decks)) {
  const pixie = [], oreo = [];
  pixie.push(shoe.draw()); oreo.push(shoe.draw()); pixie.push(shoe.draw()); oreo.push(shoe.draw());
  const natural = total(pixie) >= 8 || total(oreo) >= 8;
  if (!natural) {
    let third = null;
    if (total(pixie) <= 5) { const c = shoe.draw(); pixie.push(c); third = val(c); }
    if (bankerDraws(total(oreo), third)) oreo.push(shoe.draw());
  }
  const p = total(pixie), o = total(oreo);
  return {
    pixie, oreo, natural, totals: { pixie: p, oreo: o },
    winner: p > o ? 'pixie' : o > p ? 'oreo' : 'tie',
    pixiePair: pixie[0].r === pixie[1].r, oreoPair: oreo[0].r === oreo[1].r,
  };
}

/** Coins that come back for each bet: { id: returned }. A tie gives Pixie and Oreo bets back. */
export function payBaccarat(bets, res) {
  const pays = CASINO.baccarat.pays, out = {};
  for (const id in bets) {
    const won = id === 'pixiePair' || id === 'oreoPair' ? res[id] : res.winner === id;
    const push = res.winner === 'tie' && (id === 'pixie' || id === 'oreo');
    out[id] = won ? bets[id] * (1 + pays[id]) : push ? bets[id] : 0;
  }
  return out;
}
