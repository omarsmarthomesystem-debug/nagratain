'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];

// ---- stage: scroll position chooses the sport ----
const NOW=['مسبح 25 متر. المبتدي يبدأ في الضحل، والباقي كل واحد في حارته.',
  'ثمان طاولات ومدرب. إذا جيت لحالك نلقى لك أحد يلعب ضدك.',
  'ملعب كامل. تمرين ساعة ونص، وآخر ربع ساعة لعب.'];
const stage=$('.stage'),pin=$('.pin');let cur=-1;
function setSport(i){if(i===cur)return;cur=i;Op.sport(i);$('#now').textContent=NOW[i];
  $$('.pick button').forEach((b,k)=>b.setAttribute('aria-pressed',k===i))}
const run=()=>stage.offsetHeight-pin.offsetHeight;
function onScroll(){if(run()>50)setSport(Math.max(0,Math.min(2,Math.floor((scrollY-stage.offsetTop)/run()*2.999))))}
addEventListener('scroll',onScroll,{passive:true});
$$('.pick button').forEach((b,i)=>b.onclick=()=>run()>50?scrollTo({top:stage.offsetTop+run()*[0,.5,.9][i]}):setSport(i));
setSport(0);onScroll();
$('#hold').onclick=e=>{const v=e.target.getAttribute('aria-pressed')!=='true';e.target.setAttribute('aria-pressed',v);e.target.textContent=v?'شغّل الحركة':'أوقف الحركة';Op.hold(v)};

// ---- timetable ----
const SPORT=['سباحة','طاولة','سلة'],DAYS=['السبت','الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة'];
const WHO=[['أولاد','ناشئين','رجال'],['بنات','ناشئات','نساء']],AGE=['7 إلى 12','13 إلى 17','18 وفوق'];
// day | "time sport age sex": sport 0 swim 1 table 2 basket, age 0/1/2, sex 0 men 1 women
const WEEK=['6:00 0 2 0|9:00 0 2 1|4:30 0 0 0|6:00 1 1 0|7:30 2 2 0|9:00 0 2 0',
 '6:00 0 2 0|9:00 1 2 1|4:30 2 0 1|6:00 0 1 1|7:30 2 2 1|9:00 1 2 1',
 '6:00 0 2 0|9:00 0 2 1|4:30 1 0 0|6:00 2 1 0|7:30 0 2 0|9:00 1 2 0',
 '6:00 2 2 0|9:00 0 2 1|4:30 0 0 1|6:00 1 1 1|7:30 0 2 1|9:00 2 2 1',
 '6:00 0 2 0|9:00 2 2 1|4:30 2 0 0|6:00 0 1 0|7:30 1 2 0|9:00 2 2 0',
 '6:00 1 2 0|9:00 0 2 1|4:30 1 0 1|6:00 2 1 1|7:30 0 2 1|9:00 1 2 1',
 '4:30 0 0 0|6:00 2 1 0|7:30 1 2 0|9:00 0 2 0'];
const SES=[];
$('#week').innerHTML=WEEK.map((d,di)=>`<section class="day"><h3><span>${DAYS[di]}</span></h3><ol>${d.split('|').map((r,k)=>{
  const[t,s,a,x]=r.split(' ').map((v,i)=>i?+v:v),am=di<6&&k<2,id=SES.push({s,a,x,txt:`${DAYS[di]} ${t} ${am?'ص':'م'}، ${SPORT[s]}، ${WHO[x][a]} ${AGE[a]}`})-1;
  return`<li><button type="button" class="ses s${s}" data-id="${id}"><time>${t}<small>${am?'ص':'م'}</small></time><b>${SPORT[s]}</b><em>${WHO[x][a]} ${AGE[a]}</em></button></li>`}).join('')}</ol></section>`).join('');
$('#ses').innerHTML=SES.map((s,i)=>`<option value="${i}">${s.txt}</option>`).join('');
const plural=n=>n===1?'حصة وحدة':n===2?'حصتين':n<=10?n+' حصص':n+' حصة';
function filter(){const f=new FormData($('#filters')),ok=(k,v)=>f.get(k)===''||+f.get(k)===v;let n=0;
  $$('.ses').forEach(b=>{const s=SES[b.dataset.id],on=ok('sport',s.s)&&ok('age',s.a)&&ok('sex',s.x);n+=on;b.classList.toggle('off',!on);b.disabled=!on;b.parentNode.setAttribute('aria-hidden',!on)});
  $('#count').textContent=n?`${plural(n)} في الأسبوع. اضغط الحصة عشان تجربها.`:'ما فيه حصة بهالاختيار. غيّر العمر أو الرياضة.'}
$('#filters').onchange=filter;filter();
$('#week').onclick=e=>{const b=e.target.closest('.ses');if(!b)return;$('#ses').value=b.dataset.id;$('#tajruba').scrollIntoView();$('#nm').focus({preventScroll:true})};

