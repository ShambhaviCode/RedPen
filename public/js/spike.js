// Checked bills, kept in this browser only.
const KEY = 'redpen.spike.v1', MOST = 500;
let bills = [], full = false;
const raw = (() => { try { return localStorage.getItem(KEY); } catch { return null; } })(); // private mode has no storage
try {
  const saved = JSON.parse(raw);
  if (Array.isArray(saved)) bills = saved.filter((b) => b?.id && Array.isArray(b.bill?.items) && Array.isArray(b.bill?.charges));
  // Anything that can't be read is set aside, never overwritten.
  if (raw && saved !== null && (!Array.isArray(saved) || bills.length < saved.length)) localStorage.setItem(`${KEY}.unread`, raw);
} catch { try { localStorage.setItem(`${KEY}.unread`, raw); } catch { /* no room for a copy */ } }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(bills)); full = false; } catch { full = true; } };

export const all = () => bills;
/** True when the last change could not be written, so the page can say so. */
export const storageFull = () => full;
export function put(entry) { const old = bills.find((b) => b.id === entry.id); if (old) entry = { ...entry, at: old.at }; bills = [entry, ...bills.filter((b) => b.id !== entry.id)].slice(0, MOST); save(); }
export function pull(id) { bills = bills.filter((b) => b.id !== id); save(); }
export function clearAll() { bills = []; save(); }
