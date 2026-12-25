// Flavour data. Adding a cake = adding a line here. Colours are hex numbers.
// topping: 'cookie' | 'cherry' | 'chips' | 'swirl' | 'berry' | 'nut' | 'drizzle' | 'sprinkles' | 'mint'
// yellow: left out of easy mode (Omi's call).
export const FLAVOURS = [
  // Oreo & Pixie's cakes are always in the mix (they trigger easter eggs).
  { id: 'oreo',       name: "Oreo's Cookies & Cream", sponge: 0x2a1c18, frosting: 0xd7d2cc, topping: 'cookie', egg: 'oreo' },
  { id: 'pixie',      name: "Pixie's Orange Swirl",   sponge: 0xffc46b, frosting: 0xff8a1f, topping: 'swirl',  egg: 'pixie' },
  // The rest rotate in during a run, in this order (neighbours kept visually distinct).
  { id: 'strawberry', name: 'Strawberry Ripple',      sponge: 0xffe1c8, frosting: 0xff4f7b, topping: 'berry' },
  { id: 'mint',       name: 'Mint Choc Chip',         sponge: 0x5a3522, frosting: 0x4fe3ad, topping: 'chips' },
  { id: 'blueberry',  name: 'Blueberry Cheesecake',   sponge: 0xfff0cc, frosting: 0x5b63ff, topping: 'berry' },
  { id: 'mango',      name: 'Mango Sorbet',           sponge: 0xfff2b8, frosting: 0xffc400, topping: 'swirl', yellow: true },
  { id: 'ube',        name: 'Ube Dream',              sponge: 0xc9a8f0, frosting: 0x9b4dff, topping: 'swirl' },
  { id: 'pistachio',  name: 'Pistachio Gelato',       sponge: 0xf4ead0, frosting: 0x96d13a, topping: 'nut' },
  { id: 'raspberry',  name: 'Raspberry Ripple',       sponge: 0xffe8ee, frosting: 0xe0145a, topping: 'berry' },
  { id: 'bubblegum',  name: 'Bubblegum Blast',        sponge: 0xffd1ea, frosting: 0x38cfff, topping: 'sprinkles' },
  { id: 'lemon',      name: 'Lemon Meringue',         sponge: 0xfff4a8, frosting: 0xfff04d, topping: 'swirl', yellow: true },
  { id: 'fudge',      name: 'Chocolate Fudge',        sponge: 0x4a2616, frosting: 0x7a3f22, topping: 'drizzle' },
  { id: 'redvelvet',  name: 'Red Velvet',             sponge: 0xc8102e, frosting: 0xfffaf2, topping: 'berry' },
  { id: 'funfetti',   name: 'Funfetti Party',         sponge: 0xfff6e0, frosting: 0xff6ec7, topping: 'sprinkles' },
  { id: 'matcha',     name: 'Matcha Latte',           sponge: 0xe3efc0, frosting: 0x4f9a2a, topping: 'nut' },
  { id: 'peach',      name: 'Peach Melba',            sponge: 0xffe0c2, frosting: 0xff7f5c, topping: 'swirl' },
  { id: 'coconut',    name: 'Coconut Lime',           sponge: 0xfffdf5, frosting: 0x7cf2c8, topping: 'sprinkles' },
  { id: 'caramel',    name: 'Salted Caramel',         sponge: 0xe9c99a, frosting: 0xe0701a, topping: 'drizzle' },
  { id: 'cookie',     name: 'Cookie Dough',           sponge: 0xe2b56b, frosting: 0xffe2a8, topping: 'chips' },
  { id: 'blackforest',name: 'Black Forest',           sponge: 0x3d1d18, frosting: 0xfff6f0, topping: 'cherry' },
  { id: 'tiramisu',   name: 'Tiramisu',               sponge: 0xf0dcb4, frosting: 0x8a5233, topping: 'drizzle' },
  { id: 'vanilla',    name: 'Vanilla Bean Sundae',    sponge: 0xfff6dd, frosting: 0xfff0a0, topping: 'sprinkles', yellow: true },
  // Rare visitors: very occasionally a plate of these drops in; bake one for a big bonus.
  { id: 'rainbow',    name: 'Rainbow Dream',          sponge: 0xffffff, frosting: 0xff7ad9, topping: 'rainbow', rare: true },
  { id: 'galaxy',     name: 'Galaxy Swirl',           sponge: 0x2a1b5c, frosting: 0x7b3cff, topping: 'star',    rare: true },
  { id: 'swan',       name: 'Swan Lake Meringue',     sponge: 0xfffdf8, frosting: 0xf4f7ff, topping: 'feather', rare: true },
  // Seasonal: only in the mix on their days.
  { id: 'gingerbread',name: 'Gingerbread Spice',      sponge: 0xa8642c, frosting: 0xfff4e6, topping: 'holly',   season: 'christmas' },
  { id: 'candycane',  name: 'Candy Cane Crush',       sponge: 0xffffff, frosting: 0xff3355, topping: 'cane',    season: 'christmas' },
  { id: 'birthday',   name: "Swizzy's Birthday Cake", sponge: 0xfff1d6, frosting: 0xff9ecf, topping: 'candle',  season: 'birthday' },
];

/** Which seasonal event is on today (local date). Her birthday is 29 May. */
export function seasonOf(d = new Date()) {
  const m = d.getMonth() + 1, day = d.getDate();
  if (m === 5 && day === 29) return 'birthday';
  if (m === 12) return 'christmas';
  return null;
}

export const FLAVOUR = Object.fromEntries(FLAVOURS.map((f) => [f.id, f]));

// Special stamps shown in the Cake Book.
export const STAMPS = [
  { id: 'egg:oreo', name: "Oreo's Secret", hint: 'Bake an Oreo cake…' },
  { id: 'egg:pixie', name: 'Pixie Zoomies', hint: 'Bake a Pixie cake…' },
  { id: 'egg:hat', name: 'Cake Hat Oreo', hint: 'Very rare. Very dapper.' },
  { id: 'wild', name: 'Sundae Surprise', hint: 'Use a sundae slice' },
  { id: 'gold', name: 'Golden Swan', hint: 'Bake a golden swan cake' },
  { id: 'swizzy', name: 'S·W·I·Z·Z·Y', hint: 'Light the whole sign' },
  { id: 'fever3', name: 'Triple Fever', hint: 'Spell SWIZZY 3 times in one run' },
  { id: 'combo5', name: 'Chain Baker', hint: 'Hit a x5 combo' },
  { id: 'slot', name: 'Trapdoor Jackpot', hint: '???' },
  { id: 'clubwheel', name: 'Cake Wheel', hint: '???' },
  { id: 'derby', name: 'Swan Derby', hint: '???' },
  { id: 'jar', name: 'Jackpot Jar', hint: '???' },
  { id: 'rare', name: 'Rare Visitor', hint: 'Bake a rare cake' },
  { id: 'rescue', name: 'Saved by a Paw', hint: 'Get rescued by a cat' },
  { id: 'love', name: 'A Little Note', hint: 'Spell SWIZZY 10 times' },
  { id: 'bday', name: 'Birthday Girl', hint: 'Play on a very special day' },
];
