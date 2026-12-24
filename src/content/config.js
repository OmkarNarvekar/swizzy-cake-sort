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
  rescueClears: 2,          // a cat swipes this many plates away once per run when the board jams
  loveEvery: 10,            // every 10th SWIZZY ever: a little note
  rare: { from: 8, chance: 0.04, start: 4, coins: 250, points: 1000, bday: 150 },
  reviveClears: 3,

  // Danger
  danger: { warn: 0.75, crit: 0.9 },

  // Puzzle twists. from = cakes baked this run before it can appear.
  twists: {
    gift:   { from: 10,  chance: 0.07 },                         // boxed plate: stays wrapped until a cake is baked next to it, then unwraps into flavours its neighbours want
    double: { from: 16, chance: 0.05, coins: 20 },              // double-decker: a second layer appears after the first cake
    cherry: { from: 15, chance: 0.035 },                        // cherry pop: tidies every plate around it, frees blocked cells
    rush:   { from: 14, chance: 0.06, moves: 3, minFree: 5, coins: 60 },     // swan delivery: a rush-order plate; bake it within 3 moves
    nap:    { from: 12,  chance: 0.12, max: 2, minFree: 6, hp: 3, coins: 15 },  // sleepy kitten: tap 3 times, or bake a cake next to it
    frost:  { from: 20, chance: 0.07, max: 1, minFree: 7, hp: 2, coins: 40 },  // frosted cell: thaws after 2 cakes next to it (+ a sundae slice)
    lock:   { from: 15, count: 2, coins: 25 },                  // two corner cells get locked once you're in the groove; each lettered cake brings a key
  },

  // Easy mode (Settings): cakes and SWIZZY letters only. No twists, sundaes, golden swans or rare visitors.
  easy: { maxActive: 6 },       // and fewer flavours at once

  // Cake transfers: both plates turn until the slice and its gap face each other, the slice jumps across, then both plates whirl.
  spin: {
    rush: [0.04, 0.8],          // each jump in a chain is this much quicker, down to this fraction of the times below
    lift: 0.36, sail: 0.85,     // seconds for a finished cake to rise, and to fly to its swans
    aim: [0.48, 0.95],          // seconds to line up: shortest turn, full turn
    hop: 0.58, stagger: 0.09,   // seconds in the air per slice, and between slices
    height: 0.75, stretch: 0.2, // how high slices jump and how much they stretch
    stiffness: 18, damping: 5.4, // the whirl after landing: how fast it turns, how soon it stops wiggling (lower = bouncier)
  },

  // Pop. Single cakes stay calm; the big effects are saved for real combos and SWIZZY.
  juice: {
    coolAfter: 2,               // moves in a row without a cake before the notes start again from the bottom
    burst: [20, 9, 64],         // particles for a cake: base, extra per step of heat, most
    punch: [0.018, 0.07],       // camera push per step of heat (none for a lone cake), and the most
    slow: [0.35, 0.7],          // last cake of a combo: speed, real seconds
    slowSpelled: [0.4, 0.8],    // SWIZZY completed
    feverFade: 0.7,             // seconds for the scene to change into fever and back
    nudgeEvery: 3.2,            // seconds between "one slice to go" wiggles
    nudgeHeld: 0.9,             // same, while holding a plate that would finish one
    nearBest: 0.75,             // from this share of the best score, the bar says how much is left
  },

  // On-screen text, in seconds. Bubbles stay longer the more there is to read.
  text: { bubbleMin: 3.6, bubbleMax: 6, perChar: 0.075, maxBubbles: 3, float: 1.5 },   // float: multiplies how long floating text lasts

  // Easter eggs
  oreoHatChance: 1 / 8,
};
