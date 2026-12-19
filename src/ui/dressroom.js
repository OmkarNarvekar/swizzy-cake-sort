// Dressing room: a full-screen stage with one cat. Pick Oreo or Pixie, try on owned outfits,
// buy new ones (two taps), roll a random look, tap the cat to play, drag to turn her round.
import { h, coinIco } from './dom.js';
import { icon } from './icons.js';
import { sfx } from '../core/audio.js';
import { WARDROBE, OUTFIT_SLOTS, SETS, setPrice, cleanOutfit } from '../content/cosmetics.js';

export function createDressRoom(root, { getSave, persist, onBack, onWho, onOutfit, onPose, thumb }) {
  let who = 'pixie', slot = 'set', pending = null;
  const coinsTxt = h('span', {}, '0');
  const whoBar = h('div', { class: 'dr-who' });
  const slotBar = h('div', { class: 'dr-slots' });
  const strip = h('div', { class: 'dr-strip' });
  const note = h('div', { class: 'dr-note' });
  let noteT = 0;
  const flash = (m) => { note.textContent = m; note.classList.add('on'); clearTimeout(noteT); noteT = setTimeout(() => note.classList.remove('on'), 1500); };

  const cos = () => getSave().cosmetics;
  const fit = () => cleanOutfit(who, cos()[who]);
  const owns = (id) => !!cos().owned[who + ':' + id];
  const wear = () => { persist(); onOutfit(who, fit()); };

  function art(o) {
    let url = null;
    try { url = thumb?.(who, o.slot, o.id); } catch { url = null; }
    return url ? h('img', { class: 'thumb', src: url, alt: '' }) : h('span', { class: 'emo' }, '✨');
  }

  function renderSets() {
    const f = fit(), owned = cos().owned;
    const wearing = (st) => OUTFIT_SLOTS.every(([k]) => (f[k] || null) === (st.pieces[k] || null));
    const list = [...SETS[who]].sort((a, b) => (setPrice(who, a, owned) === 0 ? 0 : 1) - (setPrice(who, b, owned) === 0 ? 0 : 1) || setPrice(who, a, owned) - setPrice(who, b, owned));
    strip.replaceChildren(...list.map((st) => {
      const price = setPrice(who, st, owned), own = price === 0, armed = pending === 'set:' + st.id, on = wearing(st);
      let url = null; try { url = thumb?.(who, 'set', st.id, st.pieces); } catch { url = null; }
      const put = () => { for (const [k] of OUTFIT_SLOTS) f[k] = st.pieces[k] || null; wear(); onPose?.(); };
      return h('button', { class: 'dr-item' + (on ? ' on' : '') + (own ? '' : ' locked'), onclick: () => {
        if (own) { if (on) { for (const [k] of OUTFIT_SLOTS) f[k] = null; sfx.play('pop'); wear(); } else { sfx.play('whee'); put(); } }
        else if (!armed) { pending = 'set:' + st.id; sfx.play('tick'); }
        else {
          pending = null; const sv = getSave();
          if (sv.coins < price) { sfx.play('clear'); flash('Need ' + price.toLocaleString() + ' coins'); }
          else { sv.coins -= price; for (const id of Object.values(st.pieces)) if (id) owned[who + ':' + id] = true; sfx.play('tada'); flash(st.name + ' unlocked!'); put(); }
        }
        render();
      } }, h('div', { class: 'art' }, url ? h('img', { class: 'thumb', src: url, alt: '' }) : h('span', { class: 'emo' }, '✨')), h('div', { class: 'nm' }, st.name),
      own ? null : h('div', { class: 'tag' + (armed ? ' armed' : '') }, armed ? 'Buy?' : coinIco(), armed ? '' : ' ' + price.toLocaleString()));
    }));
  }

  function renderStrip() {
    if (slot === 'set') return renderSets();
    const f = fit();
    const items = WARDROBE[who].filter((o) => o.slot === slot);
    items.sort((a, b) => (owns(b.id) - owns(a.id)) || a.price - b.price);
    const none = h('button', { class: 'dr-item none' + (!f[slot] ? ' on' : ''), onclick: () => { f[slot] = null; sfx.play('pop'); wear(); render(); } },
      h('div', { class: 'art' }, h('span', { class: 'x' }, '✕')), h('div', { class: 'nm' }, 'None'));
    strip.replaceChildren(none, ...items.map((o) => {
      const own = owns(o.id), armed = pending === o.id, on = f[slot] === o.id;
      return h('button', { class: 'dr-item' + (on ? ' on' : '') + (own ? '' : ' locked'), onclick: () => {
        if (own) { f[slot] = on ? null : o.id; sfx.play(on ? 'pop' : 'bloop'); wear(); if (!on) onPose?.(true); }
        else if (!armed) { pending = o.id; sfx.play('tick'); }
        else {
          pending = null; const sv = getSave();
          if (sv.coins < o.price) { sfx.play('clear'); flash('Need ' + o.price.toLocaleString() + ' coins'); }
          else { sv.coins -= o.price; cos().owned[who + ':' + o.id] = true; f[slot] = o.id; sfx.play('tada'); flash('Unlocked ' + o.name + '!'); wear(); onPose?.(true); }
        }
        render();
      } }, h('div', { class: 'art' }, art(o)), h('div', { class: 'nm' }, o.name),
      own ? null : h('div', { class: 'tag' + (armed ? ' armed' : '') }, armed ? 'Buy?' : coinIco(), armed ? '' : ' ' + o.price.toLocaleString()));
    }));
  }

  function render() {
    coinsTxt.textContent = getSave().coins.toLocaleString();
    whoBar.replaceChildren(...[['pixie', 'Pixie'], ['oreo', 'Oreo']].map(([id, label]) => h('button', { class: 'dr-cat' + (who === id ? ' on' : ''), onclick: () => {
      if (who === id) return; who = id; pending = null; sfx.play('button'); onWho(who); render();
    } }, label)));
    slotBar.replaceChildren(...[['set', 'Sets'], ...OUTFIT_SLOTS].map(([id, label]) => {
      const n = id === 'set' ? SETS[who].filter((st) => setPrice(who, st, cos().owned) === 0).length : WARDROBE[who].filter((o) => o.slot === id && owns(o.id)).length;
      return h('button', { class: 'dr-slot' + (slot === id ? ' on' : ''), onclick: () => { slot = id; pending = null; sfx.play('button'); render(); strip.scrollLeft = 0; } }, label === 'Neckwear' ? 'Neck' : label, h('small', {}, String(n)));
    }));
    renderStrip();
  }

  function randomLook() {
    const f = fit(); let any = false;
    for (const [s] of OUTFIT_SLOTS) {
      const mine = WARDROBE[who].filter((o) => o.slot === s && owns(o.id));
      f[s] = mine.length && Math.random() < 0.8 ? mine[Math.floor(Math.random() * mine.length)].id : null;
      any ||= mine.length > 0;
    }
    if (!any) { flash('Buy some outfits first!'); sfx.play('clear'); return; }
    sfx.play('whee'); wear(); onPose?.(true); render();
  }

  const el = h('div', { class: 'screen dressroom' },
    h('div', { class: 'dr-top' },
      h('button', { class: 'icon-btn', 'aria-label': 'Back', onclick: () => { sfx.play('button'); onBack(); } }, icon('back', 26)),
      whoBar,
      h('span', { class: 'coins' }, coinIco(), coinsTxt)),
    h('div', { class: 'dr-hint' }, 'Tap to play · drag to turn'),
    h('div', { class: 'dr-sheet' },
      h('div', { class: 'dr-actions' },
        h('button', { class: 'dr-act', onclick: randomLook }, icon('dice', 22), ' Surprise me'),
        h('button', { class: 'dr-act', onclick: () => { sfx.play('button'); onPose?.(); } }, icon('paw', 22), ' Do a trick'),
        h('button', { class: 'dr-act', onclick: () => { const f = fit(); for (const [s] of OUTFIT_SLOTS) f[s] = null; sfx.play('pop'); wear(); render(); } }, '✕ Undress')),
      note, slotBar, strip));
  el.style.display = 'none';
  root.append(el);
  return {
    get who() { return who; },
    show(on, pick) { if (on && pick) who = pick; el.style.display = on ? '' : 'none'; if (on) render(); },
    sheetHeight: () => el.querySelector('.dr-sheet').offsetHeight,
    topHeight: () => el.querySelector('.dr-top').offsetHeight,
  };
}
