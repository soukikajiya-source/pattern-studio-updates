/* 作図ツール（一覧①）：レングス・合印（ワンクリック／数値）・ノッチの種類・ハンドルライン・フィレット3種・スラント・
   矢印コメント・部品番号・長さ／面積ラベル・寸法線。editor2d の down2 / move2 / up / 描画から呼ばれる */
(()=>{
const G=PS.G,E=PS.editor;
const app=()=>window.__ps&&window.__ps.app;
const I=()=>E._;
const TOOLS=new Set(['pjoin','lentool','notchN','hline','slant','cmt','pnum','lenlab','arealab','dim','notch']);
let D=null,hov=null,pnumN=1,lastTool=null;
const st=()=>app().st;
const px=()=>I().px();
const W=(P,p)=>({x:p.x+P.ox,y:p.y+P.oy});
const fmt=v=>app().fmtL?app().fmtL(v,1):v.toFixed(1)+' cm';
const ap=f=>app().apply(f);
const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const vis=P=>!P.hidden;
/* 辺 i の点列（ワールドではなくパーツ内の座標） */
const edgePts=(P,i)=>{const n=P.pts.length,b=P.pts[(i+1)%n];return[...G.segPts(P.pts,i),{x:b.x,y:b.y}]};
const nEdges=P=>P.open?P.pts.length-1:P.pts.length;
const segD=(p,a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,L=dx*dx+dy*dy||1e-9,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/L));return{d:Math.hypot(a.x+dx*t-p.x,a.y+dy*t-p.y),t}};
/* カーソルに一番近い辺か内部線（10px 以内） */
function findSeg(q,opt){opt=opt||{};const r=(opt.tol||10)*px();let best=null;
  for(const P of st().pieces){if(!vis(P)||(P.locked&&!opt.locked))continue;const l={x:q.x-P.ox,y:q.y-P.oy};
    if(!opt.noEdge)for(let i=0;i<nEdges(P);i++){const sp=edgePts(P,i);for(let k=0;k<sp.length-1;k++){const h=segD(l,sp[k],sp[k+1]);if(h.d<r&&(!best||h.d<best.d))best={P,k:'e',i,d:h.d}}}
    if(!opt.noLine)for(const L of P.lines||[]){if(L.hidden)continue;const h=segD(l,L.a,L.b);if(h.d<r&&(!best||h.d<best.d-1e-6))best={P,k:'l',L,d:h.d,t:h.t}}}
  return best}
const segLenOf=s=>s.k==='e'?G.segLen(s.P,s.i):Math.hypot(s.L.b.x-s.L.a.x,s.L.b.y-s.L.a.y);
const segPoly=s=>s.k==='e'?edgePts(s.P,s.i).map(p=>W(s.P,p)):[W(s.P,s.L.a),W(s.P,s.L.b)];
const polyD=pts=>'M'+pts.map(p=>`${p.x.toFixed(3)} ${p.y.toFixed(3)}`).join('L');
const midOf=pts=>{let L=0;const c=[0];for(let k=1;k<pts.length;k++){L+=Math.hypot(pts[k].x-pts[k-1].x,pts[k].y-pts[k-1].y);c.push(L)}const h=L/2;for(let k=1;k<pts.length;k++)if(c[k]>=h){const t=(h-c[k-1])/((c[k]-c[k-1])||1),a=pts[k-1],b=pts[k];return{x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,tx:(b.x-a.x)/((c[k]-c[k-1])||1),ty:(b.y-a.y)/((c[k]-c[k-1])||1)}}return{x:pts[0].x,y:pts[0].y,tx:1,ty:0}};
/* ===== 合印：辺の上の位置（{a,d}）。端・真ん中に吸い付く。Shift で 1cm 刻み ===== */
function notchAt(q,e){const r=10*px();let best=null;
  for(const P of st().pieces){if(!vis(P)||P.locked||P.kind==='line')continue;const l={x:q.x-P.ox,y:q.y-P.oy},ne=G.nearestAnchorEdge(P,l.x,l.y);if(ne&&ne.d!=null&&ne.d<r&&(!best||ne.d<best.ne.d))best={P,ne,l}}
  if(!best)return null;const {P,ne,l}=best,i=ne.e,L=G.segLen(P,i),r0=G.distOf(P,l.x,l.y);if(!r0)return null;let d=r0.d;const tol=8*px();let snap='';
  if(d<tol){d=0;snap='端'}else if(L-d<tol){d=L;snap='端'}else if(Math.abs(d-L/2)<tol){d=L/2;snap='真ん中'}else if(e&&e.shiftKey)d=Math.round(d);else d=Math.round(d*10)/10;
  return{P,i,a:P.pts[i].id,d,L,snap}}
PS._pairNotch=(...a)=>pairNotch(...a);const NK={'':'I（まっすぐ）',T:'T（横棒つき）',V:'V（三角）',U:'U（切り込み）',sq:'四角（角形の切り込み）',slit2:'二本線',hole:'穴（ドリル）'};
/* ノッチの形を描く（q：辺の上の点・nx,ny：外向き・L：長さ）。合印ツールでも描画でも共通 */
function notchSvg(q,L,k,on,lw,cls,W){const nx=q.nx,ny=q.ny,tx=-ny,ty=nx,w=W>0?W/2:Math.max(.25,L*.35),S=lw;cls=cls||'nt'+(on?' on':'');const ln=(x1,y1,x2,y2)=>`<line class="${cls}" x1="${x1.toFixed(2)}" y1="${y1.toFixed(2)}" x2="${x2.toFixed(2)}" y2="${y2.toFixed(2)}" stroke-width="${S}"/>`;
  const X=(a,b)=>q.x+nx*a+tx*b,Y=(a,b)=>q.y+ny*a+ty*b;
  if(k==='T')return ln(X(-.35,0),Y(-.35,0),X(L,0),Y(L,0))+ln(X(L,-w),Y(L,-w),X(L,w),Y(L,w));
  if(k==='V')return `<path class="${cls}" d="M${X(L,-w)} ${Y(L,-w)}L${X(-.35,0)} ${Y(-.35,0)}L${X(L,w)} ${Y(L,w)}" fill="none" stroke-width="${S}"/>`;
  if(k==='U'){const r=w*.6;return `<path class="${cls}" d="M${X(L,-r)} ${Y(L,-r)}L${X(0,-r)} ${Y(0,-r)}A${r} ${r} 0 0 0 ${X(0,r)} ${Y(0,r)}L${X(L,r)} ${Y(L,r)}" fill="none" stroke-width="${S}"/>`}
  if(k==='sq')return `<path class="${cls}" d="M${X(L,-w)} ${Y(L,-w)}L${X(0,-w)} ${Y(0,-w)}L${X(0,w)} ${Y(0,w)}L${X(L,w)} ${Y(L,w)}" fill="none" stroke-width="${S}"/>`;
  if(k==='slit2'){const g=Math.max(.12,L*.12);return ln(X(-.35,-g),Y(-.35,-g),X(L,-g),Y(L,-g))+ln(X(-.35,g),Y(-.35,g),X(L,g),Y(L,g))}
  if(k==='hole'){const r=.18;return `<circle class="${cls}" cx="${X(-.6,0)}" cy="${Y(-.6,0)}" r="${r}" fill="none" stroke-width="${S}"/>`+ln(X(-.6,-r*1.8),Y(-.6,-r*1.8),X(-.6,r*1.8),Y(-.6,r*1.8))+ln(X(-.6-r*1.8,0),Y(-.6-r*1.8,0),X(-.6+r*1.8,0),Y(-.6+r*1.8,0))}
  return ln(X(-.35,0),Y(-.35,0),X(L,0),Y(L,0))}
