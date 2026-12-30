(() => {
  const form = document.querySelector('#order');
  const steps = [...form.querySelectorAll('.step')];
  const back = form.querySelector('#back');
  const next = form.querySelector('[type=submit]');
  const send = form.querySelector('#send');
  const error = form.querySelector('#error');
  const fields = form.elements;
  const other = fields.other;
  const assets = [...fields.assets];
  const none = assets.at(-1);
  let step = 0;

  function clearError() {
    error.textContent = '';
    for (const input of form.querySelectorAll('[aria-invalid]')) {
      input.removeAttribute('aria-invalid');
      input.removeAttribute('aria-describedby');
    }
  }

  form.addEventListener('input', ({target}) => {
    clearError();
    if (target.name === 'activity') {
      other.required = target.value === 'غيره';
      other.parentElement.hidden = !other.required;
    }
    if (target.name === 'assets' && target.checked) {
      if (target === none) assets.slice(0,-1).forEach(input => input.checked = false);
      else none.checked = false;
    }
  });

  function validate() {
    const current = steps[step];
    const empty = [...current.querySelectorAll('[required]')].find(input => !input.value.trim());
    const missing = empty || (!current.querySelector(':checked') &&
      current.querySelector('.chips input'));
    if (!missing) return true;
    error.textContent = {
      customer:'اكتب اسمك عشان نكمل.', activity:'اختر نوع نشاطك.', other:'اكتب نوع نشاطك.',
      needs:'اختر وش تحتاج، أو اختر «مو متأكد».', goal:'اكتب أهم شي تبغاه من المشروع.',
      assets:'اختر وش عندك، أو اختر «ولا شي».', when:'اختر موعد أو «ما عندي موعد».'
    }[missing.name];
    missing.setAttribute('aria-invalid','true');
    missing.setAttribute('aria-describedby','error');
    missing.focus();
    return false;
  }

  function review() {
    const data = new FormData(form);
    const rows = [
      ['الاسم', fields.customer.value.trim()],
      ['النشاط', other.required ? other.value.trim() : data.get('activity')],
      ['المطلوب', data.getAll('needs').join('، ')],
      ['أهم شي', fields.goal.value.trim()],
      ['الموجود', data.getAll('assets').join('، ')],
      ['الموعد', data.get('when')],
      ['الميزانية', fields.budget.value.trim()]
    ];
    const summary = form.querySelector('dl');
    summary.replaceChildren();
    const lines = ['السلام عليكم، أبغى أطلب مشروع.'];
    for (const [label,value] of rows) {
      if (!value) continue;
      const term = document.createElement('dt');
      const detail = document.createElement('dd');
      term.textContent = label;
      detail.textContent = value;
      summary.append(term,detail);
      lines.push(label + ': ' + value);
    }
    send.href = send.dataset.wa + encodeURIComponent(lines.join('\n'));
  }

  function show(index, focus = true) {
    clearError();
    steps[step].hidden = true;
    step = index;
    steps[step].hidden = false;
    const last = step === steps.length - 1;
    back.hidden = step === 0;
    next.hidden = last;
    send.hidden = !last;
    next.firstElementChild.textContent = step === 5 ? 'راجع طلبك' : 'التالي';
    form.querySelector('.progress span').textContent = last ? 'الملخص' : 'السؤال ' + (step+1) + ' من 6';
    form.querySelector('progress').value = Math.min(step+1,6);
    if (last) review();
    else send.removeAttribute('href');
    if (focus) {
      steps[step].querySelector('h2').focus({preventScroll:true});
      form.scrollIntoView({block:'start'});
    }
  }

  back.addEventListener('click', () => show(step-1));
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (step < steps.length-1 && validate()) show(step+1);
  });
  show(0,false);
  form.hidden = false;
})();
