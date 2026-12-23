import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSpin } from '../src/core/spring.js';
import { CONFIG } from '../src/content/config.js';

const TURN = Math.PI * 2;
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
const sameAngle = (a, b) => near(Math.cos(a - b), 1);
const run = (s, sec, each) => { for (let t = 0; t < sec; t += 1 / 60) { s.step(1 / 60); each?.(s.yaw); } };

test('a turn goes all the way round, overshoots a little, then rests on a slot', () => {
  for (const dir of [1, -1]) {
    const s = createSpin(CONFIG.spin);
    let peak = 0;
    s.turn(dir);
    run(s, 3, (y) => { peak = Math.max(peak, y * dir); });
    assert.ok(peak > TURN && peak < TURN * 1.25, `peak ${peak}`);
    assert.ok(s.resting);
    sameAngle(s.yaw * 6, 0);
  }
});

test('aiming always lands exactly on the angle, after a visible turn, and holds', () => {
  for (let a = -7; a < 7; a += 0.37) {
    const s = createSpin(CONFIG.spin);
    const d = s.distanceTo(a);
    assert.ok(Math.abs(d) >= TURN / 6 - 1e-9 && Math.abs(d) <= TURN, `distance ${d}`);
    s.aim(d, 0.3);
    run(s, 1);
    sameAngle(s.yaw, a);
    assert.ok(s.resting);
  }
});

test('aiming mid-spin carries on the same way without a jolt', () => {
  for (const dir of [1, -1]) {
    const s = createSpin(CONFIG.spin);
    s.turn(dir);
    run(s, 0.15);
    const d = s.distanceTo(1);
    assert.equal(Math.sign(d), dir);
    const speed = () => { const y = s.yaw; s.step(1 / 120); return (s.yaw - y) * 120; };
    const before = speed();
    s.aim(s.distanceTo(1), 0.4);
    const after = speed();
    assert.ok(Math.abs(after - before) < 4, `speed ${before} -> ${after}`);
    run(s, 1);
    sameAngle(s.yaw, 1);
  }
});
