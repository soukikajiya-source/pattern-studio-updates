/* 幾何ユーティリティ：多角形・辺・縫い代・ダーツ・タック・切り開き展開 */
(()=>{
const G={};
let seq=0;G.uid=p=>(p||'i')+(++seq).toString(36)+Math.random().toString(36).slice(2,6);
G.P=(x,y)=>({id:G.uid('p'),x,y});
G.area=pts=>{let a=0;for(let i=0;i<pts.length;i++){const p=pts[i],q=pts[(i+1)%pts.length];a+=p.x*q.y-q.x*p.y}return a/2};
G.perim=pts=>{let s=0;for(let i=0;i<pts.length;i++)s+=G.dist(pts[i],pts[(i+1)%pts.length]);return s};
G.dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
G.inside=(pts,x,y)=>{let c=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const a=pts[i],b=pts[j];if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)c=!c}return c};
G.proj=(a,b,x,y)=>{const dx=b.x-a.x,dy=b.y-a.y,L=dx*dx+dy*dy||1e-12;let t=((x-a.x)*dx+(y-a.y)*dy)/L;t=Math.max(0,Math.min(1,t));const qx=a.x+dx*t,qy=a.y+dy*t;return{x:qx,y:qy,t,d:Math.hypot(x-qx,y-qy)}};
G.nearestEdge=(pts,x,y)=>{let best=null;for(let i=0;i<pts.length;i++){const q=G.proj(pts[i],pts[(i+1)%pts.length],x,y);if(!best||q.d<best.d){best=q;best.i=i}}return best};
G.bbox=pts=>{let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const p of pts){x0=Math.min(x0,p.x);y0=Math.min(y0,p.y);x1=Math.max(x1,p.x);y1=Math.max(y1,p.y)}return{x0,y0,x1,y1,w:x1-x0,h:y1-y0,cx:(x0+x1)/2,cy:(y0+y1)/2}};
G.fp=pc=>G.flat(pc.pts);
G.idx=(pc,id)=>pc.pts.findIndex(p=>p.id===id);
/* 縫製の片側：辺の連なり（from→to を前向きにたどる）または内部線 */
/* flip：複数縫製でクリックした向き（終わり側から縫う） */
G.sidePts=(pc,s)=>{const o=G._sidePts(pc,s);return o&&s.flip?o.slice().reverse():o};
G._sidePts=(pc,s)=>{
  if(s.line){const l=(pc.lines||[]).find(q=>q.id===s.line);return l?[l.a,l.b]:null}
  const i0=G.idx(pc,s.from),i1=G.idx(pc,s.to);if(i0<0||i1<0||i0===i1)return null;
  const n=pc.pts.length,out=[];let guard=0;for(let i=i0;i!==i1;i=(i+1)%n){out.push(...G.segPts(pc.pts,i));if(++guard>n)return null}out.push(pc.pts[i1]);return out};
G.parts=s=>s.list||[s];
/* 点(x,y)に一番近いアンカー間の辺 {e,t,d,x,y} */
G.nearestAnchorEdge=(pc,x,y)=>{const n=pc.pts.length;let best=null;for(let e=0;e<(pc.open?n-1:n);e++){const sp=G.segPts(pc.pts,e),b=pc.pts[(e+1)%n],all=[...sp,{x:b.x,y:b.y,t:1}];
  for(let k=0;k<all.length-1;k++){const pr=G.proj(all[k],all[k+1],x,y);if(!best||pr.d<best.d)best={e,d:pr.d,t:all[k].t+((all[k+1].t??1)-all[k].t)*pr.t,x:pr.x,y:pr.y}}}return best};
G.edgeSide=(pc,e)=>({p:pc.id,from:pc.pts[e].id,to:pc.pts[(e+1)%pc.pts.length].id});
G.polyLen=pts=>{let s=0;for(let i=1;i<pts.length;i++)s+=G.dist(pts[i-1],pts[i]);return s};
G.sample=(pts,N)=>{const L=G.polyLen(pts),out=[];let k=0,acc=0;
  for(let j=0;j<N;j++){const target=L*j/(N-1);while(k<pts.length-2&&acc+G.dist(pts[k],pts[k+1])<target){acc+=G.dist(pts[k],pts[k+1]);k++}
    const a=pts[k],b=pts[k+1]||a,sl=G.dist(a,b)||1,t=Math.max(0,Math.min(1,(target-acc)/sl));out.push({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t})}return out};
/* 縫い代：外側へのマイター・オフセット */
G.offset=(pts,d)=>{const n=pts.length,s=Math.sign(G.area(pts))||1,out=[];
  for(let i=0;i<n;i++){const p=pts[(i-1+n)%n],c=pts[i],q=pts[(i+1)%n];
    const n1=G.nrm(p,c,s),n2=G.nrm(c,q,s);let mx=n1.x+n2.x,my=n1.y+n2.y;const dot=1+n1.x*n2.x+n1.y*n2.y;
    let ox=mx/(dot||1)*d,oy=my/(dot||1)*d;const ml=Math.hypot(ox,oy);if(ml>3*d){ox*=3*d/ml;oy*=3*d/ml}
    out.push({x:c.x+ox,y:c.y+oy})}return out};
G.nrm=(a,b,s)=>{const dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy)||1;return{x:s*dy/l,y:-s*dx/l}};
/* 内向きの法線（辺の中点から） */
G.inward=(pts,a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy)||1;let nx=-dy/l,ny=dx/l;const mx=(a.x+b.x)/2,my=(a.y+b.y)/2;if(!G.inside(pts,mx+nx*.3,my+ny*.3)){nx=-nx;ny=-ny}return{x:nx,y:ny}};
/* 辺 e の位置 t の点・接線・内向き法線（曲線対応） */
G.frameAt=(pc,e,t)=>{const n=pc.pts.length,a=pc.pts[e],b=pc.pts[(e+1)%n],c=G.curve(a,b);let M,T;
  if(c){M=G.bez(c,t);T=G.bezD(c,t)}else{M={x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};T={x:b.x-a.x,y:b.y-a.y}}
  const l=Math.hypot(T.x,T.y)||1;T={x:T.x/l,y:T.y/l};let N={x:-T.y,y:T.x};const F=G.flat(pc.pts);if(!G.inside(F,M.x+N.x*.3,M.y+N.y*.3))N={x:-N.x,y:-N.y};return{M,T,N,curved:!!c}};
/* ダーツ：辺 e 上の位置 t に V 字の切り込みを入れ、両脚を縫う */
G.dart=(pc,e,t,w,depth,dir)=>{const n=pc.pts.length;t=Math.max(.05,Math.min(.95,t));const f=G.frameAt(pc,e,t);if(dir)f.N=dir;
  let M;if(f.curved){M=G.splitAt(pc,e,t)}else{const a=pc.pts[e],b=pc.pts[(e+1)%n];if(G.dist(a,b)<w+.5)return null;M=G.P(f.M.x,f.M.y);pc.pts.splice(e+1,0,M)}
  const l1=G.P(f.M.x-f.T.x*w/2,f.M.y-f.T.y*w/2),ap=G.P(f.M.x+f.N.x*depth,f.M.y+f.N.y*depth),l2=G.P(f.M.x+f.T.x*w/2,f.M.y+f.T.y*w/2);
  if(M.hi)l1.hi=M.hi;if(M.ho)l2.ho=M.ho;pc.pts.splice(e+1,1,l1,ap,l2);
  return{id:G.uid('s'),a:{p:pc.id,from:l1.id,to:ap.id},b:{p:pc.id,from:ap.id,to:l2.id},rev:null,kind:'dart'}};
/* タック：辺から内側へ2本の内部線を引き、それどうしを縫う（たたみ分は布が残る） */
G.tuck=(pc,e,t,w,depth,dir)=>{t=Math.max(.05,Math.min(.95,t));const f=G.frameAt(pc,e,t);if(dir)f.N=dir;
  const mk=s=>({id:G.uid('l'),kind:'tuck',a:{x:f.M.x+f.T.x*s+f.N.x*.15,y:f.M.y+f.T.y*s+f.N.y*.15},b:{x:f.M.x+f.T.x*s+f.N.x*depth,y:f.M.y+f.T.y*s+f.N.y*depth}});
  const L1=mk(-w/2),L2=mk(w/2);(pc.lines=pc.lines||[]).push(L1,L2);
  return{id:G.uid('s'),a:{p:pc.id,line:L1.id},b:{p:pc.id,line:L2.id},rev:false,kind:'tuck'}};
/* 展開線（どこを展開したか）：pc.exps＝[{a:[動かない側の点, 動いた側の点], b:[…]}]。点の id で覚えるので、動かす・回す・反転しても付いて行く */
G.exAdd=(pc,[a,b])=>{(pc.exps||(pc.exps=[])).push({a,b})};
/* 描くための4点（もとの線 a0→b0 と、開いた先の線 a1→b1）。点が消えていれば出さない */
G.exLines=pc=>{if(!pc.exps||!pc.exps.length)return[];const M=new Map(pc.pts.map(p=>[p.id,p]));return pc.exps.map(x=>({a0:M.get(x.a[0]),a1:M.get(x.a[1]),b0:M.get(x.b[0]),b1:M.get(x.b[1])})).filter(q=>q.a0&&q.a1&&q.b0&&q.b1)};
/* 切り開き展開（スラッシュ＆スプレッド）：P1→P2 の線で切り、P2 側をヒンジに回転（または平行に移動）して開く */
/* 展開の軸で外周を2つに分ける：C1＝E1→E2（両端含む）、C2＝残り */
G.slashSplit=(pts,P1,P2)=>{const n=pts.length,dx=P2.x-P1.x,dy=P2.y-P1.y,hits=[];
  for(let i=0;i<n;i++){const a=pts[i],b=pts[(i+1)%n],ex=b.x-a.x,ey=b.y-a.y,den=dx*ey-dy*ex;if(Math.abs(den)<1e-9)continue;
    const t=((a.x-P1.x)*ey-(a.y-P1.y)*ex)/den,s=((a.x-P1.x)*dy-(a.y-P1.y)*dx)/den;if(s>=0&&s<1)hits.push({i,t,s,x:P1.x+dx*t,y:P1.y+dy*t})}
  if(hits.length<2)return null;
  hits.sort((p,q)=>Math.abs(p.t)-Math.abs(q.t));const h1=hits[0];
  const rest=hits.filter(h=>h!==h1).sort((p,q)=>Math.abs(p.t-1)-Math.abs(q.t-1));const h2=rest[0];
  if(!h2||h1.i===h2.i||G.dist(h1,h2)<1)return null;
  const E1=G.P(h1.x,h1.y),E2=G.P(h2.x,h2.y);
  const ins=[[h1.i,h1.s,E1],[h2.i,h2.s,E2]].sort((p,q)=>q[0]-p[0]);const arr=pts.slice();for(const [i,,P] of ins)arr.splice(i+1,0,P);
  const N=arr.length,i1=arr.indexOf(E1),i2=arr.indexOf(E2),C1=[],C2=[];
  for(let i=i1;;i=(i+1)%N){C1.push(arr[i]);if(i===i2)break}
  for(let i=(i2+1)%N;i!==i1;i=(i+1)%N)C2.push(arr[i]);
  return{E1,E2,C1,C2}};
