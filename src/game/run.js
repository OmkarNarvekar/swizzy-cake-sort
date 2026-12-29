// One play session (endless or daily). Owns rules, scoring, letters, coins and boosters.
// Pure: returns beats; the caller persists `save` via onSave().
import { CONFIG } from '../content/config.js';
import { FLAVOURS, FLAVOUR, seasonOf } from '../content/flavours.js';
import { claimHappy, addLove, MOOD } from './moods.js';
import { createRng, todayKey } from '../core/rng.js';
import { createBoard, makePlate, sortSlices, newId } from './board.js';
import { resolve } from './rules.js';
import { createSpawner } from './spawner.js';
import { createLetters, WORD } from './letters.js';

export const MODES = {
  endless: { id: 'endless', label: 'Endless' },
  daily: { id: 'daily', label: 'Daily Cake' },
};

const RUN_V = 1;   // bump when the shape of a saved board changes; older ones are then dropped
const slotOf = (easy) => (easy ? 'easyRun' : 'normalRun');   // each mode keeps its own board

/** The board she left in the current mode, or null. Pass it to createRun as `resume`. */
export function savedRun(save) {
  const raw = save[slotOf(!!save.settings?.easy)];
  if (!raw) return null;
  try {
    const d = JSON.parse(raw);
    const slices = (p) => (Array.isArray(p) ? { slices: p } : p);   // the first saved boards had bare slices for plates
    d.cells = d.cells.map(slices); d.tray = d.tray.map(slices); d.tiles ||= [];
    const ok = (p) => p === null || ((p.slices.length > 0 || p.special === 'cherry') && p.slices.length <= CONFIG.plateSize && p.slices.every((s) => FLAVOUR[s.f] || s.tag === 'wild'));
    return d.v === RUN_V && d.cells.length === CONFIG.board.cols * CONFIG.board.rows && d.tray.length === CONFIG.trayCount
      && d.lit.length === WORD.length && [...d.cells, ...d.tray].every(ok) ? d : null;
  } catch { return null; }
}

