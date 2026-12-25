/* 生地の見た目と素材ライブラリ
   ・糸の1本ずつの重なり（平織り・綾織り・朱子・編み目など）や毛足・革のシボを計算して、1枚の「織り目タイル」を作る
   ・3Dの服は、このタイルをその場で細かく敷き詰めて描く（拡大しても織り目がぼけず、遠くでもチラつかない）
   ・素材ライブラリ：布をたたんだ見本と、選んだ素材の細かい設定（厚み・透け感・光沢・毛羽立ち・洗い・ハリなど） */
window.PS=window.PS||{};
(()=>{
const N=512,TAU=Math.PI*2,clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,sst=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)},md=(a,n)=>((a%n)+n)%n;
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};

/* ---------- 織り目タイルの部品 ---------- */
/* 端がつながるノイズ（px・py＝1枚の中の山の数。縦横で変えると糸や毛の流れになる） */
function noise(px,py,seed){const R=rng(seed),g=new Float32Array(px*py);for(let i=0;i<g.length;i++)g[i]=R();const o=new Float32Array(N*N);
  for(let y=0;y<N;y++){const Y=y/N*py,y0=Math.floor(Y),fy=Y-y0,sy=fy*fy*(3-2*fy),r0=y0%py*px,r1=(y0+1)%py*px;for(let x=0;x<N;x++){const X=x/N*px,x0=Math.floor(X),fx=X-x0,sx=fx*fx*(3-2*fx),a=x0%px,b=(x0+1)%px;o[y*N+x]=(g[r0+a]*(1-sx)+g[r0+b]*sx)*(1-sy)+(g[r1+a]*(1-sx)+g[r1+b]*sx)*sy}}return o}
/* 端がつながるぼかし（谷の影を作るのに使う） */
function blur(src,r){let a=src;for(let pass=0;pass<2;pass++)for(const ver of [0,1]){const o=new Float32Array(N*N),k=1/(2*r+1);for(let j=0;j<N;j++){const at=i=>ver?md(i,N)*N+j:j*N+md(i,N);let s=0;for(let i=-r;i<=r;i++)s+=a[at(i)];for(let i=0;i<N;i++){o[at(i)]=s*k;s+=a[at(i+r+1)]-a[at(i-r)]}}a=o}return a}
/* 毛・繊維：細く曲がった線を重ねる */
function fibers(h,o){const R=rng(o.seed||5),w=o.w||1.2,rr=Math.ceil(w)+1;for(let i=0;i<o.n;i++){let x=R()*N,y=R()*N,a=(o.dir??0)+(R()-.5)*(o.spread??TAU),L=o.len*(.5+R()),c=(R()-.5)*(o.curl||0),z=R()*(o.z||0),k=o.amp*(.4+.6*R());
    for(let t=0;t<L;t+=.8){const f=k*Math.sin(Math.PI*t/L),X=Math.floor(x),Y=Math.floor(y);for(let dy=-rr;dy<=rr;dy++)for(let dx=-rr;dx<=rr;dx++){const ex=X+dx-x,ey=Y+dy-y,q=1-(ex*ex+ey*ey)/(w*w);if(q>0){const j=md(Y+dy,N)*N+md(X+dx,N),v=f*q;if(o.z){const e=z*Math.min(1,f/k*3)+v;if(e>h[j])h[j]=e}else h[j]+=v*.35}}x+=Math.cos(a);y+=Math.sin(a);a+=c+(R()-.5)*(o.wob||0)}}}
/* 織物：たて糸 n 本・よこ糸 m 本。over(i,j)＝たて糸が上に出る所。w は糸の太さ（1＝すき間なし） */
function weave(o){const n=o.n,m=o.m||n,h=new Float32Array(N*N),top=new Float32Array(N*N),cov=new Float32Array(N*N),yv=new Float32Array(N*N),R=rng(o.seed||3),irr=o.irr||0,ww=o.w||.96,wf=o.wf||ww;
  const A1=noise(n,Math.max(2,Math.round(m/3)),11),A2=noise(Math.max(2,Math.round(n/3)),m,12),v1=Array.from({length:n},()=>R()-.5),v2=Array.from({length:m},()=>R()-.5),big=o.big||0;
  const S=Array.from({length:n},(_,i)=>Array.from({length:m},(_,j)=>o.over(i,j)?1:-1));
  for(let y=0;y<N;y++){const V=y/N*m,j=Math.floor(V),fj=V-j-.5,j2=md(j+(fj>0?1:-1),m),tj=.5-.5*Math.cos(Math.PI*Math.abs(fj));
    for(let x=0;x<N;x++){const U=x/N*n,i=Math.floor(U),fi=U-i-.5,i2=md(i+(fi>0?1:-1),n),ti=.5-.5*Math.cos(Math.PI*Math.abs(fi)),k=y*N+x;
      const s=S[i][j],zw=s+(S[i][j2]-s)*tj,zf=-(s+(S[i2][j]-s)*ti);
      const g1=1+v1[i]*irr+(A1[k]-.5)*irr*1.6+(big&&i%big===0?.5:0),g2=1+v2[j]*irr+(A2[k]-.5)*irr*1.6+(big&&j%big===0?.5:0);
      const a=fi*2/(ww*g1),b=fj*2/(wf*g2);let hw=-1.1,hf=-1.1;
      if(a>-1&&a<1)hw=zw*.42+Math.sqrt(1-a*a)*.75*Math.min(1.2,g1)+(o.tw||0)*Math.sin((V*(o.tf||1.5)+a*.45)*TAU);
      if(b>-1&&b<1)hf=zf*.42+Math.sqrt(1-b*b)*.75*Math.min(1.2,g2)+(o.tw||0)*Math.sin((U*(o.tf||1.5)+b*.45)*TAU);
      const up=hw>=hf;h[k]=Math.max(hw,hf);top[k]=up?0:1;cov[k]=h[k]>-1?1:0;yv[k]=up?v1[i]+(A1[k]-.5):v2[j]+(A2[k]-.5)}}
  return{h,top,cov,yv,amp:.5/Math.max(n,m)}}
/* 編み目：V字の目が縦に並ぶ */
function knit(nx,ny,o={}){const h=new Float32Array(N*N),yv=new Float32Array(N*N),R=rng(9),col=Array.from({length:nx*ny},()=>R()-.5),st=noise(nx*8,ny*3,21);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const U=x/N*nx,c=Math.floor(U),a=(U-c-.5)*2,ax=Math.abs(a),V=y/N*ny-ax*.62,r=Math.floor(V),b=(V-r-.5)*2,dx=(ax-.5)/.52,k=y*N+x;
    let q=Math.sqrt(Math.max(0,1-dx*dx))*(1-.55*Math.pow(Math.abs(b),3.2))+(o.tw??.05)*Math.sin((V*2.2+dx*.6)*TAU)+(st[k]-.5)*.12;
    if(o.rib){const g=md(c,o.rib*2)<o.rib,e=md(U,o.rib)/o.rib;q=g?q*.8+Math.sqrt(Math.max(0,1-Math.pow(e*2-1,2)))*1.5:q*.45-.5}h[k]=q;yv[k]=col[md(r,ny)*nx+c]*.8}
  return{h,yv,amp:.5/nx}}
/* 石畳状の模様（革のシボ）：いちばん近い点と2番目の差＝溝 */
function cells(n,seed,jit=.85){const R=rng(seed),px=[],py=[];for(let j=0;j<n;j++)for(let i=0;i<n;i++){px.push(i+.5+(R()-.5)*jit);py.push(j+.5+(R()-.5)*jit)}const o=new Float32Array(N*N),id=new Uint16Array(N*N);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const U=x/N*n,V=y/N*n,i=Math.floor(U),j=Math.floor(V);let a=9,b=9,m=0;for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const I=md(i+di,n),J=md(j+dj,n),q=J*n+I,dx=px[q]-I+i+di-U,dy=py[q]-J+j+dj-V,d=Math.sqrt(dx*dx+dy*dy);if(d<a){b=a;a=d;m=q}else if(d<b)b=d}o[y*N+x]=b-a;id[y*N+x]=m}return{d:o,id}}
const map=f=>{const h=new Float32Array(N*N);for(let y=0;y<N;y++)for(let x=0;x<N;x++)h[y*N+x]=f(x/N,y/N,y*N+x);return h};
const add=(h,g,k,off=.5)=>{for(let i=0;i<h.length;i++)h[i]+=(g[i]-off)*k;return h};
const plain=(i,j)=>(i+j)%2===0,twill=(a,b)=>(i,j)=>md(i+j,a+b)<a,satin=(n,s)=>(i,j)=>md(i*s+j,n)!==0;
const crepeD=(()=>{const R=rng(77),t=Array.from({length:24*24},()=>R()<.5);return(i,j)=>(i+j)%2===0?t[j*24+i]||(i%3===0):!t[j*24+i]&&(j%3!==0)})();

/* ---------- 生地ごとの作り方 ----------
   cm＝タイル1枚の実寸  bump＝凹凸の強さ  ao＝谷の影  c2＝よこ糸の色（混ぜる割合 ck）  yv＝糸ごとの色むら
   fz＝毛羽  ws＝洗い・色あせ  net＝すき間が透ける（2＝穴のあいた生地）  view＝見本に写すタイルの数 */
