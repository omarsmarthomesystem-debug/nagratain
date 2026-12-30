'use strict';
// كل الرسم بإسقاط مائل واحد: النقطة (x,y,z) تنزل على الشاشة عند (x-K*z , y-M*z)، والظل يحسب من نفس الأبعاد.
const K = .27, M = .1, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion:reduce)');
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

const PAINT = {
  turq:  { hi: '#a9dbd1', face: '#6dbab0', mid: '#51a199', lo: '#337f7a', deep: '#1c5557', hole: '#123f45' },
  green: { hi: '#a8cfae', face: '#6ea682', mid: '#548c6b', lo: '#36694f', deep: '#1f4a3a', hole: '#173a33' },
  blue:  { hi: '#8cc4dc', face: '#3f8fb4', mid: '#2f7a9f', lo: '#1d5c7d', deep: '#123f59', hole: '#0c2e42' },
  stone: { hi: '#ffffff', face: '#eceeea', mid: '#dfe5e2', lo: '#a9bfc3', deep: '#86a3aa', hole: '#6f8f98' },
};

/* ---------- أدوات النجار ---------- */
function board(c, x, y, w, h, P, seed = 1, along = w > h) { // لوح: وجه، حد مضيء، حد مظلل، عروق وتقشير
  c.fillStyle = P.face; c.fillRect(x, y, w, h);
  const r = rng(Math.floor(seed * 97 + x * 13 + y * 7 + 11) | 1);
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  const n = Math.ceil((along ? h : w) / 3.2);
  for (let i = 0; i < n; i++) {
    c.strokeStyle = r() > .5 ? P.mid : P.hi; c.globalAlpha = .12 + r() * .3; c.lineWidth = .5 + r();
    c.beginPath();
    if (along) { const t = y + r() * h, a = x + r() * w * .6; c.moveTo(a, t); c.lineTo(a + w * (.2 + r() * .6), t + r() - .5); }
    else { const t = x + r() * w, a = y + r() * h * .6; c.moveTo(t, a); c.lineTo(t + r() - .5, a + h * (.2 + r() * .6)); }
    c.stroke();
  }
  c.restore(); c.globalAlpha = 1;
  c.fillStyle = P.hi; c.fillRect(x, y, w, 1.2); c.fillRect(x, y, 1.2, h);
  c.fillStyle = P.lo; c.fillRect(x, y + h - 1.2, w, 1.2); c.fillRect(x + w - 1.2, y, 1.2, h);
}
function quad(c, pts, fill) {
  c.fillStyle = fill; c.beginPath();
  pts.forEach(([x, y, z], i) => c[i ? 'lineTo' : 'moveTo'](x - K * z, y - M * z));
  c.closePath(); c.fill();
}
function block(c, x, y, z0, z1, w, h, P, seed) { // كتلة خشب: جنب أيمن + بطن + وجه
  quad(c, [[x + w, y, z0], [x + w, y, z1], [x + w, y + h, z1], [x + w, y + h, z0]], P.lo);
  quad(c, [[x, y + h, z0], [x + w, y + h, z0], [x + w, y + h, z1], [x, y + h, z1]], P.deep);
  board(c, x - K * z1, y - M * z1, w, h, P, seed);
}
function turned(c, w, h, cell, P, hole) { // خشب مخروط: عيدان بينها كور
  const nx = Math.max(1, Math.round(w / cell)), ny = Math.max(1, Math.round(h / cell)), a = w / nx, b = h / ny, s = Math.min(a, b);
  c.fillStyle = hole; c.fillRect(0, 0, w, h);
  c.lineCap = 'butt';
  for (const [col, wd, off] of [[P.lo, .2, .05], [P.face, .13, 0]]) {
    c.strokeStyle = col; c.lineWidth = s * wd; c.beginPath();
    for (let i = 0; i <= nx; i++) { c.moveTo(i * a + s * off, 0); c.lineTo(i * a + s * off, h); }
    for (let j = 0; j <= ny; j++) { c.moveTo(0, j * b + s * off); c.lineTo(w, j * b + s * off); }
    c.stroke();
  }
  const dot = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, r * a / s, r, 0, 0, 7); c.fill(); };
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) {
    const x = i * a, y = j * b;
    dot(x + s * .04, y + s * .05, s * .29, P.lo); dot(x, y, s * .26, P.face); dot(x - s * .07, y - s * .08, s * .11, P.hi);
    if (i < nx) dot(x + a / 2, y, s * .11, P.mid);
    if (j < ny) dot(x, y + b / 2, s * .11, P.mid);
  }
}
function framed(c, x, y, w, h, draw) { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); draw(w, h); c.restore(); }
function carved(c, x, y, w, h, P, star = true) { // حشوة غاطسة بشطف ونجمة محفورة
  const b = Math.min(w, h) * .09;
  const tri = (pts, f) => { c.fillStyle = f; c.beginPath(); pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...p)); c.fill(); };
  tri([[x, y], [x + w, y], [x + w - b, y + b], [x + b, y + b]], P.deep);
  tri([[x, y], [x + b, y + b], [x + b, y + h - b], [x, y + h]], P.lo);
  tri([[x + w, y], [x + w, y + h], [x + w - b, y + h - b], [x + w - b, y + b]], P.hi);
  tri([[x, y + h], [x + w, y + h], [x + w - b, y + h - b], [x + b, y + h - b]], P.hi);
  board(c, x + b, y + b, w - 2 * b, h - 2 * b, { ...P, face: P.mid }, 5);
  if (!star) return;
  const cx = x + w / 2, cy = y + h / 2, R = Math.min(w, h) * .33;
  const ring = (rad, inner, n, rot, col, dx = 0) => {
    c.fillStyle = col; c.beginPath();
    for (let i = 0; i < n * 2; i++) { const t = rot + i * Math.PI / n, q = i % 2 ? inner : rad; c.lineTo(cx + dx + Math.cos(t) * q, cy + dx + Math.sin(t) * q); }
    c.closePath(); c.fill();
  };
  ring(R, R * .72, 8, 0, P.deep, 1.5); ring(R, R * .72, 8, 0, P.face); ring(R * .62, R * .25, 8, Math.PI / 8, P.lo); ring(R * .3, R * .2, 8, 0, P.hi);
  for (const sx of [-1, 1]) { // ورقتين على الجنب لو الحشوة عريضة
    const d = w / 2 - b - R; if (d < R * .7) continue;
    for (const sy of [-1, 1]) { c.fillStyle = P.lo; c.beginPath(); const x0 = cx + sx * R * 1.1, x1 = cx + sx * (R + d * .82); c.moveTo(x0, cy); c.quadraticCurveTo((x0 + x1) / 2, cy + sy * R * .8, x1, cy); c.quadraticCurveTo((x0 + x1) / 2, cy + sy * R * .12, x0, cy); c.fill(); }
  }
}
function peg(c, x, y, P) { c.fillStyle = P.deep; c.beginPath(); c.arc(x, y, 2, 0, 7); c.fill(); c.fillStyle = P.hi; c.beginPath(); c.arc(x - .6, y - .6, .9, 0, 7); c.fill(); }
function sized(cv, w, h) {
  const d = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(w * d); cv.height = Math.round(h * d);
  cv.style.width = w + 'px'; cv.style.height = h + 'px'; const c = cv.getContext('2d'); c.scale(d, d); return c;
}