// ---- membership, in whole riyals; every product below is an integer ----
const PRICE={adults:[220,340,420],juniors:[160,240,300]},OFF={1:0,3:10,12:20},people={adults:1,juniors:1};
function quote(ad,jr,sp,mo){const a=ad*PRICE.adults[sp-1]*mo,j=jr*PRICE.juniors[sp-1]*mo,off=(a+j)*OFF[mo]/100,total=a+j-off;
  return{a,j,off,total,vat:Math.round(total*15/115*100)/100}}
console.assert(quote(1,1,1,1).total===380&&quote(2,1,2,3).total===2484&&quote(1,2,3,12).total===9792,'quote is wrong');
const nf=n=>n.toLocaleString('en-US',{maximumFractionDigits:2});
function bill(){const f=new FormData($('#calc')),sp=+f.get('sports'),mo=+f.get('months'),q=quote(people.adults,people.juniors,sp,mo);
  const each=(k,l)=>people[k]?[[`${l}: ${people[k]} × ${PRICE[k][sp-1]} ريال${mo>1?` × ${mo} ${mo>10?'شهر':'شهور'}`:''}`,nf(q[k==='adults'?'a':'j'])]]:[];
  const L=[...each('adults','كبار'),...each('juniors','صغار وناشئين'),...(q.off?[[`خصم المدة ${OFF[mo]}%`,'−'+nf(q.off)]]:[]),['منها ضريبة 15%، داخلة في السعر',nf(q.vat)]];
  $('#total').textContent=nf(q.total);$('.total').classList.toggle('k',q.total>9999);
  $('#lines').innerHTML=q.total?L.map(([a,b])=>`<div><dt>${a}</dt><dd dir="ltr">${b}</dd></div>`).join(''):'<div><dt>زِد شخص واحد على الأقل.</dt></div>';
  $$('.stepper button').forEach(b=>{const v=people[b.dataset.n]+ +b.dataset.d;b.disabled=v<0||v>6})}
$('#calc').onchange=bill;$('#calc').onsubmit=e=>e.preventDefault();
$('#calc').onclick=e=>{const b=e.target.closest('[data-n]');if(!b)return;const k=b.dataset.n;people[k]+=+b.dataset.d;$('#'+k).textContent=people[k];bill()};
bill();

// ---- pattern strips in SVG, same family of tiles ----
const HEX=['#1c2bc0','#ff5a1f','#ff9fb2','#f7f1e3'];
function tiles(w,h,seed){let s=[...seed].reduce((a,c)=>(a*31+c.codePointAt(0))>>>0,7);const rnd=n=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return Math.floor(s/4294967296*n)};
  let o='';for(let y=0;y<h;y++)for(let x=0;x<w;x++){const g=rnd(4),i=(g+1+rnd(3))%4,k=rnd(5),r=rnd(4)*90;
    const d=k===0?'<circle cx=".5" cy=".5" r=".5"/>':k===1?'<path d="M0 0h1v.2H0zM0 .4h1v.2H0zM0 .8h1V1H0z"/>':k===2?'<path d="M0 .5a.5.5 0 0 1 1 0V1H0z"/>':'<path d="M0 0h1A1 1 0 0 1 0 1z"/>';
    o+=`<path fill="${HEX[g]}" d="M${x} ${y}h1.01v1.01h-1.01z"/><g transform="translate(${x} ${y}) rotate(${r} .5 .5)" fill="${HEX[i]}"><g class="t" style="animation-delay:${(x+y)*35}ms">${d}</g></g>`}
  return o}
$('#cardart').innerHTML=tiles(10,6,'ربع الحي');
const band=()=>{const w=innerWidth<700?12:32;$('#band').setAttribute('viewBox',`0 0 ${w} 2`);$('#band').innerHTML=tiles(w,2,'četvrt')};band();addEventListener('resize',band);
$('#lanes').innerHTML=[0,1,2,3,4,5].map(i=>`<path d="M${84+i*86} ${338+(i%2)*22}a21 21 0 0 0 42 0z"/>`).join('');

$('#join').onsubmit=e=>{e.preventDefault();const n=$('#nm').value.trim();
  $('#nm-e').textContent=n?'':'اكتب اسمك، أو أي اسم.';$('#nm').setAttribute('aria-invalid',!n);if(!n)return $('#nm').focus();
  $('#cardart').innerHTML=tiles(10,6,n);$('#c-name').textContent=n;$('#c-ses').textContent=SES[$('#ses').value].txt;$('#c-note').textContent='هذي نسخة عرض، ما انرسل شي.';
  const c=$('#card');c.classList.remove('flip');void c.offsetWidth;c.classList.add('flip');c.focus({preventScroll:true});c.scrollIntoView({block:'center'})};
