// What you can act on: two carts side by side, a goal, a plan for next month and the charges that keep coming back.
import { $, h, api, env, toast, money, nudge, locale } from './kit.js';
import { leaks, compare, goal, setGoal } from './money.js';
import { ledger, goalStatus } from './ledger.js';
import { METHODS, methodFor, payload } from './pay.js';
import { currencyOf } from './world.js';
import { digits, readNumber, roundTo } from './currency.js';
import * as spike from './spike.js';
import { SAMPLES } from './samples.js';
import { exampleSubs } from './subs.js';
export { step } from './steps.js';

const real = () => spike.all().filter((b) => !env.live || !b.sample);

// ---- Two carts ------------------------------------------------------------------------------
export function compareBox(rival, mine, onPick) {
  const cur = mine.bill.currency;
  if (rival.bill.currency !== cur) return h('p', { class: 'limit-line near' }, 'These two carts are in different currencies, so I can’t compare them.');
  const c = compare(rival, mine), win = c.cheaper && c[c.cheaper];
  const cart = (s, id) => h('dl', { class: `cart${win ? (c.cheaper === id ? ' wins' : ' loses') : ''}` }, h('dt', { class: 'shop', 'data-raw': true }, s.shop),
    ...[['Items', s.items], ['Fees, tax and offers', s.extras], ['Amount to pay', s.price]].map(([label, n], i) => h('div', {}, h('dt', {}, label), h('dd', { class: 'num' }, h('span', {}, money(n, cur))))));
  return h('section', { class: 'versus' },
    h('h3', {}, win ? h('span', { 'data-raw': true }, win.shop) : null, win ? ` is ${money(c.diff, cur)} cheaper` : 'Both carts cost the same'),
    h('div', { class: 'carts' }, cart(c.a, 'a'), cart(c.b, 'b')),
    c.same ? null : h('p', { class: 'fine' }, 'The items aren’t written the same way in both, so check it’s the same order.'),
    win ? h('button', { class: 'plate', type: 'button', onclick: () => onPick(c.cheaper === 'a' ? rival : mine, c.diff) }, `Go with it, ${money(c.diff, cur)} less`) : null);
}

// ---- The goal -------------------------------------------------------------------------------
const barrel = (share) => h('div', { class: 'barrel', role: 'img', 'aria-label': `${Math.floor(share * 100)}% of the way there` }, h('i', { style: `--w:${Math.max(share > 0 ? 0.04 : 0, Math.min(1, share))}` }));
const when = (day) => new Date(`${day}T00:00:00`).toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' });
const MILES = [[1, 'You’re there.'], [0.75, 'Three quarters done.'], [0.5, 'Halfway there.'], [0.25, 'A quarter done.']];

export function goalBox(redraw) {
  const g = goal(), cur = g?.currency || currencyOf(env.country), box = h('section', { class: 'goal', id: 'goalPart' }, h('h2', {}, 'Savings goal'));
  const edit = () => {
    const f = { name: h('input', { value: g?.name || '', maxlength: 40, placeholder: 'A trip, a laptop, a rainy day' }), amount: h('input', { value: g?.amount || '', inputmode: 'decimal', placeholder: 'Amount' }), by: h('input', { type: 'date', value: g?.by || '', min: new Date().toLocaleDateString('en-CA') }), moved: h('input', { value: g?.moved || '', inputmode: 'decimal', placeholder: '0' }) };
    const method = methodFor(cur), usable = method === 'upi' || method === 'sepa', to = h('input', { value: g?.to || '', maxlength: 64, placeholder: METHODS[method]?.hint || '', autocapitalize: 'off', spellcheck: 'false' }), who = h('input', { value: g?.who || '', maxlength: 60, autocomplete: 'name' });
    return h('form', { class: 'pay-form goal-form', onsubmit: (e) => {
      e.preventDefault();
      const amount = readNumber(f.amount.value, digits(cur)) || 0, moved = readNumber(f.moved.value, digits(cur)) || 0, account = to.value.trim();
      if (!f.name.value.trim() || !(amount > 0)) return toast('Give your goal a name and an amount.', true);
      if (moved < 0) return toast('What you’ve put aside can’t be less than zero.', true);
      if (usable && account && (!METHODS[method].ok(account) || !who.value.trim())) return toast('Check your savings account ID and the name on it, or leave both empty.', true);
      setGoal({ ...g, name: f.name.value.trim(), amount, currency: cur, by: f.by.value || '', moved, to: usable ? account : '', who: who.value.trim() });
      redraw();
    } }, h('label', {}, 'What are you saving for?', f.name), h('label', {}, `How much, in ${cur}?`, f.amount), h('label', {}, 'By when? You can leave this empty.', f.by), h('label', {}, 'Already put aside for it', f.moved),
    usable ? h('details', { class: 'bank' }, h('summary', {}, 'Add your savings account'), h('label', {}, METHODS[method].label, to), h('label', {}, 'Name on the account', who), h('p', { class: 'fine' }, 'Optional, and saved in this browser only. It fills in a payment to yourself, which you approve in your own bank app.')) : null,
    h('div', { class: 'row-buttons' }, h('button', { class: 'plate' }, 'Save my goal'), g ? h('button', { class: 'quiet', type: 'button', onclick: () => { setGoal(null); redraw(); } }, 'Remove it') : null));
  };
  const change = () => { box.replaceChildren(h('h2', {}, 'Savings goal'), edit()); box.querySelector('input').focus(); };
  if (!g) { box.append(h('p', {}, 'Name one thing and an amount. Only money you say you’ve put aside counts towards it.'), h('button', { class: 'plate', type: 'button', onclick: change }, 'Set a savings goal')); return box; }
  const s = goalStatus(g), cash = (n) => money(n, g.currency), m = ledger(real())[g.currency] || {}, back = roundTo((m.recovered || 0) + (m.verified || 0), digits(g.currency)), spare = roundTo(back - (g.credited ?? Math.min(back, g.moved || 0)), digits(g.currency));
  const put = (n, credited) => { setGoal({ ...goal(), moved: roundTo((goal().moved || 0) + n, digits(g.currency)), ...(credited === undefined ? { credited: g.credited ?? Math.min(back, g.moved || 0) } : { credited }) }); redraw(); };
  const add = h('input', { inputmode: 'decimal', 'aria-label': 'Amount you put aside', placeholder: 'Amount' });
  box.append(...[h('div', { class: 'goal-head' }, h('b', { 'data-raw': true }, g.name), h('span', {}, `${cash(s.moved)} of ${cash(g.amount)}`)), barrel(s.share),
    h('p', { class: s.share >= 1 ? 'reached' : null }, MILES.find(([at]) => s.share >= at)?.[1] || 'Every amount you put aside moves this.'),
    s.left > 0 && g.by ? h('p', {}, s.late ? `The date has passed, with ${cash(s.left)} to go. Pick a new date that works.` : `${cash(s.left)} to go by ${when(g.by)}. That’s about ${cash(roundTo(s.monthly, digits(g.currency)))} a month.`) : null,
    s.left > 0 ? h('form', { class: 'limit-form', onsubmit: (e) => { e.preventDefault(); const n = readNumber(add.value, digits(g.currency)); if (!(n > 0)) return nudge(add, 'Type the amount you put aside.'); put(n); toast('Added.'); } }, add, h('span', { 'data-raw': true }, g.currency), h('button', { class: 'plate small' }, 'I put this aside')) : null,
    s.left > 0 && spare > 0 ? h('div', { class: 'aside' }, h('p', {}, `${cash(spare)} was refunded or confirmed as avoided on your bills. It only counts here once you’ve moved it.`), h('div', { class: 'row-buttons' }, g.to ? h('button', { class: 'plate small', type: 'button', onclick: () => moveIt(g, spare) }, 'Open the payment') : null, h('button', { class: 'plate small', type: 'button', onclick: () => put(spare, back) }, 'I’ve moved it'))) : null,
    h('button', { class: 'quiet', type: 'button', onclick: change }, 'Change my goal')].filter(Boolean));
  return box;
}

