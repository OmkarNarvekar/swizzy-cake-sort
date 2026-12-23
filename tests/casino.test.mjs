import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../src/core/rng.js';
import { defaultSave } from '../src/core/storage.js';
import { CASINO } from '../src/content/casino.js';
import { stake, unstake, settle, refundOpen, spinWheel, wheelReady } from '../src/game/casino/wallet.js';
import { bankerDraws, dealBaccarat, payBaccarat, total } from '../src/game/casino/baccarat.js';
import { act, actions, dealBlackjack, handTotal } from '../src/game/casino/blackjack.js';
import { canBet, canTake, resolveRoll } from '../src/game/casino/craps.js';
import { WHEEL, colorOf, payRoulette } from '../src/game/casino/roulette.js';
import { dealPoker, drawPoker, rankHand } from '../src/game/casino/poker.js';
import { payDerby, progress, runDerby, weights } from '../src/game/casino/derby.js';

const near = (a, b, eps, msg) => assert.ok(Math.abs(a - b) < eps, `${msg}: ${a} should be near ${b}`);
const C = (str) => str.split(' ').map((x) => ({ r: { A: 1, T: 10, J: 11, Q: 12, K: 13 }[x[0]] || +x[0], s: 'shdc'.indexOf(x[1]) }));
const stacked = (str) => { const q = C(str); return { draw: () => { assert.ok(q.length, 'shoe ran dry'); return q.shift(); } }; };

test('wallet: stakes are held, refunded on reload, and wins spell SWIZZY', () => {
  const s = defaultSave(); s.coins = 1000;
  assert.equal(stake(s, 2000), false);
  assert.ok(stake(s, 300)); assert.ok(stake(s, 200)); unstake(s, 200);
  assert.deepEqual([s.coins, s.casino.open], [700, 300]);
  assert.equal(refundOpen(s), 300);
  assert.deepEqual([s.coins, s.casino.open], [1000, 0]);
  assert.equal(spinWheel(s, createRng(1)), null);
  stake(s, 100); assert.equal(settle(s, 100, 100).letter, -1, 'a push lights nothing');
  for (let i = 0; i < 6; i++) { stake(s, 100); assert.equal(settle(s, 100, 200).letter, i); }
  assert.equal(s.coins, 1600);
  assert.ok(wheelReady(s));
  stake(s, 100); assert.equal(settle(s, 100, 200).letter, -1);
  assert.ok(spinWheel(s, createRng(1)));
  assert.equal(s.casino.letters, 0);
});

test('wallet: going broke earns a tip, but not while coins are still on a table', () => {
  const s = defaultSave(); s.coins = 200;
  stake(s, 100); stake(s, 100);
  assert.equal(settle(s, 100, 0).tip, 0);
  assert.equal(settle(s, 100, 0).tip, CASINO.tip.coins);
  assert.equal(s.coins, CASINO.tip.coins);
});

test('baccarat: third-card rules, pushes and real odds', () => {
  assert.equal(bankerDraws(5, null), true); assert.equal(bankerDraws(6, null), false);
  assert.equal(bankerDraws(3, 8), false); assert.equal(bankerDraws(3, 9), true);
  assert.equal(bankerDraws(6, 6), true); assert.equal(bankerDraws(6, 5), false); assert.equal(bankerDraws(7, 6), false);
  assert.equal(total(C('7h 8d')), 5);
  const nat = dealBaccarat(null, stacked('9h 2s Kd 3s'));
  assert.ok(nat.natural && nat.pixie.length === 2 && nat.oreo.length === 2 && nat.winner === 'pixie');
  const tie = { winner: 'tie', pixiePair: false, oreoPair: true };
  assert.deepEqual(payBaccarat({ pixie: 10, oreo: 20, tie: 5, pixiePair: 5, oreoPair: 5 }, tie), { pixie: 10, oreo: 20, tie: 45, pixiePair: 0, oreoPair: 60 });
  const rng = createRng(7), n = 60000, w = { pixie: 0, oreo: 0, tie: 0 };
  for (let i = 0; i < n; i++) w[dealBaccarat(rng).winner]++;
  near(w.pixie / n, 0.4462, 0.01, 'pixie'); near(w.oreo / n, 0.4586, 0.01, 'oreo'); near(w.tie / n, 0.0952, 0.006, 'tie');
});

