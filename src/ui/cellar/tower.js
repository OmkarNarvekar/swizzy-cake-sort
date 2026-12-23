// Cake Tower: one tap, one more layer. Take the prize any time, or lose it when the tower topples.
import { h } from '../dom.js';
import { sfx } from '../../core/audio.js';
import { wait } from '../../core/tween.js';
import { btn, cat } from '../casino/kit.js';
import { addLayer, towerTop, towerX } from '../../game/cellar/rules.js';
import { createGame, label, xText } from './kit.js';

const FROST = ['#ff8fb1', '#ffe066', '#8fe3c0', '#8fd3ff', '#d3b6ff', '#ffb877'];

export function createTower(ctx) {
  const t = createGame(ctx, { id: 'tower', title: 'Cake Tower', help: [
    'Each tap stacks another layer and raises the prize. Take it whenever you like.',
    'If the tower topples, the bet is gone. The first layer never falls.',
    'Every layer is a little shakier than the last: the second holds 85 times in 100, the twelfth 60 in 100.',
    `Twelve layers finish the cake and pay ${xText(towerX(towerTop))}.`,
  ] });
  const stack = h('div', { class: 'tw-stack' }), stage = h('div', { class: 'ce-stage tw-stage' }, stack, h('div', { class: 'tw-plate' }));
  t.mid.append(stage);
  const take = btn('', () => cash(), 'mint cas-main'), add = btn('', () => stackOne(), 'cas-main');
  t.actions(take, add);
  let bet = 0, layers = 0, busy = false, fallen = true;

  const layer = (i) => h('div', { class: 'tw-layer', style: `--f:${FROST[i % FROST.length]};--w:${78 - i * 3.6}%` }, h('b', {}, xText(towerX(i + 1))));
  const paintCat = () => { stack.querySelector('.cas-cat')?.remove(); stack.append(cat('pixie')); };
  function clear() { stack.replaceChildren(); stack.className = 'tw-stack'; stack.style.removeProperty('--sway'); fallen = false; }

  async function stackOne() {
    if (busy) return;
    if (!bet) { const b = ctx.bet(t); if (!b) return; bet = b; layers = 0; clear(); }
    busy = true; update();
    const holds = addLayer(layers, ctx.rng);
    stack.querySelector('.cas-cat')?.remove();
    stack.append(layer(layers)); paintCat();
    sfx.play('swoosh');
    await wait(0.26); sfx.play('land');
    if (holds) {
      layers++;
      sfx.play('pop', { combo: layers });
      stack.style.setProperty('--sway', `${layers * 0.32}deg`);
      busy = false;
      if (layers === towerTop) { t.say('The whole cake!'); await cash(); return; }
      t.say(layers === 1 ? 'Safe so far. One more layer?' : `${layers} layers. One more is ${xText(towerX(layers + 1))}.`);
      update();
      return;
    }
    // it wobbles first, then goes
    stack.classList.add('wobble'); sfx.play('creak');
    await wait(0.6);
    stack.classList.replace('wobble', 'fall'); sfx.play('smash'); fallen = true;
    [...stack.children].forEach((l) => { l.style.setProperty('--dx', `${(Math.random() - 0.5) * 320}px`); l.style.setProperty('--dr', `${(Math.random() - 0.5) * 300}deg`); });
    const r = ctx.pay(t, bet, 0);
    await wait(0.5); sfx.play('mew', { p: 1.15 });
    bet = 0; busy = false;
    r.reveal(`Splat! ${ctx.outcome(r)}`); update();
  }
  async function cash() {
    if (busy || !bet) return;
    const r = ctx.pay(t, bet, towerX(layers));
    bet = 0; stack.classList.add('done');
    r.reveal(layers === 1 ? 'You kept your bet.' : `${layers} layers! ${ctx.outcome(r)}`); update();
  }
  function update() {
    take.disabled = busy || !bet || !layers; add.disabled = busy;
    take.replaceChildren(...label('Take it', bet && layers ? Math.round(bet * towerX(layers)) : null).filter(Boolean));
    add.replaceChildren(...(bet ? [`Add a layer`, h('small', {}, `for ${xText(towerX(Math.min(layers + 1, towerTop)))}`)] : label('Start a tower', ctx.chip)));
  }
  t.say('Pick a chip and start stacking.');
  return { ...t, refresh: () => { t.refresh(); if (fallen && !bet && !stack.children.length) paintCat(); update(); }, waiting: () => !!bet, leave() {} };
}
