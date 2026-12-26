// v1 renderer: soft 3D bakery with Three.js. Implements the View contract (see ../View.js).
import * as THREE from 'three';
import { tween, to, ease, wait, slowMo } from '../../core/tween.js';
import { sfx } from '../../core/audio.js';
import { CONFIG } from '../../content/config.js';
import { FLAVOUR } from '../../content/flavours.js';
import * as M from './models.js';
import { seat, inARow } from '../seating.js';
import { createComicPass } from './comic.js';
import { CAT_ACTS } from './catActs.js';
import { dressCat, animateOutfit } from './wardrobe.js';
const CAT_PAL = { oreo: { fur: 0x232228, white: 0xfdfbf7 }, pixie: { fur: 0xe8893a, white: 0xfffaf2, patch: 0x3a2618, earTip: 0x2a1c14, tailTip: 0x3a2618 } };
const STYLE_KEY = () => M.STYLE;
import { createParticles } from './particles.js';
import * as F from './flowers.js';
import * as TW from './twists.js';
import * as D from './decor.js';
import { createTrapdoor } from './trapdoor.js';

const { cols, rows } = CONFIG.board;
const S = M.CELL;
const SZ = M.CELL * 1.16; // rows a little further apart: uses the tall phone screen
const BW = cols * S + 0.34;
const BD = rows * SZ + 0.34;
const TRAY_Z = BD / 2 + 1.2;
const STREAM_Z = -BD / 2 - 1.55;
const GROUND_Y = -0.26;
const key = ([c, r]) => c + ',' + r;

// Scene themes (picked in Settings). pattern: optional tiled ground texture.
export const THEMES = {
  sunset:  { name: 'Sunset', bg: 0xff9e7a, ground: 0xffb38a, water: 0x4fb8e0, css: 'linear-gradient(180deg,#ff8a7a,#ffc48a)' },
  picnic:  { name: 'Picnic', bg: 0x8fd6ff, ground: 0xffffff, water: 0x3fa9e0, pattern: 'gingham', css: '#8fd6ff' },
  twilight:{ name: 'Twilight', bg: 0x3a2a63, ground: 0x4a3580, water: 0x5a72d6, css: 'linear-gradient(180deg,#2c2152,#4a3580)' },
  sky:     { name: 'Sky', bg: 0x7cc8ff, ground: 0x9fd8ff, water: 0x4f9fe0, css: '#7cc8ff' },
  teal:    { name: 'Teal', bg: 0x24505a, ground: 0x2b5d66, water: 0x3fa6bf, css: '#24505a' },
  // shop scenes
  candy:   { name: 'Candy', bg: 0xffc6e0, ground: 0xfff0f6, water: 0x6fd0ff, pattern: 'dots', ink: '#ff8fb1', css: 'linear-gradient(180deg,#ffb3d4,#ffe0ee)', premium: true },
  lagoon:  { name: 'Lagoon', bg: 0x5fd6e8, ground: 0xfff0c4, water: 0x1fa8d6, pattern: 'dots', ink: '#f2dca0', css: 'linear-gradient(180deg,#4fd0e6,#bff3f7)', premium: true },
  sakura:  { name: 'Sakura', bg: 0xffd6e5, ground: 0xfff6f9, water: 0x7cc8ff, pattern: 'petals', ink: '#ffb3c8', css: 'linear-gradient(180deg,#ffc2d8,#fff0f5)', premium: true },
  autumn:  { name: 'Autumn', bg: 0xffb46b, ground: 0xf3c27e, water: 0x3f9fc7, pattern: 'petals', ink: '#e0763a', css: 'linear-gradient(180deg,#ff9e5a,#ffd39a)', premium: true },
  snow:    { name: 'Snow Day', bg: 0xcfe9ff, ground: 0xffffff, water: 0x7cc0f0, pattern: 'dots', ink: '#cfe3f7', css: 'linear-gradient(180deg,#b9dcff,#f2f9ff)', premium: true },
  golden:  { name: 'Golden Hour', bg: 0xffc46b, ground: 0xffe2a3, water: 0x4fb8e0, css: 'linear-gradient(180deg,#ffb04f,#ffe6a8)', premium: true },
  starry:  { name: 'Starry Night', bg: 0x1b1f4a, ground: 0x2a3170, water: 0x4a6cff, pattern: 'stars', ink: '#ffe9a0', css: 'linear-gradient(180deg,#141838,#2a3170)', premium: true },
  // grassy & creative scenes (shop)
  meadow:  { name: 'Spring Meadow', bg: 0xbfeaff, ground: 0x7fcf6a, water: 0x3fa9e0, pattern: 'blades', ink: '#5fb84f', decor: 'meadow', css: 'linear-gradient(180deg,#a8e2ff,#8fd67a)', premium: true },
  clover:  { name: 'Clover Field', bg: 0xd6f5c8, ground: 0x6cc35a, water: 0x4fb8e0, pattern: 'clover', ink: '#4fa845', decor: 'clover', css: 'linear-gradient(180deg,#d6f5c8,#6cc35a)', premium: true },
  fairy:   { name: 'Fairy Glade', bg: 0x2f5a46, ground: 0x3f7a4e, water: 0x5fd3c8, pattern: 'moss', ink: '#336b42', decor: 'mushrooms', css: 'linear-gradient(180deg,#24473a,#4f8a5c)', premium: true },
  firefly: { name: 'Firefly Night', bg: 0x14233a, ground: 0x24493a, water: 0x2f5fa0, pattern: 'blades', ink: '#1d3d30', decor: 'fireflies', css: 'linear-gradient(180deg,#0f1a2e,#24493a)', premium: true },
  lavfield:{ name: 'Lavender Fields', bg: 0xe6d9ff, ground: 0x8fbf6a, water: 0x7c9cff, pattern: 'rows', ink: '#7aa85a', decor: 'lavender', css: 'linear-gradient(180deg,#e6d9ff,#a78bdb)', premium: true },
  swanlake:{ name: 'Swan Lake', bg: 0x9fc4e8, ground: 0x9fd48a, water: 0x2f7fc4, pattern: 'blades', ink: '#86c070', decor: 'lilypads', swans: 2, css: 'linear-gradient(180deg,#9fc4e8,#3f8fd0)', premium: true },
  cloud:   { name: 'Cloud Kingdom', bg: 0xc9d8ff, ground: 0xf4f0ff, water: 0xffb3d4, pattern: 'clouds', ink: '#e0e8ff', decor: 'clouds', css: 'linear-gradient(180deg,#b9c8ff,#fff0fa)', premium: true },
  icecream:{ name: 'Ice Cream Land', bg: 0xffe0ef, ground: 0xb8f0dc, water: 0x7a4a2a, pattern: 'sprinkles', ink: '#ff5c8a', decor: 'icecream', css: 'linear-gradient(180deg,#ffd0e6,#b8f0dc)', premium: true },
  catnip:  { name: 'Catnip Garden', bg: 0xffe9c4, ground: 0x9fd47a, water: 0x4fb8e0, pattern: 'paws', ink: '#86bf64', decor: 'yarn', css: 'linear-gradient(180deg,#ffe2b0,#9fd47a)', premium: true },
  arcade:  { name: 'Arcade', bg: 0x1a0f2e, ground: 0x2b1650, water: 0xff3d8b, pattern: 'grid', ink: '#2de2e6', css: 'linear-gradient(180deg,#12081f,#2b1650)', premium: true },
};
const patCache = new Map();
/** Simple repeating ground patterns for shop scenes. */
function patternTexture(kind, ink = '#ffffff') {
  const key = kind + ink;
  if (patCache.has(key)) return patCache.get(key);
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d');
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, 64, 64);
  x.fillStyle = ink; x.strokeStyle = ink;
  if (kind === 'dots') { [[16, 16], [48, 48]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b, 7, 0, Math.PI * 2); x.fill(); }); }
  else if (kind === 'petals') { [[16, 18, 0.6], [46, 44, -0.5]].forEach(([a, b, r]) => { x.save(); x.translate(a, b); x.rotate(r); x.beginPath(); x.ellipse(0, 0, 9, 5, 0, 0, Math.PI * 2); x.fill(); x.restore(); }); }
  else if (kind === 'stars') { x.fillStyle = '#ffffff'; x.fillRect(0, 0, 64, 64); x.fillStyle = ink; [[12, 14, 3], [44, 30, 2], [26, 50, 2.5], [56, 56, 1.5]].forEach(([a, b, r]) => { x.beginPath(); x.arc(a, b, r, 0, Math.PI * 2); x.fill(); }); }
  else if (kind === 'grid') { x.lineWidth = 3; x.strokeRect(0, 0, 64, 64); }
  else if (kind === 'stripes') { x.fillRect(0, 0, 64, 16); x.fillRect(0, 32, 64, 16); }
  else if (kind === 'checks') { x.globalAlpha = 0.55; x.fillRect(0, 0, 32, 64); x.fillRect(0, 0, 64, 32); }
  else if (kind === 'blades') { x.lineWidth = 2.5; x.lineCap = 'round'; [[8, 20], [22, 52], [40, 14], [54, 40], [30, 34]].forEach(([a, b], i) => { x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + 2, b - 6, a + (i % 2 ? 5 : -3), b - 11); x.moveTo(a + 3, b); x.lineTo(a + 6, b - 8); x.stroke(); }); }
  else if (kind === 'clover') { [[18, 18], [46, 44]].forEach(([a, b]) => { for (let k = 0; k < 3; k++) { const an = k * 2.1; x.beginPath(); x.arc(a + Math.cos(an) * 4.5, b + Math.sin(an) * 4.5, 4.5, 0, Math.PI * 2); x.fill(); } }); }
  else if (kind === 'moss') { for (let k = 0; k < 9; k++) { x.beginPath(); x.arc((k * 23) % 64, (k * 37) % 64, 3 + (k % 3) * 2, 0, Math.PI * 2); x.fill(); } }
  else if (kind === 'rows') { x.fillRect(0, 0, 64, 10); x.fillRect(0, 32, 64, 10); }
  else if (kind === 'clouds') { [[18, 22], [46, 48]].forEach(([a, b]) => { [[-6, 0, 7], [0, -3, 8], [7, 0, 6]].forEach(([dx, dy, r]) => { x.beginPath(); x.arc(a + dx, b + dy, r, 0, Math.PI * 2); x.fill(); }); }); }
  else if (kind === 'sprinkles') { const cs = ['#ff5c8a', '#5fd3ff', '#ffd23f', '#b48cff', '#ffffff']; x.lineWidth = 3; x.lineCap = 'round'; for (let k = 0; k < 9; k++) { x.strokeStyle = cs[k % cs.length]; const a = (k * 23) % 60 + 2, b = (k * 41) % 60 + 2, an = k * 1.3; x.beginPath(); x.moveTo(a, b); x.lineTo(a + Math.cos(an) * 6, b + Math.sin(an) * 6); x.stroke(); } }
  else if (kind === 'paws') { [[20, 24, 0.3], [46, 50, -0.4]].forEach(([a, b, r]) => { x.save(); x.translate(a, b); x.rotate(r); x.beginPath(); x.ellipse(0, 3, 5, 4, 0, 0, Math.PI * 2); x.fill(); [[-6, -4], [-2, -7], [2, -7], [6, -4]].forEach(([dx, dy]) => { x.beginPath(); x.arc(dx, dy, 2, 0, Math.PI * 2); x.fill(); }); x.restore(); }); }
  else if (kind === 'veins') { x.lineWidth = 2; x.beginPath(); x.moveTo(0, 20); x.bezierCurveTo(20, 10, 30, 40, 64, 30); x.moveTo(10, 64); x.bezierCurveTo(20, 44, 44, 60, 60, 40); x.stroke(); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(24, 24);
  patCache.set(key, t);
  return t;
}

function ginghamTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d');
  x.fillStyle = '#fff6f0'; x.fillRect(0, 0, 64, 64);
  x.fillStyle = 'rgba(255,90,110,.55)'; x.fillRect(0, 0, 32, 64); x.fillRect(0, 0, 64, 32);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(24, 24);
  t.magFilter = THREE.NearestFilter;
  return t;
}
export const cellPos = (c, r) => new THREE.Vector3((c - (cols - 1) / 2) * S, 0, (r - (rows - 1) / 2) * SZ);
const trayPos = (i) => new THREE.Vector3((i - 1) * 1.62, 0, TRAY_Z);
const lerp = (a, b, t) => a + (b - a) * t;
const TAU2 = Math.PI * 2;
/** Random act that wasn't played in the last few goes. */
function pickAct(list, u, key) {
  const recent = (u[key + 's'] ||= []);
  const fresh = list.filter((a) => !recent.includes(a.id));
  const a = (fresh.length ? fresh : list)[Math.floor(Math.random() * (fresh.length || list.length))];
  recent.push(a.id); if (recent.length > Math.min(8, list.length - 1)) recent.shift();
  return a;
}
// What the scene turns into during SWIZZY FEVER. Cakes keep their own light, so flavours stay easy to tell apart.
const FEVER = { bg: new THREE.Color(0x3b1470), ground: new THREE.Color(0x7a35b8), water: new THREE.Color(0xff4fa3), sky: 1.75, rim: 1.1 };
const RAINBOW = [0xff3d8b, 0x2de2e6, 0xffe066].map((c) => new THREE.Color(c));
const UP = new THREE.Vector3(0, 1, 0);
const MID = M.BISECT.clone().multiplyScalar(M.SLICE_R * 0.6);   // middle of a slice, from its tip

export class ThreeView {
  init(container) {
    this.container = container;
    this.insets = { top: 140, bottom: 110 };
    const r = (this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' }));
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.toneMapping = THREE.NeutralToneMapping;
    r.toneMappingExposure = 1.12;
    container.appendChild(r.domElement);
    this.comic = M.STYLE === 'comic' ? createComicPass(r) : null;

    const scene = (this.scene = new THREE.Scene());
    scene.background = new THREE.Color(0x24505a);
    scene.fog = new THREE.Fog(0x24505a, 26, 60);
    this.camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    this.camera.layers.enable(1);   // badges / hearts overlay layer
    this.camTarget = new THREE.Vector3(0, 0, 0.4);
    this.camBase = new THREE.Vector3();
    this.shake = 0; this.punch = 0;
    this.beating = 0;          // beats animating right now
    this.near = []; this.nudgeT = 0; this.nudged = 0;

    scene.add(this.skyLight = new THREE.HemisphereLight(0xfff6ec, 0xb89a88, 2.3));
    const sun = new THREE.DirectionalLight(0xfff8ef, 1.7);
    sun.position.set(0.6, 12, 5);   // near-overhead, so a cake looks the same in every cell
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 9, bottom: -9, near: 1, far: 30 });
    sun.shadow.radius = 4;
    sun.shadow.bias = -0.0015;
    scene.add(sun);

