// Plans in metres, x along the facade, y from facade (0) to the courtyard gallery (11). Areas come from this geometry.
// room: [name, [x,y,w,h], ...more rects]; door: [x, y, length, 'h'|'v', kind, hinge 0|1, swing 1|-1]; win: [x, y, length, 'h'|'v']
const DEPTH = 11;
const TYPES = {
  1: { w: 7, name: 'غرفة نوم واحدة', balcony: [0, -1.6, 3.6, 1.6],
    rooms: [['معيشة ومطبخ', [0, 0, 3.6, 11]], ['غرفة نوم', [3.6, 0, 3.4, 4.3]], ['ملابس', [3.6, 4.3, 1.4, 2.2]], ['حمام', [5, 4.3, 2, 2.2]], ['مدخل', [3.6, 6.5, 1.8, 4.5]], ['دورة مياه', [5.4, 6.5, 1.6, 2]], ['غسيل وتخزين', [5.4, 8.5, 1.6, 2.5]]],
    doors: [[4, 11, 1, 'h', 'entry', 0, -1], [3.6, 7, 1.8, 'v', 'open'], [5.4, 7.5, .8, 'v', 'door', 0, 1], [5.4, 9.2, .8, 'v', 'door', 0, 1], [3.6, 5.2, .9, 'v', 'door', 1, 1], [3.8, 4.3, .9, 'h', 'door', 0, -1], [5, 5.5, .8, 'v', 'door', 1, 1], [.5, 0, 2.6, 'h', 'slide']],
    wins: [[4.3, 0, 2, 'h'], [.9, 11, 1.8, 'h']],
    furn: [['sofa', .55, 2.3, -90, 2.1], ['rug', 1.65, 2.3, 0, 1.3, 2.4], ['coffee', 1.65, 2.3, 90, .9], ['tv', 3.35, 2.3, 90, 1.7], ['round', 1.75, 5.3, 0, 1.1, 4], ['counter', .37, 8.9, -90, 3.9], ['island', 2.0, 8.6, 90, 1.7], ['bed', 5.9, 1.9, 90, 1.6], ['ward', 6.0, 3.95, 180, 1.8], ['ward', 4.3, 6.2, 180, 0], ['shower', 6.5, 4.85, 0], ['wc', 6.6, 6.1, 180], ['basin', 5.6, 4.6, 0], ['wc', 6.2, 6.85, 0], ['basin', 6.75, 8.0, 90], ['wash', 6.65, 10.6, 180]] },
  2: { w: 11, name: 'غرفتا نوم', balcony: [3.9, -1.6, 4, 1.6],
    rooms: [['معيشة وطعام', [3.9, 0, 4, 7]], ['مجلس', [0, 7, 4.4, 4]], ['مطبخ', [6.5, 7, 4.5, 2.3], [8, 9.3, 3, 1.7]], ['غرفة نوم رئيسية', [0, 0, 3.9, 4.5]], ['غرفة نوم', [7.9, 0, 3.1, 4.5]], ['مدخل', [4.4, 7, 2.1, 4]], ['حمام رئيسي', [0, 4.5, 2.2, 2.5]], ['ملابس', [2.2, 4.5, 1.7, 2.5]], ['حمام', [9, 4.5, 2, 2.5]], ['ممر', [7.9, 4.5, 1.1, 2.5]], ['دورة مياه', [6.5, 9.3, 1.5, 1.7]]],
    doors: [[4.9, 11, 1, 'h', 'entry', 0, -1], [4.5, 7, 1.9, 'h', 'open'], [4.4, 8.4, 1.2, 'v', 'open'], [6.5, 9.7, .8, 'v', 'door', 0, 1], [6.5, 7.7, .9, 'v', 'door', 0, 1], [3.9, 5.8, .9, 'v', 'door', 1, -1], [2.7, 4.5, .9, 'h', 'door', 1, -1], [2.2, 5.6, .8, 'v', 'door', 1, -1], [7.9, 5.4, 1, 'v', 'open'], [8, 4.5, .9, 'h', 'door', 0, -1], [9, 5.9, .8, 'v', 'door', 1, 1], [4.6, 0, 2.6, 'h', 'slide']],
    wins: [[1, 0, 1.9, 'h'], [8.6, 0, 1.7, 'h'], [1.2, 11, 2, 'h'], [8.8, 11, 1.4, 'h']],
    furn: [['sofa', 4.45, 1.95, -90, 2.3], ['rug', 5.7, 1.95, 0, 1.5, 2.5], ['coffee', 5.7, 1.95, 90, 1], ['tv', 7.65, 1.95, 90, 1.9], ['table', 5.75, 5.2, 90, 1.7], ['bed', 1.1, 2.0, -90, 1.8], ['ward', 1.2, 4.2, 180, 2], ['bed', 9.95, 1.6, 90, 1.4], ['ward', 10.0, 4.2, 180, 1.7], ['shower', .55, 5.05, 0], ['wc', .5, 6.55, -90], ['basin', 1.5, 4.8, 0], ['basin', 1.5, 6.7, 180], ['shower', 10.5, 5.05, 0], ['wc', 10.5, 6.55, 90], ['basin', 9.6, 4.8, 0], ['sofa', .55, 9, -90, 2.6], ['sofa', 2.2, 7.55, 0, 1.7], ['coffee', 2.2, 9.2, 0, .9], ['counter', 9.0, 7.37, 0, 3.7], ['counter', 10.63, 9.4, 90, 2.9], ['wc', 7.55, 10.55, 90], ['basin', 7.3, 9.58, 0]] },
  3: { w: 15, name: 'ثلاث غرف نوم', balcony: [0, -1.8, 8.8, 1.8],
    rooms: [['معيشة وطعام', [4.2, 0, 4.6, 7]], ['مجلس', [0, 7, 5.2, 4]], ['مطبخ', [7.4, 7, 5, 2.3], [9, 9.3, 3.4, 1.7]], ['غرفة نوم رئيسية', [0, 0, 4.2, 4.5]], ['غرفة نوم', [8.8, 0, 3.1, 4.5]], ['غرفة نوم', [11.9, 0, 3.1, 4.5]], ['مدخل', [5.2, 7, 2.2, 4]], ['غرفة عاملة', [12.4, 7, 2.6, 2.6]], ['حمام رئيسي', [0, 4.5, 2.3, 2.5]], ['غسيل وتخزين', [8.8, 5.7, 4.2, 1.3]], ['ممر', [8.8, 4.5, 4.2, 1.2]], ['حمام', [13, 4.5, 2, 2.5]], ['ملابس', [2.3, 4.5, 1.9, 2.5]], ['حمام العاملة', [12.4, 9.6, 2.6, 1.4]], ['دورة مياه', [7.4, 9.3, 1.6, 1.7]]],
    doors: [[5.8, 11, 1, 'h', 'entry', 0, -1], [5.3, 7, 2, 'h', 'open'], [5.2, 8.4, 1.2, 'v', 'open'], [7.4, 9.7, .8, 'v', 'door', 0, 1], [7.4, 7.7, .9, 'v', 'door', 0, 1], [4.2, 5.8, .9, 'v', 'door', 1, -1], [2.9, 4.5, .9, 'h', 'door', 1, -1], [2.3, 5.6, .8, 'v', 'door', 1, -1], [8.8, 4.6, 1, 'v', 'open'], [9, 4.5, .9, 'h', 'door', 0, -1], [12, 4.5, .9, 'h', 'door', 0, -1], [13, 4.7, .8, 'v', 'door', 0, 1], [9, 5.7, .9, 'h', 'door', 0, 1], [12.4, 7.8, .8, 'v', 'door', 0, 1], [12.7, 9.6, .8, 'h', 'door', 0, 1], [5, 0, 3, 'h', 'slide'], [1.2, 0, 1.8, 'h', 'slide']],
    wins: [[9.5, 0, 1.7, 'h'], [12.6, 0, 1.7, 'h'], [1.5, 11, 2.2, 'h'], [9.9, 11, 1.5, 'h'], [13.4, 11, .7, 'h']],
    furn: [['sofa', 4.75, 2, -90, 2.4], ['rug', 6.2, 2, 0, 1.9, 2.6], ['coffee', 6.2, 2, 90, 1.1], ['tv', 8.55, 2, 90, 2], ['table', 6.4, 5.2, 90, 1.9], ['bed', 1.1, 2.0, -90, 1.8], ['ward', 1.3, 4.2, 180, 2.2], ['bed', 10.85, 1.6, 90, 1.4], ['ward', 10.95, 4.2, 180, 1.7], ['bed', 13.95, 1.6, 90, 1.4], ['ward', 14.05, 4.2, 180, 1.7], ['shower', .55, 5.05, 0], ['wc', .5, 6.55, -90], ['basin', 1.5, 4.8, 0], ['basin', 1.5, 6.7, 180], ['shower', 14.45, 6.45, 0], ['wc', 14.5, 5.0, 90], ['basin', 13.5, 6.7, 180], ['wash', 12.5, 6.35, 90], ['wash', 11.85, 6.35, 90], ['sofa', .55, 9, -90, 2.8], ['sofa', 2.6, 7.55, 0, 2.2], ['coffee', 2.6, 9.2, 0, 1.1], ['counter', 10.0, 7.37, 0, 4.4], ['counter', 10.7, 10.63, 180, 3.2], ['wc', 8.55, 10.55, 90], ['basin', 8.3, 9.58, 0], ['single', 14.3, 8.1, 0], ['wc', 14.5, 10.6, 90], ['shower', 14.45, 10.1, 0, 0]] },
  4: { w: 19, name: 'أربع غرف نوم', balcony: [0, -1.8, 9.8, 1.8],
    rooms: [['معيشة وطعام', [4.5, 0, 5.3, 7]], ['مجلس', [0, 7, 5.6, 4]], ['مطبخ', [8, 7, 5.2, 2.3], [9.6, 9.3, 3.6, 1.7]], ['غرفة نوم رئيسية', [0, 0, 4.5, 4.5]], ['غرفة نوم', [9.8, 0, 3.1, 4.5]], ['غرفة نوم', [15.9, 0, 3.1, 4.5]], ['غرفة نوم', [12.9, 0, 3, 4.5]], ['مكتب', [15.8, 7, 3.2, 4]], ['ممر', [9.8, 4.5, 7, 1.2], [15.8, 5.7, 1, 1.3]], ['مدخل', [5.6, 7, 2.4, 4]], ['غرفة عاملة', [13.2, 7, 2.6, 2.6]], ['حمام رئيسي', [0, 4.5, 2.5, 2.5]], ['حمام', [16.8, 4.5, 2.2, 2.5]], ['ملابس', [2.5, 4.5, 2, 2.5]], ['غسيل وتخزين', [9.8, 5.7, 3.5, 1.3]], ['حمام العاملة', [13.2, 9.6, 2.6, 1.4]], ['حمام', [13.3, 5.7, 2.5, 1.3]], ['دورة مياه', [8, 9.3, 1.6, 1.7]]],
    doors: [[6.3, 11, 1, 'h', 'entry', 0, -1], [5.7, 7, 2.2, 'h', 'open'], [5.6, 8.4, 1.2, 'v', 'open'], [8, 9.7, .8, 'v', 'door', 0, 1], [8, 7.7, .9, 'v', 'door', 0, 1], [4.5, 5.8, .9, 'v', 'door', 1, -1], [3.2, 4.5, .9, 'h', 'door', 1, -1], [2.5, 5.6, .8, 'v', 'door', 1, -1], [9.8, 4.6, 1, 'v', 'open'], [10, 4.5, .9, 'h', 'door', 0, -1], [13.1, 4.5, .9, 'h', 'door', 0, -1], [15.9, 4.5, .9, 'h', 'door', 0, -1], [16.8, 4.7, .8, 'v', 'door', 0, 1], [11.4, 5.7, .9, 'h', 'door', 0, 1], [13.5, 5.7, .8, 'h', 'door', 0, 1], [15.9, 7, .9, 'h', 'door', 0, 1], [13.2, 7.8, .8, 'v', 'door', 0, 1], [13.5, 9.6, .8, 'h', 'door', 0, 1], [5.4, 0, 3.4, 'h', 'slide'], [1.3, 0, 1.9, 'h', 'slide']],
    wins: [[10.5, 0, 1.7, 'h'], [13.6, 0, 1.6, 'h'], [16.6, 0, 1.7, 'h'], [1.7, 11, 2.2, 'h'], [10.6, 11, 1.6, 'h'], [14.2, 11, .7, 'h'], [16.6, 11, 1.7, 'h']],
    furn: [['sofa', 5.05, 2, -90, 2.6], ['rug', 6.8, 2, 0, 2.4, 2.8], ['coffee', 6.6, 2, 90, 1.2], ['tv', 9.55, 2, 90, 2.2], ['table', 7.1, 5.2, 90, 2.2], ['bed', 1.1, 2.0, -90, 1.8], ['ward', 1.4, 4.2, 180, 2.4], ['bed', 11.85, 1.6, 90, 1.4], ['ward', 11.95, 4.2, 180, 1.7], ['bed', 14.85, 1.6, 90, 1.4], ['ward', 15.0, 4.2, 180, 1.6], ['bed', 17.95, 1.6, 90, 1.4], ['ward', 18.05, 4.2, 180, 1.7], ['shower', .55, 5.05, 0], ['wc', .5, 6.55, -90], ['basin', 1.6, 4.8, 0], ['basin', 1.6, 6.7, 180], ['shower', 18.45, 6.45, 0], ['wc', 18.5, 5.0, 90], ['basin', 17.4, 6.7, 180], ['wash', 10.25, 6.35, -90], ['wash', 10.9, 6.35, -90], ['shower', 15.3, 6.35, 0], ['wc', 14.55, 6.6, 180], ['sofa', .55, 9, -90, 2.8], ['sofa', 2.8, 7.55, 0, 2.4], ['coffee', 2.8, 9.2, 0, 1.2], ['counter', 10.7, 7.37, 0, 4.6], ['counter', 11.4, 10.63, 180, 3.4], ['wc', 9.15, 10.55, 90], ['basin', 8.9, 9.58, 0], ['single', 15.1, 8.1, 0], ['wc', 15.3, 10.6, 90], ['desk', 18.4, 9, 90, 1.8], ['ward', 16.1, 9.4, -90, 2.4]] }
};
const area = r => r.slice(1).reduce((s, q) => s + q[2] * q[3], 0);
const r2 = n => Math.round(n * 100) / 100;
for (const k in TYPES) { const t = TYPES[k]; t.k = +k; t.net = r2(t.rooms.reduce((s, r) => s + area(r), 0)); t.bal = r2(t.balcony[2] * t.balcony[3]); }

