// Shared pieces for the club's tables: screen shell, chips, bet spots, cards, wheels, coin rain.
import { h, createSign, catFace, coinIco, withCoins } from '../dom.js';
import { icon } from '../icons.js';
import { modal } from '../panels.js';
import { CASINO } from '../../content/casino.js';
import { WORD } from '../../game/letters.js';
import { tableChip } from '../../game/casino/wallet.js';
import { sfx } from '../../core/audio.js';
import { wait } from '../../core/tween.js';

/** 1234 -> 1,234; 25000 -> 25K; 1200000 -> 1.2M */
export function fmt(n) {
  if (n >= 1e9) return +(Math.floor(n / 1e7) / 100).toFixed(2) + 'B';
  if (n >= 1e6) return +(Math.floor(n / 1e4) / 100).toFixed(2) + 'M';
  if (n >= 1e5) return Math.floor(n / 1e3) + 'K';
  return n.toLocaleString('en-US');
}
const chipText = (n) => (n >= 1e6 ? +(n / 1e6).toFixed(1) + 'M' : n >= 1000 ? +(n / 1000).toFixed(1) + 'K' : String(n));
const chipCls = (n) => 'c' + Math.max(0, CASINO.chips.findLastIndex ? CASINO.chips.findLastIndex((c) => n >= c) : CASINO.chips.filter((c) => n >= c).length - 1);
export const chipEl = (n) => h('span', { class: 'chipc ' + chipCls(n) }, chipText(n));
export const cat = (who, cls = '') => h('img', { class: 'cas-cat ' + cls, src: catFace(who), alt: who === 'oreo' ? 'Oreo' : 'Pixie' });

/**
 * One table screen. help = array of lines for the "?" panel, min = smallest chip it takes.
 * Returns { el, mid, say, actions, refresh, chip, pop, shown }.
 */
export function createTable(ctx, { id, title, help, min = 0 }) {
  const coins = h('span');
  const sign = createSign(new Array(WORD.length).fill(false));
  const mid = h('div', { class: 'cas-mid' });
  const info = h('div', { class: 'cas-say', role: 'status' });
  const chips = h('div', { class: 'cas-chips' }, ...CASINO.chips.filter((n) => n >= min).map((n) => {
    const b = h('button', { 'aria-label': n + ' coin chip', onclick: () => { ctx.chip = n; sfx.play('hop', { i: CASINO.chips.indexOf(n) }); ctx.refresh(); } }, chipEl(n));
    b.dataset.n = n;
    return b;
  }));
  const bar = h('div', { class: 'cas-bar' });
  const el = h('div', { class: 'screen cas t-' + id },
    h('div', { class: 'cas-top' },
      h('button', { class: 'icon-btn', 'aria-label': ctx.backLabel || 'Back to the club', onclick: () => { sfx.play('button'); ctx.leave(); } }, icon('back', 26)),
      sign.el,
      h('div', { class: 'coins' }, coinIco(), coins)),
    h('div', { class: 'cas-title' }, h('h2', {}, title), h('button', { class: 'cas-help', 'aria-label': 'How to play', onclick: () => { sfx.play('button'); helpPanel(ctx.root, title, help); } }, '?')),
    mid, info, chips, bar);
  const t = {
    el, mid, sign, min, shown: false,
    chip: () => tableChip(ctx.chip, min),
    say(text, cls = '') { info.className = 'cas-say ' + cls; info.replaceChildren(h('span', {}, ...text.split(/([\d.,]+[KMB]? 🪙)/).map((p, i) => (i % 2 ? h('span', { class: 'amt' }, ...withCoins(p)) : p)))); },
    actions(...btns) { bar.replaceChildren(...btns.filter(Boolean)); },
    refresh() {
      const s = ctx.save(), have = ctx.purse ? ctx.purse() : s.coins;
      coins.textContent = fmt(have);
      sign.set(WORD.split('').map((_, i) => i < s.casino.letters));
      for (const b of chips.children) { b.classList.toggle('on', +b.dataset.n === t.chip()); b.disabled = +b.dataset.n > have; }
    },
  };
  ctx.tables.push(t);
  return t;
}

export function helpPanel(root, title, lines) {
  let close;
  close = modal(root, h('div', { class: 'panel' }, h('h2', {}, title),
    h('div', { class: 'cas-rules' }, ...lines.map((l) => h('p', {}, l))),
    h('div', { class: 'btns' }, h('button', { class: 'btn', onclick: () => { sfx.play('button'); close(); } }, 'Got it'))), () => {});
}

export const btn = (label, fn, cls = '') => h('button', { class: 'btn ' + cls, onclick: fn }, ...[label].flat());

/**
 * Bet spots and the coins on them. Chips leave the purse as they are placed.
 *   allowed(id, bets)  may a chip go here now?     canTake(id)  may it come back?
 */
