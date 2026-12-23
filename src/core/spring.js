// Springy turntable: a yaw that chases its rest angle, overshoots a little and wiggles to a stop.
// Being velocity-based, new pushes blend into a spin already under way, so chains build momentum.
// Renderer-agnostic, like tween.js: call step(dt) once a frame.
const TURN = Math.PI * 2;
const STEP = 1 / 120;

export function createSpin({ stiffness, damping }) {
  const s = { yaw: 0, vel: 0, rest: 0 };
  let left = 0;
  return {
    get yaw() { return s.yaw; },
    get resting() { return s.vel === 0 && s.yaw === s.rest; },
    /** Which way it is turning (1 / -1), or 0 when nearly still. */
    get dir() { return Math.abs(s.vel) > 1 ? Math.sign(s.vel) : 0; },
    /** Add a full turn. A spin that still has most of a turn to go is left to finish it. */
    turn(dir) {
      const way = this.dir || dir;
      if (Math.abs(s.rest - s.yaw) < Math.PI) s.rest += way * TURN;
    },
    /** A little push (radians per second) that doesn't move the resting place. */
    nudge(vel) { s.vel += vel; },
    step(dt) {
      for (left += dt; left >= STEP; left -= STEP) {
        s.vel += (stiffness * (s.rest - s.yaw) - damping * s.vel) * STEP;
        s.yaw += s.vel * STEP;
      }
      // whole turns look the same, so settle back on 0
      if (Math.abs(s.vel) < 0.02 && Math.abs(s.rest - s.yaw) < 0.002) { s.yaw = s.rest = 0; s.vel = 0; left = 0; }
      return s.yaw;
    },
  };
}
