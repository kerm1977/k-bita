// service worker — offline real para viajeros sin datos
const VERSION = 'ce-v5';
const CACHE_APP = VERSION + '-app';
const CACHE_TILES = VERSION + '-tiles';
const CACHE_DATOS = VERSION + '-datos';
const MAX_TILES = 3000;

const APP_SHELL = [
  '/',
  '/cuenta',
  '/static/css/tico/tico_0_0.css',
  '/static/css/tico/tico_1_0.css',
  '/static/css/tico/tico_1_1.css',
  '/static/css/tico/tico_2_0.css',
  '/static/css/tico/tico_2_1.css',
  '/static/css/tico/tico_3_0.css',
  '/static/css/tico/tico_4_0.css',
  '/static/css/tico/tico_4_1_parte1.css',
  '/static/css/tico/tico_4_1_parte2.css',
  '/static/css/tico/tico_4_1_parte3.css',
  '/static/css/tico/tico_4_1_parte4.css',
  '/static/css/tico/tico_4_1_parte5.css',
  '/static/vendor/maplibre-gl.js',
  '/static/vendor/maplibre-gl.css',
  '/static/vendor/fuentes/Lora.ttf',
  '/static/pwa/favicon.svg',
  '/static/pwa/manifest.json',
  '/static/img/kabita-logo.png',
  '/static/js/almacen.js',
  '/static/js/mapa_parte1.js',
  '/static/js/mapa_parte2.js',
  '/static/js/mapa_parte3.js',
  '/static/js/mapa_busqueda.js',
  '/static/js/mapa_controles.js',
  '/static/js/tico/tico_datos.js',
  '/static/js/tico_render.js',
  '/static/js/reservacion_parte1.js',
  '/static/js/reservacion_parte2.js',
  '/static/js/reservacion_parte3.js',
  '/static/js/reservacion_parte4.js',
  '/static/js/reservacion_parte5.js',
  '/static/js/sesion.js',
  '/static/js/notificaciones.js',
  '/static/js/respaldo_local.js',
  '/static/js/vivo.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_APP).then((c) => c.addAll(APP_SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))
    )).then(() => self.clients.claim())
  );
});

async function limitarTiles(cache) {
  const keys = await cache.keys();
  if (keys.length > MAX_TILES) {
    for (let i = 0; i < keys.length - MAX_TILES; i++) {
      await cache.delete(keys[i]);
    }
  }
}

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;

  // tiles y estilos del mapa — cache primero, red de respaldo
  if (url.hostname.includes('openfreemap.org') || url.hostname.includes('tiles.openfreemap')) {
    e.respondWith(
      caches.open(CACHE_TILES).then(async (cache) => {
        const enCache = await cache.match(e.request);
        if (enCache) return enCache;
        try {
          const resp = await fetch(e.request);
          if (resp.ok) {
            cache.put(e.request, resp.clone());
            limitarTiles(cache);
          }
          return resp;
        } catch (err) {
          return enCache || Response.error();
        }
      })
    );
    return;
  }

  // paginas html — red primero siempre: ningun cambio del sitio queda escondido en cache
  if (e.request.mode === 'navigate' || (url.pathname === '/' || url.pathname.endsWith('.html') || url.pathname.startsWith('/estancia') || url.pathname.startsWith('/registro') || url.pathname.startsWith('/panel') || url.pathname.startsWith('/cuenta'))) {
    e.respondWith(
      (async () => {
        try {
          const resp = await fetch(e.request);
          if (resp.ok) {
            const cache = await caches.open(CACHE_APP);
            cache.put(e.request, resp.clone());
          }
          return resp;
        } catch (err) {
          const cache = await caches.open(CACHE_APP);
          const enCache = await cache.match(e.request) || await cache.match('/');
          return enCache || Response.error();
        }
      })()
    );
    return;
  }

  // api de propiedades — red primero, cache de respaldo (offline real)
  if (url.pathname.startsWith('/api/propiedades/lista') || url.pathname.startsWith('/api/v1/')) {
    e.respondWith(
      (async () => {
        try {
          const resp = await fetch(e.request);
          if (resp.ok) {
            const cache = await caches.open(CACHE_DATOS);
            cache.put(e.request, resp.clone());
          }
          return resp;
        } catch (err) {
          const cache = await caches.open(CACHE_DATOS);
          const enCache = await cache.match(e.request);
          return enCache || new Response(JSON.stringify({ ok: false, offline: true, error: 'sin conexion' }), {
            headers: { 'Content-Type': 'application/json' },
          });
        }
      })()
    );
    return;
  }

  // app shell y estaticos — cache primero con actualizacion en segundo plano
  // estaticos — RED PRIMERO siempre, cache solo de respaldo offline (orden 2026-12-14).
  // antes era cache-primero y los cambios del sitio quedaban escondidos una version atras
  if (url.origin === self.location.origin) {
    e.respondWith(
      (async () => {
        try {
          const resp = await fetch(e.request);
          if (resp.ok && (url.pathname.startsWith('/static/') || url.pathname === '/')) {
            const copia = resp.clone();
            caches.open(CACHE_APP).then((c) => c.put(e.request, copia));
          }
          return resp;
        } catch (err) {
          const enCache = await caches.match(e.request);
          return enCache || Response.error();
        }
      })()
    );
  }
});
