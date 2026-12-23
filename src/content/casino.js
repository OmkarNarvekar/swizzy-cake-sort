// The Trapdoor Club: every payout and prize for the secret table games.
// "pays" is N:1 (profit per coin bet; the bet itself comes back too) unless noted.
export const CASINO = {
  chips: [10, 100, 500, 1000, 10000, 100000],
  tip: { below: 10, coins: 500 },          // a cat slips you this when you can't afford the smallest chip

  baccarat: { decks: 8, pays: { pixie: 1, oreo: 1, tie: 8, pixiePair: 11, oreoPair: 11 } }, // no commission on Oreo (the banker)
  blackjack: { decks: 6, natural: 1.5, charlie: 5 },   // 5 cards without busting wins on the spot
  craps: {
    odds: { 4: 2, 10: 2, 5: 1.5, 9: 1.5, 6: 1.2, 8: 1.2 },
    place: { 4: 9 / 5, 10: 9 / 5, 5: 7 / 5, 9: 7 / 5, 6: 7 / 6, 8: 7 / 6 },
    hard: { 4: 7, 10: 7, 6: 9, 8: 9 },
    any7: 4, craps: 7,
    field: { 2: 2, 3: 1, 4: 1, 9: 1, 10: 1, 11: 1, 12: 3 },
  },
  roulette: { number: 35, dozen: 2, even: 1 },
  // Video poker: total returned per coin bet (so 1 = your bet back).
  poker: [
    { id: 'royal', name: 'Royal flush', x: 800 },
    { id: 'sflush', name: 'Straight flush', x: 50 },
    { id: 'four', name: 'Four of a kind', x: 25 },
    { id: 'full', name: 'Full house', x: 9 },
    { id: 'flush', name: 'Flush', x: 6 },
    { id: 'straight', name: 'Straight', x: 4 },
    { id: 'three', name: 'Three of a kind', x: 3 },
    { id: 'twopair', name: 'Two pair', x: 2 },
    { id: 'jacks', name: 'Jacks or better', x: 1 },
  ],
  // Swan Derby: a pair's chance of winning follows from what it pays.
  derby: [
    { id: 'pearl', name: 'Pearl & Lily', color: '#ffffff', pays: 2 },
    { id: 'rose', name: 'Rose & Tulip', color: '#ffb3cf', pays: 3 },
    { id: 'sky', name: 'Sky & Hydra', color: '#a9d8ff', pays: 4 },
    { id: 'honey', name: 'Honey & Sunny', color: '#ffd96b', pays: 7 },
    { id: 'night', name: 'Midnight & Star', color: '#6b5a91', pays: 11 },
  ],
  // Spell SWIZZY with six wins, spin this once. w = weight.
  wheel: [
    { w: 20, coins: 5000, label: '5,000', color: '#ff8fb1' },
    { w: 12, boosters: { hammer: 25, shuffle: 25, swap: 25 }, label: 'Tools ×25', color: '#8fd3ff' },
    { w: 18, coins: 10000, label: '10,000', color: '#ffe066' },
    { w: 10, boosters: { swan: 10 }, label: 'Swans ×10', color: '#ffffff' },
    { w: 14, coins: 20000, label: '20,000', color: '#8fe3c0' },
    { w: 8, boosters: { avalanche: 5 }, label: 'Cats ×5', color: '#ffb877' },
    { w: 14, coins: 30000, label: '30,000', color: '#d3b6ff' },
    { w: 4, coins: 100000, label: '100,000', color: '#ff5d9e' },
  ],
};
