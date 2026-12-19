// Boot + glue: wires the pure game, the renderer and the DOM UI together.
import { createView } from './view/View.js';
import { updateTweens } from './core/tween.js';
import { loadSave, saveSave } from './core/storage.js';
import { sfx } from './core/audio.js';
import { dailySeed } from './core/rng.js';
import { CONFIG } from './content/config.js';
import { createRun } from './game/run.js';
import { attachInput } from './input/drag.js';
import { createHud } from './ui/hud.js';
import { createMenu } from './ui/menu.js';
import { createSlot } from './ui/slot.js';
import { createSettings } from './ui/settings.js';
import { defaultSave } from './core/storage.js';
import { gameOverPanel, cakeBookPanel, recordsPanel, confirmPanel } from './ui/panels.js';
import { openShop } from './ui/shop.js';
import { THEMES } from './view/three/ThreeView.js';
import { PLATES, BOARDS, cleanOutfit } from './content/cosmetics.js';
import { createDressRoom } from './ui/dressroom.js';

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
let dragging = null;
let armed = null;        // booster waiting for a tap: { id, first? }
let screen = 'menu';
let dressPtr = null;

// ---------------- UI ----------------
const hud = createHud(ui, {
  getView: () => view,
  onHome: async () => {
    if (!run || busy) return;
    if (await confirmPanel(ui, 'Leave this run?', 'Leave')) endRun(true);
  },
  onBooster: (id) => boosterTap(id),
});
ui.append(hud.el);

const menu = createMenu(ui, {
  getSave: () => save,
  onPlay: () => startRun('endless'),
  onBook: () => cakeBookPanel(ui, save),
  onRecords: () => recordsPanel(ui, save),
  onShop: () => openShop(ui, { save, persist, themes: THEMES, onOutfit: (who, fit) => view.setOutfit(who, fit), onPlate: (p) => view.setPlateStyle(p), onBoard: (b) => view.setBoardStyle(b), onPreview: (who, pieces) => view.setOutfit(who, pieces), onClose: () => applyCosmetics(), onTheme: () => applySettings(save.settings), onChange: () => menu.refresh(), thumb: thumbFn, onDress: () => show('dress') }),
  onSettings: () => show('settings'),
});
const slot = createSlot(ui, { getSave: () => save, persist, onBack: () => show('settings') });
const thumbFn = view.outfitThumb ? (who, slot, id, pieces) => view.outfitThumb(who, slot, id, pieces) : null;
const dress = createDressRoom(ui, {
  getSave: () => save, persist, thumb: thumbFn,
  onBack: () => show('settings'),
  onWho: (who) => view.setMode('dress', who),
  onOutfit: (who, fit) => view.setOutfit(who, fit),
  onPose: (small) => view.poseDress(small),
});
const settings = createSettings(ui, {
  getSave: () => save, persist,
  onDress: () => show('dress'),
  onBack: () => show('menu'),
  onSecret: () => show('slot'),
  onChange: applySettings,
  onReset: () => { save = defaultSave(); persist(); applySettings(save.settings); applyCosmetics(); show('menu'); },
});

