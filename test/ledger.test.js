import test from 'node:test';
import assert from 'node:assert/strict';
import { ledger, records, goalStatus, MONEY } from '../public/js/ledger.js';
import { summary, asCsv } from '../public/js/money.js';

const at = Date.parse('2026-12-20T10:00:00Z'), bill = (currency = 'INR', total = 500) => ({ shop: 'Green Bowl', date: '', country: 'IN', currency, items: [{ name: 'Khichdi', qty: 1, rate: total, amount: total }], charges: [], subtotal: null, total });
const book = [
  { id: 'a', at, bill: bill(), found: 500 },
  { id: 'b', at, bill: bill(), asked: { amount: 120, at, due: at } },
  { id: 'c', at, bill: bill(), saved: 80, how: 'kept' },
  { id: 'd', at, bill: bill(), saved: 60, how: 'kept', verified: true },
  { id: 'e', at, bill: bill(), saved: 40, how: 'back' },
  { id: 'f', at, bill: bill(), better: 25, how: 'kept', saved: 0 },
  { id: 'g', at, bill: bill('USD'), saved: 9, how: 'back' },
  { id: 'h', at, bill: bill() },
];
test('five kinds of money stay apart, and so do currencies', () => {
  assert.deepEqual(ledger(book), { INR: { potential: 500, asked: 120, estimated: 105, verified: 60, recovered: 40 }, USD: { potential: 0, asked: 0, estimated: 0, verified: 0, recovered: 9 } });
  assert.equal('total' in ledger(book).INR, false);
});
test('a charge that might be wrong is never money that came back', () => {
  assert.equal(ledger([book[0]]).INR.recovered, 0);
  assert.equal(ledger([{ ...book[0], found: 500, saved: 0 }]).INR.potential, 500);
  assert.deepEqual(ledger([{ id: 'x', at, bill: bill(), saved: 0, how: 'kept' }]), {}); // looked at and left alone
});
test('a finding stops being potential once it is settled, so nothing counts twice', () => {
  const settled = { ...book[0], saved: 500, how: 'back' };
  assert.deepEqual(ledger([settled]).INR, { potential: 0, asked: 0, estimated: 0, verified: 0, recovered: 500 });
  assert.equal(records([book[4], book[4]]).length, 1); // the same bill twice is one record
});
test('every record can be traced', () => {
  for (const r of records(book)) {
    for (const k of ['id', 'billId', 'kind', 'amount', 'currency', 'category', 'at', 'evidence', 'status', 'action']) assert.ok(r[k], `${r.id} ${k}`);
    assert.ok(MONEY[r.kind].means);
  }
  assert.equal(new Set(records(book).map((r) => r.id)).size, records(book).length);
});
test('bills kept by the older version are read as they are, and only what they prove', () => {
  const old = [{ id: 'o1', at, bill: bill(), saved: 30, how: 'kept', stage: 'before', gone: ['charge:0'] }, { id: 'o2', at, bill: bill(), saved: 70, how: 'back', stage: 'paid' }, { id: 'o3', at, bill: bill(), saved: 15 }];
  assert.deepEqual(ledger(old).INR, { potential: 0, asked: 0, estimated: 30, verified: 0, recovered: 85 });
});
test('a goal moves only when somebody says they put money aside', () => {
  const now = Date.parse('2026-12-26T00:00:00Z'), g = goalStatus({ amount: 12000, moved: 0, by: '2027-06-26' }, now);
  assert.deepEqual([g.share, g.left, g.months, g.monthly], [0, 12000, 6, 2000]);
  assert.equal(goalStatus({ amount: 100, moved: 150 }).share, 1);
  assert.equal(goalStatus({ amount: 100, moved: 20, by: '2026-01-01' }, now).late, true);
  assert.equal(goalStatus(null), null);
});
test('the chat and the spreadsheet use the same figures, with no grand total', () => {
  const s = summary(book, at).INR;
  assert.deepEqual([s.worth_questioning_not_agreed_yet, s.refunds_received, s.confirmed_as_avoided_by_bank_message], [500, 40, 60]);
  assert.ok(!Object.keys(s).some((k) => /saved/.test(k)));
  assert.match(asCsv(book).split('\r\n')[1], /,500,0,0,0,0$/);
});