/* 軸のどちら側か（+1／-1） */
G.sideOf=(P1,P2,q)=>Math.sign((P2.x-P1.x)*(q.y-P1.y)-(P2.y-P1.y)*(q.x-P1.x))||1;
/* 展開：side（広げる側の点）があればその側を動かす。hinge は回転の支点（'b'＝軸の終わり側〈既定〉／'a'＝始まり側） */
G.slash=(pc,P1,P2,amount,mode,side,hinge)=>{
  G.flatten(pc);const sp=G.slashSplit(pc.pts,P1,P2);if(!sp)return false;const {E1,E2,C1,C2}=sp,dx=P2.x-P1.x,dy=P2.y-P1.y;
  /* 固定側 F（Ea→Eb、両端含む）と動かす側 M */
  let F=C1,M=C2,Ea=E1,Eb=E2;
  if(side){const cen=C2.length?C2.reduce((a,p)=>({x:a.x+p.x/C2.length,y:a.y+p.y/C2.length}),{x:0,y:0}):null;
    const s2=cen?G.sideOf(P1,P2,cen):-G.sideOf(P1,P2,C1[Math.floor(C1.length/2)]);
    if(G.sideOf(P1,P2,side)!==s2){F=[E2,...C2,E1];M=C1.slice(1,-1);Ea=E2;Eb=E1}}
  const H=hinge==='a'?E1:E2;
  let PR;/* 展開線：もとの線の両端の点 [動かない側, 動いた側] */const build=sg=>{
    if(mode==='parallel'){let nx=-dy,ny=dx;const l=Math.hypot(nx,ny);nx/=l;ny/=l;
      const c=M.length?M[Math.floor(M.length/2)]:side||{x:0,y:0};if((c.x-E1.x)*nx+(c.y-E1.y)*ny<0){nx=-nx;ny=-ny}
      const v={x:nx*amount,y:ny*amount},mv=p=>({...p,id:p.id,x:p.x+v.x,y:p.y+v.y});
      const b2=G.P(Eb.x+v.x,Eb.y+v.y),a2=G.P(Ea.x+v.x,Ea.y+v.y);PR=[[Ea.id,a2.id],[Eb.id,b2.id]];return[...F,b2,...M.map(mv),a2]}
    /* 量は、開いた口の端から端までのまっすぐな長さ */const R=G.dist(E1,E2),th=sg*2*Math.asin(Math.min(1,amount/(2*R))),c=Math.cos(th),s=Math.sin(th),rot=p=>({id:p.id,x:H.x+(p.x-H.x)*c-(p.y-H.y)*s,y:H.y+(p.x-H.x)*s+(p.y-H.y)*c});
    const out=[...F];PR=[[Ea.id,Ea.id],[Eb.id,Eb.id]];if(H!==Eb){const r=rot(Eb);r.id=PR[1][1]=G.uid('p');out.push(r)}out.push(...M.map(rot));if(H!==Ea){const r=rot(Ea);r.id=PR[0][1]=G.uid('p');out.push(r)}return out};
  const A=build(1),pA=PR,B=build(-1),up=Math.abs(G.area(A))>=Math.abs(G.area(B));pc.pts=up?A:B;G.exAdd(pc,up?pA:PR);
  return true};
/* パーツ全体の展開：縦の線 x（パーツの座標）で切り、dir（'right'／'left'）の側を amt cm 平行にずらして、上から下まで同じ幅で開く。
   カーブはハンドルのまま分ける。線が外周を何回横切っていても全部開く。開いたパス（内部線）にも使える。何も切れなければ false */
G.spread=(pc,x,amt,dir)=>{const s=dir==='left'?-1:1,EPS=1e-3,op=!!pc.open,EK=['saE','foldE','finE','elastic','stopE','ez'];
  const T=JSON.parse(JSON.stringify({pts:pc.pts})),from={};/* from[新しい点]＝もとの辺の始まりの点（辺ごとの設定を引き継ぐ） */
  for(let e=(op?T.pts.length-1:T.pts.length)-1;e>=0;e--){const a=T.pts[e],b=T.pts[(e+1)%T.pts.length],c=G.curve(a,b),X=t=>(c?G.bez(c,t).x:a.x+(b.x-a.x)*t)-x,N=c?64:1,ts=[];
    const on=t=>{const q=c?G.bez(c,t):{x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};return[a,b].some(p=>Math.abs(p.x-x)<=EPS&&G.dist(q,p)<EPS*2)};
    for(let i=0;i<N;i++){let u=i/N,v=(i+1)/N,fu=X(u);const fv=X(v);if((fu<0)===(fv<0))continue;for(let k=0;k<50;k++){const m=(u+v)/2;if((X(m)<0)===(fu<0))u=m;else v=m}const t=(u+v)/2;if(!on(t))ts.push(t)}
    let hi=1;for(const t of ts.reverse()){const p=G.splitAt(T,e,t/hi),g={};p.x=x;hi=t;from[p.id]=a.id;for(const z of new Set([...Object.keys(a.g||{}),...Object.keys(b.g||{})])){const A=(a.g||{})[z]||{x:0,y:0},B=(b.g||{})[z]||{x:0,y:0};g[z]={x:A.x+(B.x-A.x)*t,y:A.y+(B.y-A.y)*t}}if(Object.keys(g).length)p.g=g}}
  const P0=T.pts,n=P0.length,side=P0.map(p=>Math.abs(p.x-x)<=EPS?0:(p.x-x)*s>0?1:-1);if(!side.includes(1)||!side.includes(-1))return false;
  const prev=i=>{for(let k=1;k<=n;k++){const j=i-k;if(op&&j<0)return 0;const v=side[(j+n)%n];if(v)return v}return 0},next=i=>{for(let k=1;k<=n;k++){const j=i+k;if(op&&j>=n)return 0;const v=side[j%n];if(v)return v}return 0};
  const mv=p=>{p.x+=amt*s;return p},out=[],cut=[];
  P0.forEach((p,i)=>{if(side[i]){out.push(side[i]>0?mv(p):p);return}
    const A=prev(i)||next(i),B=next(i)||A,last=side[(i+1)%n]!==0||(op&&i===n-1);if(A===B||!last){out.push(A>0?mv(p):p);return}
    const q=G.P(p.x,p.y);if(p.ho)q.ho=p.ho;if(p.g)q.g=JSON.parse(JSON.stringify(p.g));delete p.ho;delete p.smooth;from[q.id]=from[p.id]||p.id;cut.push({y:p.y,k:A>0?[q.id,p.id]:[p.id,q.id]});out.push(A>0?mv(p):p,B>0?mv(q):q)});
  /* 合印は布の上の同じ場所に残す */const at=q=>(q.x-x)*s>EPS?{x:q.x+amt*s,y:q.y}:{x:q.x,y:q.y},NT=(pc.notches||[]).map(k=>{const q=G.atDist(pc,k.a,k.d);return[k,q&&at(q)]});
  pc.pts=out;if(!op){cut.sort((a,b)=>a.y-b.y);for(let i=0;i+1<cut.length;i+=2)G.exAdd(pc,[cut[i].k,cut[i+1].k])}for(const f of EK)if(pc[f])for(const id in from){const v=pc[f][from[id]];if(v!=null)pc[f][id]=typeof v==='object'?{...v}:v}
  for(const [k,q] of NT){if(!q)continue;const r=G.atDist(pc,k.a,k.d);if(r&&G.dist(r,q)<.02)continue;const w=G.distOf(pc,q.x,q.y);if(w){k.a=w.a;k.d=+w.d.toFixed(2)}}
  for(const l of pc.lines||[]){l.a={...l.a,...at(l.a)};l.b={...l.b,...at(l.b)}}
  for(const k of ['buttons','prints'])for(const o of pc[k]||[])o.x=at(o).x;for(const h of pc.shapes||[])h.x+=at({x:h.x+h.w/2,y:0}).x-(h.x+h.w/2);
  return true};
/* 複数スラッシュ展開：n 本の線で等分に切って、合計 total cm 広げる。dir：hem＝縦線・上が支点（裾を広げる）／top＝縦線・下が支点／par＝縦線・平行／hl・hr・hpar＝横線（左支点・右支点・平行） */
G.multiSlash=(pc,n,total,dir)=>{G.flatten(pc);const F=G.flat(pc.pts),b=G.bbox(F),vert=!['hl','hr','hpar'].includes(dir),mode=/par$/.test(dir)?'parallel':'rotate',hinge=dir==='hem'||dir==='hl'?'a':'b',each=total/n;let ok=0;
  /* 真ん中は動かさず、外側へ向かって開く：中心より右（下）の線は右（下）側を、左（上）の線は左（上）側を動かす。
     外側の線から先に切ると、残りの線の位置は元のまま使える */
  const fs=[];for(let i=1;i<=n;i++)fs.push(i/(n+1));const hi2=fs.filter(f=>f>=.5).sort((p,q)=>q-p),lo2=fs.filter(f=>f<.5).sort((p,q)=>p-q);
  for(const f of [...hi2,...lo2]){const pos=f>=.5;let P1,P2,side;
    if(vert){const x=b.x0+b.w*f;P1={x,y:b.y0-1};P2={x,y:b.y0+b.h+1};side={x:x+(pos?1:-1),y:b.cy}}else{const y=b.y0+b.h*f;P1={x:b.x0-1,y};P2={x:b.x0+b.w+1,y};side={x:b.cx,y:y+(pos?1:-1)}}
    if(G.slash(pc,P1,P2,each,mode,side,hinge))ok++}
  return ok};
/* ブレンド：2つの形のあいだの形（t＝0〜1）。点の数が同じならそのまま、ちがえば長さで同じ数に取り直す */
G.blendPts=(A,B,t)=>{const L=(a,b2)=>a+(b2-a)*t;
  if(A.length===B.length)return A.map((p,i)=>{const q=B[i],r=G.P(L(p.x,q.x),L(p.y,q.y));for(const k of ['hi','ho'])if(p[k]||q[k]){const u=p[k]||{x:0,y:0},v=q[k]||{x:0,y:0};r[k]={x:L(u.x,v.x),y:L(u.y,v.y)}}if(p.smooth&&q.smooth)r.smooth=true;return r});
  const rs=(pts,N)=>{const F=G.flat(pts),C=[0];for(let i=1;i<=F.length;i++)C.push(C[i-1]+G.dist(F[i-1],F[i%F.length]));const T=C[C.length-1],out=[];let j=0;for(let k=0;k<N;k++){const d=T*k/N;while(j<F.length-1&&C[j+1]<d)j++;const a=F[j],c=F[(j+1)%F.length],u=(d-C[j])/((C[j+1]-C[j])||1);out.push({x:a.x+(c.x-a.x)*u,y:a.y+(c.y-a.y)*u})}return out};
  const N=Math.max(24,Math.min(200,Math.round((G.flat(A).length+G.flat(B).length)/2))),a=rs(A,N);let c=rs(B,N);
  /* 向きをそろえて、始点は a の始点にいちばん近い点に */if(Math.sign(G.area(a))!==Math.sign(G.area(c)))c.reverse();const ca=G.bbox(a),cb=G.bbox(c);let bi=0,bd=1e9;for(let k=0;k<N;k++){const d=Math.hypot(c[k].x-cb.cx-(a[0].x-ca.cx),c[k].y-cb.cy-(a[0].y-ca.cy));if(d<bd){bd=d;bi=k}}c=[...c.slice(bi),...c.slice(0,bi)];
  let R=a.map((p,i)=>G.P(L(p.x,c[i].x),L(p.y,c[i].y)));
  /* まっすぐ並んだ点は省く（編集しやすく） */for(let k=0;k<R.length&&R.length>3;){const p=R[(k+R.length-1)%R.length],q=R[k],r=R[(k+1)%R.length],dx=r.x-p.x,dy=r.y-p.y,l=Math.hypot(dx,dy)||1;if(Math.abs((q.x-p.x)*dy-(q.y-p.y)*dx)/l<.03)R.splice(k,1);else k++}
  return R};
/* ---------- セグメント（辺）編集 ---------- */
G.segEnds=(P,i)=>{const n=P.pts.length;return[P.pts[i],P.pts[(i+1)%n]]};
/* 2点の間の長さ。カーブは折れ線の近似ではなく曲線そのものの長さ（16分割×5点のガウス求積）なので、0.01mm まで出しても表示の拡大率で変わらない */
G.arcLen=(a,b)=>{const c=G.curve(a,b);if(!c)return G.dist(a,b);const X=[0,.5384693101056831,-.5384693101056831,.906179845938664,-.906179845938664],W=[.5688888888888889,.47862867049936647,.47862867049936647,.23692688505618908,.23692688505618908],N=16;let s=0;
  for(let k=0;k<N;k++)for(let j=0;j<5;j++){const d=G.bezD(c,(k+.5+X[j]/2)/N);s+=W[j]*Math.hypot(d.x,d.y)}return s/(2*N)};