/* ---------- الروشان ---------- */
function geometry(el) {
  const W = el.offsetWidth, H = el.offsetHeight, n = +el.dataset.cols, small = W < 420;
  const D = clamp(W * .24, 46, 128), post = clamp(W * .045, 9, 24), z = n === 3 ? [.07, .2, .245, .73, .775, .955] : [.065, .235, .27, .765, .8, .96];
  const col = (W - post * (n + 1)) / n;
  return { W, H, n, D, post, col, small, tr0: H * z[0], tr1: H * z[1], op0: H * z[2], op1: H * z[3], ap0: H * z[4], ap1: H * z[5], cell: small ? 9.5 : 15 };
}
function drawBay(cv, g, P) {
  const { W, H, n, D, post, col } = g, padT = 80, padL = 70, br = H * .085 + 14;
  const c = sized(cv, W + padL * 2, H + padT + br + 20);
  cv.style.left = -padL + 'px'; cv.style.top = -padT + 'px';
  c.translate(padL, padT);
  // الكوابيل: ثلاث درجات، كل وحدة أطلع من اللي تحتها
  const nb = n + 1, bw = post * 1.5;
  for (let i = 0; i < nb; i++) {
    const x = mix(post * .2, W - bw - post * .2, i / (nb - 1));
    [[.34, .3], [.66, .32], [.94, .38]].forEach(([d], s) => block(c, x, H + br * (.68 - s * .34), 0, D * d, bw, br * .34, P, i + s));
  }
  // البطن والجنب الأيمن
  quad(c, [[0, H, 0], [W, H, 0], [W, H, D], [0, H, D]], P.deep);
  quad(c, [[W, g.tr0 - 16, 0], [W, g.tr0 - 16, D], [W, H, D], [W, H, 0]], P.lo);
  const shade = { ...P, hi: P.face, face: P.mid, mid: P.lo, lo: P.deep };
  const side = (y0, y1) => { c.save(); c.transform(-K, -M, 0, 1, W, 0); framed(c, post * .7, y0, D - post * 1.4, y1 - y0, (w, h) => turned(c, w, h, g.cell, shade, P.hole)); c.restore(); };
  side(g.tr0 + 4, g.tr1); side(g.op0, g.op1);
  // الوجه
  c.save(); c.translate(-K * D, -M * D);
  const F = P;
  board(c, 0, g.tr0 - 2, W, g.op0 - g.tr0 + 2, F, 2, true);
  board(c, 0, g.op1, W, H - g.op1, F, 3, true);
  for (let i = 0; i <= n; i++) board(c, i * (col + post), g.tr0, post, H - g.tr0, F, i + 4, false);
  for (let i = 0; i < n; i++) {
    const x = post + i * (col + post);
    framed(c, x, g.tr0 + post * .6, col, g.tr1 - g.tr0 - post * .6, (w, h) => turned(c, w, h, g.cell, P, P.hole));
    if (n === 3) carved(c, x, g.ap0, col, g.ap1 - g.ap0, { ...P, face: P.lo, mid: P.lo, hi: P.mid, lo: P.deep }, false);
    else carved(c, x, g.ap0, col, g.ap1 - g.ap0, P);
    for (const y of [g.tr0 + post * .3, g.tr1 + (g.op0 - g.tr1) / 2, g.op1 + (g.ap0 - g.op1) / 2, H - (H - g.ap1) / 2]) { peg(c, x - post / 2, y, P); if (i === n - 1) peg(c, x + col + post / 2, y, P); }
  }
  for (let i = 0; i < n; i++) c.clearRect(post + i * (col + post), g.op0, col, g.op1 - g.op0);
  c.restore();
  // الكورنيش المدرج، ثم العتبة تحت الشباك، ثم قاعدة
  const lip = (y, h, out, s) => block(c, -out, y, D * .8, D + out * 1.6, W + out * 2, h, P, s);
  const u = clamp(H * .014, 6, 13);
  lip(g.op1 + 1, u, u * .7, 7); lip(H - u * 1.3, u * 1.3, u * .5, 8);
  lip(g.tr0 - u * 1.2, u * 1.2, u * .4, 9); lip(g.tr0 - u * 2.6, u * 1.4, u * 1.1, 10); lip(g.tr0 - u * 4.2, u * 1.6, u * 2, 11);
  // التاج المفرّغ
  const top = g.tr0 - u * 4.2 - M * (D + u * 3.2), x0 = -u * 2 - K * (D + u * 3.2), tw = W + u * 4, m = Math.round(tw / (g.small ? 25 : 42)), a = tw / m, t = a * .92;
  for (const [dx, f] of [[2.5, P.lo], [0, P.face]]) {
    c.fillStyle = f; c.beginPath();
    for (let i = 0; i < m; i++) {
      const x = x0 + i * a + dx, y = top + 1;
      c.moveTo(x, y); c.lineTo(x, y - t * .22);
      c.bezierCurveTo(x + a * .3, y - t * .26, x + a * .02, y - t * .62, x + a * .3, y - t * .66);
      c.quadraticCurveTo(x + a * .46, y - t * .72, x + a * .5, y - t); c.quadraticCurveTo(x + a * .54, y - t * .72, x + a * .7, y - t * .66);
      c.bezierCurveTo(x + a * .98, y - t * .62, x + a * .7, y - t * .26, x + a, y - t * .22); c.lineTo(x + a, y); c.closePath();
      c.moveTo(x + a * .62, y - t * .42); c.arc(x + a * .5, y - t * .42, a * .12, 0, 7, true);
      c.moveTo(x + a * .055, y - t * .11); c.arc(x, y - t * .11, a * .055, 0, 7, true);
    }
    c.fill('evenodd');
  }
}
const LEAF = { stile: .13, mid: .66, rail: .035 }; // نسب الضلفة، ونفسها في الظل
function drawLeaf(cv, w, h, P, hingeRight, cell) {
  const c = sized(cv, w, h), s = w * LEAF.stile, r = h * LEAF.rail, my = h * LEAF.mid;
  c.fillStyle = P.deep; c.fillRect(0, 0, w, h);
  const slat = clamp(h * .026, 8, 14), y1 = my - r / 2;
  const N = Math.round((y1 - r) / slat), sh = (y1 - r) / N;
  for (let i = 0; i < N; i++) { // ريش مايلة
    const y = r + i * sh; c.fillStyle = i % 5 === 3 ? P.mid : P.face; c.fillRect(s, y, w - 2 * s, sh * .74);
    c.fillStyle = P.hi; c.fillRect(s, y, w - 2 * s, sh * .16); c.fillStyle = P.lo; c.fillRect(s, y + sh * .58, w - 2 * s, sh * .18);
  }
  framed(c, s, my + r / 2, w - 2 * s, h - r * 1.5 - my, (a, b) => turned(c, a, b, cell, P, P.hole));
  board(c, s, 0, w - 2 * s, r, P, 1); board(c, s, my - r / 2, w - 2 * s, r, P, 2); board(c, s, h - r, w - 2 * s, r, P, 3);
  board(c, 0, 0, s, h, P, 4, false); board(c, w - s, 0, s, h, P, 5, false);
  for (const y of [r / 2, my, h - r / 2]) { peg(c, s / 2, y, P); peg(c, w - s / 2, y, P); }
  for (const y of [h * .12, h * .52, h * .88]) { c.fillStyle = '#23383b'; c.fillRect(hingeRight ? w - 5 : 0, y, 5, h * .03); } // مفصلات
  c.strokeStyle = '#23383b'; c.lineWidth = 2; c.beginPath(); c.arc(hingeRight ? s / 2 : w - s / 2, h * .6, 4.5, 0, 7); c.stroke();
  return N;
}

