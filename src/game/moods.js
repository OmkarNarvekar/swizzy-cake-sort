// Oreo & Pixie's happiness. Pets, treats and baking their cakes fill a heart meter;
// a full meter pays out a bonus at the start of the next run, then resets.
import { todayKey } from '../core/rng.js';

export const MOOD = {
  max: 100,
  bake: 8,          // baking her own cake
  pet: 2,           // a tap (anywhere: menu, game, dressing room)
  petsPerDay: 12,   // taps that count, per cat per day
  treat: { price: 120, love: 25 },
};

export const HAPPY_BONUS = {
  oreo: { text: 'Oreo is so happy he brought you gifts! +1 Shuffle, +1 Hammer', boosters: { shuffle: 1, hammer: 1 } },
  pixie: { text: 'Pixie is bursting with energy! Double coins for your first 10 cakes', coinBoost: 10 },
};

export function moods(save) {
  const m = (save.cats ||= {});
  for (const w of ['oreo', 'pixie']) m[w] ||= { love: 0, pets: 0, petDay: '' };
  return m;
}

export function addLove(save, who, n) {
  const c = moods(save)[who];
  if (!c) return 0;
  const before = c.love;
  c.love = Math.min(MOOD.max, c.love + n);
  return c.love - before;
}

/** A tap on a cat. Returns the love gained (0 once today's pets are used up). */
export function pet(save, who) {
  const c = moods(save)[who];
  if (!c) return 0;
  const d = todayKey();
  if (c.petDay !== d) { c.petDay = d; c.pets = 0; }
  if (c.pets >= MOOD.petsPerDay) return 0;
  c.pets++;
  return addLove(save, who, MOOD.pet);
}

/** Feed a treat (costs coins). */
export function treat(save, who) {
  if (save.coins < MOOD.treat.price) return false;
  if (moods(save)[who].love >= MOOD.max) return false;
  save.coins -= MOOD.treat.price;
  addLove(save, who, MOOD.treat.love);
  return true;
}

/** At run start: any cat with a full heart gives her bonus and resets. Returns the bonuses claimed. */
export function claimHappy(save) {
  const out = [];
  for (const w of ['oreo', 'pixie']) {
    const c = moods(save)[w];
    if (c.love < MOOD.max) continue;
    c.love = 0;
    const b = HAPPY_BONUS[w];
    if (b.boosters) for (const [k, n] of Object.entries(b.boosters)) save.boosters[k] = (save.boosters[k] || 0) + n;
    out.push({ who: w, ...b });
  }
  return out;
}