// Typical floor: 49 x 51 m ring round a 23 x 25 m courtyard with a 2 m gallery. [type, side, x, y, w, h], north up.
const PLATE = { w: 49, h: 51, court: [13, 13, 23, 25], cores: [[15, 0, 4, 11], [30, 40, 4, 11]],
  units: [[3, 'N', 0, 0, 15, 11], [2, 'N', 19, 0, 11, 11], [4, 'N', 30, 0, 19, 11], [2, 'E', 38, 11, 11, 11], [1, 'E', 38, 22, 11, 7], [2, 'E', 38, 29, 11, 11], [3, 'S', 34, 40, 15, 11], [2, 'S', 19, 40, 11, 11], [4, 'S', 0, 40, 19, 11], [2, 'W', 0, 29, 11, 11], [1, 'W', 0, 22, 11, 7], [2, 'W', 0, 11, 11, 11]] };
const SIDES = { N: ['الشمال', 0], E: ['الشرق', -90], S: ['الجنوب', 180], W: ['الغرب', 90] }; // rotation of the north arrow when the facade is drawn at the top
const FLOORS = ['الأول', 'الثاني', 'الثالث', 'الرابع'];
const UNITS = FLOORS.flatMap((_, f) => PLATE.units.map((u, i) => {
  const t = TYPES[u[0]];
  return { no: (f + 1) * 100 + i + 1, i, type: u[0], side: u[1], floor: f + 1, net: t.net, bal: t.bal, price: Math.round((t.net * 8600 + t.bal * 3000) * (1 + .015 * f) / 5000) * 5000 };
}));

