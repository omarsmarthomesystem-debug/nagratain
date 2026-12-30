const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const main = $('#main'), byId = Object.fromEntries(PRODUCTS.map(p => [p.id, p]));
const fmt = h => (h / 100).toLocaleString('en-US', { minimumFractionDigits: h % 100 ? 2 : 0, maximumFractionDigits: 2 }) + ' <abbr title="ريال سعودي">ر.س</abbr>';
const sar = n => fmt(n * 100), img = (p, c) => `img/${p.id}-${c}.webp`;
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const DEMO = 'هذي نسخة عرض، ما انرسل شي.';

let cart = [];
try { cart = JSON.parse(localStorage.getItem('muttaka-cart')) || []; } catch (e) { /* storage blocked in some iframes */ }
cart = Array.isArray(cart) ? cart.filter(l => l && byId[l.id] && byId[l.id].colors.includes(l.color) && l.qty > 0) : [];
const zoneState = { how: 'home', city: 'main' };
const F = { cat: 'all', colors: new Set(), mats: new Set(), max: 4000, fast: false, sort: 'pick', q: '' };

const unit = l => { const p = byId[l.id], s = (p.sizes || []).find(x => x[0] === l.size); return (p.price + (s ? s[2] : 0)) * 100; };
const lines = () => cart.map(l => ({ unit: unit(l), qty: l.qty, big: !!byId[l.id].big }));
const zone = () => zoneState.how === 'pickup' ? 'pickup' : zoneState.city;
function save() {
  try { localStorage.setItem('muttaka-cart', JSON.stringify(cart)); } catch (e) { /* cart still lives in memory */ }
  $('#count').textContent = cart.reduce((s, l) => s + l.qty, 0);
}
let toastT;
function toast(html) { const t = $('#toast'); t.innerHTML = html; t.className = 'on'; clearTimeout(toastT); toastT = setTimeout(() => t.className = '', 4200); }
function add(id, color, size, qty) {
  const k = Cart.lineKey(id, color, size), l = cart.find(x => Cart.lineKey(x.id, x.color, x.size) === k);
  if (l) l.qty = Math.min(20, l.qty + qty); else cart.push({ id, color, size, qty });
  save(); toast(`انضافت للسلة: ${byId[id].name} <a href="#cart">افتح السلة</a>`);
}
const dots = (p, cur, name) => `<fieldset class="dots"><legend class="vh">اللون</legend>${p.colors.map(c => `<label title="${COLORS[c][0]}"><input type="radio" name="${name}" value="${c}" ${c === cur ? 'checked' : ''}><i style="--c:${COLORS[c][1]}"></i><span class="vh">${COLORS[c][0]}</span></label>`).join('')}</fieldset>`;
const from = p => p.sizes ? 'من ' : '';

