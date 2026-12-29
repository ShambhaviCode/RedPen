import test from 'node:test';
import assert from 'node:assert/strict';
import { spent, against, waiting, summary, parseDebit, asCsv, leaks, compare } from '../public/js/money.js';
import { ibanOk, payload, methodFor, METHODS } from '../public/js/pay.js';
import { ALL_COUNTRIES, currencyOf, homeCountry, LANGUAGES, usualLanguage, languageName, ownName, countryName } from '../public/js/world.js';
import { SAMPLES } from '../public/js/samples.js';

const now = Date.UTC(2026, 11, 25, 12);
const bills = [
  { at: now, saved: 134.9, bill: SAMPLES.mumbai.bill },
  { at: now, saved: 0, asked: { amount: 7.89, due: now - 1 }, bill: SAMPLES.berlin.bill },
  { at: now - 40 * 864e5, saved: 0, bill: { ...SAMPLES.mumbai.bill, total: 500 } },
];
test('monthly spending counts what was really paid, per currency', () => {
  assert.equal(spent(bills, 'INR', now), 1366.25);
  assert.equal(spent(bills, 'EUR', now), 105.18);
});
test('limits warn at 80% and when crossed', () => {
  assert.equal(against(1000, 500, 200).level, 'ok');
  assert.equal(against(1000, 500, 300).level, 'near');
  assert.deepEqual(against(1000, 900, 200), { sum: 1100, share: 1.1, left: -100, level: 'over' });
  assert.equal(against(0, 10), null);
});
test('late refunds are noticed', () => assert.deepEqual(waiting(bills, now).map((b) => [b.bill.shop, b.late]), [['Weltküche Express', true]]));
test('the chatbot gets finished sums, without tax counted as a fee', () => {
  const s = summary(bills, now);
  assert.equal(s.INR.refunds_received, 134.9);
  assert.equal(s.EUR.refund_asked_for_not_arrived, 7.89);
  assert.equal(s.EUR.fees_total, 6.38);
  assert.ok(!('GST' in s.INR.fees));
});
test('bank messages from several countries', () => {
  const amount = (t) => parseDebit(t)?.amount;
  assert.equal(amount('Rs.1,071.15 debited from A/c XX1234 on 24-12-26 to TIFFIN ROCKET UPI. Avl Bal Rs.45,210.00'), 1071.15);
  assert.equal(amount('Dear Customer, INR 2,368 spent on your card. Available limit INR 80,000'), 2368);
  assert.equal(amount('You paid £108.83 to Stagehand Tickets'), 108.83);
  assert.equal(amount('81,18 € abgebucht'), 81.18);
  assert.equal(parseDebit('Rs 134.90 refund credited to your account').credit, true);
  assert.equal(parseDebit('Your OTP is 445566'), null);
  for (const t of ['OTP is 123456 for txn of INR 999 at TIFFIN ROCKET', '445566 is your OTP for a payment of Rs 1,071.15', 'One-time password: 445566 for purchase of £9.99']) assert.equal(parseDebit(t), null, t);
  assert.equal(amount('Rs 500 debited from A/c XX1234 on 24-12-26. Never share your OTP with anyone'), 500);
  for (const t of ['Payment of Rs 500 failed. No amount debited', 'UPI txn of Rs 250 to tiffin@bank declined', 'Your autopay of Rs 199 will be debited on 30-12-26', 'EMI of Rs 4,500 is due on 05-01-27']) assert.equal(parseDebit(t), null, t);
  assert.deepEqual([['en-US', 'Asia/Calcutta'], ['en-GB', 'Asia/Kolkata'], ['hi', 'Asia/Kolkata'], ['en-US', 'America/New_York'], ['de-DE', 'Europe/Berlin'], ['en-IN'], []].map(([tag, zone]) => homeCountry(tag, zone)), ['IN', 'IN', 'IN', 'US', 'DE', 'IN', 'US']);
  assert.equal(amount('Rs 500 debited from A/c XX1234. If the transaction failed, Rs 500 will be refunded in 3 days'), 500);
  assert.equal(amount('Rs.649.00 debited from A/c XX1234 on 28-12-26. Avl Bal Rs.10,234.50. Your next payment of Rs 649 will be debited on 28-01-27'), 649);
});
test('payment codes', () => {
  assert.equal(payload('upi', { to: 'asha@okbank', name: 'Asha & Co', amount: 312.08, currency: 'INR', note: 'Tiffin Rocket' }), 'upi://pay?pa=asha@okbank&pn=Asha%20Co&am=312.08&cu=INR&tn=Tiffin%20Rocket');
  assert.equal(payload('sepa', { to: 'DE89 3704 0044 0532 0130 00', name: 'Asha', amount: 27.1, note: 'Weltküche' }), 'BCD\n002\n1\nSCT\n\nAsha\nDE89370400440532013000\nEUR27.10\n\n\nWeltkuche');
  assert.equal(payload('paypal', { to: 'asha', amount: 5, currency: 'GBP' }), 'https://paypal.me/asha/5.00GBP');
  assert.ok(ibanOk('GB82 WEST 1234 5698 7654 32') && !ibanOk('DE89 3704 0044 0532 0130 01'));
  assert.ok(METHODS.upi.ok('asha.k@okhdfcbank') && !METHODS.upi.ok('asha@@x') && !METHODS.upi.ok('asha'));
  assert.deepEqual(['INR', 'EUR', 'JPY'].map(methodFor), ['upi', 'sepa', 'paypal']);
});
test('every country has a name, a real currency and a language', () => {
  assert.ok(ALL_COUNTRIES.length > 240);
  for (const c of ALL_COUNTRIES) {
    assert.notEqual(countryName(c), c);
    assert.doesNotThrow(() => new Intl.NumberFormat('en', { style: 'currency', currency: currencyOf(c) }).format(1));
    assert.ok(LANGUAGES.includes(usualLanguage(c)), c);
  }
  assert.deepEqual(['IN', 'JP', 'BR', 'TW', 'NO', 'EG'].map(usualLanguage), ['hi', 'ja', 'pt', 'zh-TW', 'no', 'ar']);
  assert.equal(new Set(LANGUAGES).size, LANGUAGES.length);
  assert.ok(LANGUAGES.every((l) => ownName(l).length > 1 && ownName(l) !== l && languageName(l) !== l)); // never a code, on any phone
  assert.deepEqual(['od', 'as', 'kok'].map((l) => `${ownName(l)} ${languageName(l)}`), ['ଓଡ଼ିଆ Odia', 'অসমীয়া Assamese', 'कोंकणी Konkani']);
});
test('spreadsheet export is safe to open', () => assert.match(asCsv([{ at: now, saved: 0, bill: { ...SAMPLES.berlin.bill, shop: '=HYPERLINK("x")' } }]), /"'=HYPERLINK\(""x""\)"/));

