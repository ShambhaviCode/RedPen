// Activity: what happened with every bill, and five kinds of money that are never added together.
import { $, h, env, money, locale } from './kit.js';
import { MONEY, ledger, records } from './ledger.js';
import { leakBox } from './save.js';
import { calendar, exportBills } from './extras.js';
import { currencyOf } from './world.js';
import * as spike from './spike.js';

export const real = () => spike.all().filter((b) => !env.live || !b.sample);
const ORDER = ['recovered', 'verified', 'estimated', 'asked', 'potential'];
const day = (t) => new Date(t).toLocaleDateString(locale(), { day: 'numeric', month: 'short', year: 'numeric' });

/** The five figures. A single total would mix money that came back with money that might. */
export function ledgerBox() {
  const all = ledger(real()), own = currencyOf(env.country), codes = Object.keys(all).sort((a, b) => (b === own) - (a === own));
  if (!codes.length) return h('section', { class: 'ledger' }, h('h2', {}, 'What came of it'), h('p', {}, 'Nothing yet. When you check a bill, what it might save, what you avoided and what was refunded each get their own line here.'));
  const list = records(real()).sort((a, b) => b.at - a.at);
  return h('section', { class: 'ledger' }, h('h2', {}, 'What came of it'),
    ...codes.map((c) => h('dl', { class: 'book' }, ...ORDER.filter((k) => all[c][k] > 0).map((k) => h('div', { class: `is-${k}` }, h('dt', {}, h('b', {}, MONEY[k].name), h('small', {}, MONEY[k].means)), h('dd', { 'data-raw': true }, money(all[c][k], c)))))),
    h('details', { class: 'bank' }, h('summary', {}, 'Where each amount comes from'), h('ul', { class: 'records' }, ...list.map((r) => h('li', {}, h('b', { 'data-raw': true }, `${r.shop}, ${money(r.amount, r.currency)}`), h('span', {}, r.status), h('small', {}, h('span', { 'data-raw': true }, `${day(r.at)}. `), h('span', {}, `${r.category}. ${r.evidence}.`)))))));
}

const state = (b) => (b.saved > 0 ? (b.how === 'kept' ? (b.verified ? 'Confirmed as avoided' : 'Marked as avoided') : 'Refunded') : b.better > 0 ? 'Went with the cheaper app' : b.asked ? 'Asked for a refund' : b.closed ? 'Reviewed and left as it is' : b.found > 0 ? 'Has something to question' : 'Checked, nothing to question');

/** act: { open(bill), arrived(bill), remove(bill), add() } */
export function drawActivity(act, fresh) {
  const list = spike.all();
  $('activityBody').replaceChildren(...[
    spike.storageFull() ? h('p', { class: 'limit-line over' }, 'This browser is out of space, so the last change wasn’t kept. Download your data in Settings, then remove a few old bills.') : null,
    ledgerBox(),
    h('section', {}, h('h2', {}, 'Bills you checked'), list.length ? null : h('p', {}, 'Every bill you check is listed here, in this browser only.'),
      list.length ? h('ul', { class: 'history' }, ...list.map((b) => h('li', { class: b.id === fresh ? 'new' : null, id: b.id === fresh ? 'fresh' : null },
        h('div', {}, h('b', { 'data-raw': true }, b.bill.shop), h('span', { class: 'cost', 'data-raw': true }, money(b.bill.total ?? 0, b.bill.currency))),
        h('p', {}, h('span', { 'data-raw': true }, `${day(b.at)}. `), h('span', {}, `${state(b)}.`), b.sample ? h('span', {}, ' Made-up bill.') : null, b.messaged ? h('span', {}, ' You prepared a message.') : null, b.found > 0 && !b.saved && !b.asked && !b.closed ? h('span', {}, ` ${money(b.found, b.bill.currency)} to ask about.`) : null),
        h('div', { class: 'sub-tools' }, h('button', { class: 'plate small', type: 'button', 'aria-label': `Open ${b.bill.shop}`, onclick: () => act.open(b) }, 'Open'),
          b.asked && !b.saved ? h('button', { class: 'plate small', type: 'button', onclick: () => act.arrived(b) }, 'It arrived') : null, b.asked && !b.saved ? h('button', { class: 'quiet', type: 'button', onclick: () => calendar(b) }, 'Remind me') : null,
          h('button', { class: 'quiet', type: 'button', 'aria-label': `Remove ${b.bill.shop}`, onclick: () => act.remove(b) }, 'Remove'))))) : h('button', { class: 'plate', type: 'button', onclick: act.add }, 'Check a bill')),
    leakBox(),
    list.length ? h('button', { class: 'quiet', type: 'button', onclick: exportBills }, 'Download as a spreadsheet') : null,
  ].filter(Boolean));
  if (fresh) document.getElementById('fresh')?.scrollIntoView({ block: 'center' });
}
