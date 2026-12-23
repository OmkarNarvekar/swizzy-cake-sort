// Craps. Bets are { id: coins } with ids:
//   pass, dont, odds, field, any7, craps, place4..place10, hard4..hard10
// Place and hard bets nap (can't win or lose) until a point is set, then stay up until a 7.
import { CASINO } from '../../content/casino.js';

export const POINTS = [4, 5, 6, 8, 9, 10];

/** Can this bet be placed right now? */
export function canBet(id, { point, bets }) {
  if (id === 'pass' || id === 'dont') return !point;
  if (id === 'odds') return !!point && bets.pass > 0;
  return true;
}
/** Can this bet be picked back up? Pass and Don't pass are locked in once the point is set. */
export const canTake = (id, { point }) => !(point && (id === 'pass' || id === 'dont'));

/**
 * Resolve one throw. Returns:
 *   bets     what is still on the table
 *   staked   coins that left the table, returned = coins paid back for everything
 *   results  [{ id, kind: 'win'|'lose'|'push', profit }]
 *   event    'natural' | 'craps' | 'point' | 'made' | 'sevenout' | 'roll'
 */
export function resolveRoll({ point, bets }, d1, d2) {
  const C = CASINO.craps, n = d1 + d2, hard = d1 === d2;
  const left = { ...bets }, results = [];
  let staked = 0, returned = 0;
  const off = (id) => { staked += bets[id]; delete left[id]; };
  const win = (id, pays, stays = false) => {
    const profit = Math.ceil(bets[id] * pays - 1e-9);
    returned += profit;
    if (!stays) { returned += bets[id]; off(id); }
    results.push({ id, kind: 'win', profit });
  };
  const lose = (id) => { off(id); results.push({ id, kind: 'lose', profit: -bets[id] }); };
  const push = (id) => { returned += bets[id]; off(id); results.push({ id, kind: 'push', profit: 0 }); };

  let event = 'roll', next = point;
  if (!point) {
    if (n === 7 || n === 11) event = 'natural';
    else if (n === 2 || n === 3 || n === 12) event = 'craps';
    else { event = 'point'; next = n; }
  } else if (n === point) { event = 'made'; next = 0; }
  else if (n === 7) { event = 'sevenout'; next = 0; }

  for (const id in bets) {
    if (id === 'pass') {
      if (event === 'natural' || event === 'made') win(id, 1);
      else if (event === 'craps' || event === 'sevenout') lose(id);
    } else if (id === 'dont') {
      if (event === 'craps' && n === 12) push(id);
      else if (event === 'craps' || event === 'sevenout') win(id, 1);
      else if (event === 'natural' || event === 'made') lose(id);
    } else if (id === 'odds') {
      if (event === 'made') win(id, C.odds[point]);
      else if (event === 'sevenout') lose(id);
    } else if (id === 'field') { if (C.field[n]) win(id, C.field[n]); else lose(id); }
    else if (id === 'any7') { if (n === 7) win(id, C.any7); else lose(id); }
    else if (id === 'craps') { if (n === 2 || n === 3 || n === 12) win(id, C.craps); else lose(id); }
    else if (point) {
      const num = +id.replace(/\D/g, '');
      if (n === 7) lose(id);
      else if (n === num) {
        if (id.startsWith('place')) win(id, C.place[num], true);
        else if (hard) win(id, C.hard[num], true);
        else lose(id);
      }
    }
  }
  return { bets: left, staked, returned, results, event, point: next, total: n, hard };
}
