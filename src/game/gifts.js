// One-time presents that arrive as a letter on the start screen. Each is paid once per save.
export const GOLD_LETTER = { id: 'gold100k', coins: 100000 };

export const giftWaiting = (save, gift = GOLD_LETTER) => !save.gifts?.[gift.id];

/** Pays the gift. Returns the coins added, or 0 if this save already had it. */
export function claimGift(save, gift = GOLD_LETTER) {
  if (!giftWaiting(save, gift)) return 0;
  (save.gifts ||= {})[gift.id] = true;
  save.coins += gift.coins;
  return gift.coins;
}
