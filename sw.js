var C = 'wt-v7';
var LIBS = [
  'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'
];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(C).then(function (c) {
    return Promise.all(
      ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'].map(function (u) { return c.add(u).catch(function () {}); })
        .concat(LIBS.map(function (u) { return fetch(u, { mode: 'no-cors' }).then(function (r) { return c.put(u, r); }).catch(function () {}); }))
    );
  }));
  self.skipWaiting();
});
self.addEventListener('message', function (e) {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== C; }).map(function (k) { return caches.delete(k); }));
  }));
  self.clients.claim();
});
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var u = new URL(req.url);
  if (u.origin === location.origin) {
    e.respondWith(fetch(req).then(function (res) {
      var copy = res.clone();
      caches.open(C).then(function (c) { c.put(req, copy); });
      return res;
    }).catch(function () { return caches.match(req, { ignoreSearch: true }).then(function (r) { return r || caches.match('index.html'); }); }));
  } else if (u.hostname === 'cdnjs.cloudflare.com') {
    e.respondWith(caches.match(req).then(function (r) {
      return r || fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(C).then(function (c) { c.put(req, copy); });
        return res;
      });
    }));
  }
});

self.addEventListener('push', function (e) {
  var d = {};
  try { d = e.data.json(); } catch (x) {}
  e.waitUntil(self.registration.getNotifications({ tag: d.tag }).then(function (ns) {
    var n = 1;
    ns.forEach(function (x) { n += (x.data && x.data.n) || 1; x.close(); });
    return self.registration.showNotification(d.title || 'Worker Tracker', {
      body: n > 1 ? n + ' changes. Latest: ' + (d.body || '') : (d.body || ''),
      tag: d.tag, renotify: true, icon: 'icon-192.png', badge: 'icon-192.png',
      data: { n: n, url: d.url || './' }
    });
  }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window' }).then(function (cs) {
    for (var i = 0; i < cs.length; i++) { if ('focus' in cs[i]) return cs[i].focus(); }
    return clients.openWindow((e.notification.data && e.notification.data.url) || './');
  }));
});