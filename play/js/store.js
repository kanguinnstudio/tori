/* The save on this device: the phones' own Data JSON (shared Saved.kt) in localStorage under one key. Nothing is lost when
   two tabs are open: before writing, whatever another tab stored since is folded in with the phones' own merge rule, and
   a tab that is looking takes the other's news at once. */
import { ToriSave } from './engine.js';
const KEY = 'tori-save';
let last = null, timer = 0, settings = false, mineSession = false, listeners = new Set(), writers = new Set();
export let blocked = false;
const read = () => { try { return localStorage.getItem(KEY); } catch { blocked = true; return null; } };
last = read();
export const save = new ToriSave(last);
if (save.broken) { try { localStorage.setItem(KEY + '-broken-' + Date.now(), last); } catch { } last = null; }
try { localStorage.setItem(KEY + '-test', '1'); localStorage.removeItem(KEY + '-test'); } catch { blocked = true; }

/** another tab's save, folded in; who is signed in follows the stored one unless this tab has just changed it */
function fold(text) { if (!save.foldIn(text, settings)) return false; if (!mineSession) { const x = JSON.parse(text).session; if (x) save.signIn(x.email, x.access, x.refresh, x.expiresAt, x.userId || ''); else if (save.session()) save.signOut(); } return true; }
export const tell = () => { for (const f of listeners) f(); };
export const onWrite = f => { writers.add(f); return () => writers.delete(f); };
export function setSession(x) { mineSession = true; if (x) save.signIn(x.email, x.access, x.refresh, x.expiresAt, x.userId); else save.signOut(); write(); }
/** take in what another tab wrote; true when there was something */
export function pull() {
  const now = read(); if (now === null || now === last) return false;
  last = now; if (!fold(now)) return false; tell(); return true;
}
export const onNews = f => { listeners.add(f); return () => listeners.delete(f); };
/** write now, at once (leaving the page, a finish, a setting) */
export function write() {
  clearTimeout(timer); timer = 0;
  const now = read(); if (now !== null && now !== last) fold(now);
  const text = save.json();
  let kept = true; if (text !== now) try { localStorage.setItem(KEY, text); blocked = false; } catch { blocked = true; kept = false; }
  // nothing was stored (the storage is full): what is there is still the old save, so it is no news, and this tab's own
  // settings stay its own until a write goes through
  if (kept) { last = text; settings = mineSession = false; } else last = now; for (const f of writers) f();
}
/** write in a moment: many quick moves are one write */
export function soon() { if (!timer) timer = setTimeout(write, 300); }
export function set(key, value) { settings = true; if (typeof value === 'boolean') save.setOn(key, value); else save.setText(key, value); write(); }
export const flush = () => { if (timer) write(); };
export const prefs = () => JSON.parse(save.settingsJson());
addEventListener('storage', e => { if (e.key === KEY) pull(); });
addEventListener('pagehide', flush);
document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); else pull(); });
addEventListener('focus', pull);

/* ---- puzzles: one small file a month ---- */
const got = new Map();
function file(name, take) {
  if (!got.has(name)) got.set(name, fetch(new URL('../' + name, import.meta.url), { credentials: 'omit' }).then(r => { if (!r.ok) throw new Error(r.status); return r.text(); }).then(x => { if (!take(x)) throw new Error('bad'); }).catch(e => { got.delete(name); throw e; }));
  return got.get(name);
}
export const month = ym => file(`data/daily/${ym}.json`, x => save.addDays(x));
/** everything needed to open [id] */
export async function need(id) { if (save.has(id)) return true; await (/^\d/.test(id) ? month(id.slice(0, 7)) : file('data/library.json', x => save.addLibrary(x))); return save.has(id); }
/** tomorrow's puzzles, so midnight and a lost connection don't matter */
export function ahead(day) { month(monthAhead(day)).catch(() => { }); }
const monthAhead = day => { const d = new Date(day + 'T12:00:00'); d.setDate(d.getDate() + 3); const m = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; return m; };
/** this month's puzzles and the next one's kept for a day without a connection (sw.js answers from the same cache). Asked for
   once the helper is ready: on the first visit it wasn't there yet when the page fetched them */
export async function shelve(day) {
  const next = new Date(+day.slice(0, 4), +day.slice(5, 7), 1), m = `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}`, c = await caches.open('tori-data');
  for (const x of [day.slice(0, 7), m]) { const u = new URL(`../data/daily/${x}.json`, import.meta.url).href; if (!await c.match(u)) await c.add(u).catch(() => { }); }
}
