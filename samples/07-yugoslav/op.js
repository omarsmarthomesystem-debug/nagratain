'use strict';
/* One grid, seven tiles. A pose is drawn as plain geometry, then the matcher finds
   the biggest square, circle, quarter, half or leaf that describes each patch of it. */
const Op = (() => {
  const BLUE=0, ORANGE=1, PINK=2, CHALK=3, INK=4, BLUE2=5, PINK2=6, ORANGE2=7,
        S_OC=8, S_BC=9, S_IC=10, BALL=11, RINGS=12, HEAD=13, WATER=20;             // 8+ are stripes
  const PAL = ['1c2bc0','ff5a1f','ff9fb2','f7f1e3','111111','1621a0','fb849c','f04a10']
    .flatMap(h => [0,2,4].map(i => parseInt(h.substr(i,2),16)/255));

  // ---- figures, on a 24x24 field, everyone faces left ----
  const dot=(x,y,r,c)=>['c',x,y,r,c], box=(a,b,x,y,c)=>['b',a,b,x,y,c], pie=(cx,cy,sx,sy,R,c,r=0)=>['q',cx,cy,sx,sy,R,r,c];
  // a limb is a walk, two cells wide: "3" goes forward 3, "l2" and "r2" turn on a radius of 2
  const limb=(c,x,y,dir,walk)=>{const o=[];let[dx,dy]={U:[0,-1],D:[0,1],L:[-1,0],R:[1,0]}[dir];
    const cap=()=>o.push(dot(x,y,1,c));cap();
    for(const w of walk.split(' ')){
      if(w>0){const X=x+dx*w,Y=y+dy*w;o.push(box(Math.min(x,X)-Math.abs(dy),Math.min(y,Y)-Math.abs(dx),Math.max(x,X)+Math.abs(dy),Math.max(y,Y)+Math.abs(dx),c));x=X;y=Y}
      else{const g=w[0]==='l'?1:-1,r=+w[1],nx=dy*g,ny=-dx*g;o.push(pie(x+nx*r,y+ny*r,dx-nx,dy-ny,r+1,c,r-1));
        x+=(dx+nx)*r;y+=(dy+ny)*r;dx=nx;dy=ny}}
    cap();return o};
  // striped torso with round shoulders, 4 wide
  const torso=(x,y,h,c)=>[pie(x+2,y+2,-1,-1,2,c),pie(x+2,y+2,1,-1,2,c),box(x,y+2,x+4,y+h,c)];

  const FLAT=limb(ORANGE,18,16,'R','4'), KICK=limb(ORANGE,18,16,'R','2 l1 1');
  const swim=(arm,kick,drops)=>[dot(19,5,3,RINGS), ...drops.map(([x,y])=>dot(x,y,.5,CHALK)),
    pie(14,15,1,-1,2,ORANGE), pie(12,15,-1,-1,2,ORANGE), box(12,13,14,15,ORANGE), box(10,15,20,17,ORANGE), ...kick, dot(8,15,2,HEAD), ...arm, box(-99,17,99,99,WATER)];
  const ping=(front,back,grip,bat,ball)=>[
    box(-99,14,8,15,INK), box(-99,15,8,16,CHALK), box(4,16,5,99,INK), box(1,12,2,14,CHALK),
    ...back, ...limb(BLUE,17,14,'D','1 l2 r2 4'), ...limb(BLUE,15,14,'D','1 r2 l2 4'), box(9,23,12,24,INK), box(19,23,22,24,INK),
    ...torso(14,7,7,S_OC), dot(15,4,2,BLUE), ...front, box(...grip,ORANGE), dot(...bat,2,INK), dot(...ball,1,CHALK)];
  const ballin=(ball,arm,back,x,y,l1,l2)=>[
    box(0,2,1,10,INK), box(1,8,6,9,CHALK), box(2,9,5,12,S_IC), box(-99,23,99,24,INK),
    ...back, ...l1, ...l2, ...torso(x,y,6,S_BC), dot(x+2,y-3,2,BLUE), ...arm, dot(...ball,2,BALL)];

  const SPORTS=[
    {name:'سبّاح', ground:BLUE, deco:BLUE2, poses:[
      swim(limb(ORANGE,13,14,'U','1 l4 1 l4 2'),KICK,[[23.5,13.5],[22.5,11.5]]),
      swim(limb(ORANGE,13,13,'U','l2 5 l2 2'),FLAT,[[22.5,13.5],[1.5,14.5],[2.5,12.5]]),
      swim(limb(ORANGE,13,14,'U','2 r3 1 r3 1'),FLAT,[[23.5,14.5],[4.5,15.5]])]},
    {name:'لاعب تنس طاولة', ground:PINK, deco:PINK2, poses:[
      ping(limb(BLUE,14,9,'L','l2 r1'), limb(BLUE,18,9,'R','r2 1'),[9,11.5,10,12.5],[7,12],[3,10]),
      ping(limb(BLUE,15,9,'L','2 r3'), limb(BLUE,18,9,'R','r2 1'),[9.5,4,10.5,5],[10,2],[3,6]),
      ping(limb(BLUE,14,9,'L','l2 r1 1'), limb(BLUE,18,9,'R','2 r1'),[20.5,11,21.5,12],[21,14],[5,8])]},
    {name:'لاعب كرة سلة', ground:ORANGE, deco:ORANGE2, poses:[
      ballin([10,3], limb(BLUE,12,10,'L','r2 2'), limb(BLUE,16,10,'R','r2 1'),12,9,
        limb(BLUE,13,15,'D','r2 l2 1'), limb(BLUE,15,15,'D','1 l3 2')),
      ballin([6,5], limb(BLUE,12,10,'L','r1 3 l1'), limb(BLUE,16,10,'R','r2 1'),12,9,
        limb(BLUE,13,15,'D','6'), limb(BLUE,15,15,'D','1 l2 r2')),
      ballin([7,20], limb(BLUE,12,12,'L','2 l3 2'), limb(BLUE,16,12,'R','r2 1'),12,10,
        limb(BLUE,13,16,'D','6'), limb(BLUE,15,16,'D','1 l2 r2 1'))]}];

  const colourAt=(fig,x,y,ground)=>{
    for(let i=fig.length;i--;){const s=fig[i];
      if(s[0]==='c'){if((x-s[1])**2+(y-s[2])**2<s[3]**2)return s[4]}
      else if(s[0]==='b'){if(x>s[1]&&x<s[3]&&y>s[2]&&y<s[4])return s[5]}
      else{const u=(x-s[1])*s[3],v=(y-s[2])*s[4],h=Math.hypot(u,v);if(u>0&&v>0&&h<s[5]&&h>=s[6])return s[7]}}
    return ground};

  // ---- tiles; the shader repeats these same definitions ----
  const inside=(k,x,y,s)=>k===1||(k===2?Math.hypot(x,y)<.5:k===3?Math.hypot(x+.5,y+.5)<1:k===4?y<0:
    k===5?Math.hypot(x,y+.5)<.5:k===6?y<0||Math.hypot(x,y)<.5:k===8?Math.hypot(x+.5,y+.5)<1&&Math.hypot(x+.5,y+.5)>=1-2/s:Math.hypot(x+.5,y+.5)<1&&Math.hypot(x-.5,y-.5)<1);
  const TURNS=[0,1,1,4,4,4,4,2], SUB=5, masks={};
  for(let s=1;s<=5;s++){masks[s]=[];const n=s*SUB;
    for(let k=1;k<8;k++)for(let r=0;r<TURNS[k];r++){const m=new Uint8Array(n*n);
      for(let j=0;j<n;j++)for(let i=0;i<n;i++){let x=(i+.5)/n-.5,y=(j+.5)/n-.5;for(let q=0;q<r;q++)[x,y]=[y,-x];m[j*n+i]=inside(k,x,y,s)?1:0}
      masks[s].push({k,r,m})}}

  function build(sport,pose,W,H){
    const S=SPORTS[sport],fig=S.poses[pose],fx=Math.floor((W-24)/2),fy=H-24,
      n=W*SUB,map=new Uint8Array(n*H*SUB),used=new Uint8Array(W*H),out=new Uint8Array(W*H*8);
    for(let j=0;j<H*SUB;j++)for(let i=0;i<n;i++)map[j*n+i]=colourAt(fig,(i+.5)/SUB-fx,(j+.5)/SUB-fy,S.ground);
    const put=(x,y,s,k,r,ink,ground,size=1)=>{
      for(let j=0;j<s;j++)for(let i=0;i<s;i++){if(x+i>=W||y+j>=H||x+i<0)continue;const c=(y+j)*W+x+i;used[c]=1;
        out.set([k,r,ink,ground],c*4*2);out.set(k===1?[1,0,0,200]:[s,i,j,Math.round(size*200)],c*8+4)}};
    for(let y=Math.max(0,fy+17);y<H;y++)for(let x=0;x<W;x++)if(map[y*SUB*n+x*SUB]===WATER)used[y*W+x]=1;
    // shapes that already sit on the grid keep their own tile
    for(const g of fig){if(g[0]==='b')continue;let k,r=0,s,x,y;
      if(g[0]==='c'){k=2;s=g[3]*2;x=g[1]-g[3];y=g[2]-g[3]}
      else{k=g[6]?8:3;s=g[5];x=g[3]>0?g[1]:g[1]-s;y=g[4]>0?g[2]:g[2]-s;r=g[3]>0?(g[4]>0?0:3):(g[4]>0?1:2)}
      x+=fx;y+=fy;const c=g[g.length-1],q=s*SUB,seen={};let bad=x<0||y<0||x+s>W||y+s>H;
      for(let j=0;!bad&&j<s;j++)for(let i=0;i<s;i++)if(used[(y+j)*W+x+i])bad=true;
      if(bad)continue;let miss=0;
      for(let j=0;j<q;j++)for(let i=0;i<q;i++){let X=(i+.5)/q-.5,Y=(j+.5)/q-.5;for(let t=0;t<r;t++)[X,Y]=[Y,-X];
        const h=map[(y*SUB+j)*n+x*SUB+i];if(inside(k,X,Y,s))miss+=h!==c;else seen[h]=(seen[h]||0)+1}
      const rest=Object.entries(seen).sort((a,b)=>b[1]-a[1]),odd=rest.slice(1).reduce((t,e)=>t+e[1],0);
      if(miss+odd<q*q*.008)put(x,y,s,k,r,c,+rest[0][0])}
    const cnt=[new Uint16Array(32),new Uint16Array(32)];
    for(let s=5;s;s--){const N=(s*SUB)**2,tol=s===1?1:.012;
      for(let y=0;y+s<=H;y++)cell:for(let x=0;x+s<=W;x++){
        for(let j=0;j<s;j++)for(let i=0;i<s;i++)if(used[(y+j)*W+x+i])continue cell;
        const px=[],q=s*SUB;let same=true;
        for(let j=0;j<q;j++)for(let i=0;i<q;i++){const c=map[(y*SUB+j)*n+x*SUB+i];px.push(c);if(c!==px[0])same=false}
        if(same){ if(px[0]===S.ground||px[0]===WATER||s>3)continue; put(x,y,s,1,0,px[0],px[0]); continue}
        let best=null;
        for(const t of masks[s]){cnt[0].fill(0);cnt[1].fill(0);
          for(let i=0;i<N;i++)cnt[t.m[i]][px[i]]++;
          let a=0,b=0;for(let c=1;c<32;c++){if(cnt[1][c]>cnt[1][a])a=c;if(cnt[0][c]>cnt[0][b])b=c}
          const e=N-cnt[1][a]-cnt[0][b];if(!best||e<best.e)best={e,t,a,b}}
        if(best.e<=tol*N&&(s===1||best.a!==best.b))put(x,y,s,best.t.k,best.t.r,best.a,best.b)}}
    // what is left is open ground (a progression of circles) or water (scallops that swap sides on each stroke)
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){const c=map[(y*SUB+2)*n+x*SUB+2],u=x-fx,v=y-fy;
      if(used[y*W+x]&&c!==WATER)continue;
      if(c===WATER){const row=v-17,flip=(row+pose)&1,X=x-((u+flip*1+100)&1);
        const ink=[CHALK,PINK,BLUE,CHALK,ORANGE,BLUE,PINK][row%7],gr=[PINK,BLUE,CHALK,ORANGE,BLUE,PINK,BLUE][row%7];
        // half-circles two cells wide, one row deep: a size-2 tile cut by the row
        const o=y*W+x;out.set([5,0,ink,gr],o*8);out.set([2,x-X,0,200],o*8+4)}
      else{const w=.5+.5*Math.sin(Math.hypot(u-12,(v-10)*1.15)*.62-sport*1.7);put(x,y,1,2,0,S.deco,S.ground,.16+.8*w*w)}}
    return out}

  // ---- renderer ----
  const cv=document.getElementById('op'),still=matchMedia('(prefers-reduced-motion:reduce)');
  const VS='attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FS=`precision highp float;
uniform sampler2D A,B;uniform vec2 G,O,R;uniform vec3 M;uniform vec2 V;uniform float C,T,D,S;uniform vec2 Z;uniform vec3 P[8];
vec3 solid(int i){for(int k=0;k<8;k++)if(k==i)return P[k];return P[3];}
vec3 col(float f,vec2 w,float px,vec2 u,float s4){int i=int(f+.5);if(i<8)return solid(i);
 if(i==11){float e=min(min(abs(u.x),abs(u.y)),abs(length(vec2(abs(u.x)-.62,u.y))-.36));return mix(P[4],P[3],clamp((.028-e)*s4*px+.5,0.,1.));}
 if(i==13){vec3 h=mix(P[1],P[3],clamp((-.06-u.y-u.x*.35)*s4*px+.5,0.,1.));float e=min(length(u-vec2(-.27,.04))-.105,max(abs(u.y-.04)-.022,abs(u.x-.1)-.4));return mix(P[4],h,clamp(e*s4*px+.5,0.,1.));}
 if(i==12){float h=length(u)*7.;return mix(P[2],P[0],clamp((abs(fract(h)-.5)-.28)*s4*px/7.+.5,0.,1.)*step(h,3.45));}
 float v=i==10?w.x:w.y;float s=clamp((abs(fract(v)-.5)-.25)*px+.5,0.,1.);
 return mix(i==8?P[1]:i==9?P[0]:P[4],P[3],s);}
float sd(int k,vec2 u,float s){
 if(k==8){float h=length(u+.5);return max(h-1.,1.-2./s-h);}
 if(k==2)return length(u)-.5; if(k==3)return length(u+.5)-1.; if(k==4)return u.y;
 if(k==5)return length(u+vec2(0.,.5))-.5; if(k==6)return u.y<0.?-1.:length(u)-.5;
 if(k==7)return max(length(u+.5),length(u-.5))-1.; return -1.;}
vec3 cell(sampler2D t,vec2 c,vec2 f,float px){
 vec4 a=floor(texture2D(t,vec2((c.x*2.+.5)/(G.x*2.),(c.y+.5)/G.y))*255.+.5),b=floor(texture2D(t,vec2((c.x*2.+1.5)/(G.x*2.),(c.y+.5)/G.y))*255.+.5);
 float s=b.x,z=b.w/200.;vec2 u=((f+b.yz)/s-.5)/z;
 for(int i=0;i<3;i++)if(float(i)<a.y)u=vec2(u.y,-u.x);
 float d=sd(int(a.x+.5),u,s)*s*z*px;
 return mix(col(a.w,c+f,px,u,s),col(a.z,c+f,px,u,s),clamp(.5-d,0.,1.));}
void main(){
 vec2 p=(vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)+O)/C;float px=C;
 vec2 d=p-M.xy;float r=length(d)/6.5;
 if(r<1.){float w=(1.-r*r);w*=w*M.z;p=M.xy+d*(1.-.5*w)-V*w;px=C/max(.35,1.-.5*w);}
 p=clamp(p,vec2(0.),G-.001);
 vec2 c=floor(p),f=p-c;
 float q=clamp((T-distance(c+.5,Z)*S)/D,0.,1.);q=q*q*(3.-2.*q);
 vec3 o;
 if(q>=1.)o=cell(B,c,f,px);else{o=cell(A,c,f,px);
  vec2 h=vec2((c.x*2.+.5)/(G.x*2.),(c.y+.5)/G.y),g2=h+vec2(.5/G.x,0.);
  bool still=texture2D(A,h)==texture2D(B,h)&&texture2D(A,g2)==texture2D(B,g2);
  if(q>0.&&!still){float an=(1.-q)*1.5708;vec2 g=f-.5;g=vec2(cos(an)*g.x-sin(an)*g.y,sin(an)*g.x+cos(an)*g.y)/q;
   vec2 e=abs(g);if(max(e.x,e.y)<.5)o=cell(B,c,g+.5,px*q);}}
 gl_FragColor=vec4(o,1.);}`;

  let gl,U,texA,texB,W=0,H=0,C=1,from,to,t0=0,D=.3,S=.01,Z=[12,12],raf=0,visible=true;
  let sport=2,pose=0,held=false,timer=0;
  const m={x:0,y:0,s:0,vx:0,vy:0,tx:0,ty:0,on:0},cache={};
  const get=(s,p)=>cache[[s,p,W,H]]||(cache[[s,p,W,H]]=build(s,p,W,H));

  function initGL(){
    gl=cv.getContext('webgl',{antialias:false,alpha:false,preserveDrawingBuffer:false});if(!gl)return;
    const pr=gl.createProgram();
    for(const[t,s]of[[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);
      if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(h));gl.attachShader(pr,h)}
    gl.linkProgram(pr);gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);gl.bindAttribLocation(pr,0,'a');gl.linkProgram(pr);gl.useProgram(pr);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
    U=n=>gl.getUniformLocation(pr,n);const loc={};for(const n of['A','B','G','O','R','M','V','C','T','D','S','Z','P'])loc[n]=U(n);U=loc;
    const tex=u=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,t);
      for(const k of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);
      for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);return t};
    texA=tex(0);texB=tex(1);gl.uniform1i(U.A,0);gl.uniform1i(U.B,1);gl.uniform3fv(U.P,PAL)}

  const upload=()=>{if(!gl)return;[from,to].forEach((d,i)=>{gl.activeTexture(gl.TEXTURE0+i);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,W*2,H,0,gl.RGBA,gl.UNSIGNED_BYTE,d)})};
  const now=()=>performance.now()/1000;

  function show(s,p,big,instant){
    const next=get(s,p),t=now()-t0;
    // freeze whatever is on screen, cell by cell, so a new move can interrupt the last one
    if(to&&to.length===next.length){const f=from.slice();for(let y=0;y<H;y++)for(let x=0;x<W;x++)
      if((t-Math.hypot(x+.5-Z[0],y+.5-Z[1])*S)/D>.5)f.set(to.subarray((y*W+x)*8,(y*W+x)*8+8),(y*W+x)*8);from=f}
    else from=next;
    to=next;sport=s;pose=p;D=big?.55:.28;S=big?.038:.007;Z=[W/2,H-(big?2:12)];
    t0=instant||still.matches?-1e3:now();upload();wake();if(!gl)flat()}

  function size(){
    const r=cv.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);if(!r.width||!r.height)return;
    cv.width=Math.round(r.width*dpr);cv.height=Math.round(r.height*dpr);
    C=Math.min(cv.width,cv.height)/24;W=Math.ceil(cv.width/C-.01);H=Math.ceil(cv.height/C-.01);
    to=null;show(sport,pose,false,true)}

  // no WebGL: the same tiles, drawn once and flat
  function flat(){const x=cv.getContext('2d');if(!x)return;const n=Math.max(2,Math.round(C)),im=['1c2bc0','ff5a1f','ff9fb2','f7f1e3','111','1621a0','fb849c','f04a10','ff5a1f','1c2bc0','111','111','ff9fb2','f7f1e3'];
    for(let j=0;j<H;j++)for(let i=0;i<W;i++){const o=(j*W+i)*8,[k,r,a,b,s,ox,oy,z]=to.subarray(o,o+8);
      for(let v=0;v<n;v+=2)for(let u=0;u<n;u+=2){let X=(((u/n)+ox)/s-.5)/(z/200),Y=(((v/n)+oy)/s-.5)/(z/200);for(let q=0;q<r;q++)[X,Y]=[Y,-X];
        x.fillStyle='#'+im[inside(k,X,Y,s)?a:b];x.fillRect(i*C+u-(W*C-cv.width)/2,j*C+v-(H*C-cv.height),3,3)}}}

  function frame(){raf=0;if(!gl||!to)return;
    const t=now()-t0;
    m.vx=m.vx*.78+(m.tx-m.x)*.09;m.vy=m.vy*.78+(m.ty-m.y)*.09;m.x+=m.vx;m.y+=m.vy;m.s+=(m.on-m.s)*.1;
    const k=.9;gl.viewport(0,0,cv.width,cv.height);
    gl.uniform2f(U.G,W,H);gl.uniform2f(U.O,(W*C-cv.width)/2,H*C-cv.height);gl.uniform2f(U.R,cv.width,cv.height);
    gl.uniform3f(U.M,m.x,m.y,m.s);gl.uniform2f(U.V,m.vx*k,m.vy*k);gl.uniform1f(U.C,C);
    gl.uniform1f(U.T,Math.min(t,99));gl.uniform1f(U.D,D);gl.uniform1f(U.S,S);gl.uniform2f(U.Z,...Z);
    gl.drawArrays(gl.TRIANGLES,0,3);
    if(visible&&(t<D+S*60||m.s>.004||m.on))wake()}
  const wake=()=>{if(!raf)raf=requestAnimationFrame(frame)};

  const point=(X,Y)=>{if(still.matches)return;const r=cv.getBoundingClientRect(),k=cv.width/r.width;
    m.tx=((X-r.left)*k+(W*C-cv.width)/2)/C;m.ty=((Y-r.top)*k+H*C-cv.height)/C;
    if(m.s<.05&&!m.on){m.x=m.tx;m.y=m.ty;m.vx=m.vy=0}m.on=1;wake()};
  const leave=()=>{m.on=0;wake()};
  cv.addEventListener('pointermove',e=>{if(e.pointerType!=='touch')point(e.clientX,e.clientY)});
  cv.addEventListener('pointerleave',leave);
  // touch events keep coming while the page scrolls; pointer events do not
  for(const e of['touchstart','touchmove'])cv.addEventListener(e,v=>point(v.touches[0].clientX,v.touches[0].clientY),{passive:true});
  for(const e of['touchend','touchcancel'])cv.addEventListener(e,leave);
  cv.addEventListener('webglcontextlost',e=>e.preventDefault());
  cv.addEventListener('webglcontextrestored',()=>{initGL();size()});

  const beat=()=>{clearInterval(timer);timer=held||still.matches||!visible?0:setInterval(()=>{if(!document.hidden)show(sport,(pose+1)%3,false)},1250)};
  initGL();new ResizeObserver(size).observe(cv);size();
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;beat();if(visible)wake()}).observe(cv);
  still.addEventListener('change',beat);
  return{sport(i){if(i===sport)return;show(i,0,true);cv.setAttribute('aria-label','لوحة من دوائر وأرباع دوائر وخطوط ترسم '+SPORTS[i].name);beat()},
    hold(v){held=v;beat()},pose(i){show(sport,i,false,true)}}
})();
