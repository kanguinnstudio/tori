/* Settings (App.kt PrefsScreen), in the app's own words. One page: the choices people change while they play come first. */
import { save, set, prefs, onNews } from './store.js';
import { t, ar, esc } from './words.js';
import { on as canSync, state, onState, session, signIn, signOut } from './cloud.js';
import { icon } from './icons.js';
import { redraw } from './parts.js';
export function openSettings(root, go, look) {
  function draw() {
    const S = prefs(), one = (k, v, l, w) => `<div class="seg" role="radiogroup" aria-label="${t(w)}" style="--n:${l.length}">${l.map(([x, w]) => `<button role="radio" aria-checked="${x === v}" tabindex="${x === v ? 0 : -1}" data-k="${k}" data-v="${x}">${w}</button>`).join('')}</div>`;
    const sw = (k, on, w, sub) => `<button class="sw" role="switch" aria-checked="${on}" data-k="${k}"><span>${t(w)}${sub ? `<small>${t(sub)}</small>` : ''}</span><i></i></button>`, sub = k => `<p class="note">${t(k)}</p>`, h = k => `<h2>${t(k)}</h2>`;
    const rows = (k, v, l) => `<div class="box" role="radiogroup" aria-label="${t('toriHelp')}">${l.map(x => `<button class="sw rd" role="radio" aria-checked="${x === v}" tabindex="${x === v ? 0 : -1}" data-k="${k}" data-v="${x}"><i></i><span>${t('h_' + x)}<small>${t('hs_' + x)}</small></span></button>`).join('')}</div>`;
    const me = canSync ? session() : null, account = !canSync ? '' : `${h('account')}<div class="box acc">${me ? `<p><b>${icon('check', 18)}${t('signedIn')}</b><small>${t('progressSaved')}</small></p><div class="bt"><button class="btn" data-out>${t('signOut')}</button><a class="btn" href="${ar ? '/ar' : ''}/delete-account/">${t('deleteAcc')}</a></div>` : `<p><b>${t('syncTitle')}</b><small>${t('sync')}</small></p><button class="btn ink" data-in ${state === 'busy' ? 'disabled' : ''}>${t(state === 'busy' ? 'wait' : 'google')}</button>${state === 'failed' ? `<p class="bad" role="alert">${t('signFail')}</p>` : ''}`}</div>`;
    root.innerHTML = `<div class="col sets"><h1>${t('settings')}</h1>${account}
${h('look')}${one('theme', S.theme, ['system', 'light', 'dark'].map(x => [x, t(x)]), 'look')}${h('language')}${one('language', document.documentElement.lang, [['en', 'English'], ['ar', 'العربية']], 'language')}
${h('playing')}<div class="box">${sw('showTimer', S.timer, 'timer')}${sw('highlightSame', S.same, 'same')}${sw('highlightPeers', S.peers, 'peers')}${sw('autoNotes', S.autoNotes, 'clearNotes', 'clearSub')}</div>
<div class="phoneonly">${h('oneHand')}${one('hand', S.hand, ['both', 'left', 'right'].map(x => [x, t('hand_' + x)]), 'oneHand')}${sub('handSub')}</div>
${h('experts')}<div class="box">${sw('expert', S.expert, 'expert', 'expertSub')}</div>
${S.expert ? '' : `${h('wrong')}${one('mistakes', S.mistakes, ['gentle', 'always', 'off'].map(x => [x, t('m_' + x)]), 'wrong')}${sub('ms_' + S.mistakes)}
${h('toriHelp')}${one('hintMode', S.hintMode ? 'x' : '', [['', t('auto')], ['x', t('choose')]], 'toriHelp')}${S.hintMode ? '<div class="gap"></div>' + rows('hintMode', S.hintMode, ['steps', 'nudge', 'short', 'answer']) : sub('autoSub')}
${h('yourLevel')}${one('startLevel', S.level || 'new', ['new', 'some', 'pro'].map(x => [x, t('l_' + x)]), 'yourLevel')}${sub('levelSub')}
${h('learn')}<div class="box">${sw('tips', S.tips, 'tips', 'tipsSub')}</div><p class="lbl">${t('teach')}<small>${t('teachSub')}</small></p>${one('teach', S.teach, ['off', 'library', 'all'].map(x => [x, t('t_' + x)]), 'teach')}`}
<h2><label for="nm">${t('callYou')}</label></h2><input id="nm" class="box" maxlength="16" autocomplete="off" value="${esc(S.name)}"><p class="note end1">${t('promise')}</p></div>`;
    root.querySelector('#nm').onchange = e => { set('name', e.target.value); };
  }
  root.onclick = e => {
    if (e.target.closest('[data-in]')) return void signIn(); if (e.target.closest('[data-out]')) return signOut();
    const b = e.target.closest('[data-k]'); if (!b) return; const k = b.dataset.k; let v = b.dataset.v; const at = v; if (k === 'hintMode' && v === 'x') { if (prefs().hintMode) return; v = 'nudge'; }
    if (v !== undefined) set(k, v); else set(k, b.getAttribute('aria-checked') !== 'true'); if (k === 'theme' || k === 'language') look(); draw(); (root.querySelector(`[data-k="${k}"][data-v="${at}"]`) || root.querySelector(`[data-k="${k}"][aria-checked=true]`) || root.querySelector(`[data-k="${k}"]`))?.focus({ preventScroll: true });
  };
  // one stop for Tab in each group; the arrows go round its choices and choose, the way the eye reads them
  root.onkeydown = e => {
    const g = e.target.closest('[role=radio]')?.parentElement; if (!g || e.ctrlKey || e.metaKey || e.altKey) return; const l = [...g.children], i = l.indexOf(e.target.closest('[role=radio]')), f = ar ? -1 : 1;
    const to = { ArrowDown: i + 1, ArrowUp: i - 1, ArrowRight: i + f, ArrowLeft: i - f, Home: 0, End: l.length - 1 }[e.key]; if (to === undefined) return; e.preventDefault(); l[(to + l.length) % l.length].click();
  };
  const a = onState(draw), b = onNews(() => { if (document.activeElement?.id !== 'nm') redraw(root, draw); }); draw(); void save; void go; return () => { root.querySelector('#nm')?.blur(); a(); b(); root.onclick = root.onkeydown = null; };
}