export function createBets(ctx, table, { allowed = () => true, canTake = () => true, onChange = () => {} } = {}) {
  const spots = {};
  const book = {
    bets: {}, last: {}, locked: false,
    total: () => Object.values(book.bets).reduce((a, b) => a + b, 0),
    spot(id, kids, cls = '') {
      const badge = h('span', { class: 'on-spot' });
      const el = h('button', { class: 'spot ' + cls, onclick: () => book.add(id, ctx.chip) }, ...[kids].flat(), badge);
      spots[id] = { el, badge };
      return el;
    },
    add(id, n) {
      if (book.locked || !allowed(id, book.bets)) return false;
      if (!ctx.stake(n)) { table.say(`That chip is more than you have. Pick a smaller one.`); sfx.play('clear'); return false; }
      book.clearMarks();
      book.bets[id] = (book.bets[id] || 0) + n;
      sfx.play('place'); book.refresh(); onChange();
      return true;
    },
    clear() {
      if (book.locked) return;
      for (const id in book.bets) if (canTake(id)) { ctx.unstake(book.bets[id]); delete book.bets[id]; }
      sfx.play('clear'); book.refresh(); onChange();
    },
    /** Put the previous round's bets back down (as many as fit the purse: all or nothing). */
    rebet() {
      const ids = book.rebettable();
      const sum = ids.reduce((a, id) => a + book.last[id], 0);
      if (!sum || !ctx.stake(sum)) return false;
      book.clearMarks();
      for (const id of ids) book.bets[id] = (book.bets[id] || 0) + book.last[id];
      sfx.play('place'); book.refresh(); onChange();
      return true;
    },
    rebettable: () => Object.keys(book.last).filter((id) => allowed(id, { ...book.bets, ...book.last })),
    lastTotal: () => book.rebettable().reduce((a, id) => a + book.last[id], 0),
    mark(id, kind) { spots[id]?.el.classList.add(kind); },
    clearMarks() { for (const id in spots) spots[id].el.classList.remove('win', 'lose', 'push'); },
    refresh() {
      for (const id in spots) {
        const n = book.bets[id];
        spots[id].badge.replaceChildren(...(n ? [chipEl(n)] : []));
        spots[id].el.classList.toggle('off', !n && !allowed(id, book.bets));
      }
    },
  };
  return book;
}

/** Main + Clear buttons for games where every bet resolves in one go. */
export function roundButtons(ctx, table, book, verb, go) {
  const main = btn(verb, async () => {
    if (book.locked) return;
    if (!book.total() && !book.rebet()) { table.say('Tap a spot to put a chip on it first.'); sfx.play('clear'); return; }
    go();
  }, 'cas-main');
  const clear = btn('Clear', () => book.clear(), 'light small');
  const update = () => {
    const again = !book.total() && book.lastTotal() > 0 && book.lastTotal() <= ctx.save().coins;
    main.replaceChildren(verb, ...(again ? [h('small', {}, `same bet · ${fmt(book.lastTotal())}`)] : book.total() ? [h('small', {}, `bet ${fmt(book.total())}`)] : []));
    main.disabled = book.locked; clear.disabled = book.locked || !book.total();
  };
  table.actions(clear, main);
  return update;
}

const PIPS = ['♠\uFE0E', '♥\uFE0E', '♦\uFE0E', '♣\uFE0E'];
const RANK = { 1: 'A', 11: 'J', 12: 'Q', 13: 'K' };
/** A playing card. Queens are Pixie, kings are Oreo, jacks are swans. */
export function cardEl(card, { down = false, small = false } = {}) {
  const r = RANK[card?.r] || card?.r, suit = PIPS[card?.s];
  const art = !card ? null : card.r === 13 ? cat('oreo') : card.r === 12 ? cat('pixie') : card.r === 11 ? icon('swan', small ? 24 : 34) : h('span', { class: 'pip' }, suit);
  const el = h('div', { class: 'card' + (small ? ' sm' : '') + (down ? ' down' : '') + (card && (card.s === 1 || card.s === 2) ? ' red' : '') },
    h('div', { class: 'card-in' },
      h('div', { class: 'face' }, card ? h('b', {}, r, h('i', {}, suit)) : null, art),
      h('div', { class: 'backside' }, icon('paw', 26))));
  return el;
}
export async function dealTo(hand, card, opts = {}) {
  const el = cardEl(card, opts);
  el.classList.add('dealt');
  hand.append(el);
  sfx.play('swoosh');
  await wait(opts.pause ?? 0.32);
  return el;
}
export async function flip(el, pause = 0.4) { el.classList.remove('down'); sfx.play('land'); await wait(pause); }

/** Draws a wheel; slice i is centred at the top when rotated by -i * slice. */
export function drawWheel(canvas, segs, { font = 26, hub = 0.32, flat = false } = {}) {
  const S = canvas.width, x = canvas.getContext('2d'), R = S / 2, a = (Math.PI * 2) / segs.length;
  x.translate(R, R);
  segs.forEach((sg, i) => {
    x.save(); x.rotate(i * a - Math.PI / 2);
    x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, R - 6, -a / 2, a / 2); x.closePath();
    x.fillStyle = sg.color; x.fill(); x.strokeStyle = '#fff6e8'; x.lineWidth = segs.length > 12 ? 2 : 6; x.stroke();
    x.fillStyle = sg.ink || '#2a233c'; x.font = `900 ${font}px ui-rounded, system-ui, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
    if (flat) { x.translate(R - font - 4, 0); x.rotate(Math.PI / 2); } else x.translate(R * 0.66, 0);
    x.fillText(sg.label, 0, 0);
    x.restore();
  });
  x.beginPath(); x.arc(0, 0, R - 5, 0, Math.PI * 2); x.strokeStyle = '#ffc93c'; x.lineWidth = 10; x.stroke();
  x.beginPath(); x.arc(0, 0, R * hub, 0, Math.PI * 2); x.fillStyle = '#fff6e8'; x.fill(); x.lineWidth = 6; x.stroke();
}
/** Degrees that bring slice i under the top pointer after `turns` more full spins. */
export const wheelTarget = (from, i, n, turns) => {
  const want = (((-i * 360) / n) % 360 + 360) % 360;
  return from + turns * 360 + ((want - from) % 360 + 360) % 360;
};

export function rain(root, n) {
  for (let i = 0; i < n; i++) {
    const c = h('div', { class: 'coinrain', style: `left:${Math.random() * 100}vw;animation-delay:${Math.random() * 0.8}s` }, Math.random() < 0.2 ? '🐾' : coinIco());
    root.append(c);
    setTimeout(() => c.remove(), 2600);
  }
}
