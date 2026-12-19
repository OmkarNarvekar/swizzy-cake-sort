// One play session (endless or daily). Owns rules, scoring, letters, coins and boosters.
// Pure: returns beats; the caller persists `save` via onSave().
import { CONFIG } from '../content/config.js';
import { FLAVOURS } from '../content/flavours.js';
import { createRng, todayKey } from '../core/rng.js';
import { createBoard, sortSlices } from './board.js';
import { resolve } from './rules.js';
import { createSpawner } from './spawner.js';
import { createLetters, WORD } from './letters.js';

export const MODES = {
  endless: { id: 'endless', label: 'Endless' },
  daily: { id: 'daily', label: 'Daily Cake' },
};

export function createRun({ save, seed, mode = 'endless', onSave = () => {} }) {
  const rng = createRng(seed);
  const spawner = createSpawner(rng);
  const board = createBoard(CONFIG.board.cols, CONFIG.board.rows);
  const letters = createLetters();
  const st = { mode, score: 0, coinsEarned: 0, cakes: 0, combo: 0, bestCombo: 0, mult: 1, spelled: 0, fever: 0, revived: false, over: false, placements: 0 };
  let tray = [];
  const startedAt = Date.now();

  // Oreo & Pixie always spawn; the others rotate through a sliding window so new cakes keep appearing.
  const EGGS = FLAVOURS.filter((f) => f.egg), OTHERS = FLAVOURS.filter((f) => !f.egg);
  const rotations = () => Math.floor(st.cakes / CONFIG.flavourEvery);
  const activeFlavours = () => {
    const k = CONFIG.startFlavours - EGGS.length + rotations();
    const win = Math.min(k, CONFIG.maxActive - EGGS.length);
    const out = [];
    for (let i = k - win; i < k; i++) out.push(OTHERS[i % OTHERS.length].id);
    return [...EGGS.map((f) => f.id), ...out];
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

  function addCoins(n) { if (!n) return; save.coins += n; st.coinsEarned += n; }
  function stamp(id) { const first = !save.book[id]; save.book[id] = (save.book[id] || 0) + 1; return first; }

  function snapshot() {
    return {
      type: 'state', score: st.score, mult: st.mult, fever: st.fever, combo: st.combo, lit: letters.lit,
      fill: board.fill(), coins: save.coins, boosters: { ...save.boosters }, cakes: st.cakes,
    };
  }

  function refill() {
    tray = spawner.tray(spawnCtx());
    tray.forEach(sortSlices);
    return { type: 'tray', plates: tray.map(clone) };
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
      b.points = CONFIG.cakeScore * st.combo * st.mult * (feverOn ? CONFIG.feverMult : 1);
      let coins = CONFIG.coins.cake + CONFIG.coins.comboStep * (st.combo - 1);
      if (b.tags.some((t) => t.tag === 'gold')) { coins += CONFIG.coins.gold; b.gold = true; b.firstGold = stamp('gold'); save.stats.golds++; }
      if (feverOn) coins *= 2;
      b.coins = coins;
      st.score += b.points;
      addCoins(coins);
      b.firstBake = stamp(b.f);
      if (st.combo >= 5) stamp('combo5');

      const flav = FLAVOURS.find((f) => f.id === b.f);
      if (flav?.egg) {
        const egg = { type: 'egg', who: flav.egg, at: b.at, first: stamp('egg:' + flav.egg) };
        if (flav.egg === 'oreo' && rng() < CONFIG.oreoHatChance) { egg.hat = true; stamp('egg:hat'); }
        out.push(egg);
      }

      for (const t of b.tags) {
        if (t.tag !== 'letter') continue;
        const res = letters.light(t.li);
        if (!res.ok) { addCoins(CONFIG.coins.dupLetter); out.push({ type: 'letter', li: t.li, at: b.at, dup: true }); continue; }
        out.push({ type: 'letter', li: t.li, at: b.at, letter: WORD[t.li] });
        if (res.spelled) {
          st.spelled++; st.mult++; st.fever = CONFIG.feverPlacements;
          save.stats.swizzys++;
          stamp('swizzy'); if (st.spelled === 3) stamp('fever3');
          addCoins(CONFIG.coins.swizzy);
          letters.reset();
          out.push({ type: 'fever', on: true, mult: st.mult, coins: CONFIG.coins.swizzy });
        }
      }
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
    }
    if (tray.every((p) => !p)) beats.push(refill());
    beats.push(snapshot());
    if (isOver()) { st.over = true; beats.push({ type: 'over' }); }
    onSave();
    return beats;
  }

  function isOver() { return board.emptyCount() === 0 && tray.some(Boolean); }

  const api = {
    state: st, board, letters,
    get tray() { return tray; },
    start() { return [refill(), snapshot()]; },

    /** @returns beats[] or null if the move is illegal */
    tryPlace(i, c, r) {
      if (st.over || !tray[i] || !board.inside(c, r) || board.get(c, r)) return null;
      const plate = tray[i]; tray[i] = null;
      board.set(c, r, plate);
      st.combo = 0;
      const wasFever = st.fever > 0;
      if (wasFever) st.fever--;
      const beats = [{ type: 'place', trayIndex: i, at: [c, r], plateId: plate.id }];
      const w = adoptWild(plate, c, r); if (w) beats.push(w);
      beats.push(...score(resolve(board, [[c, r]], CONFIG.plateSize).beats));
      if (wasFever && st.fever === 0 && !beats.some((b) => b.type === 'fever')) beats.push({ type: 'fever', on: false });
      return afterMove(beats, true);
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
        const p = board.get(...args.at); if (!p) return null;
        board.set(...args.at, null);
        beats = [{ type: 'smash', at: [...args.at], plateId: p.id }];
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
        if (!plates.length) return null;
        st.combo = 0;
        beats = [{ type: 'avalanche', plates }];
      } else if (kind === 'swap') {
        const pa = board.get(...args.a), pb = board.get(...args.b);
        if (!pa && !pb) return null;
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
      return afterMove(beats, false);
    },

    /** Call once when the run ends. Returns a summary for the game-over screen. */
    finish() {
      save.stats.runs++;
      const prevBest = st.mode === 'daily' ? (save.daily.date === todayKey() ? save.daily.best : 0) : save.best;
      const newBest = st.score > prevBest;
      let bonus = 0;
      if (st.mode === 'daily') {
        if (save.daily.date !== todayKey()) { save.daily.date = todayKey(); save.daily.best = 0; }
        if (newBest) save.daily.best = st.score;
        if (save.daily.claimed !== todayKey()) { save.daily.claimed = todayKey(); bonus += CONFIG.coins.daily; }
      } else if (newBest) save.best = st.score;
      if (newBest && st.score > 0) bonus += CONFIG.coins.newBest;
      addCoins(bonus);
      // personal records: one entry per day
      const day = todayKey();
      const h = (save.history[day] ||= { best: 0, daily: 0, runs: 0, cakes: 0, combo: 0, swizzys: 0, coins: 0 });
      h.runs++; h.cakes += st.cakes; h.swizzys += st.spelled; h.coins += st.coinsEarned;
      h.combo = Math.max(h.combo, st.bestCombo);
      if (st.mode === 'daily') h.daily = Math.max(h.daily, st.score); else h.best = Math.max(h.best, st.score);
      save.stats.bestCombo = Math.max(save.stats.bestCombo, st.bestCombo);
      save.stats.coinsEarned += st.coinsEarned;
      save.stats.playMs += Date.now() - startedAt;
      onSave();
      return { score: st.score, best: Math.max(prevBest, st.score), prevBest, newBest: newBest && st.score > 0, cakes: st.cakes, bestCombo: st.bestCombo, spelled: st.spelled, coinsEarned: st.coinsEarned, bonus, mode: st.mode };
    },
  };
  return api;
}
