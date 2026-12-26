// Money sums somebody asks about in their own words. A model only finds the numbers in the question; every result here is plain code.
import { emi, offer, withTax, insideTax, work } from './sums.js';
import { clearDebt } from './paydaymaths.js';
import { digits, money, readNumber, roundTo } from './currency.js';

const TIMES = { day: 365, week: 52, month: 12, quarter: 4, year: 1 };
const LIMIT = 1e13;
export const KINDS = ['emi', 'discount', 'add_percent', 'inside_percent', 'compare', 'yearly', 'payoff', 'reach', 'sum'];
/** What each sum needs, and what to ask when it is missing. */
const NEEDS = {
  emi: [['amount', 'How much is the loan?'], ['rate', 'What is the interest rate for a year?'], ['months', 'How many months or years will you pay it back over?']],
  discount: [['amount', 'What is the price before the discount?'], ['off', 'How many percent off is it?']],
  add_percent: [['amount', 'What is the amount before it’s added?'], ['rate', 'What is the percentage?']],
  inside_percent: [['amount', 'What is the total, with it included?'], ['rate', 'What is the percentage?']],
  compare: [['price_a', 'What does the first one cost?'], ['size_a', 'How much is in the first one?'], ['price_b', 'What does the second one cost?'], ['size_b', 'How much is in the second one?']],
  yearly: [['amount', 'How much is each payment?']],
  payoff: [['amount', 'How much do you owe?'], ['rate', 'What is the interest rate for a year?'], ['pay', 'How much can you pay each month?']],
  reach: [['amount', 'How much do you want to save?']],
  sum: [['line', 'Which numbers should I add up?']],
};
const NUMERIC = ['amount', 'rate', 'months', 'off', 'extra', 'price_a', 'size_a', 'price_b', 'size_b', 'pay'];

/** Numbers down to ones that make sense. Anything else is treated as missing. */
export function cleanFigure(raw) {
  if (!KINDS.includes(raw?.kind)) return null;
  // A percentage sometimes lands in the field next to its own.
  if (raw.kind === 'discount') { const [off, extra] = [raw.off, raw.extra, raw.rate].filter((n) => n > 0); raw = { ...raw, off, extra, rate: null }; }
  else if (/_percent$/.test(raw.kind) && !(raw.rate > 0) && raw.off > 0) raw = { ...raw, rate: raw.off, off: null };
  const f = { kind: raw.kind, every: Object.hasOwn(TIMES, raw.every) ? raw.every : 'month', unit: /^[a-z]{1,8}$/i.test(raw.unit || '') ? raw.unit.toLowerCase() : '', line: typeof raw.line === 'string' ? raw.line.trim().slice(0, 120) : '' };
  for (const k of NUMERIC) { const n = typeof raw[k] === 'number' ? raw[k] : readNumber(raw[k]); f[k] = Number.isFinite(n) && n >= 0 && n < LIMIT ? n : null; }
  for (const k of NUMERIC) if (k !== 'rate' && f[k] === 0) f[k] = null; // a loan of nothing is a missing number
  if (f.off > 100 || f.extra > 100 || f.rate > 1000 || f.months > 1200) return null;
  return f;
}

const WORDS = [1, 12, 1 / 12, 1e2, 1e3, 1e-3, 1e5, 1e6, 1e7, 1e9];
/** Every number has to come from what was said: as it stands, or as a year in months, a kilo in grams, a lakh or a crore. With no digits in the question there is nothing to compare with. */
export function grounded(f, said) {
  const given = (said.match(/\p{Nd}[\p{Nd},.]*/gu) || []).map((n) => readNumber(n.replace(/[.,]+$/, ''))).filter((n) => n !== null);
  if (!given.length) return true;
  const known = (n) => given.some((g) => WORDS.some((w) => Math.abs(g * w - n) < 1e-6 * Math.max(1, n)));
  const parts = f.kind === 'sum' ? (f.line.match(/\d+\.?\d*/g) || []).map(Number) : NUMERIC.map((k) => f[k]).filter((n) => n !== null && n !== 0);
  return parts.every(known);
}

const plain = (n) => new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(n);
const span = (months) => { const y = Math.floor(months / 12), m = months % 12; return [y && `${y} ${y === 1 ? 'year' : 'years'}`, m && `${m} ${m === 1 ? 'month' : 'months'}`].filter(Boolean).join(' and '); };

/**
 * Works it out. Returns { say: [lines], rows: [[label, value]] } with the inputs among the rows, so anybody can check them,
 * or { ask } with the one thing that is missing, or null when it can't be done.
 */
