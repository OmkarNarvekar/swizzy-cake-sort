// Boot + glue: wires the pure game, the renderer and the DOM UI together.
import { createView } from './view/View.js';
import { updateTweens, gameDt } from './core/tween.js';
import { loadSave, saveSave, pullSave, replaceSave } from './core/storage.js';
import { sfx } from './core/audio.js';
import { dailySeed } from './core/rng.js';
import { CONFIG } from './content/config.js';
import { createRun, savedRun } from './game/run.js';
import { attachInput } from './input/drag.js';
import { createHud } from './ui/hud.js';
import { createMenu } from './ui/menu.js';
import { createCasino } from './ui/casino/index.js';
import { createCellar } from './ui/cellar/index.js';
import { createSettings } from './ui/settings.js';
import { defaultSave } from './core/storage.js';
import { gameOverPanel, cakeBookPanel, recordsPanel, confirmPanel } from './ui/panels.js';
import { openShop } from './ui/shop.js';
import { THEMES } from './view/three/ThreeView.js';
import { PLATES, BOARDS, cleanOutfit } from './content/cosmetics.js';
import { createDressRoom } from './ui/dressroom.js';
import { diaryPanel } from './ui/diary.js';
import { takePhoto } from './ui/photo.js';
import { openLetter } from './ui/letter.js';
import { nextGift, claimGift } from './game/gifts.js';
import { toast } from './ui/dom.js';
import { pet } from './game/moods.js';
import { track, trackBeats } from './game/diary.js';
import { seasonOf } from './content/flavours.js';

const stage = document.getElementById('stage');
const ui = document.getElementById('ui');
let save = loadSave();
if (save.muted && save.settings.sfx) { save.settings.sfx = false; save.muted = false; } // migrate old mute flag
function applySettings(st) { if (view) view.setTheme(st.theme); sfx.setMuted(!st.sfx); sfx.setVolume(st.volume); if (view) view.reduceMotion = st.reduceMotion; }
const persist = () => saveSave(save);
function applyCosmetics() {
  const c = save.cosmetics;
  view.setOutfit('oreo', cleanOutfit('oreo', c.oreo)); view.setOutfit('pixie', cleanOutfit('pixie', c.pixie));
  view.setPlateStyle(PLATES.find((p) => p.id === c.plate) || PLATES[0]);
  view.setBoardStyle(BOARDS.find((b) => b.id === c.board) || BOARDS[0]);
}

document.body.classList.toggle('comic', save.settings.style === 'comic');
const view = createView(save.settings.style);
view.init(stage);
applySettings(save.settings);
applyCosmetics();

let run = null;
let busy = false;
let dragging = null;     // the plate under her finger: a tray slot, or a board cell [c, r] (to toss it)
let grabbed = null;      // where on screen she picked it up
let armed = null;        // booster waiting for a tap: { id, first? }
let screen = 'menu';
const FLAT = ['casino', 'settings', 'cellar']; // screens that cover the 3D stage
let dressPtr = null;
let letter = null;       // the letter on the start screen, while it is open
let shop = null;         // the shop sheet, while it is open

// ---------------- UI ----------------
const hud = createHud(ui, {
  getView: () => view,
  onHome: () => {
    if (!run || busy || run.state.over) return;   // over: the end-of-run panel is on its way
    diaryNotes(track(save, 'score', run.state.score));
    endRun();   // her board waits for her
  },
  onBooster: (id) => boosterTap(id),
});
ui.append(hud.el);

