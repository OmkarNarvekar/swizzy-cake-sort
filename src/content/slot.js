// Secret slot machine table. ~50% of spins pay something. Payouts are 10x (Omi's call: it's a treat).
export const SLOT = {
  spins: 5,
  refillMs: 10 * 60 * 1000,
  symbols: ['pixie', 'oreo', 'cake', 'coin', 'hammer', 'shuffle', 'swap', 'swan'],
  weights: [11, 11, 14, 14, 13, 13, 13, 11],
  // Checked top to bottom; first match wins.
  payouts: [
    { id: 'mega',    test: (r) => r.every((s) => s === 'oreo') || r.every((s) => s === 'pixie'), coins: 5000, boosters: 20, label: 'MEGA JACKPOT!', tier: 3 },
    { id: 'jackpot', test: (r) => r.every(isCat), coins: 3000, boosters: 10, label: 'JACKPOT!', tier: 3 },
    { id: 'swan',    test: (r) => r.every((s) => s === 'swan'), coins: 2000, label: 'Triple swans!', tier: 2 },
    { id: 'coin',    test: (r) => r.every((s) => s === 'coin'), coins: 1500, label: 'Coin shower!', tier: 2 },
    { id: 'cake',    test: (r) => r.every((s) => s === 'cake'), coins: 1000, label: 'Cake party!', tier: 2 },
    { id: 'booster', test: (r) => r.every((s) => s === r[0] && ['hammer', 'shuffle', 'swap'].includes(s)), booster: (r) => r[0], amount: 20, label: 'Booster x20!', tier: 2 },
    { id: 'twocats', test: (r) => r.filter(isCat).length === 2, coins: 400, label: 'Two kitties!', tier: 1 },
    { id: 'onecat',  test: (r) => r.filter(isCat).length === 1, coins: 100, label: 'Kitty tip', tier: 1 },
  ],
};

function isCat(s) { return s === 'oreo' || s === 'pixie'; }
