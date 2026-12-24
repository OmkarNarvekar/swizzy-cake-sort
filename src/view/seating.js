// Where slices sit on a plate. A plate has six seats in a circle (0..5) and slices keep theirs:
// only the flavour being moved ever changes seat. Pure maths, usable by any renderer.
const N = 6;
const wrap = (n) => ((n % N) + N) % N;
const apart = (a, b) => { const d = wrap(a - b); return Math.min(d, N - d); };

/** Seats in the order you meet them going round, starting after a gap, so neighbours stay neighbours. */
export function inARow(seats) {
  const has = new Set(seats);
  const sorted = [...seats].sort((a, b) => a - b);
  const start = sorted.findIndex((s) => !has.has(wrap(s - 1)));
  return start < 1 ? sorted : [...sorted.slice(start), ...sorted.slice(0, start)];
}

/**
 * Seat `count` arriving slices next to the ones they match.
 * @param others  seats of every other flavour: these never move
 * @param mates   seats of matching slices already on the plate
 * @param count   how many are arriving
 * @param toward  the seat (may be a fraction) that faces where they come from
 * @returns {{ arrive: number[], mates: number[] }} new seats; mates[i] is where mates[i] ends up, usually where it was
 */
export function seat(others, mates, count, toward) {
  const blocked = new Set(others), size = mates.length + count;
  let best = null;
  for (let s = 0; s < N; s++) {
    const row = Array.from({ length: size }, (_, i) => wrap(s + i));
    if (row.some((x) => blocked.has(x))) continue;
    const movers = mates.filter((m) => !row.includes(m)).length;
    const open = row.filter((x) => !mates.includes(x));
    const far = open.reduce((n, x) => n + apart(x, toward), 0) / open.length;
    if (!best || movers < best.movers || (movers === best.movers && far < best.far - 1e-9)) best = { movers, far, row, open };
  }
  const nearest = (list, p) => [...list].sort((a, b) => apart(a, p) - apart(b, p) || a - b);
  if (!best) {
    // the others leave no room for one group: nobody moves, arrivals take the closest free seats
    const free = Array.from({ length: N }, (_, i) => i).filter((x) => !blocked.has(x) && !mates.includes(x));
    return { arrive: inARow(nearest(free, toward).slice(0, count)), mates: [...mates] };
  }
  const arrive = nearest(best.open, toward).slice(0, count);
  const spare = best.open.filter((x) => !arrive.includes(x));
  return { arrive: inARow(arrive), mates: mates.map((m) => (best.row.includes(m) ? m : spare.shift())) };
}
