// Offline cache. Bump VERSION whenever files change so phones pick up the update.
const VERSION = 'swizzy-v25';
const FILES = [
  './',
  "./icons/apple-touch-icon.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./index.html",
  "./manifest.webmanifest",
  "./src/content/config.js",
  "./src/view/three/wardrobe.js",
  "./src/view/three/flowers.js",
  "./src/view/three/twists.js",
  "./src/view/three/decor.js",
  "./src/view/three/catActs.js",
  "./src/ui/shop.js",
  "./src/ui/dressroom.js",
  "./src/ui/diary.js",
  "./src/ui/photo.js",
  "./src/game/moods.js",
  "./src/game/diary.js",
  "./src/content/cosmetics.js",
  "./src/content/flavours.js",
  "./src/content/slot.js",
  "./src/core/audio.js",
  "./src/core/events.js",
  "./src/core/rng.js",
  "./src/core/storage.js",
  "./src/core/tween.js",
  "./src/game/board.js",
  "./src/game/letters.js",
  "./src/game/rules.js",
  "./src/game/run.js",
  "./src/game/slotlogic.js",
  "./src/game/spawner.js",
  "./src/input/drag.js",
  "./src/main.js",
  "./src/ui/dom.js",
  "./src/ui/hud.js",
  "./src/ui/menu.js",
  "./src/ui/panels.js",
  "./src/ui/settings.js",
  "./src/ui/slot.js",
  "./src/view/View.js",
  "./src/view/three/ThreeView.js",
  "./src/view/three/models.js",
  "./src/view/three/particles.js",
  "./styles.css",
  "./vendor/three.module.min.js",
];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  // network first (so updates land), cache as offline fallback
  e.respondWith(fetch(e.request).then((r) => { const copy = r.clone(); caches.open(VERSION).then((c) => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});
