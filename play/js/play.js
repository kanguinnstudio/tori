/* One puzzle on screen. The engine (ToriGame) has every rule; this file only places, draws and listens.
   Layout (Play.kt): u is half a board cell and the paper's square. Upright: title, board, the hint's room, the bulb line,
   the keypad at the bottom. On its side and on a computer: the board as tall as the window, one column beside it. */
import { ToriGame } from './engine.js';
import { save, prefs, set, soon, write, need, onNews, onWrite, blocked, pull } from './store.js';
import { Board } from './board.js';
import { Bird, still } from './bird.js';
import { icon } from './icons.js';
import { sync } from './cloud.js';
import { count } from './counts.js';
import { t, ar, two, dateLong, esc } from './words.js';
import { ask, keysSheet, sendText, dayRow } from './parts.js';

const $ = (s, r = document) => r.querySelector(s), wait = ms => new Promise(r => setTimeout(r, ms));
const LEVELS = ['easy', 'medium', 'hard'], hover = matchMedia('(hover: hover) and (pointer: fine)');
// an iPad calls itself a Mac, but a Mac has no touch points
const APPLE = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1); let toldNow = false;
const STORE = 'https://play.google.com/store/apps/details?id=com.torisudoku.app&referrer=utm_source%3Dtorisudoku.com%26utm_medium%3Dplay&hl=';
export const isDark = () => document.documentElement.classList.contains('dark');

/** the board's marks inside the hint's words (shared HintMarks.kt) */
const MARK = { '\uE001': '<svg class="mk" viewBox="0 0 20 20" aria-hidden="true"><path d="M1 6V1H6M14 1H19V6M19 14V19H14M6 19H1V14M8.5 1h3M8.5 19h3M1 8.5v3M19 8.5v3" fill="none" stroke="currentColor" stroke-width="2"/></svg>', '\uE002': '<svg class="mk grp" viewBox="0 0 20 20" aria-hidden="true"><path d="M1.5 1.5h17v17h-17z" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>' };
/** the words alone, for reading aloud (HintMarks.plain) */
const plain = s => s.replace(/\u00A0[\uE001\uE002\uE011-\uE019]\u202F?/g, '').replace(/[\uE021-\uE029]/g, c => c.charCodeAt(0) & 15).replace(/\n/g, ' ');
// a mark never stands alone on a line: it is held to the word before it and the stop after it
const marked = s => esc(s).replace(/(\S+)\u00A0([\uE001\uE002\uE011-\uE019]\u202F?[.,،]?)/g, '<span class="nw">$1\u00A0$2</span>').replace(/[\uE001\uE002\uE011-\uE019\uE021-\uE029]/g, c => MARK[c] || `<s class="cut">${c.charCodeAt(0) & 15}</s>`).replace(/\n/g, '<br>');

