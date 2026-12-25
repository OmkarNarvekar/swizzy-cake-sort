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
    // round 4: full-body outfits
    o('body', 'pjstars', 'Star pyjamas', 600), o('body', 'bunnysuit', 'Bunny onesie', 700), o('body', 'raincoat', 'Yellow raincoat', 700), o('body', 'sweaterheart', 'Heart sweater', 750),
    o('body', 'ballet', 'Ballet leotard', 800), o('body', 'ladybug', 'Ladybug suit', 850), o('body', 'beesuit', 'Bumblebee suit', 850), o('body', 'pumpkin', 'Pumpkin suit', 900),
    o('body', 'snowsuit', 'Snow suit', 900), o('body', 'cheer', 'Cheerleader', 950), o('body', 'sailordress', 'Sailor dress', 1000), o('body', 'hula', 'Hula skirt', 1000),
    o('body', 'dinosuit', 'Dino onesie', 1100), o('body', 'kimono', 'Kimono', 1200), o('body', 'strawdress', 'Strawberry dress', 1200), o('body', 'sunflower', 'Sunflower dress', 1300),
    o('body', 'unicornsuit', 'Unicorn onesie', 1400), o('body', 'fairydress', 'Fairy dress', 1500), o('body', 'witchdress', 'Witch dress', 1500), o('body', 'mrsclaus', 'Mrs Claus dress', 1600),
    o('body', 'mermaidsuit', 'Mermaid suit', 1800), o('body', 'pastrosuit', 'Pink spacesuit', 2000), o('body', 'gown_ice', 'Ice-queen gown', 2500), o('body', 'gown_pink', 'Princess gown', 3000),
    o('body', 'wedding', 'Wedding dress', 4000),
    o('head', 'psanta', 'Holly Santa hat', 600), o('head', 'veil', 'Bridal veil', 1500),
    // synthetics and the AI wedding
    o('head', 'pcyberplate', 'Cyborg faceplate', 1200), o('body', 'pcyborg', 'Cyborg body', 2600),
    o('head', 'phoenixcrown', 'Phoenix crown', 1600), o('back', 'agenthalo', 'Halo of 17 agents', 1200), o('body', 'aibride', 'Red wedding robe', 3000),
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
    // round 4: full-body outfits
    o('body', 'pjstripes', 'Stripy pyjamas', 600), o('body', 'hoodie', 'Cosy hoodie', 650), o('body', 'raincoatb', 'Blue raincoat', 700), o('body', 'jersey', 'Football jersey', 750),
    o('body', 'karate', 'Karate gi', 800), o('body', 'overalls', 'Dungarees', 800), o('body', 'cowsuit', 'Cow onesie', 850), o('body', 'penguin', 'Penguin suit', 900),
    o('body', 'hawaiian', 'Hawaiian shirt', 900), o('body', 'tigersuit', 'Tiger onesie', 1000), o('body', 'sharksuit', 'Shark onesie', 1100), o('body', 'dinosuitg', 'Dino onesie', 1100),
    o('body', 'chefcoat', 'Chef jacket', 1100), o('body', 'doctor', 'Doctor coat', 1200), o('body', 'lederhosen', 'Lederhosen', 1200), o('body', 'scubasuit', 'Wetsuit', 1300),
    o('body', 'mummy', 'Mummy wraps', 1300), o('body', 'superhero', 'Superhero suit', 1500), o('body', 'santasuit', 'Santa suit', 1600), o('body', 'piratecoat', 'Pirate coat', 1700),
    o('body', 'vampire', 'Vampire suit', 1800), o('body', 'spacesuit', 'Spacesuit', 2000), o('body', 'tux', 'Tuxedo', 2200), o('body', 'knightarmor', 'Knight armour', 2800),
    o('body', 'groom', 'Wedding suit', 3000), o('body', 'prince', 'Prince outfit', 3500),
    // mermaid: matches Pixie's
    o('head', 'coralcrown', 'Coral crown', 1100), o('neck', 'seashell', 'Seashell pendant', 650), o('body', 'mermaidtail', 'Mermaid tail', 2500),
    // synthetics and the AI wedding
    o('head', 'cyberplate', 'Cyborg faceplate', 1200), o('body', 'cyborg', 'Cyborg body', 2600),
    o('head', 'groomhat', 'Red groom hat', 1600), o('back', 'agenthalo', 'Halo of 17 agents', 1200), o('body', 'aigroom', 'Red wedding robe', 3000),
  ],
};

