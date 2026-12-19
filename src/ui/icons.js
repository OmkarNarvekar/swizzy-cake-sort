// Hand-drawn kitchen-tool booster icons (inline SVG, no files).
// Smash = rolling pin, Shuffle = whisk, Swap = two plates trading places.
const INK = '#3a2622';
const SVG = {
  hammer: `<svg viewBox="0 0 48 48"><g stroke="${INK}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" transform="rotate(-35 24 24)">
    <rect x="3" y="20.5" width="8" height="7" rx="3.5" fill="#c8814a"/><rect x="37" y="20.5" width="8" height="7" rx="3.5" fill="#c8814a"/>
    <rect x="10" y="15" width="28" height="18" rx="7" fill="#f2b872"/>
    <path d="M14 20 h18" stroke="#fff3dc" stroke-width="2.4" fill="none"/>
    <circle cx="30" cy="27" r="1.3" fill="#fff" stroke="none"/><circle cx="18" cy="26" r="1" fill="#fff" stroke="none"/></g></svg>`,
  shuffle: `<svg viewBox="0 0 48 48"><g stroke="${INK}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" transform="rotate(30 24 24)">
    <path d="M24 26 C12 20 13 4 24 3 C35 4 36 20 24 26 Z" fill="#dff3ff"/>
    <path d="M24 26 C17 20 18 6 24 3 C30 6 31 20 24 26" fill="none" stroke="#7fb8d9"/>
    <path d="M24 26 V3" stroke="#7fb8d9" fill="none"/>
    <path d="M24 26 C12 20 13 4 24 3 C35 4 36 20 24 26 Z" fill="none"/>
    <rect x="20" y="25" width="8" height="19" rx="4" fill="#ff5c8a"/>
    <path d="M22.5 30 v9" stroke="#ffd0de" fill="none"/></g></svg>`,
  swap: `<svg viewBox="0 0 48 48"><g stroke="${INK}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
    <ellipse cx="13" cy="31" rx="10" ry="5.5" fill="#f3e2c4"/><ellipse cx="13" cy="30" rx="5" ry="2.4" fill="#ff8fb1"/>
    <ellipse cx="35" cy="17" rx="10" ry="5.5" fill="#f3e2c4"/><ellipse cx="35" cy="16" rx="5" ry="2.4" fill="#8fe3c0"/>
    <path d="M9 21 C10 11 19 8 25 10" fill="none" stroke="#3fa9e0" stroke-width="3.4"/><path d="M22 6 l4 4 -5 3" fill="none" stroke="#3fa9e0" stroke-width="3.4"/>
    <path d="M39 27 C38 37 29 40 23 38" fill="none" stroke="#ff5c8a" stroke-width="3.4"/><path d="M26 42 l-4 -4 5 -3" fill="none" stroke="#ff5c8a" stroke-width="3.4"/></g></svg>`,
  swan: `<svg viewBox="0 0 48 48"><g stroke="${INK}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
    <path d="M4 38 Q24 44 44 38" fill="none" stroke="#3fa9e0" stroke-width="3.4"/>
    <path d="M8 30 Q11 39 24 38 Q37 37 38 27 Q31 31 26 28 Q30 21 28 14 Q26 7 19 8 Q13 10 16 16 L21 14 Q24 17 21 24 Q13 23 8 30 Z" fill="#fff"/>
    <path d="M16 16 L11 18 L16 13" fill="#ff9a3c"/><circle cx="19.5" cy="11.5" r="1.2" fill="${INK}" stroke="none"/>
    <ellipse cx="38" cy="13" rx="6" ry="3.4" fill="#ffe0a8"/><path d="M32 12 h12" stroke="#ff8fb1" stroke-width="2.6"/></g></svg>`,
  avalanche: `<svg viewBox="0 0 48 48"><g stroke="${INK}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
    <g transform="translate(-6 10) scale(.62)"><path d="M10 20 L13 6 L21 15 Q24 14 27 15 L35 6 L38 20 Q41 36 24 37 Q7 36 10 20 Z" fill="#232228"/><circle cx="19" cy="24" r="2.4" fill="#fff" stroke="none"/><circle cx="29" cy="24" r="2.4" fill="#fff" stroke="none"/></g>
    <g transform="translate(22 10) scale(.62)"><path d="M10 20 L13 6 L21 15 Q24 14 27 15 L35 6 L38 20 Q41 36 24 37 Q7 36 10 20 Z" fill="#e8893a"/><circle cx="19" cy="24" r="2.4" fill="${INK}" stroke="none"/><circle cx="29" cy="24" r="2.4" fill="${INK}" stroke="none"/></g>
    <g transform="translate(7 -1) scale(.7)"><path d="M10 20 L13 6 L21 15 Q24 14 27 15 L35 6 L38 20 Q41 36 24 37 Q7 36 10 20 Z" fill="#fff6e8"/><circle cx="19" cy="23" r="2.4" fill="${INK}" stroke="none"/><circle cx="29" cy="23" r="2.4" fill="${INK}" stroke="none"/><path d="M21 29 Q24 32 27 29" fill="none"/></g></g></svg>`,
};
// UI icons in the same chunky, ink-outlined style.
const S = (inner) => `<svg viewBox="0 0 48 48"><g stroke="${INK}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${inner}</g></svg>`;
const UI = {
  home: S(`<path d="M7 23 L24 8 L41 23" fill="none" stroke-width="3.2"/><path d="M11 21 V40 H37 V21" fill="#ffe7c9"/>
    <path d="M9 22 Q14 27 19 22 Q24 27 29 22 Q34 27 39 22" fill="none" stroke="#ff5c8a" stroke-width="3.4"/>
    <rect x="20" y="28" width="9" height="12" rx="4" fill="#c8814a"/><circle cx="33" cy="9" r="0" fill="none"/>
    <path d="M31 10 V5 h4 V14" fill="#ff8fb1"/>`),
  gear: S(`<path d="M24 5 l4 5 6-2 1 6 6 2-3 5 3 5-6 2-1 6-6-2-4 5-4-5-6 2-1-6-6-2 3-5-3-5 6-2 1-6 6 2 z" fill="#8fd3ff"/>
    <circle cx="24" cy="24" r="7" fill="#fff6e8"/><circle cx="24" cy="24" r="2.4" fill="#ff5c8a" stroke="none"/>`),
  back: S(`<path d="M28 10 L14 24 L28 38" fill="none" stroke-width="5.5"/><path d="M28 10 L14 24 L28 38" fill="none" stroke="#fff6e8" stroke-width="1.6"/><path d="M15 24 H38" fill="none" stroke-width="5.5"/>`),
  play: S(`<path d="M15 9 L39 24 L15 39 Z" fill="#fff" stroke="none"/>`),
  cake: S(`<path d="M8 22 L40 22 L40 38 Q24 42 8 38 Z" fill="#ffe0a8"/><path d="M8 22 Q24 26 40 22 L40 28 Q36 32 33 28 Q29 33 25 28 Q21 33 17 28 Q13 32 8 28 Z" fill="#ff8fb1"/>
    <rect x="22" y="9" width="4" height="12" rx="1.5" fill="#8fd3ff"/><path d="M24 3 Q28 7 24 9 Q20 7 24 3 Z" fill="#ffc93c"/>`),
  diary: S(`<rect x="6" y="10" width="36" height="32" rx="6" fill="#fff6e8"/><path d="M6 19 H42 V16 Q42 10 36 10 H12 Q6 10 6 16 Z" fill="#ff5c8a"/>
    <path d="M15 6 V14 M33 6 V14" fill="none" stroke-width="3.4"/>
    <path d="M24 28 C24 25 19 25 19 29 C19 32 24 35 24 35 C24 35 29 32 29 29 C29 25 24 25 24 28 Z" fill="#ff8fb1"/>
    <circle cx="12.5" cy="25" r="1.6" fill="#3a2622" stroke="none"/><circle cx="35.5" cy="25" r="1.6" fill="#3a2622" stroke="none"/><circle cx="12.5" cy="35" r="1.6" fill="#3a2622" stroke="none"/><circle cx="35.5" cy="35" r="1.6" fill="#3a2622" stroke="none"/>`),
  book: S(`<path d="M24 12 Q15 7 6 10 V38 Q15 35 24 40 Q33 35 42 38 V10 Q33 7 24 12 Z" fill="#fff6e8"/><path d="M24 12 V40" fill="none"/>
    <path d="M11 17 Q15 16 19 18 M11 23 Q15 22 19 24" fill="none" stroke="#c8a98a"/><circle cx="33" cy="21" r="5" fill="#ff8fb1"/><path d="M29 30 Q33 27 37 30" fill="none" stroke="#c8a98a"/>`),
  trophy: S(`<path d="M14 7 H34 V18 Q34 30 24 30 Q14 30 14 18 Z" fill="#ffc93c"/><path d="M14 11 Q6 11 7 18 Q8 24 15 24 M34 11 Q42 11 41 18 Q40 24 33 24" fill="none"/>
    <path d="M24 30 V36" fill="none"/><rect x="15" y="36" width="18" height="6" rx="2" fill="#c8814a"/><path d="M19 12 V19" fill="none" stroke="#fff3b0"/>`),
  shop: S(`<path d="M8 18 H40 L37 40 H11 Z" fill="#ffe7c9"/><path d="M16 18 Q16 6 24 6 Q32 6 32 18" fill="none"/>
    <path d="M8 18 H40 L39 24 Q35 28 31.5 24 Q28 28 24 24 Q20 28 16.5 24 Q13 28 9 24 Z" fill="#ff5c8a"/><circle cx="24" cy="32" r="3.5" fill="#8fe3c0"/>`),
  hanger: S(`<path d="M24 14 Q24 8 29 9 Q33 11 30 15 Q27 17 24 18 L7 32 Q5 35 9 35 H39 Q43 35 41 32 L24 18" fill="#ffe7c9"/>`),
  dice: S(`<rect x="8" y="8" width="32" height="32" rx="8" fill="#fff"/><circle cx="17" cy="17" r="3" fill="#2a2140" stroke="none"/><circle cx="31" cy="31" r="3" fill="#2a2140" stroke="none"/><circle cx="24" cy="24" r="3" fill="#2a2140" stroke="none"/><circle cx="31" cy="17" r="3" fill="#2a2140" stroke="none"/><circle cx="17" cy="31" r="3" fill="#2a2140" stroke="none"/>`),
  paw: S(`<ellipse cx="24" cy="30" rx="9" ry="8" fill="#ff8fb1"/><circle cx="13" cy="20" r="4" fill="#ff8fb1"/><circle cx="20" cy="13" r="4" fill="#ff8fb1"/><circle cx="28" cy="13" r="4" fill="#ff8fb1"/><circle cx="35" cy="20" r="4" fill="#ff8fb1"/>`),
  swan: S(`<path d="M9 30 Q12 41 26 40 Q40 39 41 28 Q33 33 27 29 Q31 22 29 15 Q27 7 20 8 Q14 10 17 16 L22 14 Q25 17 22 25 Q14 24 9 30 Z" fill="#fff"/>
    <path d="M17 16 L12 18 L17 13" fill="#ff9a3c"/><circle cx="20.5" cy="11.5" r="1.2" fill="${INK}" stroke="none"/>`),
};
/** A themed UI icon (home, gear, back, play, cake, book, trophy, shop, swan). */
export function icon(name, size = 24) {
  const s = document.createElement('span');
  s.className = 'uico';
  s.style.cssText = `display:inline-block;width:${size}px;height:${size}px;line-height:0;vertical-align:-0.2em`;
  s.innerHTML = UI[name] || '';
  return s;
}

/** Returns an element showing the booster's icon. */
export function boosterIcon(id, size = 34) {
  const s = document.createElement('span');
  s.className = 'bico';
  s.style.cssText = `display:inline-block;width:${size}px;height:${size}px;line-height:0`;
  s.innerHTML = SVG[id] || '';
  return s;
}
