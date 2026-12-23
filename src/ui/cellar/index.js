// The Crumb Cellar: the secret room under the title cake, and the glue between its quick games and the purse.
import { h, createSign, coinIco, toast } from '../dom.js';
import { icon } from '../icons.js';
import { modal } from '../panels.js';
import { sfx } from '../../core/audio.js';
import { createRng } from '../../core/rng.js';
import { CASINO } from '../../content/casino.js';
import { WORD } from '../../game/letters.js';
import { feedJar } from '../../game/cellar/rules.js';
import { settle, stake, tipIfBroke, wheelReady } from '../../game/casino/wallet.js';
import { cat, fmt, rain } from '../casino/kit.js';
import { openCakeWheel } from '../casino/wheel.js';
import { cherryEl, clocheEl, jarEl, toyEl } from './art.js';
import { createBoxes } from './boxes.js';
import { createClaw } from './claw.js';
import { createDrop } from './drop.js';
import { createGuess } from './guess.js';
import { createScratch } from './scratch.js';
import { createTiptoe } from './tiptoe.js';
import { createTower } from './tower.js';

const art = (cls, ...kids) => () => h('div', { class: 'ce-art ' + cls }, ...kids.map((k) => k()));
const bit = (cls) => () => h('i', { class: cls });
const GAMES = {
  tower: { name: 'Cake Tower', sub: 'Just one more layer', make: createTower, art: art('a-tower', bit('l3'), bit('l2'), bit('l1')) },
  tiptoe: { name: 'Don’t Wake Oreo', sub: 'Mind his tail', make: createTiptoe, art: art('a-nap', () => cat('oreo'), () => h('b', {}, 'zZ')) },
  drop: { name: 'Sprinkle Drop', sub: 'Bounce, bounce, plop', make: createDrop, art: art('a-drop', cherryEl, bit('p'), bit('p'), bit('p')) },
  scratch: { name: 'Scratch Cakes', sub: 'Rub off the icing', make: createScratch, art: art('a-scratch', () => icon('cake', 44)) },
  guess: { name: 'Oreo or Pixie', sub: 'Double or nothing', make: createGuess, art: art('a-guess', clocheEl) },
  boxes: { name: 'Mystery Boxes', sub: 'Pick a present', make: createBoxes, art: art('a-box', () => h('span', { class: 'bx b0' }, h('span', { class: 'bx-box' }), h('span', { class: 'bx-lid' }))) },
  claw: { name: 'Lucky Claw', sub: 'Watch for the golden swan', make: createClaw, art: art('a-claw', () => toyEl('bunny'), () => toyEl('swan'), () => toyEl('bear')) },
};