const T={
  plain:()=>weave({n:22,over:plain,irr:.16,tw:.05}),poplin:()=>weave({n:32,m:20,over:plain,irr:.08,tw:.03}),fine:()=>weave({n:32,over:plain,irr:.05}),
  oxford:()=>weave({n:28,m:14,over:(i,j)=>((i>>1)+j)%2===0,irr:.14,tw:.05}),canvas:()=>weave({n:16,over:plain,irr:.22,tw:.09,tf:2}),ripstop:()=>weave({n:32,over:plain,irr:.04,big:8}),
  gauze:()=>{const o=weave({n:20,over:plain,w:.62,irr:.5,tw:.07});add(o.h,noise(5,3,31),2.2);add(o.h,noise(9,6,32),1.2);return o},
  linen:()=>{const o=weave({n:18,over:plain,w:.86,irr:.55,tw:.05});add(o.h,noise(90,8,33),.25);add(o.h,noise(8,90,34),.25);return o},
  chambray:()=>weave({n:24,over:plain,irr:.3,tw:.05}),chiffon:()=>weave({n:24,over:plain,w:.56,irr:.22,tw:.1}),voile:()=>weave({n:24,over:plain,w:.62,irr:.14}),organza:()=>weave({n:24,over:plain,w:.36,irr:.06}),
  crepe:()=>{const o=weave({n:24,over:crepeD,w:.84,irr:.3,tw:.12});add(o.h,noise(14,14,35),.9);return o},
  seer:()=>{const o=weave({n:28,over:plain,irr:.12});const q=noise(12,16,36);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const s=sst(.0,.12,Math.sin(x/N*TAU*3));o.h[y*N+x]+=(q[y*N+x]-.5)*7*s;o.top[y*N+x]=s}return o},
  satin:()=>{const o=weave({n:40,m:40,over:satin(8,3),irr:.06});add(o.h,noise(70,4,37),.5);return o},silk:()=>{const o=weave({n:40,over:satin(5,2),irr:.05});add(o.h,noise(4,60,38),.4);return o},
  taffeta:()=>weave({n:36,m:18,over:plain,irr:.12}),
  gab:()=>weave({n:32,m:20,over:twill(2,2),irr:.06,tw:.03}),chino:()=>weave({n:24,over:twill(2,1),irr:.14,tw:.05}),denim:()=>{const o=weave({n:20,over:twill(3,1),irr:.38,tw:.09});add(o.h,noise(60,7,39),.35);return o},
  wool:()=>{const o=weave({n:20,over:twill(2,2),irr:.3,tw:.08});for(let i=0;i<o.h.length;i++)o.h[i]*=.6;fibers(o.h,{n:2600,len:60,w:1.3,amp:1.5,curl:.05,wob:.12,seed:41});return o},
  flannel:()=>{const o=weave({n:22,over:twill(2,2),irr:.3});for(let i=0;i<o.h.length;i++)o.h[i]*=.25;fibers(o.h,{n:5200,len:55,w:1.4,amp:1.5,curl:.07,wob:.15,seed:42});return o},
  melton:()=>{const h=noise(10,10,43);fibers(h,{n:9000,len:42,w:1.5,amp:1.5,curl:.1,wob:.2,seed:44});return{h,amp:.012}},
  cashmere:()=>{const h=noise(6,4,45);fibers(h,{n:7000,len:95,w:1.3,amp:1.5,curl:.02,wob:.06,dir:1.35,spread:.9,seed:46});return{h,amp:.012}},
  tweed:()=>{const o=weave({n:16,over:(i,j)=>md((i%16<8?i:15-i)+j,4)<2,irr:.6,tw:.12});fibers(o.h,{n:1500,len:46,w:1.4,amp:1.3,curl:.08,wob:.2,seed:47});return o},
  boucle:()=>{const h=new Float32Array(N*N),R=rng(48);for(let i=0;i<620;i++){const cx=R()*N,cy=R()*N,r=9+R()*15,e=.6+R()*.4,a0=R()*TAU,z=R()*1.2,ph=R()*TAU;for(let t=0;t<TAU*.95;t+=.05){const x=cx+Math.cos(t+a0)*r,y=cy+Math.sin(t+a0)*r*e,f=z+.4*Math.sin(t+ph);for(let dy=-6;dy<=6;dy++)for(let dx=-6;dx<=6;dx++){const q=1-(dx*dx+dy*dy)/30;if(q>0){const k=md(Math.round(y)+dy,N)*N+md(Math.round(x)+dx,N),v=f+Math.sqrt(q);if(v>h[k])h[k]=v}}}}fibers(h,{n:1500,len:30,w:1.1,amp:.8,curl:.15,wob:.3,seed:49});return{h,amp:.016}},
  cord:()=>{const f=noise(150,40,51),h=map((u,v,k)=>{const a=(u*8%1-.5)*2;return Math.pow(Math.max(0,1-Math.pow(Math.abs(a)/.86,2.6)),.6)*2+(f[k]-.5)*.55});return{h,amp:.032,wale:1}},
  wcord:()=>{const f=noise(150,60,52),h=map((u,v,k)=>{const a=(u*8%1-.5)*2;return Math.pow(Math.max(0,1-Math.pow(Math.abs(a)/.9,2.4)),.55)*2+(f[k]-.5)*.3});return{h,amp:.034,wale:1}},
  velvet:()=>{const h=noise(170,150,53);add(h,noise(7,5,54),.9);add(h,noise(90,80,55),.5);return{h,amp:.006}},
  suede:()=>{const h=noise(150,120,56);add(h,noise(8,6,57),1.1);fibers(h,{n:7000,len:14,w:1.2,amp:1.1,dir:1.1,spread:1.6,seed:58});return{h,amp:.007}},
  fleece:()=>{const h=noise(16,16,59);add(h,noise(34,34,60),.9);fibers(h,{n:5200,len:46,w:1.7,amp:1.4,curl:.32,wob:.3,seed:61});return{h,amp:.02}},
  terry:()=>{const h=new Float32Array(N*N),R=rng(62);for(let j=0;j<30;j++)for(let i=0;i<30;i++){const cx=(i+.5+(R()-.5)*.7)*N/30,cy=(j+.5+(R()-.5)*.7)*N/30,a=R()*Math.PI,L=8+R()*5,z=R()*.7;for(let t=-1;t<=1;t+=.07){const x=cx+Math.cos(a)*t*L,y=cy+Math.sin(a)*t*L*.8+Math.sin(t*2.5)*4;for(let dy=-6;dy<=6;dy++)for(let dx=-6;dx<=6;dx++){const q=1-(dx*dx+dy*dy)/28;if(q>0){const k=md(Math.round(y)+dy,N)*N+md(Math.round(x)+dx,N),v=z+Math.sqrt(q)+(1-t*t)*.7;if(v>h[k])h[k]=v}}}}return{h,amp:.02}},
  fur:()=>{const h=new Float32Array(N*N);fibers(h,{n:4200,len:270,w:1.8,amp:1.2,curl:.009,wob:.035,dir:1.5,spread:.42,z:3.2,seed:64});add(h,noise(11,3,63),5);add(h,noise(150,12,76),.7);return{h,amp:.011,soft:1}},
  knit:()=>knit(16,20),fineknit:()=>knit(26,32),spandex:()=>knit(34,42,{tw:.02}),rib:()=>knit(16,20,{rib:2}),
  waffle:()=>{const k=knit(24,30),f=t=>Math.abs(t*2%1-.5);const h=map((u,v,i)=>{const m=Math.max(f(u),f(v));return sst(.28,.46,m)*4+k.h[i]*.7});return{h,yv:k.yv,amp:.03,relief:map((u,v)=>sst(.28,.46,Math.max(f(u),f(v))))}},
  cable:()=>{const k=knit(24,30,{tw:.08}),rel=map((u,v)=>{const c=u*4%1,ci=Math.floor(u*4);if(ci%2)return .16;const x=(c-.5)*2,ph=v*2*TAU/2*2,a=Math.sin(ph)*.42,r=.42,p=(d,z)=>{const q=1-Math.pow((x-d)/r,2);return q>0?Math.sqrt(q)*.75+z*.22:0};return Math.max(0,p(a,Math.cos(ph)),p(-a,-Math.cos(ph)))});const h=new Float32Array(N*N);for(let i=0;i<h.length;i++)h[i]=rel[i]*7+k.h[i]*.8;return{h,yv:k.yv,amp:.02,relief:rel}},
  quilt:()=>{const p=noise(60,60,65),w1=noise(18,18,66),rel=map((u,v,i)=>{const a=md(u+v,1),b=md(u-v,1),e=Math.min(a,1-a,b,1-b);return Math.pow(Math.max(0,Math.sin(Math.PI*a)*Math.sin(Math.PI*b)),.42)+(w1[i]-.5)*.22*(1-sst(.02,.2,e))*sst(0,.02,e)});const h=new Float32Array(N*N);for(let i=0;i<h.length;i++)h[i]=rel[i]*9+(p[i]-.5)*.05;return{h,amp:.014,relief:rel,soft:1}},
  leather:()=>{const a=cells(15,67),b=cells(34,68),n=noise(180,180,69),m=noise(5,5,70);return{h:map((u,v,i)=>sst(0,.34,a.d[i])*1.5+sst(0,.4,b.d[i])*.45+(n[i]-.5)*.12+(m[i]-.5)*1.2),yv:map((u,v,i)=>md(a.id[i]*7919,97)/97-.5),amp:.013}},
  faux:()=>{const a=cells(26,71,.6),n=noise(120,120,72);return{h:map((u,v,i)=>sst(0,.3,a.d[i])+(n[i]-.5)*.06),amp:.009}},
  sequin:()=>{const n=12,R=rng(73),tx=[],ty=[],yy=[];for(let i=0;i<n*n*2;i++){tx.push((R()-.5)*1.5);ty.push((R()-.5)*1.5);yy.push(R()-.5)}const h=new Float32Array(N*N),yv=new Float32Array(N*N);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const U=x/N*n,V=y/N*n*2;let best=-1,z=0,bi=0;for(let r=Math.floor(V)-2;r<=Math.floor(V)+1;r++){const o=md(r,2)*.5,c=Math.floor(U-o),dx=U-o-c-.5,dy=(V-r-.5)/2;const d=Math.hypot(dx,dy);if(d<.56&&r>best-9){const id=md(r,n*2)*n+md(c,n),q=1.4+dx*tx[id]*1.6+dy*(ty[id]*1.6-1)-(d<.07?1.2:0)-sst(.5,.56,d)*.5;if(r>best||best<0){best=r+1e3;z=q;bi=id;best=r}}}h[y*N+x]=z;yv[y*N+x]=yy[bi]}return{h,yv,amp:.034}},
  smooth:()=>({h:noise(9,9,74),amp:.004}),neo:()=>{const o=knit(44,52,{tw:0});return{h:o.h,amp:.005}},
  tulle:()=>{const nx=8,ny=10,cov=map((u,v)=>{const X=u*nx,Y=v*ny;let a=9,b=9;for(let j=Math.floor(Y)-1;j<=Math.floor(Y)+1;j++)for(let i=Math.floor(X)-1;i<=Math.floor(X)+1;i++){const d=Math.hypot(X-i-.5-(md(j,2)?.5:0)+.25,(Y-j-.5)*.866);if(d<a){b=a;a=d}else if(d<b)b=d}return b-a});const h=new Float32Array(N*N),c=new Float32Array(N*N);for(let i=0;i<h.length;i++){const q=1-cov[i]/.15;h[i]=q>0?Math.sqrt(q):-.6;c[i]=sst(.17,.11,cov[i])}for(let i=0;i<h.length;i++)c[i]=1-sst(.1,.16,cov[i]);return{h,cov:c,amp:.012}},
  mesh:()=>{const k=knit(24,30),n=6,h=new Float32Array(N*N),c=map((u,v)=>{const X=u*n,Y=v*n*2;let d=9;for(let j=Math.floor(Y)-1;j<=Math.floor(Y)+1;j++){const o=md(j,2)*.5,i=Math.round(X-o-.5);d=Math.min(d,Math.hypot(X-i-.5-o,(Y-j-.5)*.5))}return d});const cov=new Float32Array(N*N);for(let i=0;i<h.length;i++){cov[i]=sst(.2,.225,c[i]);h[i]=k.h[i]*.7+sst(.2,.3,c[i])*2.4}return{h,cov,yv:k.yv,amp:.018}},
  lace:()=>{const net=T.tulle(),h=new Float32Array(N*N),cov=new Float32Array(N*N),st=noise(120,120,75);const flo=(u,v,s,p,a0)=>{const r=Math.hypot(u,v)/s,a=Math.atan2(v,u)+a0,e=.62+.38*Math.pow(Math.abs(Math.cos(a*p/2)),.7);return[r/e,r,a]};
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=x/N,v=y/N,k=y*N+x;let q=0,z=0;for(const [cx,cy,s,p,a0] of [[.27,.27,.225,6,.2],[.77,.77,.225,6,.2],[.77,.25,.13,5,0],[.25,.77,.13,5,1],[.52,.5,.06,4,0],[0,0,.07,4,.6],[.02,.52,.06,4,0],[.52,.02,.06,4,.3]]){const dx=md(u-cx+.5,1)-.5,dy=md(v-cy+.5,1)-.5,[e,r,a]=flo(dx,dy,s,p,a0);if(e<1){const vein=Math.abs(Math.sin(a*p/2))<.09&&r>.3?0:1,ring=r<.17||r>.25?1:0,open=e<.86&&r>.32&&Math.abs(Math.sin(a*p*3))<.32&&e>.55?0:1;q=Math.max(q,vein*ring*open);z=Math.max(z,1.6+sst(.8,.93,e)*1.5*(e<1?1:0)+Math.sin((dx+dy)*N/3)*.22+(r<.17?1:0))}}
      const vine=Math.abs(md(v-u-.0+.05*Math.sin(u*TAU*2)+.5,1)-.5);if(vine<.011){q=1;z=Math.max(z,2.6)}cov[k]=Math.max(q,net.cov[k]*.9);h[k]=q?z+(st[k]-.5)*.5:net.h[k]*.6}return{h,cov,amp:.006}}
};
const SP={cotton:{t:'plain',cm:1,fz:.08},poplin:{t:'poplin',cm:.8},oxford:{t:'oxford',cm:1.4,view:3.2,c2:'#f4f1ea',ck:.3,fz:.05},gauze:{t:'gauze',cm:1.5,ao:1.2,fz:.2},linen:{t:'linen',cm:1.5,ao:1.15,yv:.5,c2:'#fff8e8',ck:.12,fz:.1},chambray:{t:'chambray',cm:1.1,c2:'#ffffff',ck:.24,yv:.35},
  seersucker:{t:'seer',cm:3,bump:.8,c2:'#ffffff',ck:.75,view:1.7},poly:{t:'fine',cm:.7,bump:.6,ao:.6},silk:{t:'silk',cm:.9,bump:.28,ao:.3},satin:{t:'satin',cm:.9,bump:.22,ao:.25},taffeta:{t:'taffeta',cm:.9,bump:.5,ao:.6},cdc:{t:'crepe',cm:.8,bump:.45,ao:.5},
  chiffon:{t:'chiffon',cm:.8,net:1,bump:.7},georgette:{t:'crepe',cm:.9,bump:.8},voile:{t:'voile',cm:.8,net:1,bump:.6},organza:{t:'organza',cm:.7,net:1,bump:.6},tulle:{t:'tulle',cm:1.3,net:2,ae:1.15,view:1.7},mesh:{t:'mesh',cm:1.8,net:2,view:1.5},lace:{t:'lace',cm:7,net:2,view:1.05,ae:1.2},
  wool:{t:'wool',cm:2,yv:.4,fz:.35},flannel:{t:'flannel',cm:2,fz:.55,ao:.8},melton:{t:'melton',cm:2,fz:.5,ao:.8},cashmere:{t:'cashmere',cm:2.4,fz:.6,ao:.6,bump:.8},tweed:{t:'tweed',cm:2.6,view:2.2,c2:'#efe6d2',ck:.62,yv:.9,fz:.3,fl:1},boucle:{t:'boucle',cm:4,yv:.3,fz:.35,ao:1.2,view:1.5},
  gabardine:{t:'gab',cm:1.1,bump:.8},chino:{t:'chino',cm:1.1,ws:.08},denim:{t:'denim',cm:1.5,c2:'#a8c4ea',ck:.28,yv:.7,ws:.18,ao:1.1},sdenim:{t:'denim',cm:1.3,c2:'#9dbbe6',ck:.2,yv:.4,ws:.1},canvas:{t:'canvas',cm:1.7,view:2.3,ao:1.15,yv:.35},
  corduroy:{t:'cord',cm:2.4,fz:.3,ao:1.2,view:1.9},wcord:{t:'wcord',cm:6.4,fz:.3,ao:1.2,rel:.003,view:1.2},velvet:{t:'velvet',cm:2,fz:.15,bump:.9,ao:.7,vel:1},moleskin:{t:'suede',cm:2,fz:.25,bump:.6,ao:.5},fleece:{t:'fleece',cm:3,fz:.5,ao:1,view:1.4},suede:{t:'suede',cm:2.6,fz:.2,ao:.8},terry:{t:'terry',cm:4.5,ao:1.3,fz:.15,view:1.2},fur:{t:'fur',cm:9,ao:1.6,fz:.2,view:1.2},
  knit:{t:'knit',cm:1.8,ao:1.1,fz:.1,view:1.5},rib:{t:'rib',cm:2,ao:1.1,fz:.1,view:1.5},sweat:{t:'knit',cm:1.7,fz:.2,view:1.7},spandex:{t:'spandex',cm:1.4,bump:.55,ao:.6},ponte:{t:'fineknit',cm:1.7,bump:.8},scuba:{t:'spandex',cm:1.4,bump:.5,ao:.5},cableknit:{t:'cable',cm:12,rel:.005,ao:1.2,fz:.3,view:.95},waffle:{t:'waffle',cm:2.4,rel:.0028,ao:1.2,view:2.6},
  leather:{t:'leather',cm:3.4,ao:.9,yv:.25,view:1.5},fauxlea:{t:'faux',cm:2.6,ao:.7},nylon:{t:'fine',cm:.6,bump:.45,ao:.4},ripstop:{t:'ripstop',cm:2,bump:.7,ao:.8,view:1.5},down:{t:'quilt',cm:16,rel:.009,ao:.6,view:1.7},sequin:{t:'sequin',cm:5,ao:.8,yv:.5,view:1},lame:{t:'taffeta',cm:.9,bump:1,yv:.9,ao:.8},pvc:{t:'smooth',cm:12,bump:1,ao:0},neoprene:{t:'neo',cm:2,bump:.4,ao:.4}};