function addNotch(P,a,d){const N={id:G.uid('n'),a,d:+(+d).toFixed(2)};if(app().opt.ntK)N.k=app().opt.ntK;(P.notches||(P.notches=[])).push(N);return N}
/* 縫い合わせの相手にも、同じ割合の位置へ対になる合印を入れる（マーベラスと同じ） */
function pairNotch(P,N){const A=app();if(A.opt.ntPair===false)return null;const q=G.atDist(P,N.a,N.d);if(!q)return null;
  for(const m of A.st.seams||[]){for(const [me,ot] of [[m.a,m.b],[m.b,m.a]]){if(!me||!ot)continue;const MP=G.parts(me),OP=G.parts(ot);if(MP.length!==1||OP.length!==1)continue;const ms=MP[0],os=OP[0];if(ms.p!==P.id||ms.line||os.line)continue;
    const sp=G.sidePts(P,ms);if(!sp||sp.length<2)continue;let acc=0,tot=G.polyLen(sp),at=-1;for(let k=0;k<sp.length-1;k++){const pr=G.proj(sp[k],sp[k+1],q.x,q.y);if(pr.d<.05){at=acc+G.dist(sp[k],sp[k+1])*pr.t;break}acc+=G.dist(sp[k],sp[k+1])}if(at<0||tot<1e-6)continue;
    const Q=A.st.pieces.find(x=>x.id===os.p);if(!Q)continue;const op=G.sidePts(Q,os);if(!op||op.length<2)continue;let f=at/tot;const rev=m.rev!=null?m.rev:!!m._rev;if(rev)f=1-f;const L2=G.polyLen(op)*f;let a2=0,pt=op[op.length-1];for(let k=0;k<op.length-1;k++){const l=G.dist(op[k],op[k+1]);if(a2+l>=L2){const t=(L2-a2)/(l||1);pt={x:op[k].x+(op[k+1].x-op[k].x)*t,y:op[k].y+(op[k+1].y-op[k].y)*t};break}a2+=l}
    const r=G.distOf(Q,pt.x,pt.y);if(!r)continue;if((Q.notches||[]).some(n=>n.a===r.a&&Math.abs(n.d-r.d)<.3))continue;const N2={id:G.uid('n'),a:r.a,d:+r.d.toFixed(2),pair:N.id,pp:P.id};if(N.k)N2.k=N.k;(Q.notches||(Q.notches=[])).push(N2);N.pair=N2.id;N.pp=Q.id;return N2}}return null}
/* ===== フィレット3種 ===== */
function filletGeo(P,i,r){const pts=P.pts,n=pts.length,p=pts[i],a=pts[(i-1+n)%n],b=pts[(i+1)%n];if(n<3||p.hi||p.ho)return null;
  const v1={x:a.x-p.x,y:a.y-p.y},v2={x:b.x-p.x,y:b.y-p.y},l1=Math.hypot(v1.x,v1.y),l2=Math.hypot(v2.x,v2.y);if(l1<.01||l2<.01)return null;
  const ang=Math.acos(Math.max(-1,Math.min(1,(v1.x*v2.x+v1.y*v2.y)/(l1*l2))));if(ang>Math.PI*.97||ang<.02)return null;
  const u1={x:v1.x/l1,y:v1.y/l1},u2={x:v2.x/l2,y:v2.y/l2},t=Math.min(r/Math.tan(ang/2),l1*.48,l2*.48),rr=t*Math.tan(ang/2);
  const A={x:p.x+u1.x*t,y:p.y+u1.y*t},B={x:p.x+u2.x*t,y:p.y+u2.y*t},bx=u1.x+u2.x,by=u1.y+u2.y,bl=Math.hypot(bx,by)||1,cd=rr/Math.sin(ang/2),C={x:p.x+bx/bl*cd,y:p.y+by/bl*cd};
  let a0=Math.atan2(A.y-C.y,A.x-C.x),a1=Math.atan2(B.y-C.y,B.x-C.x),da=a1-a0;while(da>Math.PI)da-=2*Math.PI;while(da<-Math.PI)da+=2*Math.PI;
  const m=Math.max(6,Math.ceil(Math.abs(da)/(Math.PI/24))),arc=[];for(let k=0;k<=m;k++){const t2=a0+da*k/m;arc.push({x:+(C.x+rr*Math.cos(t2)).toFixed(3),y:+(C.y+rr*Math.sin(t2)).toFixed(3)})}
  return{A,B,C,rr,arc}}
function addPathLines(P,pts){const pid=G.uid('lp');P.lines=P.lines||[];for(let k=0;k<pts.length-1;k++)P.lines.push({id:G.uid('l'),a:{x:pts[k].x,y:pts[k].y},b:{x:pts[k+1].x,y:pts[k+1].y},path:pid});return pid}
/* mode: del（角を丸める＝外周を変える）/ split（接点に点を足して、円弧を内部線で）/ add（円弧の内部線だけ） */
function fillet(P,i,r,mode){if(mode==='del')return G.cornerCut(P,i,r,'r');const g=filletGeo(P,i,r);if(!g)return false;addPathLines(P,g.arc);
  if(mode==='split'){const p=P.pts[i],A=G.P(+g.A.x.toFixed(3),+g.A.y.toFixed(3)),B=G.P(+g.B.x.toFixed(3),+g.B.y.toFixed(3));P.pts.splice(i,1,A,p,B)}return true}
