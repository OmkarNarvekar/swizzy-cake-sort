// Cosmetic catalogue (renderer-independent). The 3D look of each item lives in view/three/wardrobe.js.
// Outfits are bought per cat: Oreo and Pixie each have their own wardrobe.

export const OUTFITS = [
  // head
  { id: 'party',     slot: 'head', name: 'Party hat',     icon: '🥳', price: 300 },
  { id: 'bow',       slot: 'head', name: 'Big bow',       icon: '🎀', price: 300 },
  { id: 'sprout',    slot: 'head', name: 'Sprout',        icon: '🌱', price: 350 },
  { id: 'beanie',    slot: 'head', name: 'Beanie',        icon: '🧶', price: 400 },
  { id: 'flowers',   slot: 'head', name: 'Flower crown',  icon: '🌸', price: 500 },
  { id: 'chef',      slot: 'head', name: 'Chef hat',      icon: '👩‍🍳', price: 600 },
  { id: 'santa',     slot: 'head', name: 'Santa hat',     icon: '🎅', price: 600 },
  { id: 'propeller', slot: 'head', name: 'Propeller cap', icon: '🧢', price: 700 },
  { id: 'cowboy',    slot: 'head', name: 'Cowboy hat',    icon: '🤠', price: 800 },
  { id: 'witch',     slot: 'head', name: 'Witch hat',     icon: '🧙', price: 900 },
  { id: 'tophat',    slot: 'head', name: 'Top hat',       icon: '🎩', price: 1000 },
  { id: 'bunny',     slot: 'head', name: 'Bunny ears',    icon: '🐰', price: 1000 },
  { id: 'halo',      slot: 'head', name: 'Halo',          icon: '😇', price: 1500 },
  { id: 'crown',     slot: 'head', name: 'Royal crown',   icon: '👑', price: 2500 },
  // face
  { id: 'shades',    slot: 'face', name: 'Cool shades',   icon: '😎', price: 400 },
  { id: 'round',     slot: 'face', name: 'Round specs',   icon: '🤓', price: 400 },
  { id: 'hearts',    slot: 'face', name: 'Heart glasses', icon: '😍', price: 700 },
  { id: 'stars',     slot: 'face', name: 'Star glasses',  icon: '🤩', price: 700 },
  { id: 'monocle',   slot: 'face', name: 'Monocle',       icon: '🧐', price: 900 },
  { id: 'stache',    slot: 'face', name: 'Moustache',     icon: '👨', price: 600 },
  // neck
  { id: 'bell',      slot: 'neck', name: 'Bell collar',   icon: '🔔', price: 250 },
  { id: 'bowtie',    slot: 'neck', name: 'Bow tie',       icon: '🎗️', price: 350 },
  { id: 'bandana',   slot: 'neck', name: 'Bandana',       icon: '🧣', price: 400 },
  { id: 'scarf',     slot: 'neck', name: 'Cosy scarf',    icon: '🧣', price: 500 },
  { id: 'pearls',    slot: 'neck', name: 'Pearls',        icon: '📿', price: 900 },
  { id: 'medal',     slot: 'neck', name: 'Gold medal',    icon: '🥇', price: 1200 },
  { id: 'cape',      slot: 'neck', name: 'Hero cape',     icon: '🦸', price: 1500 },
];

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

export const cosmeticDefaults = () => ({ owned: {}, oreo: { head: null, face: null, neck: null }, pixie: { head: null, face: null, neck: null }, plate: 'cream' });
