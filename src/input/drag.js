// Pointer input on the 3D stage. Calls handlers with screen-space px.
export function attachInput(el, { down, move, up }) {
  let active = null;
  el.addEventListener('pointerdown', (e) => {
    if (active !== null) return;
    active = e.pointerId;
    el.setPointerCapture?.(e.pointerId);
    down(e.clientX, e.clientY);
    e.preventDefault();
  }, { passive: false });
  el.addEventListener('pointermove', (e) => { if (e.pointerId === active) move(e.clientX, e.clientY); }, { passive: true });
  const end = (e) => { if (e.pointerId !== active) return; active = null; up(e.clientX, e.clientY); };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  // stop iOS double-tap zoom / long-press menus
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });
}