const spec=k=>SP[k]||SP.cotton;

/* タイルを画像にする：RG＝面の向き　B＝明るさ（0.5＝そのまま）　A＝よこ糸の所／すき間の透け */
const TC=new Map();
function tile(name,s){const key=name+'|'+(s.ao??1)+'|'+(s.yv??.2);if(TC.has(key))return TC.get(key);const o=T[name](),h=o.h,net=o.cov&&s.net;
  /* 谷の影は2つの大きさのぼかしとの差で作る */const b1=blur(h,Math.max(2,Math.round(N*o.amp*.9))),b2=o.soft||o.relief||o.wale?blur(h,20):b1,al=new Float32Array(N*N);let mean=0,wt=0;const ao=.42*(s.ao??1),yv=(s.yv??.2)*.55;
  for(let i=0;i<al.length;i++){const d=clamp((h[i]-b1[i])*1.3,-1.3,.8)*.7+clamp((h[i]-b2[i])*.5,-1,.6)*.3;let a=Math.max(.12,1+d*ao+(o.yv?o.yv[i]*yv:0));al[i]=a;const w=net?o.cov[i]:1;mean+=a*w;wt+=w}mean/=wt||1;
  /* 平均の透け（よこ糸の割合） */let cm=0;{const q=net?o.cov:o.top;if(q)for(const c of q)cm+=c;cm/=N*N}
  const D=new Uint8Array(N*N*4),K=N*o.amp*.5;for(let y=0;y<N;y++)for(let x=0;x<N;x++){const k=y*N+x,hx=(h[y*N+(x+1)%N]-h[y*N+(x+N-1)%N])*K,hy=(h[(y+1)%N*N+x]-h[(y+N-1)%N*N+x])*K,l=1/Math.sqrt(hx*hx+hy*hy+1);
    D[k*4]=clamp(127.5-hx*l*127.5,0,255);D[k*4+1]=clamp(127.5-hy*l*127.5,0,255);D[k*4+2]=clamp(al[k]/mean*127.5,0,255);D[k*4+3]=(net?o.cov[k]:o.top?o.top[k]:0)*255}
  const t=new THREE.DataTexture(D,N,N,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;
  let rel=null;if(o.relief){const n=256,c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d'),im=g.createImageData(n,n);let a=1e9,b=-1e9;for(const v of o.relief){if(v<a)a=v;if(v>b)b=v}for(let y=0;y<n;y++)for(let x=0;x<n;x++){const v=(o.relief[y*2*N+x*2]-a)/(b-a)*255,i=(y*n+x)*4;im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=255}g.putImageData(im,0,0);rel=c}
  const r={t,cov:cm,rel};TC.set(key,r);return r}
/* 毛羽（どの生地にも足せる細かい毛） */
let FZ=null;const fuzzTex=()=>{if(!FZ){T.__fz=()=>{const h=noise(20,20,81);fibers(h,{n:7500,len:52,w:1.3,amp:1.6,curl:.08,wob:.16,seed:82});return{h,amp:.012}};FZ=tile('__fz',{ao:1})}return FZ.t};

/* ---------- 3D の素材に織り目を足す ---------- */
const LOOKD=(k,f)=>{const s=spec(k),v=(f&&f.vis)||{};return{bump:100,scale:100,fuzz:Math.round((s.fz||0)*100),wash:Math.round((s.ws||0)*100),coat:Math.round((v.coat||0)*100)}};
const GLSL_P=`
uniform sampler2D fT;uniform sampler2D fZ;uniform vec4 fA;uniform vec4 fB;uniform vec4 fD;uniform vec4 fE;uniform vec3 fC;
vec4 fabS=vec4(.5,.5,.5,0.);vec4 fabF=vec4(.5);vec2 fabU=vec2(0.);
float fabH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float fabN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(fabH(i),fabH(i+vec2(1.,0.)),f.x),mix(fabH(i+vec2(0.,1.)),fabH(i+vec2(1.,1.)),f.x),f.y);}
`,GLSL_C=`
{vec2 c=vec2(vUv.x*fD.x,(1.-vUv.y)*fD.y);fabU=vec2(fA.z*c.x-fA.w*c.y,fA.w*c.x+fA.z*c.y);
fabS=texture2D(fT,fabU*fA.x,fD.w);fabF=texture2D(fZ,fabU*fA.y,fD.w);
/* 織り目1枚が画面で数ドットしかない遠さでは平均の色に寄せる（にせの横スジ＝モアレを防ぐ） */vec2 fw=fwidth(fabU*fA.x);fabS=mix(vec4(.5,.5,.5,fE.y),fabS,smoothstep(5.,18.,1./max(1e-6,max(fw.x,fw.y))));
vec3 col=diffuseColor.rgb;if(fE.x<.5)col=mix(col*(1.-.4*fB.w),fC,fabS.a*fB.w);
float al=mix(1.,fabS.b*2.,fD.z);al*=mix(1.,fabF.b*2.,fB.y*.75);
float big=fabN(fabU*.16)*.6+fabN(fabU*.55+7.)*.4;
if(fB.z>0.){float worn=clamp(.35+(fabS.b*2.-.85)*1.6,0.,1.)*(.3+big*1.1);float lu=dot(col,vec3(.3,.59,.11));col=mix(col,mix(vec3(lu),vec3(.72,.75,.78),.62),clamp(fB.z*worn*.85,0.,.92));}
if(fE.w>0.){float q=fabH(floor(fabU*fA.x*26.));col=mix(col,q>.985?vec3(.62,.16,.05):q>.97?vec3(.75,.5,.12):q<.015?vec3(.08,.16,.3):col,.75*fE.w*clamp(1.5-fwidth(fabU.x*fA.x*26.),0.,1.));}
diffuseColor.rgb=col*al*mix(1.,.93+big*.14,.6);
if(fE.x>1.5)diffuseColor.a*=min(1.,fabS.a*fE.z);else if(fE.x>.5)diffuseColor.a=min(1.,diffuseColor.a*mix(1.,fabS.a/fE.y,.8));}
`,GLSL_N=`
{vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);vec2 s0=dFdx(fabU),s1=dFdy(fabU);vec3 a=cross(q1,normal),b=cross(normal,q0),t=a*s0.x+b*s1.x,u=a*s0.y+b*s1.y;float dt=max(dot(t,t),dot(u,u)),sc=dt==0.?0.:faceDirection*inversesqrt(dt);
vec2 m=(fabS.rg*2.-1.)*fB.x*(1.-.55*fB.y)+(fabF.rg*2.-1.)*fB.y*1.1;normal=normalize(t*(m.x*sc)+u*(m.y*sc)+normal*sqrt(max(.08,1.-min(.92,dot(m,m)))));}
`,GLSL_O=`
{float rm=pow(1.-clamp(abs(dot(normalize(vViewPosition),normalize(vNormal))),0.,1.),2.5);outgoingLight+=diffuseColor.rgb*rm*fB.y*.38;}
`;
function patch(m){if(m.userData.fab)return m.userData.fab;const v=(...a)=>({value:new THREE.Vector4(...a)}),U=m.userData.fab={fT:{value:null},fZ:{value:null},fA:v(1,1,1,0),fB:v(1,0,0,0),fD:v(1,1,1,0),fE:v(0,1,0,0),fC:{value:new THREE.Color(1,1,1)}};
  m.defines=Object.assign(m.defines||{},{USE_UV:''});m.extensions=Object.assign(m.extensions||{},{derivatives:true});
  m.onBeforeCompile=fabCompile;return U}
function fabCompile(sh){Object.assign(sh.uniforms,this.userData.fab);sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>'+GLSL_P).replace('#include <map_fragment>','#include <map_fragment>'+GLSL_C).replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>'+GLSL_N).replace('#include <output_fragment>',GLSL_O+'#include <output_fragment>')}
const defGloss=vs=>Math.round(clamp(((vs.sh??.35)-.15)/.85,0,1)*100);
/* P＝パーツ、f＝生地、bb＝型紙の大きさ(cm)、back＝裏面用（凹凸は弱め） */
function apply(m,P,f,bb,back){const s=spec(P.fabric),vs=f.vis||{},L=Object.assign(LOOKD(P.fabric,f),P.look||{}),U=patch(m),tl=tile(s.t,s),cm=s.cm*L.scale/100,g=PS.G.grainDeg(P)*Math.PI/180,img=!!P.texImg;
  U.fT.value=tl.t;U.fZ.value=fuzzTex();U.fA.value.set(1/cm,1/2.2,Math.cos(g),Math.sin(g));U.fB.value.set(P.nrmImg&&!back?0:(s.bump??1)*L.bump/100*(back?.7:1),L.fuzz/100,L.wash/100,img||(P.print&&P.print!=='plain')?(s.ck||0)*.35:(s.ck||0));
  U.fD.value.set(bb.w,bb.h,img?.35:1,.6);U.fE.value.set(s.net||0,tl.cov,s.ae||1,s.fl&&!img?1:0);U.fC.value.set(s.c2||'#ffffff').convertSRGBToLinear();
  const op=P.op3!=null?P.op3/100:(vs.op??1),tr=op<1||!!s.net;if(tr!==m.transparent){m.transparent=tr;m.needsUpdate=true}m.opacity=op;m.depthWrite=!tr;m.userData.sheer=s.net===2?.4:op;
  if(back)return{tl,s,L};
  m.roughness=vs.r??.88;m.sheen=vs.sh??.35;m.sheenRoughness=vs.shr??.7;m.clearcoat=L.coat/100;m.clearcoatRoughness=vs.ccr??.35;m.metalness=vs.metal||0;
  if(s.vel){m.sheen=1;m.sheenRoughness=.28}
  /* 光沢：その生地の標準（スライダーの初期値）から上げると表面がなめらかに、下げるとマットになる */
  if(P.gloss!=null){const g0=defGloss(vs)/100,q=P.gloss/100;if(q>g0){const t=(q-g0)/Math.max(.01,1-g0);m.roughness=lerp(m.roughness,.2,t);m.clearcoat=Math.max(m.clearcoat,t*.25)}else{const t=(g0-q)/Math.max(.01,g0);m.roughness=lerp(m.roughness,1,t);m.sheen=lerp(m.sheen,.08,t);m.clearcoat*=1-t}}
  m.sheen=Math.min(1,m.sheen+L.fuzz/100*.25);return{tl,s,L}}

/* ---------- 見本の描画（布をたたんだ見本・球にかけた布） ---------- */
let D=null,PR=null;
function studio(){if(PR)return PR;const c=document.createElement('canvas'),r=new THREE.WebGLRenderer({canvas:c,antialias:true,alpha:true,preserveDrawingBuffer:true});r.outputEncoding=THREE.sRGBEncoding;r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=.8;r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;r.setPixelRatio(1);
  const sc=new THREE.Scene(),es=new THREE.Scene();es.add(new THREE.Mesh(new THREE.BoxGeometry(10,8,10),new THREE.MeshBasicMaterial({color:0x53565c,side:THREE.BackSide})));
  const pan=(col,w,h,x,y,z)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(col).multiplyScalar(3),side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);es.add(m)};pan(0xfff6ea,3,3,-3.4,3,2.6);pan(0xffffff,1.1,4,4.2,1,1.5);pan(0xdfe8ff,3.5,1,0,3.6,-2.5);
  const pm=new THREE.PMREMGenerator(r);sc.environment=pm.fromScene(es,.03).texture;pm.dispose();
  sc.add(new THREE.HemisphereLight(0xffffff,0x8a8580,.42));const k=new THREE.DirectionalLight(0xfff4e6,1.45);k.position.set(-2.4,2.3,2.2);k.castShadow=true;k.shadow.mapSize.set(1024,1024);Object.assign(k.shadow.camera,{left:-1.5,right:1.5,top:1.5,bottom:-1.5,near:.5,far:8});k.shadow.radius=4;k.shadow.bias=-.0008;k.shadow.normalBias=.02;sc.add(k);
  const cam=new THREE.PerspectiveCamera(26,1,.1,20),grp=new THREE.Group();sc.add(grp);
  /* 透ける生地の後ろに見せる板（白と濃い色）と、布をかける球 */const bc=document.createElement('canvas');bc.width=bc.height=256;const g=bc.getContext('2d');g.fillStyle='#c4c6c8';g.fillRect(0,0,256,256);g.fillStyle='#34373d';g.beginPath();g.moveTo(256,0);g.lineTo(256,256);g.lineTo(0,256);g.fill();const bt=new THREE.CanvasTexture(bc);bt.encoding=THREE.sRGBEncoding;
  const board=new THREE.Mesh(new THREE.PlaneGeometry(3,2.6),new THREE.MeshStandardMaterial({map:bt,roughness:.9}));board.position.z=-.32;board.receiveShadow=true;
  const ball=new THREE.Mesh(new THREE.SphereGeometry(.485,48,24,0,TAU,0,Math.PI*.5),new THREE.MeshStandardMaterial({color:0x3c4048,roughness:.6}));ball.castShadow=true;const floor=new THREE.Mesh(new THREE.CircleGeometry(3,48),new THREE.ShadowMaterial({opacity:.28}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;
  sc.add(board,ball,floor);return PR={r,c,sc,cam,grp,board,ball,floor}}
const stiffOf=b=>clamp((Math.log10(Math.max(.001,b))+2.4)/2.5,0,1);
/* 布の形：a＝見本（寄りで見る折りじわ） d＝球にかけた布。st＝かたさ（0やわらかい〜1かたい） */
function shape(kind,st){const nx=kind==='a'?150:200,ny=kind==='a'?120:90,g=new THREE.BufferGeometry(),P=new Float32Array((nx+1)*(ny+1)*3),UV=new Float32Array((nx+1)*(ny+1)*2),C=new Float32Array((nx+1)*(ny+1)*3),I=[];
  const f1=lerp(8.5,2.6,st),A=lerp(.085,.15,st),R=.5,th0=lerp(1.25,.85,st),nf=Math.round(lerp(11,5,st));
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const u=i/nx,v=j/ny,k=j*(nx+1)+i;let x,y,z,c=1;
    if(kind==='a'){x=(u-.5)*2.3;y=(.5-v)*1.9;const w=.35*Math.sin(x*1.3+y*.9+.6)+.16*Math.sin(y*2.7-x*1.1),s=x*.82+y*.57+w*.55,a=Math.sin(s*f1),b=Math.sin(s*f1*1.9+1.7+w*2),e=lerp(.75,1,st);z=A*(Math.sign(a)*Math.pow(Math.abs(a),e)*.75+b*lerp(.34,.12,st))+.05*Math.sin(x*1.7-y*1.2);c=lerp(1,.62,sst(.15,-1,a)*lerp(.9,.5,st));UV[k*2]=u;UV[k*2+1]=1-v}
    else{const ph=u*TAU,cs=Math.cos(ph),sn=Math.sin(ph),half=1.06,mx=half/Math.max(Math.abs(cs),Math.abs(sn)),t=Math.pow(v,.9)*mx,arc=Math.min(t,th0*R),an=arc/R;let r=Math.sin(an)*R,yy=Math.cos(an)*R;const rest=t-arc;if(rest>0){/* 球から離れて下に落ちる。かたい布ほど外へ張り出す */const fl=lerp(.12,.62,st),q=1-Math.exp(-rest*4),dn=rest*(1-fl*.42)-.0;r+=Math.cos(an)*q*.25*(.4+fl)+rest*fl*.55;yy-=dn-q*.02}
      const am=sst(0,.75,t-th0*R*.75)*lerp(.17,.13,st),wv=ph*nf+.7*Math.sin(ph*2+1)+.4*Math.sin(ph*3),fo=Math.sin(wv);r+=am*(fo+.22*Math.sin(wv*2+1));r=Math.max(r,yy>-.35?Math.sqrt(Math.max(0,R*R-yy*yy))+.006:0);c=lerp(1,.55,am/.17*sst(.2,-1,fo));x=cs*r;y=yy;z=sn*r;UV[k*2]=.5+cs*t/(half*2);UV[k*2+1]=.5-sn*t/(half*2)}
    P[k*3]=x;P[k*3+1]=y;P[k*3+2]=z;C[k*3]=C[k*3+1]=C[k*3+2]=c;if(i<nx&&j<ny){const q=k+nx+1;kind==='a'?I.push(k,q,k+1,k+1,q,q+1):I.push(k,k+1,q,k+1,q+1,q)}}
  g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('uv',new THREE.BufferAttribute(UV,2));g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();
  if(kind==='d'){const n=g.attributes.normal;for(let i=0;i<=nx;i++)n.setXYZ(i,0,1,0);for(let j=1;j<=ny;j++){const a=j*(nx+1),b=a+nx,x=n.getX(a)+n.getX(b),y=n.getY(a)+n.getY(b),z=n.getZ(a)+n.getZ(b),l=Math.hypot(x,y,z)||1;n.setXYZ(a,x/l,y/l,z/l);n.setXYZ(b,x/l,y/l,z/l)}}
  g.userData={nx,ny};return g}
/* 布の端の厚み */
function hem(g,th,col){const {nx,ny}=g.userData,p=g.attributes.position,n=g.attributes.normal,V=[],I=[],o=ny*(nx+1);for(let i=0;i<=nx;i++){const k=o+i,x=p.getX(k),y=p.getY(k),z=p.getZ(k);V.push(x,y,z,x-n.getX(k)*th,y-n.getY(k)*th,z-n.getZ(k)*th);if(i<nx){const a=i*2;I.push(a,a+1,a+2,a+1,a+3,a+2)}}const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(V,3));q.setIndex(I);q.computeVertexNormals();return new THREE.Mesh(q,new THREE.MeshStandardMaterial({color:new THREE.Color(col).convertSRGBToLinear().multiplyScalar(.8),roughness:.95,side:THREE.DoubleSide}))}
/* fab＝{fabric,color,look,gloss,op3,phys,print…}。kind 'a'（寄り）か 'd'（かけた布）。w×h の画像を cv に描く */
function draw(fab,kind,w,h,rot){const S=studio(),f=D.FAB[fab.fabric]||D.FAB.cotton,s=spec(fab.fabric),ph=fab.phys||{},bend=ph.bend??f.bend,L=Object.assign(LOOKD(fab.fabric,f),fab.look||{});
  const cmW=kind==='a'?18:46,box=[[0,0],[cmW,0],[cmW,kind==='a'?cmW*1.9/2.3:cmW],[0,kind==='a'?cmW*1.9/2.3:cmW]].map(([x,y])=>({x,y}));
  const m=D.matFor(Object.assign({},JSON.parse(JSON.stringify(fab)),{id:'__thumb',pts:box,prints:[],grain:kind==='a'?14:0}));D.mats.delete('__thumb');m.side=THREE.FrontSide;m.shadowSide=THREE.DoubleSide;m.displacementMap=null;m.displacementScale=1;m.displacementBias=0;
  /* 見本では織り目を大きめに写す（実物どおりだと細かすぎて違いが分からない） */const U=m.userData.fab,rep=kind==='a'?(s.view||2.9):46/s.cm*(s.cm>5?.7:.3);U.fD.value.w=0;U.fA.value.x=rep/cmW*100/L.scale;U.fA.value.y=(kind==='a'?1.6:9)/cmW;if(kind==='a')m.envMapIntensity=.7;
  const geo=shape(kind,stiffOf(bend)),me=new THREE.Mesh(geo,m),sheer=m.transparent;me.castShadow=!sheer;me.receiveShadow=true;S.grp.clear();S.grp.add(me);const junk=[geo,m,m.map,m.normalMap];
  if(kind==='d'){const col=fab.color||'#8899aa',bm=new THREE.MeshStandardMaterial({color:new THREE.Color(col).lerp(new THREE.Color('#dcd8d0'),.3).multiplyScalar(.7).convertSRGBToLinear(),roughness:.97,side:THREE.BackSide});apply(bm,fab,f,{w:cmW,h:cmW},true);bm.userData.fab.fA.value.copy(U.fA.value);const b=new THREE.Mesh(geo,bm);b.receiveShadow=true;S.grp.add(b);junk.push(bm);const e=hem(geo,Math.max(.002,(ph.thick??f.thick??.5)*.0085),col);if(!sheer||(ph.thick??f.thick)>.4&&!s.net){S.grp.add(e)}junk.push(e.geometry,e.material)}
  S.board.visible=kind==='a'&&sheer;S.ball.visible=S.floor.visible=kind==='d';S.floor.position.y=-.82;S.ball.castShadow=!sheer;S.grp.rotation.set(0,kind==='d'?(rot??.5):0,0);
  if(kind==='a'){S.cam.position.set(0,-.25,3.05);S.cam.lookAt(0,0,0)}else{S.cam.position.set(0,1,3.25);S.cam.lookAt(0,-.13,0)}
  S.cam.aspect=w/h;S.cam.updateProjectionMatrix();S.r.setSize(w,h,false);S.r.render(S.sc,S.cam);for(const x of junk)if(x&&x.dispose)x.dispose();return S.c}

/* ---------- 設定（素材を選んだ時に出る項目） ---------- */
const THK=[['極薄',.4],['薄手',.7],['標準',1],['厚手',1.5],['極厚',2.2]];
const FIN=[['標準',null,'その生地のいつもの仕上げに戻す'],['洗いざらし',{wash:55,fuzz:18,bump:125,soft:.6,gloss:-20},'何度も洗ったような色あせとやわらかさ'],['起毛',{fuzz:80,bump:70,soft:.8,gloss:-30},'表面をけば立たせてふんわり'],['ツヤ出し',{fuzz:0,bump:60,gloss:60},'アイロンプレスをかけたような照り'],['コーティング',{coat:85,fuzz:0,bump:75,gloss:35,soft:1.8},'撥水コートのような膜とハリ'],['マット',{coat:0,gloss:-100},'光を反射しない落ち着いた表面']];
const h2b=v=>Math.pow(10,-2.52+v/100*2.6),b2h=b=>Math.round(clamp((Math.log10(Math.max(.001,b))+2.52)/2.6,0,1)*100);
function base(k){const f=D.FAB[k]||D.FAB.cotton,vs=f.vis||{};return{fabric:k,thick:f.thick??.5,sheer:Math.round((1-(vs.op??1))*100),gloss:defGloss(vs),...LOOKD(k,f),weight:f.weight,hari:b2h(f.bend),soft:Math.round((1-(f.stretch??1))*100)}}
function fromFab(fab){const k=D.FAB[fab.fabric]?fab.fabric:'cotton',b=base(k),p=fab.phys||{};Object.assign(b,fab.look||{});if(fab.op3!=null)b.sheer=100-fab.op3;if(fab.gloss!=null)b.gloss=fab.gloss;if(p.thick!=null)b.thick=p.thick;if(p.weight!=null)b.weight=p.weight;if(p.bend!=null)b.hari=b2h(p.bend);if(p.stretch!=null)b.soft=Math.round((1-p.stretch)*100);return b}
/* 初期値から変えた分だけを保存する */
function toFab(s,src){const f=D.FAB[s.fabric]||D.FAB.cotton,b=base(s.fabric),o={fabric:s.fabric},L={},p={};for(const k of ['bump','scale','fuzz','wash','coat'])if(s[k]!==b[k])L[k]=s[k];if(Object.keys(L).length)o.look=L;if(s.gloss!==b.gloss)o.gloss=s.gloss;if(s.sheer!==b.sheer)o.op3=100-s.sheer;
  /* 前からの物性（縦横の硬さなど）は、同じ生地のままなら残す */if(src&&src.phys)for(const k in src.phys)if(src.fabric===s.fabric||k==='shrinkX'||k==='shrinkY')p[k]=src.phys[k];
  const was=src&&src.fabric===s.fabric?fromFab(src):b;
  if(s.thick!==was.thick){p.thick=+s.thick.toFixed(2);p.cthick=p.thick}if(s.weight!==was.weight)p.weight=s.weight;
  if(s.hari!==was.hari){const v=s.hari===b.hari?f.bend:+h2b(s.hari).toFixed(4);p.bend=v;p.rmin=+((f.rmin??1)*Math.pow(v/f.bend,.35)).toFixed(2);delete p.bendX;delete p.bendY}
  if(s.soft!==was.soft){const v=clamp(1-s.soft/100,.05,1),q=v/(f.stretch??1);p.stretch=+v.toFixed(2);p.stretchX=+clamp((f.stretchX??f.stretch??1)*q,.05,1).toFixed(2);p.stretchY=+clamp((f.stretchY??f.stretch??1)*q,.05,1).toFixed(2);p.limit=v>=.7?f.limit:false}
  for(const [k,v] of [['thick',f.thick],['cthick',f.thick],['weight',f.weight],['bend',f.bend],['rmin',f.rmin],['stretch',f.stretch],['stretchX',f.stretchX??f.stretch],['stretchY',f.stretchY??f.stretch],['limit',f.limit]])if(p[k]===v)delete p[k];
  if(Object.keys(p).length)o.phys=p;return o}
/* 厚みを変えると、重さ・ハリ・透け感もそれらしく変わる */
function setThick(s,mm){const f=D.FAB[s.fabric],b=base(s.fabric),t=mm/(b.thick||.5);s.thick=+mm.toFixed(2);s.weight=Math.round(clamp(b.weight*Math.pow(t,.9),10,1200));s.hari=clamp(Math.round(b2h(f.bend*Math.pow(t,1.5))),0,100);if(Math.abs(t-1)<.01)s.hari=b.hari;
  const solid=['leather','fauxlea','suede','fur','down','sequin','neoprene','terry'].includes(s.fabric);s.sheer=t<1?Math.round(clamp(b.sheer+(solid?0:(1-t)*(b.thick<=1?42:14)),0,85)):Math.round(b.sheer/Math.pow(t,1.4))}
function setFin(s,o){const b=base(s.fabric);for(const k of ['bump','fuzz','wash','coat','gloss'])s[k]=b[k];const f=D.FAB[s.fabric],t=s.thick/(b.thick||.5);let bd=f.bend*Math.pow(t,1.5);if(o){for(const k of ['bump','fuzz','wash','coat'])if(o[k]!=null)s[k]=k==='fuzz'&&o[k]?Math.max(b.fuzz,o[k]):o[k];if(o.gloss)s.gloss=clamp(b.gloss+o.gloss,0,100);if(o.soft)bd*=o.soft}s.hari=o&&o.soft||t!==1?b2h(bd):b.hari}

/* ---------- 素材ライブラリの画面 ---------- */
const TCOL=['#3f5f8f','#c9473d','#3f6b5a','#8a7b5a','#d8cbb0','#7a2f3c','#c9a3d4','#e3a72f','#6f8fb0','#2b2b2e'],COLK={denim:'#2f4a72',sdenim:'#33507c',leather:'#5d3a26',fauxlea:'#2c2a2b',suede:'#8a5f3e',linen:'#cfc3a8',silk:'#d9c19a',satin:'#b98a94',tulle:'#d98aa6',lace:'#f1ece2',organza:'#c5d2e0',chiffon:'#cdb2dc',oxford:'#5d86bd',chambray:'#4f76a3',seersucker:'#5b86bd',velvet:'#5a1730',fur:'#8d7660',cashmere:'#b9a184',cableknit:'#e6dcc6',down:'#33475c',pvc:'#a9c8d6',lame:'#c3a25c',sequin:'#a84a68',boucle:'#d9cdbb',tweed:'#6b6152',terry:'#dfe5e3',corduroy:'#7d5a35',wcord:'#5f6b48',mesh:'#23272e',fleece:'#c8bda8',neoprene:'#26323f',cotton:'#4f79a8',gauze:'#b9cdbd',wool:'#5a6472',melton:'#3a4152',flannel:'#77808c'};
const img=new Map();let q0=[],busy=0;
const pump=()=>{if(busy||!q0.length)return;busy=1;setTimeout(()=>{busy=0;const j=q0.shift();if(j&&j.el.isConnected){let u=img.get(j.k);if(u==null){try{u=draw(j.fab,'a',264,208).toDataURL('image/jpeg',.9)}catch(e){u=''}img.set(j.k,u);if(img.size>400)img.delete(img.keys().next().value)}if(u)j.el.src=u;j.el.classList.add('ok')}pump()},8)};
const thumb=(el,fab)=>{const k=JSON.stringify([fab.fabric,fab.color,fab.print,fab.gloss,fab.op3,fab.look,fab.prS,fab.prA,fab.phys&&fab.phys.bend,fab.texImg?fab.texImg.length+fab.texImg.slice(-40):0]);if(img.get(k)){el.src=img.get(k);el.classList.add('ok')}else q0.push({k,fab,el})};
function open(){const {app,store,toast,piece,esc,myFabs,fileSafe,dl,COLORS,PRINTS}=D;document.querySelectorAll('.mlib').forEach(x=>x.remove());const d=document.createElement('div');d.className='dlg mlib';let cat='すべて',q='',view='a',rot=.5,sel=null,s=null,src=null,col=null,prn=null;
  const targets=()=>(app.sel&&['piece','point','edge'].includes(app.sel.type)?[app.sel.p,...(app.sel.multi||[])]:app.st.pieces.map(P=>P.id)).map(piece).filter(P=>P&&P.kind!=='line');
  const favs=()=>app.opt.favFab||[],isFav=k=>favs().includes(k),togFav=k=>{const L=favs().slice(),i=L.indexOf(k);if(i<0)L.push(k);else L.splice(i,1);app.opt.favFab=L;store.set('opt',app.opt)};
  const items=()=>{const L=[];let i=0;for(const [k,v] of Object.entries(D.FAB)){L.push({key:k,name:v.name,cat:v.cat||'その他',tags:[v.cat||'その他'],fab:{fabric:k,color:v.color||COLK[k]||TCOL[i%TCOL.length]},mine:false});i++}for(const f of myFabs.get())L.push({key:f.id,name:f.name,cat:'マイ生地',tags:['マイ生地',...(f.tags||[])],fab:f.fab,mine:true});return L};
  const $=x=>d.querySelector(x),cur=()=>items().find(x=>x.key===sel);
  d.innerHTML=`<form class="mlform"><h3>素材ライブラリ</h3><div class="mlw"><div class="mll"><div class="mlbar"><input type="search" class="mlq" placeholder="生地の名前・タグで探す" aria-label="生地の名前・タグで探す"><button type="button" class="btn sm" data-ml="save">今の生地を保存</button><button type="button" class="btn sm" data-ml="imp" title=".psfabric／.fabric／.json">読み込む</button><button type="button" class="btn sm" data-ml="expAll">マイ生地を全部書き出す</button></div><div class="mlcats"></div><div class="mlgrid"></div></div><div class="mld" aria-label="選んだ素材の設定"></div></div></form>`;
  const cats=()=>{const L=items(),c=['すべて','お気に入り','マイ生地',...new Set(L.filter(x=>!x.mine).map(x=>x.cat))],t=[...new Set(myFabs.get().flatMap(f=>f.tags||[]))].filter(x=>!c.includes(x));$('.mlcats').innerHTML=[...c,...t].map(c=>`<button type="button" class="chip${c===cat?' on':''}" data-cat="${esc(c)}">${c==='お気に入り'?'★ ':''}${esc(c)}</button>`).join('')};
  const grid=()=>{q0=[];const sh=items().filter(x=>(cat==='すべて'||(cat==='お気に入り'?isFav(x.key):x.tags.includes(cat)))&&(!q||(x.name+' '+x.tags.join(' ')).toLowerCase().includes(q.toLowerCase())));
    $('.mlgrid').innerHTML=sh.map(x=>`<div class="mlc${x.key===sel?' on':''}" data-k="${esc(x.key)}" role="button" tabindex="0" title="クリックで設定・ダブルクリックで使う"><img alt=""><b>${esc(x.name)}</b><small>${esc(x.tags.filter(t=>t!=='マイ生地').join('・'))}</small><button type="button" class="mlfav${isFav(x.key)?' on':''}" data-fav="${esc(x.key)}" title="お気に入り" aria-label="お気に入り">★</button>${x.mine?`<span class="mlact"><button type="button" data-tag="${esc(x.key)}" title="タグを付ける">#</button><button type="button" data-exp="${esc(x.key)}" title="ファイルに書き出す">↧</button><button type="button" data-del="${esc(x.key)}" title="削除">×</button></span>`:''}</div>`).join('')||'<p class="note">見つかりません</p>';
    const by=new Map(sh.map(x=>[x.key,x]));for(const c of d.querySelectorAll('.mlc'))thumb(c.querySelector('img'),by.get(c.dataset.k).fab);pump()};
  /* 今の設定で使う生地（色を選んでいなければ、使う先のパーツの色で見せる） */
  const nowCol=()=>{const P=targets()[0];return col||(P&&/^#[0-9a-f]{6}$/i.test(P.color||'')?P.color:null)||((cur()||{}).fab||{}).color||'#8899aa'};
  const out=()=>{const P=targets()[0]||{},o={};if(src&&src.keep)for(const k of ['print','texImg','texCm','nrmImg','nrmCm','nrmK','prS','prA'])if(src.fab[k]!=null)o[k]=src.fab[k];if(!src||!src.keep)for(const k of ['print','texImg','texCm','nrmImg','nrmCm','nrmK','prS','prA'])if(P[k]!=null)o[k]=P[k];if(prn)o.print=prn;return Object.assign(o,toFab(s,src&&src.fab),{color:nowCol()})};
  let rf=0;const paint=()=>{clearTimeout(rf);rf=setTimeout(()=>{const c=$('.mlpv');if(!c)return;const w=c.width,h=c.height,g=c.getContext('2d');try{const o=out(),im=draw(o,view,w,h,rot);g.clearRect(0,0,w,h);g.drawImage(im,0,0)}catch(e){console.error(e)}},16)};
  const sl=(k,l,a,b,st,u,tip)=>`<div class="mls"${tip?` title="${tip}"`:''}><label for="ml-${k}">${l}</label><input type="range" id="ml-${k}" data-s="${k}" min="${a}" max="${b}" step="${st}" value="${s[k]}"><output data-o="${k}">${s[k]}${u}</output></div>`;
  const UN={thick:' mm',weight:' g/m²',scale:'%',bump:'%',sheer:'%',gloss:'%',fuzz:'%',wash:'%',coat:'%',hari:'%',soft:'%'};
  const pane=()=>{const x=cur();if(!x){$('.mld').innerHTML='<p class="note">左から素材を選んでください</p>';return}const f=D.FAB[s.fabric]||D.FAB.cotton,b=base(s.fabric),n=targets().length,tm=Math.max(3,+(b.thick*3).toFixed(1)),pc=$('.mlopt')?$('.mlopt').scrollTop:0,P0=targets()[0]||{},pr=prn||((src&&src.keep?src.fab.print:P0.print)||'plain');
    $('.mld').innerHTML=`<div class="mlpw"><canvas class="mlpv" width="640" height="440" title="${view==='d'?'ドラッグで回す':''}"></canvas><div class="mlvw"><button type="button" data-v="a" class="${view==='a'?'on':''}">素材のアップ</button><button type="button" data-v="d" class="${view==='d'?'on':''}">布をかけた形</button></div></div>
      <div class="mlopt"><div class="mlnm"><b>${esc(x.name)}</b><button type="button" class="btn sm" data-ml="reset">初期値に戻す</button></div>
      <h4>厚み</h4><div class="mlch">${THK.map(([l,t])=>`<button type="button" data-t="${t}" class="${Math.abs(s.thick/b.thick-t)<.02?'on':''}">${l}</button>`).join('')}</div>${sl('thick','厚さ',.05,tm,.05,UN.thick,'重さ・ハリ・透け感も変わる')}${sl('sheer','透け感',0,85,1,'%')}
      <h4>仕上げ</h4><div class="mlch">${FIN.map(([l,,t],i)=>`<button type="button" data-fin="${i}" title="${t}">${l}</button>`).join('')}</div>${sl('gloss','光沢',0,100,1,'%')}${sl('coat','コーティング',0,100,1,'%','表面に膜を張ったようなツヤ')}${sl('fuzz','毛羽立ち',0,100,1,'%')}${sl('wash','色あせ・洗い',0,100,1,'%')}
      <h4>織り目・編み目</h4>${sl('scale','目の大きさ',40,300,5,'%')}${sl('bump','凹凸の強さ',0,200,5,'%')}
      <h4>色と柄</h4><div class="mlcol">${[...COLORS,...(app.opt.swatches||[])].map(c=>`<button type="button" data-col="${c}" class="${c===nowCol()?'on':''}" style="background:${c}" aria-label="色 ${c}"></button>`).join('')}<input type="color" class="mlcp" value="${nowCol()}" aria-label="色を指定"></div><div class="mls"><label for="ml-print">柄</label><select id="ml-print" class="mlpr">${Object.entries(PRINTS).map(([k,l])=>`<option value="${k}"${k===pr?' selected':''}>${esc(l)}</option>`).join('')}</select></div>
      <h4>着た時の動き</h4>${sl('hari','ハリ（硬さ）',0,100,1,'%','小さいほどとろんと落ち、大きいほど張る')}${sl('soft','伸びやすさ',0,95,1,'%')}${sl('weight','重さ',10,1200,5,UN.weight)}</div>
      <div class="mlgo"><button type="button" class="btn" data-ml="saveSet" title="名前を付けて保存">マイ生地に保存</button><button type="button" class="btn" data-x>閉じる</button><button type="button" class="btn primary" data-ml="use"${n?'':' disabled'}>${app.sel&&['piece','point','edge'].includes(app.sel.type)?`選んだ ${n} 枚に使う`:`全部のパーツ（${n} 枚）に使う`}</button></div>`;$('.mlopt').scrollTop=pc;paint()};
  const sync=()=>{for(const i of d.querySelectorAll('[data-s]')){const k=i.dataset.s;i.value=s[k];$(`[data-o="${k}"]`).textContent=s[k]+(UN[k]||'')}const b=base(s.fabric);for(const c of d.querySelectorAll('[data-t]'))c.classList.toggle('on',Math.abs(s.thick/b.thick-+c.dataset.t)<.02)};
  const pick=k=>{sel=k;const x=cur();if(!x)return;col=null;prn=null;const P=targets()[0];
    if(x.mine){src={fab:x.fab,keep:true};col=/^#[0-9a-f]{6}$/i.test(x.fab.color||'')?x.fab.color:null}else src=P&&P.fabric===k?{fab:P}:P&&P.phys?{fab:{fabric:P.fabric,phys:P.phys}}:null;
    s=x.mine||(P&&P.fabric===k)?fromFab(x.mine?x.fab:P):base(k);for(const c of d.querySelectorAll('.mlc'))c.classList.toggle('on',c.dataset.k===k);pane()};
  const use=()=>{const L=targets();if(!L.length){toast('使うパーツがありません');return}const o=out(),nm=cur().name;if(!(src&&src.keep)){if(!col)delete o.color;for(const k of ['texImg','texCm','nrmImg','nrmCm','nrmK','prS','prA'])delete o[k];if(!prn)delete o.print}
    /* 縮み（縦・横）はパーツごとの値をそのまま残す */if(o.phys&&!(src&&src.keep)){delete o.phys.shrinkX;delete o.phys.shrinkY;if(!Object.keys(o.phys).length)delete o.phys}
    app.apply(()=>{for(const P of L){const sh={};if(!(src&&src.keep))for(const k of ['shrinkX','shrinkY'])if(P.phys&&P.phys[k]!=null)sh[k]=P.phys[k];if(src&&src.keep)for(const k of D.FABK)delete P[k];for(const k of ['look','gloss','op3','phys'])delete P[k];Object.assign(P,JSON.parse(JSON.stringify(o)));if(Object.keys(sh).length)P.phys=Object.assign(sh,P.phys)}return true});D.refreshMats();toast(`「${nm}」を ${L.length} 枚に使いました`);d.remove()};
  d.addEventListener('input',e=>{const t=e.target;if(t.matches('.mlq')){q=t.value;grid();return}if(t.dataset.s){const k=t.dataset.s;if(k==='thick'){setThick(s,+t.value);sync()}else{s[k]=+t.value;$(`[data-o="${k}"]`).textContent=s[k]+(UN[k]||'')}paint();return}
    if(t.matches('.mlcp')){col=t.value;for(const c of d.querySelectorAll('[data-col]'))c.classList.toggle('on',c.dataset.col===col);paint();return}if(t.matches('.mlpr')){prn=t.value;paint()}});
  d.addEventListener('submit',e=>e.preventDefault());
  d.addEventListener('dblclick',e=>{const c=e.target.closest('.mlc');if(c&&!e.target.closest('button')&&sel===c.dataset.k)use()});
  let dr=null;d.addEventListener('pointerdown',e=>{if(e.target.matches('.mlpv')&&view==='d'){dr={x:e.clientX,r:rot};e.target.setPointerCapture(e.pointerId);e.preventDefault()}});d.addEventListener('pointermove',e=>{if(dr){rot=dr.r+(e.clientX-dr.x)*.012;paint()}});for(const n of ['pointerup','pointercancel'])d.addEventListener(n,()=>{dr=null});
  d.addEventListener('click',e=>{const t=e.target;if(t.closest('[data-x]')){d.remove();return}
    const c=t.closest('[data-cat]');if(c){cat=c.dataset.cat;cats();grid();return}
    const fv=t.closest('[data-fav]');if(fv){togFav(fv.dataset.fav);fv.classList.toggle('on');if(cat==='お気に入り')grid();return}
    const tg=t.closest('[data-tag]');if(tg){const L=myFabs.get(),f=L.find(x=>x.id===tg.dataset.tag);if(!f)return;app.askText('タグ（読点か空白で区切る。例：シャツ地、春夏）',(f.tags||[]).join('、')).then(v=>{if(v==null)return;f.tags=String(v).split(/[、,\s]+/).map(x=>x.trim()).filter(Boolean);myFabs.set(L);cats();grid()});return}
    const ex=t.closest('[data-exp]');if(ex){const f=myFabs.get().find(x=>x.id===ex.dataset.exp);if(f){dl(fileSafe(f.name)+'.fabric',JSON.stringify({app:'pattern-studio',version:2,part:'fabric',name:f.name,tags:f.tags||[],fab:f.fab}),'application/json');toast(`${f.name}.fabric を書き出しました`)}return}
    const de=t.closest('[data-del]');if(de){myFabs.set(myFabs.get().filter(x=>x.id!==de.dataset.del));if(sel===de.dataset.del)pick('cotton');cats();grid();return}
    const vw=t.closest('[data-v]');if(vw){view=vw.dataset.v;for(const b of d.querySelectorAll('[data-v]'))b.classList.toggle('on',b===vw);$('.mlpv').title=view==='d'?'ドラッグで回す':'';paint();return}
    const th=t.closest('[data-t]');if(th){setThick(s,base(s.fabric).thick*+th.dataset.t);sync();paint();return}
    const fi=t.closest('[data-fin]');if(fi){setFin(s,FIN[+fi.dataset.fin][1]);sync();for(const b of d.querySelectorAll('[data-fin]'))b.classList.toggle('on',b===fi);paint();return}
    const cl=t.closest('[data-col]');if(cl){col=cl.dataset.col;$('.mlcp').value=col;for(const b of d.querySelectorAll('[data-col]'))b.classList.toggle('on',b===cl);paint();return}
    const ml=t.closest('[data-ml]');if(ml){const a=ml.dataset.ml;
      if(a==='use'){use();return}if(a==='reset'){const x=cur();s=x.mine?fromFab(x.fab):base(s.fabric);if(!x.mine)src=null;pane();return}
      if(a==='saveSet'){const o=out();app.askText('この生地の名前',cur().name).then(n=>{if(!n)return;const L=myFabs.get().filter(f=>f.name!==n),it={id:'mf'+Date.now().toString(36),name:n,fab:o};L.push(it);if(!myFabs.set(L)){toast('画像が大きくて保存できません');return}app.panel();sel=it.id;cats();grid();pick(it.id);toast(`「${n}」をマイ生地に入れました`)});return}
      if(a==='save'){const P=app.sel&&app.sel.p&&piece(app.sel.p);if(!P){toast('保存したい生地のパーツを選んでください');return}Promise.resolve(app.saveMyFab(P)).then(()=>{cats();grid()});return}
      if(a==='expAll'){const L=myFabs.get();if(!L.length){toast('マイ生地がありません');return}dl('my-fabrics.json',JSON.stringify({app:'pattern-studio',version:2,part:'fabrics',list:L}),'application/json');toast(`マイ生地 ${L.length} 件を書き出しました`);return}
      if(a==='imp'){const inp=document.createElement('input');inp.type='file';inp.multiple=true;inp.accept='.psfabric,.fabric,.json';inp.onchange=async()=>{let n=0;const L=myFabs.get();for(const f of inp.files){try{const o=JSON.parse(await f.text());const arr=o.list||(o.fab?[{name:o.name||f.name.replace(/\.[^.]+$/,''),tags:o.tags||[],fab:o.fab}]:[]);for(const x of arr){if(!x.fab)continue;const i=L.findIndex(y=>y.name===x.name);const it={id:'mf'+Date.now().toString(36)+n,name:x.name,tags:x.tags||[],fab:x.fab};if(i>=0)L[i]=it;else L.push(it);n++}}catch(e){}}if(myFabs.set(L)){toast(n?`${n} 件の生地を読み込みました`:'生地のファイルではないようです');cat='マイ生地';cats();grid()}else toast('大きすぎて保存できませんでした')};inp.click();return}}
    const card=t.closest('.mlc');if(card&&card.dataset.k!==sel)pick(card.dataset.k)});
  d.addEventListener('keydown',e=>{if(e.key==='Escape')d.remove();const c=e.target.closest&&e.target.closest('.mlc');if(c&&e.target===c&&(e.key==='Enter'||e.key===' ')){e.preventDefault();pick(c.dataset.k)}});
  document.body.appendChild(d);cats();const P=targets()[0];sel=P&&D.FAB[P.fabric]?P.fabric:'cotton';grid();pick(sel);const on=$('.mlc.on');if(on)on.scrollIntoView({block:'nearest'})}

PS.fabric={init(o){D=o},open,apply,patch,tile,spec,draw,defGloss,base,fromFab,toFab,setThick,setFin};
})();
