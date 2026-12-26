// The money test, "spot the overcharge", the badges and the pledge, all on one banknote. Everything is kept on this device.
import { $, h, env, api, toast, store, still, wait, remindMe, saveFile, nudge, locale, money, tidy } from './kit.js';
import { PEOPLE, TOPICS, FULL, ROUNDS, paper, score, remark, shuffle, today } from './quiz.js';
import { MEDALS, PLEDGES, earned, engraved, keepDay } from './medals.js';
import { W, H, drawNote, engrave, inks } from './banknote.js';
import { check } from './check.js';
import { limits } from './money.js';
import { myPlan } from './payday.js';
import { waitNotes } from './wait.js';
import { subscriptions } from './subs.js';
import { confetti } from './card.js';
import { engraving } from './rosette.js';
import { say, hush, unlock } from './voice.js';
import { VOICED } from './reader.js';
import { micButton } from './mic.js';
import { t } from './i18n.js';
import * as spike from './spike.js';

const read = (key, empty) => { try { const v = JSON.parse(store.get(key)); return v && typeof v === 'object' ? v : empty; } catch { return empty; } };
const ME = 'redpen.play.v1', VOW = 'redpen.pledge.v1';
const me = read(ME, {});
let vow = read(VOW, null);
const keep = () => store.set(ME, JSON.stringify(me));
const keepVow = () => store.set(VOW, JSON.stringify(vow));

const TICK = '<svg viewBox="0 0 40 34"><path pathLength="1" d="M4 19c4 2 7 6 10 11C19 18 27 9 37 4"/></svg>';
const CROSS = '<svg viewBox="0 0 40 34"><path pathLength="1" d="M8 5c8 7 15 15 23 24"/><path pathLength="1" class="then" d="M31 4C23 12 15 20 7 30"/></svg>';
const EAR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/></svg>';

// ---- The note ----
const dateOf = (at) => new Date(at).toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' });
const serial = () => { const d = today(new Date(me.born || vow?.at || Date.now())).slice(2).replaceAll('-', ''); return `RP ${d} ${String(vow?.days?.length || 0).padStart(3, '0')}`; };
const picture = async (src) => { if (!src) return null; const img = new Image(); img.src = src; try { await img.decode(); return img; } catch { return null; } };
/** Everything that is printed on this person's note right now. */
async function mine(over = {}) {
  const v = 'vow' in over ? over.vow : vow;
  return { answers: me.last?.points || [], value: me.last?.total, seals: shown, serial: serial(), sign: v?.sign ? await picture(v.sign) : null, name: v?.sign ? '' : v?.name, words: { promise: v ? (v.own ? v.text : await t(v.text)) : '', foot: v ? [v.sign && v.name, dateOf(v.at)].filter(Boolean).join(', ') : '' }, ...over };
}
const specimen = async () => ({ answers: Array(8).fill(2), value: FULL, seals: ['first', 'payday', 'practice', 'eye', 'safe'], serial: 'RP 000000 000', words: { promise: await t('I promise to pay for what I chose, and nothing else.'), foot: '' }, stamp: await t('Specimen') });

/** A note you can tilt. The foil catches the light as it moves. */
function makeNote(label) {
  const canvas = h('canvas', { role: 'img', 'aria-label': label }), el = h('div', { class: 'note' }, canvas, h('i', { class: 'foil', 'aria-hidden': 'true' }), h('i', { class: 'gloss', 'aria-hidden': 'true' }));
  const fit = () => { const w = Math.min(W, Math.max(700, Math.round(el.clientWidth * Math.min(devicePixelRatio || 1, 2)))); if (canvas.width !== w) { canvas.width = w; canvas.height = Math.round((w * H) / W); } };
  const lean = (x, y) => { el.style.setProperty('--x', x.toFixed(3)); el.style.setProperty('--y', y.toFixed(3)); };
  if (!still.matches && matchMedia('(hover: hover)').matches) {
    el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); lean((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5); });
    el.addEventListener('pointerleave', () => lean(0, 0));
  }
  let turn = 0;
  return {
    el, canvas, lean,
    async draw(n) { const my = ++turn; await inks(n.words?.promise); if (my !== turn || !el.isConnected) return; fit(); drawNote(canvas, n); el.classList.add('printed'); },
    async cut(n) { const my = ++turn; await inks(); if (my !== turn || !el.isConnected) return; fit(); still.matches ? drawNote(canvas, n) : await engrave(canvas, n, () => my === turn); },
  };
}
let homeNote = null, stageNote = null;
const drawHome = async () => {
  if (!homeNote) return;
  const own = Boolean(me.last || vow);
  $('homeNoteWords').textContent = own ? 'This is your note. It changes as you do.' : 'A specimen. Yours starts blank.';
  homeNote.canvas.setAttribute('aria-label', own ? `Your banknote${me.last ? `, worth ${me.last.total} of ${FULL}` : ''}` : 'A specimen banknote worth 16');
  await homeNote.draw(own ? await mine() : await specimen());
};

