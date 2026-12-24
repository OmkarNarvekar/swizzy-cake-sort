// Pure slot machine logic.
import { SLOT } from '../content/slot.js';

const CATS = ['pixie', 'oreo'];
const payoutOf = (reels) => SLOT.payouts.find((p) => p.test(reels)) || null;

/** Exact chance of each payout id from the reel weights alone ('none' = a losing spin). */
export function reelOdds() {
  const { symbols, weights } = SLOT, total = weights.reduce((a, b) => a + b, 0), odds = { none: 0 };
  symbols.forEach((a, i) => symbols.forEach((b, j) => symbols.forEach((c, k) => {
    const id = payoutOf([a, b, c])?.id ?? 'none';
    odds[id] = (odds[id] || 0) + (weights[i] * weights[j] * weights[k]) / total ** 3;
  })));
  return odds;
}
// How often a losing spin has to turn into a single kitty to reach SLOT.kittyBoost. No other payout changes.
const base = reelOdds();
const KITTY_VISIT = Math.min(1, ((SLOT.kittyBoost - 1) * base.onecat) / base.none);

export function spin(rng, { jackpot = false } = {}) {
  const reels = [0, 1, 2].map(() => SLOT.symbols[rng.weighted(SLOT.weights)]);
  if (jackpot) reels.forEach((_, i) => { reels[i] = rng.pick(CATS); });   // any three cats, so now and then it's the mega
  // A losing spin never shows a cat, so swapping one reel always makes exactly one kitty.
  if (!payoutOf(reels) && rng() < KITTY_VISIT) reels[rng.int(3)] = rng.pick(CATS);
  const payout = payoutOf(reels);
  const prize = { coins: 0, boosters: { hammer: 0, shuffle: 0, swap: 0 } };
  if (payout) {
    prize.coins = payout.coins || 0;
    if (payout.boosters) for (const k in prize.boosters) prize.boosters[k] += payout.boosters;
    if (payout.booster) prize.boosters[payout.booster(reels)] += payout.amount;
  }
  return { reels, payout, prize };
}

/**
 * A spin that keeps the daily promise: one jackpot within the first SLOT.dailyJackpotWithin spins of each day.
 * daily = save.casino.daily = { day, spins, at }: at is today's lucky spin, or 0 once a jackpot has landed.
 */
export function dailySpin(rng, daily, day) {
  if (daily.day !== day) Object.assign(daily, { day, spins: 0, at: 1 + rng.int(SLOT.dailyJackpotWithin) });
  daily.spins++;
  const res = spin(rng, { jackpot: daily.spins === daily.at });
  if (res.payout?.tier === 3) daily.at = 0;
  return res;
}