/** resume: a board from savedRun() to carry on with, instead of starting afresh. */
export function createRun({ save, seed, mode = 'endless', resume = null, onSave = () => {} }) {
  const rng = createRng(seed);
  const easy = !!save.settings?.easy;   // fixed for the whole run
  const spawner = createSpawner(rng, { easy });
  const board = createBoard(CONFIG.board.cols, CONFIG.board.rows);
  const letters = createLetters();
  const st = { easy, rescued: false, coinBoost: 0, mode, score: 0, coinsEarned: 0, cakes: 0, combo: 0, bestCombo: 0, mult: 1, spelled: 0, fever: 0, heat: 0, revived: false, over: false, placements: 0 };
  let tray = [];
  let cold = 0;          // placements in a row without a cake (heat only drives sounds and effects, never points)
  let passedBest = false;
  let pendingWild = 0;   // sundae slices owed from thawed frosted cells
  let woke = [];         // cells whose plate changed outside a merge (unwrapped, reloaded, delivered): resolve them next
  const layers = new Map(), rushes = new Map();   // plateId -> extra layers / moves left
  let locked = false;    // the padlocks have dropped
  let clock = Date.now();
  const seen = (save.seenTwists ||= {});

  // Oreo & Pixie always spawn; the others rotate through a sliding window so new cakes keep appearing.
  const EGGS = FLAVOURS.filter((f) => f.egg), OTHERS = FLAVOURS.filter((f) => !f.egg && !f.rare && !f.season && !(easy && f.yellow));
  const RARE = FLAVOURS.filter((f) => f.rare);
  const season = seasonOf();
  const SEASONAL = FLAVOURS.filter((f) => f.season && f.season === season);
  let rareDue = null;   // { f, left }: slices of a rare visitor still to hand out
  const rotations = () => Math.floor(st.cakes / CONFIG.flavourEvery);
  const activeFlavours = () => {
    const k = CONFIG.startFlavours - EGGS.length + rotations();
    const win = Math.min(k, (easy ? CONFIG.easy.maxActive : CONFIG.maxActive) - EGGS.length);
    const out = [];
    for (let i = k - win; i < k; i++) out.push(OTHERS[i % OTHERS.length].id);
    // Seasonal cakes take over the oldest rotating slots, so the mix doesn't get harder.
    return [...EGGS.map((f) => f.id), ...SEASONAL.map((f) => f.id), ...out.slice(SEASONAL.length)];
  };

  function letterSlices() {
    const out = [];
    const scan = (p) => p?.slices.forEach((s) => s.tag === 'letter' && out.push(s.li));
    board.cells.forEach(scan); tray.forEach(scan);
    return out;
  }
  function spawnCtx() {
    const alive = letterSlices();
    return { flavours: activeFlavours(), cakes: st.cakes, unlit: letters.unlit().filter((i) => !alive.includes(i)), outstanding: alive.length };
  }
  const clone = (p) => (p ? JSON.parse(JSON.stringify(p)) : null);

  /** For the view, when a board comes back: plates with their second layer and rush timer, and the blockers. */
  const dressed = (p) => p && { ...clone(p), ...(layers.get(p.id) ? { special: 'double' } : {}), rush: rushes.get(p.id) };
  const tilesNow = () => board.tiles.flatMap((t, i) => (t ? [{ ...t, at: [i % board.cols, Math.floor(i / board.cols)] }] : []));

  function addCoins(n) { if (!n) return; save.coins += n; st.coinsEarned += n; }
  function stamp(id) { const first = !save.book[id]; save.book[id] = (save.book[id] || 0) + 1; return first; }

  const bestKey = easy ? 'bestEasy' : 'best';
  /** The score to beat: today's for the daily cake, otherwise this mode's best. */
  const bestSoFar = () => (mode === 'daily' ? (save.daily.date === todayKey() ? save.daily.best : 0) : keeps ? toBeat : save[bestKey]);

  // A game is kept after every move, so she can leave and pick it up again. It may last for days, so its
  // records are booked as it goes; `booked` is what is already in them, and `toBeat` her best from before it began.
  const keeps = mode === 'endless';
  const toBeat = resume ? resume.toBeat : save[bestKey];
  const booked = resume ? resume.booked : { cakes: 0, spelled: 0, coins: 0 };
  if (resume) {
    // Saved plates are just their slices: ids start over with every page load, so they get new ones.
    Object.assign(st, resume.st);
    const swap = easy ? replaceYellow([...resume.cells, ...resume.tray].flatMap((p) => p?.slices || [])) : {};
    const plate = (p) => {
      if (!p) return null;
      const q = makePlate(p.slices.map((s) => ({ ...s, f: swap[s.f] || s.f })), p.special);
      if (p.boxed) q.boxed = true;
      if (p.layers) layers.set(q.id, p.layers);
      if (p.rush) rushes.set(q.id, p.rush);
      return q;
    };
    resume.cells.forEach((p, i) => { board.cells[i] = plate(p); });
    tray = resume.tray.map(plate);
    resume.lit.forEach((on, i) => { if (on) letters.light(i); });
    resume.tiles.forEach((t, i) => { if (t) board.tiles[i] = { ...t, id: newId() }; });
    cold = resume.cold; passedBest = resume.passedBest;
    locked = !!resume.locked; pendingWild = resume.pendingWild || 0; rareDue = resume.rareDue || null;
  }
  /** Boards saved before easy mode lost its yellow cakes: each one turns into a cake that isn't on the board, so the puzzle stays the same. */
  function replaceYellow(slices) {
    const used = new Set(slices.map((s) => s.f)), swap = {};
    const spare = [...new Set([...activeFlavours(), ...OTHERS.map((f) => f.id)])].filter((f) => !used.has(f));
    for (const f of used) if (FLAVOUR[f].yellow) swap[f] = spare.shift();
    return swap;
  }
  function keep() {
    // undefined fields drop out of the text, so plain plates stay short
    const plate = (p) => p && { slices: p.slices.map(({ f, tag, li }) => ({ f, tag, li })), special: p.special, boxed: p.boxed, layers: layers.get(p.id), rush: rushes.get(p.id) };
    // Kept as text, so two tabs' boards are never merged into one.
    save[slotOf(easy)] = JSON.stringify({ v: RUN_V, st, cells: board.cells.map(plate), tray: tray.map(plate), tiles: board.tiles, locked, pendingWild, rareDue, lit: letters.lit, cold, passedBest, toBeat, booked });
  }
  /** Add what is new since last time to her stats and today's records. */
  function book() {
    const day = todayKey();
    const h = (save.history[day] ||= { best: 0, daily: 0, runs: 0, cakes: 0, combo: 0, swizzys: 0, coins: 0 });
    const coins = st.coinsEarned - booked.coins;
    h.cakes += st.cakes - booked.cakes; h.swizzys += st.spelled - booked.spelled; h.coins += coins;
    h.combo = Math.max(h.combo, st.bestCombo);
    if (mode === 'daily') h.daily = Math.max(h.daily, st.score);
    else { h[bestKey] = Math.max(h[bestKey] || 0, st.score); save[bestKey] = Math.max(save[bestKey], st.score); }
    save.stats.bestCombo = Math.max(save.stats.bestCombo, st.bestCombo);
    save.stats.coinsEarned += coins;
    save.stats.playMs += Date.now() - clock; clock = Date.now();
    booked.cakes = st.cakes; booked.spelled = st.spelled; booked.coins = st.coinsEarned;
    return h;
  }
  /** Plates that need just one more slice. */
  function nearlyDone() {
    const out = [];
    board.forEach((p, c, r) => { if (p && !p.boxed && p.slices.length === CONFIG.plateSize - 1 && p.slices.every((s) => s.f && s.f === p.slices[0].f)) out.push([c, r]); });
    return out;
  }

  function snapshot() {
    return {
      type: 'state', score: st.score, mult: st.mult, fever: st.fever, combo: st.combo, lit: letters.lit,
      fill: board.fill(), coins: save.coins, boosters: { ...save.boosters }, cakes: st.cakes,
      near: nearlyDone(), best: bestSoFar(),
    };
  }

  function refill() {
    tray = spawner.tray(spawnCtx());
    // Rare visitor: now and then a plate of a rare cake drops in, and the next trays bring the rest of it.
    if (rareDue) {
      const p = tray.find((q) => !q.special && q.slices.length < CONFIG.plateSize && !q.slices.some((s) => s.tag));
      if (p) { p.slices.push({ id: newId(), f: rareDue.f, tag: null }); if (--rareDue.left <= 0) rareDue = null; }
    } else if (!easy && st.cakes >= CONFIG.rare.from && rng() < CONFIG.rare.chance) {
      const f = rng.pick(RARE).id;
      tray[rng.int(tray.length)] = spawner.fresh([f], CONFIG.rare.start);
      rareDue = { f, left: CONFIG.plateSize - CONFIG.rare.start };
    }
    for (const p of tray) {
      if (!pendingWild) break;
      if (p.special === 'cherry' || p.slices.some((s) => s.tag)) continue;
      const s = p.slices[0]; s.f = null; s.tag = 'wild'; pendingWild--;
    }
    tray.forEach(sortSlices);
    return { type: 'tray', plates: tray.map(clone) };
  }

  /** First time a twist shows up (ever), the HUD explains it. */
  function introduce(kind, out) { out.push({ type: 'twist', kind, first: !seen[kind] }); seen[kind] = true; }

  /** A cake baked next to napping kittens / crates wakes them up / cracks them. */
  function hitTiles(at, out) {
    for (const [c, r] of board.neighbours(...at)) {
      const p = board.get(c, r);
      if (p?.boxed) { out.push(unwrap(p, c, r)); woke.push([c, r]); continue; }
      const t = board.tile(c, r);
      if (!t || t.kind === 'lock') continue;
      t.hp = t.kind === 'nap' ? 0 : t.hp - 1;
      if (t.hp > 0) { out.push({ type: 'tileHit', at: [c, r], id: t.id, kind: t.kind, hp: t.hp }); continue; }
      out.push(removeTile(c, r, true));
    }
  }
  function removeTile(c, r, earned) {
    const t = board.tile(c, r);
    board.setTile(c, r, null);
    const T = CONFIG.twists[t.kind];
    const coins = earned ? T.coins : 0;
    addCoins(coins);
    if (t.kind === 'frost' && earned) pendingWild++;
    return { type: 'tileGone', at: [c, r], id: t.id, kind: t.kind, who: t.who, coins, wild: t.kind === 'frost' && earned };
  }
  /** Maybe drop a napping kitten or an ice cream crate onto an empty cell. */
  function maybeSpawnTile(out) {
    const all = []; board.forEach((p, c, r) => { if (board.free(c, r)) all.push([c, r]); });
    for (const kind of ['frost', 'nap']) {
      const T = CONFIG.twists[kind];
      const have = board.tiles.filter((t) => t?.kind === kind).length;
      if (st.cakes < T.from || have >= T.max || all.length < T.minFree || rng() >= T.chance) continue;
      // prefer cells next to plates so they can be freed by play
      const near = all.filter(([c, r]) => board.neighbours(c, r).some((n) => board.get(...n)));
      const pool = near.length ? near : all;
      const [c, r] = pool[rng.int(pool.length)];
      const t = { id: newId(), kind, hp: T.hp, who: kind === 'nap' ? (rng() < 0.5 ? 'oreo' : 'pixie') : undefined };
      board.setTile(c, r, t);
      all.splice(all.findIndex(([x, y]) => x === c && y === r), 1);
      introduce(kind, out);
      out.push({ type: 'tile', at: [c, r], id: t.id, kind, hp: t.hp, who: t.who });
      return;
    }
  }
  /** Swan delivery: a pair of swans drops a rush-order plate that matches what's on the board. */
  function maybeRush(out) {
    const T = CONFIG.twists.rush;
    if (st.cakes < T.from || rushes.size || rng() >= T.chance) return;
    const all = []; board.forEach((p, c, r) => { if (board.free(c, r)) all.push([c, r]); });
    if (all.length < T.minFree) return;
    const tally = {}; board.forEach((p) => p?.slices.forEach((s) => { if (s.f) tally[s.f] = (tally[s.f] || 0) + 1; }));
    const fs = Object.keys(tally).sort((a, b) => tally[b] - tally[a]);
    const f = fs[0] || rng.pick(activeFlavours());
    const [c, r] = all[rng.int(all.length)];
    const p = spawner.fresh([f], 3);
    board.set(c, r, p); rushes.set(p.id, T.moves);
    introduce('rush', out);
    out.push({ type: 'rush', at: [c, r], plate: clone(p), moves: T.moves });
    woke.push([c, r]);
  }
  /** Once the player is in the groove, padlocks drop onto free corner cells; letter cakes bring keys. */
  function maybeLock(out) {
    const T = CONFIG.twists.lock;
    if (locked || st.cakes < T.from) return;
    const spots = [[0, 0], [board.cols - 1, 0], [0, board.rows - 1], [board.cols - 1, board.rows - 1]].filter(([c, r]) => board.free(c, r)).slice(0, T.count);
    if (!spots.length) return;
    locked = true;
    introduce('lock', out);
    for (const [c, r] of spots) { const t = { id: newId(), kind: 'lock', hp: 1 }; board.setTile(c, r, t); out.push({ type: 'tile', at: [c, r], id: t.id, kind: 'lock', hp: 1 }); }
  }
  /** Resolve plates that changed on their own (unwrapped, second layer, delivered), until things settle. */
  function settle(out) {
    for (let guard = 0; woke.length && guard < 6; guard++) {
      const cells = woke.filter((x) => board.get(...x)); woke = [];
      if (cells.length) out.push(...score(resolve(board, cells, CONFIG.plateSize).beats));
    }
    woke = [];
  }

  /** Gift plate: unwraps into the flavours its new neighbours want. */
  function unwrap(plate, c, r) {
    delete plate.special; delete plate.boxed;
    const tally = {};
    board.neighbours(c, r).forEach((n) => board.get(...n)?.slices.forEach((s) => { if (s.f) tally[s.f] = (tally[s.f] || 0) + 1; }));
    const top = Object.keys(tally).sort((a, b) => tally[b] - tally[a]);
    const real = plate.slices.filter((s) => s.tag !== 'wild');
    if (top.length) {
      const main = Math.ceil(real.length * 0.67);
      real.forEach((s, i) => { s.f = i < main || top.length < 2 ? top[0] : top[1]; });
    }
    return { type: 'unwrap', at: [c, r], plateId: plate.id, slices: plate.slices.map((s) => ({ id: s.id, f: s.f, tag: s.tag, li: s.li })), order: sortSlices(plate) };
  }

  /** Cherry pop: every plate around it keeps only its main flavour; blocked cells around it are freed. */
  function cherryPop(plate, c, r, out) {
    board.set(c, r, null);
    const shed = [], touched = [], after = [];
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      const x = c + dc, y = r + dr;
      if ((!dc && !dr) || !board.inside(x, y)) continue;
      if (board.tile(x, y)) { after.push(removeTile(x, y, true)); continue; }
      const q = board.get(x, y); if (!q) continue;
      if (q.boxed) { after.push(unwrap(q, x, y)); touched.push([x, y]); continue; }
      const counts = {}; q.slices.forEach((s) => { const k = s.f || '~'; counts[k] = (counts[k] || 0) + 1; });
      const keep = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
      const gone = q.slices.filter((s) => (s.f || '~') !== keep && s.tag !== 'letter' && s.tag !== 'gold');
      if (!gone.length) continue;
      q.slices = q.slices.filter((s) => !gone.includes(s));
      shed.push({ at: [x, y], plateId: q.id, sliceIds: gone.map((s) => s.id), order: sortSlices(q) });
      touched.push([x, y]);
    }
    st.score += 50 * shed.length;
    out.push({ type: 'cherry', at: [c, r], plateId: plate.id, shed, points: 50 * shed.length }, ...after);
    return touched;
  }

  /** Turn raw rule beats into scored beats, adding letter / fever / egg beats after each cake. */
  function score(ruleBeats) {
    const out = [];
    for (const b of ruleBeats) {
      out.push(b);
      if (b.type !== 'complete') continue;
      const before = rotations();
      st.cakes++; st.combo++; st.bestCombo = Math.max(st.bestCombo, st.combo);
      save.stats.cakes++;
      const feverOn = st.fever > 0;
      b.combo = st.combo;
      b.heat = ++st.heat;
      b.points = CONFIG.cakeScore * st.combo * st.mult * (feverOn ? CONFIG.feverMult : 1);
      let coins = CONFIG.coins.cake + CONFIG.coins.comboStep * (st.combo - 1);
      if (b.tags.some((t) => t.tag === 'gold')) { coins += CONFIG.coins.gold; b.gold = true; b.firstGold = stamp('gold'); save.stats.golds++; }
      if (feverOn) coins *= 2;
      if (st.coinBoost > 0) { coins *= 2; st.coinBoost--; }
      const fl0 = FLAVOURS.find((f) => f.id === b.f);
      if (fl0?.rare) { coins += CONFIG.rare.coins; b.rare = true; b.firstRare = stamp('rare'); st.score += CONFIG.rare.points; }
      if (fl0?.season === 'birthday') { coins += CONFIG.rare.bday; b.bday = true; stamp('bday'); }
      b.coins = coins;
      st.score += b.points;
      addCoins(coins);
      b.firstBake = stamp(b.f);
      const hits = []; hitTiles(b.at, hits);
      if (rushes.has(b.plateId)) {
        rushes.delete(b.plateId);
        const bonus = CONFIG.twists.rush.coins; addCoins(bonus); st.score += 300;
        hits.push({ type: 'rushWin', at: b.at, coins: bonus, points: 300 });
      }
      if (layers.get(b.plateId) > 0) {
        layers.delete(b.plateId);
        const fl = activeFlavours();
        const np = spawner.fresh([rng.pick(fl), rng.pick(fl)], 2 + rng.int(2));
        sortSlices(np);
        board.set(...b.at, np);
        addCoins(CONFIG.twists.double.coins);
        hits.push({ type: 'reload', at: b.at, plate: clone(np), coins: CONFIG.twists.double.coins });
        woke.push([...b.at]);
      }
      if (st.combo >= 5) stamp('combo5');

      const flav = FLAVOURS.find((f) => f.id === b.f);
      if (flav?.egg) {
        addLove(save, flav.egg, MOOD.bake);
        const egg = { type: 'egg', who: flav.egg, at: b.at, first: stamp('egg:' + flav.egg) };
        if (flav.egg === 'oreo' && rng() < CONFIG.oreoHatChance) { egg.hat = true; stamp('egg:hat'); }
        out.push(egg);
      }

      for (const t of b.tags) {
        if (t.tag !== 'letter') continue;
        const res = letters.light(t.li);
        if (!res.ok) { addCoins(CONFIG.coins.dupLetter); out.push({ type: 'letter', li: t.li, at: b.at, dup: true }); continue; }
        out.push({ type: 'letter', li: t.li, at: b.at, letter: WORD[t.li], last: res.spelled });
        const lock = board.tiles.findIndex((x) => x?.kind === 'lock');
        if (lock >= 0) out.push({ ...removeTile(lock % board.cols, Math.floor(lock / board.cols), true), key: true });
        if (res.spelled) {
          st.spelled++; st.mult++; st.fever = CONFIG.feverPlacements;
          save.stats.swizzys++;
          if (save.stats.swizzys % CONFIG.loveEvery === 0) { stamp('love'); out.push({ type: 'love', n: save.stats.swizzys }); }
          stamp('swizzy'); if (st.spelled === 3) stamp('fever3');
          addCoins(CONFIG.coins.swizzy);
          letters.reset();
          out.push({ type: 'fever', on: true, mult: st.mult, coins: CONFIG.coins.swizzy });
        }
      }
      out.push(...hits);
      if (rotations() > before) { const fl = activeFlavours(); out.push({ type: 'newFlavour', f: fl[fl.length - 1] }); }
    }
    return out;
  }

  function adoptWild(plate, c, r) {
    const wilds = plate.slices.filter((s) => s.tag === 'wild' && !s.f);
    if (!wilds.length) return null;
    const tally = {};
    board.neighbours(c, r).forEach((n) => board.get(...n)?.slices.forEach((s) => { if (s.f) tally[s.f] = (tally[s.f] || 0) + 1; }));
    plate.slices.forEach((s) => { if (s.f) tally[s.f] = (tally[s.f] || 0) + 1.5; });
    let f = Object.keys(tally).sort((a, b) => tally[b] - tally[a])[0];
    if (!f) f = rng.pick(activeFlavours());
    wilds.forEach((s) => { s.f = f; });
    stamp('wild');
    return { type: 'wild', at: [c, r], plateId: plate.id, f, sliceIds: wilds.map((s) => s.id), order: sortSlices(plate) };
  }

  function afterMove(beats, countPlacement) {
    if (countPlacement) {
      st.placements++;
      for (const [id, n] of rushes) {
        const at = board.find(id);
        if (!at) { rushes.delete(id); continue; }
        if (n - 1 <= 0) { rushes.delete(id); beats.push({ type: 'rushEnd', at, plateId: id }); }
        else { rushes.set(id, n - 1); beats.push({ type: 'rushTick', at, plateId: id, moves: n - 1 }); }
      }
      if (!easy) {
        maybeLock(beats);
        maybeSpawnTile(beats);
        maybeRush(beats);
      }
      settle(beats);
    }
    const baked = beats.filter((b) => b.type === 'complete');
    if (baked.length) cold = 0;
    else if (countPlacement && ++cold >= CONFIG.juice.coolAfter) st.heat = 0;
    if (st.combo >= 2 && baked.length) baked[baked.length - 1].finale = true;
    if (!passedBest && bestSoFar() > 0 && st.score > bestSoFar()) { passedBest = true; beats.push({ type: 'newBest' }); }
    if (tray.every((p) => !p)) {
      const t = refill(); beats.push(t);
      for (const p of tray) if (p?.special) introduce(p.special, beats);
    }
    beats.push(snapshot());
    const ov = isOver();
    if (ov === 'rescue') { rescue(beats); beats.push(snapshot()); }
    else if (ov) { st.over = true; beats.push({ type: 'over' }); }
    if (keeps) { book(); keep(); }
    onSave();
    return beats;
  }

  function isOver() {
    if (board.emptyCount() !== 0 || !tray.some(Boolean)) return false;
    return !st.rescued ? 'rescue' : true;
  }

  /** Once per run, when the board jams, a cat swipes a couple of plates away for free. */
  function rescue(beats) {
    st.rescued = true;
    const who = rng() < 0.5 ? 'oreo' : 'pixie';
    stamp('rescue');
    const plates = [];
    board.forEach((p, c, r) => p && !p.boxed && plates.push({ c, r, k: new Set(p.slices.map((s) => s.f)).size * 10 + p.slices.length }));
    plates.sort((a, b) => b.k - a.k);
    beats.push({ type: 'rescue', who });
    for (const { c, r } of plates.slice(0, CONFIG.rescueClears)) {
      const p = board.get(c, r); board.set(c, r, null);
      beats.push({ type: 'smash', at: [c, r], plateId: p.id });
    }
  }

  const api = {
    state: st, board, letters, bestSoFar,
    get tray() { return tray; },
    start() {
      if (resume) {
        const out = [{ type: 'resume', cells: board.cells.map(dressed), tiles: tilesNow(), tray: tray.map(clone), score: st.score, fever: st.fever, lit: letters.lit }, snapshot()];
        if (st.over) out.push({ type: 'over' });
        return out;
      }
      const happy = claimHappy(save).map((b) => ({ type: 'happy', ...b }));
      for (const b of happy) if (b.coinBoost) st.coinBoost += b.coinBoost;
      const out = [refill(), ...happy];
      if (season === 'birthday') out.push({ type: 'season', id: 'birthday' });
      introduce('toss', out);
      out.push(snapshot());
      if (keeps) { keep(); onSave(); }
      return out;
    },

    /** Tap a sleepy kitten: three taps wakes her up. */
    tapTile(c, r) {
      const t = board.tile(c, r);
      if (st.over || !t || t.kind !== 'nap') return null;
      t.hp--;
      const beats = t.hp > 0 ? [{ type: 'tileHit', at: [c, r], id: t.id, kind: t.kind, hp: t.hp, tap: true }] : [removeTile(c, r, true)];
      return afterMove(beats, false);
    },

    /** @returns beats[] or null if the move is illegal */
    tryPlace(i, c, r) {
      if (st.over || !tray[i] || !board.free(c, r)) return null;
      const plate = tray[i]; tray[i] = null;
      board.set(c, r, plate);
      st.combo = 0;
      const wasFever = st.fever > 0;
      if (wasFever) st.fever--;
      const beats = [{ type: 'place', trayIndex: i, at: [c, r], plateId: plate.id }];
      let start = [[c, r]];
      if (plate.special === 'cherry') start = cherryPop(plate, c, r, beats);
      else if (plate.special === 'gift') { plate.boxed = true; start = []; }
      else {
        if (plate.special === 'double') { layers.set(plate.id, 1); delete plate.special; }
        const w = adoptWild(plate, c, r); if (w) beats.push(w);
      }
      beats.push(...score(resolve(board, start, CONFIG.plateSize).beats));
      settle(beats);
      if (wasFever && st.fever === 0 && !beats.some((b) => b.type === 'fever')) beats.push({ type: 'fever', on: false });
      return afterMove(beats, true);
    },

    /** Throw any plate into the river. src: a tray slot, or a board cell [c, r]. Free, and not counted as a move. */
    toss(src) {
      if (st.over) return null;
      const onBoard = Array.isArray(src);
      const plate = onBoard ? board.get(...src) : tray[src];
      if (!plate) return null;
      if (onBoard) board.set(...src, null); else tray[src] = null;
      layers.delete(plate.id); rushes.delete(plate.id);
      st.combo = 0;
      return afterMove([{ type: 'toss', src: onBoard ? [...src] : src, plateId: plate.id }], false);
    },

    buyBooster(kind) {
      const price = CONFIG.prices[kind];
      if (save.coins < price) return false;
      save.coins -= price; save.boosters[kind]++; onSave();
      return true;
    },

    /** hammer: {at:[c,r]} | shuffle: {} | swap: {a:[c,r], b:[c,r]} */
    useBooster(kind, args = {}) {
      if (st.over || !(save.boosters[kind] > 0)) return null;
      let beats = null;
      if (kind === 'hammer') {
        if (board.tile(...args.at)) beats = [removeTile(...args.at, false)];
        else {
        const p = board.get(...args.at); if (!p) return null;
        board.set(...args.at, null);
        beats = [{ type: 'smash', at: [...args.at], plateId: p.id }];
        }
      } else if (kind === 'shuffle') {
        const ctx = spawnCtx();
        // letters on the old tray go back into the pool
        tray.forEach((p) => p?.slices.forEach((s) => { if (s.tag === 'letter') { ctx.unlit.push(s.li); ctx.outstanding--; } }));
        tray = tray.map((p) => (p ? spawner.plate(ctx) : null));
        tray.forEach((p) => p && sortSlices(p));
        beats = [{ type: 'tray', plates: tray.map(clone), reroll: true }];
      } else if (kind === 'swan') {
        // Swan Lift: swans carry off every slice of the tapped plate's main flavour, board-wide
        const p = board.get(...args.at); if (!p || !p.slices.length) return null;
        const counts = {};
        p.slices.forEach((s) => { if (s.f) counts[s.f] = (counts[s.f] || 0) + 1; });
        const f = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
        if (!f) return null;
        const lifted = [], emptied = [];
        board.forEach((q, c, r) => {
          if (!q) return;
          const gone = q.slices.filter((s) => s.f === f);
          if (!gone.length) return;
          q.slices = q.slices.filter((s) => s.f !== f);
          lifted.push({ at: [c, r], plateId: q.id, sliceIds: gone.map((s) => s.id), order: q.slices.map((s) => s.id) });
          if (!q.slices.length) { board.set(c, r, null); emptied.push({ at: [c, r], plateId: q.id }); }
        });
        st.combo = 0;
        beats = [{ type: 'lift', f, lifted, emptied }];
      } else if (kind === 'avalanche') {
        // Cat Avalanche: a stampede of cats gobbles every plate on the board
        const plates = [];
        board.forEach((q, c, r) => { if (q) { plates.push({ at: [c, r], plateId: q.id }); board.set(c, r, null); } });
        const tilesGone = []; board.forEach((q, c, r) => { if (board.tile(c, r)) tilesGone.push(removeTile(c, r, false)); });
        if (!plates.length && !tilesGone.length) return null;
        st.combo = 0;
        beats = [{ type: 'avalanche', plates }, ...tilesGone];
      } else if (kind === 'swap') {
        const pa = board.get(...args.a), pb = board.get(...args.b);
        if ((!pa && !pb) || board.tile(...args.a) || board.tile(...args.b)) return null;
        board.set(...args.a, pb); board.set(...args.b, pa);
        st.combo = 0;
        beats = [{ type: 'swap', a: [...args.a], b: [...args.b] }];
        beats.push(...score(resolve(board, [args.a, args.b].filter((x) => board.get(...x)), CONFIG.plateSize).beats));
      }
      if (!beats) return null;
      save.boosters[kind]--;
      return afterMove(beats, false);
    },

    canRevive: () => st.over && !st.revived && save.coins >= CONFIG.reviveCost,
    revive() {
      if (!api.canRevive()) return null;
      save.coins -= CONFIG.reviveCost; st.revived = true; st.over = false;
      const plates = [];
      board.forEach((p, c, r) => p && plates.push({ c, r, k: new Set(p.slices.map((s) => s.f)).size * 10 + p.slices.length }));
      plates.sort((a, b) => b.k - a.k);
      const beats = plates.slice(0, CONFIG.reviveClears).map(({ c, r }) => {
        const p = board.get(c, r); board.set(c, r, null);
        return { type: 'smash', at: [c, r], plateId: p.id };
      });
      board.forEach((p, c, r) => { if (board.tile(c, r) && beats.length < CONFIG.reviveClears + 2) beats.push(removeTile(c, r, false)); });
      return afterMove(beats, false);
    },

    /** Call once when the run ends. Returns a summary for the game-over screen. */
    finish() {
      save.stats.runs++;
      const prevBest = bestSoFar();
      const newBest = st.score > prevBest;
      let bonus = 0;
      if (st.mode === 'daily') {
        if (save.daily.date !== todayKey()) { save.daily.date = todayKey(); save.daily.best = 0; }
        if (newBest) save.daily.best = st.score;
        if (save.daily.claimed !== todayKey()) { save.daily.claimed = todayKey(); bonus += CONFIG.coins.daily; }
      }
      if (newBest && st.score > 0) bonus += CONFIG.coins.newBest;
      addCoins(bonus);
      book().runs++;
      if (keeps) save[slotOf(easy)] = null;
      onSave();
      return { score: st.score, best: Math.max(prevBest, st.score), prevBest, newBest: newBest && st.score > 0, cakes: st.cakes, bestCombo: st.bestCombo, spelled: st.spelled, coinsEarned: st.coinsEarned, bonus, mode: st.mode, easy };
    },
  };
  return api;
}
