import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { GET, POST } from '../api/[route].js';

const status = async (handler, path, method) => (await handler(new Request(`http://app/api/${path}`, { method }))).status;

test('every route file is reachable, through a single server function', async () => {
  assert.deepEqual(await readdir(new URL('../api', import.meta.url)), ['[route].js']);
  for (const file of await readdir(new URL('../routes', import.meta.url))) {
    const name = file.replace('.js', ''), route = await import(`../routes/${file}`);
    assert.notEqual(await status(route.GET ? POST : GET, name, route.GET ? 'POST' : 'GET'), 404, name);
  }
});

test('an unknown address or method is refused', async () => {
  assert.equal(await status(GET, 'nothing', 'GET'), 404);
  assert.equal(await status(GET, 'constructor', 'GET'), 404);
  assert.equal(await status(GET, 'read', 'GET'), 405);
});

test('every page is sent with the browser protections, and they allow what the page needs', async () => {
  const { headers } = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url), 'utf8')), all = Object.fromEntries(headers[0].headers.map((h) => [h.key, h.value]));
  for (const k of ['Content-Security-Policy', 'X-Content-Type-Options', 'X-Frame-Options', 'Referrer-Policy', 'Permissions-Policy']) assert.ok(all[k], k);
  assert.match(all['Content-Security-Policy'], /script-src 'self'/);
  assert.doesNotMatch(all['Content-Security-Policy'], /script-src[^;]*'unsafe-(?:inline|eval)'/);
  assert.match(all['Permissions-Policy'], /camera=\(self\), microphone=\(self\)/);
  assert.doesNotMatch(await readFile(new URL('../public/index.html', import.meta.url), 'utf8'), /<script(?![^>]*src=)|\son[a-z]+=/); // nothing the policy would block
});
test('the server log never holds what somebody sent', async () => {
  const lines = [], real = console.error;
  console.error = (...x) => lines.push(x.join(' '));
  try {
    const { route, body } = await import('../lib/http.js');
    const res = await route(async (request) => { const { text } = await body(request); throw new Error(`could not read ${text}`); })(new Request('http://app/api/read', { method: 'POST', body: JSON.stringify({ text: 'SECRET BILL 4521' }) }));
    assert.equal(res.status, 500);
    assert.ok(res.headers.get('X-Request-Id'));
    assert.doesNotMatch(JSON.stringify(await res.json()), /SECRET/);
  } finally { console.error = real; }
  assert.equal(lines.length, 1);
  assert.doesNotMatch(lines[0], /SECRET|4521/);
  assert.equal(JSON.parse(lines[0]).route, '/api/read');
});
