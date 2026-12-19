// Main menu. (The secret trapdoor lives in the Settings kitchen floor.)
import { h, createSign, coinIco } from './dom.js';
import { icon } from './icons.js';
import { sfx } from '../core/audio.js';

export function createMenu(root, { onPlay, onBook, onRecords, onShop, onSettings, getSave }) {
  const best = h('span');
  const coins = h('span');
  const btn = (cls, label, fn) => h('button', { class: 'btn ' + cls, onclick: () => { sfx.unlock(); sfx.play('button'); fn(); } }, label);
  const gear = h('button', { class: 'icon-btn top-right', 'aria-label': 'Settings', onclick: () => { sfx.unlock(); sfx.play('button'); onSettings(); } }, icon('gear', 28));
  const el = h('div', { class: 'screen menu' }, gear,
    h('div', { class: 'title' }, createSign().el, h('div', { class: 'sub' }, 'CAKE SORT')),
    h('div', { class: 'stack' },
      btn('mega', h('span', {}, icon('play', 44), ' PLAY'), onPlay),
      h('div', { class: 'row3' }, btn('light small', h('span', {}, icon('book', 22), ' Cakes'), onBook), btn('light small', h('span', {}, icon('trophy', 22), ' Records'), onRecords), btn('light small', h('span', {}, icon('shop', 22), ' Shop'), onShop)),
      h('div', { class: 'meta' }, h('span', {}, icon('trophy', 22), ' ', best), h('span', { class: 'coins' }, coinIco(), coins)),
    ),
  );

  function refresh() {
    const s = getSave();
    best.textContent = s.best.toLocaleString();
    coins.textContent = s.coins;
  }
  root.append(el);
  return { el, refresh, show(v) { el.style.display = v ? '' : 'none'; if (v) refresh(); } };
}
