// PronoClub — service worker : l'appli s'ouvre même sans réseau (dernière version connue)
const CACHE = 'pronoclub-v243';
const SHELL = ['./', './index.html', './app.css?v=14', './js/01-base.js?v=2','./js/02-moteur.js?v=2','./js/03-etat.js?v=10','./js/04-progression.js?v=4','./js/05-partage.js?v=3','./js/06-rendu.js?v=3','./js/07-jeux.js?v=2','./js/08-direct.js?v=3','./js/09-social.js?v=8','./js/10-evenements.js?v=2', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png', './icons/favicon.png', './v4.css?v=5','./v4.js?v=3','./bonus.js?v=1','./bonus.css?v=1','./vendor/gsap.min.js?v=1','./vendor/ScrollTrigger.min.js?v=1','./img/ballon.webp', './club.js?v=10','./ai.js?v=12','./plus.js?v=2','./noel.js?v=7','./club-match.js?v=17','./ui.css?v=7','./nuit.css?v=5','./passe.js?v=4','./prem.js?v=10','./google.js?v=5','./compte.js?v=4','./verif.js?v=2','./jeux2.js?v=6','./jeux2.css?v=10','./poulet.js?v=3','./casino2.js?v=2','./chatpro.js?v=2','./nuit.js?v=1','./ui.js?v=2','./match.js?v=4','./rt.js?v=5','./mpx.js?v=10', './instpop.js?v=4', './express.js?v=5', './fre.js?v=4', './i18n.js?v=17', './express.css?v=5','./lux.css?v=27','./fonts/inter.woff2','./fonts/archivo.woff2','./icons/mark.svg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Réseau d'abord (pour avoir les derniers matchs et résultats), cache en secours.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // Supabase, polices… : pas de cache
  // La page elle-même est toujours redemandée au serveur, pour que les mises à jour arrivent tout de suite.
  const page = req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('/index.html');
  // Fichiers versionnés (?v=…) : ils ne changent jamais, on les sert tout de suite depuis le cache (appli plus rapide).
  if (!page && /[?&]v=/.test(url.search) && /\.(js|css)$/.test(url.pathname)) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    })));
    return;
  }
  e.respondWith(
    (page ? fetch(req.url, {cache: 'no-cache', credentials: 'same-origin'}) : fetch(req)).then(res => {
      if (res.ok) {
        const copy = res.clone();
        const key = url.pathname.includes('/fixtures/') ? url.origin + url.pathname : req;
        caches.open(CACHE).then(c => c.put(key, copy));
      }
      return res;
    }).catch(() => caches.match(url.pathname.includes('/fixtures/') ? url.origin + url.pathname : req, {ignoreSearch: true})
      .then(r => r || (req.mode === 'navigate' ? caches.match('./index.html') : Response.error())))
  );
});

// Notifications reçues même quand l'appli est fermée
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data ? e.data.text() : '' }; }
  if (d.type === 'appel_fin') {
    e.waitUntil(self.registration.getNotifications({ tag: 'appel-' + d.cid }).then(L => L.forEach(n => n.close())));
    return;
  }
  if (d.type === 'appel') {
    e.waitUntil(self.registration.showNotification(d.title || 'Appel PronoClub', {
      body: d.body || 'Touche pour répondre', icon: 'icons/icon-192.png', badge: 'icons/favicon.png',
      tag: 'appel-' + d.cid, renotify: true, silent: false, requireInteraction: true,
      vibrate: [600, 300, 600, 300, 600, 300, 600, 300, 600],
      actions: [{ action: 'refuser', title: '❌ Refuser' }, { action: 'accepter', title: '✅ Accepter' }],
      data: { url: d.url || './', appel: d }
    }));
    return;
  }
  e.waitUntil(self.registration.showNotification(d.title || 'PronoClub', {
    body: d.body || '',
    icon: 'icons/icon-192.png',
    badge: 'icons/favicon.png',
    tag: d.tag || undefined,
    renotify: !!d.tag,
    data: { url: d.url || './' }
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const ap = e.notification.data && e.notification.data.appel;
  if (ap && e.action === 'refuser') {
    e.waitUntil(fetch('https://akxsucplmrdrbsmhdmvj.supabase.co/functions/v1/turn', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: 'sb_publishable_y0r-6RnFOCPZffZJSCxvQg_whwl47yx' }, body: JSON.stringify({ action: 'refuser', cid: ap.cid, de: ap.de, a: ap.a, rk: ap.rk }) }).catch(() => {}));
    return;
  }
  if (ap) e.notification.data.url = (ap.url || './') + (e.action === 'accepter' ? '&ok=1' : '');
  const url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) {
      if (c.url.startsWith(self.registration.scope) && 'focus' in c) {
        return c.focus().then(w => (w && 'navigate' in w) ? w.navigate(url) : w);
      }
    }
    return clients.openWindow(url);
  }));
});