test('blackjack: totals, naturals, double, split, five-card kitty', () => {
  assert.deepEqual(handTotal(C('As 6h')), { total: 17, soft: true });
  assert.deepEqual(handTotal(C('As 6h Kd')), { total: 17, soft: false });
  assert.equal(handTotal(C('As Ah 9d')).total, 21);
  // deal order: you, Oreo, you, Oreo
  let st = dealBlackjack(null, 10, stacked('As 5h Kd 6h'));
  assert.equal(st.hands[0].result, 'blackjack'); assert.equal(st.hands[0].returned, 25); assert.equal(st.dealer.length, 2);
  st = dealBlackjack(null, 10, stacked('As Ah Kd Kh')); assert.equal(st.hands[0].returned, 10);
  st = dealBlackjack(null, 10, stacked('9s Ah 9d Kh')); assert.ok(st.over); assert.equal(st.hands[0].returned, 0);
  st = dealBlackjack(null, 10, stacked('6s 6h 5d Kh Ts Kc'));
  assert.ok(act(st, 'double')); assert.equal(st.hands[0].bet, 20); assert.equal(st.hands[0].returned, 40);
  st = dealBlackjack(null, 10, stacked('8s Th 8d 7h 3s Ks Ts'));
  assert.ok(actions(st).split); assert.ok(act(st, 'split'));
  assert.equal(actions(st).split, false, 'one split only');
  act(st, 'hit'); assert.equal(st.active, 1); act(st, 'stand');
  assert.deepEqual(st.hands.map((h) => h.result), ['win', 'win']);
  st = dealBlackjack(null, 10, stacked('2s Th 2d Th 3s 2h 4d'));
  act(st, 'hit'); act(st, 'hit'); act(st, 'hit');
  assert.equal(st.hands[0].result, 'charlie'); assert.equal(st.hands[0].returned, 20); assert.equal(st.dealer.length, 2);
  st = dealBlackjack(null, 10, stacked('Ts 9h 6d 9d Ks'));
  act(st, 'hit'); assert.equal(st.hands[0].result, 'bust'); assert.equal(st.hands[0].returned, 0); assert.equal(act(st, 'hit'), false);
});

test('craps: come-out, point, seven-out and side bets', () => {
  const roll = (point, bets, a, b) => resolveRoll({ point, bets }, a, b);
  assert.equal(roll(0, { pass: 10 }, 3, 4).returned, 20);
  assert.equal(roll(0, { pass: 10 }, 1, 1).returned, 0);
  assert.equal(roll(0, { dont: 10 }, 6, 6).returned, 10, '12 is a push for don\'t pass');
  let r = roll(0, { pass: 10, place6: 60 }, 2, 2);
  assert.deepEqual([r.event, r.point, r.staked], ['point', 4, 0]);
  r = roll(4, { pass: 10, odds: 10, place6: 60 }, 3, 1);
  assert.deepEqual([r.event, r.point, r.returned, r.staked], ['made', 0, 50, 20]);
  assert.deepEqual(r.bets, { place6: 60 }, 'place bets stay up');
  r = roll(0, { place6: 60, hard8: 5 }, 3, 4); assert.equal(r.staked, 0, 'place and hard bets nap on the come-out');
  r = roll(4, { place6: 60 }, 5, 1); assert.deepEqual([r.returned, r.staked], [70, 0]);
  r = roll(4, { hard6: 10 }, 5, 1); assert.deepEqual([r.returned, r.staked], [0, 10]);
  r = roll(4, { hard6: 10 }, 3, 3); assert.deepEqual([r.returned, r.staked], [90, 0]);
  r = roll(4, { pass: 10, odds: 20, place6: 60, dont: 10, any7: 10 }, 3, 4);
  assert.deepEqual([r.event, r.point, r.bets, r.returned, r.staked], ['sevenout', 0, {}, 70, 110]);
  assert.equal(roll(0, { field: 10 }, 6, 6).returned, 40);
  assert.equal(canBet('pass', { point: 6, bets: {} }), false);
  assert.equal(canBet('odds', { point: 6, bets: {} }), false);
  assert.equal(canTake('pass', { point: 6 }), false); assert.equal(canTake('odds', { point: 6 }), true);
  const rng = createRng(3); let won = 0; const n = 60000;
  for (let i = 0; i < n; i++) { let st = { point: 0, bets: { pass: 1 } }, got = 0; while (st.bets.pass) { const x = resolveRoll(st, 1 + rng.int(6), 1 + rng.int(6)); got += x.returned; st = x; } if (got) won++; }
  near(won / n, 244 / 495, 0.01, 'pass line');
});

