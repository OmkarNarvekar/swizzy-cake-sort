import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRun } from '../src/game/run.js';
import { defaultSave } from '../src/core/storage.js';
import { pet, treat, claimHappy, moods, MOOD } from '../src/game/moods.js';
import { diary, track, trackBeats, claim, claimBonus } from '../src/game/diary.js';
import { CONFIG } from '../src/content/config.js';

test('cat moods: pets cap per day, a full heart pays out once and resets', () => {
  const save = defaultSave();
  for (let i = 0; i < 50; i++) pet(save, 'oreo');
  assert.equal(moods(save).oreo.love, MOOD.pet * MOOD.petsPerDay);
  save.coins = 10000;
  while (moods(save).oreo.love < MOOD.max) assert.ok(treat(save, 'oreo'));
  assert.equal(treat(save, 'oreo'), false, 'no treats when full');
  const before = save.boosters.shuffle;
  const got = claimHappy(save);
  assert.equal(got.length, 1);
  assert.equal(save.boosters.shuffle, before + 1);
  assert.equal(moods(save).oreo.love, 0);
  assert.equal(claimHappy(save).length, 0);
});

test('a happy Pixie doubles coins for the first cakes of the next run', () => {
  const save = defaultSave();
  moods(save).pixie.love = MOOD.max;
  const run = createRun({ save, seed: 7 });
  const beats = run.start();
  assert.ok(beats.some((b) => b.type === 'happy' && b.who === 'pixie'));
  assert.equal(run.state.coinBoost, 10);
});

test('diary: three different daily goals, progress, claim and the all-done bonus', () => {
  const save = defaultSave();
  const d = diary(save);
  assert.equal(d.daily.length, 3);
  assert.equal(new Set(d.daily.map((g) => g.stat)).size, 3);
  assert.ok(d.weekly);
  const g = d.daily[0];
  const coins = save.coins;
  for (let i = 0; i < g.n; i++) track(save, g.stat, g.stat === 'score' ? g.n : 1);
  assert.ok(g.done);
  assert.equal(claim(save, g).coins, g.coins);
  assert.equal(save.coins, coins + g.coins);
  assert.equal(claim(save, g), null, 'no double claim');
  assert.equal(claimBonus(save), null, 'bonus needs all three');
  for (const x of d.daily) { x.done = true; claim(save, x); }
  assert.ok(claimBonus(save));
  // beats count towards cakes
  const s2 = defaultSave();
  trackBeats(s2, [{ type: 'complete', f: 'oreo', combo: 1 }]);
  const all = [...diary(s2).daily, diary(s2).weekly];
  for (const x of all) if (x.stat === 'cakes' || x.stat === 'oreo') assert.equal(x.prog, 1);
});

test('every 10th SWIZZY sends a love note; rare visitors and rescues happen', () => {
  let love = 0, rare = 0, rescue = 0;
  for (let seed = 1; seed <= 120; seed++) {
    const save = defaultSave();
    save.stats.swizzys = 9;
    const run = createRun({ save, seed });
    const count = (bs) => bs.forEach((b) => { if (b.type === 'love') love++; if (b.type === 'complete' && b.rare) rare++; if (b.type === 'rescue') rescue++; });
    count(run.start());
    let moves = 0;
    while (!run.state.over && moves < 3000) {
      const i = run.tray.findIndex(Boolean), tp = run.tray[i];
      const cells = []; run.board.forEach((p, c, r) => run.board.free(c, r) && cells.push([c, r]));
      const sc = ([c, r]) => run.board.neighbours(c, r).reduce((n, x) => n + (run.board.get(...x)?.slices.filter((s) => tp.slices.some((t) => t.f === s.f)).length || 0), 0);
      cells.sort((a, b) => sc(b) - sc(a));
      count(run.tryPlace(i, ...cells[0]));
      moves++;
    }
    assert.ok(run.state.rescued, 'a run never ends without its one rescue');
    if (save.stats.swizzys >= 10) assert.ok(save.book.love);
  }
  assert.ok(love > 0, 'no love note');
  assert.ok(rare > 0, 'no rare cake baked');
  assert.ok(rescue > 0);
  assert.ok(CONFIG.loveEvery === 10);
});
