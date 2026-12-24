// Secret slot machine table. Spins are free and unlimited. ~74% of spins pay something. Payouts are 10x (Omi's call: it's a treat).
export const SLOT = {
  symbols: ['pixie', 'oreo', 'cake', 'coin', 'hammer', 'shuffle', 'swap', 'swan'],
  weights: [11, 11, 14, 14, 13, 13, 13, 11],
  kittyBoost: 1.5, // a single kitty lands this many times as often as the reels alone would give (taken only from losing spins)
  dailyJackpotWithin: 10, // one jackpot a day is guaranteed, somewhere in this many first spins
  // Checked top to bottom; first match wins.
  payouts: [
    { id: 'mega',    test: (r) => r.every((s) => s === 'oreo') || r.every((s) => s === 'pixie'), coins: 50000, boosters: 200, label: 'MEGA JACKPOT!', tier: 3 },
    { id: 'jackpot', test: (r) => r.every(isCat), coins: 30000, boosters: 100, label: 'JACKPOT!', tier: 3 },
    { id: 'swan',    test: (r) => r.every((s) => s === 'swan'), coins: 20000, label: 'Triple swans!', tier: 2 },
    { id: 'coin',    test: (r) => r.every((s) => s === 'coin'), coins: 15000, label: 'Coin shower!', tier: 2 },
    { id: 'cake',    test: (r) => r.every((s) => s === 'cake'), coins: 10000, label: 'Cake party!', tier: 2 },
    { id: 'booster', test: (r) => r.every((s) => s === r[0] && ['hammer', 'shuffle', 'swap'].includes(s)), booster: (r) => r[0], amount: 200, label: 'Booster x200!', tier: 2 },
    { id: 'twocats', test: (r) => r.filter(isCat).length === 2, coins: 4000, label: 'Two kitties!', tier: 1 },
    { id: 'onecat',  test: (r) => r.filter(isCat).length === 1, coins: 1000, label: 'Kitty tip', tier: 1 },
  ],
};

function isCat(s) { return s === 'oreo' || s === 'pixie'; }
