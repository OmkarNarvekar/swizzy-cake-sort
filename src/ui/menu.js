// Main menu. (The secret trapdoor lives in the Settings kitchen floor.)
import { h, createSign, coinIco } from './dom.js';
import { sfx } from '../core/audio.js';
import { todayKey } from '../core/rng.js';

export function createMenu(root, { onPlay, onDaily, onBook, onRecords, onShop, onSettings, getSave }) {
  const best = h('span');
  const coins = h('span');
  const daily = h('span');
  const btn = (cls, label, fn) => h('button', { class: 'btn ' + cls, onclick: () => { sfx.unlock(); sfx.play('button'); fn(); } }, label);
  const gear = h('button', { class: 'icon-btn top-right', 'aria-label': 'Settings', onclick: () => { sfx.unlock(); sfx.play('button'); onSettings(); } }, '⚙️');
  const el = h('div', { class: 'screen menu' }, gear,
    h('div', { class: 'title' }, createSign().el, h('div', { class: 'sub' }, 'CAKE SORT')),
    h('div', { class: 'stack' },
      btn('', '▶  Play', onPlay),
      btn('mint', h('span', {}, '🍰 Daily Cake ', daily), onDaily),
      h('div', { class: 'row3' }, btn('light small', '📖 Cakes', onBook), btn('light small', '🏆 Records', onRecords), btn('light small', '🛒 Shop', onShop)),
      h('div', { class: 'meta' }, h('span', {}, '🏆 ', best), h('span', { class: 'coins' }, coinIco(), coins)),
    ),
  );

  function refresh() {
    const s = getSave();
    best.textContent = s.best.toLocaleString();
    coins.textContent = s.coins;
    daily.textContent = s.daily.date === todayKey() && s.daily.best ? `· ${s.daily.best.toLocaleString()}` : '· new!';
  }
  root.append(el);
  return { el, refresh, show(v) { el.style.display = v ? '' : 'none'; if (v) refresh(); } };
}
