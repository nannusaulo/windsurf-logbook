/* Windsurf Logbook – cache del solo frontend, non dei dati o delle API. */
const VERSION = "0.8.1.1";
const ROOT = self.registration.scope;
const PREFIX = "windsurf-logbook:" + ROOT + ":";
const CACHE = PREFIX + VERSION;
const files = [
  "./", "index.html", "style.css", "app.js", "database.js",
  "cloud-config.js", "cloud.js", "media.js", "media-ui.js", "note-ui.js", "spot-weather.js", "pwa.js", "manifest.json",
  "assets/icon-180.png", "assets/icon-192.png", "assets/icon-512.png",
  "data/sample-data.json"
];
const urls = new Set(files.map(path => new URL(path, ROOT).href));
self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache =>
    cache.addAll([...urls].map(url => new Request(url, {cache:"reload"})))
  ));
});
// Non interrompere una compilazione quando arriva una nuova versione.
self.addEventListener("message", event => {
  if (event.data?.type === "ACTIVATE_UPDATE") self.skipWaiting();
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(PREFIX) && key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  // Solo risorse statiche previste (niente Supabase, token, CDN o media personali).
  if (url.origin !== new URL(ROOT).origin) return;
  const root = new URL(ROOT);
  const index = new URL("index.html", ROOT);
  const isAppPage = request.mode === "navigate" &&
    (url.pathname === root.pathname || url.pathname === index.pathname);
  if (!isAppPage && !urls.has(url.href)) return;
  const key = isAppPage ? new URL("index.html",ROOT).href : url.href;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(key);
    return cached || fetch(request);
  })());
});
