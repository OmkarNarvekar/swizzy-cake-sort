// Don't Wake Oreo: tiptoe over the tiles. One of them has his tail on it.
import { h } from '../dom.js';
import { icon } from '../icons.js';
import { sfx } from '../../core/audio.js';
import { wait } from '../../core/tween.js';
import { btn, cat } from '../casino/kit.js';
import { CELLAR } from '../../content/cellar.js';
import { hideTail, tilesX } from '../../game/cellar/rules.js';
import { createGame, label, xText } from './kit.js';

export function createTiptoe(ctx) {
  const N = CELLAR.tiles;
  const t = createGame(ctx, { id: 'tiptoe', title: 'Don’t Wake Oreo', help: [
    `Oreo is asleep, and his tail is under one of the ${N} tiles. Tap a tile to step on it.`,
    'Every quiet step raises the prize. Take it any time.',
    `Step on his tail and he wakes up: the bet is gone. All ${N - 1} quiet tiles pay ${xText(tilesX(N - 1))}.`,
  ] });
  const zzz = h('div', { class: 'tt-zzz' }, h('i', {}, 'z'), h('i', {}, 'z'), h('i', {}, 'Z'));
  const nap = h('div', { class: 'tt-nap' }, h('div', { class: 'tt-bed' }), cat('oreo'), h('div', { class: 'tt-lids' }, h('i'), h('i')), zzz);
  const tiles = Array.from({ length: N }, (_, i) => h('button', { class: 'tt-tile', 'aria-label': `Tile ${i + 1}`, onclick: () => step(i) }));
  t.mid.append(h('div', { class: 'ce-stage tt-stage' }, nap, h('div', { class: 'tt-grid' }, ...tiles)));
  const take = btn('', () => cash(), 'mint cas-main');
  t.actions(take);
  let bet = 0, safe = 0, tail = -1, busy = false;

  function fresh() { nap.className = 'tt-nap'; safe = 0; tail = hideTail(ctx.rng); tiles.forEach((el) => { el.className = 'tt-tile'; el.replaceChildren(); }); }
  const showTail = (cls) => { tiles[tail].classList.add('tail', cls); tiles[tail].replaceChildren(h('span', { class: 'tt-tail' })); };

  async function step(i) {
    if (busy || (bet && tiles[i].classList.contains('safe'))) return;
    if (!bet) { const b = ctx.bet(t); if (!b) return; bet = b; fresh(); }
    busy = true; update();
    tiles[i].classList.add('press'); sfx.play('pap', { p: 0.8 });
    await wait(0.22 + safe * 0.03);
    tiles[i].classList.remove('press');
    if (i === tail) {
      showTail('ouch'); nap.className = 'tt-nap awake'; sfx.play('longmeow', { p: 0.85 });
      const r = ctx.pay(t, bet, 0); bet = 0;
      await wait(0.45); busy = false;
      r.reveal(`MROW! ${ctx.outcome(r)}`); update(); return;
    }
    safe++;
    tiles[i].classList.add('safe'); tiles[i].replaceChildren(icon('paw', 22), h('b', {}, xText(tilesX(safe))));
    sfx.play('hop', { i: safe - 1 });
    busy = false;
    if (safe === N - 1) { cash(); return; }
    if (safe % 3 === 0) { nap.className = 'tt-nap'; void nap.offsetWidth; nap.classList.add('stir'); }
    t.say(safe === 1 ? 'Shh… he didn’t hear that.' : `Shh… next step is ${xText(tilesX(safe + 1))}.`); update();
  }
  function cash() {
    if (busy || !bet) return;
    const r = ctx.pay(t, bet, tilesX(safe));
    bet = 0; showTail('missed');
    r.reveal(`You snuck away! ${ctx.outcome(r)}`); update();
  }
  function update() {
    take.disabled = busy || !bet || !safe;
    take.replaceChildren(...(bet && safe ? label('Sneak away with', Math.round(bet * tilesX(safe))) : ['Tap a tile to bet', ...label('', bet || ctx.chip).slice(1)]));
  }
  t.say('Tiptoe over the tiles.');
  return { ...t, refresh: () => { t.refresh(); update(); }, waiting: () => !!bet, leave() {} };
}
