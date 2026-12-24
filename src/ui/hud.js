// In-run HUD: neon SWIZZY sign scoreboard, score, coins, boosters, floating text.
import { h, createSign, coinIco, toast, withCoins } from './dom.js';
import { CONFIG } from '../content/config.js';
import { FLAVOUR, STAMPS } from '../content/flavours.js';
import { tween, ease, wait } from '../core/tween.js';
import { sfx } from '../core/audio.js';

export const TWIST_INTRO = {
  gift: '🎁 Gift box! It unwraps when you bake a cake next to it',
  double: '🎂 Double-decker plate: a second layer appears after the first cake',
  cherry: '🍒 Cherry pop! Drop it to tidy every plate around it',
  rush: '🦢 Swan delivery! Bake the rush order before the timer runs out',
  nap: '😴 A sleepy kitten! Tap it 3 times, or bake a cake next to it',
  frost: '❄️ Frosted cell: bake 2 cakes next to it to thaw it',
  toss: '🌊 Don\'t want a plate? Drag it into the river, even one from the board',
  lock: '🔒 Locked cell: each letter cake you bake brings a key',
};
import { boosterIcon, icon } from './icons.js';

const BOOSTERS = [
  { id: 'hammer', ico: '🔨', hint: 'Tap a plate to smash it' },
  { id: 'shuffle', ico: '🔀', hint: '' },
  { id: 'swap', ico: '🔁', hint: 'Tap two plates to swap them' },
  { id: 'swan', ico: '🦢', hint: 'Tap a plate: swans carry off its flavour everywhere' },
  { id: 'avalanche', ico: '🐈', hint: 'Tap the board to release the cats!' },
];

const BURSTS = ['POW!', 'BAM!', 'WHAM!', 'KAPOW!', 'ZOK!', 'KA-BOOM!'];

/** Every 10th SWIZZY: a little note, with hearts. Tap (or wait) to close. */
function loveNote(root, n) {
  return new Promise((done) => {
    sfx.play('tada');
    const hearts = h('div', { class: 'ln-hearts' }, ...Array.from({ length: 14 }, (_, i) => h('span', { style: `left:${(i * 7.3 + 3) % 96}%;animation-delay:${(i % 7) * 0.22}s;font-size:${18 + (i % 4) * 8}px` }, i % 3 ? '💗' : '💕')));
    const card = h('div', { class: 'ln-card' }, h('div', { class: 'ln-big' }, "You're my favourite girl :)"), h('div', { class: 'ln-small' }, `SWIZZY × ${n}`));
    const el = h('div', { class: 'love-note' }, hearts, card);
    root.append(el);
    let t = 0;
    const close = () => { clearTimeout(t); el.classList.add('out'); setTimeout(() => { el.remove(); done(); }, 350); };
    el.addEventListener('pointerdown', close, { once: true });
    t = setTimeout(close, 5000);
  });
}

