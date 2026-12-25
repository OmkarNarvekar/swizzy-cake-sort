// Settings: a cosy kitchen screen. The secret trapdoor lives in its floorboards.
import { h, coinIco } from './dom.js';
import { icon } from './icons.js';
import { sfx } from '../core/audio.js';
import { confirmPanel } from './panels.js';
import { THEMES } from '../view/three/ThreeView.js';
import { SCENE_PRICES } from '../content/cosmetics.js';

export const STYLES = [
  { id: 'cel3d', name: 'Cel 3D', ready: true },
  { id: 'comic', name: 'Comic', ready: true },
];
export const VERSION = '1.1';

export function createSettings(root, { getSave, persist, onBack, onSecret, onReset, onChange, onDress }) {
  const s = () => getSave().settings;

  const toggle = (key, label, sub) => {
    const sw = h('button', { class: 'switch', role: 'switch', 'aria-label': label, onclick: () => { s()[key] = !s()[key]; apply(); sfx.play('button'); } }, h('i'));
    return { key, sw, el: h('div', { class: 'set-row' }, h('div', {}, label, sub ? h('small', {}, sub) : null), sw) };
  };
  const sound = toggle('sfx', 'Sound effects');
  const motion = toggle('reduceMotion', 'Reduce motion', 'Less shake, spin & confetti');
  const easy = toggle('easy', 'Easy mode', 'Just cakes: no blockers, surprises or yellow cakes, and you can toss any plate into the river. Your board is saved when you leave. Starts with your next run.');
  const vol = h('input', { type: 'range', min: '0', max: '100', class: 'slider' });
  vol.addEventListener('input', () => { s().volume = vol.value / 100; apply(false); });
  vol.addEventListener('change', () => sfx.play('coin'));
  const styleBtns = STYLES.map((st) => h('button', {
    class: 'seg', disabled: !st.ready,
    onclick: () => { if (!st.ready || s().style === st.id) return; s().style = st.id; apply(); sfx.play('button'); setTimeout(() => location.reload(), 250); },
  }, st.name, st.ready ? null : h('small', {}, 'soon')));

  // Scene: one button showing the current scene; opens a scrollable picker of every scene
  const sceneSw = h('span', { class: 'scene-sw' }), sceneName = h('span', { class: 'scene-nm' });
  const sceneBtn = h('button', { class: 'scene-btn', onclick: () => { sfx.play('button'); openPicker(); } }, sceneSw, sceneName, h('span', { class: 'scene-go' }, 'Change ›'));
  function openPicker() {
    const owned = getSave().cosmetics?.owned || {};
    const note = h('div', { class: 'sp-note' });
    const ids = Object.keys(THEMES).sort((a, b) => {
      const oa = !THEMES[a].premium || owned['scene:' + a], ob = !THEMES[b].premium || owned['scene:' + b];
      return (ob ? 1 : 0) - (oa ? 1 : 0) || (SCENE_PRICES[a] || 0) - (SCENE_PRICES[b] || 0);
    });
    const grid = h('div', { class: 'sp-grid' }, ...ids.map((id) => {
      const th = THEMES[id], have = !th.premium || owned['scene:' + id], on = s().theme === id;
      return h('button', { class: 'sp-card' + (on ? ' on' : '') + (have ? '' : ' locked'), onclick: () => {
        if (!have) { sfx.play('clear'); note.textContent = `${th.name} is in the Shop → World → Scenes`; return; }
        s().theme = id; apply(); sfx.play('whee'); close();
      } }, h('span', { class: 'sp-art', style: `background:${th.css}` }, have ? (on ? '✓' : '') : '🔒'), h('span', { class: 'sp-nm' }, th.name), have ? null : h('small', {}, coinIco(), ' ' + (SCENE_PRICES[id] || 0).toLocaleString()));
    }));
    const wrap = h('div', { class: 'scene-picker' }, h('div', { class: 'sp-sheet' },
      h('div', { class: 'sp-head' }, h('h3', {}, 'Choose a scene'), h('button', { class: 'icon-btn', 'aria-label': 'Close', onclick: () => { sfx.play('button'); close(); } }, '✕')),
      note, grid));
    wrap.addEventListener('pointerdown', (e) => { if (e.target === wrap) close(); });
    function close() { wrap.remove(); }
    el.append(wrap);
  }

  // trapdoor in the floorboards: tap 3 times
  const door = h('div', { class: 'floor-door', 'aria-hidden': 'true' }, h('span', { class: 'ring' }));
  let taps = 0, timer = 0;
  door.addEventListener('pointerdown', (e) => {
    e.stopPropagation(); sfx.unlock();
    taps++; clearTimeout(timer);
    timer = setTimeout(() => { taps = 0; door.className = 'floor-door'; }, 1500);
    sfx.play('knock');
    door.classList.remove('knock'); void door.offsetWidth; door.classList.add('knock');
    if (taps >= 3) {
      taps = 0; clearTimeout(timer);
      setTimeout(() => { sfx.play('creak'); door.className = 'floor-door open'; }, 260);
      setTimeout(() => { door.className = 'floor-door'; onSecret(); }, 900);
    }
  });

  const el = h('div', { class: 'screen kitchen' },
    h('div', { class: 'k-window' }, h('div', { class: 'k-moon' })),
    h('div', { class: 'k-shelf' }, h('span', {}, '🫙'), h('span', {}, '🍯'), h('span', {}, '🧁'), h('span', {}, '🥛'), h('span', {}, '🫖')),
    h('button', { class: 'icon-btn corner left', 'aria-label': 'Back', onclick: () => { sfx.play('button'); onBack(); } }, icon('back', 26)),
    h('div', { class: 'k-card' },
      h('h2', {}, icon('gear', 30), ' Settings'),
      h('button', { class: 'btn dress-btn', onclick: () => { sfx.play('button'); onDress?.(); } }, icon('hanger', 26), ' Dressing room', h('small', {}, 'Oreo & Pixie')),
      easy.el,
      h('div', { class: 'set-label' }, 'Art style'),
      h('div', { class: 'segs' }, ...styleBtns),
      h('div', { class: 'set-label' }, 'Scene'),
      sceneBtn,
      sound.el,
      h('div', { class: 'set-row' }, h('div', {}, 'Volume'), vol),
      motion.el,
      h('div', { class: 'set-label' }, 'Credits'),
      h('div', { class: 'credits' },
        h('div', {}, 'Made with 💗 for ', h('b', {}, 'Swizzy')),
        h('div', {}, 'Starring ', h('b', {}, 'Oreo'), ' & ', h('b', {}, 'Pixie')),
        h('div', {}, 'Swans courtesy of ', h('b', {}, 'Omi'), ' 🦢'),
        h('small', {}, `Built with Three.js · v${VERSION}`)),
      h('button', { class: 'btn light small danger', onclick: async () => {
        sfx.play('button');
        if (!(await confirmPanel(root, 'Reset all progress? Coins, records and Cake Book will be wiped.', 'Reset', 'Keep'))) return;
        if (await confirmPanel(root, 'Really sure? This can’t be undone. 🙀', 'Yes, wipe it', 'No, keep it')) onReset();
      } }, 'Reset progress'),
    ),
    h('div', { class: 'k-counter' }),
    h('div', { class: 'k-floor' }, h('div', { class: 'door-hole' }, door)),
  );

  function apply(save = true) {
    const st = s();
    for (const t of [easy, sound, motion]) { t.sw.classList.toggle('on', !!st[t.key]); t.sw.setAttribute('aria-checked', String(!!st[t.key])); }
    vol.value = Math.round(st.volume * 100);
    styleBtns.forEach((b, i) => b.classList.toggle('on', STYLES[i].id === st.style));
    const th = THEMES[st.theme] || THEMES.sunset;
    sceneSw.style.background = th.css; sceneName.textContent = th.name;
    onChange(st);
    if (save) persist();
  }

  root.append(el);
  return { el, show(v) { el.style.display = v ? '' : 'none'; if (v) apply(false); } };
}
