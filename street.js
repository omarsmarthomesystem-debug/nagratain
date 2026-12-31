/* The street: a hand-drawn 3D scene in plain WebGL2. No libraries.
   Every object is drawn first as ink lines (draw 0..1), then coloured in (fill 0..1). */
(() => {
'use strict';
const canvas = document.getElementById('street');
const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const Street = window.Street = { ok: !!gl };
if (!gl) return;

/* ---------- geometry, baked into world space ---------- */
const mesh = [], hull = [], line = [];
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const norm = a => { const l = Math.hypot(...a); return a.map(v => v / l); };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
let bld = 0, ox = 0;
const cut = [[], [], []]; const mark = () => cut.forEach((c, i) => c.push([mesh, hull, line][i].length)); // first float of each building

function rot([x, y, z], [a, b, c]) { // x, then y, then z
  let t = y * Math.cos(a) - z * Math.sin(a); z = y * Math.sin(a) + z * Math.cos(a); y = t;
  t = x * Math.cos(b) + z * Math.sin(b); z = -x * Math.sin(b) + z * Math.cos(b); x = t;
  t = x * Math.cos(c) - y * Math.sin(c); y = x * Math.sin(c) + y * Math.cos(c); x = t;
  return [x, y, z];
}
const unit = {};
{ // box: y 0..1, x and z -.5..+.5
  const v = (x, y, z) => [x - .5, y, z - .5], tris = [], quad = (a, b, c, d, n) => tris.push([a, n, [0, 0]], [b, n, [1, 0]], [c, n, [1, 1]], [a, n, [0, 0]], [c, n, [1, 1]], [d, n, [0, 1]]);
  quad(v(0,0,1), v(1,0,1), v(1,1,1), v(0,1,1), [0,0,1]);
  quad(v(1,0,0), v(0,0,0), v(0,1,0), v(1,1,0), [0,0,-1]);
  quad(v(1,0,1), v(1,0,0), v(1,1,0), v(1,1,1), [1,0,0]);
  quad(v(0,0,0), v(0,0,1), v(0,1,1), v(0,1,0), [-1,0,0]);
  quad(v(0,1,1), v(1,1,1), v(1,1,0), v(0,1,0), [0,1,0]);
  quad(v(0,0,0), v(1,0,0), v(1,0,1), v(0,0,1), [0,-1,0]);
  const e = [];
  for (const y of [0, 1]) e.push([v(0,y,0), v(1,y,0)], [v(1,y,0), v(1,y,1)], [v(1,y,1), v(0,y,1)], [v(0,y,1), v(0,y,0)]);
  for (const [x, z] of [[0,0],[1,0],[1,1],[0,1]]) e.push([v(x,0,z), v(x,1,z)]);
  unit.box = { tris, e };
}
{ // wedge: high at the back, low at the front (awnings)
  const A=[-.5,1,-.5],B=[.5,1,-.5],C=[.5,.35,.5],D=[-.5,.35,.5],E=[-.5,0,.5],F=[.5,0,.5],n=[0,.84,.54],f=[0,0,1],l=[-1,0,0],r=[1,0,0],o=[0,0],t=[];
  const q=(a,b,c,d,m)=>t.push([a,m,o],[b,m,o],[c,m,o],[a,m,o],[c,m,o],[d,m,o]);
  q(D,C,B,A,n); q(E,F,C,D,f); t.push([A,l,o],[E,l,o],[D,l,o],[B,r,o],[C,r,o],[F,r,o]); q(A,B,F,E,[0,-.7,-.7]);
  unit.wedge = { tris: t, e: [[A,B],[B,C],[C,D],[D,A],[D,E],[C,F],[E,F]] };
}
{ // cylinder along y
  const N = 22, tris = [], e = [], P = i => [Math.cos(i / N * 6.28319) * .5, Math.sin(i / N * 6.28319) * .5];
  for (let i = 0; i < N; i++) {
    const [a, b] = P(i), [c, d] = P(i + 1), n = [a * 2, 0, b * 2], m = [c * 2, 0, d * 2], o = [0, 0];
    tris.push([[c,0,d],m,o],[[a,0,b],n,o],[[a,1,b],n,o],[[c,0,d],m,o],[[a,1,b],n,o],[[c,1,d],m,o]);
    tris.push([[0,1,0],[0,1,0],o],[[c,1,d],[0,1,0],o],[[a,1,b],[0,1,0],o],[[0,0,0],[0,-1,0],o],[[a,0,b],[0,-1,0],o],[[c,0,d],[0,-1,0],o]);
    e.push([[a,1,b],[c,1,d]], [[a,0,b],[c,0,d]]);
  }
  unit.cyl = { tris, e, smooth: true, join: true };
}
{ // sphere, y 0..1
  const U = 14, V = 9, tris = [], S = (i, j) => { const a = i / U * 6.28319, b = j / V * 3.14159; return [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)]; };
  const w = n => [[n[0] / 2, n[1] / 2 + .5, n[2] / 2], n, [0, 0]];
  for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) { const a = w(S(i,j)), b = w(S(i+1,j)), c = w(S(i+1,j+1)), d = w(S(i,j+1)); tris.push(a, b, c, a, c, d); }
  unit.sph = { tris, e: [], smooth: true };
}

