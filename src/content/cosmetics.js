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
    // round 3: themed pieces
    o('head', 'antennae', 'Bee antennae', 200), o('head', 'bun', 'Ballet bun', 250), o('head', 'pcap', 'Pink cap', 300), o('head', 'pompom', 'Pom-pom beanie', 350),
    o('head', 'cowgirl', 'Cowgirl hat', 800), o('head', 'psombrero', 'Fiesta sombrero', 900), o('head', 'shellcrown', 'Shell crown', 1100), o('head', 'pringhat', 'Ringmistress hat', 1400),
    o('head', 'phelmet', 'Space helmet', 1800),
    o('face', 'peyeblack', 'Glitter stripes', 150), o('face', 'domino', 'Hero mask', 500), o('face', 'headset', 'Pop-star mic', 900),
    o('neck', 'pbandana', 'Pink bandana', 300), o('neck', 'mittens', 'Mittens', 350), o('neck', 'pmbow', 'Fiesta bow', 450), o('neck', 'pspacecollar', 'Space collar', 600),
    o('neck', 'shellnecklace', 'Shell necklace', 650), o('neck', 'pringcollar', 'Circus collar', 700),
    o('back', 'pbat', 'Pink bat', 400), o('back', 'maracas', 'Maracas', 600), o('back', 'ptails', 'Tail coat', 1000), o('back', 'beewings', 'Bee wings', 1100),
    o('back', 'poxypack', 'Space pack', 1200), o('back', 'broom', 'Witch broom', 1200), o('back', 'pcape', 'Hero cape', 1400), o('back', 'mertail', 'Mermaid tail', 2500),
    o('back', 'royalcape', 'Royal cape', 3000),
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
    // round 3: themed pieces
    o('head', 'sailor', 'Sailor cap', 350), o('head', 'headband', 'Ninja band', 400), o('head', 'explorer', 'Explorer hat', 650), o('head', 'mohawk', 'Rock mohawk', 700),
    o('head', 'deerstalker', 'Detective cap', 750), o('head', 'sombrero', 'Sombrero', 900), o('head', 'firehat', 'Fire helmet', 900), o('head', 'ringhat', 'Ringmaster hat', 1400),
    o('head', 'helmet', 'Space helmet', 1800), o('head', 'knight', 'Knight helmet', 2000), o('head', 'nemes', 'Pharaoh crown', 3500),
    o('face', 'eyeblack', 'Eye black', 150), o('face', 'ninjamask', 'Ninja mask', 450), o('face', 'snorkel', 'Snorkel', 700), o('face', 'ringstache', 'Curly moustache', 800),
    o('neck', 'anchorbib', 'Sailor bib', 400), o('neck', 'mbow', 'Mariachi bow', 450), o('neck', 'spikecollar', 'Spike collar', 550), o('neck', 'spacecollar', 'Space collar', 600),
    o('neck', 'binoculars', 'Binoculars', 600), o('neck', 'ringcollar', 'Circus collar', 700), o('neck', 'usekh', 'Pharaoh collar', 2200),
    o('back', 'bat', 'Baseball bat', 400), o('back', 'lifering', 'Life ring', 450), o('back', 'scroll', 'Secret scroll', 500), o('back', 'satchel', 'Explorer satchel', 500),
    o('back', 'cloak', 'Detective cloak', 900), o('back', 'scubatank', 'Scuba tank', 900), o('back', 'tails', 'Tail coat', 1000), o('back', 'firetank', 'Fire tank', 1100),
    o('back', 'oxypack', 'Space pack', 1200), o('back', 'shield', 'Knight shield', 1600), o('back', 'eguitar', 'Rock guitar', 1800), o('back', 'royalcape', 'Royal cape', 3000),
  ],
};

// Costume sets: themed looks that put on every piece at once. Buying a set unlocks the pieces you don't own yet, at 20% off.
const set = (id, name, head, face, neck, back) => ({ id, name, pieces: { head, face, neck, back } });
export const SETS = {
  pixie: [
    set('ballerina', 'Ballerina', 'bun', null, 'choker', 'tutu'), set('bee', 'Busy bee', 'antennae', 'cheeks', null, 'beewings'),
    set('snowday', 'Snow day', 'pompom', 'cheeks', 'mittens', null), set('cowgirl', 'Cowgirl', 'cowgirl', null, 'pbandana', null),
    set('pbaseball', 'Slugger', 'pcap', 'peyeblack', null, 'pbat'), set('fiesta', 'Fiesta', 'psombrero', null, 'pmbow', 'maracas'),
    set('pwitchy', 'Little witch', 'pwitch', null, 'pbell', 'broom'), set('popstar', 'Pop star', 'beret', 'headset', 'pearls', null),
    set('superhero', 'Superhero', null, 'domino', null, 'pcape'), set('fairy', 'Garden fairy', 'flowers', 'lilac', 'lei', 'fairy'),
    set('ringmistress', 'Ringmistress', 'pringhat', 'cheeks', 'pringcollar', 'ptails'), set('angel', 'Angel', 'halo', null, 'pearls', 'angel'),
    set('pastro', 'Astronaut', 'phelmet', null, 'pspacecollar', 'poxypack'), set('mermaid', 'Mermaid', 'shellcrown', null, 'shellnecklace', 'mertail'),
    set('unicorn', 'Unicorn dream', 'unicorn', 'stars', 'ruff', 'butterfly'), set('princess', 'Princess', 'princess', null, 'pearls', 'royalcape'),
  ],
  oreo: [
    set('baseball', 'Baseball star', 'cap', 'eyeblack', null, 'bat'), set('sailor', 'Sailor', 'sailor', null, 'anchorbib', 'lifering'),
    set('ninja', 'Ninja', 'headband', 'ninjamask', null, 'scroll'), set('pirate', 'Pirate', 'pirate', 'eyepatch', 'bandana', null),
    set('explorer', 'Explorer', 'explorer', 'round', 'binoculars', 'satchel'), set('scuba', 'Scuba diver', null, 'snorkel', null, 'scubatank'),
    set('detective', 'Detective', 'deerstalker', 'monocle', null, 'cloak'), set('gent', 'Gentleman', 'tophat', 'monocle', 'bowtie', null),
    set('mariachi', 'Mariachi', 'sombrero', 'stache', 'mbow', 'guitar'), set('firefighter', 'Firefighter', 'firehat', null, 'bandana', 'firetank'),
    set('rockstar', 'Rock star', 'mohawk', 'shades', 'spikecollar', 'eguitar'), set('ringmaster', 'Ringmaster', 'ringhat', 'ringstache', 'ringcollar', 'tails'),
    set('astro', 'Astronaut', 'helmet', null, 'spacecollar', 'oxypack'), set('knight', 'Knight', 'knight', null, 'medal', 'shield'),
    set('pharaoh', 'Pharaoh', 'nemes', null, 'usekh', 'royalcape'),
  ],
};
/** Coins still to pay for a set: the unowned pieces at 20% off (0 if you own it all). */
export function setPrice(who, st, owned) {
  let sum = 0;
  for (const id of Object.values(st.pieces)) if (id && !owned[who + ':' + id]) sum += WARDROBE[who].find((x) => x.id === id)?.price || 0;
  return Math.round(sum * 0.8 / 50) * 50;
}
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
