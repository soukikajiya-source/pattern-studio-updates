/* 用尺（マーカー）：布の上に型紙を並べて、必要な長さを出すページ
   ・地の目線をかならず布のたて方向に合わせてから並べる（並べ方で使う回転は 180° だけ。90° は許した時だけ）
   ・裁断枚数（何枚でも。左右対称か同じ向き。0 は裁断しない）と「わ」を考えて、本当に裁つ形を本当の枚数だけ並べる
   ・並べ方：布をたての細い列に分け、ほかのパーツの下や間の空きも使って、いちばん上に詰まる所へ置く。
     置く順番・向きを何百〜何千通りも入れ替え、短くなったものを残す（焼きなまし）
   ・配置案：向きや並べ方を変えた並びをいくつか作り、用尺をくらべて選べる（案は保存しない。使った案だけ型紙に入る）
   ・二つ折りの布でも、右クリックでパーツごとに「わにしない」を選べる（marker.nf。折り目から離して、開いた形で置く）
   ・手で直した並びは型紙（app.st.marker）に保存する。仕様書・コスト計算もその並びを使う */
(()=>{
const g=()=>PS.G,X=()=>window.__ps,A=()=>X()&&X().app,$=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm180=a=>((a%360)+540)%360-180;/* −180〜180 */
const norm360=a=>((a%360)+360)%360;

/* ================= 形：型紙 → 裁つ形（縫い代込み・地の目がたて） ================= */
const rot=(pts,deg)=>{const t=deg*Math.PI/180,c=Math.cos(t),s=Math.sin(t);return pts.map(p=>({x:p.x*c-p.y*s,y:p.x*s+p.y*c}))};
const flipX=pts=>pts.map(p=>({x:-p.x,y:p.y}));
const bbox=pts=>g().bbox(pts);
const polyArea=pts=>Math.abs(g().area(pts));
/* 線の上にほぼ乗っている点を間引く（計算を軽くする。ずれは 0.01cm まで） */
function thin(pts,eps=.01){
  const n=pts.length;if(n<8)return pts;const keep=new Uint8Array(n);let far=0,fd=-1;
  for(let i=1;i<n;i++){const d=Math.hypot(pts[i].x-pts[0].x,pts[i].y-pts[0].y);if(d>fd){fd=d;far=i}}
  keep[0]=keep[far]=1;
  const st=[[0,far],[far,n]];
  while(st.length){const [a,b]=st.pop();if(b-a<2)continue;const p=pts[a],q=pts[b%n];let m=-1,md=eps;
    for(let i=a+1;i<b;i++){const d=g().proj(p,q,pts[i].x,pts[i].y).d;if(d>md){md=d;m=i}}
    if(m>=0){keep[m]=1;st.push([a,m],[m,b])}}
  return pts.filter((_,i)=>keep[i])}
/* 「わ」の辺（最初の1本）の両端 */
function foldLine(P){const F=P.foldE||{},n=P.pts.length,i=P.pts.findIndex(p=>F[p.id]);return i<0?null:[P.pts[i],P.pts[(i+1)%n]]}
/* 「わ」で開いた形：折り線に乗っている端から端までをたどり、鏡に写してつなぐ */
function unfold(pts,a,b){
  const dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy)||1,ux=dx/L,uy=dy/L,n=pts.length;
  const side=p=>(p.x-a.x)*uy-(p.y-a.y)*ux,al=p=>(p.x-a.x)*ux+(p.y-a.y)*uy;
  let lo=-1,hi=-1;pts.forEach((p,i)=>{if(Math.abs(side(p))>.05)return;if(lo<0||al(p)<al(pts[lo]))lo=i;if(hi<0||al(p)>al(pts[hi]))hi=i});
  if(lo<0||lo===hi)return null;
  const walk=(s,e)=>{const o=[];for(let i=s;;i=(i+1)%n){o.push(pts[i]);if(i===e)break}return o};
  let w1=walk(lo,hi),w2=walk(hi,lo);const off=w=>Math.max(...w.map(p=>Math.abs(side(p))));
  const half=off(w1)>off(w2)?w1:w2,ref=p=>{const s=side(p);return{x:p.x-2*s*uy,y:p.y+2*s*ux}};
  return[...half,...half.slice(1,-1).reverse().map(ref)]}
const symmetric=(F,c)=>F.every(p=>{const q={x:2*c-p.x,y:p.y};return F.some((a,i)=>segD(a,F[(i+1)%F.length],q)<.1)});
const halfOf=(F,c)=>{const o=[];F.forEach((a,i)=>{const b=F[(i+1)%F.length];if(a.x>=c)o.push(a);if((a.x>=c)!==(b.x>=c))o.push({x:c,y:a.y+(b.y-a.y)*(c-a.x)/(b.x-a.x)})});return o};
/* 1枚分の形。fold：二つ折りの布で「わ」に当てるとき（半分の形のまま、折り線を左の端に） */
function shape(P,o={}){
  const G=g(),sew=G.flat(P.pts).map(p=>({x:p.x,y:p.y})),sa=G.saPoly(P),F=foldLine(P),gr=G.grainDeg(P);
  let cut=(sa.length>2?sa:sew).map(p=>({x:p.x,y:p.y})),sw=sew,pin=false,opened=false;
  if(F){
    const [fa,fb]=rot(F,gr),upright=Math.abs(fa.x-fb.x)<=Math.max(.1,Math.abs(fa.y-fb.y)*.02);
    if(o.fold&&upright)pin=true;
    else{const c2=unfold(cut,F[0],F[1]),s2=unfold(sew,F[0],F[1]);if(c2){cut=c2;sw=s2||c2;opened=true}}}
  cut=rot(cut,gr);sw=rot(sw,gr);
  if(pin){const fx=rot(F,gr)[0].x,b=bbox(cut);if(b.cx<fx){cut=flipX(cut);sw=flipX(sw)}}
  /* 左右対称のパーツは、二つ折りの布なら半分にして「わ」に当てられる */
  if(o.half&&!pin){const c=bbox(cut).cx;if(!symmetric(cut,c))return null;cut=halfOf(cut,c);sw=halfOf(sw,c);pin=true}
  if(o.mir){cut=flipX(cut);sw=flipX(sw)}
  cut=thin(cut);const b=bbox(cut),T=p=>({x:p.x-b.x0,y:p.y-b.y0});
  return{pts:cut.map(T),sew:sw.map(T),w:b.w,h:b.h,area:polyArea(cut),pin,opened}}
/* 布の上での向き。r：地の目をたてに合わせた所からの回転。わに当てるパーツの 180° は上下の入れ替え（折り線は左のまま） */
function orient(S,r){
  r=norm360(r);const C=S._o||(S._o=new Map()),k=r.toFixed(3);if(C.has(k))return C.get(k);
  let f;if(!r)f=p=>p;else if(S.pin)f=p=>({x:p.x,y:S.h-p.y});
  else{const t=r*Math.PI/180,c=r===180?-1:r===90||r===270?0:Math.cos(t),s=r===180?0:r===90?1:r===270?-1:Math.sin(t);f=p=>({x:p.x*c-p.y*s,y:p.x*s+p.y*c})}
  const raw=S.pts.map(f),b=bbox(raw),T=p=>{const q=f(p);return{x:q.x-b.x0,y:q.y-b.y0}},o={r,pts:S.pts.map(T),sew:S.sew.map(T),w:b.w,h:b.h};
  if(C.size>24)C.clear();C.set(k,o);return o}

/* ================= 何を何枚裁つか ================= */
const CUTM={lining:'裏地',fuse:'芯',contrast:'別布'};
const partner=(st,P)=>P.link?st.pieces.find(Q=>Q!==P&&Q.link===P.link&&!g().isLine(Q)):null;
/* 裁つ枚数 → [左右反転か, …]。左右の両方が型紙に描いてあるパーツは、「2枚（左右対称）」で1枚ずつ（奇数は切り上げ） */
function copies(st,P){
  const c=g().cuts(P),pair=!!partner(st,P),q=Math.max(1,Math.round(+P.qty||1));
  let L=Array.from({length:c.n},(_,i)=>!c.same&&i%2===1);
  if(pair&&L.length>1)L=L.slice(0,Math.ceil(L.length/2)).map(()=>false);
  const o=[];for(let i=0;i<q;i++)o.push(...L);return o}
const usable=st=>(st.pieces||[]).filter(P=>!P.hidden&&!g().isLine(P)&&P.pts&&P.pts.length>2);
const fabKey=P=>(P.fabric||'cotton')+(P.cutM?'|'+P.cutM:'');
const fabName=k=>{const [f,m]=k.split('|');return((PS.cloth.FAB[f]||{}).name||f)+(m?`（${CUTM[m]||m}）`:'')};
/* 「わにしない」パーツ（marker.nf）は、折り目からこの長さ（cm）だけ離して置く */
const AWAY=1,lead=it=>it.nf?AWAY:0;
/* 生地ごとに、並べる物の一覧を作る。o：ids・sizes・qty・fold・nf（わにしないパーツ。省くと用尺ページの設定） */
function groups(st,o={}){
  const GR=st.grading,sizes=GR?(o.sizes&&o.sizes.length?o.sizes:[GR.active]):[null],qty=Math.max(1,Math.round(+o.qty||1)),NF=o.fold?o.nf||(st.marker||{}).nf||{}:{},out=new Map();
  for(const P0 of usable(st)){
    if(o.ids&&!o.ids.has(P0.id))continue;
    const L=copies(st,P0);if(!L.length)continue;const k=fabKey(P0);if(!out.has(k))out.set(k,[]);const T=out.get(k);
    for(const z of sizes){
      const P=z&&GR?g().graded(P0,z):P0,sh={},S=m=>sh[m]||(sh[m]=shape(P,{fold:o.fold,mir:m&&!foldLine(P)})),HS=()=>'h' in sh?sh.h:(sh.h=shape(P,{half:true})),US=()=>sh.u||(sh.u=shape(P));
      for(let c=0;c<qty;c++){
        const add=(i,m,mult,hs,nf)=>{const s=hs||S(m);T.push({key:[P0.id,z||'',c,i].join('~'),pid:P0.id,P:P0,z,mir:m,s,mult,nf:!!nf,area:s.area*(s.pin?2:1)*mult})};
        if(!o.fold){L.forEach((m,i)=>add(i,m,1));continue}
        /* 二つ折りの布：1か所で上下2枚が左右対称に裁てる。左右の両方が描いてあるパーツは片方だけ置く */
        if(foldLine(P)&&S(false).pin){
          /* わにしない：開いた形のまま。2枚ずつなら上下の布から一度に裁てる */if(NF[P0.id]&&US().opened){for(let i=0,n=L.length;n>0;i++,n-=2)add(i,false,n>1?2:1,US(),true);continue}
          L.forEach((m,i)=>add(i,false,1));continue}
        const Q=partner(st,P0),QQ=Q&&!Q.hidden&&fabKey(Q)===k&&(!o.ids||o.ids.has(Q.id))&&!P0.lsame;
        if(QQ){if(st.pieces.indexOf(Q)<st.pieces.indexOf(P0))continue;L.forEach((m,i)=>add(i,false,2));continue}
        const nm=L.filter(Boolean).length,ns=L.length-nm;let i=0;for(;i<Math.min(nm,ns);i++)add(i,false,2);for(let j=0;j<Math.abs(ns-nm);j++){const h=HS();h&&NF[P0.id]?add(i+j,false,1,null,true):add(i+j,false,1,h)}}}}
  return[...out].map(([key,items])=>({key,name:fabName(key),items}))}

/* ================= 自動で並べる ================= */
/* 向きごとに、たての列 c（幅 cell）で布をふさぐ範囲 [上,下,…] を作る。少し大きめに取るので、かならず重ならない */
function spans(o,cell){
  const n=Math.max(1,Math.ceil(o.w/cell-1e-6)),col=Array.from({length:n},()=>[]),F=o.pts,m=F.length;
  for(let i=0;i<m;i++){let a=F[i],b=F[(i+1)%m];if(a.x>b.x)[a,b]=[b,a];const dx=b.x-a.x,c0=Math.max(0,Math.min(n-1,Math.floor(a.x/cell+1e-9))),c1=Math.max(c0,Math.min(n-1,Math.ceil(b.x/cell-1e-9)-1));
    const at=x=>dx<1e-9?null:a.y+(b.y-a.y)*Math.max(0,Math.min(1,(x-a.x)/dx));
    for(let c=c0;c<=c1;c++){const y0=at(c*cell)??a.y,y1=at((c+1)*cell)??b.y;col[c].push([Math.min(y0,y1),Math.max(y0,y1)])}}
  for(let c=0;c<=n;c++){const x=Math.min(c*cell,o.w),ys=[];for(let i=0;i<m;i++){const a=F[i],b=F[(i+1)%m];if((a.x>x)!==(b.x>x))ys.push(a.y+(b.y-a.y)*(x-a.x)/(b.x-a.x))}
    ys.sort((p,q)=>p-q);for(let i=0;i+1<ys.length;i+=2){if(c<n)col[c].push([ys[i],ys[i+1]]);if(c>0)col[c-1].push([ys[i],ys[i+1]])}}
  return col.map(L=>merge(L))}
const merge=L=>{L.sort((a,b)=>a[0]-b[0]);const o=[];for(const [a,b] of L){const n=o.length;if(n&&a<=o[n-1]+1e-6){if(b>o[n-1])o[n-1]=b}else o.push(a,b)}return o};
/* パーツの間（gap）の分だけ太らせた列。先に置いた物の側だけ太らせる */
function fatten(col,cell,gap){
  if(!(gap>0))return{k:0,col};const K=Math.ceil(gap/cell-1e-6),n=col.length,out=[];
  for(let c=-K;c<n+K;c++){const L=[];for(let d=-K;d<=K;d++){const s=col[c+d];if(!s)continue;const h=Math.max(0,Math.abs(d)-1)*cell,e=Math.sqrt(Math.max(0,gap*gap-h*h));for(let i=0;i<s.length;i+=2)L.push([s[i]-e,s[i+1]+e])}out.push(merge(L))}
  return{k:K,col:out}}
/* 並べる準備（形×向き×細かさ。同じ形は使い回す） */
function prep(items,W,gap,cell,rots){
  const C=new Map();return items.map(it=>{const key=it.cl,mn=Math.ceil(lead(it)/cell-1e-6);if(!C.has(key)){C.set(key,(it.s.pin?rots.filter(r=>r%180===0):rots).map(r=>{const o=orient(it.s,r);if(o.w+lead(it)>W+1e-6)return null;const col=spans(o,cell),at=new Int32Array(col.length+1);col.forEach((L,i)=>{at[i+1]=at[i]+L.length});return{r,o,n:col.length,sp:Float64Array.from(col.flat()),at,fat:fatten(col,cell,gap),mn,mx:it.s.pin?0:Math.max(mn,Math.floor((W-o.w)/cell+1e-6))}}).filter(Boolean))}return C.get(key)})}
/* 決めた順番・向きで、1枚ずつ「いちばん上に詰まる所」へ置く。
   st：1枚置くごとの布のふさがり方の控え。順番の前の方が同じなら、変わった所（from 枚目）から計算し直すだけですむ
   cut：これより長くなったら打ち切り */
const CAP=20;/* 1列に持つ「ふさがった範囲」の数。あふれたら下の2つをつなぐ（空きが減るだけで重なりはしない） */
const store=(n,Wc)=>({d:Array.from({length:n+1},()=>new Float64Array(Wc*CAP*2)),c:Array.from({length:n+1},()=>new Uint8Array(Wc)),len:new Float64Array(n+1),mom:new Float64Array(n+1),pl:new Array(n)});
function layout(V,items,gene,Wc,cut,st,base,from){
  const n=gene.o.length,pl=new Array(items.length);
  if(from>0){st.d[from].set(base.d[from]);st.c[from].set(base.c[from]);st.len[from]=base.len[from];st.mom[from]=base.mom[from];for(let k=0;k<from;k++){pl[gene.o[k]]=st.pl[k]=base.pl[k];if(k){st.d[k].set(base.d[k]);st.c[k].set(base.c[k]);st.len[k]=base.len[k];st.mom[k]=base.mom[k]}}}
  for(let k=from;k<n;k++){
    const q=gene.o[k],vs=V[q],want=gene.r[q],right=gene.s[q],D=st.d[k],N=st.c[k];let bv=null,bx=0,by=0,bb=1e9;
    for(const v of vs){
      if(want>=0&&v.r!==want&&vs.some(u=>u.r===want))continue;
      const sp=v.sp,at=v.at,m=v.n,h=v.o.h;let hot=0;
      for(let j=v.mn;j<=v.mx;j++){
        const x=right?v.mx+v.mn-j:j;let y=0,left=m,c=hot;/* 前にぶつかった列から調べる。全部の列が続けて通れば決まり */
        while(left>0){
          const X=(x+c)*CAP*2,e=X+N[x+c]*2;let hitc=false;
          for(let i=at[c];i<at[c+1];i+=2){const t=sp[i],b=sp[i+1];for(let u=X;u<e;u+=2){if(y+b<=D[u]+1e-6)break;if(y+t<D[u+1]-1e-6){y=D[u+1]-t;hitc=true}}}
          if(hitc){hot=c;if(y+h>=bb-1e-6)break;left=m}else{left--;if(++c===m)c=0}}
        if(left===0&&y+h<bb-1e-6){bb=y+h;bv=v;bx=x;by=y}}}
    if(!bv||bb>cut)return null;
    const E=st.d[k+1],M=st.c[k+1];E.set(D);M.set(N);pl[q]=st.pl[k]={v:bv,x:bx,y:by};st.len[k+1]=Math.max(st.len[k],bb);st.mom[k+1]=st.mom[k]+bb*items[q].area;
    const f=bv.fat;for(let c=0;c<f.col.length;c++){const X=bx+c-f.k,L=f.col[c];if(X<0||X>=Wc)continue;for(let i=0;i<L.length;i+=2)M[X]=insert(E,X*CAP*2,M[X],by+L[i],by+L[i+1])}}
  return{len:st.len[n],pl}}
/* 並んだ範囲の列に [a,b] を足す（重なる・くっつく物はつなぐ） */
function insert(E,o,n,a,b){
  let i=0;while(i<n&&E[o+i*2+1]<a-1e-6)i++;
  let j=i;while(j<n&&E[o+j*2]<=b+1e-6){if(E[o+j*2]<a)a=E[o+j*2];if(E[o+j*2+1]>b)b=E[o+j*2+1];j++}
  if(j===i){if(n===CAP){n--;E[o+n*2-1]=E[o+n*2+1];return insert(E,o,n,a,b)}for(let k=n;k>i;k--){E[o+k*2]=E[o+k*2-2];E[o+k*2+1]=E[o+k*2-1]}n++}
  else if(j-i>1){const d=j-i-1;for(let k=j;k<n;k++){E[o+(k-d)*2]=E[o+k*2];E[o+(k-d)*2+1]=E[o+k*2+1]}n-=d}
  E[o+i*2]=a;E[o+i*2+1]=b;return n}
const rng=seed=>()=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
/* 設定で使ってよい向き */
const rotsOf=o=>o.oneway?[0]:o.rot90?[0,180,90,270]:[0,180];
/* 少しずつ計算を進める。one(p) を何度も呼び（p：進み具合 0〜1）、done() で今いちばん短い並びを取り出す */
function solver(items,o){
  const W=o.W,gap=Math.max(0,o.gap||0),rots=o.rots||rotsOf(o),rnd=rng(o.seed||20261224);
  const ok=[],big=[];for(const it of items)(rots.some(r=>(!it.s.pin||r%180===0)&&orient(it.s,r).w+lead(it)<=W+1e-6)?ok:big).push(it);
  /* 同じ形には同じ番号（同じ形どうしを入れ替えても意味がないので、ためさない） */
  const cls=new Map();for(const it of ok){const k=(it.s.pin?'p':it.nf?'n':'')+it.s.pts.map(p=>p.x.toFixed(2)+','+p.y.toFixed(2)).join();if(!cls.has(k))cls.set(k,cls.size);it.cl=cls.get(k)}
  const n=ok.length,cells=[Math.max(.5,W/300),Math.max(.25,W/600)],lb=ok.reduce((t,it)=>t+it.s.area,0)/W,tot=ok.reduce((t,it)=>t+it.area,0)||1;
  let lv=0,V=null,Wc=0,cur=null,best=null,iter=0,since=0,SA=null,SB=null;
  const setLv=k=>{lv=k;const c=cells[k];V=prep(ok,W,gap,c,rots);Wc=Math.ceil(W/c-1e-6);SA=store(n,Wc);SB=store(n,Wc)};
  /* SA：今の並びの控え、SB：ためす並び。採用したら入れ替える */
  const evalG=(G,cut=1e9,from=0)=>{const r=layout(V,ok,G,Wc,cut,SB,SA,from);if(!r)return null;r.gene=G;r.lv=lv;r.f=r.len+.04*SB.mom[n]/tot;return r};
  const better=(a,b)=>!b||a.len<b.len-1e-6||(a.len<b.len+1e-6&&a.f<b.f-1e-6);
  const accept=r=>{cur=r;[SA,SB]=[SB,SA];if(better(r,best)){best=r;since=0}};
  if(n){setLv(0);const by=f=>ok.map((_,i)=>i).sort((a,b)=>f(ok[b])-f(ok[a])),none=()=>new Array(n).fill(-1),L=[];
    for(const f of [it=>it.s.area,it=>it.s.h,it=>it.s.w,it=>Math.max(it.s.w,it.s.h),it=>it.s.h*1.5+it.s.w])L.push({o:by(f),r:none(),s:new Array(n).fill(0)});
    if(o.init){const I=o.init;L.push({o:ok.map((_,i)=>i).sort((a,b)=>{const p=I[ok[a].key]||{x:0,y:1e9},q=I[ok[b].key]||{x:0,y:1e9};return p.y-q.y||p.x-q.x}),r:ok.map(it=>{const p=I[it.key],r=p?norm360(p.r):-1;return rots.includes(r)?r:-1}),s:new Array(n).fill(0)})}
    for(const G of L){const r=evalG(G);if(r&&(!cur||r.f<cur.f))accept(r)}}
  /* 並びを1か所だけ変える。from：変わった所（それより前は同じ） */
  const mutate=G=>{for(let t=0;t<12;t++){const k=rnd(),i=Math.floor(rnd()*n),j=Math.floor(rnd()*n),qi=G.o[i],same=(a,b)=>ok[a].cl===ok[b].cl&&G.r[a]===G.r[b]&&G.s[a]===G.s[b];
      if(k<.38){if(i===j||same(qi,G.o[j]))continue;const o=G.o.slice();o[i]=o[j];o[j]=qi;return[{o,r:G.r,s:G.s},Math.min(i,j)]}
      if(k<.74){if(i===j)continue;let diff=false;for(let u=Math.min(i,j);u<=Math.max(i,j);u++)if(!same(qi,G.o[u])){diff=true;break}if(!diff)continue;const o=G.o.slice();o.splice(i,1);o.splice(j,0,qi);return[{o,r:G.r,s:G.s},Math.min(i,j)]}
      if(k<.9&&rots.length>1){const a=[-1,...rots],v=a[Math.floor(rnd()*a.length)];if(v===G.r[qi])continue;const r=G.r.slice();r[qi]=v;return[{o:G.o,r,s:G.s},i]}
      const s=G.s.slice();s[qi]=s[qi]?0:1;return[{o:G.o,r:G.r,s},i]}
    return null};
  const back=()=>{const r=evalG(best.gene);if(r)accept(r);since=0};
  const one=p=>{if(!n||!cur)return;/* 前半は粗い列で広く探し、後半は細かい列で詰める */
    if(p>.6&&lv===0){setLv(1);back()}
    iter++;since++;const T=(p>.6?.5:2)*(1-Math.min(.98,p>.6?(p-.6)/.4:p/.6))+.02,lim=cur.f-T*Math.log(Math.max(1e-9,rnd())),m=mutate(cur.gene);
    if(m){const r=evalG(m[0],lim,m[1]);if(r&&r.f<=lim)accept(r)}
    if(since>Math.max(300,n*60)&&best.lv===lv)back()};
  return{one,get len(){return best?best.len:0},small:n<2,
    done(){const pl={};if(best){const c=cells[best.lv];ok.forEach((it,i)=>{const q=best.pl[i];if(q)pl[it.key]={x:q.x*c,y:q.y,r:q.v.r}});compact(ok,pl,W,gap)}
      let y=lenOf(ok,pl);for(const it of big){const s=orient(it.s,0);y+=y?gap:0;pl[it.key]={x:0,y,r:0};y+=s.h}
      return{pl,big,iter,lb}}}}
const lenOf=(items,pl)=>items.reduce((m,it)=>{const p=pl[it.key];return p?Math.max(m,p.y+orient(it.s,p.r).h):m},0);
/* 手作業の画面用：画面を止めずに計算する */
function solveAsync(items,o,ms,tick){
  const S=solver(items,o),t0=performance.now();let stop=false;const h={cancel(){stop='cancel'},finish(){stop='finish'}};
  h.promise=new Promise(res=>{const go=()=>{if(stop==='cancel'){res(null);return}const s0=performance.now();let p=(s0-t0)/ms;
    if(stop||p>=1||S.small){res(S.done());return}
    while(performance.now()-s0<22)S.one((performance.now()-t0)/ms);tick&&tick(Math.min(1,p),S.len);setTimeout(go,0)};setTimeout(go,0)});return h}

/* ================= 重なり・すべらせて詰める ================= */
const moved=(o,p)=>o.pts.map(q=>({x:q.x+p.x,y:q.y+p.y}));
const segD=(a,b,p)=>g().proj(a,b,p.x,p.y).d;
/* 本当に重なっているか（ふちが触れているだけは重なりにしない。許すのは 0.03cm まで） */
function overlap(A,B,eps=.03){
  const a=bbox(A),b=bbox(B);if(a.x1<b.x0+eps||b.x1<a.x0+eps||a.y1<b.y0+eps||b.y1<a.y0+eps)return false;
  const x0=Math.max(a.x0,b.x0),x1=Math.min(a.x1,b.x1),y0=Math.max(a.y0,b.y0),y1=Math.min(a.y1,b.y1);
  const near=(p,q)=>!(Math.max(p.x,q.x)<x0||Math.min(p.x,q.x)>x1||Math.max(p.y,q.y)<y0||Math.min(p.y,q.y)>y1);
  const edges=F=>{const o=[];for(let i=0;i<F.length;i++){const p=F[i],q=F[(i+1)%F.length];if(near(p,q))o.push([p,q])}return o},EA=edges(A),EB=edges(B);
  const cr=(p,q,r)=>((q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x))/(Math.hypot(q.x-p.x,q.y-p.y)||1);
  for(const [p,q] of EA)for(const [r,s] of EB){if(Math.max(p.x,q.x)<Math.min(r.x,s.x)||Math.max(r.x,s.x)<Math.min(p.x,q.x)||Math.max(p.y,q.y)<Math.min(r.y,s.y)||Math.max(r.y,s.y)<Math.min(p.y,q.y))continue;
    const d1=cr(p,q,r),d2=cr(p,q,s),d3=cr(r,s,p),d4=cr(r,s,q);if(d1*d2<0&&d3*d4<0&&Math.min(Math.abs(d1),Math.abs(d2),Math.abs(d3),Math.abs(d4))>eps)return true}
  const deep=(F,p)=>g().inside(F,p.x,p.y)&&!F.some((r,i)=>segD(r,F[(i+1)%F.length],p)<=eps);
  for(const [E1,F] of [[EA,B],[EB,A]])for(const [p,q] of E1){const L=Math.hypot(q.x-p.x,q.y-p.y),k=Math.max(2,Math.ceil(L/2));for(let i=0;i<k;i++){const t=i/k;if(deep(F,{x:p.x+(q.x-p.x)*t,y:p.y+(q.y-p.y)*t}))return true}}
  /* まったく同じ形がぴったり重なっているとき */
  const c=core(A);return!!c&&deep(B,c)}
function core(F){const b=bbox(F);let best=null;for(let k=1;k<8;k++){const y=b.y0+b.h*k/8,xs=[];for(let i=0;i<F.length;i++){const p=F[i],q=F[(i+1)%F.length];if((p.y>y)!==(q.y>y))xs.push(p.x+(q.x-p.x)*(y-p.y)/(q.y-p.y))}xs.sort((a,b)=>a-b);for(let i=0;i+1<xs.length;i+=2){const w=xs[i+1]-xs[i],v=w*(1-.1*Math.abs(k-4));/* なるべくまん中の高さ */if(!best||v>best.v)best={x:(xs[i]+xs[i+1])/2,y,w,v}}}return best}
/* 間（gap）の分だけ外へ広げた形 */
function grow(o,gap){if(!(gap>0))return o.pts;const C=o._g||(o._g=new Map());if(!C.has(gap)){const q=g().offset(o.pts,gap);C.set(gap,q.length>4?g().unloop(q):q)}return C.get(gap)}
/* A を軸の方向（'x'／'y'）に動かしたとき、B のふちにちょうど触れる移動量の一覧 */
function contacts(A,B,ax,lim){
  const u=ax,v=ax==='x'?'y':'x',out=[];
  const f=(P,Q,sg)=>{for(const p of P)for(let i=0;i<Q.length;i++){const a=Q[i],b=Q[(i+1)%Q.length],lo=Math.min(a[v],b[v]),hi=Math.max(a[v],b[v]);if(p[v]<lo-1e-9||p[v]>hi+1e-9)continue;
    if(hi-lo<1e-9){for(const e of [a,b]){const d=(e[u]-p[u])*sg;if(Math.abs(d)<=lim)out.push(d)}continue}
    const d=(a[u]+(b[u]-a[u])*(p[v]-a[v])/(hi-lo)*(b[v]>a[v]?1:-1)-p[u])*sg;if(Math.abs(d)<=lim)out.push(d)}};
  f(A,B,1);f(B,A,-1);return out}
/* 左右は x0〜W の間で動ける。dir（'up'|'down'|'left'|'right'）へ、ほかのパーツか布の端に当たるまですべらせる */
function slide(items,pl,it,dir,W,gap,x0=0){
  const p=pl[it.key];if(!p)return false;const ax=dir==='up'||dir==='down'?'y':'x',sg=dir==='up'||dir==='left'?-1:1,o=orient(it.s,p.r);
  if(ax==='x'&&it.s.pin)return false;x0+=lead(it);
  const A=grow(o,gap).map(q=>({x:q.x+p.x,y:q.y+p.y}));let room=dir==='up'?p.y:dir==='left'?p.x-x0:dir==='right'?W-o.w-p.x:Math.max(0,lenOf(items,pl)-o.h-p.y);if(room<=1e-6)return false;
  const others=items.filter(q=>q!==it&&pl[q.key]).map(q=>moved(orient(q.s,pl[q.key].r),pl[q.key]));
  if(others.some(B=>overlap(A,B,.02)))return false;
  for(const B of others)for(const d of contacts(A,B,ax,room)){const k=d*sg;if(k>=-.021&&k<room)room=Math.max(0,k)}
  if(room<.005)return false;const q={...p,[ax]:p[ax]+sg*room},M=grow(o,gap).map(r=>({x:r.x+q.x,y:r.y+q.y}));if(others.some(B=>overlap(M,B,.02)))return false;
  pl[it.key]=q;return true}
/* 仕上げ：上から順に、上へ・左へすき間をなくす */
function compact(items,pl,W,gap){
  for(let k=0;k<2;k++){let any=false;for(const it of items.filter(i=>pl[i.key]).sort((a,b)=>pl[a.key].y-pl[b.key].y)){if(slide(items,pl,it,'up',W,gap))any=true;if(slide(items,pl,it,'left',W,gap)){any=true;slide(items,pl,it,'up',W,gap)}}if(!any)break}}
/* 今の並びの判定：用尺・利用率・重なり・はみ出し・まだ置いていない物 */
function judge(items,pl,W,fold,B={x0:0,x1:W}){
  const on=items.filter(it=>pl[it.key]),poly=on.map(it=>moved(orient(it.s,pl[it.key].r),pl[it.key])),bad=new Set(),out=new Set();
  for(let i=0;i<on.length;i++){const b=bbox(poly[i]);if(b.x0<B.x0-.03||b.x1>B.x1+.03||b.y0<-.03)out.add(on[i].key);for(let j=0;j<i;j++)if(overlap(poly[i],poly[j])){bad.add(on[i].key);bad.add(on[j].key)}}
  const len=lenOf(on,pl),area=on.reduce((t,it)=>t+it.area,0);
  return{len,eff:len?area/(len*W*(fold?2:1)):0,bad,out,miss:items.filter(it=>!pl[it.key]),count:on.reduce((t,it)=>t+it.mult,0)}}

/* 生地端（耳）から e cm ずつ開けた時に、パーツを置ける範囲。二つ折りの左は「わ」なので開けない。せまい布でも 5cm は残す */
const bounds=(width,fold,e)=>{e=Math.max(0,Math.min(+e||0,(width-10)/2));return{x0:fold?0:e,x1:(fold?width/2:width)-e,e}};
const shiftX=(pl,dx)=>{if(dx)for(const k in pl)pl[k]={...pl[k],x:pl[k].x+dx};return pl};

/* ================= ほかの画面（仕様書・コスト計算・テックパックなど）から使う ================= */
const memo=new Map();
/* 並べる元が変わっていなければ前の計算を使う */
function marker(width,o={}){
  const st=A().st,GR=st.grading,sizes=GR?(o.sizes&&o.sizes.length?o.sizes:[GR.active]):[],qty=o.qty||1,M=st.marker,gap=o.gap??(A().opt.fabGap??.5);
  /* 用尺ページで決めた並びがあれば（1着分・同じ布幅・全部置いてあって重なりなし）、それを使う */
  const saved=M&&!o.ids&&qty===1&&(M.qty||1)===1&&Math.abs(M.W-width)<.01&&!(M.off&&Object.keys(M.off).length)&&(!GR||(M.sizes||[GR.active]).join()===sizes.join());
  const fold=saved?!!M.fold:!!o.fold,GS=groups(st,{ids:o.ids,sizes,qty,fold});if(!GS.length)return null;
  const W=fold?width/2:width,B=bounds(width,fold,o.edge??(M&&M.edge)??A().opt.fabEdge);
  return GS.map(gr=>{
    const k=JSON.stringify([gr.key,W,B.e,gap,o.rot90,o.oneway,gr.items.map(it=>[it.key,it.nf,it.s.pts.map(p=>[+p.x.toFixed(2),+p.y.toFixed(2)])])]);
    let pl=null,how='';
    if(saved){const j=judge(gr.items,M.pl||{},W,fold,B);if(!j.bad.size&&!j.out.size&&!j.miss.length){pl=M.pl;how='用尺ページの並び'}}
    if(!pl){let R=memo.get(k);if(!R){const S=solver(gr.items,{W:B.x1-B.x0,gap,rot90:o.rot90,oneway:o.oneway}),N=S.small?0:Math.max(40,Math.min(240,Math.round(2400/gr.items.length))),t0=performance.now();for(let i=0;i<N&&performance.now()-t0<900;i++)S.one(i/N);R=S.done();shiftX(R.pl,B.x0);if(memo.size>40)memo.clear();memo.set(k,R)}pl=R.pl;how='自動配置'}
    const j=judge(gr.items,pl,W,fold,B),wide=gr.items.filter(it=>j.out.has(it.key));
    return{fab:gr.key,name:gr.name,len:j.len,eff:j.eff,width:W,fold,how,count:j.count,warn:wide.length?`「${wide[0].P.name}」が布幅より大きいです`:null,
      placed:gr.items.map(it=>{const p=pl[it.key],q=orient(it.s,p.r);return{P:it.P,z:it.z,x:p.x,y:p.y,pts:q.pts,r:p.r,rot:p.r===180}})}})}
function markerSVG(m){
  const sc=3,W=m.width*sc,H=Math.max(10,m.len)*sc;
  return`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 ${W+4} ${H+4}" style="width:100%;max-height:420px;background:#fff;border-radius:6px"><rect x="0" y="0" width="${W}" height="${H}" fill="#f4f1ea" stroke="#999"/>${m.placed.map(q=>{const b=bbox(q.pts),cx=((q.x+b.cx)*sc).toFixed(1),cy=(q.y+b.cy)*sc;
    return`<polygon points="${q.pts.map(p=>`${((p.x+q.x)*sc).toFixed(1)},${((p.y+q.y)*sc).toFixed(1)}`).join(' ')}" fill="${esc(q.P.color||'#789')}" fill-opacity=".55" stroke="#333" stroke-width=".6"/><text x="${cx}" y="${cy.toFixed(1)}" font-size="9" text-anchor="middle" fill="#222">${esc(q.P.name)}${q.z?' '+esc(q.z):''}${q.r===180?' ↻':q.r===90||q.r===270?' ⟲90':''}</text>`}).join('')}</svg>`}

/* ================= 用尺ページ ================= */
const V={fab:null,sel:null,sc:0,fit:true,drag:null,job:null,items:[],GS:[],tmp:null,plans:null,prev:null};
const active=()=>location.hash==='#marker';
/* 今の設定。配置案を見ている間は、その案の設定 */
const cfg=()=>V.prev?{...A().st.marker,...V.prev.set}:A().st.marker;
const pageW=()=>{const M=cfg();return M.fold?M.W/2:M.W},pageB=()=>{const M=cfg();return bounds(M.W,M.fold,M.edge)};
const onIds=()=>{const off=A().st.marker.off||{};return new Set(usable(A().st).filter(P=>!off[P.id]).map(P=>P.id))};
const cm=v=>(Math.round(v*10)/10).toFixed(1),mt=v=>(v/100).toFixed(2);
function build(){const M=A().st.marker,st=A().st;if(V.plans&&V.plans.sig!==planSig())dropPlans();
  V.GS=V.prev?V.prev.GS:groups(st,{ids:onIds(),sizes:M.sizes,qty:M.qty,fold:M.fold});if(!V.GS.some(q=>q.key===V.fab))V.fab=V.GS.length?V.GS[0].key:null;const G=V.GS.find(q=>q.key===V.fab);V.items=G?G.items:[]}
/* 初めて開いた時の設定（前に使った布幅などを引きつぐ） */
function setup(){const o=A().opt,st=A().st;if(!st.marker){st.marker={W:+o.fabW||110,gap:o.fabGap??.5,edge:o.fabEdge??0,qty:1,pl:{}};return true}st.marker.pl=st.marker.pl||{};return false}
/* 1回分の変更をまとめて「元に戻す」に入れる */
function save(fn){const a=A(),snap=V.snap||JSON.stringify(a.st);V.snap=null;fn&&fn(a.st.marker);a.commit(snap,false)}
/* 型紙や枚数が変わったら、もう無い物の場所を捨てる。新しく増えた物は空いている所に置く */
function settle(M){
  const all=new Set();for(const G of V.GS)for(const it of G.items)all.add(it.key);
  const B=pageB();
  for(const G of V.GS){const miss=G.items.filter(it=>!M.pl[it.key]);if(!miss.length)continue;
    for(const it of miss.sort((a,b)=>b.s.area-a.s.area))drop(G.items,M,it,B)}
  for(const k of Object.keys(M.pl))if(!all.has(k)&&!(M.off||{})[k.split('~')[0]])delete M.pl[k]}
/* ほかを動かさずに、空いているいちばん上の所に入れる */
function drop(items,M,it,B){const W=B.x1-B.x0;
  const cell=.5,Wc=Math.ceil(W/cell),occ=Array.from({length:Wc},()=>[]);
  for(const q of items){const p=M.pl[q.key];if(!p||q===it)continue;const f=fatten(spans(orient(q.s,p.r),cell),cell,(M.gap||0)+cell),x0=Math.round((p.x-B.x0)/cell)-f.k;f.col.forEach((s,c)=>{const x=x0+c;if(x<0||x>=Wc)return;const L=[];for(let i=0;i<occ[x].length;i+=2)L.push([occ[x][i],occ[x][i+1]]);for(let i=0;i<s.length;i+=2)L.push([p.y+s[i],p.y+s[i+1]]);occ[x]=merge(L)})}
  let best=null;for(const r of M.oneway?[0]:[0,180]){const o=orient(it.s,r),col=spans(o,cell),mx=it.s.pin?0:Math.floor((W-o.w)/cell+1e-6);
    for(let x=Math.ceil(lead(it)/cell);x<=mx;x++){let y=0,mv=true;while(mv){mv=false;for(let c=0;c<col.length;c++){const O=occ[x+c],s=col[c];for(let i=0;i<s.length;i+=2)for(let j=0;j<O.length;j+=2)if(y+s[i+1]>O[j]+1e-6&&y+s[i]<O[j+1]-1e-6){y=O[j+1]-s[i];mv=true}}}if(!best||y+o.h<best.b-1e-6)best={x:x*cell,y,r,b:y+o.h}}}
  if(!best){best={x:0,y:lenOf(items,M.pl),r:0}}M.pl[it.key]={x:best.x+B.x0,y:best.y,r:best.r};slide(items,M.pl,it,'up',B.x1,M.gap||0,B.x0)}

/* ---- 自動配置・最適化 ---- */
function stopJob(){if(V.job){V.job.cancel();V.job=null;if(V.plans){V.plans.wait=[];if(!V.plans.L.length)dropPlans()}}if(V.snap)save()}
async function auto(mode,all){
  if(V.job)stopJob();V.prev=null;const M=A().st.marker;build();const todo=all?V.GS:V.GS.filter(q=>q.key===V.fab);if(!todo.length){if(V.snap)save();draw();return}
  const W=pageW(),B=pageB(),docId=A().docId,seed=mode==='more'?(Date.now()&0x7fffffff):0,job={cancel(){this.dead=true;this.h&&this.h.cancel()}};V.job=job;V.msg='';drawBar();drawCloth();
  const res={};let gain=0,had=false;
  for(let i=0;i<todo.length;i++){const G=todo[i],now=judge(G.items,M.pl,W,M.fold,B),ok=!now.bad.size&&!now.out.size&&!now.miss.length,ms=(mode==='more'?15000:6000)/(todo.length>2?1.6:1);
    job.h=solveAsync(G.items,{W:B.x1-B.x0,gap:M.gap,rot90:M.rot90,oneway:M.oneway,seed,init:mode==='more'?M.pl:null},ms,(p,len)=>{V.prog=(i+p)/todo.length;V.best=len;progress()});
    drawTop();const R=await job.h.promise;if(!R||job.dead)return;
    /* 「最適化」は、今より短くなった時だけ入れ替える（手で直した並びを悪くしない） */
    const len=lenOf(G.items,R.pl);if(mode==='more'&&ok){had=true;if(len>now.len-.05)continue;gain+=now.len-len}Object.assign(res,shiftX(R.pl,B.x0))}
  V.job=null;if(!active()||A().docId!==docId)return;
  if(Object.keys(res).length)save(m=>{Object.assign(m.pl,res);V.sel=null});else if(V.snap)save();
  if(mode==='more')V.msg=gain>.05?`${cm(gain)} cm 短くなりました`:had?'これより短い並びはありません。今のままです':'並べ直しました';draw()}
/* ---- 配置案：向き・並べ方のちがう並びをいくつか作って見くらべる ---- */
/* 型紙・枚数・布幅・間が同じ間だけ、作った案を使える（布の置き方と向きは案ごとに持つので入れない） */
function planSig(){const st=A().st,M=st.marker;return JSON.stringify([A().docId,M.W,M.gap,M.edge||0,M.nf||0,groups(st,{ids:onIds(),sizes:M.sizes,qty:M.qty}).map(G=>[G.key,G.items.map(it=>[it.key,it.mir,it.s.pts.map(p=>[+p.x.toFixed(2),+p.y.toFixed(2)])])])])}
function dropPlans(){V.plans=null;V.prev=null;if(V.job&&V.job.plans){V.job.cancel();V.job=null}}
/* 段に分ける：背の高い物から順に、入る段の右へ足していく。段と段の間はまっすぐ切れる */
function shelves(items,W,gap){
  const R=[],pl={},big=[];
  for(const it of items.slice().sort((a,b)=>b.s.h-a.s.h||b.s.w-a.s.w)){const w=it.s.w,to=x=>Math.max(x+gap,lead(it))+w;if(to(-gap)>W+1e-6){big.push(it);continue}
    let q=R.find(q=>to(q.w)<=W+1e-6&&!(it.s.pin&&q.pin));if(!q){q={w:-gap,h:it.s.h,L:[],pin:false};R.push(q)}
    q.w=to(q.w);if(it.s.pin){q.pin=true;q.L.unshift(it)}else q.L.push(it)}
  let y=0;for(const q of R){let x=0;for(const it of q.L){x=Math.max(x,lead(it));pl[it.key]={x,y,r:0};x+=it.s.w+gap}y+=q.h+gap}
  return{pl,big}}
/* 作る案の一覧。rots：使ってよい向き　than：この案の並びも候補に入れる（向きの制限がゆるい案が、きつい案より長くならないように） */
function planList(M){
  const keep={fold:!!M.fold,oneway:!!M.oneway,rot90:!!M.rot90},S=o=>({fold:!!M.fold,oneway:false,rot90:false,...o}),cur=rotsOf(M),many=(M.qty||1)*Math.max(1,(M.sizes||[]).length)>1;
  return[{id:'one',name:'上下の向きをそろえる',note:'回転なし。毛並みや一方向の柄の布に',rots:[0],set:S({oneway:true})},
    {id:'std',name:'180° 回転で詰める',note:'地の目はたてのまま。無地の布に',rots:[0,180],set:S(),than:['one'],need:r=>r===180},
    {id:'r90',name:'90° 回転も使う',note:'地の目が横になるパーツがあります',rots:[0,180,90,270],set:S({rot90:true}),than:['one','std'],need:r=>r===90||r===270},
    {id:'yoko',name:'全部よこ地にする',note:'全部のパーツの地の目が横。すそ柄などの布に',rots:[90,270],set:S({rot90:true})},
    {id:'row',name:'段に分けて並べる',note:'段ごとにまっすぐ切り分けられます',rots:[0],set:keep},
    ...(many?[{id:'each',name:'1着ずつ分ける',note:'1着分ずつ切り分けられます',rots:cur,set:keep}]:[]),
    {id:'fold',name:M.fold?'布を広げて裁つ':'布を二つ折りにする',note:M.fold?'布を1枚に広げて並べます':'「わ」で左右2枚を一度に裁てます',rots:cur,set:{...keep,fold:!M.fold}}]}
const clean=(j)=>!j.bad.size&&!j.out.size&&!j.miss.length;
async function plans(){
  stopJob();V.prev=null;build();if(!V.items.length)return;
  const M=JSON.parse(JSON.stringify(A().st.marker)),docId=A().docId,n=V.planN=(V.planN||0)+1,todo=planList(M),job={plans:true,cancel(){this.dead=true;this.h&&this.h.cancel()}};
  const P=V.plans={sig:planSig(),L:[],skip:[],wait:todo.map(q=>q.name)};V.job=job;V.sel=null;V.msg='';V.prog=0;V.fit=true;draw();
  const ids=onIds(),GF={},gs=f=>GF[f]||(GF[f]=groups(A().st,{ids,sizes:M.sizes,qty:M.qty,fold:!!+f})),gap=M.gap||0;
  for(let i=0;i<todo.length;i++){
    const T=todo[i],GS=gs(T.set.fold?1:0),W=T.set.fold?M.W/2:M.W,B=bounds(M.W,T.set.fold,M.edge),U=B.x1-B.x0,pl={},big=[];
    for(let k=0;k<GS.length;k++){
      const G=GS[k],best={},ms=2600/Math.min(3,GS.length),run=async(items,ms,p0,p1)=>{job.h=solveAsync(items,{W:U,gap,rots:T.rots,seed:20261224+n*7919},ms,p=>{V.prog=(i+(k+p0+(p1-p0)*p)/GS.length)/todo.length;progress()});return job.h.promise};
      if(T.id==='row'){const R=shelves(G.items,U,gap);big.push(...R.big);Object.assign(best,shiftX(R.pl,B.x0))}
      else if(T.id==='each'){const C=new Map();for(const it of G.items){const q=it.key.split('~'),c=q[1]+'~'+q[2];C.has(c)?C.get(c).push(it):C.set(c,[it])}
        let y=0,u=0;for(const L of C.values()){const R=await run(L,Math.max(300,ms/C.size),u/C.size,(u+1)/C.size);if(!R||job.dead)return;u++;big.push(...R.big);for(const key in R.pl)best[key]={...R.pl[key],x:R.pl[key].x+B.x0,y:R.pl[key].y+y};y+=lenOf(L,R.pl)+gap}}
      else{const R=await run(G.items,ms,0,1);if(!R||job.dead)return;big.push(...R.big);Object.assign(best,shiftX(R.pl,B.x0));
        /* 今の並びや、向きの制限がきつい案の方が短ければ、そちらを使う */
        let len=lenOf(G.items,best);const C=(T.than||[]).map(id=>P.L.concat(P.skip).find(q=>q.id===id)).filter(q=>q&&q.pl).map(q=>q.pl);if(!!M.fold===T.set.fold)C.push(M.pl);
        for(const c of C){if(!G.items.every(it=>c[it.key]&&T.rots.includes(norm360(c[it.key].r))))continue;const j=judge(G.items,c,W,T.set.fold,B);if(clean(j)&&j.len<len-.05){len=j.len;for(const it of G.items)best[it.key]={...c[it.key]}}}}
      Object.assign(pl,best)}
    P.wait.shift();
    const all=GS.flatMap(G=>G.items);
    if(big.length)P.skip.push({id:T.id,name:T.name,why:`「${big[0].P.name}」が${T.set.fold?'二つ折りの幅':'布幅'}に入りません`});
    else if(T.need&&!all.some(it=>!it.s.pin&&T.need(norm360(pl[it.key].r))))P.skip.push({id:T.id,name:T.name,pl,why:'回しても短くなりません'});
    else{const J={};for(const G of GS)J[G.key]=judge(G.items,pl,W,T.set.fold,B);P.L.push({...T,no:P.L.length+1,GS,pl,W,J,total:Object.values(J).reduce((t,j)=>t+j.len,0)})}
    V.prog=(i+1)/todo.length;progress();drawPlans();
    await new Promise(r=>setTimeout(r,0));if(job.dead)return}
  V.job=null;if(!active()||A().docId!==docId)return;draw()}
function usePlan(){const q=V.prev;if(!q)return;stopJob();V.prev=null;V.sel=null;V.msg=`案${q.no}「${q.name}」にしました`;V.fit=true;
  save(m=>{Object.assign(m.pl,JSON.parse(JSON.stringify(q.pl)));for(const k of ['fold','oneway','rot90'])if(q.set[k])m[k]=true;else delete m[k]});draw()}
/* 見ている案を切り替える。同じ案をもう一度押すと、今の並びに戻る */
function showPlan(no){const q=V.plans&&V.plans.L.find(q=>q.no===no);if(!q)return;V.prev=V.prev===q?null:q;V.sel=null;V.fit=true;draw();const v=$('#mkView');if(v)v.scrollTop=0}
/* 小さい絵。長さをくらべられるように、どの案も同じ縮尺で描く */
function planSVG(q,G,sc){const j=q.J[G.key],f=v=>(v*sc).toFixed(1);
  return`<svg width="${f(q.W)}" height="${f(j.len)}" aria-hidden="true"><rect width="100%" height="100%" fill="#f4f1ea"/>${G.items.map(it=>{const p=q.pl[it.key],o=orient(it.s,p.r);return`<polygon points="${o.pts.map(a=>f(a.x+p.x)+','+f(a.y+p.y)).join(' ')}" fill="${esc(it.P.color||'#789')}" fill-opacity=".6" stroke="#333" stroke-width=".6"/>`}).join('')}${q.set.fold?'<path d="M.75 0V9999" stroke="#c0392b" stroke-width="1.5" stroke-dasharray="4 2"/>':''}</svg>`}
function drawPlans(){const el=$('#mkPlans');if(!el)return;const P=V.plans;el.hidden=!P;if(!P){el.innerHTML='';return}
  const M=A().st.marker,GN=groups(A().st,{ids:onIds(),sizes:M.sizes,qty:M.qty,fold:M.fold}).find(G=>G.key===V.fab),now=GN&&judge(GN.items,M.pl,M.fold?M.W/2:M.W,M.fold,bounds(M.W,M.fold,M.edge)),ok=now&&clean(now);
  const L=P.L.map(q=>({q,G:q.GS.find(G=>G.key===V.fab)})).filter(r=>r.G),lens=L.map(r=>r.q.J[V.fab].len),min=Math.min(...lens),H=innerWidth<=820?84:124,sc=Math.min(H/Math.max(1,...lens),124/M.W);
  const same=q=>q.set.fold===!!M.fold&&q.GS.every(G=>G.items.every(it=>{const a=q.pl[it.key],b=M.pl[it.key];return b&&Math.abs(a.x-b.x)<.01&&Math.abs(a.y-b.y)<.01&&norm360(a.r)===norm360(b.r)}));
  const box=el.querySelector('.mkpl'),sl=box?box.scrollLeft:0,ae=document.activeElement,fo=el.contains(ae)&&ae.dataset.plan;
  el.innerHTML=`<div class="mkph"><b>配置案</b>${!P.L.length&&!P.wait.length?`<span class="note">布幅に入らないパーツがあるので、案を作れません。生地幅を広げてください</span>`:P.skip.length?`<span class="note" title="${esc(P.skip.map(s=>s.name+'：'+s.why).join('\n'))}">省いた案：${esc(P.skip.map(s=>`${s.name}（${s.why}）`).join('、'))}</span>`:''}<span class="sp"></span><button class="btn" data-a="noplans">閉じる</button></div><div class="mkpl">${L.map(({q,G})=>{
    const j=q.J[V.fab],d=ok?j.len-now.len:0,cur=same(q);return`<button class="mkpc${V.prev===q?' on':''}" data-plan="${q.no}" aria-pressed="${V.prev===q}" title="${esc(q.note)}"><span class="th" style="height:${H}px">${planSVG(q,G,sc)}</span><span class="nm">案${q.no}　${esc(q.name)}</span><span class="ln"><b>${mt(j.len)} m</b>${j.len<min+.05?'<em>最短</em>':''}${cur?'<em class="cu">使用中</em>':''}</span><small>利用率 ${(j.eff*100).toFixed(1)}%${ok&&!cur?`・今${Math.abs(d)<.05?'と同じ':d<0?`より −${cm(-d)} cm`:`より ＋${cm(d)} cm`}`:''}</small>${q.GS.length>1?`<small>全部の生地 ${mt(q.total)} m</small>`:''}</button>`}).join('')}${P.wait.map(n=>`<div class="mkpc wt"><span class="th" style="height:${H}px">計算中…</span><span class="nm">${esc(n)}</span></div>`).join('')}</div>`;
  const b2=el.querySelector('.mkpl');b2.scrollLeft=sl;if(fo){const b=el.querySelector(`[data-plan="${fo}"]`);b&&b.focus({preventScroll:true})}}
function progress(){const b=$('#mkBar');if(b)b.style.width=Math.round(V.prog*100)+'%';const t=$('#mkBest');if(t&&V.best&&!(V.job&&V.job.plans))t.textContent=`計算中… いま ${mt(V.best)} m`}

/* ---- 画面 ---- */
const CSS=`#pg-marker.on{display:grid;grid-template-columns:290px minmax(0,1fr);grid-template-rows:minmax(0,1fr)}
.mks{overflow:auto;padding:12px;border-right:1px solid var(--line);background:var(--pane);font-size:12px}.mks h3{font-size:12px;margin:16px 0 6px;color:var(--mute);font-weight:600}.mks h3:first-child{margin-top:0}
.mkr{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:28px}/* 数字の欄は、計算式を打てるように type が text に変わることがある */#pg-marker .mkr .spw{display:inline-flex;width:78px;vertical-align:middle}#pg-marker input[data-n]{width:100%}#pg-marker .mkb .spw{flex:none;width:72px}#mkA{width:100%}#pg-marker input[list]::-webkit-calendar-picker-indicator{display:none!important}.mkn{display:flex;align-items:center;gap:5px;color:var(--mute)}#pg-marker .mkn .spw{width:52px;flex:none}#pg-marker .mkn i{all:unset;width:1.1em}#pg-marker .mkn>button{all:unset;cursor:pointer;font-size:11px;padding:3px 5px;border-bottom:1px solid var(--line)}#pg-marker .mkn>button:hover{color:var(--ink);background:var(--hov)}#pg-marker .mkn>button:focus-visible{outline:2px solid var(--sel)}#pg-marker .mkr>span{display:flex;align-items:center;gap:5px;white-space:nowrap}#pg-marker .mkr>span>i{font-style:normal;width:1.6em}#mkSvg text{letter-spacing:0}#pg-marker .mkr label{white-space:nowrap}.mks input[data-n],.mks input[data-cut],.mks select,#mkA{height:26px;box-sizing:border-box;background:var(--pane2);color:var(--ink);border:1px solid var(--line);border-radius:3px;padding:0 6px;font:inherit}
.mkc{display:flex;align-items:center;gap:7px;min-height:28px;cursor:pointer}.mkc input{flex:none;margin:0}.mkp{display:grid;grid-template-columns:auto 12px minmax(0,1fr) auto;align-items:center;gap:7px;min-height:30px;border-bottom:1px solid var(--line)}.mkp>i{width:12px;height:12px;border-radius:2px;border:1px solid var(--line)}.mkp>button{all:unset;cursor:pointer;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mkp>button:focus-visible{outline:2px solid var(--sel)}.mkp.on>button{color:var(--sel);font-weight:600}.mkp small{color:var(--mute)}
.mkm{display:flex;flex-direction:column;min-width:0;min-height:0}.mkt{display:flex;flex-wrap:wrap;align-items:center;gap:6px 14px;padding:8px 12px;border-bottom:1px solid var(--line);background:var(--pane)}.mkt b.big{font-size:20px;font-variant-numeric:tabular-nums}.mkt .k{color:var(--mute);font-size:11px;margin-right:4px}.mkt .err{color:#f0776c}html.light .mkt .err{color:#c0392b}
.mkb{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:6px 12px;border-bottom:1px solid var(--line);background:var(--pane);min-height:28px;font-size:12px}.mkb .sp{flex:1}.mkb label{display:flex;align-items:center;gap:5px}.mkb .note{margin:0;color:var(--mute)}
.mkv{flex:1;min-height:0;overflow:auto;background:var(--bg);position:relative}.mkv svg{display:block;margin:0 auto;user-select:none;-webkit-user-select:none}.mkv .pc{cursor:grab;touch-action:none}.mkv .pc.dr{cursor:grabbing}.mkv .rh{cursor:crosshair;touch-action:none}
.mkprog{height:3px;background:transparent}.mkprog i{display:block;height:3px;width:0;background:var(--pro)}
.mkpls{border-bottom:1px solid var(--line);background:var(--pane);padding:6px 12px 8px;font-size:12px;flex:none}.mkpls[hidden]{display:none}.mkph{display:flex;align-items:center;gap:10px;margin-bottom:6px}.mkph .sp{flex:1}.mkph .note{margin:0;color:var(--mute);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}.mkph .btn{flex:none}.mkpl{display:flex;gap:8px;overflow-x:auto;padding:2px 2px 4px}
.mkpc{all:unset;box-sizing:border-box;flex:0 0 172px;display:flex;flex-direction:column;gap:3px;padding:8px;border:1px solid var(--line);border-radius:3px;background:var(--pane2);color:var(--ink);cursor:pointer}.mkpc:hover{border-color:var(--mute)}.mkpc:focus-visible{outline:2px solid var(--sel);outline-offset:1px}.mkpc.on{border-color:var(--sel);box-shadow:0 0 0 1px var(--sel)}.mkpc.wt{cursor:default;color:var(--mute)}.mkpc .th{display:flex;align-items:flex-start;justify-content:center;overflow:hidden}.mkpc.wt .th{align-items:center}.mkpc .nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mkpc .ln{display:flex;align-items:center;gap:6px}.mkpc .ln b{font-size:16px;font-variant-numeric:tabular-nums}.mkpc em{font-style:normal;font-size:10px;padding:1px 5px;border-radius:2px;background:var(--sel);color:#fff}.mkpc em.cu{background:transparent;color:var(--mute);border:1px solid var(--line)}.mkpc small{color:var(--mute);font-size:11px;white-space:nowrap}
.mke{padding:60px 20px;text-align:center;color:var(--mute)}
@media(max-width:820px){#pg-marker.on{grid-template-columns:minmax(0,1fr)!important;grid-template-rows:auto minmax(60vh,1fr)}.mks{border-right:0;border-bottom:1px solid var(--line);max-height:44vh}}
@media(pointer:coarse){.mkb .btn{min-height:34px}.mkp{min-height:38px}}`;
function css(){if($('#marker-css'))return;const s=document.createElement('style');s.id='marker-css';s.textContent=CSS;document.head.appendChild(s)}
/* パーツの枚数の欄。左右とも型紙にあるパーツは「組」で数え、左右いっしょに変える */
const cutUI=(st,P)=>{const c=g().cuts(P),pr=partner(st,P),n=pr&&c.n>1?Math.ceil(c.n/2):c.n,nm=esc(P.name);
  return`<span class="mkn">${!pr&&c.n>1?`<button type="button" data-dir="${esc(P.id)}" title="${c.same?'全部同じ向きで裁ちます。押すと左右対称':'1枚おきに裏返して裁ちます（左右対称）。押すと同じ向き'}">${c.same?'同じ':'対称'}</button>`:''}<input id="mkc-${esc(P.id)}" type="number" min="0" max="${pr?49:99}" step="1" value="${n}" data-cut="${esc(P.id)}" aria-label="${nm}の裁断枚数"${pr?' title="左右とも型紙にあるので、左右1枚ずつで1組"':''}><i>${pr?'組':'枚'}</i></span>`};
const setCut=(P,n)=>{const st=A().st,Q=partner(st,P);if(Q)P.cutN=Q.cutN=g().cutVal(n*2);else P.cutN=g().cutVal(n,g().cuts(P).same)};
function sideHTML(){const st=A().st,M=st.marker,GR=st.grading,L=usable(st),off=M.off||{},ck=(k,l,v,t)=>`<label class="mkc"${t?` title="${t}"`:''}><input type="checkbox" data-o="${k}"${v?' checked':''}>${l}</label>`;
  return`<h3>布</h3><div class="mkr"><label for="mkW">生地幅</label><span><input id="mkW" type="number" min="20" max="400" step="1" value="${M.W}" list="mkWl" data-n="W"><i>cm</i></span></div><datalist id="mkWl">${[90,110,112,120,140,145,148,150,160].map(v=>`<option value="${v}">`).join('')}</datalist>
  <div class="mkr"><label for="mkG">パーツの間</label><span><input id="mkG" type="number" min="0" max="5" step=".1" value="${M.gap}" data-n="gap"><i>cm</i></span></div>
  <div class="mkr"><label for="mkE" title="布の両はし（耳）から、この長さだけ内側に並べます">生地端から開ける</label><span><input id="mkE" type="number" min="0" max="20" step="1" value="${M.edge||0}" data-n="edge"><i>cm</i></span></div>
  <div class="mkr"><label for="mkQ">着数</label><span><input id="mkQ" type="number" min="1" max="30" step="1" value="${M.qty||1}" data-n="qty"><i>着</i></span></div>
  <div class="mkr"><label for="mkF">布の置き方</label><select id="mkF" data-f><option value="">広げて裁つ</option><option value="1"${M.fold?' selected':''}>二つ折り（わで裁つ）</option></select></div>
  ${ck('oneway','上下の向きをそろえる',M.oneway,'毛並みや一方向の柄の布。180° 回転を使いません')}${ck('rot90','90° 回転も使う（地の目が横になる）',M.rot90,'地の目を横にしてもよい布だけ')}
  ${GR?`<h3>サイズ</h3>${GR.sizes.map(z=>`<label class="mkc"><input type="checkbox" data-z="${esc(z)}"${(M.sizes&&M.sizes.length?M.sizes:[GR.active]).includes(z)?' checked':''}>${esc(z)}</label>`).join('')}`:''}
  <h3>パーツ</h3>${L.map(P=>{const c0=!g().cuts(P).n,sel=V.sel&&V.sel.split('~')[0]===P.id;return`<div class="mkp${sel?' on':''}"><input type="checkbox" data-pc="${esc(P.id)}" aria-label="${esc(P.name)}を並べる"${off[P.id]||c0?'':' checked'}${c0?' disabled':''}><i style="background:${esc(P.color||'#789')}"></i><button data-go="${esc(P.id)}" title="${esc(P.name)}">${esc(P.name)}${M.fold&&(M.nf||{})[P.id]?' <small>わにしない</small>':foldLine(P)?' <small>わ</small>':''}</button>${cutUI(st,P)}</div>`}).join('')}`}
function drawTop(){const el=$('#mkTop');if(!el)return;const M=cfg(),B=pageB(),J=V.J=judge(V.items,plNow(),pageW(),M.fold,B),er=[];
  if(J.bad.size)er.push(`重なり ${J.bad.size} 枚`);const wide=V.items.filter(it=>orient(it.s,(plNow()[it.key]||{r:0}).r).w+lead(it)>B.x1-B.x0+.03);if(wide.length)er.push(`「${esc(wide[0].P.name)}」が${B.e?'端を開けた残りの幅':M.fold?'二つ折りの幅':'布幅'}より大きい`);
  const sk=V.items.filter(it=>{const p=plNow()[it.key];return p&&Math.abs(Math.sin(p.r*Math.PI/180))>.002});if(sk.length)er.push(`地の目がたてでない ${sk.length} 枚`);
  el.innerHTML=`${V.GS.length>1?`<select class="btn" data-fab aria-label="生地">${V.GS.map(q=>`<option value="${esc(q.key)}"${q.key===V.fab?' selected':''}>${esc(q.name)}</option>`).join('')}</select>`:`<span>${esc((V.GS[0]||{}).name||'')}</span>`}
    <span><span class="k">用尺</span><b class="big">${mt(J.len)} m</b> <span class="k">${cm(J.len)} cm</span></span><span><span class="k">利用率</span><b class="big">${(J.eff*100).toFixed(1)}%</b></span><span><span class="k">裁つ枚数</span>${J.count} 枚</span>${(M.qty||1)*Math.max(1,(M.sizes||[]).length)>1?`<span><span class="k">1着あたり</span>${mt(J.len/(M.qty||1)/Math.max(1,(M.sizes||[]).length))} m</span>`:''}${er.length?`<span class="err" role="status">⚠ ${er.join('・')}</span>`:''}`}
const ZOOM=`<span class="sp"></span><button class="btn" data-a="zo" aria-label="縮小">−</button><button class="btn" data-a="zi" aria-label="拡大">＋</button><span class="note mkpct" title="実寸に対する大きさ"></span><button class="btn" data-a="real" title="画面の上で実寸（100%）にする">実寸</button><button class="btn" data-a="fit">全体</button>`;
const REAL=96/2.54,/* 実寸で 1cm が何 px か（型紙の画面の 100% と同じ） */ZMAX=REAL*2,pct=()=>{const t=$('#mkBtns .mkpct');if(t)t.textContent=V.sc?Math.round(V.sc/REAL*100)+'%':''};
function drawBar(){const el=$('#mkBtns');if(!el)return;const it=V.items.find(q=>q.key===V.sel),p=it&&plNow()[it.key],lock=A().opt.mkLock!==false,snap=A().opt.mkSnap!==false;
  const use=V.prev?`<b>案${V.prev.no}：${esc(V.prev.name)}</b><button class="btn primary" data-a="use">この案を使う</button><button class="btn" data-a="unprev">今の並びに戻る</button>`:'';
  el.innerHTML=V.job&&V.job.plans?`${use}<span id="mkBest">配置案を計算中…</span><button class="btn" data-a="cancel">ここで止める</button>`+ZOOM:V.prev?use+`<span class="note">${esc(V.prev.note)}</span>`+ZOOM:V.job?`<span id="mkBest">計算中…</span><button class="btn" data-a="stop">ここで止めて使う</button><button class="btn" data-a="cancel">やめる</button>`:
  `<button class="btn primary" data-a="auto" title="今の並びを捨てて、最初から並べ直す">自動配置</button><button class="btn" data-a="more" title="時間をかけて、もっと短い並びを探す">最適化</button><button class="btn" data-a="plans" title="向きや並べ方を変えた案をいくつか作って、用尺を見くらべる">配置案を生成</button>
  <label title="ON：回転は 180° だけ／OFF：好きな角度"><input type="checkbox" data-t="mkLock"${lock?' checked':''}>地の目ロック</label><label title="ふちや布の端に吸い付ける（⌘ で一時オフ）"><input type="checkbox" data-t="mkSnap"${snap?' checked':''}>スナップ</label>
  ${it&&p?`<span class="note">${esc(it.P.name)}</span><button class="btn" data-a="r180" title="R">180° 回す</button>${lock||it.s.pin?'':`<label>角度 <input type="number" id="mkA" step="1" value="${+norm180(p.r).toFixed(1)}">°</label>`}<button class="btn" data-a="up">上に詰める</button>${it.s.pin?'':'<button class="btn" data-a="left">左に詰める</button><button class="btn" data-a="right">右に詰める</button>'}`:`<span class="note">${esc(V.msg||'サイズは縫い代込み。ドラッグで動かせます')}</span>`}
  ${ZOOM}`;pct()}
const plNow=()=>V.prev?V.prev.pl:V.tmp?{...A().st.marker.pl,[V.tmp.key]:V.tmp.p}:A().st.marker.pl;
const PAD={l:9,t:8,r:9,b:4};/* まわりの余白（cm）。目盛りの字が切れないよう、縮小した時は広げる */
const pad=()=>{PAD.l=Math.max(46/V.sc,Math.min(9,120/V.sc));PAD.r=Math.max(5,16/V.sc);PAD.t=Math.max(48/V.sc,Math.min(5,60/V.sc))};
function drawCloth(){const el=$('#mkView');if(!el)return;
  if(!V.items.length){el.innerHTML=`<p class="mke">${usable(A().st).length?'並べるパーツがありません。左の一覧で選んでください。':'型紙がありません。「型紙」でパーツを作ってください。'}</p>`;return}
  const W=pageW(),J=V.J,pl=plNow(),H=V.drag?V.drag.H:Math.max(30,J.len)+Math.max(20,J.len*.12),cw=el.clientWidth-4,ch=el.clientHeight-4;
  if(V.fit&&!V.drag&&cw>120&&ch>50){/* 初めの大きさは布幅に合わせる（縦横は同じ縮尺） */const sw=(cw-64)/(W+2);V.sc=Math.max(.8,Math.min(sw,Math.max(2.2,(ch-40)/(H+PAD.b))))}
  V.sc=V.sc||3;pad();pct();const tw=W+PAD.l+PAD.r,th=H+PAD.t+PAD.b;
  const sc=V.sc,px=1/sc,f=v=>v.toFixed(2),lock=A().opt.mkLock!==false,ink='var(--mute)';
  let s=`<svg id="mkSvg" width="${(tw*sc).toFixed(0)}" height="${(th*sc).toFixed(0)}" viewBox="${-PAD.l} ${-PAD.t} ${tw} ${th}" xmlns="http://www.w3.org/2000/svg" role="group" aria-label="用尺の並び">`;
  s+=`<rect data-bg x="0" y="0" width="${W}" height="${f(H)}" fill="#f4f1ea"/>`;
  if(J.len>0)s+=`<rect x="0" y="${f(J.len)}" width="${W}" height="${f(Math.max(0,H-J.len))}" fill="#000" opacity=".14" pointer-events="none"/>`;
  /* 目盛り */for(let y=0;y<=H;y+=10){const m=y%100===0,h=y%50===0;s+=`<line x1="${f((m?-10:h?-7:-4)*px)}" y1="${y}" x2="0" y2="${y}" stroke="${ink}" stroke-width="${px}"/>`;if(m||h||sc>3.2)s+=`<text x="${f(-13*px)}" y="${y}" font-size="${f(10*px)}" text-anchor="end" dominant-baseline="middle" fill="${ink}">${y}</text>`}
  s+=`<text x="${W/2}" y="${f(-PAD.t+13*px)}" font-size="${f(12*px)}" text-anchor="middle" fill="var(--ink)">${cfg().fold?`二つ折り ${W} cm（布幅 ${cfg().W} cm）`:`布幅 ${W} cm`}</text><path d="M0 ${f(-6*px)}H${W}" stroke="${ink}" stroke-width="${px}"/>`;
  /* 横の目盛り（10cm ごと） */for(let x=0;x<=W+1e-6;x+=10){const m=x%50===0;s+=`<line x1="${x}" y1="${f(-6*px)}" x2="${x}" y2="${f((m?-13:-10)*px)}" stroke="${ink}" stroke-width="${px}"/>`;if((x||!cfg().fold)&&(m||sc>3.2))s+=`<text x="${x}" y="${f(-16*px)}" font-size="${f(10*px)}" text-anchor="middle" fill="${ink}">${x}</text>`}
  /* 生地端から開けた所 */const B=pageB();if(B.e)for(const [a,b,l] of [[0,B.x0,B.x0],[B.x1,W,B.x1]])if(b-a>1e-6)s+=`<g pointer-events="none"><rect data-edge x="${f(a)}" y="0" width="${f(b-a)}" height="${f(H)}" fill="#000" opacity=".1"/><path d="M${f(l)} 0V${f(H)}" stroke="#777" stroke-width="${px}" stroke-dasharray="${f(5*px)} ${f(4*px)}"/></g>`;
  if(cfg().fold)s+=`<path d="M0 0V${f(H)}" stroke="#c0392b" stroke-width="${f(2*px)}" stroke-dasharray="${f(10*px)} ${f(4*px)} ${f(2*px)} ${f(4*px)}"/><text x="0" y="${f(-10*px)}" font-size="${f(11*px)}" text-anchor="middle" fill="#e05a4a">わ</text>`;
  const ord=V.items.filter(it=>pl[it.key]).sort((a,b)=>(a.key===V.sel)-(b.key===V.sel));
  for(const it of ord){const p=pl[it.key],o=orient(it.s,p.r),bad=J.bad.has(it.key)||J.out.has(it.key),on=it.key===V.sel,P=L=>L.map(q=>f(q.x)+','+f(q.y)).join(' '),nm=it.P.name+(it.z?' '+it.z:''),b=o,c=lines(o),fs=Math.max(9*px,Math.min(13*px,c.w/Math.max(3,nm.length)*.95)),/* 縫い代込みの大きさ（地の目をたてにした幅 × 高さ） */dm=`${cm(it.s.w)} × ${cm(it.s.h)} cm`,ds=Math.max(8*px,Math.min(11.5*px,c.w/dm.length*1.6)),dy=ds*1.25;
    /* 地の目の矢印：パーツといっしょに回るので、たてになっているか見て分かる */const t=p.r*Math.PI/180,gl=Math.max(8*px,Math.min(b.h*.26,14,b.h-(c.y+dy+fs*.4)-4*px)),ux=it.s.pin?0:-Math.sin(t),uy=it.s.pin?1:Math.cos(t),skew=Math.abs(Math.sin(t))>.002,gc=skew?'#c0392b':'#222',ah=5*px,gy=Math.min(c.y+dy+fs*.9+gl/2,Math.max(c.y+dy+fs*.4+gl/2,b.h-gl/2-3*px)),H2=(x,y,d)=>`M${f(x+(-ux*.9+uy*.5)*ah*d)} ${f(y+(-uy*.9-ux*.5)*ah*d)}L${f(x)} ${f(y)}L${f(x+(-ux*.9-uy*.5)*ah*d)} ${f(y+(-uy*.9+ux*.5)*ah*d)}`;
    s+=`<g class="pc${V.drag&&on?' dr':''}" data-k="${esc(it.key)}" transform="translate(${f(p.x)} ${f(p.y)})"><polygon points="${P(o.pts)}" fill="${bad?'#ff3b30':esc(it.P.color||'#789')}" fill-opacity="${bad?.55:.5}" stroke="${bad?'#c4170c':on?'#1473e6':'#333'}" stroke-width="${f((on||bad?2.2:1)*px)}"/><polygon points="${P(o.sew)}" fill="none" stroke="#333" stroke-width="${f(.7*px)}" stroke-dasharray="${f(3*px)} ${f(2*px)}" pointer-events="none"/><g pointer-events="none"><path d="M${f(c.x-ux*gl/2)} ${f(gy-uy*gl/2)}L${f(c.x+ux*gl/2)} ${f(gy+uy*gl/2)}${H2(c.x+ux*gl/2,gy+uy*gl/2,1)}${H2(c.x-ux*gl/2,gy-uy*gl/2,-1)}" fill="none" stroke="${gc}" stroke-width="${f(1.1*px)}"/><text x="${f(c.x)}" y="${f(c.y)}" font-size="${f(fs)}" text-anchor="middle" fill="#111" stroke="#fff" stroke-width="${f(2.4*px)}" stroke-opacity=".75" paint-order="stroke">${esc(nm)}${it.mir?'（反転）':''}${p.r===180&&!it.s.pin?' ↻':''}${it.mult>1?' ×2':''}</text><text data-dim x="${f(c.x)}" y="${f(c.y+dy)}" font-size="${f(ds)}" text-anchor="middle" fill="#111" stroke="#fff" stroke-width="${f(2.4*px)}" stroke-opacity=".75" paint-order="stroke">${dm}</text></g></g>`;
    if(on&&!lock&&!it.s.pin&&!V.job){const cx=p.x+o.w/2,cy=p.y+o.h/2,R=Math.max(3,Math.min(o.h/2,14)),hx=cx-ux*R,hy=cy-uy*R;s+=`<g><line x1="${f(cx)}" y1="${f(cy)}" x2="${f(hx)}" y2="${f(hy)}" stroke="#1473e6" stroke-width="${f(1.5*px)}" pointer-events="none"/><circle class="rh" data-rh cx="${f(hx)}" cy="${f(hy)}" r="${f(9*px)}" fill="#fff" stroke="#1473e6" stroke-width="${f(2*px)}"><title>ドラッグで回す（⇧ で 15° ずつ）</title></circle></g>`}}
  s+=`<g pointer-events="none"><path d="M${f(-10*px)} ${f(J.len)}H${f(W+4*px)}" stroke="#1473e6" stroke-width="${f(1.6*px)}"/><text x="${W}" y="${f(J.len+13*px)}" font-size="${f(12*px)}" text-anchor="end" fill="#0d5bbd" stroke="#fff" stroke-width="${f(3*px)}" paint-order="stroke">用尺 ${cm(J.len)} cm</text></g></svg>`;
  const sl=el.scrollLeft,stp=el.scrollTop;el.innerHTML=s;el.scrollLeft=sl;el.scrollTop=stp}
/* 名前を書く所：形の中のいちばん広い横幅 */
const lines=o=>o._c||(o._c=core(o.pts)||{x:o.w/2,y:o.h/2,w:o.w});
function draw(){if(!active()||!A().st.marker)return;css();build();const M=A().st.marker;
  if(V.items.length&&!V.job&&!V.prev)settle(M);if(V.sel&&!V.items.some(it=>it.key===V.sel))V.sel=null;
  const el=$('#pg-marker');if(!$('#mkSide'))el.innerHTML='<aside class="mks" id="mkSide" aria-label="用尺の設定"></aside><section class="mkm"><div class="mkt" id="mkTop"></div><div class="mkb" id="mkBtns"></div><div class="mkprog"><i id="mkBar"></i></div><div class="mkpls" id="mkPlans" hidden></div><div class="mkv" id="mkView"></div></section>';
  const sd=$('#mkSide'),y=sd.scrollTop,ae=document.activeElement,fid=sd.contains(ae)&&ae.id;sd.innerHTML=sideHTML();A().numUI(sd);sd.scrollTop=y;if(fid&&$('#'+fid))$('#'+fid).focus();
  drawTop();drawBar();if(!V.job)$('#mkBar').style.width='0';drawPlans();drawCloth()}
const live=()=>{drawTop();drawCloth()};

/* ---- 操作 ---- */
const clampP=(it,p)=>{const o=orient(it.s,p.r),B=pageB(),x0=B.x0+lead(it);return{...p,x:it.s.pin?0:Math.max(x0,Math.min(Math.max(x0,B.x1-o.w),p.x)),y:Math.max(0,p.y)}};
/* 吸い付き：布の端 → ほかのパーツのふち（間をあけた所）。重なりかけている時は、近ければ外へ出す */
function snapTo(it,p,tol){
  const M=A().st.marker,{x0,x1:W}=pageB(),X0=x0+lead(it),o=orient(it.s,p.r),q={...p},done={};
  if(it.s.pin){q.x=0;done.x=1}else if(q.x-X0<tol){q.x=X0;done.x=1}else if(W-o.w-q.x<tol){q.x=Math.max(X0,W-o.w);done.x=1}
  if(q.y<tol){q.y=0;done.y=1}
  const gp=M.gap||0,near=V.items.filter(r=>r!==it&&M.pl[r.key]).map(r=>moved(orient(r.s,M.pl[r.key].r),M.pl[r.key])).filter(B=>{const b=bbox(B);return!(b.x0>q.x+o.w+gp+tol||b.x1<q.x-gp-tol||b.y0>q.y+o.h+gp+tol||b.y1<q.y-gp-tol)});
  if(!near.length)return q;const G0=grow(o,gp),at=(x,y)=>G0.map(r=>({x:r.x+x,y:r.y+y})),hit=(x,y)=>{const F=at(x,y);return near.some(B=>overlap(F,B,.02))},inX=x=>x>=X0-1e-6&&x<=W-o.w+1e-6;
  const cand=ax=>{const F=at(q.x,q.y),L=[];for(const B of near)L.push(...contacts(F,B,ax,tol));return[...new Set(L.map(d=>+d.toFixed(3)))].sort((a,b)=>Math.abs(a)-Math.abs(b))};
  for(const ax of ['x','y']){if(done[ax])continue;const L=cand(ax);let k=0;for(const d of L){if(++k>40)break;const x=q.x+(ax==='x'?d:0),y=q.y+(ax==='y'?d:0);if(!inX(x)||y<0)continue;if(!hit(x,y)){q.x=x;q.y=y;break}}}
  return q}
function pt(e){const s=$('#mkSvg'),r=s.getBoundingClientRect();return{x:(e.clientX-r.left)/V.sc-PAD.l,y:(e.clientY-r.top)/V.sc-PAD.t}}
function down(e){if(e.button>0||V.job||V.prev)return;const rh=e.target.closest('[data-rh]'),k=rh?V.sel:(e.target.closest('.pc')||{dataset:{}}).dataset.k;
  if(!k){if(e.target.closest('svg')&&V.sel){V.sel=null;draw()}return}
  const it=V.items.find(q=>q.key===k);if(!it)return;e.preventDefault();if(document.activeElement&&document.activeElement!==document.body)document.activeElement.blur();
  V.sel=k;V.msg='';const p=A().st.marker.pl[k],o=orient(it.s,p.r),m=pt(e),J=V.J;V.fit=false;
  V.drag={it,p0:p,m,rot:!!rh,c:{x:p.x+o.w/2,y:p.y+o.h/2},H:Math.max(30,J.len)+Math.max(20,J.len*.12)+o.h,id:e.pointerId,live:false,x:e.clientX,y:e.clientY,H0:Math.max(30,J.len)+Math.max(20,J.len*.12)};drawBar();sideOn();
  addEventListener('pointermove',move);addEventListener('pointerup',up);addEventListener('pointercancel',cancel);
  /* 長押しでも右クリックのメニュー（iPad の Safari は contextmenu が出ない） */if(e.pointerType!=='mouse'&&!rh){const D=V.drag;D.lp=setTimeout(()=>{if(V.drag===D&&!D.live)menu(k,D.x,D.y)},520)}drawCloth()}
function rotated(it,c,r){const o=orient(it.s,r);return clampP(it,{x:c.x-o.w/2,y:c.y-o.h/2,r:norm360(r)})}
function move(e){const D=V.drag;if(!D||e.pointerId!==D.id)return;if(!D.live&&Math.hypot(e.clientX-D.x,e.clientY-D.y)<3)return;D.live=true;D.e=e;if(D.raf)return;D.raf=requestAnimationFrame(()=>{D.raf=0;if(V.drag!==D)return;const e=D.e,m=pt(e);let p;
    if(D.rot){let r=Math.atan2(m.x-D.c.x,-(m.y-D.c.y))*180/Math.PI;const st=e.shiftKey?15:1;r=Math.round(r/st)*st;for(const a of [0,90,180,-180,-90])if(Math.abs(norm180(r-a))<3)r=a;p=rotated(D.it,D.c,r)}
    else{let dx=m.x-D.m.x,dy=m.y-D.m.y;if(e.shiftKey){if(Math.abs(dx)>Math.abs(dy))dy=0;else dx=0}p=clampP(D.it,{...D.p0,x:D.p0.x+dx,y:D.p0.y+dy});if(A().opt.mkSnap!==false&&!e.metaKey&&!e.ctrlKey)p=clampP(D.it,snapTo(D.it,p,Math.min(3,9/V.sc)))}
    V.tmp={key:D.it.key,p};live();
    /* 画面の端まで持っていくと、布を送る */const v=$('#mkView'),r=v.getBoundingClientRect();if(e.clientY>r.bottom-30)v.scrollTop+=12;else if(e.clientY<r.top+30)v.scrollTop-=12})}
function endDrag(){removeEventListener('pointermove',move);removeEventListener('pointerup',up);removeEventListener('pointercancel',cancel);const D=V.drag;V.drag=null;if(D)clearTimeout(D.lp);if(D&&D.raf)cancelAnimationFrame(D.raf);return D}
function up(e){const D=V.drag;if(!D||e.pointerId!==D.id)return;const t=V.tmp;endDrag();V.tmp=null;if(t)save(M=>{M.pl[t.key]=t.p});draw()}
function cancel(e){if(e&&V.drag&&e.pointerId!==V.drag.id)return;endDrag();V.tmp=null;draw()}
/* ---- 右クリック：パーツごとに「わ」で裁つかどうか ---- */
const foldGroups=nf=>{const M=A().st.marker;return groups(A().st,{ids:onIds(),sizes:M.sizes,qty:M.qty,fold:true,nf}).flatMap(G=>G.items)};
function menu(k,x,y){
  if(V.drag)cancel();if(V.job)return;if(V.prev){X().toast('配置案を見ている間は変えられません。「この案を使う」を押してからにしてください');return}
  const it=V.items.find(q=>q.key===k);if(!it)return;V.sel=k;draw();
  const M=A().st.marker,off=!!(M.nf||{})[it.pid],can=M.fold&&foldGroups({}).some(q=>q.pid===it.pid&&q.s.pin);
  PS.layers.popMenu(can?[['in',(off?'　 ':'✓ ')+'わで裁つ'],['out',(off?'✓ ':'　 ')+'わにしない（単独で裁つ）']]:[['no',M.fold?'このパーツは「わ」を使っていません':'「わ」は布の置き方が「二つ折り」の時だけ使えます',false]],x,y,false,c=>{if((c==='out')!==off)setNoFold(it.pid,c==='out')})}
/* ほかのパーツは動かさず、このパーツだけ空いている所に置き直す */
function setNoFold(pid,on){
  const M0=A().st.marker,B=pageB(),nf={...M0.nf};if(on)nf[pid]=1;else delete nf[pid];
  const L=on?foldGroups(nf).filter(q=>q.pid===pid):[],wide=L.find(q=>q.nf&&q.s.w+AWAY>B.x1-B.x0+.03);
  if(L.some(q=>q.s.pin)){X().toast('このパーツは開けません。「わ」の辺の縫い代を 0 にしてください');return}
  if(wide){X().toast(`「${wide.P.name}」は、開くと ${cm(wide.s.w)} cm になり、二つ折りの幅に入りません`);return}
  stopJob();dropPlans();save(M=>{if(Object.keys(nf).length)M.nf=nf;else delete M.nf;for(const k of Object.keys(M.pl))if(k.split('~')[0]===pid)delete M.pl[k];build();settle(M)});
  const it=V.items.find(q=>q.pid===pid);V.sel=it?it.key:null;draw()}
function sideOn(){const id=V.sel&&V.sel.split('~')[0];document.querySelectorAll('#mkSide .mkp').forEach(d=>d.classList.toggle('on',!!id&&d.querySelector('[data-pc]').dataset.pc===id))}
function turn(r){const it=V.items.find(q=>q.key===V.sel);if(!it)return;const p=A().st.marker.pl[it.key],o=orient(it.s,p.r);save(M=>{M.pl[it.key]=rotated(it,{x:p.x+o.w/2,y:p.y+o.h/2},r)});draw()}
function push(dir){const it=V.items.find(q=>q.key===V.sel);if(!it)return;const pl={...A().st.marker.pl};
  if(!slide(V.items,pl,it,dir,pageB().x1,A().st.marker.gap||0,pageB().x0)){X().toast(V.J.bad.has(it.key)?'重なっています。空いている所へ動かしてください':'これ以上詰められません');return}save(M=>{M.pl[it.key]=pl[it.key]});draw()}
function act(k){
  if(k==='plans')plans();else if(k==='use')usePlan();else if(k==='unprev'){V.prev=null;V.fit=true;draw()}else if(k==='noplans'){dropPlans();V.fit=true;draw()}
  else if(k==='auto')auto('auto');else if(k==='more')auto('more');else if(k==='stop'){V.job&&V.job.h&&V.job.h.finish()}else if(k==='cancel'){stopJob();draw()}
  else if(k==='r180')turn((A().st.marker.pl[V.sel]||{r:0}).r+180);else if(k==='up'||k==='left'||k==='right')push(k);
  else if(k==='fit'){V.fit=true;drawCloth()}else if(k==='real'){V.fit=false;V.sc=REAL;drawCloth()}else if(k==='zi'||k==='zo'){V.fit=false;V.sc=Math.max(.8,Math.min(ZMAX,V.sc*(k==='zi'?1.25:.8)));drawCloth()}}
/* 設定を変えたら、全部の生地を並べ直す（手で直した並びは「元に戻す」で戻せる） */
function setOpt(fn,key){const a=A();/* ▲▼ を続けて押した時は、計算をやり直すだけで「元に戻す」は1回分にまとめる */if(key&&V.job&&!V.job.plans&&V.snap&&V.snapK===key){V.job.cancel();V.job=null}else{stopJob();V.snap=JSON.stringify(a.st)}dropPlans();V.snapK=key||null;/* 設定と並べ直しは、まとめて1回で元に戻せるように */const M=a.st.marker;fn(M);M.pl={};a.opt.fabW=M.W;a.opt.fabGap=M.gap;a.opt.fabEdge=M.edge||0;X().store.set('opt',a.opt);V.sel=null;V.fit=true;draw();auto('auto',true)}
function bind(){const el=$('#pg-marker');if(!el||el.__b)return;el.__b=1;
  el.addEventListener('pointerdown',down);
  el.addEventListener('contextmenu',e=>{const p=e.target.closest('#mkView .pc');if(!p)return;e.preventDefault();menu(p.dataset.k,e.clientX,e.clientY)});
  el.addEventListener('click',e=>{const a=e.target.closest('[data-a]');if(a){act(a.dataset.a);return}const dr=e.target.closest('[data-dir]');if(dr){const P=A().st.pieces.find(q=>q.id===dr.dataset.dir);if(P)setOpt(()=>{const c=g().cuts(P);P.cutN=g().cutVal(c.n,!c.same)});return}const pc=e.target.closest('[data-plan]');if(pc){showPlan(+pc.dataset.plan);return}const go=e.target.closest('[data-go]');if(go){if(V.prev){V.prev=null;build()}const all=V.GS.find(q=>q.items.some(it=>it.pid===go.dataset.go));if(!all){X().toast('このパーツは並べていません');return}V.fab=all.key;const L=all.items.filter(it=>it.pid===go.dataset.go),i=L.findIndex(it=>it.key===V.sel);V.sel=L[(i+1)%L.length].key;draw();const n=$('#mkSvg [data-k="'+CSS_esc(V.sel)+'"]');n&&n.scrollIntoView({block:'nearest'})}});
  el.addEventListener('change',e=>{const t=e.target,d=t.dataset;
    if(d.n){const lim={W:[20,400],gap:[0,5],edge:[0,20],qty:[1,30]}[d.n];let v=parseFloat(t.value);if(!isFinite(v)){t.value=A().st.marker[d.n]||0;return}v=Math.max(lim[0],Math.min(lim[1],v));if(d.n==='qty')v=Math.round(v);if(v===(A().st.marker[d.n]||0)){t.value=v;return}setOpt(M=>{M[d.n]=v},d.n)}
    else if('f' in d)setOpt(M=>{M.fold=!!t.value});else if(d.o)setOpt(M=>{M[d.o]=t.checked;if(t.checked)delete M[d.o==='oneway'?'rot90':'oneway']});
    else if(d.z!=null){const L=[...el.querySelectorAll('[data-z]:checked')].map(q=>q.dataset.z);if(!L.length){t.checked=true;X().toast('サイズは1つ以上選んでください');return}setOpt(M=>{M.sizes=L})}
    else if(d.pc){/* 外したパーツの場所は覚えておき、戻した時にまだ空いていればそこへ、ふさがっていれば空いている所へ入れる */stopJob();dropPlans();build();save(M=>{M.off=M.off||{};if(t.checked)delete M.off[d.pc];else M.off[d.pc]=1;build();if(t.checked)for(const G of V.GS){const j=judge(G.items,M.pl,pageW(),M.fold,pageB());for(const it of G.items)if(it.pid===d.pc&&(j.bad.has(it.key)||j.out.has(it.key)))delete M.pl[it.key]}settle(M)});draw()}
    else if(d.cut){const P=A().st.pieces.find(q=>q.id===d.cut),v=Math.round(parseFloat(t.value));if(!P||!isFinite(v)){draw();return}setOpt(()=>setCut(P,Math.max(0,Math.min(+t.getAttribute('max'),v))),'cut:'+d.cut)}
    else if('fab' in d){V.fab=t.value;V.sel=null;V.fit=true;if(!(V.job&&V.job.plans))stopJob();draw()}
    else if(d.t){A().opt[d.t]=t.checked;X().store.set('opt',A().opt);
      /* ロックを戻したら、斜めのパーツは近い方のたてに戻す */if(d.t==='mkLock'&&t.checked){const M0=A().st.marker,sk=V.items.filter(it=>{const p=M0.pl[it.key];return p&&Math.abs(Math.sin(p.r*Math.PI/180))>.002&&!(M0.rot90&&Math.abs(Math.cos(p.r*Math.PI/180))<.002)});if(sk.length)save(M=>{for(const it of sk){const p=M.pl[it.key],o=orient(it.s,p.r);M.pl[it.key]=rotated(it,{x:p.x+o.w/2,y:p.y+o.h/2},Math.abs(norm180(p.r))<=90?0:180)}})}draw()}
    else if(t.id==='mkA'){const v=parseFloat(t.value);if(isFinite(v))turn(v)}});
  el.addEventListener('wheel',e=>{if(!(e.ctrlKey||e.metaKey)||!e.target.closest('#mkView'))return;e.preventDefault();V.fit=false;V.sc=Math.max(.8,Math.min(ZMAX,V.sc*Math.exp(-e.deltaY*.004)));drawCloth()},{passive:false});
  addEventListener('resize',()=>{if(active()&&V.fit&&!V.drag)drawCloth()})}
const CSS_esc=s=>window.CSS&&CSS_.escape?CSS_.escape(s):s,CSS_=window.CSS||{};
/* キー：このページでは、型紙の画面のショートカット（Delete で消すなど）を動かさない */
addEventListener('keydown',e=>{if(!active()||document.querySelector('.dlg,.prowrap,.cpal'))return;const t=e.target;if(t&&t.matches&&t.matches('input:not([type=checkbox]),select,textarea'))return;
  if(e.metaKey||e.ctrlKey||e.key==='Tab')return;const it=V.items.find(q=>q.key===V.sel);
  if((e.key===' '||e.key==='Enter')&&t&&t.matches&&t.matches('button,a,input,summary')){e.stopImmediatePropagation();return}
  const M={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
  if(M&&it&&!V.job){e.preventDefault();const k=e.shiftKey?5:.5;save(m=>{const p=m.pl[it.key];m.pl[it.key]=clampP(it,{...p,x:p.x+M[0]*k,y:p.y+M[1]*k})});draw()}
  else if(M)return;else if(e.key==='Escape'){if(V.drag)cancel();else if(V.job){stopJob();draw()}else if(V.prev){V.prev=null;V.fit=true;draw()}else if(V.sel){V.sel=null;draw()}}
  else if((e.key==='r'||e.key==='R')&&it&&!V.job){e.preventDefault();turn(A().st.marker.pl[it.key].r+180)}
  e.stopImmediatePropagation()},true);
/* 元に戻す・型紙を開いた時に描き直す */
function hook(){const a=A();if(!a||a.__mk)return;a.__mk=1;const op=a.panel;a.panel=function(...x){const r=op.apply(this,x);if(active()&&!V.drag){if(!a.st.marker)open();else if(!V.busy){V.busy=1;requestAnimationFrame(()=>{V.busy=0;draw()})}}return r}}
function open(){if(!A()||!A().st)return;hook();css();bind();const fresh=setup();V.sel=null;V.prev=null;V.msg='';V.fit=true;
  build();const none=!Object.keys(A().st.marker.pl).length;draw();requestAnimationFrame(()=>{if(active()&&V.fit)drawCloth()});
  if((fresh||none)&&V.items.length)auto('auto',true)}
/* 型紙の画面で選んだパーツだけで並べる（右クリック →「選んだパターンの用尺…」） */
function openFor(ids){const a=A();setup();const L=usable(a.st),S=new Set(ids&&ids.length?ids.filter(id=>L.some(P=>P.id===id)):[]);
  if(S.size)save(M=>{M.off={};for(const P of L)if(!S.has(P.id))M.off[P.id]=1;M.pl={}});
  if(active())open();else location.hash='#marker'}
addEventListener('hashchange',()=>{if(!active()){stopJob();if(V.drag)cancel()}});
/* ほかの画面で使う布幅：この型紙の用尺ページで決めた幅があればそれ */
const width=d=>+((A().st.marker||{}).W||A().opt.fabW||d);
PS.marker={bounds,width,open,openFor,marker,markerSVG,draw,groups,shape,solver,judge,overlap};
})();
