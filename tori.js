/* Tori's stage. One bird, one page, no libraries.
   Tori is always a child of the edge ("perch") he stands on, so the browser scrolls them together;
   hops are drawn as an offset from the new perch back to the old one. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, live = root.classList.contains('live'), D = root.dir === 'rtl' ? -1 : 1;
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const seg = (p, a, b) => clamp((p - a) / (b - a)), ease = t => t * t * (3 - 2 * t);
const wait = ms => new Promise(r => setTimeout(r, ms));
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => location.reload());

/* ---------- the rig: his own shapes, measured from the kit ---------- */
const NS = 'http://www.w3.org/2000/svg', RAD = Math.PI / 180;
const INK = { body: '#141414', wing: '#6B6862', eye: '#F4F3EF', pup: '#141414', or: '#F26A1B' };
const LIT = { body: '#F1EFEA', wing: '#A8A59E', eye: '#201F1D', pup: '#F1EFEA', or: '#FF7A33' };
const REST = { sy: 1, lean: 0, tilt: 0, by: 0, wing: 35, far: 60, beak: 0, px: 20.8, py: 19.8, eh: 1, adx: 0, ady: 0, bdx: 0, bdy: 0, sit: 0, nap: 0 };
const POSE = {
  stand: {}, look: { px: 20.4, py: 21.2, tilt: -4 }, up: { px: 21.4, py: 17.3, tilt: 7 },
  point: { wing: 140, tilt: -4, px: 20.6, py: 21 }, think: { tilt: 8, wing: 125, px: 24, py: 17.4, acc: 'dots' },
  idea: { wing: -90, px: 22.4, py: 17.2, beak: .75, acc: 'bang' }, happy: { tilt: -6, wing: -60, beak: .75, eye: 'happy' },
  wave: { wing: -75, beak: .75, eye: 'happy' }, cheer: { tilt: -10, wing: -85, far: -100, beak: 1, eye: 'happy' },
  xwing: { wing: -60, far: -100, beak: .75, eye: 'happy' }, proud: { tilt: -14, wing: 50, eye: 'content' },
  oops: { tilt: 12, far: -110, eye: 'oops' }, surprised: { tilt: -4, wing: -30, far: -80, beak: .75, px: 22.6, py: 19.6, acc: 'bang' },
  sit: { sit: 1, by: 0 }, sitlook: { sit: 1, tilt: -7, px: 20.4, py: 17.6 }, sitwave: { sit: 1, wing: -70, beak: .75, eye: 'happy' }, sleep: { nap: 1, by: 9.5, tilt: 0, wing: 45, eye: 'shut', acc: 'zzz' }
};
const T = { host: null, size: 1, ox: 0, oy: 0, P: { ...REST }, V: {}, G: { ...REST }, pose: 'stand', face: 1, fs: 1, tone: 'ink', acts: [], M: null, live: null, squeeze: 1, eye: 'open', acc: '' };
for (const k in REST) T.V[k] = 0;
let el, nodes;
function build() {
  el = document.createElement('div'); el.id = 'tori'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<svg viewBox="-6 -6 60 54"><g data-n="all"><path data-n="far"/><path data-n="lb" fill="none" stroke-width="2"/><path data-n="la" fill="none" stroke-width="2"/>
<g data-n="up"><path data-n="beak"/><path data-n="body" class="hitme" d="M14 10L30 10L44 24L44 30L38 34L14 34Z"/><path data-n="wing"/><rect data-n="eye" x="20.1" width="6.8"/><rect data-n="pup" width="2.2" height="2.2"/><path data-n="lid" fill="none" stroke-width="1.9"/><text data-n="dig" x="4" y="27" font-family="Onest,sans-serif" font-weight="700" font-size="13" text-anchor="middle"></text></g>
<g data-n="bang"><path d="M45 -3v5" stroke-width="1.8"/><rect x="44.1" y="3.2" width="1.8" height="1.8"/></g><g data-n="dots"><rect x="37" y="3" width="2.2" height="2.2"/><rect x="40.8" y="1.4" width="2.2" height="2.2"/><rect x="44.6" y="-.2" width="2.2" height="2.2"/></g>
<g data-n="zzz" fill="none"><path d="M40 4h3.4l-3.4 3.4h3.4" stroke-width="1.1"/><path d="M45 -1h2.4l-2.4 2.4h2.4" stroke-width=".9"/></g></g></svg>`;
  nodes = {}; $$('[data-n]', el).forEach(n => nodes[n.dataset.n] = n);
  nodes.svg = $('svg', el); paint();
  nodes.body.addEventListener('click', poke);
}
function paint() {
  const c = T.tone === 'ink' ? INK : LIT, n = nodes;
  n.body.setAttribute('fill', c.body); n.wing.setAttribute('fill', c.wing); n.far.setAttribute('fill', c.wing);
  n.eye.setAttribute('fill', c.eye); n.pup.setAttribute('fill', c.pup); n.lid.setAttribute('stroke', c.eye); n.beak.setAttribute('fill', c.or);
  n.la.setAttribute('stroke', c.or); n.lb.setAttribute('stroke', c.or); n.bang.setAttribute('stroke', c.or); n.bang.setAttribute('fill', c.or);
  n.dots.setAttribute('fill', c.wing); n.zzz.setAttribute('stroke', c.wing); n.dig.setAttribute('fill', '#B84A0C');
}
const memo = {}; const set = (n, a, v) => { const k = n + a; if (memo[k] !== v) { memo[k] = v; nodes[n].setAttribute(a, v); } };
const f2 = n => n.toFixed(2);
const wingD = (x, y, a) => { const b = a > 90 ? a - 90 : a + 90; return `M${x} ${y}L${f2(x + 13 * Math.cos(a * RAD))} ${f2(y + 13 * Math.sin(a * RAD))}L${f2(x + 6.5 * Math.cos(b * RAD))} ${f2(y + 6.5 * Math.sin(b * RAD))}Z`; };
const farD = a => { const b = a - 90; return `M35 19L${f2(35 + 13 * Math.cos(a * RAD))} ${f2(19 + 13 * Math.sin(a * RAD))}L${f2(35 + 6.5 * Math.cos(b * RAD))} ${f2(19 + 6.5 * Math.sin(b * RAD))}Z`; };
const LID = { happy: 'M20.1 22.1L23.5 17.5L26.9 22.1', content: 'M20.1 21.3L23.5 19.1L26.9 21.3', oops: 'M20.1 19.9L23.5 22.1L26.9 19.9', shut: 'M20.1 21.9H26.9' };
function draw(o) {
  const sit = clamp(o.sit), by = o.by + 10 * sit, sx = 1 / Math.sqrt(Math.max(.4, o.sy));
  set('all', 'transform', `translate(26 44) scale(${f2(T.fs * sx * T.squeeze)} ${(o.sy * T.squeeze).toFixed(3)}) rotate(${f2(o.tilt)}) translate(-26 -44)`);
  set('up', 'transform', `translate(0 ${f2(by)}) rotate(${f2(o.lean)} 26 33.5)`);
  const leg = (x, dx, dy) => { const fy = 43 + dy, gx = x + dx, hy = 33 + by;
    if (o.nap > .5) return `M${x + 1} 43H${x - 4}`; return sit > .6 ? `M${x} ${f2(hy)}L${f2(x + dx)} ${f2(hy + 10)}` : `M${x} ${f2(hy)}L${f2(gx)} ${f2(fy + 1)}M${f2(gx + 1.6)} ${f2(fy)}H${f2(gx - 3.6)}`; };
  set('la', 'd', leg(21, o.adx, o.ady)); set('lb', 'd', leg(31, o.bdx, o.bdy));
  const b = clamp(o.beak, 0, 1.15);
  set('beak', 'd', `M14.5 21L6 ${f2(24.5 - 3.9 * b)}L14.5 ${f2(24.5 - .4 * b)}ZM14.5 ${f2(24.5 + .5 * b)}L${f2(6 + 1.6 * b)} ${f2(24.5 + 4.5 * b)}L14.5 28Z`);
  set('wing', 'd', wingD(31, 24, o.wing)); set('far', 'd', farD(o.far)); set('far', 'opacity', o.far < 20 ? 1 : 0);
  const open = T.eye === 'open', h = 6.8 * clamp(o.eh, .16, 1.15);
  set('eye', 'opacity', open ? 1 : 0); set('pup', 'opacity', open && o.eh > .5 ? 1 : 0); set('lid', 'opacity', open ? 0 : 1);
  if (open) { set('eye', 'y', f2(20.9 - h / 2 - .4)); set('eye', 'height', f2(h)); set('pup', 'x', f2(clamp(o.px, 20.1, 24.7))); set('pup', 'y', f2(clamp(o.py, 17.1, 21.7))); }
  else set('lid', 'd', LID[T.eye]);
  for (const a of ['bang', 'dots', 'zzz']) set(a, 'opacity', T.acc === a && !T.M ? 1 : 0);
  set('dig', 'transform', T.fs < 0 ? 'translate(8 0) scale(-1 1)' : '');
}
/* ---------- acting ---------- */
const act = (dur, fn) => new Promise(r => T.acts.push({ t: 0, dur, fn, r }));
const peck = (n = 1) => act(.2 * n + .08, (u, o) => { const w = Math.abs(Math.sin(u * n * Math.PI)); o.lean -= 62 * w; o.by += 5 * w; o.adx -= 1.5 * w; o.bdx += 1.5 * w; });
const shake = () => act(.5, (u, o) => { o.tilt += Math.sin(u * Math.PI * 5) * 9 * (1 - u); });
const flap = (n = 3) => act(.13 * n, (u, o) => { const w = Math.sin(u * n * Math.PI) ** 2; o.wing = lerp(o.wing, -80, w); o.far = w > .3 ? -100 : o.far; });
function pose(n) { const q = POSE[n] || {}; T.pose = n; T.G = { ...REST, ...q }; T.eye = q.eye || 'open'; T.acc = q.acc || ''; }
const dirOf = f => f === 'l' ? 1 : f === 'r' ? -1 : f === 'in' ? -D : f === 'out' ? D : T.face; // 1 = art as drawn, looking left
const base = h => { const r = h.getBoundingClientRect(); return { x: r.left, y: r.bottom, s: r.height }; };
function fit() { const s = T.host.offsetHeight || 80; if (s === T.size && nodes.svg.style.width) return; T.size = s; const k = s / 34, y = nodes.svg.style; y.width = 60 * k + 'px'; y.height = 54 * k + 'px'; y.left = -32 * k + 'px'; y.top = -50 * k + 'px'; }

/* A hop may not cross a headline. If its arc would, he leaves by the side of the stage and comes back in from it. */
const HEADS = '.say h1,.cap.is h2,.cap.is h3,.lh h2,.sh h2,.tile h3,.naps h3,.end h2'; let ranges = null;
function heads() { ranges = document.createRange(); const out = []; for (const h of $$(HEADS)) { const b = h.getBoundingClientRect(); if (b.bottom < 0 || b.top > innerHeight) continue; ranges.selectNodeContents(h); for (const r of ranges.getClientRects()) out.push(r); }
  for (const e of $$('.go,.badge,.art')) { const r = e.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) out.push(r); } return out; } // nor a button
function crosses(ax, ay, bx, by, h, s, H) { for (let i = 0; i <= 24; i++) { const u = i / 24, x = lerp(ax, bx, u), y = lerp(ay, by, u) - 4 * h * u * (1 - u); for (const r of H) if (x + s * .72 > r.left && x - s * .72 < r.right && y > r.top && y - s * 1.02 < r.bottom) return true; } return false; }
const clearOf = () => { const g = document.createRange(); g.selectNodeContents($('.lh h2')); return innerWidth > 820 || innerWidth > innerHeight ? g.getClientRects() : []; };
async function goTo(host, o = {}) {
  const old = T.host; if (!old || o.jump || old === host || (o.clear && old.classList.contains('lp'))) return hop(host, o);
  const a = base(old), b = base(host), vh = innerHeight, s = Math.max(T.size * T.squeeze, b.s), H = heads(); a.x += T.ox; a.y += T.oy;
  const seen = a.y > vh * -.12 && a.y < vh * 1.35, fy = seen ? a.y : Math.min(-s * .2, b.y - s), fx = seen ? a.x : b.x + D * s * -1.2, d = Math.hypot(b.x - fx, b.y - fy);
  if (!(o.side && Math.abs(b.y - a.y) > vh * .3) && !crosses(fx, fy, b.x, b.y, Math.max(s * .5, d * (b.y > fy ? .13 : .2)), s, H)) return hop(host, o);
  const L = -s, R = innerWidth + s, near = seen ? [a.x, a.y] : null;
  const free = x => !crosses(x, b.y, b.x, b.y, s * .3, s, H), order = Math.abs(b.x - L) < Math.abs(b.x - R) ? [L, R] : [R, L];
  const edge = order.find(free) ?? order[0];
  if (near && a.y > 0 && !crosses(a.x, a.y, edge, a.y, s * .4, s, H)) { if (!await hop(old, { exit: edge, pose: T.pose })) return false; }
  return hop(host, { ...o, enter: edge });
}
function hop(host, o = {}) {
  const old = T.host, prev = T.M, sz0 = T.size * T.squeeze;
  if (prev) prev.done(false);
  const from = old ? { el: old, dx: T.ox, dy: T.oy } : null;
  if (host !== old) { host.appendChild(el); T.host = host; T.size = 0; fit(); $$('section.on').forEach(s => s.classList.remove('on')); host.closest('section').classList.add('on'); }
  return new Promise(res => {
    const b = base(host); let a = from ? base(from.el) : null; if (a) { a.x += from.dx; a.y += from.dy; }
    const vh = innerHeight; let f = from; const tx = o.exit != null ? o.exit - b.x : 0;
    if (o.enter != null) { f = { el: host, dx: o.enter - b.x, dy: 0 }; a = { x: o.enter, y: b.y }; }
    else if (!a || a.y < -vh * .12 || a.y > vh * 1.35) { // he was far away: drop in from above, never slide across the page
      f = { el: host, dx: -dirOf('in') * T.size * -1.2, dy: Math.min(-T.size * 1.5, -b.y - T.size * .2) }; a = { x: b.x + f.dx, y: b.y + f.dy };
      if (b.y > vh * 1.6 || b.y < -vh) f = { el: host, dx: 0, dy: -40 };
    }
    const dx = b.x + tx - a.x, dy = b.y - a.y, dist = Math.hypot(dx, dy);
    const walk = !o.jump && Math.abs(dy) < 4 && dist > 14 && dist < T.size * 6.5;
    T.M = { f, tx, u: 0, pre: walk || o.quick ? 0 : .1, walk, dist, s0: sz0 / T.size,
      dur: walk ? Math.max(.25, dist / (T.size * 2.7)) : tx || o.enter != null ? clamp(.24 + dist / 3200, .28, .48) : clamp((o.quick ? .24 : .32) + dist / 1900, .3, .9),
      h: o.jump ? T.size * .55 : o.low || tx || o.enter != null ? T.size * .32 : Math.max(T.size * .5, dist * (dy > 0 ? .13 : .2)), o, done: ok => { T.M = null; res(ok); } };
    if (Math.abs(dx) > 12 && !o.jump) T.face = dx > 0 ? -1 : 1;
    if (!walk) { T.eye = 'open'; T.acc = ''; T.G = { ...REST, px: 20.4, py: 20.6 }; }
    if (o.tone) T.M.tone = o.tone;
  });
}
const K = { sy: [430, 17], lean: [500, 34], tilt: [240, 18], wing: [300, 20], far: [500, 40], def: [300, 28] };
let nextBlink = 3.2, nextIdle = 6, nextKick = 3, clock = 0, ptr = null, ptrAt = -9, ptrMouse = false;
/* light only where the ground behind him is really dark (design review REV-TORI-1, 1) */
const darks = [$('.teach'), $('.night'), $('.lux')], sheets = [$('.bw'), ...$$('.tower svg')];
function ground(x, y) { if (sheets.some(e => { const t = e.getBoundingClientRect(); return x > t.left && x < t.right && y > t.top && y < t.bottom; })) return 'ink'; return darks.some(e => { const r = e.getBoundingClientRect(); return x > r.left && x < r.right && y > r.top && y + T.size * .3 < r.bottom; }) ? 'lit' : 'ink'; }
const toneHere = () => { const b = base(T.host); return ground(b.x + T.ox, b.y + T.oy - T.size * .5); };
function stepTori(dt) {
  if (!T.host) return; clock += dt; fit();
  const M = T.M; let add = {}; T.squeeze = 1;
  if (M) {
    if (M.pre > 0) { M.pre -= dt; T.G.sy = .74; T.G.lean = -8; const a = base(M.f.el), b = base(T.host); T.ox = a.x + M.f.dx - b.x; T.oy = a.y + M.f.dy - b.y; T.squeeze = M.s0; if (M.pre <= 0) { T.G.sy = 1.1; T.G.lean = 0; T.V.sy = 5; } }
    else {
      M.u = Math.min(1, M.u + dt / M.dur); const u = M.u, a = base(M.f.el), b = base(T.host);
      const x = lerp(a.x + M.f.dx - b.x, M.tx, u), y = (a.y + M.f.dy - b.y) * (1 - u); T.ox = x; T.squeeze = lerp(M.s0, 1, u);
      const onB = tb.contains(M.f.el) && tb.contains(T.host); // over the white board he is ink, above it he is light
      if (onB) { const r = tb.getBoundingClientRect(), n = b.y + T.oy - T.size * .5 > r.top && b.x + x > r.left && b.x + x < r.right ? 'ink' : 'lit'; if (T.tone !== n) { T.tone = n; paint(); } }
      else { const n = ground(b.x + x, b.y + y - 4 * M.h * u * (1 - u) - T.size * .5); if (T.tone !== n) { T.tone = n; paint(); } }
      if (M.walk) { T.oy = y; const ph = M.dist * u / (8 * T.size / 34) * Math.PI, w = (p, i) => { add[i + 'dx'] = -4 * Math.cos(p); add[i + 'dy'] = -Math.max(0, -Math.sin(p)) * 3.6; }; w(ph, 'a'); w(ph + Math.PI, 'b'); add.by = -Math.abs(Math.sin(ph)) * 1.3; add.lean = -4 + Math.sin(ph * 2) * 2.5; }
      else {
        T.oy = y - 4 * M.h * u * (1 - u); const v = 1 - 2 * u; // + rising, - falling
        T.G.sy = v > .3 ? 1.12 : v < -.4 ? 1.08 : 1; T.G.tilt = 0; T.G.lean = v * -4;
        add.adx = v > 0 ? 3 * v : 2 * v; add.bdx = v > 0 ? 4 * v : 1.5 * v; add.ady = -5 * Math.sin(u * Math.PI); add.bdy = -4 * Math.sin(u * Math.PI);
        const fl = Math.sin(clock * 34) * .5 + .5; T.G.wing = lerp(-20, -80, fl); T.G.beak = 0;
      }
      if (M.o.clear) for (const r of clearOf()) { const X = b.x + T.ox, Y = b.y + T.oy, m = T.size * .74; // keep clear of the Library headline while the stairs move
        if (Y - T.size * 1.02 < r.bottom && Y > r.top) T.ox += D > 0 ? Math.max(0, r.right + m - X) : Math.min(0, r.left - m - X); }
      if (u >= 1 && M.tx) { T.ox = M.tx; T.oy = 0; M.done(true); }
      else if (u >= 1) { T.ox = T.oy = 0; T.squeeze = 1; const o = M.o; if (!M.walk) { T.P.sy = .72; T.V.sy = 0; T.V.lean = -60; }
        if (o.face) T.face = dirOf(o.face); pose(o.pose || T.pose); if (o.hit) o.hit(); nextIdle = clock + 1.6; M.done(true); }
    }
  } else { if (Math.abs(T.ox) < innerWidth * .4) T.ox = 0; T.oy = 0; if (T.live) T.live(add); }
  // idle life: blink, glance, small head tilts
  if (!M && T.eye === 'open') {
    if (clock > nextBlink) { nextBlink = clock + 3 + Math.random() * 4; act(.15, (u, o) => { o.eh = u < .75 ? .05 : .6; }); }
    if (!T.live && clock > nextIdle && T.host.id !== 'ph') { nextIdle = clock + 5 + Math.random() * 7; const r = Math.random();
      if (r < .4) act(.95, (u, o) => { o.tilt += 9 * Math.min(1, Math.sin(u * Math.PI) * 2); }); else if (r < .7) act(1.1, (u, o) => { o.px = 24.4; o.py = 18; }); else if (r < .85) act(.36, (u, o) => { o.ady -= 4 * Math.abs(Math.sin(u * 2 * Math.PI)); }); }
    if (ptr && (ptrMouse || clock - ptrAt < 4) && T.pose !== 'think' && !T.live) { const b = base(T.host), k = T.size / 34, dx = ptr.x - b.x, dy = ptr.y - (b.y - 24 * k), l = Math.hypot(dx, dy) || 1; T.G.px = 22.4 + 2.2 * (dx / l) * T.face; T.G.py = 19.4 + 2.2 * dy / l; }
  }
  if (!M && !T.live) add.sy = (Math.sin(clock * 1.73) + .7 * Math.sin(clock * 1.09 + 1) + .5 * Math.sin(clock * .61)) * (T.eye === 'shut' ? .009 : .0055); // a breath that never repeats
  if (T.G.sit > .5 && !M && clock > nextKick) { nextKick = clock + 2.5 + Math.random() * 6; const s = Math.random() < .5 ? 'adx' : 'bdx'; act(1.1, (u, o) => { o[s] += Math.sin(u * Math.PI * 2) * 2.4 * (1 - u); }); }
  const P = T.P, V = T.V, h = dt / 2;
  for (let i = 0; i < 2; i++) for (const k in P) { const [s, c] = K[k] || K.def; V[k] += (s * (T.G[k] - P[k]) - c * V[k]) * h; P[k] += V[k] * h; }
  if (!M && T.G.sy !== 1) T.G.sy = 1;
  T.fs += clamp(T.face - T.fs, -dt * 15, dt * 15); // turn round like a cut-out
  const out = { ...P }; for (const k in add) out[k] += add[k];
  T.acts = T.acts.filter(a => { a.t += dt; const u = Math.min(1, a.t / a.dur); a.fn(u, out); if (u >= 1) { a.r(); return false; } return true; });
  shadow(); draw(out); el.style.transform = `translate(${f2(T.ox)}px,${f2(T.oy)}px)`;
}
const shade = $('.shade'), ph0 = $('#ph'), gbox = $('.box'); let shOn = false;
function shadow() { // hard slab on the ledge under his feet; it tightens as he rises
  const near = T.host === ph0 || (T.M && T.M.f.el === ph0); if (!near) { if (shOn) { shOn = false; shade.style.visibility = 'hidden'; } return; }
  const p = base(ph0), c = base(T.host), w = gbox.offsetWidth, x = c.x + T.ox - gbox.getBoundingClientRect().left, h = p.y - (c.y + T.oy), on = x > w * .1 && x < w * .9 && h > -3 && h < p.s * 1.1;
  if (on !== shOn) { shOn = on; shade.style.visibility = on ? 'visible' : 'hidden'; }
  if (on) shade.style.transform = `translateX(${f2(x)}px) scaleX(${f2(clamp(1 - .75 * Math.max(0, h) / (p.s * .55), .25, 1))})`;
}
let pokes = 0;
function poke() { if (T.M || G.busy) return; const p = T.pose, l = ['surprised', 'happy', 'xwing', 'cheer'][pokes++ % 4]; if (T.live) return void flap(3);
  goTo(T.host, { jump: true, pose: l }).then(async ok => { if (!ok) return; const c = cur; await wait(900); if (c === cur && !T.M) pose(p); }); }

/* ---------- first scene: a box you can finish ---------- */
const G = { busy: false, run: 0, solved: 0, auto: 0, touched: false, at: 0, n: 0 };
const ROUNDS = [ // real boxes; each has one digit missing
  { b: [5, 6, 2, 7, 9, 8, 4, 1, 3], gap: 3, k: [4, 7, 1] }, { b: [5, 8, 7, 4, 6, 2, 1, 3, 9], gap: 5, k: [2, 9, 6] },
  { b: [6, 3, 7, 8, 4, 5, 9, 2, 1], gap: 6, k: [3, 8, 9] }, { b: [1, 6, 9, 7, 5, 3, 2, 8, 4], gap: 1, k: [5, 6, 2] }];
const game = $('.game'), MSG = JSON.parse(game.dataset.msgs), box = $('.cells'), cells = $$('.c', box), keys = $$('.key'), line = $('.line');
cells.forEach((c, i) => c.style.setProperty('--n', i));
const say = (k, d) => { const m = Array.isArray(MSG[k]) ? MSG[k][G.solved % MSG[k].length] : MSG[k]; line.textContent = m.replace('{d}', d); line.style.fontSize = innerWidth < 600 && line.textContent.length > 40 ? (innerWidth < 380 ? '12px' : '13.5px') : ''; }; // the long line stays on one row
const here = () => live && cur && cur.host.id === 'ph';
function deal(n) {
  const r = ROUNDS[G.n = n % ROUNDS.length]; box.classList.remove('win'); box.classList.add('deal'); setTimeout(() => box.classList.remove('deal'), 700);
  cells.forEach((c, i) => { c.className = 'c' + (i === r.gap ? ' gap' : ''); c.textContent = i === r.gap ? '' : r.b[i]; });
  keys.forEach((k, i) => { k.disabled = false; k.className = 'key'; k.dataset.d = r.k[i]; k.textContent = r.k[i]; });
  placeGap(); say('q'); G.at = clock;
}
function placeGap() { const g = ROUNDS[G.n].gap, p = $('#pg'); p.style.left = (g % 3 + .5) / 3 * 100 + '%'; p.style.bottom = `calc(${(2 - (g / 3 | 0)) / 3 * 100}% + ${g > 5 ? 7 : 2}px)`; }
async function answer(key, auto) {
  if (G.busy) return; const r = ROUNDS[G.n], d = +key.dataset.d, gap = cells[r.gap];
  if (!auto) G.touched = true; G.at = clock;
  if (d !== r.b[r.gap]) {
    const twin = cells[r.b.indexOf(d)]; key.disabled = true; key.classList.add('no'); twin.classList.add('dup', 'no'); say('dup', d); setTimeout(() => { twin.classList.remove('dup', 'no'); }, 1500);
    if (here() && !T.M) { const tx = twin.getBoundingClientRect(); T.face = tx.left + tx.width / 2 > base(T.host).x ? -1 : 1; pose('look'); shake(); await wait(1100); if (here() && !T.M && !G.busy) { pose('stand'); T.face = D; } }
    return;
  }
  G.busy = true; const run = ++G.run, ok = () => run === G.run && here(); key.classList.add('used');
  const put = () => { if (gap.firstChild) return; gap.classList.remove('gap'); gap.innerHTML = `<b class="pop">${d}</b>`; say(auto ? 'tori' : 'ok', d); };
  if (ok()) {
    say(auto ? 'tori' : 'ok', d);
    let kp = $('.perch', key); if (!kp) { kp = document.createElement('i'); kp.className = 'perch'; key.appendChild(kp); }
    if (await goTo(kp, { pose: 'stand', quick: !auto }) && ok()) { nodes.dig.textContent = d; peck(1); await wait(150); }
    if (ok() && await goTo($('#pg'), { pose: 'stand', quick: !auto, face: 'l' }) && ok()) { await wait(60); peck(1); await wait(130); nodes.dig.textContent = ''; }
    nodes.dig.textContent = '';
    if (ok()) { const h = goTo($('#ph'), { pose: 'cheer', face: 'out', quick: !auto }); await wait(130); put(); await h; }
  }
  put(); box.classList.add('win'); if (!auto) G.solved++; if (ok()) flap(4);
  await wait(1500); if (!auto && G.solved === 3) { say('done'); await wait(2300); }
  if (here() && !T.M) { pose('stand'); }
  deal(G.n + 1); G.busy = false;
}
keys.forEach(k => k.addEventListener('click', () => answer(k)));
addEventListener('keydown', e => { G.touched = true; if (scrollY < innerHeight * .5 && /^[1-9]$/.test(e.key) && !e.ctrlKey && !e.metaKey) { const k = keys.find(k => k.dataset.d === e.key && !k.disabled); if (k) answer(k); } });
cells.forEach((c, i) => c.addEventListener('click', () => { if (G.busy) return; G.touched = true; G.at = clock; if (i === ROUNDS[G.n].gap) say('q'); else say('full', c.textContent);
  c.classList.add('look'); setTimeout(() => c.classList.remove('look'), 500); { const r = c.getBoundingClientRect(); ptr = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; ptrAt = clock; }
  if (here() && !T.M) { const r = c.getBoundingClientRect(); T.face = r.left + r.width / 2 > base(T.host).x + 4 ? -1 : 1; pose('look'); peck(1); setTimeout(() => { if (here() && !T.M && !G.busy) { pose('stand'); T.face = D; } }, 900); } }));
function autoPlay() { // Tori shows how it's done, once, and only if nobody has moved; then he waits for you
  if (G.busy || G.auto >= 1 || G.touched || ptrMouse || !here() || T.M || document.hidden) return; const t = clock - G.at;
  if (t > 4.5 && T.pose === 'stand') pose('think'); if (t > 6.5) { G.auto++; answer(keys.find(k => +k.dataset.d === ROUNDS[G.n].b[ROUNDS[G.n].gap]), true); }
}
placeGap();

/* ---------- small things you can touch ---------- */
$$('.pc').forEach(p => p.addEventListener('click', () => { p.dataset.k = (+p.dataset.k + 1) % 10; }));
const oneArt = $('.one .art'), luxArt = $('.lux .art');
oneArt.addEventListener('click', () => oneArt.setAttribute('aria-pressed', oneArt.getAttribute('aria-pressed') !== 'true'));
luxArt.addEventListener('click', () => { const v = luxArt.dataset.v === '1' ? 2 : 1; luxArt.dataset.v = v; luxArt.setAttribute('aria-pressed', v === 2); });
if (!live) return;

/* ---------- scenes ---------- */
build();
new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { o.unobserve(e.target); setTimeout(() => { if (oneArt.getAttribute('aria-pressed') !== 'true') oneArt.click(); }, 1600); } }), { threshold: .75 }).observe(oneArt);
{ const l = $('.lapw'); new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { o.disconnect(); l.classList.add('run'); } }), { threshold: .6 }).observe(l); }
new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { o.unobserve(e.target); setTimeout(() => { luxArt.dataset.v = 2; setTimeout(() => { if (luxArt.dataset.v === '2') delete luxArt.dataset.v; }, 1500); }, 600); } }), { threshold: .8 }).observe(luxArt);
const flag = (n, c, v) => { if (n.classList.contains(c) !== !!v) n.classList.toggle(c, !!v); };
function caps(sec) { const L = $$('.cap', sec); let was = -1; return i => { if (i === was) return; was = i; L.forEach((c, k) => { flag(c, 'is', k === i); flag(c, 'was', k < i); }); }; }
class Scene { constructor(id, draw) { this.el = $(id); this.pin = $('.pin', this.el); this.draw = draw; this.p = null; }
  measure() { this.top = this.el.getBoundingClientRect().top + scrollY - navH; this.len = this.el.offsetHeight - this.pin.offsetHeight; this.h = this.pin.offsetHeight; this.w = this.pin.offsetWidth; this.p = null; }
  at(p) { return this.top + p * this.len; }
  tick(y, dt) { const t = clamp((y - this.top) / this.len); if (y < this.top - innerHeight * 1.2 || y > this.top + this.len + innerHeight * 1.2) { if (this.p !== t) this.draw(this.p = t); return; }
    if (this.p === null) this.p = t; const n = Math.abs(t - this.p) < .00005 ? t : lerp(this.p, t, 1 - Math.exp(-dt * 13)); if (n !== this.p || this.first !== false) { this.p = n; this.first = false; this.draw(n); } } }
let navH = 64;

/* teach */
const ORDER = [31, 57, 29, 39, 37, 56, 61, 64, 74, 11, 16, 55, 69, 72, 0, 8, 13, 15, 80, 4];
const tb = $('.bw'), q = s => $(s, tb), an = {}; $$('.a', tb).forEach(a => an[a.dataset.a] = a); const nt = {}; $$('.nt', tb).forEach(a => nt[a.dataset.c] = a);
const outs = $$('.out', tb), bars = $$('.bars li'), tcap = caps($('.teach')), X = [q('.x1'), q('.x2')], px = [$('#px1'), $('#px2')];
const A0 = .23, A1 = .36, B0 = .375, B1 = .5;
let cc = 60; // cell size
/* he steps down the diagonal: peck the next cell, hop onto its line, peck again */
function stairs(p, a, b) { const u = seg(p, a, b) * 8.45, i = Math.min(8, Math.floor(u)), f = u - i; return { i, pk: clamp(f / .42), hop: i > 7 ? 0 : clamp((f - .45) / .55) }; }
function teachDraw(p) {
  tcap(p < .09 ? 0 : p < .22 ? 1 : p < .5 ? 2 : p < .61 ? 3 : p < .72 ? 4 : 5);
  const st = p < .09 ? -1 : p < .22 ? 0 : p < .61 ? 1 : 2; bars.forEach((b, i) => { flag(b, 'is', i === st); flag(b, 'was', i < st); });
  flag(tb, 'eights', p > .1 && p < .72); flag(tb, 'struck', p > .6);
  flag(q('.hc1'), 'is', p > .115 && p < .5); flag(q('.hc9'), 'is', p > .165 && p < .5); flag(q('.hr1'), 'is', p > .5 && p < .73); flag(q('.hr9'), 'is', p > .51 && p < .73);
  [[A0, A1], [B0, B1]].forEach(([a, b], k) => { const s = stairs(p, a, b), l = p <= a ? 0 : clamp((s.i - 1 + ease(s.pk)) / 8); X[k].style.strokeDashoffset = 1 - l; X[k].style.visibility = l > 0 ? '' : 'hidden'; flag(X[k], 'fade', p > .52);
    const n = Math.min(8, s.i), h = s.hop, x = (n - .2 + h) * cc, y = (n + ease(h) - .55 * 4 * h * (1 - h)) * cc; px[k].style.transform = `translate(${f2(k ? cc * 9 - x : x)}px,${f2(y)}px)`; });
  X.forEach(x => x.parentNode && (x.style.display = p > .74 ? 'none' : ''));
  flag(q('.r1'), 'is', p > A0 + .004 && p < .72); flag(q('.r4'), 'is', p > A1 - .004 && p < .72); flag(q('.r2'), 'is', p > B0 + .004 && p < .72); flag(q('.r3'), 'is', p > B1 - .004 && p < .72);
  outs.forEach(o => flag(o, 'fell', p > .555)); flag(q('.target'), 'is', p > .6 && p < .75);
  flag(an[76], 'is', p > .655); flag(nt[76], 'gone', p > .65);
  const k = Math.floor(seg(p, .75, .9) * 20.01); ORDER.forEach((c, i) => { flag(an[c], 'is', i < k); flag(nt[c], 'gone', i < k); });
  flag(tb, 'solved', p > .912);
}
const stairPose = (a, b, k) => add => { const p = teach.p || 0, s = stairs(p, a, b), w = s.hop > 0 ? 0 : Math.sin(clamp(s.pk) * Math.PI) ** .7, h = s.hop;
  add.lean = -64 * w - (h ? 6 : 0); add.by = 6 * w; add.sy = h ? .1 * Math.sin(h * Math.PI) : -.12 * w; add.ady = add.bdy = -5 * Math.sin(h * Math.PI); add.adx = 2.5 * Math.sin(h * Math.PI * 2); add.bdx = 3 * Math.sin(h * Math.PI * 2); add.wing = h ? -80 * Math.sin(h * Math.PI) : 0;
  const t = s.i + h > .45 ? 'ink' : 'lit'; if (T.tone !== t) { T.tone = t; paint(); } T.face = k ? 1 : -1; };
const teach = new Scene('#teach', teachDraw);
const NOTE = {}; $$('.nt', tb).forEach(g => NOTE[g.dataset.c] = $$('.n', g).map(n => n.textContent));
const hits = $$('.hit', tb), peek = $('.peek'); let pkT;
hits.forEach((h, i) => { h.addEventListener('click', () => { const c = h.dataset.c, n = NOTE[c], p = teach.p; clearTimeout(pkT); $$('.peeked', tb).forEach(x => x.classList.remove('peeked'));
    const done = an[c].classList.contains('is'); if (!done) nt[c].classList.add('peeked');
    peek.textContent = done ? MSG.solved : c === '76' ? MSG.key : n.length === 2 ? MSG.note.replace('{a}', n[0]).replace('{b}', n[1]) : MSG.notes.replace('{a}', n.join(D < 0 ? '، ' : ', '));
    pkT = setTimeout(() => { peek.textContent = ''; $$('.peeked', tb).forEach(x => x.classList.remove('peeked')); }, 2600);
    if (!T.M && !T.live && cur.host.closest('.teach')) { const r = h.getBoundingClientRect(); T.face = r.left + r.width / 2 > base(T.host).x ? -1 : 1; const o = T.pose; pose(c === '76' ? 'surprised' : 'look'); peck(1); const me = cur; setTimeout(() => { if (cur === me && !T.M) pose(o); }, 1200); } });
  h.addEventListener('keydown', e => { const s = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!s) return; e.preventDefault(); const n = hits[(i + s + hits.length) % hits.length]; h.tabIndex = -1; n.tabIndex = 0; n.focus({ preventScroll: true }); }); });

/* day */
const DZ = .8, old = p => p / DZ; // the last fifth of the scene is the missed day
const walkT = p => ease(seg(old(p), .69, .785));
/* the camera pans to the fire and he walks along the ground with it */
const stroll = add => { const ph = stride / (8 * T.size / 34) * Math.PI, w = (p, i) => { add[i + 'dx'] = -4 * Math.cos(p); add[i + 'dy'] = -Math.max(0, -Math.sin(p)) * 3.6; }; if (old(day.p) > .691 && old(day.p) < .784) { w(ph, 'a'); w(ph + Math.PI, 'b'); add.by = -Math.abs(Math.sin(ph)) * 1.3; } T.face = -D; };
const dcap = caps($('.day')), dpin = $('.day .pin'), sun = $('.sun'), night = $('.night'), pfEl = $('#pf'), seat = $('.seat'), camp = $('.camp'), world = $('.world'), tows = $$('.tower').map(t => { const a = $$('.a', t); return a; });
const craft = $('.craft'), fes = $$('.fe', craft), wi = $('.wi', craft), missI = $('.week .miss i');
let dark = 0, sunSz = 200, sunX = .5, capBase = 260, wx = [0, 0], stride = 0;
const day = new Scene('#day', q => {
  const p = old(q);
  dcap(p < .2 ? 0 : p < .41 ? 1 : p < .616 ? 2 : p < .775 && innerHeight < 500 ? -1 : p < .88 ? 3 : 4);
  [[.01, .18], [.23, .39], [.45, .6]].forEach(([a, b], i) => { const n = Math.floor(seg(p, a, b) * (tows[i].length + .01)); if (tows[i].n !== n) { tows[i].n = n; tows[i].forEach((d, k) => flag(d, 'is', k < n)); } });
  const tall = innerHeight > innerWidth, t = seg(p, 0, tall ? .36 : .34), sz = sunSz, H = day.h - $('.ground').offsetHeight, W = day.w - sz; // the sun runs one tower ahead of Tori, so they never overlap
  // half a circle: up from behind the ground, over the top, down behind it again
  const an = Math.PI * t, x = lerp(tall ? .3 : sunX, tall ? 1.04 : 1, (1 - Math.cos(an)) / 2) * W, top = tall ? Math.max(0, H - sz - capBase) : H - sz * 1.12; // wide screens: over the skyline, clear of the words
  const y = sz * 1.12 - Math.sin(an) * (top + sz * 1.12);
  sun.style.transform = `translate(${f2(D > 0 ? x : W - x)}px,${f2(y)}px)`; sun.style.visibility = p > .66 ? 'hidden' : '';
  dark = ease(seg(p, .6, .665)); night.style.transform = `scaleY(${dark.toFixed(4)})`; flag(dpin, 'dusk', dark > .9);
  world.style.transform = `translate(${f2(-D * day.w * walkT(q))}px,0)`;
  pfEl.style.transform = `translateX(${f2(lerp(wx[0], wx[1], walkT(q)))}px)`; stride = walkT(q) * (day.w - Math.abs(wx[1] - wx[0]));
  flag(dpin, 'camped', p > .77); flag(dpin, 'lit', p > .81);
  // the missed day: 24 cracks, three feathers gather, they are a wing, the wing lands on the day, 24 is whole again
  flag(dpin, 'cracked', q > .725 && q < .975); flag(dpin, 'apart', q > .725 && q < .935); [.755, .785, .815].forEach((a, i) => flag(fes[i], 'is', q > a));
  flag(craft, 'joined', q > .865); const fly = q > .905; if (fly !== craft.fly) { craft.fly = fly; if (fly) { const a = wi.getBoundingClientRect(), b = missI.getBoundingClientRect(); wi.style.transform = `translate(${f2(b.left + b.width / 2 - a.left - a.width / 2)}px,${f2(b.top + b.height / 2 - a.top - a.height / 2)}px) scale(${f2(b.width * .8 / a.width)})`; } else wi.style.transform = ''; }
  flag(dpin, 'winged', q > .935);
});
/* library */
const lib$ = $$('.lib .move'), cols = $$('.lib .col'); let LW = 300, LH = 90;
const lib = new Scene('#library', p => { const c = clamp(p / .93) * 9, t = `translate(${f2(-D * c * LW)}px,${f2(c * LH)}px)`; lib$.forEach(m => m.style.transform = t); cols.forEach((k, i) => flag(k, 'is', p >= libAt(i) - .001)); });
const libAt = i => i ? .93 * (i - .42) / 9 : -1;
const scenes = [teach, day, lib];

/* ---------- cues: where he is for every point of the page ---------- */
let cues = [], cur = null;
function plan() {
  navH = $('.nav').offsetHeight; scenes.forEach(s => s.measure()); cc = tb.offsetWidth / 9; LW = cols[0].offsetWidth - 1; LH = innerHeight * parseFloat(getComputedStyle(cols[0].closest('.lib')).getPropertyValue('--H')) / 100;
  capBase = $('.day .caps').offsetTop + Math.max(...$$('.day .cap').slice(0, 3).map(c => c.offsetHeight)) + 18;
  sunSz = parseFloat(getComputedStyle(sun).width) || 200;
  { const r = $('.day .tower').getBoundingClientRect(), s0 = $('.sky').getBoundingClientRect(), e = D > 0 ? r.right - s0.left : s0.right - r.left; sunX = clamp(e / Math.max(1, day.w - sunSz), .3, .8); } // it starts just past the first tower
  { const mid = n => { const r = n.getBoundingClientRect(); return r.left + r.width / 2; }, pane0 = $('.sky').getBoundingClientRect().left, camp0 = camp.getBoundingClientRect().left; wx = [mid($('.t2')) - pane0, mid(seat) - camp0]; day.p = null; }
  const vh = innerHeight, wide = innerWidth > 820, C = (y, id, o = {}) => ({ y, host: $('#' + id), tone: 'ink', pose: 'stand', ...o });
  const docY = id => base($('#' + id)).y + scrollY;
  cues = [
    C(-1e9, 'ph', { face: 'out' }),
    C(teach.top - vh * .5, 'pa', { tone: 'lit', pose: 'think', face: 'r' }),
    C(teach.at(.1), 'pa', { tone: 'lit', pose: 'look', face: 'l', enter: () => peck(2) }),
    C(teach.at(.155), 'pb', { tone: 'lit', pose: 'look', face: 'r', enter: () => peck(2) }),
    C(teach.at(A0 - .012), 'px1', { tone: 'lit', live: stairPose(A0, A1, 0), face: 'r' }),
    C(teach.at(B0 - .012), 'px2', { tone: 'lit', live: stairPose(B0, B1, 1), face: 'l' }),
    C(teach.at(.51), 'p9', { pose: 'look', face: 'l', enter: () => wait(120).then(() => peck(2)) }),
    C(teach.at(.64), 'p9', { pose: 'idea', face: 'l', enter: () => peck(1) }),
    C(teach.at(.735), 'pc', { tone: 'lit', pose: 'proud', face: 'l' }),
    C(teach.at(.915), 'pc', { tone: 'lit', pose: 'cheer', face: 'l', jump: true, enter: () => flap(4) }),
    C(day.top - vh * .42, 'pt0', { pose: 'happy', face: 'out' }),
    C(day.at(.04 * DZ), 'pt0', { pose: 'look', face: 'out' }),
    C(day.at(.2 * DZ), 'pt1', { pose: 'stand', face: 'in' }), C(day.at(.41 * DZ), 'pt2', { pose: 'think', face: 'out', toneOf: toneHere }),
    C(day.at(.585 * DZ), 'pt2', { pose: 'happy', face: 'in', toneOf: toneHere }),
    C(day.at(.672 * DZ), 'pf', { tone: 'lit', pose: 'stand', face: 'in', live: stroll, low: true }), C(day.at(.79 * DZ), 'pf', { tone: 'lit', pose: 'sit', face: 'in' }), C(day.at(.725), 'pf', { tone: 'lit', pose: 'sitlook', face: 'in' }), C(day.at(.94), 'pf', { tone: 'lit', pose: 'sitwave', face: 'in', enter: () => flap(4) }),
    ...Array.from({ length: 10 }, (_, i) => C(i ? lib.at(libAt(i)) : lib.top - vh * .3, 'pl' + i, { pose: i === 9 ? 'cheer' : i === 6 ? 'xwing' : i % 3 === 2 ? 'up' : 'stand', face: i === 9 ? 'out' : 'in', low: true, clear: true, enter: i === 9 ? () => flap(5) : null })),
    C(docY('ps1') - vh * .8, 'ps1', { side: true, pose: 'happy', face: 'out' }),
    ...(wide ? [C(docY('ps1') - vh * .5, 'ps2', { side: true, pose: 'look', face: 'in' })] : []),
    C(docY('ps3') - vh * .62, 'ps3', { side: true, tone: wide ? 'lit' : 'ink', pose: 'point', face: 'out' }),
    C(docY('pnap') - vh * .72, 'pnap', { side: true, pose: 'sleep', face: 'l' }),
    C(Math.min(docY('pe') - vh * .8, root.scrollHeight - vh - 40), 'pe', { pose: 'cheer', face: 'l', hit: () => { const f = $('.frame'); f.classList.remove('dip'); void f.offsetWidth; f.classList.add('dip'); flap(4); } })
  ].filter(c => c.host && c.host.getClientRects().length + (c.host.parentElement && c.host.parentElement.getClientRects().length)); // a place someone's browser hides is no place for him
}
function direct(y) {
  let c = cues[0]; for (const k of cues) if (k.y <= y) c = k;
  if (cur && cur.host === c.host && cur.pose === c.pose && cur.y === c.y) return;
  const same = cur && cur.host === c.host; cur = c; T.live = null; if (c.host.id !== 'ph') { G.run++; nodes.dig.textContent = ''; }
  const land = () => { if (cur !== c) return; T.live = c.live || null; if (c.enter) c.enter(); };
  if (same && T.host === c.host && !T.M && !c.jump) { if (c.face) T.face = dirOf(c.face); pose(c.pose); land(); }
  else goTo(c.host, { pose: c.pose, face: c.face, tone: c.tone, hit: c.hit, low: c.low, clear: c.clear, side: c.side, jump: same && c.jump }).then(ok => { if (ok) land(); });
}
let last = 0, rs;
function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(.04, (t - last) / 1000 || .016); last = t; const y = scrollY;
  for (const s of scenes) s.tick(y, dt);
  direct(y);
  if (cur.toneOf && !T.M && T.host) { const n = cur.toneOf(); if (n !== T.tone) { T.tone = n; paint(); } }
  autoPlay(); stepTori(dt);
}
for (const ev of ['pointermove', 'pointerdown']) addEventListener(ev, e => { ptr = { x: e.clientX, y: e.clientY }; ptrAt = clock; ptrMouse = e.pointerType === 'mouse'; }, { passive: true });
const replan = () => { clearTimeout(rs); rs = setTimeout(() => { plan(); cur = null; }, 120); };
let ww = innerWidth, wh = innerHeight; addEventListener('resize', () => { if (innerWidth === ww && Math.abs(innerHeight - wh) < 130) return; ww = innerWidth; wh = innerHeight; replan(); });
new ResizeObserver(() => { if (cues.length && Math.abs(root.scrollHeight - docH) > 3) { docH = root.scrollHeight; replan(); } }).observe(document.body); let docH = root.scrollHeight;
plan(); if (document.fonts) document.fonts.ready.then(replan);
window.__tori = { T, G, goTo, pose, scenes, get cues() { return cues; }, get cur() { return cur; } };
requestAnimationFrame(frame);
})();
window.toriUp = true;
