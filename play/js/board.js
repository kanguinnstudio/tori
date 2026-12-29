/* The board (Android BoardView.kt, measure for measure) on one canvas, with a real grid of 81 named cells over it for the
   keyboard and screen readers. The black frame is outside the cells and drawn after the grey lines. It never mirrors. */
import { ar, t } from './words.js';
import { still } from './bird.js';
const LIGHT = { board: '#FFFFFF', bg: '#F4F3EF', thin: '#D9D6CF', ink: '#141414', ink2: '#3A3936', note: '#6B6862', given: '#77736C', acc: '#F26A1B', accText: '#B84A0C', onAcc: '#141414', sel: '#D2CEC4', same: '#E3E0D8', peer: '#F1EFEA', area: '#FEF1E7', dark: false };
const DARK = { board: '#2C2B28', bg: '#201F1D', thin: '#4A4844', ink: '#F1EFEA', ink2: '#CFCCC5', note: '#A8A59E', given: '#AEABA4', acc: '#FF7A33', accText: '#FF7A33', onAcc: '#141414', sel: '#57544E', same: '#45433F', peer: '#363431', area: '#45301F', dark: true };
export const TINTS = [['#DBDBDB', '#E4DCAB', '#CDE4B7', '#B6E9CC', '#A8E9E8', '#AFE4FE', '#C6DBFF', '#E1D2FF', '#F9CBE8'], ['#5C5B58', '#534B1E', '#3F512B', '#26553E', '#0F5555', '#1E5167', '#39496E', '#504268', '#623C55']];
// NoteGeom.kt: the band by the cell's edge belongs to the marks, the inner square to the notes
const IN = .11, SLOT = (1 - 2 * IN) / 3, NOTE = .23, EDGE = .055;
const nx = d => IN + SLOT * ((d - 1) % 3 + .5), ny = d => IN + SLOT * (Math.floor((d - 1) / 3) + .5);
const CORNER = [[.25, .26], [.75, .26], [.25, .74], [.75, .74], [.5, .26], [.5, .74], [.25, .5], [.75, .5], [.5, .5]];
const LATIN = { 'أ': 'A', 'ب': 'B', 'ج': 'C', 'د': 'D' };
const has = (m, d) => m & (1 << d - 1);
export const palette = dark => dark ? DARK : LIGHT;