function filletDlg(P0,i){const A=app();A.dialog('角の丸め（フィレット）',[['m','種類',A.opt.filM||'del',{del:'削除型：外周の角を丸める',split:'分割型：接点に点を足して円弧の線を引く',add:'追加型：円弧の線だけ引く（外周はそのまま）'}],['r','半径 (cm)',A.opt.filR||1]],v=>{const P=I().pc(P0.id);if(!P||!(v.r>0))return;A.opt.filM=v.m;A.opt.filR=+v.r;let ok=false;ap(()=>{ok=fillet(P,i,+v.r,v.m);return ok});if(!ok)A.hint('この角は丸められません（カーブの角・まっすぐな所は不可）')},{any:true})}
/* ===== 部品番号 ===== */
function renumber(){const L=st().pieces.filter(P=>!P.hidden&&P.kind!=='line');const bb=P=>{const b=G.bbox(G.flat(P.pts));return{x:b.x0+P.ox,y:b.y0+P.oy}};
  const rows=L.map(P=>({P,b:bb(P)})).sort((a,b)=>Math.abs(a.b.y-b.b.y)>15?a.b.y-b.b.y:a.b.x-b.b.x);ap(()=>{rows.forEach((o,k)=>o.P.no=k+1);return rows.length>0});return rows.length}
/* ===== ラベル（長さ・面積）と寸法線の位置 ===== */
const pcOf=id=>st().pieces.find(p=>p.id===id);
function labGeo(Lb){const P=pcOf(Lb.p);if(!P||P.hidden)return null;
  if(Lb.k==='area'){const F=G.flat(P.pts),b=G.bbox(F);return{P,x:b.cx+P.ox,y:b.cy+P.oy+(Lb.dy||0),t:'面積 '+(Math.abs(G.area(F))).toFixed(1)+' cm²'}}
  if(Lb.k==='per'){const F=G.flat(P.pts),b=G.bbox(F),n=P.pts.length;let per=0;for(let i=0;i<nEdges(P);i++)per+=G.segLen(P,i);return{P,x:b.cx+P.ox,y:b.cy+P.oy+(Lb.dy||1.6),t:`周囲 ${fmt(per)}・面積 ${(Math.abs(G.area(F))).toFixed(1)} cm²`}}
  if(Lb.k==='cmp'){const Q=pcOf(Lb.p2);if(!Q||Q.hidden)return null;const i=P.pts.findIndex(p=>p.id===Lb.e),j=Q.pts.findIndex(p=>p.id===Lb.e2);if(i<0||j<0)return null;const L1=G.segLen(P,i),L2=G.segLen(Q,j),m1=midOf(edgePts(P,i).map(p=>W(P,p))),m2=midOf(edgePts(Q,j).map(p=>W(Q,p))),d=L1-L2;return{P,x:(m1.x+m2.x)/2,y:(m1.y+m2.y)/2,t:`${fmt(L1)} ↔ ${fmt(L2)}　差 ${d>=0?'+':''}${d.toFixed(2)} cm`,cmp:1,m1,m2,ok:Math.abs(d)<.2}}
  let pts,len;if(Lb.l){const L=(P.lines||[]).find(x=>x.id===Lb.l);if(!L)return null;pts=[W(P,L.a),W(P,L.b)];len=Math.hypot(L.b.x-L.a.x,L.b.y-L.a.y)}
  else{const i=P.pts.findIndex(p=>p.id===Lb.e);if(i<0||i>=nEdges(P))return null;pts=edgePts(P,i).map(p=>W(P,p));len=G.segLen(P,i)}
  const m=midOf(pts),o=(Lb.off??1.2);return{P,x:m.x-m.ty*o,y:m.y+m.tx*o,t:fmt(len),rot:Math.atan2(m.ty,m.tx)*180/Math.PI,pts}}
function refPt(R){if(!R)return null;if(R.p){const P=pcOf(R.p);if(!P)return R.x!=null?{x:R.x,y:R.y}:null;const p=P.pts.find(x=>x.id===R.id);if(p)return W(P,p);if(R.l){const L=(P.lines||[]).find(x=>x.id===R.l);if(L)return W(P,L[R.e||'a'])}}return R.x!=null?{x:R.x,y:R.y}:null}
function dimGeo(Dm,a0,b0){const a=a0||refPt(Dm.a),b=b0||refPt(Dm.b);if(!a||!b)return null;let ux,uy;if(Dm.m==='h'){ux=1;uy=0}else if(Dm.m==='v'){ux=0;uy=1}else{const L=Math.hypot(b.x-a.x,b.y-a.y)||1;ux=(b.x-a.x)/L;uy=(b.y-a.y)/L}
  const nx=-uy,ny=ux,off=Dm.off||0;/* 計る向きに投影した長さ */const len=Math.abs((b.x-a.x)*ux+(b.y-a.y)*uy);
  const pa={x:a.x+nx*off,y:a.y+ny*off},pb0={x:b.x+nx*off,y:b.y+ny*off};/* h/v の時は寸法線をまっすぐにする */let A2=pa,B2=pb0;if(Dm.m==='h'){const y=(Dm.m==='h'?Math.min(a.y,b.y):0)+off;A2={x:a.x,y:Dm.base!=null?Dm.base+off:a.y+off};B2={x:b.x,y:A2.y}}if(Dm.m==='v'){A2={x:a.x+off,y:a.y};B2={x:A2.x,y:b.y}}
  return{a,b,A2,B2,len}}
const snapW=(q,e)=>{const na=I().nearAnchor(q,9);if(na){const P=na.P,p=P.pts[na.i];return{x:p.x+P.ox,y:p.y+P.oy,ref:{p:P.id,id:p.id}}}
  /* 内部線の端 */const r=9*px();for(const P of st().pieces){if(!vis(P))continue;for(const L of P.lines||[])for(const k of ['a','b']){const w=W(P,L[k]);if(Math.hypot(w.x-q.x,w.y-q.y)<r)return{x:w.x,y:w.y,ref:{p:P.id,l:L.id,e:k,x:w.x,y:w.y}}}}
  const s=I().snapPt?I().snapPt(q,e||{}):q;return{x:s.x,y:s.y,ref:{x:+s.x.toFixed(3),y:+s.y.toFixed(3)}}};