/* ---------- اللي ورا الشبابيك ---------- */
const jar = (x, y, w, h, f) => `<path d="M${x} ${y - h}h${w}v${h}h${-w}z" fill="${f}"/><path d="M${x - 1} ${y - h - 5}h${w + 2}v6h${-w - 2}z" fill="#0f4157"/><path d="M${x + 3} ${y - h + 5}h3v${h - 10}h-3z" fill="#fff" opacity=".45"/>`;
const lamp = `<path d="M100 0v70" stroke="#0f4157" stroke-width="2"/><path d="M78 96q2-26 22-26t22 26z" fill="#f4f2ec"/><path d="M78 96h44l-3 6h-38z" fill="#c9d6d4"/><ellipse cx="100" cy="103" rx="11" ry="5" fill="#ffe9a8"/>`;
const SCENE = {
  drip: `<path fill="#f08c73" d="M0 0h200v400H0z"/><path fill="#f7a78f" d="M0 0h200v400L60 400 0 180z" opacity=".55"/>${lamp}
   <path fill="#f4f2ec" d="M0 196h200v8H0z"/><path fill="#c25b45" d="M0 204h200v5H0z"/>${jar(16, 196, 24, 38, '#5d3324')}${jar(46, 196, 24, 30, '#a4643d')}${jar(150, 196, 26, 42, '#2f8580')}
   <path d="M88 196v-12h22v12zM88 183v-12h22v12z" fill="#fff"/><path d="M110 175q8 0 0 8M110 188q8 0 0 7" stroke="#fff" stroke-width="3" fill="none"/>
   <path fill="#1f7190" d="M0 336h200v64H0z"/><path fill="#8cc4dc" d="M0 330h200v9H0z"/>
   <path d="M66 330v-86h70" stroke="#0f4157" stroke-width="5" fill="none"/><path d="M56 326h92v5H56z" fill="#0f4157"/>
   <path d="M82 226h54l-17 32h-20z" fill="#fff"/><path d="M89 230h40l-3 7H92z" fill="#4a2618"/><path d="M95 258h28v4H95z" fill="#c9d6d4"/><path d="M109 262v24" stroke="#4a2618" stroke-width="2"/>
   <path d="M98 276h22l10 38q2 12-10 12H98q-12 0-10-12z" fill="#dff1f0" opacity=".9"/><path d="M92 302h34l3 13q1 9-9 9H98q-10 0-9-9z" fill="#5a2c1b"/>
   <path d="M160 330v-26h22v26z" fill="#fff"/><path d="M182 308q10 0 8 9t-8 8" fill="none" stroke="#fff" stroke-width="4"/>`,
  cat: `<path fill="#cfe5e2" d="M0 0h200v400H0z"/><path fill="#b4d6d2" d="M30 250V120q0-60 70-86 70 26 70 86v130z"/><path fill="#e8f3f1" d="M42 250V126q0-50 58-74 58 24 58 74v124z"/>
   <path d="M100 52v198M42 150h116" stroke="#b4d6d2" stroke-width="6"/>
   <path fill="#e4583f" d="M0 338h200v62H0z"/><path fill="#ff9c84" d="M0 330h200v10H0z"/>
   <g transform="translate(132 0)"><path d="M20 330l-5-40h40l-5 40z" fill="#0f5c86"/><path d="M12 284h46v9H12z" fill="#1f7ba9"/>
   <g fill="#3b8a5a"><ellipse cx="22" cy="266" rx="9" ry="17" transform="rotate(-28 22 266)"/><ellipse cx="48" cy="264" rx="9" ry="18" transform="rotate(26 48 264)"/><ellipse cx="35" cy="252" rx="9" ry="20"/></g><g fill="#63b07b"><ellipse cx="28" cy="272" rx="6" ry="13" transform="rotate(-14 28 272)"/><ellipse cx="42" cy="274" rx="6" ry="12" transform="rotate(16 42 274)"/></g></g><g transform="translate(-46 0)">
   <path d="M160 322q30 6 26 38-4 24-18 22" fill="none" stroke="#e79a52" stroke-width="13" stroke-linecap="round"/><path d="M181 372q-5 11-13 10" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round"/>
   <path d="M88 332q-8-62 20-84h28q34 26 32 84z" fill="#efa65f"/><path d="M106 332q-8-44 12-66 20 20 14 66z" fill="#fff"/>
   <path d="M150 276q10 4 13 14M153 292q9 2 13 11M154 308q8 2 13 9" stroke="#cf7a35" stroke-width="5" fill="none" stroke-linecap="round"/>
   <path d="M88 222l-3-33 22 15h20l22-15-3 33q3 32-29 34-32-2-29-34z" fill="#efa65f"/><path d="M91 198l11 8-11 8zM143 198l-11 8 11 8z" fill="#f7c3a8"/><path d="M112 206v12M118 204v14M124 206v12" stroke="#cf7a35" stroke-width="3.5" stroke-linecap="round"/>
   <path d="M103 244q3-14 14-14t15 14q-5 12-15 12t-14-12z" fill="#fff"/><path d="M99 228q5 5 10 0M126 228q5 5 10 0" stroke="#3a2418" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M114 236h7l-3.500 4z" fill="#d4604c"/><path d="M118 240q-1 6-7 5M118 240q1 6 7 5" stroke="#3a2418" stroke-width="2" fill="none" stroke-linecap="round"/>
   <ellipse cx="108" cy="331" rx="13" ry="7" fill="#fff"/><ellipse cx="133" cy="331" rx="13" ry="7" fill="#fff"/></g>`,
  hot: `<path fill="#f08c73" d="M0 0h200v400H0z"/><circle cx="100" cy="190" r="92" fill="#ffb39e"/><path fill="#a63a28" d="M0 330h200v70H0z"/>
   <path d="M80 210q-14-20 0-38t0-38M104 206q-14-20 0-38t0-38M128 210q-14-20 0-38t0-38" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"/>
   <path d="M44 236h114q2 74-40 84H84q-42-10-40-84z" fill="#fff"/><path d="M158 248q34-4 28 24t-40 26" fill="none" stroke="#fff" stroke-width="11"/><ellipse cx="101" cy="237" rx="57" ry="11" fill="#d9e6e4"/><ellipse cx="101" cy="239" rx="49" ry="8" fill="#5a2c1b"/>
   <path d="M46 262h110M50 280h102" stroke="#0f5c86" stroke-width="5"/><path d="M52 271l8-6 8 6 8-6 8 6 8-6 8 6 8-6 8 6 8-6 8 6 8-6 8 6" stroke="#e4583f" stroke-width="3" fill="none"/><ellipse cx="101" cy="327" rx="78" ry="10" fill="#e8efed"/>`,
  cold: `<path fill="#8cc9d6" d="M0 0h200v400H0z"/><path d="M0 120h200M0 190h200M0 260h200M40 0v330M100 0v330M160 0v330" stroke="#a9dae3" stroke-width="5"/><path fill="#0f5c86" d="M0 330h200v70H0z"/>
   <path d="M106 140l38-96" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M54 130h92l-10 200H64z" fill="#eaf7f8"/><path d="M58 172h84l-8 152H66z" fill="#c9273b"/><path d="M58 172h84l-1 16H59z" fill="#e8596a"/>
   <g fill="#fff" opacity=".72"><path d="M68 182l26-6 5 25-25 6zM104 196l25 5-5 26-26-5zM74 224l25 3-3 25-25-3z"/></g><path d="M114 154q30-8 30 20-26 8-30-20z" fill="#f5923e"/><path d="M119 157q18-3 20 13" stroke="#fff" stroke-width="3" fill="none"/><path d="M70 150l6 160" stroke="#fff" stroke-width="5" opacity=".7"/>`,
  sweet: `<path fill="#f6d9cf" d="M0 0h200v400H0z"/><path d="M0 40q25 26 50 0t50 0 50 0 50 0V0H0z" fill="#2f8580"/><path d="M0 40q25 26 50 0t50 0 50 0 50 0" stroke="#fff" stroke-width="5" fill="none"/><path fill="#2f8580" d="M0 330h200v70H0z"/>
   <path d="M88 306h24l8 24H80z" fill="#d6e4e2"/><path d="M16 286h168q-14 22-60 22H76q-46 0-60-22z" fill="#fff"/><path d="M16 286h168" stroke="#0f5c86" stroke-width="5"/>
   <g fill="#eab765"><path d="M30 284q0-30 27-30t27 30zM86 284q0-30 27-30t27 30zM58 254q0-30 27-30t27 30z"/></g><path d="M40 274q17-14 34 0M96 274q17-14 34 0M68 244q17-14 34 0M46 282l5-24M63 282l-5-26M102 282l5-24M119 282l-5-26M75 252l4-24M92 252l-4-24" stroke="#b97d33" stroke-width="3" fill="none"/>
   <path d="M140 284v-30h32v30z" fill="#fff6e2"/><path d="M140 254l8-8h32l-8 8z" fill="#fffdf6"/><path d="M172 284v-30l8-8v30z" fill="#ead9b4"/><path d="M150 262h12M150 270h12" stroke="#69a96f" stroke-width="3"/>`,
};

