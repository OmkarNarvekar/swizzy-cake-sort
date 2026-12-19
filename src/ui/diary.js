// Swizzy's Cake Diary: today's three goals + this week's big one.
import { h, coinIco } from './dom.js';
import { icon } from './icons.js';
import { modal } from './panels.js';
import { sfx } from '../core/audio.js';
import { diary, claim, claimBonus, ALL_DONE_BONUS } from '../game/diary.js';
import { WARDROBE } from '../content/cosmetics.js';

export function diaryPanel(root, { save, persist, onChange }) {
  const body = h('div', { class: 'diary' });
  const note = h('div', { class: 'note', style: 'min-height:20px' });
  function row(g, weekly) {
    const pct = Math.round((g.prog / g.n) * 100);
    const act = g.claimed
      ? h('span', { class: 'dy-done' }, '✓')
      : g.done
        ? h('button', { class: 'btn small mint', onclick: () => {
            const r = claim(save, g, WARDROBE); if (!r) return;
            sfx.play('tada'); persist(); onChange?.();
            note.replaceChildren('+' + r.coins.toLocaleString() + ' ', coinIco(), r.piece ? `  and a new outfit piece for ${r.piece.w === 'oreo' ? 'Oreo' : 'Pixie'}: ${r.piece.o.name}!` : '');
            render();
          } }, 'Claim')
        : h('span', { class: 'dy-rw' }, coinIco(), ' ' + g.coins.toLocaleString(), weekly ? ' + 🎁' : '');
    return h('div', { class: 'dy-row' + (g.claimed ? ' claimed' : g.done ? ' ready' : '') },
      h('div', { class: 'dy-txt' }, g.text, h('div', { class: 'dy-bar' }, h('i', { style: `width:${pct}%` })),
        h('small', {}, g.stat === 'score' ? `best ${g.prog.toLocaleString()} / ${g.n.toLocaleString()}` : `${g.prog} / ${g.n}`)), act);
  }
  function render() {
    const d = diary(save);
    const all = d.daily.every((g) => g.claimed);
    const bonus = h('div', { class: 'dy-bonus' + (all && !d.bonus ? ' ready' : '') },
      d.bonus ? '✓ All three done today!' : `Finish all three: +${ALL_DONE_BONUS.coins} `, d.bonus ? null : coinIco(), d.bonus ? null : ' + a Cat Avalanche',
      all && !d.bonus ? h('button', { class: 'btn small mint', onclick: () => { if (claimBonus(save)) { sfx.play('win'); persist(); onChange?.(); render(); } } }, 'Claim') : null);
    body.replaceChildren(
      h('h3', {}, 'Today'), ...d.daily.map((g) => row(g, false)), bonus,
      h('h3', {}, 'This week'), row(d.weekly, true),
      h('div', { class: 'note', style: 'font-size:12px;opacity:.75' }, 'New goals every day. The weekly goal also gives a surprise outfit piece.'));
  }
  render();
  let close;
  const panel = h('div', { class: 'panel' }, h('h2', {}, icon('book', 30), " Swizzy's Cake Diary"), body, note,
    h('div', { class: 'btns', style: 'margin-top:10px' }, h('button', { class: 'btn light', onclick: () => { sfx.play('button'); close(); onChange?.(); } }, 'Close')));
  close = modal(root, panel, () => onChange?.());
  return close;
}
