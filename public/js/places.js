// The six places of the app. Each has an address, so the back button and a shared link work.
import { $, still } from './kit.js';

export const PLACES = ['home', 'bills', 'money', 'habits', 'activity', 'settings'];
const drawers = new Map();
let now = 'home', leave = () => {};

/** draw runs every time the place is opened, so it always shows what is true now. */
export const onOpen = (place, draw) => drawers.set(place, draw);
export const place = () => now;

function show(next, { focus = false, keep = false } = {}) {
  now = next;
  document.body.dataset.place = next;
  for (const page of document.querySelectorAll('.page')) page.hidden = page.dataset.page !== next;
  for (const a of document.querySelectorAll('[data-go]')) a.dataset.go === next ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  drawers.get(next)?.();
  if (!keep) $('shutter').scrollTo(0, 0);
  if (focus) { const head = document.querySelector(`.page[data-page="${next}"] h1`); if (head) { head.tabIndex = -1; head.focus({ preventScroll: true }); } }
}
/** Goes somewhere, from anywhere. An open bill or drawer closes first. */
export function go(next, options = {}) {
  if (!PLACES.includes(next)) next = 'home';
  for (const d of document.querySelectorAll('dialog[open]')) d.close();
  leave();
  if (location.hash.slice(1) !== (next === 'home' ? '' : next)) history.pushState(null, '', next === 'home' ? location.pathname + location.search : `#${next}`);
  show(next, { focus: true, ...options });
}
/** Draws the current place again, for when something it shows has changed. */
export const refresh = () => drawers.get(now)?.();
export const scrollToPart = (el) => el?.scrollIntoView({ block: 'start', behavior: still.matches ? 'auto' : 'smooth' });

export function setupPlaces(onLeave) {
  leave = onLeave;
  for (const a of document.querySelectorAll('[data-go]')) a.addEventListener('click', (e) => { e.preventDefault(); go(a.dataset.go); });
  addEventListener('popstate', () => { leave(); show(PLACES.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'home'); });
  show(PLACES.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'home');
}
