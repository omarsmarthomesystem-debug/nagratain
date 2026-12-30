// One strand, one Verlet rope. Every node has a "home" on a path that is routed through
// the page; springs pull it home, distance constraints keep it a rope, the fork winds it up.
(() => {
  const cv = $('#rope'), cx = cv.getContext('2d'), forkBtn = $('#fork'), tip = $('#tip');
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  const RED = '#D42B15', YEL = '#FFC914', INK = '#17130F', SKY = '#86C9E8';

  /* ---------- lettering: x-height 100, baseline 0, pen enters at (0,-20) ---------- */
  const G = {
    l: [92, 'C30-50 78-130 78-200C78-245 36-245 34-195C32-140 30-80 36-35C42 8 72 8 92-20'],
    L: [92, 'C34-78 78-140 78-200C78-245 36-245 34-195C32-140 30-80 36-35C42 8 72 8 92-20'],
    u: [132, 'C14-42 20-70 23-96C24-80 18-60 18-38C18 8 70 12 84-45C88-62 90-80 91-97C90-80 86-60 86-36C86 4 112 8 132-20'],
    n: [156, 'C12-45 14-102 34-102C52-102 46-50 45-2C46-50 68-104 96-102C124-100 112-50 112-30C112 6 136 8 156-20'],
    g: [128, 'C8-60 40-104 84-100C62-108 22-96 20-46C18 8 74 14 88-50C92-70 94-85 95-100C94-40 98 40 92 100C86 150 34 150 36 108C38 66 90 30 128-20'],
    o: [112, 'C6-62 34-104 66-102C40-104 18-84 18-48C18-8 40 2 56 2C84 2 98-24 98-52C98-84 80-102 62-101C48-99 56-70 84-72C94-73 104-75 112-78'],
    f: [96, 'C30-50 74-130 74-195C74-240 40-240 38-195C34-100 36 0 36 90C36 140 70 140 68 95C66 50 50 10 40-10C60-8 80-10 96-20'],
    i: [64, 'C14-42 20-70 23-96C22-80 18-60 18-38C18 6 44 8 64-20'],
    e: [100, 'C30-30 74-60 72-84C70-108 22-110 20-52C18 6 66 10 100-20'],
  };
  const probe = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  function write(word) {
    let x = 0, d = 'M0-20';
    for (const c of word) {
      let k = 0;
      d += G[c][1].replace(/-?\d+/g, n => k++ % 2 ? ` ${n}` : ` ${+n + x}`);
      x += G[c][0];
    }
    probe.setAttribute('d', d);
    const L = probe.getTotalLength(), out = [];
    for (let s = 0; s <= L; s += 4) { const p = probe.getPointAtLength(s); out.push([p.x, p.y]); }
    return out;
  }
  const LUNGO = write('lungo'), LUNGO2 = write('Lungo'), FINE = write('fine');

  /* ---------- state ---------- */
  let W, seg, thick, small, N = 0, nameEnd = 0, dot;
  let hx, hy, px, py, ox, oy, len, w, col, cap, free; // cap: 0 free, 1 on the fork
  let reveal = Infinity, hangs = [];
  const fork = { x: 0, y: 0, rx: 0, ry: 0, tx: 0, ty: 0, held: false, until: 0, W: 0, wound: [], lo: 0, hi: 0, s: 1 };
  let grab = null, ptr = { x: 0, y: 0 };

  /* ---------- route the strand through whatever is on the page ---------- */
  function route() {
    const P = [], sy = scrollY;
    const box = e => { const r = (e.nodeType ? e : $(e)).getBoundingClientRect(); return { x: r.left, y: r.top + sy, w: r.width, h: r.height, r: r.right, b: r.bottom + sy }; };
    const seen = s => !$(s).hidden;
    const letters = (pts, x, y, a, b) => { for (const p of pts) P.push([x + p[0] * a, y + p[1] * b]); };
    // Catmull-Rom from the current end through the given points
    const via = (...q) => {
      const a = [P[P.length - 2] || q[0], P[P.length - 1] || q[0], ...q]; a.push(q[q.length - 1]);
      for (let i = 1; i < a.length - 2; i++) {
        const [p0, p1, p2, p3] = [a[i - 1], a[i], a[i + 1], a[i + 2]], D = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), n = Math.max(2, D / 8 | 0);
        const lim = p => { const m = Math.hypot(...p), k = m > D ? D / m : 1; return [p[0] * k, p[1] * k]; };
        const q = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1, m1 = i === 1 ? [(p1[0] - p0[0]) / q * D * .8, (p1[1] - p0[1]) / q * D * .8] : lim([(p2[0] - p0[0]) * .6, (p2[1] - p0[1]) * .6]), m2 = lim([(p3[0] - p1[0]) * .6, (p3[1] - p1[1]) * .6]);
        for (let k = 1; k <= n; k++) {
          const t = k / n, t2 = t * t, t3 = t2 * t;
          P.push([0, 1].map(c => (2 * t3 - 3 * t2 + 1) * p1[c] + (t3 - 2 * t2 + t) * m1[c] + (3 * t2 - 2 * t3) * p2[c] + (t3 - t2) * m2[c]));
        }
      }
    };
    const R = W + 90, X = -90;

    // the name
    const H = box('.hero');
    let forkAt;
    if (small) {
      const a = W * .93 / 620, b = Math.min(a * 1.5, H.h / 960), x = W * .035, y1 = 96 + 226 * b, y2 = y1 + 232 * b;
      P.push([X, y1 + 30]); letters(LUNGO, x, y1, a, b);
      via([R, y1 - 90 * b], [R, -200], [X, -200], [X, y2 - 40 * b]);
      letters(LUNGO2, x, y2, a, b);
      via([R, y2 - 90 * b]);
      forkAt = [x + 300 * a, y1 - 134 * b];
    } else {
      const a = W * .985 / 1240, b = Math.min(a * 1.22, H.h / 640), y = H.h * .465;
      P.push([X, y + 60]); letters(LUNGO, 0, y, a, b); letters(LUNGO2, 620 * a, y, a, b);
      via([R, y - 90 * b]);
      forkAt = [922 * a, y - 134 * b];
    }
    nameEnd = P.length;

    // round the bend and into the sauce
    const S = box('#sun'), C = box('.sun-copy'), s0 = box('.sauce').y, a = small ? s0 - 150 : Math.min(C.b + 34, s0 - 30);
    const c = Math.min(0, box('.sun-copy p').x - W * .69); // keep the loop clear of the paragraph
    via([R, S.y], [R, a - 20]);
    if (small) via([W * .84, s0 - 96], [W * .7, s0 - 40], [W * .74, s0 + 60]);
    else via([W * .82, a + 8], [W * .67 + c, a - 16], [W * .605 + c, a - 100], [W * .632 + c, a - 180], [W * .662 + c, a - 110], [W * .63 + c, a + 10], [W * .585 + c, s0 + 70]);
    const dip = s0 + 40;

    const pz = seen('#pizza');
    if (seen('#pasta')) {
      const Q = box('#pasta'), F = box('#farf');
      if (small) via([W * .5, Q.y - 40], [W * .16, Q.y + 60], [W * .1, F.y + F.h * .2], [F.x + F.w * .5, F.y + F.h * .55], [W * .3, F.y + F.h * .72], [X, F.y + F.h * .8], [X, Q.b - 110], [W * .3, Q.b - 52], [W * .7, Q.b - 70]);
      else via([W * .5, Q.y - 40], [W * .44, Q.y + 110], [W * .3, Q.y + 200], [W * .2, Q.y + 140], [W * .27, Q.y + 80], [W * .36, Q.y + 190], [F.x + F.w * .5, F.y + F.h * .57], [F.x + F.w * .46, F.b - 60], [W * .205, Q.b - 118], [W * .29, Q.b - 48], [W * .5, Q.b - 84], [W * .8, Q.b - 46]);
      if (pz) via([R, Q.b - 90]);
      else { P.length -= 1; via([W * .86, Q.b - 20], [W * .5, Q.b - 30], [X, Q.b - 20]); }
    } else via([pz ? R : X, s0 + 110]);

    if (pz) {
      const y = box('#water').y, n = small ? 5 : 9;
      via([R, y], ...Array.from({ length: n + 1 }, (_, i) => [W * (1 - i / n), y + (i % 2 ? 15 : -15)]), [X, y]);
    }
    if (seen('#dolci')) {
      const Q = box('#dolci'), B = box('#balloon'), K = box('#cake'), m = B.x + B.w * .53, k = K.x + K.w * .52;
      via([X, B.y + B.h * .4], [B.x + B.w * .3, B.y + B.h * .5], [m, B.y + B.h * .72], [m + 6, B.b + (K.y - B.b) * .3], [k - 10, K.y - 20], [k, K.y + K.h * .4], [k - 40, K.b - 30], ...(small ? [[X, K.b - 4]] : []), [X, Q.b - 24]);
    }

    // washing line
    const T = $$('.hang').filter(e => e.getClientRects().length), O = box('.wash'), line = O.y + 6;
    const pegs = T.map(box).sort((p, q) => p.x - q.x).map(t => [t.x + t.w / 2, line + 8]);
    via([X, line - 50], ...pegs, [R, line - 60]);

    // over the heads of the family
    const kin = $$('#family svg').map(box).reverse();
    kin.sort((p, q) => q.x - p.x);
    via([R, kin[0].y - 40], ...kin.flatMap((f, i) => {
      const n = kin[i + 1], on = [f.x + f.w * .5, f.y + f.w * .55];
      return n ? [on, [(f.x + n.r) / 2, Math.max(f.y + f.w * .5, n.y + n.w * .5) + (small ? 34 : 70)]] : [on];
    }), [X, kin[kin.length - 1].y + 60]);

    // fine
    const Z = box('#foot'), fa = (small ? W * .86 : W * .62) / 416, fb = small ? fa * 1.15 : Math.min(fa, Z.h / 480), fx = small ? W * .05 : W * .19, fy = Z.y + (small ? 225 : Z.h * .54);
    via([X, fy - 30 * fb]); letters(FINE, fx, fy, fa, fb);
    via([Math.min(W * .97, fx + 450 * fa), fy - 60 * fb]);
    dot = { x: fx + (96 + 27) * fa, y: fy - 150 * fb, r: 15 * Math.min(fa, fb) };
    return { P, forkAt, dip, wash: line - 75 };
  }

  function build() {
    const nw = document.documentElement.clientWidth, fresh = nw !== W;
    W = nw; small = W <= 820; thick = small ? Math.max(11, W * .024) : Math.max(15, W * .0135); seg = small ? 8 : 12;
    fork.s = small ? .62 : Math.min(1.25, W / 1400);
    const { P, forkAt, dip, wash } = route();
    const qx = [], qy = [], ends = [];
    let carry = 0, cut = 0;
    for (let i = 1; i < P.length; i++) {
      let [x0, y0] = P[i - 1]; const [x1, y1] = P[i], d = Math.hypot(x1 - x0, y1 - y0);
      let t = seg - carry;
      while (t <= d) { qx.push(x0 + (x1 - x0) * t / d); qy.push(y0 + (y1 - y0) * t / d); t += seg; }
      carry = d - (t - seg);
      if (i === nameEnd) cut = qx.length;
    }
    nameEnd = cut;
    const old = fresh ? null : { px, py, N };
    N = qx.length; hx = Float32Array.from(qx); hy = Float32Array.from(qy);
    px = hx.slice(); py = hy.slice(); w = new Float32Array(N).fill(1); cap = new Uint8Array(N); free = new Uint8Array(N + 1).fill(1); len = new Float32Array(N);
    if (old && !calm.matches) for (let i = 0; i < Math.min(N, old.N); i++)
      if (Math.hypot(old.px[i] - hx[i], old.py[i] - hy[i]) < 260) { px[i] = old.px[i]; py[i] = old.py[i]; }
    ox = px.slice(); oy = py.slice();
    for (let i = 0; i < N - 1; i++) len[i] = Math.hypot(hx[i + 1] - hx[i], hy[i + 1] - hy[i]);
    col = Uint8Array.from(hy, (y, i) => i > cut && y > dip && y < wash ? 1 : 0);
    // colour changes are only allowed once each: into the sauce, out of the wash
    let first = col.indexOf(1), last = col.lastIndexOf(1);
    col.fill(1, first, last + 1);
    fork.wound = []; fork.W = 0; grab = null;
    fork.rx = forkAt[0]; fork.ry = forkAt[1];
    if (!fork.held) { fork.x = fork.tx = fork.rx; fork.y = fork.ty = fork.ry; }
    forkBtn.style.left = fork.rx + 'px'; forkBtn.style.top = fork.ry + 60 * fork.s + 'px';
    tip.style.left = fork.rx + (small ? 46 : 100 * fork.s) + 'px'; tip.style.top = fork.ry - (small ? 70 : 50) * fork.s + 'px';
    hangs = $$('.hang').filter(e => e.getClientRects().length).map(e => {
      const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + scrollY;
      let b = 0, bd = 1e9;
      for (let i = last; i < N; i++) { const d = Math.hypot(hx[i] - x, hy[i] - y); if (d < bd) { bd = d; b = i; } }
      return { e, i: b };
    });
    place(true); wake();
  }

  /* ---------- canvas travels with the document, so scrolling never waits for it ---------- */
  let top = 0, CH = 0, VH = 0, dpr = 1;
  function place(force) {
    const y = scrollY, doc = document.body.offsetHeight;
    if (!force && y >= top && y + innerHeight <= top + CH) return false;
    VH = innerHeight; dpr = Math.min(2, devicePixelRatio || 1);
    CH = Math.min(doc, Math.ceil(VH * 1.8));
    top = Math.max(0, Math.min(doc - CH, Math.round(y - VH * .4)));
    const bw = Math.round(W * dpr), bh = Math.round(CH * dpr);
    if (cv.width !== bw || cv.height !== bh) { cv.width = bw; cv.height = bh; cv.style.width = W + 'px'; cv.style.height = CH + 'px'; }
    cv.style.top = top + 'px';
    return true;
  }

  /* ---------- physics ---------- */
  const twirling = () => fork.held || performance.now() < fork.until;
  function nearest(x, y, r) {
    let b = -1, bd = r * r;
    for (let i = 1; i < N - 1; i++) { const d = (px[i] - x) ** 2 + (py[i] - y) ** 2; if (d < bd) { bd = d; b = i; } }
    return b;
  }
  const nestR = k => (28 + Math.min(40, k * .55)) * fork.s;

  function step() {
    const F = fork, on = twirling();
    F.x += (F.tx - F.x) * (F.held ? .45 : .14); F.y += (F.ty - F.y) * (F.held ? .45 : .14);

    // wind up both arms of the strand, or let them off again
    if (on) {
      if (!F.wound.length) {
        const i = nearest(F.x, F.y, 70 * F.s + 20);
        if (i > 0) { F.lo = F.hi = i; F.wound.push({ i, at: F.W, arm: 0, k: 0 }); cap[i] = 1; }
      }
      if (F.wound.length) {
        F.W += F.rate = Math.min(.42, .17 + (F.stir || 0)); F.stir = (F.stir || 0) * .9;
        const max = small ? 62 : 74;
        for (let k = (F.wound.length - 1) / 2; k < max && F.W - (F.wound[F.wound.length - 1].at) > seg / nestR(k); k++) {
          if (F.lo < 2 || F.hi > N - 3) break;
          const at = F.wound[F.wound.length - 1].at + seg / nestR(k);
          F.lo--; F.hi++; cap[F.lo] = cap[F.hi] = 1;
          F.wound.push({ i: F.lo, at, arm: Math.PI, k: k + 1 }, { i: F.hi, at, arm: 0, k: k + 1 });
        }
      } else F.W += .1;
    } else if (F.wound.length) {
      F.W -= .5;
      for (let n = 0; n < 3 && F.wound.length; n++) {
        const p = F.wound.pop(); cap[p.i] = 0; ox[p.i] = px[p.i]; oy[p.i] = py[p.i];
        if (p.i === F.lo) F.lo++; else if (p.i === F.hi) F.hi--;
      }
    }
    for (const p of F.wound) {
      const r = nestR(p.k), t = F.W - p.at + p.arm;
      p.z = Math.sin(t);
      const x = F.x + r * Math.cos(t), y = F.y + Math.sin(p.k * .33) * 34 * F.s + r * .36 * p.z;
      const e = Math.min(1, (p.age = (p.age || 0) + .12));
      ox[p.i] = px[p.i] += (x - px[p.i]) * e; oy[p.i] = py[p.i] += (y - py[p.i]) * e;
    }
    if (grab) { ox[grab.i] = px[grab.i]; oy[grab.i] = py[grab.i]; px[grab.i] += (ptr.x - px[grab.i]) * .5; py[grab.i] += (ptr.y - py[grab.i]) * .5; }

    // iron out ripples where the strand is bunched up
    if (F.wound.length || grab) for (let i = 1; i < N - 1; i++) if (free[i] && w[i] < .998) {
      const k = Math.min(.3, (1 - w[i]) * 6);
      px[i] += ((px[i - 1] + px[i + 1]) / 2 - px[i]) * k; py[i] += ((py[i - 1] + py[i + 1]) / 2 - py[i]) * k;
    }

    const y0 = top - 300, y1 = top + CH + 300, wound = F.wound.length > 0;
    let live = 0, i0 = N, i1 = -1;
    for (let i = 0; i < N; i++) {
      let goal = 1;
      if (wound) { const d = i < F.lo ? F.lo - i : i > F.hi ? i - F.hi : 0; goal = Math.min(1, Math.max(0, (d - 8) / (small ? 110 : 150))) ** 2; }
      if (grab) goal = Math.min(goal, .04 + Math.min(1, Math.abs(i - grab.i) / 70) ** 2);
      w[i] += (goal - w[i]) * (goal < w[i] ? .2 : .035);
      free[i] = cap[i] || (grab && grab.i === i) ? 0 : 1;
      const seen = hy[i] >= y0 && hy[i] <= y1;
      if (seen) { if (i < i0) i0 = i; if (i < N - 2) i1 = i; }
      if (!free[i]) continue;
      if (!seen) { px[i] = ox[i] = hx[i]; py[i] = oy[i] = hy[i]; continue; }
      const vx = (px[i] - ox[i]) * .92, vy = (py[i] - oy[i]) * .92;
      ox[i] = px[i]; oy[i] = py[i];
      px[i] += vx + (hx[i] - px[i]) * .03 * w[i];
      py[i] += vy + (hy[i] - py[i]) * .03 * w[i] + .55 * (1 - w[i]);
      live = Math.max(live, Math.abs(vx) + Math.abs(vy));
    }
    for (let k = 0; k < 8; k++) for (let j = i0; j <= i1; j++) {
      const i = k & 1 ? i0 + i1 - j : j;
      const dx = px[i + 1] - px[i], dy = py[i + 1] - py[i], d = Math.sqrt(dx * dx + dy * dy) || .01, a = free[i], b = free[i + 1];
      if (a + b) { const f = (d - len[i]) / d / (a + b); px[i] += dx * f * a; py[i] += dy * f * a; px[i + 1] -= dx * f * b; py[i + 1] -= dy * f * b; }
      // a little bending stiffness where the strand hangs loose
      if (w[i] < .97) for (let m = 2; m < 7 && i + m < N; m += 2) {
        const ex = px[i + m] - px[i], ey = py[i + m] - py[i], e = Math.sqrt(ex * ex + ey * ey) || .01, c = free[i + m], want = seg * (m - .25 - m * m * .035);
        if (e < want && a + c) { const f = (e - want) / e * .3 * (1 - w[i]) / (a + c); px[i] += ex * f * a; py[i] += ey * f * a; px[i + m] -= ex * f * c; py[i + m] -= ey * f * c; }
      }
    }
    let turn = 0;
    if (!on && !wound) { turn = Math.round(F.W / 6.2832) * 6.2832 - F.W; F.W += turn * .15; } // come to rest face on
    return live > .03 || on || Math.abs(turn) > .02 || wound || !!grab || Math.abs(F.tx - F.x) + Math.abs(F.ty - F.y) > .3;
  }

  /* ---------- drawing ---------- */
  function trace(a, b) {
    cx.beginPath(); cx.moveTo(px[a], py[a]);
    for (let i = a + 1; i < b; i++) cx.quadraticCurveTo(px[i], py[i], (px[i] + px[i + 1]) / 2, (py[i] + py[i + 1]) / 2);
    cx.lineTo(px[b], py[b]);
  }
  function strand(a, b, c) {
    if (b - a < 1) return;
    trace(a, b); cx.lineWidth = thick; cx.strokeStyle = c ? RED : YEL; cx.stroke();
    // dry-brush light, slightly off register
    cx.save(); cx.translate(-thick * .17, -thick * .2); trace(a, b); cx.lineWidth = thick * .13; cx.strokeStyle = c ? '#FF8A6B' : '#FFF3B8'; cx.setLineDash([70, 26, 130, 44, 30, 50]); cx.stroke(); cx.restore();
  }
  function forkShape(c, ink) {
    const bar = 13; cx.fillStyle = ink;
    for (const n of [-1, -.34, .34, 1]) { const x = n * c * 50; cx.beginPath(); cx.moveTo(x - bar / 2, -84); cx.lineTo(x - bar * .32, 92); cx.lineTo(x + bar * .32, 92); cx.lineTo(x + bar / 2, -84); cx.lineTo(x, -110); cx.fill(); }
    const h = Math.abs(c) * 50 + bar / 2;
    cx.beginPath(); cx.moveTo(-h, -80); cx.bezierCurveTo(-h, -150, -15, -156, -14, -215); cx.lineTo(-27, -2600); cx.lineTo(27, -2600); cx.lineTo(14, -215); cx.bezierCurveTo(15, -156, h, -150, h, -80); cx.fill();
  }
  function drawFork() {
    if (fork.y + 200 < top) return;
    const c = Math.cos(fork.W * .5) || .01;
    cx.save(); cx.translate(fork.x, fork.y); cx.rotate(small ? .1 : .16); cx.scale(fork.s, fork.s);
    cx.save(); cx.translate(-7, 3); forkShape(c, SKY); cx.restore();
    forkShape(c, INK); cx.restore();
  }
  function draw() {
    cx.setTransform(dpr, 0, 0, dpr, 0, -top * dpr); cx.clearRect(0, top, W, CH);
    cx.lineJoin = cx.lineCap = 'round';
    const lo = top - 60, hi = top + CH + 60, end = Math.min(N - 1, Math.floor(reveal)), runs = [];
    for (let i = 0, a = -1; i <= end; i++) {
      const vis = py[i] > lo && py[i] < hi && px[i] > -120 && px[i] < W + 120;
      if (vis && a < 0) a = i;
      if (a >= 0 && (!vis || i === end || col[i] !== col[a])) { runs.push([a, i, col[a]]); a = vis && i < end ? i : -1; }
    }
    cx.save(); cx.translate(thick * .3, thick * .36); cx.strokeStyle = 'rgba(23,19,15,.2)'; cx.lineWidth = thick;
    for (const [a, b] of runs) { trace(a, b); cx.stroke(); }
    cx.restore();
    for (const r of runs) strand(...r);
    drawFork();
    // the half of each turn that passes in front of the tines
    if (fork.wound.length > 2) {
      const z = new Map(fork.wound.map(p => [p.i, p.z]));
      for (let i = fork.lo, a = -1; i <= fork.hi; i++) {
        const front = z.get(i) > -.1;
        if (front && a < 0) a = i;
        if (a >= 0 && (!front || i === fork.hi)) {
          cx.save(); cx.translate(1.5, 3); trace(a, i); cx.lineWidth = thick * 1.1; cx.strokeStyle = 'rgba(23,19,15,.35)'; cx.stroke(); cx.restore();
          strand(a, i, col[a]); a = -1;
        }
      }
    }
    if (dot.y > lo && dot.y < hi) {
      cx.fillStyle = RED; cx.beginPath(); cx.ellipse(dot.x, dot.y, dot.r * 1.25, dot.r, -.3, 0, 7); cx.fill();
      cx.fillStyle = INK; cx.beginPath(); cx.ellipse(dot.x + dot.r * .3, dot.y, dot.r * .36, dot.r * .32, 0, 0, 7); cx.fill();
    }
    for (const h of hangs) if (hy[h.i] > lo && hy[h.i] < hi) {
      const dx = px[h.i] - hx[h.i], dy = py[h.i] - hy[h.i];
      h.e.style.transform = `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) rotate(${Math.max(-9, Math.min(9, dx * -.12)).toFixed(2)}deg)`;
    }
  }

  /* ---------- loop: runs only while something moves ---------- */
  let raf = 0, last = 0, acc = 0, born = 0;
  function frame(t) {
    raf = 0;
    acc += Math.min(50, last ? t - last : 17); last = t;
    let busy = false, stepped = false;
    while (acc >= 16) { busy = step() || busy; acc -= 16; stepped = true; }
    if (!stepped) busy = true;
    if (reveal < Infinity) {
      const k = (t - (born ||= t)) / 2200;
      reveal = k < 1 ? nameEnd * (k * k * (3 - 2 * k)) : Infinity; busy = true;
    }
    draw();
    if (busy) raf = requestAnimationFrame(frame); else last = 0;
  }
  function wake() { if (!raf) raf = requestAnimationFrame(frame); }

  /* ---------- hands ---------- */
  let from, stirA;
  const settle = () => { // reduced motion: no springing back, just be home
    for (const p of fork.wound) cap[p.i] = 0;
    fork.wound = []; fork.until = 0; fork.W = 0; px.set(hx); py.set(hy); ox.set(hx); oy.set(hy); w.fill(1);
    fork.x = fork.tx = fork.rx; fork.y = fork.ty = fork.ry; draw();
  };
  forkBtn.addEventListener('pointerdown', e => {
    if (e.button) return;
    fork.held = true; from = { x: e.pageX, y: e.pageY, t: performance.now() }; reveal = Infinity; tip.style.opacity = 0;
    forkBtn.setPointerCapture(e.pointerId); fork.ty = fork.ry + 48 * fork.s; wake();
  });
  forkBtn.addEventListener('pointermove', e => {
    if (!fork.held) return;
    const nx = fork.rx + e.pageX - from.x, ny = fork.ry + 48 * fork.s + e.pageY - from.y, a = Math.atan2(ny - fork.ty, nx - fork.tx);
    if (stirA != null) { const d = Math.abs(Math.atan2(Math.sin(a - stirA), Math.cos(a - stirA))); if (d < 1.5) fork.stir = Math.min(.25, (fork.stir || 0) + d * .12); }
    stirA = a; fork.tx = Math.max(10, Math.min(W - 10, nx)); fork.ty = ny; wake();
  });
  const drop = () => {
    if (!fork.held) return;
    fork.held = false; stirA = null;
    if (calm.matches) return settle();
    fork.tx = fork.rx; fork.ty = fork.ry; wake();
  };
  forkBtn.addEventListener('pointerup', drop);
  forkBtn.addEventListener('pointercancel', drop);
  // tap, Enter or Space: the fork does it alone
  forkBtn.addEventListener('click', e => {
    if (e.detail && from && performance.now() - from.t > 260) return;
    reveal = Infinity; tip.style.opacity = 0; fork.ty = fork.ry + 48 * fork.s;
    fork.until = performance.now() + 1700;
    if (calm.matches) { for (let i = 0; i < 160; i++) step(); draw(); setTimeout(settle, 1700); return; }
    setTimeout(() => { if (!fork.held) { fork.ty = fork.ry; wake(); } }, 1700);
    wake();
  });

  const bare = e => !e.target.closest?.('button,a,input,select,label,.ticket');
  addEventListener('pointerdown', e => {
    if (e.button || !bare(e)) return;
    const i = nearest(e.pageX, e.pageY, e.pointerType === 'touch' ? 30 : 22);
    if (i < 0) return;
    grab = { i }; ptr = { x: e.pageX, y: e.pageY }; reveal = Infinity;
    if (e.pointerType === 'mouse') e.preventDefault();
    wake();
  });
  addEventListener('pointermove', e => {
    if (grab) { ptr = { x: e.pageX, y: e.pageY }; wake(); return; }
    if (e.pointerType === 'mouse') document.body.style.cursor = bare(e) && nearest(e.pageX, e.pageY, 18) >= 0 ? 'grab' : '';
  }, { passive: true });
  const let_go = () => { if (grab) { grab = null; calm.matches ? settle() : wake(); } };
  addEventListener('pointerup', let_go); addEventListener('pointercancel', let_go);

  let lastY = scrollY;
  addEventListener('scroll', () => {
    const d = Math.max(-60, Math.min(60, scrollY - lastY)); lastY = scrollY;
    if (place()) draw();
    if (calm.matches) return;
    if (reveal < Infinity && scrollY > innerHeight * .5) reveal = Infinity;
    for (let i = 0; i < N; i++) if (hy[i] > top && hy[i] < top + CH) oy[i] += d * .022 * (1 + Math.sin(i * .07));
    wake();
  }, { passive: true });

  window.pluck = () => {
    if (calm.matches) return;
    const a = scrollY, b = a + innerHeight;
    for (let i = 0; i < N; i++) if (hy[i] > a && hy[i] < b) oy[i] -= 7 * Math.sin(i * .12);
    wake();
  };
  window.restring = build;

  // printed-ink speckle, one small tile for every flat colour
  const g = document.createElement('canvas'); g.width = g.height = 420; const gx = g.getContext('2d');
  for (let i = 0; i < 900; i++) { gx.fillStyle = i % 3 ? 'rgba(23,19,15,.07)' : 'rgba(255,255,255,.17)'; const r = Math.random() ** 5 * 2.4 + .4; gx.beginPath(); gx.ellipse(Math.random() * 420, Math.random() * 420, r * 1.5, r, Math.random() * 3, 0, 7); gx.fill(); }
  document.documentElement.style.setProperty('--grain', `url(${g.toDataURL()})`);

  let height = 0;
  const start = () => {
    build(); height = document.body.offsetHeight;
    new ResizeObserver(() => {
      const nw = document.documentElement.clientWidth, nh = document.body.offsetHeight;
      if (nw !== W || nh !== height) { height = nh; build(); }
    }).observe(document.body);
  };
  if (!calm.matches && scrollY < 50) reveal = 0;
  start();
  document.fonts?.ready.then(build);
})();