G.segLen=(P,i)=>{const [a,c]=G.segEnds(P,i);return G.arcLen(a,c)};
G.segPivot=(P,i,pv)=>{const [a,c]=G.segEnds(P,i);return pv==='a'?{x:a.x,y:a.y}:pv==='b'?{x:c.x,y:c.y}:{x:(a.x+c.x)/2,y:(a.y+c.y)/2}};
G.segAng=(P,i)=>{const [a,c]=G.segEnds(P,i);return Math.atan2(-(c.y-a.y),c.x-a.x)*180/Math.PI};
const xf=(p,f)=>{const q=f(p.x,p.y);p.x=q.x;p.y=q.y};
G.segScale=(P,i,L,pv)=>{if(!(L>0))return false;for(let it=0;it<4;it++){const L0=G.segLen(P,i);if(!L0)return false;const k=L/L0;if(Math.abs(k-1)<1e-5)break;const [a,c]=G.segEnds(P,i),o=G.segPivot(P,i,pv),f=(x,y)=>({x:o.x+(x-o.x)*k,y:o.y+(y-o.y)*k});
  xf(a,f);xf(c,f);if(a.ho)a.ho={x:a.ho.x*k,y:a.ho.y*k};if(c.hi)c.hi={x:c.hi.x*k,y:c.hi.y*k}}return true};
G.segRotate=(P,i,deg,pv)=>{const d=(G.segAng(P,i)-deg)*Math.PI/180,cs=Math.cos(d),sn=Math.sin(d),o=G.segPivot(P,i,pv),[a,c]=G.segEnds(P,i),r=(x,y)=>({x:o.x+(x-o.x)*cs-(y-o.y)*sn,y:o.y+(x-o.x)*sn+(y-o.y)*cs}),rv=h=>h&&{x:h.x*cs-h.y*sn,y:h.x*sn+h.y*cs};
  xf(a,r);xf(c,r);if(a.ho)a.ho=rv(a.ho);if(c.hi)c.hi=rv(c.hi);return true};
/* 外向きの法線（パーツの外側が＋） */
G.segNormal=(P,i)=>{const [a,c]=G.segEnds(P,i),dx=c.x-a.x,dy=c.y-a.y,l=Math.hypot(dx,dy)||1,sg=G.area(P.pts)>0?1:-1;return{x:dy/l*sg,y:-dx/l*sg}};
G.segOffset=(P,i,d)=>{const nn=G.segNormal(P,i),[a,c]=G.segEnds(P,i);for(const p of [a,c]){p.x+=nn.x*d;p.y+=nn.y*d}return true};
G.segBulge=(P,i)=>{const [a,c]=G.segEnds(P,i),cv=G.curve(a,c);if(!cv)return 0;const m=G.bez(cv,.5),nn=G.segNormal(P,i);return(m.x-(a.x+c.x)/2)*nn.x+(m.y-(a.y+c.y)/2)*nn.y};
G.setBulge=(P,i,h)=>{const [a,c]=G.segEnds(P,i);if(Math.abs(h)<.01){delete a.ho;delete c.hi;return true}const nn=G.segNormal(P,i),k=h/.75;
  a.ho={x:(c.x-a.x)/3+nn.x*k,y:(c.y-a.y)/3+nn.y*k};c.hi={x:(a.x-c.x)/3+nn.x*k,y:(a.y-c.y)/3+nn.y*k};delete a.auto;delete c.auto;return true};
G.segFlip=(P,i)=>{const [a,c]=G.segEnds(P,i);if(!a.ho&&!c.hi)return false;const dx=c.x-a.x,dy=c.y-a.y,l2=dx*dx+dy*dy||1,rf=h=>{const t=(h.x*dx+h.y*dy)/l2;return{x:2*t*dx-h.x,y:2*t*dy-h.y}};if(a.ho)a.ho=rf(a.ho);if(c.hi)c.hi=rf(c.hi);return true};
/* となりの辺となめらかにつながるようにハンドルを出す */
G.segSmooth=(P,i)=>{const n=P.pts.length,pr=P.pts[(i-1+n)%n],[a,c]=G.segEnds(P,i),nx=P.pts[(i+2)%n];a.ho={x:(c.x-pr.x)/6,y:(c.y-pr.y)/6};c.hi={x:-(nx.x-a.x)/6,y:-(nx.y-a.y)/6};
  if(a.hi){const l=Math.hypot(a.hi.x,a.hi.y),m=Math.hypot(a.ho.x,a.ho.y)||1;a.hi={x:-a.ho.x/m*l,y:-a.ho.y/m*l};a.smooth=true}if(c.ho){const l=Math.hypot(c.ho.x,c.ho.y),m=Math.hypot(c.hi.x,c.hi.y)||1;c.ho={x:-c.hi.x/m*l,y:-c.hi.y/m*l};c.smooth=true}return true};
/* 平行移動（となりが直線なら、となりの線の上をすべらせる＝となりの向きを変えない） */
const lineX=(p1,d1,p2,d2)=>{const den=d1.x*d2.y-d1.y*d2.x;if(Math.abs(den)<1e-9)return null;const t=((p2.x-p1.x)*d2.y-(p2.y-p1.y)*d2.x)/den;return{x:p1.x+d1.x*t,y:p1.y+d1.y*t}};
G.segOffsetSlide=(P,i,d)=>{const n=P.pts.length,nn=G.segNormal(P,i),[a,c]=G.segEnds(P,i),pr=P.pts[(i-1+n)%n],nx=P.pts[(i+2)%n],dir={x:c.x-a.x,y:c.y-a.y},o={x:a.x+nn.x*d,y:a.y+nn.y*d};
  const na=(!a.hi&&!pr.ho&&n>2&&pr!==c)?lineX(o,dir,pr,{x:a.x-pr.x,y:a.y-pr.y}):null,nc=(!c.ho&&!nx.hi&&n>2&&nx!==a)?lineX(o,dir,nx,{x:c.x-nx.x,y:c.y-nx.y}):null;
  const A=na||{x:a.x+nn.x*d,y:a.y+nn.y*d},Cc=nc||{x:c.x+nn.x*d,y:c.y+nn.y*d};a.x=A.x;a.y=A.y;c.x=Cc.x;c.y=Cc.y;return true};
/* 前の辺（または次の辺）と直角にする：長さはそのまま、基準の端で回す */
G.segPerp=(P,i,which)=>{const n=P.pts.length,[a,c]=G.segEnds(P,i);let ref,pv;if(which==='next'){const nx=P.pts[(i+2)%n];ref=Math.atan2(-(nx.y-c.y),nx.x-c.x)*180/Math.PI;pv='b'}else{const pr=P.pts[(i-1+n)%n];ref=Math.atan2(-(a.y-pr.y),a.x-pr.x)*180/Math.PI;pv='a'}
  const cur=G.segAng(P,i),cands=[ref+90,ref-90].map(v=>((v+540)%360)-180),df=v=>Math.abs(((v-cur+540)%360)-180);const t=df(cands[0])<=df(cands[1])?cands[0]:cands[1];return G.segRotate(P,i,t,pv)};
/* カーブのふくらみを変えても長さはそのまま（終点側を辺の向きにすべらせて合わせる） */
G.setBulgeKeep=(P,i,h,pv)=>{const L=G.segLen(P,i);G.setBulge(P,i,h);for(let k=0;k<3;k++){G.segScale(P,i,L,pv||'a');G.setBulge(P,i,h)}G.segScale(P,i,L,pv||'a');return true};
/* 曲線の長さを指定：端点は動かさず、ふくらみで合わせる */
G.segFitLen=(P,i,L)=>{const [a,c]=G.segEnds(P,i),ch=Math.hypot(c.x-a.x,c.y-a.y);if(L<ch-1e-3)return false;let b0=G.segBulge(P,i),sg=b0<0?-1:1,lo=0,hi=Math.max(ch,1);for(let k=0;k<40;k++){const m=(lo+hi)/2;G.setBulge(P,i,sg*m);if(G.segLen(P,i)<L)lo=m;else hi=m}G.setBulge(P,i,sg*(lo+hi)/2);return true};
/* 1つの角だけ丸める・面取り（mode：'r' 丸め／'c' 面取り） */
G.cornerCut=(P,i,r,mode)=>{const pts=P.pts,n=pts.length,p=pts[i],a=pts[(i-1+n)%n],b=pts[(i+1)%n];if(p.hi||p.ho)return false;const v1={x:a.x-p.x,y:a.y-p.y},v2={x:b.x-p.x,y:b.y-p.y},l1=Math.hypot(v1.x,v1.y),l2=Math.hypot(v2.x,v2.y);if(l1<.01||l2<.01)return false;
  const ang=Math.acos(Math.max(-1,Math.min(1,(v1.x*v2.x+v1.y*v2.y)/(l1*l2))));if(ang>Math.PI*.97)return false;const u1={x:v1.x/l1,y:v1.y/l1},u2={x:v2.x/l2,y:v2.y/l2},t=Math.min(mode==='c'?r:r/Math.tan(ang/2),l1*.48,l2*.48);
  const A=G.P(p.x+u1.x*t,p.y+u1.y*t),B=G.P(p.x+u2.x*t,p.y+u2.y*t);A.id=p.id;if(mode!=='c'){const rr=t*Math.tan(ang/2),k=4/3*Math.tan((Math.PI-ang)/4)*rr;A.ho={x:-u1.x*k,y:-u1.y*k};B.hi={x:-u2.x*k,y:-u2.y*k}}pts.splice(i,1,A,B);return true};
/* 内部線と外周・ほかの内部線との交わり（線の向き a→b の位置 t で返す） */
G.lineHitsAll=(P,L,withLines)=>{const F=G.flat(P.pts),d={x:L.b.x-L.a.x,y:L.b.y-L.a.y},out=[];const seg=(p,q,kind,ref)=>{const e={x:q.x-p.x,y:q.y-p.y},den=d.x*e.y-d.y*e.x;if(Math.abs(den)<1e-9)return;const t=((p.x-L.a.x)*e.y-(p.y-L.a.y)*e.x)/den,u=((p.x-L.a.x)*d.y-(p.y-L.a.y)*d.x)/den;if(u>=-1e-6&&u<=1+1e-6)out.push({t,u,kind,ref,x:L.a.x+d.x*t,y:L.a.y+d.y*t})};
  for(let k=0;k<F.length;k++){const p=F[k],q=F[(k+1)%F.length];seg(p,q,'edge',{e:p.e,t0:p.t,t1:F[(k+1)%F.length].e===p.e?F[(k+1)%F.length].t:1})}
  if(withLines)for(const M of P.lines||[]){if(M===L||M.id===L.id)continue;seg(M.a,M.b,'line',M)}return out.sort((x,y)=>x.t-y.t)};
/* 外周まで伸ばす・はみ出しを切る（線の真ん中から見て一番近い外周の交わりまで） */
G.lineToEdge=(P,L)=>{const H=G.lineHitsAll(P,L,false);const lo=H.filter(h=>h.t<.5).pop(),hi=H.find(h=>h.t>.5);if(!lo&&!hi)return false;const A={...L.a},B={...L.b},d={x:B.x-A.x,y:B.y-A.y};if(lo){L.a={x:+(A.x+d.x*lo.t).toFixed(3),y:+(A.y+d.y*lo.t).toFixed(3)}}if(hi){L.b={x:+(A.x+d.x*hi.t).toFixed(3),y:+(A.y+d.y*hi.t).toFixed(3)}}return true};
/* 近くの線（外周・内部線）まで伸ばす：端の先にある一番近い交わりへ */
G.lineExtend=(P,L)=>{const H=G.lineHitsAll(P,L,true),A={...L.a},d={x:L.b.x-A.x,y:L.b.y-A.y};const hi=H.find(h=>h.t>1+1e-4),lo=H.filter(h=>h.t<-1e-4).pop();let k=0;if(hi){L.b={x:+(A.x+d.x*hi.t).toFixed(3),y:+(A.y+d.y*hi.t).toFixed(3)};k++}if(lo){L.a={x:+(A.x+d.x*lo.t).toFixed(3),y:+(A.y+d.y*lo.t).toFixed(3)};k++}return k>0};
/* 内部線が外周と交わる所にアンカーを足す */
G.lineMarkEdge=(P,L)=>{const H=G.lineHitsAll(P,L,false).filter(h=>h.t>-1e-6&&h.t<1+1e-6);let k=0;
  const sp=H.map(h=>({e:h.ref.e,t:h.ref.t0+(h.ref.t1-h.ref.t0)*h.u})).sort((x,y)=>y.e-x.e||y.t-x.t);let le=-1,lt=1;for(const q of sp){if(q.t<.005||q.t>.995)continue;const tt=q.e===le?q.t/lt:q.t;G.splitAt(P,q.e,tt);le=q.e;lt=q.t;k++}return k};
