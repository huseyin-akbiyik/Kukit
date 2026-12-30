// Kukit bildirimleri (D53): service worker'a eklenir (vite.config.ts › workbox.importScripts).
// Uygulama takvimi önbelleğe yazar (src/services/bildirim.ts); burada zamanı gelenler gösterilir. Uygulama ekranda
// açıksa sistem bildirimi gösterilmez (uygulama içinde zaten görünüyor), yalnız "gösterildi" sayılır.
const ONB = 'bildirim-takvimi',
  K = './__bildirim/';
const oku = async (k) => {
  const r = await (await caches.open(ONB)).match(K + k);
  return r ? r.json() : null;
};
const yaz = async (k, v) => (await caches.open(ONB)).put(K + k, new Response(JSON.stringify(v)));

async function gonder() {
  const L = (await oku('takvim')) || [],
    G = new Set((await oku('gosterilen')) || []),
    sorulan = new Set((await oku('sorulan')) || []),
    simdi = Date.now();
  const acik = (await clients.matchAll({ type: 'window' })).some(
    (c) => c.visibilityState == 'visible',
  );
  // Dünden kalan öğün bildirimleri kalkar (D150)
  const gece = new Date().setHours(0, 0, 0, 0);
  for (const n of await self.registration.getNotifications())
    if (n.data && n.data.kat == 'ogun' && n.data.g < gece) n.close();
  for (const x of L) {
    // Zamanı gelmiş, 6 saatten eski olmayan, daha önce gösterilmemiş
    if (x.z > simdi || x.z < simdi - 6 * 36e5 || G.has(x.id)) continue;
    G.add(x.id);
    if (!acik) {
      await self.registration.showNotification(x.b, {
        body: x.m,
        // Her öğün ayrı durur: kahvaltı cevapsızken akşam da gelir (D150)
        tag: x.kat == 'ogun' ? x.id : x.kat,
        icon: 'pwa-192x192.png',
        badge: 'bildirim-96x96.png',
        lang: 'tr',
        // Öğün: kaydırılana kadar panelde durur (Android)
        requireInteraction: x.kat == 'ogun',
        renotify: x.kat == 'ogun',
        // iPhone web bildiriminde düğme göstermez; dokununca uygulama açılır
        actions: x.kayit
          ? [
              { action: 'yedim', title: 'Yedim' },
              { action: 'yemedim', title: 'Yemedim' },
            ]
          : [],
        data: { h: x.h, k: x.k, id: x.id, kat: x.kat, wk: x.wk, g: x.g, n: x.n, kayit: x.kayit },
      });
      // Yalnız gerçekten sorulan öğün cevapsız kalınca yenmiş sayılır (D171)
      if (x.kayit) sorulan.add(x.id + '|' + x.n);
    }
  }
  await yaz('gosterilen', [...G].slice(-100));
  await yaz('sorulan', [...sorulan].slice(-100));
}

self.addEventListener('periodicsync', (e) => {
  if (e.tag == 'bildirim') e.waitUntil(gonder());
});
self.addEventListener('message', (e) => {
  if (e.data && e.data.tur == 'bildirim-gonder') e.waitUntil(gonder());
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const c = e.notification.data || {},
    h = c.h || 'plan';
  // Yedim / Yemedim: uygulama açılmaz; cevap saklanır, uygulama açıkken hemen, değilse açılınca işlenir
  if (e.action == 'yedim' || e.action == 'yemedim') {
    e.waitUntil(
      (async () => {
        await yaz('cevap/' + c.id, { c, evet: e.action == 'yedim' });
        const L = await clients.matchAll({ type: 'window', includeUncontrolled: true });
        if (L.length) L[0].postMessage({ tur: 'bildirim-cevap' });
      })(),
    );
    return;
  }
  e.waitUntil(
    (async () => {
      const L = await clients.matchAll({ type: 'window', includeUncontrolled: true });
      if (L.length) {
        L[0].postMessage({ tur: 'bildirim-ac', h });
        return L[0].focus();
      }
      return clients.openWindow('./?hedef=' + h);
    })(),
  );
});