// Costume sets: themed looks that put on every piece at once. Buying a set unlocks the pieces you don't own yet, at 20% off.
const set = (id, name, head, face, neck, back, body = null) => ({ id, name, pieces: { body, head, face, neck, back } });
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
    set('cyborg', 'Cyborg', 'pcyberplate', null, null, null, 'pcyborg'), set('aiwedding', 'AI wedding', 'phoenixcrown', null, null, 'agenthalo', 'aibride'),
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
    set('mermaid', 'Mermaid', 'coralcrown', null, 'seashell', null, 'mermaidtail'),
    set('cyborg', 'Cyborg', 'cyberplate', null, null, null, 'cyborg'), set('aiwedding', 'AI wedding', 'groomhat', null, null, 'agenthalo', 'aigroom'),
  ],
};
/** Coins still to pay for a set: the unowned pieces at 20% off (0 if you own it all). */
export function setPrice(who, st, owned) {
  let sum = 0;
  for (const id of Object.values(st.pieces)) if (id && !owned[who + ':' + id]) sum += WARDROBE[who].find((x) => x.id === id)?.price || 0;
  return Math.round(sum * 0.8 / 50) * 50;
}
export const OUTFIT_SLOTS = [['body', 'Outfits'], ['head', 'Hats'], ['face', 'Glasses'], ['neck', 'Neckwear'], ['back', 'Back']];

// Couples: matching looks for both cats. Buying unlocks every missing piece for both at 25% off.
const look = (body, head, face, neck, back) => ({ body, head, face, neck, back });
export const COUPLES = [
  { id: 'royals', name: 'Prince & Princess', pixie: look('gown_pink', 'tiara', null, 'pearls', null), oreo: look('prince', 'crown', null, null, 'royalcape') },
  { id: 'wedding', name: 'Just married', pixie: look('wedding', 'veil', null, 'pearls', null), oreo: look('groom', 'tophat', null, 'bowtie', null) },
  { id: 'space', name: 'Space cadets', pixie: look('pastrosuit', 'phelmet', null, null, 'poxypack'), oreo: look('spacesuit', 'helmet', null, null, 'oxypack') },
  { id: 'claus', name: 'Mr & Mrs Claus', pixie: look('mrsclaus', 'psanta', null, null, null), oreo: look('santasuit', 'santa', 'stache', null, null) },
  { id: 'dinos', name: 'Dino pals', pixie: look('dinosuit', null, 'cheeks', null, null), oreo: look('dinosuitg', null, null, null, null) },
  { id: 'beach', name: 'Beach day', pixie: look('hula', 'sunhat', null, 'lei', null), oreo: look('hawaiian', 'cap', 'shades', null, 'lifering') },
  { id: 'spooky', name: 'Spooky night', pixie: look('witchdress', 'pwitch', null, null, 'broom'), oreo: look('vampire', null, null, null, 'batwings') },
  { id: 'sleepover', name: 'Sleepover', pixie: look('pjstars', 'earmuffs', null, null, 'bunnypack'), oreo: look('pjstripes', 'beanie', null, null, null) },
  { id: 'heroes', name: 'Super duo', pixie: look('cheer', null, 'domino', null, 'pcape'), oreo: look('superhero', null, null, null, 'cape') },
  { id: 'winter', name: 'Snow buddies', pixie: look('snowsuit', 'pompom', null, 'pscarf', null), oreo: look('penguin', 'beanie', null, 'scarf', null) },
  { id: 'mermaids', name: 'Under the sea', pixie: look('mermaidsuit', 'shellcrown', null, null, null), oreo: look('mermaidtail', 'coralcrown', null, 'seashell', null) },
  { id: 'synthetics', name: 'Synthetics', pixie: look('pcyborg', 'pcyberplate', null, null, null), oreo: look('cyborg', 'cyberplate', null, null, null) },
  { id: 'aiwedding', name: 'AI wedding', pixie: look('aibride', 'phoenixcrown', null, null, 'agenthalo'), oreo: look('aigroom', 'groomhat', null, null, 'agenthalo') },
];
/** Coins still to pay for a couple look: both cats' missing pieces at 25% off. */
export function couplePrice(cp, owned) {
  let sum = 0;
  for (const who of ['pixie', 'oreo']) for (const id of Object.values(cp[who])) if (id && !owned[who + ':' + id]) sum += WARDROBE[who].find((x) => x.id === id)?.price || 0;
  return Math.round(sum * 0.75 / 50) * 50;
}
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

