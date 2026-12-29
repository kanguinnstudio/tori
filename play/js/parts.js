/* Small shared parts: dialogs, the days as squares, sending the day as words */
import { t, ar, esc, LETTERS, dateLong } from './words.js';
import { icon } from './icons.js';
import { save } from './store.js';
function sheet(cls, html) {
  const d = document.createElement('dialog'); d.className = cls; d.dir = ar ? 'rtl' : 'ltr'; d.innerHTML = html; document.body.append(d);
  d.addEventListener('close', () => d.remove()); d.addEventListener('click', e => { if (e.target === d) d.close(); }); d.tabIndex = -1; d.setAttribute('aria-label', d.querySelector('h2')?.textContent || ''); d.showModal(); if (cls !== 'ask') d.focus(); return d;
}
/** the page's name takes the focus when the page changes, so the keyboard and a screen reader start there */
export function toTitle(root) { const h = root.querySelector('h1'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
/** redraws a page without dropping that focus */
export function redraw(root, f) { const at = root.querySelector('h1'), was = at && at === document.activeElement; f(); if (was) toTitle(root); }
/** a question with one way on and one way back */
export function ask(title, sub, yes, no = t('cancel')) {
  return new Promise(r => { const d = sheet('ask', `<h2>${esc(title)}</h2><p>${esc(sub)}</p><div class="bt"><button class="btn" value="">${esc(no)}</button><button class="btn ink" value="1">${esc(yes)}</button></div>`);
    d.querySelectorAll('.btn').forEach(b => b.onclick = () => d.close(b.value)); d.addEventListener('close', () => r(d.returnValue === '1')); });
}
/** a small window of its own, with a close */
export function box(html) { const d = sheet('win', `<button class="ib wx" aria-label="${t('close')}">${icon('x')}</button>${html}`); d.querySelector('.wx').onclick = () => d.close(); return d; }
/** the real puzzle, small: its own digits in grey, his in ink */
export function mini(id) {
  const p = JSON.parse(save.puzzleJson(id) || 'null'); if (!p) return ''; let v = p.givens; try { const b = JSON.parse(save.json()).boards?.[id]; if (b?.values?.length === 81) v = b.values; } catch { }
  let s = ''; for (let i = 0; i < 81; i++) if (v[i] !== '0') s += `<text x="${(i % 9) * 10 + 5}" y="${Math.floor(i / 9) * 10 + 7.6}"${p.givens[i] === '0' ? ' class="me"' : ''}>${v[i]}</text>`;
  const l = k => `M${k * 10} 0V90M0 ${k * 10}H90`; return `<svg class="mini" viewBox="-1 -1 92 92" aria-hidden="true"><rect class="mb" width="90" height="90"/><path class="mt" d="${[1, 2, 4, 5, 7, 8].map(l).join('')}"/><path class="mk2" d="${[3, 6].map(l).join('')}M0 0H90V90H0Z"/>${s}</svg>`;
}
const mac = /Mac|iPhone|iPad/.test(navigator.platform || ''), C = mac ? '⌘' : 'Ctrl', SH = mac ? '⇧' : 'Shift';
export function keysSheet() {
  if (document.querySelector('dialog[open]')) return;
  const k = s => s.split(' ').map(x => x === '|' ? `<em>${t('or')}</em>` : x === '+' || x === '–' ? `<em>${x}</em>` : /^[a-z]+$/.test(x) && x.length > 2 ? `<em>${t(x)}</em>` : `<kbd>${x === 'Space' ? t('space') : x}</kbd>`).join('');
  const g = (name, rows) => `<section><h3>${t(name)}</h3><dl>${rows.map(([a, b]) => `<div><dt dir="ltr">${k(a)}</dt><dd>${t(b)}</dd></div>`).join('')}</dl></section>`;
  // only keys that work here: Safari and Firefox may keep Ctrl/⌘ + digit for their tabs, a Mac keeps ⌘⇧ + digit for its
  // screenshots and Ctrl + Space for its languages. There the tool comes first, then the digit
  const chrome = /Chrom(e|ium)\//.test(navigator.userAgent);
  const d = sheet('keys', `<header><h2>${t('keys')}</h2><button class="ib" aria-label="${t('close')}">${icon('x')}</button></header><div class="kc">
${g('g_write', [['1 – 9', 'k_digit'], [`${SH} + 1 – 9`, 'k_corner'], [chrome ? `${C} + 1 – 9` : 'C then 1 – 9', 'k_centre'], [chrome && !mac ? `${C} + ${SH} + 1 – 9` : 'V then 1 – 9', 'k_colour'], [`${mac ? '⌫' : 'Backspace'} | 0`, 'k_erase'], [`${C} + Z | ${C} + ${mac ? SH + ' + Z' : 'Y'}`, 'k_undo']])}
${g('g_move', [['↑ ↓ ← → | W A S D', 'k_move'], [`${SH} + ↑ ↓ ← →`, 'k_many'], [`${C} + click`, 'k_add'], ['dblclick', 'k_same'], [`${C} + A | ${C} + ${SH} + A`, 'k_all']])}
${g('g_tools', [['Z X C V', 'k_tools'], [mac ? 'Space | PageUp' : `Space | ${C} + Space`, 'k_next'], ['H', 'k_hint'], ['Enter', 'k_enter'], ['P', 'pause'], ['?', 'k_list'], ['Esc', 'k_esc']])}</div>`);
  d.querySelector('.ib').onclick = () => d.close(); d.addEventListener('keydown', e => { if (e.key === '?') { e.preventDefault(); e.stopPropagation(); d.close(); } });
}
/** days as squares (App.kt WeekDay): played = ink, all three = ink with an orange centre, rested = the feather, today open = an outline */
export const dayMark = s => s === 'rested' ? icon('feather', 22) : `<i class="dm ${s}"></i>`;
export function dayRow(days, last) { return `<ol class="days">${days.map(d => `<li><span aria-hidden="true">${LETTERS[ar ? 1 : 0][new Date(d.day + 'T12:00:00').getDay()]}</span><span class="dq" role="img" aria-label="${esc(dateLong(d.day))}، ${t('s_' + d.state)}">${dayMark(d.state)}</span></li>`).join('')}</ol>`; }
let toastTimer = 0;
export function toast(s) { let e = document.querySelector('.toast'); if (!e) { e = document.createElement('p'); e.className = 'toast'; e.setAttribute('role', 'status'); document.body.append(e); } e.textContent = s; e.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => e.classList.remove('on'), 2400); }
export async function sendText(s) {
  if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ text: s }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(s); } catch { const a = document.createElement('textarea'); a.value = s; document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); }
  toast(t('copied'));
}
