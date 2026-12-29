/* The Library (App.kt LibraryScreen): ten stages in teaching order, twenty real puzzles each, opened one after the other.
   The way is shown whole: every puzzle is a square, ink once solved, framed in orange where he is. */
import { save, write, need, onNews } from './store.js';
import { t, ar, two, esc } from './words.js';
import { icon } from './icons.js';
import { Bird } from './bird.js';
import { ask, sendText, mini, redraw } from './parts.js';
import { again } from './play.js';
export function openLibrary(root, go) {
  let bird, alive = true, L;
  const id = (k, n) => `lib-${L.paths[k].id}-${n}`;
  function draw() {
    L = JSON.parse(save.libraryJson()); const cur = L.paths[L.cur], n = L.nextN, wide = innerWidth >= 900, playing = n && save.statusOf(id(L.cur, n)) === 'playing';
    const sq = (p, k) => `<ol class="sqs">${p.lessons.map((s, i) => { const g = p.first + i; return `<li><button data-k="${k}" data-n="${i + 1}" class="${s}" aria-label="${t({ now: 'puzzleNow', done: 'puzzleDone', open: 'puzzleOpen', locked: 'puzzleLocked' }[s], { n: g })}"${s === 'locked' ? ' aria-disabled="true"' : ''}>${g}</button></li>`; }).join('')}</ol>`;
    const stage = (p, k) => `<li class="stg${p.open ? '' : ' shut'}${k === L.cur && n ? ' here' : ''}"><div class="sb"><header><h2>${esc(two(p))}</h2><span class="ct">${p.open ? `${p.done}/${L.per}` : icon('lock', 18)}</span><p>${esc(ar ? p.blurbAr : p.blurbEn)}</p></header>${p.open ? sq(p, k) : ''}</div></li>`;
    const top = n ? `<section class="box nx"><i class="perch"></i><span class="mm"></span><div class="nxt"><p>${esc(two(cur))}</p><h2>${t('puzzleN', { n: cur.first + n - 1 })}</h2><small>${esc(ar ? cur.introAr : cur.introEn)}</small><button class="btn or go1" data-k="${L.cur}" data-n="${n}">${t(playing ? 'cont' : 'play')}</button></div></section>` : '';
    root.innerHTML = `<div class="col lib${wide ? ' wide' : ''}"><div class="lt"><h1>${t('library')}</h1>${L.showSkip ? `<button class="lk op">${t('skipAsk')}</button>` : L.started ? `<button class="ib sn" aria-label="${t('library')}">${icon('out')}</button>` : ''}</div>
<div class="lg2"><div class="ls">${top}<a class="box lb" href="#how">${icon('book', 24)}<span class="nm"><b>${t('howToTitle')}</b><small>${t('readAll')}</small></span>${icon('chev', 20)}</a></div>
<ol class="way">${L.paths.map(stage).join('')}<li class="sky">${t('thenSky')}</li></ol></div></div>`;
    const p = root.querySelector('.nx .perch'); bird?.gone(); if (p) bird = new Bird(p, { size: wide ? 72 : 56, pose: 'stand', face: ar ? -1 : 1, idle: true });
    if (n) need(id(L.cur, n)).then(() => { const m = root.querySelector('.mm'); if (alive && m) m.innerHTML = mini(id(L.cur, n)); }).catch(() => { });
  }
  async function pick(k, n, b) {
    const s = L.paths[k].lessons[n - 1], g = L.paths[k].first + n - 1;
    if (s === 'locked') { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); return note(t('finishFirst', { n: g - 1 })); }
    if (s !== 'done') return go('play/' + id(k, n));
    const x = JSON.parse(save.lessonJson(L.paths[k].id, n));
    if (await ask(t('puzzleN', { n: g }), t(x.clean ? 'solvedClean' : 'solvedLine', { t: save.clock(x.solvedMs) }), t('playAgain'), t('close'))) { again.add(id(k, n)); go('play/' + id(k, n)); }
  }
  let nt = 0; function note(s) { let e = root.querySelector('.ln'); if (!e) { e = document.createElement('p'); e.className = 'ln'; e.setAttribute('role', 'status'); root.append(e); } e.textContent = s; e.classList.add('on'); clearTimeout(nt); nt = setTimeout(() => e.classList.remove('on'), 1900); }
  root.onclick = async e => {
    const b = e.target.closest('[data-n]'); if (b) return pick(+b.dataset.k, +b.dataset.n, b);
    if (e.target.closest('.sn')) return sendText(save.progressText(ar));
    if (e.target.closest('.op') && await ask(t('openTitle'), t('openSub'), t('openAll'), t('climb'))) { save.openAll(); write(); if (alive) draw(); }
  };
  const off = onNews(() => redraw(root, draw)); let w = innerWidth >= 900; const rs = () => { if ((innerWidth >= 900) !== w) { w = !w; draw(); } }; addEventListener('resize', rs); draw();
  return () => { alive = false; off(); removeEventListener('resize', rs); bird?.gone(); root.onclick = null; };
}
