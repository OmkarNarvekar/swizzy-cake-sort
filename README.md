# Swizzy Cake Sort 🍰🐱🦢

A cute cake-sorting puzzle made for Swizzy. Drag plates onto the board and matching slices hop between neighbours. Six of a kind makes a whole cake, and a little swan boat carries it away. Bake cakes carrying sprinkle letters to light up the neon **S W I Z Z Y** sign. Light the whole thing and you get **SWIZZY FEVER**.

Starring **Oreo** (tuxedo) and **Pixie** (ginger and white, with a little dark patch). Bake their cakes and see what happens. 🐾

Psst: there's a trapdoor at the bottom of the menu. Try tapping it three times.

## Play
- **On iPhone or iPad:** open the GitHub Pages link in Safari, tap **Share → Add to Home Screen**, and it then opens full screen like an app and works offline.
- **Offline, no server:** open `swizzy-offline.html` directly (double-click it, or AirDrop it to a phone and open it from the Files app). It's a single self-contained file. Rebuild it after code changes with `npm install && npm run build:offline`.
- **Locally:** run `python3 -m http.server 8000` in this folder and open http://localhost:8000. ES modules need a server, so opening the file directly won't work.

### Turning on GitHub Pages (one time)
Repo **Settings → Pages → Build and deployment → Deploy from a branch → `main` / root**. The game appears at `https://<user>.github.io/swizzy-cake-sort/`.

## How it's built
There's no build step: just HTML and ES modules, with Three.js vendored in `vendor/`.

```
src/core/      engine bits: tweens, seeded RNG, save file, synth sound effects
src/content/   data only: flavours, tuning numbers (config.js), slot machine and casino payouts
src/game/      pure rules: board, merge "osmosis", spawner, SWIZZY letters, run/economy, slot and casino rules
src/view/      renderers. View.js is the contract; three/ is the 3D look
src/ui/        DOM overlays: neon sign HUD, menu, panels (game over, Cake Book, Records, Shop), the secret casino
src/input/     pointer/drag handling
```

- **New cake:** add a line to `src/content/flavours.js`.
- **Balance tweaks:** edit `src/content/config.js` (prices, spawn odds, fever length…) and `src/content/slot.js` (reel odds and payouts).
- **New art style** (for example a flat comic look): make `src/view/comic/` implement the same methods as `ThreeView` and export it from `src/view/View.js`. The rules and UI don't change.
- **Shipping an update:** bump `VERSION` in `sw.js` so installed copies refresh.

Design doc: `docs/superpowers/specs/2026-12-19-swizzy-cake-sort-design.md`

## For developers
See [docs/HANDOFF.md](docs/HANDOFF.md) for how the engine, beats, mechanics and meta systems fit together.
