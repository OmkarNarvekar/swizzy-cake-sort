// The iPad sound path, with a pretend browser: Safari can leave an AudioContext silent in several ways.
import test, { mock } from 'node:test';
import assert from 'node:assert/strict';

let n = 0;
/** A fresh copy of audio.js in a fake Safari. `stuck(ctx)` says whether that context's clock is frozen. */
async function setup({ session = true, stuck = () => false, vendor = 'Apple Computer, Inc.', touch = 5 } = {}) {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
  const w = { ctxs: [], audios: [], on: {} };
  const node = () => new Proxy({}, { get: (o, k) => (k in o ? o[k] : (o[k] = ['gain', 'frequency', 'Q'].includes(k) ? node() : () => {})), set: (o, k, v) => { o[k] = v; return true; } });
  class AC {
    constructor() { this.state = 'suspended'; this.time = 0; this.calls = []; this.sounds = 0; this.sampleRate = 48000; this.id = w.ctxs.push(this) - 1; }
    get currentTime() { return this.time; }
    resume() { this.calls.push('resume'); this.state = 'running'; return Promise.resolve(); }
    suspend() { this.calls.push('suspend'); this.state = 'suspended'; return Promise.resolve(); }
    close() { this.calls.push('close'); this.state = 'closed'; return Promise.resolve(); }
    createGain() { return node(); }
    createBiquadFilter() { return node(); }
    createBufferSource() { return node(); }
    createOscillator() { this.sounds++; return node(); }
    createBuffer(c, len) { return { getChannelData: () => new Float32Array(len) }; }
  }
  globalThis.window = { AudioContext: AC };
  globalThis.document = {
    hidden: false,
    addEventListener: (ev, fn) => (w.on[ev] ||= []).push(fn),
    createElement: () => { const a = { paused: true, setAttribute() {}, play() { a.paused = false; return Promise.resolve(); }, pause() { a.paused = true; } }; w.audios.push(a); return a; },
  };
  const nav = { vendor, maxTouchPoints: touch };
  if (session === 'refused') nav.audioSession = { get type() { return 'auto'; }, set type(v) { throw new Error('not allowed'); } };
  else if (session) nav.audioSession = { type: 'auto' };
  Object.defineProperty(globalThis, 'navigator', { value: nav, configurable: true });
  w.sfx = (await import(`../src/core/audio.js?${n++}`)).sfx;
  w.fire = (ev) => w.on[ev]?.forEach((fn) => fn({ type: ev }));
  w.tap = () => ['pointerup', 'touchend', 'click'].forEach(w.fire);
  w.wait = (ms) => { for (let t = 0; t < ms; t += 50) { for (const c of w.ctxs) if (c.state === 'running' && !stuck(c)) c.time += 0.05; mock.timers.tick(50); } };
  w.hide = (h) => { document.hidden = h; w.fire('visibilitychange'); };
  w.live = () => w.ctxs.at(-1);
  return w;
}

test('a tap starts the sound and marks the page as media, so Silent Mode does not mute it', async () => {
  const w = await setup();
  w.tap(); w.wait(3000);
  assert.equal(navigator.audioSession.type, 'playback');
  assert.equal(w.live().state, 'running');
  assert.equal(w.audios.length, 0);
  w.sfx.play('button');
  assert.equal(w.live().sounds, 1);
});

test('a healthy context is left alone, tap after tap', async () => {
  const w = await setup();
  for (let i = 0; i < 10; i++) { w.tap(); w.wait(700); }
  assert.equal(w.ctxs.length, 1);
  assert.ok(!w.live().calls.includes('suspend'));
});

test('a context that says running with a frozen clock is restarted', async () => {
  const w = await setup({ stuck: (c) => !c.calls.includes('suspend') });
  w.tap(); w.wait(3000);
  assert.deepEqual(w.live().calls.slice(-2), ['suspend', 'resume']);
  assert.ok(w.live().currentTime > 0);
  assert.equal(w.ctxs.length, 1);
});

test('a context that cannot be restarted is replaced on the next tap, and the music carries on', async () => {
  const w = await setup({ stuck: (c) => c.id === 0 });
  w.tap(); w.wait(3000); w.tap();
  assert.equal(w.ctxs.length, 2);
  assert.equal(w.ctxs[0].state, 'closed');
  w.wait(200); w.sfx.music(true); w.wait(500);
  assert.ok(w.live().sounds > 0);
  w.sfx.music(false);
});

test('a context that played fine and then froze for good is replaced too', async () => {
  let frozen = false;
  const w = await setup({ stuck: (c) => frozen && c.id === 0 });
  w.sfx.music(true); w.tap(); w.wait(20000);
  frozen = true;
  w.tap(); w.wait(3000); w.tap(); w.wait(1000);
  assert.equal(w.ctxs.length, 2);
  assert.ok(w.live().sounds > 0);   // the loop restarts on the new clock instead of waiting for the old one
  w.sfx.music(false);
});

test('with no working audio at all it stops making new contexts', async () => {
  const w = await setup({ stuck: () => true });
  for (let i = 0; i < 30; i++) { w.tap(); w.wait(3000); }
  assert.ok(w.ctxs.length <= 5, `made ${w.ctxs.length}`);
});

test('leaving the page parks the sound and coming back restarts it', async () => {
  const w = await setup();
  w.tap(); w.wait(1000);
  w.hide(true); assert.equal(w.live().state, 'suspended');
  w.sfx.play('button'); assert.equal(w.live().sounds, 0);
  w.hide(false); assert.equal(w.live().state, 'running');
});

test('older iPads, and pages refused an audio session, use a silent media track instead', async () => {
  for (const session of [false, 'refused']) {
    const w = await setup({ session });
    w.tap();
    assert.equal(w.audios.length, 1);
    assert.equal(w.audios[0].paused, false);
    assert.equal(w.audios[0].loop, true);
    w.hide(true); assert.equal(w.audios[0].paused, true);
    w.hide(false); w.tap(); assert.equal(w.audios[0].paused, false);
    w.sfx.setMuted(true); assert.equal(w.audios[0].paused, true);
    w.tap(); assert.equal(w.audios[0].paused, true);
    assert.equal(w.audios.length, 1);
  }
});

test('other browsers never get the silent track', async () => {
  const w = await setup({ session: false, vendor: 'Google Inc.' });
  w.tap();
  assert.equal(w.audios.length, 0);
});
