import test from 'node:test';
import assert from 'node:assert/strict';
import { CURRENCIES, digits, money, readNumber, amounts, currencyName } from '../public/js/currency.js';
import { ALL_COUNTRIES, currencyOf } from '../public/js/world.js';
import { check, toAsk } from '../public/js/check.js';
import { parseDebit } from '../public/js/money.js';
import { cleanBill } from '../lib/parse.js';
import { namesCurrency } from '../public/js/currency.js';
import { methodFor, payload } from '../public/js/pay.js';

// 193 United Nations members and the 2 observer states.
const STATES = `AF AL DZ AD AO AG AR AM AU AT AZ BS BH BD BB BY BE BZ BJ BT BO BA BW BR BN BG BF BI CV KH CM CA CF TD CL CN CO KM CG CD CR CI HR CU CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FJ FI FR GA GM GE DE GH GR GD GT GN GW GY HT HN HU IS IN ID IR IQ IE IL IT JM JP JO KZ KE KI KP KR KW KG LA LV LB LS LR LY LI LT LU MG MW MY MV ML MT MH MR MU MX FM MD MC MN ME MA MZ MM NA NR NP NL NZ NI NE NG MK NO OM PK PW PA PG PY PE PH PL PT QA RO RU RW KN LC VC WS SM ST SA SN RS SC SL SG SK SI SB SO ZA SS ES LK SD SR SE CH SY TJ TZ TH TL TG TO TT TN TR TM TV UG UA AE GB US UY UZ VU VE VN YE ZM ZW VA PS`.split(' ');
test('all 195 countries are there, each with a currency that has a name', () => {
  assert.equal(new Set(STATES).size, 195);
  assert.deepEqual(STATES.filter((c) => !ALL_COUNTRIES.includes(c)), []);
  for (const c of ALL_COUNTRIES) assert.ok(CURRENCIES.includes(currencyOf(c)));
  assert.deepEqual(CURRENCIES.filter((c) => currencyName(c) === c), []);
  for (const c of CURRENCIES) assert.match(money(1234.5, c), /1,23[45]/);
});
test('each currency keeps its own decimals', () => {
  assert.equal(money(1234.5, 'KWD').replace(/\s/g, ' '), 'KWD 1,234.500');
  assert.equal(money(1235, 'JPY'), '¥1,235');
  assert.equal(money(1234.5, 'PKR').replace(/\s/g, ' '), 'PKR 1,234.50');
  assert.deepEqual([money(5, 'MXN'), money(5, 'CAD'), money(5, 'USD')], ['MX$5.00', 'CA$5.00', '$5.00']);
  assert.equal(money(1234, 'IDR').replace(/\s/g, ' '), 'Rp 1,234');
  assert.deepEqual(['JPY', 'INR', 'TND'].map(digits), [0, 2, 3]);
});
test('numbers are read however they are written', () => {
  for (const s of ['1,234.50', '1.234,50', '1 234,50', "1'234.50", '१,२३४.५०', '١٬٢٣٤٫٥٠', '₹1,234.50']) assert.equal(readNumber(s), 1234.5, s);
  assert.equal(readNumber('1,00,000'), 100000);
  assert.equal(readNumber('250.000', 0), 250000);
  assert.equal(readNumber('1.500', 3), 1.5);
  assert.equal(readNumber('-100'), -100);
  assert.equal(readNumber('abc'), null);
});
test('a wrong sum is caught in dinars, dong and yen', () => {
  const bill = (currency, rate, amount) => ({ currency, country: '', online: false, kind: 'food', items: [{ name: 'Mezze', qty: 3, rate, mrp: null, amount }], charges: [], subtotal: null, total: amount });
  assert.equal(toAsk(check(bill('KWD', 1.255, 3.865)).flags), 0.1);
  assert.equal(toAsk(check(bill('VND', 45000, 145000)).flags), 10000);
  assert.equal(toAsk(check(bill('JPY', 480, 1440)).flags), 0);
});
test('bank messages in many currencies', () => {
  const got = (t, home) => { const d = parseDebit(t, home); return d && `${d.currency} ${d.amount}`; };
  assert.equal(got('Rs 8,960.40 spent on your card at HARBOR NOOK', 'USD'), 'INR 8960.4');
  assert.equal(got('KES 1,250.00 paid to Java. New balance KES 90'), 'KES 1250');
  assert.equal(got('Purchase of KWD 3.865 at Mezze'), 'KWD 3.865');
  assert.equal(got('Đã thanh toán 145.000 ₫', 'VND'), 'VND 145000');
  assert.equal(got('$45.10 charged', 'CAD'), 'CAD 45.1');
  assert.equal(got('Compra de R$ 1.234,56 aprovada', 'BRL'), 'BRL 1234.56');
  assert.deepEqual(amounts('Order 4452 on 12/12'), []);
});
test('a model that writes European numbers still gives the right bill', () => {
  const b = cleanBill({ currency: 'EUR', items: [{ name: 'Pizza', qty: '2', rate: '11,50', amount: '23,00' }], charges: [], total: '1.023,00' });
  assert.equal(b.items[0].amount, 23); assert.equal(b.total, 1023);
});
test('payment codes only where they work', () => {
  assert.equal(methodFor('KES'), null);
  assert.equal(payload('paypal', { to: 'asha', amount: 1500, currency: 'JPY' }), 'https://paypal.me/asha/1500JPY');
});
test('an exchange rate comes with the day it is from', async () => {
  const { fakeSarvam } = await import('./fake-sarvam.js'), server = fakeSarvam(), before = process.env.RATES_URL;
  await new Promise((r) => server.listen(0, r));
  process.env.RATES_URL = `http://localhost:${server.address().port}/rates`;
  const { GET } = await import('../routes/rate.js');
  assert.deepEqual(await (await GET(new Request('http://app/api/rate?from=USD&to=INR'))).json(), { rate: 85, day: '2026-12-26' });
  assert.equal((await GET(new Request('http://app/api/rate?from=usd&to=INR'))).status, 400);
  if (before) process.env.RATES_URL = before; else delete process.env.RATES_URL;
  server.close();
});

test('a bill that names no currency gets a sensible one, and the page is told to ask', () => {
  const got = (raw, home) => { const b = cleanBill({ items: [{ name: 'Tea', amount: 40 }], ...raw }, home); return [b.currency, b.unsure]; };
  assert.deepEqual(got({ currency: '', country: '' }, 'IN'), ['INR', true]);
  assert.deepEqual(got({ currency: '', country: 'KW' }, 'IN'), ['KWD', true]); // its own address comes before home
  assert.deepEqual(got({ currency: 'EUR', country: '' }, 'IN'), ['EUR', undefined]);
  assert.equal(cleanBill({ country: 'KW', items: [{ name: 'Tea', amount: 'x 1.500' }] }).items[0].amount, 1.5);
  assert.equal(cleanBill({ country: 'IN', items: [{ name: 'Rent', amount: 'x 1.500' }] }).items[0].amount, 1500);
});
test('a sign, a code or a name counts as naming the currency', () => {
  for (const t of ['Tea ₹40', 'Tea Rs.40', 'Tea Rs 40', 'Tea 40 rs', 'Tea INR 40', 'Tea 4 dollars', 'चाय चालीस रुपये', 'Kaffe 40 kr', 'Herbata 9 zł', '€3', 'KWD1.500']) assert.ok(namesCurrency(t), t);
  for (const t of ['Tea 40\nTotal 40', 'All 3 items 90', 'Try our cake 60', 'Hours 9 to 5\nTea 40', 'Top up 100', 'Krispy bites 80']) assert.ok(!namesCurrency(t), t);
});
