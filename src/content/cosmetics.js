// Cosmetic catalogue (renderer-independent). The 3D look of each item lives in view/three/wardrobe.js.
// Outfits are bought per cat: Oreo and Pixie each have their own wardrobe.

// Each cat has her/his own wardrobe: Pixie's is girly, Oreo's is boyish. Item ids are builder names in wardrobe.js.
const o = (slot, id, name, price) => ({ slot, id, name, price });
export const WARDROBE = {
  pixie: [
    o('head', 'bow', 'Big bow', 300), o('head', 'beret', 'Beret', 350), o('head', 'earmuffs', 'Earmuffs', 400), o('head', 'flowers', 'Flower crown', 500),
    o('head', 'strawberry', 'Strawberry hat', 600), o('head', 'sunhat', 'Sun hat', 650), o('head', 'bunny', 'Bunny ears', 800), o('head', 'pwitch', 'Pink witch hat', 900),
    o('head', 'princess', 'Princess hat', 1200), o('head', 'unicorn', 'Unicorn horn', 1500), o('head', 'halo', 'Halo', 1500), o('head', 'tiara', 'Tiara', 2500),
    o('face', 'cheeks', 'Heart stickers', 300), o('face', 'lilac', 'Sparkle specs', 450), o('face', 'cateye', 'Cat-eye glasses', 600), o('face', 'hearts', 'Heart glasses', 700),
    o('face', 'stars', 'Star glasses', 700), o('face', 'mask', 'Masquerade mask', 1100),
    o('neck', 'pbell', 'Pink bell collar', 250), o('neck', 'choker', 'Heart choker', 400), o('neck', 'pscarf', 'Pink scarf', 500), o('neck', 'lei', 'Flower lei', 600),
    o('neck', 'ruff', 'Frilly collar', 700), o('neck', 'pearls', 'Pearls', 1000),
    o('back', 'balloon', 'Heart balloon', 500), o('back', 'bunnypack', 'Bunny backpack', 700), o('back', 'tutu', 'Tutu', 900), o('back', 'butterfly', 'Butterfly wings', 1300),
    o('back', 'fairy', 'Fairy wings', 1600), o('back', 'angel', 'Angel wings', 2200),
  ],
  oreo: [
    o('head', 'party', 'Party hat', 300), o('head', 'cap', 'Baseball cap', 350), o('head', 'beanie', 'Beanie', 400), o('head', 'santa', 'Santa hat', 600),
    o('head', 'chef', 'Chef hat', 600), o('head', 'propeller', 'Propeller cap', 700), o('head', 'cowboy', 'Cowboy hat', 800), o('head', 'pirate', 'Pirate hat', 900),
    o('head', 'viking', 'Viking helmet', 1100), o('head', 'wizard', 'Wizard hat', 1300), o('head', 'tophat', 'Top hat', 1500), o('head', 'crown', 'Royal crown', 2500),
    o('face', 'shades', 'Cool shades', 400), o('face', 'round', 'Round specs', 400), o('face', 'stache', 'Moustache', 600), o('face', 'goggles', 'Goggles', 650),
    o('face', 'eyepatch', 'Eye patch', 700), o('face', 'aviators', 'Aviators', 900), o('face', 'monocle', 'Monocle', 1000),
    o('neck', 'bell', 'Bell collar', 250), o('neck', 'bowtie', 'Bow tie', 350), o('neck', 'bandana', 'Bandana', 400), o('neck', 'scarf', 'Cosy scarf', 500),
    o('neck', 'tie', 'Necktie', 600), o('neck', 'medal', 'Gold medal', 1200),
    o('back', 'starballoon', 'Star balloon', 500), o('back', 'backpack', 'Backpack', 600), o('back', 'guitar', 'Guitar', 1000), o('back', 'batwings', 'Bat wings', 1300),
    o('back', 'cape', 'Hero cape', 1500), o('back', 'jetpack', 'Jetpack', 2200),
  ],
};
export const OUTFIT_SLOTS = [['head', 'Hats'], ['face', 'Glasses'], ['neck', 'Neckwear'], ['back', 'Back']];
/** Drop any worn item that isn't in this cat's wardrobe (old saves). */
export function cleanOutfit(who, fit) {
  for (const [slot] of OUTFIT_SLOTS) if (fit[slot] && !WARDROBE[who].some((x) => x.id === fit[slot] && x.slot === slot)) fit[slot] = null;
  return fit;
}

export const PLATES = [
  { id: 'cream',    name: 'Cream',     dish: 0xf3e2c4, rim: 0xd9835a, price: 0 },
  { id: 'blush',    name: 'Blush',     dish: 0xffe1ea, rim: 0xff5c8a, price: 600 },
  { id: 'mint',     name: 'Mint',      dish: 0xdcf6e8, rim: 0x2fae6a, price: 600 },
  { id: 'willow',   name: 'Willow',    dish: 0xeef3fb, rim: 0x2f5aa8, price: 800 },
  { id: 'lavender', name: 'Lavender',  dish: 0xece3ff, rim: 0x8a5cf6, price: 800 },
  { id: 'peach',    name: 'Peach',     dish: 0xffe3cc, rim: 0xff8c42, price: 800 },
  { id: 'golden',   name: 'Golden',    dish: 0xfff3d6, rim: 0xd4a017, price: 2000 },
  { id: 'midnight', name: 'Midnight',  dish: 0x3a3456, rim: 0xffd23f, price: 2500 },
];

// Scenes: the first five are free; the rest are bought in the shop.
export const SCENE_PRICES = { candy: 1200, lagoon: 1200, sakura: 1500, autumn: 1500, snow: 1800, golden: 2000, starry: 2500, arcade: 3000 };

export const cosmeticDefaults = () => ({ owned: {}, oreo: { head: null, face: null, neck: null, back: null }, pixie: { head: null, face: null, neck: null, back: null }, plate: 'cream' });
