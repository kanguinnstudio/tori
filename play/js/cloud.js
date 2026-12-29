/* The account (Android data/Cloud.kt): optional, one row a player in tori_saves, folded with the phones' own Save.merge.
   Sign-in goes to Google through Supabase and comes back with a one-time code (PKCE), so the page never sees a password and
   loads nothing from Google. Fold: on open, on coming back to the tab, after a finish, a few seconds after the last move. */
import { SERVER, KEY, SYNC, VERSION } from './config.js';
import { save, write, pull, onWrite, setSession, tell } from './store.js';
export const on = SYNC;
export let state = '';                       // '' | 'busy' | 'failed'
const watch = new Set(); export const onState = f => { watch.add(f); return () => watch.delete(f); }; const say = s => { state = s; for (const f of watch) f(); };
export const session = () => JSON.parse(save.session() || 'null');
const call = async (path, o = {}, token) => { try { const r = await fetch(SERVER + path, { ...o, credentials: 'omit', signal: AbortSignal.timeout(20000), headers: { apikey: KEY, 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...o.headers } }); return [r.status, await r.text()]; } catch { return [0, '']; } };
const b64 = a => btoa(String.fromCharCode(...new Uint8Array(a))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export async function signIn() {
  const v = b64(crypto.getRandomValues(new Uint8Array(48))), c = b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v)));
  localStorage.setItem('tori-signin', JSON.stringify({ v, at: Date.now(), hash: location.hash }));
  const back = location.origin + location.pathname.replace(/(ar\/)?(index\.html)?$/, '');
  location.assign(`${SERVER}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(back)}&code_challenge=${c}&code_challenge_method=s256`);
}
const keep = x => setSession({ email: x.user?.email || '', access: x.access_token, refresh: x.refresh_token, expiresAt: Date.now() + (x.expires_in || 3600) * 1000 - 60000, userId: x.user?.id || '' });
/** back from Google: swap the code for a session. True when this visit was a return */
export async function returned() {
  const q = new URLSearchParams(location.search), code = q.get('code'), err = q.get('error'); let w = null; try { w = JSON.parse(localStorage.getItem('tori-signin') || 'null'); } catch { }
  if (!on || !w || (!code && !err)) return false; localStorage.removeItem('tori-signin'); history.replaceState(null, '', location.pathname + (w.hash || '#settings'));
  if (err || Date.now() - w.at > 15 * 60e3) { say(err === 'access_denied' ? '' : 'failed'); return true; }
  say('busy'); const [s, t] = await call('/auth/v1/token?grant_type=pkce', { method: 'POST', body: JSON.stringify({ auth_code: code, code_verifier: w.v }) });
  if (s < 200 || s > 299) { say('failed'); return true; } keep(JSON.parse(t)); say(''); await sync(true); return true;
}
async function token() {
  pull(); const s = session(); if (!s) return null; if (Date.now() < s.expiresAt) return s.access;
  const [c, t] = await call('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: s.refresh }) });
  if (c === 400 || c === 401 || c === 403) { setSession(null); say(''); return null; } if (c < 200 || c > 299) return null; keep(JSON.parse(t)); return session().access;
}
let sent = '', at = 0, timer = 0, busy = null;
/** the row in, folded with this device's, the result up. One at a time, across tabs too */
export function sync(now) {
  if (!on || !session()) return Promise.resolve(false); if (busy) { again(); return busy; } if (!now && Date.now() - at < 8000) return Promise.resolve(false);
  const run = async () => {
    const t = await token(); if (!t) return false; const uid = session().userId, [c, txt] = await call(`/rest/v1/tori_saves?select=data&user_id=eq.${uid}`, {}, t); if (c < 200 || c > 299) return false; at = Date.now();
    const row = JSON.parse(txt)[0]?.data; if (row) { const was = save.blob(), raw = JSON.stringify(row); if (save.mergeBlob(raw) && save.blob() !== was) { write(); tell(); } }
    const up = save.blob(); if (up === sent && row) return true;
    const [k] = await call('/rest/v1/tori_saves?on_conflict=user_id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: `{"user_id":${JSON.stringify(uid)},"data":${up},"app_version":${JSON.stringify(VERSION)},"updated_at":${JSON.stringify(new Date().toISOString())}}` }, t);
    if (k < 200 || k > 299) return false; sent = up; save.synced(Date.now()); return true;
  };
  busy = (navigator.locks ? navigator.locks.request('tori-cloud', run) : run()).catch(() => false).finally(() => { busy = null; }); return busy;
}
function again() { clearTimeout(timer); timer = setTimeout(() => sync(true), 4000); }
export function signOut() { sent = ''; setSession(null); for (const f of watch) f(); }
if (on) { onWrite(again); addEventListener('online', () => sync(true)); document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); }); addEventListener('focus', () => sync()); }
