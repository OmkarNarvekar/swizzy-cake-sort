// Swan Derby: five pairs race down the river. The winner is drawn first, then a race is built to match.
import { CASINO } from '../../content/casino.js';

export const weights = CASINO.derby.map((s) => 1 / (s.pays + 1));

export function runDerby(rng) {
  const winner = rng.weighted(weights);
  const lanes = CASINO.derby.map((s, i) => ({
    id: s.id,
    time: i === winner ? 6 : 6.25 + rng() * 1.6,       // seconds to the finish
    sway: 0.05 + rng() * 0.07, freq: 1 + rng() * 1.6, phase: rng() * Math.PI * 2,
  }));
  return { winner, lanes, order: lanes.map((_, i) => i).sort((a, b) => lanes[a].time - lanes[b].time) };
}

/** How far down the river a pair is at time t (0..1). The lead swaps mid-race but the finish is exact. */
export function progress(lane, t) {
  const k = Math.min(1, Math.max(0, t / lane.time));
  return k + lane.sway * Math.sin(Math.PI * k) * Math.sin(lane.freq * Math.PI * 2 * k + lane.phase);
}

export function payDerby(bets, winner) {
  const w = CASINO.derby[winner], out = {};
  for (const id in bets) out[id] = id === w.id ? bets[id] * (1 + w.pays) : 0;
  return out;
}
