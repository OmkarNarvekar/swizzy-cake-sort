import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSpin } from '../src/core/spring.js';
import { CONFIG } from '../src/content/config.js';

const TURN = Math.PI * 2;
const run = (s, sec, each) => { for (let t = 0; t < sec; t += 1 / 60) { s.step(1 / 60); each?.(s.yaw, t); } };

test('a turn goes all the way round, overshoots a little, then rests', () => {
  for (const dir of [1, -1]) {
    const s = createSpin(CONFIG.spin);
    let peak = 0;
    s.turn(dir);
    run(s, 3, (y) => { peak = Math.max(peak, y * dir); });
    assert.ok(peak > TURN && peak < TURN * 1.25, `peak ${peak}`);
    assert.equal(s.yaw, 0);
    assert.ok(s.resting);
  }
});

test('piling on turns never winds a plate up for more than a turn and a half', () => {
  const s = createSpin(CONFIG.spin);
  for (let i = 0; i < 10; i++) s.turn(i % 2 ? 1 : -1);
  let peak = 0;
  run(s, 3, (y) => { peak = Math.max(peak, Math.abs(y)); });
  assert.ok(peak < TURN * 1.5, `peak ${peak}`);
  assert.ok(s.resting);
});

test('a nudge wiggles and comes back to the same place', () => {
  const s = createSpin(CONFIG.spin);
  let peak = 0;
  s.nudge(3);
  run(s, 3, (y) => { peak = Math.max(peak, y); });
  assert.ok(peak > 0.1 && peak < Math.PI / 2, `peak ${peak}`);
  assert.equal(s.yaw, 0);
});
