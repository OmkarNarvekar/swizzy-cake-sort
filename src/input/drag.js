// Pointer input on the 3D stage. Calls handlers with screen-space px.
// up's third argument is true when the touch was taken away (swiping to the Home Screen, a call): undo, don't act.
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
  const end = (e) => { if (e.pointerId !== active) return; active = null; up(e.clientX, e.clientY, e.type === 'pointercancel'); };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  // Leaving the app mid-touch may never send an end event, which would leave the stage deaf to new touches.
  document.addEventListener('visibilitychange', () => { if (document.hidden && active !== null) { active = null; up(0, 0, true); } });
  // stop iOS double-tap zoom / long-press menus
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });
}
