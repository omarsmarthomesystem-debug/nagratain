// quote rules, separate from the page so they can be tested with node (quote.test.js)
const Q=(()=>{
const lat=s=>String(s||'').replace(/[٠-٩]/g,d=>d.charCodeAt(0)-1632).replace(/٫/g,'.').replace(/[,٬\s]/g,'');
const num=n=>Number(n).toLocaleString('en-US');
const O={
 work:{build:'مقاولات',maintain:'صيانة',operate:'تشغيل'},
 task:{
  build:{new:'بناء جديد',repair:'ترميم وتدعيم',finish:'تشطيبات',mep:'أعمال كهروميكانيكية',roof:'عزل أسطح'},
  maintain:{ac:'تكييف',elec:'كهرباء ومولدات',plumb:'سباكة ومضخات',fire:'مكافحة حريق',lift:'مصاعد',roof:'أسطح وعزل'},
  operate:{ac:'فنيين تكييف',elec:'فنيين كهرباء',plumb:'فنيين سباكة',sup:'مشرف موقع',clean:'نظافة',garden:'حدائق'}},
 place:{villa:'فيلا أو بيت',flats:'عمارة سكنية',office:'مكاتب',shop:'محلات أو مجمع',school:'مدرسة',store:'مستودع أو مصنع',other:'غير ذلك'},
 papers:{full:'مخططات كاملة',part:'مخططات أولية',none:'ما فيه مخططات'},
 mode:{year:'عقد سنوي',once:'إصلاح محدد'},
 shift:{1:'وردية واحدة',2:'ورديتين',3:'ثلاث ورديات'},
 visit:{am:'الصباح',pm:'بعد الظهر',any:'أي وقت'}};
const need={work:'اختر نوع العمل.',task:'اختر بند واحد على الأقل.',place:'اختر نوع المبنى.',papers:'حدّد وضع المخططات.',mode:'اختر عقد سنوي أو إصلاح محدد.',shift:'حدّد عدد الورديات.',visit:'اختر وقت المعاينة.'};
const extra=d=>({build:'papers',maintain:'mode',operate:'shift'})[d.work];
const steps=[
 {id:'work',t:'نوع العمل',f:()=>['work']},
 {id:'scope',t:'البنود',f:d=>['task',extra(d)]},
 {id:'site',t:'الموقع',f:()=>['place','city','area','floors']},
 {id:'time',t:'الموعد',f:()=>['start','visit','note']},
 {id:'you',t:'بياناتك',f:()=>['name','contact']}];
const whole=(v,a,b)=>/^\d+$/.test(lat(v))&&+lat(v)>=a&&+lat(v)<=b;
function check(k,d,today){
 const v=typeof d[k]==='string'?d[k].trim():d[k];
 if(k==='task')return Array.isArray(v)&&v.some(x=>O.task[d.work]&&O.task[d.work][x])?'':need.task;
 if(need[k])return O[k][v]?'':need[k];
 if(k==='city')return v&&v.length>1?'':'اكتب المدينة أو الحي.';
 if(k==='area')return whole(v,10,1000000)?'':'اكتب المساحة بالمتر المربع، رقم صحيح من 10 إلى 1,000,000.';
 if(k==='floors')return whole(v,1,100)?'':'اكتب عدد الأدوار، من 1 إلى 100.';
 if(k==='start')return !v?'اختر تاريخ البداية.':v<today?'التاريخ هذا عدّى. اختر اليوم أو بعده.':'';
 if(k==='name')return v&&v.length>1?'':'اكتب اسمك.';
 if(k==='contact'){const p=lat(v).replace(/-/g,'');return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v||'')||/^(05|\+?9665|009665)\d{8}$/.test(p)?'':'اكتب جوال يبدأ بـ 05 وفيه عشر أرقام، أو بريد صحيح.'}
 return ''}
const day=v=>{const[y,m,d]=v.split('-').map(Number);return `${d} ${['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'][m-1]} ${y}`};
const label={work:'نوع العمل',task:'البنود',papers:'المخططات',mode:'نوع الصيانة',shift:'الورديات',place:'نوع المبنى',city:'المدينة أو الحي',area:'المساحة',floors:'عدد الأدوار',start:'تاريخ البداية',visit:'وقت المعاينة',note:'ملاحظات',name:'الاسم',contact:'الجوال أو البريد'};
function show(k,d){const v=d[k];if(k==='task')return v.filter(x=>O.task[d.work][x]).map(x=>O.task[d.work][x]).join('، ');if(O[k])return O[k][v];if(k==='area')return num(lat(v))+' م²';if(k==='floors')return num(lat(v));if(k==='start')return day(v);return(v||'').trim()||'بدون'}
const summary=d=>steps.map((s,i)=>({step:i,t:s.t,rows:s.f(d).map(k=>[label[k],show(k,d)])}));
return{O,steps,check,summary,label,lat}})();
if(typeof module!=='undefined')module.exports=Q;