/* ---------- ダーツ操作（D＝{l1,ap,l2} のアンカーID） ---------- */
G.dartOf=(pc,seams,startId)=>{for(const s of seams||[]){if(s.kind!=='dart'||s.a.p!==pc.id)continue;if(s.a.from===startId||s.a.to===startId)return{s,l1:s.a.from,ap:s.a.to,l2:s.b.to}}return null};
/* ダーツ移動・分散：ダーツ先（ap）を中心に、ダーツと目標点のあいだの布を回してダーツを閉じ（share＝閉じる割合）、目標点に新しいダーツを開く */
G.dartPivot=(pc,D,eT,tT,share,backoff)=>{const n0=pc.pts.length;let i1=G.idx(pc,D.l1),ia=G.idx(pc,D.ap),i2=G.idx(pc,D.l2);if(i1<0||ia<0||i2<0)return null;
  /* 目標の辺がダーツの中なら不可 */const tgtId=pc.pts[eT].id;if(tgtId===D.l1||tgtId===D.ap)return null;
  const T=G.splitAt(pc,eT,tT);i1=G.idx(pc,D.l1);ia=G.idx(pc,D.ap);i2=G.idx(pc,D.l2);const n=pc.pts.length,iT=G.idx(pc,T.id);
  const A=pc.pts[ia],L1=pc.pts[i1],L2=pc.pts[i2],ang=v=>Math.atan2(v.y,v.x);let th=ang({x:L1.x-A.x,y:L1.y-A.y})-ang({x:L2.x-A.x,y:L2.y-A.y});th=Math.atan2(Math.sin(th),Math.cos(th));
  /* 前向き（l2→T）と後ろ向き（T→l1）の、短い方の布を回す */const fwd=(iT-i2+n)%n,bwd=(i1-iT+n)%n;const rot=(p,a)=>{const c=Math.cos(a),s2=Math.sin(a),x=p.x-A.x,y=p.y-A.y;p.x=A.x+x*c-y*s2;p.y=A.y+x*s2+y*c;for(const k of ['hi','ho'])if(p[k]){const h=p[k];p[k]={x:h.x*c-h.y*s2,y:h.x*s2+h.y*c}}};
  const a=th*share,T2=G.P(T.x,T.y);if(T.ho)T2.ho={...T.ho};delete T.ho;delete T2.hi;
  let idsMoved=[];if(fwd<=bwd){for(let k=0,i=i2;k<=fwd;k++,i=(i+1)%n){rot(pc.pts[i],a);idsMoved.push(pc.pts[i].id)}
    /* T は回った側（新しいダーツの1本目の足）、T2 は回らない側（2本目の足） */
    const AP=G.P(A.x,A.y);pc.pts.splice(G.idx(pc,T.id)+1,0,AP,T2);
    if(share>=.999){const j1=G.idx(pc,D.l1),j2=G.idx(pc,D.l2);/* l2 は l1 に重なる：l1 を残して ap と l2 を消す */const L2p=pc.pts[j2];if(L2p.ho)pc.pts[j1].ho=L2p.ho;pc.pts.splice(G.idx(pc,D.l2),1);pc.pts.splice(G.idx(pc,D.ap),1)}
    if(backoff>0){const m={x:(T.x+T2.x)/2,y:(T.y+T2.y)/2},dx=m.x-AP.x,dy=m.y-AP.y,l=Math.hypot(dx,dy)||1;AP.x+=dx/l*backoff;AP.y+=dy/l*backoff}
    return{id:G.uid('s'),a:{p:pc.id,from:T.id,to:AP.id},b:{p:pc.id,from:AP.id,to:T2.id},rev:null,kind:'dart'}}
  else{const Thi=T.hi?{...T.hi}:null;for(let k=0,i=iT;k<=bwd;k++,i=(i+1)%n){rot(pc.pts[i],-a);idsMoved.push(pc.pts[i].id)}
    /* 後ろ向き：T（回った側）は2本目の足、手前に回らない T2 を1本目の足として入れる */
    const AP=G.P(A.x,A.y);const jT=G.idx(pc,T.id);const Tn=G.P(T2.x,T2.y);if(Thi){Tn.hi=Thi;delete T.hi}pc.pts.splice(jT,0,Tn,AP);
    /* T2 の見た目を回る前の T の位置に（Tn）：Tn は回らない側 */
    if(share>=.999){const j2=G.idx(pc,D.l2),j1=G.idx(pc,D.l1);const L1p=pc.pts[j1];if(L1p.hi)pc.pts[j2].hi=L1p.hi;pc.pts.splice(G.idx(pc,D.l1),1);pc.pts.splice(G.idx(pc,D.ap),1)}
    if(backoff>0){const m={x:(T.x+Tn.x)/2,y:(T.y+Tn.y)/2},dx=m.x-AP.x,dy=m.y-AP.y,l=Math.hypot(dx,dy)||1;AP.x+=dx/l*backoff;AP.y+=dy/l*backoff}
    return{id:G.uid('s'),a:{p:pc.id,from:Tn.id,to:AP.id},b:{p:pc.id,from:AP.id,to:T.id},rev:null,kind:'dart'}}};
/* ダーツをなくして、ダーツの口をまっすぐつなぐ（ap を消す）。ダーツ分の幅を返す */
G.dartRemove=(pc,D)=>{const ia=G.idx(pc,D.ap),L1=pc.pts[G.idx(pc,D.l1)],L2=pc.pts[G.idx(pc,D.l2)];if(ia<0||!L1||!L2)return 0;const w=G.dist(L1,L2),A=pc.pts[ia];const depth=G.dist(A,{x:(L1.x+L2.x)/2,y:(L1.y+L2.y)/2});pc.pts.splice(ia,1);return{w,depth}};
/* ダーツ山の点：倒す側（'a'＝1本目の足の側／'b'＝2本目）の辺の延長を足で折り返し、ダーツの中心線と交わる所 */
G.dartCapPt=(pc,apId,side)=>{const n=pc.pts.length,ia=G.idx(pc,apId);if(ia<0)return null;const A=pc.pts[ia],L1=pc.pts[(ia-1+n)%n],L2=pc.pts[(ia+1)%n];
  const leg=side==='b'?L2:L1,nb=side==='b'?pc.pts[(ia+2)%n]:pc.pts[(ia-2+n)%n],h=side==='b'?leg.ho:leg.hi,Q=h&&(h.x||h.y)?{x:leg.x+h.x,y:leg.y+h.y}:nb;
  const dx=leg.x-A.x,dy=leg.y-A.y,l2=dx*dx+dy*dy||1,t=((Q.x-A.x)*dx+(Q.y-A.y)*dy)/l2,F={x:A.x+dx*t,y:A.y+dy*t},R={x:2*F.x-Q.x,y:2*F.y-Q.y};
  const M={x:(L1.x+L2.x)/2,y:(L1.y+L2.y)/2},d1={x:R.x-leg.x,y:R.y-leg.y},d2={x:M.x-A.x,y:M.y-A.y},den=d1.x*d2.y-d1.y*d2.x;if(Math.abs(den)<1e-9)return null;const u=((A.x-leg.x)*d2.y-(A.y-leg.y)*d2.x)/den;const X={x:leg.x+d1.x*u,y:leg.y+d1.y*u};
  if(G.dist(X,A)<G.dist(M,A)*.9||G.dist(X,M)>G.dist(M,A))return null;return X};
/* 長さが等しくなるように N 本に分ける */
G.segDivide=(P,i,N)=>{N=Math.round(N);if(!(N>=2&&N<=50))return false;const [a,c]=G.segEnds(P,i),cv=G.curve(a,c),M=400,pts=[],acc=[0];for(let k=0;k<=M;k++){const t=k/M;pts.push(cv?G.bez(cv,t):{x:a.x+(c.x-a.x)*t,y:a.y+(c.y-a.y)*t});if(k)acc.push(acc[k-1]+Math.hypot(pts[k].x-pts[k-1].x,pts[k].y-pts[k-1].y))}
  const L=acc[M],ts=[];for(let j=1;j<N;j++){const tg=L*j/N;let k=1;while(k<M&&acc[k]<tg)k++;const f=(tg-acc[k-1])/((acc[k]-acc[k-1])||1);ts.push((k-1+f)/M)}
  for(let j=ts.length-1;j>=0;j--){const t=j===ts.length-1?ts[j]:ts[j]/ts[j+1];G.splitAt(P,i,j===ts.length-1?ts[j]:t)}return true};
/* ---------- 直角処理：角のアンカーで、片方の辺がもう片方に直角に入るようにハンドルを整える ---------- */
G.rightAngle=(P,i,which)=>{const n=P.pts.length,p=P.pts[i],a=P.pts[(i-1+n)%n],b=P.pts[(i+1)%n],nv=v=>{const l=Math.hypot(v.x,v.y)||1;return{x:v.x/l,y:v.y/l}};
  const tin=nv(p.hi&&(p.hi.x||p.hi.y)?{x:-p.hi.x,y:-p.hi.y}:a.ho&&!p.hi?{x:p.x-(a.x+a.ho.x),y:p.y-(a.y+a.ho.y)}:{x:p.x-a.x,y:p.y-a.y});
  const tout=nv(p.ho&&(p.ho.x||p.ho.y)?p.ho:b.hi&&!p.ho?{x:b.x+b.hi.x-p.x,y:b.y+b.hi.y-p.y}:{x:b.x-p.x,y:b.y-p.y});
  const cin=!!(p.hi||a.ho),cout=!!(p.ho||b.hi),la=Math.hypot(p.x-a.x,p.y-a.y),lb=Math.hypot(b.x-p.x,b.y-p.y);
  if(!which)which=cout&&!cin?'out':cin&&!cout?'in':(cin&&cout)?(Math.abs(tin.x*tout.x+tin.y*tout.y)<.0001?'out':'out'):(lb<=la?'out':'in');
  if(which==='out'){const c1={x:-tin.y,y:tin.x},c2={x:tin.y,y:-tin.x},d=(c1.x*tout.x+c1.y*tout.y)>=(c2.x*tout.x+c2.y*tout.y)?c1:c2,L=p.ho?Math.hypot(p.ho.x,p.ho.y):lb/3;p.ho={x:d.x*L,y:d.y*L}}
  else{const want={x:-tin.x,y:-tin.y},c1={x:-tout.y,y:tout.x},c2={x:tout.y,y:-tout.x},d=(c1.x*want.x+c1.y*want.y)>=(c2.x*want.x+c2.y*want.y)?c1:c2,L=p.hi?Math.hypot(p.hi.x,p.hi.y):la/3;p.hi={x:d.x*L,y:d.y*L}}
  p.smooth=false;delete p.auto;return which};