/* p = centre x, bottom y, centre z. anim: 1 drawer, 2 turn, 3 bob, 4 van, 5 door, 6 parcel, 7 cat tail, 8 flag */
function put(kind, p, s, col, o = {}) {
  const u = unit[kind], r = o.r || [0, 0, 0], c = hex(col), P = [p[0] + ox, p[1], p[2]];
  const piv = o.piv ? [o.piv[0] + ox, o.piv[1], o.piv[2]] : P;
  const delay = o.d ?? Math.min(1, Math.max(0, .08 + p[1] * .1 + Math.abs(p[0]) * .035 + rnd() * .12));
  const m = [delay, bld, o.a || 0, o.ph || 0], flag = o.f || 0, uv = o.uv;
  const W = q => { const t = rot([q[0] * s[0], q[1] * s[1], q[2] * s[2]], r); return [t[0] + P[0], t[1] + P[1], t[2] + P[2]]; };
  for (const [q, n, t] of u.tris) {
    let nn = rot([n[0] / s[0], n[1] / s[1], n[2] / s[2]], r); const L = Math.hypot(...nn) || 1; nn = nn.map(k => k / L);
    const front = n[2] === 1, f = flag === 2 && !front ? 0 : flag;
    const T = uv && front ? [uv[0] + t[0] * uv[2], uv[1] + (1 - t[1]) * uv[3]] : t;
    const row = [...W(q), ...nn, ...c, ...piv, ...m, ...T, f];
    mesh.push(...row); if (u.smooth && !o.thin) hull.push(...row);
  }
  if (o.noline) return;
  u.e.forEach(([a, b], i) => {
    const A = W(a), B = W(b), len = Math.hypot(A[0]-B[0], A[1]-B[1], A[2]-B[2]);
    const N = u.join ? 1 : Math.max(1, Math.min(6, Math.round(len / .55))), w = u.join ? 0 : Math.min(.022, len * .02), pts = [];
    const over = u.join ? 0 : Math.min(.07, len * .035); // a draughtsman's lines run past the corner
    for (let k = 0; k <= N; k++) { const t = k === 0 ? -over / len : k === N ? 1 + over / len : k / N; pts.push(A.map((v, j) => v + (B[j] - v) * t + (k && k < N ? (rnd() - .5) * w * 2 : 0))); }
    const off = u.join ? (i / u.e.length) * .8 : rnd() * .35;
    for (let k = 0; k < N; k++) for (const [e, sd] of [[0,-1],[1,-1],[1,1],[0,-1],[1,1],[0,1]])
      line.push(...pts[k], ...pts[k + 1], ...piv, ...m, e, sd, off + (k / N) * .5, .5 / N, (o.w || 1) * (.75 + rnd() * .5));
  });
}
const box = (...a) => put('box', ...a), cyl = (...a) => put('cyl', ...a), sph = (...a) => put('sph', ...a), wedge = (...a) => put('wedge', ...a);

/* ---------- the street itself ---------- */
const C = { white: '#fbfaf4', red: '#F2553D', sea: '#118f8a', mint: '#8fd9c4', pink: '#ffb3c4', blue: '#14213D', sun: '#F6B73C', wood: '#1d7a5f', leaf: '#3fa34d', glass: '#bfe7ef', dark: '#14213D', orange: '#ff7a2f', grey: '#c9cfd6', skin: '#f3d9b8' };
const SIGN = [0, 0, 1400, 300], PHONE = [0, 320, 620, 1300], S1 = [640, 320, 1100, 260], S2 = [640, 600, 1100, 260], POST = [640, 880, 420, 560], CAL = [1080, 880, 560, 560];
const T = 2048, uv = r => [r[0] / T, r[1] / T, r[2] / T, r[3] / T];

function lamp(x, z) {
  cyl([x, 0, z], [.34, .16, .34], C.dark); cyl([x, .16, z], [.1, 3.7, .1], C.dark);
  box([x - .28, 3.8, z], [.7, .07, .07], C.dark); sph([x - .56, 3.42, z], [.38, .38, .38], C.white, { f: 1 });
}
function pot(x, z, k = 1) {
  cyl([x, 0, z], [.46 * k, .42 * k, .46 * k], C.orange);
  for (let i = 0; i < 5; i++) { const a = i * 1.3; sph([x + Math.cos(a) * .17 * k, (.36 + (i % 3) * .16) * k, z + Math.sin(a) * .17 * k], [.42 * k, .5 * k, .42 * k], i % 2 ? C.leaf : '#2b8a4c'); }
}
function palm(x, z, h) {
  for (let i = 0; i < 7; i++) cyl([x + Math.sin(i * .35) * .06, i * h / 7, z], [.3 - i * .012, h / 7, .3 - i * .012], i % 2 ? '#b98352' : '#a87345');
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + .2; for (let k = 0; k < 3; k++) { const q = .3 + k * .38; put('sph', [x + Math.cos(a) * q, h + .22 - k * k * .1, z + Math.sin(a) * q], [.74, .14, .34 - k * .06], i % 2 ? C.leaf : '#2b8a4c', { r: [0, -a, -.08 - k * .26], a: 3, ph: i }); } }
  for (let i = 0; i < 4; i++) sph([x + Math.cos(i * 1.6) * .2, h - .22, z + Math.sin(i * 1.6) * .2], [.22, .34, .22], C.orange);
}
{ // four-sided cone, for ears
  const A = [0, 1, 0], q = [[-.5,0,.5],[.5,0,.5],[.5,0,-.5],[-.5,0,-.5]], tris = [], e = [];
  q.forEach((v, i) => { const w = q[(i + 1) % 4], n = norm([v[0] + w[0], .5, v[2] + w[2]]); tris.push([v, n, [0, 0]], [w, n, [0, 0]], [A, n, [0, 0]]); e.push([v, A]); });
  unit.cone = { tris, e, smooth: true };
}
function cat(x, y, z, col, d, k = 1) { // sitting, facing the street, tail going
  const b = (kind, p, q, c = col, o = {}) => put(kind, [x + p[0] * k, y + p[1] * k, z + p[2] * k], q.map(v => v * k), c, { d, ...o });
  b('sph', [0, 0, -.1], [.56, .5, .6]); b('sph', [0, .08, 0], [.42, .66, .4]); b('sph', [0, .2, .1], [.27, .4, .24], C.white);
  b('sph', [0, .56, .06], [.52, .44, .44]);
  for (const s of [-1, 1]) { b('cone', [.15 * s, .9, .04], [.19, .22, .13], col, { r: [0, 0, -.22 * s] }); b('sph', [.11 * s, .75, .235], [.07, .1, .05], C.dark); b('sph', [.1 * s, 0, .2], [.17, .13, .24], C.white); }
  b('sph', [0, .69, .265], [.06, .045, .04], C.red);
  for (let i = 0; i < 6; i++) b('sph', [.24 + i * .055, .02 + i * i * .022, -.2], [.15, .17, .15], i > 4 ? C.white : col, { a: 7, piv: [x + .24 * k, y + .05, z - .2 * k] });
}

