import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spin } from '../src/game/slotlogic.js';
import { createRng } from '../src/core/rng.js';

test('payout rate is regular (40-60%) and jackpots happen', () => {
  const rng = createRng(42);
  let paid = 0, jack = 0;
  for (let i = 0; i < 10000; i++) { const r = spin(rng); if (r.payout) paid++; if (r.payout?.tier === 3) jack++; }
  console.log('pay rate', paid / 100, '% jackpots', jack);
  assert.ok(paid > 4000 && paid < 6000);
  assert.ok(jack > 20);
});
