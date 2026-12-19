// Secret slot machine table. ~50% of spins pay something.
export const SLOT = {
  spins: 5,
  refillMs: 10 * 60 * 1000,
  symbols: ['pixie', 'oreo', 'cake', 'coin', 'hammer', 'shuffle', 'swap', 'swan'],
  weights: [11, 11, 14, 14, 13, 13, 13, 11],
  // Checked top to bottom; first match wins.
  payouts: [
    { id: 'mega',    test: (r) => r.every((s) => s === 'oreo') || r.every((s) => s === 'pixie'), coins: 500, boosters: 2, label: 'MEGA JACKPOT!', tier: 3 },
    { id: 'jackpot', test: (r) => r.every(isCat), coins: 300, boosters: 1, label: 'JACKPOT!', tier: 3 },
    { id: 'swan',    test: (r) => r.every((s) => s === 'swan'), coins: 200, label: 'Triple swans!', tier: 2 },
    { id: 'coin',    test: (r) => r.every((s) => s === 'coin'), coins: 150, label: 'Coin shower!', tier: 2 },
    { id: 'cake',    test: (r) => r.every((s) => s === 'cake'), coins: 100, label: 'Cake party!', tier: 2 },
    { id: 'booster', test: (r) => r.every((s) => s === r[0] && ['hammer', 'shuffle', 'swap'].includes(s)), booster: (r) => r[0], amount: 2, label: 'Booster x2!', tier: 2 },
    { id: 'twocats', test: (r) => r.filter(isCat).length === 2, coins: 40, label: 'Two kitties!', tier: 1 },
    { id: 'onecat',  test: (r) => r.filter(isCat).length === 1, coins: 10, label: 'Kitty tip', tier: 1 },
  ],
};

function isCat(s) { return s === 'oreo' || s === 'pixie'; }
