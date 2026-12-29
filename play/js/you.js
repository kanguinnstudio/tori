/* You (App.kt YouScreen, StreakScreen, AwardsScreen): the streak and what keeps it, the month, the totals, the achievements
   and what he knows. One page on a phone, two columns on a computer. */
import { save, onNews } from './store.js';
import { t, ar, two, esc, dateLong, LETTERS, monthName } from './words.js';
import { icon } from './icons.js';
import { Bird } from './bird.js';
import { dayMark, box, redraw } from './parts.js';
const G = { cal: 'cal', sun: 'sun', shield: 'shield', spark: 'spark', grid: 'grid', wing: 'wing', stack: 'stack', bolt: 'bolt', sunrise: 'sunrise', moon: 'moon', feather: 'feather' };
const tile = a => `<li><button class="aw1${a.earned ? ' got' : ''}" data-aw="${a.id}"><i>${icon(a.hidden ? 'lock' : G[a.glyph] || 'spark', 28)}</i><span>${a.hidden ? '?' : esc(two(a))}</span>${!a.earned && !a.hidden && a.goal > 1 ? `<small>${a.progress}/${a.goal}</small>` : ''}</button></li>`;
function award(a) { if (a.hidden) return; box(`<div class="aws"><i class="${a.earned ? 'got' : ''}">${icon(G[a.glyph] || 'spark', 44)}</i><h2>${esc(two(a))}</h2><p>${esc(ar ? a.howAr : a.howEn)}</p><small>${esc(ar ? a.tierAr : a.tierEn)}${a.earned ? ' · ' + dateLong(new Date(a.at).toLocaleDateString('sv')) : a.goal > 1 ? ` · ${a.progress}/${a.goal}` : ''}</small></div>`); }
const flat = () => JSON.parse(save.awardsJson()).flatMap(c => c.awards);
export function openYou(root, go) {
  let bird, ym = save.today().slice(0, 7);
  const cal = () => { const day = save.today(), l = JSON.parse(save.monthJson(day, ym)), first = JSON.parse(save.youJson(day)).firstMonth, K = ar ? 1 : 0;
    return `<header><h2>${monthName(ym)}</h2><button class="ib" data-m="-1" aria-label="${t('prevMonth')}" ${ym <= first ? 'disabled' : ''}>${icon('back', 20)}</button><button class="ib" data-m="1" aria-label="${t('nextMonth')}" ${ym >= day.slice(0, 7) ? 'disabled' : ''}>${icon('chev', 20)}</button></header>
<div class="mg">${LETTERS[K].map(x => `<b aria-hidden="true">${x}</b>`).join('')}${l.map(d => !d.day ? '<i></i>' : `<button data-day="${d.day}" class="${d.state}" ${d.day > day ? 'disabled' : ''} aria-label="${esc(dateLong(d.day))}، ${t('s_' + d.state)}"><span>${+d.day.slice(8)}</span>${/played|all|rested|open/.test(d.state) ? dayMark(d.state) : ''}</button>`).join('')}</div>
<ul class="lg" aria-hidden="true">${[['played', 'played'], ['all', 'allThree'], ['rested', 'rested']].map(([s, k]) => `<li>${dayMark(s)}${t(k)}</li>`).join('')}</ul>`; };
  function draw() {
    const Y = JSON.parse(save.youJson(save.today())), S = JSON.parse(save.settingsJson()), n = Y.streak, A = ar ? 'Ar' : 'En', nm = S.name || t('you');
    const know = Y['top' + A] && Y['learn' + A] ? t('knowBoth', { a: Y['top' + A], b: Y['learn' + A] }) : Y['top' + A] ? t('knowTop', { a: Y['top' + A] }) : Y['learn' + A] ? t('knowLearn', { b: Y['learn' + A] }) : t('knowNone');
    const long = Y.longest > 0 ? t('longest', { n: ar ? save.arCount(Y.longest, 'day') : Y.longest }).replace('1 days', Y.longest === 1 ? '1 day' : Y.longest + ' days') : t('beginStreak');
    const rule = (i, k) => `<li>${icon(i, 20)}<span>${t(k)}</span></li>`;
    root.innerHTML = `<div class="col you"><h1>${esc(nm)}</h1><div class="yg"><div class="yc"><section class="hero">${n > 1 ? `${icon('flame', 64)}<b>${n}</b><span>${ar ? save.arWord(n, 'day') + ' ' : ''}${t('dayStreak')}</span>` : `<strong>${t(n ? 'dayOne' : 'startToday')}</strong>`}<p>${n === 1 ? t('withTori') : long}</p></section>
<section class="box wg"><div class="wr">${[0, 1].map(k => `<i class="${k < Y.wings ? 'got' : ''}">${icon('wing', 26)}</i>`).join('')}<div><h2>${t('wings')}</h2><p>${Y.wings < Y.wingMax ? t('toWing', { a: Y.toward, b: Y.perWing }) : t('wingsFull')}</p><div class="bar"><i style="width:${Math.min(1, Y.toward / Y.perWing) * 100}%"></i></div></div></div><details><summary>${t('how')}${icon('chev', 18)}</summary><ul class="rl">${rule('flame', 'r1')}${rule('feather', 'r2')}<li class="ways"><ul><li>${t('r2a')}</li><li>${t('r2b')}</li><li>${t('r2c')}</li></ul></li>${rule('wing', 'r3')}${rule('wing', 'r4')}${rule('cal', 'r5')}</ul></details></section>
${Y.solved ? `<ul class="box tot"><li><span>${t('nSolved')}</span><b>${Y.solved}</b></li><li><span>${t('nClean')}</span><b>${Y.clean}%</b></li><li><span>${t('nHard')}</span><b>${Y.bestHard > 0 ? save.clock(Y.bestHard) : '–'}</b></li></ul>` : ''}
${S.awards ? `<section class="awz"><header>${icon('trophy', 22)}<h2>${t('awards')}</h2><small>${Y.earned}/${Y.awards}</small><a class="btn" href="#awards">${t('seeAll')}</a></header><ul class="shelf">${Y.shelf.map(tile).join('')}</ul></section>` : ''}</div>
<div class="yc"><section class="box cal"><i class="perch"></i><div class="cb">${cal()}</div></section><section class="box sk"><h2>${t('know')}</h2><p>${esc(know)}</p><ul>${Y.skills.map(k => `<li class="${k.level ? '' : 'nw'}"><span>${esc(two(k))}</span><i aria-hidden="true">${[1, 2, 3].map(x => `<u class="${x <= k.level ? 'on' : ''}"></u>`).join('')}</i><small>${t('lv' + k.level)}</small></li>`).join('')}</ul></section></div></div></div>`;
    bird?.gone(); bird = new Bird(root.querySelector('.cal .perch'), { size: 56, pose: n >= 7 ? 'proud' : 'stand', face: ar ? -1 : 1, idle: true });
  }
  function day(d) {
    const x = JSON.parse(save.daySummaryJson(d, save.today())), rows = JSON.parse(save.dayJson(d)), now = save.today(), st = (k, v) => `<li><span>${t(k)}</span><b>${v}</b></li>`, can = d >= '2026-11-15';
    const b = box(`<h2>${dateLong(d)}</h2><div class="dl">${rows.map(r => `<a class="pz" ${can ? `href="#play/${d}-${r.level}"` : ''}><span class="nm"><b>${t(r.level)}</b><small>${r.ms >= 0 ? t('doneIn', { t: save.clock(r.ms) }) : r.playingMs >= 0 ? t('progress', { t: save.clock(r.playingMs) }) : t('notPlayed')}</small></span>${r.ms >= 0 ? icon('check', 22) : can ? `<span class="go">${t(r.playingMs >= 0 ? 'cont' : 'play')}</span>` : ''}</a>`).join('')}</div>${x.any ? `<ul class="st">${st('time', save.clock(x.time))}${st('hints', x.hints)}${st('mistakes', x.mistakes)}</ul>` : ''}<p class="note">${x.covered ? t('wingCovered') + ' ' : ''}${d < now ? t('pastDays') : !x.any ? t('nothingYet') : ''}</p>`);
    b.addEventListener('click', e => { if (e.target.closest('a')) b.close(); });
  }
  root.onclick = e => {
    const m = e.target.closest('[data-m]'), d = e.target.closest('[data-day]'), a = e.target.closest('[data-aw]');
    if (m) { ym = save.monthAdd(ym, +m.dataset.m); const k = m.dataset.m; root.querySelector('.cb').innerHTML = cal(); (root.querySelector(`[data-m="${k}"]:not(:disabled)`) || root.querySelector('[data-m]:not(:disabled)'))?.focus(); }
    if (d) day(d.dataset.day); if (a) award(flat().find(x => x.id === a.dataset.aw));
  };
  const off = onNews(() => redraw(root, draw)); draw(); void go;
  return () => { off(); bird?.gone(); root.onclick = null; };
}
export function openAwards(root) {
  const l = JSON.parse(save.awardsJson()), all = l.flatMap(c => c.awards);
  root.innerHTML = `<div class="col aws2"><div class="lt"><a class="ib" href="#you" aria-label="${t('back')}">${icon('back')}</a><h1>${t('awards')}</h1><small>${t('of', { a: all.filter(a => a.earned).length, b: all.length })}</small></div>${l.map(c => `<section><h2>${esc(two(c))}</h2><ul class="shelf">${c.awards.map(tile).join('')}</ul></section>`).join('')}</div>`;
  root.onclick = e => { const a = e.target.closest('[data-aw]'); if (a) award(all.find(x => x.id === a.dataset.aw)); }; return () => { root.onclick = null; };
}
