// The Trapdoor Club: the lobby under the kitchen floor, and the glue between its tables and the purse.
import { h, createSign, coinIco, toast } from '../dom.js';
import { icon } from '../icons.js';
import { sfx } from '../../core/audio.js';
import { createRng } from '../../core/rng.js';
import { CASINO } from '../../content/casino.js';
import { WORD } from '../../game/letters.js';
import { WHEEL, colorOf } from '../../game/casino/roulette.js';
import { lightLetter, refundOpen, settle, stake, tipIfBroke, unstake, wheelReady } from '../../game/casino/wallet.js';
import { createSlot } from '../slot.js';
import { createBaccarat } from './baccarat.js';
import { createBlackjack } from './blackjack.js';
import { createCraps, dieEl } from './craps.js';
import { createDerby } from './derby.js';
import { createPoker } from './poker.js';
import { createRoulette } from './roulette.js';
import { openCakeWheel } from './wheel.js';
import { cardEl, cat, drawWheel, fmt, rain } from './kit.js';

const mini = (...cards) => h('div', { class: 'art-cards' }, ...cards.map(([r, s]) => cardEl({ r, s }, { small: true })));
function miniWheel() {
  const cv = h('canvas', { width: '200', height: '200', class: 'art-wheel' });
  drawWheel(cv, WHEEL.map((n) => ({ label: '', color: { pink: '#ff5d9e', blue: '#4a5bd0', mint: '#2bb99a' }[colorOf(n)] })), { hub: 0.5 });
  return cv;
}
const GAMES = {
  slot: { name: 'Slots', sub: 'Free spins, no limit', art: () => h('div', { class: 'art-reels' }, h('i', {}, cat('pixie')), h('i', {}, icon('cake', 30)), h('i', {}, cat('oreo'))) },
  baccarat: { name: 'Baccarat', sub: 'Pixie or Oreo?', make: createBaccarat, art: () => mini([12, 1], [13, 0]) },
  blackjack: { name: 'Blackjack', sub: 'Beat Oreo to 21', make: createBlackjack, art: () => mini([1, 2], [11, 3]) },
  craps: { name: 'Kitty Craps', sub: 'Roll with the cats', make: createCraps, art: () => h('div', { class: 'art-dice' }, dieEl(5), dieEl(2)) },
  roulette: { name: 'Roulette', sub: 'Round the cake', make: createRoulette, art: miniWheel },
  poker: { name: 'Video Poker', sub: 'Jacks or better', make: createPoker, art: () => mini([10, 1], [12, 1], [13, 1]) },
};

