// One finding on a bill, with everything needed to judge it: what was charged, what it should be, how sure that is, where to look and what to do.
import { h, locale } from './kit.js';
import { GRADES, unchecked } from './check.js';

const RANK = { sum: 0, question: 1, info: 2 };
/** Wrong sums first, then what to question, then what is only good to know. */
export const inOrder = (flags) => [...flags].sort((a, b) => RANK[a.grade] - RANK[b.grade] || b.amount - a.amount);

const count = (n, one, many) => (n ? (n === 1 ? one : many.replace('#', n)) : '');
/** "1 wrong sum, 2 to question." so nobody mistakes a question for a proven error. */
export function tally(flags) {
  const n = (g) => flags.filter((f) => f.grade === g && !f.fine).length;
  return [count(n('sum'), '1 sum is wrong.', '# sums are wrong.'), count(n('question'), '1 charge is worth questioning. That doesn’t mean it’s wrong.', '# charges are worth questioning. That doesn’t mean they’re wrong.'), count(n('info'), '1 thing is good to know.', '# things are good to know.')].filter(Boolean);
}

const cell = (name, value, raw = true) => h('div', {}, h('dt', {}, name), h('dd', raw ? { 'data-raw': true } : {}, value));
/** words: the title and reason in the reader's language, if there are any yet. money: formats an amount. */
export function finding(f, i, { words, code, dir, money, todo, controls, onmouseenter, onmouseleave }) {
  const known = f.expected !== null;
  return h('li', { dir, class: `is-${f.grade}${f.fine ? ' off' : ''}`, onmouseenter, onmouseleave },
    h('span', { class: 'no' }, String(i + 1)), h('span', { class: 'grade', lang: 'en' }, f.fine ? 'You said it’s fine' : GRADES[f.grade]), h('b', { lang: code }, words?.[0] || f.title),
    h('dl', { class: 'sides' }, cell('Charged', money(f.charged)), known ? cell('Should be', money(f.expected)) : f.amount > 0 ? cell('If you didn’t choose it', money(Math.max(0, f.charged - f.amount))) : cell('Should be', 'Nothing to correct', false), f.amount > 0 ? cell('Difference', money(f.amount)) : null),
    h('p', { lang: code }, words?.[1] || f.why),
    h('p', { class: 'src' }, f.line ? h('span', {}, `Line ${f.line} on the bill. `) : null, h('span', {}, `${f.sure}.`), f.url ? ' ' : null, f.url ? h('a', { href: f.url, target: '_blank', rel: 'noopener', lang: 'en', dir: 'ltr' }, f.rule) : null, f.checked ? h('span', {}, ` Source last read on ${f.checked}.`) : null),
    todo ? h('p', { class: 'step' }, todo) : null, controls);
}

/** What the check did not cover. It is always shown, also when nothing was found. */
export const notChecked = (bill) => h('details', { class: 'bank not-checked' }, h('summary', {}, 'What I couldn’t check'), h('ul', {}, ...unchecked(bill).map((x) => h('li', {}, x))));

const day = (t) => new Date(t).toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' });
/** What changed since the last bill, from since.js. It is a fact to act on, never a mistake, so it stands apart from the findings. */
export function sinceBox(r, { money, onCompare }) {
  if (!r) return '';
  const row = (name, side, text, shop) => h('li', {}, h('b', { 'data-raw': true }, name), h('span', { class: 'num', 'data-raw': true }, side), h('p', {}, text), shop ? h('p', {}, h('span', {}, 'Other shop:'), ' ', h('span', { 'data-raw': true }, shop)) : null);
  const up = r.changed.filter((c) => c.diff > 0), down = r.changed.filter((c) => c.diff < 0), extra = up.length + r.fresh.length;
  return h('section', { class: 'leaks since' }, h('h2', {}, 'What changed since last time'),
    r.twin ? h('p', { class: 'limit-line near' }, 'You added this same bill before. If you paid it twice, ask for one of them back.') : null,
    up.length ? h('p', {}, `The same things cost ${money(r.more)} more on this bill than last time.`) : null,
    r.changed.length || r.fresh.length ? h('ul', {},
      ...up.slice(0, 6).map((c) => row(c.name, `+${money(c.more)}`, `${money(c.was)} last time, ${money(c.now)} now.`, c.shop)),
      ...r.fresh.slice(0, 4).map((c) => row(c.name, `+${money(c.amount)}`, 'This charge wasn’t on your last bill from this shop.')),
      ...down.slice(0, 3).map((c) => row(c.name, `−${money(-c.more)}`, `${money(c.was)} last time, ${money(c.now)} now.`, c.shop))) : null,
    r.day && (r.changed.length || r.fresh.length) ? h('p', { class: 'fine' }, h('span', {}, 'Last bill from this shop:'), ' ', h('span', { 'data-raw': true }, day(r.day))) : null,
    extra ? h('p', { class: 'way' }, 'Ask the shop why, or check the price somewhere else before you buy it again.') : null,
    up.length ? h('button', { class: 'plate white small', type: 'button', onclick: onCompare }, 'Compare prices') : null);
}