// ---- Badges ----
let hooks = {}, shown = [];
const done = () => {
  const bills = spike.all().filter((b) => !b.sample);
  return earned({ checked: bills.length, saved: bills.filter((b) => b.saved > 0).length, planned: Boolean(myPlan()), skipped: Object.keys(waitNotes().decided_not_to_buy_which_is_not_savings).length, limit: Object.keys(limits()).length > 0,
    cut: subscriptions().filter((s) => s.cut).length, won: Boolean(me.won), perfect: Boolean(me.perfect), best: me.best || 0, safe: Boolean(me.safe), pledged: Boolean(vow), kept: vow?.days?.length || 0 });
};
/** Draws the badges again and says so when there is a new one. */
function refresh() {
  const have = done(), fresh = have.filter((id) => !(me.seen || []).includes(id));
  if (have.join() !== shown.join() || !$('medals').children.length) { shown = have; drawMedals(); }
  if (!fresh.length) return;
  me.seen = [...(me.seen || []), ...fresh];
  keep();
  drawHome();
  const names = MEDALS.filter((m) => fresh.includes(m.id)).map((m) => m.name);
  toast(names.length === 1 ? `New badge: ${names[0]}` : `${names.length} new badges`);
}
const GO = { first: () => hooks.add(), back: () => hooks.go('activity'), payday: () => hooks.tool('payday'), wait: () => hooks.tool('wait'), limit: () => hooks.tool('limit'), subs: () => hooks.tool('subs'), practice: () => hooks.practice(), eye: () => openCatch(), test: () => openTest(), safe: () => openTest(), pledge: () => openPledge(), week: () => openPledge() };
function drawMedals() {
  $('medalCount').textContent = `${shown.length} of ${MEDALS.length} earned`;
  $('medals').replaceChildren(...MEDALS.map((m) => {
    const got = shown.includes(m.id);
    return h('li', {}, h('button', { type: 'button', class: got ? 'medal got' : 'medal', onclick: () => GO[m.id]() }, h('span', { class: 'disc', html: engraved(m) }), h('b', {}, m.name), h('small', {}, got ? 'Earned' : m.how)));
  }));
}

// ---- Reading out loud ----
let reading = false;
const canRead = () => env.live && VOICED.includes(env.lang);
async function tell(lines) {
  if (!reading || !canRead()) return;
  const text = (await Promise.all(lines.map((l) => t(l)))).map((l) => (/[.?!।]$/.test(l) ? l : `${l}.`)).join(' ');
  if (reading) say(text, env.lang, api('speak', { text, language: env.lang, role: 'pen' }).then((d) => d.audio, () => null));
}
function readButton(now) {
  const b = h('button', { class: 'read-it', type: 'button', 'aria-pressed': String(reading), html: EAR });
  b.append(h('span', {}, 'Read aloud'));
  b.onclick = () => {
    if (!reading && !canRead()) return toast('This is spoken in English and ten Indian languages.');
    reading = !reading;
    b.setAttribute('aria-pressed', String(reading));
    if (reading) { unlock(); tell(now()); } else hush();
  };
  return b;
}

// ---- The room where it happens ----
const body = () => $('gameBody');
/** note: 'note' keeps your banknote beside the words, anything else is shown there instead. */
function show(side, ...kids) {
  hush();
  $('toast').classList.remove('on');
  body().replaceChildren(...kids.filter(Boolean));
  if (side === 'note') { stageNote ??= makeNote('Your banknote'); if (!$('gameSide').contains(stageNote.el)) $('gameSide').replaceChildren(stageNote.el); } else $('gameSide').replaceChildren(...[side].flat().filter(Boolean));
  if (!$('game').open) $('game').showModal();
  $('game').scrollTop = 0;
  const head = $('game').querySelector('h2');
  if (head) { head.tabIndex = -1; head.focus({ preventScroll: true }); }
}
const button = (label, onclick, cls = 'plate') => h('button', { class: cls, type: 'button', onclick }, label);

