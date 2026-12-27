import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../src/core/rng.js';
import { defaultSave } from '../src/core/storage.js';
import { CELLAR } from '../src/content/cellar.js';
import { CASINO } from '../src/content/casino.js';
import { tableChip } from '../src/game/casino/wallet.js';
import * as R from '../src/game/cellar/rules.js';

const between = (v, lo, hi, what) => assert.ok(v >= lo && v <= hi, `${what}: ${v} should be in ${lo}..${hi}`);

test('tower: stopping at any height gives back about the bet', () => {
  let alive = 1;
  CELLAR.tower.forEach((l, i) => { alive *= l.safe; between(alive * R.towerX(i + 1), 0.95, 1.05, `layer ${i + 1}`); });
  assert.ok(R.addLayer(0, () => 0.999999), 'the first layer always holds');
  assert.equal(R.towerX(0), 0);
});

test('drop: cups match the pegs, the path leads to the cup, and the odds are fair', () => {
  const { rows, cups } = CELLAR.drop;
  assert.equal(cups.length, rows + 1);
  let c = 1, back = 0;
  for (let k = 0; k <= rows; k++) { back += (c / 2 ** rows) * cups[k]; c = (c * (rows - k)) / (k + 1); }
  between(back, 0.95, 1.05, 'return');
  const d = R.dropCherry(createRng(3));
  assert.equal(d.path.length, rows);
  assert.equal(d.x, cups[d.path.filter(Boolean).length]);
});

test('scratch: winners show exactly three alike, losers never do, and cats count as alike', () => {
  const rng = createRng(5), isCat = (s) => s === 'oreo' || s === 'pixie', seen = new Set();
  let wins = 0;
  for (let i = 0; i < 20000; i++) {
    const card = R.printCard(rng), n = {};
    assert.equal(card.cells.length, 9);
    card.cells.forEach((s) => { const k = isCat(s) ? 'cat' : s; n[k] = (n[k] || 0) + 1; });
    const threes = Object.keys(n).filter((s) => n[s] >= 3);
    if (!card.win) { assert.deepEqual(threes, []); assert.equal(card.x, 0); continue; }
    wins++; seen.add(card.win);
    const cats = card.cells.filter(isCat), catWin = isCat(card.win) || card.win === 'cats';
    assert.deepEqual(threes, [catWin ? 'cat' : card.win]);
    assert.equal(n[threes[0]], 3);
    if (catWin) assert.equal(card.win, new Set(cats).size === 2 ? 'cats' : cats[0]);
    assert.equal(card.x, CELLAR.scratch.find((s) => s.id === card.win).x);
  }
  assert.ok(seen.has('cats'), 'mixed cats turn up');
  between(wins / 20000, 0.35, 0.44, 'win rate');
  between(CELLAR.scratch.reduce((a, s) => a + (s.w / 1000) * s.x, 0), 0.95, 1.05, 'return');
});

test('scratch: two squares show which prizes are one picture away', () => {
  assert.deepEqual(R.scratchHopes('cake', 'cake'), ['cake']);
  assert.deepEqual(R.scratchHopes('cake', 'paw'), []);
  assert.deepEqual(R.scratchHopes('oreo', 'pixie'), ['cats']);
  assert.deepEqual(R.scratchHopes('oreo', 'oreo'), ['oreo', 'cats']);
});

test('a table with a minimum lifts smaller chips to it and leaves bigger ones alone', () => {
  assert.equal(CELLAR.scratchMin, 10000);
  assert.ok(CASINO.chips.includes(CELLAR.scratchMin));
  assert.equal(tableChip(100, CELLAR.scratchMin), 10000);
  assert.equal(tableChip(100000, CELLAR.scratchMin), 100000);
  assert.equal(tableChip(10), 10);
});

test('guess doubles, boxes and tiles are fair', () => {
  assert.deepEqual([0, 1, 2, 5].map(R.guessX), [0, 2, 4, 32]);
  const w = CELLAR.boxes.reduce((a, b) => a + b.w, 0);
  between(CELLAR.boxes.reduce((a, b) => a + (b.w / w) * (b.x[0] + b.x[1] + b.x[2]) / 3, 0), 0.95, 1.1, 'boxes');
  for (let k = 1; k < CELLAR.tiles; k++) between(R.tilesX(k) * (CELLAR.tiles - k) / CELLAR.tiles, 0.95, 1.05, `${k} tiles`);
  const rng = createRng(8);
  for (let i = 0; i < 200; i++) between(R.hideTail(rng), 0, CELLAR.tiles - 1, 'tail');
});

test('claw: a full pit with every kind, fair toys, and now and then a swan', () => {
  const rng = createRng(2), { spots, toys } = CELLAR.claw; let swans = 0;
  for (let i = 0; i < 2000; i++) {
    const pit = R.stockClaw(rng);
    assert.equal(pit.length, spots);
    for (const t of toys) assert.ok(pit.includes(t), t.id);
    pit.splice(rng.int(spots), 1); pit.push(R.refillToy(pit, rng));
    for (const t of toys) assert.ok(pit.includes(t), `${t.id} after a refill`);
    swans += R.swanVisits(rng);
  }
  between(swans / 2000, 0.03, 0.09, 'swan rate');
  for (const t of toys) between(t.x * t.hold, 0.95, 1.05, t.id);
});

test('jar: every play feeds it, and a burst pays it all and starts over', () => {
  const s = defaultSave(), J = CELLAR.jar;
  assert.equal(s.cellar.jar, J.start);
  assert.equal(R.feedJar(s, 1000, () => 0.99), 0);
  assert.equal(s.cellar.jar, J.start + J.add + 50);
  assert.equal(R.feedJar(s, 100, () => 0), J.start + 2 * J.add + 55);
  assert.equal(s.coins, 200 + J.start + 2 * J.add + 55);
  assert.deepEqual(s.cellar, { jar: J.start, bursts: 1 });
});
