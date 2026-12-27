// The "Try every part" list: every row works, every Sarvam product is there, and the made-up bills really have the mistakes the page promises.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { check, taxOnTop } from '../public/js/check.js';
import { scan } from '../public/js/scan.js';
import { PASTED } from '../public/js/samples.js';

const file = (name) => new URL(`../public/${name}`, import.meta.url);
const page = await readFile(file('index.html'), 'utf8'), app = await readFile(file('js/app.js'), 'utf8');
const list = page.slice(page.indexOf('id="parts"'), page.indexOf('data-page="money"'));

test('every row has a button, and every button does something', () => {
  const rows = [...list.matchAll(/data-part="(\w+)"/g)].map((m) => m[1]), block = app.slice(app.indexOf('const TRY = {'), app.indexOf("querySelectorAll('[data-part]')"));
  assert.equal(rows.length, 8);
  assert.equal(list.match(/<li>/g).length, rows.length);
  for (const name of rows) assert.match(block, new RegExp(`^  ${name}: `, 'm'), name);
});

test('all eleven Sarvam products are on the list', () => {
  const named = new Set([...list.matchAll(/<small data-raw>([^<]+)</g)].flatMap((m) => m[1].split(', ')));
  assert.deepEqual([...named].sort(), ['Bulbul', 'Content Studio', 'Cowork', 'Dictate', 'Document AI', 'Saaras', 'Sarvam 105B', 'Sarvam Prism', 'Sarvam Translate', 'Token Factory', 'Voice Agents']);
});

test('the made-up photo and PDF are there and small enough to send', async () => {
  const pdf = await readFile(file('try/invoice.pdf')), photo = await readFile(file('try/bill.jpg'));
  assert.equal(pdf.subarray(0, 5).toString(), '%PDF-');
  assert.deepEqual([...photo.subarray(0, 2)], [0xff, 0xd8]);
  for (const name of ['try/invoice.pdf', 'try/bill.jpg']) assert.ok((await stat(file(name))).size < 200_000, name);
});

test('the mistakes the page promises are the ones the check finds', () => {
  const photo = { shop: 'Banyan Grocers', country: 'IN', currency: 'INR', items: [['Brown rice 1 kg', 2, 95, 190], ['Toor dal 1 kg', 1, 165, 165], ['Peanut butter', 1, 180, 180], ['Peanut butter', 1, 180, 180]].map(([name, qty, rate, amount]) => ({ name, qty, rate, mrp: null, amount })),
    charges: [{ name: 'Carry bag', percent: null, amount: 12 }, { name: 'Packing charge', percent: null, amount: 20 }], subtotal: 715, total: 747 };
  assert.ok(check(photo).flags.some((f) => f.amount === 180), 'the item charged twice');
  const pdf = { shop: 'Nimbus Broadband', country: 'IN', currency: 'INR', items: [['Fibre plan, 200 Mbps, one month', 799], ['Router rental', 100], ['Caller tunes pack', 49]].map(([name, amount]) => ({ name, qty: 1, rate: amount, mrp: null, amount })),
    charges: [{ name: 'Paper bill fee', percent: null, amount: 50 }, { name: 'GST', percent: 18, amount: 197.64 }], subtotal: 948, total: 1195.64 };
  const gst = check(pdf).flags.find((f) => /^GST/.test(f.title));
  assert.equal(gst.amount, 18, 'the wrong tax');
  assert.equal(gst.tax, 0, 'no tax on tax');
  assert.equal(taxOnTop(check(pdf).flags), 9); // only the paper bill fee was taxed
  assert.ok(check(scan(PASTED, 'IN')).flags.some((f) => f.amount === 20), 'the wrong sum');
});
