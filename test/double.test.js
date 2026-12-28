// The second look at every bill: each number ends up as it is printed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { double, tidy } from '../lib/double.js';
import { check } from '../public/js/check.js';
import { cleanBill } from '../lib/parse.js';

const bill = (items, charges, subtotal, total, currency = 'INR') => ({ shop: 'Lotus Bowl', country: 'IN', currency, items: items.map(([name, qty, rate, amount]) => ({ name, qty, rate, mrp: null, amount })), charges: charges.map(([name, percent, amount]) => ({ name, percent, amount })), subtotal, total });
const proven = (b) => check(b).flags.filter((f) => ['maths', 'twice'].includes(f.kind)).map((f) => f.amount);

test('a misread amount is put right from its own line', () => {
  const text = 'Lotus Bowl\nCoconut water 1 x ₹60 = ₹60\nVeg momos 2 x ₹110 = ₹220\nLemon rice 3 x ₹95 = ₹285\nSubtotal ₹565\nGST 5% ₹58.25\nTotal ₹623.25';
  const read = double(bill([['Coconut water', 1, 60, 60], ['Veg momos', 2, 110, 220], ['Lemon rice', 3, 95, 220]], [['GST', 5, 58.25]], 565, 623.25), text);
  assert.equal(read.items[2].amount, 285);
  assert.deepEqual(proven(read), [30]);
});

test('a misread price is put right, and a wrong sum on the bill stays wrong', () => {
  const text = 'Lotus Bowl\nItem  Qty  Rate  Amount\nVeg momos  1  Rs 110  Rs 140\nLemon rice  2  Rs 95  Rs 190\nTomato soup  3  Rs 85  Rs 255\nTotal Rs 585';
  const read = double(bill([['Veg momos', 1, 110, 140], ['Lemon rice', 2, 95, 190], ['Tomato soup', 3, 80, 255]], [], null, 585), text);
  assert.equal(read.items[2].rate, 85);
  assert.deepEqual(proven(read), [30]);
});

test('a price taken for the amount, and a count that was skipped, are put right', () => {
  const euros = double(bill([['Veg momos', 1, 5.5, 5.5], ['Tomato soup', 3, 4.25, 4.25]], [], null, 18.25, 'EUR'), 'Lotus Bowl\nVeg momos 1 x €5,50 = €5,50\nTomato soup 3 x €4,25 = €12,75\nGesamt €18,25');
  assert.deepEqual([euros.items[1].amount, proven(euros)], [12.75, []]);
  const dots = double(bill([['Fruit bowl', null, null, 420]], [], null, 420), 'Lotus Bowl\nFruit bowl 3 x ₹140 ........ ₹420\nTotal ₹420');
  assert.deepEqual([dots.items[0].qty, dots.items[0].rate], [3, 140]);
});

test('a total taken from the wrong line is put right when the printed sums agree', () => {
  const text = 'Teak and Thyme\nTofu wrap 2 x ₹185 = ₹370\nGinger tea 1 x ₹35 = ₹35\nSubtotal ₹405\nGST 5% ₹20.25\nTotal ₹425.25';
  const read = double(bill([['Tofu wrap 2 x', 2, 185, 370], ['Ginger tea', 1, 35, 35]], [['GST', 5, 20.25]], 405, 405), text);
  assert.deepEqual([read.items[0].name, read.subtotal, read.total], ['Tofu wrap', 405, 425.25]);
  // A bill whose own sums disagree keeps what is printed, so the check can point it out.
  assert.equal(double(bill([['Tofu wrap', 2, 185, 370], ['Ginger tea', 1, 35, 35]], [['GST', 5, 20.25]], 405, 455.25), text.replace('425.25', '455.25')).total, 455.25);
});

test('an extra that moved out of the items takes its share of the subtotal along', () => {
  // The broadband invoice from "Try every part": the caller tunes are an extra, and only the tax is wrong.
  const text = 'Nimbus Broadband\nFibre plan, 200 Mbps, one month ₹799.00\nRouter rental ₹100.00\nCaller tunes pack ₹49.00\nSubtotal ₹948.00\nPaper bill fee ₹50.00\nGST 18% ₹197.64\nTotal ₹1,195.64';
  const raw = { shop: 'Nimbus Broadband', country: 'IN', currency: 'INR', kind: 'subscription', items: [['Fibre plan, 200 Mbps, one month', 799], ['Router rental', 100], ['Caller tunes pack', 49]].map(([name, amount]) => ({ name, qty: 1, rate: amount, amount })), charges: [{ name: 'Paper bill fee', amount: 50 }, { name: 'GST', percent: 18, amount: 197.64 }], subtotal: 948, total: 1195.64 };
  const read = double(tidy(cleanBill(raw)), text), flags = check(read).flags;
  assert.deepEqual([read.items.length, read.subtotal, read.total], [2, 899, 1195.64]);
  assert.deepEqual(flags.filter((f) => f.grade === 'sum' || f.kind === 'maths').map((f) => f.amount), [18]);
});

test('a count and a price inside the name move to their own fields', () => {
  const names = (rows) => tidy(bill(rows, [], null, 0)).items.map((i) => [i.name, i.qty, i.rate]);
  assert.deepEqual(names([['Brown rice 1 kg 2 x ₹95', 2, 95, 190], ['Idli (3 x 40)', null, null, 120], ['2 x Filter coffee', 2, 40, 80], ['Lime soda x 2', 2, null, 90]]), [['Brown rice 1 kg', 2, 95], ['Idli', 3, 40], ['Filter coffee', 2, 40], ['Lime soda', 2, null]]);
  // A name that only looks like a sum stays as it is.
  assert.deepEqual(names([['Tiles 2 x 4', 1, 300, 300], ['Notebook x 5 pack', 1, 90, 90], ['7 x 24 support', 1, 99, 99]]).map((x) => x[0]), ['Tiles 2 x 4', 'Notebook x 5 pack', '7 x 24 support']);
});

test('totals listed as charges become totals, in any language', () => {
  const tamil = tidy(bill([['Masala dosa', 1, 120, 120]], [['ஜிஎஸ்டி', 5, 6], ['மொத்தம் ₹156', null, 156]], null, null));
  assert.deepEqual([tamil.total, tamil.charges.length], [156, 1]);
  const german = tidy(bill([['Suppe', 1, 6, 6]], [['MwSt', 5, 0.3], ['Zwischensumme', null, 6], ['Gesamt', null, 7.8]], null, null, 'EUR'));
  assert.deepEqual([german.subtotal, german.total, german.charges.length], [6, 7.8, 1]);
  assert.equal(tidy(bill([['Dosa', 1, 90, 90]], [['GST @5%', null, 4.5]], 90, 94.5)).charges[0].percent, 5);
});

test('a number that is printed on the line is left as the model read it', () => {
  const text = 'Lotus Bowl\nVeg wrap ₹240 (was ₹300)\nLemon soda 2 x ₹45 = ₹90\nTotal ₹330';
  const read = double(bill([['Veg wrap', null, null, 240], ['Lemon soda', 2, 45, 90]], [], null, 330), text);
  assert.deepEqual([read.items[0].amount, read.total], [240, 330]);
});

test('an item the text spreads over two lines is left alone', () => {
  const text = 'Lotus Bowl\nMasala dosa\n₹120\nTotal ₹120';
  assert.equal(double(bill([['Masala dosa', 1, 120, 120]], [], null, 120), text).items[0].amount, 120);
});
