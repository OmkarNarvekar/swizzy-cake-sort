// Synthesised SFX (no audio files). iOS needs unlock() on the first tap.
let ctx = null, master = null, muted = false, noiseBuf = null, vol = 0.8;

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.55 * vol;
  master.connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.6, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return ctx;
}

function tone({ type = 'sine', f0 = 440, f1 = f0, t = 0, dur = 0.15, vol = 0.3, attack = 0.005, filter }) {
  const now = ctx.currentTime + t;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, now);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(f1, 1), now + dur);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.exponentialRampToValueAtTime(vol, now + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  let node = o;
  if (filter) { const fl = ctx.createBiquadFilter(); Object.assign(fl, { type: filter.type }); fl.frequency.value = filter.f; fl.Q.value = filter.q || 1; o.connect(fl); node = fl; }
  node.connect(g); g.connect(master);
  o.start(now); o.stop(now + dur + 0.05);
  return o;
}

function noise({ t = 0, dur = 0.15, vol = 0.2, f = 2000, f1 = f, type = 'bandpass', q = 1, attack = 0 }) {
  const now = ctx.currentTime + t;
  const s = ctx.createBufferSource(); s.buffer = noiseBuf;
  const fl = ctx.createBiquadFilter(); fl.type = type; fl.Q.value = q;
  fl.frequency.setValueAtTime(f, now); fl.frequency.exponentialRampToValueAtTime(Math.max(f1, 20), now + dur);
  const g = ctx.createGain();
  if (attack) { g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(vol, now + attack); } else g.gain.setValueAtTime(vol, now);
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  s.connect(fl); fl.connect(g); g.connect(master);
  s.start(now); s.stop(now + dur + 0.05);
}

// iPhone/iPad. Safari can keep Web Audio silent in three ways, and each needs its own cure:
//  1. It only starts inside a real tap (touchend/click, not pointerdown).
//  2. Silent Mode mutes it unless the page counts as media playback (see mediaMode).
//  3. The context can say 'running' while its clock stands still, so nothing is heard and resume() does
//     nothing (WebKit bugs 263627, 276687, 281566). Only the clock gives it away (see watch).
const quiet = (p) => p?.catch?.(() => {});
let tapAt = -Infinity;                     // when the last tap came in
let checking = false, rebuilds = 0;
let deadAt = -1;                           // clock reading of a context that would not restart, or -1

let track = null;   // silent looping <audio>, only for Safari without a usable audio session
function mediaMode() {
  const s = navigator.audioSession;
  try { if (s && s.type !== 'playback') s.type = 'playback'; } catch { /* refused, e.g. inside another site's frame */ }
  if (s?.type === 'playback' || muted) return;
  if (!/^Apple/.test(navigator.vendor || '') || !(navigator.maxTouchPoints > 0)) return;
  if (!track) {
    track = document.createElement('audio');
    track.setAttribute('x-webkit-airplay', 'deny');
    track.loop = true;
    track.src = silentWav();
  }
  if (track.paused) quiet(track.play());
}

/** Half a second of silence as a WAV data URL (8-bit mono, 8 kHz). */
function silentWav() {
  const len = 4000, rate = 8000, bytes = new Uint8Array(44 + len).fill(128), v = new DataView(bytes.buffer);
  const text = (at, t) => { for (let i = 0; i < t.length; i++) bytes[at + i] = t.charCodeAt(i); };
  text(0, 'RIFF'); v.setUint32(4, 36 + len, true); text(8, 'WAVEfmt '); v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true); v.setUint32(28, rate, true);
  v.setUint16(32, 1, true); v.setUint16(34, 8, true); text(36, 'data'); v.setUint32(40, len, true);
  return 'data:audio/wav;base64,' + btoa(String.fromCharCode(...bytes));
}

/** After a tap the clock must move. If not, restart the context; if that fails too, the next tap replaces it. */
function watch(restarted = false) {
  const c = ctx, from = c.currentTime;
  checking = true;
  setTimeout(() => {
    checking = false;
    if (document.hidden) return;
    if (c.currentTime > from) { rebuilds = 0; return; }
    if (restarted) { deadAt = c.currentTime; return; }
    checking = true;
    quiet(c.suspend());
    // Safari ignores a resume() that follows suspend() too closely
    setTimeout(() => { checking = false; if (document.hidden) return; quiet(c.resume()); watch(true); }, 200);
  }, 600);
}