function match(p) {
  const words = F.q.trim().split(/\s+/).filter(Boolean), hay = norm([p.name, CATS[p.cat], MATS[p.mat], p.about, ...p.colors.map(c => COLORS[c][0])].join(' '));
  return (F.cat === 'all' || p.cat === F.cat) && (!F.colors.size || p.colors.some(c => F.colors.has(c))) && (!F.mats.size || F.mats.has(p.mat)) && p.price <= F.max && (!F.fast || p.days <= 7) && words.every(w => hay.includes(norm(w)));
}
const norm = s => s.replace(/[\u064B-\u0652]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').toLowerCase();
function tile(p) {
  const c = p.colors.find(x => F.colors.has(x)) || p.colors[0];
  return `<li class="tile" data-id="${p.id}"><a href="#p-${p.id}--${c}"><img src="${img(p, c)}" alt="${p.name}، ${COLORS[c][0]}" width="800" height="1000" loading="lazy"><h3>${p.name}</h3></a>
  <div class="row"><strong>${from(p)}${sar(p.price)}</strong>${dots(p, c, 'c-' + p.id)}</div></li>`;
}
const SORT = { pick: 'ترتيبنا', low: 'الأقل سعر', high: 'الأعلى سعر', fast: 'الأسرع توصيل' };
function list() {
  const by = { pick: () => 0, low: (a, b) => a.price - b.price, high: (a, b) => b.price - a.price, fast: (a, b) => a.days - b.days }[F.sort];
  const r = PRODUCTS.filter(match).sort(by), plain = F.cat === 'all' && F.sort === 'pick' && r.length === PRODUCTS.length;
  const t = r.map(tile);
  if (plain) t.splice(4, 0, `<li class="scene"><a href="#p-table--walnut"><img src="img/dining.webp" alt="غرفة سفرة فيها طاولة رمّانة بالجوز وأربعة كراسي ضلع وبوفيه شرايح" width="1440" height="900" loading="lazy"><p><b>سفرة لأربعة</b><span>طاولة رمّانة مع أربعة كراسي ضلع: ${sar(byId.table.price + byId.chair.price * 4)}</span></p></a></li>`);
  $('#grid').innerHTML = t.join('') || `<li class="none"><p>ما لقينا قطعة بهذي المواصفات.</p><button class="line" data-reset>امسح الفلترة</button></li>`;
  $('#n').textContent = r.length === 1 ? 'قطعة وحدة' : r.length === 2 ? 'قطعتين' : r.length > 10 || !r.length ? r.length + ' قطعة' : r.length + ' قطع';
  $('#max-v').innerHTML = sar(F.max);
}
function home() {
  const set = [['sofa', 'blue'], ['coffee', 'terrazzo'], ['armchair', 'oat'], ['floorlamp', 'white'], ['stool', 'oak']];
  const used = c => PRODUCTS.some(p => p.colors.includes(c)), hero = F.cat === 'all' && !F.q;
  main.innerHTML = (hero ? `<section class="hero"><img src="img/living.webp" alt="غرفة جلوس بجدار أصفر، فيها كنبة سهيل الزرقاء وكرسي روق وطاولة ندّين" width="1760" height="1100">
    <div><h1>غرفة الجلوس، جاهزة من أول مرة.</h1><p>هذي خمس قطع من الصورة. خذها كلها أو ابدأ بوحدة.</p>
    <ul>${set.map(([i, c]) => `<li><a href="#p-${i}--${c}"><span>${byId[i].name}</span><b>${sar(byId[i].price)}</b></a></li>`).join('')}</ul>
    <button class="buy" id="set">ضيف الخمس قطع، ${sar(set.reduce((s, [i]) => s + byId[i].price, 0))}</button></div></section>` : `<h1 class="cat-h">${F.q ? `نتائج «${esc(F.q)}»` : CATS[F.cat]}</h1>`) +
  `<section class="shop" id="shop" aria-label="المنتجات"><details class="filters" ${innerWidth > 900 ? 'open' : ''}><summary>الفلترة</summary><form>
    <fieldset><legend>اللون والتشطيب</legend><div class="sw">${Object.keys(COLORS).filter(used).map(c => `<label title="${COLORS[c][0]}"><input type="checkbox" name="color" value="${c}" ${F.colors.has(c) ? 'checked' : ''}><i style="--c:${COLORS[c][1]}"></i><span>${COLORS[c][0]}</span></label>`).join('')}</div></fieldset>
    <fieldset><legend>الخامة</legend>${Object.keys(MATS).map(m => `<label class="ck"><input type="checkbox" name="mat" value="${m}" ${F.mats.has(m) ? 'checked' : ''}>${MATS[m]}</label>`).join('')}</fieldset>
    <fieldset><legend>السعر لحد <output id="max-v"></output></legend><input type="range" name="max" aria-label="أعلى سعر بالريال" min="150" max="4000" step="50" value="${F.max}"></fieldset>
    <fieldset><legend>التوصيل</legend><label class="ck"><input type="checkbox" name="fast" ${F.fast ? 'checked' : ''}>يوصل خلال أسبوع</label></fieldset>
    <button type="button" class="line" data-reset>امسح الفلترة</button></form></details>
  <div class="res"><div class="bar"><p id="n" aria-live="polite"></p><label>الترتيب <select id="sort">${Object.keys(SORT).map(k => `<option value="${k}" ${F.sort === k ? 'selected' : ''}>${SORT[k]}</option>`).join('')}</select></label></div><ul id="grid"></ul></div></section>
  <section class="facts"><h2>كيف يوصلك</h2><dl><div><dt>الأثاث</dt><dd>نوصله ونركّبه ونشيل الكراتين. من 9 إلى 14 يوم، بـ ${fmt(Cart.rates.main.big)} للمدن الرئيسية.</dd></div><div><dt>أدوات البيت والإضاءة</dt><dd>4 أيام تقريبًا، بـ ${fmt(Cart.rates.main.small)}.</dd></div><div><dt>فوق ${fmt(Cart.freeFrom)}</dt><dd>التوصيل علينا، وين ما كنت في المملكة.</dd></div><div><dt>ما ناسبك؟</dt><dd>عندك 14 يوم ترجعه، والقطعة نظيفة وغير مستخدمة.</dd></div></dl></section>`;
  if (hero) $('#set').onclick = () => { set.forEach(([i, c]) => add(i, c, '', 1)); toast('انضافت الخمس قطع للسلة. <a href="#cart">افتح السلة</a>'); };
  list();
}
function product(id, color) {
  const p = byId[id]; if (!p) return home();
  color = p.colors.includes(color) ? color : p.colors[0];
  const size = p.sizes ? p.sizes[0][0] : '';
  const rel = PRODUCTS.filter(x => x.id !== id).sort((a, b) => (b.cat === p.cat) - (a.cat === p.cat)).slice(0, 4);
  main.innerHTML = `<article class="prod"><div class="pics"><img id="big" src="${img(p, color)}" alt="${p.name}، ${COLORS[color][0]}" width="800" height="1000"><figure><img src="img/${id}-detail.webp" alt="تفصيل قريب من ${p.name}" width="800" height="1000"><figcaption>عن قرب، باللون ال${COLORS[p.colors[0]][0]}</figcaption></figure></div>
  <div class="info"><nav aria-label="مسار الصفحة"><a href="#home">المتجر</a> / <a href="#cat-${p.cat}">${CATS[p.cat]}</a></nav><h1>${p.name}</h1><p class="price"><b id="pp"></b> <small>شامل الضريبة</small></p><p>${p.about}</p>
  <form id="buy"><p class="lbl">اللون: <span id="cn">${COLORS[color][0]}</span></p>${dots(p, color, 'color')}
  ${p.sizes ? `<fieldset class="sizes"><legend class="lbl">المقاس</legend>${p.sizes.map((s, i) => `<label><input type="radio" name="size" value="${s[0]}" ${i ? '' : 'checked'}><span>${s[1]}</span></label>`).join('')}</fieldset>` : ''}
  <div class="act">${stepper(1, p.name)}<button class="buy">ضيف للسلة</button></div></form>
  <p class="eta">يوصل خلال ${p.days > 10 ? p.days + ' يوم' : p.days + ' أيام'} تقريبًا${p.big ? '، مع التركيب' : ''}.</p>
  <table><caption>المواصفات</caption><tbody><tr><th scope="row">المقاسات</th><td>${p.dims}</td></tr>${p.specs.map(s => `<tr><th scope="row">${s[0]}</th><td>${s[1]}</td></tr>`).join('')}</tbody></table></div></article>
  <section class="rel"><h2>يمشي معه</h2><ul>${rel.map(tile).join('')}</ul></section>`;
  const f = $('#buy'), price = () => $('#pp').innerHTML = fmt(unit({ id, size: f.size ? f.size.value : '' }));
  price();
  f.onchange = () => { const c = f.color.value; $('#cn').textContent = COLORS[c][0]; const b = $('#big'); if (!b.src.endsWith(img(p, c))) { b.src = img(p, c); b.alt = `${p.name}، ${COLORS[c][0]}`; } price(); };
  f.onsubmit = e => { e.preventDefault(); add(id, f.color.value, f.size ? f.size.value : size, +$('output', f).value); };
  f.onclick = e => { const b = e.target.closest('[data-d]'); if (b) { const o = $('output', f); o.value = Math.max(1, Math.min(20, +o.value + +b.dataset.d)); } };
}
const stepper = (n, name) => `<div class="step" role="group" aria-label="كمية ${name}"><button type="button" data-d="1" aria-label="زيادة">+</button><output>${n}</output><button type="button" data-d="-1" aria-label="إنقاص">−</button></div>`;
function sums() {
  const t = Cart.totals(lines(), zone()), left = Cart.freeFrom - t.items;
  $('#sums').innerHTML = `<div><dt>القطع</dt><dd>${fmt(t.items)}</dd></div><div><dt>${zoneState.how === 'pickup' ? 'الاستلام من المعرض' : lines().some(l => l.big) ? 'التوصيل والتركيب' : 'التوصيل'}</dt><dd>${t.delivery ? fmt(t.delivery) : 'مجاني'}</dd></div><div class="tot"><dt>الإجمالي</dt><dd>${fmt(t.total)}</dd></div><div class="vat"><dt>منها ضريبة 15%</dt><dd>${fmt(t.vat)}</dd></div>`;
  $('#free').innerHTML = t.delivery && left > 0 ? `باقي ${fmt(left)} ويصير التوصيل مجاني.` : '';
}
function cartPage() {
  if (!cart.length) { main.innerHTML = `<section class="empty"><h1>السلة فاضية</h1><p>اختر قطعة وبتلقاها هنا مع حساب التوصيل والضريبة.</p><a class="buy" href="#home">ارجع للمتجر</a></section>`; return; }
  main.innerHTML = `<section class="cart"><h1>السلة</h1><ul class="lines">${cart.map((l, i) => { const p = byId[l.id], s = (p.sizes || []).find(x => x[0] === l.size);
    return `<li data-i="${i}"><a href="#p-${p.id}--${l.color}"><img src="${img(p, l.color)}" alt="" width="800" height="1000"></a><div><h2><a href="#p-${p.id}--${l.color}">${p.name}</a></h2><p>${COLORS[l.color][0]}${s ? '، ' + s[1] : ''}</p><p>${fmt(unit(l))} للواحدة</p></div>${stepper(l.qty, p.name)}<b class="lt">${fmt(unit(l) * l.qty)}</b><button class="rm" type="button" data-rm aria-label="شيل ${p.name} من السلة">شيلها</button></li>`; }).join('')}</ul>
  <form class="pay" novalidate><h2>ملخص الطلب</h2>
    <fieldset><legend class="vh">طريقة الاستلام</legend><label class="ck"><input type="radio" name="how" value="home" ${zoneState.how === 'home' ? 'checked' : ''}>توصيل للبيت</label><label class="ck"><input type="radio" name="how" value="pickup" ${zoneState.how === 'pickup' ? 'checked' : ''}>أستلمها من المعرض</label></fieldset>
    <label class="fld" id="cityf" ${zoneState.how === 'pickup' ? 'hidden' : ''}>المدينة<select name="city"><option value="main">الرياض، جدة، الدمام، الخبر</option><option value="other" ${zoneState.city === 'other' ? 'selected' : ''}>مدينة ثانية</option></select></label>
    <dl id="sums" aria-live="polite"></dl><p id="free"></p>
    <label class="fld">الاسم<input name="name" autocomplete="name" required></label><label class="fld">رقم الجوال<input name="tel" type="tel" inputmode="tel" dir="ltr" autocomplete="tel" placeholder="05xxxxxxxx" required></label>
    <p class="err" role="alert"></p><button class="buy">أكّد الطلب</button><p class="done" role="status"></p></form></section>`;
  sums();
  $('.lines').onclick = e => {
    const li = e.target.closest('[data-i]'), b = e.target.closest('[data-d]'), rm = e.target.closest('[data-rm]'); if (!li || !(b || rm)) return;
    const i = +li.dataset.i, l = cart[i];
    if (rm) { cart.splice(i, 1); save(); cartPage(); ($('.rm') || $('.empty a')).focus(); return; }
    l.qty = Math.max(1, Math.min(20, l.qty + +b.dataset.d)); save(); $('output', li).value = l.qty; $('.lt', li).innerHTML = fmt(unit(l) * l.qty); sums();
  };
  const f = $('.pay');
  f.onchange = () => { zoneState.how = f.how.value; zoneState.city = f.city.value; $('#cityf').hidden = zoneState.how === 'pickup'; sums(); };
  f.onsubmit = e => { e.preventDefault(); $('.done').textContent = ''; const bad = !f.name.value.trim() ? ['name', 'اكتب الاسم عشان نعرف الطلب لمين.'] : !/^(05\d{8}|\+?9665\d{8})$/.test(digits(f.tel.value)) ? ['tel', 'رقم الجوال لازم يبدأ بـ 05 ويكون 10 أرقام.'] : null;
    $('.err').textContent = bad ? bad[1] : ''; if (bad) { f.elements[bad[0]].focus(); return; } $('.done').textContent = DEMO; };
}
const digits = s => s.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[\s-]/g, '');
function delivery() {
  const r = Cart.rates;
  main.innerHTML = `<section class="help"><h1>التوصيل والاسترجاع</h1>
  <table><caption>أسعار التوصيل</caption><thead><tr><th scope="col">الطلب</th><th scope="col">الرياض، جدة، الدمام، الخبر</th><th scope="col">باقي المدن</th></tr></thead><tbody><tr><th scope="row">أدوات البيت والإضاءة</th><td>${fmt(r.main.small)}</td><td>${fmt(r.other.small)}</td></tr><tr><th scope="row">فيه قطعة أثاث، مع التركيب</th><td>${fmt(r.main.big)}</td><td>${fmt(r.other.big)}</td></tr><tr><th scope="row">من ${fmt(Cart.freeFrom)} وفوق</th><td>مجاني</td><td>مجاني</td></tr></tbody></table>
  <div id="returns"><h2>الاستبدال والاسترجاع</h2><p>ترجع القطعة خلال 14 يوم من استلامها إذا كانت نظيفة وغير مستخدمة. الأثاث نفكّه وناخذه من البيت، وأدوات البيت ترجع بكرتونها. إذا وصلتك قطعة مكسورة أو غلط، التبديل والتوصيل علينا.</p></div>
  <form id="contact" novalidate><h2>تواصل معنا</h2><p>اكتب سؤالك هنا، عن مقاس أو قماش أو طلب.</p><label class="fld">الاسم<input name="name" autocomplete="name"></label><label class="fld">البريد أو الجوال<input name="reach"></label><label class="fld wide">سؤالك<textarea name="msg" rows="4"></textarea></label><p class="err" role="alert"></p><button class="buy">أرسل</button><p class="done" role="status"></p></form></section>`;
  $('#contact').onsubmit = e => { e.preventDefault(); const f = e.target, ok = [...f.querySelectorAll('input,textarea')].find(x => !x.value.trim()); $('.err').textContent = ok ? 'عبّ الخانات الثلاث عشان نقدر نرد عليك.' : ''; $('.done').textContent = ok ? '' : DEMO; if (ok) ok.focus(); };
}
let last;
function route() {
  const h = decodeURIComponent(location.hash.slice(1)) || 'home', prev = last; last = h; $('#toast').className = '';
  if (h.startsWith('p-')) { const [id, c] = h.slice(2).split('--'); product(id, c); }
  else if (h === 'cart') cartPage(); else if (h.startsWith('delivery')) delivery();
  else { const c = h.startsWith('cat-') ? h.slice(4) : 'all'; F.cat = CATS[c] ? c : 'all'; if (h !== 'search') { F.q = ''; $('#q').value = ''; } home(); }
  const isShop = $('#shop');
  $$('.cats a').forEach(a => a.toggleAttribute('aria-current', !!isShop && a.dataset.c === F.cat && !F.q));
  if (prev !== undefined) { scrollTo(0, 0); const sub = h.startsWith('delivery-') && $('#' + h.slice(9)); if (sub) sub.scrollIntoView(); else main.focus({ preventScroll: true }); }
}
$('.cats').innerHTML = Object.keys(CATS).map(c => `<a href="#${c === 'all' ? 'home' : 'cat-' + c}" data-c="${c}">${CATS[c]}</a>`).join('');
$('.search').onsubmit = e => { e.preventDefault(); F.q = $('#q').value; if (location.hash === '#search') { F.cat = 'all'; home(); } else location.hash = 'search'; };
$('[data-skip]').onclick = e => { e.preventDefault(); main.focus(); };
main.addEventListener('input', e => { const f = e.target.closest('.filters form'); if (!f) return;
  F.colors = new Set($$('[name=color]:checked', f).map(x => x.value)); F.mats = new Set($$('[name=mat]:checked', f).map(x => x.value)); F.max = +f.max.value; F.fast = f.fast.checked; list(); });
main.addEventListener('change', e => {
  if (e.target.id === 'sort') { F.sort = e.target.value; list(); }
  const t = e.target.closest('.tile'); if (t && e.target.name.startsWith('c-')) { const p = byId[t.dataset.id], c = e.target.value; $('img', t).src = img(p, c); $('img', t).alt = `${p.name}، ${COLORS[c][0]}`; $('a', t).href = `#p-${p.id}--${c}`; }
});
main.addEventListener('click', e => { if (e.target.closest('[data-reset]')) { F.colors.clear(); F.mats.clear(); F.max = 4000; F.fast = false; const op = $('.filters').open; home(); $('.filters').open = op; $('#n').scrollIntoView({ block: 'center' }); } });
addEventListener('hashchange', route); save(); route();
