// Lucky Claw: it swings over the pit, and one tap drops it on the nearest toy.
import { h } from '../dom.js';
import { sfx } from '../../core/audio.js';
import { ease, tween, wait } from '../../core/tween.js';
import { btn } from '../casino/kit.js';
import { CELLAR } from '../../content/cellar.js';
import { grab, stockClaw } from '../../game/cellar/rules.js';
import { clawEl, toyEl } from './art.js';
import { createGame, label, xText } from './kit.js';

const N = CELLAR.claw.spots, spotX = (i) => ((i + 0.5) * 100) / N;
const UP = 0, DOWN = 1;

export function createClaw(ctx) {
  const t = createGame(ctx, { id: 'claw', title: 'Lucky Claw', help: [
    'The claw swings over the toys. One tap drops it on the nearest one. Take as long as you like.',
    'Better toys are slipperier: ' + CELLAR.claw.toys.map((c) => `${c.name} ${xText(c.x)} (${Math.round(c.hold * 100)} in 100)`).join(', ') + '.',
    `Now and then a golden swan turns up. It pays ${xText(CELLAR.claw.swan.x)}, and the claw keeps hold of it 1 time in 4.`,
  ] });
  const cable = h('div', { class: 'cl-cable' }), claw = clawEl(), rig = h('div', { class: 'cl-rig' }, cable, claw);
  const pitEl = h('div', { class: 'cl-pit' }), stage = h('div', { class: 'ce-stage cl-stage' }, h('div', { class: 'cl-rail' }), rig, pitEl);
  t.mid.append(stage);
  const go = btn('', () => drop(), 'cas-main');
  t.actions(go);
  let pit = [], toys = [], busy = false, x = 50, phase = 0, swinging = false;

  const setX = (v) => { x = v; rig.style.left = v + '%'; };
  const reach = () => Math.max(40, stage.clientHeight - 178);
  const setY = (k) => rig.style.setProperty('--y', `${k * reach()}px`);
  function stock() {
    pit = stockClaw(ctx.rng);
    toys = pit.map((p, i) => h('div', { class: 'cl-toy', style: `left:${spotX(i)}%;--d:${i * 0.05}s` }, toyEl(p.id), h('b', {}, xText(p.x))));
    pitEl.replaceChildren(...toys);
  }
  /** Swings for as long as the table is on screen and nothing is happening. */
  async function swing() {
    if (swinging) return;
    swinging = true;
    while (t.shown && !busy) {
      const p0 = phase;
      await tween({ dur: 0.5, ease: ease.linear, onUpdate: (k) => { if (busy) return; phase = p0 + k * 0.5; setX(50 + Math.sin(phase * 1.7) * 40); } });
    }
    swinging = false;
    if (t.shown && !busy) swing();
  }
  async function drop() {
    if (busy) return;
    const bet = ctx.bet(t); if (!bet) return;
    busy = true; update();
    const i = Math.min(N - 1, Math.max(0, Math.floor((x / 100) * N))), toy = pit[i], el = toys[i];
    const held = grab(toy, ctx.rng), r = ctx.pay(t, bet, held ? toy.x : 0);
    t.say(toy.id === 'swan' ? 'The golden swan!' : `Going for the ${toy.name}…`);
    const from = x;
    await tween({ dur: 0.25, onUpdate: (k) => setX(from + (spotX(i) - from) * k) });
    phase = Math.asin(Math.max(-1, Math.min(1, (x - 50) / 40))) / 1.7;   // pick the swing up from here afterwards
    sfx.play('whoosh');
    await tween({ dur: 0.7, ease: ease.inOutSine, onUpdate: (k) => setY(UP + DOWN * k) });
    rig.classList.add('shut'); sfx.play('land'); await wait(0.3);
    // lift it; a loose grip lets go close to the top
    const slip = held ? 2 : 0.45 + Math.random() * 0.4, h0 = reach();
    let gone = false;
    await tween({ dur: 1.2, ease: ease.inOutSine, onUpdate: (k) => {
      setY(DOWN - k);
      if (!gone && k >= slip) {
        gone = true; rig.classList.remove('shut'); sfx.play('squeak');
        tween({ dur: 0.45, ease: ease.outBounce, onUpdate: (f) => { el.style.setProperty('--lift', `${-slip * h0 * (1 - f)}px`); } });
      }
      if (!gone) { el.style.setProperty('--lift', `${-k * h0}px`); el.style.setProperty('--tilt', `${Math.sin(k * 26) * 5}deg`); }
    } });
    if (held) {
      el.classList.add('won'); sfx.play('tada');
      r.reveal(`A ${toy.name}! ${ctx.outcome(r)}`);
    } else {
      await wait(0.25);
      r.reveal(`It slipped! ${ctx.outcome(r)}`);
    }
    await wait(held ? 0.9 : 0.5);
    rig.classList.remove('shut'); stock();
    busy = false; update(); swing();
  }
  function update() { go.disabled = busy; go.replaceChildren(...label('Drop the claw', ctx.chip)); }
  stock(); setX(50);
  t.say('Wait for the one you want, then tap.');
  return { ...t, refresh: () => { t.refresh(); update(); if (t.shown) swing(); }, leave() {} };
}
