/**
 * sw.js — Full Offline PWA Service Worker for Pokémon Chess Playground
 * Precaches all HTML, CSS, JS, Three.js + Draco WASM, all 10 3D Pokémon GLB models,
 * all 12 artwork PNGs, and all 44 active zero-BGM sound clips (~12 MB total).
 * Includes proper HTTP 206 Range-request handling so iOS/iPadOS Safari plays MP3s offline!
 */
const CACHE_NAME = 'pokechess-offline-v48';

const PRECACHE_URLS = [
  './',
  './index.html',
  './styles.css',
  './manifest.json',

  // JS engine, 3D renderer, Draco WASM & game data
  './js/lib/three.min.js',
  './js/lib/GLTFLoader.js',
  './js/lib/DRACOLoader.js',
  './js/lib/SkeletonUtils.js',
  './js/lib/draco/draco_decoder.js',
  './js/lib/draco/draco_decoder.wasm',
  './js/lib/draco/draco_wasm_wrapper.js',
  './js/engine.js',
  './js/pieces.js',
  './js/audio.js',
  './js/puzzles.js',
  './js/openings.js',
  './js/ai.js',
  './js/world3d.js',
  './js/board3d.js',
  './js/app.js',

  // 2D Artwork / Avatars / Icons
  './assets/w_k.png',
  './assets/w_q.png',
  './assets/w_r.png',
  './assets/w_b.png',
  './assets/w_n.png',
  './assets/w_p.png',
  './assets/b_k.png',
  './assets/b_q.png',
  './assets/b_r.png',
  './assets/b_b.png',
  './assets/b_n.png',
  './assets/b_p.png',

  // 3D Pokémon GLB Models
  './assets/models/w_q.glb',
  './assets/models/w_r.glb',
  './assets/models/w_b.glb',
  './assets/models/w_n.glb',
  './assets/models/w_p.glb',
  './assets/models/b_q.glb',
  './assets/models/b_r.glb',
  './assets/models/b_b.glb',
  './assets/models/b_n.glb',
  './assets/models/b_p.glb',

  // All 44 Active Zero-BGM Sound Effects & Voices
  './sounds/sfx/ash_cn_1.mp3',
  './sounds/sfx/ash_cn_2.mp3',
  './sounds/sfx/ash_cn_3.mp3',
  './sounds/sfx/bulbasaur_cute_1.mp3',
  './sounds/sfx/bulbasaur_cute_2.mp3',
  './sounds/sfx/bulbasaur_cute_3.mp3',
  './sounds/sfx/charmander_cute_1.mp3',
  './sounds/sfx/charmander_cute_2.mp3',
  './sounds/sfx/charmander_cute_3.mp3',
  './sounds/sfx/cynthia_yujie_1.mp3',
  './sounds/sfx/cynthia_yujie_2.mp3',
  './sounds/sfx/cynthia_yujie_3.mp3',
  './sounds/sfx/cynthia_yujie_5.mp3',
  './sounds/sfx/cynthia_yujie_6.mp3',
  './sounds/sfx/eevee_1.mp3',
  './sounds/sfx/eevee_2.mp3',
  './sounds/sfx/eevee_3.mp3',
  './sounds/sfx/eevee_4.mp3',
  './sounds/sfx/garchomp_cool_1.mp3',
  './sounds/sfx/garchomp_cool_2.mp3',
  './sounds/sfx/garchomp_cool_3.mp3',
  './sounds/sfx/greninja_cool_1.mp3',
  './sounds/sfx/greninja_cool_2.mp3',
  './sounds/sfx/greninja_cool_3.mp3',
  './sounds/sfx/mew_1.mp3',
  './sounds/sfx/mew_2.mp3',
  './sounds/sfx/mew_3.mp3',
  './sounds/sfx/mew_4.mp3',
  './sounds/sfx/mimikyu_1.mp3',
  './sounds/sfx/pika_tap_1.mp3',
  './sounds/sfx/pika_tap_2.mp3',
  './sounds/sfx/pika_tap_3.mp3',
  './sounds/sfx/pika_tap_4.mp3',
  './sounds/sfx/pika_tap_5.mp3',
  './sounds/sfx/pika_thunderbolt.mp3',
  './sounds/sfx/pokeball_pop.mp3',
  './sounds/sfx/psyduck_1.mp3',
  './sounds/sfx/skill_super.mp3',
  './sounds/sfx/ui_ding.mp3',
  './sounds/sfx/win_heal.mp3',
  './sounds/sfx/win_lvlup.mp3',
  './sounds/sfx/wobbuffet_sonansu_1.mp3',
  './sounds/sfx/wobbuffet_sonansu_2.mp3',
  './sounds/sfx/wobbuffet_sonansu_3.mp3',
];

async function broadcast(msg) {
  const clients = await self.clients.matchAll({ includeUncontrolled: true });
  for (const client of clients) {
    client.postMessage(msg);
  }
}

