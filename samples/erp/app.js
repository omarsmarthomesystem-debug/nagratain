// الشاشات فقط. كل قرار أو حساب في logic.js
// shortcut: الصلاحيات هنا داخل المتصفح للعرض، ومع مستخدمين حقيقيين لازم تتنفذ نفس القواعد على خادم مع تسجيل دخول.
(() => {
  const E = ERP, KEY = 'erp-view-1', $ = (s, r = document) => r.querySelector(s), app = $('#app'), dlg = $('#dlg'), toastBox = $('#toast');
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const VIEW = { home: 'اليوم', orders: 'الطلبات', stock: 'المخزون', purchases: 'الشراء', invoices: 'الفواتير', leaves: 'الإجازات', log: 'سجل الحركة' };
  const KIND = { o: 'orders', p: 'purchases', i: 'invoices', l: 'leaves', x: 'stock' };
  const LABEL = { createOrder: 'طلب جديد', cancelOrder: 'إلغاء الطلب', tellCustomer: 'بلّغت العميل', deliver: 'سلّم للعميل', receive: 'استلم البضاعة', requestPurchase: 'اطلب شراء', resubmit: 'عدّل وأرسل', dropPurchase: 'ألغِ الطلب', approvePurchase: 'اعتمد', returnPurchase: 'رجّعه', pay: 'سجّل الدفع', chaseInvoice: 'كلّمت العميل', requestLeave: 'طلب إجازة', approveLeave: 'وافق', rejectLeave: 'ارفض' };
  const STATE = {
    waiting: ['wait', 'ينتظر بضاعة'], ready: ['go', 'جاهز للتسليم'], delivered: ['wait', 'ينتظر الدفع'], closed: ['done', 'مقفل'], cancelled: ['', 'ملغي'],
    pending: ['wait', 'ينتظر الموافقة'], returned: ['bad', 'مرجّع للتعديل'], approved: ['go', 'في الطريق'], received: ['done', 'وصل المستودع'], dropped: ['', 'ملغي'],
  };
  const st = s => `<span class="st ${s[0]}">${s[1]}</span>`;

  // ---- الحفظ: لو المتصفح يمنع التخزين نكمل من الذاكرة ----
  let mem = null;
  const load = () => {
    let d = mem;
    try { d = JSON.parse(localStorage.getItem(KEY)) || mem; } catch (e) { /* نكمل من الذاكرة */ }
    return d && E.valid(d.S) && E.ROLES[d.role] ? d : { S: E.seed(), role: 'owner' };
  };
  const save = () => { mem = { S, role }; try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { /* نكمل من الذاكرة */ } };
  let { S, role } = load(), view = 'home', sel = null, key = 0;

  // ---- عرض القيم ----
  const M = h => `<span class="n">${E.money(h)} ر.س</span>`;
  const dfmt = o => { const f = new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', o); return t => f.format(new Date(t)); };
  const dShort = dfmt({ day: 'numeric', month: 'long' }), dLong = dfmt({ weekday: 'long', day: 'numeric', month: 'long' }), dTime = dfmt({ day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' });
  const dIso = s => dShort(new Date(s + 'T12:00').getTime());
  const midnight = t => new Date(t).setHours(0, 0, 0, 0);
  const daysAgo = t => Math.round((midnight(Date.now()) - midnight(t)) / E.DAY);
  const since = t => { const n = daysAgo(t); return n <= 0 ? 'اليوم' : n === 1 ? 'من أمس' : 'من ' + E.days(n); };
  const who = w => w === 'system' ? 'النظام' : w === 'supplier' ? 'المورّد' : E.ROLES[w];
  const orderSum = o => E.totals(o.lines);
  const seesView = v => E.VIEWS[role].includes(v);
  const price = () => E.SEES_PRICE.includes(role), cost = () => E.SEES_COST.includes(role);
  const itemName = id => E.item(S, id).name;
  const lineText = o => o.lines.map(l => `${l.qty} ${E.item(S, l.item).unit} ${itemName(l.item)}`).join(' + ');
  const canSee = id => id[0] === 'l' ? E.leavesFor(S, role).some(l => l.id === id) : seesView(KIND[id[0]]);
  const ref = (id, label) => canSee(id) ? `<button class="link" data-open="${esc(id)}">${esc(label || E.name(id))}</button>` : `<b>${esc(label || E.name(id))}</b>`;
  const dueText = v => {
    if (v.paidAt) return st(['done', 'مدفوعة']);
    const n = -daysAgo(v.due);
    return E.isLate(v, Date.now()) ? st(['bad', n < 0 ? 'متأخرة ' + E.days(-n) : 'متأخرة من اليوم']) : st(['wait', n <= 0 ? 'تستحق اليوم' : 'باقي لها ' + E.days(n)]);
  };
  const leaveState = l => ({ pending: st(STATE.pending), approved: st(['done', 'موافق عليها']), rejected: st(['bad', 'مرفوضة']) }[l.status]);
  const btn = (a, id, primary) => `<button class="btn ${primary ? 'p' : ''}" data-act="${a}" data-id="${esc(id)}">${LABEL[a]}</button>`;
  const btns = (d, skip) => { const a = E.actions(S, role, d, Date.now()).filter(x => x !== skip); return a.length ? `<div class="btns">${a.map((x, i) => btn(x, d.id, !i && x !== 'cancelOrder')).join('')}</div>` : ''; };

  const track = o => {
    const s = E.orderState(o), at = { waiting: 1, ready: 2, delivered: 3, closed: 4 }[s] || 0;
    if (s === 'cancelled') return st(STATE.cancelled);
    return `<ol class="track">${['الطلب', 'البضاعة', 'التسليم', 'الدفع'].map((t, i) => `<li class="${i < at ? 'd' : i === at ? 'c' : ''}">${t}${i < at ? '<span class="vh"> تم</span>' : i === at ? '<span class="vh"> الآن</span>' : ''}</li>`).join('')}</ol>`;
  };

  // cols: [العنوان، دالة الخلية، الكلاس]. k = بدون عنوان في الجوال، w = سطر كامل، x = يختفي لما تنفتح التفاصيل، hide-m = يختفي في الجوال
  const table = (cols, rows, empty) => rows.length ? `<div class="sheet"><table class="list" role="table"><thead><tr>${cols.map(c => `<th class="${c[2] || ''}">${c[0]}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr role="row" class="${sel === (r.unit ? 'x' + r.id : r.id) ? 'on' : ''}" ${r.at || r.unit ? `data-row="${r.unit ? 'x' + r.id : r.id}"` : ''}>${cols.map(c => `<td role="cell" class="${c[2] || ''}" data-h="${c[0]}">${c[1](r)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : `<div class="sheet none">${empty}</div>`;
  const openFirst = (list, open) => list.slice().sort((a, b) => open(b) - open(a) || b.at - a.at);

  // ---- اليوم ----
  const taskText = t => {
    if (t.item) { const i = E.item(S, t.item), k = E.stock(S, t.item); return [ref('x' + i.id, `${i.name} قرّب يخلص`), `المتاح ${k.free} والحد الأدنى ${i.min}، وما فيه طلب شراء.`]; }
    const d = E.doc(S, t.id), s = d.status;
    if (t.id[0] === 'p') {
      const i = E.item(S, d.item), what = `${d.qty - d.received} ${i.unit} ${i.name}`;
      if (s === 'pending') return [ref(d.id, `شراء ${what}`), `${M(d.qty * d.cost)} · ${esc(d.why)}`];
      if (s === 'returned') return [ref(d.id, `صاحب المنشأة رجّع شراء ${i.name}`), `السبب: ${esc(d.reason)}`];
      return [ref(d.id, `بضاعة جاية: ${what}`), `معتمد ${since(d.since)}. استلمها لما توصل.`];
    }
    if (t.id[0] === 'o') return E.orderState(d) === 'ready' ? [ref(d.id, `جهّز وسلّم ${E.name(d.id)} · ${d.customer}`), esc(lineText(d))] : [ref(d.id, `${E.name(d.id)} · ${d.customer} ينتظر بضاعة`), `واقف عند ${who(E.holder(S, d))}. ${d.told ? 'العميل عنده خبر.' : 'بلّغ العميل إنه بيتأخر.'}`];
    if (t.id[0] === 'i') return [ref(d.id, `${E.name(d.id)} · ${d.customer}`), `${M(d.total)} · ${dueText(d)}${d.chased ? ` · كلّمتوه ${since(d.chased)}` : ''}`];
    return [ref(d.id, `إجازة ${E.staff(S, d.staff).name}`), `${E.days(d.days)} من ${dIso(d.from)} إلى ${dIso(d.to)}${E.clash(S, d) ? ' · <span class="red">زميله غايب في نفس الأيام</span>' : ''}`];
  };
  const taskLi = t => { const [a, b] = taskText(t); return `<li><div>${a}<p>${b}${t.id && t.id[0] !== 'i' ? ` <span class="n">· ${since(t.since)}</span>` : ''}</p></div>${t.item ? `<div class="btns">${btn('requestPurchase', t.item, true)}</div>` : btns(E.doc(S, t.id), 'cancelOrder')}</li>`; };
  const seesLog = l => canSee(l.refs[0]);
  const home = () => {
    const all = E.tasks(S, role, Date.now()), now = all.filter(t => t.now), soon = all.filter(t => !t.now);
    const auto = S.log.filter(l => l.who === 'system' && seesLog(l)).slice(-6).reverse(), live = S.orders.filter(o => ['open', 'delivered'].includes(o.status));
    const mine = role === 'hr' ? [] : S.leaves.filter(l => l.staff === E.SELF[role]).slice(-1);
    return `<div class="head"><div><h1 tabindex="-1">${now.length ? `وش يحتاجك اليوم؟ <mark>${now.length === 1 ? 'شي واحد' : now.length === 2 ? 'شيئين' : now.length + (now.length > 10 ? ' شي' : ' أشياء')}</mark>` : 'ما فيه شي ينتظرك اليوم'}</h1><p>${dLong(Date.now())}</p></div>${role === 'sales' ? '<button class="btn p" data-act="createOrder">طلب جديد</button>' : ''}</div>
    <div class="home"><div>
      <div class="sheet">${now.length ? `<ul class="tasks">${now.map(taskLi).join('')}</ul>` : '<p class="none">خلصت اللي عندك. أي شي جديد يوصلك هنا.</p>'}</div>
      ${soon.length ? `<h2 class="sub">${role === 'warehouse' ? 'في الطريق لك' : role === 'accounting' ? 'لسا ما تأخرت' : 'تحت المتابعة'}</h2><div class="sheet"><ul class="tasks">${soon.map(taskLi).join('')}</ul></div>` : ''}
      ${role === 'owner' || role === 'sales' ? `<h2 class="sub">كل طلب وين واقف</h2>${ordersTable(openFirst(live, () => 0).reverse(), true)}` : ''}
    </div><div>
      ${auto.length ? `<div class="sheet auto"><h2>سوّاها النظام عنكم</h2><ul>${auto.map(l => `<li>${esc(l.what)}<time>${dTime(l.at)}</time></li>`).join('')}</ul></div>` : ''}
      ${role === 'hr' ? balances() : ''}
      ${mine.map(l => `<div class="sheet auto" style="margin-top:20px"><h2>إجازتك</h2><p>${E.days(l.days)} من ${dIso(l.from)}: ${leaveState(l)}</p>${ref(l.id, 'التفاصيل')}</div>`).join('')}
    </div></div>`;
  };
  const balances = () => `<div class="sheet auto"><h2>رصيد الإجازات</h2><table><tbody>${S.staff.map(p => `<tr><td style="padding-inline:0">${esc(p.name)}</td><td style="text-align:end;padding-inline:0">${E.days(p.balance)}</td></tr>`).join('')}</tbody></table></div>`;

  // ---- القوائم ----
  const ordersTable = (rows, short) => table([
    ['الطلب', o => ref(o.id), 'k'], ['العميل', o => esc(o.customer), 'k'],
    ...(price() && !short ? [['المبلغ', o => M(orderSum(o).total), 'x']] : []),
    ['المسار', track, 'w'], ['واقف عند', o => { const h = E.holder(S, o); return h ? (h === role ? '<mark>عندك</mark>' : who(h)) : '-'; }], ['من متى', o => since(o.since), 'x k'],
  ], rows, 'ما فيه طلبات.');
  const LISTS = {
    orders: () => ordersTable(openFirst(S.orders, o => ['open', 'delivered'].includes(o.status))),
    stock: () => table([
      ['الصنف', i => ref('x' + i.id, i.name), 'k'], ['الحالة', i => { const k = E.stock(S, i.id); return k.missing ? st(['bad', `ناقص ${k.missing}`]) : k.low ? st(['bad', 'تحت الحد']) : st(['done', 'متوفر']); }, 'k'],
      ['المتاح للبيع', i => `<b>${E.stock(S, i.id).free}</b> ${i.unit}`], ['في المستودع', i => i.onHand, 'x hide-m'], ['محجوز', i => E.stock(S, i.id).reserved], ['مطلوب شراؤه', i => E.stock(S, i.id).incoming || '-'], ['الحد الأدنى', i => i.min, 'x hide-m'],
      ...(price() ? [['سعر البيع', i => M(i.price), 'x hide-m']] : []), ...(cost() ? [['التكلفة', i => M(i.cost), 'x hide-m']] : []),
    ], S.items, ''),
    purchases: () => table([
      ['الطلب', p => ref(p.id), 'k'], ['الحالة', p => st(STATE[p.status]), 'k'], ['الصنف', p => itemName(p.item), 'w'], ['الكمية', p => p.received && p.received < p.qty ? `${p.received} من ${p.qty}` : p.qty],
      ['التكلفة', p => M(p.qty * p.cost)], ['السبب', p => esc(p.why), 'x w'], ['من متى', p => since(p.since), 'x hide-m'],
    ], openFirst(S.purchases, p => ['pending', 'returned', 'approved'].includes(p.status)), 'ما فيه طلبات شراء.'),
    invoices: () => table([
      ['الفاتورة', v => ref(v.id), 'k'], ['الحالة', dueText, 'k'], ['العميل', v => esc(v.customer), 'k'], ['المبلغ', v => M(v.total), 'k'], ['الطلب', v => E.name(v.order), 'x hide-m'], ['صدرت', v => dShort(v.at), 'x hide-m'], ['الاستحقاق', v => dShort(v.due), 'x hide-m'],
    ], openFirst(S.invoices, v => !v.paidAt), 'ما فيه فواتير.'),
    leaves: () => table([
      ['الطلب', l => ref(l.id), 'k'], ['الحالة', leaveState, 'k'], ['الموظف', l => esc(E.staff(S, l.staff).name), 'k'], ['المدة', l => E.days(l.days), 'k'], ['من', l => dIso(l.from)], ['إلى', l => dIso(l.to)],
    ], openFirst(E.leavesFor(S, role), l => l.status === 'pending'), 'ما فيه طلبات إجازة.'),
    log: () => table([['الوقت', l => `<span class="n">${dTime(l.at)}</span>`, 'k'], ['مين', l => l.who === 'system' ? '<span class="mute">النظام</span>' : `<b>${who(l.who)}</b>`, 'k'], ['وش صار', l => esc(l.what), 'w'], ['', l => ref(l.refs[0], 'افتح'), 'k hide-m']],
      S.log.slice().reverse().map(l => ({ who: l.who, what: l.what, refs: l.refs, at: l.at, id: l.refs[0] })), 'السجل فاضي.'),
  };
  const newBtn = () => {
    const a = { orders: 'createOrder', leaves: 'requestLeave' }[view];
    return a && E.can(role, a) ? `<button class="btn p" data-act="${a}">${LABEL[a]}</button>` : '';
  };

  // ---- التفاصيل ----
  const kv = rows => `<dl class="kv">${rows.filter(Boolean).map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`;
  const nowBox = d => {
    const h = E.holder(S, d), b = btns(d);
    if (!h && !b) return '';
    const mine = h === role, short = d.id[0] === 'o' && E.orderState(d) === 'waiting' ? d.lines.filter(l => l.reserved < l.qty).map(l => l.item) : [];
    const block = S.purchases.find(p => short.includes(p.item) && E.holder(S, p) === h);
    return `<div class="now ${mine ? 'you' : ''}">${mine ? '<b>الخطوة الجاية عندك</b>' : `<b>واقف عند ${who(h)}</b>`} <span class="mute">· ${since(d.since)}</span>${block ? `<p>ينتظر ${ref(block.id)}: ${itemName(block.item)}</p>` : ''}${b}</div>`;
  };
  const hist = id => { const h = S.log.filter(l => l.refs.includes(id) && seesLog(l)).reverse(); return h.length ? `<h3>وش صار</h3><ul class="hist">${h.map(l => `<li>${esc(l.what)}<span>${who(l.who)} · ${dTime(l.at)}</span></li>`).join('')}</ul>` : ''; };
  const sums = t => `<dl class="kv sum"><dt>قبل الضريبة</dt><dd>${M(t.sub)}</dd><dt>ضريبة ${E.VAT}%</dt><dd>${M(t.vat)}</dd><dt class="t">الإجمالي</dt><dd class="t">${M(t.total)}</dd></dl>`;
  const DETAIL = {
    o: o => {
      const open = o.status === 'open', rel = S.purchases.filter(p => p.forOrder === o.id || (E.orderState(o) === 'waiting' && ['pending', 'returned', 'approved'].includes(p.status) && o.lines.some(l => l.item === p.item && l.reserved < l.qty)));
      return `${track(o)}${nowBox(o)}${o.reason ? `<p>سبب الإلغاء: ${esc(o.reason)}</p>` : ''}
      <table><thead><tr><th>الصنف</th><th>الكمية</th>${open ? '<th>محجوز</th>' : ''}${price() ? '<th>المبلغ</th>' : ''}</tr></thead><tbody>${o.lines.map(l => `<tr><td>${itemName(l.item)}</td><td class="n">${l.qty} ${E.item(S, l.item).unit}</td>${open ? `<td class="${l.reserved < l.qty ? 'red' : 'green'}"><b>${l.reserved}</b></td>` : ''}${price() ? `<td>${M(l.qty * l.price)}</td>` : ''}</tr>`).join('')}</tbody></table>
      ${price() ? sums(orderSum(o)) : ''}
      ${rel.length || o.invoice ? `<h3>مرتبط بالطلب</h3>${kv([...rel.map(p => [ref(p.id), st(STATE[p.status])]), o.invoice && [ref(o.invoice), price() ? dueText(E.doc(S, o.invoice)) : ''] ])}` : ''}`;
    },
    p: p => {
      const i = E.item(S, p.item), k = E.stock(S, p.item);
      return `${nowBox(p)}${p.status === 'returned' ? `<p class="red"><b>سبب الإرجاع:</b> ${esc(p.reason)}</p>` : ''}${kv([['الصنف', i.name], ['الكمية', `${p.qty} ${i.unit}`], p.received && ['وصل منها', p.received], ['سعر الوحدة', M(p.cost)], ['التكلفة', M(p.cost * p.qty)], ['ليش انطلب', esc(p.why)], p.forOrder && ['بسبب', ref(p.forOrder)]])}
      <h3>وضع الصنف الحين</h3>${kv([['في المستودع', k.onHand], ['محجوز لعملاء', k.reserved], k.missing && ['ناقص لعملاء', `<span class="red">${k.missing}</span>`], ['الحد الأدنى', i.min]])}`;
    },
    i: v => `${nowBox(v)}<div class="paper"><div class="t0"><span>فاتورة عرض</span><span>${v.id.slice(1)}</span></div>${kv([['من', 'سدرة الميناء للتجارة'], ['إلى', esc(v.customer)], ['التاريخ', dShort(v.at)], ['الاستحقاق', dShort(v.due)]])}
      <table style="margin-top:10px"><thead><tr><th>الصنف</th><th>الكمية</th><th>السعر</th><th>المبلغ</th></tr></thead><tbody>${v.lines.map(l => `<tr><td>${esc(l.name)}</td><td>${l.qty}</td><td>${E.money(l.price)}</td><td>${E.money(l.qty * l.price)}</td></tr>`).join('')}</tbody></table>${sums(v)}</div>
      ${kv([['الطلب', ref(v.order)], ['الحالة', dueText(v)], v.paidAt && ['طريقة الدفع', v.method], v.chased && !v.paidAt && ['آخر متابعة', since(v.chased)]])}`,
    l: l => {
      const p = E.staff(S, l.staff), c = E.clash(S, l);
      return `${nowBox(l)}${c && l.status === 'pending' ? `<p class="red"><b>انتبه:</b> ${esc(E.staff(S, c.staff).name)} غايب من ${dIso(c.from)} إلى ${dIso(c.to)}، وهم في نفس القسم.</p>` : ''}${l.reason ? `<p class="red"><b>سبب الرفض:</b> ${esc(l.reason)}</p>` : ''}${kv([['الموظف', esc(p.name)], ['المدة', E.days(l.days)], ['من', dIso(l.from)], ['إلى', dIso(l.to)], l.note && ['ملاحظة', esc(l.note)], ['الرصيد الحالي', E.days(p.balance)], l.status === 'pending' && ['الرصيد لو انوافق', E.days(p.balance - l.days)]])}`;
    },
    x: i => {
      const k = E.stock(S, i.id), os = S.orders.filter(o => o.status === 'open' && o.lines.some(l => l.item === i.id)), ps = S.purchases.filter(p => p.item === i.id && ['pending', 'returned', 'approved'].includes(p.status));
      return `${kv([['المتاح للبيع', `<span class="${k.low ? 'red' : 'green'}">${k.free} ${i.unit}</span>`], ['في المستودع', k.onHand], ['محجوز', k.reserved], k.missing && ['ناقص لعملاء', `<span class="red">${k.missing}</span>`], ['الحد الأدنى', i.min], price() && ['سعر البيع', M(i.price)], cost() && ['التكلفة', M(i.cost)]])}
      ${!ps.length && E.can(role, 'requestPurchase') ? `<div class="now">${btn('requestPurchase', i.id, true)}</div>` : ''}
      ${os.length ? `<h3>طلبات تحتاجه</h3>${kv(os.map(o => { const l = o.lines.find(x => x.item === i.id); return [ref(o.id), `محجوز ${l.reserved} من ${l.qty}`]; }))}` : ''}${ps.length ? `<h3>طلبات شراء مفتوحة</h3>${kv(ps.map(p => [ref(p.id), `${p.qty - p.received} · ${st(STATE[p.status])}`]))}` : ''}`;
    },
  };
  const find = id => id && (id[0] === 'x' ? S.items.find(i => i.id === id.slice(1)) : E.doc(S, id));
  const detail = () => {
    const d = find(sel);
    if (!d || !canSee(sel)) return '';
    const title = sel[0] === 'x' ? d.name : E.name(d.id), sub = sel[0] === 'o' || sel[0] === 'i' ? d.customer : '';
    return `<div><button class="link back" data-view="${view}">رجوع للقائمة</button><section class="detail" aria-label="${esc(title)}"><header><div><h2 tabindex="-1">${esc(title)}</h2>${sub ? `<p class="mute">${esc(sub)}</p>` : ''}</div><button class="btn hide-m" data-view="${view}">إغلاق</button></header>${DETAIL[sel[0]](d)}${sel[0] === 'x' ? '' : hist(d.id)}</section></div>`;
  };

  // ---- الشاشة ----
  const render = focus => {
    if (!seesView(view)) { view = 'home'; sel = null; }
    const vs = E.VIEWS[role], few = vs.length <= 5, det = view === 'home' ? '' : detail();
    const tab = (v, far) => `<button data-view="${v}" class="${far ? 'far' : ''}" ${v === view ? 'aria-current="page"' : ''}>${VIEW[v]}</button>`;
    app.innerHTML = `<header class="top"><div class="wrap"><div class="id"><b>نظام المنشأة</b><span>سدرة الميناء للتجارة</span></div>
      <div class="roles" role="group" aria-label="الشاشة حسب الدور"><span>شاشة:</span>${Object.keys(E.ROLES).map(r => { const n = E.tasks(S, r, Date.now()).filter(t => t.now).length; return `<button data-role="${r}" aria-pressed="${r === role}">${E.ROLES[r]}${n ? `<i>${n}<span class="vh"> تنتظر</span></i>` : ''}</button>`; }).join('')}</div>
      <label class="role-pick"><span class="vh">الشاشة حسب الدور</span><select id="role">${Object.keys(E.ROLES).map(r => `<option value="${r}" ${r === role ? 'selected' : ''}>${E.ROLES[r]}</option>`).join('')}</select></label></div></header>
      <nav class="nav" aria-label="الأقسام"><div class="wrap">${vs.map((v, i) => tab(v, !few && i > 3)).join('')}<button class="reset" data-reset>رجّع البيانات</button>
      <details><summary class="${!few && vs.indexOf(view) > 3 ? 'cur' : ''}">المزيد</summary><div>${few ? '' : vs.slice(4).map(v => tab(v)).join('')}<button data-reset>رجّع البيانات</button></div></details></div></nav>
      <main class="wrap">${view === 'home' ? home() : `<div class="head ${det ? 'hide-m' : ''}"><h1 tabindex="-1">${VIEW[view]}</h1><input class="find" type="search" placeholder="ابحث في القائمة" aria-label="ابحث في القائمة">${newBtn()}</div>${det ? `<div class="split">${LISTS[view]()}${det}</div>` : LISTS[view]()}`}</main>`;
    if (focus) { const h = $('.detail h2') || $('h1'); h.focus({ preventScroll: true }); }
  };
  const go = (v, id, push = true) => {
    view = v; sel = id || null;
    if (push) try { history.pushState({ v, id: sel, role }, '', '#' + v); } catch (e) { /* داخل إطار مقيّد */ }
    render(true);
    if (!sel || innerWidth <= 900) scrollTo(0, 0);
  };
  const setRole = (r, v, id) => { role = r; save(); toastBox.innerHTML = ''; go(v || 'home', id); };

  const toast = (html, extra = '') => { toastBox.innerHTML = `<div>${html}<div class="btns">${extra}<button class="btn q" data-hide>تمام</button></div></div>`; };
  const run = (action, data) => {
    const r = E.act(S, role, action, data, Date.now());
    if (!r.ok) { const e = dlg.open && $('.err', dlg); if (e) e.textContent = r.error; else { toast(`<p>${esc(r.error)}</p>`); render(); } return; }
    S = r.state; save(); quiet = Date.now() + 500;
    if (dlg.open) dlg.close();
    if (action === 'createOrder' || action === 'requestLeave') go(KIND[r.id[0]], r.id); else render(true);
    const to = r.next === 'supplier' ? 'warehouse' : r.next, n = to && to !== role ? to : null;
    toast(`<ul>${r.did.map((l, i) => `<li>${i ? '' : '<b>'}${l.who === 'system' ? 'النظام ' : 'تم: '}${esc(l.what)}${i ? '' : '</b>'}</li>`).join('')}</ul>`, n ? `<button class="btn" data-role="${n}">الخطوة الجاية عند ${E.ROLES[n]}</button>` : '');
  };

  // ---- النوافذ ----
  const field = (n, label, attrs = '', val = '') => `<label class="f"><span>${label}</span><input name="${n}" autocomplete="off" value="${esc(val)}" ${attrs}></label>`;
  const choose = (n, label, opts) => `<label class="f"><span>${label}</span><select name="${n}">${opts.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join('')}</select></label>`;
  const NUM = 'inputmode="numeric" maxlength="7"';
  const why = label => field('reason', label, 'maxlength="200"');
  const FORM = {
    deliver: o => ['تأكيد تسليم ' + E.name(o.id), `<p>${esc(lineText(o))}<br>للعميل ${esc(o.customer)}. الكمية تنخصم من المخزون وتصدر الفاتورة مباشرة.</p>`],
    receive: p => ['كم وصل من ' + itemName(p.item) + '؟', field('qty', `الكمية المستلمة (المتوقع ${p.qty - p.received})`, NUM, p.qty - p.received) + '<p class="sm mute">لو وصل أقل، اكتب اللي وصل والباقي يظل مفتوح.</p>'],
    requestPurchase: i => ['شراء ' + i.name, field('qty', `الكمية (${i.unit})`, NUM, i.lot)],
    returnPurchase: p => ['إرجاع ' + E.name(p.id), why('وش المطلوب تعديله؟')],
    resubmit: p => ['تعديل ' + E.name(p.id), `<p class="red">${esc(p.reason)}</p>` + field('qty', 'الكمية الجديدة', NUM, p.qty)],
    dropPurchase: p => ['إلغاء ' + E.name(p.id) + '؟', `<p>${p.qty} ${E.item(S, p.item).unit} ${itemName(p.item)}. تقدر ترفع طلب جديد بعدين.</p>`],
    cancelOrder: o => ['إلغاء ' + E.name(o.id), '<p>البضاعة المحجوزة ترجع وتروح للطلب اللي بعده.</p>' + why('سبب الإلغاء')],
    pay: v => ['تسجيل دفع ' + E.name(v.id), `<p>${esc(v.customer)}<br><b style="font-size:22px">${M(v.total)}</b></p>` + choose('method', 'طريقة الدفع', E.METHODS.map(m => [m, m]))],
    rejectLeave: l => ['رفض ' + E.name(l.id), why('السبب')],
    requestLeave: () => ['طلب إجازة', (role === 'hr' ? choose('staff', 'الموظف', S.staff.slice().sort((a, b) => (b.id === E.SELF.hr) - (a.id === E.SELF.hr)).map(p => [p.id, `${p.name} (رصيده ${E.days(p.balance)})`])) : `<p>رصيدك ${E.days(E.staff(S, E.SELF[role]).balance)}</p>`) + `<div class="two">${field('from', 'من', `type="date" min="${E.iso(Date.now())}"`)}${field('to', 'إلى', `type="date" min="${E.iso(Date.now())}"`)}</div>` + field('note', 'ملاحظة (اختياري)', 'maxlength="200"')],
  };
  const row = () => `<div class="ln"><select aria-label="الصنف">${S.items.map(i => `<option value="${i.id}">${i.name}</option>`).join('')}</select><input aria-label="الكمية" placeholder="الكمية" ${NUM}><button class="btn" data-del aria-label="احذف الصنف">×</button><p></p></div>`;
  const lines = () => [...dlg.querySelectorAll('.ln')].map(l => ({ el: l, item: $('select', l).value, qty: $('input', l).value }));
  const preview = () => {
    let sum = [];
    lines().forEach(l => {
      const i = E.item(S, l.item), q = E.toInt(l.qty), free = E.stock(S, i.id).free;
      if (q > 0) sum.push({ qty: q, price: i.price });
      $('p', l.el).innerHTML = `المتاح ${free} ${i.unit} · ${M(i.price)}${q > free ? ` · <b class="red">ناقص ${q - free}، والنظام يطلب شراءها عنك</b>` : ''}`;
    });
    $('#sum').innerHTML = sums(E.totals(sum));
    $('[data-add]').hidden = lines().length >= S.items.length;
  };
  const show = (title, body, ok, wide) => {
    dlg.className = wide ? 'wide' : '';
    dlg.innerHTML = `<div class="dl"><h2 id="dlg-t">${title}</h2>${body}<p class="err" role="alert"></p><div class="btns"><button class="btn p" data-ok>${ok}</button><button class="btn" data-close>رجوع</button></div></div>`;
    key = Date.now() + '-' + Math.random();
    if (!dlg.open) dlg.showModal();
    const f = $('input,select', dlg) || $('[data-ok]', dlg); f.focus(); if (f.select && f.type !== 'date') f.select();
  };
  let submit = null, quiet = 0; // quiet: الضغطة الثانية السريعة ما تصيب زر طلع مكان الأول
  const ask = (action, id) => {
    toastBox.innerHTML = '';
    if (action === 'createOrder') {
      show('طلب جديد', field('customer', 'العميل', 'maxlength="80" list="cs"') + `<datalist id="cs">${[...new Set(S.orders.map(o => o.customer))].map(c => `<option value="${esc(c)}">`).join('')}</datalist><div id="lines" style="margin-top:12px">${row()}</div><button class="link" data-add>أضف صنف ثاني</button><div id="sum"></div>`, 'احفظ الطلب', true);
      submit = () => run(action, { key, customer: $('[name=customer]', dlg).value, lines: lines().map(l => ({ item: l.item, qty: l.qty })) });
      return preview();
    }
    const d = action === 'requestPurchase' ? E.item(S, id) : id && E.doc(S, id);
    if (!FORM[action]) return run(action, action === 'approvePurchase' ? { id, qty: d.qty } : { id });
    const [title, body] = FORM[action](d);
    show(esc(title), body, action === 'requestLeave' ? 'أرسل الطلب' : LABEL[action]);
    submit = () => { const data = { key, id, item: id }; dlg.querySelectorAll('[name]').forEach(e => { data[e.name] = e.value; }); run(action, data); };
  };
  const reset = () => {
    show('ترجيع البيانات؟', '<p>كل اللي سجّلته ينمسح ويرجع النظام مثل أول ما فتحته. البيانات محفوظة في هذا المتصفح فقط.</p>', 'رجّع البيانات');
    submit = () => { S = E.seed(); save(); dlg.close(); toastBox.innerHTML = ''; go('home'); };
  };

  document.addEventListener('click', e => {
    const t = e.target.closest('button,[data-row]');
    const more = $('.nav details[open]'); if (more && !e.target.closest('details')) more.open = false;
    if (!t || (e.detail && Date.now() < quiet)) return;
    const d = t.dataset;
    if ('ok' in d) return dlg.open && submit();
    if ('close' in d) return dlg.close();
    if ('add' in d) { $('#lines').insertAdjacentHTML('beforeend', row()); const used = lines().map(l => l.item), l = dlg.querySelector('.ln:last-child select'), free = S.items.find(i => !used.slice(0, -1).includes(i.id)); if (free) l.value = free.id; preview(); return l.focus(); }
    if ('del' in d) { if (lines().length > 1) { t.closest('.ln').remove(); preview(); $('.ln select', dlg).focus(); } return; }
    if ('hide' in d) { toastBox.innerHTML = ''; return; }
    if ('reset' in d) return reset();
    if (d.act) return ask(d.act, d.id);
    if (d.role) return setRole(d.role);
    if (d.view) return go(d.view);
    const id = d.open || d.row;
    if (id && canSee(id)) go(view === 'log' && d.row ? 'log' : KIND[id[0]], id);
  });
  dlg.addEventListener('input', () => { if ($('#lines')) preview(); });
  dlg.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT' && !e.repeat) { e.preventDefault(); submit(); } });
  app.addEventListener('input', e => {
    if (!e.target.matches('.find')) return;
    const q = e.target.value.trim(); app.querySelectorAll('tbody tr[data-row]').forEach(r => { r.hidden = !r.textContent.includes(q); });
  });
  app.addEventListener('change', e => { if (e.target.id === 'role') setRole(e.target.value); });
  addEventListener('popstate', e => { const s = e.state; if (dlg.open) dlg.close(); go(s ? s.v : start(), s && s.id, false); });
  // تبويب ثاني غيّر البيانات
  addEventListener('storage', e => { if (e.key === KEY) { ({ S, role } = load()); mem = null; if (dlg.open) dlg.close(); render(); } });
  const start = () => { const h = location.hash.slice(1); return VIEW[h] ? h : 'home'; };
  view = start(); render();
})();
