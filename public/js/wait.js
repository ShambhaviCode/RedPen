// A day to think: things you nearly bought wait here until a day you pick. Not buying something isn’t the same as saving, so the two are never mixed.
import { $, h, env, api, toast, tidy as money, locale, nudge, store, alertUser, remindMe } from './kit.js';
import { DAY, waitTotals } from './paydaymaths.js';
import { cleanSubs, readSubs } from './subsmaths.js';
import { myPlan } from './payday.js';
import { micButton } from './mic.js';
import { currencyOf } from './world.js';
import { go } from './places.js';

const KEY = 'redpen.wait.v1';
let items = [];
try { const saved = JSON.parse(store.get(KEY)); if (Array.isArray(saved)) items = saved.filter((i) => i?.id && i.name && i.amount > 0); } catch { /* start empty */ }
const save = () => store.set(KEY, JSON.stringify(items.filter((i) => !i.example).slice(0, 80)));
const real = () => items.filter((i) => !i.example);
export const waitNotes = () => ({ waiting: real().filter((i) => !i.done).map(({ name, amount, currency, due }) => ({ name, amount, currency, decide_after: new Date(due).toISOString() })), decided_not_to_buy_which_is_not_savings: waitTotals(real()) });

// Made-up things, for a look around.
const examples = () => [
  { name: 'Noise-cancelling headphones', amount: 24990, at: Date.now() - 26 * 36e5 }, { name: 'Air fryer', amount: 8499, at: Date.now() - 3 * 36e5 }, { name: 'Third pair of sneakers', amount: 6999, at: Date.now() - 9 * DAY, done: 'skipped' },
].map((i, n) => ({ id: `w${n}`, currency: 'INR', due: i.at + DAY, example: true, ...i }));

const SPANS = [[1, 'Decide tomorrow'], [3, 'Decide in 3 days'], [7, 'Decide in a week'], [30, 'Decide in a month']];