/* パーツの縫い目の角（60〜120°の角）をまとめて直角処理 */
G.rightAngleAll=(P,ends)=>{let k=0;const n=P.pts.length;P.pts.forEach((p,i)=>{if(ends&&!ends.has(p.id))return;const a=P.pts[(i-1+n)%n],b=P.pts[(i+1)%n],u={x:a.x-p.x,y:a.y-p.y},v={x:b.x-p.x,y:b.y-p.y},c=(u.x*v.x+u.y*v.y)/((Math.hypot(u.x,u.y)*Math.hypot(v.x,v.y))||1),ang=Math.acos(Math.max(-1,Math.min(1,c)))*180/Math.PI;
  if(ang>60&&ang<120&&Math.abs(ang-90)>.3){G.rightAngle(P,i);k++}});return k};
G.mirror=pc=>{pc.pts=pc.pts.map(p=>{const q={id:p.id,x:-p.x,y:p.y};if(p.ho)q.hi={x:-p.ho.x,y:p.ho.y};if(p.hi)q.ho={x:-p.hi.x,y:p.hi.y};if(p.smooth)q.smooth=true;return q}).reverse();(pc.lines||[]).forEach(l=>{l.a={x:-l.a.x,y:l.a.y};l.b={x:-l.b.x,y:l.b.y};/* 製図線のタックの倒す向きも左右逆に */if(l.td)l.td=-l.td});(pc.shapes||[]).forEach(h=>{h.x=-h.x-h.w});/* 裏返すと斜めの地の目も逆向きになる */if(pc.grain&&Math.abs(pc.grain%90)>.5)pc.grain=-pc.grain;if(pc.gl)pc.gl.s=-pc.gl.s;G.revKeys(pc);/* ボタンの位置と、ボタンホールの向き・2mm の線の側も左右逆に */for(const b of pc.buttons||[]){b.x=-b.x;G.revHole(b)}};
G.revHole=b=>{if(b.kind!=='hole')return;const r=((-(+b.rot||0))%180+180)%180;if(!r){if(b.fl)delete b.fl;else b.fl=1}if(r)b.rot=r;else delete b.rot};
/* 複製した時に点の id を付け直し、辺・角ごとの縫い代の設定もついて行かせる */
G.reId=pc=>{const M={};for(const p of pc.pts){const k=p.id;M[k]=p.id=G.uid('p')}for(const f of ['saE','saC','foldE','finE'])if(pc[f]){const o={};for(const k in pc[f])o[M[k]||k]=pc[f][k];pc[f]=o}return M};
G.flipped=new Set();
G.revKeys=pc=>{const n=pc.pts.length;if(pc.id&&(pc.buttons||[]).some(b=>b.kind==='hole'))G.flipped.add(pc.id);/* 裏返したパーツ。確定した時に、ボタンホールをボタンに変えるか聞く（buttons.js の flipAsk） */for(const f of ['saE','foldE','finE'])if(pc[f]){const E={};pc.pts.forEach((p,i)=>{if(pc[f][p.id]!=null)E[pc.pts[(i-1+n)%n].id]=pc[f][p.id]});pc[f]=E}
  if(pc.saC)for(const k in pc.saC)pc.saC[k]=pc.saC[k].replace(/[12]$/,d=>d==='1'?'2':'1')};
/* ---------- ベジェ曲線（イラストレーター式：アンカー＋ハンドル） ---------- */
G.curve=(a,b)=>a.ho||b.hi?[a,{x:a.x+(a.ho?a.ho.x:0),y:a.y+(a.ho?a.ho.y:0)},{x:b.x+(b.hi?b.hi.x:0),y:b.y+(b.hi?b.hi.y:0)},b]:null;
G.bez=(c,t)=>{const u=1-t;return{x:u*u*u*c[0].x+3*u*u*t*c[1].x+3*u*t*t*c[2].x+t*t*t*c[3].x,y:u*u*u*c[0].y+3*u*u*t*c[1].y+3*u*t*t*c[2].y+t*t*t*c[3].y}};
G.bezD=(c,t)=>{const u=1-t;return{x:3*u*u*(c[1].x-c[0].x)+6*u*t*(c[2].x-c[1].x)+3*t*t*(c[3].x-c[2].x),y:3*u*u*(c[1].y-c[0].y)+6*u*t*(c[2].y-c[1].y)+3*t*t*(c[3].y-c[2].y)}};
/* 辺 e を折れ線に（終点は含まない） */
G.segPts=(pts,e)=>{const n=pts.length,a=pts[e],b=pts[(e+1)%n],c=G.curve(a,b);if(!c)return[{x:a.x,y:a.y,e,t:0}];
  const L=G.dist(a,c[1])+G.dist(c[1],c[2])+G.dist(c[2],b);let k=Math.max(4,Math.min(64,Math.ceil(L/1.2)));/* 画面に描く時だけ（G.fineTol＝許せるズレ[cm]）：曲がり具合から必要な細かさを計算して（Wang の式）、どれだけ拡大しても折れ線のカクカクが見えないようにする */if(G.fineTol>0){const M=Math.max(Math.hypot(a.x-2*c[1].x+c[2].x,a.y-2*c[1].y+c[2].y),Math.hypot(c[1].x-2*c[2].x+b.x,c[1].y-2*c[2].y+b.y));k=Math.max(k,Math.min(1024,Math.ceil(Math.sqrt(.75*M/G.fineTol))))}const out=[];for(let i=0;i<k;i++){const q=G.bez(c,i/k);q.e=e;q.t=i/k;out.push(q)}return out};
G.flat=(pts,open)=>{const out=[];const m=open?pts.length-1:pts.length;for(let e=0;e<m;e++)out.push(...G.segPts(pts,e));if(open&&pts.length){const q=pts[pts.length-1];out.push({x:q.x,y:q.y,e:pts.length-1,t:0})}return out};
/* 開いたパス（内部線）はパーツ（布）にならない線 */G.fl=P=>G.flat(P.pts,P.open);G.isLine=P=>!!(P&&P.kind==='line');
/* 裁断枚数：P.cutN は「枚数」か「枚数＋s」（s＝全部同じ向き。無ければ左右対称に1枚おきに裏返す）。0 は裁断しない */
G.cuts=P=>{const c=String(P.cutN??(P.link?'2':'1')),k=parseInt(c),n=isNaN(k)?1:Math.max(0,k),same=/s$/.test(c);return{n,same,label:!n?'裁断しない':n===1?'1枚':`${n}枚（${same?'同じ向き':'左右対称'}）`}};
G.cutVal=(n,same)=>{n=Math.max(0,Math.min(99,Math.round(+n)||0));return n+(same&&n>1?'s':'')};
G.hasCurve=pts=>pts.some(p=>p.hi||p.ho);
/* 曲線上の位置 t で分割して新しいアンカーを入れる（形を保つ） */
G.splitAt=(pc,e,t)=>{const n=pc.pts.length,a=pc.pts[e],b=pc.pts[(e+1)%n],c=G.curve(a,b);let P;
  if(!c){P=G.P(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t)}else{const L=(p,q,s)=>({x:p.x+(q.x-p.x)*s,y:p.y+(q.y-p.y)*s}),p01=L(c[0],c[1],t),p12=L(c[1],c[2],t),p23=L(c[2],c[3],t),q0=L(p01,p12,t),q1=L(p12,p23,t),m=L(q0,q1,t);
    P=G.P(m.x,m.y);a.ho={x:p01.x-a.x,y:p01.y-a.y};P.hi={x:q0.x-m.x,y:q0.y-m.y};P.ho={x:q1.x-m.x,y:q1.y-m.y};b.hi={x:p23.x-b.x,y:p23.y-b.y};P.smooth=true}
  pc.pts.splice(e+1,0,P);return P};
/* 曲線を含むパーツを折れ線化（アンカーIDは保つ） */

/* ---------- パスファインダー用：多角形の合体・型抜き・交差（Greiner–Hormann） ---------- */
G.rdp=(pts,tol)=>{if(pts.length<5)return pts.slice();const keep=new Uint8Array(pts.length);keep[0]=1;
  /* 閉じた形：一番遠い点で2つに分けてから */let far=0,fd=-1;for(let i=1;i<pts.length;i++){const d=G.dist(pts[0],pts[i]);if(d>fd){fd=d;far=i}}keep[far]=1;
  const rec=(i,j)=>{const a=pts[i],b=pts[j%pts.length];let m=-1,md=tol;for(let k=i+1;k<j;k++){const q=G.proj(a,b,pts[k].x,pts[k].y);if(q.d>md){md=q.d;m=k}}if(m>0){keep[m]=1;rec(i,m);rec(m,j)}};
  rec(0,far);rec(far,pts.length);return pts.filter((p,i)=>keep[i])};
G.bool=(A,B,op)=>{
  const mk=P=>{const L=P.map(p=>({x:p.x,y:p.y,nx:null,pv:null,X:false,ent:false,nb:null,a:0,vis:false}));L.forEach((v,i)=>{v.nx=L[(i+1)%L.length];v.pv=L[(i-1+L.length)%L.length]});return L};
  const sc=Math.max(...[...A,...B].map(p=>Math.abs(p.x)+Math.abs(p.y)),1)*1e-9;
  /* 頂点が辺に乗る退化を避けるため B をごくわずかにずらす */
  const Bp=B.map((p,i)=>({x:p.x+sc*(1+((i*7919)%13)),y:p.y+sc*(1+((i*104729)%11))}));
  const SL=mk(A),CL=mk(Bp),inside=(P,q)=>G.inside(P,q.x,q.y);
  const isec=(p1,p2,q1,q2)=>{const d=(p2.x-p1.x)*(q2.y-q1.y)-(p2.y-p1.y)*(q2.x-q1.x);if(Math.abs(d)<1e-15)return null;
    const a=((q1.x-p1.x)*(q2.y-q1.y)-(q1.y-p1.y)*(q2.x-q1.x))/d,b=((q1.x-p1.x)*(p2.y-p1.y)-(q1.y-p1.y)*(p2.x-p1.x))/d;return a>0&&a<1&&b>0&&b<1?{a,b,x:p1.x+(p2.x-p1.x)*a,y:p1.y+(p2.y-p1.y)*a}:null};
  const ins=(v,n)=>{let c=v;while(c.nx.X&&c.nx.a<n.a)c=c.nx;/* c の後ろに n を入れる */n.nx=c.nx;n.pv=c;c.nx.pv=n;c.nx=n};
  let cnt=0;for(const s of SL){const s2=SL[(SL.indexOf(s)+1)%SL.length];for(let j=0;j<CL.length;j++){const c=CL[j],c2=CL[(j+1)%CL.length],r=isec(s,s2,c,c2);if(!r)continue;cnt++;
    const ns={x:r.x,y:r.y,X:true,a:r.a,ent:false,vis:false},nc={x:r.x,y:r.y,X:true,a:r.b,ent:false,vis:false};ns.nb=nc;nc.nb=ns;ins(s,ns);ins(c,nc)}}
  const area=P=>Math.abs(G.area(P));
  if(!cnt){const aIn=inside(Bp,A[0]),bIn=inside(A,Bp[0]);
    if(op==='union')return aIn?[B]:bIn?[A]:[A,B];if(op==='intersect')return aIn?[A]:bIn?[B]:[];
    if(op==='minus')return aIn?[]:bIn?'hole':[A];return aIn||bIn?'hole':[A,B]}
  const mark=(L,other,ent0)=>{let e=ent0,v=L[0];do{if(v.X){v.ent=e;e=!e}v=v.nx}while(v!==L[0])};
  const s0in=inside(Bp,A[0]),c0in=inside(A,Bp[0]);
  if(op==='intersect'){mark(SL,Bp,!s0in);mark(CL,A,!c0in)}else if(op==='union'){mark(SL,Bp,s0in);mark(CL,A,c0in)}else{mark(SL,Bp,s0in);mark(CL,A,!c0in)}
  const out=[];const all=[];{let v=SL[0];do{if(v.X)all.push(v);v=v.nx}while(v!==SL[0])}
  for(const st of all){if(st.vis)continue;const poly=[{x:st.x,y:st.y}];let cur=st,guard=0;
    do{cur.vis=true;cur.nb.vis=true;if(cur.ent){do{cur=cur.nx;poly.push({x:cur.x,y:cur.y})}while(!cur.X&&++guard<1e5)}else{do{cur=cur.pv;poly.push({x:cur.x,y:cur.y})}while(!cur.X&&++guard<1e5)}cur=cur.nb}while(!cur.vis&&++guard<1e5);
    poly.pop();if(poly.length>2)out.push(poly)}
  return out.filter(P=>area(P)>.3)};
