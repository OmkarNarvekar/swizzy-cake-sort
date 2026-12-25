import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRun, savedRun } from '../src/game/run.js';
import { defaultSave } from '../src/core/storage.js';
import { todayKey } from '../src/core/rng.js';
import { FLAVOUR } from '../src/content/flavours.js';

const easySave = () => { const s = defaultSave(); s.settings.easy = true; return s; };
const reopen = (save) => JSON.parse(JSON.stringify(save));   // what closing and opening the app does to it
const slices = (p) => p && p.slices.map((s) => [s.f, s.tag, s.li ?? null]);
const look = (run) => ({ cells: run.board.cells.map(slices), tray: run.tray.map(slices), lit: run.letters.lit, state: { ...run.state } });
function playOn(run, moves) {
  for (let n = 0; n < moves && !run.state.over; n++) {
    const i = run.tray.findIndex(Boolean), cells = [];
    run.board.forEach((p, c, r) => run.board.free(c, r) && cells.push([c, r]));
    const sc = ([c, r]) => run.board.neighbours(c, r).reduce((t, x) => t + (run.board.get(...x)?.slices.filter((s) => run.tray[i].slices.some((q) => q.f === s.f)).length || 0), 0);
    cells.sort((a, b) => sc(b) - sc(a));
    run.tryPlace(i, ...cells[0]);
  }
}

test('an easy board comes back exactly as she left it, after any number of moves', () => {
  let lit = 0, fever = 0, over = 0;
  for (let seed = 1; seed <= 40; seed++) {
    let save = easySave(), run = createRun({ save, seed });
    run.start();
    for (let k = 0; k < 12 && !run.state.over; k++) {
      playOn(run, 7);
      const before = look(run);
      save = reopen(save);
      run = createRun({ save, resume: savedRun(save) });
      const beats = run.start();
      assert.deepEqual(look(run), before);
      assert.equal(beats[0].type, 'resume');
      assert.equal(beats.at(-1).type === 'over', run.state.over);
      const ids = [...run.board.cells, ...run.tray].filter(Boolean).flatMap((p) => [p.id, ...p.slices.map((s) => s.id)]);
      assert.equal(new Set(ids).size, ids.length);
      lit += before.lit.some(Boolean); fever += before.state.fever > 0; over += before.state.over;
    }
  }
  assert.ok(lit && fever && over, 'covered lit letters, fever and a full board');
});

test('a brand new easy board is saved before the first move', () => {
  const save = easySave(), run = createRun({ save, seed: 4 });
  run.start();
  assert.deepEqual(savedRun(reopen(save)).tray.map((p) => p.map((s) => s.f)), run.tray.map((p) => p.slices.map((s) => s.f)));
});

test('leaving and coming back never counts anything twice', () => {
  let save = easySave();
  save.bestEasy = 1;
  let run = createRun({ save, seed: 8 });
  run.start();
  for (let k = 0; k < 6; k++) { playOn(run, 5); save = reopen(save); run = createRun({ save, resume: savedRun(save) }); run.start(); }
  assert.ok(run.state.cakes > 0);
  assert.equal(save.bestEasy, run.state.score, 'her best is up to date before the game ends');
  assert.equal(save.stats.runs, 0);
  const sum = run.finish(), day = save.history[todayKey()];
  assert.equal(sum.prevBest, 1); assert.ok(sum.newBest, 'still celebrated as a new best');
  assert.equal(day.cakes, run.state.cakes); assert.equal(save.stats.cakes, run.state.cakes);
  assert.equal(day.coins, run.state.coinsEarned); assert.equal(save.stats.coinsEarned, run.state.coinsEarned);
  assert.equal(day.swizzys, run.state.spelled);
  assert.equal(day.runs, 1); assert.equal(save.stats.runs, 1);
  assert.equal(savedRun(save), null, 'a finished game is not offered again');
});

test('regular games are not saved, and leave a waiting easy board alone', () => {
  const save = easySave(), run = createRun({ save, seed: 2 });
  run.start(); playOn(run, 3);
  const kept = save.easyRun;
  save.settings.easy = false;
  assert.equal(savedRun(save), null);
  const regular = createRun({ save, seed: 2 });
  regular.start(); playOn(regular, 3); regular.finish();
  assert.equal(save.easyRun, kept);
  save.settings.easy = true;
  assert.ok(savedRun(save));
});

test('a damaged saved board is ignored', () => {
  const save = easySave();
  for (const bad of ['{', '{}', 'null', '{"v":1,"cells":[],"tray":[],"lit":[]}']) { save.easyRun = bad; assert.equal(savedRun(save), null); }
});

test('easy mode has no yellow cakes, however long the run; regular mode keeps them', () => {
  const seen = (easy) => {
    const save = defaultSave(); save.settings.easy = easy;
    const run = createRun({ save, seed: 6 }), out = new Set();
    run.start();
    // one new cake joins every few cakes baked: go through every rotation
    for (run.state.cakes = 0; run.state.cakes < 400; run.state.cakes += 4) { run.useBooster('shuffle'); save.boosters.shuffle = 1; run.tray.forEach((p) => p?.slices.forEach((s) => out.add(s.f))); }
    return [...out].filter((f) => FLAVOUR[f]?.yellow).sort();
  };
  assert.deepEqual(seen(true), []);
  assert.deepEqual(seen(false), ['lemon', 'mango', 'vanilla']);
});

test('yellow slices on a board saved earlier become another cake, without changing the puzzle', () => {
  const save = easySave(), run = createRun({ save, seed: 9 });
  run.start();
  const d = JSON.parse(save.easyRun), of = (...fs) => fs.map((f) => ({ f, tag: null }));
  d.cells[0] = of('mango', 'mango', 'lemon'); d.cells[7] = of('mango', 'strawberry'); d.tray[0] = [{ f: 'lemon', tag: 'letter', li: 2 }];
  save.easyRun = JSON.stringify(d);
  const before = new Set([...d.cells, ...d.tray].flatMap((p) => p || []).map((s) => s.f));
  const back = createRun({ save, resume: savedRun(save) });
  back.start();
  const [a, a2, b] = back.board.cells[0].slices.map((s) => s.f);
  assert.equal(a, a2); assert.notEqual(a, b);
  assert.deepEqual(back.board.cells[7].slices.map((s) => s.f), [a, 'strawberry']);
  assert.equal(back.tray[0].slices[0].f, b); assert.equal(back.tray[0].slices[0].li, 2);
  for (const f of [a, b]) assert.ok(!FLAVOUR[f].yellow && !before.has(f));
});