// 0: the visitor's own shop, with a roshan upstairs and a tank on the roof
bld = 0; ox = 0; mark();
box([0, 0, .35], [7.6, .16, 5.2], '#ffe3a1', { d: -.35 }); // the empty plot is there from the start
box([0, .16, -.3], [5, 3, 3.2], C.white, { d: .05 });
box([0, 3.16, -.3], [5.3, .18, 3.5], C.red, { d: .3 });
box([.15, 3.34, -.45], [4.5, 2.92, 2.8], C.pink, { d: .35 });
box([.15, 6.26, -.45], [4.8, .3, 3.1], C.white, { d: .55 });
// shop front
box([-.75, .5, 1.31], [2.9, 1.65, .1], C.glass, { f: 1, d: .2 });
for (const x of [-2.2, -.75, .7]) box([x, .42, 1.36], [.1, 1.8, .14], C.sea, { d: .22 });
for (const y of [.42, 2.14]) box([-.75, y, 1.36], [3, .1, .16], C.sea, { d: .22 });
for (let i = 0; i < 8; i++) { const h = .26 + (i * 7 % 4) * .1; (i % 3 ? box : cyl)([-1.98 + i * .35, .54, 1.42], [.22, h, .14], [C.red, C.sun, C.blue, C.orange][i % 4], { d: .62 + i * .02 }); }
box([1.6, .16, 1.3], [1.15, 2.05, .08], C.dark, { d: .2 });
box([1.6, .2, 1.38], [1.02, 1.96, .08], C.sea, { a: 5, piv: [2.11, .2, 1.38], d: .28 });
box([1.6, .95, 1.44], [.7, 1.05, .05], C.glass, { a: 5, piv: [2.11, .2, 1.38], d: .3, f: 1 });
box([1.2, 1, 1.47], [.06, .34, .08], C.sun, { a: 5, piv: [2.11, .2, 1.38], d: .3 });
box([1.6, 0, 2], [1.4, .2, .7], C.grey, { d: .1 });
for (let i = 0; i < 9; i++) wedge([-2.2 + i * .55, 2.22, 1.85], [.55, .62, 1.15], i % 2 ? C.white : C.red, { d: .5 + i * .035 });
box([0, 2.9, 1.5], [4.7, 1, .16], C.blue, { d: .66, f: 2, uv: uv(SIGN), w: 1.4 });
// roshan
box([-.75, 4.04, 1.2], [1.9, 1.85, .72], C.wood, { d: .6 });
box([-.75, 5.89, 1.24], [2.1, .12, .86], '#14604a', { d: .68 }); box([-.75, 3.92, 1.24], [2.05, .12, .82], '#14604a', { d: .58 });
for (let i = 0; i < 3; i++) { box([-1.37 + i * .62, 4.16, 1.6], [.54, .82, .05], '#2f9a78', { d: .7 }); box([-1.37 + i * .62, 5.06, 1.6], [.54, .72, .05], '#ffe08a', { d: .72, f: 1 }); }
for (let i = 0; i < 10; i++) box([-1.59 + i * .187, 4.16, 1.64], [.035, .82, .03], C.wood, { d: .74 + i * .008 });
for (let i = 0; i < 4; i++) box([-.75, 4.27 + i * .19, 1.655], [1.78, .035, .03], C.wood, { d: .8 });
box([1.35, 4.47, .98], [.85, 1.1, .08], '#ffe08a', { d: .66, f: 1 }); box([1.35, 4.37, 1.03], [1.02, .1, .2], C.white, { d: .66 });
for (const x of [.84, 1.86]) box([x, 4.47, 1.04], [.32, 1.1, .06], C.sea, { d: .7, r: [0, x < 1 ? -.5 : .5, 0] });
// what every roof here really has
cyl([1.35, 6.72, -.7], [1.05, .95, 1.05], C.white, { d: .84 }); cyl([1.35, 7.67, -.7], [.4, .14, .4], C.blue, { d: .9 });
for (const [x, z] of [[1, -.4], [1.7, -.4], [1, -1], [1.7, -1]]) box([x, 6.56, z], [.08, .2, .08], C.dark, { d: .8 });
box([-1.4, 6.56, -.8], [.07, 1.15, .07], C.dark, { d: .82 }); put('cyl', [-1.4, 7.62, -.72], [.9, .1, .9], C.grey, { r: [1.05, .4, 0], d: .9 });
box([2.66, 4.17, -.2], [.5, .62, .95], C.white, { d: .75 }); put('cyl', [2.92, 4.48, -.2], [.44, .04, .44], C.grey, { r: [0, 0, -1.5708], d: .8 });
lamp(3.35, 2.1); pot(-2.75, 1.85); pot(2.75, 1.7, .8);
cat(-1.35, .16, 2.4, C.orange, -.35, 1.15); // she was waiting before the shop was
box([.35, .16, 2.45], [.62, .06, .62], C.red, { d: .6 }); for (const [x, z] of [[.1,2.2],[.6,2.2],[.1,2.7],[.6,2.7]]) box([x, 0, z], [.06, .5, .06], C.red, { d: .58 });
box([.35, .5, 2.45], [.6, .06, .6], C.red, { d: .62 }); box([.35, .56, 2.18], [.6, .62, .06], C.red, { d: .66, r: [-.12, 0, 0] });
// the phone next to it: the same shop, as a website
box([-4.55, 0, 1.6], [2.55, 5.1, .3], C.dark, { r: [0, .34, 0], d: .72, w: 1.5 });
box([-4.5, .14, 1.77], [2.33, 4.82, .03], C.white, { r: [0, .34, 0], d: .72, f: 2, uv: uv(PHONE), noline: true });

// 1: the store, with a van that really leaves with the parcels
bld = 1; ox = -30; mark();
box([0, 0, .35], [8, .16, 5.2], '#ffd3c9', { d: 0 });
box([0, .16, -1.1], [6, 4.3, 1.9], C.sea, { d: .05 });
box([-2.85, .16, .4], [.3, 4.3, 1.6], C.sea, { d: .08 }); box([2.85, .16, .4], [.3, 4.3, 1.6], C.sea, { d: .08 });
box([0, 4.46, -.3], [6.4, .22, 3.6], C.white, { d: .3 });
box([0, 4.12, 1.62], [6.1, 1.25, .18], C.red, { d: .5, f: 2, uv: uv(S1), w: 1.4 });
for (let r = 0; r < 3; r++) {
  box([0, 1.15 + r * 1.02, .05], [5.3, .1, .8], C.white, { d: .2 + r * .08 });
  for (let i = 0; i < 9; i++) { const k = (i * 5 + r * 3) % 7, h = .34 + (k % 4) * .12, x = -2.35 + i * .585; (k === 2 || k === 5 ? cyl : box)([x, 1.25 + r * 1.02, .12], [.4 - (k % 3) * .05, h, .4 - (k % 3) * .05], [C.sun, C.red, C.white, C.pink, C.blue, C.orange, C.mint][k], { d: .4 + r * .12 + i * .02 }); }
}
box([1.1, .16, 1.55], [3.4, .95, .7], C.sun, { d: .3 }); box([1.1, 1.11, 1.55], [3.6, .1, .85], C.white, { d: .34 });
box([2.2, 1.21, 1.5], [.5, .06, .4], C.dark, { d: .6 }); box([2.2, 1.27, 1.42], [.55, .42, .06], C.dark, { d: .62, r: [-.25, 0, 0] });
for (let i = 0; i < 3; i++) box([-2, .5, 1.6 + i * 0], [.46, .42, .46], '#e0a868', { a: 6, ph: i / 3, d: .7 });
box([-2, .16, 2.2], [.9, .22, 2.3], C.dark, { d: .4 });
for (let i = 0; i < 6; i++) put('cyl', [-2.4, .4, 1.25 + i * .38], [.1, .8, .1], C.grey, { r: [0, 0, -1.5708], d: .5 });
{ // van
  const a = { a: 4 }, z = 4.35;
  box([-1.6, .42, z], [2.5, 1.65, 1.5], C.white, { ...a, d: .5, w: 1.3 }); box([-3.35, .42, z], [1.05, 1, 1.46], C.blue, { ...a, d: .55, w: 1.3 });
  box([-3.22, 1.42, z], [.78, .58, 1.36], C.glass, { ...a, d: .6 }); box([-1.6, 1.1, z + .76], [2.5, .3, .03], C.red, { ...a, d: .66 });
  box([-3.9, .62, z + .45], [.06, .2, .26], C.sun, { ...a, d: .7, f: 1 }); box([-3.9, .62, z - .45], [.06, .2, .26], C.sun, { ...a, d: .7, f: 1 });
  for (const x of [-3.1, -1]) for (const s of [.62, -.86]) { put('cyl', [x, .36, z + s], [.72, .24, .72], C.dark, { ...a, r: [1.5708, 0, 0], d: .6 }); put('cyl', [x, .36, z + s + .02], [.3, .25, .3], C.grey, { ...a, r: [1.5708, 0, 0], d: .64 }); }
}
lamp(4.1, 2); palm(-4.1, .6, 4.6); pot(3.6, 1.2);

