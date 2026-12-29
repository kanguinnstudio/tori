/* Today (App.kt TodayScreen): the greeting, today's three with Tori standing on the next one, the week and the streak, the
   next Library lesson. Big windows show each puzzle itself, as far as he has got. */
import { save, prefs, month, blocked, onNews, ahead } from './store.js';
import { t, ar, two, dateLong, esc } from './words.js';
import { icon } from './icons.js';
import { Bird, still } from './bird.js';
import { dayRow, dayMark, sendText, mini, redraw } from './parts.js';
let greeted = false;
const hello = () => { const h = new Date().getHours(); const k = h >= 4 && h < 12 ? 'morning' : h >= 12 && h < 17 ? 'afternoon' : h >= 17 && h < 22 ? 'evening' : 'late', n = prefs().name; return n ? esc(t('hi' + k[0].toUpperCase() + k.slice(1), { n })) : t(k); };
export function newIn() { const n = new Date(), m = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1), s = Math.max(0, Math.round((m - n) / 1000)), h = Math.floor(s / 3600), k = Math.floor(s % 3600 / 60); return [t('newIn', { t: s <= 3600 ? `${k}:${String(s % 60).padStart(2, '0')}` : save.hoursMinutes(h, k, ar) }), s <= 3600]; }
export function openToday(root, go) {
  let bird, tick, alive = true, day = save.today();
  async function draw(quiet) {
    day = save.today(); let ok = save.has(day + '-easy');
    if (!ok) { if (!quiet) redraw(root, () => { root.innerHTML = page(null); }); ok = await month(day.slice(0, 7)).then(() => true, () => false); if (!alive) return; }
    if (!ok) { redraw(root, () => { root.innerHTML = `<div class="col"><div class="hi"><p>${dateLong(day)}</p><h1>${hello()}</h1></div><div class="box lostbox"><i class="perch"></i><p>${t('noPuzzle')}</p><button class="btn ink" data-again>${t('again')}</button></div></div>`; }); bird?.gone(); bird = new Bird(root.querySelector('.perch'), { size: 60, pose: 'oops', face: ar ? -1 : 1 }); return; }
    ahead(day); const T = JSON.parse(save.todayJson(day)); redraw(root, () => { root.innerHTML = page(T); }); stand(T);
  }
  function page(T) {
    const wide = innerWidth >= 900, lv = T ? T.levels : ['easy', 'medium', 'hard'].map(level => ({ level, state: 'wait' })), nxt = T?.next;
    const n = T ? (T.rescueRun || T.streak) : 0, streak = !T ? '' : n === 0 ? t('startToday') : ar ? 'سلسلة ' + save.arCount(n, 'day') : `${n}-day streak`;
    const row = x => { const id = `${day}-${x.level}`, done = x.state === 'done' || x.state === 'clean', sub = x.state === 'wait' ? '' : done ? t('doneIn', { t: save.clock(x.ms) }) : x.state === 'prog' ? t('progress', { t: save.clock(x.ms) }) : x.state === 'revealed' ? t('revealed') : t('about_' + x.level), main = x.level === nxt;
      return `<a class="pz ${x.state}${main ? ' main' : ''}" href="#play/${id}" ${x.state === 'wait' ? 'aria-busy="true"' : ''}>${wide ? `<i class="perch${main || (!nxt && x.level === 'hard') ? ' his' : ''}"></i>` : ''}${wide && x.state !== 'wait' ? mini(id) : wide ? '<i class="mini ghost"></i>' : ''}<span class="nm"><b>${t(x.level)}</b><small>${sub}</small></span><span class="go">${done ? `${icon('check', 22)}<em>${t('done')}</em>` : x.state === 'wait' ? '' : t(x.state === 'prog' ? 'cont' : 'play')}</span></a>`; };
    const [cd, hot] = newIn(), L = T?.lib, legend = [['played', 'played'], ['all', 'allThree'], ['open', 'todayMark'], ...(T?.week.some(d => d.state === 'rested') ? [['rested', 'rested']] : [])];
    return `<div class="col${wide ? ' wide' : ''}"><div class="hi"><p>${dateLong(day)}</p><h1>${hello()}</h1></div>
<div class="three">${wide ? '' : '<i class="perch his"></i>'}${lv.map(row).join('')}</div><p class="cd${hot ? ' hot' : ''}">${cd}</p>
<div class="under"><section class="box wk"><header><span class="stk${n === 0 ? ' zero' : T?.rescueRun ? ' risk' : ''}">${icon(n && !T?.rescueRun ? 'flame' : 'flameLine', 22)}<b>${streak}</b></span><button class="ib" data-send aria-label="${t('sendDay')}">${icon('out', 20)}</button></header>${T ? dayRow(T.week) : '<ol class="days"></ol>'}<ul class="lg" aria-hidden="true">${legend.map(([s, k]) => `<li>${dayMark(s)}${t(k)}</li>`).join('')}</ul></section>
<div class="sd">${L ? `<a class="box lb" href="#library">${icon('book', 24)}<span class="nm"><b>${t('nextLib')}</b><small>${esc(two(L))} · ${t('of', { a: L.done, b: L.of })}</small></span>${icon('chev', 20)}</a>` : ''}<p class="note">${t(blocked ? 'noSave' : 'saved')}</p></div></div></div>`;
  }
  /** where he stands: on the next puzzle, or on the next card along where the greeting leaves him room */
  function spot() {
    const l = [...root.querySelectorAll('.three .perch')], i = l.findIndex(p => p.classList.contains('his')); if (l.length < 2 || i < 0) return l[0];
    const words = [...root.querySelectorAll('.hi p,.hi h1')].flatMap(x => { const r = document.createRange(); r.selectNodeContents(x); return [...r.getClientRects()]; });
    const free = p => { const b = p.getBoundingClientRect(); return !words.some(w => w.right > b.left - 72 && w.left < b.left + 72 && w.bottom > b.top - 96); };
    return l.slice(i).find(free) || l[l.length - 1];
  }
  function stand(T) {
    const p = spot(); if (!p) return; const all = T.allToday, wide = innerWidth >= 900, size = wide ? 72 : 56; bird?.gone();
    bird = new Bird(p, { size, pose: all ? 'proud' : 'stand', face: ar ? -1 : 1, idle: true });
    if (!greeted && !still.matches) { greeted = true; bird.pose('wave'); bird.hop(7); setTimeout(() => alive && bird?.pose(all ? 'proud' : 'stand'), 1700); } greeted = true;
  }
  root.onclick = e => { if (e.target.closest('[data-send]')) { e.preventDefault(); return sendText(save.dayText(day, day, ar)); } if (e.target.closest('[data-again]')) return draw(); };
  const off = onNews(() => draw(true)); let w = innerWidth >= 900; const rs = () => { if ((innerWidth >= 900) !== w) { w = !w; draw(true); } else if (w && bird) { const p = spot(); if (p !== bird.el.parentElement) p.append(bird.el); } }; addEventListener('resize', rs);
  tick = setInterval(() => { if (save.today() !== day) return draw(true); const c = root.querySelector('.cd'); if (c) { const [s, hot] = newIn(); if (c.textContent !== s) c.textContent = s; c.classList.toggle('hot', hot); } }, 1000);
  draw(); void go;
  return () => { alive = false; clearInterval(tick); off(); removeEventListener('resize', rs); bird?.gone(); root.onclick = null; };
}