const FURN = {
  sofa: w => `<rect x="${-w / 2}" y="-.45" width="${w}" height=".9" rx=".12"/><path d="M${-w / 2 + .2} .45V-.2H${w / 2 - .2}V.45M0-.2V.45"/>`,
  rug: (w, h) => `<rect class="rug" x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}"/>`,
  coffee: w => `<rect x="${-w / 2}" y="-.25" width="${w}" height=".5" rx=".1"/>`,
  tv: w => `<rect x="${-w / 2}" y="-.18" width="${w}" height=".36"/><path d="M${-w / 3}.1H${w / 3}"/>`,
  round: (d, n) => Array.from({ length: n }, (_, i) => `<rect x="-.21" y="${-d / 2 - .33}" width=".42" height=".42" rx=".1" transform="rotate(${i * 360 / n + 45})"/>`).join('') + `<circle r="${d / 2}"/>`,
  table: w => [-1, 1].map(s => [-1, 0, 1].map(k => `<rect x="${k * w / 3.1 - .21}" y="${s * .68 - .21}" width=".42" height=".42" rx=".1"/>`).join('')).join('') + `<rect x="${-w / 2}" y="-.45" width="${w}" height=".9" rx=".05"/>`,
  counter: w => `<rect x="${-w / 2}" y="-.3" width="${w}" height=".6"/><rect x="${w * .12}" y="-.18" width=".55" height=".36" rx=".05"/><circle cx="${-w * .28 - .14}" cy="-.1" r=".08"/><circle cx="${-w * .28 + .14}" cy="-.1" r=".08"/><circle cx="${-w * .28 - .14}" cy=".12" r=".08"/><circle cx="${-w * .28 + .14}" cy=".12" r=".08"/>`,
  island: w => `<rect x="${-w / 2}" y="-.4" width="${w}" height=".8"/><circle cx="-.4" cy=".65" r=".17"/><circle cx=".4" cy=".65" r=".17"/>`,
  bed: w => `<rect x="${-w / 2}" y="-1" width="${w}" height="2" rx=".06"/><rect x="${-w / 2 + .1}" y="-.92" width="${w / 2 - .15}" height=".42" rx=".08"/><rect x=".05" y="-.92" width="${w / 2 - .15}" height=".42" rx=".08"/><path d="M${-w / 2}-.3H${w / 2}"/><rect x="${-w / 2 - .5}" y="-1" width=".42" height=".4"/><rect x="${w / 2 + .08}" y="-1" width=".42" height=".4"/>`,
  single: () => `<rect x="-.45" y="-.95" width=".9" height="1.9" rx=".06"/><rect x="-.33" y="-.87" width=".66" height=".36" rx=".08"/>`,
  ward: w => w ? `<rect x="${-w / 2}" y="-.28" width="${w}" height=".56"/><path d="M${-w / 2} 0H${w / 2}"/>` : '',
  desk: w => `<rect x="${-w / 2}" y="-.35" width="${w}" height=".7"/><circle cy=".6" r=".24"/>`,
  shower: k => k === 0 ? '' : `<rect x="-.43" y="-.43" width=".86" height=".86"/><path d="M-.43-.43.43.43M.43-.43-.43.43"/>`,
  wc: () => `<rect x="-.2" y="-.3" width=".4" height=".17"/><ellipse cy=".1" rx=".18" ry=".24"/>`,
  basin: () => `<rect x="-.28" y="-.22" width=".56" height=".4" rx=".04"/><ellipse cy="-.02" rx=".18" ry=".12"/>`,
  wash: () => `<rect x="-.3" y="-.3" width=".6" height=".6"/><circle r=".2"/>`
};
// Which room owns each 0.1 m cell; -1 outside. Walls sit where owners differ.
function owners(t) {
  const W = Math.round(t.w * 10), H = DEPTH * 10, g = new Int16Array(W * H).fill(-1); let clash = 0;
  t.rooms.forEach((r, i) => r.slice(1).forEach(q => { const [x, y, w, h] = q.map(v => Math.round(v * 10)); for (let b = y; b < y + h; b++) for (let a = x; a < x + w; a++) { if (a >= W || b >= H || g[b * W + a] !== -1) clash++; else g[b * W + a] = i; } }));
  return { W, H, g, clash, at: (a, b) => a < 0 || b < 0 || a >= W || b >= H ? -1 : g[b * W + a] };
}
function walls(t) {
  const o = owners(t), out = [];
  const run = (n, m, f, seg) => { for (let k = 0; k <= n; k++) { let s = -1; for (let j = 0; j <= m; j++) { const on = j < m && f(k, j); if (on && s < 0) s = j; if (!on && s >= 0) { out.push(seg(k / 10, s / 10, j / 10, k === 0 || k === n)); s = -1; } } } };
  run(o.H, o.W, (y, x) => o.at(x, y - 1) !== o.at(x, y), (y, a, b, e) => [a, y, b, y, e]);
  run(o.W, o.H, (x, y) => o.at(x - 1, y) !== o.at(x, y), (x, a, b, e) => [x, a, x, b, e]);
  return out;
}
const LABEL_MIN = 7.5;
function planSVG(k, opt = {}) {
  const t = TYPES[k], pad = opt.bare ? .3 : 1.3, [bx, by, bw, bh] = t.balcony, top = 2.1, L = (x1, y1, x2, y2, c) => `<line class="${c}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
  const end = (x, y, l, o) => o === 'h' ? [x + l, y] : [x, y + l];
  let s = `<rect class="bal" x="${bx}" y="${by}" width="${bw}" height="${bh}"/><rect class="fl" width="${t.w}" height="${DEPTH}"/>`;
  t.rooms.forEach(r => { if (/حمام|دورة|غسيل/.test(r[0])) r.slice(1).forEach(q => s += `<rect class="wet" x="${q[0]}" y="${q[1]}" width="${q[2]}" height="${q[3]}"/>`); });
  s += '<g class="fu">' + t.furn.map(f => `<g transform="translate(${f[1]} ${f[2]}) rotate(${f[3]})">${FURN[f[0]](...f.slice(4))}</g>`).join('') + '</g>';
  walls(t).forEach(w => s += L(...w.slice(0, 4), w[4] ? 'we' : 'wi'));
  t.wins.forEach(([x, y, l, o]) => { const [a, b] = end(x, y, l, o); s += L(x, y, a, b, 'cut') + L(x, y - .09, a, b - .09, 'gl') + L(x, y + .09, a, b + .09, 'gl'); });
  t.doors.forEach(([x, y, l, o, kind, hinge, sw]) => {
    const [a, b] = end(x, y, l, o); s += L(x, y, a, b, 'cut');
    if (kind === 'slide') s += L(x, y - .05, x + l * .55, y - .05, 'gl') + L(x + l * .45, y + .05, a, y + .05, 'gl');
    if (kind === 'door' || kind === 'entry') {
      const hx = hinge ? a : x, hy = hinge ? b : y, fx = hinge ? x : a, fy = hinge ? y : b, tx = o === 'h' ? hx : hx + sw * l, ty = o === 'h' ? hy + sw * l : hy;
      const cross = (fx - hx) * (ty - hy) - (fy - hy) * (tx - hx);
      s += `<path class="dr" d="M${hx} ${hy}L${tx} ${ty}A${l} ${l} 0 0 ${cross > 0 ? 0 : 1} ${fx} ${fy}"/>`;
    }
  });
  if (!opt.bare) {
    t.rooms.forEach((r, i) => { const q = r[1], a = area(r), cx = q[0] + q[2] / 2, cy = q[1] + q[3] / 2, big = a >= LABEL_MIN && q[2] >= 2; s += `<g class="lb${big ? ' big' : ''}" transform="translate(${cx} ${r2(cy)})"><text class="n" dy=".2">${i + 1}</text>${big ? `<text class="t" dy="-.02">${r[0]}</text><text class="a" dy=".42">${r2(a)} م²</text>` : ''}</g>`; });
    s += `<text class="bl" x="${bx + bw / 2}" y="${by + bh / 2 + .12}">شرفة ${t.bal} م²</text>`;
    const y = DEPTH + .75, x = t.w + .75;
    s += L(0, y, t.w, y, 'dm') + L(0, y - .15, 0, y + .15, 'dm') + L(t.w, y - .15, t.w, y + .15, 'dm') + `<text class="dt" x="${t.w / 2}" y="${y + .45}">${t.w.toFixed(2)} م</text>` + L(x, 0, x, DEPTH, 'dm') + L(x - .15, 0, x + .15, 0, 'dm') + L(x - .15, DEPTH, x + .15, DEPTH, 'dm') + `<text class="dt" transform="translate(${x + .42} ${DEPTH / 2}) rotate(-90)">${DEPTH.toFixed(2)} م</text>`;
  }
  const vb = opt.bare ? [-pad, -top, t.w + pad * 2, DEPTH + top + pad] : [-.3, -top, t.w + 1.8, DEPTH + top + 1.5];
  return `<svg class="plan" viewBox="${vb.join(' ')}" role="img" aria-label="مخطط شقة ${t.name}، ${t.net} متر مربع">${s}</svg>`;
}
function keySVG(sel) {
  const p = PLATE, [cx, cy, cw, ch] = p.court;
  return `<svg class="key" viewBox="-1 -1 51 53" role="img" aria-label="موقع الوحدة في الدور"><rect class="ga" width="49" height="51"/><rect class="co" x="${cx}" y="${cy}" width="${cw}" height="${ch}"/><text x="24.5" y="26.6">البرحة</text>${p.cores.map(c => `<rect class="cr" x="${c[0]}" y="${c[1]}" width="${c[2]}" height="${c[3]}"/>`).join('')}${p.units.map((u, i) => `<rect class="un${i === sel ? ' on' : ''}" data-i="${i}" x="${u[2]}" y="${u[3]}" width="${u[4]}" height="${u[5]}"/>`).join('')}</svg>`;
}
if (typeof module !== 'undefined') module.exports = { TYPES, UNITS, PLATE, DEPTH, owners, walls, area, r2, planSVG };
