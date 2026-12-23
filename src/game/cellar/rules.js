// Pure rules for the Crumb Cellar's quick games. No DOM, no coins: the screens book bets through the wallet.
import { CELLAR } from '../../content/cellar.js';

function shuffle(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) { const j = rng.int(i + 1); [arr[i], arr[j]] = [arr[j], arr[i]]; }
  return arr;
}

// ---------- Cake Tower ----------
export const towerTop = CELLAR.tower.length;
export const towerX = (layers) => (layers ? CELLAR.tower[layers - 1].x : 0);
/** Does the next layer hold on a tower of `layers`? */
export const addLayer = (layers, rng) => rng() < CELLAR.tower[layers].safe;

// ---------- Sprinkle Drop ----------
/** One bounce per peg row (0 = left, 1 = right); the number of rights is the cup. */
export function dropCherry(rng) {
  const path = Array.from({ length: CELLAR.drop.rows }, () => rng.int(2));
  const cup = path.reduce((a, b) => a + b, 0);
  return { path, cup, x: CELLAR.drop.cups[cup] };
}

// ---------- Scratch Cakes ----------
/** Nine squares. A winning card has exactly three of one picture; no other picture reaches three. */
export function printCard(rng) {
  const all = CELLAR.scratch, won = all.reduce((a, s) => a + s.w, 0);
  const i = rng.weighted([...all.map((s) => s.w), 1000 - won]);
  const win = all[i] || null;
  const rest = shuffle(all.filter((s) => s !== win).flatMap((s) => [s.id, s.id]), rng);
  const cells = shuffle([...(win ? [win.id, win.id, win.id] : []), ...rest].slice(0, 9), rng);
  return { cells, win: win?.id ?? null, x: win?.x ?? 0 };
}

// ---------- Oreo or Pixie ----------
export const hideCat = (rng) => (rng.int(2) ? 'oreo' : 'pixie');
export const guessX = (right) => (right ? 2 ** right : 0);

// ---------- Mystery Boxes ----------
export const wrapBoxes = (rng) => shuffle([...CELLAR.boxes[rng.weighted(CELLAR.boxes.map((b) => b.w))].x], rng);

// ---------- Don't Wake Oreo ----------
export const hideTail = (rng) => rng.int(CELLAR.tiles);
/** Fair price for `safe` quiet steps, to one decimal. */
export const tilesX = (safe) => (safe ? Math.round((CELLAR.tiles / (CELLAR.tiles - safe)) * 10) / 10 : 0);

// ---------- Lucky Claw ----------
export function stockClaw(rng) {
  const { spots, toys } = CELLAR.claw;
  return shuffle([...toys, ...Array.from({ length: spots - toys.length }, () => rng.pick(toys))], rng);
}
/** What replaces a won toy: a kind the pit has run out of, or any of them. */
export function refillToy(left, rng) {
  const { toys } = CELLAR.claw, gone = toys.filter((t) => !left.includes(t));
  return rng.pick(gone.length ? gone : toys);
}
export const swanVisits = (rng) => rng() < CELLAR.claw.swanChance;
export const grab = (toy, rng) => rng() < toy.hold;

// ---------- Jackpot jar ----------
/** One play feeds the jar. Returns the coins it burst with, or 0. */
export function feedJar(save, bet, rng) {
  const J = CELLAR.jar, c = save.cellar;
  c.jar += J.add + Math.floor(bet * J.share);
  if (rng() >= J.burst) return 0;
  const won = c.jar;
  save.coins += won; c.jar = J.start; c.bursts++;
  save.book.jar = (save.book.jar || 0) + 1;
  return won;
}
