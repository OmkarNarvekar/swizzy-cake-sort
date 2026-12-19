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

/** slot = save.slot = { used, windowStart } */
export function spinsAvailable(slot, now) {
  if (slot.windowStart && now - slot.windowStart >= SLOT.refillMs) return { count: SLOT.spins, refillAt: 0, expired: true };
  return { count: SLOT.spins - slot.used, refillAt: slot.windowStart ? slot.windowStart + SLOT.refillMs : 0, expired: false };
}

export function useSpin(slot, now) {
  if (spinsAvailable(slot, now).expired) { slot.used = 0; slot.windowStart = 0; }
  if (slot.used >= SLOT.spins) return false;
  if (slot.used === 0) slot.windowStart = now;
  slot.used++;
  return true;
}
