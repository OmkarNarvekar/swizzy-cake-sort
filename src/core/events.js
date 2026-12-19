// Tiny event bus. Decouples game, view and UI.
export function createBus() {
  const map = new Map();
  return {
    on(type, fn) { (map.get(type) || map.set(type, new Set()).get(type)).add(fn); return () => this.off(type, fn); },
    off(type, fn) { map.get(type)?.delete(fn); },
    emit(type, payload) { map.get(type)?.forEach((fn) => fn(payload)); },
  };
}
