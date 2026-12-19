import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spin, spinsAvailable, useSpin } from '../src/game/slotlogic.js';
import { createRng } from '../src/core/rng.js';

test('spin refill: 5 spins, back after 10 minutes', () => {
  const slot = { used: 0, windowStart: 0 }, t = 1_000_000;
  for (let i = 0; i < 5; i++) assert.ok(useSpin(slot, t + i));
  assert.equal(useSpin(slot, t + 10), false);
  assert.equal(spinsAvailable(slot, t + 9 * 60_000).count, 0);
  assert.equal(spinsAvailable(slot, t + 10 * 60_000).count, 5);
  assert.ok(useSpin(slot, t + 10 * 60_000));
});

test('payout rate is regular (40-60%) and jackpots happen', () => {
  const rng = createRng(42);
  let paid = 0, jack = 0;
  for (let i = 0; i < 10000; i++) { const r = spin(rng); if (r.payout) paid++; if (r.payout?.tier === 3) jack++; }
  console.log('pay rate', paid / 100, '% jackpots', jack);
  assert.ok(paid > 4000 && paid < 6000);
  assert.ok(jack > 20);
});
