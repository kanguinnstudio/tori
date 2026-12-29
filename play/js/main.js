import { save, prefs, set, flush, onNews, shelve } from './store.js';
import { t, setArabic, ar } from './words.js';
import { icon } from './icons.js';
import { openPlay } from './play.js';
import { openToday } from './today.js';
import { openSettings } from './settings.js';
import { openLibrary } from './library.js';
import { openYou, openAwards } from './you.js';
import { openHow } from './howto.js';
import { toTitle } from './parts.js';
import { returned, sync } from './cloud.js';
import { count, send } from './counts.js';
// a frame around what has the focus is for the keyboard: not after a tap, even when the page moves the focus itself
addEventListener('pointerdown', () => document.documentElement.classList.add('tap'), true); addEventListener('keydown', () => document.documentElement.classList.remove('tap'), true);
const top = document.getElementById('top'), view = document.getElementById('view'), tabs = document.getElementById('tabs'), night = matchMedia('(prefers-color-scheme: dark)');
/* #today · #library · #you · #settings · #play/2026-12-29-easy · #easy, #medium, #hard open today's */
const go = to => { location.hash = to; };
let close = null, at = '';
/* /play/ and /play/ar/ are the same game: the address follows the language, and coming in by the Arabic address is a choice */
const inAr = () => /\/ar\/(index\.html)?$/.test(location.pathname);
// the site's own switch writes 'tori-lang'; whichever of the two was used last is the choice
const site = v => { try { if (v) localStorage.setItem('tori-lang', v); return localStorage.getItem('tori-lang'); } catch { return null; } };
{ const w = inAr() ? 'ar' : site(); if (/^(ar|en)$/.test(w) && prefs().language !== w) set('language', w); }
document.querySelectorAll('link').forEach(l => { l.href = l.href; }); // held to where they were, whatever the address becomes
function address() { if (ar === inAr()) return; const p = location.pathname.replace(/index\.html$/, ''); history.replaceState(null, '', (ar ? p + 'ar/' : p.replace(/ar\/$/, '')) + location.search + location.hash); }
function look() {
  const S = prefs(), lang = S.language === 'system' ? ((navigator.language || '').startsWith('ar') ? 'ar' : 'en') : S.language; setArabic(lang === 'ar'); if (S.language !== 'system') site(lang); address();
  const h = document.documentElement, dark = S.theme === 'dark' || (S.theme === 'system' && night.matches); h.classList.add('switching'); h.classList.toggle('dark', dark);
  document.querySelector('meta[name=theme-color]').content = dark ? '#201F1D' : '#F4F3EF'; void h.offsetWidth; requestAnimationFrame(() => h.classList.remove('switching')); frame();
}
function frame() {
  const tab = (k, i) => `<a href="#${k}" ${at === k || (k === 'you' && at === 'awards') || (k === 'library' && at.startsWith('how')) ? 'aria-current="page"' : ''}>${icon(i, 24)}<span>${t(k)}</span></a>`, nav = tab('today', 'trio') + tab('library', 'book') + tab('you', 'user');
  // the name stays on the left and the language on the right in both languages (Aziz, 29 Dec)
  top.innerHTML = `<a class="logo" href="${ar ? '/ar/' : '/'}" aria-label="${t('home')}"><svg width="34" height="34" viewBox="14 14 72 72" aria-hidden="true"><path d="M41.33,41.33H58.67V58.67H41.33Z" class="lo"/><path d="M37.33,18H41.33V82H37.33ZM18,37.33H82V41.33H18ZM58.67,18H62.67V82H58.67ZM18,58.67H82V62.67H18Z" class="li"/></svg><span dir="auto">${ar ? 'توري سودوكو' : 'Tori Sudoku'}</span></a><nav dir="${ar ? 'rtl' : 'ltr'}" aria-label="${t('pages')}">${nav}</nav><button class="lang" lang="${ar ? 'en' : 'ar'}">${t('other')}</button><a class="ib" href="#settings" aria-label="${t('settings')}" ${at === 'settings' ? 'aria-current="page"' : ''}>${icon('sliders')}</a>`;
  top.querySelector('.lang').onclick = () => { set('language', ar ? 'en' : 'ar'); look(); route(true); top.querySelector('.lang').focus(); };
  tabs.innerHTML = nav; document.title = (at.startsWith('play') ? t('play') : t({ awards: 'awards', library: 'library', you: 'you', settings: 'settings' }[at] || (at.startsWith('how') ? 'howToTitle' : 'today'))) + ' · Tori Sudoku';
}
function route(again) {
  let to = 'today'; try { to = decodeURIComponent(location.hash.slice(1)) || to; } catch { } const day = save.today();
  if (/^(easy|medium|hard)$/.test(to)) to = `play/${day}-${to}`; if (!/^(today|library|you|awards|settings|how(\/\d)?|play\/[\w-]+)$/.test(to)) to = 'today';
  // a daily opens on its day or after it, never before (the phones' rule)
  if (/^play\/\d/.test(to) && to.slice(5, 15) > day) to = 'today';
  // a Library puzzle that isn't open yet sends him to the Library, where he sees what opens it
  const lb = /^play\/lib-(.+)-(\d+)$/.exec(to); if (lb) { const s = JSON.parse(save.libraryJson()).paths.find(p => p.id === lb[1])?.lessons[lb[2] - 1]; if (!s || s === 'locked') { to = 'library'; history.replaceState(null, '', '#library'); } }
  const moved = at && !again; if (to === at && !again && !to.startsWith('how')) return; close?.(); flush(); const y = again ? scrollY : 0; at = to; const play = to.startsWith('play/'); document.body.classList.toggle('playing', play); document.body.classList.toggle('reading', to.startsWith('how')); frame(); const host = document.createElement('div'); view.replaceChildren(host); // each page its own box, so one that is still loading can't touch the next
  if (play) { let gone = false, end = null; close = () => { gone = true; end?.(); }; openPlay(host, to.slice(5), go).then(f => { end = f; if (gone) return f(); if (moved && !host.contains(document.activeElement)) toTitle(host); }); }
  else if (to === 'today') close = openToday(host, go); else if (to === 'settings') close = openSettings(host, go, look);
  else if (to === 'library') close = openLibrary(host, go); else if (to === 'you') close = openYou(host, go); else if (to === 'awards') close = openAwards(host, go); else close = openHow(host, go, +(to.split('/')[1] || 0));
  if (moved && !play) toTitle(host); scrollTo(0, y);
}
night.addEventListener('change', () => { look(); if (at.startsWith('play')) dispatchEvent(new Event('resize')); }); addEventListener('hashchange', () => route()); onNews(() => { const l = document.documentElement.lang; look(); if (l !== document.documentElement.lang) route(true); });
look(); if (/play|easy|medium|hard|how/.test(location.hash)) await Promise.race(// the board draws its digits on a canvas, so it waits for them
  [Promise.all(['500 20px Onest', '700 20px Onest'].map(f => document.fonts.load(f, '0123456789'))), new Promise(r => setTimeout(r, 1200))]);
const back = returned(); route(); document.documentElement.classList.add('up');
back.then(b => { if (b) route(true); else sync(); }); count('open'); send();
// opens again without a connection after the first visit; its reach is /play/ only (sw.js)
if ('serviceWorker' in navigator && (location.protocol === 'https:' || new URLSearchParams(location.search).has('sw'))) navigator.serviceWorker.register(new URL('../sw.js', import.meta.url), { scope: new URL('../', import.meta.url).pathname }).then(() => navigator.serviceWorker.ready).then(() => shelve(save.today())).catch(() => { });