/* ===== ヒント ===== */
const HINT={pjoin:'パターン修正（突き合わせ）：くっつける辺をクリック（同じパーツの辺は続けてクリックで足す）→ Enter → 相手の辺をクリック → Enter。1本ずつなら辺→相手の辺のクリックだけですぐくっつきます。くっつけた後 Enter で元の位置に戻す',lentool:'レングス：辺か内部線をクリックで長さを表示・数字で変更（形はそのまま伸び縮み・Altで終点側を固定）',
  notchN:'数値で合印：辺をクリック → 始点／終点／真ん中からの距離と本数を入力',
  notch:'合印：辺の上でクリック（端・真ん中に吸い付く・Shiftで1cm刻み）・プロパティで形（T・V など）を変更',
  hline:'ハンドルライン：ハンドルのあるアンカーをクリックでハンドルの向きに内部線を引く（Altで反対向きにも）',
  slant:'スラント：辺か内部線をクリックでその線が水平になるようパーツを回す（Shiftで垂直）',
  cmt:'矢印コメント：指したい所から文字を置きたい所までドラッグ（Shiftで45°）・クリックだけなら矢印なしのメモ',
  pnum:'部品番号：パーツを順にクリックで 1, 2, 3…（Altクリックで外す・ダブルクリックで1からやり直し）',
  lenlab:'長さラベル：辺か内部線をクリックで長さを表示（形を変えても自動で更新・Altクリックで外す）',
  arealab:'面積ラベル：パーツをクリックで面積を表示（自動で更新・Altクリックで外す）',
  dim:'寸法線：始点 → 終点をクリック → 線を置く位置でクリック（Shiftで水平／垂直・Altクリックで寸法線を消す）'};
