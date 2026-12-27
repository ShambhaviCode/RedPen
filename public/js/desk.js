// The one box on the front page. Type, paste, speak or drop a file, and it goes where it belongs.
import { $, h, env, toast, nudge, MIC } from './kit.js';
import { intent, nameAndPrice } from './intent.js';
import { money } from './currency.js';
import { currencyOf } from './world.js';
import { hearFrom } from './mic.js';

/** to: { bill(text), add(), compare(), talk(text, spoken), pays(thing, every), wants(thing) } */
export function setupDesk(to) {
  const form = $('desk'), field = $('deskText'), mic = $('deskMic');
  const grow = () => { field.style.height = 'auto'; field.style.height = `${Math.min(field.scrollHeight + 2, 260)}px`; };
  const which = $('deskWhich'), done = () => { which.hidden = true; which.replaceChildren(); field.value = ''; grow(); };
  /** A name and a price could be a plan or a purchase, so the pen asks. */
  function ask(thing, text, spoken) {
    const pick = (words, go) => h('button', { type: 'button', onclick: () => { done(); go(); } }, words);
    which.replaceChildren(h('p', {}, h('b', { 'data-raw': true }, `${thing.name}, ${money(thing.amount, thing.currency)}. `), h('span', {}, 'How do you pay for it?')), h('div', { class: 'chips' },
      pick('Every month', () => to.pays(thing, 'month')), pick('Every year', () => to.pays(thing, 'year')), pick('I haven’t bought it yet', () => to.wants(thing)), pick('Just ask the pen', () => to.talk(text, spoken))));
    which.hidden = false;
    which.querySelector('button').focus();
  }
  function send(spoken = false) {
    const text = field.value.trim(), what = intent(text);
    if (what === 'empty') return nudge(field, 'Type a question, paste a bill or add a photo.');
    if (what === 'check') { toast('Add the bill and I’ll check it.'); return to.add(); } // the words stay, in case they were more than a request
    const thing = what === 'priced' && nameAndPrice(text, currencyOf(env.country));
    if (thing) return ask(thing, text, spoken);
    done();
    if (what === 'bill') return to.bill(text);
    if (what === 'compare_bills') return to.compare();
    to.talk(text, spoken);
  }
  form.onsubmit = (e) => { e.preventDefault(); send(); };
  field.addEventListener('input', () => { which.hidden = true; grow(); });
  // Enter sends one line. A pasted bill has several, so there it starts a new one.
  field.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && !field.value.includes('\n')) { e.preventDefault(); send(); } });
  mic.innerHTML = MIC;
  mic.onclick = async () => { const said = await hearFrom(mic, { dictate: true, pause: 2000 }); if (said) { field.value = said; grow(); send(true); } };
  return {
    /** Puts an example in the box and the cursor after it. */
    start(text = '') { field.value = text; grow(); field.focus(); field.setSelectionRange(text.length, text.length); },
  };
}