// ---- The test ----
/** The list of lives to choose from. It is on the front page and in the room. */
function whoList(root) {
  const field = h('input', { type: 'text', maxlength: 60, autocomplete: 'off', placeholder: 'Nurse, farmer, driver…', 'aria-label': 'What do you do?' }), go = h('button', { class: 'plate white' }, 'Start');
  const own = async (what) => {
    if (!env.live) return toast('Writing questions for your work needs the live app. Pick one from the list.');
    go.disabled = true;
    go.textContent = 'Writing your questions…';
    try { begin(paper('job', (await api('quiz', { who: what })).questions)); } catch (err) { toast(err.message, true); }
    go.disabled = false;
    go.textContent = 'Start';
  };
  root.replaceChildren(h('div', { class: 'lives', role: 'group', 'aria-label': 'What do you do?' }, ...Object.entries(PEOPLE).map(([id, name]) => button(name, () => begin(paper(id)), 'life'))),
    h('form', { class: 'own-life', onsubmit: (e) => { e.preventDefault(); const v = field.value.trim(); v.length > 1 ? own(v) : nudge(field, 'Type what you do first.'); } }, field, go, micButton('Say it instead', (said) => { field.value = said.slice(0, 60); own(field.value); })));
}
export async function openTest() {
  const lives = h('div', { class: 'who-home' });
  whoList(lives);
  show('note', h('h2', {}, 'What do you do all day?'), h('p', { class: 'intro' }, 'You get eight situations from that life. Choose what you’d really do.'), lives,
    h('p', { class: 'small-print' }, 'For learning, not financial advice. Your answers stay on this device.'));
  stageNote.draw(await mine({ answers: [], value: undefined }));
}
function begin(list) {
  const answers = [];
  const next = async () => {
    const n = answers.length, item = list[n];
    if (!item) return result(answers);
    const why = h('div', { class: 'why', 'aria-live': 'polite' }), lines = () => (answers.length > n ? [item.why] : [item.ask, ...item.options.map((o) => o.says)]);
    const rows = item.options.map((o) => h('button', { type: 'button', class: 'choice', onclick: () => mark(o) }, h('span', {}, o.says), h('i', { 'aria-hidden': 'true' })));
    async function mark(o) {
      if (answers.length > n) return;
      answers.push({ t: item.t, points: o.points });
      rows.forEach((row, i) => {
        const { points } = item.options[i], chosen = item.options[i] === o;
        row.disabled = true;
        row.classList.toggle('best', points === 2);
        row.classList.toggle('chosen', chosen);
        if (points === 2 || chosen) row.lastChild.innerHTML = points === 2 ? TICK : points ? '½' : CROSS;
      });
      const on = button(answers.length === list.length ? 'See what it’s worth' : 'Next', next, 'plate white');
      why.replaceChildren(h('p', {}, h('b', {}, o.points === 2 ? 'Right. Finely engraved.' : o.points ? 'Close. The lines come out wider.' : 'Not this one. It leaves a gap.'), ' ', h('span', {}, item.why)), on);
      on.focus({ preventScroll: true });
      why.scrollIntoView({ block: 'nearest', behavior: still.matches ? 'auto' : 'smooth' });
      tell([item.why]);
      stageNote.cut(await mine({ answers: answers.map((a) => a.points), value: undefined }));
    }
    show('note', h('div', { class: 'where-at' }, h('span', {}, `Question ${n + 1} of ${list.length}`), h('span', {}, TOPICS[item.t]), readButton(lines)), h('h2', { class: 'ask' }, item.ask), h('div', { class: 'choices', role: 'group', 'aria-label': 'Choose one' }, ...rows), why);
    if (!n) stageNote.draw(await mine({ answers: [], value: undefined }));
    tell(lines());
  };
  next();
}
const HELP = {
  spend: ['Put the next thing you didn’t plan to buy on a one-day wait.', 'Open Wait a day', () => hooks.tool('wait')],
  save: ['Make a payday plan, so saving happens before spending.', 'Open Payday plan', () => hooks.tool('payday')],
  borrow: ['See which debt to clear first, and when it’s gone.', 'Open Payday plan', () => hooks.tool('payday')],
  safe: ['Promise never to share a code or a PIN, and sign it.', 'Sign that promise', () => openPledge(PLEDGES[3])],
};
async function result(answers) {
  const { by, total, weakest } = score(answers), help = weakest && HELP[weakest];
  me.best = Math.max(me.best || 0, total);
  me.born ??= Date.now();
  if (by.safe === 4) me.safe = true;
  me.last = { total, by, points: answers.map((a) => a.points), at: Date.now() };
  keep();
  show('note', h('h2', {}, `Your note is worth ${total}.`), h('p', { class: 'intro' }, remark(total)),
    h('dl', { class: 'topics' }, ...Object.entries(TOPICS).map(([id, name]) => h('div', {}, h('dt', {}, name), h('dd', { 'aria-label': `${by[id]} of 4` }, h('span', { class: 'gauge', style: `--n:${by[id]}` }), h('b', { 'data-raw': true }, `${by[id]}/4`))))),
    help ? h('div', { class: 'next-step' }, h('h3', {}, 'To raise its value'), h('p', {}, help[0]), button(help[1], () => { if (weakest !== 'safe') $('game').close(); help[2](); }, 'plate white')) : null,
    h('div', { class: 'row-buttons' }, button(vow ? 'See my promise' : 'Sign it with a promise', () => openPledge(), 'plate red'), button('Save my note', () => share('my-note.png'), 'plate white'), button('Take it again', () => openTest(), 'quiet')));
  refresh();
  await stageNote.draw(await mine());
  if (total >= 14) confetti(stageNote.el);
  drawHome();
  tell([`Your note is worth ${total}.`, remark(total), ...(help ? [help[0]] : [])]);
}