/* ===== マウス ===== */
function hitLabel(q){const r=8*px();let best=null;for(const Lb of st().labels||[]){const g=labGeo(Lb);if(!g)continue;const d=Math.hypot(g.x-q.x,g.y-q.y);if(d<r*2.2&&(!best||d<best.d))best={Lb,d}}return best&&best.Lb}
function hitDim(q){const r=8*px();let best=null;for(const Dm of st().dims||[]){const g=dimGeo(Dm);if(!g)continue;const h=segD(q,g.A2,g.B2);if(h.d<r&&(!best||h.d<best.d))best={Dm,d:h.d}}return best&&best.Dm}
function down(e,q,h,tool){if(!TOOLS.has(tool))return false;const A=app();if(tool==='pjoin')return pjDown(e,q);
  if(tool==='notch'){if(h.nt||(PS.editor.nearNotch&&PS.editor.nearNotch(q)))return false;const n=notchAt(q,e);if(!n)return false;let N2=null;ap(()=>{const N=addNotch(n.P,n.a,n.d);N2=pairNotch(n.P,N);A.select({type:'notch',p:n.P.id,n:N.id});return true});A.hint(`合印を入れました（辺の始まりから ${fmt(n.d)}）${N2?'・縫い合わせの相手にも対の合印を入れました':''}`);return true}
  if(tool==='notchN'){const n=notchAt(q,e);if(!n){A.hint(HINT.notchN);return true}const P0=n.P,i=n.i,L=n.L;
    A.dialog(`数値で合印（辺の長さ ${fmt(L)}）`,[['from','基準',A.opt.ntFrom||'s',{s:'始点から',e:'終点から',m:'真ん中から'}],['d','距離 (cm)',A.opt.ntD??1],['n','本数',A.opt.ntN||1],['g','間隔 (cm)',A.opt.ntG??.5]],v=>{const P=I().pc(P0.id);if(!P)return;
      A.opt.ntFrom=v.from;A.opt.ntD=+v.d;A.opt.ntN=Math.max(1,Math.min(20,Math.round(v.n)||1));A.opt.ntG=+v.g;const cnt=A.opt.ntN,ds=[];
      for(let k=0;k<cnt;k++){let d;if(v.from==='s')d=+v.d+k*v.g;else if(v.from==='e')d=L-(+v.d)-k*v.g;else d=L/2+(+v.d)+(k-(cnt-1)/2)*v.g;if(d>=-1e-6&&d<=L+1e-6)ds.push(Math.max(0,Math.min(L,d)))}
      if(!ds.length){A.hint('辺の外になります');return}ap(()=>{let N;for(const d of ds)N=addNotch(P,P.pts[i].id,d);A.select({type:'notch',p:P.id,n:N.id});return true})},{any:true});return true}
  if(tool==='lentool'){const s=findSeg(q);if(!s){A.hint(HINT.lentool);return true}const L0=segLenOf(s),pv=e.altKey?'b':'a',ref={p:s.P.id,k:s.k,i:s.i,l:s.L&&s.L.id};
    A.dialog(`レングス（今の長さ ${fmt(L0)}）`,[['L','新しい長さ (cm)',+L0.toFixed(2)]],v=>{const P=I().pc(ref.p);if(!P||!(v.L>0))return;ap(()=>{if(ref.k==='e')return G.segScale(P,ref.i,+v.L,pv);const Ln=(P.lines||[]).find(x=>x.id===ref.l);if(!Ln)return false;const o=pv==='b'?Ln.b:Ln.a,m=pv==='b'?Ln.a:Ln.b,cur=Math.hypot(m.x-o.x,m.y-o.y)||1,k=+v.L/cur;m.x=+(o.x+(m.x-o.x)*k).toFixed(3);m.y=+(o.y+(m.y-o.y)*k).toFixed(3);return true})});return true}
  if(tool==='hline'){const na=I().nearAnchor(q,9);if(!na){A.hint(HINT.hline);return true}const P=na.P,p=P.pts[na.i];if(!p.hi&&!p.ho){A.hint('このアンカーにはハンドルがありません（曲線の点をクリックしてください）');return true}
    let host=P;if(P.kind==='line'){const hp=I().pieceAt({x:p.x+P.ox,y:p.y+P.oy});host=hp&&hp.kind!=='line'?hp:null}
    const segs=[];for(const hk of ['hi','ho'])if(p[hk]){const hv=p[hk];segs.push([{x:p.x,y:p.y},{x:p.x+hv.x,y:p.y+hv.y}]);if(e.altKey)segs.push([{x:p.x,y:p.y},{x:p.x-hv.x,y:p.y-hv.y}])}
    ap(()=>{if(host){const dx=P.ox-host.ox,dy=P.oy-host.oy;host.lines=host.lines||[];for(const [a,b] of segs)host.lines.push({id:G.uid('l'),a:{x:+(a.x+dx).toFixed(3),y:+(a.y+dy).toFixed(3)},b:{x:+(b.x+dx).toFixed(3),y:+(b.y+dy).toFixed(3)}})}
      else for(const [a,b] of segs){const O=I().mkLineObj([G.P(+(a.x+P.ox).toFixed(3),+(a.y+P.oy).toFixed(3)),G.P(+(b.x+P.ox).toFixed(3),+(b.y+P.oy).toFixed(3))],false,'ハンドルライン');O.ox=0;O.oy=0;st().pieces.push(O)}return true});
    A.hint(`ハンドルラインを${segs.length}本引きました`);return true}
  if(tool==='slant'){const s=findSeg(q);if(!s){A.hint(HINT.slant);return true}const pts=segPoly(s),a=pts[0],b=pts[pts.length-1];let ang=Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI;
    let rot=(e.shiftKey?90:0)-ang;rot=((rot%180)+180)%180;if(rot>90)rot-=180;if(Math.abs(rot)<1e-4){A.hint(e.shiftKey?'もう垂直です':'もう水平です');return true}
    const c=midOf(pts);if(s.P.locked)return true;A.sel={type:'piece',p:s.P.id};E.xRot(rot,{x:c.x,y:c.y});A.select({type:'piece',p:s.P.id});A.hint(`${e.shiftKey?'垂直':'水平'}になるよう ${(-rot).toFixed(1)}° 回しました`);return true}
  if(tool==='cmt'){D={k:'cmt',tip:snapW(q,e),cur:q,tool};return true}
  if(tool==='pnum'){const P=I().pieceAt(q);if(!P||P.kind==='line'){A.hint(HINT.pnum);return true}const now=performance.now();if(D&&D.k==='pnumclk'&&now-D.t<400&&D.p===P.id){pnumN=1;ap(()=>{for(const Q of st().pieces)delete Q.no;return true});A.hint('部品番号を全部外しました。1から振り直せます');D=null;return true}
    D={k:'pnumclk',t:now,p:P.id};if(e.altKey){ap(()=>{delete P.no;return true});return true}const used=new Set(st().pieces.filter(Q=>Q!==P&&Q.no).map(Q=>Q.no));while(used.has(pnumN))pnumN++;const no=pnumN++;ap(()=>{P.no=no;return true});A.hint(`「${P.name}」を ${no} 番にしました（次は ${pnumN} 番）`);return true}
  if(tool==='lenlab'||tool==='arealab'){if(e.altKey){const Lb=hitLabel(q);if(Lb){ap(()=>{st().labels=st().labels.filter(x=>x!==Lb);return true});A.hint('ラベルを外しました')}return true}
    /* 1回目のクリックで表示・2回目で非表示（ラベルそのものをクリックしても消える） */{const Lb=hitLabel(q);if(Lb&&(tool==='lenlab'?Lb.k==='len':Lb.k==='area')){ap(()=>{st().labels=st().labels.filter(x=>x!==Lb);return true});A.hint('ラベルを隠しました（もう一度クリックで表示）');return true}}
    if(tool==='arealab'){const P=I().pieceAt(q);if(!P||P.kind==='line'){A.hint(HINT.arealab);return true}if((st().labels||[]).some(x=>x.k==='area'&&x.p===P.id)){ap(()=>{st().labels=st().labels.filter(x=>!(x.k==='area'&&x.p===P.id));return true});A.hint('面積ラベルを隠しました（もう一度クリックで表示）');return true}ap(()=>{(st().labels||(st().labels=[])).push({id:G.uid('lb'),k:'area',p:P.id});return true});return true}
    const s=findSeg(q);if(!s){A.hint(HINT.lenlab);return true}const Lb={id:G.uid('lb'),k:'len',p:s.P.id};if(s.k==='e')Lb.e=s.P.pts[s.i].id;else Lb.l=s.L.id;
    if((st().labels||[]).some(x=>x.k==='len'&&x.p===Lb.p&&x.e===Lb.e&&x.l===Lb.l)){ap(()=>{st().labels=st().labels.filter(x=>!(x.k==='len'&&x.p===Lb.p&&x.e===Lb.e&&x.l===Lb.l));return true});A.hint('長さラベルを隠しました（もう一度クリックで表示）');return true}ap(()=>{(st().labels||(st().labels=[])).push(Lb);return true});return true}
  if(tool==='dim'){if(e.altKey){const Dm=hitDim(q);if(Dm){ap(()=>{st().dims=st().dims.filter(x=>x!==Dm);return true});A.hint('寸法線を消しました')}return true}
    const p=snapW(q,e);if(!D||D.k!=='dim'){D={k:'dim',a:p,tool};A.hint('寸法線：終点をクリック（Shiftで水平／垂直）');return true}
    if(!D.b){if(Math.hypot(p.x-D.a.x,p.y-D.a.y)<.05)return true;D.b=p;D.m=e.shiftKey?(Math.abs(p.x-D.a.x)>=Math.abs(p.y-D.a.y)?'h':'v'):'al';D.off=0;A.hint('寸法線：線を置く位置でクリック');return true}
    const Dm={id:G.uid('dm'),a:D.a.ref,b:D.b.ref,m:D.m,off:+(D.off||0).toFixed(2)};D=null;ap(()=>{(st().dims||(st().dims=[])).push(Dm);return true});A.hint('寸法線を引きました（形を変えると自動で更新）');return true}
  return false}