function unlock(e) {
  mediaMode();
  if (deadAt >= 0) {
    if (ctx.currentTime === deadAt && rebuilds < 4) { rebuilds++; quiet(ctx.close()); ctx = null; if (loop) loop.at = 0; }
    deadAt = -1;
  }
  const c = ensure();
  if (!c) return;
  tapAt = Date.now();
  if (c.state !== 'running') {
    quiet(c.resume());
    // a 1-sample silent buffer fully wakes the iOS audio pipeline
    const b = c.createBuffer(1, 1, 22050); const src = c.createBufferSource(); src.buffer = b; src.connect(c.destination); src.start(0);
  }
  if (e && !checking) watch();   // only the listeners below pass an event: those are taps Safari accepts
}
if (typeof document !== 'undefined') {
  for (const ev of ['touchend', 'click', 'pointerup', 'keydown']) document.addEventListener(ev, unlock, { capture: true, passive: true });
  // Park the sound while the page is away: a context left running in the background can come back silent.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { track?.pause(); if (ctx) quiet(ctx.suspend()); }
    else if (ctx) quiet(ctx.resume());
  });
}

const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12); // midi -> Hz
const MAJOR = [0, 4, 7, 12, 16, 19, 24];
const CLIMB = [0, 2, 4, 7, 9, 12, 14, 16, 19];   // major pentatonic: every step up sounds sweet