export async function moveIt(g, amount) {
  const method = methodFor(g.currency), code = payload(method, { to: g.to, name: g.who, amount, currency: g.currency, note: g.name }), { qrSvg } = await import('./qr.js');
  $('qrBody').replaceChildren(h('h2', {}, 'Move it to savings'), h('div', { class: 'qr', html: qrSvg(code) }), h('div', { class: 'qr-sum', 'data-raw': true }, money(amount, g.currency)),
    method === 'upi' ? h('a', { class: 'plate', href: code }, 'Open my UPI app') : h('p', {}, 'Scan with a European banking app.'), h('p', { class: 'fine' }, 'Check the name and amount in the app before paying.'));
  $('qr').showModal();
}

// ---- Charges that keep coming back ----------------------------------------------------------
// ---- A plan for next month ------------------------------------------------------------------
let plan = null;
/** An agent on Sarvam puts your own bills and apps in order. It gets sums that are already done. With nothing saved yet, it shows how on samples. */
export function planBox(subs) {
  if (!env.live) return '';
  const own = real(), mine = own.length || subs.length;
  const box = h('div', { 'aria-live': 'polite' }), go = h('button', { class: 'plate small', type: 'button' }), name = () => { go.textContent = plan ? 'Plan it again' : mine ? 'Make my plan' : 'Try it with sample bills'; };
  const show = () => box.replaceChildren(...(plan ? [h('ol', { class: 'plan' }, ...plan.steps.map((s) => h('li', {}, h('b', {}, s.do), h('span', {}, s.why)))), h('p', { class: 'fine' }, plan.by === 'agent' ? 'The Cowork agent picked what comes first. Red Pen did the sums.' : 'Red Pen picked these by itself.')] : []));
  go.onclick = async () => {
    go.disabled = true;
    box.replaceChildren(h('p', { class: 'fine' }, 'The agent is going through the bills. This takes a few seconds.'));
    try {
      const bills = mine ? own.slice(0, 40) : ['flight', 'hospital', 'dinner'].map((k) => ({ bill: SAMPLES[k].bill, at: Date.now() }));
      plan = await api('plan', { bills: bills.map(({ bill, at, saved, gone }) => ({ bill, at, saved, gone })), subs: mine ? subs : exampleSubs() });
    } catch (err) { toast(err.message, true); }
    show(); name();
    go.disabled = false;
  };
  show(); name();
  return h('section', { class: 'plan-box' }, h('h2', {}, 'A plan for next month'), h('p', {}, 'A Sarvam Cowork agent reads what you’ve checked and picks three things to do first.'), box, go);
}

export function leakBox() {
  const found = leaks(real()).slice(0, 4);
  if (!found.length) return null;
  const top = found[0].sum;
  return h('section', { class: 'leaks' }, h('h2', {}, 'Where your money leaks'), h('ul', {}, ...found.map((l, i) => h('li', {},
    h('b', { 'data-raw': true }, l.name), h('span', { class: 'num' }, money(l.sum, l.currency)),
    h('span', { class: 'hatch', 'aria-hidden': 'true', style: `--w:${l.sum / top};--i:${i}` }),
    h('p', {}, l.times > 1 ? `Paid ${l.times} times.` : 'Paid once so far.', l.yearly ? ` At this pace, about ${money(l.yearly, l.currency)} a year.` : ''), h('p', { class: 'way' }, l.tip)))));
}