/* 外周を直線 a→b で2つに切る位置：[{e,t,x,y,u}]（u は直線上の位置）。曲線の辺にも対応 */
G.lineHits=(pc,a,b)=>{const n=pc.pts.length,H=[];for(let e=0;e<n;e++){const sp=G.segPts(pc.pts,e),q=pc.pts[(e+1)%n],L=[...sp,{x:q.x,y:q.y,t:1}];
  for(let k=0;k<L.length-1;k++){const p1=L[k],p2=L[k+1],d=(p2.x-p1.x)*(b.y-a.y)-(p2.y-p1.y)*(b.x-a.x);if(Math.abs(d)<1e-12)continue;
    const s=((a.x-p1.x)*(b.y-a.y)-(a.y-p1.y)*(b.x-a.x))/d,u=((a.x-p1.x)*(p2.y-p1.y)-(a.y-p1.y)*(p2.x-p1.x))/d;if(s<0||s>=1)continue;
    const t0=p1.t??0,t1=p2.t??1;H.push({e,t:t0+(t1-t0)*s,x:p1.x+(p2.x-p1.x)*s,y:p1.y+(p2.y-p1.y)*s,u})}}return H.sort((p,q)=>p.u-q.u)};
/* 辺 e の位置 t の点 */
G.ptAt=(pts,e,t)=>{const a=pts[e],b=pts[(e+1)%pts.length],c=G.curve(a,b);return c?G.bez(c,t):{x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t}};
/* 開いたパス L（アンカーの列・カーブ可）とパーツの外周の交点を、パスに沿った順に全部。
   折れ線で見つけてから、両方のカーブの式で詰めて正確な位置にする。e/t＝外周の上、le/lt＝パスの上、ord＝パスの通し位置 */
G.pathHits=(pc,L)=>{const H=[],n=pc.pts.length,dv=(pts,e,t)=>{const a=pts[e],b=pts[(e+1)%pts.length],c=G.curve(a,b);return c?G.bezD(c,t):{x:b.x-a.x,y:b.y-a.y}};
  const ring=[];for(let e=0;e<n;e++){const sp=G.segPts(pc.pts,e),q=pc.pts[(e+1)%n],S=[...sp,{x:q.x,y:q.y,t:1}];for(let k=0;k<S.length-1;k++)ring.push([S[k],S[k+1],e,S[k].t??0,S[k+1].t??1])}
  for(let le=0;le<L.length-1;le++){const sp=G.segPts(L,le),q=L[le+1],S=[...sp,{x:q.x,y:q.y,t:1}];
    for(let k=0;k<S.length-1;k++){const a=S[k],b=S[k+1],x0=Math.min(a.x,b.x),x1=Math.max(a.x,b.x),y0=Math.min(a.y,b.y),y1=Math.max(a.y,b.y);
      for(const [p,r,e,t0,t1] of ring){if(Math.max(p.x,r.x)<x0||Math.min(p.x,r.x)>x1||Math.max(p.y,r.y)<y0||Math.min(p.y,r.y)>y1)continue;
        const d=(r.x-p.x)*(b.y-a.y)-(r.y-p.y)*(b.x-a.x);if(Math.abs(d)<1e-12)continue;
        const s=((a.x-p.x)*(b.y-a.y)-(a.y-p.y)*(b.x-a.x))/d,u=((a.x-p.x)*(r.y-p.y)-(a.y-p.y)*(r.x-p.x))/d;if(s<-1e-9||s>1+1e-9||u<-1e-9||u>1+1e-9)continue;
        const la=a.t??0,lb=b.t??1;let t=t0+(t1-t0)*s,lt=la+(lb-la)*u,ok=false;const T=t,LT=lt;
        for(let i=0;i<12;i++){const A=G.ptAt(pc.pts,e,t),B=G.ptAt(L,le,lt),fx=A.x-B.x,fy=A.y-B.y;if(fx*fx+fy*fy<1e-16){ok=true;break}const u1=dv(pc.pts,e,t),v1=dv(L,le,lt),D=-u1.x*v1.y+u1.y*v1.x;if(Math.abs(D)<1e-12)break;t-=(-fx*v1.y+fy*v1.x)/D;lt-=(u1.x*fy-u1.y*fx)/D}
        if(!ok||Math.abs(t-T)>.1||Math.abs(lt-LT)>.1){t=T;lt=LT}t=Math.max(0,Math.min(1,t));lt=Math.max(0,Math.min(1,lt));const w=G.ptAt(pc.pts,e,t);H.push({e,t,x:w.x,y:w.y,le,lt,ord:le+lt})}}}
  H.sort((p,q)=>p.ord-q.ord);/* 角をちょうど通ると両側の辺で1回ずつ見つかるので、同じ所は1つにまとめる */return H.filter((h,i)=>!i||Math.hypot(h.x-H[i-1].x,h.y-H[i-1].y)>1e-4||h.ord-H[i-1].ord>1e-2)};
/* パス L の ord a〜b の部分だけを、形を変えずに取り出す（端の余分なハンドルは外す） */
G.subPath=(L,a,b)=>{const S={pts:L.map(q=>{const o={id:G.uid('p'),x:q.x,y:q.y};if(q.hi)o.hi={...q.hi};if(q.ho)o.ho={...q.ho};if(q.smooth)o.smooth=true;return o})},N=L.length-1;
  const ea=Math.min(N-1,Math.floor(a)),eb=Math.min(N-1,Math.floor(b)),ta=a-ea,tb=b-eb,E=1e-6;let B,A;
  B=tb<E?S.pts[eb]:tb>1-E?S.pts[eb+1]:G.splitAt(S,eb,tb);const ta2=ea===eb&&tb>=E&&tb<=1-E?ta/tb:ta;A=ta2<E?S.pts[ea]:ta2>1-E?S.pts[ea+1]:G.splitAt(S,ea,ta2);
  const i=S.pts.indexOf(A),j=S.pts.indexOf(B);if(j<=i)return null;const R=S.pts.slice(i,j+1);
  /* 交点のすぐ隣にある点は交点とまとめる（ごく短い辺を作らない） */
  while(R.length>2&&G.dist(R[0],R[1])<.02){R[1].x=R[0].x;R[1].y=R[0].y;R.shift()}while(R.length>2&&G.dist(R[R.length-1],R[R.length-2])<.02){const k=R.length-2;R[k].x=R[k+1].x;R[k].y=R[k+1].y;R.pop()}
  delete R[0].hi;delete R[R.length-1].ho;return R};
/* 自分と交わって輪になっている所を取り除く（輪のまま切ると形がねじれるため） */
G.unloopPath=pts=>{for(let guard=0;guard<30;guard++){const F=G.flat(pts,true),N=F.length;let hit=null;
    for(let i=0;i<N-3&&!hit;i++)for(let j=N-2;j>i+1;j--){const a=F[i],b=F[i+1],c=F[j],d=F[j+1],D=(b.x-a.x)*(d.y-c.y)-(b.y-a.y)*(d.x-c.x);if(Math.abs(D)<1e-12)continue;const s=((c.x-a.x)*(d.y-c.y)-(c.y-a.y)*(d.x-c.x))/D,u=((c.x-a.x)*(b.y-a.y)-(c.y-a.y)*(b.x-a.x))/D;if(s<=1e-6||s>=1-1e-6||u<=1e-6||u>=1-1e-6)continue;
      const o=(p,q,k)=>p.e+p.t+((q.e+q.t)-(p.e+p.t))*k;hit={a:o(a,b,s),b:o(c,d,u),x:a.x+(b.x-a.x)*s,y:a.y+(b.y-a.y)*s};break}
    if(!hit)return pts;const A=G.subPath(pts,0,hit.a),B=G.subPath(pts,hit.b,pts.length-1);if(!A||!B)return pts;const m=A[A.length-1];m.x=hit.x;m.y=hit.y;m.smooth=false;delete m.ho;if(B[0].ho)m.ho=B[0].ho;pts=[...A,...B.slice(1)]}return pts};
/* 切る線の端をそのままの向きに伸ばす。端がパーツの内側なら外周を越える所まで（full）、外周のすぐそば（near cm）なら少しだけ */
G.pathReach=(pc,L,full,near)=>{const fl=G.flat(pc.pts),R=L.map(q=>({...q})),big=1e4;
  const one=end=>{const F=G.flat(R,true);if(F.length<2)return;if(end)F.reverse();const p=F[0];let q=F[1];for(const f of F){if(G.dist(f,p)>1e-3){q=f;break}}
    const l=G.dist(p,q);if(l<1e-9)return;const dx=(p.x-q.x)/l,dy=(p.y-q.y)/l,ne=G.nearestAnchorEdge(pc,p.x,p.y),on=ne&&ne.d<=near,ins=G.inside(fl,p.x,p.y);let d=0;
    /* full==='near'：線の先でいちばん近い辺へ向けて伸ばす */if(ins&&full==='near'&&ne&&ne.d>near){/* 後ろへ折り返すと細い切れ端になるので、線の進む側にある所から選ぶ */let B=null;fl.forEach((u,i)=>{const w=fl[(i+1)%fl.length],m=Math.max(1,Math.ceil(G.dist(u,w)*2)),t=c=>{const vx=c.x-p.x,vy=c.y-p.y,h=Math.hypot(vx,vy);if(h>1e-6&&vx*dx+vy*dy>=h*.25&&(!B||h<B.h))B={x:c.x,y:c.y,h}};t(G.proj(u,w,p.x,p.y));for(let k=0;k<m;k++)t({x:u.x+(w.x-u.x)*k/m,y:u.y+(w.y-u.y)*k/m})});if(!B)return;const k=(B.h+.5)/B.h,X={x:p.x+(B.x-p.x)*k,y:p.y+(B.y-p.y)*k};delete R[end?R.length-1:0][end?'ho':'hi'];end?R.push(X):R.unshift(X);return}
    if(ins&&(full||on)){const h=G.lineHits(pc,p,{x:p.x+dx,y:p.y+dy}).filter(h=>h.u>-1e-6)[0];if(!h)return;if(!full&&h.u>near*4)return;d=h.u+.5}else if(on)d=.5;
    if(!d||d>big)return;const X={x:p.x+dx*d,y:p.y+dy*d},i=end?R.length-1:0,j=end?i-1:1,ki=end?'hi':'ho',kj=end?'ho':'hi';
    /* まっすぐな線なら端の点を動かすだけ、カーブなら先にまっすぐな線を足す */if(!R[i][ki]&&!R[j][kj]){R[i].x=X.x;R[i].y=X.y}else{delete R[i][end?'ho':'hi'];end?R.push(X):R.unshift(X)}};
  one(0);one(1);return R};
