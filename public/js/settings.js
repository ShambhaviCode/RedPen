// Settings: language, voice, and what happens to your data, in plain words.
import { $, h, env, store, toast, saveFile } from './kit.js';
import { countryName, ownName, currencyOf } from './world.js';
import { currencyName } from './currency.js';

const mine = () => { try { return Object.keys(localStorage).filter((k) => k.startsWith('redpen.')); } catch { return []; } };
const NAMES = { spike: 'Bills you checked', payday: 'Payday plan', subs: 'Subscriptions', wait: 'Things on a one-day wait', limits: 'Monthly limits', goal: 'Savings goal', play: 'Your banknote', pledge: 'Your promise' };
const kept = () => { const has = new Set(mine().filter((k) => { const v = store.get(k); return v && !['[]', '{}', 'null'].includes(v); }).map((k) => k.split('.')[1])); return Object.entries(NAMES).filter(([k]) => has.has(k)).map(([, n]) => n); };
const download = () => { saveFile('red-pen-data.json', new Blob([JSON.stringify(Object.fromEntries(mine().filter((k) => !/redpen\.ui/.test(k)).map((k) => [k, store.get(k)])), null, 2)], { type: 'application/json' })); toast('Downloaded.'); };

function wipe(box, redraw) {
  const no = h('button', { class: 'plate white', type: 'button', onclick: redraw }, 'Keep it');
  box.replaceChildren(h('p', {}, h('b', {}, 'This removes every bill, plan, limit and promise from this browser. It can’t be undone.')), h('div', { class: 'row-buttons' }, h('button', { class: 'plate red', type: 'button', onclick: () => { for (const k of mine()) try { localStorage.removeItem(k); } catch { /* storage is off */ } location.replace(location.pathname); } }, 'Delete everything'), no));
  no.focus();
}

/** on: { place(), voice(), voiceOn() } */
export function drawSettings(on) {
  const have = kept(), box = h('div'), redraw = () => drawSettings(on);
  box.append(have.length ? h('p', {}, 'In this browser now:') : h('p', {}, 'Nothing is saved in this browser yet.'), have.length ? h('ul', { class: 'plain' }, ...have.map((n) => h('li', {}, n))) : '', have.length ? h('div', { class: 'row-buttons' }, h('button', { class: 'plate white', type: 'button', onclick: download }, 'Download my data'), h('button', { class: 'quiet', type: 'button', onclick: () => wipe(box, redraw) }, 'Delete everything')) : '');
  $('settingsBody').replaceChildren(
    h('section', {}, h('h2', {}, 'Country and language'), h('p', {}, h('span', { 'data-raw': true }, `${countryName(env.country)}, ${ownName(env.lang)}, ${currencyName(currencyOf(env.country))}`)), h('p', {}, 'Your country decides which consumer rules a bill is checked against.'), h('button', { class: 'plate', type: 'button', onclick: on.place }, 'Change')),
    h('section', {}, h('h2', {}, 'Voice'), h('p', {}, on.voiceOn() ? 'The pen says short lines out loud after you tap something.' : 'The pen stays quiet until you ask it to speak.'), h('button', { class: 'plate', type: 'button', onclick: () => { on.voice(); redraw(); } }, on.voiceOn() ? 'Turn the voice off' : 'Turn the voice on')),
    h('section', {}, h('h2', {}, 'Your data'), box),
    h('section', { class: 'privacy' }, h('h2', {}, 'What goes where'),
      h('dl', {}, ...[
        ['Stays in this browser', 'Checked bills, plans, limits, subscriptions, goals and your promise. There is no account, and Red Pen’s server has no database.'],
        ['Sent to Sarvam', 'A bill you add, a question you ask and your voice when you use the microphone. Sarvam needs them to read, answer or listen. They pass through Red Pen’s server on the way.'],
        ['Kept by Sarvam', 'That is up to Sarvam’s own policy. Red Pen can’t check it, so it makes no promise about it.'],
        ['Written in the server log', 'The time, the address that was called and an error code. Never your bill, your question or your voice.'],
        ['Your own voice in a voice note', 'Used only after you read out a sentence that agrees to it. This page forgets it when you close it.'],
        ['Other services', 'Exchange rates come from Exchange Rate API, which isn’t told anything about you. The site runs on Vercel.'],
      ].flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v)])),
      h('p', {}, 'Cover card numbers and addresses before you add a bill. Red Pen doesn’t need them.')),
    h('section', {}, h('h2', {}, 'What Red Pen is not'), h('p', {}, 'It isn’t a bank, a lawyer or a financial adviser. It can’t see or move your money, and it can misread a bill. Compare before you send anything.')));
}
