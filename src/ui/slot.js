// The club's slot machine: free spins, as many as she likes.
import { h, createSign, catFace, coinIco, withCoins } from './dom.js';
import { boosterIcon, icon } from './icons.js';
import { SLOT } from '../content/slot.js';
import { dailySpin } from '../game/slotlogic.js';
import { WORD } from '../game/letters.js';
import { fmt, rain } from './casino/kit.js';
import { createRng, todayKey } from '../core/rng.js';
import { tween, ease } from '../core/tween.js';
import { sfx } from '../core/audio.js';

const EMOJI = { cake: '🍰', coin: '🪙', hammer: '🔨', shuffle: '🔀', swap: '🔁', swan: '🦢' };
const SYM_H = 96;
const symEl = (s) => h('div', { class: 'sym' }, s === 'oreo' || s === 'pixie' ? h('img', { src: catFace(s), alt: s }) : (s in TOOLS ? boosterIcon(s, 44) : s === 'coin' ? coinIco() : icon(s, 44)));
const TOOLS = { hammer: 1, shuffle: 1, swap: 1 };

export function createSlot(root, { getSave, persist, onBack, onWin, onRest }) {
  const rng = createRng();
  const reels = [0, 1, 2].map(() => {
    const strip = h('div', { class: 'strip' }, symEl(SLOT.symbols[rng.int(8)]));
    return { el: h('div', { class: 'reel' }, strip), strip };
  });
  const info = h('div', { class: 'info' }, 'Line up 3 cats for the jackpot!');
  const sign = createSign(new Array(WORD.length).fill(false));
  const cats = h('div', { class: 'dance-cats' }, h('img', { src: catFace('pixie'), alt: 'Pixie' }), h('img', { src: catFace('oreo'), alt: 'Oreo' }));
  const coins = h('span');
  const lever = h('button', { class: 'btn lever', onclick: () => doSpin() }, 'SPIN!');
  const el = h('div', { class: 'screen slot' },
    h('button', { class: 'icon-btn corner left', onclick: () => { sfx.play('button'); onBack(); } }, icon('back', 26)),
    h('div', { class: 'corner right coins' }, coinIco(), coins),
    sign.el, cats,
    h('div', { class: 'machine' }, h('div', { class: 'reels' }, ...reels.map((r) => r.el))),
    info, lever, h('div', { class: 'info slot-foot' }, 'Free spins, no limit. Every win lights a letter.'),
  );
  const shower = (n) => { if (!getSave().settings.reduceMotion) rain(el, n); };
  let spinning = false;

  function refresh() {
    const s = getSave();
    coins.textContent = fmt(s.coins);
    lever.disabled = spinning;
    sign.set(WORD.split('').map((_, i) => i < s.casino.letters));
  }

  async function doSpin() {
    const s = getSave();
    if (spinning) return;
    sfx.unlock();
    spinning = true; refresh();
    cats.classList.remove('go');
    reels.forEach((r) => r.el.classList.remove('win'));
    info.textContent = '…';
    const res = dailySpin(rng, s.casino.daily, todayKey());
    // Pay before the reels turn, so closing the app mid-spin never loses a jackpot. The screen catches up below.
    s.coins += res.prize.coins;
    for (const k in res.prize.boosters) s.boosters[k] += res.prize.boosters[k];
    if (res.payout?.tier >= 3) s.book.slot = (s.book.slot || 0) + 1;
    persist();
    sfx.play('creak');
    await Promise.all(reels.map((r, i) => {
      const n = 18 + i * 6;
      const syms = Array.from({ length: n }, () => SLOT.symbols[rng.int(SLOT.symbols.length)]);
      syms[0] = r.strip.lastChild?.dataset?.s || syms[0];
      syms.push(res.reels[i]);
      r.strip.replaceChildren(...syms.map((sy) => { const e = symEl(sy); e.dataset.s = sy; return e; }));
      const dist = (syms.length - 1) * SYM_H;
      let lastTick = 0;
      return tween({ dur: 1.1 + i * 0.4, ease: ease.outCubic, onUpdate: (k) => {
        const y = -dist * k;
        r.strip.style.transform = `translateY(${y}px)`;
        const idx = Math.floor(-y / SYM_H);
        if (idx !== lastTick) { lastTick = idx; sfx.play('tick'); }
      } }).then(() => { sfx.play('land'); });
    }));
    const p = res.payout;
    if (p) {
      const bits = [];
      if (res.prize.coins) bits.push(`+${res.prize.coins} 🪙`);
      for (const [k, v] of Object.entries(res.prize.boosters)) if (v) bits.push(`+${v} ${EMOJI[k]}`);
      info.replaceChildren(h('div', { class: 'prize' }, p.label), ...withCoins(bits.join('  ')));
      const catIdx = res.reels.map((r, i) => (r === 'oreo' || r === 'pixie' || p.tier >= 2 ? i : -1)).filter((i) => i >= 0);
      catIdx.forEach((i) => reels[i].el.classList.add('win'));
      if (p.tier >= 3) {
        cats.classList.add('go');
        sfx.play('win', { big: true }); sfx.play('purr');
        shower(40);
      } else if (p.tier === 2) { sfx.play('win'); shower(16); }
      else sfx.play('coin');
    } else {
      info.textContent = ['So close!', 'The cats blinked.', 'Again!', 'Nope! Oreo sat on the lever.'][rng.int(4)];
    }
    persist();
    const lit = p ? onWin() : -1;
    spinning = false; refresh();
    if (lit >= 0) sign.set(WORD.split('').map((_, i) => i <= lit), lit);
    onRest();
  }

  root.append(el);
  return {
    el, refresh,
    show(v) {
      el.style.display = v ? '' : 'none';
      if (v) refresh();
    },
  };
}
