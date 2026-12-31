(() => {
  const en = document.documentElement.lang === 'en';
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
      other.required = target.value === (en ? "Other" : 'غيره');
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
      customer:(en ? "Enter your name to continue." : 'اكتب اسمك عشان نكمل.'), activity:(en ? "Choose your business type." : 'اختر نوع نشاطك.'), other:(en ? "Tell us what you do." : 'اكتب نوع نشاطك.'),
      needs:(en ? "Pick a service or choose “Not sure yet”." : 'اختر وش تحتاج، أو اختر «مو متأكد».'), goal:(en ? "Tell us what you want the project to do." : 'اكتب أهم شي تبغاه من المشروع.'),
      assets:(en ? "Select what you have or choose “None yet”." : 'اختر وش عندك، أو اختر «ولا شي».'), when:(en ? "Choose a timeframe or select “No deadline”." : 'اختر موعد أو «ما عندي موعد».')
    }[missing.name];
    missing.setAttribute('aria-invalid','true');
    missing.setAttribute('aria-describedby','error');
    missing.focus();
    return false;
  }

  function review() {
    const data = new FormData(form);
    const rows = [
      [(en ? "Name" : 'الاسم'), fields.customer.value.trim()],
      [(en ? "Business" : 'النشاط'), other.required ? other.value.trim() : data.get('activity')],
      [(en ? "Services" : 'المطلوب'), data.getAll('needs').join((en ? ", " : '، '))],
      [(en ? "Main goal" : 'أهم شي'), fields.goal.value.trim()],
      [(en ? "Available materials" : 'الموجود'), data.getAll('assets').join((en ? ", " : '، '))],
      [(en ? "Timing" : 'الموعد'), data.get('when')],
      [(en ? "Budget" : 'الميزانية'), fields.budget.value.trim()]
    ];
    const summary = form.querySelector('dl');
    summary.replaceChildren();
    const lines = [(en ? "Hi Nagratain, I’d like to start a project." : 'السلام عليكم، أبغى أطلب مشروع.')];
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
    next.firstElementChild.textContent = step === 5 ? (en ? "Review request" : 'راجع طلبك') : (en ? "Next" : 'التالي');
    form.querySelector('.progress span').textContent = last ? (en ? "Summary" : 'الملخص') : (en ? "Question " : 'السؤال ') + (step+1) + (en ? " of 6" : ' من 6');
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