test('roulette: a fair wheel with the right colours and payouts', () => {
  assert.equal(new Set(WHEEL).size, 37);
  for (let i = 1; i < 37; i++) assert.notEqual(colorOf(WHEEL[i]), colorOf(WHEEL[(i + 1) % 37]), 'colours alternate');
  const back = (id) => { let s = 0; for (let n = 0; n < 37; n++) s += payRoulette({ [id]: 1 }, n)[id]; return s; };
  for (const id of ['n0', 'n17', 'pink', 'blue', 'even', 'odd', 'low', 'high', 'd1', 'd2', 'd3']) assert.equal(back(id), 36, id);
});

test('video poker: every hand is recognised', () => {
  const id = (s) => rankHand(C(s))?.id ?? null;
  assert.equal(id('Ts Js Qs Ks As'), 'royal'); assert.equal(id('As 2s 3s 4s 5s'), 'sflush');
  assert.equal(id('9s 9h 9d 9c 5s'), 'four'); assert.equal(id('9s 9h 9d 5c 5s'), 'full');
  assert.equal(id('2s 9s 4s Js 5s'), 'flush'); assert.equal(id('Ts Jh Qs Ks As'), 'straight');
  assert.equal(id('Js Qh Ks As 2s'), null, 'no wrap-around straights');
  assert.equal(id('9s 9h 9d 4c 5s'), 'three'); assert.equal(id('9s 9h 4d 4c 5s'), 'twopair');
  assert.equal(id('Js Jh 4d 3c 5s'), 'jacks'); assert.equal(id('As Ah 4d 3c 5s'), 'jacks'); assert.equal(id('Ts Th 4d 3c 5s'), null);
  const st = dealPoker(null, 10, stacked('Js Jh 4d 3c 5s Jd 9c 2s'));
  drawPoker(st, [true, true, false, false, false]);
  assert.equal(st.rank.id, 'three'); assert.equal(st.returned, 30);
});

test('swan derby: the drawn winner crosses first, and no pair is a bad bet', () => {
  const rng = createRng(5);
  for (let i = 0; i < 300; i++) {
    const r = runDerby(rng);
    assert.equal(r.order[0], r.winner);
    const t = r.lanes[r.winner].time;
    r.lanes.forEach((l, k) => { if (k !== r.winner) assert.ok(progress(l, t) < 1, 'beaten at the line'); });
    assert.ok(Math.abs(progress(r.lanes[r.winner], t) - 1) < 1e-9);
  }
  const sum = weights.reduce((a, b) => a + b, 0);
  CASINO.derby.forEach((s, i) => near((weights[i] / sum) * payDerby({ [s.id]: 1 }, i)[s.id], 1, 0.03, s.name));
});
