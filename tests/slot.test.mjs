import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dailySpin, reelOdds, spin } from '../src/game/slotlogic.js';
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

test('every day brings a jackpot within the first ten spins, at a spot that moves around', () => {
  const rng = createRng(9), daily = { day: '', spins: 0, at: 0 }, spots = new Set();
  let later = 0;
  for (let d = 0; d < 2000; d++) {
    let first = 0;
    for (let i = 1; i <= 20; i++) {
      const hit = dailySpin(rng, daily, 'day' + d).payout?.tier === 3;
      if (hit && !first) first = i; else if (hit) later++;
    }
    assert.ok(first >= 1 && first <= 10, `day ${d}: first jackpot on spin ${first}`);
    spots.add(first);
  }
  assert.equal(spots.size, 10);
  // after the guaranteed one, only the normal ~1% odds are left
  assert.ok(later / (2000 * 14.5) < 0.02, `extra jackpots ${later}`);
});
