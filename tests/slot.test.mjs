import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reelOdds, spin } from '../src/game/slotlogic.js';
import { createRng } from '../src/core/rng.js';

test('a single kitty lands 1.5x as often as the reels alone, and nothing else changes', () => {
  const rng = createRng(42), n = 200000, seen = {}, base = reelOdds();
  for (let i = 0; i < n; i++) {
    const r = spin(rng), id = r.payout?.id ?? 'none';
    seen[id] = (seen[id] || 0) + 1;
    if (id === 'onecat') assert.equal(r.prize.coins, 1000);
  }
  for (const id in base) {
    const want = id === 'onecat' ? base.onecat * 1.5 : id === 'none' ? base.none - base.onecat * 0.5 : base[id];
    assert.ok(Math.abs(seen[id] / n - want) < 5 * Math.sqrt(want / n), `${id}: ${seen[id] / n} should be near ${want}`);
  }
  console.log('single kitty', base.onecat, '->', seen.onecat / n, 'any win', 1 - base.none, '->', 1 - seen.none / n);
});
