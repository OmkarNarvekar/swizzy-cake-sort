// The letter on the start screen: a sealed envelope that opens into a note with a present inside.
import { h, coinIco, catFace } from './dom.js';
import { boosterIcon } from './icons.js';
import { sfx } from '../core/audio.js';
import { rain } from './casino/kit.js';

/** gift: see game/gifts.js. onCollect() pays it and returns whether it did. Returns { close } for when another tab collects first. */
export function openLetter(root, { gift, reduceMotion, onCollect, onClose }) {
  let done = false;
  const cat = (who, name) => h('img', { src: catFace(who), alt: name });
  const collect = h('button', { class: 'btn', onclick: () => {
    if (done) return;
    if (onCollect()) { sfx.play('win', { big: true }); if (!reduceMotion) rain(root, 30); }
    close();
  } }, 'Collect ', coinIco());
  const paper = h('div', { class: 'lt-paper' },
    h('h2', {}, 'Dear Baker,'),
    ...gift.text.map((t) => h('p', {}, t)),
    h('div', { class: 'lt-gold' }, coinIco(), ' ' + gift.coins.toLocaleString('en-US') + ' gold',
      gift.boosters && h('div', { class: 'lt-boost' }, ...['hammer', 'shuffle', 'swap', 'swan', 'avalanche'].map((id) => boosterIcon(id, 34)), h('div', {}, '+' + gift.boosters + ' of every booster'))),
    h('p', {}, gift.bye),
    h('div', { class: 'lt-sign' }, cat('oreo', 'Oreo'), h('span', {}, 'Love, Oreo & Pixie'), cat('pixie', 'Pixie')),
    collect);
  const envelope = h('button', { class: 'lt-env', 'aria-label': 'Open the letter', onclick: open },
    h('span', { class: 'lt-flap' }), h('span', { class: 'lt-front' }), h('span', { class: 'lt-seal' }, '🐾'));
  const hint = h('div', { class: 'lt-hint' }, 'A letter for you! Tap to open');
  const el = h('div', { class: 'letter' + (reduceMotion ? ' calm' : ''), role: 'dialog', 'aria-label': 'A letter for you' }, envelope, hint);
  root.append(el);

  function open() {
    if (envelope.disabled) return;
    envelope.disabled = true;
    sfx.unlock(); sfx.play('swoosh');
    el.classList.add('open');
    setTimeout(() => { if (done) return; el.replaceChildren(paper); sfx.play('tada'); collect.focus({ preventScroll: true }); }, reduceMotion ? 0 : 520);
  }
  function close() {
    if (done) return;
    done = true;
    el.classList.add('out');
    setTimeout(() => el.remove(), reduceMotion ? 0 : 260);
    onClose?.();
  }
  return { close };
}
