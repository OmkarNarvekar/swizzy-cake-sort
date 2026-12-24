import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBoard, makePlate } from '../src/game/board.js';
import { resolve } from '../src/game/rules.js';
import { createRun } from '../src/game/run.js';
import { defaultSave } from '../src/core/storage.js';

const P = (...fs) => makePlate(fs.map((f) => ({ f })));

test('merge completes cake', () => {
  const b = createBoard(4, 5);
  b.set(0, 0, P('a', 'a', 'a'));
  b.set(1, 0, P('a', 'a', 'a'));
  const { beats } = resolve(b, [[1, 0]], 6);
  assert.equal(beats.filter((x) => x.type === 'complete').length, 1);
  assert.equal(b.get(0, 0), null); assert.equal(b.get(1, 0), null);
});

test('exchange sorts two mixed plates', () => {
  const b = createBoard(4, 5);
  b.set(0, 0, P('a', 'a', 'b'));
  b.set(1, 0, P('b', 'b', 'a'));
  resolve(b, [[1, 0]], 6);
  const flav = (p) => [...new Set(p.slices.map((s) => s.f))];
  assert.equal(flav(b.get(0, 0)).length, 1);
  assert.equal(flav(b.get(1, 0)).length, 1);
});

test('cascade terminates on a busy board', () => {
  const b = createBoard(4, 5);
  const fs = ['a', 'b', 'c', 'd'];
  b.forEach((_, c, r) => b.set(c, r, P(fs[(c + r) % 4], fs[(c + r + 1) % 4], fs[(c + 2 * r) % 4])));
  const { steps } = resolve(b, [[1, 1]], 6);
  assert.ok(steps < 200, 'steps ' + steps);
  let total = 0; b.forEach((p) => { if (p) { total += p.slices.length; assert.ok(p.slices.length <= 6); } });
});

test('cannot place on occupied cell, and full random runs end cleanly', () => {
  for (let seed = 1; seed <= 300; seed++) {
    const save = defaultSave();
    const run = createRun({ save, seed });
    run.start();
    assert.ok(run.tryPlace(0, 1, 1));
    assert.equal(run.tryPlace(1, 1, 1), null);
    let moves = 0;
    while (!run.state.over && moves < 2000) {
      const i = run.tray.findIndex(Boolean);
      const cells = []; run.board.forEach((p, c, r) => run.board.free(c, r) && cells.push([c, r]));
      const [c, r] = cells[(seed * 7 + moves) % cells.length];
      const beats = run.tryPlace(i, c, r);
      assert.ok(beats, 'legal move rejected');
      assert.ok(beats.filter((x) => x.type === 'transfer').length < 40, 'runaway cascade');
      moves++;
    }
    assert.ok(run.state.over, 'run never ended');
    const sum = run.finish();
    assert.ok(sum.score >= 0 && save.history && Object.keys(save.history).length === 1);
  }
});

test('boosters: hammer frees a cell, revive works once', () => {
  const save = defaultSave(); save.coins = 1000;
  const run = createRun({ save, seed: 5 });
  run.start();
  run.tryPlace(0, 1, 1);
  const h = run.useBooster('hammer', { at: [1, 1] });
  assert.ok(h && run.board.get(1, 1) === null);
  while (!run.state.over) { const i = run.tray.findIndex(Boolean); const cells = []; run.board.forEach((p, c, r) => run.board.free(c, r) && cells.push([c, r])); run.tryPlace(i, ...cells[0]); }
  assert.ok(run.canRevive());
  assert.ok(run.revive());
  assert.equal(run.state.over, false);
  assert.equal(run.board.emptyCount() >= 3, true);
});

test('no ping-pong between two plates with equal counts', () => {
  const b = createBoard(4, 5);
  b.set(0, 0, P('o', 'o', 'o', 'm'));
  b.set(0, 1, P('o', 'o', 'o', 'p', 'p'));
  const { beats, steps } = resolve(b, [[0, 0]], 6);
  const transfers = beats.filter((x) => x.type === 'transfer').length;
  assert.ok(transfers <= 3, `transfers ${transfers}, steps ${steps}`);
});

test('boosters: swan lift removes one flavour board-wide, avalanche clears the board', () => {
  const save = defaultSave(); save.boosters.swan = 1; save.boosters.avalanche = 1;
  const run = createRun({ save, seed: 9 });
  run.start();
  for (let i = 0; i < 3; i++) { const t = run.tray.findIndex(Boolean); if (t < 0) break; const cells = []; run.board.forEach((p, c, r) => run.board.free(c, r) && cells.push([c, r])); run.tryPlace(t, ...cells[cells.length - 1 - i * 3]); }
  let at = null; run.board.forEach((p, c, r) => { if (p && !at) at = [c, r]; });
  assert.ok(at, 'a plate on the board');
  const beats = run.useBooster('swan', { at });
  assert.ok(beats);
  const lift = beats.find((b) => b.type === 'lift');
  run.board.forEach((p) => p && assert.ok(!p.slices.some((s) => s.f === lift.f)));
  assert.equal(save.boosters.swan, 0);
  const placed = []; run.board.forEach((p) => p && placed.push(p));
  if (placed.length) {
    assert.ok(run.useBooster('avalanche'));
    assert.equal(run.board.emptyCount(), 20);
  }
});

