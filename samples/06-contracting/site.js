const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
// maintenance calendar: 1 = check, 2 = full service, by month from the contract start
const M=[['مكيفات السطح','فلاتر، ملفات، ضغط الغاز','121121121122'],['مجاري الهوا والمخارج','موازنة ونظافة','000100000200'],['اللوحات الكهربائية','تصوير حراري وشد وصلات','100200100200'],['المولد الاحتياطي','تشغيل تجريبي وزيوت','111112111112'],['المضخات والخزانات','ضغط، تسريب، غسيل خزان','111112111112'],['إنذار ومكافحة الحريق','حساسات، طفايات، شبكة رش','112112112112'],['المصاعد','مع الشركة المصنّعة','111111111112'],['الأسطح والعزل','مزاريب وفواصل','000001000002']];
$('#plan').innerHTML=`<thead><tr><th scope="col">النظام / الشهر</th>${M[0][2].split('').map((_,i)=>`<th scope="col" aria-label="الشهر ${i+1}">${i+1}</th>`).join('')}</tr></thead><tbody>${M.map(([a,b,m])=>`<tr><th scope="row">${a}<small>${b}</small></th>${[...m].map(x=>`<td>${x==='0'?'':`<i class="d${x==='2'?' full':''}" role="img" aria-label="${x==='2'?'صيانة كاملة':'فحص ونظافة'}"></i>`}</td>`).join('')}</tr>`).join('')}</tbody>`;