/* 切る線 L（パーツの座標）が pc を横切っている区間：[{a,b,m}]（a,b＝交点、m＝区間の途中の点） */
G.cutSpans=(pc,L)=>{const H=G.pathHits(pc,L),fl=G.flat(pc.pts),out=[];for(let i=0;i<H.length-1;i++){const a=H[i],b=H[i+1];let m=null;for(const f of [.5,.3,.7]){const o=a.ord+(b.ord-a.ord)*f,e=Math.min(L.length-2,Math.floor(o)),q=G.ptAt(L,e,o-e);if(!G.inside(fl,q.x,q.y)){m=null;break}const ne=G.nearestAnchorEdge(pc,q.x,q.y);if(!m||ne.d>m.d)m={x:q.x,y:q.y,d:ne.d}}if(m&&m.d>.02)out.push({a,b,m})}return out};
G.flatten=pc=>{if(!G.hasCurve(pc.pts))return;const f=[];const n=pc.pts.length;for(let e=0;e<n;e++){const sp=G.segPts(pc.pts,e);sp.forEach((q,i)=>f.push(i===0?{id:pc.pts[e].id,x:q.x,y:q.y}:G.P(q.x,q.y)))}pc.pts=f};
G.transform=(pc,fn,lin)=>{const b=G.bbox(G.flat(pc.pts)),c={x:b.cx,y:b.cy};for(const p of pc.pts){const q=fn(p.x-c.x,p.y-c.y);p.x=q.x+c.x;p.y=q.y+c.y;if(p.hi)p.hi=lin(p.hi);if(p.ho)p.ho=lin(p.ho)}
  for(const l of pc.lines||[])for(const k of ['a','b']){const q=fn(l[k].x-c.x,l[k].y-c.y);l[k]={x:q.x+c.x,y:q.y+c.y}}
  /* ボタンの位置と、ボタンホールの向き */for(const B of pc.buttons||[]){const q=fn(B.x-c.x,B.y-c.y);B.x=+(q.x+c.x).toFixed(3);B.y=+(q.y+c.y).toFixed(3);if(B.kind==='hole'){const a=(+B.rot||0)*Math.PI/180,v=lin({x:Math.cos(a),y:-Math.sin(a)}),r=(+(Math.atan2(-v.y,v.x)*180/Math.PI).toFixed(1)+360)%360;if(r)B.rot=r;else delete B.rot}}
  /* 内部の図形（長方形・楕円・多角形）：中心を動かす。傾きは持てないので、90°のときは幅と高さを入れ替える */if(pc.shapes&&pc.shapes.length){const u=lin({x:1,y:0}),v=lin({x:0,y:1}),sw=Math.abs(u.x)<.01,ku=Math.hypot(u.x,u.y),kv=Math.hypot(v.x,v.y);pc.shapes=pc.shapes.map(h=>{const q=fn(h.x+h.w/2-c.x,h.y+h.h/2-c.y),w=sw?h.h*kv:h.w*ku,H=sw?h.w*ku:h.h*kv;return{...h,x:q.x+c.x-w/2,y:q.y+c.y-H/2,w,h:H}})}};

/* 外周上の位置：アンカー a から順方向に距離 d (cm) → {x,y,nx,ny}（n は外向き法線） */
G.atDist=(pc,a,d)=>{let i0=G.idx(pc,a);if(i0<0)return null;const n=pc.pts.length,ring=[];for(let k=0;k<n;k++)ring.push(...G.segPts(pc.pts,(i0+k)%n));ring.push(pc.pts[i0]);
  const ccw=G.area(G.flat(pc.pts))>0;let acc=0;for(let k=0;k<ring.length-1;k++){const A=ring[k],B=ring[k+1],L=G.dist(A,B);if(acc+L>=d||k===ring.length-2){const t=L?Math.max(0,Math.min(1,(d-acc)/L)):0,tx=(B.x-A.x)/(L||1),ty=(B.y-A.y)/(L||1);
    return{x:A.x+(B.x-A.x)*t,y:A.y+(B.y-A.y)*t,nx:ccw?ty:-ty,ny:ccw?-tx:tx}}acc+=L}return null};
/* 点(x,y)に近い外周の位置を {a,d} で */
G.distOf=(pc,x,y)=>{const q=G.nearestAnchorEdge(pc,x,y);if(!q)return null;const sp=G.segPts(pc.pts,q.e),b=pc.pts[(q.e+1)%pc.pts.length],all=[...sp,{x:b.x,y:b.y,t:1}];let d=0;
  for(let k=0;k<all.length-1;k++){const t1=all[k+1].t??1;if(q.t<=t1){const f=(q.t-all[k].t)/((t1-all[k].t)||1);d+=G.dist(all[k],all[k+1])*Math.max(0,Math.min(1,f));break}d+=G.dist(all[k],all[k+1])}return{a:pc.pts[q.e].id,d,dist:q.d}};
/* グレーディング：サイズごとの差分（p.g[size]={x,y}）を足した型紙 */
G.graded=(pc,size)=>{if(!size)return pc;const has=pc.pts.some(p=>p.g&&p.g[size]);if(!has)return pc;const q={...pc,pts:pc.pts.map(p=>{const g=p.g&&p.g[size];return g?{...p,x:p.x+g.x,y:p.y+g.y}:p})};return q};
/* 自動グレーディング：パーツの中心から、1サイズあたり幅 w cm・丈 h cm ずつ広げる差分を作る */
G.autoGrade=(pc,sizes,base,w,h,rule)=>{const bi=sizes.indexOf(base),b=G.bbox(G.flat(pc.pts));for(const p of pc.pts){p.g={};sizes.forEach((sz,i)=>{const k=i-bi;if(!k)return;const R=rule&&rule[sz],W=R?+R.w:w*k,H=R?+R.h:h*k;
  p.g[sz]={x:+((p.x-b.cx)/(b.w||1)*W).toFixed(2),y:+((p.y-b.y0)/(b.h||1)*H).toFixed(2)}})}};
/* 左右対称の連動：src の形を dst へ（向きが違えば反転して）写す。アンカーの対応表を保つ */
G.linkSync=(src,dst)=>{const mir=!!src.mir!==!!dst.mir,map=dst.lmap||(dst.lmap={}),b0=G.bbox(G.flat(dst.pts));
  const tmp={pts:src.pts.map(p=>{const q={id:p.id,x:p.x,y:p.y};if(p.hi)q.hi={...p.hi};if(p.ho)q.ho={...p.ho};if(p.smooth)q.smooth=true;if(p.g)q.g=JSON.parse(JSON.stringify(p.g));return q}),lines:(src.lines||[]).map(l=>({...l,a:{...l.a},b:{...l.b}}))};
  if(mir){G.mirror(tmp);for(const p of tmp.pts)if(p.g)for(const k in p.g)p.g[k].x=-p.g[k].x}
  const inv={};for(const k in map)inv[map[k]]=k;
  dst.pts=tmp.pts.map(p=>{const id=map[p.id]||(map[p.id]=G.uid('p'));return{...p,id}});
  dst.lines=tmp.lines.map(l=>({...l,id:map[l.id]||(map[l.id]=G.uid('l'))}));
  const b1=G.bbox(G.flat(dst.pts)),dx=b0.cx-b1.cx,dy=b0.cy-b1.cy;if(isFinite(dx)){dst.pts.forEach(p=>{p.x+=dx;p.y+=dy});dst.lines.forEach(l=>{l.a.x+=dx;l.a.y+=dy;l.b.x+=dx;l.b.y+=dy})}
  dst.notches=(src.notches||[]).map(n=>{const q=G.atDist(src,n.a,n.d);if(!q)return null;const r=G.distOf(dst,(mir?-q.x:q.x)+(isFinite(dx)?dx:0),q.y+(isFinite(dy)?dy:0));return r&&{id:map[n.id]||(map[n.id]=G.uid('n')),a:r.a,d:r.d}}).filter(Boolean);
  if(src.exps){const m=L=>L.map(i=>map[i]);dst.exps=src.exps.map(x=>({a:m(x.a),b:m(x.b)}))}else delete dst.exps;
  for(const k of ['fabric','color','print','sa'])dst[k]=src[k];dst.grain=mir?-(src.grain||0):src.grain||0;/* 地の目の線の場所・長さも相方に合わせる */if(src.gs)dst.gs=1;else delete dst.gs;if(src.gl)dst.gl={...src.gl,s:mir?-src.gl.s:src.gl.s};else delete dst.gl};

/* 辺ごとに幅が違う縫い代の外形（P.saE[アンカーid] = その辺の縫い代 cm） */
/* 縫い代の線が自分と交差してできる小さな輪（短い辺・逆向きのハンドルで出る）を切り取る */
G.unloop=Q=>{let A=Q.slice();const X=(a,b,c,d)=>{const r={x:b.x-a.x,y:b.y-a.y},q={x:d.x-c.x,y:d.y-c.y},den=r.x*q.y-r.y*q.x;if(Math.abs(den)<1e-12)return null;const t=((c.x-a.x)*q.y-(c.y-a.y)*q.x)/den,u=((c.x-a.x)*r.y-(c.y-a.y)*r.x)/den;return t>1e-9&&t<1-1e-9&&u>1e-9&&u<1-1e-9?{x:a.x+r.x*t,y:a.y+r.y*t}:null};
  for(let pass=0;pass<40;pass++){let ch=false;const m=A.length;if(m<5)break;const K=Math.min(m-3,Math.max(8,m>>2));
    outer:for(let i=0;i<A.length;i++){const a=A[i],b=A[(i+1)%A.length];for(let k=2;k<=K;k++){const j=(i+k)%A.length;if((j+1)%A.length===i)break;const P=X(a,b,A[j],A[(j+1)%A.length]);if(P){/* i+1..j を交点1つに置き換える */const L=A.length,rm=new Set();for(let t=1;t<=k;t++)rm.add((i+t)%L);const N=[];for(let t=0;t<L;t++){if(t===(i+1)%L)N.push(P);if(!rm.has(t))N.push(A[t])}A=N;ch=true;break outer}}}
    if(!ch)break}return A};
G.saPoly=pc=>{const r=G.saPoly0(pc);return r.length>4?G.unloop(r):r};
G.saPoly0=(pc,info)=>{const base=pc.sa||0,E=pc.saE||{},CC=pc.saC||{};const n=pc.pts.length;if(!Object.keys(E).length&&!Object.keys(CC).length&&!Object.keys(pc.dartCap||{}).length&&!(base>0))return [];/* 縫い代は全部の辺で指定どおりの幅（平行）にする。とがった角は伸ばしすぎずに角を落とす */
  const DC=pc.dartCap||{},P=[],W=[],CT=[],CI=[];for(let e=0;e<n;e++){const w=E[pc.pts[e].id]??base;let f=1;for(const q0 of G.segPts(pc.pts,e)){let q=q0;if(f&&DC[pc.pts[e].id]){const X=G.dartCapPt(pc,pc.pts[e].id,DC[pc.pts[e].id]);if(X)q={...q0,x:X.x,y:X.y}}P.push(q);W.push(w);CT.push(f?CC[pc.pts[e].id]||'':'');CI.push(pc.pts[e].id);f=0}}
  const m=P.length,sg=Math.sign(G.area(P))||1,R=[],drop=new Set();if(W.every(w=>w<=0))return[];
  const line=i=>{const a=P[i],b=P[(i+1)%m],nn=G.nrm(a,b,sg);return{x:a.x+nn.x*W[i],y:a.y+nn.y*W[i],dx:b.x-a.x,dy:b.y-a.y}};
  /* 直角処理：先に縫う辺の延長線が、次に縫う辺の縫い代線（カーブは折れ線）のどの部分と交わるか。鈍い角では角から離れた所で交わるので、その間の点は使わない */
  const reach=(i,one)=>{const p=P[i],A=one?line((i-1+m)%m):line(i),s=one?1:-1,e=one?i:(i-1+m)%m,id=CI[e];for(let k=0;k<m;k++){const j=(e+(one?k:-k)+m)%m;if(CI[j]!==id)break;const L=line(j),den=A.dx*L.dy-A.dy*L.dx;if(Math.abs(den)<1e-9)continue;const t=((L.x-p.x)*L.dy-(L.y-p.y)*L.dx)/den*s,v=((L.x-p.x)*A.dy-(L.y-p.y)*A.dx)/den;if(t>=0&&(one?v<=1:v>=0))return{L,k}}return null};
  for(let i=0;i<m;i++){const out=R[i]=[];let L1=line((i-1+m)%m),L2=line(i);const den=L1.dx*L2.dy-L1.dy*L2.dx;
    if(Math.abs(den)<1e-9){out.push({x:L2.x,y:L2.y});continue}
    if(CT[i]&&(W[i]>0||W[(i-1+m)%m]>0)){const w1=W[(i-1+m)%m],w2=W[i],ty=CT[i]==='sq'?(w1>=w2?'sq1':'sq2'):CT[i]==='mir'?(w1>=w2?'mir1':'mir2'):CT[i],one=ty==='sq1',H=one||ty==='sq2'?reach(i,one):null;if(H){if(one)L2=H.L;else L1=H.L}
      const c=G.saCorner(ty,P[i],L1,L2,ty.startsWith('like')&&G.saMate?G.saMate(pc,CI[i],ty):null,one?w2:w1);if(c){out.push(...c);if(H)for(let k=1;k<=H.k;k++)drop.add((i+(one?k:-k)+m)%m);if(info&&(one||ty==='sq2'))info.push({id:CI[i],one,P:P[i],C:one?c[1]:c[0],T:one?c[0]:c[1]});continue}}
    const t=((L2.x-L1.x)*L2.dy-(L2.y-L1.y)*L2.dx)/den,X=L1.x+L1.dx*t,Y=L1.y+L1.dy*t;
    const lim=2*Math.max(W[i],W[(i-1+m)%m],.01);if(Math.hypot(X-P[i].x,Y-P[i].y)>lim){out.push({x:L1.x+L1.dx,y:L1.y+L1.dy});out.push({x:L2.x,y:L2.y})}else out.push({x:X,y:Y})}return R.flatMap((r,i)=>drop.has(i)?[]:r)};