// 2: the system, a wall of drawers that sorts itself
bld = 2; ox = -60; mark();
box([0, 0, .35], [8, .16, 5.2], '#bfeee0', { d: 0 });
box([0, .16, -.6], [5.9, 5.3, 2], C.blue, { d: .05 });
box([0, 5.46, -.6], [6.3, .22, 2.4], C.white, { d: .4 });
for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
  const x = -2.1 + c * 1.4, y = .42 + r * 1.02, ph = (r * 3 + c * 5) % 8 / 8, col = [C.sun, C.pink, C.white, C.orange, C.mint, C.red][(r * 5 + c * 2) % 6], d = .2 + r * .1 + c * .03;
  box([x, y, -.12], [1.26, .9, 1.1], col, { a: 1, ph, d }); box([x, y + .52, .46], [.42, .1, .1], C.dark, { a: 1, ph, d: d + .04 }); box([x, y + .2, .44], [.6, .2, .03], C.white, { a: 1, ph, d: d + .05 });
  if ((r + c) % 2) for (let k = 0; k < 3; k++) box([x - .3 + k * .28, y + .6, -.1 + k * .12], [.36, .52, .02], C.white, { a: 1, ph, d: d + .08 });
}
box([0, 4.62, .5], [4.6, .92, .16], C.red, { d: .6, f: 2, uv: uv(S2), w: 1.4 });
function gear(x, y, z, r, n, col, dir) {
  const o = { a: 2, ph: dir / r, piv: [x, y, z], d: .8 };
  put('cyl', [x, y, z - .16], [r * 2, .32, r * 2], col, { ...o, r: [1.5708, 0, 0] });
  for (let i = 0; i < n; i++) { const a = i / n * 6.2832; box([x - Math.sin(a) * (r - .06), y + Math.cos(a) * (r - .06), z], [r * .3, r * .3, .3], col, { ...o, r: [0, 0, a] }); }
  put('cyl', [x, y, z - .2], [r * .6, .44, r * .6], C.white, { ...o, r: [1.5708, 0, 0] });
}
gear(-1.3, 6.75, -.5, .92, 12, C.orange, 1); gear(.42, 6.42, -.5, .6, 8, C.sun, -1);
box([2, 5.68, -.5], [1.5, 1.35, .3], C.white, { d: .82, f: 2, uv: uv(CAL) });
box([1.5, 1.05, 2.4], [2.9, .12, 1.1], C.white, { d: .4 }); for (const x of [.2, 2.8]) box([x, .16, 2.4], [.12, .9, .9], C.dark, { d: .36 });
box([1.7, 1.17, 2.25], [.4, .1, .3], C.grey, { d: .6 }); box([1.7, 1.27, 2.2], [1.35, .86, .08], C.dark, { d: .64 }); box([1.7, 1.33, 2.25], [1.22, .72, .03], C.mint, { d: .7, f: 1 });
cyl([.6, 1.17, 2.55], [.2, .24, .2], C.red, { d: .7 }); cat(2.55, 1.17, 2.55, C.white, .72, .8);
for (let i = 0; i < 6; i++) box([-3.5, .16 + i * .09, 1.7], [.72, .08, .92], i % 2 ? C.white : '#f1e7c9', { r: [0, (rnd() - .5) * .5, 0], d: .3 + i * .03 });
for (const k of [-.28, .28]) box([-3.35 + k, .16, .55], [.08, 4.9, .08], C.sun, { r: [-.16, 0, 0], d: .5 });
for (let i = 0; i < 9; i++) box([-3.35, .55 + i * .5, .5 - i * .078], [.56, .07, .09], C.sun, { d: .54 + i * .02 });
lamp(4, 2); pot(3.7, .9, 1.2);
mark();

