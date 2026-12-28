// Red Pen as an app on the phone. Once it's installed, any other app can share a bill to it.
// sw.js puts a shared bill aside on the phone. Here it is picked up once, and nothing of it is kept.
export const SHELF = 'shared-bill';

/** What another app shared: { files, words }. The shelf is empty afterwards. */
export async function takeShared(store = globalThis.caches) {
  const files = [], words = [];
  if (!store || !(await store.has(SHELF))) return { files, words: '' };
  const shelf = await store.open(SHELF);
  for (const key of await shelf.keys()) {
    const kept = await shelf.match(key), name = kept.headers.get('X-Name');
    if (name) files.push(new File([await kept.blob()], decodeURIComponent(name), { type: kept.headers.get('Content-Type') || '' }));
    else words.push(await kept.text());
  }
  await store.delete(SHELF);
  return { files, words: words.join('\n').trim().slice(0, 9000) };
}

/** The button only shows on a device that can install the app, and goes once it's there. */
export function setupInstall(button, say) {
  let offer = null;
  navigator.serviceWorker?.register('sw.js').catch(() => {}); // it receives what other apps share
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); offer = e; button.hidden = false; });
  addEventListener('appinstalled', () => { button.hidden = true; say('Red Pen is installed. You can now share a bill to it from any app.'); });
  button.onclick = async () => { const o = offer; offer = null; button.hidden = true; await o?.prompt(); };
}
