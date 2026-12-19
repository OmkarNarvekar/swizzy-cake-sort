// Flavour data. Adding a cake = adding a line here. Colours are hex numbers.
// topping: 'cookie' | 'cherry' | 'chips' | 'swirl' | 'berry' | 'nut' | 'drizzle' | 'sprinkles' | 'mint'
export const FLAVOURS = [
  { id: 'oreo',       name: "Oreo's Cookies & Cream", sponge: 0x3b2a26, frosting: 0xf6f1ea, topping: 'cookie', egg: 'oreo' },
  { id: 'pixie',      name: "Pixie's Orange Swirl",   sponge: 0xf4c27a, frosting: 0xff9f43, topping: 'swirl',  egg: 'pixie' },
  { id: 'strawberry', name: 'Strawberry Ripple',      sponge: 0xfbe3c4, frosting: 0xff7a93, topping: 'berry' },
  { id: 'mint',       name: 'Mint Choc Chip',         sponge: 0x6b4630, frosting: 0x9be8c8, topping: 'chips' },
  { id: 'blueberry',  name: 'Blueberry Cheesecake',   sponge: 0xf7e7c6, frosting: 0x8a8cf0, topping: 'berry' },
  { id: 'fudge',      name: 'Chocolate Fudge',        sponge: 0x5a3422, frosting: 0x8b5a3c, topping: 'drizzle' },
  { id: 'mango',      name: 'Mango Sorbet',           sponge: 0xfff0c2, frosting: 0xffc93c, topping: 'swirl' },
  { id: 'pistachio',  name: 'Pistachio Gelato',       sponge: 0xf4ead0, frosting: 0xb7d67a, topping: 'nut' },
  { id: 'caramel',    name: 'Salted Caramel',         sponge: 0xe9c99a, frosting: 0xd08a3a, topping: 'drizzle' },
  { id: 'cookie',     name: 'Cookie Dough',           sponge: 0xf1d9a8, frosting: 0xfff3dc, topping: 'chips' },
  { id: 'blackforest',name: 'Black Forest',           sponge: 0x4a2620, frosting: 0xfdf6f0, topping: 'cherry' },
  { id: 'vanilla',    name: 'Vanilla Bean Sundae',    sponge: 0xfff6dd, frosting: 0xfff1b8, topping: 'sprinkles' },
];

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
];