const menu = createMenu(ui, {
  getSave: () => save,
  onPlay: () => startRun('endless', savedRun(save)),
  onNewGame: async () => {
    if (!(await confirmPanel(ui, 'Start a new game? Your saved board will be cleared.', 'New game', 'Keep it'))) return;
    const old = savedRun(save);
    if (old) { run = createRun({ save, resume: old, onSave: persist }); finishRun(); }
    startRun('endless');
  },
  onBook: () => cakeBookPanel(ui, save, view.cakeThumb ? (f) => view.cakeThumb(f) : null),
  onDiary: () => diaryPanel(ui, { save, persist, onChange: () => menu.refresh() }),
  onRecords: () => recordsPanel(ui, save),
  onShop: () => { shop = openShop(ui, { save, persist, themes: THEMES, onOutfit: (who, fit) => view.setOutfit(who, fit), onPlate: (p) => view.setPlateStyle(p), onBoard: (b) => view.setBoardStyle(b), onPreview: (who, pieces) => view.setOutfit(who, pieces), onClose: () => { shop = null; applyCosmetics(); }, onTheme: () => applySettings(save.settings), onChange: () => menu.refresh(), thumb: thumbFn, onDress: () => show('dress') }); },
  onSettings: () => show('settings'),
});
const casino = createCasino(ui, { getSave: () => save, persist, onBack: () => show('settings') });
const cellar = createCellar(ui, { getSave: () => save, persist, onBack: () => show('menu') });
if (view.trapdoor) {
  view.trapdoor.onOpening = () => menu.el.classList.add('sinking');
  view.trapdoor.onDrop = () => { if (screen === 'menu') cellar.dropIn(() => { if (screen === 'menu') show('cellar'); }); };
}
const thumbFn = view.outfitThumb ? (who, slot, id, pieces) => view.outfitThumb(who, slot, id, pieces) : null;
const dress = createDressRoom(ui, {
  getSave: () => save, persist, thumb: thumbFn,
  onBack: () => show('settings'),
  onWho: (who) => view.setMode('dress', who),
  onOutfit: (who, fit) => view.setOutfit(who, fit),
  onPose: (small) => view.poseDress(small),
  onTreat: (who) => { view.poseDress(true, who); },
  onPhoto: (who) => takePhoto(ui, view.grab(), { top: dress.topHeight() + 20, bottom: dress.sheetHeight(), caption: who === 'both' ? 'Pixie & Oreo' : who === 'oreo' ? 'Oreo' : 'Pixie' }),
});
const settings = createSettings(ui, {
  getSave: () => save, persist,
  onDress: () => show('dress'),
  onBack: () => show('menu'),
  onSecret: () => show('casino'),
  onChange: applySettings,
  onReset: () => { const { gifts } = save; save = defaultSave(); if (gifts) save.gifts = gifts; /* one-time presents stay used */ replaceSave(save); applySettings(save.settings); applyCosmetics(); show('menu'); },
});

function show(name) {
  screen = name;
  menu.show(name === 'menu');
  menu.el.classList.remove('sinking');
  casino.show(name === 'casino');
  cellar.show(name === 'cellar');
  settings.show(name === 'settings');
  dress.show(name === 'dress');
  hud.show(name === 'game');
  stage.style.visibility = FLAT.includes(name) ? 'hidden' : 'visible';
  if (name === 'menu') { birthdayGift(); giftLetter(); view.setMode('menu'); requestAnimationFrame(() => view.setInsets(window.innerHeight * 0.22, menu.stackHeight() + 30)); }
  if (name === 'dress') { view.setMode('dress', dress.who); requestAnimationFrame(() => { view.setInsets(dress.topHeight() + 40, dress.sheetHeight() + 30); }); }
  if (name === 'game') { view.setMode('game'); requestAnimationFrame(() => { const i = hud.insets(); view.setInsets(i.top, i.bottom); }); }
}

function buy(id) {
  if (run) return run.buyBooster(id);
  const price = CONFIG.prices[id];
  if (save.coins < price) return false;
  save.coins -= price; save.boosters[id]++; persist();
  return true;
}

// ---------------- diary, pets ----------------
function diaryNotes(done) {
  for (const g of done) toast(ui, `📔 Diary goal done: ${g.text}!`);
  if (done.length) { sfx.play('ding'); persist(); }
}
function petCat(who) {
  if (!who) return;
  if (pet(save, who) > 0) diaryNotes(track(save, 'pets'));
  persist();
  if (screen === 'dress') dress.refresh();
}
function finishRun() {
  const s = run.finish();
  diaryNotes([...track(save, 'runs'), ...track(save, 'score', s.score)]);
  persist();
  return s;
}
function useBooster(kind, args) {
  const beats = run.useBooster(kind, args);
  if (beats) diaryNotes(track(save, 'boost'));
  return beats;
}
/** On her birthday: a one-time present each year. */
function birthdayGift() {
  if (seasonOf() !== 'birthday') return;
  const y = new Date().getFullYear();
  if (save.bdayGift === y) return;
  save.bdayGift = y; save.coins += 5000; persist();
  setTimeout(() => { toast(ui, '🎂 Happy Birthday, Swizzy! Here are 5,000 coins from Oreo & Pixie 💗'); sfx.play('tada'); menu.refresh(); }, 600);
}

