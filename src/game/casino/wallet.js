// Coins in and out of the club, plus the SWIZZY letters that wins light up.
// Coins on a table sit in casino.open until the bet resolves, so closing the app mid-hand never loses them.
import { CASINO } from '../../content/casino.js';
import { WORD } from '../letters.js';

export function stake(save, n) {
  if (!(n > 0) || save.coins < n) return false;
  save.coins -= n; save.casino.open += n;
  return true;
}

/** The chip a table plays with: the chosen one, or the table's minimum if that is higher. */
export const tableChip = (chip, min = 0) => Math.max(chip, min);

/** Take a bet back off the table. */
export function unstake(save, n) { save.casino.open -= n; save.coins += n; }

/** Bets worth `staked` left the table and `returned` coins came back (stakes included). */
export function settle(save, staked, returned) {
  save.casino.open -= staked;
  save.coins += returned;
  const net = returned - staked;
  return { net, staked, letter: net > 0 ? lightLetter(save) : -1, tip: tipIfBroke(save) };
}

/** Lights the next letter; returns its index, or -1 when all six already glow (wheel waiting). */
export function lightLetter(save) {
  if (save.casino.letters >= WORD.length) return -1;
  return save.casino.letters++;
}
export const wheelReady = (save) => save.casino.letters >= WORD.length;

/** Nobody goes home broke: returns the coins a cat slipped you, or 0. */
export function tipIfBroke(save) {
  if (save.coins + save.casino.open >= CASINO.tip.below) return 0;
  save.coins += CASINO.tip.coins;
  return CASINO.tip.coins;
}

/** Bets left behind when the app closed go back in the purse. */
export function refundOpen(save) {
  const n = save.casino.open;
  save.casino.open = 0; save.coins = Math.max(0, save.coins + n); // open can dip below 0 if another tab already refunded a live bet
  return n;
}

export function spinWheel(save, rng) {
  if (!wheelReady(save)) return null;
  const index = rng.weighted(CASINO.wheel.map((p) => p.w));
  const prize = CASINO.wheel[index];
  save.casino.letters = 0;
  save.coins += prize.coins || 0;
  for (const k in prize.boosters) save.boosters[k] = (save.boosters[k] || 0) + prize.boosters[k];
  save.book.clubwheel = (save.book.clubwheel || 0) + 1;
  return { index, prize };
}
