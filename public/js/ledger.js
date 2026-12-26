// The savings ledger. Every figure on the page comes from a record here, and every record comes from one checked bill.
// Records are worked out from the bills each time, so nothing is counted twice and bills kept by an older version need no conversion.
import { roundTo } from './currency.js';

const r2 = (n) => roundTo(n, 3);
/** The five kinds of money, from least to most certain. They are never added together. */
export const MONEY = {
  potential: { name: 'Worth questioning', means: 'Found on your bills. Nobody has agreed to change it yet.' },
  asked: { name: 'Asked for, not here yet', means: 'You asked for it back and are waiting.' },
  estimated: { name: 'Marked as avoided', means: 'You ticked it off or chose the cheaper app. Red Pen hasn’t seen the final payment.' },
  verified: { name: 'Confirmed as avoided', means: 'A bank message you pasted shows that you paid the lower amount.' },
  recovered: { name: 'Refunded', means: 'You confirmed that this money came back.' },
};
const FOUND = 'Found by checking the bill';

/** One record: { id, billId, kind, amount, currency, category, at, evidence, status, action, shop }. */
export function records(bills) {
  const out = new Map();
  for (const b of bills) {
    const add = (kind, part, amount, category, evidence, action) => { if (amount > 0) out.set(`${b.id}:${part}`, { id: `${b.id}:${part}`, billId: b.id, kind, amount: r2(amount), currency: b.bill.currency, category, at: b.settledAt || b.at, evidence, status: MONEY[kind].name, action, shop: b.bill.shop }); };
    const settled = b.saved > 0 || b.better > 0;
    if (b.saved > 0 && b.how !== 'kept') add('recovered', 'refund', b.saved, 'Refund', 'You confirmed it arrived', 'None');
    if (b.saved > 0 && b.how === 'kept') add(b.verified ? 'verified' : 'estimated', 'taken-off', b.saved, 'Taken off before paying', b.verified ? 'Bank message matched the lower amount' : 'You marked it as taken off', b.verified ? 'None' : 'Paste the bank message to confirm');
    if (b.better > 0) add('estimated', 'cheaper', b.better, 'Cheaper app', 'Comparison of two carts', 'None');
    if (!settled && b.asked) add('asked', 'asked', b.asked.amount, 'Refund', 'You marked it as asked for', 'Wait for the refund');
    else if (!settled && !b.closed && b.found > 0) add('potential', 'found', b.found, 'Charge to question', FOUND, 'Ask about it');
  }
  return [...out.values()];
}

/** Sums per currency, one for each kind of money. A currency with nothing in it is left out. */
export function ledger(bills) {
  const out = {};
  for (const r of records(bills)) { const s = (out[r.currency] ||= { potential: 0, asked: 0, estimated: 0, verified: 0, recovered: 0 }); s[r.kind] = r2(s[r.kind] + r.amount); }
  return out;
}

const DAY = 864e5;
/** Where a goal stands. Only money the person says they really put aside counts, whatever the ledger holds. */
export function goalStatus(g, now = Date.now()) {
  if (!(g?.amount > 0)) return null;
  const moved = Math.max(0, g.moved || 0), left = r2(Math.max(0, g.amount - moved)), days = g.by ? Math.ceil((Date.parse(g.by) - now) / DAY) : null, months = days === null ? null : Math.max(1, Math.round(days / 30.4375));
  return { moved, left, share: Math.min(1, moved / g.amount), days, late: days !== null && days < 0 && left > 0, monthly: left > 0 && days > 0 ? left / months : 0, months };
}
