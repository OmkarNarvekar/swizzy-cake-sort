// The secret trapdoor slot machine.
import { h, createSign, catFace, coinIco, withCoins } from './dom.js';
import { boosterIcon, icon } from './icons.js';
import { SLOT } from '../content/slot.js';
import { spin, spinsAvailable, useSpin } from '../game/slotlogic.js';
import { createRng } from '../core/rng.js';
import { tween, ease } from '../core/tween.js';
import { sfx } from '../core/audio.js';

const EMOJI = { cake: '🍰', coin: '🪙', hammer: '🔨', shuffle: '🔀', swap: '🔁', swan: '🦢' };
const SYM_H = 96;
const symEl = (s) => h('div', { class: 'sym' }, s === 'oreo' || s === 'pixie' ? h('img', { src: catFace(s), alt: s }) : (s in TOOLS ? boosterIcon(s, 44) : s === 'coin' ? coinIco() : icon(s, 44)));
const TOOLS = { hammer: 1, shuffle: 1, swap: 1 };

export function createSlot(root, { getSave, persist, onBack }) {
  const rng = createRng();
  const reels = [0, 1, 2].map(() => {
    const strip = h('div', { class: 'strip' }, symEl(SLOT.symbols[rng.int(8)]));
    return { el: h('div', { class: 'reel' }, strip), strip };
  });
  const info = h('div', { class: 'info' }, 'Line up 3 cats for the jackpot!');
  const dots = h('div', { class: 'spins' });
  const timer = h('div', { class: 'info', style: 'min-height:0;font-size:13px;opacity:.8' });
  const cats = h('div', { class: 'dance-cats' }, h('img', { src: catFace('pixie'), alt: 'Pixie' }), h('img', { src: catFace('oreo'), alt: 'Oreo' }));
  const coins = h('span');
  const lever = h('button', { class: 'btn lever', onclick: () => doSpin() }, 'SPIN!');
  const el = h('div', { class: 'screen slot' },
    h('button', { class: 'icon-btn corner left', onclick: () => { sfx.play('button'); onBack(); } }, icon('back', 26)),
    h('div', { class: 'corner right coins' }, coinIco(), coins),
    createSign().el, cats,
    h('div', { class: 'machine' }, h('div', { class: 'reels' }, ...reels.map((r) => r.el))),
    info, lever, dots, timer,
  );
  let spinning = false, iv = 0;

  function refresh() {
    const s = getSave();
    const a = spinsAvailable(s.slot, Date.now());
    dots.replaceChildren(...Array.from({ length: SLOT.spins }, (_, i) => h('i', { class: i < a.count ? 'on' : '' })));
    coins.textContent = s.coins;
    lever.disabled = spinning || a.count <= 0;
    if (a.refillAt && a.count < SLOT.spins) {
      const ms = Math.max(0, a.refillAt - Date.now());
      timer.textContent = `Spins refill in ${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;
    } else timer.textContent = 'Spins refill every 5 minutes';
  }

  async function doSpin() {
    const s = getSave();
    if (spinning) return;
    sfx.unlock();
    if (!useSpin(s.slot, Date.now())) { info.textContent = 'Out of spins! The cats are napping 😴'; return; }
    persist();
    spinning = true; refresh();
    cats.classList.remove('go');
    reels.forEach((r) => r.el.classList.remove('win'));
    info.textContent = '…';
    const res = spin(rng);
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
    // pay out
    const p = res.payout;
    if (p) {
      s.coins += res.prize.coins;
      for (const k in res.prize.boosters) s.boosters[k] += res.prize.boosters[k];
      const bits = [];
      if (res.prize.coins) bits.push(`+${res.prize.coins} 🪙`);
      for (const [k, v] of Object.entries(res.prize.boosters)) if (v) bits.push(`+${v} ${EMOJI[k]}`);
      info.replaceChildren(h('div', { class: 'prize' }, p.label), ...withCoins(bits.join('  ')));
      const catIdx = res.reels.map((r, i) => (r === 'oreo' || r === 'pixie' || p.tier >= 2 ? i : -1)).filter((i) => i >= 0);
      catIdx.forEach((i) => reels[i].el.classList.add('win'));
      if (p.tier >= 3) {
        s.book.slot = (s.book.slot || 0) + 1;
        cats.classList.add('go');
        sfx.play('win', { big: true }); sfx.play('purr');
        rain(40);
      } else if (p.tier === 2) { sfx.play('win'); rain(16); }
      else sfx.play('coin');
    } else {
      info.textContent = ['So close!', 'The cats blinked.', 'Again!', 'Nope! Oreo sat on the lever.'][rng.int(4)];
    }
    persist();
    spinning = false; refresh();
  }

  function rain(n) {
    for (let i = 0; i < n; i++) {
      const c = h('div', { class: 'coinrain', style: `left:${Math.random() * 100}vw;animation-delay:${Math.random() * 0.8}s` }, Math.random() < 0.2 ? '🐾' : coinIco());
      el.append(c);
      setTimeout(() => c.remove(), 2600);
    }
  }

  root.append(el);
  return {
    el,
    show(v) {
      el.style.display = v ? '' : 'none';
      clearInterval(iv);
      if (v) { refresh(); iv = setInterval(refresh, 1000); }
    },
  };
}