    const rim = new THREE.DirectionalLight(0xfff0d8, 0.7); // back light: bright edges make things pop
    rim.position.set(0, 7, -10);
    scene.add(rim); this.rimLight = rim;
    const fill = new THREE.DirectionalLight(0xffffff, 1.0);
    fill.position.set(0, 6, 12);
    scene.add(fill);
    this.buildScenery();
    this.particles = createParticles(scene);
    this.raycaster = new THREE.Raycaster();
    this.plates = new Map();   // plateId -> Group
    this.cellMap = new Map();  // "c,r" -> plateId
    this.tiles = new Map();    // "c,r" -> twist tile Group (kitten, frost, lock)
    this.tray = [null, null, null];
    this.drag = null;
    this.feverOn = false; this.feverK = 0; this.confettiT = 0;
    this.danger = 0;
    this.swanTimer = 6;
    this.resize();
    window.addEventListener('resize', () => this.resize());
    window.visualViewport?.addEventListener('resize', () => this.resize());
  }

  // ---------------- scenery ----------------
  buildScenery() {
    const s = this.scene;
    const ground = (this.ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: 0x2b5d66, roughness: 1 })));
    ground.rotation.x = -Math.PI / 2; ground.position.y = GROUND_Y; ground.receiveShadow = true;
    s.add(ground);
    this.outdoor = [ground];

    const slab = (this.slab = M.makeSlab(BW, BD, 0.14, 0x94512a));
    slab.position.y = -0.2;
    this.boardGroup = new THREE.Group(); s.add(this.boardGroup);
    this.boardGroup.add(slab);
    this.discs = new Map();
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const d = M.makeCellDisc();
      d.position.copy(cellPos(c, r)); d.position.y = 0.004;
      this.boardGroup.add(d); this.discs.set(key([c, r]), d);
    }
    const shelf = (this.shelf = M.makeSlab(5.3, 1.6, 0.08, 0x7a4220));
    shelf.position.set(0, -0.16, TRAY_Z);
    this.boardGroup.add(shelf);

    // stream for swan boats
    // Flat, cartoon water: unlit colour, darker banks, chunky white wave dashes.
    const water = (this.water = new THREE.Mesh(new THREE.PlaneGeometry(40, 1.5), new THREE.MeshBasicMaterial({ color: 0x4fb3d9 })));
    water.rotation.x = -Math.PI / 2; water.position.set(0, GROUND_Y + 0.01, STREAM_Z);
    s.add(water); this.outdoor.push(water);
    this.banks = [];
    for (const dz of [-0.8, 0.8]) {
      const bank = new THREE.Mesh(new THREE.PlaneGeometry(40, 0.12), new THREE.MeshBasicMaterial({ color: 0x2f7fa8 }));
      bank.rotation.x = -Math.PI / 2; bank.position.set(0, GROUND_Y + 0.015, STREAM_Z + dz);
      s.add(bank); this.banks.push(bank); this.outdoor.push(bank);
    }
    this.ripples = [];
    const dashMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    for (let i = 0; i < 9; i++) {
      const rp = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.07), dashMat);
      rp.rotation.x = -Math.PI / 2;
      rp.position.set(-10 + i * 2.4, GROUND_Y + 0.02, STREAM_Z + (i % 3 - 1) * 0.4);
      s.add(rp); this.ripples.push(rp); this.outdoor.push(rp);
    }
    // lights up while a plate can be tossed in
    const glow = (this.riverGlow = new THREE.Mesh(new THREE.PlaneGeometry(40, 1.5), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })));
    glow.rotation.x = -Math.PI / 2; glow.position.set(0, GROUND_Y + 0.025, STREAM_Z); glow.visible = false;
    s.add(glow);
    // reeds
    for (let i = 0; i < 8; i++) {
      const reed = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.5, 2, 6), M.mat(0x7cc47f));
      reed.position.set((i < 4 ? -1 : 1) * (3.2 + (i % 4) * 0.35), GROUND_Y + 0.25, STREAM_Z + 0.8 + (i % 2) * 0.2);
      reed.rotation.z = (i % 2 ? 0.15 : -0.12);
      s.add(reed); this.outdoor.push(reed);
    }

    this.buildFlowers();

    // the cats
    const catZ = -BD / 2 - 0.55;
    this.oreo = M.makeCat(CAT_PAL.oreo);
    this.pixie = M.makeCat(CAT_PAL.pixie);
    this.oreo.userData.home = new THREE.Vector3(-1.65, GROUND_Y, catZ);
    this.pixie.userData.home = new THREE.Vector3(1.65, GROUND_Y, catZ);
    for (const cat of [this.oreo, this.pixie]) {
      cat.position.copy(cat.userData.home);
      cat.scale.setScalar(0.78);
      cat.userData.baseScale = 0.78;
      cat.rotation.y = cat === this.oreo ? 0.25 : -0.25;
      cat.userData.baseRotY = cat.rotation.y;
      s.add(cat);
    }
    const b1 = M.makeBowl('OREO', 0x6c8cff); b1.position.set(-2.55, GROUND_Y, catZ + 0.25); this.boardGroup.add(b1);
    const b2 = M.makeBowl('PIXIE', 0xff8c5a); b2.position.set(2.55, GROUND_Y, catZ + 0.25); this.boardGroup.add(b2);
    this.buildShowcase();
    this.cats = [this.oreo, this.pixie];
  }

  /** Put an outfit on Oreo or Pixie: { head, face, neck } item ids. */
  /** A little portrait of a cat wearing one item, for the shop (data URL, cached). */
  outfitThumb(who, slot, id, pieces) {
    const key = STYLE_KEY() + who + slot + id;
    this.thumbs ??= new Map();
    if (this.thumbs.has(key)) return this.thumbs.get(key);
    if (!this.thumbKit) {
      const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
      r.setPixelRatio(2); r.setSize(96, 96); r.outputColorSpace = THREE.SRGBColorSpace;
      const sc = new THREE.Scene();
      sc.add(new THREE.HemisphereLight(0xffffff, 0xffe2c8, 1.9));
      const d = new THREE.DirectionalLight(0xffffff, 1.6); d.position.set(2, 4, 5); sc.add(d);
      const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
      const cats = { oreo: M.makeCat(CAT_PAL.oreo), pixie: M.makeCat(CAT_PAL.pixie) };
      Object.values(cats).forEach((c) => { c.visible = false; sc.add(c); });
      this.thumbKit = { r, sc, cam, cats };
    }
    const { r, sc, cam, cats } = this.thumbKit;
    const cat = cats[who];
    Object.values(cats).forEach((c) => { c.visible = c === cat; });
    dressCat(cat, pieces || { [slot]: id });
    // frame: hats/glasses on the face, neckwear on the chest, back items from behind
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const shot = { head: [V(0.9, 1.75, 2.6), V(0, 1.32, 0)], face: [V(0.5, 1.3, 2.1), V(0, 1.12, 0.1)], neck: [V(0.6, 1.2, 2.6), V(0, 0.95, 0.1)], back: [V(-0.35, 1.5, -3.3), V(0, 0.85, 0)], tutu: [V(0.9, 1.0, 2.9), V(0, 0.55, 0)], set: [V(1.5, 1.5, 3.6), V(0, 0.8, 0)], couple: [V(0.9, 1.45, 3.8), V(0, 0.85, 0)], body: [V(1.0, 1.25, 3.3), V(0, 0.6, 0)] }[id === 'tutu' || id === 'mertail' ? 'tutu' : slot];
    if (id === 'mermaidtail' || pieces?.body === 'mermaidtail') { shot[0].x -= 0.35; shot[0].z += 0.5; shot[1].x -= 0.2; }   // room for the fluke
    if (id === 'agenthalo' || pieces?.back === 'agenthalo') { shot[0].z *= 1.2; shot[1].y += pieces ? 0.12 : 0.2; }   // and for the ring behind the head
    cam.position.copy(shot[0]); cam.lookAt(shot[1]);
    r.render(sc, cam);
    const url = r.domElement.toDataURL('image/png');
    dressCat(cat, {});
    this.thumbs.set(key, url);
    return url;
  }

  /** A whole baked cake on its plate, for the Cake Book (data URL, cached). */
  cakeThumb(f) {
    const key = STYLE_KEY() + 'cake:' + f;
    this.thumbs ??= new Map();
    if (this.thumbs.has(key)) return this.thumbs.get(key);
    if (!this.thumbKit) this.outfitThumb('oreo', 'head', null, {});
    const { r, sc, cam, cats } = this.thumbKit;
    Object.values(cats).forEach((c) => { c.visible = false; });
    const cake = M.makePlate({ id: -777000, slices: Array.from({ length: 6 }, (_, i) => ({ id: -777001 - i, f })) });
    cake.userData.slices.forEach((sl) => M.setGap(sl, 0));
    sc.add(cake);
    cam.position.set(0, 1.25, 1.55); cam.lookAt(0, 0.12, 0);
    r.render(sc, cam);
    const url = r.domElement.toDataURL('image/png');
    sc.remove(cake);
    this.thumbs.set(key, url);
    return url;
  }

  setOutfit(who, outfit) { const c = who === 'oreo' ? this.oreo : this.pixie; if (c) dressCat(c, outfit); }
  setPlateStyle(style) { M.setPlateStyle(style); }
  /** Board "mat" skin: b = { slab, shelf, disc, pattern?, ink?, metal? } */
  setBoardStyle(b) {
    if (!this.slab) return;
    const mk = (color) => {
      const m = new THREE.MeshStandardMaterial({ color, roughness: b.metal ? 0.35 : 0.85, metalness: b.metal ? 0.55 : 0 });
      return m;
    };
    this.slab.material = mk(b.slab); this.shelf.material = mk(b.shelf);
    if (b.pattern) {
      // draw the pattern over the board colour itself (so light ink shows on dark boards)
      const src = patternTexture(b.pattern, b.ink || '#cccccc').image;
      const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
      x.fillStyle = '#' + b.slab.toString(16).padStart(6, '0'); x.fillRect(0, 0, 64, 64);
      const tmp = document.createElement('canvas'); tmp.width = tmp.height = 64; const y = tmp.getContext('2d');
      y.drawImage(src, 0, 0); const d = y.getImageData(0, 0, 64, 64);
      for (let i = 0; i < d.data.length; i += 4) if (d.data[i] > 245 && d.data[i + 1] > 245 && d.data[i + 2] > 245) d.data[i + 3] = 0;   // knock out the white
      y.putImageData(d, 0, 0); x.drawImage(tmp, 0, 0);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.9, 0.9);
      this.slab.material.color.set(0xffffff); this.slab.material.map = t;
    }
    for (const d of this.discs.values()) d.material.color.setHex(b.disc);
  }

  setTheme(id) {
    const th = THEMES[id] || THEMES.sunset;
    this.potted = th.pattern === 'gingham';
    if (this.flowersWild && this.mode !== 'dress') { this.flowersWild.visible = !this.potted; this.flowersPots.visible = this.potted; }
    this.scene.background.setHex(th.bg);
    this.scene.fog.color.setHex(th.bg);
    const gm = this.ground.material;
    gm.color.setHex(th.ground);
    gm.map = th.pattern === 'gingham' ? (this.gingham ||= ginghamTexture()) : th.pattern ? patternTexture(th.pattern, th.ink) : null;
    gm.needsUpdate = true;
    this.water.material.color.setHex(th.water);
    // scene decor (tall grass, mushrooms, fireflies...): only the current scene's is shown
    if (this.decor) this.decor.visible = false;
    this.decor = D.decor(th.decor, { bw: BW, bd: BD, stream: STREAM_Z, tray: TRAY_Z }, GROUND_Y);
    if (this.decor) { if (!this.decor.parent) this.scene.add(this.decor); this.decor.visible = this.mode !== 'dress'; }
    this.calmLook = { bg: new THREE.Color(th.bg), ground: new THREE.Color(th.ground), water: new THREE.Color(th.water) };
    this.themeSwans = th.swans || 1;
    const bank = new THREE.Color(th.water).multiplyScalar(0.62);
    for (const b of this.banks) b.material.color.copy(bank);
    this.feverLook(this.feverK);
    document.body.style.background = th.css;
  }

  // ---------------- menu showcase ----------------
  /** Title-screen scene: a big rainbow cake on a pedestal, Oreo & Pixie beside it, slices floating around. */
  /** Swizzy's favourite flowers: a wild meadow (most scenes) or neat pots (picnic). */
  buildFlowers() {
    const wild = [], pots = [];
    let rnd = 7; const r = () => ((rnd = (rnd * 16807) % 2147483647) / 2147483647);
    // meadow on the far bank of the stream, sunflowers at the back
    for (let i = 0; i < 26; i++) { const x = -6.5 + i * 0.5 + (r() - 0.5) * 0.3; wild.push([x, STREAM_Z - 1.05 - r() * 0.35]); }
    for (let i = 0; i < 3; i++) wild.push([-4.5 + i * 4.5 + (r() - 0.5) * 0.6, STREAM_Z - 1.8 - r() * 0.3, 'sunflower', 1.1]);
    for (let i = 0; i < 10; i++) wild.push([-6 + i * 1.3 + (r() - 0.5) * 0.4, STREAM_Z - 1.6 - r() * 0.3, i % 2 ? 'lily' : 'orchid', 1.1]);
    // beside the cats on the near bank
    for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) wild.push([sx * (2.75 + i * 0.32), -BD / 2 - 0.35 - (i % 2) * 0.3]);
    // down both sides of the board, and around the tray
    for (const sx of [-1, 1]) for (let i = 0; i < 12; i++) wild.push([sx * (BW / 2 + 0.35 + r() * 1.3), -BD / 2 + i * 0.85 + r() * 0.3]);
    for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) wild.push([sx * (2.85 + i * 0.3), TRAY_Z + 0.35 - i * 0.25]);
    // picnic: tidy pots in rows instead
    for (let i = 0; i < 13; i++) pots.push([-6 + i * 1.0, STREAM_Z - 1.2]);
    for (const sx of [-1, 1]) { pots.push([sx * 2.95, -BD / 2 - 0.45], [sx * 3.35, -BD / 2 - 0.1]); for (let i = 0; i < 6; i++) pots.push([sx * (BW / 2 + 0.45), -BD / 2 + 0.6 + i * 1.5]); pots.push([sx * 2.95, TRAY_Z + 0.3]); }
    this.flowersWild = F.patch(wild, GROUND_Y, { seed: 3, size: 1.4, grass: 2 });
    this.flowersPots = F.patch(pots, GROUND_Y, { pots: true, seed: 1, size: 1.35 });
    this.flowersPots.visible = false;
    for (const f of [this.flowersWild, this.flowersPots]) { this.scene.add(f); this.outdoor.push(f); }
  }

  buildShowcase() {
    const g = (this.showcase = new THREE.Group());
    // a ring of flowers around the title cake
    const ring = [];
    for (let i = 0; i < 14; i++) { const a = Math.PI * (0.05 + 0.9 * i / 13); ring.push([Math.cos(a) * 3.1, -0.4 - Math.sin(a) * 1.4 + 0.2 * (i % 2)]); }
    for (const sx of [-1, 1]) ring.push([sx * 2.9, 2.3, 'hydrangea'], [sx * 3.3, 1.7, 'sunflower'], [sx * 2.6, 2.9, 'tulip'], [sx * 3.4, 2.7, 'lily']);
    g.add(F.patch(ring, GROUND_Y, { seed: 5, size: 1.5, grass: 2 }));
    g.position.set(0, GROUND_Y, 0.8);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 0.5, 40), M.mat(0xfff4e6, { gloss: true }));
    ped.position.y = 0.25; ped.castShadow = ped.receiveShadow = true;
    const band = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.05, 8, 48), M.mat(0xff3d8b, { gloss: true }));
    band.rotation.x = Math.PI / 2; band.position.y = 0.42;
    const cake = this.makeShowCake(['strawberry', 'mango', 'lemon', 'mint', 'blueberry', 'ube']);
    const cherry = (this.showCherry = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 14), M.mat(0xe0143c, { gloss: true })));
    cherry.position.y = this.cherryY = 0.5 + 1.75 * (M.PLATE_TOP + M.SPONGE_H + M.FROST_H) + 0.12; cherry.castShadow = true;
    g.add(ped, band, cake, cherry);
    this.showCake = cake;
    this.standParts = [ped, band];
    this.trapdoor = createTrapdoor(this, g, () => [ped, band, this.showCake, cherry]);
    this.floaters = ['oreo', 'pixie', 'raspberry', 'pistachio', 'bubblegum', 'peach'].map((f, i) => {
      const sl = M.makeSlice({ id: -200 - i, f, tag: null });
      sl.scale.setScalar(0.9);
      g.add(sl);
      return sl;
    });
    g.visible = false;
    this.scene.add(g);
  }

  /** 'menu' shows the showcase; 'game' shows the board. */
  makeShowCake(flav) {
    const base = -1000 - (this.cakeN = (this.cakeN || 0) + 1) * 10;
    const cake = M.makePlate({ id: base, slices: flav.map((f, i) => ({ id: base - 1 - i, f })) });
    cake.userData.slices.forEach((sl) => M.setGap(sl, 0));
    cake.scale.setScalar(1.75); cake.position.y = 0.5; cake.userData.baseScale = 1.75;
    return cake;
  }

  // ---------------- tap-to-play ambience ----------------
  /** Tap on the 3D scene: cats, swans, the title cake and its floating slices react. Returns true if something was hit. */
  poke(x, y) {
    this.lastPet = null;
    const ndc = new THREE.Vector2((x / this.w) * 2 - 1, -(y / this.h) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    const cands = [...this.cats.filter((c) => c.visible), ...this.scene.children.filter((o) => o.userData.isSwan)];
    if (this.showcase?.visible) cands.push(...this.floaters.filter((f) => !f.userData.popped), this.showcase);
    const hit = this.raycaster.intersectObjects(cands, true).find((h) => h.object.visible);
    if (!hit || this.trapdoor.opening) return false;
    if (this.standParts.includes(hit.object)) { if (!this.blowing) this.trapdoor.knock(); return true; }
    let o = hit.object;
    while (o && !cands.includes(o)) o = o.parent;
    if (!o) return false;
    if (this.cats.includes(o)) this.pokeCat(o);
    else if (o.userData.isSwan) this.pokeSwan(o);
    else if (this.floaters.includes(o)) this.popFloater(o);
    else this.blowCake();
    return true;
  }

  floatHearts(pos, n = 2) {
    for (let i = 0; i < n; i++) {
      const s = M.badge('💗', { emoji: true }, 0.42);
      const p0 = pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.5, 0, (Math.random() - 0.5) * 0.2));
      s.position.copy(p0);
      this.scene.add(s);
      tween({ dur: 1.1, delay: i * 0.12, ease: ease.outCubic, onUpdate: (k) => {
        s.position.set(p0.x + Math.sin(k * 6 + i) * 0.15, p0.y + k * 1.3, p0.z);
        s.material.opacity = 1 - k * k; s.scale.setScalar(0.42 * (0.6 + 0.6 * Math.min(1, k * 4)));
      } }).then(() => { this.scene.remove(s); s.material.dispose(); });
    }
  }

  // ---------------- cat behaviours ----------------
  /** Toolkit handed to every act in catActs.js. */
  catKit(cat) {
    const v = this, u = cat.userData, rig = u.rig, head = u.head, tail = u.tailPivot;
    const p = cat === this.oreo ? 0.85 : cat === this.pixie ? 1.18 : 1;
    const props = [];
    const C0 = new THREE.Vector3(0, 0.6, 0), tmp = new THREE.Vector3();
    const k = {
      cat, u, rig, head, tail, p, props, view: v,
      side: Math.sign(u.home?.x || cat.position.x) || 1,
      home: u.home || cat.position.clone(),
      say: (name, o = {}) => sfx.play(name, { p, ...o }),
      anim: (dur, fn, e = ease.inOutSine) => tween({ dur, ease: e, onUpdate: fn }),
      wait: (sec) => wait(sec),
      rotC(rx, ry, rz, lift = 0, dx = 0, dz = 0) {
        rig.rotation.set(rx, ry, rz);
        tmp.copy(C0).applyEuler(rig.rotation);
        rig.position.set(C0.x - tmp.x + dx, C0.y - tmp.y + lift, C0.z - tmp.z + dz);
      },
      squash: (amt = 0.2) => v.squash(rig, amt, 0.4),
      pawTo(i, x, y, z) { const r = u.rest.paws[i]; u.paws[i].position.set(r.x + x, r.y + y, r.z + z); },
      eyes: (s) => u.eyes.forEach((e) => { e.scale.y = s; }),
      eyeL: (s) => { u.eyes[0].scale.y = s; },
      bigEyes: (s) => u.eyes.forEach((e) => { e.scale.set(s, s, s); }),
      ears: (a) => u.ears.forEach((e) => { e.rotation.x = a; }),
      mouth: (on) => { u.mouth.visible = !!on; u.mouth.scale.y = 0.055; },
      mouthAmt: (a) => { u.mouth.visible = a > 0.05; u.mouth.scale.y = 0.02 + a * 0.06; },
      blep: (on) => { u.tongue.visible = !!on; },
      blush: (on) => u.blush.forEach((b) => { b.visible = !!on; }),
      blushOn: (on) => u.blush.forEach((b) => { b.visible = !!on; }),
      local: (x, y, z) => cat.localToWorld(new THREE.Vector3(x, y, z)),
      prop(emoji, size = 0.4) { const sp = M.badge(emoji, { emoji: true }, size); v.scene.add(sp); props.push(sp); return sp; },
      drop(sp) { if (!sp) return; sp.parent?.remove(sp); sp.material.dispose(); const i = props.indexOf(sp); if (i >= 0) props.splice(i, 1); },
      attach(sp, pos) { rig.add(sp); sp.position.set(...pos); },
      fly(sp, a, b, dur = 0.6, arc = 0) {
        return tween({ dur, ease: ease.inOutSine, onUpdate: (t) => { const A = k.local(...a), B = k.local(...b); sp.position.lerpVectors(A, B, t); sp.position.y += Math.sin(Math.PI * t) * arc; } });
      },
      flyWorld(sp, A, B, dur = 0.6, arc = 0) { return tween({ dur, ease: ease.inOutSine, onUpdate: (t) => { sp.position.lerpVectors(A, B, t); sp.position.y += Math.sin(Math.PI * t) * arc; } }); },
      top: () => k.local(0, 1.75, 0.1),
      float: (emoji, n = 1, size = 0.4) => v.floatEmoji(emoji, k.top(), n, size),
      hearts: (n = 2) => v.floatEmoji('💗', k.top(), n, 0.42),
      notes: (n = 2) => v.floatEmoji(Math.random() < 0.5 ? '🎵' : '🎶', k.top(), n, 0.38),
      stars: () => { v.floatEmoji('✨', k.top(), 2, 0.35); v.particles.spawn(k.top(), { kind: 'sparkle', count: 8, speed: 1.6, up: 1.2, emissive: true, colors: [0xffd23f, 0xffffff, 0xff8fb1] }); },
      sparkle: (n = 8, colors) => v.particles.spawn(k.local(0, 0.9, 0.3), { kind: 'sparkle', count: n, speed: 1.6, up: 1.5, emissive: true, ...(colors ? { colors } : {}) }),
      dust: () => v.particles.spawn(k.local(0, 0.08, 0), { kind: 'crumb', count: 6, speed: 1.2, up: 0.6, colors: [0xf3e2c4, 0xe6cfb3, 0xffffff] }),
      confetti: () => v.particles.spawn(k.top(), { kind: 'confetti', count: 30, speed: 3, up: 4, gravity: 5, life: 1.6, colors: [0xff3d8b, 0x2de2e6, 0xffe066, 0x9b5de5, 0x06d6a0] }),
      bigHeart: () => {
        const sp = M.badge('💗', { emoji: true }, 0.2); sp.position.copy(k.local(0, 1.9, 0.2)); v.scene.add(sp);
        tween({ dur: 1.2, ease: ease.outCubic, onUpdate: (t) => { sp.scale.setScalar(0.2 + Math.min(1, t * 3) * 0.7); sp.position.y += 0.004; sp.material.opacity = t < 0.7 ? 1 : (1 - t) / 0.3; } }).then(() => { v.scene.remove(sp); sp.material.dispose(); });
        sfx.play('tinkle');
      },
      disco: (dur = 1.5) => { const n = Math.round(dur / 0.15); for (let i = 0; i < n; i++) setTimeout(() => v.particles.spawn(k.local((Math.random() - 0.5) * 1.6, 2 + Math.random() * 0.6, 0.3), { kind: 'confetti', count: 2, speed: 0.6, up: 0, gravity: 1.5, life: 1.5 }), i * 150); },
    };
    return k;
  }

  resetCat(cat) {
    const u = cat.userData;
    u.rig.position.set(0, 0, 0); u.rig.rotation.set(0, 0, 0); u.rig.scale.set(1, 1, 1);
    u.head.position.copy(u.rest.head); u.head.rotation.set(0, 0, 0);
    u.paws.forEach((pw, i) => pw.position.copy(u.rest.paws[i]));
    u.ears.forEach((e, i) => { e.rotation.x = 0; e.rotation.z = u.rest.ears[i]; });
    u.eyes.forEach((e) => e.scale.set(1, 1, 1));
    u.tailPivot.rotation.set(0, 0, 0);
    u.mouth.visible = false; u.tongue.visible = false; u.blush.forEach((b) => { b.visible = false; });
  }

  /** Play one act (or a duet) on a cat. Returns when it is done; pose is restored after. */
  async playAct(cat, act, other = null, otherKit = null) {
    const u = cat.userData;
    const cats = other ? [cat, other] : [cat];
    cats.forEach((c) => { c.userData.act = true; c.userData.hop = true; c.userData.homeAtStart = (c.userData.spot || c.position).clone(); });
    const k = this.catKit(cat);
    k.home = u.homeAtStart;
    const o = other ? (otherKit || this.catKit(other)) : null;
    if (o) o.home = other.userData.homeAtStart;
    try { await act.run(k, o); } catch (e) { console.warn('cat act', act.id, e); }
    [k, o].forEach((kk) => kk && [...kk.props].forEach((sp) => kk.drop(sp)));
    for (const c of cats) {
      const uu = c.userData;
      const spot = uu.spot || uu.homeAtStart;
      await tween({ dur: 0.2, onUpdate: (t) => { c.position.lerp(spot, t); } });
      this.resetCat(c);
      c.position.copy(spot);
      uu.act = false; uu.hop = false;
    }
  }

  /** Tap a cat: she plays one of her 50+ acts. Tap fast for a combo, tap both for a duet. */
  pokeCat(cat) {
    const u = cat.userData;
    this.lastPet = cat === this.oreo ? 'oreo' : cat === this.pixie ? 'pixie' : null;
    const now = performance.now();
    u.taps = (now - (u.lastTap || 0) < 650) ? (u.taps || 0) + 1 : 1;
    u.lastTap = now;
    const other = cat === this.oreo ? this.pixie : this.oreo;
    if (u.act || u.busy) { if (u.taps >= 4) u.combo = true; return; }
    const list = cat === this.pixie ? CAT_ACTS.pixie : cat === this.oreo ? CAT_ACTS.oreo : null;
    if (!list) return;
    // both cats tapped close together, or a lucky tap: a duet
    const ou = other.userData;
    const recentOther = now - (ou.lastTap || 0) < 900;
    const duetOk = this.mode !== 'dress' || (this.dressWho === 'both' && recentOther);
    if (duetOk && !ou.act && !ou.busy && (recentOther || (this.mode !== 'dress' && Math.random() < 0.15))) {
      const duets = CAT_ACTS.duet.filter((d) => (this.mode !== 'menu' && this.mode !== 'dress') || !d.walk);
      return this.playAct(cat, pickAct(duets, u, 'lastDuet'), other);
    }
    this.playAct(cat, pickAct(list, u, 'lastAct')).then(() => {
      if (!u.combo) return;
      u.combo = false;
      this.catCombo(cat);
    });
  }

  /** Combo (4+ quick taps): Pixie goes MEGA ZOOMIES, Oreo sends a LOVE BURST. */
  catCombo(cat) {
    const isPixie = cat === this.pixie;
    const act = isPixie
      ? { id: 'mega-zoomies', run: async (k) => { k.say('trill'); k.confetti(); await k.anim(2.4, (t) => { const a = t * TAU2 * 2; k.cat.position.x = k.home.x + k.side * Math.sin(a) * 1.2; k.cat.position.z = k.home.z + Math.sin(2 * a) * 0.5; k.rotC(0, a, 0, Math.abs(Math.sin(t * 20 * Math.PI)) * 0.25); if (Math.random() < 0.2) k.dust(); }, (t) => t); k.say('tada'); k.stars(); k.confetti(); } }
      : { id: 'love-burst', run: async (k) => { k.say('purr', { len: 1.8 }); k.blush(1); for (let i = 0; i < 6; i++) { k.hearts(2); await k.anim(0.25, (t) => { k.rig.scale.setScalar(1 + Math.sin(Math.PI * t) * 0.12); k.eyes(0.2); }); } k.bigHeart(); k.say('tada'); } };
    this.playAct(cat, act);
  }

  /** Every so often a cat does something on her own. */
  idleCat(dt) {
    this.idleT = (this.idleT ?? 9) - dt;
    if (this.idleT > 0) return;
    this.idleT = 9 + Math.random() * 12;
    if (this.drag) return;
    const cat = Math.random() < 0.5 ? this.oreo : this.pixie;
    if (!cat?.visible || cat.userData.act || cat.userData.busy) return;
    const list = cat === this.pixie ? CAT_ACTS.pixie : CAT_ACTS.oreo;
    this.playAct(cat, pickAct(list, cat.userData, 'lastAct'));
  }

  floatEmoji(emoji, pos, n = 2, size = 0.42) {
    for (let i = 0; i < n; i++) {
      const s = M.badge(emoji, { emoji: true }, size);
      const p0 = pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.5, 0, (Math.random() - 0.5) * 0.2));
      s.position.copy(p0);
      this.scene.add(s);
      tween({ dur: 1.1, delay: i * 0.12, ease: ease.outCubic, onUpdate: (k) => {
        s.position.set(p0.x + Math.sin(k * 6 + i) * 0.15, p0.y + k * 1.3, p0.z);
        s.material.opacity = 1 - k * k; s.scale.setScalar(size * (0.6 + 0.6 * Math.min(1, k * 4)));
      } }).then(() => { this.scene.remove(s); s.material.dispose(); });
    }
  }

  pokeSwan(sw) {
    if (sw.userData.poked) return;
    sw.userData.poked = true;
    sfx.play('honk');
    const neck = sw.userData.neck;
    tween({ dur: 0.5, onUpdate: (k) => { if (neck) neck.rotation.x = Math.sin(k * Math.PI * 2) * 0.35; sw.rotation.z = Math.sin(k * Math.PI * 4) * 0.08 * (1 - k); } });
    this.floatHearts(sw.position.clone().add(new THREE.Vector3(0, 1.0 * sw.scale.y + 0.3, 0)), 3);
    setTimeout(() => { sw.userData.poked = false; }, 600);
  }

  popFloater(sl) {
    sl.userData.popped = true;
    sfx.play('bloop');
    const wp = sl.getWorldPosition(new THREE.Vector3());
    const col = FLAVOUR[sl.userData.slice?.f]?.frosting ?? 0xffffff;
    this.particles.spawn(wp, { kind: 'sprinkle', count: 14, colors: [col, 0xffffff, 0xffe066], speed: 2.4, up: 2 });
    to(sl.scale, { x: 0.01, y: 0.01, z: 0.01 }, 0.14, ease.inQuad).then(() => {
      sl.visible = false;
      setTimeout(() => { sl.visible = true; to(sl.scale, { x: 0.9, y: 0.9, z: 0.9 }, 0.5, ease.outBack).then(() => { sl.userData.popped = false; }); }, 2200 + Math.random() * 1500);
    });
  }

  /** The title cake wobbles, blows apart in a burst of confetti, and a new one drops in. */
  async blowCake() {
    if (this.blowing) return;
    this.trapdoor.reset();
    this.blowing = true;
    const g = this.showcase, cake = this.showCake, cherry = this.showCherry;
    sfx.play('creak');
    await tween({ dur: 0.4, onUpdate: (k) => { cake.scale.setScalar(1.75 * (1 + 0.14 * k)); cake.rotation.z = Math.sin(k * 70) * 0.05 * k; } });
    sfx.play('boom');
    if (!this.reduceMotion) this.shake = 0.3;
    const centre = cake.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.5, 0));
    const slices = [...cake.userData.slices.values()];
    const cols = slices.map((s) => FLAVOUR[s.userData.slice.f]?.frosting ?? 0xffffff);
    this.particles.spawn(centre, { kind: 'confetti', count: 40, colors: cols, speed: 4, up: 5, gravity: 5, life: 1.6 });
    this.particles.spawn(centre, { kind: 'crumb', count: 24, colors: cols, speed: 3, up: 4 });
    this.catReact('hop');
    const flights = slices.map((sl) => {
      g.attach(sl);
      const p0 = sl.position.clone();
      const dir = p0.clone().sub(cake.position).setY(0);
      if (dir.lengthSq() < 1e-4) dir.set(Math.random() - 0.5, 0, Math.random() - 0.5);
      dir.normalize();
      const s0 = sl.scale.x, spin = (Math.random() - 0.5) * 12;
      return tween({ dur: 0.9, ease: ease.outCubic, onUpdate: (k) => {
        sl.position.set(p0.x + dir.x * 3.2 * k, p0.y + Math.sin(Math.PI * k) * 1.8, p0.z + dir.z * 3.2 * k);
        sl.rotation.x += spin * 0.016; sl.scale.setScalar(s0 * (1 - k * k));
      } }).then(() => g.remove(sl));
    });
    const c0 = cherry.position.clone();
    tween({ dur: 0.9, onUpdate: (k) => { cherry.position.set(c0.x, c0.y + Math.sin(Math.PI * k) * 2.5, c0.z); cherry.scale.setScalar(1 - k); } });
    g.remove(cake);
    await Promise.all(flights);
    // a fresh cake drops in
    const pool = Object.keys(FLAVOUR).sort(() => Math.random() - 0.5).slice(0, 6);
    const next = this.makeShowCake(pool);
    next.position.y = 6;
    next.rotation.y = cake.rotation.y;
    g.add(next);
    this.showCake = next;
    await to(next.position, { y: 0.5 }, 0.55, ease.outBounce);
    sfx.play('land');
    this.squash(next, 0.2, 0.45);
    cherry.position.set(c0.x, this.cherryY + 3, c0.z);
    cherry.scale.setScalar(1);
    await to(cherry.position, { y: this.cherryY }, 0.4, ease.outBounce);
    sfx.play('pop');
    this.particles.spawn(cherry.getWorldPosition(new THREE.Vector3()), { kind: 'sparkle', count: 10, speed: 1.5, up: 2, emissive: true });
    this.blowing = false;
  }

  setMode(mode, who) {
    this.mode = mode;
    this.trapdoor.reset();
    this.outdoor?.forEach((o) => { o.visible = mode !== 'dress'; });
    if (this.decor) this.decor.visible = mode !== 'dress';
    if (mode !== 'dress' && this.flowersWild) { this.flowersWild.visible = !this.potted; this.flowersPots.visible = !!this.potted; }
    if (this.dressSet) this.dressSet.visible = mode === 'dress';
    if (mode === 'dress') return this.enterDress(who || 'pixie');
    this.cats.forEach((c) => { c.visible = true; });
    const menu = mode === 'menu';
    this.boardGroup.visible = !menu;
    this.showcase.visible = menu;
    const spots = menu ? [new THREE.Vector3(-1.75, GROUND_Y, 1.5), new THREE.Vector3(1.75, GROUND_Y, 1.5)] : [this.oreo.userData.home, this.pixie.userData.home];
    this.cats.forEach((c, i) => {
      c.position.copy(spots[i]); c.userData.spot = spots[i].clone();
      c.scale.setScalar(menu ? 1.05 : 0.78); c.userData.baseScale = menu ? 1.05 : 0.78;
      c.rotation.y = menu ? (i ? -0.35 : 0.35) : c.userData.baseRotY;
      c.userData.look = menu ? this.camera.position.clone() : null;
    });
    this.resize();
    if (menu) this.cats.forEach((c) => { c.userData.look = this.camera.position.clone(); });
  }

  // ---------------- layout ----------------
  setInsets(top, bottom) { this.insets = { top, bottom }; this.resize(); }

  /** Dressing room: one cat, big and centred, nothing else on stage. */
  enterDress(who) {
    this.dressWho = who;
    if (!this.dressSet) this.buildDressSet();
    this.dressSet.visible = true;
    this.boardGroup.visible = false; this.showcase.visible = false;
    const both = who === 'both';
    const cat = who === 'oreo' ? this.oreo : this.pixie;
    this.cats.forEach((c) => {
      c.visible = both || c === cat;
      const p = new THREE.Vector3(both ? (c === this.pixie ? -0.8 : 0.8) : 0, GROUND_Y, 0);
      c.position.copy(p); c.userData.spot = p.clone();
      c.scale.setScalar(1); c.userData.baseScale = 1; c.rotation.y = both ? (c === this.pixie ? 0.25 : -0.25) : 0;
    });
    this.resize();
    this.cats.forEach((c) => { c.userData.look = this.camera.position.clone(); });
  }
  /** The dressing-room set: striped wallpaper, a lit vanity mirror, dressing table, clothes rail and a rug. */
  buildDressSet() {
    const g = (this.dressSet = new THREE.Group()); this.scene.add(g);
    const tex = (w, h, draw, rx = 1, ry = 1) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t; };
    const box = (w, h, d, color, p, opts) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), opts ? M.mat(color, opts) : M.toon(color)); m.position.set(...p); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
    const ball = (r, color, p, sc = [1, 1, 1], opts) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12), opts ? M.mat(color, opts) : M.toon(color)); m.position.set(...p); m.scale.set(...sc); m.castShadow = true; g.add(m); return m; };
    const cyl = (rt, rb, h, color, p, opts) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 24), opts ? M.mat(color, opts) : M.toon(color)); m.position.set(...p); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
    const Y = GROUND_Y, WALL = -2.3;
    // floor: honey planks
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 20), new THREE.MeshStandardMaterial({ roughness: 0.9, map: tex(128, 128, (x, w, h) => {
      x.fillStyle = '#d39a62'; x.fillRect(0, 0, w, h); x.fillStyle = '#b97f4a'; for (let i = 0; i < 4; i++) x.fillRect(0, i * 32, w, 3);
      x.fillRect(40, 0, 3, 32); x.fillRect(100, 32, 3, 32); x.fillRect(20, 64, 3, 32); x.fillRect(80, 96, 3, 32); }, 10, 7) }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, Y - 0.001, 3); floor.receiveShadow = true; g.add(floor);
    // wallpaper: blush stripes with tiny hearts, and a skirting board
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(30, 12), new THREE.MeshStandardMaterial({ roughness: 1, map: tex(128, 128, (x, w, h) => {
      x.fillStyle = '#ffd9e2'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffc3d2'; x.fillRect(0, 0, 32, h); x.fillRect(64, 0, 32, h);
      x.fillStyle = '#ff9fba'; x.font = '18px sans-serif'; x.fillText('♥', 40, 40); x.fillText('♥', 104, 104); }, 14, 5.5) }));
    wall.position.set(0, Y + 6, WALL); wall.receiveShadow = true; g.add(wall);
    box(30, 0.3, 0.08, 0xffffff, [0, Y + 0.15, WALL + 0.04]);
    // vanity mirror behind her, ringed with bulbs
    const MX = 0, MY = Y + 1.75, MW = 2.1, MH = 2.5;
    box(MW + 0.3, MH + 0.3, 0.1, 0xffc93c, [MX, MY, WALL + 0.06], { metalness: 0.5, roughness: 0.35, emissive: 0x3a2400 });
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(MW, MH), new THREE.MeshBasicMaterial({ map: tex(64, 128, (x, w, h) => {
      const gr = x.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#eaf7ff'); gr.addColorStop(0.5, '#c9e6f5'); gr.addColorStop(1, '#a9d2ea'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
      x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 6; x.beginPath(); x.moveTo(8, 40); x.lineTo(40, 8); x.stroke(); x.lineWidth = 3; x.beginPath(); x.moveTo(10, 60); x.lineTo(54, 16); x.stroke(); }) }));
    glass.position.set(MX, MY, WALL + 0.115); g.add(glass);
    this.dressBulbs = [];
    const bulbMat = () => new THREE.MeshStandardMaterial({ color: 0xfff6d6, emissive: 0xffd98a, emissiveIntensity: 1.2 });
    for (let i = 0; i < 6; i++) for (const sx of [-1, 1]) this.dressBulbs.push(ball(0.08, 0, [MX + sx * (MW / 2 + 0.15), MY - MH / 2 + 0.2 + i * (MH - 0.4) / 5, WALL + 0.16]));
    for (let i = 0; i < 5; i++) this.dressBulbs.push(ball(0.08, 0, [MX - MW / 2 + 0.25 + i * (MW - 0.5) / 4, MY + MH / 2 + 0.15, WALL + 0.16]));
    this.dressBulbs.forEach((b, i) => { b.material = bulbMat(); b.userData.ph = i * 0.7; });
    // dressing table (left) with perfume, lipstick, powder puff and a hat on a stand
    const TX = -2.35;
    box(1.6, 0.12, 0.85, 0xffffff, [TX, Y + 1.05, WALL + 0.5]);
    box(1.5, 0.45, 0.75, 0xffe6ee, [TX, Y + 0.78, WALL + 0.5]);
    for (const dx of [-0.35, 0.35]) ball(0.05, 0xffc93c, [TX + dx, Y + 0.78, WALL + 0.9], [1, 1, 1], { metalness: 0.5, roughness: 0.3 });
    for (const [dx, dz] of [[-0.68, 0.18], [0.68, 0.18], [-0.68, 0.82], [0.68, 0.82]]) cyl(0.04, 0.03, 0.55, 0xffffff, [TX + dx, Y + 0.28, WALL + dz]);
    cyl(0.1, 0.12, 0.28, 0xb58bff, [TX - 0.45, Y + 1.25, WALL + 0.5], { roughness: 0.15, transparent: true, opacity: 0.85 }); ball(0.06, 0xffc93c, [TX - 0.45, Y + 1.43, WALL + 0.5], [1, 1, 1], { metalness: 0.6, roughness: 0.3 });
    cyl(0.07, 0.08, 0.2, 0x8fe3c0, [TX - 0.2, Y + 1.21, WALL + 0.62], { roughness: 0.15, transparent: true, opacity: 0.85 }); ball(0.045, 0xff8fb1, [TX - 0.2, Y + 1.35, WALL + 0.62]);
    cyl(0.035, 0.035, 0.16, 0xffc93c, [TX + 0.05, Y + 1.19, WALL + 0.7], { metalness: 0.6, roughness: 0.3 }); cyl(0.03, 0.03, 0.06, 0xe0243c, [TX + 0.05, Y + 1.3, WALL + 0.7]);
    ball(0.12, 0xffffff, [TX + 0.25, Y + 1.14, WALL + 0.68], [1, 0.45, 1]);
    cyl(0.03, 0.12, 0.5, 0x7a5a3a, [TX + 0.55, Y + 1.36, WALL + 0.4]); ball(0.17, 0xff5c8a, [TX + 0.55, Y + 1.66, WALL + 0.4], [1, 0.7, 1]); cyl(0.3, 0.3, 0.02, 0xff5c8a, [TX + 0.55, Y + 1.62, WALL + 0.4]);
    // stool in front of the table
    cyl(0.32, 0.3, 0.18, 0xff8fb1, [TX, Y + 0.62, WALL + 1.3]); cyl(0.05, 0.05, 0.55, 0xffc93c, [TX, Y + 0.27, WALL + 1.3], { metalness: 0.5, roughness: 0.3 }); cyl(0.25, 0.28, 0.04, 0xffc93c, [TX, Y + 0.02, WALL + 1.3], { metalness: 0.5, roughness: 0.3 });
    // clothes rail (right) with outfits on hangers
    const RX = 2.4;
    cyl(0.03, 0.03, 1.9, 0xffc93c, [RX, Y + 2.0, WALL + 0.6], { metalness: 0.5, roughness: 0.3 }).rotation.z = Math.PI / 2;
    for (const dx of [-0.95, 0.95]) { cyl(0.03, 0.03, 2.0, 0xffc93c, [RX + dx, Y + 1.0, WALL + 0.6], { metalness: 0.5, roughness: 0.3 }); cyl(0.15, 0.15, 0.04, 0xffc93c, [RX + dx, Y + 0.02, WALL + 0.6], { metalness: 0.5, roughness: 0.3 }); }
    [0xff5c8a, 0x5fd3ff, 0xffd23f, 0x8a5cf6, 0x2fae6a, 0xff8c42].forEach((c, i) => {
      const x = RX - 0.75 + i * 0.3, z = WALL + 0.6;
      const hook = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.01, 6, 12, Math.PI * 1.3), M.mat(0xb8c0cf, { metalness: 0.6 })); hook.position.set(x, Y + 1.95, z); g.add(hook);
      const coat = cyl(0.05, 0.16 + (i % 2) * 0.04, 0.75 + (i % 3) * 0.1, c, [x, Y + 1.5 - (i % 3) * 0.05, z]); coat.scale.z = 0.35; coat.rotation.y = 0.15 * (i % 2 ? 1 : -1);
    });
    ball(0.16, 0xa8683a, [RX + 0.6, Y + 0.12, WALL + 1.1], [1.6, 0.7, 1]); ball(0.16, 0xff5c8a, [RX - 0.5, Y + 0.12, WALL + 1.3], [1.4, 0.65, 0.9]);   // shoe boxes / hat boxes
    cyl(0.28, 0.28, 0.3, 0xffe14a, [RX + 0.1, Y + 0.15, WALL + 1.4]); cyl(0.3, 0.3, 0.04, 0xff5c8a, [RX + 0.1, Y + 0.32, WALL + 1.4]);
    // round rug under the cat, with a star spotlight on the floor
    const rug = cyl(1.25, 1.25, 0.03, 0xff8fb1, [0, Y + 0.015, 0]); rug.castShadow = false;
    const rug2 = cyl(1.0, 1.0, 0.032, 0xffd6e2, [0, Y + 0.017, 0]); rug2.castShadow = false;
    const ringM = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.03, 6, 48), M.toon(0xffffff)); ringM.rotation.x = Math.PI / 2; ringM.position.set(0, Y + 0.035, 0); g.add(ringM);
    // potted plant (right front) and a little framed photo of a swan pair on the wall (for Omi)
    cyl(0.2, 0.15, 0.35, 0xffffff, [-1.3, Y + 0.17, WALL + 0.35]); [0, 1, 2, 3, 4].forEach((k) => { const a = k / 5 * Math.PI * 2; const leaf = ball(0.1, 0x3bb273, [-1.3 + Math.cos(a) * 0.1, Y + 0.5 + (k % 2) * 0.12, WALL + 0.35 + Math.sin(a) * 0.1], [0.6, 1.5, 0.6]); leaf.rotation.z = Math.cos(a) * 0.5; });
    box(0.7, 0.55, 0.05, 0xffc93c, [1.55, Y + 2.85, WALL + 0.04], { metalness: 0.5, roughness: 0.35 }); box(0.58, 0.43, 0.02, 0xbfe6f5, [1.55, Y + 2.85, WALL + 0.075]);
    for (const sx of [-1, 1]) { ball(0.07, 0xffffff, [1.55 + sx * 0.09, Y + 2.78, WALL + 0.09], [1.3, 0.8, 0.3]); const n = cyl(0.015, 0.015, 0.14, 0xffffff, [1.55 + sx * 0.05, Y + 2.88, WALL + 0.09]); n.rotation.z = sx * 0.4; }
    // flowers: bouquets on the table, pots on the floor
    const fl = new THREE.Group();
    const put = (o, p, sc = 1) => { o.position.set(...p); o.scale.setScalar(sc); fl.add(o); };
    put(F.bouquet(['tulip', 'lily', 'tulip', 'gardenia', 'tulip'], 0, 0xff8fb1), [TX + 0.32, Y + 1.11, WALL + 0.28], 1.1);
    put(F.potted('orchid', 0, 0xffffff), [-3.2, Y, WALL + 1.6], 1.6);
    put(F.potted('hydrangea', 1, 0x8fd0ff), [-1.6, Y, WALL + 1.75], 1.5);
    put(F.potted('sunflower', 0, 0xffd23f), [3.55, Y, WALL + 1.2], 1.5);
    put(F.potted('lily', 2, 0xff8fb1), [1.25, Y, WALL + 1.9], 1.4);
    put(F.potted('hydrangea', 0, 0xb48cff), [3.3, Y, WALL + 2.4], 1.5);
    put(F.potted('gardenia', 0, 0xffffff), [-2.9, Y, WALL + 2.7], 1.5);
    g.add(F.bake(fl));
    // warm key light from the mirror bulbs
    const warm = new THREE.PointLight(0xffd9a8, 1.2, 8); warm.position.set(0, Y + 2.2, WALL + 1.2); g.add(warm);
    g.visible = false;
  }

  /** Drag to turn the dressed cat round. */
  dressCats() { return this.dressWho === 'both' ? this.cats : [this.dressWho === 'oreo' ? this.oreo : this.pixie]; }
  spinDress(dx) {
    if (this.mode === 'dress') this.dressCats().forEach((c) => { c.rotation.y += dx * 0.012; });
  }
  /** A random trick, for the dressing room's "pose" button; small = a quick happy wiggle after trying something on. */
  poseDress(small, only) {
    const list = this.dressCats().filter((c) => !only || c === (only === 'oreo' ? this.oreo : this.pixie));
    if (list.length > 1) {
      if (small) { list.forEach((c) => this.poseDress(true, c === this.oreo ? 'oreo' : 'pixie')); return; }
      if (list.some((c) => c.userData.act || c.userData.busy)) return;
      const duets = CAT_ACTS.duet.filter((d) => !d.walk);
      return this.playAct(this.pixie, pickAct(duets, this.pixie.userData, 'lastDuet'), this.oreo);
    }
    const cat = list[0];
    if (!cat || cat.userData.act || cat.userData.busy) return;
    if (small) {
      this.squash(cat, 0.18, 0.6);
      this.floatEmoji(Math.random() < 0.5 ? '✨' : '💗', cat.position.clone().add(new THREE.Vector3(0, 1.9, 0.3)), 3, 0.38);
      sfx.play(Math.random() < 0.5 ? 'mrrp' : 'meow', { p: cat === this.oreo ? 0.85 : 1.18 });
      return;
    }
    this.playAct(cat, pickAct(cat === this.pixie ? CAT_ACTS.pixie : CAT_ACTS.oreo, cat.userData, 'lastAct'));
  }

  resize() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.w = w; this.h = h;
    this.renderer.setSize(w, h);
    this.comic?.setSize(w, h);
    const cam = this.camera;
    cam.aspect = w / h;
    cam.updateProjectionMatrix();

    const top = 1 - (2 * this.insets.top) / h;
    const bottom = -1 + (2 * this.insets.bottom) / h;
    const dw = this.dressWho === 'both' ? 2.3 : 1.6;
    const pts = this.mode === 'dress' ? [[-dw, GROUND_Y, 0.9], [dw, GROUND_Y, 0.9], [-dw, 2.2, 0], [dw, 2.2, 0], [0, 2.75, -2.3]].map((p) => new THREE.Vector3(...p)) : (this.mode === 'menu'
      ? [[-2.5, 0, -0.6], [2.5, 0, -0.6], [-2.5, 0, 2.2], [2.5, 0, 2.2], [0, 3.0, 0.3], [0, -0.3, 2.4]]
      : [[-BW / 2 - 0.1, 0, -BD / 2], [BW / 2 + 0.1, 0, -BD / 2], [-BW / 2 - 0.1, 0, TRAY_Z + 0.8], [BW / 2 + 0.1, 0, TRAY_Z + 0.8],
        [-1.65, 1.35, -BD / 2 - 0.55], [1.65, 1.35, -BD / 2 - 0.55]]
    ).map((p) => new THREE.Vector3(...p));
    const dress = this.mode === 'dress';
    const elev = THREE.MathUtils.degToRad(dress ? 14 : 47);
    const dir = new THREE.Vector3(0, Math.sin(elev), Math.cos(elev));
    const up = new THREE.Vector3(0, Math.cos(elev), -Math.sin(elev));
    const target = dress ? new THREE.Vector3(0, 0.8, 0) : new THREE.Vector3(0, 0, 0.5);
    const place = (d) => { cam.position.copy(target).addScaledVector(dir, d); cam.lookAt(target); cam.updateMatrixWorld(); };
    const bounds = () => {
      let minY = 9, maxY = -9, maxX = 0;
      for (const p of pts) { const v = p.clone().project(cam); minY = Math.min(minY, v.y); maxY = Math.max(maxY, v.y); maxX = Math.max(maxX, Math.abs(v.x)); }
      return { minY, maxY, maxX };
    };
    for (let pass = 0; pass < 3; pass++) {
      let lo = dress ? 1.5 : 4, hi = 80;
      for (let i = 0; i < 28; i++) {
        const d = (lo + hi) / 2; place(d);
        const b = bounds();
        const span = (b.maxY - b.minY) <= (top - bottom) * 0.97 && b.maxX <= 0.97;
        if (span) hi = d; else lo = d;
      }
      place(hi);
      const b = bounds();
      // game: pin the scene to the top (no dead space above the stream); menu: centre it
      const shift = this.mode === 'menu' || dress ? ((b.maxY + b.minY) / 2 - (top + bottom) / 2) : (b.maxY - top * 0.985);
      const visH = 2 * hi * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
      target.addScaledVector(up, shift * visH / 2);
    }
    this.camTarget.copy(target);
    const dist = cam.position.distanceTo(target);
    this.scene.fog.near = dist * 1.4; this.scene.fog.far = dist * 3.2;
    this.camBase.copy(cam.position);
  }

  // ---------------- screen helpers ----------------
  screenOf(v3) {
    const v = v3.clone().project(this.camera);
    return { x: (v.x + 1) / 2 * this.w, y: (1 - v.y) / 2 * this.h };
  }
  screenPos(at, y = 0.6) { const p = cellPos(...at); p.y = y; return this.screenOf(p); }
  catScreenPos(who) { const c = who === 'oreo' ? this.oreo : this.pixie; return this.screenOf(c.position.clone().add(new THREE.Vector3(0, 1.4, 0))); }

  rayToPlane(x, y, planeY) {
    const ndc = new THREE.Vector2((x / this.w) * 2 - 1, -(y / this.h) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    const hit = new THREE.Vector3();
    return this.raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -planeY), hit) ? hit : null;
  }
  cellAtWorld(p, tol = 0.62) {
    const c = Math.round(p.x / S + (cols - 1) / 2), r = Math.round(p.z / SZ + (rows - 1) / 2);
    if (c < 0 || r < 0 || c >= cols || r >= rows) return null;
    const cp = cellPos(c, r);
    return Math.hypot(cp.x - p.x, cp.z - p.z) <= S * tol ? [c, r] : null;
  }
  /** Screen point -> board cell (for boosters). */
  pickCell(x, y) { const p = this.rayToPlane(x, y, 0.15); return p ? this.cellAtWorld(p, 0.7) : null; }
  /** Screen point -> tray slot index or null. Generous touch area. */
  trayHit(x, y) {
    const p = this.rayToPlane(x, y, 0.1); if (!p) return null;
    let best = null, bd = 0.95;
    this.tray.forEach((o, i) => { if (!o) return; const d = Math.hypot(p.x - trayPos(i).x, p.z - trayPos(i).z); if (d < bd) { bd = d; best = i; } });
    return best;
  }
  hasPlate(at) { return this.cellMap.has(key(at)); }
  hasTile(at) { return this.tiles.has(key(at)); }
  tileKind(at) { return this.tiles.get(key(at))?.userData.kind; }
  /** What twist sits on this cell, for tap tips: a tile kind, or 'gift' / 'rush' for special plates. */
  twistAt(at) { const t = this.tileKind(at); if (t) return t; const p = this.plateAt(at); return p?.userData.box ? 'gift' : p?.userData.rush ? 'rush' : null; }
  plateAt(at) { return this.plates.get(this.cellMap.get(key(at))); }

  highlight(cell, mode = 'ok') {
    for (const [k, d] of this.discs) {
      const on = cell && k === key(cell);
      d.material.color.setHex(on ? (mode === 'ok' ? 0xffd35c : mode === 'pick' ? 0x6fe3ff : 0xff6b6b) : 0x8a4e25);
      d.scale.setScalar(on ? 1.06 : 1);
    }
  }

  // ---------------- drag ----------------
  /** src: a tray slot, or a board cell [c, r]. Board plates can only be tossed, never moved to another cell. */
  startDrag(src) {
    const obj = this.heldPlate(src); if (!obj) return false;
    this.drag = { src, obj, target: obj.position.clone(), cell: null, canToss: true, river: false };
    if (Array.isArray(src)) this.drag.target.y = 0.35;
    to(obj.scale, { x: 1.12, y: 1.12, z: 1.12 }, 0.16, ease.outBack);
    sfx.play('hop', { i: 2 });
    return true;
  }
  heldPlate(src) { return Array.isArray(src) ? this.plateAt(src) : this.tray[src]; }
  overRiver() { return !!this.drag?.river; }
  riverPos() { return this.screenOf(new THREE.Vector3(0, GROUND_Y, STREAM_Z)); }
  dragTo(x, y) {
    if (!this.drag) return;
    const p = this.rayToPlane(x, y, 0.55); if (!p) return;
    // lift the plate a bit above the finger so it stays visible
    p.z -= 0.95;
    this.drag.target.copy(p);
    this.drag.river = this.drag.canToss && p.z < -BD / 2 - 0.35;
    if (Array.isArray(this.drag.src)) return;
    const cell = this.cellAtWorld(p, 0.75);
    const free = cell && !this.hasPlate(cell) && !this.hasTile(cell);
    this.drag.cell = free ? cell : null;
    this.highlight(cell, free ? 'ok' : 'bad');
  }
  /** Returns the cell under the dragged plate (or null). */
  endDrag() { const c = this.drag?.cell ?? null; if (this.drag) this.drag.canToss = false; this.highlight(null); return c; }
  dropBack(src) {
    const obj = this.heldPlate(src); this.drag = null; if (!obj) return;
    const from = obj.position.clone(), dest = Array.isArray(src) ? cellPos(...src) : trayPos(src);
    to(obj.rotation, { z: 0 }, 0.2);
    tween({ dur: 0.32, ease: ease.outBack, onUpdate: (k) => { obj.position.lerpVectors(from, dest, k); } });
    to(obj.scale, { x: 1, y: 1, z: 1 }, 0.25, ease.outBack);
  }

  // ---------------- run lifecycle ----------------
  reset() {
    for (const o of this.plates.values()) this.scene.remove(o);
    for (const o of this.tray) if (o) this.scene.remove(o);
    this.plates.clear(); this.cellMap.clear(); this.tray = [null, null, null];
    for (const o of this.tiles.values()) this.scene.remove(o);
    this.tiles.clear();
    this.chain = 0; this.near = []; this.punch = 0; this.lastLetter = -1;
    this.drag = null; this.fever(false); this.setDanger(0);
    this.cats.forEach((c) => { c.userData.mood = 'idle'; });
    if (this.oreo.userData.hat) { this.oreo.userData.head.remove(this.oreo.userData.hat); this.oreo.userData.hat = null; }
  }

  async play(beats) { for (const b of beats) await this.beat(b); }

  beat(b) {
    const h = this['on_' + b.type];
    if (!h) return Promise.resolve();
    this.beating++;
    return h.call(this, b).finally(() => { this.beating--; });
  }

  // ---------------- beats ----------------
  async on_tray(b) {
    if (b.reroll) {
      this.tray.forEach((o) => o && to(o.scale, { x: 0.01, y: 0.01, z: 0.01 }, 0.18, ease.inQuad).then(() => this.scene.remove(o)));
      await wait(0.15);
    }
    sfx.play('swoosh');
    const jobs = b.plates.map((p, i) => {
      if (!p) { this.tray[i] = null; return null; }
      const obj = M.makePlate(p);
      this.decorate(obj, p);
      this.scene.add(obj);
      this.tray[i] = obj;
      const dest = trayPos(i), from = dest.clone().add(new THREE.Vector3(7, 0, 0));
      obj.position.copy(from);
      return tween({ dur: 0.42, delay: i * 0.08, ease: ease.outBack, onUpdate: (k) => obj.position.lerpVectors(from, dest, k) });
    });
    await Promise.all(jobs.filter(Boolean));
  }

  /** Back to a board she left: the plates pop up where they were, and the tray slides in. */
  async on_resume(b) {
    if (b.fever > 0) this.fever(true);
    for (const t of b.tiles) this.on_tile({ ...t, silent: true });
    const jobs = b.cells.map((p, i) => {
      if (!p) return null;
      const obj = this.boardPlate(p, [i % CONFIG.board.cols, Math.floor(i / CONFIG.board.cols)]);
      if (this.reduceMotion) return null;
      return tween({ dur: 0.3, delay: i * 0.02, ease: ease.outBack, onUpdate: (k) => obj.scale.setScalar(Math.max(0.01, k)) });
    });
    await Promise.all([...jobs, this.on_tray({ plates: b.tray })]);
  }

  async on_place(b) {
    const obj = this.tray[b.trayIndex];
    this.tray[b.trayIndex] = null;
    this.drag = null;
    this.chain = 0;
    this.plates.set(b.plateId, obj);
    this.cellMap.set(key(b.at), b.plateId);
    const from = obj.position.clone(), dest = cellPos(...b.at);
    await tween({ dur: 0.14, ease: ease.inQuad, onUpdate: (k) => { obj.position.lerpVectors(from, dest, k); } });
    sfx.play('place');
    to(obj.rotation, { z: 0, x: 0 }, 0.2);
    this.squash(obj, 0.32);
    this.cats.forEach((c) => this.lookAtPoint(c, dest));
    await wait(0.08);
  }

  // ---------------- twists ----------------
  /** Gift box / double-decker / cherry dressing on a tray plate. */
  decorate(obj, p) {
    if (p.special === 'gift') { const b = TW.giftBox(p.slices.map((s) => s.f).join('').length); /* same paper when a saved board comes back */ obj.add(b); obj.userData.box = b; obj.userData.holder.visible = false; }
    else if (p.special === 'double') { const d = TW.doubleDeck(); obj.add(d); obj.userData.deck = d; }
    else if (p.special === 'cherry') { const c = TW.cherryTop(); obj.add(c); obj.userData.cherry = c; }
  }

  async on_tile(b) {
    const mk = b.kind === 'nap' ? TW.napKitten(CAT_PAL[b.who] || CAT_PAL.pixie) : b.kind === 'frost' ? TW.frostBlock() : TW.lockBlock();
    mk.userData.kind = b.kind; mk.userData.who = b.who;
    const p = cellPos(...b.at); mk.position.copy(p);
    this.scene.add(mk); this.tiles.set(key(b.at), mk);
    if (b.kind === 'frost' && b.hp < CONFIG.twists.frost.hp) this.crack(mk);
    if (b.silent) return;
    if (b.kind === 'nap') {
      // the kitten pads in from the side and flops down for a nap
      const from = p.clone().add(new THREE.Vector3(p.x < 0 ? -5 : 5, 0, 0));
      mk.position.copy(from);
      sfx.play('mrrp', { p: b.who === 'oreo' ? 0.85 : 1.2 });
      await tween({ dur: 0.6, ease: ease.outCubic, onUpdate: (k) => { mk.position.lerpVectors(from, p, k); mk.position.y = Math.abs(Math.sin(k * Math.PI * 4)) * 0.15; } });
      this.squash(mk, 0.3);
      this.floatEmoji('💤', p.clone().add(new THREE.Vector3(0, 0.7, 0)), 2, 0.34);
    } else {
      mk.position.y = 3;
      await to(mk.position, { y: 0 }, 0.45, ease.outBounce);
      sfx.play('land');
      this.particles.spawn(p.clone().add(new THREE.Vector3(0, 0.3, 0)), { kind: 'sparkle', count: 12, colors: [0xffffff, 0xbfefff], emissive: true, speed: 1.6, up: 2 });
    }
  }
  /** Half-thawed frost. */
  crack(mk) { mk.userData.ice.material = M.mat(0xd9f6ff, { roughness: 0.3, transparent: true, opacity: 0.5, emissive: 0x1a3a4a }); }
  async on_tileHit(b) {
    const mk = this.tiles.get(key(b.at)); if (!mk) return;
    if (b.kind === 'nap') {
      const cat = mk.userData.cat;
      sfx.play(b.hp === 1 ? 'mrrp' : 'purr', { p: mk.userData.who === 'oreo' ? 0.85 : 1.2, len: 0.4 });
      await tween({ dur: 0.4, onUpdate: (k) => { cat.rotation.z = Math.sin(k * Math.PI * 3) * 0.18 * (1 - k); } });
      this.floatEmoji(b.hp === 1 ? '😾' : '💤', mk.position.clone().add(new THREE.Vector3(0, 0.7, 0)), 1, 0.34);
    } else if (b.kind === 'frost') {
      sfx.play('clear');
      this.crack(mk);
      this.particles.spawn(mk.position.clone().add(new THREE.Vector3(0, 0.5, 0)), { kind: 'crumb', count: 14, colors: [0xffffff, 0xbfefff], speed: 2.2, up: 2.5 });
      await tween({ dur: 0.3, onUpdate: (k) => { mk.rotation.z = Math.sin(k * 30) * 0.06 * (1 - k); } });
    }
  }
  async on_tileGone(b) {
    const mk = this.tiles.get(key(b.at)); if (!mk) return;
    this.tiles.delete(key(b.at));
    const p = mk.position.clone();
    if (b.kind === 'nap') {
      const cat = mk.userData.cat;
      sfx.play('meow', { p: mk.userData.who === 'oreo' ? 0.85 : 1.2 });
      this.floatHearts(p.clone().add(new THREE.Vector3(0, 0.6, 0)), 2);
      // stretch, then hop off the board
      await tween({ dur: 0.35, ease: ease.outBack, onUpdate: (k) => { cat.scale.set(1 + 0.3 * k, 1 + 0.4 * k, 1); } });
      const dir = p.x < 0 ? -1 : 1;
      await tween({ dur: 0.55, ease: ease.inQuad, onUpdate: (k) => { mk.position.set(p.x + dir * 6 * k, Math.sin(k * Math.PI * 3) * 0.4, p.z); } });
    } else if (b.kind === 'frost') {
      sfx.play('smash');
      this.particles.spawn(p.clone().add(new THREE.Vector3(0, 0.4, 0)), { kind: 'crumb', count: 26, colors: [0xffffff, 0xbfefff, 0x9fe0ff], speed: 3.2, up: 3.5 });
      if (b.wild) { this.particles.spawn(p.clone().add(new THREE.Vector3(0, 0.6, 0)), { kind: 'sparkle', count: 18, colors: [0xff9fcf, 0x8fe3c0, 0xfff1a8], emissive: true, speed: 2, up: 3 }); this.floatEmoji('🍨', p.clone().add(new THREE.Vector3(0, 0.6, 0)), 1, 0.45); }
      await to(mk.scale, { x: 0.01, y: 0.01, z: 0.01 }, 0.2, ease.inQuad);
    } else {
      // a golden key flies in, turns, and the lock pops open
      const k = TW.goldKey(); k.position.copy(p).add(new THREE.Vector3(0, 2.2, 1)); this.scene.add(k);
      if (b.key) sfx.play('letter');
      await tween({ dur: 0.45, ease: ease.outCubic, onUpdate: (t) => { k.position.lerpVectors(p.clone().add(new THREE.Vector3(0, 2.2, 1)), p.clone().add(new THREE.Vector3(0, 0.35, 0.3)), t); k.rotation.y = t * 6; } });
      await tween({ dur: 0.2, onUpdate: (t) => { k.rotation.x = t * Math.PI / 2; } });
      sfx.play('tada'); this.scene.remove(k);
      const lk = mk.userData.lock;
      await tween({ dur: 0.3, ease: ease.outBack, onUpdate: (t) => { lk.position.y = 0.32 + t * 0.8; lk.rotation.z = t * 1.2; } });
      this.particles.spawn(p.clone().add(new THREE.Vector3(0, 0.3, 0)), { kind: 'sparkle', count: 20, colors: [0xffd700, 0xfff1a8], emissive: true, speed: 2.5, up: 3 });
      await to(mk.scale, { x: 0.01, y: 0.01, z: 0.01 }, 0.2, ease.inQuad);
    }
    this.scene.remove(mk);
  }
  async on_unwrap(b) {
    const obj = this.plates.get(b.plateId); if (!obj) return;
    const box = obj.userData.box;
    if (box) {
      sfx.play('whee');
      const lid = box.userData.lid;
      await tween({ dur: 0.35, ease: ease.outCubic, onUpdate: (k) => { lid.position.y = k * 1.4; lid.rotation.z = k * 1.5; } });
      this.particles.spawn(obj.position.clone().add(new THREE.Vector3(0, 0.6, 0)), { count: 24, colors: [0xff5c8a, 0xffd23f, 0x5fd3ff, 0x8a5cf6], speed: 3, up: 3.5 });
      obj.remove(box); obj.userData.box = null;
    }
    this.arrange(obj, b.order);
    obj.userData.holder.visible = true;
    for (const s of b.slices) { const sl = obj.userData.slices.get(s.id); if (sl) { M.dressSlice(sl, s); M.setGap(sl, M.GAP); } }
    this.wobble(obj);
    await wait(0.2);
  }
  /** Register a plate that arrives straight on the board (second layer / swan delivery). */
  boardPlate(p, at) {
    const obj = M.makePlate(p);
    this.decorate(obj, p);
    if (p.rush) { obj.userData.rush = TW.rushRibbon(p.rush); obj.add(obj.userData.rush); TW.setRushFlag(obj.userData.rush, p.rush); }
    obj.position.copy(cellPos(...at));
    this.scene.add(obj);
    this.plates.set(p.id, obj); this.cellMap.set(key(at), p.id);
    return obj;
  }
  async on_reload(b) {
    await wait(0.15);
    const obj = this.boardPlate(b.plate, b.at);
    const y = obj.position.y; obj.position.y = y + 2.5;
    sfx.play('swoosh');
    await to(obj.position, { y }, 0.4, ease.outBounce);
    sfx.play('place'); this.squash(obj, 0.3);
    this.floatEmoji('✨', obj.position.clone().add(new THREE.Vector3(0, 0.6, 0)), 2, 0.34);
  }
  async on_rush(b) {
    const obj = this.boardPlate({ ...b.plate, rush: b.moves }, b.at);
    const dest = obj.position.clone(), from = dest.clone().add(new THREE.Vector3(0, 4, -4));
    const swans = [M.makeSwan(), M.makeSwan()];
    swans.forEach((s, i) => { s.scale.setScalar(0.6); this.scene.add(s); });
    sfx.play('honk');
    await tween({ dur: 0.9, ease: ease.outCubic, onUpdate: (k) => {
      obj.position.lerpVectors(from, dest, k);
      swans.forEach((s, i) => { s.position.copy(obj.position).add(new THREE.Vector3((i ? 0.45 : -0.45), 0.9 + Math.sin(k * 12 + i) * 0.08, 0)); s.rotation.y = i ? -0.4 : 0.4; });
    } });
    sfx.play('place'); this.squash(obj, 0.3);
    this.floatHearts(dest.clone().add(new THREE.Vector3(0, 1.2, 0)), 1);
    const s0 = swans.map((s) => s.position.clone());
    tween({ dur: 0.8, ease: ease.inQuad, onUpdate: (k) => swans.forEach((s, i) => { s.position.set(s0[i].x + (i ? 4 : -4) * k, s0[i].y + 3 * k, s0[i].z - 2 * k); }) })
      .then(() => swans.forEach((s) => this.scene.remove(s)));
  }
  on_rushTick(b) { const o = this.plates.get(b.plateId); if (o?.userData.rush) { TW.setRushFlag(o.userData.rush, b.moves); this.squash(o.userData.rush, 0.2); } return Promise.resolve(); }
  on_rushEnd(b) { const o = this.plates.get(b.plateId); if (o?.userData.rush) { o.remove(o.userData.rush); o.userData.rush = null; } return Promise.resolve(); }
  on_rushWin(b) {
    sfx.play('tada');
    const p = cellPos(...b.at).add(new THREE.Vector3(0, 0.8, 0));
    this.floatEmoji('🦢', p, 2, 0.45);
    this.particles.spawn(p, { kind: 'sparkle', count: 24, colors: [0x5fd3ff, 0xffffff, 0xffd700], emissive: true, speed: 3, up: 3 });
    return wait(0.15);
  }
  async on_cherry(b) {
    const obj = this.plates.get(b.plateId);
    const p = cellPos(...b.at);
    if (obj) {
      this.plates.delete(b.plateId); this.cellMap.delete(key(b.at));
      const ch = obj.userData.cherry;
      if (ch) await to(ch.scale, { x: 1.6, y: 1.6, z: 1.6 }, 0.2, ease.outBack);
      sfx.play('pop', { combo: 3 });
      if (!this.reduceMotion) this.shake = 0.15;
      this.particles.spawn(p.clone().add(new THREE.Vector3(0, 0.4, 0)), { count: 30, colors: [0xe0243c, 0xff5c8a, 0xffffff], speed: 4, up: 3.5 });
      to(obj.scale, { x: 0.01, y: 0.01, z: 0.01 }, 0.2, ease.inQuad).then(() => this.scene.remove(obj));
    }
    // stray slices hop off the plates around it
    const jobs = b.shed.map((s) => {
      const o = this.plates.get(s.plateId); if (!o) return null;
      const out = s.sliceIds.map((id) => { const sl = o.userData.slices.get(id); o.userData.slices.delete(id); return sl; }).filter(Boolean);
      this.wobble(o);
      return Promise.all(out.map((sl, k) => {
        const from = sl.position.clone();
        const dir = o.position.clone().sub(p).setY(0).normalize().multiplyScalar(1.4);
        return tween({ dur: 0.45, delay: k * 0.04, ease: ease.inQuad, onUpdate: (t) => { sl.position.set(from.x + dir.x * t, from.y + Math.sin(t * Math.PI) * 0.9, from.z + dir.z * t); sl.scale.setScalar(1 - t); } })
          .then(() => sl.parent?.remove(sl));
      }));
    });
    await Promise.all(jobs.filter(Boolean));
  }

  squash(obj, amt = 0.25, dur = 0.5) {
    const b = obj.userData.baseScale ?? 1;
    obj.scale.set(b * (1 + amt * 0.6), b * (1 - amt), b * (1 + amt * 0.6));
    return to(obj.scale, { x: b, y: b, z: b }, dur, ease.outElastic);
  }

  /** Seat every slice in this order at once. Only for plates nobody can see yet. */
  arrange(obj, order) { order.forEach((id, i) => { const sl = obj.userData.slices.get(id); if (sl) { sl.userData.seat = i; sl.rotation.y = M.slotAngle(i); } }); }

  /** How a plate must turn so these seats face another plate: { by: signed angle, dur }, the shorter way round. */
  aim(obj, seats, at, speed) {
    const TURN = Math.PI * 2, p = obj.position;
    const slots = seats.map(M.slotAngle);
    const middle = Math.atan2(slots.reduce((n, a) => n + Math.sin(a), 0), slots.reduce((n, a) => n + Math.cos(a), 0)) + M.slotAngle(0.5);
    let by = Math.atan2(p.z - at.z, at.x - p.x) - middle - obj.userData.holder.rotation.y;
    by -= Math.round(by / TURN) * TURN;
    if (Math.abs(by) < 0.02) return { by: 0, dur: 0 };   // already facing
    const [quick, half] = CONFIG.spin.aim;
    return { by, dur: lerp(quick, half, Math.abs(by) / Math.PI) * speed };
  }
  turnBy(obj, { by, dur }) {
    const h = obj.userData.holder, from = h.rotation.y % (Math.PI * 2);
    return tween({ dur, ease: ease.inOutSine, onUpdate: (k) => { h.rotation.y = from + by * k; } });
  }

  /**
   * Matching slices jump to their new plate; nothing else on either plate moves. A plate only turns to line up
   * when every slice on it is the flavour being moved, so other flavours never get swung around.
   * One thing at a time: giver turns, catcher turns, then the slices jump between plates standing still.
   * `b.over` is a full plate in between: the slices bounce off the top of it on the way.
   */
  async on_transfer(b) {
    const src = this.plateAt(b.from), dst = this.plateAt(b.to);
    if (!src || !dst) return;
    const T = CONFIG.spin, calm = this.reduceMotion;
    this.chain = (this.chain || 0) + 1;
    const speed = Math.max(T.rush[1], 1 - (this.chain - 1) * T.rush[0]);
    const way = (b.to[0] - b.from[0] || b.to[1] - b.from[1]) > 0 ? -1 : 1;   // roll in the direction of travel
    const over = b.over ? this.plateAt(b.over) : null;
    const seatOf = (sl) => sl.userData.seat;
    const bySeat = new Map(b.sliceIds.map((id) => src.userData.slices.get(id)).filter(Boolean).map((sl) => [seatOf(sl), sl]));
    if (!bySeat.size) return;
    const moving = inARow([...bySeat.keys()]).map((n) => bySeat.get(n));
    const matches = (sl) => sl.userData.slice.f === b.f;
    const here = [...dst.userData.slices.values()], mates = here.filter(matches), others = here.filter((sl) => !matches(sl));

    if (!calm && [...src.userData.slices.values()].every(matches)) await this.turnBy(src, this.aim(src, moving.map(seatOf), (over || dst).position, speed));
    const come = (over || src).position, p = dst.position;
    const toward = (Math.atan2(p.z - come.z, come.x - p.x) - dst.userData.holder.rotation.y) / M.slotAngle(1) - 0.5;
    const seats = seat(others.map(seatOf), mates.map(seatOf), moving.length, toward);
    if (!calm && mates.length && !others.length) {
      sfx.play('twirl', { i: this.chain % 4 });
      await this.turnBy(dst, this.aim(dst, seats.arrive, come, speed));
    }

    const jumps = moving.map((sl, k) => ({ sl, from: src, seat: seats.arrive[k], over, wait: k * T.stagger * speed, note: k + (this.chain % 4) }));
    // a match that was boxed in between other flavours hops over to join them
    mates.forEach((sl, k) => { if (seats.mates[k] !== seatOf(sl)) jumps.push({ sl, from: dst, seat: seats.mates[k], over: null, wait: 0 }); });
    for (const { sl } of jumps) { src.userData.slices.delete(sl.userData.id); dst.userData.slices.set(sl.userData.id, sl); }
    await Promise.all(jumps.map((j) => this.jump(j, dst, { way, speed, calm })));
    sfx.play('land');
    if (calm) return;
    this.particles.spawn(dst.position.clone().add(new THREE.Vector3(0, 0.45, 0)), { count: 4 + moving.length * 2, colors: [FLAVOUR[b.f]?.frosting ?? 0xffffff, 0xffffff], speed: 2, up: 2, life: 0.6 });
  }

  /** One slice jumps from where it is into a seat on dst, turning in the air so its tip points at the centre. */
  jump({ sl, from: plate, seat: n, over, wait: wait0, note }, dst, { way, speed, calm }) {
    const T = CONFIG.spin, hold = dst.userData.holder, TURN = Math.PI * 2;
    const slot = M.slotAngle(n), plateYaw = hold.rotation.y;
    // Work in the new plate's space, ignoring which way it faces, and follow the middle of the slice rather than its tip.
    const yaw0 = plate.userData.holder.rotation.y + sl.rotation.y;
    const from = dst.worldToLocal(sl.getWorldPosition(new THREE.Vector3())).sub(hold.position).add(MID.clone().applyAxisAngle(UP, yaw0));
    const bounce = over && dst.worldToLocal(over.position.clone()).sub(hold.position).setY(M.CAKE_TOP);
    sl.userData.seat = n;
    hold.add(sl);
    let turn = plateYaw + slot - yaw0;
    turn -= Math.round(turn / TURN) * TURN;
    if (!calm && Math.abs(turn) > Math.PI / 2 && Math.sign(turn) !== way) turn += way * TURN;   // slices that jump together turn the same way
    const air = (calm ? 0.28 : T.hop) * speed * (over ? 1.8 : 1), total = wait0 + air;
    const pose = (u) => {
      const t = ease.inOutSine(u), up = Math.abs(Math.sin(Math.PI * t * (over ? 2 : 1)));
      const yaw = yaw0 + turn * t;
      const to = sl.position.copy(MID).applyAxisAngle(UP, plateYaw + slot);
      if (!over) to.lerp(from, 1 - t);
      else if (t < 0.5) to.lerpVectors(from, bounce, t * 2);
      else to.lerp(bounce, 2 - t * 2);
      to.sub(MID.clone().applyAxisAngle(UP, yaw));
      sl.position.y += up * T.height;
      sl.position.applyAxisAngle(UP, -plateYaw);
      sl.rotation.set(0, yaw - plateYaw, 0);
      const st = calm ? 0 : up * T.stretch;
      sl.scale.set(1 - st * 0.4, 1 + st, 1 - st * 0.4);
    };
    pose(0);
    let hopped = note === undefined, bounced = !over;
    return tween({
      dur: total, ease: ease.linear,
      onUpdate: (raw) => {
        const u = Math.max(0, (raw * total - wait0) / air);
        if (!hopped && u > 0) { hopped = true; sfx.play('hop', { i: note }); }
        if (!bounced && u > 0.5) { bounced = true; sfx.play('land'); this.wobble(over); }
        pose(Math.min(u, 1));
      },
    }).then(() => {
      sl.position.set(0, 0, 0); sl.rotation.y = slot;
      // only the slice that landed squashes, not its neighbours
      sl.scale.set(1.12, 0.84, 1.12);
      to(sl.scale, { x: 1, y: 1, z: 1 }, 0.45, ease.outElastic);
    });
  }

  wobble(obj) {
    const h = obj.userData.holder;
    h.scale.set(1.12, 0.84, 1.12);
    to(h.scale, { x: 1, y: 1, z: 1 }, 0.45, ease.outElastic);
  }

  async on_clear(b) {
    const obj = this.plates.get(b.plateId);
    if (!obj) return;
    this.plates.delete(b.plateId);
    if (this.cellMap.get(key(b.at)) === b.plateId) this.cellMap.delete(key(b.at));
    sfx.play('clear');
    to(obj.rotation, { y: obj.rotation.y + 2 }, 0.25, ease.inQuad);
    await to(obj.scale, { x: 0.01, y: 0.01, z: 0.01 }, 0.22, ease.inQuad);
    this.scene.remove(obj);
  }

  async on_wild(b) {
    const obj = this.plates.get(b.plateId);
    if (!obj) return;
    for (const id of b.sliceIds) {
      const sl = obj.userData.slices.get(id);
      if (sl) { const s = { ...sl.userData.slice, f: b.f }; M.dressSlice(sl, s); M.setGap(sl, M.GAP); }
    }
    this.particles.spawn(obj.position.clone().add(new THREE.Vector3(0, 0.5, 0)), { kind: 'sparkle', count: 14, colors: [0xffffff, 0xffe066, 0x9be8ff], emissive: true, speed: 1.6, up: 2.5, gravity: 3 });
    sfx.play('letter');
    await wait(0.25);
  }

  async on_complete(b) {
    this.chain = 0;
    const obj = this.plates.get(b.plateId);
    if (!obj) return;
    this.plates.delete(b.plateId);
    if (this.cellMap.get(key(b.at)) === b.plateId) this.cellMap.delete(key(b.at));
    const fl = FLAVOUR[b.f];
    if (b.rare || b.bday) {
      this.particles.spawn(obj.position.clone().add(new THREE.Vector3(0, 0.8, 0)), { kind: 'confetti', count: 45, speed: 4, up: 5, gravity: 4, life: 1.8, colors: [0xff3d8b, 0x2de2e6, 0xffe066, 0x9b5de5, 0x06d6a0, 0xffffff] });
      this.catReact('hop');
    }
    // close the gaps -> whole cake
    for (const sl of obj.userData.slices.values()) {
      const g0 = sl.userData.gap;
      tween({ dur: 0.14, onUpdate: (k) => M.setGap(sl, g0 * (1 - k)) });
    }
    await wait(0.12);
    const J = CONFIG.juice, heat = b.heat || 1;
    sfx.play('pop', { heat, finale: b.finale });
    if (!this.reduceMotion) {
      if (heat > 1) this.punch = Math.min(J.punch[1], J.punch[0] * heat);
      if (b.finale) { this.punch = J.punch[1]; slowMo(...J.slow); }
    }
    const y0 = obj.position.y;
    to(obj.scale, { x: 1.22, y: 1.22, z: 1.22 }, CONFIG.spin.lift, ease.outBack);
    await tween({ dur: CONFIG.spin.lift, ease: ease.outBack, onUpdate: (k) => { obj.position.y = y0 + 0.75 * k; } });
    const at = obj.position.clone().add(new THREE.Vector3(0, 0.3, 0));
    const grow = Math.min(1, (heat - 1) / 6);
    this.particles.spawn(at, { count: Math.min(J.burst[2], J.burst[0] + J.burst[1] * (heat - 1)), colors: [fl.frosting, fl.sponge, 0xff5d8f, 0x4cc9f0, 0xffd166], speed: 3.2 + grow * 1.6, up: 3.6 + grow, size: 1 + grow * 0.6 });
    if (b.finale) { this.shockwave(at, fl.frosting); this.particles.spawn(at, { count: 24, kind: 'sparkle', colors: [0xffffff, 0xffe066], emissive: true, speed: 4, up: 4, size: 1.3 }); }
    if (b.gold) this.particles.spawn(at, { count: 26, kind: 'sparkle', colors: [0xffd700, 0xfff1a8], emissive: true, speed: 3.5, up: 4 });
    if ((b.combo || 1) >= 2) this.catReact('purr');
    else this.catReact('hop', Math.random() < 0.5 ? this.oreo : this.pixie);
    if (!b.gold && !fl.egg && Math.random() < 0.35) this.gobble(obj); else this.sailAway(obj, b);
    await wait(0.1);
  }

  /** A ring that sweeps out across the board. */
  shockwave(pos, color) {
    const ring = new THREE.Mesh(this.ringGeo ||= new THREE.RingGeometry(0.82, 1, 48), new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.copy(pos);
    ring.layers.set(1);   // overlay: no ink outline in comic style
    this.scene.add(ring);
    tween({ dur: 0.45, ease: ease.outCubic, onUpdate: (k) => { ring.scale.setScalar(0.4 + k * 2.6); ring.material.opacity = 0.85 * (1 - k); } })
      .then(() => { this.scene.remove(ring); ring.material.dispose(); });
  }

  /** A pair of swans glides in; the lead carries the cake away. Big combos get a heart moment. */
  sailAway(obj, b = {}) {
    const gold = !!b.gold;
    const lead = M.makeSwan({ gold }), mate = M.makeSwan({ gold });
    const tx = THREE.MathUtils.clamp(obj.position.x, -2.2, 2.2);
    const zl = STREAM_Z + 0.28, zm = STREAM_Z - 0.32;
    for (const sw of [lead, mate]) { sw.scale.setScalar(0.8); sw.userData.baseScale = 0.8; sw.position.set(-9, GROUND_Y, 0); this.scene.add(sw); }
    lead.position.z = zl; mate.position.z = zm;
    const from = obj.position.clone();
    const seatWorld = new THREE.Vector3(tx - 0.08, GROUND_Y + 0.42 * 0.8, zl);
    tween({ dur: CONFIG.spin.sail, ease: ease.outCubic, onUpdate: (k) => { lead.position.x = lerp(-9, tx, k); mate.position.x = lerp(-9.6, tx - 0.55, k); } });
    tween({
      dur: CONFIG.spin.sail, ease: ease.inOutSine,
      onUpdate: (k) => { obj.position.lerpVectors(from, seatWorld, k); obj.position.y += Math.sin(Math.PI * k) * 1.4; obj.scale.setScalar(lerp(1.22, 0.58, k)); },
    }).then(async () => {
      lead.userData.seat.attach(obj);
      sfx.play('swoosh');
      this.squash(lead, 0.15, 0.4);
      if ((b.combo || 1) >= 3 || gold) await this.swanHeart(lead, mate);
      const x0 = lead.position.x, xm = mate.position.x;
      return tween({ dur: 3, delay: 0.1, ease: ease.inQuad, onUpdate: (k) => {
        lead.position.x = lerp(x0, 11, k); mate.position.x = lerp(xm, 10.4, k);
        lead.position.y = GROUND_Y + Math.sin(k * 20) * 0.03; mate.position.y = GROUND_Y + Math.sin(k * 20 + 1.5) * 0.03;
        mate.userData.neck.rotation.z = Math.sin(k * 14) * 0.05;
      } });
    }).then(() => { this.scene.remove(lead); this.scene.remove(mate); });
  }

  /** The two swans turn to face each other so their necks make a heart. */
  async swanHeart(a, b) {
    const home = b.position.clone();
    const meet = new THREE.Vector3(a.position.x + 1.3, GROUND_Y, a.position.z);
    const from = b.position.clone();
    await Promise.all([
      tween({ dur: 0.45, ease: ease.inOutSine, onUpdate: (k) => b.position.lerpVectors(from, meet, k) }),
      to(b.rotation, { y: Math.PI }, 0.45, ease.inOutSine),
    ]);
    const heart = M.badge('💗', { emoji: true }, 0.7);
    heart.position.set(a.position.x + 0.65, GROUND_Y + 1.35, a.position.z);
    this.scene.add(heart);
    sfx.play('letter');
    this.particles.spawn(heart.position, { kind: 'sparkle', count: 10, colors: [0xff7aa8, 0xffffff], emissive: true, speed: 1.2, up: 1.5, gravity: 1 });
    await tween({ dur: 0.8, onUpdate: (k) => { heart.scale.setScalar(0.7 + Math.sin(k * Math.PI * 3) * 0.12); heart.position.y = GROUND_Y + 1.35 + k * 0.3; } });
    this.scene.remove(heart);
    const back = new THREE.Vector3(a.position.x - 0.55, GROUND_Y, home.z);
    await Promise.all([
      tween({ dur: 0.45, ease: ease.inOutSine, onUpdate: (k) => b.position.lerpVectors(meet, back, k) }),
      to(b.rotation, { y: 0 }, 0.35),
    ]);
  }

  /** Ambient: a swan pair drifts past now and then. */
  ambientSwans() {
    if (this.mode === 'dress') return;
    const a = M.makeSwan(), b = M.makeSwan();
    [a, b].forEach((sw, i) => { sw.scale.setScalar(0.65); sw.rotation.y = Math.PI; sw.position.set(10 + i * 0.6, GROUND_Y, STREAM_Z + (i ? -0.3 : 0.3)); this.scene.add(sw); });
    tween({ dur: 9, ease: ease.linear, onUpdate: (k) => {
      a.position.x = lerp(10, -11, k); b.position.x = lerp(10.6, -10.4, k);
      a.position.y = GROUND_Y + Math.sin(k * 40) * 0.02; b.position.y = GROUND_Y + Math.sin(k * 40 + 1) * 0.02;
    } }).then(() => { this.scene.remove(a); this.scene.remove(b); });
  }

  /** A visiting cat dashes in from the side, gobbles the cake, and dashes off. */
  async gobble(obj) {
    const pal = M.VISITORS[Math.floor(Math.random() * M.VISITORS.length)];
    const cat = M.makeCat(pal);
    const side = Math.random() < 0.5 ? -1 : 1;
    const spot = obj.position.clone(); spot.y = 0;
    const start = new THREE.Vector3(side * (BW / 2 + 2.2), GROUND_Y, spot.z);
    const eat = new THREE.Vector3(spot.x + side * 0.55, 0, spot.z);
    cat.scale.setScalar(0.62); cat.userData.baseScale = 0.62;
    cat.position.copy(start);
    cat.rotation.y = -side * Math.PI / 2;
    this.scene.add(cat);
    // cake settles back down on its spot
    to(obj.position, { y: 0.05 }, 0.25, ease.outBounce);
    to(obj.scale, { x: 1, y: 1, z: 1 }, 0.25);
    sfx.play('meow');
    const run = (a, b, dur) => tween({ dur, ease: ease.inOutSine, onUpdate: (k) => {
      cat.position.lerpVectors(a, b, k);
      cat.position.y = lerp(a.y, b.y, k) + Math.abs(Math.sin(k * Math.PI * 4)) * 0.18;
    } });
    await run(start, eat, 0.55);
    const head = cat.userData.head;
    for (let i = 0; i < 3; i++) {
      await tween({ dur: 0.16, onUpdate: (k) => { head.rotation.x = 0.5 * Math.sin(Math.PI * k); } });
      sfx.play('chomp');
      obj.scale.setScalar(1 - (i + 1) * 0.3);
      this.particles.spawn(obj.position.clone().add(new THREE.Vector3(0, 0.25, 0)), { kind: 'crumb', count: 6, colors: [...obj.userData.slices.values()].slice(0, 2).map((sl) => FLAVOUR[sl.userData.slice.f]?.frosting ?? 0xffffff), speed: 1.4, up: 2 });
    }
    this.scene.remove(obj);
    sfx.play('purr');
    this.squash(cat, 0.2, 0.4);
    await wait(0.25);
    cat.rotation.y = side * Math.PI / 2;
    const exit = new THREE.Vector3(-side * (BW / 2 + 2.4), GROUND_Y, spot.z);
    await run(eat, exit, 0.75);
    this.scene.remove(cat);
  }

  /** Swan Lift: a pair of swans glides over and every slice of one flavour floats up to them. */
  async on_lift(b) {
    sfx.play('honk');
    const a = M.makeSwan(), m = M.makeSwan();
    const y = 2.6, z = STREAM_Z + 0.4;
    [a, m].forEach((sw, i) => { sw.scale.setScalar(0.8); sw.rotation.y = -Math.PI / 2; sw.position.set(-7 - i * 0.9, y, z); this.scene.add(sw); });
    const glide = tween({ dur: 2.2, ease: ease.inOutSine, onUpdate: (k) => { a.position.x = lerp(-7, 7, k); m.position.x = lerp(-7.9, 6.1, k); a.position.y = y + Math.sin(k * 12) * 0.08; m.position.y = y + Math.sin(k * 12 + 1) * 0.08; } })
      .then(() => { this.scene.remove(a); this.scene.remove(m); });
    await wait(0.5);
    const col = FLAVOUR[b.f]?.frosting ?? 0xffffff;
    const flights = [];
    b.lifted.forEach((l, li) => {
      const obj = this.plates.get(l.plateId);
      if (!obj) return;
      l.sliceIds.forEach((id, si) => {
        const sl = obj.userData.slices.get(id);
        if (!sl) return;
        obj.userData.slices.delete(id);
        this.scene.attach(sl);
        const p0 = sl.position.clone(), s0 = sl.scale.x;
        const target = new THREE.Vector3((Math.random() - 0.5) * 3, y + 0.2, z);
        flights.push(tween({ dur: 0.9, delay: (li * 2 + si) * 0.05, ease: ease.inOutSine, onUpdate: (k) => {
          sl.position.lerpVectors(p0, target, k); sl.position.y += Math.sin(Math.PI * k) * 1.2;
          sl.rotation.z = k * 2; sl.scale.setScalar(s0 * (1 - k * 0.8));
        } }).then(() => { this.scene.remove(sl); this.particles.spawn(target, { kind: 'sparkle', count: 4, speed: 1, up: 0.5, emissive: true, colors: [col, 0xffffff] }); }));
      });
    });
    sfx.play('whoosh');
    await Promise.all(flights);
    sfx.play('tinkle');
    for (const e of b.emptied) {
      const obj = this.plates.get(e.plateId);
      this.plates.delete(e.plateId); this.cellMap.delete(key(e.at));
      if (obj) to(obj.scale, { x: 0.01, y: 0.01, z: 0.01 }, 0.2, ease.inQuad).then(() => this.scene.remove(obj));
    }
    this.cats.forEach((c) => this.lookAtPoint(c, new THREE.Vector3(0, y, z)));
    await glide;
  }

  /** Cat Avalanche: a stampede of cats pours across the board, gobbling every plate. */
  async on_avalanche(b) {
    sfx.play('fever');
    if (!this.reduceMotion) this.shake = 0.35;
    const cols = 4, runners = [];
    const byRow = new Map();
    b.plates.forEach((p) => { const r = p.at[1]; if (!byRow.has(r)) byRow.set(r, []); byRow.get(r).push(p); });
    const rowsZ = [...new Set(b.plates.map((p) => p.at[1]))];
    const lanes = Math.max(5, rowsZ.length + 2);
    for (let i = 0; i < lanes; i++) {
      const pal = M.VISITORS[i % M.VISITORS.length];
      const cat = M.makeCat(pal);
      const z = cellPos(0, Math.min(i, 4)).z + (Math.random() - 0.5) * 0.3;
      cat.scale.setScalar(0.55); cat.userData.baseScale = 0.55;
      cat.rotation.y = Math.PI / 2;
      const x0 = -BW / 2 - 2 - Math.random() * 2.5, x1 = BW / 2 + 3;
      cat.position.set(x0, 0, z);
      this.scene.add(cat);
      const dur = 1.6 + Math.random() * 0.5;
      runners.push(tween({ dur, delay: i * 0.08, ease: ease.linear, onUpdate: (k) => {
        cat.position.x = lerp(x0, x1, k);
        cat.position.y = Math.abs(Math.sin(k * Math.PI * 10)) * 0.25;
        cat.userData.rig.rotation.z = Math.sin(k * 40) * 0.1;
      } }).then(() => this.scene.remove(cat)));
      if (i % 2 === 0) setTimeout(() => sfx.play(i % 4 ? 'meow' : 'mew', { p: 0.8 + Math.random() * 0.6 }), 200 + i * 120);
    }
    // plates get gobbled column by column as the wave passes
    for (let c = 0; c < cols; c++) {
      await wait(0.22);
      for (const p of b.plates.filter((q) => q.at[0] === c)) {
        const obj = this.plates.get(p.plateId);
        this.plates.delete(p.plateId); this.cellMap.delete(key(p.at));
        if (!obj) continue;
        sfx.play('chomp');
        const colors = [...obj.userData.slices.values()].map((s) => FLAVOUR[s.userData.slice.f]?.frosting ?? 0xffffff);
        this.particles.spawn(obj.position.clone().add(new THREE.Vector3(0, 0.3, 0)), { kind: 'crumb', count: 10, colors: colors.length ? colors : [0xffffff], speed: 2.2, up: 2.5 });
        to(obj.scale, { x: 0.01, y: 0.01, z: 0.01 }, 0.18, ease.inQuad).then(() => this.scene.remove(obj));
      }
    }
    this.catReact('hop');
    await Promise.all(runners);
    sfx.play('tada');
  }

  async on_rescue(b) {
    const cat = b.who === 'oreo' ? this.oreo : this.pixie;
    sfx.play('meow', { p: b.who === 'oreo' ? 0.85 : 1.2 });
    this.catReact('hop', cat);
    this.floatHearts(cat.position.clone().add(new THREE.Vector3(0, 1.3, 0)), 3);
    await wait(0.45);
    sfx.play('swoosh');
  }

  on_happy(b) {
    const cat = b.who === 'oreo' ? this.oreo : this.pixie;
    sfx.play('purr', { len: 1 });
    this.catReact('purr', cat);
    this.floatHearts(cat.position.clone().add(new THREE.Vector3(0, 1.3, 0)), 6);
    return wait(0.3);
  }

  on_love() {
    for (const cat of [this.oreo, this.pixie]) this.floatHearts(cat.position.clone().add(new THREE.Vector3(0, 1.3, 0)), 8);
    this.particles.spawn(new THREE.Vector3(0, 3, 0), { kind: 'confetti', count: 50, speed: 4, up: 5, gravity: 4, life: 2, colors: [0xff3d8b, 0xff9ecf, 0xffffff, 0xffd1ea] });
    sfx.play('purr', { len: 1.2 });
    return wait(0.2);
  }

  on_season() {
    this.particles.spawn(new THREE.Vector3(0, 3, 0), { kind: 'confetti', count: 60, speed: 4, up: 5, gravity: 4, life: 2.2, colors: [0xff3d8b, 0x2de2e6, 0xffe066, 0x9b5de5, 0x06d6a0] });
    this.catReact('hop');
    return wait(0.2);
  }

  /** The canvas as it looks right now (for photo mode). */
  grab() { this.render(); return { canvas: this.renderer.domElement, w: this.w, h: this.h }; }

  async on_smash(b) {
    const obj = this.plates.get(b.plateId);
    if (!obj) return;
    this.plates.delete(b.plateId);
    this.cellMap.delete(key(b.at));
    await tween({ dur: 0.18, onUpdate: (k) => { obj.rotation.z = Math.sin(k * 30) * 0.12 * (1 - k); } });
    sfx.play('smash');
    if (!this.reduceMotion) this.shake = 0.18;
    const colors = [...obj.userData.slices.values()].map((s) => FLAVOUR[s.userData.slice.f]?.frosting ?? 0xffffff);
    this.particles.spawn(obj.position.clone().add(new THREE.Vector3(0, 0.3, 0)), { kind: 'crumb', count: 20, colors: colors.length ? colors : [0xffffff], speed: 3, up: 3 });
    await to(obj.scale, { x: 0.01, y: 0.01, z: 0.01 }, 0.15, ease.inQuad);
    this.scene.remove(obj);
  }

  /** A plate dropped in the river, like in the ad: it tips in, splashes, wobbles and sinks while the cats look on. */
  async on_toss(b) {
    const obj = this.heldPlate(b.src);
    if (this.drag?.obj === obj) this.drag = null;
    if (!obj) return;
    if (Array.isArray(b.src)) { this.plates.delete(b.plateId); this.cellMap.delete(key(b.src)); } else this.tray[b.src] = null;
    const calm = this.reduceMotion, from = obj.position.clone();
    const land = new THREE.Vector3(THREE.MathUtils.clamp(from.x, -2.6, 2.6), -0.1, STREAM_Z);
    this.cats.forEach((c) => this.lookAtPoint(c, land));
    await tween({ dur: 0.2, ease: ease.inQuad, onUpdate: (k) => { obj.position.lerpVectors(from, land, k); obj.rotation.x = k * 0.5; } });
    sfx.play('plunge');
    this.particles.spawn(land.clone().add(new THREE.Vector3(0, 0.3, 0)), { count: calm ? 12 : 46, colors: [0xffffff, 0x9fe3ff, 0x3cbbe8], speed: 3.6, up: 5, size: 1.4 });
    for (let i = 0; i < 2; i++) this.ripple(land, i * 0.18);
    this.cats.forEach((c) => { c.userData.gasp = 1.6; });
    // the sinking plays on by itself, so she can carry on
    tween({ dur: 0.7, onUpdate: (k) => {
      obj.position.y = land.y - 0.5 * k;
      obj.scale.setScalar(Math.max(0.01, 1 - k));
      obj.rotation.z = calm ? 0 : Math.sin(k * 9) * 0.25;
    } }).then(() => { this.scene.remove(obj); sfx.play('bubble'); });
    wait(0.45).then(() => sfx.play('honk'));
    await wait(0.15);
  }
  /** A white ring spreading on the water. */
  ripple(pos, delay = 0) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.5, 28), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(pos.x, GROUND_Y + 0.03, pos.z);
    this.scene.add(ring);
    tween({ dur: 0.7, delay, ease: ease.outCubic, onUpdate: (k) => { ring.scale.setScalar(0.6 + k); ring.material.opacity = 0.9 * (1 - k); } })
      .then(() => { this.scene.remove(ring); ring.geometry.dispose(); ring.material.dispose(); });
  }

  async on_swap(b) {
    const A = this.plateAt(b.a), B = this.plateAt(b.b);
    const ka = key(b.a), kb = key(b.b);
    const ida = this.cellMap.get(ka), idb = this.cellMap.get(kb);
    this.cellMap.delete(ka); this.cellMap.delete(kb);
    if (ida) this.cellMap.set(kb, ida);
    if (idb) this.cellMap.set(ka, idb);
    const pa = cellPos(...b.a), pb = cellPos(...b.b);
    sfx.play('swoosh');
    await tween({
      dur: 0.4, ease: ease.inOutSine,
      onUpdate: (k) => {
        if (A) { A.position.lerpVectors(pa, pb, k); A.position.y = Math.sin(Math.PI * k) * 0.9; }
        if (B) { B.position.lerpVectors(pb, pa, k); B.position.y = Math.sin(Math.PI * k) * 0.5; }
      },
    });
    if (A) this.squash(A, 0.2);
    if (B) this.squash(B, 0.2);
  }

  on_egg(b) {
    if (b.who === 'oreo') this.oreoEgg(b); else this.pixieZoomies();
    return wait(0.15);
  }

  on_fever(b) { this.fever(b.on); if (b.on) { sfx.play('fever'); if (!this.reduceMotion) this.shake = 0.25; } return Promise.resolve(); }
  on_letter(b) { if (b.last && !this.reduceMotion) slowMo(...CONFIG.juice.slowSpelled); return Promise.resolve(); }
  on_newBest() {
    this.particles.spawn(new THREE.Vector3(0, 3, 0), { kind: 'confetti', count: 50, speed: 4, up: 5, gravity: 4, life: 2, colors: [0xffd700, 0xfff1a8, 0xffffff, 0xff9ecf] });
    this.catReact('hop'); sfx.play('tada');
    return Promise.resolve();
  }
  on_state(b) {
    this.near = b.near;
    const missing = b.lit.flatMap((on, i) => (on ? [] : [i]));
    this.lastLetter = missing.length === 1 && !this.feverOn ? missing[0] : -1;
    this.setDanger(b.fill);
    sfx.music(b.fever > 0);
    return Promise.resolve();
  }
  on_over() { sfx.music(false); this.cats.forEach((c) => { c.userData.mood = 'sad'; }); return wait(0.4); }

  // ---------------- cats ----------------
  lookAtPoint(cat, p) { cat.userData.look = p.clone(); }

  catReact(kind, only) {
    const list = only ? [only] : this.cats;
    for (const cat of list) {
      if (cat.userData.act) continue;
      const rig = cat.userData.rig;
      cat.userData.hop = true;
      const done = () => { cat.userData.hop = false; };
      if (kind === 'hop') {
        tween({ dur: 0.42, ease: ease.linear, onUpdate: (k) => { rig.position.y = Math.sin(Math.PI * k) * 0.45; } }).then(() => { done(); this.squash(rig, 0.15, 0.4); });
      } else if (kind === 'purr') {
        sfx.play('purr');
        tween({ dur: 0.7, onUpdate: (k) => { rig.rotation.z = Math.sin(k * 40) * 0.07 * (1 - k); rig.position.y = Math.abs(Math.sin(k * 12)) * 0.08; } }).then(done);
      }
    }
  }

  async oreoEgg(b) {
    const cat = this.oreo, u = cat.userData;
    if (u.busy) return;
    u.busy = true;
    const home = u.home.clone(), dest = cellPos(...b.at);
    dest.y = 0;
    await wait(0.35);
    sfx.play('meow');
    await tween({ dur: 0.5, ease: ease.inOutSine, onUpdate: (k) => { cat.position.lerpVectors(home, dest, k); cat.position.y += Math.sin(Math.PI * k) * 1.6; } });
    this.squash(cat, 0.25, 0.5);
    this.particles.spawn(dest.clone().add(new THREE.Vector3(0, 0.4, 0)), { count: 12, colors: [0x241815, 0xf6f1ea], kind: 'crumb', speed: 2, up: 2.5 });
    await tween({ dur: 0.45, ease: ease.outBack, onUpdate: (k) => { cat.rotation.y = u.baseRotY + k * Math.PI * 2; } });
    if (b.hat && !u.hat) {
      const hat = M.makeSlice({ id: -1, f: 'oreo', tag: null });
      hat.scale.setScalar(0.75); hat.position.set(-0.15, 0.3, -0.05); hat.rotation.z = 0.25;
      u.head.add(hat); u.hat = hat;
      this.particles.spawn(cat.position.clone().add(new THREE.Vector3(0, 1.3, 0)), { kind: 'sparkle', count: 16, colors: [0xffe066, 0xffffff], emissive: true });
    }
    sfx.play('purr');
    await wait(0.25);
    await tween({ dur: 0.5, ease: ease.inOutSine, onUpdate: (k) => { cat.position.lerpVectors(dest, home, k); cat.position.y += Math.sin(Math.PI * k) * 1.3; } });
    this.squash(cat, 0.2, 0.45);
    cat.rotation.y = u.baseRotY;
    u.busy = false;
  }

  async pixieZoomies() {
    const cat = this.pixie, u = cat.userData;
    if (u.busy) return;
    u.busy = true;
    const m = 0.35, x0 = BW / 2 + m, z0 = BD / 2 + m;
    const path = [u.home.clone(), new THREE.Vector3(x0, GROUND_Y, -z0), new THREE.Vector3(x0, GROUND_Y, z0), new THREE.Vector3(-x0, GROUND_Y, z0), new THREE.Vector3(-x0, GROUND_Y, -z0), new THREE.Vector3(x0, GROUND_Y, -z0), u.home.clone()];
    const lens = path.slice(1).map((p, i) => p.distanceTo(path[i]));
    const total = lens.reduce((a, b) => a + b, 0);
    const dur = 2.6;
    sfx.play('meow');
    // plates hop in a wave as she passes
    for (const obj of this.plates.values()) {
      const ang = Math.atan2(obj.position.x, -obj.position.z); // 0 at back, clockwise
      const frac = ((ang + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2);
      const delay = 0.25 + frac * (dur - 0.6);
      const y0 = obj.position.y;
      tween({ dur: 0.3, delay, onUpdate: (k) => { obj.position.y = y0 + Math.sin(Math.PI * k) * 0.35; } });
    }
    let sparkT = 0;
    await tween({
      dur, ease: ease.linear,
      onUpdate: (k) => {
        let d = k * total, i = 0;
        while (i < lens.length - 1 && d > lens[i]) { d -= lens[i]; i++; }
        const a = path[i], bb = path[i + 1];
        const t = Math.min(1, d / lens[i]);
        const prev = cat.position.clone();
        cat.position.lerpVectors(a, bb, t);
        cat.position.y += Math.abs(Math.sin(k * 60)) * 0.12;
        const dx = cat.position.x - prev.x, dz = cat.position.z - prev.z;
        if (Math.abs(dx) + Math.abs(dz) > 1e-4) cat.rotation.y = Math.atan2(dx, dz);
        if ((sparkT += 1) % 3 === 0) this.particles.spawn(cat.position.clone().add(new THREE.Vector3(0, 0.5, 0)), { kind: 'sparkle', count: 2, colors: [0xffb347, 0xffffff, 0xffe066], emissive: true, speed: 0.5, up: 1, gravity: 1, life: 0.6 });
      },
    });
    cat.position.copy(u.home);
    cat.rotation.y = u.baseRotY;
    this.squash(cat, 0.2, 0.45);
    sfx.play('purr');
    u.busy = false;
  }

  fever(on) {
    this.feverOn = on;
    sfx.music(on);
    this.cats.forEach((c) => { c.userData.mood = on ? 'dance' : 'idle'; });
  }
  setDanger(v) {
    this.danger = v;
    if (this.feverOn) return;
    this.cats.forEach((c) => { if (c.userData.mood !== 'sad') c.userData.mood = v >= CONFIG.danger.crit ? 'worried' : this.lastLetter >= 0 ? 'eager' : v >= CONFIG.danger.warn ? 'worried' : 'idle'; });
  }

  /** Blend the whole scene between its own colours (0) and fever (1). */
  feverLook(k) {
    const c = this.calmLook;
    this.scene.background.lerpColors(c.bg, FEVER.bg, k); this.scene.fog.color.copy(this.scene.background);
    this.ground.material.color.lerpColors(c.ground, FEVER.ground, k);
    this.water.material.color.lerpColors(c.water, FEVER.water, k);
    this.skyLight.intensity = lerp(2.3, FEVER.sky, k);
    this.rimLight.intensity = lerp(0.7, FEVER.rim, k);
    // the back light drifts through the sign's colours (slowly: about six seconds a lap)
    const at = this.reduceMotion ? 0 : (performance.now() / 2000) % 3, i = Math.floor(at);
    this.rimLight.color.lerpColors(RAINBOW[i], RAINBOW[(i + 1) % 3], at - i).lerp(new THREE.Color(0xfff0d8), 1 - k);
  }

  /** The slice carrying the one letter still missing from the sign, if it is in play. */
  lastLetterSlice() {
    if (!(this.lastLetter >= 0)) return null;
    for (const o of [...this.plates.values(), ...this.tray]) for (const sl of o?.userData.slices.values() ?? []) if (sl.userData.slice?.tag === 'letter' && sl.userData.slice.li === this.lastLetter) return sl;
    return null;
  }

  /** "So close": plates one slice from done give a little wiggle, sooner while she holds a plate that would finish one. */
  updateNudges(dt) {
    if (this.reduceMotion || this.beating || this.mode !== 'game' || !this.near.length) return;
    const plates = this.near.map((at) => this.plateAt(at)).filter((o) => o && o !== this.drag?.obj);
    const flav = (o) => o.userData.slices.values().next().value?.userData.slice.f;
    const held = this.drag && [...this.drag.obj.userData.slices.values()].map((sl) => sl.userData.slice.f);
    const wanted = held ? plates.filter((o) => held.includes(flav(o))) : [];
    this.nudgeT += dt;
    if (!plates.length || this.nudgeT < (wanted.length ? CONFIG.juice.nudgeHeld : CONFIG.juice.nudgeEvery)) return;
    this.nudgeT = 0;
    // one at a time, so the board stays calm
    for (const o of wanted.length ? wanted : [plates[this.nudged++ % plates.length]]) {
      tween({ dur: 0.6, ease: ease.linear, onUpdate: (k) => { o.rotation.z = this.beating ? 0 : Math.sin(k * Math.PI * 6) * 0.11 * (1 - k); } });
    }
  }

  updateCats(dt) {
    const letter = this.lastLetterSlice();
    const focus = this.drag ? this.drag.obj.position : letter ? letter.getWorldPosition(new THREE.Vector3()) : null;
    for (const cat of this.cats) {
      const u = cat.userData;
      u.t += dt;
      if (u.act) continue;   // a behaviour act owns the whole pose
      const { rig, head, tailPivot, eyes, ears } = u;
      u.gasp = Math.max(0, (u.gasp || 0) - dt);   // a plate just went into the river
      const mood = u.gasp ? 'worried' : u.mood;
      // breathing
      if (!u.busy) rig.scale.y += ((1 + Math.sin(u.t * 2.2) * 0.025) - rig.scale.y) * Math.min(1, dt * 10);
      // tail
      const tailAmp = mood === 'dance' ? 0.6 : mood === 'worried' ? 0.1 : 0.3;
      tailPivot.rotation.z = Math.sin(u.t * (mood === 'dance' ? 7 : 2.3)) * tailAmp;
      tailPivot.rotation.y = Math.sin(u.t * 1.3) * 0.2;
      // blink
      u.blink -= dt;
      const closing = u.blink < 0.12 && u.blink > 0;
      eyes.forEach((e) => { e.scale.y = closing || mood === 'sad' ? 0.15 : 1; });
      if (u.blink <= 0) u.blink = 2 + Math.random() * 3.5;
      // ears
      const earBack = mood === 'worried' || mood === 'sad' ? -0.6 : 0;
      ears.forEach((e) => { e.rotation.x += (earBack - e.rotation.x) * Math.min(1, dt * 8); });
      // head look
      let yaw = Math.sin(u.t * 0.5) * 0.2, pitch = 0.15;
      const look = focus || u.look;
      if (look) {
        const d = look.clone().sub(cat.position);
        yaw = THREE.MathUtils.clamp(Math.atan2(d.x, d.z) - cat.rotation.y, -0.8, 0.8);
        pitch = 0.35;
      }
      if (mood === 'sad') pitch = 0.5;
      if (mood === 'eager' && !focus) { yaw = cat === this.oreo ? 0.35 : -0.35; pitch = -0.3; }   // no letter in play yet: look up at the sign
      head.rotation.y += (yaw - head.rotation.y) * Math.min(1, dt * 6);
      head.rotation.x += (pitch - head.rotation.x) * Math.min(1, dt * 6);
      head.rotation.z = mood === 'worried' ? Math.sin(u.t * 9) * 0.04 : mood === 'dance' ? Math.sin(u.t * 8) * 0.2 : 0;
      // leaning in: on tiptoe, tipped towards the board
      const lean = mood === 'eager' && !u.busy ? 0.24 + Math.sin(u.t * 3) * 0.03 : 0;
      if (lean || u.lean) { u.lean = Math.abs(lean - (u.lean || 0)) < 0.002 ? lean : lerp(u.lean || 0, lean, Math.min(1, dt * 5)); rig.rotation.x = u.lean; }
      if (mood === 'dance' && !u.busy) {
        rig.position.y = Math.abs(Math.sin(u.t * 8)) * 0.2;
        rig.rotation.z = Math.sin(u.t * 4) * 0.15;
      } else if (!u.hop) {
        rig.position.y *= 0.85;
        rig.rotation.z *= 0.85;
      }
    }
  }

  // ---------------- per-frame ----------------
  /** Finger / mouse over the ground: flowers and grass lean away from it. */
  setPointer(x, y) { if (x == null) { this.pointer = null; return; } const p = this.rayToPlane(x, y, GROUND_Y); this.pointer = p ? { x: p.x, z: p.z, t: performance.now() } : null; }
  /** Feed cats, swans and the pointer to the flower sway shader; flutter butterflies about. */
  updateFlora(dt, t) {
    F.FLORA.uTime.value = t;
    if (this.decor?.visible) this.decor.userData.animate?.(t);
    const push = F.FLORA.uPush.value; let n = 0;
    const add = (x, z, r, w) => { if (n < push.length) push[n++].set(x, z, r, w); };
    const v = new THREE.Vector3();
    for (const o of this.scene.children) {
      if (!o.visible || !(o.userData.isCat || o.userData.isSwan)) continue;
      o.getWorldPosition(v); add(v.x, v.z, o.userData.isSwan ? 0.8 : 0.9 * (o.scale.x || 1) + 0.2, 1);
    }
    if (this.pointer && t * 1000 - this.pointer.t < 1500) add(this.pointer.x, this.pointer.z, 1.1, 1.2);
    for (; n < push.length; n++) push[n].set(0, 0, 0, 0);
    // butterflies: one or two at a time, drifting over the flowers
    this.flies ||= [];
    this.flyT = (this.flyT ?? 3) - dt;
    if (this.flyT <= 0 && this.flies.length < 2 && this.mode !== 'dress') {
      this.flyT = 5 + Math.random() * 7;
      const b = F.butterfly(Math.floor(Math.random() * 4));
      const side = Math.random() < 0.5 ? -1 : 1;
      const zs = this.mode === 'menu' ? [-0.5, 2.5] : [STREAM_Z - 1.5, TRAY_Z];
      const z0 = zs[0] + Math.random() * (zs[1] - zs[0]), z1 = zs[0] + Math.random() * (zs[1] - zs[0]);
      b.userData.path = { a: new THREE.Vector3(side * 6, 0.8, z0), c: new THREE.Vector3((Math.random() - 0.5) * 3, 1.6 + Math.random(), (z0 + z1) / 2), e: new THREE.Vector3(-side * 6, 0.9, z1), k: 0, dur: 9 + Math.random() * 5 };
      b.scale.setScalar(1.3);
      this.scene.add(b); this.flies.push(b);
    }
    this.flies = this.flies.filter((b) => {
      const P = b.userData.path; P.k += dt / P.dur;
      if (P.k >= 1 || this.mode === 'dress') { this.scene.remove(b); return false; }
      const k = P.k, u = 1 - k;
      const pos = new THREE.Vector3().addScaledVector(P.a, u * u).addScaledVector(P.c, 2 * u * k).addScaledVector(P.e, k * k);
      pos.y += Math.sin(t * 3 + P.dur) * 0.25;
      b.lookAt(pos.x + (pos.x - b.position.x) * 10, b.position.y, pos.z + (pos.z - b.position.z) * 10);
      b.position.copy(pos);
      b.userData.flap(t);
      return true;
    });
  }

  /** dt: game time (slowed in slow motion). real: the clock on the wall, for whatever is under her finger. */
  update(dt, real = dt) {
    if (this.mode === 'dress' && this.dressBulbs) { const t = performance.now() / 1000; this.dressBulbs.forEach((b) => { b.material.emissiveIntensity = 0.9 + Math.sin(t * 2.2 + b.userData.ph) * 0.35; }); }
    const t = performance.now() / 1000;
    if (this.drag) {
      const o = this.drag.obj;
      o.position.lerp(this.drag.target, 1 - Math.exp(-real * 28));
      o.rotation.z = THREE.MathUtils.clamp((this.drag.target.x - o.position.x) * 0.4, -0.25, 0.25);
    }
    const lit = this.drag?.canToss ? (this.drag.river ? 0.6 : 0.2 + (this.reduceMotion ? 0 : Math.sin(t * 5) * 0.08)) : 0;
    const glow = this.riverGlow.material;
    glow.opacity += (lit - glow.opacity) * Math.min(1, real * 12);
    this.riverGlow.visible = glow.opacity > 0.01;
    this.particles.update(dt);
    this.updateNudges(dt);
    if (this.feverK !== +this.feverOn || this.feverOn) {
      const step = real / CONFIG.juice.feverFade;
      this.feverK = THREE.MathUtils.clamp(this.feverK + (this.feverOn ? step : -step), 0, 1);
      this.feverLook(ease.inOutSine(this.feverK));
    }
    this.updateFlora(dt, t);
    this.updateCats(dt);
    this.cats.forEach((c) => animateOutfit(c, t));
    this.idleCat(dt);
    if ((this.swanTimer -= dt) <= 0) { this.swanTimer = (14 + Math.random() * 10) / (this.themeSwans || 1); this.ambientSwans(); }
    if (this.showcase?.visible) {
      this.showCake.rotation.y += dt * 0.4;
      this.floaters.forEach((sl, i) => {
        const a = t * 0.5 + (i / this.floaters.length) * Math.PI * 2;
        sl.position.set(Math.cos(a) * 1.7, 2.3 + Math.sin(t * 1.6 + i) * 0.2, Math.sin(a) * 1.0);
        sl.rotation.set(0.5 + Math.sin(t + i) * 0.2, a * 1.5, 0.2);
      });
    }
    for (const r of this.ripples) { r.position.x += dt * 0.6; if (r.position.x > 11) r.position.x = -11; }
    // letter badges bob (the last missing letter also swells)
    const last = this.lastLetterSlice();
    for (const o of [...this.plates.values(), ...this.tray]) {
      if (!o) continue;
      for (const sl of o.userData.slices.values()) for (const ch of sl.userData.body.children) if (ch.isSprite) {
        ch.position.y = 0.8 + Math.sin(t * 3 + ch.userData.bob) * 0.05;
        ch.userData.size ??= ch.scale.x;
        ch.scale.setScalar(ch.userData.size * (sl === last && !this.reduceMotion ? 1.18 + Math.sin(t * 5) * 0.12 : 1));
      }
    }
    if (this.feverOn) {
      this.confettiT -= dt;
      if (this.confettiT <= 0) {
        this.confettiT = this.reduceMotion ? 0.5 : 0.12;
        this.particles.spawn(new THREE.Vector3((Math.random() - 0.5) * 6, 6, (Math.random() - 0.5) * 6), { kind: 'confetti', count: 4, speed: 0.8, up: 0, gravity: 1.2, life: 3.2, colors: [0xff3d8b, 0x2de2e6, 0xffe066, 0x9b5de5, 0x06d6a0] });
      }
    }
    // camera shake
    const cam = this.camera;
    cam.position.copy(this.camBase);
    if (this.shake > 0.001) {
      cam.position.x += (Math.random() - 0.5) * this.shake;
      cam.position.y += (Math.random() - 0.5) * this.shake;
      this.shake *= Math.exp(-dt * 9);
    }
    // camera punch: a quick push towards the board
    if (this.punch > 0.0005) { cam.position.lerp(this.camTarget, this.punch); this.punch *= Math.exp(-dt * 8); }
    cam.lookAt(this.camTarget);
  }

  render() { if (this.comic) this.comic.render(this.scene, this.camera); else this.renderer.render(this.scene, this.camera); }
}