function move(e,q){const A=app(),tool=A.tool;if(lastTool!==tool){lastTool=tool;if(D&&D.tool&&D.tool!==tool)D=null;hov=null;if(HINT[tool]&&TOOLS.has(tool))setTimeout(()=>A.hint(HINT[tool]))}
  if(!TOOLS.has(tool)){if(hov){hov=null}return false}
  if(D&&D.k==='cmt'){let c=q;if(e.shiftKey){const dx=q.x-D.tip.x,dy=q.y-D.tip.y,L=Math.hypot(dx,dy),a=Math.round(Math.atan2(dy,dx)/(Math.PI/4))*(Math.PI/4);c={x:D.tip.x+L*Math.cos(a),y:D.tip.y+L*Math.sin(a)}}D.cur=c;I().render();return true}
  if(D&&D.k==='dim'){if(!D.b){D.hb=snapW(q,e);D.hm=e.shiftKey?(Math.abs(D.hb.x-D.a.x)>=Math.abs(D.hb.y-D.a.y)?'h':'v'):'al'}else{const g={m:D.m};let ux,uy;if(D.m==='h'){D.off=q.y-D.a.y}else if(D.m==='v'){D.off=q.x-D.a.x}else{const L=Math.hypot(D.b.x-D.a.x,D.b.y-D.a.y)||1;ux=(D.b.x-D.a.x)/L;uy=(D.b.y-D.a.y)/L;D.off=(q.x-D.a.x)*-uy+(q.y-D.a.y)*ux}}I().render();return true}
  if(tool==='notch'||tool==='notchN'){hov={k:'nt',n:notchAt(q,e)};I().render();return tool==='notchN'}
  if(tool==='lentool'||tool==='slant'||tool==='lenlab'){hov={k:'seg',s:findSeg(q)};I().render();return true}
  if(tool==='hline'){const na=I().nearAnchor(q,9);hov=na?{k:'anc',P:na.P,i:na.i}:null;I().render();return true}
  if(tool==='arealab'||tool==='pnum'){const P=I().pieceAt(q);hov=P&&P.kind!=='line'?{k:'pc',P}:null;I().render();return true}
  if(tool==='dim'||tool==='cmt'){const na=I().nearAnchor(q,9);hov=na?{k:'anc',P:na.P,i:na.i}:null;I().render();return true}
  return false}
function up(e,q){if(!D||D.k!=='cmt')return false;const A=app(),d=D;D=null;const tip=d.tip,at=d.cur||q,far=Math.hypot(at.x-tip.x,at.y-tip.y)>6*px();
  const NT={id:G.uid('tx'),x:+at.x.toFixed(2),y:+at.y.toFixed(2),t:'',s:A.opt.memoS||2,c:A.opt.memoC||'#ffd84d'};if(far)NT.ar={x:+tip.x.toFixed(3),y:+tip.y.toFixed(3)};const L=st().layers&&st().layers[0];if(L)NT.lyr=L.id;I().memoEdit(NT,true);return true}
