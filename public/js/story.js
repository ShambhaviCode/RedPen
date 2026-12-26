// The part of the front page that says what Red Pen is for: the problem on one bill, then the three steps that solve it.
import { $, h, env, still, toast } from './kit.js';
import { BEATS } from './tale.js';
import { SAMPLES } from './samples.js';
import { money } from './currency.js';
import { engraving } from './rosette.js';
import { paper } from './papers.js';
import { say, hush, unlock } from './voice.js';
import { VOICED } from './reader.js';

const CAMERA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l1.800-2.500h6.400L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.400"/></svg>';

/** The bill under a UV light. In the room's own light it looks fine. The lamp goes over it once by itself, or wherever you move it, and what it finds stays lit. */
function lamp(bill, rows, total) {
  const line = ({ name, sub, amount, tag }) => [false, true].map((uv) => h('div', { class: `u-line${tag ? ' odd' : ''}` }, h('b', { 'data-raw': true }, name), h('span', { 'data-raw': true }, amount), h('small', { 'data-raw': !tag || !uv }, uv && tag ? tag : sub)));
  const drawn = rows.map(line), heads = () => h('header', {}, h('b', { 'data-raw': true }, bill.shop), h('span', {}, 'Delhi to Goa, 4 people'));
  const threads = h('canvas', { width: 900, height: 1100 }), day = h('div', { class: 'u-paper' }, heads(), ...drawn.map(([d]) => d)), night = h('div', { class: 'u-paper uv' }, threads, heads(), ...drawn.map(([, n]) => n));
  const sum = h('p', { class: 'u-sum' }, h('b', { 'data-raw': true }, '₹0'), h('span', {}, 'was hiding on this bill')), el = h('div', { class: 'uv-room' }, h('div', { class: 'u-stack' }, day, night, h('i', { class: 'halo' })), sum);
  // What a banknote shows under this light: loose fibres and a pattern nobody sees by day.
  const g = threads.getContext('2d');
  const [ring] = engraving(900);
  g.globalAlpha = 0.5; g.drawImage(ring, 0, 100); g.globalAlpha = 1; g.lineWidth = 3; g.lineCap = 'round';
  for (let i = 0; i < 70; i++) { const x = (i * 379) % 900, y = (i * 613) % 1100, a = i * 2.4; g.strokeStyle = ['#59ffc4', '#ff6f9a', '#ffe45c'][i % 3]; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * 16, y + Math.sin(a) * 16, x + Math.cos(a + 0.7) * 30, y + Math.sin(a + 0.7) * 30); g.stroke(); }

  const stack = el.firstChild, odd = drawn.map(([d], i) => [d, rows[i]]).filter(([, r]) => r.tag);
  let x = 0.5, y = -0.2, held = 0, raf = 0, from = 0, seen = false, count = 0, shown = 0;
  const put = (nx, ny) => {
    x = nx; y = ny;
    stack.style.setProperty('--lx', `${(x * 100).toFixed(1)}%`); stack.style.setProperty('--ly', `${(y * 100).toFixed(1)}%`);
    const at = y * stack.offsetHeight;
    for (const [d, r] of odd) if (!d.classList.contains('found') && Math.abs(d.offsetTop + d.offsetHeight / 2 - at) < 34 && y > 0) { d.classList.add('found'); d.lastChild.removeAttribute('data-raw'); d.lastChild.textContent = r.tag; count += r.value; roll(); if (odd.every(([o]) => o.classList.contains('found'))) setTimeout(() => el.classList.add('all'), 1500); }
  };
  function roll() { const to = count, a = shown, start = performance.now(), step = (now) => { const t = still.matches ? 1 : Math.min(1, (now - start) / 600); shown = a + (to - a) * (1 - (1 - t) ** 3); sum.firstChild.textContent = total(Math.round(shown)); if (t < 1 && to === count) requestAnimationFrame(step); }; requestAnimationFrame(step); }
  const lit = (on) => el.classList.toggle('on', on);
  function sweep(now) {
    if (!seen || el.classList.contains('all')) { raf = 0; return; }
    if (now - held > 1400) { from ||= now - Math.max(0, y) * 5200; const t = (now - from) / 5200; if (t < 1.12) put(0.5 + 0.36 * Math.sin(t * 11), t); else from = now; } else from = 0;
    raf = requestAnimationFrame(sweep);
  }
  const move = (e) => { const r = stack.getBoundingClientRect(); held = performance.now(); lit(true); put((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); };
  stack.addEventListener('pointermove', move); stack.addEventListener('pointerdown', move);
  stack.addEventListener('pointerleave', () => { if (el.classList.contains('all')) lit(false); });
  if (still.matches) { odd.forEach(([d, r]) => { d.classList.add('found'); d.lastChild.removeAttribute('data-raw'); d.lastChild.textContent = r.tag; count += r.value; }); sum.firstChild.textContent = total(count); el.classList.add('all'); }
  else new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !raf && !el.classList.contains('all')) { lit(true); raf = requestAnimationFrame(sweep); } }, { root: $('shutter'), threshold: 0.45 }).observe(stack);
  return el;
}

