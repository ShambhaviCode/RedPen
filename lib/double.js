// A second look at every bill. Each number is held against the printed line it came from, so what you see is what the bill says.
import { digits, readNumber } from '../public/js/currency.js';
import { scan, sumLine } from '../public/js/scan.js';

const plain = (name) => name.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
const same = (a, b) => { const x = plain(a), y = plain(b); return Boolean(x && y) && (x === y || x.includes(y) || y.includes(x)); };

/** "Brown rice 1 kg 2 x ₹95" is Brown rice 1 kg, two at 95. The count and price leave the name once they are in their own fields. */
function named(item, d) {
  const n = (t) => readNumber(t, d), fits = (a, b) => a === null || a === undefined || Math.abs(a - b) < 0.005;
  const both = item.name.match(/^(.*\S)\s*[(,]?\s*\b(\d+(?:[.,]\d+)?)\s*[x×*@]\s*(?:rs\.?|[a-z]{3}\b|[₹$€£¥])?\s*(\d[\d.,]*)\s*\)?$/iu);
  if (both) {
    const qty = n(both[2]), rate = n(both[3]);
    if (/\p{L}{2}/u.test(both[1]) && qty > 0 && rate > 0 && fits(item.qty, qty) && fits(item.rate, rate)) return Object.assign(item, { name: both[1].replace(/[\s,(:-]+$/, ''), qty, rate });
  }
  const one = item.name.match(/^(\d+)\s*[x×]\s+(\S.*)$/iu) || item.name.match(/^(.*\S)\s+[x×]\s*(\d+)$/iu);
  if (one) { const [count, rest] = /^\d+$/.test(one[1]) ? [one[1], one[2]] : [one[2], one[1]]; if (Number(count) === item.qty && /\p{L}{2}/u.test(rest)) item.name = rest; }
  return item;
}

/** "Subtotal" and "Total" are sums, not extra charges, in any language. And "GST @5%" says 5%. */
export function tidy(bill) {
  bill.items.forEach((i) => named(i, digits(bill.currency)));
  bill.charges = bill.charges.filter((c) => {
    const sum = sumLine(c.name);
    if (sum) { bill[sum] ??= c.amount; return false; }
    const percent = c.percent ?? null, printed = c.name.match(/(\d+(?:[.,]\d+)?)\s*%/);
    if (percent === null && printed) { c.percent = Number(printed[1].replace(',', '.')); c.name = c.name.replace(/[\s(@]*\d+(?:[.,]\d+)?\s*%\s*\)?/, '').trim() || c.name; }
    return true;
  });
  return bill;
}

/** A number that is not printed on the item's own line is replaced by the one that is. */
export function double(bill, pasted) {
  const seen = scan(pasted, bill.country);
  if (!seen) return bill;
  const d = digits(bill.currency), lines = pasted.split(/\r?\n/), used = new Set();
  const numbers = (line) => [...line.matchAll(/\d(?:[\d.,'’]*\d)?/g)].map((m) => readNumber(m[0], d));
  const on = (list, n) => n === null || n === undefined || list.some((x) => Math.abs(x - Math.abs(n)) < 0.005);
  const rowFor = (name, rows) => rows.find((r) => !used.has(r) && same(r.name, name));
  for (const [mine, rows] of [[bill.items, seen.items], [bill.charges, seen.charges]]) for (const entry of mine) {
    const row = rowFor(entry.name, rows);
    if (!row) continue;
    used.add(row);
    const at = lines.findIndex((l, i) => !used.has(i) && plain(l).includes(plain(row.name)) && on(numbers(l), row.amount));
    if (at < 0) continue;
    used.add(at);
    // When count, price and amount on the line multiply out, they are what the line says.
    if ('rate' in entry && row.qty && row.rate) {
      if (Math.abs(row.qty * row.rate - row.amount) < 0.02) { Object.assign(entry, { qty: row.qty, rate: row.rate, amount: row.amount, ...(plain(entry.name) !== plain(row.name) && plain(entry.name).includes(plain(row.name)) ? { name: row.name } : {}) }); continue; }
      entry.qty ??= row.qty; entry.rate ??= row.rate;
    }
    const there = numbers(lines[at]);
    if (!on(there, entry.amount)) entry.amount = row.amount;
    if ('rate' in entry && !on(there, entry.rate)) entry.rate = row.rate ?? null;
    if ('qty' in entry && row.qty && row.rate && entry.qty !== row.qty && entry.rate === row.rate) entry.qty = row.qty;
  }
  // A subtotal that fits the items stays: when an extra moved from the items to the charges, the subtotal moved with it.
  const all = numbers(pasted), items = bill.items.reduce((n, i) => n + i.amount, 0), fits = bill.subtotal !== null && Math.abs(bill.subtotal - items) < 0.02;
  for (const sum of ['subtotal', 'total']) if (seen[sum] !== null && !(sum === 'subtotal' && fits) && (bill[sum] === null || !on(all, bill[sum]))) bill[sum] = seen[sum];
  // When the printed subtotal, charges and total add up, they are the right ones, whatever was picked first.
  const parts = seen.charges.reduce((n, c) => n + c.amount, seen.subtotal ?? NaN);
  if (seen.total !== null && Math.abs(parts - seen.total) < 0.02) { bill.total = seen.total; if (!fits) bill.subtotal = seen.subtotal; }
  return bill;
}
