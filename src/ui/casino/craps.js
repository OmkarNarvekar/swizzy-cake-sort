// Kitty craps: the cats take turns throwing the dice.
import { h } from '../dom.js';
import { sfx } from '../../core/audio.js';
import { tween, ease } from '../../core/tween.js';
import { POINTS, canBet, canTake, resolveRoll } from '../../game/casino/craps.js';
import { CASINO } from '../../content/casino.js';
import { btn, cat, createBets, createTable, fmt } from './kit.js';

const PIP = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
const setDie = (el, n) => el.replaceChildren(...PIP[n].map((p) => h('i', { style: `grid-area:${Math.ceil(p / 3)}/${((p - 1) % 3) + 1}` })));
export const dieEl = (n) => { const d = h('div', { class: 'die' }); setDie(d, n); return d; };
const NAMES = { pass: 'Pass', dont: 'Don\'t pass', odds: 'Odds', field: 'Field', any7: 'Any 7', craps: 'Any craps' };
const nameOf = (id) => NAMES[id] || (id.startsWith('hard') ? 'Hard ' : 'Place ') + id.replace(/\D/g, '');

export function createCraps(ctx) {
  const t = createTable(ctx, { id: 'craps', title: 'Kitty Craps', help: [
    'New to craps? Put a chip on Pass and roll. That one bet is the whole game.',
    'First throw: 7 or 11 wins Pass, and 2, 3 or 12 loses it. Any other number becomes the point.',
    'Then the cat keeps throwing. The point again wins Pass, a 7 loses it. Don\'t pass is the opposite (12 on the first throw is a tie).',
    'Odds: once there is a point, back your Pass bet here. It pays 2 to 1 on 4 and 10, 3 to 2 on 5 and 9, and 6 to 5 on 6 and 8.',
    'The numbers up top pay every time that number comes up before a 7, and stay on the table. They nap until there is a point.',
    'Hard numbers win when the throw is a double (hard 8 is 4 + 4) and lose to a 7 or the same total any other way. They nap too.',
    'Field, Any 7 and Any craps are settled by the very next throw. Field covers 2, 3, 4, 9, 10, 11 and 12.',
  ] });
  let point = 0, shooter = 'pixie', throws = [];
  const state = () => ({ point, bets: book.bets });
  const book = createBets(ctx, t, {
    allowed: (id, bets) => canBet(id, { point, bets }), canTake: (id) => canTake(id, { point }), onChange: () => {
      if (point && book.bets.odds && !book.bets.pass) { ctx.unstake(book.bets.odds); delete book.bets.odds; }
      update();
    },
  });
  const dice = [dieEl(4), dieEl(3)];
  const face = h('div', { class: 'cr-cat' }, cat('pixie'));
  const puck = h('div', { class: 'puck' }, 'OFF');
  const hist = h('div', { class: 'cr-hist', 'aria-label': 'Recent throws' });
  const nums = {};
  const small = (x) => h('small', {}, x);
  t.mid.append(
    h('div', { class: 'felt cr' }, face, h('div', { class: 'cr-dice' }, ...dice), h('div', { class: 'cr-pt' }, small('point'), puck)), hist,
    h('div', { class: 'spots g6' }, ...POINTS.map((n) => (nums[n] = book.spot('place' + n, [h('b', {}, String(n)), small({ 4: '9:5', 10: '9:5', 5: '7:5', 9: '7:5', 6: '7:6', 8: '7:6' }[n])], 'num')))),
    h('div', { class: 'spots g2' },
      book.spot('pass', ['Pass', small('1 to 1 · start here')], 'big pixie'),
      book.spot('dont', ['Don\'t pass', small('1 to 1')], 'big oreo')),
    h('div', { class: 'spots g4' },
      book.spot('odds', ['Odds', small('true odds')]), book.spot('field', ['Field', small('2 & 12 extra')]),
      book.spot('any7', ['Any 7', small('4 to 1')]), book.spot('craps', ['Any craps', small('7 to 1')])),
    h('div', { class: 'spots g4' }, ...[4, 6, 8, 10].map((n) => book.spot('hard' + n, ['Hard ' + n, small(CASINO.craps.hard[n] + ' to 1')]))));

  const main = btn('ROLL', roll, 'cas-main'), clear = btn('Clear', () => book.clear(), 'light small');
  t.actions(clear, main);
  function update() {
    const again = !book.total() && book.lastTotal() > 0 && book.lastTotal() <= ctx.save().coins;
    main.replaceChildren('ROLL', ...(again ? [h('small', {}, `same bet · ${fmt(book.lastTotal())}`)] : book.total() ? [h('small', {}, `on the table ${fmt(book.total())}`)] : []));
    main.disabled = book.locked;
    clear.disabled = book.locked || !Object.keys(book.bets).some((id) => canTake(id, state()));
    puck.textContent = point || 'OFF'; puck.classList.toggle('on', !!point);
    for (const n of POINTS) nums[n].classList.toggle('point', n === point);
    t.el.classList.toggle('comeout', !point);
  }
  t.say('Put a chip on Pass, then roll. 7 or 11 wins!');
  update();

  async function roll() {
    if (book.locked) return;
    if (!book.total() && !book.rebet()) { t.say(point ? 'Put a chip on a number or the Field first.' : 'Put a chip on Pass (or anywhere) first.'); sfx.play('clear'); return; }
    book.clearMarks();
    if (!point) book.last = { ...book.bets };
    book.locked = true; update();
    const d = [1 + ctx.rng.int(6), 1 + ctx.rng.int(6)];
    const before = point, res = resolveRoll(state(), ...d);
    const r = ctx.settle(res.staked, res.returned);
    // money already moved; the table catches up once the dice land
    t.say(`${shooter === 'oreo' ? 'Oreo' : 'Pixie'} shakes the dice…`);
    face.classList.add('shake'); sfx.play('chatter');
    await throwDice(d);
    face.classList.remove('shake');
    point = res.point; book.bets = res.bets;
    for (const x of res.results) book.mark(x.id, x.kind);
    throws.push(res); if (throws.length > 12) throws.shift();
    hist.replaceChildren(...throws.map((x) => h('i', { class: x.event }, String(x.total))));
    const best = res.results.filter((x) => x.kind === 'win').map((x) => nameOf(x.id));
    const call = { natural: `${res.total}, a natural!`, craps: `${res.total}, craps.`, point: `The point is ${res.total}. Now hit ${res.total} before a 7.`, made: `${res.total}! Point made!`, sevenout: 'Seven out.', roll: `${res.hard && CASINO.craps.hard[res.total] ? 'Hard ' : ''}${res.total}.` }[res.event];
    const paid = res.results.length ? ' ' + (best.length ? best.slice(0, 3).join(', ') + (best.length === 1 ? ' pays. ' : ' pay. ') : '') + ctx.outcome(r) : res.event === 'roll' && before ? ` Still chasing ${before}.` : '';
    t.say(call + paid, r.net > 0 ? 'win' : '');
    if (res.event === 'sevenout') { shooter = shooter === 'pixie' ? 'oreo' : 'pixie'; face.replaceChildren(cat(shooter)); }
    if (res.event === 'point') sfx.play('ding');
    book.locked = false; book.refresh(); ctx.celebrate(t, r); update();
  }

  async function throwDice(d) {
    let last = -1;
    await Promise.all(dice.map((el, i) => tween({ dur: 1 + i * 0.15, ease: ease.outCubic, onUpdate: (k, raw) => {
      const hop = Math.abs(Math.sin(raw * Math.PI * 3)) * (1 - raw) * 46;
      el.style.transform = `translate(${(1 - k) * -120}px, ${-hop}px) rotate(${(1 - k) * (i ? -620 : 540)}deg)`;
      const step = Math.floor(raw * 12);
      if (i === 0 && step !== last) { last = step; if (step % 4 === 0) sfx.play('knock'); }
      if (raw < 0.8) { if (el.dataset.k !== String(step)) { el.dataset.k = step; setDie(el, 1 + Math.floor(Math.random() * 6)); } } else if (el.dataset.k !== 'end') { el.dataset.k = 'end'; setDie(el, d[i]); }
    } })));
    sfx.play('land');
  }
  // Mid-point bets wait on the table for her to come back.
  return { ...t, waiting: () => book.total() > 0, refresh: () => { book.refresh(); update(); }, leave: () => { if (!point) book.clear(); } };
}
