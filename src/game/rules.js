// Merge resolution ("osmosis"): matching slices flow between neighbouring plates.
// Returns an ordered list of beats for any renderer to animate.
import { countOf, flavoursOf, isComplete, sortSlices } from './board.js';

const MAX_STEPS = 200;
const key = ([c, r]) => c + ',' + r;

/**
 * @param board  board from createBoard
 * @param start  cells to start resolving from, e.g. [[c,r]]
 * @param size   plate capacity (6)
 * @returns {{ beats: object[], steps: number }}
 */
export function resolve(board0, start, size) {
  // boxed (gift-wrapped) plates sit out of merging until they are unwrapped
  const board = { ...board0, get: (c, r) => { const p = board0.get(c, r); return p && !p.boxed ? p : null; } };
  const beats = [];
  const queue = start.map((c) => [...c]);
  let steps = 0;

  const push = (cell) => { if (board.get(...cell) && !queue.some((q) => key(q) === key(cell))) queue.push([...cell]); };

  while (queue.length && steps < MAX_STEPS) {
    steps++;
    const cell = queue.shift();
    const plate = board.get(...cell);
    if (!plate) continue;

    for (const f of flavoursOf(plate)) {
      const here = board.get(...cell);
      if (!here || countOf(here, f) === 0) continue;
      const group = [cell, ...board.neighbours(...cell).filter((n) => countOf(board.get(...n), f) > 0)];
      if (group.length < 2) continue;

      // Rank candidate targets: most of this flavour, then purest, then the cell itself.
      const ranked = group
        .map((g, i) => {
          const p = board.get(...g);
          return { g, i, n: countOf(p, f), other: p.slices.length - countOf(p, f), room: size - p.slices.length };
        })
        .sort((a, b) => b.n - a.n || a.other - b.other || a.i - b.i);

      const target = ranked.find((t) => t.room > 0);
      if (!target) continue;
      const tp = board.get(...target.g);
      let movedAny = false;

      for (const src of ranked) {
        if (src === target) continue;
        const sp = board.get(...src.g);
        if (!sp) continue;
        // Slices only flow toward a pile at least as big as the one they leave,
        // otherwise two plates can trade the same slices back and forth forever.
        if (countOf(sp, f) > countOf(tp, f)) continue;
        const room = size - tp.slices.length;
        if (room <= 0) break;
        const moving = sp.slices.filter((s) => s.f === f).slice(0, room);
        if (!moving.length) continue;
        sp.slices = sp.slices.filter((s) => !moving.includes(s));
        tp.slices.push(...moving);
        const fromOrder = sortSlices(sp);
        const toOrder = sortSlices(tp);
        beats.push({ type: 'transfer', from: [...src.g], to: [...target.g], f, sliceIds: moving.map((s) => s.id), fromOrder, toOrder });
        movedAny = true;

        if (sp.slices.length === 0) {
          board.set(...src.g, null);
          beats.push({ type: 'clear', at: [...src.g], plateId: sp.id });
        } else push(src.g);
      }

      if (!movedAny) continue;
      if (isComplete(tp, size)) {
        board.set(...target.g, null);
        beats.push({ type: 'complete', at: [...target.g], plateId: tp.id, f, tags: tp.slices.filter((s) => s.tag).map((s) => ({ tag: s.tag, li: s.li })) });
      } else {
        push(target.g);
      }
      if (!board.get(...cell)) break;
    }
  }
  return { beats, steps };
}
