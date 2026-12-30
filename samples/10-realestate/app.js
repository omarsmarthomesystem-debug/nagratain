const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const money = n => n.toLocaleString('en-US'), beds = { 1: 'غرفة', 2: 'غرفتان', 3: '3 غرف', 4: '4 غرف' };
const F = { beds: 0, min: 70, floor: 0, side: '', sort: 'no', all: false };
let sel = 207;
const byNo = n => UNITS.find(u => u.no === n);

$('#types').innerHTML = Object.values(TYPES).map(t => { const p = UNITS.filter(u => u.type === t.k); return `<button type="button" style="--w:${t.w}" data-t="${t.k}">${planSVG(t.k, { bare: true })}<b>${t.name}</b><span>${t.net} م² وشرفة ${t.bal} م²</span><span>من ${money(Math.min(...p.map(u => u.price)))} ريال</span></button>`; }).join('');
$('#types').onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; Object.assign(F, { beds: +b.dataset.t, min: 70, floor: 0, side: '', all: false }); $('#min').value = 70; $('#floor').value = 0; $('#side').value = ''; $(`#beds [value="${F.beds}"]`).checked = true; const m = match(); if (!m.some(u => u.no === sel)) sel = m[0].no; draw(); show(); $('#units').scrollIntoView(); $(`#beds [value="${F.beds}"]`).focus({ preventScroll: true }); };

$('#beds').innerHTML = [0, 1, 2, 3, 4].map(n => `<label><input type="radio" name="beds" value="${n}" ${n ? '' : 'checked'}><span>${n || 'الكل'}</span></label>`).join('');
$('#floor').innerHTML = '<option value="0">كل الأدوار</option>' + FLOORS.map((f, i) => `<option value="${i + 1}">${f}</option>`).join('');
$('#side').innerHTML = '<option value="">كل الواجهات</option>' + Object.keys(SIDES).map(k => `<option value="${k}">${SIDES[k][0]}</option>`).join('');
$('#form').unit.innerHTML = '<option value="">لم أقرر بعد</option>' + UNITS.map(u => `<option value="${u.no}">${u.no}، ${TYPES[u.type].name}</option>`).join('');

function match() {
  return UNITS.filter(u => (!F.beds || u.type === F.beds) && u.net >= F.min && (!F.floor || u.floor === F.floor) && (!F.side || u.side === F.side))
    .sort({ no: (a, b) => a.no - b.no, price: (a, b) => a.price - b.price, area: (a, b) => b.net - a.net }[F.sort]);
}
const count = n => !n ? 'لا توجد وحدة بهذه المواصفات. جرّب مساحة أقل أو دورًا آخر.' : n === 1 ? 'وحدة واحدة' : n === 2 ? 'وحدتان' : n <= 10 ? n + ' وحدات' : n + ' وحدة';
function draw() {
  const r = match(), cut = F.all ? r : r.slice(0, 12);
  $('#min-v').textContent = F.min + ' م²'; $('#n').textContent = count(r.length); $('.list table').hidden = !r.length;
  $('#rows').innerHTML = cut.map(u => `<tr data-no="${u.no}" class="${u.no === sel ? 'on' : ''}"><th scope="row"><button type="button" aria-pressed="${u.no === sel}" aria-label="اعرض الوحدة ${u.no}">${u.no}</button></th><td>${beds[u.type]}</td><td>${u.net} م²</td><td>${FLOORS[u.floor - 1]}</td><td>${SIDES[u.side][0]}</td><td>${money(u.price)}</td></tr>`).join('');
  $('#more').hidden = cut.length === r.length; $('#more').textContent = `اعرض الباقي (${r.length - cut.length})`;
}
function show() {
  const u = byNo(sel), t = TYPES[u.type];
  $('#unit').innerHTML = `<header><h3>الوحدة ${u.no}</h3><p>${t.name}، الدور ${FLOORS[u.floor - 1]}، الواجهة على ${SIDES[u.side][0]}</p></header>
  <div class="sheet"><svg class="north" viewBox="-20 -20 40 40" role="img" aria-label="اتجاه الشمال"><g transform="rotate(${SIDES[u.side][1]})"><path d="M0-6 6 14 0 10-6 14Z"/></g><text transform="translate(${[0, -13, 0, 13][[0, -90, 180, 90].indexOf(SIDES[u.side][1])]} ${[-11, 4, 18, 4][[0, -90, 180, 90].indexOf(SIDES[u.side][1])]})">ش</text></svg>${planSVG(u.type)}</div>
  <div class="data"><table><caption>مساحات الغرف</caption><tbody>${t.rooms.map((r, i) => `<tr><td>${i + 1}</td><th scope="row">${r[0]}</th><td>${r2(area(r)).toFixed(2)}</td></tr>`).join('')}</tbody><tfoot><tr><td></td><th scope="row">المجموع الداخلي</th><td>${t.net.toFixed(2)} م²</td></tr><tr><td></td><th scope="row">الشرفة</th><td>${t.bal.toFixed(2)} م²</td></tr></tfoot></table>
  <div class="side"><p class="price">${money(u.price)} <small>ريال</small></p><button type="button" class="go">اطلب معاينة الوحدة ${u.no}</button><p class="cap">مكانها في الدور. اضغط وحدة أخرى لعرضها.</p>${keySVG(u.i)}<a class="back" href="#units">ارجع للقائمة</a></div></div>`;
}
function pick(no, jump) { sel = no; draw(); show(); if (jump && innerWidth < 1000) $('#unit').scrollIntoView(); }
$('#rows').onclick = e => { const r = e.target.closest('[data-no]'); if (!r) return; pick(+r.dataset.no, true); const b = $('#rows .on button'); if (b) b.focus({ preventScroll: true }); };
$('#unit').onclick = e => {
  const k = e.target.closest('.un'); if (k) pick(byNo(sel).floor * 100 + +k.dataset.i + 1);
  if (e.target.closest('.go')) { $('#form').unit.value = sel; $('#visit').scrollIntoView(); $('#form').name.focus({ preventScroll: true }); }
};
$('#more').onclick = () => { F.all = true; const n = $$('#rows tr').length; draw(); $$('#rows button')[n].focus(); };
$('#filter').onsubmit = e => e.preventDefault();
$('#filter').oninput = () => { Object.assign(F, { beds: +$('#beds :checked').value, min: +$('#min').value, floor: +$('#floor').value, side: $('#side').value, sort: $('#sort').value, all: false }); const m = match(); if (m.length && !m.some(u => u.no === sel)) { sel = m[0].no; show(); } draw(); };
$('#form').onsubmit = e => {
  e.preventDefault(); const f = e.target, tel = f.tel.value.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[\s-]/g, '');
  const bad = !f.elements.name.value.trim() ? ['name', 'اكتب اسمك.'] : !/^(05\d{8}|\+?9665\d{8})$/.test(tel) ? ['tel', 'رقم الجوال يبدأ بـ 05 ويتكون من 10 أرقام.'] : null;
  $('.err').textContent = bad ? bad[1] : ''; $('.done').textContent = bad ? '' : 'هذي نسخة عرض، ما انرسل شي.'; if (bad) f.elements[bad[0]].focus();
};
draw(); show();
