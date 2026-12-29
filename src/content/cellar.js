// The Crumb Cellar: every prize and chance for the quick games under the title cake.
// "x" is the total returned per coin bet (x1 = the bet back). Each game gives back about what goes in,
// and the jackpot jar comes on top. Check tests/cellar.test.mjs after changing a number.
export const CELLAR = {
  // Cake Tower: safe = chance the next layer holds, x = prize once it does. The first layer never falls.
  tower: [
    { safe: 1, x: 1 }, { safe: 0.85, x: 1.2 }, { safe: 0.85, x: 1.4 }, { safe: 0.82, x: 1.7 },
    { safe: 0.8, x: 2.1 }, { safe: 0.78, x: 2.7 }, { safe: 0.75, x: 3.6 }, { safe: 0.72, x: 5 },
    { safe: 0.7, x: 7 }, { safe: 0.68, x: 10 }, { safe: 0.65, x: 16 }, { safe: 0.6, x: 27 },
  ],
  // Sprinkle Drop: one cup more than there are peg rows; the edges are the hardest to reach.
  drop: { rows: 8, cups: [25, 4, 1.5, 0.4, 0.2, 0.4, 1.5, 4, 25] },
  // Scratch Cakes: chance of three of each, out of 1000. The rest are losing cards.
  // 'cats' is any mix of Oreo and Pixie. The smallest bet is `scratchMin`.
  scratchMin: 10000,
  scratch: [
    { id: 'paw', w: 200, x: 1 }, { id: 'cake', w: 140, x: 2 }, { id: 'coin', w: 20, x: 5 },
    { id: 'cats', w: 10, x: 10 }, { id: 'swan', w: 10, x: 15 }, { id: 'pixie', w: 2, x: 50 }, { id: 'oreo', w: 0.7, x: 100 },
  ],
  // Oreo or Pixie: every right guess doubles it; the round pays out by itself at `max`.
  guess: { max: 10 },
  // Mystery Boxes: what the three presents hold, before they are shuffled.
  boxes: [
    { w: 70, x: [0, 0.5, 2] }, { w: 27, x: [0, 1, 2.5] }, { w: 2, x: [0, 1, 5] }, { w: 1, x: [0, 2, 25] },
  ],
  // Don't Wake Oreo: tiles on the floor, one of them has his tail on it.
  tiles: 12,
  // Lucky Claw: hold = chance the claw keeps its grip, swanChance = chance per go that the swan drops in.
  claw: {
    spots: 5, swanChance: 0.06,
    toys: [
      { id: 'bunny', name: 'bunny', x: 1.5, hold: 0.66 }, { id: 'bear', name: 'bear', x: 2, hold: 0.5 },
      { id: 'duck', name: 'duck', x: 3, hold: 0.33 }, { id: 'frog', name: 'frog', x: 5, hold: 0.2 },
    ],
    swan: { id: 'swan', name: 'golden swan', x: 20, hold: 0.25 },
  },
  // Jackpot jar: every play drops in `add` coins plus a share of the bet, and may burst it.
  jar: { start: 2000, add: 40, share: 0.05, burst: 1 / 50 },
};
