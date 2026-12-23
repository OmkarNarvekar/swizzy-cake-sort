// Lucky Claw: it swings over the pit, and one tap sends it down for the toy it points at.
import { h } from '../dom.js';
import { sfx } from '../../core/audio.js';
import { btn } from '../casino/kit.js';
import { CELLAR } from '../../content/cellar.js';
import { grab, refillToy, stockClaw, swanVisits } from '../../game/cellar/rules.js';
import { createClawMachine } from './clawmachine.js';
import { createGame, label, xText } from './kit.js';

export function createClaw(ctx) {
  const { toys, swan } = CELLAR.claw;
  const t = createGame(ctx, { id: 'claw', title: 'Lucky Claw', help: [
    'The claw swings over the toys, and the light shows which one it will go for. One tap sends it down. Take as long as you like.',
    'Better toys are slipperier: ' + toys.map((c) => `${c.name} ${xText(c.x)} (${Math.round(c.hold * 100)} in 100)`).join(', ') + '.',
    `Now and then a golden swan drops in. She pays ${xText(swan.x)}, the claw keeps hold of her 1 time in 4, and if she slips she flies away.`,
  ] });
  const machine = createClawMachine({ reduceMotion: () => ctx.save().settings.reduceMotion, onTap: () => drop() });
  t.mid.append(h('div', { class: 'ce-stage cl-stage' }, machine.el));
  const go = btn('', () => drop(), 'cas-main');
  t.actions(go);
  let busy = false;

  function maybeSwan() {
    if (machine.has('swan') || !swanVisits(ctx.rng)) return;
    machine.add(swan); sfx.play('honk'); t.say('A golden swan just dropped in!');
  }
  async function drop() {
    const toy = machine.aimed();
    if (busy || !toy) return;
    const bet = ctx.bet(t); if (!bet) return;
    busy = true; update();
    const held = grab(toy.kind, ctx.rng), r = ctx.pay(t, bet, held ? toy.kind.x : 0);   // booked now, shown when the claw is done
    t.say(toy.id === 'swan' ? 'The golden swan!' : `Going for the ${toy.kind.name}…`);
    await machine.grab(toy, held, () => {
      r.reveal(held ? `A ${toy.kind.name}! ${ctx.outcome(r)}` : `${toy.id === 'swan' ? 'She slipped, and off she goes!' : 'It slipped!'} ${ctx.outcome(r)}`);
      if (held && toy.id !== 'swan') machine.add(refillToy(machine.toys, ctx.rng));
    });
    busy = false; update(); maybeSwan();
  }
  function update() { go.disabled = busy; go.replaceChildren(...label('Drop the claw', ctx.chip)); }
  machine.fill(stockClaw(ctx.rng));
  t.say('Wait for the one you want, then tap.');
  let greeted = false;
  return { ...t, refresh: () => { t.refresh(); update(); if (t.shown) { machine.start(() => t.shown); if (!greeted) { greeted = true; maybeSwan(); } } }, leave() {} };
}