// ---- Spot the overcharge ----
/** The lines of a round, each with what is wrong with it. Two copies of one line share their problem, because nobody can say which one is the copy. */
export function linesOf(round) {
  const { bill } = round, { flags } = check(bill, (n) => money(n, bill.currency)), wrong = new Map(flags.filter((f) => f.amount > 0 && !f.fine).map((f) => [f.ref, f]));
  const lines = [...bill.items.map((i, n) => ({ ...i, ref: `item:${n}` })), ...bill.charges.map((c, n) => ({ ...c, ref: `charge:${n}` }))].map((l) => ({ ...l, flag: wrong.get(l.ref) || null }));
  for (const l of lines) if (l.flag?.kind === 'twice') for (const twin of lines) if (twin !== l && twin.name === l.name && twin.amount === l.amount) twin.flag ??= l.flag;
  return lines;
}
export function openCatch() {
  const rounds = shuffle(ROUNDS).slice(0, 3), sum = { caught: 0, all: 0, slips: 0, ms: 0 };
  const play = (n) => {
    const round = rounds[n];
    if (!round) return finish();
    const cur = round.bill.currency, lines = linesOf(round), traps = [...new Set(lines.map((l) => l.flag).filter(Boolean))], found = new Set(), from = performance.now();
    sum.all += traps.reduce((a, f) => a + f.amount, 0);
    let over = false;
    const tally = h('p', { class: 'tally', 'aria-live': 'polite' }, h('span', {}, 'Struck off'), h('b', { 'data-raw': true }, tidy(0, cur)));
    const foot = h('div', { class: 'after' }, button('That’s all of them', () => end(), 'plate white'));
    const rows = lines.map((l) => {
      const row = h('button', { type: 'button', class: 'catch-line' }, h('span', { class: 'what' }, h('span', { 'data-raw': true }, l.name), l.qty > 1 ? h('small', { 'data-raw': true }, `${l.qty} × ${money(l.rate, cur)}`) : null, l.mrp ? h('small', {}, `Price on the pack ${money(l.mrp, cur)}`) : null, l.percent ? h('small', { 'data-raw': true }, `${l.percent}%`) : null), h('span', { class: 'amount', 'data-raw': true }, money(l.amount, cur)));
      row.onclick = () => {
        if (over || row.classList.contains('got')) return;
        if (l.flag && found.has(l.flag)) return toast('You already caught that pair.');
        if (!l.flag) {
          sum.slips++;
          if (!row.classList.contains('ok')) row.firstChild.append(h('small', { class: 'its-fine' }, l.ref.startsWith('item') ? 'This one is fine. You ordered it.' : 'This one is fine. It’s a normal charge.'));
          row.classList.add('ok');
          return void row.animate([{ transform: 'none' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(5px)' }, { transform: 'none' }], { duration: still.matches ? 0 : 240 });
        }
        found.add(l.flag);
        row.classList.add('got');
        row.setAttribute('aria-pressed', 'true');
        sum.caught += l.flag.amount;
        tally.lastChild.textContent = tidy([...found].reduce((a, f) => a + f.amount, 0), cur);
        if (found.size === traps.length) end();
      };
      return row;
    });
    const bill = h('div', { class: 'catch-bill' }, h('header', { 'data-raw': true }, round.bill.shop), ...rows);
    const end = async () => {
      if (over) return;
      over = true;
      sum.ms += performance.now() - from;
      const missed = traps.filter((f) => !found.has(f));
      rows.forEach((row) => { row.disabled = true; });
      await wait(missed.length ? 0 : 480);
      if (missed.length) { bill.classList.add('lit'); lines.forEach((l, i) => rows[i].classList.toggle('missed', missed.includes(l.flag))); }
      const why = h('div', { class: 'whys' }, h('h3', {}, !missed.length ? 'You caught them all.' : missed.length === traps.length ? 'They all slipped past you.' : 'Under the light, there was more.'),
        h('ul', {}, ...traps.map((f) => h('li', { class: missed.includes(f) ? 'missed' : null }, h('b', {}, f.title), ' ', h('span', {}, f.why)))));
      const on = button(n + 1 < rounds.length ? 'Next bill' : 'See how I did', () => play(n + 1), 'plate white');
      foot.replaceChildren(why, on);
      on.focus({ preventScroll: true });
      foot.scrollIntoView({ block: 'nearest', behavior: still.matches ? 'auto' : 'smooth' });
    };
    const clock = h('span', { class: 'clock', 'data-raw': true }, '0:00'), at = h('div', { class: 'where-at' }, h('span', {}, `Bill ${n + 1} of ${rounds.length}`), clock);
    const tick = setInterval(() => { if (over || !clock.isConnected || !$('game').open) return clearInterval(tick); const s = Math.floor((performance.now() - from) / 1000); clock.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }, 250);
    const order = h('div', { class: 'order' }, at, h('h2', { class: 'ask' }, round.wanted), h('p', { class: 'intro' }, 'That’s what you ordered. Strike off every line you didn’t choose, or that costs more than it should.'));
    show([order, bill], tally, foot);
  };
  const finish = () => {
    const perfect = sum.slips === 0 && Math.abs(sum.caught - sum.all) < 0.01, seconds = Math.max(1, Math.round(sum.ms / 1000));
    if (perfect) me.perfect = true;
    keep();
    const big = h('div', { class: 'big-sum', 'data-raw': true }, tidy(sum.caught, 'INR'));
    show(big, h('h2', {}, perfect ? 'Nothing got past you.' : 'The rest would have been paid.'), h('p', { class: 'intro' }, `You struck off ${tidy(sum.caught, 'INR')} of ${tidy(sum.all, 'INR')} on three bills, in ${seconds} seconds.`),
      h('p', { class: 'small-print' }, 'These bills are made up. The tricks on them are real.'),
      h('div', { class: 'row-buttons' }, button('Check a real bill', () => { $('game').close(); hooks.add(); }, 'plate red'), button('Play again', () => openCatch(), 'plate white')));
    if (perfect) confetti(big);
    refresh();
  };
  play(0);
}

// ---- The pledge: the promise on the note, signed by you ----
const STROKES = ['M7 4c1 9-1 18 0 26', 'M16 5c-1 8 1 17 0 25', 'M25 4c1 9 0 18-1 26', 'M34 5c0 8-1 17 1 25', 'M2 26C14 20 28 12 42 7'];
const marks = (n) => h('span', { class: 'five', role: 'img', 'aria-label': n === 1 ? 'Kept for 1 day' : `Kept for ${n} days` }, ...Array.from({ length: Math.ceil(n / 5) }, (_, i) => { const k = Math.min(5, n - i * 5); return h('i', { html: `<svg viewBox="0 0 ${k > 4 ? 44 : k * 9 + 4} 34">${STROKES.slice(0, k).map((d) => `<path d="${d}"/>`).join('')}</svg>` }); }));
function keptBox(redraw) {
  const kept = vow.days?.includes(today());
  return h('div', { class: 'kept' }, vow.days?.length ? marks(vow.days.length) : null, kept ? h('p', {}, 'Kept today. See you tomorrow.')
    : button('I kept it today', () => { vow.days = keepDay(vow.days, today()); keepVow(); redraw(); refresh(); drawHome(); }, 'plate white'));
}
function signature(from, done_) {
  const c = h('canvas', { width: 640, height: 200, role: 'img', 'aria-label': 'Sign here with your finger or mouse' }), g = c.getContext('2d');
  let drawing = null, inked = false;
  const at = (e) => { const r = c.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * c.width, ((e.clientY - r.top) / r.height) * c.height]; };
  g.strokeStyle = '#c4122f'; g.lineCap = g.lineJoin = 'round';
  c.onpointerdown = (e) => { e.preventDefault(); c.setPointerCapture(e.pointerId); drawing = at(e); g.lineWidth = 5; g.beginPath(); g.moveTo(...drawing); g.lineTo(drawing[0] + 0.1, drawing[1]); g.stroke(); inked = true; from(); };
  c.onpointermove = (e) => { if (!drawing) return; for (const p of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const [x, y] = at(p), speed = Math.hypot(x - drawing[0], y - drawing[1]); g.lineWidth = g.lineWidth * 0.7 + Math.max(2.6, 6.5 - speed / 9) * 0.3; g.beginPath(); g.moveTo(...drawing); g.lineTo(x, y); g.stroke(); drawing = [x, y]; } };
  c.onpointerup = c.onpointercancel = () => { if (drawing) done_(); drawing = null; };
  return { el: c, get: () => (inked ? c.toDataURL('image/png') : ''), clear: () => { g.clearRect(0, 0, c.width, c.height); inked = false; } };
}
export async function openPledge(chosen = '') {
  if (vow && !chosen) return drawVow();
  const now = { text: chosen || PLEDGES[0], own: false, name: '', sign: '', at: Date.now(), days: [] };
  let timer = 0;
  // What you choose and sign is printed on the note while you do it.
  const print = (ms = 60) => { clearTimeout(timer); timer = setTimeout(async () => stageNote.draw(await mine({ vow: now })), ms); };
  const own = h('input', { type: 'text', maxlength: 120, autocomplete: 'off', placeholder: 'I promise to…', 'aria-label': 'Your own promise', oninput: () => pick(own.value.trim() || PLEDGES[0], 250) });
  const name = h('input', { type: 'text', maxlength: 40, autocomplete: 'given-name', placeholder: 'Your name', 'aria-label': 'Your name', oninput: () => { now.name = name.value.trim(); print(250); } });
  const choices = PLEDGES.map((p) => h('button', { type: 'button', 'aria-pressed': 'false', onclick: () => { own.value = ''; pick(p); } }, p));
  const hint = h('span', { class: 'sign-hint' }, 'Sign with your finger or mouse'), pad = signature(() => { hint.hidden = true; }, () => { now.sign = pad.get(); print(); });
  function pick(p, ms) { now.text = p; now.own = !PLEDGES.includes(p); choices.forEach((b, i) => b.setAttribute('aria-pressed', String(PLEDGES[i] === p))); print(ms); }
  const sign = () => {
    if (!now.sign && !now.name) return nudge(name, 'Sign it, or type your name.');
    vow = { ...now, at: Date.now() };
    me.born ??= Date.now();
    keep(); keepVow();
    drawVow();
    confetti(stageNote.el);
    refresh();
  };
  show('note', h('h2', {}, 'Every banknote carries a promise.'), h('p', { class: 'intro' }, 'Yours does too. Choose one habit, sign it, and mark the days you keep it.'),
    h('div', { class: 'promises', role: 'group', 'aria-label': 'Choose a promise' }, ...choices), own,
    h('div', { class: 'sign-here' }, pad.el, hint, button('Clear', () => { pad.clear(); now.sign = ''; hint.hidden = false; print(); }, 'quiet')), name, button('I promise', sign, 'plate red big'));
  pick(now.text);
}
async function drawVow() {
  const again = () => { drawVow(); drawVowHome(); };
  show('note', h('h2', {}, 'It’s on your note.'), h('p', { class: 'intro' }, 'The last digits of the serial number count the days you keep it.'), h('blockquote', {}, h('p', { 'data-raw': vow.own }, vow.text)), keptBox(again),
    h('div', { class: 'row-buttons' }, me.last ? null : button('Find out what it’s worth', () => openTest(), 'plate red'), button('Save my note', () => share('my-note.png'), 'plate white'),
      button('Remind me every evening', async () => { const at = new Date(); at.setHours(20, 0, 0, 0); if (at < Date.now()) at.setDate(at.getDate() + 1); remindMe('promise.ics', { id: 'promise', at: at.getTime(), title: `${await t('Did you keep it today?')} ${vow.own ? vow.text : await t(vow.text)}`, rule: 'FREQ=DAILY' }); }, 'plate white'),
      button('Make a new one', () => openPledge(PLEDGES[(PLEDGES.indexOf(vow.text) + 1) % PLEDGES.length]), 'quiet')));
  drawVowHome();
  await stageNote.draw(await mine());
  drawHome();
}
function drawVowHome() {
  $('pledge').replaceChildren(...(vow
    ? [h('h3', {}, 'Your promise'), h('p', { 'data-raw': vow.own }, vow.text), keptBox(drawVowHome), button('Open it', () => openPledge(), 'quiet')]
    : [h('h3', {}, 'Every banknote carries a promise'), h('p', {}, 'Put your money pledge on yours: one habit, signed with your finger. The serial number counts the days you keep it.'), button('Sign my promise', () => openPledge(), 'plate white')]));
}

// ---- The note as a picture to send ----
async function share(name) {
  const c = h('canvas', { width: 1600, height: 1200 }), g = c.getContext('2d'), note = h('canvas', { width: W, height: H }), n = await mine();
  await inks(n.words.promise);
  drawNote(note, n);
  g.fillStyle = '#072a22'; g.fillRect(0, 0, 1600, 1200);
  for (const layer of engraving(2000)) g.drawImage(layer, -200, -400);
  g.save(); g.translate(800, 520); g.rotate(-0.035); g.shadowColor = 'rgba(0,12,9,.75)'; g.shadowBlur = 90; g.shadowOffsetY = 44; g.drawImage(note, -720, -720 * (H / W), 1440, 1440 * (H / W)); g.restore();
  g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = '520 62px Anek, Mukta, "Noto Sans", sans-serif'; g.fillText(await t('What is yours worth?'), 800, 1040, 1440);
  g.fillStyle = '#c3dacf'; g.font = '36px Mukta, sans-serif'; g.fillText(location.host, 800, 1104);
  const file = new File([await new Promise((ok) => c.toBlob(ok, 'image/png'))], name, { type: 'image/png' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) try { return await navigator.share({ files: [file] }); } catch (err) { if (err.name === 'AbortError') return; }
  saveFile(name, file);
  toast('Saved as a picture.');
}

// ---- The section on the front page ----
export function setupPlay(on) {
  hooks = on;
  const { bill } = ROUNDS[0], slip = () => h('div', { class: 'slip-of' }, h('header', { 'data-raw': true }, bill.shop), ...linesOf(ROUNDS[0]).map((l) => h('span', { class: l.flag ? 'odd' : null, 'data-raw': true }, h('i', {}, l.name), h('i', {}, money(l.amount, bill.currency).replace(/^\D+/, '')))));
  $('catchPic').replaceChildren(slip(), slip());
  $('openCatch').onclick = () => openCatch();
  whoList($('whoHome'));
  drawVowHome();
  shown = done();
  $('game').addEventListener('close', () => { hush(); drawVowHome(); });
  document.addEventListener('close', () => setTimeout(refresh), true); // every tool is a dialog, so a badge can come from any of them
  document.addEventListener('redpen:won', () => { me.won = true; keep(); });
  const eye = new IntersectionObserver((seen) => {
    if (!seen.some((e) => e.isIntersecting)) return;
    refresh();
    if (!homeNote) { homeNote = makeNote('A banknote'); $('homeNote').replaceChildren(homeNote.el); drawHome(); }
  }, { root: $('shutter'), rootMargin: '700px' });
  eye.observe($('play'));
  // On a phone the foil catches the light while you scroll.
  if (!still.matches) $('shutter').addEventListener('scroll', () => { if (!homeNote || matchMedia('(hover: hover)').matches) return; const r = homeNote.el.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) homeNote.lean((r.top + r.height / 2) / innerHeight - 0.5, 0); }, { passive: true });
}
/** The note is a drawing, so a new language means printing it again. */
export const reprint = () => { drawHome(); };
