import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRun } from '../src/game/run.js';
import { defaultSave } from '../src/core/storage.js';

// Plays many random runs (with a few taps on sleepy kittens) and checks every twist shows up and nothing breaks.
test('twists appear during long runs and resolve cleanly', () => {
  const seen = {};
  for (let seed = 1; seed <= 200; seed++) {
    const save = defaultSave(); save.coins = 0;
    const run = createRun({ save, seed });
    const count = (bs) => bs.forEach((b) => { seen[b.type + (b.kind ? ':' + b.kind : '')] = (seen[b.type + (b.kind ? ':' + b.kind : '')] || 0) + 1; });
    count(run.start());
    let moves = 0;
    while (!run.state.over && moves < 3000) {
      // smart-ish: place where a neighbour shares a flavour, so runs last long enough for late twists
      const i = run.tray.findIndex(Boolean);
      const tp = run.tray[i];
      const cells = []; run.board.forEach((p, c, r) => run.board.free(c, r) && cells.push([c, r]));
      const score = ([c, r]) => run.board.neighbours(c, r).reduce((n, x) => n + (run.board.get(...x)?.slices.filter((s) => tp.slices.some((t) => t.f === s.f)).length || 0), 0);
      cells.sort((a, b) => score(b) - score(a));
      const beats = run.tryPlace(i, ...cells[0]);
      assert.ok(beats, 'legal move rejected');
      count(beats);
      if (moves % 5 === 0) run.board.forEach((p, c, r) => { const t = run.board.tile(c, r); if (t?.kind === 'nap') count(run.tapTile(c, r) || []); });
      moves++;
    }
    assert.ok(run.state.over, 'run never ended');
    // a boxed plate never merges while boxed
    run.board.forEach((p) => { if (p?.boxed) assert.ok(p.slices.length > 0); });
  }
  for (const k of ['rescue', 'tile:lock', 'tileGone:lock', 'tile:nap', 'tileGone:nap', 'tile:frost', 'tileGone:frost', 'twist:gift', 'unwrap', 'twist:double', 'reload', 'twist:cherry', 'cherry', 'rush', 'rushWin']) {
    assert.ok(seen[k] > 0, 'never saw ' + k + ' ' + JSON.stringify(seen));
  }
});