export function figure(f, currency = 'INR') {
  if (!f) return null;
  const gap = NEEDS[f.kind].find(([k]) => f[k] === null || f[k] === '');
  if (gap) return { ask: gap[1] };
  const d = digits(currency), cash = (n) => money(roundTo(n, d), currency), pc = (n) => `${plain(roundTo(n, 2))}%`;
  if (f.kind === 'emi') {
    const months = Math.round(f.months), r = emi(f.amount, f.rate, months), monthly = roundTo(r.monthly, d), total = roundTo(r.total, d);
    return { say: [`You’d pay about ${cash(monthly)} a month.`, `Over ${span(months)}, that is ${cash(total - f.amount)} in interest.`], rows: [['Loan', cash(f.amount)], ['Interest for a year', pc(f.rate)], ['Time', span(months)], ['Each month', cash(monthly)], ['Paid in total', cash(total)], ['Interest in total', cash(total - f.amount)]] };
  }
  if (f.kind === 'discount') {
    const r = offer(f.amount, f.off, f.extra || 0);
    return { say: [`You’d pay ${cash(r.pay)}.`, f.extra ? `Together the two offers take off ${pc(r.real)}, not ${pc(f.off + f.extra)}.` : `That is ${cash(r.saved)} less than the full price.`], rows: [['Full price', cash(f.amount)], ['Discount', f.extra ? `${pc(f.off)}, ${pc(f.extra)}` : pc(f.off)], ['Taken off', cash(r.saved)], ['You pay', cash(r.pay)]] };
  }
  if (f.kind === 'add_percent') {
    const r = withTax(f.amount, f.rate);
    return { say: [`${pc(f.rate)} of ${cash(f.amount)} is ${cash(r.tax)}.`, `With that added, it’s ${cash(r.total)}.`], rows: [['Amount', cash(f.amount)], ['Added', `${pc(f.rate)}, ${cash(r.tax)}`], ['Total', cash(r.total)]] };
  }
  if (f.kind === 'inside_percent') {
    const r = insideTax(f.amount, f.rate);
    return { say: [`${cash(r.tax)} of that ${cash(f.amount)} is the ${pc(f.rate)}.`, `Before it, the amount was ${cash(r.before)}.`], rows: [['Total', cash(f.amount)], ['Inside it', `${pc(f.rate)}, ${cash(r.tax)}`], ['Before', cash(r.before)]] };
  }
  if (f.kind === 'compare') {
    const per = ['g', 'ml'].includes(f.unit) ? 100 : 1, name = f.unit ? (per > 1 ? `${per} ${f.unit}` : f.unit) : 'one', a = (f.price_a / f.size_a) * per, b = (f.price_b / f.size_b) * per, size = (n) => `${plain(n)}${f.unit ? ` ${f.unit}` : ''}`;
    const rows = [[`${size(f.size_a)} for ${cash(f.price_a)}`, cash(a)], [`${size(f.size_b)} for ${cash(f.price_b)}`, cash(b)]];
    if (Math.abs(a - b) < 10 ** -d / 2) return { say: ['They cost the same for the amount you get.'], rows };
    const [low, high, best] = a < b ? [a, b, f.size_a] : [b, a, f.size_b];
    return { say: [`The ${size(best)} one is cheaper, at ${cash(low)} for ${name}.`, `The other costs ${cash(high)} for ${name}, which is ${pc((high / low - 1) * 100)} more.`], rows };
  }
  if (f.kind === 'yearly') {
    const year = f.amount * TIMES[f.every];
    return { say: [`That is ${cash(year)} a year.`, f.every === 'month' ? `In five years it adds up to ${cash(year * 5)}, if the price stays the same.` : `It works out to ${cash(year / 12)} a month.`], rows: [['Each payment', cash(f.amount)], ['Payments in a year', plain(TIMES[f.every])], ['In a year', cash(year)]] };
  }
  if (f.kind === 'payoff') {
    const r = clearDebt(f.amount, f.rate, f.pay), first = f.amount * f.rate / 1200;
    if (!r) return { say: [`At ${cash(f.pay)} a month it would never be paid off.`, `The interest alone is about ${cash(first)} a month, so you’d need to pay more than that.`], rows: [['You owe', cash(f.amount)], ['Interest for a year', pc(f.rate)], ['Interest in the first month', cash(first)]] };
    return { say: [`It would be gone in ${span(r.months)}.`, `You’d pay ${cash(r.interest)} in interest on the way.`], rows: [['You owe', cash(f.amount)], ['Interest for a year', pc(f.rate)], ['You pay each month', cash(f.pay)], ['Time', span(r.months)], ['Interest in total', cash(r.interest)]] };
  }
  if (f.kind === 'reach') {
    if (f.months) return { say: [`Put aside ${cash(Math.ceil((f.amount / f.months) * 10 ** d) / 10 ** d)} a month for ${span(Math.round(f.months))}.`], rows: [['Goal', cash(f.amount)], ['Time', span(Math.round(f.months))], ['Each month', cash(Math.ceil((f.amount / f.months) * 10 ** d) / 10 ** d)]] };
    if (!f.pay) return { ask: 'By when do you want it, or how much can you put aside each month?' };
    const months = Math.ceil(f.amount / f.pay - 1e-9);
    return { say: [`At ${cash(f.pay)} a month you’d get there in ${span(months)}.`], rows: [['Goal', cash(f.amount)], ['Each month', cash(f.pay)], ['Time', span(months)]] };
  }
  const n = work(f.line);
  return n === null ? null : { say: [`That comes to ${plain(n)}.`], rows: [[f.line, plain(n)]] };
}
