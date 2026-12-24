import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultSave } from '../src/core/storage.js';
import { GIFTS, claimGift, nextGift } from '../src/game/gifts.js';

test('a new save gets both letters in order, each paid once', () => {
  const s = defaultSave(), was = { ...s.boosters };
  assert.equal(nextGift(s).id, 'gold100k');
  assert.equal(claimGift(s, GIFTS[0]), true); assert.equal(claimGift(s, GIFTS[0]), false);
  assert.equal(s.coins, 100200); assert.deepEqual(s.boosters, was);
  assert.equal(nextGift(s).id, 'gold2500k');
  assert.equal(claimGift(s, GIFTS[1]), true); assert.equal(claimGift(s, GIFTS[1]), false);
  assert.equal(s.coins, 2600200);
  for (const k of ['hammer', 'shuffle', 'swap', 'swan', 'avalanche']) assert.equal(s.boosters[k], was[k] + 200);
  assert.equal(nextGift(s), undefined);
});

test('a save that already collected the first letter gets only the second', () => {
  const s = defaultSave(); s.gifts = { gold100k: true };
  assert.equal(nextGift(s).id, 'gold2500k');
});
