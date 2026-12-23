import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRun } from '../src/game/run.js';
import { makePlate } from '../src/game/board.js';
import { defaultSave } from '../src/core/storage.js';
import { slowMo, gameDt } from '../src/core/tween.js';

const plate = (...fs) => makePlate(fs.map((f) => ({ f })));
const many = (f, n) => Array(n).fill(f);
/** A run with an empty board and one known plate ready in the tray (the others keep it from refilling). */
function setup(save = defaultSave()) {
  const run = createRun({ save, seed: 3 });
  run.start();
  return { run, save, put(p, c, r) { run.tray[0] = p; return run.tryPlace(0, c, r); } };
}
const cakes = (beats) => beats.filter((b) => b.type === 'complete');
const state = (beats) => beats.filter((b) => b.type === 'state').at(-1);

test('only the last cake of a real combo is the finale', () => {
  const { run, put } = setup();
  run.board.set(0, 0, plate(...many('oreo', 5)));
  run.board.set(2, 0, plate(...many('pixie', 5)));
  const done = cakes(put(plate('oreo', 'pixie'), 1, 0));
  assert.deepEqual(done.map((b) => b.combo), [1, 2]);
  assert.deepEqual(done.map((b) => !!b.finale), [false, true]);

  run.board.set(0, 4, plate(...many('oreo', 5)));
  assert.ok(!cakes(put(plate('oreo'), 0, 3))[0].finale, 'a single cake stays calm');
});

test('heat climbs over cakes baked close together, forgives one quiet move, and never changes the points', () => {
  const { run, put } = setup();
  const bake = () => { run.board.set(0, 0, plate(...many('oreo', 5))); return cakes(put(plate('oreo'), 1, 0))[0]; };
  const quiet = (c) => put(plate('pixie'), c, 4);
  const a = bake(), b = bake();
  assert.deepEqual([a.heat, b.heat], [1, 2]);
  assert.equal(a.points, b.points);
  quiet(0);
  assert.equal(bake().heat, 3);
  quiet(2); run.board.set(2, 4, null); quiet(2);
  assert.equal(bake().heat, 1);
});

test('state lists the plates that are one slice from done, but not wrapped ones', () => {
  const { run, put } = setup();
  run.board.set(0, 0, plate(...many('oreo', 5)));
  run.board.set(3, 0, plate(...many('oreo', 4), 'pixie'));
  const boxed = plate(...many('oreo', 5)); boxed.boxed = true;
  run.board.set(3, 2, boxed);
  assert.deepEqual(state(put(plate('pixie'), 0, 4)).near, [[0, 0]]);
});

test('passing the best score is announced once, and never on a first run', () => {
  const bakeTwice = (best) => {
    const save = defaultSave(); save.best = best;
    const { run, put } = setup(save);
    return [0, 1].flatMap(() => { run.board.set(0, 0, plate(...many('oreo', 5))); return put(plate('oreo'), 1, 0); });
  };
  const beats = bakeTwice(50);
  assert.equal(beats.filter((b) => b.type === 'newBest').length, 1);
  assert.equal(state(beats).best, 50, 'the bar keeps measuring against the old best');
  assert.equal(bakeTwice(0).filter((b) => b.type === 'newBest').length, 0);
});

test('the letter that finishes SWIZZY is marked, and only that one', () => {
  const { run, put } = setup();
  for (let i = 0; i < 4; i++) run.letters.light(i);
  const spell = (li) => {
    run.board.set(0, 0, plate(...many('oreo', 5)));
    return put(makePlate([{ f: 'oreo', tag: 'letter', li }]), 1, 0).find((b) => b.type === 'letter');
  };
  assert.ok(!spell(4).last);
  assert.ok(spell(5).last);
});

test('slow motion eases back to normal speed by itself', () => {
  slowMo(0.3, 0.5);
  assert.ok(Math.abs(gameDt(0.1) - 0.03) < 1e-9);
  for (let i = 0; i < 5; i++) gameDt(0.1);
  assert.equal(gameDt(0.1), 0.1);
});
