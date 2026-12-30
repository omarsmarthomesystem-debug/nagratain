const P=[
 {id:'library',t:'قاعة القراءة',tags:['public','interior'],kind:'مكتبة عامة',area:'260 م²',scope:'عمارة وتصميم داخلي وأثاث ثابت',alt:['قاعة طويلة فيها أقواس خرسانية متتابعة ورفوف كتب للسقف وطاولات قراءة','رفوف كتب خشبية بين الأقواس الخرسانية'],p:'عشرة أقواس على خط واحد، وبين كل قوسين شق في السقف. الشمس تنزل على الأعمدة وما توصل لسطح الطاولة، فتقرا طول النهار بدون ستارة. الرفوف محفورة في سماكة الجدار عشان تبقى القاعة فاضية للناس.',plan:'الطاولات في الوسط، والكتب في سماكة الجدارين.'},
 {id:'majlis',t:'مجلس الزيتونة',tags:['interior'],kind:'مجلس في بيت قائم',area:'99 م²',scope:'تصميم داخلي وأثاث وإضاءة',alt:['مجلس بجلسة منخفضة ونافذة عريضة على شجرة وجدار ترافرتين يغسله ضوء من السقف','زاوية المجلس من قريب: طاولة خشب عليها دلة، وجلسة منخفضة تحت نافذة على شجرة، وضوء مايل من شق السقف على جدار الترافرتين'],p:'فتحنا شق بطول الجدار بين السقف والحجر، فصار ضوء النهار هو الزينة. الجلسة منخفضة ونازلة لمستوى النافذة، واللي جالس يشوف الشجرة مو الشارع. الترافرتين والصوف والخشب، وبس.',plan:'الجلسة على ضلعين، والضلع الثالث للضوء.'},
 {id:'cafe',t:'مقهى الزليج',tags:['shop','interior'],kind:'مقهى',area:'73 م²',scope:'تصميم داخلي وكاونتر ولوحة خامات',alt:['مقهى فيه جدار زليج أخضر وكاونتر خشب مضلّع وكرات إضاءة معلّقة','كاونتر المقهى من قريب وعليه حامل كيك ومزهرية وماكينة قهوة'],p:'جدار واحد أخضر من بلاط يدوي، كل حبة لونها يفرق شوي عن جارتها. الباقي هادي: خشب مضلّع ورخام وأرضية تيرازو. الباريستا يشتغل ووجهه للزبون، والمغسلة والتخزين في الخزانة اللي وراه.',plan:'الطاولات عند الشبابيك، والكاونتر يشوف الباب.'},
 {id:'desert',t:'بيت الرمل',tags:['home'],kind:'استراحة عائلية',area:'240 م²',scope:'عمارة وتصميم داخلي وتنسيق موقع',alt:['بيت أفقي بسقف خرساني طويل وزجاج مضاء من الداخل وسط الرمل وقت المغرب','تراس البيت وبركة ماء طويلة على طرف الرمل'],p:'سقف واحد طويل، وتحته جدران حجر تفصل النوم عن الجلسة. البروز يظلّل الزجاج وقت الظهر، والجدران الشمالية تصد الغبار. البركة على حد الرمل، فما تعرف وين ينتهي البيت.',plan:'الأكل والجلسة على البركة، والنوم ورا الجدار.'},
 {id:'brick',t:'مبنى الطوب',tags:['building'],kind:'مكاتب، خمسة طوابق',area:'2,900 م²',scope:'عمارة وواجهات',alt:['مبنى مكاتب من الطوب على زاوية شارع، نصف نوافذه وراه مشربيات طوب','مدخل المبنى بباب خشب ومظلة معدنية تحت واجهة الطوب'],p:'الواجهة من طوب واحد بطريقتين: مصمت في الأعمدة، ومفرّغ قدّام النوافذ اللي تاخذ شمس العصر. المشربية توزّعت حسب حركة الشمس على كل واجهة، ومكاتب الدور الأرضي مفتوحة على الرصيف والشجر.',plan:'الدرج والمصاعد في النص، والمكاتب على الواجهات.'},
 {id:'court',thumb:'b',t:'بيت الفناء',tags:['home'],kind:'بيت عائلة، طابقين',area:'245 م²',scope:'عمارة وتصميم داخلي وتنسيق موقع',alt:['فناء بيت فيه بركة مستطيلة وشجرة زيتون، وفوقه كتلة بيضا بارزة وشرائح خشب','شجرة زيتون في حوض حجر جنب جدار خشب ومدخل مظلّل'],p:'البيت ملفوف على فناء، وكل غرفة تفتح عليه بدل الشارع. الدور العلوي بارز فوق الجلسة ويظلّلها من أول الظهر، والبركة تبرّد الهوا قبل ما يدخل. من برّا جدار حجر واحد، ومن جوّا كله مفتوح.',plan:'الجلسة فوق، والفناء والبركة تحت، والرواق على اليمين.'}
];
const F=[['all','الكل'],['home','سكني'],['interior','داخلي'],['shop','تجاري'],['building','مكاتب'],['public','عام']];
const $=(s,r=document)=>r.querySelector(s),grid=$('.grid');
const nm=n=>n===1?'مشروع واحد':n===2?'مشروعان':n+' مشاريع';

