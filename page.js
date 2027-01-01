// slug, parallax and the handiwork gallery
class DCLogic { constructor(p) { this.props = p || {}; } setState(f) { this.state = { ...this.state, ...(typeof f === 'function' ? f(this.state) : f) }; this.changed && this.changed(); } }
class Component extends DCLogic {
constructor(props) {
super(props);
this.mq = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
this.state = { resting: this.mq.matches };
this.setRoot = (el) => { this.root = el; };
this.toggle = () => this.setState((s) => ({ resting: !s.resting }));
}
renderVals() {
return { setRoot: this.setRoot, toggle: this.toggle, resting: this.state.resting, restLabel: this.state.resting ? 'Wake the slug' : 'Rest the slug' };
}
componentDidMount() {
const R = this.root; if (!R) return;
this.cv = R.querySelector('[data-life]'); this.cx = this.cv.getContext('2d'); this.film = R.querySelector('[data-slime]');
this.spr = {}; R.querySelectorAll('[data-sprite]').forEach((i) => { this.spr[i.dataset.sprite] = i; });
this.deep = [...R.querySelectorAll('[data-depth]')].map((el) => ({ el, k: +el.dataset.depth, y: 0 }));
this.ptr = { x: 0, y: 0, at: -1e9, page: false }; this.T = 0; this.last = 0; this.trail = []; this.mem = new Map(); this.slug = null;
/* a mouse is followed where it is on screen; a finger leaves a spot on the page to crawl to */
this.onMove = (e) => { const p = this.ptr, r = R.getBoundingClientRect(); p.page = e.pointerType !== 'mouse'; p.x = e.clientX - (p.page ? r.left : 0); p.y = e.clientY - (p.page ? r.top : 0); p.at = this.T; };
this.onDown = (e) => { this.onMove(e); const r = R.getBoundingClientRect(); if (this.slug && Math.hypot(this.slug.x - e.clientX + r.left, this.slug.y - e.clientY + r.top) < 70) this.slug.shy = 2.6; };
this.onMq = () => this.setState({ resting: this.mq.matches });
addEventListener('pointermove', this.onMove, { passive: true }); addEventListener('pointerdown', this.onDown, { passive: true });
if (this.mq.addEventListener) this.mq.addEventListener('change', this.onMq);
this.gallery();
const loop = (now) => { this.raf = requestAnimationFrame(loop); if (innerHeight > 2200 && now - this.last < 32) return; const dt = Math.min(0.05, (now - this.last) / 1000 || 0.016); this.last = now; this.frame(dt); };
this.raf = requestAnimationFrame(loop);
}
componentWillUnmount() {
cancelAnimationFrame(this.raf); removeEventListener('pointermove', this.onMove); removeEventListener('pointerdown', this.onDown);
if (this.mq.removeEventListener) this.mq.removeEventListener('change', this.onMq);
if (this.film) this.film.textContent = '';
}
/* fixations: swipe, scroll, arrows or the timeline; it opens on the current one */
gallery() {
const R = this.root, g = R.querySelector('[data-gallery]'); if (!g) return;
const S = [...g.querySelectorAll('[data-slide]')], stops = [...R.querySelectorAll('[data-go]')], arr = [...R.querySelectorAll('[data-step]')]; let cur = 0;
const left = (i) => S[i].offsetLeft - S[0].offsetLeft, mark = (i) => { cur = i; stops.forEach((b, k) => b.setAttribute('aria-current', String(k === i))); arr.forEach((b) => b.setAttribute('aria-disabled', String(+b.dataset.step < 0 ? i === 0 : i === S.length - 1))); const ol = R.querySelector('[data-line]'), li = stops[i] && stops[i].parentNode; if (ol && li && ol.scrollWidth > ol.clientWidth + 2) ol.scrollTo({ left: li.offsetLeft - ol.clientWidth / 3, behavior: 'smooth' }); };
const go = (i) => { i = Math.max(0, Math.min(S.length - 1, i)); g.scrollTo({ left: left(i), behavior: this.mq.matches ? 'auto' : 'smooth' }); mark(i); this.hold = Date.now() + 700; };
stops.forEach((b) => { b.onclick = () => go(+b.dataset.go); }); arr.forEach((b) => { b.onclick = () => go(cur + +b.dataset.step); });
g.addEventListener('scroll', () => { if (Date.now() < (this.hold || 0)) return; let b = 0, m = 1e9; S.forEach((_, i) => { const d = Math.abs(left(i) - g.scrollLeft); if (d < m) { m = d; b = i; } }); if (g.scrollLeft + g.clientWidth >= g.scrollWidth - 4) b = S.length - 1; if (b !== cur) mark(b); }, { passive: true });
mark(0);
/* inside each fixation: pick a photo, or press the big one for the next */
S.forEach((el) => { const shots = [...el.querySelectorAll('[data-shot]')], picks = [...el.querySelectorAll('[data-pick]')]; let n = 0; const show = (k) => { n = (k + shots.length) % shots.length; shots.forEach((x, i) => { x.hidden = i !== n; }); picks.forEach((b, i) => b.setAttribute('aria-current', String(i === n))); }; picks.forEach((b, i) => { b.onclick = () => show(i); }); shots.forEach((x) => { if (x.tagName === 'IMG' && shots.length > 1) { x.style.cursor = 'pointer'; x.onclick = () => show(n + 1); } }); });
/* daylight on the left, headlights on the right */
R.querySelectorAll('[data-compare]').forEach((el) => { const lit = el.querySelector('[data-lit]'), bar = el.querySelector('[data-bar]'), inp = el.querySelector('input'); let held = false; const set = (v) => { v = Math.max(0, Math.min(100, v)); lit.style.clipPath = 'inset(0 0 0 ' + v + '%)'; bar.style.left = v + '%'; inp.value = v; }; const at = (e) => { const r = el.getBoundingClientRect(); set((e.clientX - r.left) / r.width * 100); }; el.onpointerdown = (e) => { held = true; el.setPointerCapture(e.pointerId); at(e); }; el.onpointermove = (e) => { if (held) at(e); }; el.onpointerup = el.onpointercancel = () => { held = false; }; inp.oninput = () => set(+inp.value); });
}
frame(dt) {
const rr = this.root.getBoundingClientRect(); this.ox = rr.left; this.oy = rr.top; this.W = rr.width; this.H = innerHeight; this.rest = this.state.resting;
if (!this.rest) this.T += dt;
/* mild parallax: pieces slip a few pixels against each other as the page scrolls */
const still = this.mq.matches || this.H > 2200;
for (const q of this.deep) { const r = q.el.parentNode.getBoundingClientRect(); if (!still && (r.bottom < -200 || r.top > this.H + 200)) continue; const y = still ? 0 : Math.max(-36, Math.min(36, (r.top + r.height / 2 - this.H / 2) * q.k)); if (Math.abs(y - q.y) > 0.1 || (y === 0 && q.y)) { q.y = y; q.el.style.translate = '0 ' + y.toFixed(2) + 'px'; } }
const on = this.props.slug ?? true; this.cv.style.display = this.film.style.display = on ? 'block' : 'none'; if (on) this.runSlug(dt);
}
runSlug(dt) {
let s = this.slug; const W = this.W, H = this.H, vy = -this.oy, vh = Math.min(H, 900);
if (!s) { s = this.slug = { x: W * 0.07, y: vy + Math.min(H * 0.86, 640), h: -0.25, sp: [], shy: 0, away: 0, goal: null, gt: 0, eye: 1, dist: 0 }; for (let i = 0; i < 144; i++) s.sp.push([s.x - i * 2, s.y + i * 0.4 + Math.sin(i * 0.06) * 5]); }
if (!this.rest) {
s.away = (s.y < vy - 160 || s.y > vy + H + 160) ? s.away + dt : 0;
if (s.away > 2) { const L = Math.random() < 0.5; s.x = L ? -40 : W + 40; s.y = vy + vh * (0.35 + Math.random() * 0.5); s.h = L ? 0 : Math.PI; s.sp = []; for (let i = 0; i < 144; i++) s.sp.push([s.x - Math.cos(s.h) * i * 2, s.y]); s.away = 0; s.goal = null; this.trail.push(null); }
const chase = this.T - this.ptr.at < 20; let gx, gy;
if (chase) { gx = this.ptr.x - (this.ptr.page ? 0 : this.ox); gy = this.ptr.y - (this.ptr.page ? 0 : this.oy); }
else { if (!s.goal || this.T > s.gt || Math.hypot(s.goal[0] - s.x, s.goal[1] - s.y) < 70) { s.goal = [W * (0.08 + Math.random() * 0.84), vy + vh * (0.12 + Math.random() * 0.78)]; s.gt = this.T + 30; } gx = s.goal[0]; gy = s.goal[1]; }
const D = Math.hypot(gx - s.x, gy - s.y); let da = Math.atan2(gy - s.y, gx - s.x) - s.h; da = Math.atan2(Math.sin(da), Math.cos(da));
s.shy = Math.max(0, s.shy - dt); s.eye += ((s.shy > 0 ? 0.1 : 1) - s.eye) * (1 - Math.exp(-dt * (s.shy > 0 ? 6 : 0.9)));
s.nap = s.nap == null ? 14 : s.nap - dt; if (s.nap < -3.5) s.nap = 16 + Math.random() * 22;
const go = s.shy > 0 || s.nap < 0 || (chase && D < 40) ? 0 : 1, top = this.props.slugSpeed ?? 13;
s.v = (s.v || 0) + (go * top * (0.92 + 0.08 * Math.sin(this.T * 0.31)) - (s.v || 0)) * (1 - Math.exp(-dt * 0.8));
s.ext = (s.ext == null ? 0.8 : s.ext) + (Math.min(1, s.v / top) - (s.ext == null ? 0.8 : s.ext)) * (1 - Math.exp(-dt * 0.55));
const seek = 0.62 * Math.sin(this.T * 0.43) + 0.38 * Math.sin(this.T * 0.71 + 1.7); s.sweep = (s.sweep || 0) + (seek * (0.34 + 0.26 * (1 - Math.min(1, s.v / top))) + Math.max(-0.4, Math.min(0.4, da * 0.5)) - (s.sweep || 0)) * (1 - Math.exp(-dt * 1.4));
const bend = Math.max(-1, Math.min(1, da * 0.9 + seek * 0.28)) * s.v / 58; s.turn = (s.turn || 0) + (bend - (s.turn || 0)) * (1 - Math.exp(-dt * 1.1));
s.h += s.turn * dt; s.look = da; s.x += Math.cos(s.h) * s.v * dt; s.y += Math.sin(s.h) * s.v * dt; s.dist += s.v * dt;
const p = s.sp[0], pd = Math.hypot(p[0] - s.x, p[1] - s.y); if (pd >= 2) { s.sp.unshift([s.x, s.y]); if (s.sp.length > 144) s.sp.pop(); s.off = 0; } else s.off = pd;
const e = s.sp[Math.min(104, s.sp.length - 1)], l = this.trail[this.trail.length - 1]; if (!l || Math.hypot(l[0] - e[0], l[1] - e[1]) > 5) { s.lay = (s.lay || 0) + (l ? Math.hypot(l[0] - e[0], l[1] - e[1]) : 0); this.trail.push([e[0], e[1], this.T, s.lay]); }
while (this.trail.length && (!this.trail[0] || this.T - this.trail[0][2] > 172)) this.trail.shift();
}
/* the eyes are quick even though the animal is not: each stalk aims at the pointer by itself */
{ const p = this.ptr, live = this.T - p.at < 9; s.aim = live ? [p.x - (p.page ? 0 : this.ox), p.y - (p.page ? 0 : this.oy)] : null; s.dt = this.rest ? 0 : dt; s.lamp = [W * 0.7, vy + vh * 0.16]; }
paintSlime(this.film, this.trail, this.T, this.spr, this.mem);
this.drawSlug(s);
}
drawSlug(s) {
const cv = this.cv, c = this.cx, N = 420, k = Math.min(3, Math.max(2, devicePixelRatio || 1)), mid = s.sp[Math.min(46, s.sp.length - 1)], px = Math.round(mid[0] - N / 2), py = Math.round(mid[1] - N / 2);
if (cv.width !== N * k) { cv.width = cv.height = N * k; } c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, N, N); c.translate(-px, -py); cv.style.transform = 'translate3d(' + px + 'px,' + py + 'px,0)';
c.imageSmoothingQuality = 'high'; paintSlug(c, s, this.T, this.spr);
}
}
function rnd(n) { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }
function n1(x, k) { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return (rnd(i + k * 91.7) * (1 - u) + rnd(i + 1 + k * 91.7) * u) * 2 - 1; }
/* the trail is a set of small pictures fixed to the page: each length is painted once, then fades from wet to a dry silver skin */
function paintSlime(box, P, T, spr, mem) {
if (!spr.wet.naturalWidth || !spr.dry.naturalWidth) return; let run = []; const seen = new Set();
const put = (o) => { const z = o.cv.style; z.position = 'absolute'; z.left = o.x0 + 'px'; z.top = o.y0 + 'px'; z.width = o.w + 'px'; z.height = o.h + 'px'; z.opacity = 0; box.appendChild(o.cv); return o; }, drop = (m) => { m.w.cv.remove(); m.d.cv.remove(); };
const flush = () => { for (let i = 0; i < run.length - 1; ) { const id = Math.floor(run[i][3] / 100); let j = i; while (j < run.length - 1 && Math.floor(run[j][3] / 100) === id) j++; if (j === i) j++; const j2 = Math.min(run.length - 1, j + 2), q = run.slice(i, j2 + 1), age = T - run[Math.floor((i + j) / 2)][2], full = j < run.length - 1 && j2 === j + 2; i = j; if (q.length < 3) continue; seen.add(id);
let m = mem.get(id); if (!m || (!m.full && m.n !== q.length)) { const n = { full, n: q.length, w: put(soft(strip(spr.wet, q), q, 1, 1)), d: put(soft(strip(spr.dry, q), q, 1, 1)) }; if (m) drop(m); m = n; mem.set(id, m); }
const al = age < 55 ? 1 : Math.max(0, 1 - (age - 55) / 115), wet = Math.max(0, 0.5 - age / 90), a = (al * wet).toFixed(2), b = (al * (1 - wet)).toFixed(2); if (m.a !== a) { m.a = a; m.w.cv.style.opacity = a; } if (m.b !== b) { m.b = b; m.d.cv.style.opacity = b; } } run = []; };
for (const p of P) { if (p) run.push(p); else flush(); } flush(); for (const [k, m] of mem) if (!seen.has(k)) { drop(m); mem.delete(k); }
}
function strip(im, q, d0) {
let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of q) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
x0 = Math.floor(x0 - 22); y0 = Math.floor(y0 - 22); const w = Math.ceil(x1 + 22 - x0), h = Math.ceil(y1 + 22 - y0), k = Math.min(3, Math.max(2, devicePixelRatio || 1)), cv = document.createElement('canvas'); cv.width = w * k; cv.height = h * k; const c = cv.getContext('2d'); c.scale(k, k); c.translate(-x0, -y0);
const n = q.length, N = q.map((p, i) => { const a = q[Math.max(0, i - 1)], b = q[Math.min(n - 1, i + 1)], m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / m, (b[0] - a[0]) / m]; });
for (let i = 0; i < n - 1; i++) { const a = q[i], b = q[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!L) continue; const g = Math.atan2(b[1] - a[1], b[0] - a[0]), R = 18, e = 0.35, ux = Math.cos(g) * e, uy = Math.sin(g) * e, m = N[i], o = N[i + 1];
c.save(); c.beginPath(); c.moveTo(a[0] + m[0] * R - ux, a[1] + m[1] * R - uy); c.lineTo(b[0] + o[0] * R + ux, b[1] + o[1] * R + uy); c.lineTo(b[0] - o[0] * R + ux, b[1] - o[1] * R + uy); c.lineTo(a[0] - m[0] * R - ux, a[1] - m[1] * R - uy); c.closePath(); c.clip(); c.globalCompositeOperation = 'copy';
let u = (a[3] * 3) % 1800; if (u > 1770) u -= 1770; c.translate(a[0], a[1]); c.rotate(g); const pad = 4, ux0 = Math.max(0, u - pad * 3); c.drawImage(im, ux0, 0, Math.min(1800 - ux0, (L + pad * 2) * 3), 108, (ux0 - u) / 3, -R, Math.min(1800 - ux0, (L + pad * 2) * 3) / 3, R * 2); c.restore(); }
return { cv, x0, y0, w, h };
}
function soft(o, q, a, b) { const c = o.cv.getContext('2d'); c.globalCompositeOperation = 'destination-out'; for (const [on, p, r] of [[a, q[0], q[1]], [b, q[q.length - 1], q[q.length - 2]]]) { if (!on) continue; const m = Math.hypot(r[0] - p[0], r[1] - p[1]) || 1, g = c.createLinearGradient(p[0], p[1], p[0] + (r[0] - p[0]) / m * 9, p[1] + (r[1] - p[1]) / m * 9); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(p[0], p[1], 22, 0, 7); c.fill(); } return o; }
const HW = [0.42, 0.46, 0.485, 0.5, 0.54, 0.62, 0.7, 0.76, 0.785, 0.795, 0.785, 0.765, 0.745, 0.732, 0.731, 0.719, 0.71, 0.707, 0.704, 0.7, 0.698, 0.695, 0.691, 0.684, 0.667, 0.646, 0.63, 0.619, 0.606, 0.576, 0.52, 0.454, 0.399, 0.361];
/* a tentacle: one smooth tapering shape that starts well inside the head and fades into its skin */
function horn(c, x, y, a, bend, L, r0, r1, pass, look) {
const N = 22, p = []; let h = a; for (let i = 0; i <= N; i++) { p.push([x, y, h]); h += bend / N * (0.4 + 1.2 * i / N); x += Math.cos(h) * L / N; y += Math.sin(h) * L / N; }
const rad = (f) => r1 + (r0 - r1) * Math.pow(1 - f, 2.1) + r1 * 0.34 * Math.exp(-Math.pow((f - 0.955) / 0.05, 2)), path = (g, off) => { c.beginPath(); for (const d of [-1, 1]) for (let j = 0; j <= N; j++) { const i = d < 0 ? j : N - j, q = p[i], w = rad(i / N) * g; c.lineTo(q[0] - Math.sin(q[2]) * w * d + off[0], q[1] + Math.cos(q[2]) * w * d + off[1]); } c.closePath(); };
const e = p[N], tip = rad(1), G = (k) => { const g = c.createLinearGradient(p[0][0], p[0][1], e[0], e[1]); for (const [t, v] of k) g.addColorStop(t, v); return g; };
if (pass === 'shadow') { c.save(); c.shadowColor = 'rgba(26,28,12,0.38)'; c.shadowBlur = 7; c.shadowOffsetY = 6; c.fillStyle = '#9b8548'; path(0.9, [0, 0]); c.fill(); c.restore(); return; }
c.fillStyle = G([[0, 'rgba(142,124,60,0)'], [0.16, 'rgba(142,124,60,0.55)'], [0.34, 'rgba(137,118,59,1)'], [0.7, 'rgba(116,97,56,1)'], [1, 'rgba(89,72,48,1)']]); path(1, [0, 0]); c.fill(); c.beginPath(); c.arc(e[0], e[1], tip, 0, 7); c.fillStyle = '#57462c'; c.fill();
c.fillStyle = G([[0, 'rgba(171,153,89,0)'], [0.2, 'rgba(171,153,89,0.25)'], [0.45, 'rgba(166,146,88,0.75)'], [1, 'rgba(134,113,73,0.7)']]); path(0.62, [-0.25, -0.4]); c.fill();
c.fillStyle = G([[0.2, 'rgba(250,240,190,0)'], [0.5, 'rgba(250,240,190,0.55)'], [1, 'rgba(250,240,200,0.35)']]); path(0.2, [-0.45, -0.75]); c.fill();
if (pass === 'eye') { const g = look == null ? e[2] : look; c.fillStyle = 'rgba(18,12,8,0.96)'; c.beginPath(); c.arc(e[0] + Math.cos(g) * tip * 0.34, e[1] + Math.sin(g) * tip * 0.34, tip * 0.66, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,0.7)'; c.beginPath(); c.arc(e[0] - 0.4, e[1] - 0.5, 0.42, 0, 7); c.fill(); }
}
function paintSlug(c, s, T, spr) {
const A = spr.skinA, B = spr.skinB; if (!A.naturalWidth || !B.naturalWidth) return;
/* the body follows the path the head took; the front end swings freely as it searches */
const raw = s.sp, ext = s.ext == null ? 0.8 : s.ext, len = (196 + 40 * ext) * (0.93 + 0.07 * s.eye), M = 100, Q = [], st = len / M, hp = [s.x, s.y], pt = (d) => { d -= s.off || 0; if (d <= 0) { const q = raw[0], f = -d / Math.max(0.01, s.off || 0.01); return [q[0] + (hp[0] - q[0]) * Math.min(1, f), q[1] + (hp[1] - q[1]) * Math.min(1, f)]; } const k = Math.min(raw.length - 2, Math.floor(d / 2)), f = Math.min(1, d / 2 - k), a = raw[k], b = raw[k + 1]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; };
for (let i = 0; i <= M; i++) { let x = 0, y = 0; for (let k = -3; k <= 3; k++) { const q = pt(Math.max(0, (i + k * 1.5) * st)); x += q[0]; y += q[1]; } Q.push([x / 7, y / 7]); }
const F = 36, sw = s.sweep || 0; for (let i = F - 1; i >= 0; i--) { const o = Q[i + 1], q = Q[i]; q.dx = q[0] - (i + 1 <= F ? (o.ox == null ? o[0] : o.ox) : o[0]); q.dy = q[1] - (o.oy == null ? o[1] : o.oy); q.ox = q[0]; q.oy = q[1]; const f = 1 - i / F, a = sw * f * f * (3 - 2 * f), cs = Math.cos(a), sn = Math.sin(a); q[0] = o[0] + q.dx * cs - q.dy * sn; q[1] = o[1] + q.dx * sn + q.dy * cs; }
const at = (i) => { const o = Q[Math.max(0, i - 3)], q = Q[Math.min(M, i + 3)]; return Math.atan2(q[1] - o[1], q[0] - o[0]); }, Hh = 45 * (1.14 - 0.14 * ext);
const ha = at(1) + Math.PI, sx = -Math.sin(ha), sy = Math.cos(ha), fx = Math.cos(ha), fy = Math.sin(ha), e = s.eye, put = (b, f, d) => [b[0] + fx * f + sx * d, b[1] + fy * f + sy * d];
/* outline: photographed width, a round nose, a tapering tail, and slow muscle waves running forward along the foot */
const wave = (s.dist || 0) * 0.16, wid = (i) => { const u = i / M * (HW.length - 1), a = Math.min(HW.length - 2, Math.floor(u)), f = u - a, x = i * st, y = len - x; let w = (HW[a] * (1 - f) + HW[a + 1] * f) * Hh / 2; if (x < 11) w *= Math.sqrt(Math.max(0, 1 - Math.pow(1 - x / 11, 2))); if (y < 46) w *= Math.pow(Math.sin(Math.max(0, y) / 46 * 1.5708), 0.72); return w * (1 + 0.022 * Math.sin(x * 0.105 + wave) * Math.min(1, x / 40)); };
const side = [[], []]; for (let i = 0; i <= M; i++) { const a = at(i), w = wid(i), nx = -Math.sin(a), ny = Math.cos(a); side[0].push([Q[i][0] - nx * w, Q[i][1] - ny * w]); side[1].push([Q[i][0] + nx * w, Q[i][1] + ny * w]); }
const loop = side[0].concat(side[1].reverse()), outline = (g) => { const n = loop.length; c.beginPath(); for (let i = 0; i < n; i++) { const p = loop[i], q = loop[(i + 1) % n], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; if (i) c.quadraticCurveTo(p[0], p[1], mx, my); else c.moveTo(mx, my); } c.closePath(); };
const G2 = s.gaze || (s.gaze = [{ g: 0, v: 0, x: 0 }, { g: 0, v: 0, x: 0 }]), wrap = (z) => Math.atan2(Math.sin(z), Math.cos(z)), sd = Math.min(0.033, s.dt || 0);
const arms = [-1, 1].map((d, n) => { const k = G2[n], q = put(Q[5], 0, d * 4.4), idle = d * 0.52 + 0.30 * Math.sin(T * 0.47 + d * 1.9) + 0.14 * Math.sin(T * 1.13 + d * 0.7); let want = idle, near = 0;
if (s.aim) { const dx = s.aim[0] - q[0], dy = s.aim[1] - q[1], D = Math.hypot(dx, dy), z = wrap(Math.atan2(dy, dx) - ha); want = 1.2 * Math.tanh(z / 1.35) + d * (0.10 + 0.16 * Math.min(1, D / 500)) + 0.05 * Math.sin(T * 1.7 + d * 2); near = 1; }
const w = n ? 5.4 : 4.4; k.v += ((want - k.g) * w * w - k.v * 1.9 * w) * sd; k.g += k.v * sd; k.x += (near - k.x) * (1 - Math.exp(-sd * 3));
const g = k.g, base = d * 0.24 * (1 - 0.4 * k.x) + g * 0.42, sh = 0.92 + 0.08 * Math.sin(T * 0.36 + d * 2.2) + 0.08 * k.x; return [q[0], q[1], ha + base, g - base, 36 * e * sh + 6, 4.6, 1.72]; });
const lips = [-1, 1].map((d) => { const q = put(Q[3], 0, d * 5); return [q[0], q[1], ha + d * 0.44, d * 0.4 + 0.22 * Math.sin(T * 0.8 + d * 1.3), 13 * e + 5, 3.6, 1.25]; });
arms.forEach((a) => horn(c, ...a, 'shadow')); lips.forEach((a) => horn(c, ...a, 'lip'));
/* foot fringe and the shadow it sits in */
c.save(); c.lineJoin = 'round'; c.shadowColor = 'rgba(22,26,10,0.42)'; c.shadowBlur = 9 ; c.shadowOffsetY = 7; outline(); c.fillStyle = '#5f5226'; c.fill(); c.restore(); c.lineJoin = 'round'; c.strokeStyle = 'rgba(104,90,42,0.95)'; c.lineWidth = 2; outline(); c.stroke();
c.save(); outline(); c.clip();
const lamp = s.lamp || [0, 0], half = (x, y) => { const dx = lamp[0] - x, dy = lamp[1] - y, m = Math.hypot(dx, dy, 210), hx = dx / m, hy = dy / m, hz = 210 / m + 1, q = Math.hypot(hx, hy, hz); return [hx / q, hy / q, hz / q]; };
for (let j = M * 2 - 1; j >= 0; j--) { const i = j / 2, i0 = Math.floor(i), f = i - i0, q0 = Q[i0], q1 = Q[Math.min(M, i0 + 1)], a0 = at(i0), a1 = at(i0 + 1), a = a0 + Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)) * f, u = i * 11, x = i * st, hh = 2 * Math.max(5, HW[Math.min(HW.length - 1, Math.round(i / M * (HW.length - 1)))] * Hh / 2 * (len - x < 46 ? 0.45 + 0.55 * (len - x) / 46 : 1)) * 1.07 + 1.5, wA = Math.max(0, Math.min(1, 0.5 + 0.75 * (0.94 * Math.cos(a) - 0.35 * Math.sin(a)))), ww = Math.min(13, 1100 - u), dw = ww / 11 * st;
c.save(); c.translate(q0[0] + (q1[0] - q0[0]) * f, q0[1] + (q1[1] - q0[1]) * f); c.rotate(a); if (wA > 0.01) c.drawImage(A, u, 0, ww, 144, 0, -hh / 2, dw, hh); if (wA < 0.99) { c.globalAlpha = 1 - wA; c.drawImage(B, u, 0, ww, 144, 0, -hh / 2, dw, hh); c.globalAlpha = 1; }
{ const H = half(q0[0], q0[1]), hc = -H[0] * Math.sin(a) + H[1] * Math.cos(a), ht = H[0] * Math.cos(a) + H[1] * Math.sin(a), vs = hc / Math.hypot(hc, H[2]), I = Math.pow(Math.max(0, 1 - ht * ht), 2.4), tx = 0.55 + 0.75 * n1(i * 0.34, 3) + 0.30 * n1(i * 1.7 + wave * 0.5, 5), dk = c.createLinearGradient(0, -hh / 2, 0, hh / 2), gl = c.createLinearGradient(0, -hh / 2, 0, hh / 2);
for (let t = 0; t <= 6; t++) { const v = t / 3 - 1, sh = Math.min(1, Math.abs(v - vs * 0.8) / 1.35); dk.addColorStop(t / 6, 'rgba(38,30,8,' + (0.27 + 0.42 * sh * sh).toFixed(3) + ')'); }
for (const z of [-0.62, -0.34, -0.2, -0.1, 0, 0.1, 0.2, 0.34, 0.62]) { const t = (vs + z + 1) / 2; if (t > 0 && t < 1) gl.addColorStop(t, 'rgba(255,251,228,' + (I * (0.24 * Math.exp(-z * z / 0.12) + 0.74 * Math.max(0, Math.min(1.1, tx)) * Math.exp(-z * z / 0.024) - 0.002)).toFixed(3) + ')'); }
c.fillStyle = dk; c.fillRect(0, -hh / 2, dw, hh); c.fillStyle = gl; c.fillRect(0, -hh / 2, dw, hh); } c.restore(); }
/* wet skin under one lamp: thousands of tiny facets, each flashing only when it faces the light */
if (!s.fac) { s.fac = []; for (let n = 0; n < 520; n++) s.fac.push([3 + rnd(n + 1) * 92, (rnd(n + 901) * 2 - 1) * 0.92, (rnd(n + 301) - 0.5) * 1.0, (rnd(n + 601) - 0.5) * 1.0, 0.40 + rnd(n + 77) * 0.8]); }
c.globalCompositeOperation = 'screen'; for (const [i, v, ta, tb, r] of s.fac) { const i0 = Math.floor(i), a = at(i0), w = wid(i0), x = Q[i0][0] - Math.sin(a) * v * w, y = Q[i0][1] + Math.cos(a) * v * w, H = half(x, y), rip = 0.10 * Math.sin(i * 0.9 + wave * 1.3 + v * 3), nt = ta + rip, nc = v + tb, nz = Math.sqrt(Math.max(0.05, 1 - v * v)), m = Math.hypot(nt, nc, nz), dot = (nt * (H[0] * Math.cos(a) + H[1] * Math.sin(a)) + nc * (-H[0] * Math.sin(a) + H[1] * Math.cos(a)) + nz * H[2]) / m, b = Math.pow(Math.max(0, dot), 46); if (b < 0.06) continue; c.globalAlpha = Math.min(1, b * 0.95); c.fillStyle = r > 0.8 ? '#ffffff' : '#fff3c4'; c.beginPath(); c.ellipse(x, y, r * 1.35, r * 0.7, a, 0, 7); c.fill(); }
c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
/* breathing hole on the right side of the mantle, slowly opening and closing */
{ const bi = 29, ba = at(bi), bw = wid(bi) * -0.60, bx = Q[bi][0] - Math.sin(ba) * bw, by = Q[bi][1] + Math.cos(ba) * bw, op = 0.62 + 0.38 * Math.sin(T * 0.42), E = (rx, ry, f, dx = 0) => { c.beginPath(); c.ellipse(dx, 0, rx, ry, 0, 0, 7); c.fillStyle = f; c.fill(); };
c.save(); c.translate(bx, by); c.rotate(ba + 0.18); E(4.6, 3.3, 'rgba(92,74,26,0.28)'); E(4.1, 2.9, 'rgba(226,206,122,0.75)'); E(3.3, 1.1 + 1.05 * op, 'rgba(110,86,34,0.95)'); E(2.7, 0.55 + 1.05 * op, 'rgba(34,24,12,0.96)', 0.15); c.beginPath(); c.ellipse(0, 0.2, 3.6, 2.3, 0, 0.5, 2.6); c.strokeStyle = 'rgba(255,248,208,0.6)'; c.lineWidth = 0.6; c.stroke(); c.restore(); }
for (const [w, a] of [[7, 0.10], [4, 0.14], [1.6, 0.26]]) { c.strokeStyle = 'rgba(66,54,18,' + a + ')'; c.lineWidth = w; outline(); c.stroke(); }
c.restore(); arms.forEach((a) => { let g = null; if (s.aim) { const z = a[2] + a[3]; g = Math.atan2(s.aim[1] - a[1] - Math.sin(z) * 26, s.aim[0] - a[0] - Math.cos(z) * 26); } horn(c, ...a, 'eye', g); });
}
const page = new Component({}), rest = document.getElementById('rest');
page.changed = () => { rest.textContent = page.state.resting ? 'Wake the slug' : 'Rest the slug'; rest.setAttribute('aria-pressed', String(page.state.resting)); };
page.setRoot(document.getElementById('page')); rest.onclick = page.toggle; page.changed(); page.componentDidMount();
