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
  assert.deepEqual(savedRun(reopen(save)).tray.map((p) => p.slices.map((s) => s.f)), run.tray.map((p) => p.slices.map((s) => s.f)));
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

test('a regular board comes back with every blocker, special plate, timer and owed surprise', () => {
  const met = {};
  const see = (k, yes) => { met[k] = (met[k] || 0) + !!yes; };
  // everything a save holds, without the ids
  const saved = (save) => { const d = JSON.parse(save.normalRun); d.tiles = d.tiles.map((t) => t && { ...t, id: 0 }); delete d.booked; return d; };
  for (let seed = 1; seed <= 60; seed++) {
    let save = defaultSave(), run = createRun({ save, seed });
    run.start();
    for (let k = 0; k < 60 && !run.state.over; k++) {
      playOn(run, 1 + (k % 3));
      const before = saved(save), state = { ...run.state };
      save = reopen(save);
      run = createRun({ save, resume: savedRun(save) });
      const back = run.start()[0];
      assert.deepEqual(run.state, state);
      save.boosters.shuffle = 1;
      assert.deepEqual(back.cells.map(slices), before.cells.map((p) => p && p.slices.map((s) => [s.f, s.tag, s.li ?? null])));
      assert.deepEqual(back.tray.map((p) => p && p.special), before.tray.map((p) => p && p.special));
      assert.deepEqual(back.cells.map((p) => p && [p.special, !!p.boxed, p.rush]), before.cells.map((p) => p && [p.layers ? 'double' : p.special, !!p.boxed, p.rush]));
      assert.deepEqual(back.tiles.map((t) => [t.kind, t.hp, t.who, t.at[1] * run.board.cols + t.at[0]]), before.tiles.flatMap((t, i) => (t ? [[t.kind, t.hp, t.who, i]] : [])));
      for (const t of back.tiles) see(t.kind, true);
      for (const p of before.cells) { see('boxed', p?.boxed); see('layers', p?.layers); see('rush', p?.rush); }
      for (const p of before.tray) { see('cherry', p?.special === 'cherry'); see('sundae', p?.slices.some((s) => s.tag === 'wild')); }
      see('rare', before.rareDue);
      if (before.rareDue || before.pendingWild || before.locked) {
        // a free shuffle saves again without touching any of these
        run.useBooster('shuffle');
        const after = saved(save);
        assert.deepEqual([after.rareDue, after.pendingWild, after.locked, after.tiles, after.cells], [before.rareDue, before.pendingWild, before.locked, before.tiles, before.cells]);
      }
    }
  }
  for (const [k, n] of Object.entries(met)) assert.ok(n, 'never met: ' + k);
  for (const k of ['nap', 'frost', 'lock']) assert.ok(met[k], 'never met: ' + k);
});

test('a sundae slice owed from thawed frost still arrives after leaving', () => {
  const save = defaultSave(); createRun({ save, seed: 1 }).start();
  const d = JSON.parse(save.normalRun); d.pendingWild = 1; save.normalRun = JSON.stringify(d);
  const run = createRun({ save, seed: 1, resume: savedRun(save) });
  run.start();
  run.toss(0); assert.equal(JSON.parse(save.normalRun).pendingWild, 1);
  run.toss(1); run.toss(2);
  assert.ok(run.tray.some((p) => p.slices.some((s) => s.tag === 'wild')));
  assert.equal(JSON.parse(save.normalRun).pendingWild, 0);
});

test('each mode keeps its own board', () => {
  const save = easySave();
  createRun({ save, seed: 2 }).start();
  const easy = save.easyRun;
  save.settings.easy = false;
  assert.equal(savedRun(save), null);
  const regular = createRun({ save, seed: 2 });
  regular.start(); playOn(regular, 3);
  assert.ok(savedRun(save));
  assert.equal(save.easyRun, easy);
  regular.finish();
  assert.equal(savedRun(save), null);
  save.settings.easy = true;
  assert.ok(savedRun(save));
});

test('boards saved by the first version, with bare slices for plates, still open', () => {
  const save = easySave(), run = createRun({ save, seed: 3 });
  run.start(); playOn(run, 4);
  const d = JSON.parse(save.easyRun), bare = (p) => p && p.slices;
  save.easyRun = JSON.stringify({ ...d, cells: d.cells.map(bare), tray: d.tray.map(bare), tiles: undefined, locked: undefined, pendingWild: undefined, rareDue: undefined });
  const back = createRun({ save, resume: savedRun(save) });
  back.start();
  assert.deepEqual(look(back), look(run));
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
  d.cells[0] = { slices: of('mango', 'mango', 'lemon') }; d.cells[7] = { slices: of('mango', 'strawberry') }; d.tray[0] = { slices: [{ f: 'lemon', tag: 'letter', li: 2 }] };
  save.easyRun = JSON.stringify(d);
  const before = new Set([...d.cells, ...d.tray].flatMap((p) => p?.slices || []).map((s) => s.f));
  const back = createRun({ save, resume: savedRun(save) });
  back.start();
  const [a, a2, b] = back.board.cells[0].slices.map((s) => s.f);
  assert.equal(a, a2); assert.notEqual(a, b);
  assert.deepEqual(back.board.cells[7].slices.map((s) => s.f), [a, 'strawberry']);
  assert.equal(back.tray[0].slices[0].f, b); assert.equal(back.tray[0].slices[0].li, 2);
  for (const f of [a, b]) assert.ok(!FLAVOUR[f].yellow && !before.has(f));
});
