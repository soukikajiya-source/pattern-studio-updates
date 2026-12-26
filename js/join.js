/* パーツどうしの吸着：動かしているパーツのアンカー・辺が、別のパーツのアンカー・辺に近づいたら、すき間なしでぴったり止める（マーベラス・パターンCADと同じ）。
   計算だけをここに置き、ドラッグの処理（editor2d.js）から呼ぶ。座標はすべて図面の単位（cm） */
window.PS=window.PS||{};
(()=>{const G=PS.G;
const HOLD=1.35;/* いちど吸い付いたら、範囲の 1.35 倍はなれるまで外れない（境目でカタカタしないように） */
const PAR=Math.sin(2*Math.PI/180);/* 「平行な辺」とみなす角度の差（2°まで） */
/* パーツの外周を、アンカーと線分の一覧にする。c＝曲線の一部（平行の判定には使わない） */
const shape=(P,ox,oy)=>{const n=P.pts.length,op=P.open||G.isLine(P),A=P.pts.map((p,i)=>({x:p.x+ox,y:p.y+oy,k:P.id+'.'+(p.id||i)})),S=[];
  for(let i=0;i<(op?n-1:n);i++){const a=P.pts[i],b=P.pts[(i+1)%n],c=!!G.curve(a,b),L=[...G.segPts(P.pts,i),b];
    for(let j=0;j+1<L.length;j++){const x=L[j].x+ox,y=L[j].y+oy,dx=L[j+1].x-L[j].x,dy=L[j+1].y-L[j].y,l=Math.hypot(dx,dy);if(l>1e-6)S.push({x,y,ux:dx/l,uy:dy/l,l,c,k:P.id+':'+i})}}
  let x0=1/0,y0=1/0,x1=-1/0,y1=-1/0;for(const p of [...A,...S]){x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);y0=Math.min(y0,p.y);y1=Math.max(y1,p.y)}
  return{A,S,x0,y0,x1,y1}};
/* 平行な2本の辺：重なっている区間 [t0,t1]（相手 s にそった長さ）と、その両端のすき間（相手の法線の向き）。重なりがなければ null */
const pair=(m,s,dx,dy,min,cv)=>{if((!cv&&(m.c||s.c))||Math.abs(m.ux*s.uy-m.uy*s.ux)>PAR)return null;
  const nx=-s.uy,ny=s.ux,ax=m.x+dx-s.x,ay=m.y+dy-s.y,ta=ax*s.ux+ay*s.uy,oa=ax*nx+ay*ny,ct=m.ux*s.ux+m.uy*s.uy,sn=m.ux*nx+m.uy*ny,tb=ta+m.l*ct,t0=Math.max(0,Math.min(ta,tb)),t1=Math.min(s.l,Math.max(ta,tb));
  if(t1-t0<min)return null;const at=t=>oa+(t-ta)/ct*sn;return{t0,t1,o0:at(t0),o1:at(t1),nx,ny}};
/* 動かし始めの位置の一覧 mv:[{Q,x,y}] */
const begin=mv=>({M:mv.map(m=>shape(m.Q,m.x,m.y)),held:''});
/* J＝begin の結果、st＝相手のパーツ、(dx,dy)＝カーソルどおりの移動量、(bx,by)＝ほかの吸い付きを済ませた移動量、R＝吸い付く距離、
   dir＝向きを決めて動かしている時（Shift）の単位ベクトル、fresh＝新しく吸い付いてよいか（速く動かしている間は false）、pt＝アンカー、eg＝辺。
   戻り値 {x,y,k}＝合わせたあとの移動量と種類 */
const find=(J,st,dx,dy,bx,by,o)=>{const{R,dir,fresh,pt,eg}=o,R2=R*HOLD,held=J.held;J.held='';
  const near=(m,s)=>m.x0+dx<=s.x1+R2&&m.x1+dx>=s.x0-R2&&m.y0+dy<=s.y1+R2&&m.y1+dy>=s.y0-R2,N=[];
  const T=st.filter(Q=>!Q.hidden&&!Q.host&&Q.pts.length).map(Q=>shape(Q,Q.ox,Q.oy));for(const m of J.M)for(const s of T)if(near(m,s))N.push([m,s]);
  if(!N.length)return null;
  /* 吸い付いている相手は近く見なして、はなれにくくする */const eff=(d,k)=>k===held?d/HOLD:fresh?d:1/0;
  if(pt){let b=null;for(const[m,s]of N)for(const a of m.A)for(const q of s.A){const x=q.x-a.x-dx,y=q.y-a.y-dy;if(Math.abs(x)>R2||Math.abs(y)>R2)continue;if(dir&&Math.abs(x*dir.y-y*dir.x)>1e-3)continue;
      const k='a'+a.k+'|'+q.k,d=eff(Math.hypot(x,y),k);if(d<R&&(!b||d<b.d))b={d,x,y,k}}
    if(b){J.held=b.k;return{x:dx+b.x,y:dy+b.y,k:'pt'}}}
  if(!eg)return null;
  /* 線の条件：法線 n の向きに o だけ動かすと、くっつく。平行な辺どうしを先に、次に「アンカーが線の上」 */const C=[];
  const add=(rk,nx,ny,g,k)=>{const d=eff(Math.abs(g),k);if(d<R)C.push({rk,nx,ny,g,k,d})};
  for(const[m,s]of N){for(const a of m.S)for(const b of s.S){const p=pair(a,b,dx,dy,R*.2);if(p)add(0,p.nx,p.ny,Math.abs(p.o0)<=Math.abs(p.o1)?-p.o0:-p.o1,'e'+a.k+'|'+b.k)}
    const on=(p,q,g,sg,k)=>{const x=p.x-g.x+q.x,y=p.y-g.y+q.y,t=x*g.ux+y*g.uy;if(t<0||t>g.l)return;add(1,-g.uy,g.ux,-sg*(-x*g.uy+y*g.ux),k)};
    for(const a of m.A)for(const b of s.S)on(a,{x:dx,y:dy},b,1,'p'+a.k+'|'+b.k);for(const a of s.A)for(const b of m.S)on(a,{x:-dx,y:-dy},b,-1,'q'+a.k+'|'+b.k)}
  if(!C.length)return null;C.sort((a,b)=>a.rk-b.rk||a.d-b.d);const c=C[0];
  if(dir){for(const e of C){const v=dir.x*e.nx+dir.y*e.ny;if(Math.abs(v)<.05)continue;const t=e.g/v;if(Math.abs(t)>R2*1.5)continue;J.held=e.k;return{x:dx+dir.x*t,y:dy+dir.y*t,k:'eg'}}return null}
  J.held=c.k;
  /* 向きのちがう辺にも同時に近ければ、両方にくっつける（角にはまる） */for(const e of C){const v=c.nx*e.ny-c.ny*e.nx;if(Math.abs(v)<.3)continue;const x=(c.g*e.ny-e.g*c.ny)/v,y=(c.nx*e.g-e.nx*c.g)/v;if(Math.hypot(x,y)<R*1.5)return{x:dx+x,y:dy+y,k:'eg'}}
  /* 線にそった向きは自由（ほかの吸い付きの結果をそのまま使う） */const g=c.g-(c.nx*(bx-dx)+c.ny*(by-dy));return{x:bx+c.nx*g,y:by+c.ny*g,k:'eg'}};
/* いまくっついている所（表示用）：重なったアンカーと、くっついた辺の区間 */
const touch=(J,st,dx,dy)=>{const e=2e-3,P=[],L=[],T=st.filter(Q=>!Q.hidden&&!Q.host&&Q.pts.length).map(Q=>shape(Q,Q.ox,Q.oy));
  for(const m of J.M)for(const s of T){if(m.x0+dx>s.x1+e||m.x1+dx<s.x0-e||m.y0+dy>s.y1+e||m.y1+dy<s.y0-e)continue;
    for(const a of m.A){const x=a.x+dx,y=a.y+dy;let h=0;for(const q of s.A)if(Math.hypot(q.x-x,q.y-y)<e){P.push({x,y,a:1});h=1;break}
      if(!h)for(const g of s.S){const u=x-g.x,v=y-g.y,t=u*g.ux+v*g.uy;if(t>=0&&t<=g.l&&Math.abs(v*g.ux-u*g.uy)<e){P.push({x,y});break}}}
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
PS.join={begin,find,touch,gap,DEF:10,tol:o=>Math.max(1,Math.min(60,+o.joinTol||10))};
})();
