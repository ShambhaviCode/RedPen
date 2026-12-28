// Shows limit and refund notifications, and takes in a bill that another app shares. It caches no pages.
const SHELF = 'shared-bill';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then((open) => (open[0] ? open[0].focus() : self.clients.openWindow('./'))));
});

/** A shared bill waits on the phone until the page picks it up (js/shared.js). It isn't sent anywhere from here. */
async function shelve(request) {
  const form = await request.formData();
  await caches.delete(SHELF);
  const shelf = await caches.open(SHELF), files = form.getAll('bill').filter((f) => typeof f !== 'string' && f.size).slice(0, 20);
  await Promise.all(files.map((f, i) => shelf.put(`./shared/${i}`, new Response(f, { headers: { 'Content-Type': f.type || 'application/octet-stream', 'X-Name': encodeURIComponent(f.name || 'bill') } }))));
  const words = ['title', 'text', 'link'].map((k) => form.get(k)).filter((t) => typeof t === 'string' && t.trim()).join('\n');
  if (words && !files.length) await shelf.put('./shared/words', new Response(words));
  return Response.redirect(new URL('./#shared', self.location.href).href, 303);
}
self.addEventListener('fetch', (e) => {
  if (e.request.method === 'POST' && new URL(e.request.url).pathname.endsWith('/share')) e.respondWith(shelve(e.request));
});
