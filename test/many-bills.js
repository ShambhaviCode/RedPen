// Forty made-up bills with known answers: eight ways a bill can be written, each with five endings.
const FOODS = [['Masala dosa', 120], ['Lemon rice', 95], ['Veg thali', 210], ['Coconut water', 60], ['Tomato soup', 85], ['Fruit bowl', 140], ['Veg momos', 110], ['Lemon soda', 45]];
const SHOPS = ['Green Leaf Café', 'Banyan Kitchen', 'Tulsi Corner', 'Mango Tree Foods', 'Lotus Bowl', 'Neem Street Eats', 'River Stone Café', 'Little Fern'];
const r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

/** f: how amounts and lines are written. Labels are what such a bill really prints. */
const STYLES = {
  plain: { sign: '₹', line: (n, q, p, a) => `${n} ${q} x ${p} = ${a}`, tax: 'GST 5%', sub: 'Subtotal', total: 'Total' },
  table: { sign: 'Rs ', head: 'Item  Qty  Rate  Amount', line: (n, q, p, a) => `${n}  ${q}  ${p}  ${a}`, tax: 'GST @5%', sub: 'Sub Total', total: 'Grand Total' },
  chat: { sign: '₹', line: (n, q, p, a) => `${q} x ${n} @ ${p} = ${a}`, tax: 'GST (5%)', sub: 'Item total', total: 'Bill total' },
  hindi: { sign: '₹', line: (n, q, p, a) => `${n} ${q} x ${p} = ${a}`, tax: 'जीएसटी 5%', sub: 'उप-योग', total: 'कुल' },
  tamil: { sign: '₹', line: (n, q, p, a) => `${n} ${q} x ${p} = ${a}`, tax: 'ஜிஎஸ்டி 5%', sub: 'கூட்டுத்தொகை', total: 'மொத்தம்' },
  dollars: { sign: '$', cents: true, home: 'US', line: (n, q, p, a) => `${q} x ${n} ${p} ${a}`, tax: 'Sales tax 5%', sub: 'Subtotal', total: 'Total' },
  euros: { sign: '€', cents: true, comma: true, home: 'DE', line: (n, q, p, a) => `${n} ${q} x ${p} = ${a}`, tax: 'MwSt 5%', sub: 'Zwischensumme', total: 'Gesamt' },
  dots: { sign: '₹', line: (n, q, p, a) => `${n} ${q} x ${p} ........ ${a}`, tax: 'GST 5%', sub: 'Subtotal', total: 'TOTAL PAYABLE' },
};
export const MISTAKES = ['none', 'line', 'twice', 'tax', 'total'];

export function manyBills() {
  return Object.entries(STYLES).flatMap(([style, s], si) => MISTAKES.map((mistake, mi) => {
    const k = si * MISTAKES.length + mi, scale = s.cents ? 0.05 : 1;
    const items = [0, 1, 2].map((j) => { const [name, base] = FOODS[(k + j * 3) % FOODS.length], qty = 1 + ((k + j) % 3), rate = r2(base * scale); return { name, qty, rate, amount: r2(qty * rate) }; });
    if (mistake === 'twice') items.push({ ...items[1] });
    const off = s.cents ? 1.5 : 30;
    if (mistake === 'line') items[0].amount = r2(items[0].amount + off);
    const sub = r2(items.reduce((t, i) => t + i.amount, 0)), right = r2(sub * 0.05), tax = r2(right + (mistake === 'tax' ? off : 0)), total = r2(sub + tax + (mistake === 'total' ? off : 0));
    const f = (n) => { const x = s.cents || n % 1 ? n.toFixed(2) : String(n); return s.sign + (s.comma ? x.replace('.', ',') : x); };
    const text = [SHOPS[k % SHOPS.length], ...(s.head ? [s.head] : []), ...items.map((i) => s.line(i.name, i.qty, f(i.rate), f(i.amount))), `${s.sub} ${f(sub)}`, `${s.tax} ${f(tax)}`, `${s.total} ${f(total)}`].join('\n');
    return { id: `${style}-${mistake}`, style, mistake, home: s.home || 'IN', text, items, tax, total, extra: { none: 0, line: off, twice: items[1].amount, tax: off, total: off }[mistake] };
  }));
}

/** What the check made of it: did it read every line, find the planted mistake, and invent nothing? */
export function mark(bill, read, flags) {
  if (!read) return { lines: false, total: false, found: false, invented: 0 };
  const near = (a, b) => Math.abs(a - b) < 0.02, proven = flags.filter((f) => ['maths', 'twice'].includes(f.kind));
  const hit = proven.find((f) => near(f.amount, bill.extra));
  return {
    lines: read.items.length === bill.items.length && bill.items.every((i, n) => near(read.items[n].amount, i.amount) && (read.items[n].qty ?? 1) === i.qty),
    total: near(read.total ?? 0, bill.total), found: bill.mistake === 'none' ? proven.length === 0 : !!hit, invented: proven.filter((f) => f !== hit).length,
  };
}
