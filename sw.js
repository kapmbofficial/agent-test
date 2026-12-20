/* 아주 단순한 서비스 워커: 이미지는 캐시, 나머지는 항상 새로 받음(수정이 바로 보이게) */
const IMG = 'kapmb-' + (self.registration.scope.includes('/agent-test/') ? 'test' : 'main') + '-img-v1';
self.addEventListener('install', (e) => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method === 'GET' && u.origin === location.origin && u.pathname.includes('/images/')) {
    e.respondWith(caches.open(IMG).then((c) => c.match(e.request).then((hit) => hit || fetch(e.request).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; }))));
  }
});