/* ---------- shaders ---------- */
const COMMON = `#version 300 es
precision highp float; precision highp int;
uniform mat4 uVP, uSun; uniform vec3 uDraw, uFill; uniform float uTime, uVan, uDoor, uDpr; uniform vec2 uRes;
float pick(vec3 v, float b){ return b<.5?v.x: b<1.5?v.y: v.z; }
float own(vec3 v, float d, float b){ return clamp((pick(v,b)*1.35 - d)/.35, 0., 1.); }
vec3 place(vec3 p, vec3 piv, vec4 m){
  float live = own(uFill, max(m.x,0.), m.y), a = m.z; vec3 q = p - piv; float t = uTime;
  float s = 1. + sin(live*9.4)*(1.-live)*.3*step(.001,live);
  q *= vec3(1.-(s-1.)*.4, s, 1.-(s-1.)*.4);
  float on = pick(uFill, m.y);
  if(a>.5&&a<1.5) q.z += on*max(0., sin(t*.9 + m.w*6.283))*.55;
  else if(a<2.5&&a>1.5){ float r=t*.55*m.w*on; q.xy = mat2(cos(r),sin(r),-sin(r),cos(r))*q.xy; }
  else if(a<3.5&&a>2.5) q.y += sin(t*1.3+m.w)*.05*on;
  else if(a<4.5&&a>3.5){ q.x += uVan; q.y += abs(sin(t*9.))*.02*on; }
  else if(a<5.5&&a>4.5){ float r=uDoor; q.xz = mat2(cos(r),sin(r),-sin(r),cos(r))*q.xz; }
  else if(a<6.5&&a>5.5) q.z += mix(m.w, fract(t*.16+m.w), on)*1.75;
  else if(a<7.5&&a>6.5){ float r=sin(t*2.)*.35*on; q.xy = mat2(cos(r),sin(r),-sin(r),cos(r))*q.xy; }
  else if(a>7.5) q.z += sin(t*2.4+m.w*.9)*.09*on;
  return piv + q;
}`;
const VS = COMMON + `
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 c; layout(location=3) in vec3 piv; layout(location=4) in vec4 m; layout(location=5) in vec3 t;
uniform int uPass; out vec3 vN, vC, vW, vT; out float vLive, vSeen; out vec4 vS;
void main(){
  vec3 w = place(p, piv, m); vN=n; vC=c; vW=w; vT=t; vLive=own(uFill,max(m.x,0.),m.y); vSeen=own(uDraw,m.x,m.y); vS=uSun*vec4(w,1.);
  if(uPass==1){ gl_Position = vS; if(vLive<.5) gl_Position=vec4(2.,2.,2.,1.); return; }
  gl_Position = uVP*vec4(w,1.);
  if(uPass==2){ vec4 q=uVP*vec4(w+n*.05,1.); vec2 d=q.xy/q.w-gl_Position.xy/gl_Position.w; d*=uRes; float l=length(d); if(l>.0001) gl_Position.xy += d/l*3.4*uDpr/uRes*gl_Position.w; }
  if(vSeen<.02) gl_Position=vec4(2.,2.,2.,1.);
}`;
const PAPER = `
uniform vec3 uBg, uInk, uPaper; uniform float uFlood, uNight; uniform vec2 uMid;
float h21(vec2 p){ uvec2 q=uvec2(ivec2(p))*uvec2(1597334677u,3812015801u); uint n=(q.x^q.y)*1597334677u; n^=n>>15; return float(n>>8)/16777215.; }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
vec3 sheet(vec2 f){ // squared school paper, then a felt-tip flood of colour
  vec2 q=f/uDpr; if(uFlood>=1.) return uBg*(1.+(noise(vec2(q.x*.02+q.y*.35,q.y*.02))-.5)*.022);
  vec2 g=abs(fract(q/26.)-.5)*26.; float ln=max(smoothstep(12.2,13.,g.x),smoothstep(12.2,13.,g.y));
  vec3 paper=mix(uPaper, vec3(.62,.78,.93), ln*.55) - (noise(q*.7)-.5)*.018;
  float d=length((f-uMid)/uRes.y)+(noise(q/38.)-.5)*.16+(noise(q/7.)-.5)*.03;
  float k=smoothstep(0.,.012, uFlood*2.6-.12-d);
  vec3 col=uBg*(1.+(noise(vec2(q.x*.02+q.y*.35,q.y*.02))-.5)*.022);
  return mix(paper,col,k);
}
float pen(vec2 f, float gap, float w){ vec2 q=f/uDpr; float v=(q.x+q.y)*.7071/gap + (noise(q/22.)-.5)*.7; return smoothstep(w,w-.16,abs(fract(v)-.5)*2.)*(.55+.45*noise(q/5.)); }`;
const FS = COMMON + PAPER + `
uniform sampler2D uMap; uniform highp sampler2DShadow uShadow; uniform vec3 uL, uLamp[3]; uniform int uPass;
in vec3 vN, vC, vW, vT; in float vLive, vSeen; in vec4 vS; out vec4 o;
void main(){
  if(uPass==1){ o=vec4(1); return; }
  if(uPass==2){ o=vec4(uInk,1); return; }
  vec2 f=gl_FragCoord.xy; vec3 back=vLive<1.?sheet(f):vec3(0); // paper only shows while a shape is being filled
  vec3 N=normalize(vN); float nl=dot(N,uL);
  vec3 s=vS.xyz/vS.w*.5+.5; float sh=0.; for(int i=0;i<4;i++) sh+=texture(uShadow, vec3(s.xy+vec2(i%2,i/2)*.0006-.0003, s.z-.0022));
  sh*=.25; if(s.x<0.||s.x>1.||s.y<0.||s.y>1.) sh=1.;
  float lit=smoothstep(.0,.12,nl)*sh;
  vec3 base=vC; float glow=0.;
  if(vT.z>1.5){ base=texture(uMap,vT.xy).rgb; }
  else if(vT.z>.5) glow=uNight;
  vec3 shade=mix(vec3(.70,.74,.93),vec3(.26,.32,.62),uNight), sun=mix(vec3(1.02,1.0,.97),vec3(.46,.55,.9),uNight);
  vec3 col=base*mix(shade,sun,lit)*(.93+.07*max(N.y,0.));
  col=mix(col,uInk,pen(f,6.5,.42)*(1.-lit)*mix(.34,.12,uNight));
  if(uNight>.01){ for(int i=0;i<3;i++){ vec3 d=uLamp[i]-vW; float r=dot(d,d); col+=base*vec3(1.,.72,.32)*uNight*1.5/(1.+r*.32)*(.35+.65*max(dot(N,normalize(d)),0.)); } }
  if(vT.z>1.5) col=mix(col,base,uNight*.8);
  col=mix(col,vec3(1.,.86,.5),glow*.92);
  // coloured in with strokes that widen until the shape is full
  vec2 q=f/uDpr; float st=abs(fract((q.x*.8-q.y)/17.+(noise(q/16.)-.5)*.5)-.5)*2.;
  float k=smoothstep(0.,.1, vLive*1.25-st);
  vec3 sk=back; if(vT.z>1.5){ sk=mix(back,uInk,smoothstep(.25,.6,distance(texture(uMap,vT.xy).rgb,vC))*.92*smoothstep(.4,.9,vSeen)); }
  o=vec4(mix(sk,col,k),1);
}`;
const FLOOR_VS = COMMON + `layout(location=0) in vec3 p; out vec4 vS; out vec3 vW; void main(){ vW=p; vS=uSun*vec4(p,1.); gl_Position=uVP*vec4(p,1.); }`;
const FLOOR_FS = COMMON + PAPER + `
uniform highp sampler2DShadow uShadow; uniform vec3 uLamp[3]; in vec4 vS; in vec3 vW; out vec4 o;
void main(){ vec2 f=gl_FragCoord.xy; vec3 c=sheet(f); vec3 s=vS.xyz/vS.w*.5+.5; float sh=0.;
  for(int i=0;i<4;i++) sh+=texture(uShadow, vec3(s.xy+vec2(i%2,i/2)*.0006-.0003, s.z-.0015)); sh*=.25; if(s.x<0.||s.x>1.||s.y<0.||s.y>1.) sh=1.;
  float d=1.-sh; c*=1.-d*mix(.10,.28,uNight); c=mix(c,uInk,pen(f,6.5,.42)*d*mix(.42,.2,uNight));
  for(int i=0;i<3;i++){ vec3 e=uLamp[i]-vW; c+=vec3(1.,.66,.25)*uNight*.62/(1.+dot(e.xz,e.xz)*.42); }
  o=vec4(c,1); }`;
