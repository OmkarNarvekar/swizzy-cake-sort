// The Crumb Cellar: the secret room under the title cake, and the glue between its quick games and the purse.
import { h, createSign, coinIco, toast } from '../dom.js';
import { icon } from '../icons.js';
import { sfx } from '../../core/audio.js';
import { createRng } from '../../core/rng.js';
import { CASINO } from '../../content/casino.js';
import { WORD } from '../../game/letters.js';
import { feedJar } from '../../game/cellar/rules.js';
import { settle, stake, tipIfBroke, wheelReady } from '../../game/casino/wallet.js';
import { cat, fmt, rain } from '../casino/kit.js';
import { openCakeWheel } from '../casino/wheel.js';
import { cherryEl, clocheEl, toyEl } from './art.js';
import { createBoxes } from './boxes.js';
import { createClaw } from './claw.js';
import { createDrop } from './drop.js';
import { fallShow } from './fall.js';
import { createGuess } from './guess.js';
import { burstShow, createJar } from './jar.js';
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

  const calm = () => getSave().settings.reduceMotion;
  const ctx = {
    root, rng: createRng(), tables: [], chip: 100, backLabel: 'Back to the cellar',
    save: getSave, persist,
    purse: () => getSave().coins - coinsHeld,
    jar: () => jarShown ?? getSave().cellar.jar,
    /** Puts the chosen chip on the table. Returns the bet, or 0 if the purse can't cover it. */
    bet(t) {
      const n = t.chip();
      if (ctx.purse() < n || !stake(getSave(), n)) { t.say(n > t.min ? 'That chip is more than you have. Pick a smaller one.' : `You need ${fmt(n)} 🪙 to play this one.`); sfx.play('clear'); return 0; }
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
        const had = ctx.purse() - held;
        ctx.refresh();
        if (r.returned && t.shown) payOut(t, had, r.net > 0 ? Math.min(14, 5 + Math.round(returned / bet)) : 3);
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

  /** Coins hop out of the game and into the purse, which counts up as they land. */
  function payOut(t, from, n) {
    const chip = t.el.querySelector('.cas-top .coins'), num = chip.lastElementChild, stage = t.el.querySelector('.ce-stage');
    if (calm() || !chip.animate) return;
    const a = stage.getBoundingClientRect(), b = chip.getBoundingClientRect(), box = t.el.getBoundingClientRect(), mine = (t.payRun = (t.payRun || 0) + 1);
    const x1 = b.left + 16 - box.left, y1 = b.top + b.height / 2 - box.top;
    for (let i = 0; i < n; i++) {
      const c = h('div', { class: 'flycoin' }, coinIco()), x0 = a.left + a.width * (0.35 + Math.random() * 0.3) - box.left, y0 = a.top + a.height * (0.45 + Math.random() * 0.25) - box.top, mx = x0 + (Math.random() - 0.5) * 150, my = y0 + 10 + Math.random() * 50;
      t.el.append(c);
      const at = (x, y, s) => `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${s})`;
      c.animate([{ transform: at(x0, y0, 0.2), easing: 'cubic-bezier(.2,.8,.4,1)' }, { transform: at(mx, my, 1.25), offset: 0.4, easing: 'cubic-bezier(.6,0,.9,.6)' }, { transform: at(x1, y1, 0.7) }], { duration: 620, delay: i * 45, fill: 'both' })
        .onfinish = () => { c.remove(); if (t.payRun !== mine) return; chip.animate([{ transform: 'scale(1.16)' }, { transform: 'none' }], 130); num.textContent = fmt(i === n - 1 ? ctx.purse() : Math.round(from + ((ctx.purse() - from) * (i + 1)) / n)); if (i % 2 === 0) sfx.play('coin'); };
    }
    num.textContent = fmt(from);
  }
  let closeBurst = null;
  function jarBurst(n) {
    if (!visible) { toast(root, `The jackpot jar burst: +${fmt(n)} 🪙`); return; }
    closeBurst = burstShow(root, n, calm, () => { closeBurst = null; if (visible && wheelReady(getSave())) openCakeWheel(ctx); });
  }

  // ---------- lobby ----------
  const sign = createSign(), coins = h('span'), jarTotal = h('b'), subs = {};
  const jar = createJar({ reduceMotion: calm });
  const tile = (id) => h('button', { class: 'club-tile g-' + id, onclick: () => { sfx.play('button'); enter(id); } },
    h('div', { class: 'club-art' }, GAMES[id].art()), h('b', {}, GAMES[id].name), (subs[id] = h('small', {}, GAMES[id].sub)));
  const lights = h('div', { class: 'ce-lights', 'aria-hidden': 'true' }, ...Array.from({ length: 11 }, (_, i) => h('i', { style: `--i:${i}` })));
  const lobby = h('div', { class: 'screen cas cellar ce-lobby', style: 'display:none' },
    h('div', { class: 'cas-top' },
      h('button', { class: 'icon-btn', 'aria-label': 'Climb back up', onclick: () => { sfx.play('button'); onBack(); } }, icon('back', 26)),
      sign.el, h('div', { class: 'coins' }, coinIco(), coins)),
    h('div', { class: 'cellar-head' }, h('h2', {}, 'The Crumb Cellar')),
    h('div', { class: 'jar-row' }, lights, jar.el, h('div', {}, h('small', {}, 'Jackpot jar'), jarTotal, h('small', {}, 'Every play fills it. Any play can burst it.'))),
    h('div', { class: 'cas-mid' }, h('div', { class: 'club-grid' }, ...Object.keys(GAMES).map(tile))));
  lobby.querySelectorAll('.club-tile').forEach((b, i) => b.style.setProperty('--i', i));
  root.append(lobby);
  function paintLobby() {
    const s = getSave(), total = ctx.jar();
    coins.textContent = fmt(ctx.purse());
    sign.set(WORD.split('').map((_, i) => i < s.casino.letters));
    jarTotal.replaceChildren(total.toLocaleString('en-US'), coinIco());
    jar.fill(total / 9000);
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
    lobby.classList.toggle('calm', !!calm());
    lobby.style.display = visible && !cur ? '' : 'none';
    for (const k in tables) tables[k].el.style.display = tables[k] === cur ? '' : 'none';
    ctx.tables.forEach((t) => { t.shown = !!cur && t.el === cur.el; });
    if (visible) ctx.refresh();
    if (visible && !cur) jar.start(() => visible && room === 'lobby');
    if (visible && !cur && wheelReady(getSave())) setTimeout(() => { if (visible) openCakeWheel(ctx); }, 500);
  }
  return {
    el: lobby, refresh: () => ctx.refresh(),
    show(v) { if (!v && !visible) return; visible = v; if (!v) closeBurst?.(); closeBurst = null; enter('lobby'); },
    /** Comes in through the trapdoor: down the tunnel first, unless motion is reduced. */
    dropIn(show) { if (calm()) show(); else fallShow(root, show); },
  };
}
