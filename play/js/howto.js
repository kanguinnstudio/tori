/* How to solve (HowTo.kt, shared Basics.kt): nine cards on one real board that teach the way of thinking. The board is the
   game's own; where a card asks, he writes the digit himself. */
import { save, write, need } from './store.js';
import { t, ar, two, esc } from './words.js';
import { icon } from './icons.js';
import { Board } from './board.js';
import { still } from './bird.js';
const Z = () => new Int32Array(81);
export function openHow(root, go, start) {
  const D = JSON.parse(save.cardsJson()), C = D.cards; let k = Math.max(0, Math.min(C.length - 1, start ? start - 1 : 0)), done = new Set(), board = null, timer = 0;
  function draw(dir = 0) {
    clearInterval(timer); const c = C[k], last = k === C.length - 1;
    root.innerHTML = `<div class="col how"><div class="lt"><h1>${t('howToTitle')}</h1><small aria-live="polite">${t('card', { a: k + 1, b: C.length })}</small></div><div class="hg"><div class="hb">${last ? `<ol class="box ord">${D.steps.map((s, i) => `<li><b>${i + 1}</b><span><strong>${esc(two(s))}</strong><small>${esc(ar ? s.arSub : s.enSub)}</small></span></li>`).join('')}</ol>` : '<div class="bb1"></div>'}</div>
<div class="hw"><h2 tabindex="-1">${esc(two(c))}</h2><p>${esc(ar ? c.arBody : c.enBody)}</p><p class="yt" role="status"></p>${c.lesson ? `<button class="lk pr">${t('practise')}</button>` : ''}
<div class="nv2"><button class="btn sq" data-d="-1" aria-label="${t('prevCard')}" ${k ? '' : 'disabled'}>${icon('back', 22)}</button><i class="dots">${C.map((_, i) => `<u class="${i === k ? 'at' : i < k ? 'was' : ''}"></u>`).join('')}</i>${last ? `<button class="btn ink" data-end>${t('letsPlay')}</button>` : `<button class="btn ink sq" data-d="1" aria-label="${t('nextCard')}">${icon('chev', 22)}</button>`}</div></div></div></div>`;
    if (!last) { board = new Board(root.querySelector('.bb1'), { down: i => { if (i === c.target && !done.has(k)) { done.add(k); paint(); yours(); } }, over() { } }); size(); let n = still.matches || c.labels.length || !c.black.length ? 99 : 0; paint(n); if (n < 99) timer = setInterval(() => { paint(++n); if (n >= c.black.length) clearInterval(timer); }, 150); yours(); } else board = null;
    if (dir && !still.matches) root.querySelector('.hg').animate([{ opacity: 0, transform: `translateX(${dir * (ar ? -1 : 1) * 22}px)` }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.2,0,0,1)' });
  }
  function yours() { const c = C[k]; root.querySelector('.yt').textContent = c.target < 0 ? '' : t(done.has(k) ? 'thatsIt' : 'tapCell'); }
  function size() { const h = root.querySelector('.hb'), dpr = devicePixelRatio || 1, side = Math.min(h.clientWidth, innerWidth >= 860 ? innerHeight - 250 : innerHeight < innerWidth ? innerHeight - 130 : innerHeight * .4, 620); board.size(Math.floor(side * dpr / 9.13 / 2) * 2, dpr); }
  let shown = 99;
  function paint(n = shown) {
    shown = n; const c = C[k], ok = done.has(k), v = { fill: Z(), ink: Z(), digit: Int32Array.from(c.values), notes: Int32Array.from(c.notes), corners: Z(), colours: Z(), struck: Z(), rings: [], locked: [], marked: [], links: [], tagCells: [], tagText: [], tagSlots: [], hot: 0, selected: -1, target: ok ? -1 : c.target, ghost: 0, hinting: false };
    const F = new Set(c.focus), Ln = new Set(c.lines), M = new Set(c.mine); for (let i = 0; i < 81; i++) { v.fill[i] = F.has(i) ? (Ln.has(i) ? 3 : 4) : Ln.has(i) ? 5 : 0; if (v.digit[i]) v.ink[i] = M.has(i) ? 2 : 1; }
    if (!c.labels.length) c.black.forEach((i, x) => { if (x >= n) v.digit[i] = 0; }); if (ok) { v.digit[c.target] = c.digit; v.ink[c.target] = 2; }
    board.draw(v, { dark: document.documentElement.classList.contains('dark'), extra: { black: c.labels.length ? [] : c.black.slice(0, n), hot: c.labels.length ? c.black : [], crosses: c.crosses, ring: c.ring, wrong: c.ghost, labels: c.labels.map(l => [l.at, two(l)]) } }); board.tell(v, i => v.ink[i] === 1, []);
  }
  function move(d) { const to = k + d; if (to < 0 || to >= C.length) return; k = to; history.replaceState(null, '', '#how/' + (k + 1)); draw(d); root.querySelector('h2').focus({ preventScroll: true }); if (k === C.length - 1) { save.howToDone(false); write(); } }
  root.onclick = async e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.d) return move(+b.dataset.d); if ('end' in b.dataset) return go('today'); if (b.classList.contains('pr')) { const id = 'start-' + C[k].lesson; await need('lib-first-flight-1').catch(() => { }); go('play/' + id); } };
  const key = e => { if (document.querySelector('dialog[open]')) return; if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); move((e.key === 'ArrowRight' ? 1 : -1) * (ar ? -1 : 1)); } }, rs = () => { if (board) { size(); paint(); } }; let x0 = null;
  root.ontouchstart = e => { x0 = e.touches[0].clientX; }; root.ontouchend = e => { if (x0 === null) return; const d = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(d) > 60) move((d < 0 ? 1 : -1) * (ar ? -1 : 1)); };
  addEventListener('keydown', key); addEventListener('resize', rs); draw();
  return () => { clearInterval(timer); removeEventListener('keydown', key); removeEventListener('resize', rs); root.onclick = root.ontouchstart = root.ontouchend = null; };
}
