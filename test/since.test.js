// What changed since the last bill: only the same thing, in the same money, from an earlier day.
import test from 'node:test';
import assert from 'node:assert/strict';
import { since, billDay } from '../public/js/since.js';
import { BEFORE } from '../public/js/samples.js';

const line = ([name, qty, rate, amount]) => ({ name, qty, rate, mrp: null, amount });
const bill = (date, items, charges = [], more = {}) => ({ shop: 'Banyan Grocers', date, country: 'IN', currency: 'INR', kind: 'shopping', items: items.map(line), charges: charges.map(([name, amount, percent = null]) => ({ name, percent, amount })), subtotal: null, total: null, ...more });
const old = (b, id = 'old', at = 0) => ({ id, at, bill: b });

test('a price that went up is shown with what it adds to this bill', () => {
  const r = since(bill('26 Dec 2026', [['Brown rice 1 kg', 2, 95, 190], ['Toor dal 1 kg', null, null, 165], ['Peanut butter', 1, 180, 180]]), [old(bill('28 Nov 2026', [['Brown rice 1 kg', 1, 88, 88], ['Toor Dal, 1 kg', 2, 150, 300], ['Peanut butter', 1, 180, 180]]))]);
  assert.deepEqual(r.changed.map((c) => [c.name, c.was, c.now, c.diff, c.more]), [['Toor dal 1 kg', 150, 165, 15, 15], ['Brown rice 1 kg', 88, 95, 7, 14]]);
  assert.equal(r.more, 29);
  assert.equal(new Date(r.day).getMonth(), 10);
});

test('cheaper things come last and never make the extra look smaller', () => {
  const r = since(bill('26 Dec 2026', [['Oats 500 g', 1, 90, 90], ['Jaggery', 3, 60, 180]]), [old(bill('1 Dec 2026', [['Oats 500 g', 1, 99, 99], ['Jaggery', 1, 50, 50]]))]);
  assert.deepEqual(r.changed.map((c) => c.diff), [10, -9]);
  assert.equal(r.more, 30);
});

test('another size, another currency, a later bill and the bill itself are never compared', () => {
  const now = bill('26 Dec 2026', [['Brown rice 1 kg', 1, 95, 95]]);
  assert.equal(since(now, [old(bill('1 Dec 2026', [['Brown rice 5 kg', 1, 400, 400]]))]), null);
  assert.equal(since(now, [old(bill('1 Dec 2026', [['Brown rice 1 kg', 1, 2, 2]], [], { currency: 'USD' }))]), null);
  assert.equal(since(now, [old(bill('27 Dec 2026', [['Brown rice 1 kg', 1, 80, 80]]))]), null);
  assert.equal(since(now, [old(bill('1 Dec 2026', [['Brown rice 1 kg', 1, 80, 80]]), 'me')], { id: 'me' }), null);
});

test('another shop counts for groceries, by name, and not for a meal', () => {
  const at = (shop, kind, date, price) => bill(date, [['Veg thali', 1, price, price]], [], { shop, kind });
  assert.equal(since(at('Lotus Bowl', 'shopping', '26 Dec 2026', 120), [old(at('Neem Mart', 'shopping', '2 Dec 2026', 100))]).changed[0].shop, 'Neem Mart');
  assert.equal(since(at('Lotus Bowl', 'restaurant', '26 Dec 2026', 120), [old(at('Neem Mart', 'restaurant', '2 Dec 2026', 100))]), null);
  // The same shop wins, even when the other bill is newer.
  assert.equal(since(at('Lotus Bowl', 'shopping', '26 Dec 2026', 120), [old(at('Neem Mart', 'shopping', '20 Dec 2026', 100), 'a'), old(at('LOTUS BOWL', 'shopping', '2 Dec 2026', 110), 'b')]).changed[0].was, 110);
});

test('a fee that wasn’t there last time is named, a tax or a discount is not', () => {
  const r = since(bill('26 Dec 2026', [['Oats', 1, 90, 90]], [['Carry bag', 12], ['Packing charge', 20], ['CGST', 5], ['Festival discount', -10]]), [old(bill('1 Dec 2026', [['Oats', 1, 90, 90]], [['Carry bag', 12]]))]);
  assert.deepEqual([r.changed, r.fresh], [[], [{ name: 'Packing charge', amount: 20 }]]);
});

test('the same bill added twice is pointed out, and not compared with itself', () => {
  const b = bill('26 Dec 2026', [['Oats', 1, 90, 90]], [], { total: 90 }), r = since(b, [old(structuredClone(b))], { id: 'new' });
  assert.equal(r.twin.id, 'old');
  assert.deepEqual(r.changed, []);
  const undated = { ...b, date: '' };
  assert.equal(since(undated, [old(structuredClone(undated))], { id: 'new' }), null); // two equal coffees on days nobody can tell
});

test('days are read the way the country writes them, and an unclear one is left alone', () => {
  const iso = (t) => (t === null ? null : new Date(t).toLocaleDateString('en-CA'));
  for (const [text, country, want] of [['26 Dec 2026', 'IN', '2026-12-26'], ['Made-up bill, 26 Dec 2026', 'IN', '2026-12-26'], ['03/04/2026', 'IN', '2026-04-03'], ['03/04/2026', 'US', '2026-03-04'], ['2026-12-01', 'IN', '2026-12-01'], ['Dec 5, 2026', 'US', '2026-12-05'], ['5.12.26', 'DE', '2026-12-05'], ['31/02/2026', 'IN', null], ['yesterday', 'IN', null], ['', 'IN', null]]) assert.equal(iso(billDay(text, country)), want, text);
});

test('the made-up photo has a bill from last month to stand beside', () => {
  const photo = bill('26 Dec 2026', [['Brown rice 1 kg', 2, 95, 190], ['Toor dal 1 kg', 1, 165, 165], ['Peanut butter', 1, 180, 180], ['Peanut butter', 1, 180, 180]], [['Carry bag', 12], ['Packing charge', 20]], { subtotal: 715, total: 747 });
  const r = since(photo, [old(BEFORE)]);
  assert.deepEqual([r.changed.length, r.more, r.fresh.map((f) => f.name)], [2, 31, ['Packing charge']]);
  assert.equal(BEFORE.items.reduce((n, i) => n + i.amount, 0) + BEFORE.charges[0].amount, BEFORE.total);
});