/* ---------- تركيب ---------- */
let bays = [];
$$('.bay').forEach(el => {
  const art = el.appendChild(document.createElement('canvas'));
  const pairs = [...el.querySelectorAll('.pair')].map(p => {
    const room = document.createElement('div'); room.className = 'room';
    room.innerHTML = `<svg viewBox="0 0 200 400" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${SCENE[p.dataset.scene]}</svg>`;
    p.prepend(room);
    const leaves = [0, 1].map(() => { const l = document.createElement('canvas'); l.className = 'leaf'; p.insertBefore(l, p.lastElementChild); return l; });
    return { el: p, leaves, btn: p.querySelector('button'), th: 0, to: 0, v: 0, cat: p.dataset.cat, room };
  });
  el.insertBefore(art, el.firstChild);
  bays.push({ el, art, pairs, P: PAINT[el.dataset.paint] });
});
const pairs = bays.flatMap(b => b.pairs);

const pageXY = el => { const r = el.getBoundingClientRect(); return [r.left + scrollX, r.top + scrollY]; };
function build() {
  for (const b of bays) {
    const g = b.g = geometry(b.el); [b.x, b.y] = pageXY(b.el);
    drawBay(b.art, g, b.P);
    const ox = -K * g.D, oy = -M * g.D, h = g.op1 - g.op0, w = g.col / 2;
    b.el.style.setProperty('--apron', -(g.ap1 - g.op1) + 'px');
    b.pairs.forEach((p, k) => {
      const i = g.n - 1 - k; // ترتيب الصفحة من اليمين، والرسم من اليسار
      Object.assign(p.el.style, { left: ox + g.post + i * (g.col + g.post) + 'px', top: oy + g.op0 + 'px', width: g.col + 'px', height: h + 'px' });
      p.leaves.forEach((l, s) => { b.slats = drawLeaf(l, w, h, b.P, !!s, g.cell); l.style.left = s ? w + 'px' : 0; l.style.transformOrigin = s ? '100% 0' : '0 0'; });
    });
  }
  drawDoor(); drawGrounds(); drawLoupe(); measure(); dirty = true;
}
function pose() {
  for (const p of pairs) {
    const cs = Math.cos(p.th), sn = Math.sin(p.th), light = 1 - .22 * sn;
    p.leaves[0].style.transform = `matrix(${cs - K * sn},${-M * sn},0,1,0,0)`;
    p.leaves[1].style.transform = `matrix(${cs + K * sn},${M * sn},0,1,0,0)`;
    p.leaves[0].style.filter = `brightness(${light + .1 * sn})`; p.leaves[1].style.filter = `brightness(${light - .12 * sn})`;
  }
}

