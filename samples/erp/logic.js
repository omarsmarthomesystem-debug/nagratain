// قواعد النظام فقط، بدون أي شاشة. المبالغ كلها بالهللة كأعداد صحيحة.
const ERP = (() => {
  const DAY = 864e5, VAT = 15, DUE_DAYS = 7, CHASE_DAYS = 2;
  const ROLES = { owner: 'صاحب المنشأة', sales: 'المبيعات', warehouse: 'المستودع', accounting: 'المحاسبة', hr: 'الموارد البشرية' };
  const VIEWS = {
    owner: ['home', 'orders', 'stock', 'purchases', 'invoices', 'leaves', 'log'],
    sales: ['home', 'orders', 'stock', 'invoices', 'leaves'],
    warehouse: ['home', 'orders', 'stock', 'purchases', 'leaves'],
    accounting: ['home', 'invoices', 'orders', 'purchases', 'leaves'],
    hr: ['home', 'leaves'],
  };
  const CAN = {
    createOrder: ['sales', 'owner'], cancelOrder: ['sales', 'owner'], tellCustomer: ['sales'],
    deliver: ['warehouse'], receive: ['warehouse'], requestPurchase: ['warehouse'], resubmit: ['warehouse'], dropPurchase: ['warehouse'],
    approvePurchase: ['owner'], returnPurchase: ['owner'],
    pay: ['accounting'], chaseInvoice: ['accounting'],
    requestLeave: ['sales', 'warehouse', 'accounting', 'hr'], approveLeave: ['hr', 'owner'], rejectLeave: ['hr', 'owner'],
  };
  const SEES_PRICE = ['owner', 'sales', 'accounting'], SEES_COST = ['owner', 'warehouse', 'accounting'];
  const SELF = { sales: 's1', warehouse: 's3', accounting: 's5', hr: 's6' };
  const METHODS = ['تحويل بنكي', 'شبكة', 'نقد'];

  const fail = m => { const e = new Error(m); e.rule = true; throw e; };
  const can = (role, action) => (CAN[action] || []).includes(role);
  const text = (v, max) => String(v == null ? '' : v).trim().slice(0, max);
  // يقبل الأرقام العربية ٠-٩ والإنجليزية
  const toInt = v => {
    const s = String(v == null ? '' : v).trim().replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
    return /^\d{1,7}$/.test(s) ? Number(s) : NaN;
  };
  const qtyOf = (v, max = 9999) => {
    const n = toInt(v);
    if (!(n >= 1)) fail('اكتب كمية صحيحة، أقلها 1.');
    if (n > max) fail(`الكمية أكبر من المسموح (${max}).`);
    return n;
  };
  const vatOf = sub => Math.floor((sub * VAT + 50) / 100);
  const totals = lines => {
    const sub = lines.reduce((t, l) => t + l.qty * l.price, 0), vat = vatOf(sub);
    return { sub, vat, total: sub + vat };
  };
  const money = h => {
    const s = String(Math.abs(h)).padStart(3, '0');
    return (h < 0 ? '-' : '') + s.slice(0, -2).replace(/\B(?=(\d{3})+$)/g, ',') + '.' + s.slice(-2);
  };
  const days = n => n === 1 ? 'يوم واحد' : n === 2 ? 'يومين' : n % 100 >= 3 && n % 100 <= 10 ? `${n} أيام` : `${n} يوم`;
  const iso = t => { const d = new Date(t), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
  const isoDay = s => {
    const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ''), t = m ? Date.UTC(+m[1], m[2] - 1, +m[3]) : NaN;
    return new Date(t).getTime() === t && new Date(t).toISOString().slice(0, 10) === s ? t / DAY : fail('اختر تاريخ صحيح.');
  };

  const LIST = { o: 'orders', p: 'purchases', i: 'invoices', l: 'leaves' };
  const WORD = { o: 'طلب', p: 'شراء', i: 'فاتورة', l: 'إجازة' };
  const name = id => `${WORD[id[0]]} ${id.slice(1)}`;
  const doc = (S, id) => ((S[LIST[String(id)[0]]] || []).find(x => x.id === id));
  const need = (S, id, kind) => (String(id)[0] === kind && doc(S, id)) || fail('ما لقينا هذا السجل.');
  const item = (S, id) => S.items.find(x => x.id === id) || fail('اختر صنف من القائمة.');
  const staff = (S, id) => S.staff.find(x => x.id === id) || fail('اختر موظف من القائمة.');

  // ---- المخزون ----
  const openLines = (S, itemId) => S.orders.filter(o => o.status === 'open').reduce((a, o) => a.concat(o.lines.filter(l => l.item === itemId)), []);
  const OPEN_P = ['pending', 'returned', 'approved'];
  const stock = (S, itemId) => {
    const it = item(S, itemId), lines = openLines(S, itemId);
    const reserved = lines.reduce((t, l) => t + l.reserved, 0), wanted = lines.reduce((t, l) => t + l.qty, 0);
    const incoming = S.purchases.filter(p => p.item === itemId && OPEN_P.includes(p.status)).reduce((t, p) => t + p.qty - p.received, 0);
    const free = it.onHand - reserved;
    return { onHand: it.onHand, reserved, free, missing: wanted - reserved, incoming, low: free < it.min };
  };
  const isReady = o => o.lines.every(l => l.reserved === l.qty);
  const orderState = o => o.status !== 'open' ? o.status : isReady(o) ? 'ready' : 'waiting';

  // عند مين واقف الطلب الحين
  const holder = (S, d) => {
    if (d.id[0] === 'p') return { pending: 'owner', returned: 'warehouse', approved: 'supplier' }[d.status] || null;
    if (d.id[0] === 'i') return d.paidAt ? null : 'accounting';
    if (d.id[0] === 'l') return d.status !== 'pending' ? null : d.staff === SELF.hr ? 'owner' : 'hr';
    const st = orderState(d);
    if (st !== 'waiting') return { ready: 'warehouse', delivered: 'accounting' }[st] || null;
    const who = d.lines.filter(l => l.reserved < l.qty).map(l => {
      const ps = S.purchases.filter(p => p.item === l.item && OPEN_P.includes(p.status));
      return ps.length ? holder(S, ps[0]) : 'warehouse';
    });
    return ['warehouse', 'owner', 'supplier'].find(w => who.includes(w));
  };

  // ---- الحركات ----
  const log = (S, c, who, what, refs) => S.log.push({ at: c.now, who, what, refs });

  // الأقدم أول. هذا المكان الوحيد اللي يحجز بضاعة.
  const allocate = (S, c) => {
    for (const o of S.orders.filter(x => x.status === 'open' && !isReady(x))) {
      let got = 0;
      for (const l of o.lines) {
        const take = Math.min(l.qty - l.reserved, stock(S, l.item).free);
        if (take > 0) { l.reserved += take; got += take; }
      }
      if (!got) continue;
      o.since = c.now;
      log(S, c, 'system', isReady(o) ? `حجز كل بضاعة ${name(o.id)}، وصار جاهز للتسليم` : `حجز المتوفر من بضاعة ${name(o.id)}، والباقي ينتظر التوريد`, [o.id]);
    }
  };
  const newPurchase = (S, c, it, qty, why, forOrder) => {
    const p = { id: 'p' + S.seq.p++, item: it.id, qty, received: 0, cost: it.cost, status: 'pending', why, at: c.now, since: c.now, reason: '', forOrder: forOrder || null };
    S.purchases.push(p);
    return p;
  };
  const replenish = (S, c, o) => {
    for (const id of new Set(o.lines.map(l => l.item))) {
      const it = item(S, id), k = stock(S, id), after = k.free - k.missing + k.incoming;
      if (after >= it.min) continue;
      const add = Math.ceil((it.min - after) / it.lot) * it.lot;
      const open = S.purchases.find(p => p.item === id && p.status === 'pending');
      if (open) {
        open.qty += add;
        log(S, c, 'system', `زاد ${name(open.id)} إلى ${open.qty} ${it.unit} من ${it.name} بسبب ${name(o.id)}`, [open.id, o.id]);
      } else {
        const p = newPurchase(S, c, it, add, k.missing ? `ناقص ${k.missing} لطلبات عملاء` : `نزل عن الحد الأدنى (${it.min})`, o.id);
        log(S, c, 'system', `رفع ${name(p.id)}: ${add} ${it.unit} من ${it.name}`, [p.id, o.id]);
      }
    }
  };

  const RUN = {
    createOrder(S, c, d) {
      const customer = text(d.customer, 80) || fail('اكتب اسم العميل.');
      if (!Array.isArray(d.lines) || !d.lines.length) fail('أضف صنف واحد على الأقل.');
      if (d.lines.length > 20) fail('أكثر شي 20 صنف في الطلب الواحد.');
      const lines = d.lines.map(l => { const it = item(S, l.item); return { item: it.id, qty: qtyOf(l.qty), price: it.price, reserved: 0 }; });
      if (new Set(lines.map(l => l.item)).size !== lines.length) fail('نفس الصنف مكرر. اجمع الكمية في سطر واحد.');
      const o = { id: 'o' + S.seq.o++, customer, lines, status: 'open', at: c.now, since: c.now, told: null, invoice: null };
      S.orders.push(o);
      log(S, c, c.role, `سجّل ${name(o.id)} للعميل ${customer}`, [o.id]);
      allocate(S, c); replenish(S, c, o);
      return o;
    },
    cancelOrder(S, c, d) {
      const o = need(S, d.id, 'o');
      if (o.status !== 'open') fail(o.status === 'cancelled' ? 'الطلب ملغي من قبل.' : 'الطلب تسلّم للعميل، ما ينلغي.');
      const reason = text(d.reason, 200) || fail('اكتب سبب الإلغاء.');
      o.lines.forEach(l => { l.reserved = 0; });
      o.status = 'cancelled'; o.since = c.now; o.reason = reason;
      log(S, c, c.role, `ألغى ${name(o.id)}: ${reason}`, [o.id]);
      allocate(S, c);
      return o;
    },
    tellCustomer(S, c, d) {
      const o = need(S, d.id, 'o');
      if (orderState(o) !== 'waiting') fail('الطلب ما عاد ينتظر بضاعة.');
      if (o.told) fail('مسجّل من قبل إن العميل عنده خبر.');
      o.told = c.now;
      log(S, c, c.role, `بلّغ العميل بتأخر ${name(o.id)}`, [o.id]);
      return o;
    },
    deliver(S, c, d) {
      const o = need(S, d.id, 'o');
      if (o.status === 'cancelled') fail('الطلب ملغي.');
      if (o.status !== 'open') fail('الطلب تسلّم من قبل.');
      if (!isReady(o)) fail('ما ينفع التسليم، فيه بضاعة ناقصة.');
      o.lines.forEach(l => { item(S, l.item).onHand -= l.qty; l.reserved = 0; });
      const lines = o.lines.map(l => ({ name: item(S, l.item).name, unit: item(S, l.item).unit, qty: l.qty, price: l.price }));
      const inv = Object.assign({ id: 'i' + S.seq.i++, order: o.id, customer: o.customer, lines, at: c.now, since: c.now, due: c.now + DUE_DAYS * DAY, paidAt: null, method: '', chased: null }, totals(lines));
      S.invoices.push(inv);
      o.status = 'delivered'; o.since = c.now; o.invoice = inv.id;
      log(S, c, c.role, `سلّم ${name(o.id)} للعميل`, [o.id]);
      log(S, c, 'system', `أصدر ${name(inv.id)} بمبلغ ${money(inv.total)} ر.س شامل الضريبة`, [inv.id, o.id]);
      return o;
    },
    requestPurchase(S, c, d) {
      const it = item(S, d.item);
      if (S.purchases.some(p => p.item === it.id && OPEN_P.includes(p.status))) fail('فيه طلب شراء مفتوح لهذا الصنف.');
      const p = newPurchase(S, c, it, qtyOf(d.qty), stock(S, it.id).low ? `تحت الحد الأدنى (${it.min})` : 'طلب من المستودع');
      log(S, c, c.role, `رفع ${name(p.id)}: ${p.qty} ${it.unit} من ${it.name}`, [p.id]);
      return p;
    },
    approvePurchase(S, c, d) {
      const p = need(S, d.id, 'p');
      if (p.status !== 'pending') fail('طلب الشراء ما ينتظر اعتماد.');
      if (d.qty !== undefined && d.qty !== p.qty) fail('تغيّرت الكمية بعد ما فتحت الشاشة. راجعها واعتمد مرة ثانية.');
      p.status = 'approved'; p.since = c.now;
      log(S, c, c.role, `اعتمد ${name(p.id)}`, [p.id].concat(p.forOrder || []));
      return p;
    },
    returnPurchase(S, c, d) {
      const p = need(S, d.id, 'p');
      if (p.status !== 'pending') fail('طلب الشراء ما ينتظر اعتماد.');
      p.reason = text(d.reason, 200) || fail('اكتب سبب الإرجاع عشان المستودع يعرف وش يعدّل.');
      p.status = 'returned'; p.since = c.now;
      log(S, c, c.role, `رجّع ${name(p.id)}: ${p.reason}`, [p.id].concat(p.forOrder || []));
      return p;
    },
    resubmit(S, c, d) {
      const p = need(S, d.id, 'p');
      if (p.status !== 'returned') fail('طلب الشراء مو مرجّع.');
      p.qty = qtyOf(d.qty); p.status = 'pending'; p.since = c.now;
      log(S, c, c.role, `عدّل ${name(p.id)} إلى ${p.qty} وأرسله للاعتماد`, [p.id].concat(p.forOrder || []));
      return p;
    },
    dropPurchase(S, c, d) {
      const p = need(S, d.id, 'p');
      if (p.status !== 'returned') fail('ينلغي طلب الشراء إذا كان مرجّع فقط.');
      p.status = 'dropped'; p.since = c.now;
      log(S, c, c.role, `ألغى ${name(p.id)}`, [p.id].concat(p.forOrder || []));
      return p;
    },
    receive(S, c, d) {
      const p = need(S, d.id, 'p'), it = item(S, p.item);
      if (p.status === 'received') fail('البضاعة مستلمة من قبل.');
      if (p.status !== 'approved') fail('ما ينفع الاستلام قبل اعتماد صاحب المنشأة.');
      const left = p.qty - p.received, n = qtyOf(d.qty, 1e6);
      if (n > left) fail(`الباقي من هذا الطلب ${left} فقط.`);
      p.received += n; it.onHand += n; p.since = c.now;
      if (p.received === p.qty) p.status = 'received';
      log(S, c, c.role, `استلم ${n} ${it.unit} من ${it.name}${p.received < p.qty ? `، وباقي ${p.qty - p.received}` : ''}`, [p.id].concat(p.forOrder || []));
      allocate(S, c);
      return p;
    },
    pay(S, c, d) {
      const v = need(S, d.id, 'i');
      if (v.paidAt) fail('الفاتورة مدفوعة من قبل.');
      if (!METHODS.includes(d.method)) fail('اختر طريقة الدفع.');
      const o = need(S, v.order, 'o');
      v.paidAt = c.now; v.method = d.method; v.since = c.now;
      o.status = 'closed'; o.since = c.now;
      log(S, c, c.role, `سجّل دفع ${name(v.id)}: ${money(v.total)} ر.س، ${v.method}`, [v.id, o.id]);
      log(S, c, 'system', `قفل ${name(o.id)}`, [o.id]);
      return v;
    },
    chaseInvoice(S, c, d) {
      const v = need(S, d.id, 'i');
      if (v.paidAt) fail('الفاتورة مدفوعة من قبل.');
      if (!needsChase(v, c.now)) fail('ما تحتاج متابعة الحين.');
      v.chased = c.now;
      log(S, c, c.role, `تابع العميل بخصوص ${name(v.id)}`, [v.id, v.order]);
      return v;
    },
    requestLeave(S, c, d) {
      const who = staff(S, c.role === 'hr' && d.staff ? d.staff : SELF[c.role]);
      if (d.staff && d.staff !== who.id) fail('تقدر تطلب إجازة لنفسك فقط.');
      const a = isoDay(d.from), b = isoDay(d.to);
      if (a < isoDay(iso(c.now))) fail('بداية الإجازة لازم تكون اليوم أو بعده.');
      if (b < a) fail('نهاية الإجازة قبل بدايتها.');
      const days = b - a + 1;
      if (S.leaves.some(l => l.staff === who.id && l.status !== 'rejected' && overlaps(l, d))) fail('فيه إجازة ثانية لنفس الموظف في هذي الأيام.');
      const held = S.leaves.filter(l => l.staff === who.id && l.status === 'pending').reduce((t, l) => t + l.days, 0);
      if (days > who.balance - held) fail(`الرصيد المتاح ${ERP.days(who.balance - held)}، والمطلوب ${ERP.days(days)}.`);
      const l = { id: 'l' + S.seq.l++, staff: who.id, from: d.from, to: d.to, days, note: text(d.note, 200), status: 'pending', reason: '', at: c.now, since: c.now };
      S.leaves.push(l);
      log(S, c, c.role, `طلب ${name(l.id)}: ${who.name}، ${ERP.days(days)}`, [l.id]);
      return l;
    },
    approveLeave(S, c, d) {
      const l = decideLeave(S, c, d), who = staff(S, l.staff);
      if (l.days > who.balance) fail('الرصيد ما يكفي.');
      who.balance -= l.days; l.status = 'approved'; l.since = c.now;
      log(S, c, c.role, `وافق على ${name(l.id)}، وباقي من الرصيد ${days(who.balance)}`, [l.id]);
      return l;
    },
    rejectLeave(S, c, d) {
      const l = decideLeave(S, c, d);
      l.reason = text(d.reason, 200) || fail('اكتب سبب الرفض عشان الموظف يعرف.');
      l.status = 'rejected'; l.since = c.now;
      log(S, c, c.role, `رفض ${name(l.id)}: ${l.reason}`, [l.id]);
      return l;
    },
  };
  const overlaps = (a, b) => a.from <= b.to && b.from <= a.to;
  const decideLeave = (S, c, d) => {
    const l = need(S, d.id, 'l');
    if (l.status !== 'pending') fail('الطلب انتهى الرد عليه.');
    if (c.role === 'hr' && l.staff === SELF.hr) fail('ما يعتمد الشخص إجازته. هذي عند صاحب المنشأة.');
    return l;
  };
  // زميل من نفس القسم غايب في نفس الأيام
  const clash = (S, l) => S.leaves.find(x => x.id !== l.id && x.status === 'approved' && x.staff !== l.staff && staff(S, x.staff).dept === staff(S, l.staff).dept && overlaps(x, l));
  const isLate = (v, now) => !v.paidAt && now > v.due;
  const needsChase = (v, now) => isLate(v, now) && !(v.chased && now - v.chased < CHASE_DAYS * DAY);

  // المدخل الوحيد: يشتغل على نسخة، فلو فشلت خطوة ما يتغير شي.
  const act = (state, role, action, data = {}, now = Date.now()) => {
    try {
      if (!Object.prototype.hasOwnProperty.call(RUN, action)) fail('حركة غير معروفة.');
      if (!can(role, action)) fail(`ما عندك صلاحية. هذي الخطوة عند ${CAN[action].map(r => ROLES[r]).join(' أو ')}.`);
      if (data.key && state.keys.includes(data.key)) fail('انحفظت من قبل.');
      const S = JSON.parse(JSON.stringify(state)), from = S.log.length;
      const d = RUN[action](S, { role, now }, data);
      if (data.key) S.keys = S.keys.concat(data.key).slice(-50);
      if (S.items.some(i => i.onHand < 0 || stock(S, i.id).free < 0)) throw new Error('negative stock');
      return { ok: true, state: S, id: d.id, did: S.log.slice(from), next: holder(S, d.id[0] === 'i' ? need(S, d.order, 'o') : d) };
    } catch (e) {
      if (!e.rule) throw e;
      return { ok: false, error: e.message };
    }
  };

  // وش يقدر يسوي هذا الدور على هذا السجل الحين. أول وحدة هي الأساسية.
  const actions = (S, role, d, now) => {
    const st = d.id[0] === 'o' ? orderState(d) : d.status;
    const list = {
      o: { waiting: d.told ? ['cancelOrder'] : ['tellCustomer', 'cancelOrder'], ready: ['deliver', 'cancelOrder'] }[st],
      p: { pending: ['approvePurchase', 'returnPurchase'], returned: ['resubmit', 'dropPurchase'], approved: ['receive'] }[st],
      i: d.paidAt ? [] : needsChase(d, now) ? ['pay', 'chaseInvoice'] : ['pay'],
      l: st === 'pending' && !(role === 'hr' && d.staff === SELF.hr) ? ['approveLeave', 'rejectLeave'] : [],
    }[d.id[0]] || [];
    return list.filter(a => can(role, a));
  };

  const leavesFor = (S, role) => S.leaves.filter(l => role === 'hr' || role === 'owner' || l.staff === SELF[role]);

  // وش يحتاجني اليوم؟ now = اليوم، غيره = في الطريق
  const tasks = (S, role, now) => {
    const t = [], add = (d, today, late) => t.push({ id: d.id, since: d.since, now: today, late: !!late });
    if (role === 'owner') {
      S.purchases.filter(p => p.status === 'pending').forEach(p => add(p, true));
      S.leaves.filter(l => holder(S, l) === 'owner').forEach(l => add(l, true));
    }
    if (role === 'sales') S.orders.filter(o => orderState(o) === 'waiting').forEach(o => add(o, !o.told));
    if (role === 'warehouse') {
      S.orders.filter(o => orderState(o) === 'ready').forEach(o => add(o, true));
      S.purchases.filter(p => p.status === 'returned').forEach(p => add(p, true));
      S.items.filter(i => { const k = stock(S, i.id); return (k.low || k.missing) && !k.incoming; }).forEach(i => t.push({ item: i.id, now: true, late: false, since: now }));
      S.purchases.filter(p => p.status === 'approved').forEach(p => add(p, false));
    }
    if (role === 'accounting') S.invoices.filter(v => !v.paidAt).forEach(v => add(v, needsChase(v, now), isLate(v, now)));
    if (role === 'hr') S.leaves.filter(l => holder(S, l) === 'hr').forEach(l => add(l, true));
    return t.sort((a, b) => b.now - a.now || b.late - a.late || a.since - b.since);
  };

  // ---- بيانات البداية: نفس الحركات بتواريخ أقدم، فالسجل والأرقام متطابقة ----
  const seed = (now = Date.now()) => {
    const I = (id, name, unit, price, cost, onHand, min, lot) => ({ id, name, unit, price, cost, onHand, min, lot });
    let S = {
      v: 1, keys: [], seq: { o: 1001, p: 2001, i: 3001, l: 4001 }, orders: [], purchases: [], invoices: [], leaves: [], log: [],
      items: [
        I('box', 'كرتون شحن وسط', 'حبة', 350, 210, 420, 150, 200), I('tape', 'شريط لاصق شفاف', 'لفة', 625, 390, 48, 40, 60),
        I('bag', 'أكياس ورقية بمقبض', 'ربطة', 2800, 1900, 75, 20, 40), I('cup', 'أكواب ورقية 8 أونص', 'كرتون', 9500, 6800, 22, 10, 20),
        I('roll', 'رول فواتير حراري', 'حبة', 475, 280, 260, 100, 150), I('tissue', 'مناديل طاولة', 'كرتون', 5400, 3900, 34, 12, 24),
        I('glove', 'قفازات استخدام واحد', 'علبة', 1800, 1150, 14, 25, 50), I('paper', 'ورق طباعة A4', 'كرتون', 9200, 7400, 16, 8, 10),
      ],
      staff: [
        { id: 's1', name: 'مسؤول المبيعات', dept: 'sales', balance: 18 }, { id: 's2', name: 'مندوب المبيعات', dept: 'sales', balance: 21 },
        { id: 's3', name: 'أمين المستودع', dept: 'warehouse', balance: 12 }, { id: 's4', name: 'سائق التوصيل', dept: 'warehouse', balance: 9 },
        { id: 's5', name: 'المحاسب', dept: 'accounting', balance: 24 }, { id: 's6', name: 'مسؤول الموارد البشرية', dept: 'hr', balance: 15 },
      ],
    };
    const base = new Date(now).setHours(13, 0, 0, 0); // عشان حركات البداية تطلع في وقت الدوام
    const on = n => iso(now + n * DAY);
    const go = (ago, role, action, data) => { const r = act(S, role, action, data, base - ago * DAY); if (!r.ok) throw new Error(`${action}: ${r.error}`); S = r.state; return r.id; };
    const order = (ago, customer, ...l) => go(ago, 'sales', 'createOrder', { customer, lines: l.map(([item, qty]) => ({ item, qty })) });
    const a = order(16, 'بقالة الحي', ['box', 100], ['roll', 40]); go(15, 'warehouse', 'deliver', { id: a });
    const b = order(9, 'محل الهدايا', ['bag', 20]); go(8.9, 'warehouse', 'deliver', { id: b });
    const rep = go(8, 'hr', 'requestLeave', { staff: 's2', from: on(12), to: on(16), note: 'إجازة سنوية' }); go(7.9, 'hr', 'approveLeave', { id: rep });
    const e = order(6, 'مطعم الركن', ['cup', 10]); go(5, 'warehouse', 'deliver', { id: e });
    const p = go(4.2, 'warehouse', 'requestPurchase', { item: 'paper', qty: 40 });
    go(4, 'accounting', 'pay', { id: doc(S, b).invoice, method: METHODS[0] });
    go(3.1, 'owner', 'returnPurchase', { id: p, reason: 'الكمية كثيرة، يكفينا 10 هالشهر' });
    order(3, 'مقهى الشارع', ['cup', 8]); go(2.2, 'owner', 'approvePurchase', { id: S.purchases[1].id });
    order(2, 'متجر التوصيل', ['tape', 60], ['box', 50]);
    go(1.9, 'accounting', 'requestLeave', { from: on(20), to: on(23), note: '' });
    go(1.2, 'sales', 'requestLeave', { from: on(14), to: on(15), note: 'ظرف عائلي' });
    order(1.1, 'مغسلة الجوار', ['tissue', 10]);
    go(1, 'hr', 'requestLeave', { from: on(9), to: on(11), note: '' });
    return S;
  };
  const valid = S => !!S && S.v === 1 && ['items', 'staff', 'orders', 'purchases', 'invoices', 'leaves', 'log', 'keys'].every(k => Array.isArray(S[k])) && !!S.seq;

  return { ROLES, VIEWS, SELF, METHODS, SEES_PRICE, SEES_COST, VAT, DAY, act, actions, can, clash, days, doc, holder, isLate, iso, item, leavesFor, money, name, orderState, seed, staff, stock, tasks, toInt, totals, valid, vatOf };
})();
if (typeof module !== 'undefined') module.exports = ERP;
