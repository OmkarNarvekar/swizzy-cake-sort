// Minimal tween engine driven by the main loop (updateTweens(dt)).
// Renderer-agnostic: used by the 3D view, and usable by a future 2D/comic view.
const active = new Set();

export const ease = {
  linear: (t) => t,
  outQuad: (t) => 1 - (1 - t) * (1 - t),
  inQuad: (t) => t * t,
  inOutSine: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
  outCubic: (t) => 1 - Math.pow(1 - t, 3),
  outBack: (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
  outElastic: (t) => (t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1),
  outBounce: (t) => {
    const n1 = 7.5625, d1 = 2.75;
    if (t < 1 / d1) return n1 * t * t;
    if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75;
    if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375;
    return n1 * (t -= 2.625 / d1) * t + 0.984375;
  },
};

/** Generic tween: calls onUpdate(easedT, rawT) for dur seconds. Resolves when done. */
export function tween({ dur = 0.3, delay = 0, ease: e = ease.outQuad, onUpdate, onDone } = {}) {
  return new Promise((resolve) => {
    active.add({ t: -delay, dur: Math.max(dur, 0.0001), e, onUpdate, onDone, resolve });
  });
}

/** Tween numeric props of obj to target values. */
export function to(obj, props, dur = 0.3, e = ease.outQuad, delay = 0) {
  let from = null;
  return tween({
    dur, delay, ease: e,
    onUpdate: (k) => {
      if (!from) { from = {}; for (const key in props) from[key] = obj[key]; }
      for (const key in props) obj[key] = from[key] + (props[key] - from[key]) * k;
    },
  });
}

/**
 * Slow motion: the game clock drops to `scale` for `secs` real seconds, then eases back to normal.
 * The main loop runs its frame time through gameDt(); anything the player holds should use real time.
 */
let slow = null;
export function slowMo(scale, secs) { slow = { scale, secs, t: 0 }; }
export function gameDt(dt) {
  if (!slow) return dt;
  slow.t += dt;
  const k = slow.t / slow.secs;
  if (k >= 1) { slow = null; return dt; }
  return dt * (k < 0.6 ? slow.scale : slow.scale + (1 - slow.scale) * ((k - 0.6) / 0.4));
}

export const wait = (sec) => tween({ dur: sec });

export function updateTweens(dt) {
  for (const tw of active) {
    tw.t += dt;
    if (tw.t < 0) continue;
    const raw = Math.min(tw.t / tw.dur, 1);
    tw.onUpdate?.(tw.e(raw), raw);
    if (raw >= 1) { active.delete(tw); tw.onDone?.(); tw.resolve(); }
  }
}