export function createCasino(root, { getSave, persist, onBack }) {
  let room = 'lobby', visible = false, tables = {}, owner = getSave();
  if (refundOpen(owner)) persist(); // bets left on a table when the app closed

  const ctx = {
    root, rng: createRng(), tables: [], chip: 100,
    save: getSave, persist,
    stake(n) { const ok = stake(getSave(), n); if (ok) { persist(); ctx.refresh(); } return ok; },
    unstake(n) { unstake(getSave(), n); persist(); ctx.refresh(); },
    /** Books the result straight away; the coins on screen catch up in celebrate(). */
    settle(staked, returned) { const r = settle(getSave(), staked, returned); persist(); return r; },
    outcome: (r) => (r.net > 0 ? `You win ${fmt(r.net)} 🪙` : r.net < 0 ? `You lose ${fmt(-r.net)} 🪙` : r.staked ? 'You get your bet back.' : ''),
    celebrate(t, r) {
      ctx.refresh();
      if (r.letter >= 0) t.sign.set(WORD.split('').map((_, i) => i < getSave().casino.letters), r.letter);
      if (r.net > 0) {
        const big = r.net >= 20000 || r.net >= r.staked * 8;
        sfx.play(big ? 'win' : 'coin', { big });
        if (big && t.shown && !getSave().settings.reduceMotion) rain(t.el, 24);
      }
      if (r.tip) toast(root, `Pixie slips you ${r.tip} 🪙 under the table`);
      if (wheelReady(getSave())) setTimeout(() => { if (visible) openCakeWheel(ctx); }, 1500);
    },
    refresh() { ctx.tables.forEach((t) => t.refresh()); paintLobby(); },
    leave: () => enter('lobby'),
    /** Slot wins light letters too. */
    slotWin() { const i = lightLetter(getSave()); persist(); return i; },
  };

  // ---------- lobby ----------
  const sign = createSign(), coins = h('span'), hint = h('div', { class: 'club-hint' });
  const subs = {};
  const tile = (id) => h('button', { class: 'club-tile g-' + id, onclick: () => { sfx.play('button'); enter(id); } },
    h('div', { class: 'club-art' }, GAMES[id].art()), h('b', {}, GAMES[id].name), (subs[id] = h('small', {}, GAMES[id].sub)));
  const curtain = h('button', { class: 'curtain', 'aria-label': 'A velvet curtain' }, h('div', { class: 'behind' }, icon('swan', 40), icon('swan', 40), h('span', {}, h('b', {}, 'Swan Derby'), h('small', {}, 'Always in pairs'))), h('i', { class: 'l' }), h('i', { class: 'r' }));
  let knocks = 0, timer = 0;
  curtain.addEventListener('click', () => {
    const c = getSave().casino;
    if (c.derby) { sfx.play('button'); enter('derby'); return; }
    knocks++; clearTimeout(timer); timer = setTimeout(() => { knocks = 0; }, 1500);
    sfx.play(knocks < 3 ? 'scratch' : 'tada');
    curtain.classList.remove('knock'); void curtain.offsetWidth; curtain.classList.add('knock');
    if (knocks >= 3) { knocks = 0; c.derby = true; persist(); sfx.play('honk'); paintLobby(); }
  });
  const lobby = h('div', { class: 'screen cas club' },
    h('div', { class: 'cas-top' },
      h('button', { class: 'icon-btn', 'aria-label': 'Back', onclick: () => { sfx.play('button'); onBack(); } }, icon('back', 26)),
      sign.el, h('div', { class: 'coins' }, coinIco(), coins)),
    h('div', { class: 'club-head' }, cat('pixie'), h('div', {}, h('h2', {}, 'The Trapdoor Club'), hint), cat('oreo')),
    h('div', { class: 'cas-mid' }, h('div', { class: 'club-grid' }, ...Object.keys(GAMES).map(tile)), curtain));
  function paintLobby() {
    const s = getSave(), n = s.casino.letters;
    coins.textContent = fmt(s.coins);
    sign.set(WORD.split('').map((_, i) => i < n));
    hint.textContent = n >= 6 ? 'The Cake Wheel is ready!' : `${n ? `${6 - n} more ${n === 5 ? 'win' : 'wins'}` : 'Six wins'} to light SWIZZY and spin the Cake Wheel`;
    for (const id in subs) subs[id].textContent = tables[id]?.waiting?.() ? 'Your bet is waiting' : GAMES[id].sub;
    curtain.classList.toggle('open', !!s.casino.derby);
  }
  root.append(lobby);
  const slot = createSlot(root, { getSave, persist, onBack: () => enter('lobby'), onWin: () => ctx.slotWin(), onRest: () => { ctx.refresh(); if (visible && wheelReady(getSave())) setTimeout(() => { if (visible) openCakeWheel(ctx); }, 1200); } });

  /** Tables are built on first visit, and rebuilt if progress was reset. */
  function table(id) {
    if (!tables[id]) { const t = (id === 'derby' ? createDerby : GAMES[id].make)(ctx); root.append(t.el); tables[id] = t; }
    return tables[id];
  }
  function enter(next) {
    if (owner !== getSave()) { for (const k in tables) tables[k].el.remove(); tables = {}; ctx.tables = []; owner = getSave(); next = 'lobby'; }
    if (tables[room] && next !== room) tables[room].leave();
    room = next;
    paint();
  }
  function paint() {
    if (visible && tipIfBroke(getSave())) { persist(); toast(root, `Pixie slips you ${CASINO.tip.coins} 🪙 under the table`); }
    const cur = room !== 'lobby' && room !== 'slot' ? table(room) : null;
    while (ctx.chip > getSave().coins && ctx.chip > CASINO.chips[0]) ctx.chip = CASINO.chips[CASINO.chips.indexOf(ctx.chip) - 1];
    ctx.refresh();
    lobby.style.display = visible && room === 'lobby' ? '' : 'none';
    slot.show(visible && room === 'slot');
    for (const k in tables) { const on = visible && tables[k] === cur; tables[k].el.style.display = on ? '' : 'none'; }
    ctx.tables.forEach((t) => { t.shown = visible && !!cur && t.el === cur.el; });
    if (cur) cur.refresh();
    if (visible && room === 'lobby' && wheelReady(getSave())) setTimeout(() => { if (visible) openCakeWheel(ctx); }, 500);
  }
  return { refresh() { ctx.refresh(); slot.refresh(); }, show(v) { if (v === visible && !v) { hideAll(); return; } visible = v; enter('lobby'); } };
  function hideAll() { lobby.style.display = 'none'; slot.show(false); }
}
