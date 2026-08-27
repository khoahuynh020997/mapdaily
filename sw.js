/**
 * Service Worker — cache file app để chạy offline.
 * Không gọi Supabase / REST. Không can thiệp CDN (tránh lỗi CORS vặt).
 */

const CACHE_NAME = 'map-daily-local-v10';

const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './css/styles.css',
  './js/config.js',
  './js/data.js',
  './js/ui.js',
  './js/render.js',
  './js/app.js',
  './js/activation.js',
  './js/supabase.js',
  './manifest.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE).catch((err) => {
        console.warn('Một số file không cache được:', err);
      });
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      );
    })
  );
  self.clients.claim();
});

function isBlockedCloud(url) {
  const host = url.hostname.toLowerCase();
  const href = url.href.toLowerCase();
  return (
    host.endsWith('supabase.co') ||
    host.includes('supabase') ||
    href.includes('/rest/v1/') ||
    href.includes('/storage/v1/')
  );
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try {
    url = new URL(req.url);
  } catch {
    return;
  }

  if (!url.protocol.startsWith('http')) return;

  // Mọi gọi Supabase / REST cloud còn sót → trả JSON rỗng, không fetch mạng
  if (isBlockedCloud(url)) {
    event.respondWith(
      new Response('[]', {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      })
    );
    return;
  }

  // CDN Tailwind / Font Awesome / Maps / Zalo: để trình duyệt tự tải, SW không xen
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req)
        .then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return response;
        })
        .catch(() => cached || (req.mode === 'navigate' ? caches.match('./index.html') : undefined));

      return cached || network;
    })
  );
});
