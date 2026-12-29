// Savings, charges that keep coming back, monthly limits and bank messages. All sums happen here, on your device.
import { guessType } from './check.js';
import { ledger } from './ledger.js';
import { roundTo, amounts } from './currency.js';
const KEY = 'redpen.limits.v1';
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
// Bills are already in whole coins, so sums only need the noise taken off. Three places covers every currency.
const r2 = (n) => roundTo(n, 3);

export const limits = () => read();
export function setLimit(currency, amount) {
  const all = read();
  if (amount > 0) all[currency] = amount; else delete all[currency];
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* storage is off */ }
}

const month = (t) => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth()}`; };
/** A cart somebody only looked at hasn't cost anything. */
const paid = (b) => !(b.open && b.stage === 'before');
/** What was really paid this month in one currency: bills minus what came back. */
export const spent = (bills, currency, now = Date.now()) =>
  r2(bills.filter((b) => paid(b) && b.bill.currency === currency && month(b.at) === month(now)).reduce((a, b) => a + (b.bill.total || 0) - (b.saved || 0), 0));

/** Where a new amount would leave you: { share, left, level } with level ok, near (80%) or over. */
export function against(limit, already, extra = 0) {
  if (!(limit > 0)) return null;
  const sum = r2(already + extra), share = sum / limit;
  return { sum, share, left: r2(limit - sum), level: share > 1 ? 'over' : share >= 0.8 ? 'near' : 'ok' };
}

const DAY = 864e5;
const WAYS = {
  addon: 'Take it out at checkout, or cancel it in the app’s settings.',
  platform: 'Try the same order on another app, or with the shop directly.',
  delivery: 'Pick it up yourself, or put two orders into one.',
  packaging: 'Picking up or eating in can skip this.',
  service: 'This is already a tip, so you don’t need to add another.',
  cover: 'Say no before it reaches the table.',
  bag: 'Bring your own bag.',
};
/** Charges that eat into your money, biggest first. yearly needs a real pattern: two or more, spread over two weeks. */
export function leaks(bills) {
  const groups = new Map();
  for (const b of bills) {
    b.bill.charges.forEach((c, i) => {
      const type = c.type || guessType(c.name, b.bill.online);
      if (!(c.amount > 0) || !WAYS[type] || b.gone?.includes(`charge:${i}`)) return;
      const key = `${b.bill.currency} ${c.name.toLowerCase().trim()}`, g = groups.get(key) || { name: c.name, type, currency: b.bill.currency, sum: 0, times: 0, first: b.at, last: b.at };
      groups.set(key, Object.assign(g, { sum: r2(g.sum + c.amount), times: g.times + 1, first: Math.min(g.first, b.at), last: Math.max(g.last, b.at) }));
    });
  }
  return [...groups.values()].map(({ first, last, ...g }) => {
    const days = (last - first) / DAY, each = g.sum / g.times;
    return { ...g, tip: WAYS[g.type], yearly: g.times > 1 && days >= 14 ? Math.round(each * ((g.times - 1) / days) * 365) : null };
  }).sort((a, b) => b.sum - a.sum);
}

/** Two carts side by side. price is what you would really pay in each. */
export function compare(a, b) {
  const list = (x) => [...new Set(x.bill.items.map((i) => `${i.name.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim()} ${i.qty || 1}`))].sort().join('|'); // a line listed twice is one item
  const side = (x) => { const items = r2(x.bill.items.reduce((n, i) => n + i.amount, 0) - (x.fixed || 0)); return { shop: x.bill.shop, items, extras: r2(x.price - items), price: x.price }; };
  const diff = r2(a.price - b.price);
  return { a: side(a), b: side(b), diff: Math.abs(diff), cheaper: diff > 0 ? 'b' : diff < 0 ? 'a' : null, same: list(a) === list(b) };
}

const GOAL = 'redpen.goal.v1';
export const goal = () => { try { return JSON.parse(localStorage.getItem(GOAL)) || null; } catch { return null; } };
export function setGoal(g) { try { g ? localStorage.setItem(GOAL, JSON.stringify(g)) : localStorage.removeItem(GOAL); } catch { /* storage is off */ } }

/** Refunds that were promised or asked for and have not arrived. */
export const waiting = (bills, now = Date.now()) => bills.filter((b) => b.asked && !b.saved).map((b) => ({ ...b, late: now >= b.asked.due }));

/** A summary for the chatbot, so it never has to add anything up. */
export function summary(bills, now = Date.now()) {
  const out = {}, book = ledger(bills);
  for (const b of bills) {
    const { bill, saved = 0, at } = b;
    const s = (out[bill.currency] ||= { bills: 0, paid_all_time: 0, paid_this_month: 0, fees: {}, biggest: null }), cost = paid(b) ? r2((bill.total || 0) - saved) : 0;
    s.bills++;
    s.paid_all_time = r2(s.paid_all_time + cost);
    if (month(at) === month(now)) s.paid_this_month = r2(s.paid_this_month + cost);
    for (const c of bill.charges) if (c.amount > 0 && !/\b(tax(es)?|vat|[csi]?gst|iva|tva)\b|round/i.test(c.name)) s.fees[c.name] = r2((s.fees[c.name] || 0) + c.amount);
    if (!s.biggest || bill.total > s.biggest.total) s.biggest = { shop: bill.shop, total: bill.total };
  }
  for (const [c, s] of Object.entries(out)) {
    const m = book[c] || {};
    Object.assign(s, { worth_questioning_not_agreed_yet: m.potential || 0, refund_asked_for_not_arrived: m.asked || 0, marked_as_avoided_not_confirmed: m.estimated || 0, confirmed_as_avoided_by_bank_message: m.verified || 0, refunds_received: m.recovered || 0 });
    s.fees_total = r2(Object.values(s.fees).reduce((x, y) => x + y, 0));
  }
  return out;
}

/** A one-time password is sent before a payment, so nothing has been taken yet. "Never share your OTP" at the end of a real debit message is not one. */
const ONE_TIME = /\b(?:otp|one[- ]time (?:password|code))\b[^.\n]{0,24}?(?:\bis\b|:)\s*\d{4,8}\b|(?<![\d.,])\d{4,8} is (?:your |the )?(?:\w+ )?(?:otp|one[- ]time (?:password|code))\b/i;
/** A payment that failed, or one that is still to come, has not taken anything either. */
const NOT_TAKEN = /\b(?:payment|txn|transaction|transfer|upi|purchase|mandate|autopay)\b.{0,80}\b(?:failed|declined|unsuccessful|rejected|not (?:been )?(?:processed|completed|successful))\b|\b(?:will|shall|to) be (?:auto[- ]?)?(?:debited|charged|deducted)\b|\bis due (?:on|by)\b/i;
/** Reads the amount taken from a bank or UPI message, in any currency. Balances, limits, one-time passwords and payments that did not happen are ignored. */
export function parseDebit(message, home = 'INR') {
  if (ONE_TIME.test(message)) return null;
  const text = String(message).split(/(?<=[.!\n])\s+(?=\p{Lu})/u).filter((s) => !NOT_TAKEN.test(s)).join(' ');
  const found = [];
  for (const { amount, currency, at, end } of amounts(text, home)) {
    const before = text.slice(Math.max(0, at - 34), at).toLowerCase(), after = text.slice(at, end + 45).toLowerCase();
    if (/(bal(ance)?|avl|available|limit|outstanding|due)[^.]*$/.test(before)) continue;
    const taken = /debit|spent|paid|sent|charged|purchase|withdrawn|payment|deducted|abgebucht|cargo|compra|achat|débit/;
    found.push({ amount, currency, credit: /credit(ed)?|refund|received|reversed/.test(after) && !/debit/.test(before + after), score: (taken.test(before) ? 1 : 0) + (taken.test(after) ? 1 : 0) });
  }
  return found.sort((a, b) => b.score - a.score)[0] || null;
}

const cell = (v) => { const s = String(v ?? ''); const safe = /^[=+\-@\t]/.test(s) && Number.isNaN(Number(s)) ? `'${s}` : s; return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe; };
/** Every bill with what happened to it, for a spreadsheet. */
export const asCsv = (bills) => [['Date added', 'Seller', 'Bill date', 'Country', 'Currency', 'Total', 'Worth questioning', 'Asked for', 'Marked as avoided', 'Confirmed as avoided', 'Refunded'],
  ...bills.map((b) => { const m = ledger([b])[b.bill.currency] || {}; return [new Date(b.at).toISOString().slice(0, 10), b.bill.shop, b.bill.date, b.bill.country, b.bill.currency, b.bill.total ?? '', m.potential || 0, m.asked || 0, m.estimated || 0, m.verified || 0, m.recovered || 0]; })]
  .map((row) => row.map(cell).join(',')).join('\r\n');
