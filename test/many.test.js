// The plain-code reader and checker on made-up bills with known answers, and on bills made to fool them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { manyBills, mark } from './many-bills.js';
import { scan } from '../public/js/scan.js';
import { check } from '../public/js/check.js';

const proven = (bill) => check(bill).flags.filter((f) => ['maths', 'twice'].includes(f.kind)).map((f) => f.amount);
const row = (i) => [i.name, i.qty, i.rate, i.amount];

test('forty made-up bills: every line read, every planted mistake found, none invented', () => {
  const bills = manyBills();
  assert.equal(bills.length, 40);
  for (const bill of bills) {
    const read = scan(bill.text, bill.home);
    assert.deepEqual(mark(bill, read, check(read).flags), { lines: true, total: true, found: true, invented: 0 }, bill.id);
  }
});

test('totals, subtotals and tax are read in ten Indian languages', () => {
  const words = { te: ['దోసె', 'ఉప మొత్తం', 'జీఎస్టీ', 'మొత్తం'], kn: ['ದೋಸೆ', 'ಉಪ ಮೊತ್ತ', 'ಜಿಎಸ್‌ಟಿ', 'ಒಟ್ಟು'], ml: ['ദോശ', 'ഉപ ആകെ', 'ജിഎസ്ടി', 'ആകെ'], bn: ['দোসা', 'উপমোট', 'জিএসটি', 'মোট'], gu: ['ઢોસા', 'પેટા સરવાળો', 'જીએસટી', 'કુલ'], pa: ['ਡੋਸਾ', 'ਉਪ-ਜੋੜ', 'ਜੀਐਸਟੀ', 'ਕੁੱਲ'], mr: ['डोसा', 'उप बेरीज', 'जीएसटी', 'एकूण'], hi: ['डोसा', 'उप-योग', 'जीएसटी', 'कुल'], ta: ['தோசை', 'துணை மொத்தம்', 'ஜிஎஸ்டி', 'மொத்தம்'], en: ['Dosa', 'Sub total', 'GST', 'Total'] };
  for (const [code, [dosa, sub, gst, total]] of Object.entries(words)) {
    const bill = scan(`Red Leaf\n${dosa} 2 x 80 = 160\n${sub} 160\n${gst} 5% 8\n${total} 168`, 'IN');
    assert.deepEqual([bill.items.map(row), bill.subtotal, bill.charges.map((c) => [c.percent, c.amount]), bill.total], [[[dosa, 2, 80, 160]], 160, [[5, 8]], 168], code);
  }
});

test('a bill in columns is read as count, price and amount', () => {
  const bill = scan('Tulsi Stores\nItem HSN Qty Rate Amt\nSoap 3401 2 45 90\nBrush 9603 3 35 105\nPen 9608 4 10 50\nTotal 245', 'IN');
  assert.deepEqual(bill.items.map(row), [['Soap 3401', 2, 45, 90], ['Brush 9603', 3, 35, 105], ['Pen 9608', 4, 10, 50]]);
  assert.deepEqual(proven(bill), [10]);
  assert.deepEqual(scan('Green Mart\nTomato 1.5 40 60\nOnion 2 30 60\nTotal 120', 'IN').items.map(row), [['Tomato', 1.5, 40, 60], ['Onion', 2, 30, 60]]);
});

test('numbers in a name are not taken for a count and a price', () => {
  for (const text of ['Neon Mobiles\niPhone 15 128 79900\nCase 499\nTotal 80399', 'Tulsi Stores\nRice 5 kg 300\nToor dal 500 g 90\nTotal 390', 'Tulsi Stores\nItem Qty MRP Rate Amount\nSoap 2 50 45 90\nBrush 1 40 35 35\nTotal 125', 'Rail booking\n2 AC 3 tier berths 2900\nCatering 180\nTotal 3080']) assert.deepEqual(proven(scan(text, 'IN')), [], text);
});

test('two names that differ only in a vowel sign are two things', () => {
  assert.deepEqual(proven(scan('दुकान\nदाल 90\nदिल 90\nकुल 180', 'IN')), []);
});
