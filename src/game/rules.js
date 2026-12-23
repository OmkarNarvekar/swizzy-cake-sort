// Merge resolution ("osmosis"): matching slices flow between neighbouring plates.
// Returns an ordered list of beats for any renderer to animate.
import { countOf, flavoursOf, isComplete, sortSlices } from './board.js';

const MAX_STEPS = 200;
const key = ([c, r]) => c + ',' + r;

/**
 * Turn one gathering of a flavour into transfers between touching plates. Everything flows through the
 * hub (the plate the others all touch), so slices follow the chain instead of flying over it: the outer
 * plates pass theirs to the hub, then the hub sends the lot on to the target.
 * Only the telling changes. The rules have already decided which slices end up where.
 * @param plates  Map cell key -> { at, id, slices } as they were before the moves
 * @param moves   [{ from: key, ids }] in the order the rules made them
 * @param final   (key) -> slice ids in their final order
 */
function tell(plates, moves, hub, target, f, size, final) {
  const beats = [], lastOrder = new Map();
  const at = (k) => [...plates.get(k).at];
  const send = (from, to, ids, extra) => {
    const a = plates.get(from), b = plates.get(to);
    b.slices.push(...a.slices.filter((s) => ids.includes(s.id)));
    a.slices = a.slices.filter((s) => !ids.includes(s.id));
    const beat = { type: 'transfer', from: at(from), to: at(to), f, sliceIds: ids, fromOrder: sortSlices(a), toOrder: sortSlices(b), ...extra };
    beats.push(beat);
    lastOrder.set(from, [beat, 'fromOrder']); lastOrder.set(to, [beat, 'toOrder']);
  };
  const clearIfEmpty = (k) => { if (!plates.get(k).slices.length) beats.push({ type: 'clear', at: at(k), plateId: plates.get(k).id }); };

  const own = moves.find((m) => m.from === hub);
  let waiting = own ? [...own.ids] : [];   // slices on the hub that are heading for the target
  const flush = () => { if (waiting.length) send(hub, target, waiting); waiting = []; };
  for (const m of moves) {
    if (m.from === hub) continue;
    if (target === hub) { send(m.from, hub, m.ids); clearIfEmpty(m.from); continue; }
    const fits = () => {
      const h = plates.get(hub).slices, n = h.length + m.ids.length;
      return n < size || (n === size && h.some((s) => s.f !== f));   // never look like a finished cake on the way through
    };
    if (!fits()) flush();
    if (fits()) { send(m.from, hub, m.ids); waiting.push(...m.ids); }
    else send(m.from, target, m.ids, { over: at(hub) });             // no room to stop: bounce off the top
    clearIfEmpty(m.from);
  }
  flush();
  if (own) clearIfEmpty(hub);
  for (const [k, [beat, field]] of lastOrder) beat[field] = final(k);
  return beats;
}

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
      const before = new Map(group.map((g) => { const p = board.get(...g); return [key(g), { at: g, id: p.id, slices: [...p.slices] }]; }));
      const live = new Map(group.map((g) => [key(g), board.get(...g)]));
      const moves = [];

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
        sortSlices(sp); sortSlices(tp);
        moves.push({ from: key(src.g), ids: moving.map((s) => s.id) });

        if (sp.slices.length === 0) board.set(...src.g, null);
        else push(src.g);
      }

      if (!moves.length) continue;
      beats.push(...tell(before, moves, key(cell), key(target.g), f, size, (k) => live.get(k).slices.map((s) => s.id)));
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
