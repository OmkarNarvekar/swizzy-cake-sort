import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

const KEY = 'swizzy.save.v1';
let disk;
beforeEach(() => {
  disk = new Map();
  globalThis.localStorage = { getItem: (k) => (disk.has(k) ? disk.get(k) : null), setItem: (k, v) => disk.set(k, String(v)) };
});
let n = 0;
/** Each tab has its own copy of the module, as in a browser. */
const tab = async () => { const m = await import(`../src/core/storage.js?tab=${n++}`); return { ...m, save: m.loadSave() }; };
const stored = () => JSON.parse(disk.get(KEY));

test('an older tab cannot put back old coins', async () => {
  const a = await tab(); a.save.coins = 54321; a.saveSave(a.save);
  const b = await tab(); b.save.coins += 10000; b.saveSave(b.save);
  a.saveSave(a.save); // what switching to or away from the old tab does
  assert.equal(stored().coins, 64321);
  assert.equal(a.save.coins, 64321);
});

test('changes made in both tabs are both kept', async () => {
  const a = await tab(); a.save.coins = 1000; a.save.best = 10; a.saveSave(a.save);
  const b = await tab();
  b.save.coins += 500; b.save.best = 90; b.save.book.choc = 2; b.save.cosmetics.owned['oreo:hat'] = true; b.saveSave(b.save);
  a.save.coins -= 100; a.save.best = 50; a.save.book.choc = 1; a.save.settings.theme = 'sky'; a.save.boosters.swan++; a.saveSave(a.save);
  const s = stored();
  assert.equal(s.coins, 1400); assert.equal(s.best, 90); assert.equal(s.book.choc, 3);
  assert.equal(s.settings.theme, 'sky'); assert.equal(s.boosters.swan, 1); assert.equal(s.cosmetics.owned['oreo:hat'], true);
});

test('pulling updates the same objects, so an open shop or run sees it', async () => {
  const a = await tab(), cos = a.save.cosmetics;
  const b = await tab(); b.save.coins = 7; b.save.cosmetics.plate = 'cobalt'; b.saveSave(b.save);
  assert.equal(a.pullSave(a.save), true);
  assert.equal(a.save.coins, 7); assert.equal(cos.plate, 'cobalt'); assert.equal(a.save.cosmetics, cos);
  assert.equal(a.pullSave(a.save), false);
});

test('a reset wipes everything and the other tab does not undo it', async () => {
  const a = await tab(); a.save.coins = 9000; a.save.book.choc = 4; a.saveSave(a.save);
  const b = await tab();
  a.save = a.defaultSave(); a.replaceSave(a.save);
  b.saveSave(b.save);
  assert.equal(stored().coins, 200); assert.deepEqual(stored().book, {});
});

test('an existing save loads unchanged, and a missing or damaged one never costs an open tab its coins', async () => {
  disk.set(KEY, JSON.stringify({ v: 1, coins: 777, best: 42, book: { choc: 3 }, slot: { used: 1 } }));
  const a = await tab();
  assert.equal(a.save.coins, 777); assert.equal(a.save.best, 42); assert.equal(a.save.book.choc, 3); assert.equal(a.save.boosters.hammer, 1);
  a.saveSave(a.save); assert.equal(stored().coins, 777); assert.deepEqual(stored().slot, { used: 1 });
  disk.delete(KEY); a.saveSave(a.save); assert.equal(stored().coins, 777);
  disk.set(KEY, '{oops'); a.saveSave(a.save); assert.equal(stored().coins, 777);
});
