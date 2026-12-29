/* Tori, the site's own rig (docs/site-r2/a/tori.js) as a small class, so a page can have him where he stands: springs, one
   pose at a time, a hop, a flap, a look. On the dark theme he keeps his black body with a paper outline, as in the app.
   Still when the reader asked for less motion: every pose is then its end state. */
const RAD = Math.PI / 180, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, f2 = n => n.toFixed(2);
const REST = { sy: 1, lean: 0, tilt: 0, by: 0, wing: 35, far: 60, beak: 0, px: 20.8, py: 19.8, eh: 1, adx: 0, ady: 0, bdx: 0, bdy: 0, sit: 0, up: 0 };
const POSE = {
  stand: {}, look: { px: 20.4, py: 21.2, tilt: -4 }, up: { px: 21.4, py: 17.3, tilt: 7 }, down: { px: 20.4, py: 21.6, tilt: -9, lean: -6 },
  point: { wing: 140, tilt: -4, px: 20.6, py: 21 }, think: { tilt: 8, wing: 125, px: 24, py: 17.4, acc: 'dots' }, happy: { tilt: -6, wing: -60, beak: .75, eye: 'happy' }, wave: { wing: -75, beak: .75, eye: 'happy' },
  cheer: { tilt: -10, wing: -85, far: -100, beak: 1, eye: 'happy' }, proud: { tilt: -14, wing: 50, eye: 'content' }, oops: { tilt: 12, far: -110, eye: 'oops' }, surprised: { tilt: -4, wing: -30, far: -80, beak: .75, px: 22.6, py: 19.6, acc: 'bang' },
  sit: { sit: 1 }, sleep: { sit: 1, tilt: 8, wing: 45, eye: 'shut', acc: 'zzz' },
};
const LID = { happy: 'M20.1 22.1L23.5 17.5L26.9 22.1', content: 'M20.1 21.3L23.5 19.1L26.9 21.3', oops: 'M20.1 19.9L23.5 22.1L26.9 19.9', shut: 'M20.1 21.9H26.9' };
const SPRING = { sy: [430, 17], lean: [500, 34], tilt: [240, 18], wing: [300, 20], far: [500, 40], def: [300, 28] };
export const still = matchMedia('(prefers-reduced-motion: reduce)');
const wingD = (x, y, a) => { const b = a > 90 ? a - 90 : a + 90; return `M${x} ${y}L${f2(x + 13 * Math.cos(a * RAD))} ${f2(y + 13 * Math.sin(a * RAD))}L${f2(x + 6.5 * Math.cos(b * RAD))} ${f2(y + 6.5 * Math.sin(b * RAD))}Z`; };
const farD = a => { const b = a - 90; return `M35 19L${f2(35 + 13 * Math.cos(a * RAD))} ${f2(19 + 13 * Math.sin(a * RAD))}L${f2(35 + 6.5 * Math.cos(b * RAD))} ${f2(19 + 6.5 * Math.sin(b * RAD))}Z`; };
export class Bird {
  /** [size]: his body's height in px, feet on the host's bottom edge. [face]: 1 looks left (as drawn), -1 right */
  constructor(host, { size = 56, pose = 'stand', face = 1, idle = false } = {}) {
    this.el = document.createElement('span'); this.el.className = 'bird'; this.el.setAttribute('aria-hidden', 'true');
    this.el.innerHTML = `<svg viewBox="-6 -10 60 58"><g data-n="all"><path data-n="far" class="bw"/><path data-n="lb" class="bl"/><path data-n="la" class="bl"/><g data-n="upper"><path data-n="beak" class="bb"/><path class="bk" d="M14 10L30 10L44 24L44 30L38 34L14 34Z"/><path data-n="wing" class="bw"/><rect data-n="eye" class="be" x="20.1" width="6.8"/><rect data-n="pup" class="bp" width="2.2" height="2.2"/><path data-n="lid" class="bd"/></g>
<g data-n="bang" class="ba"><path d="M45 -3v5"/><rect x="44.1" y="3.2" width="1.8" height="1.8"/></g><g data-n="dots" class="bw"><rect x="37" y="3" width="2.2" height="2.2"/><rect x="40.8" y="1.4" width="2.2" height="2.2"/><rect x="44.6" y="-.2" width="2.2" height="2.2"/></g><g data-n="zzz" class="bz"><path d="M40 4h3.4l-3.4 3.4h3.4"/><path d="M45 -1h2.4l-2.4 2.4h2.4"/></g></g></svg>`;
    this.n = {}; this.el.querySelectorAll('[data-n]').forEach(x => this.n[x.dataset.n] = x);
    const k = size / 34; this.el.style.cssText = `width:${60 * k}px;height:${58 * k}px;margin-bottom:${-4 * k}px`;
    host.append(this.el);
    this.P = { ...REST }; this.V = {}; for (const x in REST) this.V[x] = 0; this.acts = []; this.idle = idle; this.nextBlink = 3 + Math.random() * 4; this.clock = 0; this.face = face; this.m = {};
    this.pose(pose, true);
  }
  pose(n, now) { const q = POSE[n] || {}; this.at = n; this.G = { ...REST, ...q }; this.eye = q.eye || 'open'; this.acc = q.acc || ''; if (now || still.matches) { this.P = { ...this.G }; for (const x in this.V) this.V[x] = 0; this.draw(this.P); } else this.wake(); }
  act(dur, fn) { if (still.matches) return Promise.resolve(); return new Promise(r => { this.acts.push({ t: 0, dur, fn, r }); this.wake(); }); }
  flap(n = 3) { return this.act(.13 * n, (u, o) => { const w = Math.sin(u * n * Math.PI) ** 2; o.wing = lerp(o.wing, -80, w); if (w > .3) o.far = -100; }); }
  hop(h = 9, dur = .42) { this.V.sy = 5; return this.act(dur, (u, o) => { o.up -= 4 * h * u * (1 - u); const v = 1 - 2 * u; o.adx += 2.5 * v; o.bdx += 3 * v; o.ady -= 4 * Math.sin(u * Math.PI); o.bdy -= 3 * Math.sin(u * Math.PI); }).then(() => { this.V.sy = -4; this.wake(); }); }
  nod() { return this.act(.5, (u, o) => { o.tilt -= 12 * Math.sin(u * Math.PI); }); }
  shake() { return this.act(.5, (u, o) => { o.tilt += Math.sin(u * Math.PI * 5) * 9 * (1 - u); }); }
  wake() { if (this.raf || !this.el) return; let last = performance.now(); const f = now => { const dt = Math.min(.033, (now - last) / 1000); last = now; this.raf = this.step(dt) && this.el?.isConnected ? requestAnimationFrame(f) : 0; if (!this.raf && this.idle && this.el?.isConnected) this.nap = setTimeout(() => this.blink(), this.nextBlink * 1000); }; this.raf = requestAnimationFrame(f); }
  blink() { if (!this.el?.isConnected || document.hidden) { if (this.el?.isConnected) this.nap = setTimeout(() => this.blink(), 4000); return; } this.nextBlink = 3 + Math.random() * 5; this.act(.16, (u, o) => { o.eh = .16; }); }
  step(dt) {
    const h = dt / 2; let busy = false;
    for (let i = 0; i < 2; i++) for (const k in this.P) { const [s, c] = SPRING[k] || SPRING.def; this.V[k] += (s * (this.G[k] - this.P[k]) - c * this.V[k]) * h; this.P[k] += this.V[k] * h; }
    for (const k in this.P) if (Math.abs(this.V[k]) > .02 || Math.abs(this.G[k] - this.P[k]) > .01) { busy = true; break; }
    const o = { ...this.P }; this.acts = this.acts.filter(a => { a.t += dt; const u = Math.min(1, a.t / a.dur); if (u < 1) { a.fn(u, o); return true; } a.r(); return false; });
    this.draw(o); return busy || this.acts.length > 0;
  }
  set(n, a, v) { const k = n + a; if (this.m[k] !== v) { this.m[k] = v; this.n[n].setAttribute(a, v); } }
  draw(o) {
    const sit = clamp(o.sit), by = o.by + 10 * sit, sx = 1 / Math.sqrt(Math.max(.4, o.sy)), open = this.eye === 'open', h = 6.8 * clamp(o.eh, .16, 1.15), b = clamp(o.beak, 0, 1.15);
    this.set('all', 'transform', `translate(26 ${f2(44 + o.up)}) scale(${f2(this.face * sx)} ${o.sy.toFixed(3)}) rotate(${f2(o.tilt)}) translate(-26 -44)`);
    this.set('upper', 'transform', `translate(0 ${f2(by)}) rotate(${f2(o.lean)} 26 33.5)`);
    const leg = (x, dx, dy) => { const fy = 43 + dy, gx = x + dx, hy = 33 + by; return sit > .6 ? `M${x} ${f2(hy)}L${f2(x + dx)} ${f2(hy + 10)}` : `M${x} ${f2(hy)}L${f2(gx)} ${f2(fy + 1)}M${f2(gx + 1.6)} ${f2(fy)}H${f2(gx - 3.6)}`; };
    this.set('la', 'd', leg(21, o.adx, o.ady)); this.set('lb', 'd', leg(31, o.bdx, o.bdy));
    this.set('beak', 'd', `M14.5 21L6 ${f2(24.5 - 3.9 * b)}L14.5 ${f2(24.5 - .4 * b)}ZM14.5 ${f2(24.5 + .5 * b)}L${f2(6 + 1.6 * b)} ${f2(24.5 + 4.5 * b)}L14.5 28Z`);
    this.set('wing', 'd', wingD(31, 24, o.wing)); this.set('far', 'd', farD(o.far)); this.set('far', 'opacity', o.far < 20 ? 1 : 0);
    this.set('eye', 'opacity', open ? 1 : 0); this.set('pup', 'opacity', open && o.eh > .5 ? 1 : 0); this.set('lid', 'opacity', open ? 0 : 1);
    if (open) { this.set('eye', 'y', f2(20.9 - h / 2 - .4)); this.set('eye', 'height', f2(h)); this.set('pup', 'x', f2(clamp(o.px, 20.1, 24.7))); this.set('pup', 'y', f2(clamp(o.py, 17.1, 21.7))); } else this.set('lid', 'd', LID[this.eye]);
    for (const a of ['bang', 'dots', 'zzz']) this.set(a, 'opacity', this.acc === a ? 1 : 0);
  }
  gone() { clearTimeout(this.nap); cancelAnimationFrame(this.raf); this.el?.remove(); this.el = null; }
}
