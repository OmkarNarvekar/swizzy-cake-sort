// Generates tray plates. Difficulty ramps with cakes baked this run.
import { CONFIG } from '../content/config.js';
import { makePlate } from './board.js';

/**
 * ctx = { flavours: string[], cakes: number, unlit: number[] (letter indices free to spawn), outstanding: number }
 */
export function createSpawner(rng) {
  function plate(ctx) {
    const n = Math.max(1, rng.weighted(CONFIG.sliceCountWeights));
    const t = Math.min(1, ctx.cakes / CONFIG.mixRampCakes);
    const mw = CONFIG.mixWeights.early.map((e, i) => e + (CONFIG.mixWeights.late[i] - e) * t);
    const k = Math.min(n, 1 + rng.weighted(mw), ctx.flavours.length);

    const pool = ctx.flavours.slice();
    const chosen = [];
    for (let i = 0; i < k; i++) chosen.push(pool.splice(rng.int(pool.length), 1)[0]);
    const counts = chosen.map(() => 1);
    for (let i = k; i < n; i++) counts[rng.int(k)]++;

    const slices = [];
    chosen.forEach((f, i) => { for (let j = 0; j < counts[i]; j++) slices.push({ f }); });

    // Special tags (one per plate at most).
    const roll = rng();
    if (roll < CONFIG.wildChance) {
      slices[rng.int(slices.length)] = { f: null, tag: 'wild' };
    } else if (roll < CONFIG.wildChance + CONFIG.goldChance) {
      slices[rng.int(slices.length)].tag = 'gold';
    } else if (rng() < CONFIG.letterChance && ctx.outstanding < CONFIG.maxOutstandingLetters && ctx.unlit.length) {
      const li = ctx.unlit.splice(rng.int(ctx.unlit.length), 1)[0];
      const s = slices[rng.int(slices.length)];
      s.tag = 'letter'; s.li = li;
      ctx.outstanding++;
    }
    return makePlate(slices);
  }

  return {
    plate,
    tray(ctx, count = CONFIG.trayCount) { return Array.from({ length: count }, () => plate(ctx)); },
  };
}
