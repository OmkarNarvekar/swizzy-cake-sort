// Main menu. (The secret trapdoor lives in the Settings kitchen floor.)
import { h, createSign, coinIco } from './dom.js';
import { icon } from './icons.js';
import { sfx } from '../core/audio.js';
import { claimable } from '../game/diary.js';
import { savedRun } from '../game/run.js';
import { seasonOf } from '../content/flavours.js';

const BANNER = { birthday: '🎂 Happy Birthday, Swizzy! 🎂', christmas: '🎄 Christmas cakes are in the oven! 🎄' };

export function createMenu(root, { onPlay, onNewGame, onBook, onRecords, onShop, onSettings, onDiary, getSave }) {
  const best = h('span');
  const coins = h('span');
  const btn = (cls, label, fn) => h('button', { class: 'btn ' + cls, onclick: () => { sfx.unlock(); sfx.play('button'); fn(); } }, label);
  const gear = h('button', { class: 'icon-btn top-right', 'aria-label': 'Settings', onclick: () => { sfx.unlock(); sfx.play('button'); onSettings(); } }, icon('gear', 28));
  const ibtn = (ico, label, fn) => { const b = btn('light small', h('span', {}, icon(ico, 30)), fn); b.setAttribute('aria-label', label); return b; };
  const diaryBtn = ibtn('diary', 'Cake Diary', onDiary);
  const banner = h('div', { class: 'season-banner' });
  const playTxt = h('span');
  const newGame = btn('light small', 'New game', onNewGame);   // only while an easy board is waiting
  const el = h('div', { class: 'screen menu' }, gear,
    h('div', { class: 'title' }, createSign().el, h('div', { class: 'sub' }, 'CAKE SORT'), banner),
    h('div', { class: 'stack' },
      btn('mega', h('span', {}, icon('play', 30), ' ', playTxt), onPlay),
      newGame,
      h('div', { class: 'row4' }, ibtn('book', 'Cake Book', onBook), diaryBtn, ibtn('trophy', 'Records', onRecords), ibtn('shop', 'Shop', onShop)),
      h('div', { class: 'meta' }, h('span', {}, icon('trophy', 22), ' ', best), h('span', { class: 'coins' }, coinIco(), coins)),
    ),
  );

  function refresh() {
    const s = getSave();
    best.textContent = s.settings.easy ? s.bestEasy.toLocaleString() + ' · Easy' : s.best.toLocaleString();
    coins.textContent = s.coins;
    const waiting = !!savedRun(s);
    playTxt.textContent = waiting ? 'CONTINUE' : 'PLAY';
    newGame.style.display = waiting ? '' : 'none';
    diaryBtn.classList.toggle('badge-dot', claimable(s));
    const season = seasonOf();
    banner.textContent = BANNER[season] || '';
    banner.style.display = season ? '' : 'none';
  }
  root.append(el);
  return { el, refresh, stackHeight: () => el.querySelector('.stack').offsetHeight, show(v) { el.style.display = v ? '' : 'none'; if (v) refresh(); } };
}
