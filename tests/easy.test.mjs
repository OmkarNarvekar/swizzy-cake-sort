import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRun } from '../src/game/run.js';
import { defaultSave } from '../src/core/storage.js';
import { diary, track } from '../src/game/diary.js';
import { FLAVOURS } from '../src/content/flavours.js';
import { CONFIG } from '../src/content/config.js';

function playRun(run, onBeats, max = 1500) {
  onBeats(run.start());
  for (let moves = 0; !run.state.over && moves < max; moves++) {
    const i = run.tray.findIndex(Boolean), tp = run.tray[i];
    const cells = []; run.board.forEach((p, c, r) => run.board.free(c, r) && cells.push([c, r]));
    const sc = ([c, r]) => run.board.neighbours(c, r).reduce((n, x) => n + (run.board.get(...x)?.slices.filter((s) => tp.slices.some((t) => t.f === s.f)).length || 0), 0);
    cells.sort((a, b) => sc(b) - sc(a));
    onBeats(run.tryPlace(i, ...cells[0]));
  }
}

test('easy mode: only cakes and SWIZZY letters, however long the run', () => {
  const rare = new Set(FLAVOURS.filter((f) => f.rare).map((f) => f.id));
  let letters = 0, longest = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const save = defaultSave(); save.settings.easy = true;
    const run = createRun({ save, seed });
    playRun(run, (beats) => {
      for (const b of beats) {
        if (b.type === 'twist' && b.kind === 'toss') continue;   // the river tip, not a puzzle twist
        assert.ok(!['twist', 'tile', 'rush', 'cherry', 'unwrap', 'reload', 'wild'].includes(b.type), 'saw ' + b.type);
        if (b.type === 'letter') letters++;
        if (b.type !== 'tray') continue;
        const flavours = new Set();
        for (const p of b.plates) {
          assert.ok(!p.special);
          for (const s of p.slices) { flavours.add(s.f); assert.ok(!rare.has(s.f)); assert.ok(!s.tag || s.tag === 'letter'); }
        }
        assert.ok(flavours.size <= CONFIG.easy.maxActive);
      }
    });
    longest = Math.max(longest, run.state.cakes);
  }
  assert.ok(letters > 0, 'letters still show up');
  assert.ok(longest > CONFIG.twists.frost.from, 'runs got past the point where every twist would have started');
});

test('easy and regular runs keep separate bests', () => {
  const save = defaultSave(); save.best = 500; save.settings.easy = true;
  const run = createRun({ save, seed: 1 });
  run.start(); run.state.score = 9000;
  const sum = run.finish();
  assert.equal(sum.prevBest, 0);
  assert.equal(save.bestEasy, 9000);
  assert.equal(save.best, 500);
  const day = Object.values(save.history)[0];
  assert.equal(day.best, 0); assert.equal(day.bestEasy, 9000);
});

test('easy mode swaps out diary goals it cannot finish, and gives them back with progress', () => {
  const twisty = ['nap', 'gift', 'rush'];
  const save = defaultSave();
  const d = diary(save);
  const goal = (stat, n) => ({ id: stat, stat, n, coins: 1, text: stat, prog: 0, done: false, claimed: false });
  d.daily = [goal('nap', 3), goal('gift', 3), goal('cakes', 20)];
  d.weekly = goal('rush', 8);
  track(save, 'nap', 2);
  save.settings.easy = true;
  diary(save);
  assert.ok([...d.daily, d.weekly].every((g) => !twisty.includes(g.stat)));
  assert.equal(new Set(d.daily.map((g) => g.stat)).size, 3);
  const swapped = d.daily[0].stat;
  d.daily[0].prog = 1;
  save.settings.easy = false;
  diary(save);
  assert.deepEqual(d.daily.map((g) => g.stat), ['nap', 'gift', 'cakes']);
  assert.equal(d.daily[0].prog, 2);
  save.settings.easy = true;
  diary(save);
  assert.equal(d.daily[0].stat, swapped);
  assert.equal(d.daily[0].prog, 1);
});

test('easy mode: any plate can be tossed into the river, free and without using a move', () => {
  const save = defaultSave(); save.settings.easy = true;
  const run = createRun({ save, seed: 3 });
  run.start();
  assert.ok(run.tryPlace(0, 1, 1));
  const [c, r] = [1, 1], onBoard = run.board.get(c, r);
  const { placements, score } = run.state, coins = save.coins;
  assert.equal(run.toss([0, 0]), null, 'nothing on that cell');
  assert.equal(run.toss(0), null, 'that tray slot is empty');
  assert.deepEqual(run.toss([c, r])[0], { type: 'toss', src: [c, r], plateId: onBoard.id });
  assert.ok(run.board.free(c, r));
  assert.ok(run.toss(1));
  assert.equal(run.tray[1], null);
  const last = run.toss(2);
  assert.ok(last.some((b) => b.type === 'tray'), 'tossing the last tray plate brings new ones');
  assert.ok(run.tray.every(Boolean));
  assert.equal(run.state.placements, placements); assert.equal(run.state.score, score); assert.equal(save.coins, coins);
});

test('easy mode: a tossed letter comes back later, so SWIZZY can always be finished', () => {
  const save = defaultSave(); save.settings.easy = true;
  const run = createRun({ save, seed: 5 });
  run.start();
  const got = new Set();
  for (let n = 0; n < 600; n++) {
    run.tray.forEach((p) => p?.slices.forEach((s) => s.tag === 'letter' && got.add(s.li)));
    run.toss(n % 3);
  }
  assert.equal(got.size, 6);
});

test('regular mode: special plates can be tossed too, and take their timer or second layer with them', () => {
  const save = defaultSave(), run = createRun({ save, seed: 3 });
  assert.ok(run.start().some((b) => b.type === 'twist' && b.kind === 'toss'));
  assert.ok(run.toss(0)); assert.equal(run.tray[0], null);
  run.tray[1].special = 'double';
  run.tryPlace(1, 2, 2);
  assert.ok(JSON.parse(save.normalRun).cells.some((p) => p?.layers));
  assert.ok(run.toss([2, 2]));
  assert.ok(run.board.free(2, 2));
  assert.ok(!save.normalRun.includes('layers'));
});