export function createHud(root, { onBooster, onHome, getView }) {
  const sign = createSign(new Array(6).fill(false));
  const score = h('div', { class: 'score' }, '0');
  const mult = h('span', { class: 'chip mult', style: 'display:none' }, 'x1');
  const fev = h('span', { class: 'chip fev', style: 'display:none' }, 'FEVER');
  const coinsTxt = h('span', {}, '0');
  const coins = h('div', { class: 'coins' }, coinIco(), coinsTxt);
  coins.classList.add('corner', 'right');
  const bestFill = h('i'), bestTxt = h('span');
  const bestBar = h('div', { class: 'best-bar' }, bestFill, bestTxt);
  const top = h('div', { class: 'hud-top' }, sign.el, h('div', { class: 'hud-row' }, mult, score, fev), bestBar);
  const home = h('button', { class: 'icon-btn corner left', 'aria-label': 'Menu', onclick: () => { sfx.play('button'); onHome(); } }, icon('home', 28));
  const btns = {};
  const bar = h('div', { class: 'boosters' }, ...BOOSTERS.map((b) => {
    const n = h('span', { class: 'n' }, '0');
    const el = h('button', { class: 'boost', 'aria-label': b.id, onclick: () => onBooster(b.id) }, boosterIcon(b.id, 38), n);
    btns[b.id] = { el, n };
    return el;
  }));
  const wrap = h('div', { class: 'hud', style: 'position:absolute;inset:0;pointer-events:none' }, top, home, coins, bar);
  [home, bar, coins].forEach((e) => { e.style.pointerEvents = 'auto'; });
  const tossTag = h('div', { class: 'toss-tag', style: 'display:none' });
  wrap.append(tossTag);
  let banner = null;
  let shownScore = 0, scoreTarget = 0;
  let lit = new Array(6).fill(false), feverOn = false, almost = false, combo = 0;

  function fx(text, x, y, cls = '', rise = 70, dur = 0.9, size = 1) {
    const el = h('div', { class: 'fx ' + cls, style: `left:${x}px;top:${y}px` }, withCoins(text));
    wrap.append(el);
    // k eases the rise; t is plain time, so the text stays solid until the last quarter.
    tween({ dur: dur * CONFIG.text.float, ease: ease.outCubic, onUpdate: (k, t) => { el.style.transform = `translate(-50%, calc(-50% - ${k * rise}px)) scale(${size * (1 + 0.3 * Math.sin(Math.min(k * 4, 1) * Math.PI))})`; el.style.opacity = t > 0.75 ? (1 - t) / 0.25 : 1; } }).then(() => el.remove());
  }

  function setBoosters(save) {
    for (const b of BOOSTERS) {
      const { n } = btns[b.id];
      const c = save.boosters[b.id];
      n.className = 'n' + (c > 0 ? '' : ' price');
      n.replaceChildren(...(c > 0 ? [String(c)] : [coinIco(), String(CONFIG.prices[b.id])]));
    }
  }
  function setCoins(v) { coinsTxt.textContent = v; }

  function renderSign(popIdx = -1) {
    sign.el.classList.toggle('fever', feverOn);
    sign.set(feverOn ? lit.map(() => true) : lit, popIdx);
  }

  /** One letter to go: that letter beats on the sign until it is found. */
  function setAlmost(on) {
    if (on && !almost) { sfx.play('almost'); fx('One letter to go!', window.innerWidth / 2, window.innerHeight * 0.42, 'combo', 30, 1.8); }
    almost = on;
    sign.letters.forEach((l, i) => l.classList.toggle('wanted', on && !lit[i]));
  }

  /** How close this run is to her best. */
  function setBest(score, best) {
    bestBar.style.display = best > 0 ? '' : 'none';
    if (!(best > 0)) return;
    const k = Math.min(1, score / best), left = best - score;
    bestFill.style.width = k * 100 + '%';
    bestBar.classList.toggle('close', k >= CONFIG.juice.nearBest && left >= 0);
    bestBar.classList.toggle('beaten', left < 0);
    bestTxt.textContent = left < 0 ? '★ New best!' : k >= CONFIG.juice.nearBest ? `${(left + 1).toLocaleString()} to beat your best` : '';
  }

  async function flyLetter(b) {
    const view = getView();
    const from = view.screenPos(b.at, 0.8);
    const target = sign.letters[b.li].getBoundingClientRect();
    const tx = target.left + target.width / 2, ty = target.top + target.height / 2;
    const el = h('div', { class: 'fly', style: `left:${from.x}px;top:${from.y}px` }, b.letter);
    wrap.append(el);
    // floats up and grows, then slams into its place on the sign
    const big = b.last ? 2.8 : 2.2, hover = ty + 24 * big;   // big letters wait just under the sign, clear of the screen edge
    await tween({ dur: 0.6, ease: ease.inOutSine, onUpdate: (k) => {
      const x = from.x + (tx - from.x) * k, y = from.y + (hover - from.y) * k;
      el.style.left = x + 'px'; el.style.top = y + 'px';
      el.style.transform = `translate(-50%,-50%) scale(${1.2 + (big - 1.2) * k}) rotate(${k * 360}deg)`;
    } });
    await tween({ dur: 0.13, ease: ease.inQuad, onUpdate: (k) => { el.style.top = hover + (ty - hover) * k + 'px'; el.style.transform = `translate(-50%,-50%) scale(${big + (0.9 - big) * k})`; } });
    el.remove();
    lit[b.li] = true;
    sfx.play('stamp', { n: lit.filter(Boolean).length });
    sign.letters[b.li].classList.remove('wanted');
    renderSign(b.li);
    sign.el.classList.remove('thump'); void sign.el.offsetWidth; sign.el.classList.add('thump');
    if (b.last) {   // a beat to take it in, with light running along the finished word
      almost = false;
      sign.letters.forEach((l, i) => setTimeout(() => { l.classList.remove('flash'); void l.offsetWidth; l.classList.add('flash'); }, 120 + i * 60));
      await wait(0.35);
    }
  }

  return {
    el: wrap,
    show(v) { wrap.style.display = v ? '' : 'none'; },
    reset(save, best) {
      lit = new Array(6).fill(false); feverOn = false; shownScore = scoreTarget = 0; score.textContent = '0';
      mult.style.display = 'none'; fev.style.display = 'none';
      sign.el.classList.remove('warn', 'crit');
      setAlmost(false); setBest(0, best);
      renderSign(); setBoosters(save); setCoins(save.coins); this.disarm();
    },
    setBoosters, setCoins,
    arm(id) {
      this.disarm();
      btns[id].el.classList.add('armed');
      const hint = BOOSTERS.find((b) => b.id === id).hint;
      banner = h('div', { class: 'banner' }, hint, h('button', { onclick: () => onBooster(id) }, 'Cancel'));
      wrap.append(banner);
    },
    disarm() { Object.values(btns).forEach((b) => b.el.classList.remove('armed')); banner?.remove(); banner = null; },
    /** Label by the river while a plate can be tossed: null hides it, `over` means letting go now throws it in. */
    tossHint(at, over) {
      tossTag.style.display = at ? '' : 'none';
      if (!at) return;
      tossTag.textContent = over ? '🌊 Let go to toss!' : '🌊 Drag here to toss';
      tossTag.classList.toggle('over', over);
      tossTag.style.top = at.y + 'px';
    },
    toast: (t) => toast(wrap, t),
    /** Tapped a blocker or special plate: what it is and how to clear it. */
    tip(kind) { if (TWIST_INTRO[kind]) toast(wrap, TWIST_INTRO[kind]); },
    insets() { return { top: top.getBoundingClientRect().bottom + 6, bottom: window.innerHeight - bar.getBoundingClientRect().top + 4 }; },

    tick(dt) {
      if (shownScore !== scoreTarget) {
        shownScore += Math.max(1, Math.ceil((scoreTarget - shownScore) * Math.min(1, dt * 10)));
        if (shownScore > scoreTarget) shownScore = scoreTarget;
        score.textContent = shownScore.toLocaleString();
      }
    },

    /** React to a beat (runs alongside the view's animation). */
    async beat(b) {
      const view = getView();
      switch (b.type) {
        case 'complete': {
          combo = b.combo;
          const p = view.screenPos(b.at, 1.2);
          fx('+' + b.points.toLocaleString(), p.x, p.y, b.gold ? 'big' : '');
          const size = Math.min(1.5, 0.9 + b.combo * 0.1);
          if (b.combo >= 2) setTimeout(() => {
            if (document.body.classList.contains('comic')) {
              const w = BURSTS[Math.min(b.combo - 2, BURSTS.length - 1)];
              fx(`${w} x${b.combo}`, p.x, p.y - 50, 'burst b' + (b.combo % 3), 80, 1.1, size);
            } else fx(`x${b.combo} COMBO!`, p.x, p.y - 40, 'combo', 90, 1.1, size);
          }, 120);
          if (b.gold) setTimeout(() => fx('🦢 GOLDEN SWAN! +' + CONFIG.coins.gold, window.innerWidth / 2, window.innerHeight * 0.45, 'big', 60, 1.6), 200);
          sfx.play('coin');
          if (b.rare) setTimeout(() => fx(`✨ RARE CAKE! ${FLAVOUR[b.f].name} +${CONFIG.rare.coins} 🪙`, window.innerWidth / 2, window.innerHeight * 0.42, 'big', 60, 2), 250);
          if (b.bday) setTimeout(() => fx('🎂 Happy Birthday, Swizzy! 🎂', window.innerWidth / 2, window.innerHeight * 0.42, 'big', 60, 2), 250);
          if (b.rare || b.bday) sfx.play('tada');
          if (b.firstBake) this.toast(`New in your Cake Book: ${FLAVOUR[b.f].name}!`);
          break;
        }
        case 'letter':
          if (b.dup) { const p = view.screenPos(b.at, 1.2); fx('+' + CONFIG.coins.dupLetter + ' 🪙', p.x, p.y - 30); break; }
          await flyLetter(b);
          break;
        case 'fever':
          feverOn = b.on;
          renderSign();
          if (b.on) {
            fx('SWIZZY FEVER!', window.innerWidth / 2, window.innerHeight * 0.42, 'big', 40, 1.8);
            setTimeout(() => fx(`Multiplier x${b.mult} · +${b.coins} 🪙`, window.innerWidth / 2, window.innerHeight * 0.42 + 50, 'combo', 40, 1.6), 300);
            sfx.play('spelled');
          }
          break;
        case 'newBest': fx('★ NEW BEST! ★', window.innerWidth / 2, window.innerHeight * 0.6, 'big', 40, 1.8); break;
        case 'egg': {
          const cp = view.catScreenPos(b.who);
          if (combo < 2) fx(b.who === 'oreo' ? 'Mrrrp! 🐾' : 'ZOOMIES! ✨', cp.x, cp.y, 'combo', 50, 1.3);
          if (b.first) this.toast(`Stamp unlocked: ${STAMPS.find((s) => s.id === 'egg:' + b.who).name}!`);
          if (b.hat) setTimeout(() => this.toast('Oreo found a cake hat 🎩'), 1200);
          break;
        }
        case 'rescue': {
          const name = b.who === 'oreo' ? 'Oreo' : 'Pixie';
          fx(`🐾 ${name} to the rescue!`, window.innerWidth / 2, window.innerHeight * 0.42, 'big', 50, 1.8);
          break;
        }
        case 'happy': {
          const cp = view.catScreenPos(b.who);
          fx('💗 So happy! 💗', cp.x, cp.y, 'combo', 60, 1.6);
          this.toast(b.text);
          break;
        }
        case 'season':
          if (b.id === 'birthday') fx('🎂 Happy Birthday, Swizzy! 🎂', window.innerWidth / 2, window.innerHeight * 0.4, 'big', 40, 2.4);
          break;
        case 'love': await loveNote(wrap, b.n); break;
        case 'newFlavour': this.toast(`New cake joins: ${FLAVOUR[b.f].name}`); break;
        case 'twist': if (b.first) this.toast(TWIST_INTRO[b.kind]); break;
        case 'tileGone': {
          if (!b.coins) break;
          const p = view.screenPos(b.at, 1.0);
          fx((b.key ? '🔑 Unlocked! ' : b.kind === 'nap' ? 'Awake! ' : b.wild ? '🍨 Sundae! ' : '') + '+' + b.coins + ' 🪙', p.x, p.y, 'combo', 50, 1.3);
          break;
        }
        case 'rushWin': { const p = view.screenPos(b.at, 1.2); fx(`🦢 Rush order! +${b.coins} 🪙`, p.x, p.y - 30, 'big', 50, 1.5); break; }
        case 'toss': { const p = view.riverPos(); setTimeout(() => fx('Splash!', p.x, p.y, 'combo', 40, 0.9), 200); break; }
        case 'reload': { const p = view.screenPos(b.at, 1.0); fx(`2nd layer! +${b.coins} 🪙`, p.x, p.y - 20, 'combo', 50, 1.2); break; }
        case 'cherry': if (b.points) { const p = view.screenPos(b.at, 1.0); fx('🍒 POP! +' + b.points, p.x, p.y, 'combo', 50, 1.2); } break;
        case 'resume':   // an easy board she left earlier
          lit = b.lit; feverOn = b.fever > 0; renderSign();
          shownScore = scoreTarget = b.score; score.textContent = b.score.toLocaleString();
          break;
        case 'state': {
          scoreTarget = b.score;
          setCoins(b.coins);
          setBoosters({ boosters: b.boosters });
          mult.style.display = b.mult > 1 ? '' : 'none';
          mult.textContent = 'x' + b.mult;
          fev.style.display = b.fever > 0 ? '' : 'none';
          fev.textContent = `FEVER · ${b.fever} moves`;
          if (!feverOn) { lit = b.lit; renderSign(); setAlmost(lit.filter(Boolean).length === 5); }
          setBest(b.score, b.best);
          sign.el.classList.toggle('warn', b.fill >= CONFIG.danger.warn && b.fill < CONFIG.danger.crit);
          sign.el.classList.toggle('crit', b.fill >= CONFIG.danger.crit);
          break;
        }
      }
    },
  };
}
