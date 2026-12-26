/* toolo — офлайн-режим: страницы берём из сети, при отсутствии связи — из кэша; файлы оформления и библиотеки — из кэша. */
const V = 'toolo-v4';
const CORE = ['/', '/instrumenty/', '/offline.html', '/assets/theme.css', '/assets/seo.css', '/assets/mod/mod.css?v=13', '/assets/catalog.js?v=2', '/icon.svg'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
const LIBS = /^https:\/\/(cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net)\//;
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === location.origin && (u.pathname.startsWith('/api/') || u.pathname === '/sw.js')) return;
  if (r.mode === 'navigate') {
    e.respondWith(fetch(r).then(res => { const cp = res.clone(); if (res.ok) caches.open(V).then(c => c.put(r, cp)); return res; })
      .catch(() => caches.match(r).then(m => m || caches.match('/offline.html'))));
    return;
  }
  // показатели (МРП, МЗП…), каталог и переводы меняются часто — всегда берём свежие, из кэша только без связи
  if (u.origin === location.origin && (u.pathname === '/assets/data/rates.js' || u.pathname === '/assets/catalog.js' || u.pathname.startsWith('/assets/i18n/'))) {
    e.respondWith(fetch(r).then(res => { const cp = res.clone(); if (res.ok) caches.open(V).then(c => c.put(r, cp)); return res; }).catch(() => caches.match(r)));
    return;
  }
  if ((u.origin === location.origin && (u.pathname.startsWith('/assets/') || u.pathname.startsWith('/icons/'))) || LIBS.test(r.url)) {
    e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => { if (res.ok || res.type === 'opaque') { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); } return res; })));
  }
});
