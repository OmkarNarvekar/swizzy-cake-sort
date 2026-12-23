// Modal panels: game over, Cake Book, shop, confirm.
import { h, coinIco } from './dom.js';
import { boosterIcon, icon } from './icons.js';
import { CONFIG } from '../content/config.js';
import { FLAVOURS, STAMPS } from '../content/flavours.js';
import { sfx } from '../core/audio.js';

const hex = (n) => '#' + n.toString(16).padStart(6, '0');
const btn = (cls, label, fn) => h('button', { class: 'btn ' + cls, onclick: () => { sfx.play('button'); fn(); } }, label);

export function modal(root, panel, onClose) {
  const m = h('div', { class: 'modal' }, panel);
  m.addEventListener('pointerdown', (e) => { if (e.target === m && onClose) { close(); onClose(); } });
  root.append(m);
  const close = () => m.remove();
  return close;
}

export function gameOverPanel(root, sum, { canRevive, onRevive, onAgain, onMenu }) {
  const gap = sum.prevBest - sum.score;
  const note = sum.newBest ? h('span', { class: 'newbest' }, '★ NEW BEST! +' + CONFIG.coins.newBest + ' ', coinIco())
    : gap > 0 && gap < sum.prevBest * 0.25 ? `Only ${gap.toLocaleString()} off your ${sum.easy ? 'easy ' : ''}best!` : `${sum.easy ? 'Easy best' : 'Best'}: ${sum.best.toLocaleString()}`;
  let close;
  const panel = h('div', { class: 'panel' },
    h('h2', {}, sum.mode === 'daily' ? "Today's cake is done!" : 'Board full!'),
    h('div', { class: 'big' }, sum.score.toLocaleString()),
    h('div', { class: 'note' }, note),
    h('div', { class: 'stats' },
      h('div', { class: 'stat' }, h('b', {}, sum.cakes), 'cakes baked'),
      h('div', { class: 'stat' }, h('b', {}, 'x' + sum.bestCombo), 'best combo'),
      h('div', { class: 'stat' }, h('b', {}, sum.spelled), 'SWIZZYs'),
      h('div', { class: 'stat' }, h('b', {}, '+' + sum.coinsEarned), 'coins earned'),
    ),
    h('div', { class: 'btns' },
      canRevive ? btn('mint', h('span', {}, 'Keep going · ', String(CONFIG.reviveCost), ' ', coinIco()), () => { close(); onRevive(); }) : null,
      btn('', 'Play again', () => { close(); onAgain(); }),
      btn('light', 'Menu', () => { close(); onMenu(); }),
    ),
  );
  close = modal(root, panel);
  return close;
}

export function cakeBookPanel(root, save, cakeThumb) {
  const book = h('div', { class: 'book' }, ...FLAVOURS.map((f) => {
    const n = save.book[f.id] || 0;
    let url = null; try { url = cakeThumb?.(f.id); } catch { url = null; }
    const art = url ? h('img', { class: 'cake-img', src: url, alt: '' }) : h('div', { class: 'cake', style: `background: conic-gradient(${hex(f.frosting)} 0 50%, ${hex(f.sponge)} 50% 100%)` });
    const hint = f.rare ? 'a rare visitor' : f.season === 'birthday' ? 'only on 29 May' : f.season === 'christmas' ? 'only in December' : 'not baked yet';
    return h('div', { class: 'bk' + (n ? '' : ' locked') + (f.rare ? ' rare' : '') }, art,
      n ? f.name : '???', h('div', { class: 'n' }, n ? `baked ${n}×` : hint));
  }));
  const stamps = h('div', { class: 'stamps' }, ...STAMPS.map((s) => h('div', { class: 'stamp' + (save.book[s.id] ? ' got' : '') }, (save.book[s.id] ? '⭐ ' + s.name : '🔒 ' + s.hint))));
  let close;
  const panel = h('div', { class: 'panel' }, h('h2', {}, icon('book', 30), ' Cake Book'), book, h('h2', { style: 'font-size:20px;margin-top:12px' }, 'Stamps'), stamps,
    h('div', { class: 'btns', style: 'margin-top:14px' }, btn('light', 'Close', () => close())));
  close = modal(root, panel, () => {});
  return close;
}

