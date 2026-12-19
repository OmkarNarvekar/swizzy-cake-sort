# Swizzy Cake Sort Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A cute, addictive 3D cake-sorting game for iPhone/iPad Safari with a neon SWIZZY sign scoreboard, Oreo and Pixie the cats, and a secret slot machine.

**Architecture:** The game rules are pure JS (`src/game/`). They return lists of "beats", which a swappable renderer (`src/view/three/`) animates. The UI is made of DOM/CSS overlays (`src/ui/`) shared across renderers. All tuning lives in data files (`src/content/`).

**Tech Stack:**
- Plain HTML and ES modules, with no build step.
- Three.js, vendored at `vendor/three.module.min.js` (taken from the npm package `three`).
- WebAudio for sound, localStorage for saves, and a PWA manifest plus service worker.

**Spec:** `docs/superpowers/specs/2026-12-19-swizzy-cake-sort-design.md`

## Global Constraints
- Omi's rule: **no test runs until the very end, and ask Omi before running them.** Effort goes to fun and polish. There's no per-task test-driven development.
- It must work in iOS Safari, in portrait. Use pointer events, block page scroll and zoom, respect the safe area, cap the device pixel ratio at 2.
- `src/game/` must not import the DOM, three.js, or anything timing-based.
- Cat names: **Oreo** (tuxedo, black and white) and **Pixie** (ginger and white).
- The board is 4 columns × 5 rows, plates hold 6 slices, and the tray holds 3 plates.
- Save key: `swizzy.save.v1`.

## Review Focus
1. **Merge cascade loops forever** when two plates keep trading slices. Expected behaviour: resolution always ends. Slices only move toward the plate holding more of that flavour, and ties go to a fixed choice, so the loop has a bounded number of iterations.
2. **Dropping a plate on a full cell or off the board** should send the plate back to the tray with a bounce.
3. **iOS Safari audio** stays silent until the first tap. The audio context should be unlocked on the first pointerdown.
4. **Closing the tab mid-run.** Coins and best score are saved as they're earned, so nothing is lost. An unfinished run may be lost, which is fine.
5. **Slot spin refill when the phone sleeps.** The refill is computed from saved timestamps, not timers.

The final test task (Task 9) covers 1, 2 and 5 at the logic level.

---

### Task 1: Scaffold, core, and content
**Files:**
- Create: `index.html`, `styles.css`, `manifest.webmanifest`, `sw.js`, `icon.svg`, `vendor/three.module.min.js`
- Create: `src/core/{events,tween,rng,storage,audio}.js`
- Create: `src/content/{config,flavours,slot}.js`

**Produces:**
- `createBus() → {on(type, fn), off(type, fn), emit(type, payload)}`
- `tween({from, to, dur, ease, onUpdate}) → Promise`, plus an `ease` map (`outBack`, `outElastic`, `inOutSine`, `outQuad`)
- `createRng(seed:number) → () => float`, plus `dailySeed(date) → number`
- `loadSave() → Save`, `saveSave(save)`, `defaultSave()`
- `sfx.play(name)`, `sfx.unlock()`, `sfx.setMuted(bool)`
- `CONFIG` (all tuning numbers from spec §3, §5 and §6)
- `FLAVOURS` (an array of `{id, name, sponge, frosting, topping}`, with `oreo` and `pixie` first)
- `SLOT` (`{symbols, weights, payouts}`)

- [ ] Vendor three.js from npm, write the HTML shell (viewport meta with no zoom, a canvas container, a UI layer), write the core modules and the content data.
- [ ] Commit.

### Task 2: Game rules (pure)
**Files:**
- Create: `src/game/{board,rules,spawner,letters,scoring,economy,run}.js`

**Produces:**
- `Plate = {id, slices:[{f:flavourId, tag?:'S'|'W'|'I'|'Z'|'Y'|'wild'|'gold'}]}`
- `createBoard(cols, rows)`, `board.get(c,r)`, `board.set(c,r,plate|null)`, `board.emptyCount()`, `board.neighbours(c,r)`
- `placePlate(board, c, r, plate) → beats[]`. Beat types:
  - `place`
  - `move` `{from:[c,r], to:[c,r], slice}`
  - `complete` `{at, flavour, tags}`
  - `clear` `{at}`
  - `combo` `{n}`
- `createSpawner(rng, cfg) → {nextTray(state) → Plate[3]}`
  - Ramps flavours every `cfg.flavourEvery` cakes.
  - Assigns a letter tag at `cfg.letterChance`, using a random unlit letter.
  - Rare `wild` and `gold` tags.
- `createLetters()`
  - `light(letter) → {lit, spelled:boolean}`
  - Spelling sets off fever, after which the letters reset.
  - Tracks duplicate Zs by index.