const SOUNDS = {
  place: () => { tone({ f0: 220, f1: 90, dur: 0.14, vol: 0.35 }); noise({ dur: 0.06, vol: 0.08, f: 900 }); },
  hop: ({ i = 0 } = {}) => tone({ type: 'triangle', f0: NOTE(72 + MAJOR[i % 7]), f1: NOTE(72 + MAJOR[i % 7]) * 1.5, dur: 0.09, vol: 0.12 }),
  twirl: ({ i = 0 } = {}) => [0, 1, 2, 3].forEach((k) => tone({ type: 'sine', f0: NOTE(79 + MAJOR[(k + i) % 7]), t: k * 0.05, dur: 0.12, vol: 0.045 })),
  land: () => tone({ f0: 300, f1: 160, dur: 0.07, vol: 0.12 }),
  // A finished cake. Each step of heat climbs the scale; the last cake of a combo lands on a big chord.
  pop: ({ heat = 1, finale = false } = {}) => {
    const base = 67 + CLIMB[Math.min(heat, CLIMB.length) - 1];
    noise({ dur: 0.1, vol: 0.15, f: 3000, f1: 600 });
    [0, 4, 7, 12].forEach((s, k) => tone({ type: 'triangle', f0: NOTE(base + s), t: k * 0.055, dur: 0.18, vol: 0.18 }));
    if (!finale) return;
    tone({ f0: 150, f1: 45, dur: 0.45, vol: 0.35 });
    [48, 60, 64, 67, 72, 76].forEach((n) => tone({ type: 'triangle', f0: NOTE(n), t: 0.22, dur: 0.9, vol: 0.07, attack: 0.02 }));
    [84, 88, 91, 96].forEach((n, k) => tone({ type: 'sine', f0: NOTE(n), t: 0.3 + k * 0.07, dur: 0.4, vol: 0.05 }));
  },
  // A letter stamped into the sign: a thud and a bell, one note higher for every letter lit.
  stamp: ({ n = 1 } = {}) => {
    tone({ f0: 190, f1: 60, dur: 0.16, vol: 0.38 }); noise({ dur: 0.05, vol: 0.14, f: 1200, f1: 300 });
    const f = NOTE(76 + CLIMB[Math.min(n, 6) - 1]);
    tone({ type: 'sine', f0: f, dur: 0.6, vol: 0.16 }); tone({ type: 'triangle', f0: f * 1.5, t: 0.04, dur: 0.4, vol: 0.07 });
  },
  almost: () => [0, 0.16, 0.6, 0.76].forEach((t, k) => tone({ f0: k % 2 ? 80 : 95, f1: 50, t, dur: 0.14, vol: 0.32 })),   // a heartbeat
  clear: () => tone({ f0: 500, f1: 200, dur: 0.12, vol: 0.08 }),
  letter: () => { tone({ type: 'sine', f0: 1320, dur: 0.5, vol: 0.18 }); tone({ type: 'triangle', f0: 1980, t: 0.05, dur: 0.4, vol: 0.1 }); noise({ dur: 0.3, vol: 0.05, f: 8000, type: 'highpass' }); },
  spelled: () => [60, 64, 67, 72, 76, 79, 84].forEach((n, k) => tone({ type: 'square', f0: NOTE(n), t: k * 0.07, dur: 0.22, vol: 0.07, filter: { type: 'lowpass', f: 3000 } })),
  coin: () => { tone({ type: 'square', f0: NOTE(83), dur: 0.08, vol: 0.06 }); tone({ type: 'square', f0: NOTE(88), t: 0.07, dur: 0.25, vol: 0.06 }); },
  purr: ({ len = 0.6 } = {}) => {
    const now = ctx.currentTime;
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 180;
    const g = ctx.createGain(); g.gain.value = 0;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 24; const lg = ctx.createGain(); lg.gain.value = 0.25;
    lfo.connect(lg); lg.connect(g.gain);
    s.connect(fl); fl.connect(g); g.connect(master);
    s.start(now); lfo.start(now); s.stop(now + len); lfo.stop(now + len);
  },
  // Cat voices. p = pitch (Oreo ~0.85, Pixie ~1.15) so each cat sounds like herself.
  meow: ({ p = 1 } = {}) => { const v = 0.9 + Math.random() * 0.2; tone({ type: 'sawtooth', f0: 520 * p * v, f1: 820 * p * v, dur: 0.18, vol: 0.12, filter: { type: 'bandpass', f: 1400 * p, q: 3 } }); tone({ type: 'sawtooth', f0: 820 * p * v, f1: 430 * p * v, t: 0.17, dur: 0.25, vol: 0.12, filter: { type: 'bandpass', f: 1100 * p, q: 3 } }); },
  mew: ({ p = 1 } = {}) => tone({ type: 'sawtooth', f0: 900 * p, f1: 1200 * p, dur: 0.12, vol: 0.1, filter: { type: 'bandpass', f: 1800 * p, q: 4 } }),
  longmeow: ({ p = 1 } = {}) => { tone({ type: 'sawtooth', f0: 450 * p, f1: 900 * p, dur: 0.3, vol: 0.12, filter: { type: 'bandpass', f: 1300 * p, q: 3 } }); tone({ type: 'sawtooth', f0: 900 * p, f1: 380 * p, t: 0.29, dur: 0.5, vol: 0.12, filter: { type: 'bandpass', f: 1000 * p, q: 3 } }); },
  trill: ({ p = 1 } = {}) => { for (let k = 0; k < 7; k++) tone({ type: 'triangle', f0: (600 + k * 40) * p, f1: (640 + k * 40) * p, t: k * 0.035, dur: 0.04, vol: 0.1 }); tone({ type: 'sawtooth', f0: 880 * p, f1: 1100 * p, t: 0.25, dur: 0.12, vol: 0.08, filter: { type: 'bandpass', f: 1500 * p, q: 3 } }); },
  yawn: ({ p = 1 } = {}) => { tone({ type: 'sawtooth', f0: 700 * p, f1: 260 * p, dur: 0.8, vol: 0.09, attack: 0.15, filter: { type: 'lowpass', f: 1200 * p } }); noise({ t: 0.1, dur: 0.6, vol: 0.04, f: 1500, f1: 600 }); },
  sneeze: () => { noise({ dur: 0.08, vol: 0.12, f: 3000, f1: 5000, q: 2 }); noise({ t: 0.12, dur: 0.12, vol: 0.3, f: 6000, f1: 2500, q: 1.5 }); tone({ type: 'triangle', f0: 1400, f1: 900, t: 0.12, dur: 0.08, vol: 0.08 }); },
  pap: ({ p = 1 } = {}) => { noise({ dur: 0.04, vol: 0.18, f: 900 * p, f1: 500, type: 'lowpass' }); tone({ type: 'sine', f0: 320 * p, f1: 200 * p, dur: 0.05, vol: 0.12 }); },
  mrrp: ({ p = 1 } = {}) => { tone({ type: 'triangle', f0: 420 * p, f1: 640 * p, dur: 0.14, vol: 0.12 }); tone({ type: 'sawtooth', f0: 640 * p, f1: 760 * p, t: 0.1, dur: 0.1, vol: 0.06, filter: { type: 'bandpass', f: 1200 * p, q: 3 } }); },
  chirp: ({ p = 1 } = {}) => { tone({ type: 'sine', f0: 1500 * p, f1: 2200 * p, dur: 0.06, vol: 0.1 }); tone({ type: 'sine', f0: 1600 * p, f1: 2300 * p, t: 0.09, dur: 0.06, vol: 0.1 }); },
  chatter: ({ p = 1 } = {}) => { for (let k = 0; k < 8; k++) tone({ type: 'square', f0: (900 + (k % 2) * 200) * p, dur: 0.035, t: k * 0.055, vol: 0.05, filter: { type: 'bandpass', f: 1600, q: 3 } }); },
  squeak: ({ p = 1 } = {}) => tone({ type: 'sine', f0: 1800 * p, f1: 2600 * p, dur: 0.08, vol: 0.12 }),
  boing: ({ p = 1 } = {}) => tone({ type: 'sine', f0: 180 * p, f1: 620 * p, dur: 0.22, vol: 0.18 }),
  whoosh: () => noise({ dur: 0.25, vol: 0.14, f: 600, f1: 2600, q: 1.5 }),
  thump: () => { tone({ f0: 140, f1: 60, dur: 0.12, vol: 0.3 }); noise({ dur: 0.05, vol: 0.1, f: 300, type: 'lowpass' }); },
  scratch: () => { for (let k = 0; k < 5; k++) noise({ t: k * 0.07, dur: 0.05, vol: 0.12, f: 3000, f1: 1500, q: 2 }); },
  munch: () => { for (let k = 0; k < 3; k++) { noise({ t: k * 0.13, dur: 0.06, vol: 0.2, f: 1200, f1: 400, q: 1.5 }); } },
  lick: () => { noise({ dur: 0.06, vol: 0.08, f: 2500, f1: 1200, q: 3 }); noise({ t: 0.12, dur: 0.06, vol: 0.08, f: 2500, f1: 1200, q: 3 }); },
  sniff: () => { for (let k = 0; k < 3; k++) noise({ t: k * 0.1, dur: 0.05, vol: 0.1, f: 4000, f1: 6000, type: 'highpass' }); },
  snore: () => { noise({ dur: 0.7, vol: 0.06, f: 300, f1: 200, type: 'lowpass' }); tone({ type: 'sine', f0: 900, f1: 1400, t: 0.8, dur: 0.3, vol: 0.03 }); },
  smooch: () => { tone({ type: 'sine', f0: 900, f1: 300, dur: 0.06, vol: 0.15 }); noise({ dur: 0.03, vol: 0.1, f: 3000, type: 'highpass' }); },
  hiccup: () => tone({ type: 'sine', f0: 600, f1: 1100, dur: 0.07, vol: 0.14 }),
  tinkle: () => [88, 91, 95, 100].forEach((n, k) => tone({ type: 'sine', f0: NOTE(n), t: k * 0.05, dur: 0.25, vol: 0.05 })),
  ding: () => { tone({ type: 'sine', f0: NOTE(84), dur: 0.5, vol: 0.12 }); tone({ type: 'sine', f0: NOTE(96), dur: 0.3, vol: 0.04 }); },
  tada: () => [72, 76, 79, 84].forEach((n, k) => tone({ type: 'triangle', f0: NOTE(n), t: k * 0.08, dur: k === 3 ? 0.5 : 0.12, vol: 0.12 })),
  whee: () => tone({ type: 'sine', f0: 500, f1: 1600, dur: 0.4, vol: 0.12 }),
  dizzy: () => { for (let k = 0; k < 4; k++) tone({ type: 'sine', f0: 1200 - k * 120, f1: 1400 - k * 120, t: k * 0.09, dur: 0.08, vol: 0.06 }); },
  splash: () => { noise({ dur: 0.35, vol: 0.2, f: 1500, f1: 400, q: 0.7 }); },
  // A plate dropped in the river: the plop, the hollow bloop of the air it drags under, a soft wash, then drops falling back.
  // Everything stays low and round: bright noise or high chirps here sound metallic.
  plunge: () => {
    const v = 0.92 + Math.random() * 0.16;   // no two sound quite the same
    tone({ f0: 210 * v, f1: 62, dur: 0.16, vol: 0.42 });
    noise({ dur: 0.09, vol: 0.3, f: 800, f1: 300, type: 'lowpass', attack: 0.01 });
    tone({ f0: 230 * v, f1: 820 * v, t: 0.07, dur: 0.17, vol: 0.3, attack: 0.03 });
    tone({ f0: 330 * v, f1: 1150 * v, t: 0.2, dur: 0.11, vol: 0.13, attack: 0.02 });
    noise({ t: 0.02, dur: 0.5, vol: 0.26, f: 1500, f1: 350, type: 'lowpass', attack: 0.04 });
    noise({ t: 0.16, dur: 0.55, vol: 0.2, f: 750, f1: 260, type: 'lowpass', attack: 0.08 });
    for (let k = 0; k < 9; k++) {
      const t = 0.2 + k * 0.08 + Math.random() * 0.05, f = 380 + Math.random() * 520;
      tone({ f0: f, f1: f * 1.7, t, dur: 0.06 + Math.random() * 0.04, vol: 0.11 * (1 - k / 11), attack: 0.012 });
    }
  },
  bubble: () => tone({ type: 'sine', f0: 400 + Math.random() * 300, f1: 1200, dur: 0.07, vol: 0.12 }),
  // sing: a little meow melody, notes as semitone offsets
  sing: ({ p = 1, notes = [0, 4, 7, 12] } = {}) => notes.forEach((n, k) => tone({ type: 'sawtooth', f0: 520 * p * Math.pow(2, n / 12), f1: 560 * p * Math.pow(2, n / 12), t: k * 0.2, dur: 0.18, vol: 0.09, filter: { type: 'bandpass', f: 1300 * p, q: 3 } })),
  hiss: () => noise({ dur: 0.35, vol: 0.18, f: 4000, f1: 5000, type: 'highpass' }),
  chomp: () => { noise({ dur: 0.07, vol: 0.25, f: 1200, f1: 400, q: 1.5 }); tone({ f0: 200, f1: 120, dur: 0.06, vol: 0.15 }); },
  smash: () => { noise({ dur: 0.25, vol: 0.35, f: 400, f1: 80, type: 'lowpass' }); tone({ f0: 120, f1: 40, dur: 0.25, vol: 0.4 }); },
  swoosh: () => noise({ dur: 0.3, vol: 0.12, f: 400, f1: 3000, q: 2 }),
  motor: ({ dur = 0.5, down = false } = {}) => { tone({ type: 'sawtooth', f0: down ? 150 : 95, f1: down ? 80 : 135, dur, vol: 0.05, attack: 0.03, filter: { type: 'lowpass', f: 700 } }); tone({ type: 'square', f0: down ? 300 : 190, f1: down ? 160 : 270, dur, vol: 0.012, attack: 0.03 }); },
  clack: () => { noise({ dur: 0.04, vol: 0.3, f: 3200, f1: 1800, q: 2 }); tone({ type: 'square', f0: 900, f1: 420, dur: 0.05, vol: 0.08 }); noise({ t: 0.05, dur: 0.05, vol: 0.18, f: 2200, f1: 900, q: 2 }); },
  tick: () => tone({ type: 'square', f0: 1800, dur: 0.02, vol: 0.04 }),
  win: ({ big = false } = {}) => {
    const seq = big ? [72, 76, 79, 84, 79, 84, 88, 91] : [72, 76, 79, 84];
    seq.forEach((n, k) => tone({ type: 'square', f0: NOTE(n), t: k * 0.09, dur: 0.2, vol: 0.07, filter: { type: 'lowpass', f: 4000 } }));
  },
  lose: () => [67, 63, 60, 55].forEach((n, k) => tone({ type: 'triangle', f0: NOTE(n), t: k * 0.16, dur: 0.3, vol: 0.15 })),
  honk: () => { tone({ type: 'sawtooth', f0: 380, f1: 330, dur: 0.12, vol: 0.1, filter: { type: 'bandpass', f: 900, q: 4 } }); tone({ type: 'sawtooth', f0: 400, f1: 340, t: 0.15, dur: 0.14, vol: 0.1, filter: { type: 'bandpass', f: 900, q: 4 } }); },
  knock: () => { noise({ dur: 0.06, vol: 0.4, f: 500, f1: 180, type: 'lowpass' }); tone({ f0: 160, f1: 90, dur: 0.08, vol: 0.35 }); },
  sign: () => { [72, 76, 79, 84].forEach((n, k) => tone({ type: 'square', f0: NOTE(n), t: k * 0.06, dur: 0.12, vol: 0.06, filter: { type: 'lowpass', f: 3500 } })); tone({ type: 'square', f0: NOTE(91), t: 0.26, dur: 0.28, vol: 0.05, filter: { type: 'lowpass', f: 4000 } }); },
  boom: () => { noise({ dur: 0.45, vol: 0.4, f: 900, f1: 60, type: 'lowpass' }); tone({ f0: 160, f1: 35, dur: 0.4, vol: 0.4 }); [79, 84, 88].forEach((n, k) => tone({ type: 'triangle', f0: NOTE(n), t: 0.12 + k * 0.05, dur: 0.18, vol: 0.08 })); },
  bloop: () => { tone({ type: 'sine', f0: 500, f1: 1300, dur: 0.1, vol: 0.18 }); noise({ dur: 0.05, vol: 0.08, f: 5000, type: 'highpass' }); },
  button: () => tone({ type: 'triangle', f0: 660, f1: 880, dur: 0.06, vol: 0.1 }),
  creak: () => tone({ type: 'sawtooth', f0: 90, f1: 140, dur: 0.35, vol: 0.06, filter: { type: 'bandpass', f: 600, q: 6 } }),
  fever: () => [60, 67, 72, 76, 79, 84, 88].forEach((n, k) => tone({ type: 'triangle', f0: NOTE(n), t: k * 0.05, dur: 0.3, vol: 0.12 })),
};

