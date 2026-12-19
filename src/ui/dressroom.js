// Dressing room: a full-screen stage. Pick Pixie, Oreo or Both, try anything on (locked items preview
// for free, tap again to buy), roll a random look, tap the cats to play, drag to turn them round.
import { h, coinIco } from './dom.js';
import { icon } from './icons.js';
import { sfx } from '../core/audio.js';
import { moods, treat, MOOD } from '../game/moods.js';
import { WARDROBE, OUTFIT_SLOTS, SETS, COUPLES, setPrice, couplePrice, cleanOutfit } from '../content/cosmetics.js';

const SHORT = { body: 'Outfits', head: 'Hats', face: 'Glasses', neck: 'Neck', back: 'Back' };
const CATS = ['pixie', 'oreo'];

export function createDressRoom(root, { getSave, persist, onBack, onWho, onOutfit, onPose, thumb, onPhoto, onTreat }) {
  let who = 'pixie', slot = 'set', pending = null;
  const coinsTxt = h('span', {}, '0');
  const whoBar = h('div', { class: 'dr-who' });
  const slotBar = h('div', { class: 'dr-slots' });
  const strip = h('div', { class: 'dr-strip' });
  const note = h('div', { class: 'dr-note' });
  const moodBar = h('div', { class: 'dr-mood' });
  function renderMood() {
    const m = moods(getSave());
    const list = who === 'both' ? CATS : [who];
    moodBar.replaceChildren(...list.flatMap((w) => {
      const love = m[w].love, full = love >= MOOD.max, name = w === 'oreo' ? 'Oreo' : 'Pixie';
      return [
        h('span', { class: 'mood' + (full ? ' full' : '') }, '💗 ', name, h('span', { class: 'meter' }, h('i', { style: `width:${love}%` })), full ? ' Happy!' : ''),
        full ? null : h('button', { onclick: () => {
          if (!treat(getSave(), w)) { sfx.play('clear'); flash(getSave().coins < MOOD.treat.price ? 'Need ' + MOOD.treat.price + ' coins' : name + ' is already full of love'); return; }
          persist(); sfx.play('munch'); onTreat?.(w); flash(name + ' loved that! 🐟'); render();
        } }, '🐟 ', coinIco(), String(MOOD.treat.price)),
      ];
    }).filter(Boolean));
  }
  let noteT = 0;
  const flash = (m, ms = 1600) => { note.textContent = m; note.classList.add('on'); clearTimeout(noteT); noteT = setTimeout(() => note.classList.remove('on'), ms); };

  const cos = () => getSave().cosmetics;
  const fitOf = (w) => cleanOutfit(w, cos()[w]);
  const fit = () => fitOf(who);
  const owns = (id, w = who) => !!cos().owned[w + ':' + id];
  const wear = (w = who) => { persist(); onOutfit(w, fitOf(w)); };
  const restore = () => CATS.forEach((w) => onOutfit(w, fitOf(w)));
  /** Drop any free preview and put the saved outfits back on. */
  const unpreview = () => { if (pending) { pending = null; restore(); } };
  const pieces = (p) => Object.fromEntries(OUTFIT_SLOTS.map(([k]) => [k, p[k] || null]));
  const thumbImg = (w, s, id, p, cls = 'thumb') => { let url = null; try { url = thumb?.(w, s, id, p); } catch { url = null; } return url ? h('img', { class: cls, src: url, alt: '' }) : h('span', { class: 'emo' }, '✨'); };
  const tag = (armed, price) => h('div', { class: 'tag' + (armed ? ' armed' : '') }, armed ? 'Buy?' : coinIco(), armed ? '' : ' ' + price.toLocaleString());

  /** Shared tap logic for a locked item: first tap previews it for free, second tap buys. */
  function lockedTap(key, name, price, previewFn, buyFn) {
    if (pending !== key) {
      restore(); pending = key; previewFn(); sfx.play('whee'); onPose?.(true);
      flash('Trying on ' + name + ' · tap again to buy', 2600);
      return;
    }
    pending = null; const sv = getSave();
    if (sv.coins < price) { sfx.play('clear'); flash('Need ' + price.toLocaleString() + ' coins'); restore(); return; }
    sv.coins -= price; buyFn(); sfx.play('tada'); flash(name + ' unlocked!'); onPose?.(true);
  }

  function renderSets() {
    const f = fit(), owned = cos().owned;
    const wearing = (st) => OUTFIT_SLOTS.every(([k]) => (f[k] || null) === (st.pieces[k] || null));
    const list = [...SETS[who]].sort((a, b) => (setPrice(who, a, owned) === 0 ? 0 : 1) - (setPrice(who, b, owned) === 0 ? 0 : 1) || setPrice(who, a, owned) - setPrice(who, b, owned));
    strip.replaceChildren(...list.map((st) => {
      const price = setPrice(who, st, owned), own = price === 0, key = 'set:' + st.id, armed = pending === key, on = !pending && wearing(st);
      const put = () => { for (const [k] of OUTFIT_SLOTS) f[k] = st.pieces[k] || null; wear(); };
      return h('button', { class: 'dr-item' + (on || armed ? ' on' : '') + (own ? '' : ' locked'), onclick: () => {
        if (own) { unpreview(); if (on) { for (const [k] of OUTFIT_SLOTS) f[k] = null; sfx.play('pop'); wear(); } else { sfx.play('whee'); put(); onPose?.(); } }
        else lockedTap(key, st.name, price, () => onOutfit(who, pieces(st.pieces)), () => { for (const id of Object.values(st.pieces)) if (id) owned[who + ':' + id] = true; put(); });
        render();
      } }, h('div', { class: 'art' }, thumbImg(who, 'set', st.id, st.pieces)), h('div', { class: 'nm' }, st.name), own ? null : tag(armed, price));
    }));
  }

  function renderCouples() {
    const owned = cos().owned;
    const wearing = (cp) => CATS.every((w) => { const f = fitOf(w); return OUTFIT_SLOTS.every(([k]) => (f[k] || null) === (cp[w][k] || null)); });
    const list = [...COUPLES].sort((a, b) => (couplePrice(a, owned) === 0 ? 0 : 1) - (couplePrice(b, owned) === 0 ? 0 : 1) || couplePrice(a, owned) - couplePrice(b, owned));
    strip.replaceChildren(...list.map((cp) => {
      const price = couplePrice(cp, owned), own = price === 0, key = 'couple:' + cp.id, armed = pending === key, on = !pending && wearing(cp);
      const put = () => CATS.forEach((w) => { const f = fitOf(w); for (const [k] of OUTFIT_SLOTS) f[k] = cp[w][k] || null; wear(w); });
      return h('button', { class: 'dr-item pairitem' + (on || armed ? ' on' : '') + (own ? '' : ' locked'), onclick: () => {
        if (own) { unpreview(); if (on) { CATS.forEach((w) => { const f = fitOf(w); for (const [k] of OUTFIT_SLOTS) f[k] = null; wear(w); }); sfx.play('pop'); } else { sfx.play('whee'); put(); onPose?.(); } }
        else lockedTap(key, cp.name, price, () => CATS.forEach((w) => onOutfit(w, pieces(cp[w]))), () => { CATS.forEach((w) => { for (const id of Object.values(cp[w])) if (id) owned[w + ':' + id] = true; }); put(); });
        render();
      } }, h('div', { class: 'art pair' }, thumbImg('pixie', 'couple', cp.id, cp.pixie, 'thumb half'), thumbImg('oreo', 'couple', cp.id, cp.oreo, 'thumb half')),
      h('div', { class: 'nm' }, cp.name), own ? null : tag(armed, price));
    }));
  }

  function renderStrip() {
    if (who === 'both') return renderCouples();
    if (slot === 'set') return renderSets();
    const f = fit();
    const items = WARDROBE[who].filter((o) => o.slot === slot);
    items.sort((a, b) => (owns(b.id) - owns(a.id)) || a.price - b.price);
    const none = h('button', { class: 'dr-item none' + (!f[slot] && !pending ? ' on' : ''), onclick: () => { unpreview(); f[slot] = null; sfx.play('pop'); wear(); render(); } },
      h('div', { class: 'art' }, h('span', { class: 'x' }, '✕')), h('div', { class: 'nm' }, 'None'));
    strip.replaceChildren(none, ...items.map((o) => {
      const own = owns(o.id), armed = pending === o.id, on = !pending && f[slot] === o.id;
      return h('button', { class: 'dr-item' + (on || armed ? ' on' : '') + (own ? '' : ' locked'), onclick: () => {
        if (own) { unpreview(); f[slot] = on ? null : o.id; sfx.play(on ? 'pop' : 'bloop'); wear(); if (!on) onPose?.(true); }
        else lockedTap(o.id, o.name, o.price, () => onOutfit(who, { ...f, [slot]: o.id }), () => { cos().owned[who + ':' + o.id] = true; f[slot] = o.id; wear(); });
        render();
      } }, h('div', { class: 'art' }, thumbImg(who, o.slot, o.id)), h('div', { class: 'nm' }, o.name), own ? null : tag(armed, o.price));
    }));
  }

  function render() {
    coinsTxt.textContent = getSave().coins.toLocaleString();
    whoBar.replaceChildren(...[['pixie', 'Pixie'], ['oreo', 'Oreo'], ['both', 'Both']].map(([id, label]) => h('button', { class: 'dr-cat' + (who === id ? ' on' : ''), onclick: () => {
      if (who === id) return; unpreview(); who = id; sfx.play('button'); onWho(who); render(); strip.scrollLeft = 0;
    } }, label)));
    if (who === 'both') {
      const n = COUPLES.filter((cp) => couplePrice(cp, cos().owned) === 0).length;
      slotBar.replaceChildren(h('button', { class: 'dr-slot on' }, 'Couple outfits · 25% off', h('small', {}, String(n))));
    } else {
      slotBar.replaceChildren(...[['set', 'Sets'], ...OUTFIT_SLOTS.map(([k]) => [k, SHORT[k] || k])].map(([id, label]) => {
        const n = id === 'set' ? SETS[who].filter((st) => setPrice(who, st, cos().owned) === 0).length : WARDROBE[who].filter((o) => o.slot === id && owns(o.id)).length;
        return h('button', { class: 'dr-slot' + (slot === id ? ' on' : ''), onclick: () => { unpreview(); slot = id; sfx.play('button'); render(); strip.scrollLeft = 0; } }, label, h('small', {}, String(n)));
      }));
    }
    renderStrip();
    renderMood();
  }

  function randomLook() {
    unpreview();
    let any = false;
    for (const w of who === 'both' ? CATS : [who]) {
      const f = fitOf(w);
      for (const [s] of OUTFIT_SLOTS) {
        const mine = WARDROBE[w].filter((o) => o.slot === s && owns(o.id, w));
        f[s] = mine.length && Math.random() < (s === 'body' ? 0.6 : 0.75) ? mine[Math.floor(Math.random() * mine.length)].id : null;
        any ||= mine.length > 0;
      }
      wear(w);
    }
    if (!any) { flash('Buy some outfits first!'); sfx.play('clear'); return; }
    sfx.play('whee'); onPose?.(true); render();
  }
  function undress() {
    unpreview();
    for (const w of who === 'both' ? CATS : [who]) { const f = fitOf(w); for (const [s] of OUTFIT_SLOTS) f[s] = null; wear(w); }
    sfx.play('pop'); render();
  }

  const el = h('div', { class: 'screen dressroom' },
    h('div', { class: 'dr-top' },
      h('button', { class: 'icon-btn', 'aria-label': 'Back', onclick: () => { unpreview(); sfx.play('button'); onBack(); } }, icon('back', 26)),
      whoBar,
      h('span', { class: 'coins' }, coinIco(), coinsTxt)),
    moodBar,
    h('div', { class: 'dr-hint' }, 'Tap to play · drag to turn · full hearts = a bonus next run'),
    h('div', { class: 'dr-sheet' },
      h('div', { class: 'dr-actions' },
        h('button', { class: 'dr-act', onclick: randomLook }, icon('dice', 22), ' Surprise me'),
        h('button', { class: 'dr-act', onclick: () => { sfx.play('button'); onPose?.(); } }, icon('paw', 22), ' Do a trick'),
        h('button', { class: 'dr-act', onclick: undress }, '✕ Undress'),
        h('button', { class: 'dr-act', onclick: () => { unpreview(); onPhoto?.(who); } }, '📸 Photo')),
      note, slotBar, strip));
  el.style.display = 'none';
  root.append(el);
  return {
    get who() { return who; },
    show(on, pick) { if (on && pick) who = pick; if (!on) unpreview(); el.style.display = on ? '' : 'none'; if (on) render(); },
    sheetHeight: () => el.querySelector('.dr-sheet').offsetHeight,
    topHeight: () => el.querySelector('.dr-top').offsetHeight + moodBar.offsetHeight + 6,
    refresh: () => { if (el.style.display !== 'none') render(); },
  };
}