function show(name) {
  screen = name;
  menu.show(name === 'menu');
  slot.show(name === 'slot');
  settings.show(name === 'settings');
  dress.show(name === 'dress');
  hud.show(name === 'game');
  stage.style.visibility = name === 'slot' || name === 'settings' ? 'hidden' : 'visible';
  if (name === 'menu') { view.setMode('menu'); view.setInsets(window.innerHeight * 0.22, window.innerHeight * 0.4); }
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

// ---------------- run flow ----------------
async function startRun(mode) {
  view.reset();
  run = createRun({ save, mode, seed: mode === 'daily' ? dailySeed() : undefined, onSave: persist });
  hud.reset(save);
  overShown = false;
  show('game');
  await play(run.start());
}

// Beats animate in order through a queue, so the player can keep dragging
// while the previous cascade is still playing out (the rules are already resolved).
let queue = Promise.resolve();
let pending = 0;
function play(beats) {
  pending++; busy = true;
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
  const summary = canRevive ? previewSummary() : run.finish();
  gameOverPanel(ui, summary, {
    canRevive,
    onRevive: async () => { const beats = run.revive(); overShown = false; view.cats.forEach((c) => { c.userData.mood = 'idle'; }); if (beats) await play(beats); },
    onAgain: () => { if (canRevive) run.finish(); startRun(run.state.mode); },
    onMenu: () => { if (canRevive) run.finish(); endRun(false); },
  });
}
function previewSummary() {
  const st = run.state;
  const prevBest = st.mode === 'daily' ? save.daily.best : save.best;
  return { score: st.score, best: Math.max(prevBest, st.score), prevBest, newBest: false, cakes: st.cakes, bestCombo: st.bestCombo, spelled: st.spelled, coinsEarned: st.coinsEarned, mode: st.mode };
}

function endRun(finish) {
  if (finish && run && !run.state.over) run.finish();
  run = null;
  view.reset();
  show('menu');
}

// ---------------- boosters ----------------
async function boosterTap(id) {
  if (!run || busy || run.state.over) return;
  sfx.unlock();
  if (armed?.id === id) { armed = null; hud.disarm(); view.highlight(null); return; }
  if (!(save.boosters[id] > 0)) {
    if (!run.buyBooster(id)) { hud.toast(`Need ${CONFIG.prices[id]} coins for that`); sfx.play('clear'); return; }
    sfx.play('coin'); hud.setBoosters(save); hud.setCoins(save.coins);
  }
  sfx.play('button');
  if (id === 'shuffle') { const beats = run.useBooster('shuffle'); if (beats) await play(beats); return; }
  armed = { id };
  hud.arm(id);
}

async function boosterCell(cell) {
  if (!cell && armed?.id !== 'avalanche') return;
  if (armed.id === 'hammer') {
    if (!view.hasPlate(cell) && !view.hasTile(cell)) return;
    armed = null; hud.disarm();
    await play(run.useBooster('hammer', { at: cell }) || []);
  } else if (armed.id === 'swan') {
    if (!view.hasPlate(cell)) return;
    armed = null; hud.disarm();
    await play(run.useBooster('swan', { at: cell }) || []);
  } else if (armed.id === 'avalanche') {
    armed = null; hud.disarm();
    const beats = run.useBooster('avalanche');
    if (!beats) { hud.toast('The board is already empty!'); return; }
    await play(beats);
  } else if (armed.id === 'swap') {
    if (!armed.first) { if (!view.hasPlate(cell)) return; armed.first = cell; view.highlight(cell, 'pick'); sfx.play('hop'); return; }
    const a = armed.first;
    if (a[0] === cell[0] && a[1] === cell[1]) return;
    armed = null; hud.disarm(); view.highlight(null);
    await play(run.useBooster('swap', { a, b: cell }) || []);
  }
}

// ---------------- input ----------------
attachInput(stage, {
  down(x, y) {
    sfx.unlock();
    view.setPointer(x, y);
    if (screen === 'menu') { view.poke(x, y); return; }
    if (screen === 'dress') { dressPtr = { x0: x, y0: y, x, moved: false }; return; }
    if (screen !== 'game' || !run || run.state.over) return;
    if (armed) { if (busy) return; boosterCell(view.pickCell(x, y)); return; }
    const i = view.trayHit(x, y);
    if (i != null && view.startDrag(i)) { dragging = i; view.dragTo(x, y); return; }
    if (view.poke(x, y)) return;
    const cell = view.pickCell(x, y);
    const tw = cell && view.twistAt(cell);
    if (tw) { hud.tip(tw); sfx.play('tick'); }
    if (tw === 'nap' && !busy) { const beats = run.tapTile(...cell); if (beats) play(beats); }
  },
  move(x, y) {
    view.setPointer(x, y);
    if (screen === 'dress' && dressPtr) { if (Math.abs(x - dressPtr.x0) > 8) dressPtr.moved = true; if (dressPtr.moved) view.spinDress(x - dressPtr.x); dressPtr.x = x; return; }
    if (dragging != null) view.dragTo(x, y);
  },
  up() {
    if (screen === 'dress' && dressPtr) { const d = dressPtr; dressPtr = null; if (!d.moved) view.poke(d.x0, d.y0); return; }
    if (dragging == null) return;
    const i = dragging; dragging = null;
    const cell = view.endDrag();
    const beats = cell && run ? run.tryPlace(i, cell[0], cell[1]) : null;
    if (beats) play(beats); else view.dropBack(i);
  },
});

// mouse hover (desktop) also brushes the flowers
stage.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') view.setPointer(e.clientX, e.clientY); });

// ---------------- loop ----------------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  updateTweens(dt);
  hud.tick(dt);
  if (screen !== 'slot' && screen !== 'settings') { view.update(dt); view.render(); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

show('menu');
window.__swizzy = { view, get save() { return save; }, get run() { return run; }, get busy() { return busy; } }; // debug handle
document.getElementById('boot').classList.add('gone');
window.addEventListener('resize', () => { if (screen === 'game') { const i = hud.insets(); view.setInsets(i.top, i.bottom); } if (screen === 'dress') view.setInsets(dress.topHeight() + 40, dress.sheetHeight() + 30); });
document.addEventListener('visibilitychange', () => { last = performance.now(); persist(); });

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
