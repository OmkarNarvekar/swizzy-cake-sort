// Swizzy's Cake Diary: three daily goals and one weekly goal, seeded by date so they're stable all day.
import { createRng, todayKey } from '../core/rng.js';

// stat: what counts. n: target. coins: reward.
const DAILY_POOL = [
  { id: 'cakes20', stat: 'cakes', n: 20, coins: 150, text: 'Bake 20 cakes' },
  { id: 'cakes40', stat: 'cakes', n: 40, coins: 250, text: 'Bake 40 cakes' },
  { id: 'oreo3', stat: 'oreo', n: 3, coins: 200, text: "Bake 3 of Oreo's cakes" },
  { id: 'pixie3', stat: 'pixie', n: 3, coins: 200, text: "Bake 3 of Pixie's cakes" },
  { id: 'nap3', stat: 'nap', n: 3, coins: 250, text: 'Wake 3 sleepy kittens' },
  { id: 'gift3', stat: 'gift', n: 3, coins: 200, text: 'Unwrap 3 gift boxes' },
  { id: 'rush1', stat: 'rush', n: 1, coins: 250, text: 'Win a swan rush order' },
  { id: 'swizzy1', stat: 'swizzy', n: 1, coins: 300, text: 'Spell SWIZZY' },
  { id: 'combo4', stat: 'combo4', n: 2, coins: 250, text: 'Hit a x4 combo twice' },
  { id: 'score3k', stat: 'score', n: 3000, coins: 300, text: 'Score 3,000 in one run' },
  { id: 'runs3', stat: 'runs', n: 3, coins: 150, text: 'Play 3 runs' },
  { id: 'pets10', stat: 'pets', n: 10, coins: 150, text: 'Pet Oreo and Pixie 10 times' },
  { id: 'boost3', stat: 'boost', n: 3, coins: 150, text: 'Use 3 boosters' },
];
const WEEKLY_POOL = [
  { id: 'w_cakes', stat: 'cakes', n: 250, coins: 2000, text: 'Bake 250 cakes this week', gift: true },
  { id: 'w_swizzy', stat: 'swizzy', n: 8, coins: 2000, text: 'Spell SWIZZY 8 times this week', gift: true },
  { id: 'w_nap', stat: 'nap', n: 20, coins: 2000, text: 'Wake 20 sleepy kittens this week', gift: true },
  { id: 'w_rush', stat: 'rush', n: 8, coins: 2000, text: 'Win 8 rush orders this week', gift: true },
];
export const ALL_DONE_BONUS = { coins: 300, booster: 'avalanche' };

export function weekKey(d = new Date()) {
  const m = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  m.setDate(m.getDate() - ((m.getDay() + 6) % 7));   // back to Monday
  return todayKey(m);
}

const seedOf = (s) => { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
// Goals that need a puzzle twist, which easy mode never spawns.
const TWISTY = new Set(['nap', 'gift', 'rush']);
const fresh = (g) => ({ ...g, prog: 0, done: false, claimed: false });

/** Make sure today's / this week's goals exist (rolls them over when the date changes). */
export function diary(save) {
  const d = (save.diary ||= { day: '', daily: [], week: '', weekly: null, bonus: false });
  const day = todayKey(), wk = weekKey();
  if (d.day !== day) {
    const rng = createRng(seedOf('diary:' + day));
    const pool = DAILY_POOL.slice(), pick = [];
    while (pick.length < 3) { const g = pool.splice(rng.int(pool.length), 1)[0]; if (!pick.some((p) => p.stat === g.stat)) pick.push(g); }
    d.day = day; d.daily = pick.map(fresh); d.bonus = false;
  }
  if (d.week !== wk) {
    const rng = createRng(seedOf('week:' + wk));
    d.week = wk; d.weekly = fresh(WEEKLY_POOL[rng.int(WEEKLY_POOL.length)]);
  }
  fitMode(d, !!save.settings?.easy);
  return d;
}

/** Easy mode trades unfinished twist goals for plain ones, and trades them back (progress kept) when it's off. */
function fitMode(d, easy) {
  const trade = (g, pool, key, taken) => {
    if (g.done) return g;
    if (!easy && g.was) { const { was, ...alt } = g; return { ...was, alt }; }
    if (!easy || !TWISTY.has(g.stat)) return g;
    const { alt, ...was } = g;
    if (alt) return { ...alt, was };
    const ok = pool.filter((p) => !TWISTY.has(p.stat) && !taken.includes(p.stat));
    return { ...fresh(createRng(seedOf(key)).pick(ok)), was };
  };
  d.daily.forEach((g, i) => {
    const taken = d.daily.flatMap((x) => [x.stat, x.alt?.stat]);
    d.daily[i] = trade(g, DAILY_POOL, `easy:${d.day}:${i}`, taken);
  });
  d.weekly = trade(d.weekly, WEEKLY_POOL, 'easy:' + d.week, []);
}

const goals = (d) => [...d.daily, d.weekly];

/** Add progress. stat 'score' is a best-of, the rest add up. Returns goals that just finished. */
export function track(save, stat, n = 1) {
  const d = diary(save), done = [];
  for (const g of goals(d)) {
    if (g.stat !== stat || g.done) continue;
    g.prog = stat === 'score' ? Math.max(g.prog, n) : g.prog + n;
    if (g.prog >= g.n) { g.prog = g.n; g.done = true; done.push(g); }
  }
  return done;
}

/** Count what a batch of game beats means for the diary. Returns goals that just finished. */
export function trackBeats(save, beats) {
  const done = [];
  for (const b of beats) {
    if (b.type === 'complete') {
      done.push(...track(save, 'cakes'));
      if (b.f === 'oreo' || b.f === 'pixie') done.push(...track(save, b.f));
      if (b.combo >= 4) done.push(...track(save, 'combo4'));
    } else if (b.type === 'tileGone' && b.kind === 'nap') done.push(...track(save, 'nap'));
    else if (b.type === 'unwrap') done.push(...track(save, 'gift'));
    else if (b.type === 'rushWin') done.push(...track(save, 'rush'));
    else if (b.type === 'fever' && b.on) done.push(...track(save, 'swizzy'));
  }
  return done;
}

export const claimable = (save) => goals(diary(save)).some((g) => g.done && !g.claimed) || (allDaily(save) && !diary(save).bonus);
const allDaily = (save) => diary(save).daily.every((g) => g.claimed);

/** Claim a finished goal. Weekly goals also hand out an outfit piece she doesn't own yet. */
export function claim(save, g, wardrobe) {
  if (!g.done || g.claimed) return null;
  g.claimed = true;
  save.coins += g.coins;
  let piece = null;
  if (g.gift && wardrobe) {
    const all = ['pixie', 'oreo'].flatMap((w) => wardrobe[w].map((o) => ({ w, o }))).filter(({ w, o }) => !save.cosmetics.owned[w + ':' + o.id]);
    if (all.length) { const p = all[Math.floor(Math.random() * all.length)]; save.cosmetics.owned[p.w + ':' + p.o.id] = true; piece = p; }
  }
  return { coins: g.coins, piece };
}

export function claimBonus(save) {
  const d = diary(save);
  if (d.bonus || !allDaily(save)) return null;
  d.bonus = true;
  save.coins += ALL_DONE_BONUS.coins;
  save.boosters[ALL_DONE_BONUS.booster] = (save.boosters[ALL_DONE_BONUS.booster] || 0) + 1;
  return ALL_DONE_BONUS;
}