const SKY_VS = COMMON + `void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1., gl_VertexID==2?3.:-1.); gl_Position=vec4(p,.9999,1.); }`;
const SKY_FS = COMMON + PAPER + `
uniform bool uCover;
uniform vec2 uBounds;
out vec4 o;
void main(){
  float y=gl_FragCoord.y/uDpr;
  float gap=max(uBounds.x-y,y-uBounds.y);
  float alpha=uCover ? 1.-smoothstep(12.,60.,gap) : 1.;
  o=vec4(sheet(gl_FragCoord.xy),alpha);
}`;
const LINE_VS = COMMON + `
layout(location=0) in vec3 a; layout(location=1) in vec3 b; layout(location=2) in vec3 piv; layout(location=3) in vec4 m; layout(location=4) in vec2 es; layout(location=5) in vec3 g;
out float vE;
float h(float n){ return fract(sin(n)*43758.5453); }
void main(){
  float d=own(uDraw,m.x,m.y), k=clamp((d*1.02-g.x)/g.y,0.,1.); vE=es.y;
  vec3 A=place(a,piv,m), B=place(mix(a,b,k),piv,m); vec4 p=uVP*vec4(A,1.), q=uVP*vec4(B,1.);
  if(k<=0.){ gl_Position=vec4(2.,2.,2.,1.); return; }
  vec2 dir=(q.xy/q.w-p.xy/p.w)*uRes; float l=length(dir); dir=l>.001?dir/l:vec2(1,0);
  vec4 z=mix(p,q,es.x); float boil=floor(uTime*5.); // the line trembles like redrawn frames
  vec2 j=(vec2(h(dot(a,vec3(1,7,3))+boil),h(dot(a,vec3(5,2,9))+boil))-.5)*.9*uDpr;
  z.xy += (vec2(-dir.y,dir.x)*es.y*g.z*mix(.72,1.08,clamp(uRes.x/uDpr/900.,0.,1.))*uDpr + j)*2./uRes*z.w; z.z -= .035*8.2/z.w; gl_Position=z;
}`;
const LINE_FS = COMMON + `uniform vec3 uInk; in float vE; out vec4 o; void main(){ o=vec4(uInk, smoothstep(1.,.55,abs(vE))*.95); }`;

function program(vs, fs) {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const k = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[k] = gl.getUniformLocation(p, k); }
  return { p, u };
}
function buffer(data, sizes) {
  const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
  const stride = sizes.reduce((a, b) => a + b); let o = 0; sizes.forEach((s, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, s, gl.FLOAT, false, stride * 4, o * 4); o += s; });
  return { v, n: data.length / stride };
}
let prog, B, shadow, map;
const atlas = document.createElement('canvas'); atlas.width = atlas.height = T; const g2 = atlas.getContext('2d');
const SH = Math.min(innerWidth, innerHeight) < 700 ? 1024 : 2048;
function setup() {
  prog = { solid: program(VS, FS), floor: program(FLOOR_VS, FLOOR_FS), sky: program(SKY_VS, SKY_FS), line: program(LINE_VS, LINE_FS) };
  B = { mesh: buffer(mesh, [3,3,3,3,4,3]), hull: buffer(hull, [3,3,3,3,4,3]), line: buffer(line, [3,3,3,4,2,3]), floor: buffer([-140,0,-60, 60,0,-60, 60,0,30, -140,0,-60, 60,0,30, -140,0,30], [3]), none: gl.createVertexArray() };
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, SH, SH, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); gl.bindFramebuffer(gl.FRAMEBUFFER, null); shadow = { t, f };
  map = gl.createTexture(); paint(Street.name || '');
}