// quote
const form=$('.q form'),d={task:[]},H=['وش نوع العمل؟','وش البنود المطلوبة؟','وين المبنى وكم مساحته؟','متى تبغى نبدأ؟','كيف نوصل لك؟','راجع طلبك'];
let at=0,seen=0,back=false;
const now=()=>{const t=new Date();return new Date(t-t.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const ask={work:'اختر واحد',task:'تقدر تختار أكثر من بند',papers:'وضع المخططات',mode:'نوع الصيانة',shift:'كم وردية؟',place:'نوع المبنى',city:'المدينة أو الحي',area:'المساحة التقريبية (م²)',floors:'عدد الأدوار',start:'تاريخ البداية',visit:'أنسب وقت للمعاينة',note:'ملاحظات (اختياري)',name:'الاسم',contact:'الجوال أو البريد'};
function field(k){
  const o=k==='task'?Q.O.task[d.work]:Q.O[k];
  if(o)return `<fieldset class="f" data-k="${k}"><legend>${ask[k]}</legend><div class="opts">${Object.entries(o).map(([v,t])=>`<label><input type="${k==='task'?'checkbox':'radio'}" name="${k}" value="${v}" ${(k==='task'?d.task.includes(v):d[k]===v)?'checked':''}>${t}</label>`).join('')}</div></fieldset>`;
  const a={city:'autocomplete="address-level2"',area:'inputmode="numeric"',floors:'inputmode="numeric"',start:`type="date" min="${now()}"`,name:'autocomplete="name"',contact:'dir="auto"'}[k];
  return `<div class="f" data-k="${k}"><label for="${k}">${ask[k]}</label>${k==='note'?`<textarea id="note" name="note" rows="3">${esc(d.note)}</textarea>`:`<input id="${k}" name="${k}" ${a} value="${esc(d[k])}">`}</div>`;
}
function draw(focus=true){
  const last=at===Q.steps.length,names=[...Q.steps.map(s=>s.t),'المراجعة'];
  $('#prog').innerHTML=names.map((t,i)=>{const c=`<i>${i+1}</i><b>${t}</b>`,cur=i===at?' aria-current="step"':'';return `<li>${i<=seen&&i!==at?`<button type="button" data-go="${i}" aria-label="${i+1}، ${t}">${c}</button>`:`<span${cur}>${c}</span>`}</li>`}).join('');
  let h=`<h2 id="step-h" tabindex="-1">${H[at]}</h2>`;
  if(last)h+=`<div class="sum">${Q.summary(d).map(s=>`<section><header><h3>${s.t}</h3><button type="button" data-go="${s.step}" aria-label="عدّل ${s.t}">عدّل</button></header><dl>${s.rows.map(([a,b])=>`<dt>${a}</dt><dd><bdi>${esc(b)}</bdi></dd>`).join('')}</dl></section>`).join('')}</div>`;
  else{const f=Q.steps[at].f(d);h+=at===2?field('place')+field('city')+`<div class="two">${field('area')+field('floors')}</div>`:f.map(field).join('')}
  h+=`<div class="go"><button class="btn">${last?'أرسل الطلب':back?'احفظ وارجع للمراجعة':'التالي'}</button>${at&&!back?'<button type="button" class="btn alt" data-go="prev">السابق</button>':''}<p class="done" role="status"></p></div>`;
  form.innerHTML=h;if(focus){scrollTo({top:0,behavior:'instant'});$('#step-h').focus({preventScroll:true})}
}
function err(k){
  const box=$(`[data-k="${k}"]`,form),m=Q.check(k,d,now()),els=$$('input,textarea',box);let e=$('.err',box);
  if(m){if(!e){e=document.createElement('p');e.className='err';e.id='e-'+k;box.append(e)}e.textContent=m}else if(e)e.remove();
  els.forEach(x=>{if(m){x.setAttribute('aria-invalid','true');x.setAttribute('aria-describedby','e-'+k)}else{x.removeAttribute('aria-invalid');x.removeAttribute('aria-describedby')}});
  return m?els[0]:null;
}
function setWork(w){if(d.work!==w){d.work=w;d.task=[];delete d.papers;delete d.mode;delete d.shift;seen=Math.min(seen,1);if(at>0)back=false}}
form.addEventListener('input',e=>{const x=e.target,k=x.name;if(!k)return;
  if(k==='task')d.task=$$('[name=task]:checked',form).map(i=>i.value);else if(k==='work'){const n=d.work!==x.value;setWork(x.value);if(n&&back){back=false;draw(false);$(`[value=${x.value}]`,form).focus()}}else d[k]=x.value;
  if($(`[data-k="${k}"] .err`,form))err(k)});
form.addEventListener('submit',e=>{e.preventDefault();
  if(at===Q.steps.length){$('.done').textContent='هذي نسخة عرض، ما انرسل شي.';return}
  const bad=Q.steps[at].f(d).map(err).filter(Boolean);if(bad.length){bad[0].focus();return}
  at=back?Q.steps.length:at+1;back=false;
  // a step left half-edited through the side list must be fixed before the review
  if(at===Q.steps.length){const i=Q.steps.findIndex(s=>s.f(d).some(k=>Q.check(k,d,now())));if(i>=0){at=i;draw();Q.steps[i].f(d).map(err).filter(Boolean)[0].focus();return}}
  seen=Math.max(seen,at);draw()});
$('.q').addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(!b)return;
  if(b.dataset.go==='prev')at--;else{const to=+b.dataset.go;
    // moving forward through the list must not skip an unfinished step
    if(to>at){for(let i=at;i<to;i++)if(Q.steps[i].f(d).some(k=>Q.check(k,d,now()))){at=i;draw();Q.steps[i].f(d).map(err).filter(Boolean)[0].focus();return}}
    back=to<Q.steps.length&&seen===Q.steps.length;at=to}
  draw()});
$$('[data-work]').forEach(a=>a.addEventListener('click',()=>{setWork(a.dataset.work);at=0;back=false}));

function route(first){const h=location.hash.slice(1),q=h==='quote';$('#home').hidden=q;$('#quote-page').hidden=!q;document.title=(q?'طلب تسعيرة | شاقول':'شاقول | مقاولات وصيانة وتشغيل');
  if(q){draw(false);scrollTo({top:0,behavior:'instant'});if(first!==true)$('.q h1').focus({preventScroll:true})}else if(h){const t=document.getElementById(h);if(t)t.scrollIntoView()}}
addEventListener('hashchange',route);route(true);
