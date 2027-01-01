// Offline support. Bump VERSION with every release so phones pick up the new files.
const VERSION = 'keel-1.5';
const FILES = ['./', './index.html', './theme.js', './app.css', './fonts.css', './app.js', './state.js', './records.js', './store.js', './sync.js', './dates.js', './content.js', './ui.js', './screens.js', './checkin.js', './setup.js', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png', './fraunces.woff2', './fraunces-italic.woff2', './dmsans.woff2'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('keel-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Saved copy first, so the app opens instantly and in airplane mode. Only this app's own files.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(async c => (await c.match(req, { ignoreSearch: true })) || fetch(req)));
});