function show(k){
  const l=P.filter(p=>k==='all'||p.tags.includes(k));
  grid.className='grid '+(k==='all'?'all':'');
  grid.innerHTML=l.map(p=>`<li><a href="#project-${p.id}"><span class="pic"><img src="img/${p.id}-${p.thumb||'a'}.webp" width="1280" height="800" loading="lazy" alt="${p.alt[p.thumb?1:0]}"></span><h3>${p.t}</h3><p>${p.kind}، ${p.area}</p></a></li>`).join('');
  document.querySelectorAll('.filter button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===k));
  $('#count').textContent=nm(l.length);
}
$('.filter').innerHTML=F.map(([k,t])=>`<button type="button" data-k="${k}">${t}</button>`).join('');
$('.filter').onclick=e=>e.target.dataset.k&&show(e.target.dataset.k);
$('.index').innerHTML=P.map(p=>`<li><a href="#project-${p.id}">${p.t}</a></li>`).join('');
show('all');

function route(){
  const h=location.hash.slice(1),i=P.findIndex(p=>'project-'+p.id===h),p=P[i],art=$('#project');
  $('#home').hidden=!!p;art.hidden=!p;
  document.querySelectorAll('.index a').forEach(a=>a.hash==='#'+h?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  document.title=(p?p.t+' | ':'')+'منور'+(p?'':' | عمارة وتصميم داخلي');
  if(!p){if(h){const t=document.getElementById(h);if(t)t.scrollIntoView()}return}
  const n=P[(i+1)%P.length];
  art.innerHTML=`<div class="lead"><img src="img/${p.id}-a.webp" width="1280" height="800" alt="${p.alt[0]}"></div>
  <div class="info"><h1 tabindex="-1">${p.t}</h1><div><p>${p.p}</p><dl><dt>النوع</dt><dd>${p.kind}</dd><dt>المساحة</dt><dd>${p.area}</dd><dt>النطاق</dt><dd>${p.scope}</dd><dt>الصور</dt><dd>مشاهد تصوّرية من مرحلة التصميم</dd></dl></div></div>
  <img src="img/${p.id}-b.webp" width="1080" height="675" loading="lazy" alt="${p.alt[1]}">
  <div class="plan"><div><h2>المسقط الأفقي</h2><p>${p.plan}</p></div><img src="img/plan-${p.id}.svg" alt="مسقط أفقي لمشروع ${p.t} مع مقياس رسم"></div>
  <div class="next"><a class="text" href="#projects">كل المشاريع</a><a href="#project-${n.id}"><span class="text">${n.t}</span></a></div>`;
  scrollTo({top:0,behavior:'instant'});$('h1',art).focus({preventScroll:true});
}
addEventListener('hashchange',route);route();

const form=$('form'),lat=s=>s.replace(/[٠-٩]/g,d=>d.charCodeAt(0)-1632).replace(/٫/g,'.').replace(/[,٬\s]/g,'');
const rules={
  name:v=>v.length<2&&'اكتب اسمك.',
  contact:v=>!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)&&!/^(05|\+?9665|009665)\d{8}$/.test(lat(v).replace(/-/g,''))&&'اكتب بريد صحيح، أو جوال يبدأ بـ 05 وفيه عشر أرقام.',
  kind:v=>!v&&'اختر نوع المشروع.',
  city:v=>v.length<2&&'اكتب المدينة.',
  area:v=>v&&!(+lat(v)>0)&&'اكتب المساحة رقم أكبر من صفر، أو اتركها فاضية.',
  msg:v=>v.length<10&&'اكتب لنا جملة على الأقل عن المكان.'
};
function check(k){
  const el=form.elements[k],els=el.length&&!el.tagName?[...el]:[el],box=els[0].closest('.f'),msg=rules[k]((el.value||'').trim());
  let e=$('.err',box);
  if(msg){if(!e){e=document.createElement('p');e.className='err';e.id='err-'+k;box.append(e)}e.textContent=msg}else if(e)e.remove();
  els.forEach(x=>{msg?x.setAttribute('aria-invalid','true'):x.removeAttribute('aria-invalid');const d=[k==='contact'&&'c-h',msg&&'err-'+k].filter(Boolean).join(' ');d?x.setAttribute('aria-describedby',d):x.removeAttribute('aria-describedby')});
  return msg?els[0]:null;
}
form.addEventListener('input',e=>{$('.done').textContent='';if($('.err',e.target.closest('.f')))check(e.target.name)});
form.addEventListener('submit',e=>{e.preventDefault();const bad=Object.keys(rules).map(check).filter(Boolean);if(bad.length){bad[0].focus();return}$('.done').textContent='هذي نسخة عرض، ما انرسل شي.'});