export function addWait(list, days = 1) {
  items = real();
  for (const i of list) items.unshift({ id: `w${Date.now()}${items.length}`, name: i.name, amount: i.amount, currency: i.currency, at: Date.now(), due: Date.now() + days * DAY });
  save();
}
const clock = (t) => new Date(t).toLocaleString(locale(), { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const date = (t) => new Date(t).toLocaleDateString(locale(), { day: 'numeric', month: 'short' });

function row(i) {
  const due = Date.now() >= i.due, mine = myPlan(), days = i.currency === currencyOf(env.country) && mine?.perDay > 0 ? Math.round(i.amount / mine.perDay) : 0;
  const close = (done, words) => { i.done = done; i.closed = Date.now(); save(); draw(); toast(words); };
  const longer = () => { i.due = Math.max(Date.now(), i.due) + 7 * DAY; i.told = false; save(); draw(); toast('Moved by a week.'); };
  return h('li', {}, h('b', { 'data-raw': true }, i.name), h('span', { class: 'cost', 'data-raw': true }, money(i.amount, i.currency)),
    h('p', {}, h('span', {}, 'Added'), h('span', { 'data-raw': true }, ` ${date(i.at)}. `), due ? h('span', { class: 'soon' }, 'Time’s up. Do you still want it?') : h('span', {}, 'Decide after'), due ? null : h('span', { 'data-raw': true }, ` ${clock(i.due)}.`), days > 1 ? h('span', {}, ` It’s ${days} days of your spending money.`) : null),
    h('div', { class: 'sub-tools' }, h('button', { class: 'plate small', type: 'button', onclick: () => close('skipped', 'Marked as not bought.') }, 'Don’t buy it'),
      due ? h('button', { class: 'plate small white', type: 'button', onclick: () => close('bought', 'Marked as bought. You thought about it first.') }, 'I bought it') : null,
      due ? h('button', { class: 'quiet', type: 'button', onclick: longer }, 'Wait a week more')
        : h('button', { class: 'quiet', type: 'button', onclick: () => remindMe('decide.ics', { id: i.id, at: i.due, title: `Still want it? ${i.name}, ${money(i.amount, i.currency)}` }) }, 'Remind me then')));
}
const past = (i) => h('li', {}, h('b', { 'data-raw': true }, i.name), h('span', { class: 'cost', 'data-raw': true }, money(i.amount, i.currency)),
  h('p', {}, h('span', {}, i.done === 'bought' ? 'Bought' : 'Not bought'), i.closed ? h('span', { 'data-raw': true }, `, ${date(i.closed)}`) : null),
  h('div', { class: 'sub-tools' }, h('button', { class: 'quiet', type: 'button', onclick: () => { delete i.done; delete i.closed; save(); draw(); } }, 'Undo'), h('button', { class: 'quiet', type: 'button', onclick: () => { items = items.filter((o) => o !== i); save(); draw(); } }, 'Remove')));

function adder() {
  const field = h('input', { type: 'text', maxlength: 300, autocomplete: 'off', placeholder: 'Headphones 24,990', 'aria-label': 'What do you want, and what does it cost?' }), add = h('button', { class: 'plate' }, 'Add'), span = h('select', { 'aria-label': 'When do you want to decide?' }, ...SPANS.map(([n, name]) => h('option', { value: n }, name))), home = currencyOf(env.country);
  const send = async (text, spoken = false) => {
    add.disabled = true;
    try {
      let found = readSubs(text, home);
      // Short typed lines are read right here. Anything said or longer goes to Sarvam 105B first.
      if (env.live && (spoken || !found.length || text.split(/\s+/).length > 7)) try { found = cleanSubs((await api('subs', { text, currency: home, once: true })).subs, home); } catch (err) { if (!found.length) throw err; }
      if (!found.length) throw new Error('Try a name and a price, like “headphones 24,990”.');
      addWait(found, Number(span.value)); draw();
      toast('Added. Come back and decide when it’s time.');
    } catch (err) { toast(err.message, true); }
    add.disabled = false;
  };
  return h('div', { class: 'sub-add' }, h('form', { onsubmit: (e) => { e.preventDefault(); const t = field.value.trim(); t ? send(t) : nudge(field, 'Type a name and a price first.'); } }, field, add, micButton('Say it instead', (said) => { field.value = said; send(said, true); })), h('label', { class: 'span-pick' }, span));
}

function draw() {
  const open = items.filter((i) => !i.done).sort((a, b) => a.due - b.due), closed = items.filter((i) => i.done).sort((a, b) => (b.closed || b.due) - (a.closed || a.due)), kept = waitTotals(items), own = currencyOf(env.country), first = kept[own] ? own : Object.keys(kept)[0];
  $('waitBody').replaceChildren(...[
    h('h2', {}, 'Wait a day'),
    h('p', { class: 'saved' }, 'Saw something you didn’t plan to buy? Put it here and decide later.'),
    adder(),
    open.length ? h('ul', { class: 'subs' }, ...open.map(row)) : null,
    first ? h('div', { class: 'aside' }, h('p', {}, kept[first].count === 1 ? `You decided not to buy one thing that costs ${money(kept[first].kept, first)}. That isn’t savings yet. It is once you put the money aside.` : `You decided not to buy ${kept[first].count} things that cost ${money(kept[first].kept, first)} together. That isn’t savings yet. It is once you put the money aside.`), h('button', { class: 'plate small', type: 'button', onclick: () => go('money') }, 'Open my savings goal')) : null,
    closed.length ? h('details', { class: 'bank' }, h('summary', {}, 'What you decided'), h('ul', { class: 'subs' }, ...closed.map(past))) : null,
    items.some((i) => i.example) ? h('p', { class: 'fine' }, 'These are made up. They disappear when you add your own.') : null,
  ].filter(Boolean));
}

export function openWait(show = false) {
  if (show && !real().length) items = examples();
  draw();
  if (!$('waitlist').open) $('waitlist').showModal();
}
/** Once per thing, when its day has come. */
export function waitOver() {
  const due = real().filter((i) => !i.done && !i.told && Date.now() >= i.due);
  if (!due.length) return;
  due.forEach((i) => { i.told = true; });
  save();
  alertUser(due.length === 1 ? `Still want it? ${due[0].name}` : `${due.length} things are ready to decide.`, due.length === 1 ? `${money(due[0].amount, due[0].currency)}. Time to decide.` : 'Time to decide.');
}
