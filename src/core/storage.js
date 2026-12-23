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
    daily: { date: '', best: 0, claimed: '' },
    book: {},        // flavourId -> times baked, plus special stamps
    muted: false,      // legacy; settings.sfx is the source of truth
    settings: { theme: 'sunset', style: 'cel3d', sfx: true, volume: 0.8, reduceMotion: false, easy: false },
    casino: { letters: 0, open: 0, derby: false }, // letters lit by wins, coins on the tables, secret race found
    cellar: { jar: CELLAR.jar.start, bursts: 0 }, // the jackpot jar under the title cake
    stats: { runs: 0, cakes: 0, swizzys: 0, bestCombo: 0, coinsEarned: 0, golds: 0, playMs: 0 },
    history: {},     // 'YYYY-MM-DD' -> { best, daily, runs, cakes, combo, swizzys, coins }
    cosmetics: { owned: {}, oreo: { body: null, head: null, face: null, neck: null, back: null }, pixie: { body: null, head: null, face: null, neck: null, back: null }, plate: 'cream', board: 'wood' },
  };
}

export function loadSave() {
  const base = defaultSave();
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (!raw) return base;
    return deepMerge(base, raw);
  } catch { return base; }
}

export function saveSave(save) {
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private mode etc. */ }
}

function deepMerge(base, over) {
  for (const k in over) {
    if (over[k] && typeof over[k] === 'object' && !Array.isArray(over[k]) && base[k] && typeof base[k] === 'object') base[k] = deepMerge(base[k], over[k]);
    else base[k] = over[k];
  }
  return base;
}
