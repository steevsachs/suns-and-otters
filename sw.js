const CACHE = 'suns-and-otters-4d40e4f286ca';
const FILES = ["./","icons/icon-192.png","icons/icon-512.png","index.html","manifest.webmanifest","src/app.js","src/audio/composer.js","src/audio/engine.js","src/debug.js","src/logic/bot.js","src/logic/characters.js","src/logic/coins.js","src/logic/config.js","src/logic/defense.js","src/logic/difficulty.js","src/logic/geometry.js","src/logic/grading.js","src/logic/offense.js","src/logic/patterns.js","src/logic/rng.js","src/logic/saveCode.js","src/logic/session.js","src/logic/squad.js","src/logic/stages.js","src/logic/storage.js","src/logic/trace.js","src/logic/worldMap.js","src/main.js","src/render/atlas.js","src/render/background.js","src/render/canvas.js","src/render/font.js","src/render/fx.js","src/render/gameRenderer.js","src/render/mapBackground.js","src/render/pixel.js","src/render/scenery.js","src/render/sprites/critters.js","src/render/sprites/face.js","src/render/sprites/gizmos.js","src/render/sprites/index.js","src/render/sprites/items.js","src/render/sprites/throwables.js","src/render/sprites/veggies.js","src/render/text.js","src/render/themes.js","src/render/ui.js","src/saveCodeDialog.js","src/scenes/about.js","src/scenes/backdrop.js","src/scenes/characters.js","src/scenes/ending.js","src/scenes/gallery.js","src/scenes/game.js","src/scenes/gameover.js","src/scenes/map.js","src/scenes/results.js","src/scenes/saves.js","src/scenes/settings.js","src/scenes/title.js","src/version.js","version.json"];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const lookup = event.request.mode === 'navigate' ? './' : event.request;
  event.respondWith(caches.match(lookup, { ignoreSearch: true }).then((hit) => hit ?? fetch(event.request)));
});
