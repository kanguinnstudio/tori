/* The app's anonymous usage counts (Android data/Stats.kt), the same events and rows: a random id made here, no cookie, no
   name, no account. They wait in this browser and go in small batches. Off until config.js says so. */
import { SERVER, KEY, COUNTS, VERSION } from './config.js';
import { save, soon } from './store.js';
const K = 'tori-counts', read = () => { try { return JSON.parse(localStorage.getItem(K) || '[]'); } catch { return []; } }, put = l => { try { localStorage.setItem(K, JSON.stringify(l.slice(-300))); } catch { } };
let busy = false;
export function count(e, p = {}) { if (!COUNTS) return; put([...read(), { at: Date.now(), e, p: Object.fromEntries(Object.entries(p).map(([k, v]) => [k, String(v)])) }]); if (e === 'finish' || e === 'open') send(); }
export function send() {
  if (!COUNTS || busy) return; busy = true;
  const run = async () => {
    const l = read().slice(0, 100); if (!l.length) return; const had = JSON.parse(save.json()).installId, id = save.installId('t-' + Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('')); if (!had) soon();
    const r = await fetch(SERVER + '/rest/v1/tori_events', { method: 'POST', credentials: 'omit', headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify(l.map(x => ({ install_id: id, event: x.e, at: new Date(x.at).toISOString(), props: { ...x.p, on: 'web' }, app_version: VERSION, lang: document.documentElement.lang }))) });
    if (r.ok || r.status === 400) put(read().slice(l.length));
  };
  (navigator.locks ? navigator.locks.request('tori-counts', run) : run()).catch(() => { }).finally(() => { busy = false; });
}