- `createRun({mode, save, rng}) → {state, tray, tryPlace(trayIdx, c, r) → beats|null, useBooster(kind, args) → beats|null, isOver()}`
  - Scoring, coins, fever and the multiplier live here.
- Merge rule (spec §3), shown below because the signature doesn't pin it down.

```
queue = [placed cell]
while queue not empty and steps < 200:
  cell = queue.shift(); p = board.get(cell); if !p continue
  for flavour f in distinct flavours of p:
    group = [cell] + neighbours with f
    if group.length < 2 continue
    target = group member with most f (tie: cell)
    for each other g in group: move f slices g→target while target has room; push beats
    if target is 6×same flavour: complete beat, remove plate, count combo
    push every changed cell to queue
  remove empty plates (clear beats)
```

- Wild slices take the flavour of the first group they join.
- [ ] Implement.
- [ ] Commit.

### Task 3: Three.js renderer
**Files:**
- Create: `src/view/View.js` (the contract, as JSDoc)
- Create: `src/view/three/{ThreeView,models,anim,particles}.js`

**Consumes:** beats from Task 2, `tween`, `FLAVOURS`.

**Produces:** `ThreeView` with the methods below.
- `init(el)`
- `buildBoard(board)`
- `setTray(plates)`
- `play(beats) → Promise`
- `pickCell(x, y) → [c,r] | null`
- `trayHit(x, y) → idx | null`
- `dragTo(idx, x, y)`
- `dropBack(idx)`
- `setDanger(0..1)`
- `fever(on)`
- `catReact(name, kind)`
- `resize()`
- `letterOrigin(at) → {x, y}` (screen position)

**Look:** angled camera, a soft hemisphere light plus a directional light with a soft shadow, and toon-ish materials.

**Models:**
- Slices are wedge geometries (a 60° cylinder segment) with a frosting cap.
- Plates are flat discs.
- Swan boat.
- Oreo and Pixie built from simple shapes.

**Animations:**
- squash on landing
- slices hop in arcs
- receiver wobble
- cake pop with sprinkles, then the swan boat glides off
- shake on combos of 4 or more
- cat idle and reactions
- the Oreo pop-out egg
- Pixie zoomies

- [ ] Implement.
- [ ] Commit.

### Task 4: Input and game screen wiring
**Files:**
- Create: `src/input/drag.js`, `src/main.js`, `src/ui/hud.js`

**Behaviour:**
- Drag from the tray and drop on a cell, with run beats played through the view.
- The HUD shows the neon SWIZZY sign (the letter fly-up comes from `letterOrigin`), the score, the coins, the booster bar, and combo pop text.
- The danger flicker kicks in at 75% and 90% full.

- [ ] Implement.
- [ ] Commit.

### Task 5: Menu, game over, Cake Book, shop
**Files:**
- Create: `src/ui/{menu,gameover,cakebook,shop}.js`

**Behaviour:**
- **Menu:** Play, Daily Cake, Cake Book, Shop, best score, coins, the trapdoor (3 taps within 1.5 s), and a mute toggle.
- **Game over:** score and best, the "only N off your best" line, revive for coins (once per run), and Play again.

- [ ] Implement.
- [ ] Commit.

### Task 6: Slot machine
**Files:**
- Create: `src/ui/slot.js`, `src/game/slotlogic.js` (pure)

**Produces:**
- `spin(rng) → {reels:[sym,sym,sym], prize:{coins, boosters:{hammer, shuffle, swap}}, tier}`
- `spinsAvailable(save, now) → {count, refillAt}`
  - 5 spins. The refill happens 10 minutes after the first spin of the window.

**Look:** a neon SWIZZY header, reels that spin with a staggered stop, and cats dancing on a jackpot.

- [ ] Implement.
- [ ] Commit.

### Task 7: Juice and audio pass
- [ ] Synthesise sound effects for: place, hop, pop, letter, spelled, fever, coin, purr, meow, slot tick, slot win, game over.
- [ ] Tune the tweens.
- [ ] Commit.

### Task 8: PWA and README
- [ ] Service worker cache list.
- [ ] README with play and GitHub Pages instructions.
- [ ] Commit and push.

### Task 9: Final tests (ask Omi first)
**Files:**
- Create: `tests/rules.test.mjs`, `tests/slot.test.mjs` (`node --test`)

**Tests:**
- `cascade terminates`: a board with alternating flavours ends with the step count under 200.
- `merge completes cake`: plates `[a,a,a]` and `[a,a,a]` next to each other give exactly one `complete` beat.
- `cannot place on occupied cell`: `tryPlace` returns `null`.
- `spin refill`: 5 spins used at t, so the count is 0 at t+9m and 5 at t+10m.
- `payout rate`: over 10k seeded spins, 40–60% pay something.

**Manual check:** one Playwright screenshot at iPhone size.
