// Main menu, with the secret trapdoor (tap it 3 times).
import { h, createSign, coinIco } from './dom.js';
import { sfx } from '../core/audio.js';
import { todayKey } from '../core/rng.js';

export function createMenu(root, { onPlay, onDaily, onBook, onRecords, onShop, onSecret, onMute, getSave }) {
  const best = h('span');
  const coins = h('span');
  const daily = h('span');
  const mute = h('button', { class: 'icon-btn', 'aria-label': 'Sound', onclick: () => { onMute(); refresh(); } });
  const door = h('div', { class: 'trapdoor', 'aria-hidden': 'true' });
  let taps = 0, tapTimer = 0;
  door.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    sfx.unlock();
    taps++;
    clearTimeout(tapTimer);
    tapTimer = setTimeout(() => { taps = 0; door.className = 'trapdoor'; }, 1500);
    sfx.play('creak');
    door.className = 'trapdoor t' + Math.min(taps, 2);
    if (taps >= 3) {
      taps = 0; clearTimeout(tapTimer);
      door.className = 'trapdoor open';
      setTimeout(() => { door.className = 'trapdoor'; onSecret(); }, 450);
    }
  });

  const btn = (cls, label, fn) => h('button', { class: 'btn ' + cls, onclick: () => { sfx.unlock(); sfx.play('button'); fn(); } }, label);
  const el = h('div', { class: 'screen menu' },
    h('div', { class: 'title' }, createSign().el, h('div', { class: 'sub' }, 'CAKE SORT')),
    h('div', { class: 'stack' },
      btn('', '▶  Play', onPlay),
      btn('mint', h('span', {}, '🍰 Daily Cake ', daily), onDaily),
      h('div', { class: 'row3' }, btn('light small', '📖 Cakes', onBook), btn('light small', '🏆 Records', onRecords), btn('light small', '🛒 Shop', onShop)),
      h('div', { class: 'meta' }, h('span', {}, '🏆 ', best), mute, h('span', { class: 'coins' }, coinIco(), coins)),
      door,
    ),
  );

  function refresh() {
    const s = getSave();
    best.textContent = s.best.toLocaleString();
    coins.textContent = s.coins;
    daily.textContent = s.daily.date === todayKey() && s.daily.best ? `· ${s.daily.best.toLocaleString()}` : '· new!';
    mute.textContent = s.muted ? '🔇' : '🔊';
  }
  root.append(el);
  return { el, refresh, show(v) { el.style.display = v ? '' : 'none'; if (v) refresh(); } };
}