const day = 864e5, tiffin = SAMPLES.mumbai.bill;
test('repeat charges are added up, and a yearly figure needs a real pattern', () => {
  const once = leaks([{ at: now, bill: tiffin }]);
  assert.equal(once[0].name, 'Saver membership');
  assert.ok(once.every((l) => l.yearly === null && !/GST|Coupon/.test(l.name)));
  assert.equal(leaks([{ at: now, bill: tiffin }, { at: now - day, bill: tiffin }])[0].yearly, null);
  const fee = leaks([0, 10, 20].map((d) => ({ at: now - d * day, bill: tiffin }))).find((l) => l.name === 'Platform fee');
  assert.equal(fee.sum, 44.7);
  assert.equal(fee.yearly, 544); // 14.90 every ten days
});
test('a charge that was taken off or refunded is not a leak', () => {
  const at = tiffin.charges.findIndex((c) => c.name === 'Saver membership');
  assert.ok(!leaks([{ at: now, bill: tiffin, gone: [`charge:${at}`] }]).some((l) => l.name === 'Saver membership'));
});
test('two carts are compared on what you would really pay', () => {
  const c = compare({ bill: tiffin, price: 1366.25 }, { bill: SAMPLES.mumbai2.bill, price: 1292.75 });
  assert.equal(c.cheaper, 'b'); assert.equal(c.diff, 73.5); assert.equal(c.same, true);
  assert.equal(compare({ bill: tiffin, price: 10 }, { bill: SAMPLES.berlin.bill, price: 10 }).cheaper, null);
  assert.equal(compare({ bill: tiffin, price: 10 }, { bill: SAMPLES.berlin.bill, price: 10 }).same, false);
});

test('two carts are compared after the wrong items are fixed', () => {
  const item = (name, amount, qty = 1) => ({ name, qty, amount }), a = { bill: { shop: 'A', items: [item('Seats', 1800), item('Seats', 1800), item('Bag', 7500, 2)] }, price: 7500, fixed: 4300 }, b = { bill: { shop: 'B', items: [item('Bag', 5000, 2), item('Seats', 1800)] }, price: 7000 };
  const c = compare(a, b);
  assert.deepEqual([c.a.items, c.a.extras, c.b.extras, c.cheaper, c.diff, c.same], [6800, 700, 200, 'b', 500, true]);
});