export function story(root, { open, add }) {
  const { bill } = SAMPLES.flight, cash = (v) => money(v, bill.currency), bare = (v) => cash(v).replace(/^\D+/, '');
  const [fare, , seats, , meals] = bill.items, [fee, cover] = bill.charges, each = (i) => `${i.qty} × ${bare(i.rate)}`;
  const [problem, ...steps] = BEATS;
  const rows = [
    { name: fare.name.split(',')[0], sub: each(fare), amount: bare(fare.amount) }, { name: seats.name, sub: each(seats), amount: bare(seats.amount) },
    { name: seats.name, sub: each(seats), amount: bare(seats.amount), value: seats.amount, tag: 'Charged twice' }, { name: meals.name, sub: each(meals), amount: bare(meals.amount) },
    { name: fee.name, sub: 'Online booking', amount: bare(fee.amount), value: fee.amount, tag: 'Added on the last screen' }, { name: cover.name, sub: '4 people', amount: bare(cover.amount), value: cover.amount, tag: 'You never picked it' },
  ];
  const pictures = [
    h('div', { class: 's-phone' }, h('div', { class: 's-view' }, paper('dinner'), h('i', { class: 's-frame' })), h('span', { class: 's-shutter', html: CAMERA })),
    h('div', { class: 's-uv' }, h('p', { 'data-raw': true }, h('span', {}, seats.name), h('span', {}, bare(seats.amount))), h('p', { class: 'glow', 'data-raw': true }, h('span', {}, seats.name), h('span', {}, bare(seats.amount))), h('small', {}, 'Four people are flying. You paid for eight seats.')),
    h('div', { class: 's-chat' }, h('p', { class: 'me' }, 'The seats are on my bill twice. Please refund one set.'), h('p', {}, 'You’re right. The refund is on its way.'), h('div', { class: 's-back' }, h('span', {}, 'Money received'), h('b', { 'data-raw': true }, cash(seats.amount)))),
  ];
  const aloud = h('button', { class: 'tale-play', type: 'button', onclick: () => (telling ? enough() : tellIt()) }, 'Hear this');
  const parts = [
    h('div', { class: 's-problem' },
      h('div', {}, h('h2', { id: 'storyTitle' }, problem[0]), h('p', {}, problem[1]), h('p', { class: 'try' }, 'Banknotes are checked under a UV light. Move it over this bill.'), aloud),
      h('div', { 'aria-hidden': 'true' }, lamp(bill, rows, (v) => cash(v).replace(/[.]00$/, '')))),
    ...steps.map(([title, words], i) => h('li', {}, h('div', { class: 's-pic', 'aria-hidden': 'true' }, pictures[i]), h('h3', {}, title), h('p', {}, words))),
  ];
  root.replaceChildren(parts[0], h('div', { class: 's-help' }, h('h2', {}, 'Red Pen is that light.'), h('ol', {}, ...parts.slice(1)),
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
