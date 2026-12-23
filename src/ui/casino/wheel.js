// The Cake Wheel: spell SWIZZY with six wins to spin it.
import { h, withCoins } from '../dom.js';
import { modal } from '../panels.js';
import { sfx } from '../../core/audio.js';
import { tween, ease } from '../../core/tween.js';
import { CASINO } from '../../content/casino.js';
import { spinWheel, wheelReady } from '../../game/casino/wallet.js';
import { drawWheel, rain, wheelTarget } from './kit.js';

let open = false;
export function openCakeWheel(ctx) {
  if (open || !wheelReady(ctx.save())) return;
  open = true;
  const cv = h('canvas', { width: '560', height: '560' });
  drawWheel(cv, CASINO.wheel, { font: 33, hub: 0.18 });
  const note = h('div', { class: 'note' }, 'Six wins lit the whole sign. This spin is on the cats!');
  let stage = 0;
  const go = h('button', { class: 'btn', onclick: async () => {
    if (stage === 2) { sfx.play('button'); open = false; close(); ctx.refresh(); return; }
    if (stage) return;
    stage = 1; go.disabled = true;
    const res = spinWheel(ctx.save(), ctx.rng);
    ctx.persist();
    if (!res) { open = false; close(); return; } // progress was reset underneath us
    const to = wheelTarget(0, res.index, CASINO.wheel.length, 5);
    let tick = 0;
    sfx.play('whee');
    await tween({ dur: 4.2, ease: ease.outCubic, onUpdate: (k) => { const a = to * k; cv.style.transform = `rotate(${a}deg)`; const s = Math.floor(a / 45); if (s !== tick) { tick = s; sfx.play('tick'); } } });
    const p = res.prize;
    note.replaceChildren(h('b', { class: 'cw-prize' }, ...withCoins(p.coins ? `+${p.coins.toLocaleString('en-US')} 🪙` : { hammer: '+25 of every kitchen tool!', swan: '+10 Swan boosters!', avalanche: '+5 Cat Avalanches!' }[Object.keys(p.boosters)[0]])));
    sfx.play('win', { big: true }); sfx.play('purr');
    if (!ctx.save().settings.reduceMotion) rain(ctx.root, 30);
    ctx.refresh();
    stage = 2; go.disabled = false; go.textContent = 'Yum, thank you!';
  } }, 'Spin the cake!');
  const close = modal(ctx.root, h('div', { class: 'panel cw' }, h('h2', {}, 'You spelled SWIZZY!'), h('div', { class: 'cw-wheel' }, cv, h('div', { class: 'cw-pin' })), note, h('div', { class: 'btns' }, go)));
  sfx.play('spelled');
}
