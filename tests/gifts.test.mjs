import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultSave } from '../src/core/storage.js';
import { claimGift, giftWaiting } from '../src/game/gifts.js';

test('the gold letter pays 100,000 once, to new and existing saves', () => {
  for (const coins of [200, 54321]) {
    const s = defaultSave(); s.coins = coins;
    assert.equal(giftWaiting(s), true);
    assert.equal(claimGift(s), 100000); assert.equal(claimGift(s), 0);
    assert.equal(s.coins, coins + 100000); assert.equal(giftWaiting(s), false);
  }
});