/* ---------- الجدار: لكل نقطة نرجع شعاع للشمس ونشوف إيش يقطعه ---------- */
const NB = 2, NL = 10, cv = $('#wall'), gl = cv.getContext('webgl', { antialias: false, alpha: false });
const FS = `precision highp float;
uniform vec2 org; uniform float dpr,hgt,sun,edge,dusk,vw; uniform vec2 ray; // ray = ميل الشعاع لكل وحدة بعد عن الجدار
uniform vec4 box[${NB}],zone[${NB}],grid[${NB}]; uniform vec4 leaf[${NL}],swing[${NL}]; uniform vec3 beam,lampA; uniform vec4 patch[4]; // patch = وين طاح الجير وبان الحجر
float hash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float inside(float v,float a,float b,float s){return smoothstep(a-s,a+s,v)*(1.-smoothstep(b-s,b+s,v));}
float turned(vec2 p,float c,float s){ // نفاذ الضو من الخشب المخروط
  vec2 q=abs(fract(p/c+.5)-.5)*c; float d=min(length(q)-.27*c,min(q.x,q.y)-.075*c);
  return mix(smoothstep(-s,s,d),.55,smoothstep(.25,.7,s/c)); }
void main(){
  vec2 P=org+vec2(gl_FragCoord.x,hgt-gl_FragCoord.y)/dpr; float T=1.;
  for(int i=0;i<${NB};i++){
    vec4 b=box[i]; float D=grid[i].x,c=grid[i].y,post=grid[i].z,col=grid[i].w; vec4 z=zone[i];
    if(P.y<b.y-60.||P.y>b.w+D*3.||P.x<b.x-30.) continue;
    float s=.6+D*.016;
    for(int k=0;k<2;k++){ // الجنبين
      float X=k==0?b.z:b.x, zz=(X-P.x)/ray.x; if(zz<=0.) continue; float y=P.y+ray.y*zz, on=inside(y,b.y,b.w,s)*(1.-smoothstep(D-s,D+s,zz)); if(on<=0.) continue;
      float pane=max(inside(y,z.x,z.y,s),inside(y,z.z,z.w,s))*inside(zz,post*.7,D-post*.7,s);
      T*=mix(1.,pane*turned(vec2(zz-post*.7,y-z.z),c,.5+zz*.016),on); }
    vec2 F=P+ray*D; float on=inside(F.x,b.x,b.z,s)*inside(F.y,b.y,b.w,s); // الوجه
    if(on>0.){ float u=mod(F.x-b.x,post+col), open=inside(u,post,post+col,s);
      T*=mix(1.,open*max(inside(F.y,z.z,z.w,s),inside(F.y,z.x,z.y,s)*turned(vec2(u-post,F.y-z.x),c,s)),on); }
    for(int k=0;k<2;k++){ float Y=k==0?b.y:b.w, zz=(Y-P.y)/ray.y; float x=P.x+ray.x*zz; // السقف والبطن
      if(zz>0.) T*=1.-inside(x,b.x,b.z,s)*(1.-smoothstep(D-s,D+s,zz)); }
    vec2 C=P+ray*(D*1.12); T*=1.-inside(C.x,b.x-D*.1,b.z+D*.1,s)*inside(C.y,b.y-D*.12,b.y+D*.18,s); // الكورنيش
  }
  for(int i=0;i<${NL};i++){
    vec4 l=leaf[i],w=swing[i]; if(l.w<=0.) continue; // x المفصلة, y0, y1, العرض | اتجاه x, اتجاه z, D, عدد الريش
    float u=(P.x+ray.x*w.z-l.x)/(w.x-ray.x*w.y); if(u<-3.||u>l.w+3.) continue;
    float zz=w.z+w.y*u,y=P.y+ray.y*zz,s=.5+zz*.014; if(y<l.y-s||y>l.z+s) continue;
    float h=l.z-l.y,v=(y-l.y)/h,sv=s/h,st=${LEAF.stile}*l.w,q=inside(u,st,l.w-st,s);
    float e0=${LEAF.rail},e1=${LEAF.mid}-.5*e0; float f=abs(fract((v-e0)/(e1-e0)*w.w)-.5)*2.,fs=sv/(e1-e0)*w.w*2.;
    float ribs=mix(smoothstep(.45-fs,.45+fs,f),.5,smoothstep(.6,1.4,fs))*inside(v,e0,e1,sv);
    float pane=turned(vec2(u-st,y-l.y-(e1+e0)*h),l.w*.18,s)*inside(v,e1+e0,1.-e0,sv);
    float hole=q*max(ribs,pane)*smoothstep(.1,.9,abs(w.y)+step(w.x*l.w*0.+0.,-1.));
    T*=1.-(1.-hole)*inside(u,0.,l.w,s)*inside(y,l.y,l.z,s);
  }
  // خط سطوح البيوت اللي قدامنا يطلع مع نزول الشمس
  float hx=P.x+ray.x*150.; float cell=hx/270.; float a=hash(vec2(floor(cell),3.)),b2=hash(vec2(floor(cell)+1.,3.));
  float sky=edge-mix(a,b2,smoothstep(.985,1.,fract(cell)))*170.-46.*step(.6,hash(vec2(floor(hx/96.),8.)));
  T*=1.-smoothstep(-6.,6.,P.y-sky);
  // جير على حجر مرجاني
  float n=noise(P/170.)*.6+noise(P/61.)*.3+noise(P/19.)*.1;
  float rough=noise(P/2.7+7.)-noise(P/2.7+7.+vec2(.5,.4)), soft=noise(P/33.)-noise(P/33.+vec2(.13,.1));
  float alb=1.+.05*rough+.09*soft*(.3+T)-.05*(n-.5);
  float m=-9.; for(int i=0;i<4;i++){vec2 e=(P-patch[i].xy)/patch[i].zw; m=max(m,1.-length(e));}
  float bare=smoothstep(.0,.035,m+.55*(noise(P/57.)-.5)+.22*(noise(P/17.)-.5)+.06*(noise(P/4.)-.5));
  if(bare>0.){ vec2 g=(P+7.*vec2(noise(P/40.),noise(P/40.+9.)))/vec2(118.,56.); float row=floor(g.y); g.x+=.5*mod(row,2.)+.2*hash(vec2(row,1.)); vec2 id=vec2(floor(g.x),row),f=fract(g);
    float jx=min(f.x,1.-f.x)*118.,jy=min(f.y,1.-f.y)*56.,j=smoothstep(0.,5.,min(jx,jy)+4.*(noise(P/9.)-.5));
    float pore=smoothstep(.62,.9,noise(P/vec2(3.4,2.6)));
    alb*=mix(1.,(.9+.09*hash(id))*mix(.86,1.,j)*(1.-.13*pore),bare); alb+=.05*bare*(1.-smoothstep(0.,3.,abs(bare-.5)*8.)); }
  vec3 lit=mix(vec3(.972,.966,.94),vec3(1.,.862,.79),sun), shade=mix(vec3(.735,.85,.868),vec3(.69,.80,.852),sun);
  float wood=0.; for(int i=0;i<3;i++){float by=i==0?beam.x:i==1?beam.y:beam.z; float d=P.y-by; wood=max(wood,step(0.,d)*step(d,15.)); if(d>15.&&d<15.-ray.y*5.) T*=.25;}
  if(wood>0.){ float gr=noise(vec2(P.x/90.,P.y/1.6)); alb=1.; lit*=mix(vec3(.50,.66,.66),vec3(.62,.76,.74),gr); shade*=mix(vec3(.50,.66,.68),vec3(.6,.74,.75),gr); }
  vec3 col=mix(shade,lit,T)*alb;
  vec2 q=(P-lampA.xy)/lampA.z; col+=vec3(.31,.09,-.07)*dusk*exp(-dot(q,q)*2.2)*alb; // فانوس الباب
  gl_FragColor=vec4(col+(hash(gl_FragCoord.xy)-.5)/200.,1.);
}`;
let U = null;
if (gl) {
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
  if (gl.getProgramParameter(pr, gl.LINK_STATUS)) {
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'a'), 2, gl.FLOAT, false, 0, 0);
    U = n => U[n] || (U[n] = gl.getUniformLocation(pr, n));
  }
}
cv.addEventListener('webglcontextlost', () => { cv.hidden = true; }); // يبقى لون الجير الثابت

