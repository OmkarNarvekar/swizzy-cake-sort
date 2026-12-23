// The Crumb Cellar: the secret room under the title cake. Quick one-tap games go here.
import { h, createSign, coinIco } from '../dom.js';
import { icon } from '../icons.js';
import { sfx } from '../../core/audio.js';
import { cat, fmt } from '../casino/kit.js';

/** id -> { name, sub, art(), make(ctx) } */
const GAMES = {};

export function createCellar(root, { getSave, onBack }) {
  const coins = h('span'), ids = Object.keys(GAMES);
  const tile = (id) => h('button', { class: 'club-tile g-' + id }, h('div', { class: 'club-art' }, GAMES[id].art()), h('b', {}, GAMES[id].name), h('small', {}, GAMES[id].sub));
  const empty = h('div', { class: 'cellar-empty' },
    h('div', { class: 'cellar-cats' }, cat('pixie'), cat('oreo')),
    h('b', {}, 'You found it!'), h('span', {}, 'Oreo and Pixie are still setting up down here.'));
  const el = h('div', { class: 'screen cas cellar', style: 'display:none' },
    h('div', { class: 'cas-top' },
      h('button', { class: 'icon-btn', 'aria-label': 'Climb back up', onclick: () => { sfx.play('button'); onBack(); } }, icon('back', 26)),
      createSign().el, h('div', { class: 'coins' }, coinIco(), coins)),
    h('div', { class: 'cellar-head' }, h('h2', {}, 'The Crumb Cellar'), h('div', { class: 'club-hint' }, 'A secret secret. Shh.')),
    h('div', { class: 'cas-mid' }, ids.length ? h('div', { class: 'club-grid' }, ...ids.map(tile)) : empty));
  root.append(el);
  return {
    el,
    show(v) { el.style.display = v ? '' : 'none'; if (v) coins.textContent = fmt(getSave().coins); },
  };
}
