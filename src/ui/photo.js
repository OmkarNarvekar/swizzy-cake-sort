// Photo mode: snap the dressing room as a little polaroid, then share or save it.
import { h } from './dom.js';
import { modal } from './panels.js';
import { sfx } from '../core/audio.js';

/** shot = { canvas, w, h } from view.grab(); top/bottom = UI insets (CSS px) to crop away. */
export function takePhoto(root, shot, { top, bottom, caption }) {
  // flash + shutter
  const fl = h('div', { class: 'photo-flash' });
  root.append(fl); setTimeout(() => fl.remove(), 500);
  sfx.play('tick'); setTimeout(() => sfx.play('pop'), 60);

  const src = shot.canvas, k = src.width / shot.w;
  const visH = Math.max(50, shot.h - top - bottom) * k;
  const side = Math.min(src.width, visH);
  const sx = (src.width - side) / 2, sy = top * k + (visH - side) / 2;

  const W = 1080, P = 56, IMG = W - P * 2, H = IMG + P + 230;
  const out = document.createElement('canvas'); out.width = W; out.height = H;
  const x = out.getContext('2d');
  x.fillStyle = '#fffdf8'; x.fillRect(0, 0, W, H);
  x.drawImage(src, sx, sy, side, side, P, P, IMG, IMG);
  x.strokeStyle = 'rgba(0,0,0,.08)'; x.lineWidth = 4; x.strokeRect(P, P, IMG, IMG);
  x.textAlign = 'center'; x.fillStyle = '#e0145a';
  x.font = '900 64px "Baloo 2", "Arial Rounded MT Bold", system-ui, sans-serif';
  x.fillText(caption, W / 2, P + IMG + 105);
  x.fillStyle = '#b06a8a'; x.font = '800 34px system-ui, sans-serif';
  x.fillText(new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }) + '  ·  Swizzy Cake Sort', W / 2, P + IMG + 165);
  const url = out.toDataURL('image/png');

  const note = h('div', { class: 'note', style: 'font-size:12px' }, 'Tip: press and hold the photo to save it too.');
  async function share() {
    sfx.play('button');
    try {
      const blob = await new Promise((r) => out.toBlob(r, 'image/png'));
      const file = new File([blob], 'oreo-and-pixie.png', { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: caption }); return; }
      const a = h('a', { href: URL.createObjectURL(blob), download: 'oreo-and-pixie.png' });
      document.body.append(a); a.click(); a.remove();
    } catch { /* cancelled */ }
  }
  let close;
  const panel = h('div', { class: 'panel photo-panel' },
    h('img', { class: 'photo-img', src: url, alt: caption }), note,
    h('div', { class: 'btns', style: 'margin-top:10px' },
      h('button', { class: 'btn mint', onclick: share }, '📤 Save / Share'),
      h('button', { class: 'btn light', onclick: () => { sfx.play('button'); close(); } }, 'Done')));
  setTimeout(() => { close = modal(root, panel, () => {}); }, 250);
}
