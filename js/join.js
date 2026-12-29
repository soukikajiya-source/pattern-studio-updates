/* 重なった時の引っかかり：動かしている物の線・点が、別の線・点に重なった瞬間に少しだけ止まり、もう少し引っぱると抜けてふつうに動く。近づいただけでは引き寄せない。
   計算だけをここに置き、ドラッグの処理（editor2d.js）から呼ぶ。座標はすべて図面の単位（cm） */
window.PS=window.PS||{};
(()=>{const G=PS.G;
const PAR=Math.sin(2*Math.PI/180);/* 「平行な辺」とみなす角度の差（2°まで） */
/* パーツの外周を、アンカーと線分の一覧にする。c＝曲線の一部（平行の判定には使わない） */
const shape=(P,ox,oy)=>{const n=P.pts.length,op=P.open||G.isLine(P),A=P.pts.map((p,i)=>({x:p.x+ox,y:p.y+oy,k:P.id+'.'+(p.id||i)})),S=[];
  for(let i=0;i<(op?n-1:n);i++){const a=P.pts[i],b=P.pts[(i+1)%n],c=!!G.curve(a,b),L=[...G.segPts(P.pts,i),b];
    for(let j=0;j+1<L.length;j++){const x=L[j].x+ox,y=L[j].y+oy,dx=L[j+1].x-L[j].x,dy=L[j+1].y-L[j].y,l=Math.hypot(dx,dy);if(l>1e-6)S.push({x,y,ux:dx/l,uy:dy/l,l,c,k:P.id+':'+i})}}
  let x0=1/0,y0=1/0,x1=-1/0,y1=-1/0;for(const p of [...A,...S]){x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);y0=Math.min(y0,p.y);y1=Math.max(y1,p.y)}
  return{A,S,/* 中心（囲みの形だけ） */C:!op&&n>2?[{x:(x0+x1)/2,y:(y0+y1)/2}]:[],x0,y0,x1,y1}};
/* 動かしている物全体の中心（画面の中心の印と同じ所） */
const mid=M=>{const L=M.filter(m=>m.S.length&&!m.S[0].inf);if(!L.length)return null;const x=(Math.min(...L.map(m=>m.x0))+Math.max(...L.map(m=>m.x1)))/2,y=(Math.min(...L.map(m=>m.y0))+Math.max(...L.map(m=>m.y1)))/2;return L.some(m=>m.C.some(c=>Math.hypot(c.x-x,c.y-y)<1e-6))?null:{A:[],S:[],C:[{x,y}],x0:x,y0:y,x1:x,y1:y}};
/* 定規のガイド（縦・横・斜め）：端のない1本の線。(x,y) を通って (dx,dy) の向き */
const FAR=1e5,ray=(x,y,dx,dy)=>{const X=x-dx*FAR,Y=y-dy*FAR,Z=x+dx*FAR,W=y+dy*FAR;return{A:[],C:[],S:[{x:X,y:Y,ux:dx,uy:dy,l:2*FAR,c:false,inf:1,k:''}],x0:Math.min(X,Z),y0:Math.min(Y,W),x1:Math.max(X,Z),y1:Math.max(Y,W)}};
/* 平行な2本の辺：重なっている区間 [t0,t1]（相手 s にそった長さ）と、その両端のすき間（相手の法線の向き）。重なりがなければ null */
const pair=(m,s,dx,dy,min,cv)=>{if((!cv&&(m.c||s.c))||Math.abs(m.ux*s.uy-m.uy*s.ux)>(m.inf||s.inf?1e-5:PAR))return null;
  const nx=-s.uy,ny=s.ux,ax=m.x+dx-s.x,ay=m.y+dy-s.y,ta=ax*s.ux+ay*s.uy,oa=ax*nx+ay*ny,ct=m.ux*s.ux+m.uy*s.uy,sn=m.ux*nx+m.uy*ny,tb=ta+m.l*ct,t0=Math.max(0,Math.min(ta,tb)),t1=Math.min(s.l,Math.max(ta,tb));
  if(t1-t0<min)return null;const at=t=>oa+(t-ta)/ct*sn;return{t0,t1,o0:at(t0),o1:at(t1),nx,ny}};
/* J.M＝動かしている物の形（動かし始めの位置）、T＝止まる相手の形。どちらも shape か ray で作った一覧で、パーツ・内部線・内部の図形・ガイドを区別しない */
/* 動かしている物の辺・アンカーが、相手の辺・アンカーに重なる条件の一覧（(dx,dy) だけ動かした今の位置から見て、R 以内の物）。
   点：{p:1,x,y}＝あと (x,y) 動くと重なる。線：{nx,ny,g}＝法線 n の向きにあと g 動くと重なる。rk＝優先順（小さいほど先）、w＝止まる強さの割合 */
const list=(J,T,dx,dy,R,pt,eg)=>{const C=[];
  for(const m of J.M)for(const s of T){if(m.x0+dx>s.x1+R||m.x1+dx<s.x0-R||m.y0+dy>s.y1+R||m.y1+dy<s.y0-R)continue;
    if(pt)for(const a of m.A)for(const q of s.A){const x=q.x-a.x-dx,y=q.y-a.y-dy;if(Math.abs(x)<R&&Math.abs(y)<R)C.push({p:1,x,y,rk:0,w:1,jn:'pt'})}
    /* 中心とアンカー・中心と中心 */if(pt){const cp=(a,q)=>{const x=q.x-a.x-dx,y=q.y-a.y-dy;if(Math.abs(x)<R&&Math.abs(y)<R)C.push({p:1,x,y,rk:.5,w:1,jn:'pt'})};for(const a of m.C)for(const q of [...s.A,...s.C])cp(a,q);for(const a of m.A)for(const q of s.C)cp(a,q)}
    if(!eg)continue;
    for(const a of m.S)for(const b of s.S){const p=pair(a,b,dx,dy,R*.1);if(!p)continue;const o=Math.abs(p.o0)<=Math.abs(p.o1)?p.o0:p.o1;if(Math.abs(o)<R)C.push({nx:p.nx,ny:p.ny,g:-o,rk:1,w:1,jn:'eg'})}
    const on=(x,y,g,sg)=>{const t=x*g.ux+y*g.uy;if(t<-1e-4||t>g.l+1e-4)return;const o=-x*g.uy+y*g.ux;if(Math.abs(o)<R)C.push({nx:-g.uy,ny:g.ux,g:-sg*o,rk:2,w:1,jn:'eg'})};
    for(const a of m.A)for(const b of s.S)on(a.x+dx-b.x,a.y+dy-b.y,b,1);for(const a of s.A)for(const b of m.S)on(a.x-b.x-dx,a.y-b.y-dy,b,-1)}
  return C};
/* 引っかかりの本体。D＝ドラッグ1回分の記憶 {H:今止まっている条件, prev:前のコマの条件, po:前のコマの位置, lag:カーソルとのずれ}、raw＝（ずれを引いた）カーソルの位置、cons＝条件の一覧、
   o＝{u:画面1pxの長さ, S:抜けるまでに引っぱる距離, fresh:新しく止まってよいか（速く動かしている間は止まらない）}。戻り値＝raw からのずらし量。
   touch:{p,l}＝描く道具用。カーソルの先が点の印（p）・線（l）に触れたら止まる。抜けた時はカーソルの位置に戻る（ずれは残さない）
   touch がない時（つかんで動かしている時）は、抜けた時のぶんを lag に入れるので、位置が飛ばず、線のすぐ先にもなめらかに置ける */
const newD=()=>({H:[],prev:[],po:null,lag:{x:0,y:0}});
const detent=(D,raw0,cons,o)=>{const u=o.u,S=o.S,EPS=.6*u,MISS=2.5*u,TC=o.touch;let raw={x:raw0.x,y:raw0.y};
  /* 位置によらない形に直す：点は止まる位置 (X,Y)、線は n・位置＝c */
  for(const c of cons)if(c.p){c.X=raw.x+c.x;c.Y=raw.y+c.y}else{if(c.nx<-1e-9||(Math.abs(c.nx)<=1e-9&&c.ny<0)){c.nx=-c.nx;c.ny=-c.ny;c.g=-c.g}c.c=c.nx*raw.x+c.ny*raw.y+c.g}
  const rem=(h,q)=>h.c-h.nx*q.x-h.ny*q.y;
  const same=(a,b,q,t)=>{if(!a.p!==!b.p)return false;if(a.p)return Math.hypot(a.X-b.X,a.Y-b.Y)<t;const d=a.nx*b.nx+a.ny*b.ny;return Math.abs(d)>.95&&Math.abs(rem(a,q)-Math.sign(d)*rem(b,q))<t};
  const solve=(H,q)=>{if(!H.length)return{x:q.x,y:q.y};const a=H[0];if(a.p)return{x:a.X,y:a.Y};const ga=rem(a,q);if(H.length<2)return{x:q.x+a.nx*ga,y:q.y+a.ny*ga};const b=H[1],gb=rem(b,q),v=a.nx*b.ny-a.ny*b.nx;return{x:q.x+(ga*b.ny-gb*a.ny)/v,y:q.y+(a.nx*gb-b.nx*ga)/v}};
  let H=D.H.map(h=>{let b=null;const at=D.po||raw;for(const c of cons)if(same(h,c,at,h.p?1e-6:u)&&(!b||c.rk<b.rk))b=c;return b||h}),out=solve(H,raw);
  /* 抜ける */
  for(let k=0;k<2;k++){const h=H.find(h=>(h.p?Math.hypot(h.X-raw.x,h.Y-raw.y):Math.abs(rem(h,raw)))>S*h.w);if(!h)break;
    if(h.p){/* 点から抜けても、その点を通る線にそって動いているなら、線には付いたまま */let b=null;for(const c of cons)if(!c.p&&Math.abs(rem(c,out))<.05*u&&Math.abs(rem(c,raw))<=S*c.w*.7&&(!b||c.rk<b.rk||(c.rk===b.rk&&Math.abs(rem(c,raw))<Math.abs(rem(b,raw)))))b=c;H=b?[b]:[]}else H=H.filter(x=>x!==h);
    let vx=TC?0:out.x-raw.x,vy=TC?0:out.y-raw.y;if(H.length){const n=H[0],t=vx*n.nx+vy*n.ny;vx-=t*n.nx;vy-=t*n.ny}raw.x+=vx;raw.y+=vy;D.lag.x-=vx;D.lag.y-=vy;out=solve(H,raw)}
  /* 重なった瞬間に止める：前のコマでは離れていて、今のコマで重なったか通りすぎた物だけ */
  if(o.fresh&&D.po&&!(H[0]&&H[0].p)){const po=D.po,mx=out.x-po.x,my=out.y-po.y,m2=mx*mx+my*my;let P=null;const L=[];
    if(m2>1e-16)for(const c of cons){const w=D.prev.find(x=>same(x,c,out,c.p?1e-6+.02*u:c.cv?1.5*u:.5*u));if(!w)continue;
      if(c.p){const ax=c.X-po.x,ay=c.Y-po.y,d0=Math.hypot(ax,ay);if(d0<=EPS)continue;const t=(ax*mx+ay*my)/m2,d1=Math.hypot(c.X-out.x,c.Y-out.y),ms=Math.abs(ax*my-ay*mx)/Math.sqrt(m2);if(d1<=EPS||(t>0&&t<1&&ms<=(H.length?EPS:MISS)))if(!P||c.rk<P.c.rk||(c.rk===P.c.rk&&ms<P.ms))P={c,ms}}
      else{const a=rem(w,po)*Math.sign(w.nx*c.nx+w.ny*c.ny),b=rem(c,out);if(Math.abs(a)>EPS&&(Math.abs(b)<=EPS||a*b<0))L.push({c,t:Math.abs(b)<=EPS?1:Math.abs(a)/(Math.abs(a)+Math.abs(b))})}}
    if(P){H=[P.c];out=solve(H,raw)}
    else if(L.length){L.sort((a,b)=>a.c.rk-b.c.rk||a.t-b.t);for(const{c}of L){if(H.length>1)break;if(!H.length||Math.abs(H[0].nx*c.ny-H[0].ny*c.nx)>.3)H=[...H,c]}out=solve(H,raw);
      /* 線に止まった所がちょうどアンカーなら（1.5px 以内）、アンカーで止める */for(const c of cons)if(c.p&&Math.hypot(c.X-out.x,c.Y-out.y)<=1.5*u&&Math.hypot(c.X-po.x,c.Y-po.y)>EPS&&H.every(h=>Math.abs(h.c-h.nx*c.X-h.ny*c.Y)<.05*u)){H=[c];out=solve(H,raw);break}}}
  if(TC&&o.fresh){const lim=(t,c)=>Math.min(t,S*c.w*.6);
    /* 点：触れているいちばん近い点。もう点で止まっている時は、はっきり近い別の点だけ */const h=H[0]&&H[0].p?H[0]:null,hd=h?Math.hypot(h.X-raw.x,h.Y-raw.y)*.5:1/0;let b=null,bd=0;for(const c of cons)if(c.p){const d=Math.hypot(c.X-raw.x,c.Y-raw.y);if(d<=lim(TC.p,c)&&d<hd&&(!h||Math.hypot(c.X-h.X,c.Y-h.Y)>1e-6)&&(!b||d<bd-1e-9||(d<=bd+1e-9&&c.rk<b.rk))){b=c;bd=d}}
    if(b){H=[b];out=solve(H,raw)}
    else if(!h&&H.length<2){const L=cons.filter(c=>!c.p&&Math.abs(rem(c,raw))<=lim(TC.l,c)).sort((a,b)=>a.rk-b.rk||Math.abs(rem(a,raw))-Math.abs(rem(b,raw)));for(const c of L){if(H.length>1)break;if(!H.length||Math.abs(H[0].nx*c.ny-H[0].ny*c.nx)>.3)H=[...H,c]}out=solve(H,raw)}}
  D.H=H;D.prev=cons;D.po=out;return{x:out.x-raw0.x,y:out.y-raw0.y}};
/* いまくっついている所（表示用）：重なったアンカーと、くっついた辺の区間 */
const touch=(J,T,dx,dy)=>{const e=2e-3,P=[],L=[];
  for(const m of J.M)for(const s of T){if(m.x0+dx>s.x1+e||m.x1+dx<s.x0-e||m.y0+dy>s.y1+e||m.y1+dy<s.y0-e)continue;
    for(const a of m.A){const x=a.x+dx,y=a.y+dy;let h=0;for(const q of s.A)if(Math.hypot(q.x-x,q.y-y)<e){P.push({x,y,a:1});h=1;break}
      if(!h)for(const g of s.S){const u=x-g.x,v=y-g.y,t=u*g.ux+v*g.uy;if(t>=0&&t<=g.l&&Math.abs(v*g.ux-u*g.uy)<e){P.push({x,y});break}}}
    {const cp=(a,q)=>{const x=a.x+dx,y=a.y+dy;if(Math.hypot(q.x-x,q.y-y)<e&&!P.some(p=>Math.hypot(p.x-x,p.y-y)<e))P.push({x,y,a:1})};for(const a of m.C)for(const q of [...s.A,...s.C])cp(a,q);for(const a of m.A)for(const q of s.C)cp(a,q)}
    for(const q of s.A){if(P.some(p=>Math.hypot(p.x-q.x,p.y-q.y)<e))continue;for(const g of m.S){const u=q.x-g.x-dx,v=q.y-g.y-dy,t=u*g.ux+v*g.uy;if(t>=0&&t<=g.l&&Math.abs(v*g.ux-u*g.uy)<e){P.push({x:q.x,y:q.y});break}}}
    for(const a of m.S)for(const b of s.S){const cv=a.c||b.c,p=pair(a,b,dx,dy,.02,cv);if(p&&Math[cv?'max':'min'](Math.abs(p.o0),Math.abs(p.o1))<e)L.push({x1:b.x+b.ux*p.t0,y1:b.y+b.uy*p.t0,x2:b.x+b.ux*p.t1,y2:b.y+b.uy*p.t1,gap:Math.max(Math.abs(p.o0),Math.abs(p.o1))})}}
  return{P,L}};
/* すき間をなくす：角度がわずかに（2°まで）ちがって、動かすだけではぴったり付かない辺を探す。P を piv のまわりに deg 度回し、(x,y) だけ動かすと、相手の辺にぴったり重なる。
   ei＝右クリックした辺（あればそれだけ）、max＝すき間の上限（cm） */
const gap=(P,st,ei,max=.5)=>{const A=shape(P,P.ox,P.oy),find=S=>{let b=null;for(const Q of st){if(Q===P||Q.hidden||Q.host||!Q.pts.length)continue;const T=shape(Q,Q.ox,Q.oy);if(T.x0>A.x1+max||T.x1<A.x0-max||T.y0>A.y1+max||T.y1<A.y0-max)continue;
    for(const m of S)for(const s of T.S){const p=pair(m,s,0,0,Math.max(.5,Math.min(m.l,s.l)*.2));if(!p)continue;const g=Math.max(Math.abs(p.o0),Math.abs(p.o1));if(g>max||g<1e-4)continue;if(!b||g<b.g)b={g,m,s,p,Q,T}}}return b};
  const b=(ei!=null&&find(A.S.filter(s=>s.k===P.id+':'+ei)))||find(A.S);if(!b)return null;
  const{m,s,p}=b,sg=m.ux*s.ux+m.uy*s.uy<0?-1:1,rad=Math.atan2(sg*(m.ux*s.uy-m.uy*s.ux),sg*(m.ux*s.ux+m.uy*s.uy)),piv={x:m.x,y:m.y},o=(m.x-s.x)*p.nx+(m.y-s.y)*p.ny;let x=-o*p.nx,y=-o*p.ny;
  /* 端のアンカーも 1mm 以内なら、線にそって動かして重ねる */{const t0=(m.x-s.x)*s.ux+(m.y-s.y)*s.uy;let k=null;for(const t of[t0,t0+sg*m.l])for(const e of[0,s.l])if(Math.abs(e-t)<.1&&(k==null||Math.abs(e-t)<Math.abs(k)))k=e-t;if(k!=null){x+=k*s.ux;y+=k*s.uy}}
  return{deg:rad*180/Math.PI,piv,x,y,g:b.g,Q:b.Q}};
PS.join={shape,mid,ray,list,detent,newD,touch,gap,hold:o=>Math.max(1,Math.min(40,+o.holdPx||6))};
})();
