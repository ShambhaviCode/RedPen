// The part of the front page that says what Red Pen is for: the problem on one bill, then the three steps that solve it.
import { $, h, env, still, toast } from './kit.js';
import { BEATS } from './tale.js';
import { SAMPLES } from './samples.js';
import { money } from './currency.js';
import { say, hush, unlock } from './voice.js';
import { VOICED } from './reader.js';

const CAMERA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l1.800-2.500h6.400L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.400"/></svg>';

export function story(root, { open, add }) {
  const { bill } = SAMPLES.flight, bare = (v) => money(v, bill.currency).replace(/^\D+/, '');
  const line = (name, amount, tag) => h('div', { class: `s-line${tag ? ' odd' : ''}` }, h('span', { 'data-raw': true }, name), h('span', { 'data-raw': true }, bare(amount)), tag && h('em', {}, tag));
  const [fare, , seats, , meals] = bill.items, [fee, cover] = bill.charges;
  const paper = (...kids) => h('div', { class: 's-paper' }, h('header', {}, h('b', { 'data-raw': true }, bill.shop), h('span', {}, 'Delhi to Goa, 4 people')), ...kids);
  const [problem, ...steps] = BEATS;

  const pictures = [
    h('div', { class: 's-phone' }, h('div', { class: 's-view' }, h('div', { class: 's-mini' }, ...[82, 64, 74, 50, 68].map((w) => h('i', { style: `width:${w}%` })))), h('span', { class: 's-shutter', html: CAMERA })),
    h('div', { class: 's-note' }, line('Seats together', seats.amount), line('Seats together', seats.amount, 'Charged twice'), h('p', {}, 'Four people are flying. You paid for eight seats.')),
    h('div', { class: 's-chat' }, h('p', { class: 'me' }, 'Hi, the seats are on my bill twice. Please refund one set.'), h('p', {}, 'Sorry about that. We’ve refunded it.')),
  ];
  const aloud = h('button', { class: 'tale-play', type: 'button', onclick: () => (telling ? enough() : tellIt()) }, 'Hear this');
  const parts = [
    h('div', { class: 's-problem' },
      h('div', {}, h('h2', { id: 'storyTitle' }, problem[0]), h('p', {}, problem[1]), aloud),
      h('div', { 'aria-hidden': 'true' }, paper(line(fare.name.split(',')[0], fare.amount), line(seats.name, seats.amount), line(seats.name, seats.amount, 'Charged twice'), line(meals.name, meals.amount), line(fee.name, fee.amount, 'Added at the end'), line(cover.name, cover.amount, 'You never picked it')))),
    ...steps.map(([title, words], i) => h('li', {}, h('div', { class: 's-pic', 'aria-hidden': 'true' }, pictures[i]), h('h3', {}, title), h('p', {}, words))),
  ];
  root.replaceChildren(parts[0], h('div', { class: 's-help' }, h('h2', {}, 'Red Pen finds them for you.'), h('ol', {}, ...parts.slice(1)),
    h('div', { class: 'row-buttons' }, h('button', { class: 'plate add-one', type: 'button', onclick: add }, 'Check my bill'), h('button', { class: 'plate white', type: 'button', onclick: () => open('flight') }, 'Try it on this booking'))));

  // ---- Read aloud, one part after another ----
  let telling = 0;
  const clips = new Map();
  /** Every part is the same for everyone, so the network keeps a copy per language and it starts at once. */
  function clip(i) {
    const key = `lang=${env.lang}&beat=${i}`;
    if (i >= BEATS.length || clips.has(key)) return clips.get(key);
    clips.set(key, fetch(`api/hello?${key}`).then((r) => (r.ok ? r.json() : null)).then((d) => d?.audio || null, () => null).then((mp3) => { if (!mp3) clips.delete(key); return mp3; }));
    return clips.get(key);
  }
  const canTell = () => env.live && VOICED.includes(env.lang);
  for (const reach of ['pointerenter', 'focus']) aloud.addEventListener(reach, () => { if (canTell()) clip(0); });
  function enough() {
    telling = 0;
    hush();
    parts.forEach((p) => p.classList.remove('now'));
    aloud.textContent = 'Hear this';
    aloud.setAttribute('aria-pressed', 'false');
  }
  async function tellIt() {
    if (!canTell()) return toast('This is spoken in English and ten Indian languages.');
    unlock();
    document.dispatchEvent(new Event('redpen:listen')); // the guide stops first
    const mine = (telling = Date.now()), code = env.lang, on = () => telling === mine && document.body.dataset.view === 'home' && !document.querySelector('dialog[open]');
    aloud.textContent = 'Stop';
    aloud.setAttribute('aria-pressed', 'true');
    let next = clip(0);
    for (let i = 0; i < BEATS.length; i++) {
      const mp3 = await next;
      if (!on()) break;
      if (!mp3) { toast('The voice didn’t come through. Try again.', true); break; }
      next = clip(i + 1);
      parts.forEach((p, k) => p.classList.toggle('now', k === i));
      parts[i].scrollIntoView({ block: i ? 'center' : 'nearest', behavior: still.matches ? 'auto' : 'smooth' });
      await say('', code, mp3);
      if (!on()) break;
    }
    if (telling === mine) enough();
  }
}