function key(e){if(pjKey(e))return true;if(e.key==='Escape'&&D){D=null;I().render();app().hint('やめました');return true}return false}
/* ===== 描画 ===== */
function svg(c){const A=app(),S=st(),u=c.u,sw=c.sw,fs=c.fs;let s=pjSvg(c);const tool=A.tool;
  /* 部品番号（丸囲み） */for(const P of S.pieces){if(!P.no||P.hidden||P.kind==='line')continue;const b=G.bbox(G.flat(P.pts)),r=Math.max(1.1,Math.min(3,b.w*.06)),x=b.x0+P.ox+r*1.6,y=b.y0+P.oy+r*1.6;
    s+=`<g class="pno" pointer-events="none"><circle cx="${x}" cy="${y}" r="${r}" fill="#1b1b1b" stroke="#ffd84d" stroke-width="${sw(1.2)}"/><text x="${x}" y="${y+r*.38}" font-size="${(r*1.05).toFixed(3)}" text-anchor="middle" fill="#ffd84d" font-weight="700">${P.no}</text></g>`}
  /* 長さ・面積ラベル */for(const Lb of S.labels||[]){if(A.opt.lblHide)break;if(Lb.k==='cmp'&&A.opt.cmpHide)continue;const g=labGeo(Lb);if(!g)continue;if(g.cmp){s+=`<line x1="${g.m1.x}" y1="${g.m1.y}" x2="${g.m2.x}" y2="${g.m2.y}" stroke="${g.ok?'#2bb673':'#ff5a5a'}" stroke-width="${sw(1)}" stroke-dasharray="${sw(4)} ${sw(3)}"/>`;s+=`<text class="lblL" x="${g.x}" y="${g.y}" font-size="${fs(11)}" text-anchor="middle" dominant-baseline="middle" style="fill:${g.ok?'#2bb673':'#ff5a5a'};font-weight:700">${g.t}</text>`;continue}const f=fs(10.5),rt=g.rot!=null?((g.rot>90||g.rot<-90)?g.rot+180:g.rot):0;
    s+=`<text class="lblL${Lb.k==='area'?' ar':''}" x="${g.x}" y="${g.y}" font-size="${f}" text-anchor="middle" dominant-baseline="middle"${Lb.k==='len'?` transform="rotate(${rt.toFixed(2)} ${g.x} ${g.y})"`:''} pointer-events="none">${esc(g.t)}</text>`}
  /* 寸法線 */const dimS=(g,on)=>{const {a,b,A2,B2,len}=g,dx=B2.x-A2.x,dy=B2.y-A2.y,L=Math.hypot(dx,dy)||1,ux=dx/L,uy=dy/L,ah=2.6*u,aw=1.1*u,mx=(A2.x+B2.x)/2,my=(A2.y+B2.y)/2;let rt=Math.atan2(uy,ux)*180/Math.PI;if(rt>90||rt<-90)rt+=180;
    const arr=(p,sg)=>`<path d="M${p.x} ${p.y}L${p.x+sg*(ux*ah)-uy*aw} ${p.y+sg*(uy*ah)+ux*aw}L${p.x+sg*(ux*ah)+uy*aw} ${p.y+sg*(uy*ah)-ux*aw}Z" class="dimA"/>`;
    return `<g class="dim${on?' on':''}" pointer-events="none"><line x1="${a.x}" y1="${a.y}" x2="${A2.x}" y2="${A2.y}" stroke-width="${sw(.8)}" class="dimE"/><line x1="${b.x}" y1="${b.y}" x2="${B2.x}" y2="${B2.y}" stroke-width="${sw(.8)}" class="dimE"/><line x1="${A2.x}" y1="${A2.y}" x2="${B2.x}" y2="${B2.y}" stroke-width="${sw(1)}" class="dimL"/>${arr(A2,1)}${arr(B2,-1)}<text x="${mx-uy*3*u}" y="${my+ux*3*u-1.2*u}" font-size="${fs(10.5)}" text-anchor="middle" transform="rotate(${rt.toFixed(2)} ${mx-uy*3*u} ${my+ux*3*u-1.2*u})" class="dimT">${esc(fmt(len))}</text></g>`};
  for(const Dm of (A.opt.lblHide?[]:S.dims||[])){const g=dimGeo(Dm);if(g)s+=dimS(g,false)}
  if(D&&D.k==='dim'&&tool==='dim'){const b=D.b||D.hb;if(b){const g=dimGeo({m:D.b?D.m:D.hm,off:D.b?D.off:0},D.a,b);if(g)s+=dimS(g,true)}s+=`<circle cx="${D.a.x}" cy="${D.a.y}" r="${2.4*u}" class="dhov"/>`}
  /* 矢印コメント */for(const T of S.texts||[]){if(!T.ar||T.hidden)continue;const f=T.s||2,ox=T.x+Math.min(f*.8,(String(T.t||'').split('\n')[0].length||1)*f*.45),oy=T.y-f*.35,dx=T.ar.x-ox,dy=T.ar.y-oy,L=Math.hypot(dx,dy)||1,ux=dx/L,uy=dy/L,ah=Math.max(.8,f*.55),aw=ah*.42,ex=T.ar.x-ux*ah,ey=T.ar.y-uy*ah;
    s+=`<g class="cmtA" pointer-events="none" style="--c:${T.c||'#ffd84d'}"><line x1="${ox}" y1="${oy}" x2="${ex}" y2="${ey}" stroke-width="${sw(1.4)}"/><path d="M${T.ar.x} ${T.ar.y}L${ex-uy*aw} ${ey+ux*aw}L${ex+uy*aw} ${ey-ux*aw}Z"/></g>`}
  if(D&&D.k==='cmt'){const a=D.tip,b=D.cur;s+=`<line class="prev" x1="${b.x}" y1="${b.y}" x2="${a.x}" y2="${a.y}" stroke-width="${sw(1.5)}"/><circle cx="${a.x}" cy="${a.y}" r="${2.4*u}" class="dhov"/>`}
  /* ホバー */if(!TOOLS.has(tool))return s;
  if(hov&&hov.k==='seg'&&hov.s){const sg=hov.s,pts=segPoly(sg),m=midOf(pts);s+=`<path class="dhl" d="${polyD(pts)}" fill="none" stroke-width="${sw(3)}"/>`;
    let t=fmt(segLenOf(sg));if(tool==='slant'){const a=pts[0],b=pts[pts.length-1];t=(Math.atan2(-(b.y-a.y),b.x-a.x)*180/Math.PI).toFixed(1)+'°'}s+=`<text class="sgT" x="${m.x+6*u}" y="${m.y-6*u}" font-size="${fs(11)}" font-weight="700">${t}</text>`}
  if(hov&&hov.k==='nt'&&hov.n){const n=hov.n,P=n.P,q=G.atDist(P,n.a,n.d);if(q){const Lh=Math.max(.7,P.sa||0),qq={x:q.x+P.ox,y:q.y+P.oy,nx:q.nx,ny:q.ny};s+=`<g opacity=".85">${notchSvg(qq,Lh,A.opt.ntK||'',true,sw(1.6),'ntpv')}</g><circle cx="${qq.x}" cy="${qq.y}" r="${2.2*u}" class="dhov"/>`;
      s+=`<text class="sgT" x="${qq.x+7*u}" y="${qq.y-7*u}" font-size="${fs(10.5)}" font-weight="700">${n.snap?n.snap+'・':''}始点から ${fmt(n.d)} ／ 終点まで ${fmt(Math.max(0,n.L-n.d))}</text>`}}
  if(hov&&hov.k==='anc'){const P=hov.P,p=P.pts[hov.i];if(p){const x=p.x+P.ox,y=p.y+P.oy;s+=`<circle cx="${x}" cy="${y}" r="${4*u}" class="dhov"/>`;if(tool==='hline')for(const hk of ['hi','ho'])if(p[hk])s+=`<line class="dhl" x1="${x}" y1="${y}" x2="${x+p[hk].x}" y2="${y+p[hk].y}" stroke-width="${sw(2)}"/>`}}
  if(hov&&hov.k==='pc'){const P=hov.P;s+=`<path class="dhl" d="${polyD([...G.flat(P.pts),G.flat(P.pts)[0]].map(p=>W(P,p)))}" fill="none" stroke-width="${sw(2)}"/>`;if(tool==='arealab')s+=`<text class="sgT" x="${E.lastQ.x+8*u}" y="${E.lastQ.y-8*u}" font-size="${fs(11)}" font-weight="700">${Math.abs(G.area(G.flat(P.pts))).toFixed(1)} cm²</text>`;else s+=`<text class="sgT" x="${E.lastQ.x+8*u}" y="${E.lastQ.y-8*u}" font-size="${fs(11)}" font-weight="700">${P.no?P.no+' 番 → ':''}${pnumN} 番</text>`}
  return s}

/* ===== パターン修正（突き合わせ）：1本目の辺→2本目の辺をクリックすると、2本目のパーツが回って1本目の辺にくっつく。
   くっついたまま縫い目をまたぐ線を直して、Enter で元の位置へ戻す（直した形はそのまま）・Esc でこのまま置く ===== */
let PJ=null,PJ2=null,PJdone=null;
/* 辺のリスト（同じパーツの続いた辺）の両端。1本なら辺の両端 */
const pjEnds=s=>{const P=s.P,n=P.pts.length,ids=s.ids||[s.i];let a0=ids[0],a1=ids[0];if(ids.length>1){const S=new Set(ids);a0=ids.find(i=>!S.has((i-1+n)%n));if(a0==null)a0=Math.min(...ids);let k=a0;while(S.has((k+1)%n)&&(k+1)%n!==a0)k=(k+1)%n;a1=k}return[W(P,P.pts[a0]),W(P,P.pts[(a1+1)%n])]};
const pjCen=P=>{const b=G.bbox(G.flat(P.pts));return{x:b.cx+P.ox,y:b.cy+P.oy}};
/* 使い方：①くっつける側の辺をクリック（同じパーツの辺を続けてクリックで何本でも）→ Enter ②相手の辺をクリック（何本でも）→ Enter でくっつく。
   1本ずつでよければ、1本目→相手の辺をクリックですぐくっつく（今までどおり）。くっつけた後に Enter で元の位置へ戻す */