/* ---------- lettering, painted on a 2D canvas so Arabic joins correctly ---------- */
const en = document.documentElement.lang === 'en';
const FACE = 'Alexandria,Tahoma,sans-serif', TEXT = 'Zain, "Segoe UI", sans-serif';
function fit(txt, x, y, w, size, face) { do { g2.font = `700 ${size}px ${face}`; size -= 4; } while (g2.measureText(txt).width > w && size > 24); g2.fillText(txt, x, y); }
function paint(name) {
  Street.name = name; const n = name.trim() || (en ? "Your shop" : 'محلك'); g2.direction = document.documentElement.dir; g2.textAlign = 'center'; g2.textBaseline = 'middle';
  const panel = (r, bg) => { g2.fillStyle = bg; g2.fillRect(...r); return [r[0] + r[2] / 2, r[1] + r[3] / 2]; };
  let [x, y] = panel(SIGN, C.blue); g2.strokeStyle = C.sun; g2.lineWidth = 9; g2.strokeRect(24, 24, 1352, 252); g2.fillStyle = C.sun; fit(n, x, y + 10, 1240, 220, FACE);
  [x, y] = panel(S1, C.red); g2.fillStyle = C.dark; fit((en ? "All in order" : 'كل شي في مكانه'), x, y + 8, 1000, 190, FACE);
  [x, y] = panel(S2, C.red); g2.fillStyle = C.dark; fit((en ? "Paperless" : 'الأوراق خلصت'), x, y + 8, 1000, 200, FACE);
  [x] = panel(CAL, '#ffffff'); g2.fillStyle = C.red; g2.fillRect(CAL[0], CAL[1], CAL[2], 120); g2.fillStyle = C.dark; g2.font = `700 74px ${FACE}`; g2.fillText((en ? "Bookings" : 'المواعيد'), x, CAL[1] + 64);
  for (let i = 0; i < 20; i++) { const a = CAL[0] + 62 + i % 5 * 109, b = CAL[1] + 180 + (i / 5 | 0) * 100; g2.fillStyle = i % 4 === 1 ? C.sun : i % 7 === 3 ? C.mint : '#e6eaf2'; g2.fillRect(a - 40, b - 34, 80, 68); if (i < 9) { g2.strokeStyle = C.blue; g2.lineWidth = 9; g2.beginPath(); g2.moveTo(a - 20, b); g2.lineTo(a - 5, b + 16); g2.lineTo(a + 24, b - 18); g2.stroke(); } }
  // the shop's website, on the phone
  const [px, py, pw, ph] = PHONE; g2.save(); g2.beginPath(); g2.rect(px, py, pw, ph); g2.clip(); g2.fillStyle = '#fffdf6'; g2.fillRect(px, py, pw, ph);
  g2.fillStyle = C.red; g2.fillRect(px, py, pw, 470); g2.fillStyle = C.sun; g2.beginPath(); g2.arc(px + 130, py + 430, 210, 0, 7); g2.fill();
  g2.fillStyle = C.sea; g2.fillRect(px + 300, py + 250, 250, 220); for (let i = 0; i < 6; i++) { g2.fillStyle = i % 2 ? '#fff' : C.blue; g2.fillRect(px + 282 + i * 48, py + 210, 48, 62); } g2.fillStyle = '#ffe9a8'; g2.fillRect(px + 325, py + 305, 100, 100); g2.fillStyle = C.dark; g2.fillRect(px + 455, py + 305, 66, 165);
  g2.fillStyle = C.dark; fit(n, px + pw / 2, py + 120, pw - 90, 120, FACE);
  g2.textAlign = 'start'; g2.fillStyle = C.dark; g2.font = `800 52px ${TEXT}`; g2.fillText((en ? "What’s new" : 'الجديد عندنا'), en ? px + 44 : px + pw - 44, py + 545);
  ['#ffb3c4', '#8fd9c4', '#F6B73C', '#ff7a2f'].forEach((c, i) => { const a = px + 44 + (1 - i % 2) * 276, b = py + 600 + (i / 2 | 0) * 262; g2.fillStyle = c; g2.fillRect(a, b, 256, 176); g2.fillStyle = [C.red, C.blue, C.sea, '#fff'][i]; if (i % 2) g2.fillRect(a + 88, b + 44, 80, 112); else { g2.beginPath(); g2.arc(a + 128, b + 92, 54, 0, 7); g2.fill(); } g2.fillStyle = C.dark; g2.fillRect(a + 116, b + 196, 140, 14); g2.fillStyle = '#b9c0d4'; g2.fillRect(a + 176, b + 220, 80, 12); });
  g2.fillStyle = C.blue; g2.fillRect(px + 44, py + 1140, pw - 88, 112); g2.fillStyle = '#fff'; g2.textAlign = 'center'; g2.font = `800 58px ${TEXT}`; g2.fillText((en ? "Order now" : 'اطلب الآن'), px + pw / 2, py + 1198); g2.restore();
  gl.bindTexture(gl.TEXTURE_2D, map); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameteri(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
}

/* ---------- maths ---------- */
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const look = (e, t) => { const z = norm(sub(e, t)), x = norm(cross([0, 1, 0], z)), y = cross(z, x); return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]; };
const lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);

/* ---------- state ---------- */
const st = { draw: [0, 0, 0], fill: [0, 0, 0], want: [0, 0, 0], night: 0, wantNight: 0, scroll: 0, yaw: 0, drag: 0, px: 0, py: 0, run: true };
const DAY = ['#F6B73C', '#ff9f8f', '#7fdcc8'].map(hex), NIGHT = ['#14213D', '#3a1f63', '#0f4a5c'].map(hex), PAPERC = hex('#f7f8f4'), INK = hex('#14213D'), INKN = hex('#101B32');
const cams = [{ t: [-.8, 3.45, .4], y: .42, p: .17, w: 11, h: 9.7 }, { t: [-30.2, 2.75, 1.2], y: -.36, p: .2, w: 10.6, h: 8 }, { t: [-60, 3.6, .3], y: .38, p: .16, w: 9.6, h: 9.4 }];
Street.want = (i, v) => { st.want[i] = Math.max(st.want[i], v); wake(); };
Street.stage = () => st.fill[0] >= 1 ? 2 : st.draw[0] >= 1 ? 1 : 0;
Street.sign = n => { paint(n); wake(); };
Street.night = v => { st.wantNight = v ? 1 : 0; wake(); };
Street.scroll = s => { st.scroll = s; wake(); };
Street.active = v => { st.run = v; if (v) wake(); };
Street.used = [.45, .3, .3]; // share of the screen taken by the words of each stop
Street.jump = () => { st.draw = [1, 1, 1]; st.fill = [1, 1, 1]; st.want = [2, 2, 2]; wake(); };

