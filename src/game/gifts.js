// One-time presents that arrive as letters on the start screen, oldest first. Each is paid once per save.
// To send another, add it at the end with a new id.
export const GIFTS = [
  {
    id: 'gold100k', coins: 100000,
    text: [
      'We heard some gold may have gone missing from the bakery. We looked under every cake and behind both swans.',
      'We’ve fixed the hole in the purse. To make up for anything you lost, here’s a present from us:',
    ],
    bye: 'Sorry about that, and happy baking!',
  },
  {
    id: 'gold2500k', coins: 2500000, boosters: 200,
    text: [
      'Sorry for all the trouble lately! We held a very serious meeting about it. There were snacks.',
      'We both agreed that you deserve a much bigger present:',
    ],
    bye: 'Thank you for being so patient with us!',
  },
];

/** The next letter this save hasn't collected, or undefined. */
export const nextGift = (save) => GIFTS.find((g) => !save.gifts?.[g.id]);

/** Pays the gift: its coins, plus its boosters of every kind. False if this save already had it. */
export function claimGift(save, gift) {
  if (save.gifts?.[gift.id]) return false;
  (save.gifts ||= {})[gift.id] = true;
  save.coins += gift.coins;
  if (gift.boosters) for (const k in save.boosters) save.boosters[k] += gift.boosters;
  return true;
}