const NONE = new Int32Array(81), KEYS = ['digit', 'ink', 'notes', 'corners', 'struck', 'locked', 'marked', 'links', 'tagCells', 'tagText', 'tagSlots', 'hot', 'selected', 'target', 'ghost', 'hinting'];
const view = v => Object.fromEntries(KEYS.map(k => [k, v[k]]));
export class Board {
  /** [on]: { down(i, e), over(i), up(), double(i, e) } */
  constructor(host, on) {
    this.el = host; host.classList.add('board'); host.dir = 'ltr';
    this.cv = document.createElement('canvas'); this.cv.setAttribute('aria-hidden', 'true'); host.append(this.cv); this.x = this.cv.getContext('2d');
    this.grid = document.createElement('div'); this.grid.className = 'cells'; this.grid.setAttribute('role', 'grid'); this.cells = [];
    for (let r = 0; r < 9; r++) { const row = document.createElement('div'); row.setAttribute('role', 'row'); this.grid.append(row); for (let c = 0; c < 9; c++) { const e = document.createElement('div'); e.setAttribute('role', 'gridcell'); e.tabIndex = -1; row.append(e); this.cells.push(e); } }
    host.append(this.grid); this.names = []; this.fonts = {}; this.wave = -1;
    let at = -1, id = null;
    const cell = e => { const b = this.cv.getBoundingClientRect(), f = this.f / this.dpr, s = this.s / this.dpr, k = v => Math.max(0, Math.min(8, Math.floor((v - f) / s))); return k(e.clientY - b.top) * 9 + k(e.clientX - b.left); };
    host.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); id = e.pointerId; try { host.setPointerCapture(id); } catch { } at = cell(e); on.down(at, e); });
    host.addEventListener('pointermove', e => {
      if (e.pointerId !== id) return;
      // a drag counts a cell once the pointer is well inside it, so cutting a corner doesn't pick the neighbours
      const b = this.cv.getBoundingClientRect(), s = this.s / this.dpr, f = this.f / this.dpr, i = cell(e), dx = e.clientX - b.left - f - (i % 9 + .5) * s, dy = e.clientY - b.top - f - (Math.floor(i / 9) + .5) * s;
      if (i !== at && Math.hypot(dx, dy) < s * .46) { at = i; on.over(i, e); }
    });
    const end = e => { if (e.pointerId === id) { id = null; on.up?.(e); } };
    host.addEventListener('pointerup', end); host.addEventListener('pointercancel', end);
  }
  /** [cell] in device pixels, so every line is sharp */
  size(cell, dpr) {
    this.s = cell; this.dpr = dpr; this.f = Math.max(Math.round(2 * dpr), Math.round(cell * .06)); const n = this.n = cell * 9 + this.f * 2;
    this.cv.width = this.cv.height = n; this.cv.style.width = this.cv.style.height = this.el.style.width = this.el.style.height = n / dpr + 'px';
    this.grid.style.inset = this.f / dpr + 'px'; this.fonts = {};
  }
  font(px, w, fam = 'Onest') { const k = px + '|' + w + fam; let f = this.fonts[k]; if (!f) { const x = this.x; f = { css: `${w} ${px}px ${fam}, sans-serif` }; x.font = f.css; f.h = x.measureText('8').actualBoundingBoxAscent / 2; this.fonts[k] = f; } return f; }
  word(s, x, y, px, w, col, fam) { const f = this.font(px, w, fam); this.x.font = f.css; this.x.fillStyle = col; this.x.fillText(s, x, y + f.h); }
  draw(v, { dark, expert, paused, plain, extra, wave = -1 }) {
    if (plain) v = { ...view(v), colours: NONE, fill: NONE, rings: [] }; // solved: the board as a finished page, his working colours off
    const p = palette(dark), x = this.x, s = this.s, f = this.f, X = i => f + (i % 9) * s, Y = i => f + Math.floor(i / 9) * s, e = f + 9 * s, thin = Math.max(1, Math.round(s * .022)), dp = this.dpr;
    x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = p.board; x.fillRect(0, 0, this.n, this.n);
    const tint = TINTS[dark ? 1 : 0], fills = [null, p.sel, null, p.same, p.area, p.peer], area = [];
    if (!paused) for (let i = 0; i < 81; i++) { const c = v.colours[i] ? tint[v.colours[i] - 1] : fills[v.fill[i]]; if (v.colours[i] && v.fill[i] === 4) area.push(i); if (c) { x.fillStyle = c; x.fillRect(X(i), Y(i), s, s); } }
    const black = new Set(extra?.black), hotc = new Set(extra?.hot); for (const i of black) { x.fillStyle = p.ink; x.fillRect(X(i), Y(i), s, s); } for (const i of hotc) { x.fillStyle = p.acc; x.fillRect(X(i), Y(i), s, s); }
    const lift = i => wave < 0 ? 0 : this.crest(i, wave);
    if (wave >= 0) for (let i = 0; i < 81; i++) { const a = lift(i); if (a > 0) { x.globalAlpha = a; x.fillStyle = p.ink; x.fillRect(X(i), Y(i), s, s); x.globalAlpha = 1; } }
    x.fillStyle = p.thin; const h = thin >> 1;
    for (let k = 1; k < 9; k++) if (k % 3) { x.fillRect(f + k * s - h, f, thin, 9 * s); x.fillRect(f, f + k * s - h, 9 * s, thin); }
    if (dark && !paused) { x.fillStyle = p.bg; for (let i = 0; i < 81; i++) if (v.colours[i]) { const c = i % 9, r = Math.floor(i / 9); if (c % 3) x.fillRect(X(i) - h, Y(i), thin, s); if (c % 3 < 2) x.fillRect(X(i) + s - h, Y(i), thin, s); if (r % 3) x.fillRect(X(i), Y(i) - h, s, thin); if (r % 3 < 2) x.fillRect(X(i), Y(i) + s - h, s, thin); } }
    x.fillStyle = p.ink; const th = Math.max(Math.round(1.5 * dp), Math.round(f * .75)), hh = th >> 1;
    for (const k of [3, 6]) { x.fillRect(f + k * s - hh, f, th, 9 * s); x.fillRect(f, f + k * s - hh, 9 * s, th); }
    x.fillRect(0, 0, this.n, f); x.fillRect(0, e, this.n, f); x.fillRect(0, 0, f, this.n); x.fillRect(e, 0, f, this.n);
    if (paused) return;
    // a wing's lines, under the digits and the notes
    for (let k = 0; k < v.links.length; k += 2) { const a = v.links[k], b = v.links[k + 1], ax = a % 9 + .5, ay = Math.floor(a / 9) + .5, bx = b % 9 + .5, by = Math.floor(b / 9) + .5, dx = bx - ax, dy = by - ay, q = (.5 - EDGE) / Math.max(Math.abs(dx), Math.abs(dy), 1);
      x.globalAlpha = dark ? .7 : .55; x.strokeStyle = p.acc; x.lineWidth = Math.max(2 * dp, s * .055); x.lineCap = 'butt'; x.beginPath(); x.moveTo(f + (ax + dx * q) * s, f + (ay + dy * q) * s); x.lineTo(f + (bx - dx * q) * s, f + (by - dy * q) * s); x.stroke(); x.globalAlpha = 1; }
    const big = Math.round(s * .64), small = Math.round(s * NOTE), mark = Math.max(small, Math.round(8 * dp)), rings = new Set(v.rings);
    for (let i = 0; i < 81; i++) {
      const d = v.digit[i], cx = X(i) + s / 2, cy = Y(i) + s / 2, col = v.colours[i] > 0;
      if (d) { const k = v.ink[i]; this.word(d, cx, cy, big, 500, lift(i) > .5 || black.has(i) ? p.board : hotc.has(i) ? p.onAcc : k === 1 ? (col ? p.ink2 : p.given) : k === 3 && !col ? p.accText : p.ink); continue; }
      const m = v.notes[i], cm = v.corners[i], strong = i === v.selected || rings.has(i) || col;
      if (expert) {
        if (m) { const ds = []; for (let n = 1; n < 10; n++) if (has(m, n)) ds.push(n); const cut = Math.ceil(ds.length / 2), rows = ds.length <= 5 ? [ds.join('')] : [ds.slice(0, cut).join(''), ds.slice(cut).join('')], len = rows[0].length, sz = Math.round(Math.max(8 * dp, mark * 1.1 * (len <= 4 ? 1 : 4.4 / len)));
          rows.forEach((r, k) => this.word(r, cx, cy + (k - (rows.length - 1) / 2) * sz * 1.05, sz, 500, strong ? p.ink : p.note)); }
      } else if (!(i === v.target && v.ghost)) for (let n = 1; n < 10; n++) {
        const on = has(m, n), cut = has(v.struck[i], n); if (!on && !cut) continue;
        const a = X(i) + s * nx(n), b = Y(i) + s * ny(n), hot = v.hot === n && on;
        this.word(n, a, b, small, hot ? 700 : 500, hot ? (v.hinting ? p.ink : p.accText) : strong ? p.ink : p.note);
        if (cut) { x.strokeStyle = p.accText; x.lineWidth = Math.max(2 * dp, s * .045); x.lineCap = 'butt'; x.beginPath(); x.moveTo(a - s * .08, b + s * .065); x.lineTo(a + s * .08, b - s * .065); x.stroke(); }
      }
      // corner marks belong to expert mode, as in the app: outside it the notes have the cell to themselves
      if (cm && expert) { let k = 0; for (let n = 1; n < 10; n++) if (has(cm, n)) { const [a, b] = CORNER[k++]; this.word(n, X(i) + s * a, Y(i) + s * b, mark, 500, strong ? p.ink : p.note); } }
      if (expert && v.struck[i]) this.strikes(v, i, X(i), Y(i), p, mark);
    }
    const ring = Math.max(1.5 * dp, s * .03), edge = thin / 2 + s * EDGE;
    const box = (i, c, w, inset = edge) => { x.strokeStyle = c; x.lineWidth = w; x.strokeRect(X(i) + inset, Y(i) + inset, s - 2 * inset, s - 2 * inset); };
    const drawn = expert || v.hinting ? v.rings : v.colours[v.selected] ? [v.selected] : [];
    for (const i of drawn) if (i >= 0 && i !== v.target) box(i, p.ink, ring * 1.3); // the look-here square speaks for its own cell
    for (const i of area) if (!v.marked.includes(i)) box(i, p.acc, ring * 1.6, edge + ring * 2.1 + s * .01);
    for (const i of v.marked) { const c = v.ink[i] === 4 ? p.ink : p.accText, w = 2 * dp, L = s - 2 * edge, n = L * .28, a = X(i) + edge, b = Y(i) + edge; x.strokeStyle = c; x.lineWidth = w; x.strokeRect(a + w / 2, b + w / 2, L - w, L - w); x.fillStyle = c; x.beginPath(); x.moveTo(a + L - n, b); x.lineTo(a + L, b); x.lineTo(a + L, b + n); x.fill(); }
    x.globalAlpha = dark ? .45 : .6; for (const i of v.locked) box(i, p.acc, ring); x.globalAlpha = 1;
    if (v.target >= 0) {
      const a = X(v.target) + edge, b = Y(v.target) + edge, L = s - 2 * edge, w = 2 * dp; x.strokeStyle = p.accText; x.lineWidth = w; x.lineCap = 'butt';
      // four square corners and one dash in the middle of each side
      x.beginPath(); for (const [u, w2] of [[0, .22], [.39, .61], [.78, 1]]) { const p0 = u * L - (u ? 0 : w / 2), p1 = w2 * L + (w2 === 1 ? w / 2 : 0); for (const o of [0, L]) { x.moveTo(a + p0, b + o); x.lineTo(a + p1, b + o); x.moveTo(a + o, b + p0); x.lineTo(a + o, b + p1); } } x.stroke();
      if (v.ghost) { x.globalAlpha = .45; this.word(v.ghost, X(v.target) + s / 2, Y(v.target) + s / 2, big, 500, p.ink); x.globalAlpha = 1; }
    }
    if (extra) this.marks(extra, X, Y, p, box, ring);
    v.tagCells.forEach((i, k) => { const n = v.tagSlots[k], c = n ? [nx(n), ny(n), .22, .19] : [.085, .085, .14, .12], a = X(i) + s * c[0], b = Y(i) + s * c[1], q = Math.round(s * c[2]); x.fillStyle = p.acc; x.fillRect(Math.round(a - q / 2), Math.round(b - q / 2), q, q); const w = ar ? v.tagText[k] : LATIN[v.tagText[k]] || v.tagText[k]; if (ar) { x.font = `700 ${s * c[3]}px Readex`; x.fillStyle = p.onAcc; x.textBaseline = 'middle'; x.fillText(w, a, b); x.textBaseline = 'alphabetic'; } else this.word(w, a, b, Math.round(s * c[3]), 700, p.onAcc); });
  }
  /** what only the How to solve cards draw: closed cells crossed, the digit that closes them ringed, a misplaced 1, names */
  marks(m, X, Y, p, box, ring) {
    const x = this.x, s = this.s; x.lineWidth = ring; x.strokeStyle = p.note; for (const i of m.crosses) { const a = X(i) + s / 2, b = Y(i) + s / 2, r = s * .16; x.beginPath(); x.moveTo(a - r, b - r); x.lineTo(a + r, b + r); x.moveTo(a - r, b + r); x.lineTo(a + r, b - r); x.stroke(); }
    if (m.ring >= 0) box(m.ring, p.accText, ring * 1.3); if (m.wrong >= 0) this.word(1, X(m.wrong) + s / 2, Y(m.wrong) + s / 2, Math.round(s * .64), 500, p.accText);
    for (const [i, w] of m.labels) { const z = Math.max(11 * this.dpr, s * .3); x.font = `600 ${z}px ${ar ? 'Readex' : 'Onest'}, sans-serif`; const l = x.measureText(w).width + z * 1.2, a = X(i) + s / 2, b = Y(i) + s / 2, h = z * 1.7; x.fillStyle = p.ink; x.fillRect(a - l / 2, b - h / 2, l, h); x.fillStyle = p.board; x.textBaseline = 'middle'; x.fillText(w, a, b + z * .05); x.textBaseline = 'alphabetic'; }
  }
  strikes(v, i, X, Y, p, mark) { const x = this.x, s = this.s; const ds = []; for (let n = 1; n < 10; n++) if (has(v.struck[i], n)) ds.push(n); ds.forEach((n, k) => { const a = X + s * (.5 + (k - (ds.length - 1) / 2) * .2), b = Y + s * .8; this.word(n, a, b, mark, 500, p.note); x.strokeStyle = p.accText; x.lineWidth = Math.max(2 * this.dpr, s * .045); x.beginPath(); x.moveTo(a - s * .08, b + s * .065); x.lineTo(a + s * .08, b - s * .065); x.stroke(); }); }
  /** the solved wave (SOUL.md): 38 ms a diagonal from the last digit's corner, 420 ms each */
  crest(i, ms) { const k = Math.abs(i % 9 - this.from % 9) + Math.abs(Math.floor(i / 9) - Math.floor(this.from / 9)), u = (ms - k * 38) / 420; return u <= 0 || u >= 1 ? 0 : Math.sin(u * Math.PI) * .92; }
  ripple(from, again) { if (still.matches) return Promise.resolve(); this.from = from; const t0 = performance.now(); return new Promise(r => { const f = () => { const ms = performance.now() - t0; if (ms > 38 * 16 + 440 || !this.el.isConnected) { again(-1); return r(); } again(ms); requestAnimationFrame(f); }; f(); }); }
  /** names for the 81 cells, only where they changed; the chosen one can take the keyboard */
  tell(v, given, picks) {
    this.grid.setAttribute('aria-label', t('board')); const on = new Set(picks), wrong = new Set(v.marked);
    for (let i = 0; i < 81; i++) {
      const o = { r: Math.floor(i / 9) + 1, c: i % 9 + 1, d: v.digit[i] }; let s = t(!v.digit[i] ? 'cellEmpty' : given(i) ? 'cellGiven' : 'cellMine', o);
      if (!v.digit[i] && v.notes[i]) { const l = []; for (let n = 1; n < 10; n++) if (has(v.notes[i], n)) l.push(n); s += ', ' + t('cellNotes', { n: l.join(' ') }); }
      if (wrong.has(i)) s += ', ' + t('cellWrong'); if (i === v.target) s += '. ' + t('cellLook');
      const k = s + (on.has(i) ? 1 : 0) + (i === v.selected ? 2 : 0); if (this.names[i] === k) continue; this.names[i] = k;
      const e = this.cells[i]; e.setAttribute('aria-label', s); e.setAttribute('aria-selected', on.has(i)); e.tabIndex = i === v.selected || (v.selected < 0 && i === 0) ? 0 : -1;
    }
  }
  focus(i) { this.cells[i < 0 ? 0 : i].focus({ preventScroll: true }); }
}
