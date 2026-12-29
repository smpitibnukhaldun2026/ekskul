/* Service worker Appweb Ekskul.
 * Naikkan VERSION setiap kali Anda mengubah berkas aplikasi, supaya pengguna
 * mendapat pemberitahuan "Versi baru tersedia". */
const VERSION = '2.7.0-pwa.2';
const APP_CACHE = 'ekskul-app-' + VERSION;
const CDN_CACHE = 'ekskul-cdn-v1';
const MEREK_CACHE = 'ekskul-merek'; // diisi js/merek.js: ikon & manifest pilihan Koordinator

const APP_FILES = [
  './',
  './css/app.css',
  './js/config.js',
  './js/outbox.js',
  './js/merek.js',
  './js/pwa.js',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png'
];

const FA = 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/';
const FONT_CSS = 'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap';
const CDN_FILES = [
  'https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js',
  'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js',
  FA + 'css/all.min.css',
  FA + 'webfonts/fa-solid-900.woff2',
  FA + 'webfonts/fa-regular-400.woff2',
  FONT_CSS
];
const CDN_HOSTS = ['cdn.jsdelivr.net', 'cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

// Pustaka CDN: satu yang gagal tidak boleh menggagalkan pemasangan aplikasi.
async function simpanCdn(url) {
  const cache = await caches.open(CDN_CACHE);
  if (await cache.match(url, { ignoreVary: true })) return;
  const res = await fetch(url, { mode: 'cors', credentials: 'omit' });
  if (!res.ok) return;
  if (url === FONT_CSS) {
    const css = await res.clone().text();
    const fonts = [...new Set([...css.matchAll(/url\((https:[^)]+)\)/g)].map((m) => m[1]))];
    await Promise.allSettled(fonts.map(simpanCdn));
  }
  await cache.put(url, res);
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(APP_CACHE);
    await cache.addAll(APP_FILES.map((f) => new Request(f, { cache: 'reload' })));
    await Promise.allSettled(CDN_FILES.map(simpanCdn));
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    // Hanya cache milik aplikasi ini: di github.io satu domain dipakai banyak repo.
    await Promise.all(keys
      .filter((k) => k.startsWith('ekskul-') && k !== APP_CACHE && k !== CDN_CACHE && k !== MEREK_CACHE)
      .map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

// Utamakan jaringan supaya perubahan (mis. js/config.js) langsung terbaca;
// pakai cache bila offline atau jaringan lebih lambat dari 3 detik.
async function jaringanDulu(event, kunci) {
  const cache = await caches.open(APP_CACHE);
  const jaringan = fetch(event.request).then(async (res) => {
    if (res.ok && !res.redirected) await cache.put(kunci, res.clone());
    return res;
  });
  event.waitUntil(jaringan.catch(() => {}));
  const tersimpan = await cache.match(kunci);
  if (!tersimpan) return jaringan;
  const batas = new Promise((ok) => setTimeout(() => ok(tersimpan), 3000));
  return Promise.race([jaringan.catch(() => tersimpan), batas]);
}

async function cacheDulu(request, namaCache) {
  const cache = await caches.open(namaCache);
  const hit = await cache.match(request, { ignoreVary: true });
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok || res.type === 'opaque') await cache.put(request, res.clone());
  return res;
}

// Ikon pilihan Koordinator; bila cache-nya terhapus, pakai ikon bawaan.
async function sajikanMerek(req, url) {
  const hit = await (await caches.open(MEREK_CACHE)).match(req);
  if (hit) return hit;
  const cadangan = url.pathname.endsWith('.png') ? './icons/icon-' + (url.pathname.includes('-512') ? 512 : 192) + '.png' : './manifest.json';
  return (await (await caches.open(APP_CACHE)).match(cadangan)) || fetch(cadangan);
}

const ROOT = new URL('./', self.location).href;
const APP_URLS = new Set(APP_FILES.map((f) => new URL(f, self.location).href));

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (CDN_HOSTS.includes(url.hostname)) {
    event.respondWith(cacheDulu(req, CDN_CACHE));
    return;
  }
  // Data Google Apps Script & gambar Drive tidak pernah di-cache di sini.
  if (url.origin !== self.location.origin) return;

  const bersih = url.origin + url.pathname;
  if (bersih.startsWith(ROOT + 'icons/merek-') || (bersih === ROOT + 'manifest.json' && url.searchParams.has('merek'))) {
    event.respondWith(sajikanMerek(req, url));
    return;
  }
  if (req.mode === 'navigate') {
    if (bersih === ROOT || bersih === ROOT + 'index.html') event.respondWith(jaringanDulu(event, ROOT));
    return;
  }
  if (!APP_URLS.has(bersih)) return;
  event.respondWith(bersih.includes('/icons/') ? cacheDulu(req, APP_CACHE) : jaringanDulu(event, bersih));
});