async function precacheAll(forceRefresh = false) {
  const cache = await caches.open(CACHE_NAME);
  const total = PRECACHE_URLS.length;
  let done = 0;

  const fetchOne = async (url) => {
    try {
      if (!forceRefresh) {
        const existing = await cache.match(url, { ignoreSearch: true });
        if (existing) {
          done++;
          return;
        }
      }
      const req = new Request(url, { cache: 'reload' });
      let res = await fetch(req);
      if (!res.ok) {
        // Retry once on transient blip
        res = await fetch(req);
      }
      if (res && res.ok) {
        await cache.put(url, res.clone());
      }
    } catch (_) {
      // Never abort entire precache for one failed item
    } finally {
      done++;
      if (done === total || done % 5 === 0) {
        broadcast({ type: 'CACHE_PROGRESS', done, total, cacheName: CACHE_NAME });
      }
    }
  };

  // Fetch in parallel batches of 6 so mobile Safari stays fast & responsive
  const BATCH = 6;
  for (let i = 0; i < PRECACHE_URLS.length; i += BATCH) {
    const slice = PRECACHE_URLS.slice(i, i + BATCH);
    await Promise.all(slice.map(fetchOne));
  }

  const keys = await cache.keys();
  broadcast({
    type: 'CACHE_READY',
    done: Math.min(keys.length, total),
    total,
    cacheName: CACHE_NAME,
  });
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    precacheAll(false).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(
        names.filter((n) => n !== CACHE_NAME).map((n) => caches.delete(n))
      ))
      .then(() => self.clients.claim())
      .then(async () => {
        const cache = await caches.open(CACHE_NAME);
        const keys = await cache.keys();
        broadcast({
          type: 'CACHE_READY',
          done: Math.min(keys.length, PRECACHE_URLS.length),
          total: PRECACHE_URLS.length,
          cacheName: CACHE_NAME,
        });
      })
  );
});

self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type === 'CHECK_CACHE') {
    caches.open(CACHE_NAME).then(async (cache) => {
      const keys = await cache.keys();
      const total = PRECACHE_URLS.length;
      if (keys.length >= total) {
        broadcast({ type: 'CACHE_READY', done: total, total, cacheName: CACHE_NAME });
      } else {
        await precacheAll(false);
      }
    });
  } else if (data.type === 'PRECACHE_ALL') {
    precacheAll(!!data.force);
  }
});

// Proper HTTP 206 Partial Content builder for iOS/iPadOS Safari offline MP3 audio
async function buildRangeResponse(cachedResponse, rangeHeader) {
  const buf = await cachedResponse.arrayBuffer();
  const total = buf.byteLength;
  const match = /bytes=(\d*)-(\d*)/.exec(rangeHeader || '');
  if (!match) return cachedResponse;

  let start = match[1] ? parseInt(match[1], 10) : 0;
  let end = match[2] ? parseInt(match[2], 10) : total - 1;
  if (isNaN(start) || start < 0) start = 0;
  if (isNaN(end) || end >= total) end = total - 1;
  if (start > end) start = 0;

  const sliced = buf.slice(start, end + 1);
  const headers = new Headers(cachedResponse.headers);
  headers.set('Content-Range', `bytes ${start}-${end}/${total}`);
  headers.set('Content-Length', String(sliced.byteLength));
  headers.set('Accept-Ranges', 'bytes');

  return new Response(sliced, {
    status: 206,
    statusText: 'Partial Content',
    headers,
  });
}

function fetchWithTimeout(request, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
    fetch(request).then(
      (res) => { clearTimeout(timer); resolve(res); },
      (err) => { clearTimeout(timer); reject(err); }
    );
  });
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const pathname = url.pathname;
  const isHeavyStatic = /\.(glb|png|mp3|wasm|jpg|jpeg|webp|svg)$/i.test(pathname);
  const isNav = req.mode === 'navigate' || pathname.endsWith('/') || pathname.endsWith('/index.html');

  // Heavy binary assets (models, audio, images, wasm): Cache-First for instant offline/mobile load!
  if (isHeavyStatic) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(req, { ignoreSearch: true });
      if (cached) {
        if (req.headers.has('range')) {
          return buildRangeResponse(cached, req.headers.get('range'));
        }
        return cached;
      }
      try {
        const net = await fetch(req);
        if (net && net.ok && net.status === 200) {
          cache.put(url.pathname, net.clone()).catch(() => {});
        }
        return net;
      } catch (_) {
        return new Response('', { status: 503 });
      }
    })());
    return;
  }

  // HTML / JS / CSS: Network-First with fast 3s timeout -> Seamless Offline Cache Fallback!
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      const net = await fetchWithTimeout(req, 3000);
      if (net && net.ok && net.status === 200) {
        cache.put(isNav ? './index.html' : url.pathname, net.clone()).catch(() => {});
      }
      return net;
    } catch (_) {
      const cached = await cache.match(req, { ignoreSearch: true });
      if (cached) return cached;
      if (isNav) {
        const fallback = await cache.match('./index.html', { ignoreSearch: true })
          || await cache.match('./', { ignoreSearch: true });
        if (fallback) return fallback;
      }
      return new Response('Offline', { status: 503 });
    }
  })());
});
