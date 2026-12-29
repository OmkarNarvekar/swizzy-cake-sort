// Versioned localStorage save. Bump VERSION + add a migration when the shape changes.
import { CELLAR } from '../content/cellar.js';

const KEY = 'swizzy.save.v1';
const VERSION = 1;

export function defaultSave() {
  return {
    v: VERSION,
    coins: 200,
    boosters: { hammer: 1, shuffle: 1, swap: 1, swan: 0, avalanche: 0 },
    best: 0,
    bestEasy: 0,     // easy mode keeps its own best, so it can't overwrite the regular one
    easyRun: null, normalRun: null,   // each mode's board in progress, as text (see savedRun in game/run.js)
    boardOpen: false, // she was on a board when the game closed, so open straight back onto it
    daily: { date: '', best: 0, claimed: '' },
    book: {},        // flavourId -> times baked, plus special stamps
    muted: false,      // legacy; settings.sfx is the source of truth
    settings: { theme: 'sunset', style: 'cel3d', sfx: true, volume: 0.8, reduceMotion: false, easy: false },
    casino: { letters: 0, open: 0, derby: false, daily: { day: '', spins: 0, at: 0 } }, // letters lit by wins, coins on the tables, secret race found, today's slot spins and lucky one
    cellar: { jar: CELLAR.jar.start, bursts: 0 }, // the jackpot jar under the title cake
    stats: { runs: 0, cakes: 0, swizzys: 0, bestCombo: 0, coinsEarned: 0, golds: 0, playMs: 0 },
    history: {},     // 'YYYY-MM-DD' -> { best, daily, runs, cakes, combo, swizzys, coins }
    cosmetics: { owned: {}, oreo: { body: null, head: null, face: null, neck: null, back: null }, pixie: { body: null, head: null, face: null, neck: null, back: null }, plate: 'cream', board: 'wood' },
  };
}

// The game can be open in several tabs, all sharing one stored save. Each tab remembers what it last
// read or wrote (`base`), so it can tell its own changes from another tab's and keep both.
let base = null, lastRaw = null;

const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const parse = (raw) => { try { const o = JSON.parse(raw || 'null'); return o && typeof o === 'object' ? o : null; } catch { return null; } };
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const clone = (v) => JSON.parse(JSON.stringify(v));

export function loadSave() {
  const raw = read(), stored = parse(raw);
  const save = stored ? deepMerge(defaultSave(), stored) : defaultSave();
  base = clone(save); lastRaw = raw;
  return save;
}

/** Bring in what another tab has stored since, updating `save` in place. True if anything came in. */
export function pullSave(save) {
  const raw = read();
  if (raw === lastRaw) return false;
  const stored = parse(raw);
  if (!stored) return false; // wiped or damaged: keep what this tab has
  const theirs = deepMerge(defaultSave(), stored);
  merge(save, base || {}, theirs, '');
  base = clone(theirs); lastRaw = raw;
  return true;
}

export function saveSave(save) {
  pullSave(save);
  write(save);
}

/** Overwrite the stored save without merging (Reset progress). */
export function replaceSave(save) { write(save); }

function write(save) {
  const raw = JSON.stringify(save);
  try { localStorage.setItem(KEY, raw); base = JSON.parse(raw); lastRaw = raw; } catch { /* private mode etc. */ }
}

// Changed in two tabs at once: running totals add up, records keep the higher one, anything else goes to the tab saving now.
const TOTAL = /^(coins|boosters\.\w+|book\..+|casino\.open|cellar\.bursts|stats\.(runs|cakes|swizzys|coinsEarned|golds|playMs)|history\.[^.]+\.(runs|cakes|swizzys|coins))$/;
const RECORD = /^(best|bestEasy|stats\.bestCombo|history\.[^.]+\.(best|bestEasy|daily|combo))$/;

/** Three-way merge into `mine`, keeping its nested objects so anything holding one stays up to date. */
function merge(mine, was, theirs, path) {
  for (const k of new Set([...Object.keys(mine), ...Object.keys(theirs)])) {
    const m = mine[k], w = was[k], t = theirs[k], at = path + k;
    if (isObj(m) && isObj(t)) { merge(m, isObj(w) ? w : {}, t, at + '.'); continue; }
    if (JSON.stringify(m) === JSON.stringify(w)) { if (t === undefined) delete mine[k]; else mine[k] = clone(t); continue; } // untouched here
    if (JSON.stringify(t) === JSON.stringify(w)) continue; // untouched there
    if (TOTAL.test(at)) { const sum = (t || 0) + (m || 0) - (w || 0); mine[k] = at === 'casino.open' ? sum : Math.max(0, sum); }
    else if (RECORD.test(at)) mine[k] = Math.max(m || 0, t || 0);
  }
}

function deepMerge(base, over) {
  for (const k in over) {
    if (over[k] && typeof over[k] === 'object' && !Array.isArray(over[k]) && base[k] && typeof base[k] === 'object') base[k] = deepMerge(base[k], over[k]);
    else base[k] = over[k];
  }
  return base;
}
