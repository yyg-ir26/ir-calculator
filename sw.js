const CACHE_VERSION = 'ir-suite-v20261221';
const APP_SHELL = [
  './',
  'index.html',
  'IMAGE_CREDITS.md',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png',
  'icons/favicon-32.png'
];

const OPTIONAL_ANATOMY_ASSETS = [
  'assets/anatomy/liver-segments.svg',
  'assets/anatomy/liver-vasculature.svg',
  'assets/anatomy/biliary-system.svg',
  'assets/anatomy/renal-collecting.png',
  'assets/anatomy/abdominal-aorta.svg',
  'assets/anatomy/internal-iliac.svg',
  'assets/anatomy/abdominal-pelvic-veins.jpg',
  'assets/anatomy/upper-extremity-arteries.jpg',
  'assets/anatomy/upper-extremity-veins.jpg',
  'assets/anatomy/lower-extremity-arteries.jpg',
  'assets/anatomy/lower-extremity-veins.jpg',
  'assets/anatomy/whole-body-vasculature.svg'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then(async cache => {
      await cache.addAll(APP_SHELL);
      await Promise.all(OPTIONAL_ANATOMY_ASSETS.map(url => cache.add(url).catch(() => {})));
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE_VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;

  const isHtmlOrManifest = req.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('.webmanifest');

  if (isHtmlOrManifest) {
    event.respondWith(
      caches.open(CACHE_VERSION).then(async cache => {
        try {
          const res = await fetch(req);
          if (res && res.status === 200) cache.put(req, res.clone());
          return res;
        } catch {
          return (await cache.match(req, { ignoreSearch: true }))
            || (await cache.match('./'))
            || (await cache.match('index.html'));
        }
      })
    );
    return;
  }

  event.respondWith(
    caches.open(CACHE_VERSION).then(async cache => {
      const cached = await cache.match(req, { ignoreSearch: true });
      const network = fetch(req).then(res => {
        if (res && res.status === 200) cache.put(req, res.clone());
        return res;
      }).catch(() => cached);
      return cached || network;
    })
  );
});