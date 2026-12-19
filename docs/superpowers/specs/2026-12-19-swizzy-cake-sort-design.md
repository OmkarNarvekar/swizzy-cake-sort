# Swizzy Cake Sort: Design

_Date: 2026-12-19 · Status: draft for Omi's approval_

## 1. Intent

A gift game for Omi's friend Swizzy. It plays like Cake Sort Puzzle 3D: drag plates of cake slices onto a grid, matching slices slide between neighbours, and full cakes pop off. It runs in Safari on iPhone 17 and iPad straight from a link, with no install.

The signature feature is the scoreboard: a neon **S W I Z Z Y** sign whose letters light up as you play, in the spirit of hangman. The game is full of things Swizzy and Omi love: her two cats, **Oreo** (tuxedo) and **Pixie** (ginger-and-white), ice cream, and swans (Omi's).

**What success looks like:** Swizzy keeps saying "one more run", grins at the cats, and finds the secret trapdoor.

### Goals
- A tight, addictive core loop, with chain reactions, near-misses and the "the board is almost full" tension.
- Cute, bouncy, jelly-like ("osmosis") animations. Cute is fine, but **not girly**. The look is warm and playful, not a wall of pink.
- Runs smoothly at 60 fps on iPhone and iPad Safari, in portrait.
- Modular code. In particular, **the renderer can be swapped**, so a flat comic-book style can replace 3D later without touching the game rules.

### Non-goals (for v1)
- Level campaign (the architecture leaves room for it later).
- Accounts, online leaderboards, ads, real-money purchases.
- Android or desktop polish. It should work there, but it isn't tuned for them.

### Anti-goals (failure even if it "works")
- Feels sluggish or laggy on her phone.
- Booster or coin prices so tight that it feels like a cash-grab mobile game.
- Saccharine pink princess styling.

## 2. Approaches considered

| | Approach | Trade-off | Verdict |
|---|---|---|---|
| A | **Three.js real 3D**, with cakes built from simple shapes in code | Closest to Cake Sort 3D, great for squishy motion, no art files needed; a bit more work and about 600 KB of engine | **Chosen** (Omi agreed) |
| B | Flat 2D Canvas | Lightest and fastest to build, but loses the 3D feel | Kept as the future "comic-book" renderer slot |
| C | PixiJS fake-3D tilted view | Needs drawn art for every angle, and adding flavours is slow | Rejected |

**Requirement from Omi:** keep it possible to switch to a flat comic-book style later. This drives the view layer design in §6.

## 3. Core gameplay (endless mode)

### Board and pieces
- **Board:** 4 columns × 5 rows of cells (portrait), shown at a slight tilt like the reference game.
- **Plate:** holds up to **6 slices**. A slice has a flavour, and optionally a *tag* (letter, wild or golden; see below).
- **Tray:** 3 plates at the bottom. Once all 3 are placed, a new set of 3 slides in. Each spawned plate has 1 to 5 slices of 1 to 3 flavours.

### Turn
1. Drag a plate from the tray onto any empty cell. It snaps into place with a squash-and-stretch landing.
2. **Merge resolution:**
   - For each flavour on the newly placed plate, look at its orthogonal neighbours that share that flavour.
   - All slices of that flavour in the group flow to **one target plate**: the plate that already holds the most of that flavour (ties go to the placed plate), limited by the target's free space.
   - Any plate whose slices changed becomes a new "placed" plate, and resolution repeats from there. This makes cascades possible.
   - Each step plays as slices hopping one by one in little arcs. This is the "osmosis" feel.
3. A plate with **6 slices of one flavour** becomes a **whole cake**. It pops, gets a sprinkle burst, and is carried off by a little **swan boat**, freeing the cell.
4. Empty plates poof away.
5. **Combo:** every cake completed within one placement's cascade raises the combo multiplier (×1, ×2, ×3 …).
6. **Game over:** the board has no empty cell and the tray still has plates. If the player can afford it, offer **one revive per run** for coins (clears the 3 most cluttered plates).

### Difficulty ramp within a run
- A run starts with 4 flavours. A new flavour joins every N cakes (N ≈ 8, tunable), up to the full set.
- The chance of mixed-flavour plates rises slowly. All numbers live in one config file (`content/config.js`).

### Flavours (starter set, extendable)
Ice-cream-led: **Oreo cookies & cream** and **Pixie orange-cream swirl** (the cats' own cakes, see §6), vanilla bean, strawberry, mint choc chip, cookie dough, chocolate fudge, blueberry cheesecake, mango sorbet, pistachio, salted caramel, black forest. Each flavour is data only: id, name, sponge colour, frosting colour, topping style.

### Special slices
- **Letter slice:** a slice carrying a sprinkle letter (see §4).
- **Sundae slice (wild):** rare. It counts as whatever flavour it touches first, then becomes that flavour.
- **Golden swan meringue:** a rare golden plate tag. Completing that cake pays a big coin bonus and has its own fanfare.

## 4. The SWIZZY sign (scoreboard gimmick)

- A neon sign across the top of the screen, `S W I Z Z Y`, with all 6 letters dark at the start of a run. The score sits under it.
- **Letter slices** spawn now and then, each showing a still-dark letter, picked at random so the player has to hunt for the missing ones. When the cake containing that slice is completed, the letter **flies up from the cake into the sign** and buzzes on.
- **All 6 lit → SWIZZY FEVER** (about 20 s): the sign flashes, confetti falls, the cats dance, and score and coins are doubled. Afterwards the sign resets for the next spelling. Each completed spelling also adds a permanent +1 to the run's base multiplier, so long runs snowball.
- **Danger flicker (the hangman tension):** when the board is 75% or more full, the unlit letters flicker and the cats look worried. Above 90%, the sign itself sputters.
- The sign is built in DOM/CSS (glow, flicker), **independent of the renderer**, so it stays the same if the 3D view is swapped out.

## 5. Meta loop and economy

### Coins (earned only by playing)
| Event | Coins |
|---|---|
| Cake completed | 5 |
| Combo bonus | +5 per combo step above ×1 |
| SWIZZY spelled | 50 |
| Golden swan cake | 100 |
| New best score | 25 |
| Daily board played | 30 (once per day) |

### Boosters (bought with coins, usable during a run)
| Booster | Effect | Starting price |
|---|---|---|
| Hammer | Smash one plate off the board | 120 |
| Shuffle | Re-roll the 3 tray plates | 80 |
| Swap | Swap two plates on the board | 100 |

Prices are tuned so a decent run buys about one booster. The figures above are starting values; we tune them by feel.

### Retention hooks (light, friendly, not manipulative)
- **Best score** shown on the menu and on the game-over screen ("only 340 off your best!").
- **Daily board:** the same seeded spawn sequence for everyone on a given date, so Swizzy and Omi can compare scores. It has its own best score.
- **Cake Book:** a collection page. The first time a flavour is completed it gets a "stamp", and specials (sundae, golden swan) have their own pages.
- Short runs (3–6 minutes) with an instant "Play again" button.

### Persistence
`localStorage`, behind a small storage module with a version number for future migrations. It stores: coins, boosters, best scores, Cake Book, settings, and slot-machine state.

## 6. Cats, swans, and the secret slot machine

### The cats
- **Oreo** (tuxedo) and **Pixie** (ginger-and-white) sit on either side of the board (in 3D, made from simple shapes).
- Idle: blink, tail flick. Reactions: watch the dragged plate, bat at passing cakes, purr wiggle on combos of ×3 or more, worried ears when the board is in danger, dance during FEVER, and a sad flop on game over.

### Cat easter eggs
- **Oreo cake** (cookies & cream). When it completes, the cake wobbles and **Oreo pops out of it** with a meow, licks off some crumbs and hops back to his spot. Now and then (about 1 in 8) he wears a cake slice as a hat for the rest of the run. The first time this happens, the Cake Book gets an "Oreo's Secret" stamp.
- **Pixie cake** (orange-cream swirl). When it completes, Pixie does **zoomies**: a lap around the board's edge leaving a sparkle trail, and every plate she passes does a little hop. The first time, the Cake Book gets a "Pixie Zoomies" stamp.
- The cats' names appear on little food bowls beside them, and their faces are on the slot reels.

### Swans
- The swan boat carries completed cakes away. There's also the golden swan meringue special, and a swan on the menu.

### Hidden trapdoor and slot machine
- A small wooden **trapdoor** at the bottom of the main menu. **Three taps** (within about 1.5 s) make it creak open and drop into the **slot machine** screen.
- A neon **SWIZZY** header on top, 3 reels, and a big lever button.
- **Symbols:** Pixie, Oreo, cake slice, coin, hammer, shuffle, swap, swan.
- **Spins:** 5 spins that refill to 5 ten minutes after the first spin of a window (a countdown is shown).
- **Payouts.** The aim is "regular and fun", so about half of all spins pay something:
  - Any 3 cats (mixed) → **Jackpot**: 300 coins + 1 of each booster, and both cats dance.
  - 3 Oreos or 3 Pixies → **Mega jackpot**: 500 coins + 2 of each booster.
  - 3 of the same booster → 2 of that booster.
  - 3 coins → 150 coins. 3 swans → 200 coins. 3 cakes → 100 coins.
  - 2 cats anywhere → 40 coins. 1 cat → 10 coins.
- Reel outcomes are drawn from a weighted table in `content/slot.js`, so the odds are easy to tune.

## 7. Feel and art direction

- **Palette:** warm cream background, mint, caramel, berry, deep navy accents, with the neon sign in hot pink, cyan and yellow. Pink is one accent among many.
- **Materials:** matte, soft "clay" shading with gentle rim light and a soft drop shadow, no harsh realism.
- **Type:** rounded bold sans for the UI, with the neon script for SWIZZY.
- **Juice list:**
  - squash-and-stretch when a plate lands
  - slices hop in arcs with a slight overshoot
  - the plate wobbles when receiving
  - cake pop with sprinkles
  - small camera shake on ×4 and above
  - combo text bursts
  - the sign letter flying up with a trail
  - a coin counter that ticks up
- **Audio:** sound effects generated in code with WebAudio (blips, pops, chimes, a purr), so there are no asset files. A mute toggle is included. Background music is optional for later.
- **Haptics:** iOS Safari doesn't support web vibration, so this is skipped.

## 8. Technical architecture

**Stack:** plain HTML + ES modules, with no build step. Three.js is kept as a local file in `vendor/`, so the game works offline and doesn't depend on a CDN. It's a PWA: a manifest plus a service worker, so "Add to Home Screen" opens full screen and offline.

```
index.html
manifest.webmanifest, sw.js
vendor/three.module.min.js
src/
  main.js            boot: wires core + game + view + ui
  core/              no game knowledge
    events.js        tiny event bus
    loop.js          rAF loop, delta time, pause on hidden tab
    tween.js         easing + tween/timeline helpers (used by any view)
    rng.js           seeded RNG (daily board)
    storage.js       versioned localStorage wrapper
    audio.js         WebAudio synth SFX
  game/              PURE logic: no DOM, no three.js, no timing
    board.js         grid + plates
    rules.js         placement + merge resolution → returns ordered list of "beats"
    spawner.js       tray generation, difficulty ramp, specials
    scoring.js       combo, multiplier, fever
    letters.js       SWIZZY sign state
    economy.js       coins, boosters, prices
    run.js           run state machine (ready → playing → fever → gameover)
  content/           data only
    config.js        all tuning numbers
    flavours.js      flavour definitions
    slot.js          reel symbols, weights, payout table
  view/
    View.js          the renderer interface (contract below)
    three/           v1 renderer: scene, plate/cake/cat/swan builders, animations
    (comic/)         future flat comic-book renderer, same interface
  ui/                DOM/CSS overlays, renderer-independent
    hud.js           SWIZZY neon sign, score, coins, booster bar
    menu.js          main menu + trapdoor
    slot.js          slot machine screen
    cakebook.js      collection page
    gameover.js
  input/
    drag.js          pointer events → asks view to pick a cell
```

### How the comic-book switch stays cheap
- `game/` never animates anything. A move returns an ordered list of **beats**, e.g. `PlatePlaced`, `SliceMoved(from,to,flavour)`, `CakeCompleted(cell,flavour,tags)`, `LetterLit(letter)`, `PlateCleared`, `ComboChanged`, `FeverStart`.
- **View contract:** every renderer implements the same small interface:
  - `init(container)`
  - `buildBoard(state)`
  - `play(beats) → Promise`
  - `pickCell(x, y)`
  - `showDragGhost(plate, x, y)`
  - `setMood(cats)`
  - `resize()`
  - `dispose()`
- A comic renderer is a new folder implementing that interface. Rules, UI, economy and content don't change. The colours, outline thickness, etc. live in a theme object, so the look is data too.
- UI overlays (including the SWIZZY sign and the slot machine) are DOM/CSS, so they're shared by every renderer.

### Future levels mode
`run.js` takes a mode object (`{ goal, spawnRules, endCondition }`). Endless and Daily are the two v1 modes, and a levels mode becomes a new mode file plus level data.

### Performance budget
- At most about 30 plates plus their slices on screen.
- Use shared geometries and materials, keep shadows cheap, and cap the device pixel ratio at 2.
- Target 60 fps on iPhone 17.

## 9. Testing (kept minimal, per Omi)

- No test-heavy development loop. Fun gets the effort.
- At the very end, there's a small set of unit tests for `game/rules.js` merge resolution and the slot payout table, plus one manual play-through on a phone-sized viewport.
- **Ask Omi before running any of them.**

## 10. Delivery

- Work goes on a branch with a PR to `main`.
- Hosting is GitHub Pages from `main`. Omi enables Pages once in the repo settings, and after that Swizzy opens the link and taps "Add to Home Screen".

## 11. Left to the builder (calls already made, open to tweaking)
- Exact numbers: board size 4×5, spawn odds, prices, payout weights, fever length. These are all in config and tuned by feel.
- Exact cat and swan models (simple shapes) and the sound design.
- Merge tie-breaks beyond "most of that flavour, then the placed plate".
- Menu layout. Sketch:

```
┌───────────────────────┐
│   ✨ S W I Z Z Y ✨     │  neon
│      🐱    🦢    🐱      │
│   [  PLAY  ]          │
│   [ DAILY CAKE ]      │
│   Cake Book   Shop    │
│   best: 12,480  🪙 340 │
│          ▭ trapdoor   │
└───────────────────────┘
```