let dirty = true, vw = 0, vh = 0, docH = 0, cH = 0, margin = 0, dpr = 1, beams = [0, 0, 0], lampPos = [0, 0, 1], patches = [];
function measure() {
  vw = document.documentElement.clientWidth; vh = innerHeight; docH = $('.house').offsetHeight;
  margin = Math.round(vh * .22); cH = Math.min(docH, vh + margin * 2);
  dpr = Math.min(devicePixelRatio || 1, vw < 760 ? 1.6 : 1.25);
  cv.width = Math.round(vw * dpr); cv.height = Math.round(cH * dpr); cv.style.height = cH + 'px';
  beams = ['.menu', '.grind', '.book'].map(s => pageXY($(s))[1]);
  const [m, g, b] = beams, foot = pageXY($('footer'))[1];
  patches = vw > 760
    ? [vw * .53, 40, 190, 120, vw, m * .54, 180, 110, vw * .74, g - 40, 330, 100, vw * .93, foot - 90, 330, 170]
    : [-999, 0, 1, 1, 0, m - 30, 130, 70, vw, g - 10, 120, 60, vw, foot - 150, 110, 190];
  const d = $('.door'), [x, y] = pageXY(d); lampPos = [x + d.offsetWidth * 1.12, y + d.offsetHeight * .36, Math.max(230, d.offsetWidth * .85)];
}
const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
function paint() {
  const y = scrollY, p = clamp(y / Math.max(1, docH - vh)), t = p * p * (3 - 2 * p);
  const mins = Math.round(mix(240, 348, p)); // ٤:٠٠ إلى ٥:٤٨
  $('#hour').textContent = AR(`${Math.floor(mins / 60)}:${String(mins % 60).padStart(2, '0')}`);
  $('#when').textContent = p < .45 ? 'العصر' : p < .93 ? 'قبل المغرب' : 'المغرب';
  const dusk = clamp((p - .62) / .33);
  for (const b of bays) b.art.style.filter = dusk ? `brightness(${1 - .16 * dusk})` : '';
  if (!U) return;
  const top = clamp(y - margin, 0, docH - cH); cv.style.transform = `translateY(${top}px)`;
  const ax = mix(-1.55, -4.2, t), ay = mix(-1.15, -.3, t);
  gl.viewport(0, 0, cv.width, cv.height);
  gl.uniform2f(U('org'), 0, top); gl.uniform1f(U('dpr'), dpr); gl.uniform1f(U('hgt'), cv.height); gl.uniform2f(U('ray'), ax, ay);
  gl.uniform1f(U('sun'), clamp(p * p * 1.4)); gl.uniform1f(U('dusk'), dusk);
  gl.uniform1f(U('edge'), y + vh * mix(1.35, -.25, clamp((p - .4) / .55)));
  gl.uniform3fv(U('beam'), beams); gl.uniform4fv(U('patch'), patches); gl.uniform3fv(U('lampA'), lampPos);
  const box = [], zone = [], grid = [], leaf = [], swing = [];
  for (const b of bays) {
    const g = b.g;
    box.push(b.x, b.y + g.tr0 * .4, b.x + g.W, b.y + g.H); zone.push(b.y + g.tr0 + g.post * .6, b.y + g.tr1, b.y + g.op0, b.y + g.op1); grid.push(g.D, g.cell * 1.25, g.post, g.col);
    b.pairs.forEach((q, k) => { const i = g.n - 1 - k; for (const s of [0, 1]) {
      leaf.push(b.x + g.post + i * (g.col + g.post) + s * g.col, b.y + g.op0, b.y + g.op1, g.col / 2);
      swing.push((s ? -1 : 1) * Math.cos(q.th), Math.sin(q.th), g.D, b.slats / 2);
    } });
  }
  gl.uniform4fv(U('box'), box); gl.uniform4fv(U('zone'), zone); gl.uniform4fv(U('grid'), grid); gl.uniform4fv(U('leaf'), leaf); gl.uniform4fv(U('swing'), swing);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

/* ---------- حركة الضلف ---------- */
const OPEN = 2.25; let last = 0, queued = false;
function frame(now) {
  queued = false; const dt = Math.min(.033, (now - last) / 1000 || .016); last = now; let busy = false;
  for (const p of pairs) if (!p.held && (Math.abs(p.to - p.th) > .001 || Math.abs(p.v) > .001)) {
    if (still.matches) { p.th = p.to; p.v = 0; }
    else {
      p.v += ((p.to - p.th) * 42 - p.v * 8.5) * dt; p.th += p.v * dt;
      if (p.th < 0) { p.th = 0; p.v *= -.25; } // تخبط في الحلق
      if (Math.abs(p.to - p.th) < .002 && Math.abs(p.v) < .01) { p.th = p.to; p.v = 0; } else busy = true;
    }
    dirty = true;
  }
  if (dirty) { dirty = false; pose(); paint(); }
  if (busy) wake();
}
function wake() { if (!queued) { queued = true; requestAnimationFrame(frame); } }
const swingTo = (p, a) => { p.to = a; if (p.btn.hasAttribute('aria-expanded')) p.btn.setAttribute('aria-expanded', a > .3); wake(); };

bays[0].pairs.forEach(p => {
  let x0 = 0, a0 = 0, side = 1, moved = false;
  const b = p.btn, done = () => { if (!p.held) return; p.held = false; p.v = 0; swingTo(p, p.th > .55 ? Math.max(p.th, 1.2) : 0); };
  b.addEventListener('pointerdown', e => { const r = b.getBoundingClientRect(); x0 = e.clientX; a0 = p.th; moved = false; side = e.clientX < r.left + r.width / 2 ? -1 : 1; if (a0 > 1) side = 0; p.down = true; b.setPointerCapture(e.pointerId); });
  b.addEventListener('pointermove', e => {
    if (!p.down) return; const d = e.clientX - x0; if (Math.abs(d) > 6) { if (!moved && !side) side = d < 0 ? 1 : -1; moved = p.held = true; }
    if (moved) { p.th = clamp(a0 + d * side / b.offsetWidth * 3, 0, OPEN); dirty = true; wake(); $('#hint').classList.add('gone'); }
  });
  b.addEventListener('pointerup', () => { p.down = false; done(); });
  b.addEventListener('pointercancel', () => { p.down = false; moved = false; done(); });
  b.addEventListener('click', () => { if (moved) { moved = false; return; } $('#hint').classList.add('gone'); swingTo(p, p.to > .3 ? 0 : OPEN); });
  b.addEventListener('keydown', e => { const d = { ArrowUp: .3, ArrowDown: -.3 }[e.key]; if (d) { e.preventDefault(); swingTo(p, clamp(p.to + d, 0, OPEN)); } });
});

/* ---------- المنيو ---------- */
let pick = null;
function filter(cat) {
  pick = cat; let n = 0;
  bays[1].pairs.forEach(p => { const on = p.cat === cat; p.btn.setAttribute('aria-pressed', on); swingTo(p, !cat || on ? 2.05 : 0); });
  $$('[data-group]').forEach(d => { d.hidden = !!cat && d.dataset.group !== cat; if (!d.hidden) n += d.querySelectorAll('dt').length; });
  $('#count').textContent = `${AR(n)} ${n > 10 ? 'صنف' : 'أصناف'}`; $('#all').hidden = !cat;
}
bays[1].pairs.forEach(p => p.btn.addEventListener('click', () => filter(pick === p.cat ? null : p.cat)));
$('#all').addEventListener('click', () => { filter(null); bays[1].pairs[0].btn.focus({ preventScroll: true }); });

/* ---------- الطحنة ---------- */
const SIZES = [15, 5, 2.9, 1.7, .8], TXT = [
  'حبوب كاملة. اطحنها قبل ما تصب بدقيقة، تفرق كثير.',
  'خشنة زي الملح البحري. ٣٠ غرام على ٤٥٠ مل، واتركها ٤ دقايق.',
  'وسط زي الرمل. ١٥ غرام على ٢٥٠ مل، وصبها على ٣ دفعات.',
  'أنعم من الفلتر شوي. عبّي السلة بدون ما تكبسها.',
  'ناعمة زي البودرة. ملعقة لكل فنجال، ونار هادية.'];
const BROWN = ['#4a2616', '#5f321d', '#744026', '#3a1c10', '#8a5333'];
function bit(c, x, y, s, r) {
  c.fillStyle = BROWN[r() * 5 | 0]; const a = r() * 6.3;
  if (s < 1.6) { c.fillRect(x, y, s * 1.5, s * 1.4); return; }
  c.save(); c.translate(x, y); c.rotate(a); c.beginPath();
  if (s > 9) {
    c.fillStyle = '#2a130a66'; c.beginPath(); c.ellipse(2, 3, s, s * .68, 0, 0, 7); c.fill();
    c.fillStyle = BROWN[r() * 3 | 0]; c.beginPath(); c.ellipse(0, 0, s, s * .68, 0, 0, 7); c.fill();
    c.strokeStyle = '#2a130a'; c.lineWidth = s * .13; c.beginPath(); c.moveTo(-s * .9, 0); c.bezierCurveTo(-s * .3, -s * .3, s * .3, s * .3, s * .9, 0); c.stroke();
    c.strokeStyle = '#b98058'; c.lineWidth = s * .07; c.beginPath(); c.ellipse(0, 0, s * .78, s * .48, 0, 3.6, 5.2); c.stroke();
  } else { for (let i = 0; i < 6; i++) { const q = s * (.65 + r() * .55); c.lineTo(Math.cos(i * 1.05) * q, Math.sin(i * 1.05) * q); } c.fill(); }
  c.restore();
}
function sizeAt(t) { const f = clamp(t * 5 - .5, 0, 3.999), i = f | 0; return Math.exp(mix(Math.log(SIZES[i]), Math.log(SIZES[i + 1]), f - i)); }
function drawGrounds() {
  const el = $('.tray'), w = el.clientWidth, h = el.clientHeight, c = sized($('#grounds'), w, h), r = rng(77), sm = vw < 760 || w < 760 ? .62 : 1;
  for (let x = w + 10; x > -10;) { // من اليمين حبوب إلى اليسار بودرة
    const s = sizeAt(1 - x / w) * sm, n = Math.min(70, Math.ceil(h * .5 / s)), half = h * (.3 + .05 * Math.sin(x / 47) + .04 * Math.sin(x / 19));
    for (let i = 0; i < n; i++) { const g = (r() + r() + r()) / 1.5 - 1; bit(c, x + (r() - .5) * s * 5, h * .53 + g * half * 1.25, s * (.75 + r() * .5), r); }
    x -= Math.max(1.5, s * 1.35);
  }
}
let grind = 2;
function drawLoupe() {
  const cvs = $('#loupe'), w = innerWidth <= 760 ? 176 : 272, d = Math.min(devicePixelRatio || 1, 2); cvs.width = cvs.height = w * d; const c = cvs.getContext('2d'); c.scale(d, d);
  const s = SIZES[grind] * (grind ? 2 : 1.75) * (w / 272), r = rng(31 + grind), n = Math.min(3200, Math.round(w * w / (s * s) * .8));
  for (let i = 0; i < n; i++) bit(c, r() * w, r() * w, s * (.7 + r() * .6), r);
  cvs.style.right = 10 + grind * 20 + '%'; $('#recipe').textContent = TXT[grind];
}
$$('input[name=g]').forEach(i => i.addEventListener('change', () => { grind = +i.value; drawLoupe(); }));

/* ---------- باب الدهليز ---------- */
function drawDoor() {
  const el = $('.door'), W = el.offsetWidth, H = el.offsetHeight, c = sized($('#door'), W + 120, H + 20), cvs = $('#door'), S = PAINT.stone, P = PAINT.blue;
  cvs.style.left = '-60px'; cvs.style.top = '-20px'; c.translate(60, 20);
  const j = W * .13, x0 = j, x1 = W - j, spring = H * .33, u = W / 14, step = H * .035;
  const arch = (a, b, s, t) => { c.moveTo(a, H); c.lineTo(a, s); c.quadraticCurveTo(a, mix(s, t, .72), (a + b) / 2, t); c.quadraticCurveTo(b, mix(s, t, .72), b, s); c.lineTo(b, H); };
  // حجر الإطار، قطع متبادلة
  const n = 11; for (let i = 0; i < n; i++) { const y = spring + (H - spring) * i / n, hh = (H - spring) / n, e = i % 2 ? u * .7 : 0; for (const [a, b] of [[-e, x0], [x1, W + e]]) board(c, a, y, b - a, hh - 1.5, { ...S, face: i % 3 ? S.face : S.mid, mid: '#d2dcda' }, i); }
  c.save(); c.beginPath(); c.rect(-40, -20, W + 80, spring + 21); c.clip(); c.fillStyle = S.lo; c.beginPath(); arch(0, W, spring, 0); c.fill(); c.fillStyle = S.face; c.beginPath(); arch(2, W - 3, spring, 3); c.fill();
  c.beginPath(); arch(0, W, spring, 0); c.clip(); c.strokeStyle = S.lo; c.lineWidth = 1.5; for (let i = 1; i < 12; i++) { const a = Math.PI * i / 12; c.beginPath(); c.moveTo(W / 2, spring); c.lineTo(W / 2 - Math.cos(a) * W, spring - Math.sin(a) * W); c.stroke(); }
  c.restore();
  // فتحة الباب
  c.save(); c.beginPath(); arch(x0, x1, spring, j * 1.05); c.clip(); c.fillStyle = P.deep; c.fillRect(0, 0, W, H);
  c.save(); c.beginPath(); c.rect(x0, 0, x1 - x0, spring); c.clip(); c.fillStyle = '#ffcf9a'; c.fillRect(0, 0, W, H); // نور ورا القمرية
  c.translate(W / 2, spring); c.lineWidth = u * .2; c.strokeStyle = P.lo; const R = spring;
  for (let i = 0; i <= 12; i++) { const a = Math.PI * i / 12; c.beginPath(); c.moveTo(0, 0); c.lineTo(-Math.cos(a) * R * 1.4, -Math.sin(a) * R * 1.4); c.stroke(); }
  for (const q of [.24, .5, .76]) for (let i = 0; i < 12; i++) { const a = Math.PI * (i + .5) / 12; c.beginPath(); c.arc(-Math.cos(a) * R * q, -Math.sin(a) * R * q, R * q * .13, 0, 7); c.stroke(); }
  c.fillStyle = P.face; c.beginPath(); c.arc(0, 0, R * .16, Math.PI, 0); c.fill(); c.restore();
  const mid = W / 2, leafW = (mid - x0), y0 = spring + u * .9;
  board(c, x0, spring, x1 - x0, u * .9, P, 3);
  for (const s of [0, 1]) {
    const x = x0 + s * leafW; board(c, x, y0, leafW, H - y0, P, 20 + s, false);
    const m = u * .55, pw = leafW - m * 2, hs = [.26, .12, .3, .2], tot = H - y0 - step - m * 5; let y = y0 + m;
    hs.forEach((q, i) => { const ph = tot * q / .88; carved(c, x + m, y, pw, ph, P, i !== 1); if (i === 1) framed(c, x + m * 1.5, y + m * .5, pw - m, ph - m, (a, b) => turned(c, a, b, u * .42, P, P.hole)); y += ph + m; });
    for (let i = 0; i < 7; i++) peg(c, x + m * .5, y0 + (H - y0) * (i + .5) / 7, P);
  }
  board(c, mid - u * .35, y0, u * .7, H - y0, { ...P, face: P.mid }, 9, false); // الأنف
  for (let y = y0 + u; y < H - u; y += u * 1.1) { c.fillStyle = P.hi; c.beginPath(); c.moveTo(mid, y); c.lineTo(mid + u * .2, y + u * .35); c.lineTo(mid, y + u * .7); c.lineTo(mid - u * .2, y + u * .35); c.fill(); }
  c.strokeStyle = '#d9e6e4'; c.lineWidth = u * .1; for (const s of [-1, 1]) { c.beginPath(); c.arc(mid + s * u * .62, H * .665, u * .24, 0, 7); c.stroke(); }
  c.restore();
  block(c, -u * .9, H - step, 0, u * 1.2, W + u * 1.8, step + u * .15, S, 2); // العتبة
  // فانوس
  const lx = W + 22, ly = H * .36; c.strokeStyle = '#23383b'; c.lineWidth = 3; c.beginPath(); c.moveTo(W + 2, ly - 46); c.quadraticCurveTo(lx, ly - 62, lx, ly - 34); c.stroke();
  c.fillStyle = '#23383b'; c.beginPath(); c.moveTo(lx - 15, ly - 18); c.lineTo(lx, ly - 36); c.lineTo(lx + 15, ly - 18); c.fill(); c.fillStyle = '#ffd98a'; c.fillRect(lx - 11, ly - 18, 22, 32); c.fillStyle = '#e4583f'; c.fillRect(lx - 11, ly - 18, 22, 6); c.fillStyle = '#23383b'; c.fillRect(lx - 14, ly + 14, 28, 5); c.fillRect(lx - 1, ly - 18, 2, 32);
}

$('#form').addEventListener('submit', e => {
  e.preventDefault(); const f = new FormData(e.target), name = f.get('name').trim(), o = $('#done');
  if (!name) { o.textContent = 'اكتب اسمك أول.'; $('#f-name').focus(); return; }
  o.textContent = `تمام يا ${name}: طاولة ل${f.get('n')}، ${f.get('day')} الساعة ${f.get('t')}، ${f.get('w')}. هذي نسخة عرض، ما انرسل شي.`;
});

/* ---------- تشغيل ---------- */
filter(null); build(); bays[1].pairs.forEach(p => { p.th = p.to; }); wake();
let size = innerWidth, tall = innerHeight;
new ResizeObserver(() => { const [, y] = pageXY(bays[1].el); if (innerWidth !== size) { size = innerWidth; build(); } else if (y !== bays[1].y || $('.house').offsetHeight !== docH) { bays.forEach(b => [b.x, b.y] = pageXY(b.el)); measure(); dirty = true; } wake(); }).observe($('.house'));
addEventListener('resize', () => { if (innerWidth !== size) { size = innerWidth; build(); } else if (innerHeight > tall) { measure(); dirty = true; } tall = Math.max(tall, innerHeight); wake(); });
addEventListener('scroll', () => { dirty = true; wake(); }, { passive: true });
setTimeout(() => { const p = bays[0].pairs[0]; if (!p.down && !p.to) swingTo(p, OPEN); }, still.matches ? 0 : 700); // شباك واحد ينفتح لحاله عشان تنفهم الفكرة
