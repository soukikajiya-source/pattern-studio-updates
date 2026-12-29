/* ===== 辺からパーツを作る =====
   入り口は2つ：・A で辺を選んで（Shift で何本でも）Enter → ダイアログで種類を選ぶ
               ・辺を右クリック →「この辺からパーツを作る」→ 種類 → 使う辺を順にクリック → Enter
   ウエスト・衿ぐり・袖口などの辺をもとに、ベルト・衿・カフス・見返しを、その辺の長さで作る。
   1. findRun：クリックした辺から、ダーツや脇の縫い目をまたいで、つながる辺をたどる（一周していれば ring）
   2. ダイアログで幅などを入れる（入れながらプレビュー）
   3. もとの辺の近くの空いた所に置き、もとの辺と縫い合わせる
   たどった辺は {P, i（辺の番号）, d（1＝点の並び順・-1＝逆）}。衿は roles.js の makeCollar で作る */
(()=>{
const G=PS.G,A=()=>window.__ps.app,store=()=>window.__ps.store,T=m=>window.__ps.toast(m);
const pcOf=id=>A().st.pieces.find(P=>P.id===id),r3=v=>+v.toFixed(3),V=(x,y)=>({x,y}),dist=G.dist;
const KINDS={belt:'ベルト',stand:'スタンドカラー',shirt:'シャツカラー（台衿付き）',convert:'一枚衿（オープン・ステンカラー）',flat:'フラットカラー',cuff:'カフス',facing:'見返し'};
const isCollar=k=>['stand','shirt','convert','flat'].includes(k),isBand=k=>k==='belt'||k==='cuff';

/* ---------- 辺をたどる ---------- */
const poly=(P,i)=>[...G.segPts(P.pts,i),P.pts[(i+1)%P.pts.length]].map(p=>V(p.x,p.y));
const pts=e=>e.d>0?poly(e.P,e.i):poly(e.P,e.i).reverse();
const nOf=P=>P.pts.length,startI=e=>e.d>0?e.i:(e.i+1)%nOf(e.P),endI=e=>e.d>0?(e.i+1)%nOf(e.P):e.i;
const nextE=e=>({P:e.P,i:(e.i+e.d+nOf(e.P))%nOf(e.P),d:e.d}),same=(a,b)=>a.P===b.P&&a.i===b.i;
const isFold=e=>!!(e.P.foldE||{})[e.P.pts[e.i].id];
const cx0=P=>{const l=(P.lines||[]).find(l=>['cf','cb'].includes(l.mk)&&Math.abs(l.a.x-l.b.x)<.01);return l?l.a.x:P.ax??G.bbox(G.flat(P.pts)).cx};
/* 縫い目の片側に入っている辺の番号 */
const edgesOf=q=>{const P=!q.line&&pcOf(q.p);if(!P)return null;const a=G.idx(P,q.from),b=G.idx(P,q.to),n=nOf(P);if(a<0||b<0||a===b)return null;const I=[];for(let i=a;i!==b;i=(i+1)%n)I.push(i);return{P,I,flip:!!q.flip}};
const sideE=s=>{const o=[];for(const q of G.parts(s)){const E=edgesOf(q);if(!E)return null;const L=E.I.map(i=>({P:E.P,i,d:E.flip?-1:1}));o.push(...(E.flip?L.reverse():L))}return o};
const lenE=e=>G.segLen(e.P,e.i);
/* 辺 e の終わりの角で縫い合わさっている相手をさがし、縫い目の向こう側で続く辺を返す */
function across(e){const j=nextE(e),v=endI(e);
  for(const s of A().st.seams){if(s.kind&&s.kind!=='dart'&&s.kind!=='zipper')continue;
    for(const [x,y] of [[s.a,s.b],[s.b,s.a]]){const X=sideE(x);if(!X||!X.some(q=>same(q,j))||X.some(q=>same(q,e)))continue;const Y=sideE(y);if(!Y)continue;
      const LX=X.reduce((t,q)=>t+lenE(q),0),LY=Y.reduce((t,q)=>t+lenE(q),0);let acc=0,f=null;for(const q of X){if(q.P===e.P&&startI(q)===v){f=acc/LX;break}acc+=lenE(q);if(q.P===e.P&&endI(q)===v){f=acc/LX;break}}if(f==null)continue;
      /* パーツはどれも同じ回りに点が並ぶので、縫い合わせる2辺は逆向きになる（向きを決めてある縫い目はその通り） */
      const rev=s.rev!=null?s.rev:(Math.sign(G.area(G.flat(X[0].P.pts)))*X[0].d===Math.sign(G.area(G.flat(Y[0].P.pts)))*Y[0].d),want=(rev?1-f:f)*LY;
      let best=null,bd=Math.max(.6,LY*.02);acc=0;for(const q of Y){for(const [w,at] of [[startI(q),acc],[endI(q),acc+lenE(q)]])if(Math.abs(at-want)<bd){bd=Math.abs(at-want)+1e-9;best={P:q.P,w}}acc+=lenE(q)}if(!best)continue;
      const n=nOf(best.P),out={P:best.P,i:best.w,d:1},inn={P:best.P,i:(best.w-1+n)%n,d:-1},cv=q=>Y.some(z=>same(z,q));if(cv(out)===cv(inn))continue;return cv(out)?inn:out}}
  return null}
const turn=(e,f)=>{const a=pts(e),b=pts(f),p=a[a.length-2],q=a[a.length-1],r=b[1],u=V(q.x-p.x,q.y-p.y),w=V(r.x-q.x,r.y-q.y);return Math.abs(Math.atan2(u.x*w.y-u.y*w.x,u.x*w.x+u.y*w.y))*180/Math.PI};
function step(e){const j=nextE(e);if(isFold(j))return{end:'fold'};/* まっすぐ続く辺が先（ベルトを縫い付けた後に、ベルトの方へ回り込まないように） */if(turn(e,j)<30&&!G.dartOf(j.P,A().st.seams,j.P.pts[j.i].id))return{e:j};const m=across(e);if(m&&!isFold(m))return{e:m};if(turn(e,j)<45)return{e:j};
  /* V ネックの先（パーツの中心の角）は続ける */if(!m&&Math.abs(e.P.pts[endI(e)].x-cx0(e.P))<.3&&!A().st.seams.some(s=>[s.a,s.b].some(x=>(sideE(x)||[]).some(q=>same(q,j))))&&Math.abs(e.P.pts[startI(e)].x-cx0(e.P))>.3&&Math.abs(e.P.pts[endI(j)].x-cx0(e.P))>.3&&(e.P.pts[startI(e)].x-cx0(e.P))*(e.P.pts[endI(j)].x-cx0(e.P))<0)return{e:j};
  return{end:'cut'}}
const back=e=>({...e,d:-e.d});
function findRun(P,i){const e0={P,i,d:G.area(G.flat(P.pts))<0?-1:1},L=[e0];let ring=false,z1=null,z0=null;
  for(let k=0,e=e0;k<300;k++){const s=step(e);if(!s.e){z1=s.end;break}if(same(s.e,e0)){ring=true;break}if(L.some(q=>same(q,s.e))){z1='cut';break}L.push(e=s.e)}
  if(!ring)for(let k=0,e=back(e0);k<300;k++){const s=step(e);if(!s.e){z0=s.end;break}if(L.some(q=>same(q,s.e))){z0='cut';break}e=s.e;L.unshift(back(e))}
  return{L,ring,z0,z1}}

/* ---------- 長さ ---------- */
/* タック・プリーツでたたむ分は引く。大きく縮めてあるゴム（ギャザー）は縮んだ長さで数える */
function tuckOn(e){let w=0;const F=poly(e.P,e.i),near=q=>{let b=9;for(let k=0;k<F.length-1;k++)b=Math.min(b,G.proj(F[k],F[k+1],q.x,q.y).d);return b<.4};
  for(const s of A().st.seams){if(!['tuck','pleat'].includes(s.kind)||s.a.p!==e.P.id||!s.a.line||!s.b.line)continue;const g=id=>{const l=(e.P.lines||[]).find(l=>l.id===id);return l&&(near(l.a)?l.a:near(l.b)?l.b:null)},a=g(s.a.line),b=g(s.b.line);if(a&&b)w+=dist(a,b)}return w}
const fin=e=>{const el=(e.P.elastic||{})[e.P.pts[e.i].id],l=lenE(e);return Math.max(.1,l-tuckOn(e))*(el>0&&el<=85?el/100:1)};
const total=L=>L.reduce((t,e)=>t+fin(e),0),raw=L=>L.reduce((t,e)=>t+lenE(e),0);

/* ---------- 一周の時の、開き（端）の場所 ---------- */
const FB=P=>P.slot==='front'||P.slot==='back'?P.slot:null;
function opens(R){const o=[],L=R.L,n=L.length;let s=0;
  for(let k=0;k<n;k++){const e=L[k],p=L[(k-1+n)%n];
    if(p.P!==e.P||(n>0&&endI(p)!==startI(e)&&!G.dartOf(e.P,A().st.seams,e.P.pts[endI(p)].id)&&!G.dartOf(e.P,A().st.seams,e.P.pts[startI(e)].id))||n===1){const a=FB(p.P),b=FB(e.P);let l;
      if(p.P===e.P)l=/^arm/.test(e.P.slot)?'袖下':'縫い目';else if(a&&a===b)l=a==='front'?'前中心':'後ろ中心';
      else if(a&&b&&!(e.P.leg&&R.up===false)){const f=a==='front'?p:e,q=f.P.pts[a==='front'?endI(p):startI(e)],c=f.P.leg?(f.P.leg==='L'?-1e9:1e9):cx0(f.P);l=q.x>c?'左脇':'右脇'}else l=`${p.P.name}と${e.P.name}の間`;
      o.push({k,s,l})}
    /* 1枚で続いている前・後ろは、パーツの中心でも開けられる */
    if(FB(e.P)&&!e.P.leg){const c=cx0(e.P),F=pts(e);let acc=0;for(let i=0;i<F.length-1;i++){const a=F[i],b=F[i+1],l=dist(a,b);if((a.x<c-1e-6)!==(b.x<c-1e-6)){const t=(c-a.x)/((b.x-a.x)||1),d=acc+l*t,W=lenE(e),nm=e.P.slot==='front'?'前中心':'後ろ中心';
        if(d<.3||d>W-.3){const kk=d<.3?k:(k+1)%n;if(!o.some(x=>x.k===kk&&!x.cut))o.push({k:kk,s:d<.3?s:s+fin(e),l:nm})}else o.push({k,s:s+fin(e)*d/W,l:nm,cut:d});break}acc+=l}}
    s+=fin(e)}
  const S={};for(const x of o){S[x.l]=(S[x.l]||0)+1;if(S[x.l]>1)x.l+=S[x.l]}return o}
const pickOpen=(O,k)=>{const f=(l,c)=>O.findIndex(x=>x.l===l&&(c||!x.cut));for(const i of isCollar(k)?[f('前中心',1),f('後ろ中心',1)]:[f('袖下'),f('前中心'),f('後ろ中心'),f('左脇')])if(i>=0)return i;return 0};
/* 辺の途中（始まりから d cm）に点を足す。辺ごとの設定は両方に引き継ぐ */
function splitE(e,d){const P=e.P,W=lenE(e),D=e.d>0?d:W-d,F=[...G.segPts(P.pts,e.i),{...P.pts[(e.i+1)%nOf(P)],t:1}];let acc=0,t=.5;for(let k=0;k<F.length-1;k++){const l=dist(F[k],F[k+1]);if(acc+l>=D){t=F[k].t+((F[k+1].t||1)-F[k].t)*(D-acc)/(l||1);if(F.length===2)t=D/W;break}acc+=l}
  const a=P.pts[e.i],q=G.splitAt(P,e.i,t);for(const f of ['saE','finE','elastic','stopE','ez'])if(P[f]&&P[f][a.id]!=null)P[f][q.id]=typeof P[f][a.id]==='object'?{...P[f][a.id]}:P[f][a.id]}

/* ---------- 範囲：右クリックした辺（＋A で選んだ辺）から ---------- */
function target(){const a=A(),s=a.sel,c=a._ctxEdge;let L=[];if(s.type==='edge')L=[{p:s.p,i:s.i},...(s.more||[])];if(c&&!L.some(e=>e.p===c.p&&e.i===c.i))L=[{p:c.p,i:c.i}];
  return L.map(e=>{const P=pcOf(e.p);return P&&!G.isLine(P)&&P.pts[e.i]?{p:P.id,id:P.pts[e.i].id}:null}).filter(Boolean)}
/* プレビューで型紙が元に戻るので、毎回たどり直す */
function ranges(tg){const E=tg.map(t=>{const P=pcOf(t.p);return P&&{P,i:G.idx(P,t.id),d:1}}).filter(e=>e&&e.i>=0);if(!E.length)return null;const run=findRun(E[0].P,E[0].i);
  /* 選んだ辺は、たどった順に並べる。つながっていない辺は選んだ順 */
  const idx=e=>run.L.findIndex(q=>same(q,e)),inn=E.filter(e=>idx(e)>=0).sort((a,b)=>idx(a)-idx(b)).map(e=>run.L[idx(e)]),out=E.filter(e=>idx(e)<0).map(e=>({...e,d:G.area(G.flat(e.P.pts))<0?-1:1})),L=[...inn,...out];
  /* 一周の中で切れ目をまたいで選んでいたら、つながる順に回す */if(run.ring&&inn.length>1&&!out.length)for(let k=1;k<L.length;k++)if(idx(L[k])-idx(L[k-1])>1&&idx(L[0])===0&&idx(L[L.length-1])===run.L.length-1){L.unshift(...L.splice(k));break}
  const all=!out.length&&inn.length===run.L.length,sel=all?run:{L,ring:false,z0:same(L[0],run.L[0])?run.z0:'cut',z1:same(L[L.length-1],run.L[run.L.length-1])?run.z1:'cut'};
  for(const R of [run,sel]){let ny=0;for(const e of R.L){const F=pts(e);ny+=(F[F.length-1].x-F[0].x)}R.up=ny>=0;R.half=!R.ring&&(R.z0==='fold'||R.z1==='fold');R.n=new Set(R.L.map(e=>e.P)).size}
  return{run,sel,all}}

/* ---------- 置く場所：もとの辺のすぐ外側で、ほかのパーツに重ならない所 ---------- */
const absB=P=>{const b=G.bbox(G.flat(P.pts));return{x0:b.x0+P.ox,x1:b.x1+P.ox,y0:b.y0+P.oy,y1:b.y1+P.oy}},uni=L=>L.reduce((a,b)=>({x0:Math.min(a.x0,b.x0),x1:Math.max(a.x1,b.x1),y0:Math.min(a.y0,b.y0),y1:Math.max(a.y1,b.y1)}));
function place(made,src,up){const b=uni(made.map(absB)),s=uni(src.map(absB)),mv=(x,y)=>{for(const Q of made){Q.ox=r3(Q.ox+x);Q.oy=r3(Q.oy+y)}b.x0+=x;b.x1+=x;b.y0+=y;b.y1+=y},gap=4;
  mv((s.x0+s.x1-b.x0-b.x1)/2,up?s.y0-gap-b.y1:s.y1+gap-b.y0);const ot=A().st.pieces.filter(P=>!made.includes(P)&&!P.hidden&&!G.isLine(P)&&P.pts.length>2).map(absB);
  for(let k=0;k<200;k++){const h=ot.find(o=>o.x0<b.x1+2&&o.x1>b.x0-2&&o.y0<b.y1+2&&o.y1>b.y0-2);if(!h)break;mv(0,up?h.y0-gap-b.y1:h.y1+gap-b.y0)}}

/* ---------- 作る ---------- */
const base=(P,name,o)=>{const Q=PS.newPiece(name,[],{fabric:P.fabric,color:P.color,slot:P.slot,top:P.top,sa:P.sa??1,...o});Q.notches=[];if(P.lyr)Q.lyr=P.lyr;for(const f of ['flat3','fresh3'])if(P[f])Q[f]=P[f];else delete Q[f];return Q};
const seam=(a,b)=>({id:G.uid('s'),a,b,rev:true}),pack=L=>L.length===1?L[0]:{list:L};
const sideOf=e=>({...G.edgeSide(e.P,e.i),...(e.d<0?{flip:true}:{})});
/* 辺の 3D での高さ（m）。yref が無いパーツは上端が top の高さに来る */
const y0r=P=>P.yref??G.bbox(G.flat(P.pts)).y0,midY=L=>{let y=0,w=0;for(const e of L){const F=pts(e),l=lenE(e);y+=(F[0].y+F[F.length-1].y)/2*l;w+=l}return y/(w||1)};
const height=L=>L.reduce((t,e)=>t+((e.P.top??1.6)-(midY([e])-y0r(e.P))/100)*lenE(e),0)/raw(L);
/* 体のまわりに置く時の向き：真ん中に来る中心線（前か後ろ）を合わせる。at(s)＝たどった長さ → 作ったパーツの x */
function wear(Q,R,len,at,yAtt,ext){const P=R.L[0].P,sl=new Set(R.L.map(e=>e.P.slot));
  if(/^arm/.test(P.slot)){Q.slot=P.slot;if(P.mirArm)Q.mirArm=true;Q.top=P.top;Q.yref=r3(yAtt-(midY(R.L)-y0r(P)));Q.shift=r3((P.shift||0)+(ext||0)/2);return}
  Q.yref=r3(yAtt);Q.top=r3(height(R.L));
  if(P.leg&&R.L.every(e=>e.P.leg===P.leg)&&!R.up){Q.leg=P.leg;Q.slot=sl.has('front')?'front':P.slot;if(R.L.length>1&&sl.size>1){Q.legRing=1;let s=0,m=0,w=0;for(const e of R.L){const l=fin(e);if(e.P.slot==='front'){m+=(s+l/2)*l;w+=l}s+=l}if(w)Q.shift=r3(G.bbox(G.flat(Q.pts)).cx-at(m/w/s))}return}
  if(!(sl.has('front')&&sl.has('back'))&&!R.half){Q.slot=P.slot;return}
  const tot=total(R.L),O=opens({...R,L:R.L}).filter(o=>/^(前|後ろ)中心/.test(o.l)),c=O.map(o=>({b:o.l[0]==='後',x:at(o.s/tot)})).sort((a,b)=>Math.abs(a.x-len/2)-Math.abs(b.x-len/2))[0];Q.slot='around';
  if(R.half){/* 半身：わの側が真ん中 */Q.aroundBack=(R.z0==='fold'?R.L[0]:R.L[R.L.length-1]).P.slot==='back';Q.ax=r3(len/2);return}
  if(c&&Math.abs(c.x-len/2)<len*.3){Q.ax=r3(c.x);if(c.b)Q.aroundBack=true}}

/* ベルト・カフス：まっすぐな帯。x はたどった順（下に付く時は逆）、合印はパーツの境目に入れる */
/* カーブベルト：縫い付ける辺の長さはそのままで、反対の端を arc cm 短く（服の下に付く時は長く）した扇形。カーブの帯は折れないので1枚（表と裏で同じ形を2枚裁つ） */
const curved=v=>v.shape==='curve'||(v.shape==='auto'&&v.w>5);
/* 反対の端との差のおまかせ：ヒップとウエストの差（高さ約19cm）から、帯の幅ぶんの差の6割 */
const autoArc=(w,len)=>{const b=A().body||{},W=+b.W||66,H=+b.H||91;return+Math.max(.5,Math.min(len*.15,w*Math.max(8,H-W)/19*.6*len/W)).toFixed(1)};
function makeBand(kind,v,R,made,seams){const cv=kind==='belt'&&curved(v)&&v.arc>0;if(cv)v={...v,fold:'1'};const P=R.L[0].P,cu=kind==='cuff',k2=v.mul==='2'?2:1,H=v.fold==='2'?v.w*2:v.w,len=v.len,tot=total(R.L)*k2,ext=Math.max(0,v.ext);
  /* 半身の型紙：わの側が帯の真ん中に来る */const s0=k2===2&&R.z0==='fold'?tot/2:0,sc=len/tot,X=s=>r3(R.up?(s0+s)*sc:len-(s0+s)*sc);
  const gr=[];let s=0;for(const e of R.L){const g=gr[gr.length-1],l=fin(e);if(g&&g.P===e.P)g.L.push(e),g.s1=s+l;else gr.push({P:e.P,L:[e],s0:s,s1:s+l});s+=l}
  const xs=[0,len];for(const g of gr)for(const x of [X(g.s0),X(g.s1)]){xs.push(x);if(k2===2)xs.push(r3(len-x))}const U=[...new Set(xs)].sort((a,b)=>a-b).filter((x,i,a)=>!i||x-a[i-1]>.05);U[U.length-1]=r3(len);
  /* 帯の上の場所（x＝長さ方向・y＝幅方向）→ 型紙の点。カーブの時は扇形に曲げる */
  const yA=R.up?H:0,sg=R.up?-1:1,kv=cv?(R.up?1:-1)*v.arc/(H*len):0,at2=(x,y)=>{if(!kv)return V(r3(x),r3(y));const f=(x-len/2)*kv,r=1/kv-Math.abs(y-yA);return V(r3(len/2+r*Math.sin(f)),r3(yA+sg*(1/kv-r*Math.cos(f))))};
  const UX=new Map(),row=(xs,y,d)=>{if(!kv){const o=xs.map(x=>G.P(x,y));o.forEach((p,i)=>UX.set(p,xs[i]));return d<0?o.reverse():o}const Z=[];xs.forEach((x,i)=>{if(i){const p=xs[i-1],n=Math.max(1,Math.ceil((x-p)*Math.abs(kv)/.6));for(let j=1;j<n;j++)Z.push(p+(x-p)*j/n)}Z.push(x)});if(d<0)Z.reverse();
    const o=PS.roles.nodes(Z.map(x=>{const f=(x-len/2)*kv,q=at2(x,y);return{...q,t:V(d*Math.cos(f),d*sg*Math.sin(f))}}));o.forEach((p,i)=>UX.set(p,Z[i]));return o};
  const E1=r3(len+ext),XE=ext?[...U,E1]:U,tp0=row(XE,0,1),bt0=row(XE,r3(H),-1),ux=p=>UX.get(p),tp=tp0.filter(p=>ux(p)<=len+2e-3),bt=bt0.filter(p=>ux(p)<=len+2e-3),ex=ext?[tp0[tp0.length-1],bt0[0]]:[],at=(L,x)=>L.reduce((a,p)=>Math.abs(ux(p)-x)<Math.abs(ux(a)-x)?p:a);
  const Q=base(P,KINDS[kind],{fuse:true,role:cu?'cuff':'waist',layer:1});Q.pts=[...tp0,...bt0];A().st.pieces.push(Q);made.push(Q);
  const AT=R.up?bt:tp;for(const p of AT)if(U.includes(ux(p))&&ux(p)>.05&&(ux(p)<len-.05||ext))Q.notches.push({id:G.uid('n'),a:p.id,d:0});
  if(v.fold==='2')Q.lines.push({id:G.uid('l'),a:V(0,r3(v.w)),b:V(r3(len+ext),r3(v.w)),kind:'internal',fold:180,role:Q.role});
  if(v.holes>0){/* 端（出来上がり）から 1.5cm にボタンホール、数を増やすとサイズ調節用に 2.5cm おき。ボタンは持ち出し側 */const bd=Math.max(.8,Math.min(1.5,v.w-1)),n=Math.min(20,Math.round(v.holes)),y=R.up&&v.fold==='2'?v.w*1.5:v.w/2,o=Math.min(1.5,ext>0?Math.max(.5,ext/2):1.5);Q.buttons=[];
    for(let i=0;i<n;i++){const x=o+2.5*i;if(x+bd>len)break;const q=at2(x,y);Q.buttons.push(PS.buttons.make(true,q.x,q.y,{bd,th:.3,ez:.2,rot:r3((x-len/2)*kv*sg*180/Math.PI),fl:1}))}const qb=at2(ext>0?len+o:len-o,y);Q.buttons.push(PS.buttons.make(false,qb.x,qb.y,{d:bd,kind:'button'}))}
  if(v.sew)for(const g of gr){const a=at(AT,X(g.s0)),b=at(AT,X(g.s1)),m=seam(pack(g.L.map(sideOf)),{p:Q.id,from:b.id,to:a.id}),df=raw(g.L)-Math.abs(ux(a)-ux(b));if(Math.abs(df)>.25)m.ease=+df.toFixed(2);seams.push(m)}
  if(R.ring){const l={p:Q.id,from:bt[bt.length-1].id,to:tp[0].id};if(ext){const N={id:G.uid('l'),a:at2(len,0),b:at2(len,H),kind:'internal'};Q.lines.push(N);seams.push(seam(l,{p:Q.id,line:N.id}))}else seams.push(seam(l,{p:Q.id,from:tp[tp.length-1].id,to:bt[0].id}))}
  /* 二つ折り：折った後に重なる長い辺どうしをとじる */if(v.fold==='2'){const z=ex.length?ex:[tp[tp.length-1],bt[0]];seams.push(seam({p:Q.id,from:tp[0].id,to:z[0].id},{p:Q.id,from:z[1].id,to:bt[bt.length-1].id}))}
  if(kv)Q.bend={m:r3(len/2),y:r3(yA),k:+(R.up?-kv:kv).toFixed(7),z:0};wear(Q,R,len,f=>X(f*total(R.L)),R.up?H:0,ext);place(made,gr.map(g=>g.P),R.up)}

/* ---------- 衿ぐりを1枚につないだ形 ---------- */
/* たどった辺を、肩（ダーツ）を突き合わせてつなぐ。身頃がいつも下側（＋y）に来る向きに直す。
   lap＝肩先で前後を重ねる量（重ねるほど衿の外回りが短くなり、衿腰が少し立つ） */
function chain(R,lap){const o=[];let T=null,pe=null,turn=0,la=null;
  for(const e of R.L){const s=(G.area(G.flat(e.P.pts))<0?-1:1)*e.d,lo=q=>V(q.x,q.y*s),F=pts(e).map(lo),vec=g=>{const q=pts(g).map(lo),a=q[0],b=q[q.length-1];return V(b.x-a.x,b.y-a.y)},ang=q=>Math.atan2(q.y,q.x);let a=0;
    if(pe){const p=o[o.length-1];if(pe.e.P===e.P&&endI(pe.e)===startI(e)&&pe.s===s)a=T.a;
      else{const m=across(pe.e),J=(m&&same(m,e))||(pe.e.P===e.P&&(endI(pe.e)+2*e.d+nOf(e.P))%nOf(e.P)===startI(e)&&pe.s===s);if(J){const u=pe.vec(nextE(pe.e)),v=vec(nextE(back(e))),l=Math.hypot(v.x,v.y)||1;a=T.a+ang(u)-ang(v)+(pe.e.P!==e.P?Math.min(.25,lap/l):0)}
        else{const q=o[o.length-2];a=ang(V(p.x-q.x,p.y-q.y))-ang(V(F[1].x-F[0].x,F[1].y-F[0].y))}}
      const c=Math.cos(a),n=Math.sin(a);T={a,x:p.x-(F[0].x*c-F[0].y*n),y:p.y-(F[0].x*n+F[0].y*c)}}else T={a:0,x:0,y:0};
    const c=Math.cos(T.a),n=Math.sin(T.a);F.forEach((q,i)=>{const z=V(T.x+q.x*c-q.y*n,T.y+q.x*n+q.y*c),p=o[o.length-1];if(p){if(dist(p,z)<1e-4)return;const an=ang(V(z.x-p.x,z.y-p.y));if(la!=null){let d=an-la;d-=2*Math.PI*Math.round(d/2/Math.PI);turn-=d}la=an}o.push(z)});pe={e,s,vec}}
  return{F:o,turn}}
/* フラットカラー用：衿は身頃と反対側（−y）に描くので上下を返し、真ん中が水平になるように置く。半身はわで折り返して全体にする */
function neckPath(F,half){F=F.map(q=>V(q.x,-q.y));const rot=(F,a,o)=>F.map(q=>{const x=q.x-o.x,y=q.y-o.y;return V(x*Math.cos(a)+y*Math.sin(a),-x*Math.sin(a)+y*Math.cos(a))}),mir=F=>F.map(q=>V(-q.x,q.y)).reverse();
  if(half==='b'){const a=Math.atan2(F[1].y-F[0].y,F[1].x-F[0].x);F=rot(F,a,F[0]);return[...mir(F).slice(0,-1),...F]}if(half==='a'){const n=F.length,a=Math.atan2(F[n-1].y-F[n-2].y,F[n-1].x-F[n-2].x);F=rot(F,a,F[n-1]);return[...F,...mir(F).slice(1)]}
  const S=G.sample(F,60);return rot(F,Math.atan2(S[31].y-S[29].y,S[31].x-S[29].x),S[30])}
/* 前端に持ち出し（前立て）が付いている身頃：端から前中心までの長さ。上衿は前中心までにする */
function overlap(R,end){const L=R.L,e=end?back(L[L.length-1]):L[0],P=e.P;if(R.ring||(end?R.z1:R.z0)==='fold'||P.slot!=='front')return 0;const l=(P.lines||[]).find(l=>l.mk==='cf'&&Math.abs(l.a.x-l.b.x)<.01);if(!l)return 0;const F=pts(e),c=l.a.x;let a=0;if(Math.abs(F[0].x-c)<.3)return 0;for(let i=0;i<F.length-1;i++){const p=F[i],q=F[i+1],d=dist(p,q);if((p.x-c)*(q.x-c)<=0&&p.x!==q.x){a+=d*(c-p.x)/(q.x-p.x);return a<6?r3(a):0}a+=d}return 0}
/* 後ろの天巾（半分）と後ろ下がり */
function backNeck(R){const L=R.L.filter(e=>e.P.slot==='back');if(!L.length)return null;const c=cx0(L[0].P);let b=null,s=null;for(const e of L)for(const q of pts(e)){const d=Math.abs(q.x-c);if(!b||d<b.d)b={d,y:q.y};if(!s||d>s.d)s={d,y:q.y}}return b.d<.5&&s.d>2?{w:s.d,h:b.y-s.y}:null}
/* 衿の真ん中が後ろに来るか（前開き）。後ろ開きの時は、全体を同じ丸みにする */
const midBack=R=>{if(R.half)return(R.z0==='fold'?R.L[0]:R.L[R.L.length-1]).P.slot==='back';const t=total(R.L);let s=0;for(const e of R.L){s+=fin(e);if(s>=t/2-.01)return e.P.slot==='back'}return false};
let LAST=null;
function makeCollar(kind,v,R,made,seams){const P=R.L[0].P,k2=v.mul==='2',st=A().st,n0=st.seams.length,half=k2?(R.z0==='fold'?'b':'a'):'',C=chain(R,0),turn=Math.max(0,Math.min(6.2,C.turn*(k2?2:1)));
  /* 肩先の重ねは 1.5cm。1周して前どうしがぶつかる時は、もう少し重ねる */let path=null;if(kind==='flat'){let c,lap=1.5;for(;;lap+=.5){c=chain(R,lap);if(c.turn*(k2?2:1)<5.9||lap>=4)break}path=neckPath(c.F,half)}
  let i0=overlap(R,0),i1=overlap(R,1);if(half==='b')i0=i1;if(half==='a')i1=i0;
  const tt=total(R.L),mk=[];{let s=0;R.L.forEach((e,i)=>{if(i&&R.L[i-1].P!==e.P)mk.push(s/tt);s+=fin(e)})}const marks=k2?mk.flatMap(f=>half==='b'?[.5+f/2,.5-f/2]:[f/2,1-f/2]):mk;
  const res=PS.roles.makeCollar({marks,type:kind,w:v.w,hb:v.hb,lift:v.lift,look:v.look,tip:v.tip,tipL:v.tipL,ext:v.ext,in0:i0,in1:i1,L:v.len,turn,path,even:!midBack(R),half,rev:false},v.sew?R.L.map(sideOf):[],P);if(!res)return;LAST=res.info;seams.push(...st.seams.splice(n0));
  /* フラットカラーは、付け線から身頃の上へ折り返して寝かせる */if(kind==='flat'&&v.sew&&seams.length)Object.assign(seams[seams.length-1],{fang:360,fstr:80});
  const df=raw(R.L)-v.len/(k2?2:1);if(v.sew&&Math.abs(df)>.25)seams[seams.length-1].ease=+df.toFixed(2);
  for(const Q of res.made){made.push(Q);if(P.lyr)Q.lyr=P.lyr;for(const f of ['flat3','fresh3'])if(P[f])Q[f]=P[f];
    if(kind!=='flat'){const g=res.geo.get(Q);{const b={...g.N.bend};if(Q.role==='collar')Object.assign(b,{L:r3(g.len),f:r3(g.f),d:g.d||0});if(b.f||Math.abs(g.N.th)>.01)Q.bend=b}wear(Q,R,g.len,f=>(k2?(R.z0==='fold'?.5+f/2:f/2):f)*g.len,0);if(Q.role==='collar'&&kind==='shirt')Q.top=r3(Q.top+v.hb/100)}else{Q.ax=0;Q.aroundBack=midBack(R);Q.yref=0;Q.top=r3(height(R.L));if(turn>1)Q.bend={m:0,y:0,k:+(turn/v.len).toFixed(7),z:0,L:r3(v.len),f:.3,d:0}}}
  place(made,[...new Set(R.L.map(e=>e.P))],R.up)}

/* 見返し：もとの辺の形のまま、内側へ幅だけ入った形。ダーツはたたんで1枚につなぐ */
function makeFacing(v,R,made,seams){let L=R.L.slice();if(R.ring){const k=L.findIndex((e,i)=>L[(i-1+L.length)%L.length].P!==e.P);if(k>0)L=[...L.slice(k),...L.slice(0,k)]}
  const gr=[];for(const e of L){const g=gr[gr.length-1],p=g&&g.L[g.L.length-1];if(g&&g.P===e.P&&(endI(p)===startI(e)||(endI(p)+2*e.d+nOf(e.P))%nOf(e.P)===startI(e)))g.L.push(e);else gr.push({P:e.P,L:[e]})}
  const res=gr.map((g,gi)=>{const P=g.P,E=g.L[0].d>0?g.L:g.L.map(back).reverse(),F0=G.flat(P.pts),ar=Math.sign(G.area(F0))||1,w=v.w;
    const Ts=[q=>q],rt=[0];for(let k=1;k<E.length;k++){const a=endI(E[k-1]),b=startI(E[k]);if(a===b){Ts.push(Ts[k-1]);rt.push(rt[k-1]);continue}const ap=P.pts[(a+1)%nOf(P)],p=P.pts[a],q=P.pts[b],an=Math.atan2(p.y-ap.y,p.x-ap.x)-Math.atan2(q.y-ap.y,q.x-ap.x),c=Math.cos(an),s=Math.sin(an),T0=Ts[k-1];Ts.push(z=>T0(V(ap.x+(z.x-ap.x)*c-(z.y-ap.y)*s,ap.y+(z.x-ap.x)*s+(z.y-ap.y)*c)));rt.push(rt[k-1]+an)}
    /* 真ん中の辺をもとの向きのままにする（ダーツをたたんでも左右どちらかに傾かない） */{const m=E.length>>1,a=rt[m],o=Ts[m](V(0,0)),c=Math.cos(a),s=Math.sin(a);if(a)for(let k=0;k<E.length;k++){const T0=Ts[k];Ts[k]=z=>{const q=T0(z),x=q.x-o.x,y=q.y-o.y;return V(x*c+y*s,-x*s+y*c)};rt[k]-=a}}
    const hd=(h,a)=>h&&V(r3(h.x*Math.cos(a)-h.y*Math.sin(a)),r3(h.x*Math.sin(a)+h.y*Math.cos(a))),out=[];
    E.forEach((e,k)=>{const a=P.pts[startI(e)],b=P.pts[endI(e)],A1=Ts[k](a),B1=Ts[k](b);if(!k)out.push(G.P(r3(A1.x),r3(A1.y)));const la=out[out.length-1];if(a.ho)la.ho=hd(a.ho,rt[k]);const q=G.P(r3(B1.x),r3(B1.y));if(b.hi)q.hi=hd(b.hi,rt[k]);if(b.smooth)q.smooth=true;out.push(q)});
    const O=[],I=[];E.forEach((e,k)=>{const f=poly(P,e.i);for(const p of f)O.push(Ts[k](p));const S=G.sample(f,Math.max(3,Math.ceil(lenE(e)/.4)));for(let i=0;i<S.length;i++){const p=S[Math.max(0,i-1)],q=S[Math.min(S.length-1,i+1)],l=dist(p,q)||1,z=V(S[i].x-ar*(q.y-p.y)/l*w,S[i].y+ar*(q.x-p.x)/l*w);if(G.inside(F0,z.x,z.y))I.push(Ts[k](z))}});
    const dO=q=>{let b=1e9;for(let i=0;i<O.length-1;i++)b=Math.min(b,G.proj(O[i],O[i+1],q.x,q.y).d);return b};
    /* 端：となりの辺（肩・脇・中心）の上で、もとの辺から幅だけ離れた所 */const cut=(e,TT)=>{const S=G.sample(pts(e),120);for(const q of S){const z=TT(q);if(dO(z)>=w-.01)return z}return TT(S[S.length-1])};
    const c1=cut(nextE(E[E.length-1]),Ts[E.length-1]),c0=cut(nextE(back(E[0])),Ts[0]);
    let M=I.filter(q=>dO(q)>=w-.03);/* となりの辺の外へ出た分は使わない */M=M.filter(q=>dist(q,c0)>.5&&dist(q,c1)>.5);const Z=[c1,...M.reverse(),c0].filter((p,i,a)=>!i||dist(p,a[i-1])>.02),n=Z.length;
    /* 内側の線：角で分けて、まっすぐな所は点を足さず、カーブは 4cm おきのなめらかな点にする */
    const an=i=>{const a=Z[Math.max(0,i-2)],b=Z[i],c=Z[Math.min(n-1,i+2)],x=(b.x-a.x)*(c.y-b.y)-(b.y-a.y)*(c.x-b.x),y=(b.x-a.x)*(c.x-b.x)+(b.y-a.y)*(c.y-b.y);return Math.abs(Math.atan2(x,y))*57.3},K=[0];for(let i=2;i<n-2;i++)if(an(i)>40&&an(i)>=an(i-1)&&an(i)>an(i+1))K.push(i);K.push(n-1);
    const inn=[G.P(r3(c1.x),r3(c1.y))];for(let k=0;k<K.length-1;k++){const S=Z.slice(K[k],K[k+1]+1),dv=Math.max(...S.map(q=>G.proj(S[0],S[S.length-1],q.x,q.y).d)),m=dv<.05?1:Math.max(2,Math.round(G.polyLen(S)/4)),W=G.sample(S,m+1);
      for(let i=0;i<=m;i++){const q=i?G.P(r3(W[i].x),r3(W[i].y)):inn[inn.length-1];if(m>1){const a=W[i-1]||W[i],b=W[i+1]||W[i];let tx=b.x-a.x,ty=b.y-a.y;/* 端は、となりの点の向きから外向きに合わせる */if(!i||i===m){const o=i?W[m-2]:W[2],x=i?W[m-1]:W[1],e=W[i],sg=i?1:-1;tx=sg*(e.x-x.x)*2-(x.x-o.x)*sg;ty=sg*(e.y-x.y)*2-(x.y-o.y)*sg}const l=Math.hypot(tx,ty)||1;if(i)q.hi=V(r3(-tx/l*dist(W[i],W[i-1])/3),r3(-ty/l*dist(W[i],W[i-1])/3));if(i<m)q.ho=V(r3(tx/l*dist(W[i],W[i+1])/3),r3(ty/l*dist(W[i],W[i+1])/3));if(i&&i<m)q.smooth=true}if(i)inn.push(q)}}
    const Q=base(P,`${P.name} 見返し`,{role:'facing',layer:-1});Q.pts=[...out,...inn];for(const f of ['leg','mirArm'])if(P[f])Q[f]=P[f];Q.yref=r3(y0r(P));const bp=G.bbox(F0),bq=G.bbox(G.flat(Q.pts));
    if(FB(P)&&!P.leg){Q.ax=r3(cx0(P));Q.shift=P.shift||0}else Q.shift=r3((P.shift||0)+bq.cx-bp.cx);
    if(P.saE)E.forEach((e,k)=>{const s=P.saE[P.pts[e.i].id];if(s!=null)(Q.saE||(Q.saE={}))[out[k].id]=s});
    const e1=out[out.length-1],i1=inn[0],i0=inn[inn.length-1],fold=(e,id)=>{if(isFold(e)){(Q.foldE||(Q.foldE={}))[id]=true;(Q.saE||(Q.saE={}))[id]=0}};fold(nextE(E[E.length-1]),e1.id);fold(nextE(back(E[0])),i0.id);
    A().st.pieces.push(Q);place([Q],[P],R.up);made.push(Q);if(v.sew)seams.push({id:G.uid('s'),a:pack(E.map(sideOf)),b:{p:Q.id,from:out[0].id,to:e1.id},rev:false,/* 3D では内側へ折り返す */fang:0,fstr:80});
    const a={p:Q.id,from:e1.id,to:i1.id},b={p:Q.id,from:i0.id,to:out[0].id};return g.L[0].d>0?{z:a,a:b}:{z:b,a}});
  /* 見返しどうしも、肩や脇でつなぐ */for(let k=0;k<res.length-(R.ring?0:1);k++)if(!(res.length===2&&k===1&&!R.ring))seams.push(seam(res[k].z,res[(k+1)%res.length].a))}

/* 縫い付ける辺を、ほかの縫い目がもう使っているか */
const used=L=>A().st.seams.filter(s=>!s.kind&&[s.a,s.b].some(x=>G.parts(x).some(q=>{const E=edgesOf(q);return E&&E.I.some(i=>L.some(e=>e.P===E.P&&e.i===i))})));
function generate(kind,v,tg){const st=A().st,rg=ranges(tg);if(!rg)return null;let R=v.range==='run'?rg.run:rg.sel;
  if(R.ring&&kind!=='facing'){const O=opens(R),o=O[+v.open]||O[pickOpen(O,kind)];if(o){const n=R.L.length;if(o.cut){const e=R.L[o.k],id=e.P.pts[startI(e)].id,ke=R.L.map(q=>({P:q.P,id:q.P.pts[q.i].id,d:q.d}));const had=new Set(e.P.pts.map(p=>p.id));splitE(e,o.cut);const q=e.P.pts.find(p=>!had.has(p.id)),a={P:e.P,id:e.d>0?q.id:e.P.pts[(G.idx(e.P,q.id)-1+nOf(e.P))%nOf(e.P)].id,d:e.d},b={P:e.P,id:e.d>0?id:q.id,d:e.d};
        const L=[...ke.slice(o.k+1),...ke.slice(0,o.k)];R={...R,L:[a,...L,b].map(q=>({P:q.P,i:G.idx(q.P,q.id),d:q.d}))}}
      else R={...R,L:[...R.L.slice(o.k),...R.L.slice(0,o.k)]}}}
  const made=[],seams=[];if(v.sew){const u=new Set(used(R.L));if(u.size)st.seams=st.seams.filter(s=>!u.has(s))}
  if(kind==='facing')makeFacing(v,R,made,seams);else if(isBand(kind))makeBand(kind,v,R,made,seams);else makeCollar(kind,v,R,made,seams);
  st.seams.push(...seams);return made.length?made:null}

/* ---------- ダイアログ ---------- */
const DEF={belt:{w:3.5,shape:'auto',ext:3,holes:1,fold:'1'},cuff:{w:6,ext:2,holes:1,fold:'1'},stand:{hb:3.5,ext:0},shirt:{w:4.5,hb:3,ext:1.5,look:'std',tip:'point',tipL:6.5},convert:{w:4,hb:3,look:'std',tip:'point',tipL:6.5},flat:{w:7},facing:{w:4}};
/* 種類の見当：袖口・パンツの裾はカフス、ボトムスの上の辺と服の下の辺はベルト、身頃の上の辺は衿 */
function guess(R){const P=R.L[0].P;if(/^arm/.test(P.slot)||(P.leg&&!R.up))return'cuff';if(!R.up||P.leg||(P.top??1.6)<1.25)return'belt';return'shirt'}
function open(kind,range){const a=A(),tg=target(),rg=tg.length&&ranges(tg);if(!rg){T('先に、もとになる辺（ウエスト・衿ぐり・袖口など）を右クリックするか、A で選んでください');return}
  if(!kind)kind=guess(rg.sel);  const sv=store().get('edgeGen',{})[kind]||{},M={...DEF[kind],...(/* 衿の幅の意味が変わる前（v0.15.9 まで）に覚えた値は使わない */'tipL' in DEF[kind]&&!('tipL' in sv)?{}:sv)},L=x=>a.fmtL(x,1),f=(k,l)=>[k,l,+M[k]],multi=tg.length>1&&!rg.all,O=rg.run.ring&&kind!=='facing'?opens(rg.run):[];if(isCollar(kind))for(const o of O)o.l=o.l.replace('脇','肩');
  const RL={run:`${rg.run.ring?'ぐるっと一周':'つながった辺を全部'}（${rg.run.n>1?rg.run.n+'枚・':''}${L(total(rg.run.L))}）`,...(rg.all?{}:{sel:`${tg.length>1?'選んだ辺':'この辺'}だけ（${L(total(rg.sel.L))}）`})},cur=()=>E.range.value==='run'?rg.run:rg.sel,r0=rg.all?'run':range||(multi?'sel':'run'),R0=r0==='run'?rg.run:rg.sel;
  const F=[['kind','作るもの',kind,KINDS],['range','もとにする長さ',r0,RL]];if(kind!=='facing')F.push(['mul','型紙の半身・全身',R0.half?'2':'1',{1:'全身（そのままの長さ）',2:'半身（わ・片側だけなので2倍にする）'}],['len',isCollar(kind)?'付ける長さ (cm)':'でき上がりの長さ (cm)',+(total(R0.L)*(R0.half?2:1)).toFixed(1)]);
  const len0=total(R0.L)*(R0.half?2:1),lift0=(l,h)=>PS.roles.autoLift(l,h,(a.body||{}).neck),lap0=isCollar(kind)&&overlap(R0,R0.z0==='fold'?1:0)>0;
  if(isBand(kind))F.push(f('w',KINDS[kind]+'の幅 (cm)'),...(kind==='belt'?[['shape','ベルトの形',M.shape,{auto:'おまかせ（幅5cmを超えたらカーブ）',straight:'まっすぐ',curve:'カーブ（腰に沿う）'}],['arc',R0.up?'上の端を短くする量 (cm)':'下の端を長くする量 (cm)',autoArc(+M.w,len0)]]:[]),['fold','作り方',String(M.fold),{1:'1枚（でき上がりの幅）',2:'二つ折り（幅の2倍で裁つ）'}],f('ext','持ち出し（重なり） (cm)'),f('holes','ボタンホールの数'));
  else if(kind==='facing')F.push(f('w','見返しの幅 (cm)'));
  else{if(kind!=='stand')F.push(f('w',kind==='flat'?'衿の幅 (cm)':kind==='shirt'?'上衿の幅（後ろ中心） (cm)':'折り返した衿の幅（後ろ中心） (cm)'));if(kind!=='flat')F.push(f('hb',kind==='shirt'?'台衿の高さ (cm)':kind==='stand'?'スタンドの高さ (cm)':'衿腰（立ち上がり）の高さ (cm)'));if(kind==='stand'||kind==='shirt')F.push(['lift','前端の上げ寸法（首への傾斜） (cm)',lift0(len0,+M.hb)],['ext','前中心から先の持ち出し (cm)',/* 身頃に前立てが付いていれば足さない */lap0?0:+M.ext]);if(M.look)F.push(['look','衿の表情',M.look,PS.roles.LOOK]);if(M.tip)F.push(['tip','衿先',M.tip,{point:'とがった衿先',round:'まっすぐ'}],f('tipL','衿先の長さ (cm)'))}
  if(O.length>1)F.push(['open','開きの場所',String(pickOpen(O,kind)),Object.fromEntries(O.map((o,i)=>[i,o.l]))]);
  /* プレビュー中は型紙が変わっているので、長さと縫い目は開いた時の物を覚えておく */for(const R of [rg.run,rg.sel]){R.tot=total(R.L);R.raw=raw(R.L);R.was=used(R.L).length>0;R.bn=backNeck(R)}const was=R=>R.was;F.push(['sew','もとの辺と縫い合わせる',was(R0)?'':'1',{1:'縫い合わせる','':'縫い合わせない（パーツだけ作る）'}]);
  const check=v=>{const R=v.range==='run'?rg.run:rg.sel;if(kind!=='facing'&&!(v.len>=3))return'長さは 3 cm 以上にしてください';if('w' in v&&!(v.w>=.5))return'幅は 0.5 cm 以上にしてください';if('hb' in v&&!(v.hb>=.5))return'高さは 0.5 cm 以上にしてください';if(v.ext<0||v.holes<0||v.lift<0||v.arc<0)return'0 以上で入力してください';if(v.lift>v.len*.12)return`前端の上げ寸法は ${L(v.len*.12)} までにしてください`;if(kind==='belt'&&curved(v)&&v.arc>v.len*.25)return`端の長さの差は ${L(v.len*.25)} までにしてください`;if((kind==='convert'||kind==='shirt')&&v.w<v.hb)return'衿の幅は、立ち上がりの高さより広くしてください（付け線が隠れません）';return''};
  let E;a.dialog(`${KINDS[kind].replace(/（.*/,'')}を作る`,F,v=>{if(check(v)){if(!a.__pvLock)T(check(v));return}const pv=a.__pvLock;
    /* 欄は 0.1cm きざみなので、変えていなければ正確な長さを使う */if(kind!=='facing'){const now=ranges(tg);if(!now)return;const t=total((v.range==='run'?now.run:now.sel).L)*+v.mul;if(Math.abs(t-v.len)<.06)v.len=t}
    if(!pv){const S=store().get('edgeGen',{}),k={};for(const x of Object.keys(DEF[kind]))k[x]=x==='ext'&&lap0?M.ext:v[x];store().set('edgeGen',{...S,[kind]:k})}
    let made=null;a.apply(()=>{LAST=null;made=generate(kind,{...v,sew:!!v.sew},tg);calc();if(made)a.select({type:'piece',p:made[0].id,multi:made.slice(1).map(q=>q.id)});return!!made});
    if(!pv)T(made?`${made.map(q=>q.name).join('・')}を作りました${v.sew?'（もとの辺と縫い合わせ済み）':''}`:'この辺からは作れませんでした')},{any:true});
  const d=[...document.querySelectorAll('.dlg')].pop(),fm=d.querySelector('form');E=fm.elements;const row=k=>E[k].closest('.row'),val=k=>E[k].dataset.u?a.parseL(E[k].value):a.numOf(E[k]);
  const info=document.createElement('p');info.className='note btninf';info.setAttribute('role','status');(fm.querySelector('.pvrow')||fm.querySelector('.btns')).before(info);let sewT=0,liftT=0,arcT=0;
  /* 計算した衿の寸法（台衿との傾斜の差）と、後ろの天巾・下がりの見当 */const inf2=document.createElement('p');inf2.className='note btninf';inf2.hidden=true;info.after(inf2);
  const calc=()=>{const o=[];if(LAST&&LAST.drop!=null)o.push(kind==='shirt'?`上衿の付け線のくり ${L(LAST.drop)}・台衿との傾斜の差 ${L(LAST.star)}（大きいほど外回りが長く、甘い衿）`:`付け線のくり ${L(LAST.drop)}（大きいほど外回りが長く、寝る）`);const b=isCollar(kind)&&cur().bn;if(b){const t=b.w/3;o.push(`後ろ：天巾 ${L(b.w*2)}・下がり ${L(b.h)}`+(b.h>b.w*.45?`。天巾に対して下がりが深めです。衿が後ろ中心を引っ張り上げやすいので、${L(t)} くらいが目安です`:b.h<b.w*.2?`。天巾に対して下がりが浅めです。${L(t)} くらいが目安です`:''))}inf2.textContent=o.join('／');inf2.hidden=!o.length};
  const sync=e=>{const t=e&&e.target;/* 種類を変えたら、その種類の欄で開き直す */if(t&&t===E.kind){e.stopImmediatePropagation();if(!d.isConnected||t.value===kind)return;const k=t.value,rr=E.range.value;d.querySelector('[data-x]').click();open(k,rr);return}const R=cur();if(t===E.sew)sewT=1;if(t===E.range){if(E.mul)E.mul.value=R.half?'2':'1';if(!sewT)E.sew.value=was(R)?'':'1'}
    if(E.mul){row('mul').hidden=R.ring;if(t===E.range||t===E.mul)a.setCm(E.len,+(R.tot*+E.mul.value).toFixed(1))}if(E.open)row('open').hidden=!R.ring;if(t===E.lift)liftT=1;if(t===E.arc)arcT=1;if(E.lift&&!liftT&&t&&[E.len,E.hb,E.range,E.mul].includes(t))a.setCm(E.lift,lift0(val('len')||0,val('hb')||1));if(E.tipL)row('tipL').hidden=E.tip.value!=='point';
    const v={};for(const k of ['len','w','hb','ext','holes','lift','arc'])if(E[k])v[k]=val(k)||0;if(E.shape){v.shape=E.shape.value;const c=curved(v);row('arc').hidden=!c;row('fold').hidden=c;if(!arcT&&t&&[E.len,E.w,E.range,E.mul].includes(t)){v.arc=autoArc(v.w,v.len);a.setCm(E.arc,v.arc)}}v.range=E.range.value;const er=check(v),m=R.tot*(E.mul?+E.mul.value:1),o=[];
    if(R.raw-R.tot>.1)o.push(`もとの辺 ${L(R.raw)} から、タック・ギャザーで縮む分を引いた長さです`);if(E.len&&Math.abs(v.len-m)>=.06)o.push(`もとの辺より ${L(Math.abs(v.len-m))} ${v.len<m?'短い（辺をいせ・ギャザーで寄せて縫います）':'長い'}`);
    if(isBand(kind))o.push(kind==='belt'&&curved(v)?`カーブベルト：縫い付ける端 ${L(v.len)}・反対の端 ${L(v.len+(R.up?-1:1)*v.arc)}（持ち出しは別）。折れないので、同じ形を表と裏の2枚裁ちます`:`裁つ大きさ ${L(v.len+v.ext)} × ${L(v.w*(E.fold.value==='2'?2:1))}（縫い代は別）`);if(was(R))o.push(E.sew.value?'今ある縫い目は外して、この辺に縫い直します':'この辺はもう縫ってあるので、パーツだけ作ります');
    info.classList.toggle('bad',!!er);info.textContent=er||o.join('・');info.hidden=!info.textContent};
  fm.addEventListener('input',sync,true);fm.addEventListener('change',sync,true);sync();calc()}

/* ---------- 使う辺をえらぶ：クリックで足す・もう一度で外す → Enter でダイアログ ---------- */
let PK=null;
const edgesSel=()=>{const s=A().sel;return s.type==='edge'?[{p:s.p,i:s.i},...(s.more||[])]:[]},setSel=L=>A().select(L.length?{type:'edge',p:L[0].p,i:L[0].i,more:L.slice(1)}:{type:null});
/* 1回のクリックで選ぶ分：同じパーツの角から角まで（途中の点やダーツで切れていても1本と数える） */
function group(P,i){const o=[{P,i,d:1}];for(const s0 of [{P,i,d:1},{P,i,d:-1}])for(let k=0,e=s0;k<200;k++){const s=step(e);if(!s.e||s.e.P!==P||o.some(q=>same(q,s.e)))break;/* 袖下などで自分と縫い合わさった所は越えない */const v=endI(e),w=startI(s.e);if(v!==w&&!G.dartOf(P,A().st.seams,P.pts[v].id)&&!G.dartOf(P,A().st.seams,P.pts[w].id))break;o.push(e=s.e)}return o.map(e=>({p:P.id,i:e.i}))}
const has=(L,m)=>L.some(q=>q.p===m.p&&q.i===m.i);
function bar(){let b=document.getElementById('egbar');if(!PK){if(b)b.remove();return}if(!b){b=document.createElement('div');b.id='egbar';b.className='egbar';b.setAttribute('role','status');b.innerHTML='<span></span><button type="button" class="btn" data-eg="run">つながった辺を全部</button><button type="button" class="btn primary" data-eg="ok">決定（Enter）</button><button type="button" class="btn" data-eg="x">やめる</button>';
    b.addEventListener('pointerdown',e=>e.stopPropagation());b.addEventListener('click',e=>{const k=e.target.dataset.eg;if(k==='ok')done();if(k==='x')stop(true);if(k==='run'){const L=edgesSel(),P=L.length&&pcOf(L[0].p);if(P){setSel(findRun(P,L[0].i).L.map(q=>({p:q.P.id,i:q.i})));bar()}}});document.getElementById('cv').appendChild(b)}
  const L=edgesSel(),t=L.reduce((s,m)=>{const P=pcOf(m.p);return P?s+fin({P,i:m.i,d:1}):s},0);b.querySelector('span').textContent=L.length?`${KINDS[PK.kind].replace(/（.*/,'')}にする辺：合計 ${A().fmtL(t,1)}（クリックで足す・もう一度で外す）`:`${KINDS[PK.kind].replace(/（.*/,'')}にする辺をクリック（何本でも）`;for(const k of ['ok','run'])b.querySelector(`[data-eg=${k}]`).disabled=!L.length}
function stop(clear){if(!PK)return;clearInterval(PK.t);PK=null;bar();if(clear)A().select({type:null})}
function done(){if(!edgesSel().length){T('辺をクリックで選んでください');return}const k=PK.kind;stop();A()._ctxEdge=null;open(k,'sel')}
function start(kind){stop();const a=A(),L=[];for(const t of target()){const P=pcOf(t.p);for(const m of group(P,G.idx(P,t.id)))if(!has(L,m))L.push(m)}a._ctxEdge=null;setSel(L);PK={kind,tool:a.tool,t:setInterval(()=>{/* ツールを持ち替えた・別の物を選んだら終わる */if(!PK)return;if(a.tool!==PK.tool||(a.sel.type&&a.sel.type!=='edge')||!document.getElementById('svg').getClientRects().length)stop();else bar()},300)};bar()}
/* A で辺を選んで Enter。開いたら true */
function enter(){if(PK||!edgesSel().length)return false;A()._ctxEdge=null;open(null,'sel');return true}
{const svg=document.getElementById('svg');let sp=false;
  addEventListener('keydown',e=>{if(e.code==='Space')sp=true;if(!PK||e.isComposing||document.querySelector('.dlg')||(e.target.matches&&e.target.matches('input,textarea,select')))return;if(e.key==='Enter'||e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();e.key==='Enter'?done():stop(true)}},true);
  addEventListener('keyup',e=>{if(e.code==='Space')sp=false},true);addEventListener('blur',()=>{sp=false});
  svg.addEventListener('pointerdown',e=>{if(!PK||e.button!==0||sp)return;e.stopImmediatePropagation();e.preventDefault();const E=PS.editor,q=E.toSvg(e),px=E.view.w/Math.max(1,svg.clientWidth);let b=null,bd=(e.pointerType==='touch'?22:12)*px;
    for(const P of A().st.pieces){if(P.hidden||G.isLine(P)||P.pts.length<3)continue;const n=G.nearestAnchorEdge(P,q.x-P.ox,q.y-P.oy);if(n&&n.d<bd){bd=n.d;b={P,i:n.e}}}
    if(!b)return;const g=group(b.P,b.i),L=edgesSel();setSel(g.every(m=>has(L,m))?L.filter(m=>!has(g,m)):[...L,...g.filter(m=>!has(L,m))]);bar()},true)}

const menuHTML=(it,grp)=>grp('この辺からパーツを作る',Object.entries(KINDS).map(([k,n])=>it('mk:'+k,n+'…')).join(''));
PS.edgegen={KINDS,chain,backNeck,menuHTML,open,start,enter,findRun,ranges,opens,generate};
})();
