// Pure slot machine logic.
import { SLOT } from '../content/slot.js';

export function spin(rng) {
  const reels = [0, 1, 2].map(() => SLOT.symbols[rng.weighted(SLOT.weights)]);
  const payout = SLOT.payouts.find((p) => p.test(reels)) || null;
  const prize = { coins: 0, boosters: { hammer: 0, shuffle: 0, swap: 0 } };
  if (payout) {
    prize.coins = payout.coins || 0;
    if (payout.boosters) for (const k in prize.boosters) prize.boosters[k] += payout.boosters;
    if (payout.booster) prize.boosters[payout.booster(reels)] += payout.amount;
  }
  return { reels, payout, prize };
}
