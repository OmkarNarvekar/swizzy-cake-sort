// Turntable for a plate. It can glide to an exact angle and hold there (aim),
// or whirl round and wiggle to a stop on a spring (turn).
// Renderer-agnostic, like tween.js: call step(dt) once a frame.
const TURN = Math.PI * 2;
const SLOT = TURN / 6;
const MIN_AIM = SLOT;   // an aim always turns at least this far, so it reads as a spin
const STEP = 1 / 120;
const wrap = (a) => ((a % TURN) + TURN) % TURN;

export function createSpin({ stiffness, damping }) {
  let yaw = 0, vel = 0, rest = 0, left = 0;
  let glide = null;   // { from, dist, v0, t, dur } while aiming
  return {
    get yaw() { return yaw; },
    get resting() { return !glide && vel === 0 && yaw === rest; },
    /** Which way it is turning (1 / -1), or 0 when nearly still. */
    get dir() { return Math.abs(vel) > 1 ? Math.sign(vel) : 0; },

    /** Signed distance to turn so the plate faces `angle`: the shorter way round, or onwards if already spinning. */
    distanceTo(angle) {
      const ccw = wrap(angle - yaw), cw = TURN - ccw;
      const far = (d) => (d < MIN_AIM ? d + TURN : d);
      if (this.dir) return this.dir > 0 ? far(ccw) : -far(cw);
      return far(ccw) <= far(cw) ? far(ccw) : -far(cw);
    },
    /** Turn by `dist` in `dur` seconds, starting from the current speed, then hold still. */
    aim(dist, dur) { glide = { from: yaw, dist, v0: vel, t: 0, dur }; },
    /** One full springy turn, resting with the slices in their usual six directions. */
    turn(dir) { glide = null; left = 0; rest = Math.round((yaw + dir * TURN) / SLOT) * SLOT; },

    step(dt) {
      if (glide) {
        const g = glide;
        g.t = Math.min(g.t + dt, g.dur);
        const k = g.t / g.dur;
        // Hermite curve: leaves at the speed it had, arrives at a standstill
        yaw = g.from + g.dist * k * k * (3 - 2 * k) + g.v0 * g.dur * k * (1 - k) * (1 - k);
        vel = (g.dist * 6 * k * (1 - k)) / g.dur + g.v0 * (1 - k) * (1 - 3 * k);
        if (k === 1) { glide = null; vel = 0; rest = yaw; left = 0; }
        return yaw;
      }
      for (left += dt; left >= STEP; left -= STEP) {
        vel += (stiffness * (rest - yaw) - damping * vel) * STEP;
        yaw += vel * STEP;
      }
      if (Math.abs(vel) < 0.02 && Math.abs(rest - yaw) < 0.002) { yaw = rest = wrap(rest); vel = 0; left = 0; }
      return yaw;
    },
  };
}