export function shopPanel(root, save, { onBuy }) {
  const items = [{ id: 'hammer', ico: '🔨' }, { id: 'shuffle', ico: '🔀' }, { id: 'swap', ico: '🔁' }];
  const coins = h('span', {}, save.coins);
  const tiles = items.map((it) => {
    const own = h('span', { class: 'n' }, '0');
    const buy = h('button', { class: 'btn small', onclick: () => { if (onBuy(it.id)) { sfx.play('coin'); refresh(); } else sfx.play('clear'); } }, coinIco(), ' ' + CONFIG.prices[it.id]);
    return { it, own, buy, el: h('div', { class: 'shop-tile' }, h('div', { class: 'ic' }, boosterIcon(it.id, 52), own), buy) };
  });
  function refresh() {
    coins.textContent = save.coins;
    tiles.forEach((t) => { t.own.textContent = save.boosters[t.it.id]; t.buy.disabled = save.coins < CONFIG.prices[t.it.id]; });
  }
  let close;
  const panel = h('div', { class: 'panel' },
    h('h2', {}, icon('shop', 30), ' Shop'),
    h('div', { class: 'note' }, h('span', { class: 'coins' }, coinIco(), coins)),
    h('div', { class: 'shop-tiles' }, ...tiles.map((t) => t.el)),
    h('div', { class: 'btns', style: 'margin-top:14px' }, btn('light', 'Close', () => close())));
  refresh();
  close = modal(root, panel, () => {});
  return close;
}

export function confirmPanel(root, text, yes, no = 'Stay') {
  return new Promise((resolve) => {
    let close;
    const panel = h('div', { class: 'panel' }, h('h2', { style: 'font-size:22px' }, text),
      h('div', { class: 'btns', style: 'margin-top:12px' }, btn('', yes, () => { close(); resolve(true); }), btn('light', no, () => { close(); resolve(false); })));
    close = modal(root, panel, () => resolve(false));
  });
}

/** Personal records: lifetime stats + a day-by-day list of real bests. */
export function recordsPanel(root, save) {
  const st = save.stats;
  const days = Object.entries(save.history || {}).sort((a, b) => (a[0] < b[0] ? 1 : -1));
  const topDay = days.reduce((m, [d, v]) => (Math.max(v.best, v.daily) > (m?.score ?? -1) ? { d, score: Math.max(v.best, v.daily) } : m), null);
  const fav = FLAVOURS.map((f) => [f, save.book[f.id] || 0]).sort((a, b) => b[1] - a[1])[0];
  const mins = Math.round((st.playMs || 0) / 60000);
  const streak = (() => {
    let n = 0; const d = new Date();
    const k = (x) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
    if (!save.history[k(d)]) d.setDate(d.getDate() - 1);
    while (save.history[k(d)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  })();
  const fmtDay = (key) => new Date(key + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
  const stat = (v, label) => h('div', { class: 'stat' }, h('b', {}, v), label);

  const stats = h('div', { class: 'stats', style: 'grid-template-columns:1fr 1fr 1fr' },
    stat(save.best.toLocaleString(), 'best score'),
    stat(streak + '🔥', 'day streak'),
    stat(st.runs, 'runs'),
    stat(st.cakes.toLocaleString(), 'cakes baked'),
    stat(st.swizzys, 'SWIZZYs'),
    stat('x' + (st.bestCombo || 0), 'best combo'),
    stat(st.golds || 0, 'golden swans'),
    stat((st.coinsEarned || 0).toLocaleString(), 'coins earned'),
    stat(mins >= 60 ? `${Math.floor(mins / 60)}h ${mins % 60}m` : `${mins}m`, 'time baking'),
  );
  const favLine = fav && fav[1] ? h('div', { class: 'note' }, `Favourite cake: ${fav[0].name} (${fav[1]}×)`) : null;

  const rows = days.length
    ? days.slice(0, 60).map(([d, v]) => h('div', { class: 'day' + (topDay?.d === d ? ' top' : '') },
        h('div', { class: 'dd' }, (topDay?.d === d ? '👑 ' : '') + fmtDay(d)),
        h('div', { class: 'ds' }, h('b', {}, v.best || !v.bestEasy ? v.best.toLocaleString() : null), v.bestEasy ? h('span', {}, `${v.best ? ' · ' : ''}Easy ${v.bestEasy.toLocaleString()}`) : null, v.daily ? h('span', {}, ' · ', icon('cake', 16), ` ${v.daily.toLocaleString()}`) : null),
        h('div', { class: 'dm' }, `${v.runs} runs · ${v.cakes} cakes · x${v.combo} combo · ${v.swizzys} SWIZZY`)))
    : [h('div', { class: 'note' }, 'No runs yet. Go bake something!')];

  let close;
  const panel = h('div', { class: 'panel' }, h('h2', {}, icon('trophy', 30), ' Records'), favLine, stats,
    h('h2', { style: 'font-size:20px;margin-top:6px' }, 'Daily bests'), h('div', { class: 'days' }, ...rows),
    h('div', { class: 'btns', style: 'margin-top:14px' }, btn('light', 'Close', () => close())));
  close = modal(root, panel, () => {});
  return close;
}