/** Shows the next uncollected letter. It comes back until it is collected. */
function giftLetter() {
  const gift = nextGift(save);
  if (letter || !gift || screen !== 'menu') return;
  letter = { ...openLetter(ui, {
    gift, reduceMotion: save.settings.reduceMotion,
    onCollect: () => { pullSave(save); const paid = claimGift(save, gift); persist(); return paid; }, // another tab may have just paid it
    onClose: () => { letter = null; menu.refresh(); setTimeout(giftLetter, 900); },
  }), gift };
}

// ---------------- run flow ----------------
async function startRun(mode, resume = null) {
  view.reset();
  run = createRun({ save, mode, resume, seed: mode === 'daily' ? dailySeed() : undefined, onSave: persist });
  hud.reset(save, run.bestSoFar());
  overShown = false;
  save.boardOpen = mode === 'endless';
  show('game');
  await play(run.start());
}

// Beats animate in order through a queue, so the player can keep dragging
// while the previous cascade is still playing out (the rules are already resolved).
let queue = Promise.resolve();
let pending = 0;
function play(beats) {
  pending++; busy = true;
  diaryNotes(trackBeats(save, beats));
  queue = queue.then(async () => {
    for (const b of beats) await Promise.all([view.beat(b), hud.beat(b)]);
  }).catch((e) => console.error(e)).finally(() => {
    pending--; busy = pending > 0;
    if (!busy && run?.state.over && !overShown) { overShown = true; onOver(); }
  });
  return queue;
}
let overShown = false;

async function onOver() {
  sfx.play('lose');
  hud.disarm(); armed = null;
  await new Promise((r) => setTimeout(r, 700));
  const canRevive = run.canRevive();
  const summary = canRevive ? previewSummary() : finishRun();
  gameOverPanel(ui, summary, {
    canRevive,
    onRevive: async () => { const beats = run.revive(); overShown = false; view.cats.forEach((c) => { c.userData.mood = 'idle'; }); if (beats) await play(beats); },
    onAgain: () => { if (canRevive) finishRun(); startRun(run.state.mode); },
    onMenu: () => { if (canRevive) finishRun(); endRun(); },
  });
}
function previewSummary() {
  const st = run.state;
  const prevBest = run.bestSoFar();
  return { score: st.score, best: Math.max(prevBest, st.score), prevBest, newBest: false, cakes: st.cakes, bestCombo: st.bestCombo, spelled: st.spelled, coinsEarned: st.coinsEarned, mode: st.mode, easy: st.easy };
}

function endRun() {
  run = null;
  save.boardOpen = false; persist();
  view.reset();
  show('menu');
}

// ---------------- boosters ----------------
async function boosterTap(id) {
  if (!run || busy || dragging != null || run.state.over) return;
  sfx.unlock();
  if (armed?.id === id) { armed = null; hud.disarm(); view.highlight(null); return; }
  if (!(save.boosters[id] > 0)) {
    if (!run.buyBooster(id)) { hud.toast(`Need ${CONFIG.prices[id]} coins for that`); sfx.play('clear'); return; }
    sfx.play('coin'); hud.setBoosters(save); hud.setCoins(save.coins);
  }
  sfx.play('button');
  if (id === 'shuffle') { const beats = useBooster('shuffle'); if (beats) await play(beats); return; }
  armed = { id };
  hud.arm(id);
}

async function boosterCell(cell) {
  if (!cell && armed?.id !== 'avalanche') return;
  if (armed.id === 'hammer') {
    if (!view.hasPlate(cell) && !view.hasTile(cell)) return;
    armed = null; hud.disarm();
    await play(useBooster('hammer', { at: cell }) || []);
  } else if (armed.id === 'swan') {
    if (!view.hasPlate(cell)) return;
    armed = null; hud.disarm();
    await play(useBooster('swan', { at: cell }) || []);
  } else if (armed.id === 'avalanche') {
    armed = null; hud.disarm();
    const beats = useBooster('avalanche');
    if (!beats) { hud.toast('The board is already empty!'); return; }
    await play(beats);
  } else if (armed.id === 'swap') {
    if (!armed.first) { if (!view.hasPlate(cell)) return; armed.first = cell; view.highlight(cell, 'pick'); sfx.play('hop'); return; }
    const a = armed.first;
    if (a[0] === cell[0] && a[1] === cell[1]) return;
    armed = null; hud.disarm(); view.highlight(null);
    await play(useBooster('swap', { a, b: cell }) || []);
  }
}

