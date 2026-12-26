import test from 'node:test';
import assert from 'node:assert/strict';
import { figure, cleanFigure, grounded, KINDS } from '../public/js/figure.js';

const run = (raw, cur = 'INR') => figure(cleanFigure(raw), cur), last = (r) => r.rows.at(-1)[1];
test('an EMI matches the bank formula, with the inputs shown beside it', () => {
  const r = run({ kind: 'emi', amount: 500000, rate: 10, months: 36 });
  assert.deepEqual(r.rows, [['Loan', '₹5,00,000.00'], ['Interest for a year', '10%'], ['Time', '3 years'], ['Each month', '₹16,133.59'], ['Paid in total', '₹5,80,809.37'], ['Interest in total', '₹80,809.37']]);
  assert.match(r.say[0], /₹16,133\.59 a month/);
  assert.equal(run({ kind: 'emi', amount: 12000, rate: 0, months: 12 }).rows[3][1], '₹1,000.00'); // no interest at all
});
test('discounts, one or two, are never simply added', () => {
  assert.equal(last(run({ kind: 'discount', amount: 3499, off: 35 })), '₹2,274.35');
  const two = run({ kind: 'discount', amount: 1000, off: 20, extra: 10 });
  assert.equal(last(two), '₹720.00');
  assert.match(two.say[1], /28%, not 30%/);
});
test('tax on top and tax inside are different sums', () => {
  assert.equal(last(run({ kind: 'add_percent', amount: 2500, rate: 12 })), '₹2,800.00');
  assert.equal(last(run({ kind: 'inside_percent', amount: 1180, rate: 18 })), '₹1,000.00');
});
test('the cheaper pack is the one that costs less for the same amount', () => {
  const r = run({ kind: 'compare', price_a: 140, size_a: 500, price_b: 199, size_b: 750, unit: 'g' });
  assert.deepEqual(r.rows.map((x) => x[1]), ['₹28.00', '₹26.53']);
  assert.match(r.say[0], /^The 750 g one is cheaper/);
  assert.match(run({ kind: 'compare', price_a: 50, size_a: 5, price_b: 100, size_b: 10 }).say[0], /the same/);
});
test('a debt that is paid too slowly is said to never end', () => {
  assert.match(run({ kind: 'payoff', amount: 60000, rate: 42, pay: 5000 }).say[0], /1 year and 4 months/);
  assert.match(run({ kind: 'payoff', amount: 60000, rate: 42, pay: 2000 }).say[0], /never/);
});
test('yearly costs and saving up', () => {
  assert.equal(last(run({ kind: 'yearly', amount: 649, every: 'month' })), '₹7,788.00');
  assert.equal(last(run({ kind: 'reach', amount: 90000, months: 12 })), '₹7,500.00');
  assert.equal(last(run({ kind: 'reach', amount: 90000, pay: 4000 })), '1 year and 11 months');
  assert.equal(last(run({ kind: 'reach', amount: 10000, months: 3 }, 'JPY')), '¥3,334'); // rounded up, so three months are enough
});
test('a missing number is asked for, and nonsense is turned away', () => {
  assert.deepEqual(run({ kind: 'emi', amount: 500000, months: 36 }), { ask: 'What is the interest rate for a year?' });
  assert.deepEqual(run({ kind: 'discount', off: 20 }), { ask: 'What is the price before the discount?' });
  for (const kind of KINDS) assert.ok(run({ kind }).ask, kind);
  assert.equal(cleanFigure({ kind: 'horoscope' }), null);
  assert.equal(cleanFigure({ kind: 'discount', amount: 100, off: 140 }), null);
  assert.equal(run({ kind: 'sum', line: 'process.exit()' }), null);
});
test('a number nobody said is caught', () => {
  const f = cleanFigure({ kind: 'emi', amount: 500000, rate: 10, months: 36 });
  assert.equal(grounded(f, 'EMI on 5 lakh at 10% for 3 years'), true);
  assert.equal(grounded(f, '५ लाख, १०% ब्याज, ३ साल'), true);
  assert.equal(grounded(f, 'EMI on 5 lakh for 3 years'), false); // the 10% was made up
  assert.equal(grounded(cleanFigure({ kind: 'sum', line: '120+80' }), 'what is 120 plus 80'), true);
  assert.equal(grounded(f, 'five lakh at ten percent for three years'), true);
});
test('a percentage in the wrong field is put right, not asked for again', () => {
  const pays = (f) => figure(cleanFigure({ kind: 'discount', amount: 2499, ...f }), 'INR').say[0];
  assert.match(pays({ off: 30, extra: 10 }), /1,574\.37/);
  assert.match(pays({ rate: 30, extra: 10 }), /1,574\.37/);
  assert.match(pays({ off: 30, rate: 10 }), /1,574\.37/);
  assert.match(figure(cleanFigure({ kind: 'add_percent', amount: 4500, off: 18 }), 'INR').say[1], /5,310\.00/);
});
