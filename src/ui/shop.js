// The shop: a bottom sheet with two tabs.
//   Boosters  — consumables for runs.
//   Cosmetics — outfits for Oreo and Pixie, scenes and plate styles (coin sinks to grind for).
// The cats stay visible above the sheet, so outfits show up live as you try them.
import { h, coinIco } from './dom.js';
import { boosterIcon, icon } from './icons.js';
import { CONFIG } from '../content/config.js';
import { WARDROBE, OUTFIT_SLOTS, SETS, setPrice, COUPLES, couplePrice, PLATES, BOARDS, SCENE_PRICES } from '../content/cosmetics.js';
import { sfx } from '../core/audio.js';

const BOOSTERS = [
  { id: 'hammer', name: 'Rolling pin', desc: 'Smash a plate' },
  { id: 'shuffle', name: 'Whisk', desc: 'New tray' },
  { id: 'swap', name: 'Swap', desc: 'Swap two plates' },
  { id: 'swan', name: 'Swan Lift', desc: 'Clear a flavour' },
  { id: 'avalanche', name: 'Cat Avalanche', desc: 'Clear the board!' },
];
const hex = (n) => '#' + n.toString(16).padStart(6, '0');

export function openShop(root, { save, persist, themes, onOutfit, onPlate, onBoard, onTheme, onChange, onClose, onPreview, thumb }) {
  const cos = save.cosmetics;
  let tab = 'boosters', sub = 'pixie', pending = null;
  const coinsTxt = h('span', {}, save.coins);
  const body = h('div', { class: 'shop-body' });
  const tabs = h('div', { class: 'shop-tabs' });
  const subs = h('div', { class: 'shop-subs' });

  const pay = (price) => { if (save.coins < price) { sfx.play('clear'); flash('Need ' + price + ' coins'); return false; } save.coins -= price; sfx.play('coin'); return true; };
  const note = h('div', { class: 'shop-note' });
  let noteT = 0;
  function flash(msg) { note.textContent = msg; note.classList.add('on'); clearTimeout(noteT); noteT = setTimeout(() => note.classList.remove('on'), 1600); }

  /** A tile that needs two taps to buy (first tap arms it), one tap to use once owned. */
  function tile({ key, art, name, owned, active, price, onBuy, onUse, onArm }) {
    const armed = pending === key;
    const foot = owned
      ? h('div', { class: 'tag' + (active ? ' on' : '') }, active ? 'Using ✓' : 'Use')
      : h('div', { class: 'tag price' + (armed ? ' armed' : '') + (save.coins < price ? ' poor' : '') }, armed ? 'Buy?' : coinIco(), armed ? '' : ' ' + price.toLocaleString());
    const el = h('button', { class: 'cos-tile' + (active ? ' active' : '') + (owned ? ' owned' : ''), onclick: () => {
      if (owned) { onUse(); sfx.play('button'); }
      else if (!armed) { pending = key; sfx.play('tick'); if (onArm) { onArm(); flash('Trying on ' + name + ' · tap again to buy'); } }
      else { pending = null; if (pay(price)) { onBuy(); persist(); flash('Unlocked ' + name + '!'); sfx.play('tada'); } }
      render();
    } }, h('div', { class: 'art' }, art), h('div', { class: 'nm' }, name), foot);
    return el;
  }

  function renderBoosters() {
    return h('div', { class: 'boost-list' }, ...BOOSTERS.map((b) => {
      const price = CONFIG.prices[b.id];
      return h('button', { class: 'boost-row', onclick: () => {
        if (!pay(price)) { render(); return; }
        save.boosters[b.id] = (save.boosters[b.id] || 0) + 1; persist(); flash('+1 ' + b.name); render();
      } }, h('div', { class: 'bi' }, boosterIcon(b.id, 44), h('span', { class: 'own' }, save.boosters[b.id] || 0)),
      h('div', { class: 'bt' }, h('div', { class: 'nm' }, b.name), h('div', { class: 'sm' }, b.desc)),
      h('div', { class: 'tag price' + (save.coins < price ? ' poor' : '') }, coinIco(), ' ' + price));
    }));
  }

  function outfitArt(who, o) {
    let url = null;
    try { url = thumb?.(who, o.slot, o.id); } catch { url = null; }
    return url ? h('img', { class: 'thumb', src: url, alt: '' }) : h('span', { class: 'emo' }, '✨');
  }

  function renderOutfits(who) {
    const fit = cos[who];
    const wearing = (st) => OUTFIT_SLOTS.every(([k]) => (fit[k] || null) === (st.pieces[k] || null));
    const setsSec = h('div', { class: 'cos-sec' }, h('div', { class: 'cos-h' }, 'Costume sets · 20% off'),
      h('div', { class: 'cos-grid' }, ...SETS[who].map((st) => {
        const price = setPrice(who, st, cos.owned);
        let url = null; try { url = thumb?.(who, 'set', st.id, st.pieces); } catch { url = null; }
        const put = () => { for (const [k] of OUTFIT_SLOTS) fit[k] = st.pieces[k] || null; onOutfit(who, fit); };
        return tile({
          key: 'set:' + who + ':' + st.id, art: url ? h('img', { class: 'thumb', src: url, alt: '' }) : h('span', { class: 'emo' }, '✨'), name: st.name, price,
          owned: price === 0, active: wearing(st),
          onBuy: () => { for (const id of Object.values(st.pieces)) if (id) cos.owned[who + ':' + id] = true; put(); },
          onUse: () => { if (wearing(st)) { for (const [k] of OUTFIT_SLOTS) fit[k] = null; onOutfit(who, fit); } else put(); persist(); },
          onArm: () => onPreview?.(who, { ...st.pieces }),
        });
      })));
    return h('div', {}, setsSec, ...OUTFIT_SLOTS.map(([slot, label]) => h('div', { class: 'cos-sec' }, h('div', { class: 'cos-h' }, label),
      h('div', { class: 'cos-grid' }, ...WARDROBE[who].filter((o) => o.slot === slot).map((o) => tile({
        key: who + ':' + o.id, art: outfitArt(who, o), name: o.name, price: o.price,
        owned: !!cos.owned[who + ':' + o.id], active: fit[slot] === o.id,
        onBuy: () => { cos.owned[who + ':' + o.id] = true; fit[slot] = o.id; onOutfit(who, fit); },
        onUse: () => { fit[slot] = fit[slot] === o.id ? null : o.id; persist(); onOutfit(who, fit); },
        onArm: () => onPreview?.(who, { ...fit, [slot]: o.id }),
      }))))));
  }

  function renderScenes() {
    return h('div', { class: 'cos-grid' }, ...Object.entries(themes).map(([id, th]) => {
      const price = SCENE_PRICES[id] || 0;
      return tile({
        key: 'scene:' + id, art: h('span', { class: 'swatch-art', style: `background:${th.css}` }), name: th.name, price,
        owned: !th.premium || !!cos.owned['scene:' + id], active: save.settings.theme === id,
        onBuy: () => { cos.owned['scene:' + id] = true; save.settings.theme = id; onTheme(id); },
        onUse: () => { save.settings.theme = id; persist(); onTheme(id); },
      });
    }));
  }

  function renderBoards() {
    return h('div', { class: 'cos-grid' }, ...BOARDS.map((b) => tile({
      key: 'board:' + b.id, art: h('span', { class: 'swatch-art', style: `background:${b.sw}` }), name: b.name, price: b.price,
      owned: b.price === 0 || !!cos.owned['board:' + b.id], active: (cos.board || 'wood') === b.id,
      onBuy: () => { cos.owned['board:' + b.id] = true; cos.board = b.id; onBoard?.(b); },
      onUse: () => { cos.board = b.id; persist(); onBoard?.(b); },
    })));
  }

  function renderCouples() {
    return h('div', { class: 'cos-grid' }, ...COUPLES.map((cp) => {
      const price = couplePrice(cp, cos.owned);
      const wearing = ['pixie', 'oreo'].every((w) => OUTFIT_SLOTS.every(([k]) => (cos[w][k] || null) === (cp[w][k] || null)));
      let url = null; try { url = thumb?.('pixie', 'couple', cp.id, cp.pixie); } catch { url = null; }
      let url2 = null; try { url2 = thumb?.('oreo', 'couple', cp.id, cp.oreo); } catch { url2 = null; }
      const put = () => { for (const w of ['pixie', 'oreo']) { for (const [k] of OUTFIT_SLOTS) cos[w][k] = cp[w][k] || null; onOutfit(w, cos[w]); } };
      return tile({
        key: 'couple:' + cp.id, art: h('span', { class: 'pair' }, url ? h('img', { class: 'thumb half', src: url, alt: '' }) : '✨', url2 ? h('img', { class: 'thumb half', src: url2, alt: '' }) : ''), name: cp.name, price,
        owned: price === 0, active: wearing,
        onBuy: () => { for (const w of ['pixie', 'oreo']) for (const id of Object.values(cp[w])) if (id) cos.owned[w + ':' + id] = true; put(); },
        onUse: () => { put(); persist(); },
        onArm: () => { onPreview?.('pixie', { ...cp.pixie }); onPreview?.('oreo', { ...cp.oreo }); },
      });
    }));
  }

  function renderPlates() {
    return h('div', { class: 'cos-grid' }, ...PLATES.map((p) => tile({
      key: 'plate:' + p.id, art: h('span', { class: 'plate-art', style: `background:${hex(p.dish)};border-color:${hex(p.rim)}` }), name: p.name, price: p.price,
      owned: p.price === 0 || !!cos.owned['plate:' + p.id], active: cos.plate === p.id,
      onBuy: () => { cos.owned['plate:' + p.id] = true; cos.plate = p.id; onPlate(p); },
      onUse: () => { cos.plate = p.id; persist(); onPlate(p); },
    })));
  }

  function render() {
    coinsTxt.textContent = save.coins.toLocaleString();
    tabs.replaceChildren(...[['boosters', 'Boosters'], ['cosmetics', 'Cosmetics']].map(([id, label]) =>
      h('button', { class: 'stab' + (tab === id ? ' on' : ''), onclick: () => { tab = id; pending = null; sfx.play('button'); render(); } }, label)));
    subs.style.display = tab === 'cosmetics' ? '' : 'none';
    subs.replaceChildren(...[['pixie', 'Pixie'], ['oreo', 'Oreo'], ['couples', 'Couples'], ['scenes', 'Scenes'], ['mats', 'Mats'], ['plates', 'Plates']].map(([id, label]) =>
      h('button', { class: 'ssub' + (sub === id ? ' on' : ''), onclick: () => { sub = id; pending = null; sfx.play('button'); render(); } }, label)));
    body.replaceChildren(tab === 'boosters' ? renderBoosters() : sub === 'scenes' ? renderScenes() : sub === 'plates' ? renderPlates() : sub === 'mats' ? renderBoards() : sub === 'couples' ? renderCouples() : renderOutfits(sub));
    onChange?.();
  }

  const close = () => { sheet.classList.add('out'); setTimeout(() => wrap.remove(), 220); onClose?.(); onChange?.(); };
  const sheet = h('div', { class: 'shop-sheet' },
    h('div', { class: 'shop-head' }, h('h2', {}, icon('shop', 28), ' Shop'), h('span', { class: 'coins' }, coinIco(), coinsTxt),
      h('button', { class: 'icon-btn', 'aria-label': 'Close', onclick: () => { sfx.play('button'); close(); } }, '✕')),
    tabs, subs, note, body);
  const wrap = h('div', { class: 'shop-wrap' }, sheet);
  wrap.addEventListener('pointerdown', (e) => { if (e.target === wrap) close(); });
  root.append(wrap);
  render();
  return close;
}