/** Library puzzles he asked to play a second time */
export const again = new Set();
export async function openPlay(root, id, go) {
  root.className = 'playv';
  root.innerHTML = `<div class="paper"></div><header class="ph"><button class="ib back" data-a="back" aria-label="${t('back')}">${icon('back')}</button><div class="pt"><h1></h1><p></p></div><button class="clock" data-a="pause">${icon('pause', 18)}<span></span></button><button class="ib kb" data-a="keys" aria-label="${t('keys')}">${icon('keys')}</button><button class="ib" data-a="menu" aria-label="${t('more')}" aria-haspopup="menu" aria-expanded="false">${icon('more', 20)}</button></header>
<div id="bd"></div><button class="paused" data-a="pause" hidden><i>${icon('play', 30)}</i><b>${t('paused')}</b></button>
<section class="room"><div class="tch" hidden></div><i class="perch"></i><div class="card" hidden></div></section>
<section class="deck" dir="ltr"><div class="line"><p class="say" role="status"></p><button class="bulb" data-a="hint">${icon('bulb', 24)}<span>${t('hint')}</span><kbd>H</kbd></button></div><div class="modes" role="radiogroup" aria-label="${t('g_tools')}"></div><div class="pad"></div></section>
<div class="thumb" dir="ltr" hidden></div><p class="sr" role="status"></p><section class="end" hidden></section><div class="menu" role="menu" hidden></div>`;
  const q = s => $(s, root), el = { head: q('.ph'), bd: q('#bd'), room: q('.room'), tch: q('.tch'), card: q('.card'), deck: q('.deck'), line: q('.line'), say: q('.say'), bulb: q('.bulb'), modes: q('.modes'), pad: q('.pad'), end: q('.end'), menu: q('.menu'), stop: q('.paused'), clock: q('.clock'), paper: q('.paper'), thumb: q('.thumb'), sr: q('.sr'), more: q('[data-a=menu]'), perch: q('.perch') };
  const lib = /^lib-|^start-/.test(id), date = lib ? null : id.slice(0, 10), level = lib ? null : id.slice(11);
  if (!await need(id).catch(() => false)) { root.innerHTML = `<div class="lost"><h1>${t('noPuzzle')}</h1><button class="btn ink" data-a="again">${t('again')}</button><button class="btn" data-a="back">${t('back')}</button></div>`; root.onclick = e => { const a = e.target.closest('[data-a]')?.dataset.a; if (a === 'again') openPlay(root, id, go); if (a === 'back') go('today'); }; return () => { }; }
  if (!root.isConnected) return () => { };
  let g = new ToriGame(save, id), S = prefs(), keptAt = save.boardAt(id), alive = true, cardKey = '', bird = null, held = -1, dirty = false, ended = false, stuckHere = false, guessHere = false, big = false, tight = false, space = 0, over = 0;
  if (again.delete(id) && g.finished) g.restart(Date.now());
  let lastMove = keptAt;
  const now = () => Date.now(), expert = () => S.expert;
  $('h1', el.head).textContent = lib ? lessonName() : t(level); $('p', el.head).textContent = lib ? '' : dateLong(date);
  function lessonName() { const m = id.match(/^lib-(.+)-(\d+)$/); if (!m) return t('howTo'); const x = JSON.parse(save.lessonJson(m[1], +m[2])); $('p', el.head).textContent = t('puzzleN', { n: x.number }); return two(x); }

  /* ================= the board ================= */
  let tap = [-1, 0], drag = false;
  const board = new Board(el.bd, {
    down(i, e) {
      if (g.finished || g.paused) return; const mouse = e.pointerType === 'mouse', twice = tap[0] === i && performance.now() - tap[1] < 340; tap = twice ? [-1, 0] : [i, performance.now()]; drag = false;
      if (twice && (mouse || expert())) { g.pickSame(i); return paint(i); }
      if (twice) { g.tool = g.tool === 2 ? 0 : 2; note(t(g.tool ? 'notesOn' : 'notesOff')); return paint(i); }
      if (e.ctrlKey || e.metaKey || many) g.togglePick(i); else if (e.shiftKey && g.selected >= 0) g.pick(i, true); else g.select(i);
      if (mouse || expert()) drag = true; paint(i);
    },
    over(i) { if (drag) { tap = [-1, 0]; g.pick(i, true); paint(i); } }, up() { drag = false; },
  });
  let many = false, teachOpen = false, teachKey = '', heard = false;
  function paint(focus) {
    const v = g.view(isDark()); board.draw(v, { dark: isDark(), expert: expert(), paused: g.paused, plain: g.finished }); board.tell(v, i => g.isGiven(i), g.picks());
    if (focus !== undefined) board.focus(g.selected);
    const c = g.counts(), tool = held >= 0 ? held : g.tool;
    root.dataset.tool = tool; for (const b of el.pad.children) { const d = +b.dataset.d; if (d) { const full = c[d] >= 9 && tool !== 3; b.disabled = full; b.setAttribute('aria-label', tool === 3 ? t('colourN', { n: d }) : full ? t('digitDone', { n: d }) : d); } else if (b.dataset.a === 'undo') b.disabled = !g.canUndo; else if (b.dataset.a === 'redo') b.disabled = !g.canRedo; else if (b.dataset.a === 'notes') b.setAttribute('aria-pressed', tool === 2); else if (b.dataset.a === 'many') b.setAttribute('aria-pressed', many); }
    for (const b of el.modes.children) b.setAttribute('aria-checked', +b.dataset.m === tool);
    el.stop.hidden = !g.paused; card(); teach();
  }
  function clock() { $('span', el.clock).textContent = S.timer ? save.clock(g.elapsed()) : ''; }
  const face = () => { const k = g.paused; el.clock.disabled = g.finished; el.clock.firstElementChild.outerHTML = icon(k ? 'play' : 'pause', 18); el.clock.setAttribute('aria-label', t(k ? 'resume' : 'pause')); };

  /* ================= after a move ================= */
  function moved(changed) {
    if (!changed) return paint(); dirty = true; lastMove = now(); began(); clearMarksNote();
    const f = g.finishJson(now(), save.today()); if (f) return solved(JSON.parse(f));
    keep(); if (g.guessTip(guessHere)) guessHere = true; paint();
  }
  /** [dirty] 1: only the clock moved on, so the board keeps the time of its last move and never beats a phone that played later */
  function keep() { if (!dirty) return; g.keep(dirty === 1 ? lastMove || now() : now()); keptAt = save.boardAt(id); dirty = 0; soon(); }
  const kind = { id, kind: lib ? 'library' : 'daily', level: lib ? 'library' : level }; let begun = g.status !== 'new';
  function began() { if (!begun && g.status === 'playing') { begun = true; count('start', kind); } const h = g.hintEnd(); if (h) count('hint', { ...kind, tech: h[0], stage: h[1], how: h[2] }); }
  function digit(d, how = -1) { if (!g.digit(d, how, now())) { paint(); return; } el.bulb.classList.remove('glow'); moved(true); }
  function pause(on) { if (g.finished || g.paused === on) return; g.paused = on; if (on) { closeMenu(); if (!dirty && g.status === 'playing') dirty = 1; keep(); write(); } face(); paint(); }
  function setTool(m) { g.tool = m; paint(); }
  const tools = () => expert() ? [0, 1, 2, 3] : [0, 2];
  const cycle = k => { const l = tools(), i = Math.max(0, l.indexOf(g.tool)); setTool(l[(i + k + l.length) % l.length]); };
  function turnExpert(on) { set('expert', on); S = prefs(); if (!on) { many = false; if (g.tool === 1 || g.tool === 3) g.tool = 0; quiet(); } build(); place(); paint(); if (on && !told()) note(t('expertOn'), t('turnOff'), () => turnExpert(false)); }

  /* ================= the line: short notes, the check's result ================= */
  let noteTimer = 0;
  /** the line about expert mode is for the first time only */
  function told() { let x = toldNow; toldNow = true; try { x ||= !!localStorage.getItem('tori-xp-told'); localStorage.setItem('tori-xp-told', '1'); } catch { } return x; }
  function note(s, act, f) { clearTimeout(noteTimer); el.say.innerHTML = esc(s) + (act ? ` <button class="lk">${esc(act)}</button>` : ''); el.say.classList.add('on'); if (act) $('button', el.say).onclick = f; noteTimer = setTimeout(quiet, act ? 6000 : 2200); }
  const quiet = () => { clearTimeout(noteTimer); el.say.classList.remove('on'); el.say.dataset.check = ''; };
  function marks(n) { clearTimeout(noteTimer); if (!n) return note(t('allGood')); el.say.dataset.check = 1; el.say.innerHTML = `<b>${esc(n === 1 ? t('mistake1') : t('mistakesN', { n: ar ? save.arCount(n, 'mistake') : n }))}</b><button class="ib" aria-label="${t('hideMarks')}">${icon('x', 18)}</button>`; el.say.classList.add('on'); $('button', el.say).onclick = () => { g.hideMarks(); quiet(); paint(); }; }
  function clearMarksNote() { if (el.say.dataset.check) { const n = g.marked(); n ? marks(n) : quiet(); } }

  /* ================= the hint card, Tori's note, tips: one card, one place ================= */
  function card() {
    const h = g.hintJson(ar), sl = h ? null : g.slipJson(ar), tp = h || sl ? null : g.tipJson(ar), key = (h || sl || tp || '') + ar + tight;
    if (key === cardKey) return; cardKey = key; const tell = s => { if (el.sr.textContent !== s) el.sr.textContent = s; };
    root.classList.toggle('carded', !!(h || sl || tp)); el.bulb.classList.toggle('on', !!(h || sl || tp)); el.bulb.setAttribute('aria-expanded', !!(h || sl || tp));
    if (!h && !sl && !tp) { el.card.hidden = true; root.classList.remove('over'); tell(''); tori(null); return; }
    let name, pages, cur = 0, btns, bars = '', pose = 'point', close = 'closeHint';
    const b = (a, k, main) => `<button class="btn ${main ? 'ink go' : ''}" data-c="${a}">${t(k)}</button>`;
    if (h) {
      const x = JSON.parse(h); name = x.name || t('tori'); cur = x.cur;
      if (x.line) { pages = [[x.line]]; name = null; btns = ''; }
      else { pages = x.pages; if (!x.dead) { btns = (cur ? `<button class="btn sq" data-c="s${cur}" aria-label="${t('prevStep')}">${icon('back', 20)}</button>` : '') + b('x', 'gotIt') + (cur === 0 ? b('s2', 'why', 1) : cur === 1 ? b('s3', 'showMe', 1) : b('apply', { place: 'place', clear: 'clearThem', showme: 'showMe', next: 'nextHint' }[x.apply], 1)); bars = `<span class="bars">${[0, 1, 2].map(k => `<button data-c="s${k + 1}" ${k > x.max ? 'disabled' : ''} class="${k === cur ? 'at' : k < x.max ? 'was' : ''}" aria-label="${t('stepN', { n: k + 1 })}"><i></i></button>`).join('')}</span>`; } else btns = ''; }
      pose = x.dead ? (x.kind === 'invalid' ? 'surprised' : 'stand') : ['point', 'think', 'happy'][cur];
    } else if (sl) { const x = JSON.parse(sl); name = t('tori'); cur = x.stage - 1; pages = x.lines.map(l => [l]); btns = b('look', 'illLook') + (x.stage < 3 ? b('slip', x.stage === 1 ? 'where' : 'showMe', 1) : b('clear', 'clearIt', 1)); pose = 'surprised'; close = 'close'; }
    else { const x = JSON.parse(tp); name = t('tip'); pages = [[x.title ? `\u0001${x.title}` : '', x.body].filter(Boolean)]; btns = (x.kind === 'guess' ? b('erase', 'eraseIt') : x.kind === 'stuck' ? b('hint', 'showStep') : '') + b('got', 'ok', 1); bars = `<button class="lk nv" data-c="never">${t('never')}</button>`; pose = 'think'; close = 'closeTip'; }
    const words = pages.map((p, k) => `<div class="pg ${k === cur ? 'on' : ''}" ${k === cur ? '' : 'aria-hidden="true"'}>${p.map((l, n) => l[0] === '\u0001' ? `<p><b>${marked(l.slice(1))}</b></p>` : `<p>${tight && !n && h && name && name !== t('tori') ? `<b>${esc(name)}.</b> ` : ''}${marked(l)}</p>`).join('')}</div>`).join('');
    const x = `<button class="ib cx" data-c="${sl ? 'look' : tp ? 'got' : 'x'}" aria-label="${t(close)}">${icon('x', 20)}</button>`, one = h && !name;
    el.card.className = `card${one ? ' one' : ''}${tight ? ' tight' : ''}`; el.card.dir = ar ? 'rtl' : 'ltr';
    el.card.innerHTML = one ? `<i class="lamp">${icon('bulb', 22)}</i><div class="words">${words}</div>${x}` : `<div class="words" tabindex="-1">${words}</div>${tight ? `<div class="bt">${btns}${x}</div>` : `${btns ? `<div class="bt">${btns}</div>` : ''}<div class="ft"><i class="lamp">${icon('bulb', 22)}</i><b class="nm">${esc(name)}</b>${bars}${x}</div>`}`;
    el.card.hidden = false;
    if (el.card.dataset.up !== '1') { el.card.dataset.up = 1; if (!still.matches) el.card.animate([{ opacity: 0, transform: 'translateY(14px) scale(.98)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.2,0,0,1)' }); }
    const w = $('.words', el.card); w.classList.remove('own', 'fine'); for (const k of ['own', 'fine']) if (w.scrollHeight > w.clientHeight + 1) w.classList.add(k); const fade = () => w.classList.toggle('on', w.scrollHeight - w.scrollTop - w.clientHeight > 4); w.onscroll = fade; fade();
    if (over) root.classList.toggle('over', el.card.offsetHeight > space); tori(one ? null : pose);
    tell([name && name !== t('tori') ? name + '.' : '', ...pages[cur].map(l => plain(l.replace('\u0001', '')) + (l[0] === '\u0001' ? '.' : ''))].filter(Boolean).join(' '));
  }
  /** the step he is on, one quiet line over the bulb; it opens to its words */
  function teach() {
    const full = blocked && !heard && !ended && el.card.hidden, j = full || g.hinting || !el.card.hidden || ended || space < 96 ? null : g.teachJson(ar), k = full ? 'full' + ar : (j || '') + teachOpen; if (k === teachKey) return;
    // the browser keeps nothing: said here, over the keys, until he has read it
    if (full) { teachKey = k; el.tch.hidden = false; el.tch.dir = ar ? 'rtl' : 'ltr'; el.tch.innerHTML = `<div class="full" role="alert"><p>${t('noSave')}</p><button class="ib" data-t="heard" aria-label="${t('close')}">${icon('x', 18)}</button></div>`; return; } teachKey = k; el.tch.hidden = !j; if (!j) return; const x = JSON.parse(j);
    el.tch.dir = ar ? 'rtl' : 'ltr'; el.tch.innerHTML = `${teachOpen ? `<div class="tw"><b>${esc(x.title)}</b>${space > 230 ? `<p>${esc(x.body)}</p>` : ''}<button class="lk" data-t="off">${t('teachOff')}</button></div>` : ''}<button class="tl" data-t="open" aria-expanded="${teachOpen}"><i></i><span>${esc(x.line)}</span>${icon('chev', 16)}</button>`;
  }
  el.tch.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; if (b.dataset.t === 'heard') heard = true; else if (b.dataset.t === 'off') { g.teachOff(); set('teach', prefs().teach); teachOpen = false; } else teachOpen = !teachOpen; paint(); });
  /** he stands on the card's own edge, only when the paper above it has room for all of him (identity.md §10) */
  function tori(pose) {
    if (!pose) { el.card.dataset.up = ''; bird?.gone(); bird = null; return; }
    const free = space - el.card.offsetHeight, size = Math.min(54 * (parseFloat(root.style.getPropertyValue('--z')) || 1), Math.max(36, Math.min(free / 1.36, board.s / board.dpr * 1.15)));
    if (free < size * 1.35) { bird?.gone(); bird = null; return; }
    el.perch.style.bottom = el.card.offsetHeight + 'px'; el.perch.style.insetInlineEnd = '34px';
    if (!bird) { bird = new Bird(el.perch, { size, pose: 'stand', face: ar ? -1 : 1 }); if (!still.matches) bird.el.animate([{ opacity: 0, transform: 'translateY(-10px)' }, { opacity: 1, transform: 'none' }], { duration: 220, delay: 120, fill: 'backwards', easing: 'cubic-bezier(.3,0,1,1)' }); setTimeout(() => bird?.pose(pose), 260); }
    else if (bird.at !== pose) bird.pose(pose);
  }
  el.card.addEventListener('click', e => {
    const c = e.target.closest('[data-c]')?.dataset.c; if (!c) return;
    if (c[0] === 's' && c[1] > 0) { g.hintStep(+c[1]); keep(); return paint(); }
    if (c === 'x') { g.closeHint(); return paint(); } if (c === 'apply') { g.applyHint(now()); return moved(true); }
    if (c === 'slip') { g.slipNext(); return paint(); } if (c === 'look') { g.slipClose(); return paint(); } if (c === 'clear') return moved(g.slipClear(now()));
    g.tipClose(c, now()); soon(); if (c === 'erase' || c === 'hint') { dirty = true; keep(); } paint();
  });
  function hint() { if (g.finished || g.paused) return; closeMenu(); el.bulb.classList.remove('glow'); if (stuck) { stuck = false; if (g.stuckShow()) { soon(); return paint(); } } if (g.tipJson(ar)) g.tipClose('x', now()); g.hint(now()); dirty = true; keep(); paint(); }

  /* ================= the ⋯ menu ================= */
  const items = () => { const l = [['checkOne', 'checkOne'], ['checkAll', 'checks'], ['revealCell', 'eye'], ['revealAll', 'grid']]; if (expert()) l.push(['clearColours', 'many'], ['clearMarks', 'eraser']); l.push(['restart', 'restart'], ['expert', null, expert()]); if (hover.matches) l.push(['keys', 'keys']); l.push(['settings', 'sliders']); return l; };
  function openMenu() { el.menu.innerHTML = items().map(([k, i, on]) => `<button role="${i ? 'menuitem' : 'menuitemcheckbox'}" ${i ? '' : `aria-checked="${on}"`} data-m="${k}">${i ? icon(i, 20) : `<i class="tick">${on ? icon('check', 14) : ''}</i>`}<span>${t(k)}</span>${k === 'keys' ? '<kbd>?</kbd>' : ''}</button>`).join(''); el.menu.hidden = false; root.classList.add('menued'); el.more.setAttribute('aria-expanded', true); $('button', el.menu).focus(); }
  function closeMenu() { if (el.menu.hidden) return false; el.menu.hidden = true; root.classList.remove('menued'); el.more.setAttribute('aria-expanded', false); return true; }
  // left by any way, it closes
  el.menu.addEventListener('focusout', e => { const to = e.relatedTarget; if (to && !el.menu.contains(to) && to !== el.more) closeMenu(); });
  el.menu.addEventListener('click', async e => {
    const k = e.target.closest('[data-m]')?.dataset.m; if (!k) return; closeMenu(); board.focus(g.selected);
    if (k === 'checkOne') { const r = g.checkCell(now()); note(t(r < 0 ? 'pickYours' : r ? 'right' : 'notRight')); dirty = true; keep(); paint(); }
    if (k === 'checkAll') { const n = g.check(now()); dirty = true; keep(); marks(n); paint(); }
    if (k === 'revealCell') moved(g.revealCell(now()));
    if (k === 'revealAll' && await ask(t('askReveal'), t('askRevealSub'), t('doReveal'))) { g.revealAll(now()); dirty = true; keep(); write(); count('reveal', { ...kind, sec: Math.round(g.elapsed() / 1000) }); paint(); end(null, true); }
    if (k === 'restart' && await ask(t('askRestart'), t('askRestartSub'), t('doRestart'))) { g.restart(now()); dirty = true; keep(); quiet(); clock(); paint(); }
    if (k === 'clearColours') moved(g.clearColours(now())); if (k === 'clearMarks') moved(g.clearMarks(now()));
    if (k === 'expert') turnExpert(!expert()); if (k === 'keys') keysSheet(); if (k === 'settings') go('settings');
  });

  /* ================= solved ================= */
  async function solved(f) {
    ended = true; keptAt = save.boardAt(id); write(); sync(true); count('finish', { ...kind, sec: Math.round(f.ms / 1000), hints: f.hints, reveals: f.reveals, checks: f.checks, mistakes: f.mistakes, undos: f.undos, found: f.found, hinted: f.hinted }); quiet(); const last = g.selected; g.pickNone(); paint(); root.classList.add('won'); clock();
    const draw = ms => board.draw(g.view(isDark()), { dark: isDark(), expert: expert(), plain: true, wave: ms });
    if (!still.matches) { await wait(130); if (!alive) return; const w = board.ripple(last < 0 ? 40 : last, draw); await wait(620); if (!alive) return; end(f); await w; } else end(f);
  }
  /** everything he should see fits: first the lines go closer, then what matters least goes */
  function fit() {
    const e = $('.er', el.end), tall = () => e.scrollHeight > e.clientHeight + 1; el.end.classList.remove('snug');
    for (const f of [() => $('.days', el.end)?.remove(), () => el.end.classList.add('snug'), () => $('.phoneline', el.end)?.remove(), () => $('.er>p:not(.aw)', el.end)?.remove()]) if (tall()) f();
  }
  function end(f, revealed) {
    ended = true; face(); const today = save.today(), n = JSON.parse(g.numbers(now())), T = JSON.parse(save.todayJson(today)), ok = g.status === 'completed', help = n.hints + n.reveals + n.checks, hard = f && (n.mistakes > 2 || n.ms > 15 * 60e3 || level === 'hard');
    const other = lib ? null : LEVELS.find(l => l !== level && save.statusOf(`${date}-${l}`) !== 'completed' && LEVELS.indexOf(l) > LEVELS.indexOf(level)) || LEVELS.find(l => l !== level && save.statusOf(`${date}-${l}`) !== 'completed');
    const m = id.match(/^lib-(.+)-(\d+)$/), nx = m && +m[2] < 20 ? [`play/lib-${m[1]}-${+m[2] + 1}`, t('next', { t: t('puzzleN', { n: +m[2] + 1 }) })] : other ? [`play/${date}-${other}`, t('next', { t: t(other) })] : ['library', t('library')];
    const sub = !ok ? t('askRevealSub') : lib ? t('libDone') : !help && !n.mistakes ? t('flawless') : !help ? t('clean') : t('helped');
    const st = (k, v) => `<li><span>${t(k)}</span><b>${esc(v)}</b></li>`;
    el.end.dir = ar ? 'rtl' : 'ltr'; el.end.className = 'end' + (ok ? ' or' : '');
    el.end.innerHTML = `<i class="perch top"></i><div class="er"><h2>${ok ? t('solvedIn', { t: save.clock(n.ms) }) : t('revealed')}</h2><p>${esc(sub)}</p>
<div class="on"><i class="perch"></i></div><ul class="st">${st('mistakes', n.mistakes)}${st('help', help || t('none'))}${T.streak ? st('streak', T.streak === 1 ? t('dayOne') : T.streak) : ''}</ul>${ok && !lib ? dayRow(JSON.parse(save.lastDays(today, 7)), true) : ''}
${(f?.earned || []).slice(0, 2).map(a => `<p class="aw">${icon('spark', 18)}${esc(t('newAward', { t: two(a) }))}</p>`).join('')}</div>
<div class="eb"><button class="btn" data-e="today">${t('finish')}</button>${ok && !lib ? `<button class="btn sq" data-e="send" aria-label="${t('sendDay')}">${icon('out')}</button>` : ''}<button class="btn ink go" data-e="${nx[0]}">${nx[1]}</button></div>${ok && !APPLE ? `<a class="lk phoneline" href="${ar ? STORE + 'ar' : STORE + 'en'}" target="_blank" rel="noopener">${t('onPhone')}</a>` : ''}`;
    el.end.hidden = false; root.classList.add('ended'); place(); fit(); paint(); if (S.timer) clock();
    const low = root.matches('.low,.side:not(.big)'), size = low ? 40 : Math.min(76, Math.max(46, el.end.clientWidth * (big ? .17 : .115))), b = new Bird($(low ? '.on .perch' : '.perch.top', el.end), { size, pose: ok ? 'stand' : 'oops', face: ar ? -1 : 1, idle: true }); bird = null;
    if (ok && f) { if (!still.matches) el.end.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' }); await0(); }
    else if (ok) b.pose('proud', true);
    async function await0() { await wait(still.matches ? 0 : 440); if (!alive) return; if (!hard) { b.pose('happy'); await b.nod(); await wait(900); if (alive) b.pose('proud'); } else { b.pose('surprised'); await wait(380); b.pose('cheer'); b.flap(4); await b.hop(9); await b.hop(9); await wait(500); if (alive) b.pose('proud'); } }
    if (f) $('.go', el.end).focus({ preventScroll: true });
  }
  el.end.addEventListener('click', e => { const k = e.target.closest('[data-e]')?.dataset.e; if (!k) return; if (k === 'send') return sendText(save.dayText(date, save.today(), ar)); go(k); });

  /* ================= building the pad, placing everything ================= */
  function build() {
    const key = (d, h, a = '') => `<button class="k ${a}" ${d}>${h}</button>`, dg = d => key(`data-d="${d}"`, `<span>${d}</span><i></i>`), act = (a, i, l) => key(`data-a="${a}" aria-label="${t(l)}"`, icon(i, 24), 'ac');
    el.pad.innerHTML = big ? [1, 2, 3, 4, 5, 6, 7, 8, 9].map(dg).join('') + act('undo', 'undo', 'undo') + act('redo', 'redo', 'redo') + act('erase', 'backspace', 'erase')
      : (expert() ? act('many', 'many', 'many') : act('notes', 'pencil', 'notes')) + [1, 2, 3, 4, 5].map(dg).join('') + act('undo', 'undo', 'undo') + [6, 7, 8, 9].map(dg).join('') + act('erase', 'backspace', 'erase');
    const names = ['digit', 'corner', expert() ? 'centre' : 'notes', 'colour']; el.modes.innerHTML = tools().map(m => `<button role="radio" data-m="${m}">${t(names[m])}</button>`).join('');
    el.modes.style.setProperty('--n', tools().length);
  }
  function place() {
    const W = root.clientWidth, H = root.clientHeight, dpr = devicePixelRatio || 1, even = v => Math.floor(v * dpr / 2) * 2 / dpr, ex = expert();
    const phoneUp = W < 600 && H > W, short = H < 700, tiny = phoneUp && H < 620;
    // upright: the title 3u (2u on a short screen), nine cells, the bulb line, two rows of keys and the card's least room
    const head0 = c => phoneUp ? Math.max(tiny ? 42 : short ? 44 : 50, c * (short ? 1 : 1.35)) + (ar && short ? 6 : 0) : 64;
    let cUp = even(Math.min(W / (phoneUp ? 10 : 9.7), (H - (tiny ? 306 + (ar ? 6 : 0) + (S.hand !== 'both' && !ended ? 16 : 0) : phoneUp ? 50 + 40 + 100 + 84 + (short && S.hand !== 'both' && !ended ? 50 : 0) : 64 + 52 + 150 + 176)) / 9.15));
    const edge = W > 1000 ? 28 : 12, gap = W > 1000 ? 36 : 20, colMin = 300, cSide = even(Math.min((H - (H < 560 ? 12 : 40)) / 9.13, (W - colMin - gap - edge * 2) / 9.13));
    const z = W >= 1600 ? Math.min(1.45, W / 1440) : 1; root.style.setProperty('--z', z);
    const side = W > H * .95 && cSide >= cUp * .96, c = side ? cSide : cUp, u = c / 2; board.size(Math.round(c * dpr), dpr);
    const f = board.f / dpr, B = board.n / dpr, wasBig = big; big = side && H >= 560;
    root.className = `playv ${side ? 'side' : 'stack'}${big ? ' big' : ''}${big && z > 1 ? ' xl' : ''}${phoneUp ? ' phone' : ''}${tiny ? ' tiny' : ''}${ex ? ' xp' : ''}${/ (won|ended|carded|menued)/g.test(' ' + root.className) ? root.className.match(/\b(won|ended|carded|menued)\b/g).map(x => ' ' + x).join('') : ''}`;
    if (wasBig !== big || !el.pad.children.length) build();
    const box = (e, x, y, w, h) => { e.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`; };
    let bx, by, cx, cw, top, bottom, head, line, modes = big || ex ? (big ? Math.round(48 * z) : Math.max(40, Math.min(50, c))) : 0, g1 = tiny ? 6 : 10, padH;
    const px = v => Math.round(v * dpr) / dpr;
    if (side) {
      cw = px(Math.min(W - B - gap - edge * 2, big ? 440 * z : Math.max(300, Math.min(420, B)))); bx = px((W - B - gap - cw) / 2); by = px((H - B) / 2); cx = bx + B + gap; top = by; bottom = by + B; head = big ? px(56 * z) : 44; line = big ? px(48 * z) : 40;
      const left = B - head - line - modes - g1 * (modes ? 4 : 3);
      padH = big ? px(Math.max(48 * 4, Math.min(88 * 4 * z, left - 200 * z))) : px(Math.max(92, Math.min(112, left - 110)));
    } else {
      bx = px((W - B) / 2); cx = phoneUp ? bx : bx; cw = B; head = px(head0(c)); line = Math.max(40, Math.min(52, px(c))); bottom = H - (tiny ? 6 : phoneUp ? 10 : 20); top = 0; by = head;
      const left = bottom - by - B - line - modes - g1 * (modes ? 3 : 2);
      padH = tiny ? 92 : px(Math.max(phoneUp && short ? 92 : 96, Math.min(c * (phoneUp ? 4 : 3.2), left - (phoneUp && short ? 116 : short ? 84 : 120))));
    }
    const deckH = line + padH + modes + g1 * (modes ? 2 : 1), hand = !side && phoneUp && S.hand !== 'both' && !ended; let ry, rh, dy = bottom - deckH;
    if (hand) { by = px(dy - B - 6); ry = 4; rh = by - 12; space = by - head - 8; } else if (side) { ry = top + head + g1; rh = dy - ry; } else { ry = by + B + g1; rh = dy - ry; }
    // the card lies over the bulb line, its ✕ where the bulb stood (in one hand it stays above the board)
    const ch = hand ? rh : rh + line; over = hand; if (!hand) space = ch; tight = ch < 208;
    box(el.head, side ? cx : 0, side ? top : 0, side ? cw : W, head); el.head.style.paddingInline = side ? 0 : Math.max(6, bx - 10) + 'px'; el.head.dir = ar ? 'rtl' : 'ltr';
    el.bd.style.left = bx + 'px'; el.bd.style.top = by + 'px'; box(el.stop, bx, by, B, B); box(el.room, cx, ry, cw, ch); el.tch.style.maxHeight = (hand ? rh : rh - 6) + 'px'; teachKey = ''; box(el.deck, cx, dy, cw, deckH);
    root.classList.toggle('hand', hand); const left = hand && S.hand === 'left', low = hand && !ex; root.classList.toggle('left', left);
    // one hand: the clock and the ⋯ come down to the thumb's end of the board, the ⋯ outermost (Play.kt ctlUp)
    el.thumb.hidden = !low; if (low) { el.thumb.append(...(left ? [el.more, el.clock] : [el.clock, el.more])); box(el.thumb, bx, by - 46, B, 44); } else if (el.more.parentElement === el.thumb) { el.head.insertBefore(el.clock, q('.kb')); el.head.append(el.more); } el.deck.style.gridTemplateRows = `${line}px ${modes ? modes + 'px ' : ''}${padH}px`; el.deck.style.rowGap = g1 + 'px'; el.modes.hidden = !modes; el.modes.dir = ar ? 'rtl' : 'ltr';
    const kw = cw / (big ? 3 : 6), kh = padH / (big ? 4 : 2); el.pad.style.setProperty('--kd', (big ? Math.min(kh * .46, kw * .5) : Math.min(kw * .483 * Math.max(1, Math.min(1.2, kh / kw)), kh * .62)) + 'px');
    if (side) { box(el.end, cx, 0, cw, 0); el.end.style.top = 'auto'; el.end.style.height = 'auto'; el.end.style.bottom = H - bottom + 'px'; el.end.style.maxHeight = B - head + 'px'; el.end.style.minHeight = big ? B * .46 + 'px' : B - head + 'px'; } else { const under = H - by - B, y = by + B + (under > 400 ? (phoneUp ? 66 : 96) : 14); root.classList.toggle('low', under <= 400); box(el.end, 0, y, W, H - y); el.end.style.paddingInline = (tiny ? 16 : Math.max(16, bx)) + 'px'; }
    if (!side) el.end.style.maxHeight = 'none'; const mw = side ? cw : Math.min(6 * c + f * 2, 300); box(el.menu, side ? cx : (hand ? left : ar) ? bx : bx + B - mw, side ? top + head + 4 : by, mw, 0); el.menu.style.height = 'auto'; el.menu.style.minHeight = side ? 0 : B + 'px'; el.menu.style.maxHeight = (side ? B - head - 4 : H - by - 8) + 'px'; el.menu.dir = ar ? 'rtl' : 'ltr';
    el.paper.style.backgroundSize = `${u}px ${u}px`; el.paper.style.backgroundPosition = `${bx + f}px ${by + f}px`; root.style.setProperty('--c', c + 'px');
    cardKey = '';
  }

  /* ================= keys ================= */
  const MOVE = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1, w: -9, s: 9, a: -1, d: 1 };
  function onKey(e) {
    if (!alive || document.querySelector('dialog[open]')) return; const a = document.activeElement, field = a && /INPUT|TEXTAREA|SELECT/.test(a.tagName); if (field) return;
    const mod = e.ctrlKey || e.metaKey, k = e.key.length === 1 ? (/[a-z]/i.test(e.key) ? e.key.toLowerCase() : /^Key/.test(e.code) ? e.code.slice(3).toLowerCase() : e.key) : e.key;
    const take = () => { e.preventDefault(); root.classList.add('kbd'); };
    if (k === 'Escape') { if (closeMenu()) { take(); return board.focus(g.selected); } if (g.hinting) { take(); g.closeHint(); return paint(); } if (g.slipJson(false)) { g.slipClose(); return paint(); } if (g.tipJson(false)) { g.tipClose('x', now()); return paint(); } return; }
    if (!el.menu.hidden) { if (k === 'Tab') { closeMenu(); el.more.focus(); return; } if (k === 'ArrowDown' || k === 'ArrowUp') { take(); const l = [...el.menu.children], i = l.indexOf(a); l[(i + (k === 'ArrowDown' ? 1 : -1) + l.length) % l.length].focus(); } return; }
    if (k === '?' || (e.shiftKey && e.code === 'Slash')) { take(); return keysSheet(); }
    // a button he reached with Tab keeps Space and Enter for itself
    const onBtn = a?.tagName === 'BUTTON' && a.matches(':focus-visible'); if (onBtn && (k === ' ' || k === 'Enter')) return;
    if (ended || g.finished) return; if (e.altKey) return;
    if (k === 'p' && !mod) { take(); return pause(!g.paused); }
    if (g.paused) { if (k === ' ' || k === 'Enter') { take(); pause(false); } return; }
    // digits by place, so Shift and every layout work; Shift turns a number pad's digit into a move, so NumLock tells them apart
    const m = /^(?:Digit|Numpad)([0-9])$/.exec(e.code), pad = m && e.code[0] === 'N', shiftPad = pad && !/^[0-9]$/.test(k) && e.getModifierState('NumLock');
    if (m && (!pad || /^[0-9]$/.test(k) || shiftPad)) {
      take(); const d = +m[1], sh = e.shiftKey || shiftPad; if (!d) return moved(g.erase(now()));
      const how = mod && sh ? 3 : mod ? 2 : sh ? 1 : -1; if ((how === 1 || how === 3) && !expert()) turnExpert(true); return digit(d, how);
    }
    if (mod && k === 'z') { take(); return moved(e.shiftKey ? g.redo(now()) : g.undo(now())); } if (mod && k === 'y') { take(); return moved(g.redo(now())); }
    if (mod && k === 'a') { take(); e.shiftKey ? g.pickNone() : g.pickAll(); return paint(); }
    const dir = MOVE[k]; if (dir && !(mod && k.length === 1)) {
      take(); let s = g.selected; if (s < 0) { g.select(40); return paint(40); }
      const r = Math.floor(s / 9), c = s % 9, to = Math.abs(dir) === 9 ? ((r + dir / 9 + 9) % 9) * 9 + c : r * 9 + (c + dir + 9) % 9;
      if (mod || e.shiftKey) g.pick(to, true); else g.select(to); return paint(to);
    }
    if (mod) { if (k === ' ') { take(); cycle(-1); } return; }
    if (k === ' ' || k === 'PageDown') { take(); return cycle(1); } if (k === 'PageUp') { take(); return cycle(-1); }
    if (k === 'Backspace' || k === 'Delete') { take(); return moved(g.erase(now())); }
    if (k === 'h') { take(); return hint(); } if (k === 'Enter') { const b = $('.go', el.card); if (b && !el.card.hidden) { take(); b.click(); } return; }
    const tl = { z: 0, x: 1, c: 2, v: 3 }[k]; if (tl !== undefined) { take(); if (tl % 2 && !expert()) turnExpert(true); return setTool(tl); }
  }
  const hold = e => { if (!expert() || ended) return; const h = (e.ctrlKey || e.metaKey) && e.shiftKey ? 3 : e.shiftKey ? 1 : e.ctrlKey || e.metaKey ? 2 : -1; if (h !== held) { held = h; paint(); } };

  const loose = () => { if (held !== -1) { held = -1; paint(); } };

  /* ================= listening ================= */
  root.onclick = e => {
    const b = e.target.closest('button'); if (!el.menu.hidden && !e.target.closest('.menu,[data-a=menu]')) closeMenu(); if (!b || !root.contains(b)) return;
    if (b.dataset.d) return digit(+b.dataset.d, held); if (b.dataset.m && b.parentElement === el.modes) return setTool(+b.dataset.m);
    switch (b.dataset.a) {
      case 'back': return go(lib ? 'library' : 'today'); case 'pause': return pause(!g.paused); case 'menu': return el.menu.hidden ? (pause(false), openMenu()) : closeMenu(); case 'keys': return keysSheet(); case 'hint': return hint();
      case 'undo': return moved(g.undo(now())); case 'redo': return moved(g.redo(now())); case 'erase': return moved(g.erase(now())); case 'notes': return setTool(g.tool === 2 ? 0 : 2); case 'many': many = !many; if (!many) g.select(g.selected); return paint();
    }
  };
  // the keyboard stays on the board while the mouse presses keys and buttons
  const stay = e => { if (e.target.closest('button') && !e.target.closest('.menu')) e.preventDefault(); }; el.deck.addEventListener('mousedown', stay); el.room.addEventListener('mousedown', stay);
  const mouse = () => root.classList.remove('kbd');
  const resize = () => { place(); if (ended) fit(); paint(); }, hide = () => { if (document.hidden) { if (g.status === 'playing' && !g.finished) { pause(true); } } };
  addEventListener('keydown', onKey); addEventListener('keydown', hold); addEventListener('keyup', hold); addEventListener('blur', loose); addEventListener('pointerdown', mouse); addEventListener('resize', resize); document.addEventListener('visibilitychange', hide);
  const leave = () => { if (g.status === 'playing') { if (!dirty) dirty = 1; keep(); write(); } }; addEventListener('pagehide', leave);
  const off = onNews(() => { S = prefs(); if (save.boardAt(id) > keptAt) { const tool = g.tool; g = new ToriGame(save, id); g.tool = tool; keptAt = save.boardAt(id); if (g.finished && !ended) { paint(); return end(null); } } clock(); paint(); });
  let full = blocked; const offFull = onWrite(() => { if (blocked !== full) { full = blocked; heard = false; paint(); } });
  let last = performance.now(), sec = 0, five = 0, save20 = 0, stuck = false;
  const beat = setInterval(() => {
    const n = performance.now(), dt = Math.min(1500, n - last); last = n; if (document.hidden || g.finished) return; g.tick(dt); clock();
    if (g.status !== 'playing' || g.paused) return;
    if ((sec += dt) >= 1000) { if (g.slipCheck(sec)) paint(); sec = 0; }
    if ((five += dt) >= 5000) { five = 0; if (!stuck && !stuckHere && g.stuckLook(stuckHere)) { stuck = stuckHere = true; el.bulb.classList.add('glow'); } }
    if ((save20 += dt) >= 20000) { save20 = 0; if (document.hasFocus()) { pull(); if (!dirty) dirty = 1; keep(); } }
  }, 250);
  place(); face(); clock(); sync();
  if (g.finished) { g.pickNone(); root.classList.add('won'); paint(); end(null, g.status === 'revealed'); } else { paint(); board.focus(g.selected); if (g.openingTip()) { soon(); paint(); } }
  document.getElementById('view').game = () => g; // for the tests
  return () => { alive = false; clearInterval(beat); off(); leave(); bird?.gone(); removeEventListener('keydown', onKey); removeEventListener('keydown', hold); removeEventListener('keyup', hold); removeEventListener('blur', loose); offFull(); removeEventListener('pointerdown', mouse); removeEventListener('resize', resize); removeEventListener('pagehide', leave); document.removeEventListener('visibilitychange', hide); root.onclick = null; root.innerHTML = ''; root.className = ''; };
}
