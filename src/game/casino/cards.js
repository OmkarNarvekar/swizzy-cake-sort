// Playing cards. A card is { r: 1..13 (ace..king), s: 0..3 (spade, heart, diamond, club) }.
export function createShoe(rng, decks = 1) {
  const cards = [];
  for (let d = 0; d < decks; d++) for (let s = 0; s < 4; s++) for (let r = 1; r <= 13; r++) cards.push({ r, s });
  return {
    draw() {
      const i = rng.int(cards.length), c = cards[i];
      cards[i] = cards[cards.length - 1]; cards.pop();
      return c;
    },
  };
}