let raf = 0, last = 0, time = 0, van = 0, sharp = 2, slow = 0; const least = Math.max(.75, (devicePixelRatio || 1) / 2);
const wake = () => { if (!raf && st.run) { last = 0; raf = requestAnimationFrame(frame); } };
function frame(now) {
  raf = 0; const dt = last ? Math.min(.05, (now - last) / 1000) : .016; last = now; if (!calm) time += dt;
  for (let i = 0; i < 3; i++) {
    if (st.want[i] > 0) st.draw[i] = Math.min(1, st.draw[i] + (calm ? 1 : dt / 2.1));
    if (st.want[i] > 1 && st.draw[i] >= (i ? .8 : .97)) st.fill[i] = Math.min(1, st.fill[i] + (calm ? 1 : dt / 2.3));
  }
  slow = dt > .024 ? slow + 1 : Math.max(0, slow - 1); if (slow > 40 && sharp > least) { sharp = Math.max(least, Math.min(sharp, devicePixelRatio || 1) - .3); slow = 0; } // weak phone: fewer pixels, same motion
  st.night += (st.wantNight - st.night) * (calm ? 1 : Math.min(1, dt * 3.2)); if (!st.hold) st.drag *= 1 - Math.min(1, dt * 1.4);
  st.yaw += ((st.px * .16 + st.drag) - st.yaw) * Math.min(1, dt * 7);
  render(); if (Street.onframe) Street.onframe(st);
  const busy = !calm || st.want.some((w, i) => (w > 0 && st.draw[i] < 1) || (w > 1 && st.fill[i] < 1)) || Math.abs(st.night - st.wantNight) > .01 || st.hold || Math.abs(st.yaw - st.px * .16) > .002;
  if (st.run && busy) raf = requestAnimationFrame(frame);
}
const captions = document.querySelectorAll('.stop .words');
function render() {
  const dpr = Math.min(devicePixelRatio || 1, sharp), w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr); if (!w || !h) return;
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  const s = Math.min(1.9999, Math.max(0, st.scroll)), i = s | 0, k = s - i < .002 ? 0 : ease(s - i), a = cams[i], b = cams[i + 1], tall = innerWidth <= 760 || w / h < .95;
  const M = q => lerp(a[q], b[q], k), tgt = a.t.map((v, j) => lerp(v, b.t[j], k)), yaw = M('y') + st.yaw, pitch = M('p') + st.py * .05, fov = .46;
  const used = lerp(Street.used[i], Street.used[i + 1], k), boxW = tall ? .96 : .50, boxH = tall ? Math.max(.25, 1 - used) * .93 : .9, asp = w / h; // share of the screen the scene may use
  const dist = Math.max(M('h') / boxH / 2 / Math.tan(fov / 2), M('w') / boxW / 2 / Math.tan(fov / 2) / asp) * (1 + Math.sin(k * 3.1416) * .12);
  const eye = [tgt[0] + Math.sin(yaw) * Math.cos(pitch) * dist, tgt[1] + Math.sin(pitch) * dist, tgt[2] + Math.cos(yaw) * Math.cos(pitch) * dist];
  const f = 1 / Math.tan(fov / 2), n = 4, z = 160, offX = tall ? 0 : en ? .43 : -.43, offY = tall ? -used : -.04;
  const VP = mul([f / asp, 0, 0, 0, 0, f, 0, 0, -offX, -offY, (z + n) / (n - z), -1, 0, 0, 2 * z * n / (n - z), 0], look(eye, tgt));
  const L = norm([lerp(-.62, .5, st.night), 1, lerp(.62, .5, st.night)]), R = 10.5, sv = look([tgt[0] + L[0] * 30, L[1] * 30, 1 + L[2] * 30], [tgt[0], 0, 1]);
  const sun = mul([1 / R, 0, 0, 0, 0, 1 / R, 0, 0, 0, 0, -2 / 58, 0, 0, 0, -60 / 58, 1], sv);
  const mixc = (A, B2, t) => A.map((v, j) => lerp(v, B2[j], t)), bg = mixc(mixc(DAY[i], DAY[i + 1], k), mixc(NIGHT[i], NIGHT[i + 1], k), st.night), ink = mixc(INK, INKN, st.night);
  const cyc = (time * .085) % 1, go = st.fill[1] >= 1 ? cyc : 0; van = go < .45 ? 0 : go < .7 ? -Math.pow((go - .45) / .25, 2) * 24 : Math.pow(1 - (go - .7) / .3, 2) * 22; // leaves, comes back from the other side
  const lamps = [2.8, 3.6, 2.3, -26.5, 3.6, 2.2, -56.6, 3.6, 2.2], door = -ease(Math.max(0, st.fill[0] * 4 - 3)) * 1.15;
  const use = pr => { const u = pr.u; gl.useProgram(pr.p); gl.uniformMatrix4fv(u.uVP || null, false, VP); gl.uniformMatrix4fv(u.uSun || null, false, sun); gl.uniform3fv(u.uDraw || null, st.draw); gl.uniform3fv(u.uFill || null, st.fill); gl.uniform1f(u.uTime || null, time); gl.uniform1f(u.uVan || null, van); gl.uniform1f(u.uDoor || null, door); gl.uniform1f(u.uDpr || null, dpr); gl.uniform2f(u.uRes || null, w, h); gl.uniform3fv(u.uBg || null, bg); gl.uniform3fv(u.uInk || null, ink); gl.uniform3fv(u.uPaper || null, PAPERC); gl.uniform1f(u.uFlood || null, st.fill[0]); gl.uniform1f(u.uNight || null, st.night); gl.uniform2f(u.uMid || null, w * (.5 + offX / 2), h * (.5 + offY / 2)); gl.uniform3fv(u.uL || null, L); gl.uniform3fv(u.uLamp || null, lamps); gl.uniform1i(u.uMap || null, 0); gl.uniform1i(u.uShadow || null, 1); return u; };
  const show = (b2, c, per) => { gl.bindVertexArray(b2.v); if (!c) return gl.drawArrays(gl.TRIANGLES, 0, b2.n); const from = c[i] / per, to = c[k > 0 ? i + 2 : i + 1] / per; gl.drawArrays(gl.TRIANGLES, from, to - from); };
  gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, map); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, null);
  let u = use(prog.solid);
  gl.bindFramebuffer(gl.FRAMEBUFFER, shadow.f); gl.viewport(0, 0, SH, SH); gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniform1i(u.uPass, 1); show(B.mesh, cut[0], 19);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.clear(gl.DEPTH_BUFFER_BIT); gl.bindTexture(gl.TEXTURE_2D, shadow.t);
  use(prog.sky); gl.depthMask(false); gl.bindVertexArray(B.none); gl.drawArrays(gl.TRIANGLES, 0, 3); use(prog.floor); show(B.floor); gl.depthMask(true);
  u = use(prog.solid); gl.uniform1i(u.uPass, 0); show(B.mesh, cut[0], 19);
  gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); gl.uniform1i(u.uPass, 2); show(B.hull, cut[1], 19); gl.disable(gl.CULL_FACE);
  use(prog.line); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); show(B.line, cut[2], 18);
  // Restore the animated paper behind moving phone captions, feathering outside the text.
  if (innerWidth <= 760) {
    const top = canvas.getBoundingClientRect().top;
    for (const caption of captions) {
      const rect = caption.getBoundingClientRect();
      // WebGL measures from the bottom of the canvas.
      const low = h / dpr - (rect.bottom - top), high = h / dpr - (rect.top - top);
      if (high < -60 || low > h / dpr + 60) continue;
      gl.disable(gl.DEPTH_TEST);
      gl.useProgram(prog.sky.p);
      gl.uniform1i(prog.sky.u.uCover, 1);
      gl.uniform2f(prog.sky.u.uBounds, low, high);
      gl.bindVertexArray(B.none);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.uniform1i(prog.sky.u.uCover, 0);
    }
  }
  gl.depthMask(true); gl.activeTexture(gl.TEXTURE0);
}
Street.render = render; Street.state = st;

canvas.addEventListener('pointerdown', e => { st.hold = { x: e.clientX, d: st.drag, moved: 0 }; });
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { st.px = e.clientX / innerWidth * 2 - 1; st.py = e.clientY / innerHeight * 2 - 1; } if (st.hold) { const d = e.clientX - st.hold.x; st.hold.moved = Math.max(st.hold.moved, Math.abs(d)); st.drag = Math.max(-.9, Math.min(.9, st.hold.d - d / innerWidth * 2.4)); } if (calm) wake(); });
addEventListener('pointerup', () => { const t = st.hold; st.hold = null; if (t && t.moved < 8 && Street.ontap) Street.ontap(); });
addEventListener('pointercancel', () => { st.hold = null; });
addEventListener('resize', wake);
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); cancelAnimationFrame(raf); raf = 1; });
canvas.addEventListener('webglcontextrestored', () => { setup(); raf = 0; wake(); });
try { setup(); } catch (err) { console.error(err); Street.ok = false; return; }
wake();
})();
