// What changed since your last bill. Red Pen remembers what you paid, in this browser only, and shows which prices went up.
// Plain code and exact names only: a thing with another name, size or currency is never compared.
import { guessType } from './check.js';
import { digits, roundTo } from './currency.js';

const plain = (name) => String(name || '').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

/** The day printed on a bill, as a time. Null when it isn't clear, so nobody is told a wrong day. */
export function billDay(text, country = '') {
  const s = String(text || '').toLowerCase(), named = s.match(/\b(\d{1,2})(?:st|nd|rd|th)?[\s./-]*([a-z]{3})[a-z]*\.?,?[\s./-]*(\d{4}|\d{2})\b/) || s.match(/\b([a-z]{3})[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})\b/);
  let y, m, d;
  if (named) { const first = /^\d/.test(named[1]); [d, m, y] = first ? [named[1], named[2], named[3]] : [named[2], named[1], named[3]]; m = MONTHS.indexOf(m); }
  else {
    const iso = s.match(/\b(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})\b/), local = s.match(/\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})\b/);
    if (iso) [y, m, d] = [iso[1], iso[2] - 1, iso[3]];
    else if (local) [d, m, y] = country === 'US' ? [local[2], local[1] - 1, local[3]] : [local[1], local[2] - 1, local[3]];
    else return null;
  }
  y = Number(y) < 100 ? 2000 + Number(y) : Number(y);
  const t = new Date(y, m, Number(d));
  return m >= 0 && m < 12 && t.getMonth() === Number(m) && t.getDate() === Number(d) ? t.getTime() : null;
}

/** The price of one. The printed price counts before the amount, because the amount may be a wrong sum. */
const each = (i) => (i.rate > 0 ? i.rate : i.amount > 0 ? i.amount / (i.qty > 0 ? i.qty : 1) : 0);
const isFee = (c) => c.amount > 0 && !c.percent && !['tax', 'discount', 'rounding', 'delivery'].includes(c.type || guessType(c.name));
const lines = (bill) => JSON.stringify([...bill.items, ...bill.charges].map((x) => [plain(x.name), x.amount]).sort());

/**
 * bill: the open one. earlier: [{ id, at, bill }]. Returns null when there is nothing to compare, or
 * { changed: [{ name, was, now, diff, more, day, shop }], more, fresh: [{ name, amount }], day, twin }.
 * changed holds what went up first, then what went down. more is what the dearer ones add to this bill.
 */
export function since(bill, earlier, { id = '', at = Date.now() } = {}) {
  const day = (b, t) => billDay(b.date, b.country) ?? t, mine = day(bill, at), shop = plain(bill.shop), round = (n) => roundTo(n, digits(bill.currency));
  const others = earlier.filter((e) => e.id !== id && e.bill.currency === bill.currency).map((e) => ({ ...e, day: day(e.bill, e.at), here: Boolean(shop) && plain(e.bill.shop) === shop }));
  const same = lines(bill), twin = billDay(bill.date, bill.country) === null ? null : others.find((e) => e.here && e.day === mine && e.bill.total === bill.total && lines(e.bill) === same) || null;
  const before = others.filter((e) => e !== twin && e.day < mine).sort((a, b) => b.here - a.here || b.day - a.day), last = before.find((e) => e.here);
  const changed = [], seen = new Set();
  for (const item of bill.items) {
    const name = plain(item.name), now = each(item);
    if (!name || !(now > 0) || seen.has(name)) continue;
    seen.add(name);
    // The same shop first. Another shop only counts for things from a shelf: a thali elsewhere is another thali.
    for (const e of before) {
      if (!e.here && !(bill.kind === 'shopping' && e.bill.kind === 'shopping')) continue;
      const old = e.bill.items.find((x) => plain(x.name) === name), was = old ? each(old) : 0;
      if (!(was > 0)) continue;
      const diff = round(now - was);
      if (Math.abs(diff) / was >= 0.01) changed.push({ name: item.name, was: round(was), now: round(now), diff, more: round(diff * (item.qty > 0 ? item.qty : 1)), day: e.day, shop: e.here ? null : e.bill.shop });
      break;
    }
  }
  changed.sort((a, b) => b.more - a.more);
  const had = new Set((last?.bill.charges || []).map((c) => plain(c.name)));
  const fresh = last ? bill.charges.filter((c) => isFee(c) && !had.has(plain(c.name))).map((c) => ({ name: c.name, amount: c.amount })) : [];
  if (!changed.length && !fresh.length && !twin) return null;
  return { changed, more: round(changed.reduce((n, c) => n + Math.max(0, c.more), 0)), fresh, day: last?.day ?? null, twin: twin && { id: twin.id, day: twin.day } };
}
