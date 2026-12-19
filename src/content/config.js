// Every tuning number lives here. Tweak by feel.
export const CONFIG = {
  board: { cols: 4, rows: 5 },
  plateSize: 6,
  trayCount: 3,

  // Spawning
  startFlavours: 4,
  flavourEvery: 8,              // a new flavour rotates in every N cakes baked this run
  maxActive: 9,                 // flavours in the spawn pool at once (incl. Oreo & Pixie); oldest rotate out
  sliceCountWeights: [0, 14, 30, 30, 18, 8], // index = slices on plate (1..5)
  mixWeights: { early: [55, 40, 5], late: [30, 50, 20] }, // 1,2,3 flavours on a plate
  mixRampCakes: 40,             // cakes until mix odds reach "late"
  letterChance: 0.16,           // per plate
  maxOutstandingLetters: 2,     // letter slices alive at once (board + tray)
  wildChance: 0.03,
  goldChance: 0.02,

  // Scoring
  cakeScore: 100,
  feverPlacements: 6,           // SWIZZY FEVER lasts this many placements
  feverMult: 2,

  // Coins
  coins: { cake: 5, comboStep: 5, swizzy: 50, gold: 100, newBest: 25, daily: 30, dupLetter: 10 },

  // Boosters
  prices: { hammer: 120, shuffle: 80, swap: 100, swan: 250, avalanche: 900 },
  reviveCost: 150,
  reviveClears: 3,

  // Danger
  danger: { warn: 0.75, crit: 0.9 },

  // Easter eggs
  oreoHatChance: 1 / 8,
};