export function createCellar(root, { getSave, persist, onBack }) {
  let room = 'lobby', visible = false, tables = {}, owner = getSave();
  // Results are booked at once but shown when the animation lands: these are the coins still "in the air".
  let coinsHeld = 0, jarShown = null;

  const ctx = {
    root, rng: createRng(), tables: [], chip: 100, backLabel: 'Back to the cellar',
    save: getSave, persist,
    purse: () => getSave().coins - coinsHeld,
    jar: () => jarShown ?? getSave().cellar.jar,
    /** Puts the chosen chip on the table. Returns the bet, or 0 if the purse can't cover it. */
    bet(t) {
      const n = ctx.chip;
      if (ctx.purse() < n || !stake(getSave(), n)) { t.say('That chip is more than you have. Pick a smaller one.'); sfx.play('clear'); return 0; }
      persist(); ctx.refresh();
      return n;
    },
    /** Books a finished round (x = returned per coin bet) and saves. Call reveal(text) once it has played out on screen. */
    pay(t, bet, x) {
      const s = getSave(), before = s.coins, jarBefore = ctx.jar();
      const returned = Math.round(bet * x);
      const r = { ...settle(s, bet, returned), returned };
      const burst = feedJar(s, bet, ctx.rng), held = s.coins - before;
      persist();
      coinsHeld += held; if (burst) jarShown = jarBefore;
      r.reveal = (text) => {
        if (owner !== s) return;                       // progress was reset meanwhile
        coinsHeld -= held; if (burst) jarShown = null;
        while (ctx.chip > ctx.purse() && ctx.chip > CASINO.chips[0]) ctx.chip = CASINO.chips[CASINO.chips.indexOf(ctx.chip) - 1];
        ctx.refresh();
        t.say(text, r.net > 0 ? 'win' : '');
        if (r.letter >= 0) t.sign.set(WORD.split('').map((_, i) => i < s.casino.letters), r.letter);
        t.pill.classList.remove('bump'); void t.pill.offsetWidth; t.pill.classList.add('bump');
        if (r.net > 0) {
          const big = returned >= bet * 8;
          sfx.play(big ? 'win' : 'coin', { big });
          if (big && t.shown && !s.settings.reduceMotion) rain(t.el, 24);
        } else if (r.net < 0) sfx.play('clear');
        if (r.tip) toast(root, `Pixie slips you ${r.tip} 🪙 under the table`);
        if (burst) setTimeout(() => jarBurst(burst), 500);
        else if (wheelReady(s)) setTimeout(() => { if (visible) openCakeWheel(ctx); }, 1200);
      };
      return r;
    },
    outcome: (r) => (r.net > 0 ? `You win ${fmt(r.net)} 🪙` : r.net === 0 ? 'You get your bet back.' : r.returned ? `You get ${fmt(r.returned)} 🪙 back` : `You lose ${fmt(-r.net)} 🪙`),
    refresh() { for (const k in tables) tables[k].refresh(); paintLobby(); },
    leave: () => enter('lobby'),
  };

  function jarBurst(n) {
    if (!visible) { toast(root, `The jackpot jar burst: +${fmt(n)} 🪙`); return; }
    sfx.play('smash'); sfx.play('win', { big: true });
    if (!getSave().settings.reduceMotion) rain(root, 40);
    const close = modal(root, h('div', { class: 'panel jar-panel' }, h('h2', {}, 'The jar burst!'), jarEl(1), h('div', { class: 'big' }, '+' + n.toLocaleString('en-US')),
      h('div', { class: 'note' }, 'Every coin in the jackpot jar is yours.'),
      h('div', { class: 'btns' }, h('button', { class: 'btn', onclick: () => { sfx.play('button'); close(); if (visible && wheelReady(getSave())) openCakeWheel(ctx); } }, 'Scoop it up'))), () => {});
  }

  // ---------- lobby ----------
  const sign = createSign(), coins = h('span'), jarTotal = h('b'), jarPic = h('div', { class: 'jar-pic' }), subs = {};
  const tile = (id) => h('button', { class: 'club-tile g-' + id, onclick: () => { sfx.play('button'); enter(id); } },
    h('div', { class: 'club-art' }, GAMES[id].art()), h('b', {}, GAMES[id].name), (subs[id] = h('small', {}, GAMES[id].sub)));
  const lobby = h('div', { class: 'screen cas cellar', style: 'display:none' },
    h('div', { class: 'cas-top' },
      h('button', { class: 'icon-btn', 'aria-label': 'Climb back up', onclick: () => { sfx.play('button'); onBack(); } }, icon('back', 26)),
      sign.el, h('div', { class: 'coins' }, coinIco(), coins)),
    h('div', { class: 'cellar-head' }, h('h2', {}, 'The Crumb Cellar')),
    h('div', { class: 'jar-row' }, jarPic, h('div', {}, h('small', {}, 'Jackpot jar'), jarTotal, h('small', {}, 'Every play fills it. Any play can burst it.'))),
    h('div', { class: 'cas-mid' }, h('div', { class: 'club-grid' }, ...Object.keys(GAMES).map(tile))));
  root.append(lobby);
  function paintLobby() {
    const s = getSave(), jar = ctx.jar();
    coins.textContent = fmt(ctx.purse());
    sign.set(WORD.split('').map((_, i) => i < s.casino.letters));
    jarTotal.replaceChildren(jar.toLocaleString('en-US'), coinIco());
    jarPic.replaceChildren(jarEl(jar / 8000));
    for (const id in subs) subs[id].textContent = tables[id]?.waiting?.() ? 'Your round is waiting' : GAMES[id].sub;
  }

  /** Tables are built on first visit, and rebuilt if progress was reset. */
  function table(id) {
    if (!tables[id]) { tables[id] = GAMES[id].make(ctx); root.append(tables[id].el); }
    return tables[id];
  }
  function enter(next) {
    if (tables[room] && next !== room) tables[room].leave();
    room = next;
    paint();
  }
  function paint() {
    if (visible && owner !== getSave()) { for (const k in tables) tables[k].el.remove(); tables = {}; ctx.tables = []; coinsHeld = 0; jarShown = null; ctx.chip = 100; owner = getSave(); room = 'lobby'; }
    if (visible) {
      const tip = tipIfBroke(getSave());
      if (tip) { persist(); toast(root, `Pixie slips you ${tip} 🪙 under the table`); }
      while (ctx.chip > ctx.purse() && ctx.chip > CASINO.chips[0]) ctx.chip = CASINO.chips[CASINO.chips.indexOf(ctx.chip) - 1];
    }
    const cur = visible && room !== 'lobby' ? table(room) : null;
    lobby.style.display = visible && !cur ? '' : 'none';
    for (const k in tables) tables[k].el.style.display = tables[k] === cur ? '' : 'none';
    ctx.tables.forEach((t) => { t.shown = !!cur && t.el === cur.el; });
    if (visible) ctx.refresh();
    if (visible && !cur && wheelReady(getSave())) setTimeout(() => { if (visible) openCakeWheel(ctx); }, 500);
  }
  return { el: lobby, show(v) { if (!v && !visible) return; visible = v; enter('lobby'); } };
}