function pjDown(e,q){const A=app(),s=findSeg(q,{noLine:true});
  if(!s){A.hint(PJ2?'相手の辺をクリック（続けてクリックで足す）→ Enter でくっつける':PJ&&PJ.ok?'相手の辺をクリック（続けてクリックで足す）→ Enter でくっつける':PJ?'同じパーツの辺を足す／Enter で決定（相手の辺を直接クリックでもすぐくっつきます）':HINT.pjoin);return true}
  if(!PJ){PJdone=null;PJ={P:s.P,ids:[s.i]};A.hint(`「${s.P.name}」の辺を選びました。同じパーツの辺をクリックで足す → Enter で決定（相手の辺を直接クリックでもすぐくっつきます）`);I().render();return true}
  if(!PJ.ok){if(s.P===PJ.P){const k=PJ.ids.indexOf(s.i);if(k>=0){if(PJ.ids.length>1)PJ.ids.splice(k,1)}else PJ.ids.push(s.i);A.hint(`「${s.P.name}」の辺 ${PJ.ids.length} 本を選んでいます。Enter で決定`);I().render();return true}
    PJ2={P:s.P,ids:[s.i]};return pjJoin(q)}
  if(s.P===PJ.P){A.hint('相手は別のパーツの辺をクリックしてください');return true}
  if(!PJ2||PJ2.P!==s.P){PJ2={P:s.P,ids:[s.i]}}else{const k=PJ2.ids.indexOf(s.i);if(k>=0){if(PJ2.ids.length>1)PJ2.ids.splice(k,1)}else PJ2.ids.push(s.i)}
  PJ2.q=q;A.hint(`相手「${s.P.name}」の辺 ${PJ2.ids.length} 本。Enter でくっつける（Esc でやめる）`);I().render();return true}
function pjJoin(q){const A=app();if(!PJ||!PJ2)return false;q=q||PJ2.q;const s=PJ2;
  const [A0,A1]=pjEnds(PJ),[B0,B1]=pjEnds(s),PB=s.P,ca=pjCen(PJ.P);if(!q)q=B0;
  /* クリックに近い方の端を、相手の辺の同じ側の端に合わせる。向きは、2枚が辺をはさんで反対側に来る方 */
  const side=(p)=>Math.sign((A1.x-A0.x)*(p.y-A0.y)-(A1.y-A0.y)*(p.x-A0.x));
  const near=Math.hypot(q.x-B0.x,q.y-B0.y)<=Math.hypot(q.x-B1.x,q.y-B1.y)?0:1;
  let best=null;for(const rev of [false,true]){const T0=rev?A1:A0,T1=rev?A0:A1;const ang=Math.atan2(T1.y-T0.y,T1.x-T0.x)-Math.atan2(B1.y-B0.y,B1.x-B0.x);const deg=ang*180/Math.PI;
    const piv=near?B1:B0,tgt=near?T1:T0;const c=pjCen(PB),co=Math.cos(ang),si=Math.sin(ang);const rc={x:piv.x+(c.x-piv.x)*co-(c.y-piv.y)*si+tgt.x-piv.x,y:piv.y+(c.x-piv.x)*si+(c.y-piv.y)*co+tgt.y-piv.y};
    const ok=side(rc)!==side(ca);if(!best||(ok&&!best.ok))best={deg,piv,tgt,ok}}
  const orig=JSON.parse(JSON.stringify(PB));ap(()=>{I().rotPiece?I().rotPiece(PB,orig,best.piv,best.deg):E.rotPiece(PB,orig,best.piv,best.deg);PB.ox+=best.tgt.x-best.piv.x;PB.oy+=best.tgt.y-best.piv.y;A.select({type:'piece',p:PB.id});return true});
  PJdone={id:PB.id,deg:best.deg,piv:best.piv,tgt:best.tgt,a:{p:PJ.P.id,i:PJ.ids[0],ids:PJ.ids.slice()}};PJ=null;PJ2=null;
  A.hint(`「${PB.name}」をくっつけました。縫い目をまたぐ線をそのまま直せます。Enter で元の位置に戻す（直した形はそのまま）・Esc でこのまま置く`);I().render();return true}
function pjBack(){const A=app(),d=PJdone;if(!d)return false;const P=I().pc(d.id);PJdone=null;if(!P)return true;const orig=JSON.parse(JSON.stringify(P));
  ap(()=>{E.rotPiece(P,orig,d.tgt,-d.deg);P.ox-=d.tgt.x-d.piv.x;P.oy-=d.tgt.y-d.piv.y;return true});A.hint('元の位置に戻しました');return true}
function pjKey(e){if(app().tool!=='pjoin')return false;if(e.key==='Escape'){if(PJ){PJ=null;PJ2=null;I().render();app().hint('やめました');return true}if(PJdone){PJdone=null;app().hint('このまま置きました');return true}}
  if(e.key==='Enter'&&!e.target.matches('input,textarea,select')){if(PJ&&!PJ.ok){e.preventDefault();PJ.ok=true;app().hint(`くっつける側の辺 ${PJ.ids.length} 本を決めました。次に相手の辺をクリック（続けてクリックで足す）→ Enter`);I().render();return true}if(PJ&&PJ2){e.preventDefault();return pjJoin()}if(PJdone){e.preventDefault();return pjBack()}}return false}
function pjSvg(c){if(app().tool!=='pjoin')return'';let s='';const mk=(P,i,col)=>{const [a,b]=pjEnds({P,i});return`<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${col}" stroke-opacity=".3" stroke-width="${c.sw(9)}" stroke-linecap="round" pointer-events="none"/><line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${col}" stroke-width="${c.sw(3)}" stroke-linecap="round" pointer-events="none"/>`};
  if(PJ){const P=I().pc(PJ.P.id);if(P)for(const i of PJ.ids)if(i<P.pts.length)s+=mk(P,i,'#ffb84d')}if(PJ2){const P=I().pc(PJ2.P.id);if(P)for(const i of PJ2.ids)if(i<P.pts.length)s+=mk(P,i,'#7dde6b')}if(PJdone){const P=I().pc(PJdone.a.p);if(P)for(const i of PJdone.a.ids||[PJdone.a.i])if(i<P.pts.length)s+=mk(P,i,'#5bc0ff')}return s}
PS.draft={TOOLS,down,move,up,key,svg,notchSvg,NK,fillet,filletDlg,renumber,HINT,labGeo,dimGeo,reset:()=>{D=null;hov=null;pnumN=1},pjBack:()=>pjBack(),pjHas:()=>!!PJdone,findSeg:(q,o)=>findSeg(q,o)};
})();
