const I={ // 48px line icons: c = accent fill, rest = stroke
dental:'<path class="c" d="M14 9c4.500-2.500 7.500.6 10 .6S29.500 6.500 34 9c5.500 3 5 11 2.500 17-2 5-2 14-6 14-3.800 0-2.500-11-6.500-11s-2.700 11-6.500 11c-4 0-4-9-6-14C9 20 8.500 12 14 9z"/><path d="M18 15c2-1.400 4-.8 6 .4"/>',
kids:'<circle class="c" cx="14" cy="14" r="6"/><circle class="c" cx="34" cy="14" r="6"/><circle class="w" cx="24" cy="25" r="15"/><path d="M18.500 22v1M29.500 22v1M21 31c2 1.800 4 1.800 6 0"/><circle cx="24" cy="27" r="1.500"/>',
skin:'<circle class="c" cx="33" cy="15" r="7"/><path d="M33 3v2M45 15h-2M41.500 6.500 40 8M24.500 6.500 26 8M41.500 23.500 40 22"/><path class="w" d="M17 17c6 7.500 9.500 12 9.500 17a9.500 9.500 0 0 1-19 0c0-5 3.500-9.500 9.500-17z"/><path d="M12.500 34a4.500 4.500 0 0 0 4.500 4.500"/>',
women:'<g class="c"><ellipse cx="24" cy="13" rx="6" ry="8"/><ellipse cx="24" cy="13" rx="6" ry="8" transform="rotate(72 24 23)"/><ellipse cx="24" cy="13" rx="6" ry="8" transform="rotate(144 24 23)"/><ellipse cx="24" cy="13" rx="6" ry="8" transform="rotate(216 24 23)"/><ellipse cx="24" cy="13" rx="6" ry="8" transform="rotate(288 24 23)"/></g><circle class="w" cx="24" cy="23" r="5"/>',
internal:'<path d="M12 7H9v11a9 9 0 0 0 18 0V7h-3M18 27v5a9 9 0 0 0 18 0v-4"/><circle class="c" cx="36" cy="23" r="5"/>',
eyes:'<path class="w" d="M4 24c6-9 12.500-13 20-13s14 4 20 13c-6 9-12.500 13-20 13S10 33 4 24z"/><circle class="c" cx="24" cy="24" r="8"/><circle cx="24" cy="24" r="2.500"/>',
bones:'<path class="c" d="M15.500 27.500 27.500 15.500c-2-5 1-9 5-8.500 2.800.4 4 2.500 3.800 4.700 2.200-.2 4.300 1 4.700 3.800.5 4-3.500 7-8.500 5L20.500 32.500c2 5-1 9-5 8.500-2.800-.4-4-2.500-3.800-4.700-2.200.2-4.300-1-4.700-3.800-.5-4 3.500-7 8.500-5z"/>',
family:'<path class="w" d="M7 22 24 8l17 14v19H7z"/><path class="c" d="M24 35c-6-4-8.500-7-8.500-10 0-4.500 6-6 8.500-1.500 2.500-4.500 8.500-3 8.500 1.500 0 3-2.500 6-8.500 10z"/>'};
// doctors: [title, shift m|e, focus]
const C=[
['family','طب الأسرة','الفحص العام والمتابعة',[['طبيب أسرة','m','الأمراض الشائعة وتجديد الوصفات'],['طبيبة أسرة','e','متابعة الضغط والسكر، والفحص الدوري']]],
['dental','الأسنان','علاج وتنظيف وتقويم',[['طبيب أسنان','m','الحشوات وعلاج العصب'],['طبيبة أسنان','e','أسنان الأطفال والتنظيف'],['أخصائي تقويم','e','التقويم الثابت والشفاف']]],
['kids','الأطفال','من الولادة إلى ١٤ سنة',[['طبيبة أطفال','m','حديثو الولادة والتطعيمات'],['طبيب أطفال','e','الحرارة والحساسية والربو']]],
['skin','الجلدية','البشرة والشعر والحساسية',[['طبيبة جلدية','m','حب الشباب والإكزيما'],['طبيب جلدية','e','تساقط الشعر والأمراض الجلدية']]],
['women','النساء والولادة','متابعة الحمل والفحوصات',[['طبيبة نساء وولادة','m','متابعة الحمل'],['طبيبة نساء وولادة','e','الفحوصات والاستشارات النسائية']]],
['internal','الباطنية والسكر','الضغط والسكر والمعدة',[['طبيب باطنية','m','السكر والضغط والغدة'],['طبيب جهاز هضمي','e','المعدة والقولون']]],
['eyes','العيون','فحص النظر والشبكية',[['طبيبة عيون','m','فحص النظر والنظارات'],['طبيب عيون','e','متابعة الشبكية لمرضى السكر']]],
['bones','العظام','المفاصل والعلاج الطبيعي',[['طبيب عظام','m','الركبة والظهر والمفاصل'],['أخصائية علاج طبيعي','e','جلسات التأهيل بعد الإصابات']]]];
const $=s=>document.querySelector(s),ico=k=>`<svg viewBox="0 0 48 48" fill="none" stroke="#0b5c80" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[k].replace(/class="c"/g,'fill="#ffd591"').replace(/class="w"/g,'fill="#fff"')}</svg>`;
const shift={m:'صباحي',e:'مسائي'},who=d=>`${d[0]}، ${shift[d[1]]}`;
const dn=(d,o)=>d.toLocaleDateString('ar-SA-u-ca-gregory-nu-arab',o),full=d=>dn(d,{weekday:'long',day:'numeric',month:'long'});
const tm=m=>{const h=Math.floor(m/60),x=n=>n.toLocaleString('ar-SA-u-nu-arab',{minimumIntegerDigits:1});return`${x(h>12?h-12:h)}:${(m%60).toLocaleString('ar-SA-u-nu-arab',{minimumIntegerDigits:2})} ${h<12?'ص':'م'}`};
// next six working days starting tomorrow; Friday is closed
const days=(()=>{const a=[],d=new Date();d.setHours(12,0,0,0);while(a.length<6){d.setDate(d.getDate()+1);if(d.getDay()!==5)a.push(new Date(d))}return a})();
// shortcut: availability is generated, replace with the clinic's calendar when there is one
const slots=(c,d,day)=>{const s=C[c][3][d][1]==='m'?[540,780]:[960,1260],o=[];for(let m=s[0];m<s[1];m+=30)if((c*7+d*5+day.getDate()*3+m/30*11)%5>1)o.push(m);return o};
const S={c:null,d:null,day:null,m:null};
const list=t=>C.map((c,i)=>`<li>${t==='a'?`<a href="#book-doctor" data-c="${c[0]}">`:`<button type="button" data-c="${c[0]}">`}${ico(c[0])}<span><b>${c[1]}</b><small>${c[2]}</small></span></${t}></li>`).join('');
$('#clinics .cl').innerHTML=list('a');
const N=[['book','العيادة'],['book-doctor','الطبيب'],['book-time','الموعد'],['book-info','بياناتك']];
const go=h=>{if(location.hash==='#'+h)route();else location.hash=h};
document.addEventListener('click',e=>{const t=e.target.closest('[data-c]');if(t){const i=C.findIndex(c=>c[0]===t.dataset.c);if(i!==S.c)Object.assign(S,{c:i,d:null,day:null,m:null});if(t.tagName==='BUTTON')go('book-doctor')}});
let shown=0;
const V=[
()=>`<h1 tabindex="-1">اختر العيادة</h1><ul class="cl">${list('button')}</ul>`,
()=>`<h1 tabindex="-1">اختر الطبيب</h1><div class="pick">${C[S.c][3].map((d,i)=>`<button type="button" data-d="${i}" aria-pressed="${S.d===i}"><b>${who(d)}</b>${d[2]}</button>`).join('')}</div>`,
()=>{const f=days.map((d,i)=>[i,slots(S.c,S.d,d)[0]]).find(x=>x[1]!==undefined);const t=slots(S.c,S.d,days[shown]);
return`<h1 tabindex="-1">اختر الموعد</h1><div class="near"><p>أقرب موعد متاح<b>${full(days[f[0]])}، ${tm(f[1])}</b></p><button type="button" class="btn" data-day="${f[0]}" data-m="${f[1]}">خذ هذا الموعد</button></div>
<h2>أو اختر اليوم</h2><div class="pick days">${days.map((d,i)=>`<button type="button" data-show="${i}" aria-pressed="${i===shown}"><b>${dn(d,{weekday:'long'})}</b><span>${dn(d,{day:'numeric',month:'long'})}</span></button>`).join('')}</div>
<h2>الأوقات المتاحة يوم ${dn(days[shown],{weekday:'long'})}</h2><div class="pick times">${t.map(m=>`<button type="button" data-day="${shown}" data-m="${m}" aria-pressed="${S.day===shown&&S.m===m}">${tm(m)}</button>`).join('')||'<p>ما فيه أوقات هذا اليوم. اختر يوم ثاني.</p>'}</div>`},
()=>`<h1 tabindex="-1">لمين الموعد؟</h1><form novalidate><fieldset><legend class="skip">صاحب الموعد</legend><div class="who"><label><input type="radio" name="w" checked>لي أنا</label><label><input type="radio" name="w">لأحد من أهلي</label></div></fieldset>
<label>اسم المريض<input name="n" autocomplete="name" aria-describedby="e1"></label><span class="er" id="e1"></span><label>رقم الجوال<input name="p" type="tel" inputmode="tel" autocomplete="tel" placeholder="٠٥" aria-describedby="e2"></label><span class="er" id="e2"></span>
<button class="btn lg">أكّد الموعد</button><div role="status" id="st"></div></form>`];
const digits=s=>s.replace(/[٠-٩]/g,c=>c.charCodeAt(0)-1632).replace(/[۰-۹]/g,c=>c.charCodeAt(0)-1776).replace(/[^\d+]/g,'');
const okPhone=s=>/^(05|\+?9665|009665)\d{8}$/.test(digits(s));
function draw(step,focus){$('.steps').innerHTML=N.map((n,i)=>`<li class="${i===step?'on':i<step?'ok':''}"${i===step?' aria-current="step"':''}>${n[1]}</li>`).join('');
$('#step').innerHTML=V[step]()+(step?`<button type="button" class="back">رجوع إلى ${['اختيار العيادة','اختيار الطبيب','اختيار الموعد'][step-1]}</button>`:'');
const r=[['العيادة',S.c!==null&&C[S.c][1],'book'],['الطبيب',S.d!==null&&who(C[S.c][3][S.d]),'book-doctor'],['اليوم',S.day!==null&&full(days[S.day]),'book-time'],['الوقت',S.m!==null&&tm(S.m),'book-time']];
$('#sum').innerHTML=r.map((x,i)=>`<div><dt>${x[0]}</dt><dd>${x[1]?`${x[1]}${i===2?'':`<a href="#${x[2]}" aria-label="غيّر ${x[0]}">غيّر</a>`}`:'<span style="font-weight:400">ما اخترت بعد</span>'}</dd></div>`).join('');
if(focus)$('#step h1').focus({preventScroll:true});
const f=$('#step form');if(f)f.onsubmit=e=>{e.preventDefault();$('#st').innerHTML='';const a=!f.n.value.trim(),b=!okPhone(f.p.value);f.n.setAttribute('aria-invalid',a);f.p.setAttribute('aria-invalid',b);$('#e1').textContent=a?'اكتب اسم المريض.':'';$('#e2').textContent=b?'اكتب رقم جوال سعودي من عشرة أرقام، يبدأ بـ ٠٥.':'';if(a||b)return(a?f.n:f.p).focus();$('#st').innerHTML='<p class="done">هذي نسخة عرض، ما انرسل شي.</p>'}}
$('#step').onclick=e=>{const b=e.target.closest('button');if(!b)return;const x=b.dataset;
if(b.classList.contains('back'))go(N[N.findIndex(n=>'#'+n[0]===location.hash)-1][0]);
else if(x.d!==undefined){if(S.d!==+x.d)Object.assign(S,{d:+x.d,day:null,m:null});shown=0;go('book-time')}
else if(x.show!==undefined){shown=+x.show;draw(2);$(`[data-show="${shown}"]`).focus()}
else if(x.m!==undefined){S.day=+x.day;S.m=+x.m;go('book-info')}};
function route(){const h=location.hash.slice(1),i=N.findIndex(n=>n[0]===h),b=i>=0;
$('#home-view').hidden=b;$('#book-view').hidden=!b;document.body.classList.toggle('booking',b);
document.title=(b?'حجز موعد | ':'')+'مجمع أناة الطبي';
if(b){const max=S.c===null?0:S.d===null?1:S.m===null?2:3;if(i>max)return location.replace('#'+N[max][0]);scrollTo({top:0,behavior:'instant'});draw(i,true)}
else if(h&&h!=='home')document.getElementById(h)?.scrollIntoView();else scrollTo(0,0)}
addEventListener('hashchange',route);route();
$('#big').onclick=e=>{const on=document.documentElement.classList.toggle('big');e.target.setAttribute('aria-pressed',on);e.target.textContent=on?'رجّع الخط':'كبّر الخط'};
