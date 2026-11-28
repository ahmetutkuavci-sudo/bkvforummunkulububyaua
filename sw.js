// BKV MUN & Forum Kulübü - PWA Service Worker (v1.0)
const CACHE_NAME = 'bkv-mun-cache-v1';
const STATIC_ASSETS = [
    './',
    'icon-192.png',
    'icon-512.png',
    'manifest.json'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            return cache.addAll(STATIC_ASSETS).catch((err) => {
                console.warn('[SW] Bazı varlıklar önbelleğe alınamadı:', err);
            });
        }).then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) => Promise.all(
            keys.map((key) => (key !== CACHE_NAME ? caches.delete(key) : undefined))
        )).then(() => self.clients.claim())
    );
});

// Network-first, ağ yoksa önbellek. Firebase / canlı istekler önbelleğe alınmaz.
self.addEventListener('fetch', (event) => {
    const req = event.request;
    const url = new URL(req.url);
    if (req.method !== 'GET' ||
        url.hostname.includes('firebase') ||
        url.hostname.includes('firestore') ||
        url.hostname.includes('googleapis') ||
        url.pathname.startsWith('/__/')) {
        return;
    }
    event.respondWith(
        fetch(req).then((networkRes) => {
            if (networkRes && networkRes.status === 200) {
                const resClone = networkRes.clone();
                caches.open(CACHE_NAME).then((cache) => cache.put(req, resClone));
            }
            return networkRes;
        }).catch(() => caches.match(req).then((cachedRes) => {
            if (cachedRes) return cachedRes;
            if (req.headers.get('accept')?.includes('text/html')) return caches.match('./');
        }))
    );
});
