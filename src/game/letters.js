// The SWIZZY sign state. Letters are tracked by index so the two Zs are separate.
export const WORD = 'SWIZZY';

export function createLetters() {
  let lit = new Array(WORD.length).fill(false);
  return {
    get lit() { return lit.slice(); },
    unlit: () => lit.map((l, i) => (l ? -1 : i)).filter((i) => i >= 0),
    /** @returns {{ ok: boolean, spelled: boolean }} */
    light(i) {
      if (lit[i]) return { ok: false, spelled: false };
      lit[i] = true;
      return { ok: true, spelled: lit.every(Boolean) };
    },
    reset() { lit = lit.map(() => false); },
  };
}
