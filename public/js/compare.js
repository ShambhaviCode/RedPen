// Comparing purchases: the same order on two apps, or two packs of the same thing.
import { $, h, env } from './kit.js';
import { figure, cleanFigure } from './figure.js';
import { currencyOf } from './world.js';
import { digits, readNumber } from './currency.js';

/** Two prices and two sizes in, the cheaper one out, while you type. */
export function packsForm() {
  const out = h('div', { class: 'worked', 'aria-live': 'polite' }), cur = currencyOf(env.country), f = {};
  const run = () => {
    const n = (k) => readNumber(f[k].value, digits(cur)), r = figure(cleanFigure({ kind: 'compare', price_a: n('price_a'), size_a: n('size_a'), price_b: n('price_b'), size_b: n('size_b'), unit: f.unit.value }), cur);
    out.replaceChildren(...(r?.say ? [h('p', { class: 'verdict-line' }, r.say[0]), h('p', {}, r.say[1] || '')] : [h('p', { class: 'fine' }, 'Fill in all four numbers.')]));
  };
  const input = (k, label) => (f[k] = h('input', { inputmode: 'decimal', autocomplete: 'off', 'aria-label': label, placeholder: label, oninput: run }));
  f.unit = h('select', { 'aria-label': 'Unit', onchange: run }, ...['g', 'kg', 'ml', 'l', 'pieces'].map((u) => h('option', { value: u }, u)));
  const el = h('form', { class: 'packs', onsubmit: (e) => e.preventDefault() }, h('b', {}, 'First'), input('price_a', 'Price'), input('size_a', 'Size'), h('b', {}, 'Second'), input('price_b', 'Price'), input('size_b', 'Size'), h('label', {}, 'Both sizes are in', f.unit));
  run();
  return h('div', {}, el, out);
}

/** on: { carts(), example() } */
export function openCompare(on) {
  const close = (then) => () => { $('compare').close(); then(); };
  $('compareBody').replaceChildren(h('h2', {}, 'Compare purchases'),
    h('section', {}, h('h3', {}, 'The same order on two apps'), h('p', {}, 'Add one cart, then the other. Every fee is counted, so you see what you’d really pay.'), h('div', { class: 'row-buttons' }, h('button', { class: 'plate', type: 'button', onclick: close(on.carts) }, 'Add the first cart'), h('button', { class: 'plate white', type: 'button', onclick: close(on.example) }, 'See a made-up example'))),
    h('section', {}, h('h3', {}, 'Two packs of the same thing'), h('p', {}, 'Which one costs less for what you get?'), packsForm()));
  $('compare').showModal();
}