// Board mats: the playing board and tray shelf. pattern is multiplied over the colour.
export const BOARDS = [
  { id: 'wood',     name: 'Oak',          slab: 0x94512a, shelf: 0x7a4220, disc: 0x8a4e25, price: 0, sw: '#94512a' },
  { id: 'cherry',   name: 'Cherry wood',  slab: 0x9a3440, shelf: 0x7a2632, disc: 0x822a36, price: 800, sw: '#9a3440' },
  { id: 'mint',     name: 'Mint',         slab: 0x5fbf9a, shelf: 0x3f9a78, disc: 0x4aa684, price: 900, sw: '#5fbf9a' },
  { id: 'lavender', name: 'Lavender',     slab: 0xb58bff, shelf: 0x9a6ff0, disc: 0x9f78f5, price: 900, sw: '#b58bff' },
  { id: 'candy',    name: 'Candy stripe', slab: 0xff8fb1, shelf: 0xf0709a, disc: 0xf2789f, pattern: 'stripes', ink: '#ffd0dd', price: 1200, sw: 'repeating-linear-gradient(0deg,#ff8fb1 0 8px,#ffd0dd 8px 16px)' },
  { id: 'picnic',   name: 'Picnic',       slab: 0xffffff, shelf: 0xffe0e0, disc: 0xff9aa6, pattern: 'checks', ink: '#ff5a6e', price: 1200, sw: 'repeating-conic-gradient(#ff8c9a 0 25%,#fff 0 50%) 0 0/16px 16px' },
  { id: 'chocolate',name: 'Chocolate',    slab: 0x5a3220, shelf: 0x4a2818, disc: 0x4a2a1a, pattern: 'dots', ink: '#8a5a40', price: 1400, sw: '#5a3220' },
  { id: 'marble',   name: 'Marble',       slab: 0xf2eef6, shelf: 0xe2dcea, disc: 0xd8d2e2, pattern: 'veins', ink: '#b9b0c8', price: 1800, sw: '#efeaf4' },
  { id: 'ocean',    name: 'Ocean',        slab: 0x2f6fe0, shelf: 0x2558c0, disc: 0x2a62cc, pattern: 'dots', ink: '#5d93f0', price: 1800, sw: '#2f6fe0' },
  { id: 'starry',   name: 'Starry',       slab: 0x2a2a5a, shelf: 0x1f1f48, disc: 0x23234e, pattern: 'stars', ink: '#ffe58a', price: 2500, sw: '#2a2a5a' },
  { id: 'gold',     name: 'Gold',         slab: 0xd4a017, shelf: 0xb8860b, disc: 0xc29014, metal: true, price: 4000, sw: 'linear-gradient(135deg,#ffe58a,#d4a017)' },
];

// Scenes: the first five are free; the rest are bought in the shop.
export const SCENE_PRICES = { meadow: 1500, clover: 1500, fairy: 2200, firefly: 2500, lavfield: 2000, swanlake: 2800, cloud: 2600, icecream: 3000, catnip: 2400, candy: 1200, lagoon: 1200, sakura: 1500, autumn: 1500, snow: 1800, golden: 2000, starry: 2500, arcade: 3000 };

export const cosmeticDefaults = () => ({ owned: {}, oreo: { body: null, head: null, face: null, neck: null, back: null }, pixie: { body: null, head: null, face: null, neck: null, back: null }, plate: 'cream', board: 'wood' });
