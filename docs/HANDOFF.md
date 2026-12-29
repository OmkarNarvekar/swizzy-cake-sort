# Swizzy Cake Sort: handoff notes

A cosy cake-sorting puzzle made as a gift for Swizzy. It's plain HTML and ES modules with no build step, rendered with Three.js 0.170 (vendored in `vendor/`), and runs in Safari on iPhone and iPad. It's hosted on GitHub Pages from `main` and installs as a PWA.

The people it's built around:
- Oreo is the tuxedo cat. He is the friendly one, a boy.
- Pixie is ginger and white with a small dark patch. She is the energetic one, a girl.
- Swizzy loves ice cream, cats and lilies, orchids, tulips, sunflowers, gardenias and hydrangeas. Her birthday is 29 May.
- Omi loves swans, always in pairs.

---

## 1. Run it, test it, ship it

| What | How |
|---|---|
| Play locally | `python3 -m http.server 8765` in the repo root, then open `http://localhost:8765/` |
| Tests | `npm test` (Node's built-in runner, `tests/*.test.mjs`, no dependencies) |
| Offline single file | `npm i -D esbuild` once, then `npm run build:offline` → `swizzy-offline.html` (everything inlined; open it from Files or a laptop) |
| Release | Merge to `main`. Pages redeploys in about a minute. **Bump `VERSION` in `sw.js`** every release, or phones keep the old cache. **Add any new file to `FILES` in `sw.js`**, or it won't work offline. |
| Debug handle | `window.__swizzy = { view, save, run, busy }` in the browser console |

---

## 2. Architecture in one picture

```
 input/drag.js ─┐
                ▼
 main.js  (glue: screens, run flow, beat queue, boosters, diary, pets)
   │  calls                       │ feeds beats to
   ▼                              ▼
 game/run.js  ──returns beats──►  view (ThreeView)  +  ui/hud.js
   │ uses                         (animate the same beat in parallel)
   ├ game/board.js     pure grid model
   ├ game/rules.js     "osmosis" merge resolution
   ├ game/spawner.js   tray plates + specials
   ├ game/letters.js   SWIZZY letters
   ├ game/moods.js     cat hearts
   └ game/diary.js     daily / weekly goals
 content/*.js  = data only (tuning, flavours, cosmetics, slot odds)
 core/*.js     = storage, rng, tweens, synthesized audio, event bus
```

**The core rule:** `src/game/*` never touches the DOM or Three.js. Every move returns an ordered list of **beats**, plain objects like `{ type: 'complete', at: [c, r], f: 'oreo', points, coins }`. `main.js` runs each beat through `view.beat(b)` and `hud.beat(b)` together (`await Promise.all`) in a queue. That is why the player can keep dragging while a cascade is still animating: the rules have already been resolved.

- A view handles beat `X` with a method named `on_X` (`ThreeView.beat` dispatches by name). A beat with no handler is simply skipped. To add a beat type, push it in `run.js`, then add `on_<type>` in the view and/or a `case` in `hud.beat`.
- `src/view/View.js` documents the renderer contract. `createView(style)` picks the style. Both `'cel3d'` and `'comic'` use `ThreeView`: the comic look comes from toon materials plus a post pass in `view/three/comic.js`. A truly flat 2D renderer would implement the same contract.

---

## 3. Game mechanics

### Board and plates (`game/board.js`)
- The board is a 4×5 grid (`CONFIG.board`). Each cell holds a **plate** with up to 6 slices (`CONFIG.plateSize`).
- A slice is `{ id, f, tag?, li? }`. `f` is the flavour id. `tag` is one of:
  - `'letter'`, with `li` = the index into "SWIZZY"
  - `'gold'`
  - `'wild'` (a sundae slice, `f` stays null until it is adopted)
- Plates can carry `special`: `'gift' | 'double' | 'cherry'`. A gift plate also has `boxed: true` while wrapped.
- **Tiles** are blockers that sit on a cell instead of a plate: `{ kind: 'nap'|'frost'|'lock', hp, who? }`. `board.free(c, r)` means no plate and no tile.

### Merging, the "osmosis" (`game/rules.js`)
`resolve(board, startCells, size)` is a BFS from the cells that just changed. For each flavour on a plate, it gathers the neighbouring plates that hold that flavour, ranks them by count, then purity, then position, and flows slices toward the best target that has room.
- **Anti ping-pong rule:** slices only move toward a pile at least as big as the one they leave. Without this, two equal piles traded slices forever (this was a real bug, and `tests/rules.test.mjs` covers it).
- **Following the chain:** a transfer beat only ever goes between touching plates. When the target isn't next to a source, `tell()` routes the slices through the plate in the middle: outer plates pass theirs to it, then it sends the lot on. If it has no room, the beat carries `over: [c, r]` and the view bounces the slices off its top. This only changes how the move is told, never where slices end up.
- A plate that reaches 6 of one flavour emits `complete`, and the plate leaves the board. Emptied plates emit `clear`.
- Boxed gift plates are hidden from the resolver until they unwrap.
- A safety cap of `MAX_STEPS = 200` stops runaway chains.

### A run (`game/run.js`)
`createRun({ save, seed, mode, resume, onSave })` returns an API with:
- `start`
- `tryPlace(trayIndex, c, r)`
- `tapTile`
- `useBooster(kind, args)`
- `buyBooster`
- `revive`
- `finish`
- `state`, `board`, `tray`

Every call returns beats, or `null` if the move is illegal.

- **Scoring** (`score()`): each `complete` scores `cakeScore × combo × mult` (×2 during fever). Coins come from `CONFIG.coins`, plus the combo step. A combo is consecutive completes within one move.
- **Flavour rotation:** Oreo's and Pixie's cakes are always in the mix. The others rotate through a sliding window: a new flavour every `flavourEvery` cakes, up to `maxActive`. Seasonal cakes take over the oldest slots, so the mix never gets harder.
- **SWIZZY letters:**
  - A letter slice lights its letter on the sign when its cake completes.
  - Spelling the whole word starts **SWIZZY FEVER**: double points for 6 placements and a permanent +1 multiplier for the run.
  - Every letter cake also opens a locked cell, if there is one.
- **Game over:** the board is full and a tray plate can't go anywhere. The order is:
  1. a free **rescue** (once per run, a cat swipes 2 plates away),
  2. then a paid **revive** (150 coins, clears 3 plates),
  3. then the game-over panel.

### Pop: heat, finales and near-misses
None of this changes points or rules; it only tells the view and HUD how big to go. Numbers are in `CONFIG.juice`.
- **Heat** (`b.heat` on `complete`): counts cakes baked close together, across moves. Each step plays a higher note with a bigger burst and camera push. Two moves without a cake reset it (`coolAfter`). It exists because combos within one move are rare (about 2% of a simple bot's moves).
- **Finale** (`b.finale`): the last cake of a real combo (2+ in one move) gets slow motion (`slowMo` in `core/tween.js`), a shockwave and a chord. Lone cakes stay calm on purpose.
- **SWIZZY:** letters stamp into the sign. At five of six (`view.lastLetter`), the missing letter pulses and the cats lean in and watch it. `letter.last` marks the finishing one. Fever fades the scene into its own colours (`FEVER`, `feverLook` in ThreeView) and plays a synthesized loop (`sfx.music`).
- **So close:** `state.near` lists plates one slice from done; one wiggles every few seconds, or sooner while she holds a plate that would finish it. `state.best` drives the bar under the score, and a `newBest` beat fires once when she passes it.
- **Reduce motion** turns off the wiggles, camera push, slow motion and colour drift.

### Twists and blockers (all in `run.js`, tuned in `CONFIG.twists`)
Each twist starts only after a number of cakes, so early play is plain sorting. The first time a twist appears ever, the HUD explains it (`seen` in the save). Tapping any blocker shows its tip (`hud.tip`).

| Twist | From cake | How it works | How it clears |
|---|---|---|---|
| 🎁 Gift box | 10 | Plate arrives boxed; it doesn't merge | Bake a cake next to it → unwraps into flavours its neighbours want |
| 😴 Sleepy kitten | 12 | Tile on a free cell | Tap 3×, or bake a cake next to it |
| 🦢 Rush order | 14 | Swans deliver a 3-slice plate of the commonest flavour, with a 3-move timer | Complete it in time → +60 coins, +300 points |
| 🍒 Cherry pop | 15 | Special plate; placing it tidies a 3×3 area | Neighbours shed off-flavour slices, tiles are removed, gifts unwrap |
| 🔒 Locked cells | 15 | Two free corners get locked | Each lettered cake brings a key |
| 🎂 Double-decker | 16 | After its first cake, a second layer appears | Clear it twice |
| ❄️ Frost | 20 | Tile with 2 hp | 2 cakes next to it → thaws, and the next tray gets a sundae (wild) slice |

The hammer, Cat Avalanche and revive also clear tiles. Swap refuses tile cells.

### Tossing plates and saved boards (both modes)
- **Tossing:** drag any plate, from the tray or the board, onto the river and let go (`run.toss(src)`, beat `toss`, sound `plunge`). It is free, unlimited and doesn't count as a move. Board plates can be picked up only for this, and only once the board has settled; a plain tap on a gift box or rush order still shows its tip. A tossed plate takes its rush timer or second layer with it. A full board still ends the run, so toss before it fills up.
- **The board is saved** after every move (`keep` in `run.js`), so the home button just leaves, and it survives closing the app too. Each mode has its own: `save.normalRun` and `save.easyRun`. The menu then says CONTINUE, with a New game button that ends the old one. `savedRun(save)` reads the current mode's board and `createRun({ resume })` carries on, telling the view and HUD with a `resume` beat.
- It counts as one run when it ends, but cakes, coins and bests are booked after each move (`book`).
- **Anything new that a run has to remember** (a tile, a plate field, a counter) must go into `keep`, the restore block above it, `savedRun` and the `resume` beat. If older saves can't be read any more, bump `RUN_V`.
- **Straight back to the board:** `save.boardOpen` is true while she is on a board. If iOS closes the page from the Home Screen, the next start skips the menu and carries on. The home button turns it off. A touch interrupted by leaving (`pointercancel`, or the page being hidden) puts the plate back instead of dropping it.

### Easy mode (`save.settings.easy`, toggle in Settings)
- Cakes and SWIZZY letters only: no twists or blockers, sundae slices, golden swans, rare visitors or yellow cakes (`yellow` in `content/flavours.js`: mango, lemon, vanilla), and at most `CONFIG.easy.maxActive` flavours at once. Boosters, fever and seasonal cakes stay.
- `createRun` reads the setting once, so a change applies from the next run. Any new blocker or surprise needs an `easy` check in `run.js` or `spawner.js`; `tests/easy.test.mjs` fails if one of today's twists gets through.
- Easy runs have their own best (`save.bestEasy`, and `bestEasy` per day in `save.history`).
- Diary goals that need a twist are traded for plain ones while it's on, and come back with their progress when it's off (`fitMode` in `game/diary.js`).

### Spawning (`game/spawner.js`)
- Picks 1–5 slices and 1–3 flavours per plate, using weights that ramp from `early` to `late` over 40 cakes.
- Adds at most one special tag per plate: wild 3%, gold 2%, or a letter (16%, max 2 alive at once, only letters not yet lit).
- `fresh(flavours, n)` makes exact plates for second layers, rush orders and rare visitors.

### Rare and seasonal cakes (`content/flavours.js`)
- **Rare cakes** (`rare: true`: Rainbow Dream, Galaxy Swirl, Swan Lake Meringue): after 8 cakes, each tray refill has a 4% chance to drop a 4-slice rare plate. The next two refills then each sneak in one more slice of it. Baking it gives +250 coins, +1000 points and confetti.
- **Seasonal cakes:** `seasonOf(date)` returns `'birthday'` on 29 May and `'christmas'` all December.
  - Christmas brings Gingerbread and Candy Cane.
  - The birthday brings Swizzy's Birthday Cake (+150 coins each), a menu banner and a once-a-year 5,000-coin gift (`save.bdayGift`).

### Boosters
| Booster | Price | Effect |
|---|---|---|
| hammer | 120 | Smash one plate or tile |
| shuffle | 80 | New tray |
| swap | 100 | Swap two plates |
| swan (Swan Lift) | 250 | Tap a plate: swans carry its flavour off every plate |
| avalanche (Cat Avalanche) | 900 | Cats stampede and eat the whole board |

Buying works mid-run straight from the booster bar.

---

## 4. Meta systems

### Save (`core/storage.js`)
- Saved in `localStorage` under `swizzy.save.v1`.
- `loadSave()` deep-merges the stored save over `defaultSave()`, so **new fields just need a default**. For a real shape change, bump `VERSION` and add a migration.
- **Several tabs can be open at once.** `saveSave()` first merges in whatever another tab stored (`pullSave()`), so neither tab's coins are lost. `main.js` also pulls on `storage`, `pageshow` and when the tab becomes visible. New running totals or records belong in the `TOTAL` / `RECORD` patterns; any other field goes to the tab saving last. Use `replaceSave()` only for a reset.
- Fields added lazily by their own modules: `save.cats` (moods), `save.diary`, `save.seenTwists`, `save.bdayGift`, `save.gifts` (one-time letters already collected, kept through a reset; add new letters to `GIFTS` in `game/gifts.js`).

### Cat moods (`game/moods.js`)
- Each cat has a heart meter from 0 to 100. It fills from:
  - baking her cake: +8
  - a tap anywhere: +2, counting at most 12 taps per day
  - a 🐟 treat in the dressing room: 120 coins, +25
- At the start of a run, a full heart pays out and resets (`claimHappy`):
  - Oreo: +1 Shuffle and +1 Hammer.
  - Pixie: double coins for the first 10 cakes (`state.coinBoost`).
- `view.lastPet` tells `main.js` which cat a tap hit.

### Cake Diary (`game/diary.js`, `ui/diary.js`)
- Each day gets 3 goals and each week gets 1, seeded by date, so they stay the same all day and the three daily goals always use different stats.
- Progress comes from beats (`trackBeats`, called at the top of `play()` in `main.js`), plus `track(save, 'runs' | 'score' | 'pets' | 'boost')`.
- Finishing all three daily goals gives +300 coins and a Cat Avalanche.
- The weekly goal gives 2,000 coins and an outfit piece she doesn't own yet.
- The menu button shows a red dot when something can be claimed.

### Love note
Every 10th SWIZZY over her lifetime (`save.stats.swizzys % CONFIG.loveEvery`), a `love` beat shows the hearts card **"You're my favourite girl :)"** (`loveNote` in `ui/hud.js`). It also stamps "A Little Note" in the Cake Book.

### Records, Cake Book, slot machine
- **Records** shows real daily bests from `save.history`: date, best score, runs, cakes, combo and SWIZZYs, with the top day crowned.
- **Cake Book** shows 3D renders from `view.cakeThumb(f)`, cached as data URLs. Unbaked cakes appear as ghosts. Stamps cover the special moments.
- **The Trapdoor Club (secret casino):** see below.

### The Trapdoor Club
Tap the trapdoor in the Settings kitchen floor 3 times (it knocks, then swings open like a cupboard). Everything uses the game's own coins, and nothing has a timer.
- **Games:** Slots (free, unlimited), Baccarat, Blackjack, Kitty Craps, Roulette and Video Poker. Tapping the velvet curtain in the lobby 3 times opens the hidden **Swan Derby**, which then stays open (`save.casino.derby`).
- **SWIZZY letters:** every winning round, slots included, lights one letter (`save.casino.letters`). Six open the **Cake Wheel**, a free prize spin.
- **Payouts** are in `content/casino.js`, slot odds in `content/slot.js`. Slot payouts are deliberately very generous (Omi's call), and `kittyBoost` makes a single kitty land 1.5 times as often as the reels alone would, by turning some losing spins into one. One jackpot a day is guaranteed at a random point in her first ten spins (`dailyJackpotWithin`, tracked in `save.casino.daily`); a lucky natural one counts. Table odds are the real casino ones, with friendlier rules: no commission on Oreo in baccarat, a five-card win in blackjack, and roughly break-even derby odds.
- **Rules** are pure modules in `game/casino/*`, tested in `tests/casino.test.mjs`. **Screens** are in `ui/casino/*`: `index.js` is the lobby and glue, `kit.js` has the table shell, chips, bet spots, cards and wheels.
- **Money flow:** placing a chip calls `stake` (purse to `save.casino.open`). When a round resolves, `settle` pays out and saves *before* the animation, so closing the app never loses a win. Bets still open when the app closes are refunded on the next start (`refundOpen`).
- Leaving a table picks up unplayed chips. Craps bets with a point on, and unfinished blackjack or poker hands, wait there.
- Under 10 coins with nothing on a table, Pixie slips her 500, so she can never get stuck.
- **To add a game:** write rules in `game/casino/`, a `create<Game>(ctx)` screen in `ui/casino/`, an entry in `GAMES` in `ui/casino/index.js`, and list the files in `sw.js`.

### The Crumb Cellar (the second secret casino)
Knock three times on the **cake stand** on the title screen (the stand, not the cake: tapping the cake still blows it up). Each knock lifts it a little, then the whole stand tips back like a lid and the camera drops in (`view/three/trapdoor.js`).
- **Games**, all one tap or one choice, none timed: Cake Tower, Don't Wake Oreo, Sprinkle Drop, Scratch Cakes, Oreo or Pixie, Mystery Boxes and Lucky Claw.
- **Jackpot jar** (`save.cellar.jar`): every play in any game adds 40 coins plus 5% of the bet, and has a 1 in 50 chance of bursting it.
- **Prizes and chances** are all in `content/cellar.js`. Each game gives back about what goes in, and the jar comes on top; `tests/cellar.test.mjs` fails if a change makes a game unfair.
- **Scratch Cakes:** any three cats win, in any mix of Oreo and Pixie (prize `cats`), and a card costs at least `scratchMin` (10,000). A table's `min` hides the smaller chips; `t.chip()` is the bet it will take, so the chip picked for the other games stays as it was.
- **Rules** are in `game/cellar/rules.js`, **screens** in `ui/cellar/*`. It shares the club's purse, chips, SWIZZY letters and Cake Wheel.
- **Money flow:** `ctx.bet(t)` takes the chip, `ctx.pay(t, bet, x)` books and saves the result at once, and `reveal(text)` shows the coins when the animation lands. Until then the purse display holds them back.
- **Every game draws on one canvas** through `ui/cellar/engine.js` (`createStage`): it owns the clock (`run`, `slow`, `hitStop`), the camera (`focus`, `jolt`), particles (`puff`, `confetti`, `ring`), slam-in text (`shout`) and invisible tap buttons (`area`). Worlds are 360 units wide. Reduced motion turns off zoom, shake and slow motion there, once for all games. `ui/cellar/puppets.js` draws posable canvas versions of Oreo and Pixie.
- **Results first, show second:** a game books the result with `ctx.pay`, plays its animation, then calls `r.reveal(text)`, which also sends coins flying to the purse. The suspense before a result must look the same for a win and a loss, so it never gives the result away.
- **Mystery Boxes** never swap places or colours. After the reveal they shut by themselves (a tap hurries it), so a pick always opens a closed present.
- **Lucky Claw** adds round-body physics and a pendulum claw (`clawmachine.js`); `claw.js` decides the result and calls `machine.grab(toy, held, shown)`.
- **The jar and the way in:** `jar.js` has the lobby's jar of real coins and the full-screen burst; `fall.js` is the tunnel after the trapdoor (a tap skips it, and reduced motion leaves it out).
- **To add a game:** rules and prizes as above, a `create<Game>(ctx)` screen built on `createGame` in `ui/cellar/kit.js`, an entry in `GAMES` in `ui/cellar/index.js`, and the file in `sw.js`.

### Shop and dressing room
- The **Shop** has two tabs:
  - **Boosters.**
  - **World**: scenes, mats (boards) and plate styles. Prices are in `content/cosmetics.js` (`SCENE_PRICES`, `BOARDS`, `PLATES`).
- **Cat outfits live only in the Dressing room** (Settings → Dressing room):
  - Choose Pixie, Oreo or Both.
  - Tabs: Sets, Outfits (full body), Hats, Glasses, Neck, Back.
  - Tapping a locked item **previews it for free**, and a second tap buys it. Leaving or switching reverts the preview.
  - **Both** shows the couple outfits at 25% off.
  - Extra buttons: Surprise me, Do a trick, Undress and 📸 Photo. Photo makes a polaroid via `view.grab()` → `ui/photo.js`, then offers Share/Save.
  - Drag to spin a cat, tap to play.
- Ownership keys in `save.cosmetics.owned`:
  - `'<who>:<itemId>'` for outfits
  - `'scene:<id>'`, `'board:<id>'`, `'plate:<id>'` for world items

---

## 5. The 3D view (`src/view/three/`)

| File | What lives there |
|---|---|
| `ThreeView.js` | Scene, camera framing per mode (`menu`, `game`, `dress`), board, tray drag and drop, every `on_<beat>` animation, themes (`THEMES`), flowers and decor wiring, thumbnails, tap-to-play (`poke`) |
| `models.js` | Geometry and materials: slices, plates, toppings, cats (rigged: head, ears, paws, tail, mouth), swans, visiting cats, badges. `mat()` switches to toon materials in comic style |
| `catActs.js` | **The cat behaviour library**: 56 Pixie acts, 56 Oreo acts, 12 duets, plus reusable `moves`. To add an act, append `{ id, run(k) }`. `k` is the toolkit from `makeKit` in ThreeView (anim, rotC, pawTo, say, hearts, confetti…). Quick repeated taps trigger combos; tapping both cats triggers a duet |
| `wardrobe.js` | `BUILD` has one builder per outfit item id. `dressCat(cat, outfit)` attaches items to the head, face, neck, back and body anchors. `animateOutfit` handles wobbly bits |
| `twists.js` | Visuals for gift boxes, double-deck badges, cherries, nap kittens, frost, locks, keys and rush ribbons |
| `flowers.js` | Low-poly lilies, orchids, tulips, sunflowers, gardenias, hydrangeas and grass. `FLORA` uniforms drive a wind-and-push shader (`swayMat`), so cats, swans and your finger bend the plants. Butterflies too |
| `decor.js` | Per-scene props (meadow, clover, mushrooms, lavender, ice-cream cones, lily pads, yarn, clouds, fireflies) |
| `particles.js` | Confetti, crumbs and sparkles |
| `comic.js` | Comic-style post pass (ink edges, light halftone in shadows only) |

**Themes:** each entry in `THEMES` sets the sky, ground, pattern, river colours, decor kind, whether to use potted flowers, and how often swans appear (`swans`). To add a scene, add a `THEMES` entry, plus a `SCENE_PRICES` entry if it's sold in the shop.

**Transfers** (`on_transfer`, `jump`, `aim` and `turnBy` in `ThreeView.js`, `view/seating.js`): only the matching slices move. Every plate has six seats and a slice keeps its seat (`userData.seat`) until it transfers itself, so the view doesn't use the `fromOrder` / `toOrder` in the beats. `seat()` picks seats that keep a flavour together; a match boxed in between other flavours hops over to join the arrivals. A plate turns to line up only when every slice on it is the flavour being moved, so other flavours never get swung around. One thing at a time: giver turns, catcher turns, then the slices jump. A finished cake lifts straight off. Turning moves `userData.holder`, so don't assume `holder.rotation.y` is 0. Reduce motion keeps a plain hop. Tune it all in `CONFIG.spin`.

**Audio** (`core/audio.js`) is fully synthesized with WebAudio, so there are no audio files. Safari on iPhone and iPad can stay silent in several ways, and `unlock()` (run on every tap) handles each: it starts the context inside a real tap; it sets `navigator.audioSession.type = 'playback'` so Silent Mode doesn't mute the game, or loops a silent `<audio>` track where Safari lacks or refuses that; and it checks that the audio clock really moves, because a context can say `running` and be frozen. A frozen context is suspended and resumed, then replaced on the next tap. Sound is parked while the page is hidden. `tests/audio.test.mjs` covers this with a fake browser; only a real device proves it.

---

## 6. Where to tune things
Every gameplay number is in **`src/content/config.js`**: board size, spawn odds, letter odds, scoring, coin rewards, booster prices, revive and rescue, twist thresholds (`twists.*.from`, `chance`), rare cakes (`rare`), easy mode (`easy`), how long on-screen text stays (`text`) and the love-note interval (`loveEvery`).

Content is data:
- add a cake: one line in `content/flavours.js`
- add an outfit: one entry in `content/cosmetics.js` plus a builder in `wardrobe.js`
- change slot odds: `content/slot.js`; other casino payouts and Cake Wheel prizes: `content/casino.js`
- add a cat trick: one object in `catActs.js`

## 7. Known gaps and ideas
- **Not covered by tests:** visual polish and the iPhone audio path (worth a real-device check after big changes), and the love note and rescue animations (the rules are tested; the animations were only checked by eye).
- **Comic 2D renderer:** the comic style is still 3D underneath. A truly flat renderer would implement the `View.js` contract.
- **Ideas not built yet:** a levels mode, a sticker album for the photos, more seasonal events (Valentine's, Halloween), and cat outfits that react to the weather.