// Fever music: a bouncy four-bar loop (C, Am, F, G), scheduled a little ahead of time.
const BEAT = 60 / 132 / 4;   // a sixteenth note
const BARS = [[48, 60, 64, 67], [45, 57, 60, 64], [41, 53, 57, 60], [43, 55, 59, 62]];
const RIFF = [3, null, 1, null, 2, 3, null, 1, null, 2, 3, null, 2, null, 1, 2];
let loop = null;   // { id, step, at }
function loopStep(step, t) {
  const s = step % 16, bar = BARS[Math.floor(step / 16) % 4];
  if (s % 4 === 0) tone({ t, f0: 130, f1: 45, dur: 0.12, vol: 0.2 });
  if (s % 4 === 2) noise({ t, dur: 0.03, vol: 0.05, f: 8000, type: 'highpass' });
  if (s % 8 === 0 || s % 8 === 3 || s % 8 === 6) tone({ type: 'triangle', t, f0: NOTE(bar[0]), dur: 0.16, vol: 0.13 });
  if (RIFF[s] != null) tone({ type: 'square', t, f0: NOTE(bar[RIFF[s]] + 12), dur: 0.12, vol: 0.028, filter: { type: 'lowpass', f: 2600 } });
}
function pumpLoop() {
  if (!ctx || ctx.state !== 'running' || muted || document.hidden) { loop.at = 0; return; }
  if (loop.at < ctx.currentTime) loop.at = ctx.currentTime + 0.05;   // first note, or back from a pause
  while (loop.at < ctx.currentTime + 0.3) { loopStep(loop.step++, loop.at - ctx.currentTime); loop.at += BEAT; }
}

export const sfx = {
  /** Turn the fever music on or off. Safe to call again with the same value. */
  music(on) {
    if (on === !!loop) return;
    if (on) loop = { step: 0, at: 0, id: setInterval(pumpLoop, 100) };
    else { clearInterval(loop.id); loop = null; }
  },
  unlock,
  setMuted(m) { muted = m; if (m) track?.pause(); },
  setVolume(v) { vol = v; if (master) master.gain.value = 0.55 * v; },
  get muted() { return muted; },
  play(name, opts) {
    if (muted || document.hidden) return;
    const c = ensure();
    if (!c) return;
    if (c.state !== 'running') { quiet(c.resume()); if (Date.now() - tapAt > 1000) return; }   // still waking up: only a fresh tap may queue a sound
    try { SOUNDS[name]?.(opts); } catch { /* never let audio break the game */ }
  },
};
