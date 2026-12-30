// Engraved ornament computed as SVG paths: guilloche rosettes, braided borders, plaque frames.
const Orn=(()=>{
const f=n=>n.toFixed(2),T=Math.PI*2;
const poly=(fn,n)=>{let d='';for(let i=0;i<=n;i++){const[x,y]=fn(i/n);d+=(i?'L':'M')+f(x)+' '+f(y)}return d};
// a ring of phase-shifted waves: petals p, between radii a..b, m threads
const ring=(cx,cy,a,b,p,m,pow=1)=>{let d='';for(let j=0;j<m;j++)d+=poly(t=>{const c=Math.cos(p*t*T+j/m*T),w=(1+Math.sign(c)*Math.abs(c)**pow)/2,r=a+(b-a)*w,q=t*T-T/4;return[cx+r*Math.cos(q),cy+r*Math.sin(q)]},p*22);return d};
const circ=(cx,cy,r)=>`M${f(cx-r)} ${f(cy)}a${f(r)} ${f(r)} 0 1 0 ${f(2*r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2*r)} 0`;
// plaque with concave corners, inset by i
const plaque=(x,y,w,h,c,i=0)=>{x+=i;y+=i;w-=2*i;h-=2*i;return`M${f(x+c)} ${f(y)}H${f(x+w-c)}A${f(c)} ${f(c)} 0 0 0 ${f(x+w)} ${f(y+c)}V${f(y+h-c)}A${f(c)} ${f(c)} 0 0 0 ${f(x+w-c)} ${f(y+h)}H${f(x+c)}A${f(c)} ${f(c)} 0 0 0 ${f(x)} ${f(y+h-c)}V${f(y+c)}A${f(c)} ${f(c)} 0 0 0 ${f(x+c)} ${f(y)}Z`};
// braid along a straight edge; whole number of waves so both ends meet the corners exactly
const braid=(x0,y0,x1,y1,amp,pitch,m=3)=>{const L=Math.hypot(x1-x0,y1-y0),n=Math.max(1,Math.round(L/pitch)),ux=(x1-x0)/L,uy=(y1-y0)/L;let d='';for(let j=0;j<m;j++)d+=poly(t=>{const o=amp*Math.sin(Math.PI*2*n*t+j/m*T);return[x0+ux*L*t-uy*o,y0+uy*L*t+ux*o]},n*14);return d};
// kinds: petals and rhythm differ per perfume
const KINDS=[[12,5],[16,4],[9,7],[10,6],[14,5],[8,8]];
const rosette=(cx,cy,R,k,s)=>{const[p,m]=KINDS[k];return`<g fill="none" stroke="currentColor" stroke-width="${s}"><path d="${ring(cx,cy,R*.62,R,p,m)}"/><path d="${ring(cx,cy,R*.3,R*.62,p,m,.8)}"/><path d="${ring(cx,cy,R*.1,R*.3,p/(p%2?1:2),4)}"/><path d="${circ(cx,cy,R*.62)}${circ(cx,cy,R*1.05)}${circ(cx,cy,R*.07)}" stroke-width="${s*1.5}"/></g>`};
// full frame: outer rule, braided band, inner rule, corner rosettes
const frame=(w,h,o={})=>{const g=o.band||22,c=o.c||44,s=o.s||.8,e=o.e||6;const m=e+g/2;
return`<g fill="none" stroke="currentColor"><path stroke-width="${s*2.4}" d="${plaque(e,e,w-2*e,h-2*e,c)}"/><path stroke-width="${s}" d="${plaque(e,e,w-2*e,h-2*e,c,g)}${plaque(e,e,w-2*e,h-2*e,c,g+4)}"/><path stroke-width="${s*.8}" d="${braid(e+c+g,m,w-e-c-g,m,g*.3,g*1.15)}${braid(e+c+g,h-m,w-e-c-g,h-m,g*.3,g*1.15)}${braid(m,e+c+g,m,h-e-c-g,g*.3,g*1.15)}${braid(w-m,e+c+g,w-m,h-e-c-g,g*.3,g*1.15)}"/>${[[e+c*.36,e+c*.36],[w-e-c*.36,e+c*.36],[e+c*.36,h-e-c*.36],[w-e-c*.36,h-e-c*.36]].map(q=>`<path stroke-width="${s*.8}" d="${ring(...q,c*.12,c*.42,8,3)}${circ(...q,c*.46)}"/>`).join('')}</g>`};
const rule=(w,h=18)=>`<svg class="rule" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><g fill="none" stroke="currentColor"><path stroke-width=".8" d="${braid(0,h/2,w/2-h,h/2,h*.2,h*.9)}${braid(w/2+h,h/2,w,h/2,h*.2,h*.9)}${ring(w/2,h/2,h*.14,h*.46,8,1)}"/></g></svg>`;
return{rosette,frame,rule,ring,circ,plaque,braid};
})();
if(typeof module!=='undefined')module.exports=Orn;
