// Oreo or Pixie: which cat is under the cloche? Every right guess doubles the prize.
import { h } from '../dom.js';
import { sfx } from '../../core/audio.js';
import { wait } from '../../core/tween.js';
import { btn, cat } from '../casino/kit.js';
import { CELLAR } from '../../content/cellar.js';
import { guessX, hideCat } from '../../game/cellar/rules.js';
import { clocheEl } from './art.js';
import { createGame, label, xText } from './kit.js';

const NAME = { oreo: 'Oreo', pixie: 'Pixie' };

export function createGuess(ctx) {
  const max = CELLAR.guess.max;
  const t = createGame(ctx, { id: 'guess', title: 'Oreo or Pixie', help: [
    'Guess which cat is hiding under the cloche. It is always half and half.',
    'Every right guess doubles the prize. Take it any time, or guess again.',
    `A wrong guess loses the bet. ${max} right in a row pay out by themselves at ${xText(guessX(max))}.`,
  ] });
  const under = h('div', { class: 'gu-cat' }), dome = h('div', { class: 'gu-dome' }, under, clocheEl());
  const pips = h('div', { class: 'gu-pips' }, ...Array.from({ length: max }, () => h('i')));
  const pick = (who) => h('button', { class: 'gu-pick ' + who, onclick: () => guess(who) }, cat(who), NAME[who]);
  const picks = [pick('pixie'), pick('oreo')];
  t.mid.append(h('div', { class: 'ce-stage gu-stage' }, dome, pips), h('div', { class: 'gu-picks' }, ...picks));
  const take = btn('', () => cash(), 'mint cas-main');
  t.actions(take);
  let bet = 0, right = 0, busy = false;

  async function guess(who) {
    if (busy) return;
    if (!bet) { const b = ctx.bet(t); if (!b) return; bet = b; right = 0; [...pips.children].forEach((p) => { p.className = ''; }); }
    busy = true; update();
    const is = hideCat(ctx.rng);
    dome.className = 'gu-dome shake'; t.say(`${NAME[who]}, you say…`); sfx.play('scratch');
    await wait(0.65);
    under.replaceChildren(cat(is)); dome.className = 'gu-dome up'; sfx.play(is === 'oreo' ? 'mrrp' : 'meow', { p: is === 'oreo' ? 0.85 : 1.18 });
    await wait(0.4);
    const hit = is === who;
    pips.children[right].className = hit ? 'on ' + is : 'miss';
    if (!hit) {
      const r = ctx.pay(t, bet, 0); bet = 0;
      r.reveal(`It was ${NAME[is]}! ${ctx.outcome(r)}`);
      await wait(0.5); busy = false; update(); return;
    }
    right++; sfx.play('pop', { combo: right });
    if (right === max) { busy = false; cash(); return; }
    t.say(`${NAME[is]} it is! Guess again for ${xText(guessX(right + 1))}?`);
    await wait(0.35); dome.className = 'gu-dome'; sfx.play('land');
    busy = false; update();
  }
  function cash() {
    if (busy || !bet) return;
    const r = ctx.pay(t, bet, guessX(right));
    bet = 0; r.reveal(`${right} right! ${ctx.outcome(r)}`); update();
  }
  function update() {
    picks.forEach((p) => { p.disabled = busy; });
    take.disabled = busy || !bet;
    take.replaceChildren(...(bet ? label('Take it', bet * guessX(right)) : ['Tap a cat to bet', ...label('', ctx.chip).slice(1)]));
  }
  t.say('Who is under there?');
  return { ...t, refresh: () => { t.refresh(); update(); }, waiting: () => !!bet, leave() {} };
}