// ---- slices follow the chain ----
const touching = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1;
const legs = (beats) => beats.filter((x) => x.type === 'transfer');

test('slices pass through the middle plate instead of flying over it', () => {
  const b = createBoard(4, 5);
  b.set(0, 0, P('a', 'x'));
  b.set(1, 0, P('a', 'y'));
  b.set(2, 0, P('a', 'a', 'a'));
  const { beats } = resolve(b, [[1, 0]], 6);
  assert.deepEqual(legs(beats).map((t) => [t.from, t.to, t.sliceIds.length]), [[[0, 0], [1, 0], 1], [[1, 0], [2, 0], 2]]);
  assert.equal(b.get(2, 0).slices.length, 5);
});

test('a full middle plate is bounced over', () => {
  const b = createBoard(4, 5);
  b.set(0, 0, P('a', 'a', 'x'));
  b.set(1, 0, P('a', 'y', 'y', 'y', 'y', 'y'));
  b.set(2, 0, P('a', 'a', 'a'));
  const { beats } = resolve(b, [[1, 0]], 6);
  const over = legs(beats).filter((t) => t.over);
  assert.equal(over.length, 1);
  for (const t of over) assert.ok(touching(t.from, t.over) && touching(t.over, t.to));
});

test('replaying the transfers always gives the real board, one touching plate at a time', () => {
  const F = ['a', 'b', 'c', 'd'], size = 6;
  let rnd = 7; const R = (n) => (rnd = (rnd * 16807) % 2147483647) % n;
  let stops = 0;
  for (let game = 0; game < 300; game++) {
    const b = createBoard(4, 5);
    for (let i = 0; i < 25; i++) {
      const c = R(4), r = R(5);
      if (b.get(c, r)) continue;
      b.set(c, r, P(...Array.from({ length: 1 + R(5) }, () => F[R(4)])));
      const show = new Map(), flav = new Map();
      b.forEach((p, x, y) => { if (p) { show.set(x + ',' + y, p.slices.map((s) => s.id)); p.slices.forEach((s) => flav.set(s.id, s.f)); } });
      for (const t of resolve(b, [[c, r]], size).beats) {
        const at = String(t.at);
        if (t.type === 'transfer') {
          const from = String(t.from), to = String(t.to);
          assert.ok(t.over ? touching(t.from, t.over) && touching(t.over, t.to) : touching(t.from, t.to), 'jumped over a plate');
          t.sliceIds.forEach((id) => assert.ok(show.get(from).includes(id)));
          show.set(from, show.get(from).filter((id) => !t.sliceIds.includes(id)));
          show.set(to, [...show.get(to), ...t.sliceIds]);
          assert.ok(show.get(to).length <= size, 'overfull plate');
          assert.deepEqual([...show.get(from)].sort(), [...t.fromOrder].sort());
          assert.deepEqual([...show.get(to)].sort(), [...t.toOrder].sort());
          show.set(from, t.fromOrder); show.set(to, t.toOrder); stops++;
        } else if (t.type === 'clear') { assert.equal(show.get(at).length, 0); show.delete(at); }
        else if (t.type === 'complete') { assert.equal(show.get(at).length, size); assert.equal(new Set(show.get(at).map((id) => flav.get(id))).size, 1); show.delete(at); }
      }
      const real = new Map(); b.forEach((p, x, y) => { if (p) real.set(x + ',' + y, p.slices.map((s) => s.id)); });
      assert.deepEqual(Object.fromEntries([...show].sort()), Object.fromEntries([...real].sort()));
    }
  }
  assert.ok(stops > 500);
});

test('every slice in a run has its own id, rare visitors included', () => {
  let rare = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const run = createRun({ save: defaultSave(), seed, onSave() {} });
    run.start();
    for (let m = 0; m < 80 && !run.state.over; m++) {
      // greedy: the spot touching the most matching slices, so runs last long enough to meet rare cakes
      let best = null;
      for (let i = 0; i < 3; i++) if (run.tray[i]) run.board.forEach((_, c, r) => {
        if (!run.board.free(c, r)) return;
        const n = run.board.neighbours(c, r).reduce((t, x) => t + (run.board.get(...x)?.slices.filter((s) => run.tray[i].slices.some((q) => q.f === s.f)).length || 0), 0);
        if (!best || n > best.n) best = { n, i, c, r };
      });
      if (!best || !run.tryPlace(best.i, best.c, best.r)) break;
      const all = [...run.tray.filter(Boolean)]; run.board.forEach((p) => p && all.push(p));
      const ids = all.flatMap((p) => p.slices.map((s) => s.id));
      if (all.some((p) => p.slices.some((s) => ['rainbow', 'galaxy', 'swan'].includes(s.f)))) rare++;
      assert.ok(ids.every((id) => id != null), 'slice without an id');
      assert.equal(new Set(ids).size, ids.length);
    }
  }
  assert.ok(rare > 0);
});
