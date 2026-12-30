const $=s=>document.querySelector(s),ar=n=>n.toLocaleString('ar-SA-u-nu-arab');
// frames are computed for the real box so the braid is never stretched
const fr=(el,cls,o)=>{const w=el.clientWidth,h=el.clientHeight;if(!w)return;el.querySelector(':scope>.'+cls)?.remove();el.insertAdjacentHTML('afterbegin',`<svg class="${cls}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${Orn.frame(w,h,o)}</svg>`)};
const label=p=>`<svg viewBox="0 0 400 500" preserveAspectRatio="xMidYMin meet" aria-hidden="true">${Orn.rosette(200,158,86,p.k,.8)}</svg>`;
$('.notes').innerHTML=Object.entries(NOTES).map(([k,v])=>`<button type="button" aria-pressed="false" data-n="${k}">${v}</button>`).join('');
$('.sheet').innerHTML=P.map(p=>`<a class="lab" id="l-${p.id}" href="#p-${p.id}" style="--lb:${p.bg};--li:${p.ink}">${label(p)}<h3>${p.name}</h3><p>${[...new Set(p.notes.flat())].slice(0,3).map(n=>NOTES[n]).join('، ')}</p></a>`).join('');
const on=new Set();
function match(){const n=[...on],r=P.map(p=>[p,n.filter(x=>p.notes.flat().includes(x))]),best=Math.max(...r.map(x=>x[1].length));
r.forEach(([p,m])=>$('#l-'+p.id).classList.toggle('off',n.length>0&&(m.length<best||!best)));
document.querySelectorAll('[data-n]').forEach(b=>b.setAttribute('aria-pressed',on.has(b.dataset.n)));
const top=r.filter(x=>x[1].length===best),names=top.map(x=>x[0].name).join('، و');
$('.say').innerHTML=!n.length?'':(best===n.length?`${names}: ${top.length>1?'فيها':'فيه'} كل اللي اخترته.`:`ما فيه عطر يجمعها كلها. الأقرب ${names}${top.length===1?`، وفيه ${top[0][1].map(x=>NOTES[x]).join(' و')}`:''}.`)+' <button type="button" id="clr">امسح الاختيار</button>'}
$('.notes').onclick=e=>{const k=e.target.dataset.n;if(k){on.has(k)?on.delete(k):on.add(k);match()}};
$('.say').onclick=e=>{if(e.target.id==='clr'){on.clear();match();$('[data-n]').focus()}};

const view=p=>{const i=P.indexOf(p),a=P[(i+5)%6],b=P[(i+1)%6],ns=l=>l.map(n=>NOTES[n]).join(' و');
return`<h1 tabindex="-1">${p.name}</h1><p class="line">${p.line}</p>
<div class="three"><div class="pyr"><div><h2>القمة</h2><b>${ns(p.notes[0])}</b></div><div><h2>القلب</h2><b>${ns(p.notes[1])}</b></div><div><h2>القاعدة</h2><b>${ns(p.notes[2])}</b></div></div>
<figure class="fig"><img src="${p.id}.webp" width="800" height="1000" alt="قارورة ${p.name}"></figure>
<div class="txt">${Orn.rule(260)}<p>${p.text}</p><p><b>${p.when}</b></p>${Orn.rule(260)}</div></div>
<form class="ord" novalidate><fieldset><legend class="skip">الحجم</legend><label><input type="radio" name="s" value="0" checked>٥٠ مل</label><label><input type="radio" name="s" value="1">١٠٠ مل</label><label><input type="checkbox" name="g">تغليف هدية (${ar(25)} ريال)</label></fieldset>
<p class="tot" aria-live="polite"></p>
<div class="two"><label>الاسم<input name="n" autocomplete="name" required aria-describedby="e1"><span class="er" id="e1"></span></label><label>الجوال أو البريد<input name="c" required aria-describedby="e2"><span class="er" id="e2"></span></label></div>
<button>اطلب ${p.name}</button><p class="ok" role="status"></p></form>
<nav class="np" aria-label="عطور أخرى"><a href="#p-${a.id}">${a.name}</a><a href="#labels">كل العطور</a><a href="#p-${b.id}">${b.name}</a></nav>`};
let first=true;
function route(){const h=location.hash.slice(1),p=P.find(x=>'p-'+x.id===h),pv=$('#pf-view'),hv=$('#home-view');
hv.hidden=!!p;pv.hidden=!p;document.body.style.setProperty('--pg',p?p.wash:'');pv.style.setProperty('--ac',p?p.id==='neroli'?'#7a5610':p.id==='musk'||p.id==='rose'?p.ink:p.bg:'');
document.title=(p?p.name+' | ':'')+'دار ردينة للعطور والعود';
if(p){pv.innerHTML=view(p);const f=$('.ord'),tot=()=>{const v=p.price[+f.s.value]+(f.g.checked?25:0);$('.tot').textContent=ar(v)+' ريال'};f.onchange=tot;tot();
f.onsubmit=e=>{e.preventDefault();$('.ok').textContent='';let bad;for(const x of[f.n,f.c]){const no=!x.value.trim();x.setAttribute('aria-invalid',no);x.nextElementSibling.textContent=no?'هذا الحقل مطلوب.':'';if(no)bad=bad||x}if(bad)return bad.focus();$('.ok').textContent='هذي نسخة عرض، ما انرسل شي.';setTimeout(frames)};
scrollTo(0,0);if(!first)$('.pf h1').focus({preventScroll:true})}
else if(h&&h!=='home')document.getElementById(h)?.scrollIntoView();else if(!first)scrollTo(0,0);
first=false;frames()}
function frames(){const s=innerWidth<760;const hero=$('.hero');fr(hero,'fr',s?{band:16,c:30,s:.7}:{band:26,c:58,s:.9});
document.querySelectorAll('.lab').forEach(l=>fr(l,'fr',s?{band:11,c:24,s:.55,e:7}:{band:20,c:44,s:.8,e:14}));
if($('.fig'))fr($('.fig'),'fr',s?{band:14,c:30,s:.7}:{band:18,c:42,s:.8});if($('.ord'))fr($('.ord'),'fr',s?{band:14,c:30,s:.7}:{band:22,c:50,s:.8})}
addEventListener('hashchange',route);let t;addEventListener('resize',()=>{clearTimeout(t);t=setTimeout(frames,120)});route();
