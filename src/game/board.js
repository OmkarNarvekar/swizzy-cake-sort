// Pure board model. No DOM, no rendering, no timing.
let nextId = 1;
export const newId = () => nextId++;

/** Plate = { id, slices: [{ id, f: flavourId|null, tag: null|'letter'|'wild'|'gold', li?: letterIndex }] } */
export function makePlate(slices, special = null) {
  const p = { id: newId(), slices: slices.map((s) => ({ id: newId(), f: s.f ?? null, tag: s.tag ?? null, li: s.li })) };
  if (special) p.special = special;   // 'gift' | 'cherry'
  return p;
}

export const countOf = (p, f) => (p ? p.slices.reduce((n, s) => n + (s.f === f ? 1 : 0), 0) : 0);
export const flavoursOf = (p) => [...new Set(p.slices.map((s) => s.f).filter(Boolean))];
export const isComplete = (p, size) => p.slices.length === size && p.slices.every((s) => s.f && s.f === p.slices[0].f);

/** Keep same flavours next to each other (bigger groups first) so wedges read as cake chunks. */
export function sortSlices(p) {
  const counts = {};
  p.slices.forEach((s, i) => { const k = s.f ?? '~'; counts[k] = counts[k] || { n: 0, first: i }; counts[k].n++; });
  p.slices.sort((a, b) => {
    const ka = a.f ?? '~', kb = b.f ?? '~';
    if (ka === kb) return 0;
    return counts[kb].n - counts[ka].n || counts[ka].first - counts[kb].first;
  });
  return p.slices.map((s) => s.id);
}

export function createBoard(cols, rows) {
  const cells = new Array(cols * rows).fill(null);
  // Twists that sit on a cell instead of a plate: { id, kind: 'kitten'|'crate', hp }
  const tiles = new Array(cols * rows).fill(null);
  const inside = (c, r) => c >= 0 && r >= 0 && c < cols && r < rows;
  return {
    cols, rows, cells, tiles, inside,
    tile: (c, r) => (inside(c, r) ? tiles[r * cols + c] : null),
    setTile: (c, r, t) => { tiles[r * cols + c] = t; },
    free: (c, r) => inside(c, r) && !cells[r * cols + c] && !tiles[r * cols + c],
    get: (c, r) => (inside(c, r) ? cells[r * cols + c] : null),
    set: (c, r, p) => { cells[r * cols + c] = p; },
    neighbours: (c, r) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dc, dr]) => [c + dc, r + dr]).filter(([x, y]) => inside(x, y)),
    emptyCount: () => cells.filter((p, i) => !p && !tiles[i]).length,
    fill: () => cells.filter((p, i) => p || tiles[i]).length / cells.length,
    forEach(fn) { for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) fn(cells[r * cols + c], c, r); },
    find(plateId) { for (let i = 0; i < cells.length; i++) if (cells[i]?.id === plateId) return [i % cols, Math.floor(i / cols)]; return null; },
  };
}
