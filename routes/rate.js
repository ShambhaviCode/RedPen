// One exchange rate, from a free daily feed. The feed is fetched once and kept until it changes.
import { note } from '../lib/http.js';
const FEED = () => process.env.RATES_URL || 'https://open.er-api.com/v6/latest/USD';
let kept = null, day = null, until = 0;
export async function GET(request) {
  const q = new URL(request.url).searchParams, from = q.get('from'), to = q.get('to');
  const reply = (status, data, cache = 'no-store') => Response.json(data, { status, headers: { 'Cache-Control': cache } });
  if (![from, to].every((c) => /^[A-Z]{3}$/.test(c || ''))) return reply(400, { error: 'Use two currency codes.' });
  if (Date.now() > until) {
    try {
      const res = await fetch(FEED(), { signal: AbortSignal.timeout(8000) }), data = await res.json();
      if (data.result !== 'success') throw new Error(data['error-type'] || res.status);
      kept = data.rates;
      day = data.time_last_update_unix ? new Date(data.time_last_update_unix * 1000).toISOString().slice(0, 10) : null;
      until = Math.max(Date.now() + 36e5, Math.min((data.time_next_update_unix || 0) * 1000, Date.now() + 864e5));
    } catch (err) {
      note({ route: '/api/rate', kind: err.name });
      until = Date.now() + 5 * 6e4; // yesterday's rates, if there are any, do for now
    }
  }
  const value = kept?.[to] / kept?.[from];
  return Number.isFinite(value) ? reply(200, { rate: value, day }, 'public, max-age=3600') : reply(200, { rate: null, day: null });
}