// ---------------- input ----------------
/** Explains the blocker or special plate on a cell, if there is one. */
function tipFor(cell) {
  const tw = cell && view.twistAt(cell);
  if (tw) { hud.tip(tw); sfx.play('tick'); }
  return tw;
}
attachInput(stage, {
  down(x, y) {
    sfx.unlock();
    view.setPointer(x, y);
    if (screen === 'menu') { view.poke(x, y); petCat(view.lastPet); return; }
    if (screen === 'dress') { dressPtr = { x0: x, y0: y, x, moved: false }; return; }
    if (screen !== 'game' || !run || run.state.over) return;
    if (armed) { if (busy) return; boosterCell(view.pickCell(x, y)); return; }
    const i = view.trayHit(x, y);
    if (i != null && view.startDrag(i)) { dragging = i; grabbed = [x, y]; view.dragTo(x, y); return; }
    if (view.poke(x, y)) { petCat(view.lastPet); return; }
    const cell = view.pickCell(x, y);
    if (cell && !busy && view.startDrag(cell)) { dragging = cell; grabbed = [x, y]; return; }
    const tw = tipFor(cell);
    if (tw === 'nap' && !busy) { const beats = run.tapTile(...cell); if (beats) play(beats); }
  },
  move(x, y) {
    view.setPointer(x, y);
    if (screen === 'dress' && dressPtr) { if (Math.abs(x - dressPtr.x0) > 8) dressPtr.moved = true; if (dressPtr.moved) view.spinDress(x - dressPtr.x); dressPtr.x = x; return; }
    if (dragging == null) return;
    view.dragTo(x, y);
    const over = view.overRiver();
    hud.tossHint(over || Array.isArray(dragging) ? view.riverPos() : null, over);
  },
  up(x, y, cancelled) {
    if (screen === 'dress' && dressPtr) { const d = dressPtr; dressPtr = null; if (!d.moved && !cancelled) { view.poke(d.x0, d.y0); petCat(view.lastPet); } return; }
    if (dragging == null) return;
    const src = dragging; dragging = null;
    hud.tossHint(null);
    const toss = view.overRiver(), cell = view.endDrag();
    const beats = !run || cancelled ? null : toss ? run.toss(src) : cell ? run.tryPlace(src, cell[0], cell[1]) : null;
    if (beats) play(beats); else view.dropBack(src);
    if (!beats && !cancelled && Array.isArray(src) && Math.hypot(x - grabbed[0], y - grabbed[1]) < 10) tipFor(src);   // just a tap
  },
});

// mouse hover (desktop) also brushes the flowers
stage.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') view.setPointer(e.clientX, e.clientY); });

// ---------------- loop ----------------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const gdt = gameDt(dt);   // slower during slow motion
  updateTweens(gdt);
  hud.tick(dt);
  if (!FLAT.includes(screen)) { view.update(gdt, dt); view.render(); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// iPhones and iPads often close the page behind her back once she's on the Home Screen: carry on where she was.
const left = save.boardOpen ? savedRun(save) : null;
if (left) { birthdayGift(); startRun('endless', left); } else show('menu');
window.__swizzy = { view, get save() { return save; }, get run() { return run; }, get busy() { return busy; } }; // debug handle
document.getElementById('boot').classList.add('gone');
window.addEventListener('resize', () => { if (screen === 'game') { const i = hud.insets(); view.setInsets(i.top, i.bottom); } if (screen === 'dress') view.setInsets(dress.topHeight() + 40, dress.sheetHeight() + 30); });
/** Another tab may have saved since: take its progress in before showing or playing on. */
function syncTabs() {
  const looks = JSON.stringify(save.cosmetics);
  if (!pullSave(save)) return;
  applySettings(save.settings);
  if (JSON.stringify(save.cosmetics) !== looks) applyCosmetics();
  if (screen === 'menu') menu.refresh();
  if (screen === 'game') { hud.setCoins(save.coins); hud.setBoosters(save); }
  if (screen === 'dress') dress.refresh();
  if (screen === 'casino') casino.refresh();
  if (screen === 'cellar') cellar.refresh();
  shop?.refresh();
  if (letter && save.gifts?.[letter.gift.id]) letter.close();
}
window.addEventListener('storage', syncTabs);
window.addEventListener('pageshow', syncTabs);
window.addEventListener('pagehide', persist);
document.addEventListener('visibilitychange', () => { last = performance.now(); if (document.hidden) persist(); else syncTabs(); });

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