/* 縫い代の角の処理：L1＝前の辺の縫い代線（a+t·d）、L2＝次の辺の縫い代線。P＝角のアンカー */
G.saCorner=(type,P,L1,L2,mate,wd)=>{const X=(A,ad,B,bd)=>{const den=ad.x*bd.y-ad.y*bd.x;if(Math.abs(den)<1e-9)return null;const t=((B.x-A.x)*bd.y-(B.y-A.y)*bd.x)/den;return{x:A.x+ad.x*t,y:A.y+ad.y*t}};
  const u=v=>{const l=Math.hypot(v.x,v.y)||1;return{x:v.x/l,y:v.y/l}},d1=u({x:L1.dx,y:L1.dy}),d2=u({x:L2.dx,y:L2.dy}),e1={x:L1.x+L1.dx,y:L1.y+L1.dy},s2={x:L2.x,y:L2.y};
  const refl=(q,O,d)=>{const vx=q.x-O.x,vy=q.y-O.y,k=vx*d.x+vy*d.y;return{x:O.x+2*k*d.x-vx,y:O.y+2*k*d.y-vy}};
  if(type==='round'){/* 丸み：角のアンカーを中心に縫い代の幅で弧を描く */const r1=Math.hypot(e1.x-P.x,e1.y-P.y),r2=Math.hypot(s2.x-P.x,s2.y-P.y),a1=Math.atan2(e1.y-P.y,e1.x-P.x),a2=Math.atan2(s2.y-P.y,s2.x-P.x),mv=u({x:e1.x+s2.x-2*P.x,y:e1.y+s2.y-2*P.y});let da=a2-a1;while(da>Math.PI)da-=2*Math.PI;while(da<=-Math.PI)da+=2*Math.PI;const am=a1+da/2;if(Math.cos(am)*mv.x+Math.sin(am)*mv.y<0)da-=Math.sign(da)*2*Math.PI;const N=Math.max(4,Math.ceil(Math.abs(da)/(Math.PI/16))),o=[];for(let k=0;k<=N;k++){const t=k/N,a=a1+da*t,r=r1+(r2-r1)*t;o.push({x:P.x+Math.cos(a)*r,y:P.y+Math.sin(a)*r})}return o}
  if(type==='bevel')return[e1,s2];
  /* 相手と同じ形：縫い合わせる辺で開いた時に、相手のとなりの辺の縫い代と続く形。相手が分からなければ折り返しと同じ */
  if(type==='like1'||type==='like2'){const one=type==='like1';if(!mate)return G.saCorner(one?'mir1':'mir2',P,L1,L2);const b=one?{x:-d1.x,y:-d1.y}:d2,o=one?d2:{x:-d1.x,y:-d1.y},q=one?s2:e1,sg=Math.sign(b.x*o.y-b.y*o.x)||1,rt=(v,a)=>({x:v.x*Math.cos(a)-v.y*Math.sin(a),y:v.x*Math.sin(a)+v.y*Math.cos(a)});
    const cur=Math.acos(Math.max(-1,Math.min(1,b.x*o.x+b.y*o.y))),nn=rt(u({x:q.x-P.x,y:q.y-P.y}),sg*(mate.th-cur)),od=rt(b,sg*mate.th),own=X(q,o,P,b),c=X({x:P.x+nn.x*mate.w,y:P.y+nn.y*mate.w},od,P,b);if(!own||!c)return null;
    const rp=refl({x:c.x+od.x,y:c.y+od.y},P,b),m=X(c,{x:rp.x-c.x,y:rp.y-c.y},one?e1:s2,one?d1:d2);if(!m)return null;const L=Math.hypot(own.x-c.x,own.y-c.y)<.02?[own]:[c,own];return one?[m,...L]:[...L.reverse(),m]}
  /* 本の引き方：でき上がり線の延長と、となりの辺の縫い代線の交点から、直角に引く（鋭い角で伸びすぎる時は下の式） */
  if(type==='sq1'||type==='sq2'){const one=type==='sq1',C=one?X(P,d1,s2,d2):X(P,d2,e1,d1),s=C?(one?1:-1)*((C.x-P.x)*(one?d1:d2).x+(C.y-P.y)*(one?d1:d2).y):-1,q=one?s2:e1,w=wd!=null?wd:Math.hypot(q.x-P.x,q.y-P.y);if(C&&s>=0&&s<=w*2.5){const e=one?e1:s2,t={x:C.x+e.x-P.x,y:C.y+e.y-P.y};return one?[t,C]:[C,t]}}
  if(type==='sq1'){/* 直角（前の辺）：前の辺の縫い代を、前の辺に直角に切る */const s=Math.max(0,(s2.x-P.x)*d1.x+(s2.y-P.y)*d1.y),C={x:P.x+d1.x*s,y:P.y+d1.y*s},q1={x:e1.x+d1.x*s,y:e1.y+d1.y*s},r=X(C,{x:-d1.y,y:d1.x},s2,d2);return r?[q1,r]:null}
  if(type==='sq2'){/* 直角（次の辺）：次の辺の縫い代を、次の辺に直角に切る */const s=Math.max(0,-((e1.x-P.x)*d2.x+(e1.y-P.y)*d2.y)),C={x:P.x-d2.x*s,y:P.y-d2.y*s},q2={x:s2.x-d2.x*s,y:s2.y-d2.y*s},r=X(C,{x:-d2.y,y:d2.x},e1,d1);return r?[r,q2]:null}
  if(type==='mir2'){/* 折り返し（次の辺で折る：裾の三つ折りなど）：前の辺の縫い代線を次の辺で鏡に映す */const m0=X(e1,d1,P,d2);if(!m0)return null;const rp=refl({x:m0.x-d1.x,y:m0.y-d1.y},P,d2),rd=u({x:m0.x-rp.x,y:m0.y-rp.y}),m1=X(m0,rd,s2,d2);return m1?[m0,m1]:null}
  if(type==='mir1'){/* 折り返し（前の辺で折る） */const m0=X(s2,d2,P,d1);if(!m0)return null;const rp=refl({x:m0.x+d2.x,y:m0.y+d2.y},P,d1),rd=u({x:rp.x-m0.x,y:rp.y-m0.y}),m1=X(m0,rd,e1,d1);return m1?[m1,m0]:null}
  return null};
/* プリーツ：辺に等間隔で n 本のタック */
G.pleats=(pc,e,n,w,depth)=>{const out=[];for(let k=0;k<n;k++){const s=G.tuck(pc,e,(k+1)/(n+1),w,depth);s.kind='pleat';out.push(s)}return out};

/* ステッチ線：辺（または内部線）から内側へ off cm の線 */
G.stitchPts=(pc,st)=>{const sp=G.sidePts(pc,st.side);if(!sp||sp.length<2)return null;if(st.side.line||!st.off)return sp.map(p=>({x:p.x,y:p.y}));
  const F=G.flat(pc.pts),out=[];/* 内側の向きは、辺のまん中で1回だけ決める（角の点で調べると外に出ることがある） */let sg=1;{const k=Math.floor((sp.length-1)/2),a=sp[k],b=sp[k+1],L=G.dist(a,b)||1,mx=(a.x+b.x)/2,my=(a.y+b.y)/2,nx=-(b.y-a.y)/L,ny=(b.x-a.x)/L,e=Math.min(.3,Math.max(.05,st.off*.5));if(!G.inside(F,mx+nx*e,my+ny*e))sg=-1}
  for(let i=0;i<sp.length;i++){const a=sp[Math.max(0,i-1)],b=sp[Math.min(sp.length-1,i+1)],L=G.dist(a,b)||1;const nx=-(b.y-a.y)/L*sg,ny=(b.x-a.x)/L*sg;const m=sp[i];out.push({x:m.x+nx*st.off,y:m.y+ny*st.off})}return out};
/* ボタンホール：穴の長さ B.d ＝ ボタンの直径 bd ＋ ボタンの厚み th（＋足したいゆとり ez）。
   穴の両端に＋印、端から off（2mm）の所にボタンの位置の長い線、穴の中心にボタンを点線で書く */
G.holeOf=B=>{const d=B.d||1.5,th=B.th!=null?+B.th:Math.min(.3,d*.2),ez=+B.ez||0;return{bd:B.bd!=null?+B.bd:+Math.max(.1,d-th-ez).toFixed(3),th,ez,off:B.off!=null?+B.off:.2,d}};
G.holeSet=(B,v)=>{const o=Object.assign(G.holeOf(B),v);B.bd=Math.max(.1,+o.bd||0);B.th=Math.max(0,+o.th||0);if(+o.ez)B.ez=+o.ez;else delete B.ez;B.off=Math.max(0,+o.off||0);B.d=+Math.max(.3,B.bd+B.th+(B.ez||0)).toFixed(3);return B};
G.holeMarks=B=>{const o=G.holeOf(B),r=o.d/2,a=(+B.rot||0)*Math.PI/180,T={x:Math.cos(a),y:-Math.sin(a)},at=(u,v)=>({x:B.x+T.x*u-T.y*v,y:B.y+T.y*u+T.x*v}),e=Math.max(.2,Math.min(.35,r*.35)),s=B.fl?-1:1,out=[];
  const ln=(u0,v0,u1,v1,w)=>out.push({pts:[at(u0,v0),at(u1,v1)],w:w||'t',btn:1});
  ln(-r-e,0,r+e,0);ln(-r,0,r,0,'b');ln(-r,-e,-r,e);ln(r,-e,r,e);ln(0,-e*.7,0,e*.7);if(o.off>0&&o.off<o.d)ln(s*(r-o.off),-e*1.9,s*(r-o.off),e*1.9);
  const c=[];for(let i=0;i<=40;i++){const t=Math.PI*i/20;c.push(at(Math.cos(t)*o.bd/2,Math.sin(t)*o.bd/2))}out.push({pts:c,w:'t',d:'thin',btn:1});return out};
window.PS=window.PS||{};PS.G=G;
/* ホイールの種類を見分ける：'pinch'＝トラックパッドのピンチ（ブラウザが Ctrl 付きで送る）、'pad'＝トラックパッドの2本指スクロール、'mouse'＝マウスのホイール。
   一連の動き（0.25 秒以内に続くもの）は最初に決めた種類のまま（途中でマウス扱いに変わってガクッとしないように） */
(()=>{let last=0,kind=null;PS.wheelKind=e=>{if(e.ctrlKey&&!e.metaKey)return 'pinch';const now=performance.now(),cont=now-last<250;last=now;
  let k=e.deltaMode!==0?'mouse':(e.deltaX!==0||(e.wheelDeltaY!==undefined&&e.wheelDeltaY!==0&&Math.abs(e.wheelDeltaY+3*e.deltaY)<1)||(e.wheelDeltaY===undefined&&Math.abs(e.deltaY)<50&&e.deltaY%1!==0))?'pad':'mouse';
  if(cont&&kind==='pad')k='pad';kind=k;return k}})();
})();
