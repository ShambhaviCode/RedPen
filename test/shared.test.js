// A bill shared from another app: sw.js puts it aside on the phone, js/shared.js picks it up once.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
import { takeShared, SHELF } from '../public/js/shared.js';

const at = (path) => new URL(`../public/${path}`, import.meta.url);
function phone() {
  const shelves = new Map();
  return { has: async (n) => shelves.has(n), delete: async (n) => shelves.delete(n), open: async (n) => { if (!shelves.has(n)) shelves.set(n, new Map()); const m = shelves.get(n); return { put: async (k, r) => void m.set(k, r), keys: async () => [...m.keys()], match: async (k) => m.get(k) }; } };
}
async function worker(caches) {
  const on = {}, self = { location: { href: 'https://red.pen/sw.js' }, addEventListener: (name, fn) => { on[name] = fn; }, skipWaiting() {}, clients: {} };
  vm.runInNewContext(await readFile(at('sw.js'), 'utf8'), { self, caches, URL, Response, encodeURIComponent });
  return (request) => { let reply = null; on.fetch({ request, respondWith: (r) => { reply = r; } }); return reply; };
}
const share = (fill) => { const body = new FormData(); fill(body); return new Request('https://red.pen/share', { method: 'POST', body }); };

test('pictures and PDFs shared from another app arrive with their names, and only once', async () => {
  const caches = phone(), send = await worker(caches);
  const reply = await send(share((f) => { f.append('text', 'Look at this'); f.append('bill', new File(['one'], 'किराना bill.jpg', { type: 'image/jpeg' })); f.append('bill', new File(['two'], 'phone.pdf', { type: 'application/pdf' })); }));
  assert.deepEqual([reply.status, reply.headers.get('Location')], [303, 'https://red.pen/#shared']);
  const { files, words } = await takeShared(caches);
  assert.deepEqual(files.map((f) => [f.name, f.type, f.size]), [['किराना bill.jpg', 'image/jpeg', 3], ['phone.pdf', 'application/pdf', 3]]);
  assert.equal(words, '');
  assert.equal(await caches.has(SHELF), false);
  assert.deepEqual(await takeShared(caches), { files: [], words: '' });
});

test('a shared message is read as text, and every other request is left alone', async () => {
  const caches = phone(), send = await worker(caches);
  await send(share((f) => { f.append('title', 'Your order'); f.append('text', 'Masala dosa 2 x ₹90 = ₹200'); f.append('link', ''); }));
  assert.deepEqual(await takeShared(caches), { files: [], words: 'Your order\nMasala dosa 2 x ₹90 = ₹200' });
  assert.equal(send(new Request('https://red.pen/js/app.js')), null);
  assert.equal(send(new Request('https://red.pen/api/read', { method: 'POST', body: '{}' })), null);
});

test('the app can be installed: its file names real icons, and shares land where sw.js listens', async () => {
  const app = JSON.parse(await readFile(at('app.webmanifest'), 'utf8')), page = await readFile(at('index.html'), 'utf8');
  assert.match(page, /rel="manifest" href="app\.webmanifest"/);
  for (const icon of app.icons) { const png = await readFile(at(icon.src)), size = `${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`; assert.equal(size, icon.sizes); }
  assert.deepEqual([app.share_target.action, app.share_target.method, app.share_target.params.files[0].name], ['/share', 'POST', 'bill']);
});
