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
