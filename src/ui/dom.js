// Tiny DOM helpers + shared art (neon sign, coin icon, cat faces).
import { WORD } from '../game/letters.js';
import { sfx } from '../core/audio.js';
import { CONFIG } from '../content/config.js';

export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') el.className = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  return el;
}

export const coinIco = () => h('span', { class: 'coin-ico' });
/** Text with every 🪙 swapped for the game's own coin icon (so coins look the same everywhere). */
export const withCoins = (text) => String(text).split('🪙').flatMap((part, i) => (i ? [coinIco(), part] : [part]));

/** Neon SWIZZY sign. lit: boolean[6] */
export function createSign(lit = new Array(6).fill(true)) {
  const el = h('div', { class: 'sign' }, ...WORD.split('').map((ch, i) => h('span', { class: 'l c' + (i % 3) + (lit[i] ? ' on' : '') }, ch)));
  // Tap the sign: arcade jingle and a chase of lights across the letters.
  el.addEventListener('pointerdown', () => {
    sfx.unlock(); sfx.play('sign');
    [...el.children].forEach((l, i) => setTimeout(() => { l.classList.remove('flash'); void l.offsetWidth; l.classList.add('flash'); }, i * 55));
  });
  return {
    el,
    letters: [...el.children],
    set(litArr, popIdx = -1) {
      this.letters.forEach((l, i) => {
        l.classList.toggle('on', !!litArr[i]);
        if (i === popIdx) { l.classList.remove('pop'); void l.offsetWidth; l.classList.add('pop'); }
      });
    },
  };
}

const faceCache = {};
/** Draws Oreo (tuxedo) or Pixie (ginger & white with a little dark patch) as a data URL. */
export function catFace(who) {
  if (faceCache[who]) return faceCache[who];
  const c = document.createElement('canvas'); c.width = c.height = 160;
  const x = c.getContext('2d');
  const fur = who === 'oreo' ? '#26252b' : '#ec8d3e';
  const ell = (cx, cy, rx, ry, col) => { x.fillStyle = col; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); x.fill(); };
  // ears
  const ear = (sx, col) => { x.fillStyle = col; x.beginPath(); x.moveTo(80 + sx * 22, 52); x.lineTo(80 + sx * 54, 16); x.lineTo(80 + sx * 58, 66); x.fill(); };
  ear(-1, who === 'pixie' ? '#2e1f16' : fur); ear(1, fur);
  x.fillStyle = '#ffb3c1';
  [-1, 1].forEach((sx) => { x.beginPath(); x.moveTo(80 + sx * 30, 52); x.lineTo(80 + sx * 50, 28); x.lineTo(80 + sx * 50, 58); x.fill(); });
  ell(80, 88, 60, 52, fur);
  if (who === 'pixie') ell(118, 70, 16, 12, '#3a2618');
  ell(80, 110, 34, 24, '#fffaf3');
  ell(80, 66, 9, 20, '#fffaf3');
  // eyes
  [-1, 1].forEach((sx) => { ell(80 + sx * 24, 82, 10, 12, '#1b1b22'); ell(80 + sx * 24 + 3, 78, 3.5, 3.5, '#fff'); });
  ell(80, 100, 6, 4.5, '#ff8fa3');
  x.strokeStyle = '#1b1b22'; x.lineWidth = 3; x.lineCap = 'round';
  x.beginPath(); x.moveTo(80, 104); x.quadraticCurveTo(72, 114, 66, 108); x.moveTo(80, 104); x.quadraticCurveTo(88, 114, 94, 108); x.stroke();
  x.strokeStyle = who === 'oreo' ? '#ddd' : '#fff'; x.lineWidth = 2;
  [-1, 1].forEach((sx) => [0, 1].forEach((k) => { x.beginPath(); x.moveTo(80 + sx * 34, 104 + k * 6); x.lineTo(80 + sx * 66, 98 + k * 12); x.stroke(); }));
  return (faceCache[who] = c.toDataURL());
}

/** Message bubble. Several stack up instead of covering each other, and longer ones stay longer. */
export function toast(root, text) {
  const T = CONFIG.text, ui = root.closest('#ui') || root;
  let stack = ui.querySelector(':scope > .toasts');
  if (!stack) ui.append(stack = h('div', { class: 'toasts' }));
  [...stack.children].find((x) => x.dataset.text === text)?.remove();   // same message again: just restart it
  while (stack.children.length >= T.maxBubbles) stack.firstChild.remove();
  const secs = Math.min(T.bubbleMax, Math.max(T.bubbleMin, text.length * T.perChar));
  const t = h('div', { class: 'toast', 'data-text': text, style: `animation-duration:${secs}s` }, withCoins(text));
  t.addEventListener('animationend', () => t.remove());
  stack.append(t);
}
