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
const HINT={pjoin:'パターン修正（突き合わせ）：くっつける線（パーツの辺・内部線・ガイド）をクリック → 相手の線をクリックで、相手が動いてくっつきます。何本か続けて選ぶ時は クリックで足す → Enter → 相手 → Enter。くっつけた後 Enter で元の位置に戻す（ほかの作業をした後でも、「↩ 元の位置に戻す」のボタンか右クリックで戻せます）',lentool:'レングス：辺か内部線をクリックで長さを表示・数字で変更（形はそのまま伸び縮み・Altで終点側を固定）',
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
function down(e,q,h,tool){if(tool==='joinT')return jnDown(e,q);if(!TOOLS.has(tool))return false;const A=app();if(tool==='pjoin')return pjDown(e,q);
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
function move(e,q){const A=app(),tool=A.tool;if(lastTool!==tool){lastTool=tool;if(D&&D.tool&&D.tool!==tool)D=null;hov=null;PJ=PJ2=JN=JN2=JNd=JNdone=null;if(HINT[tool]&&TOOLS.has(tool))setTimeout(()=>A.hint(HINT[tool]))}
  if(tool==='pjoin'||tool==='joinT'){/* 乗っている線を光らせる（クリックするとどれが選ばれるか分かるように） */const tg=tool==='pjoin'&&!PJ&&pjTagAt(q),s=tg?null:tool==='pjoin'?pjFind(q):jnFind(q),h=tg?{k:'pjb',m:tg.m}:s&&!s.no?{k:tool==='pjoin'?'pj':'jn',s}:null;if(JSON.stringify(h)!==JSON.stringify(hov)){hov=h;if(tg)A.hint('↩ をクリックすると、くっつける前の元の位置に戻します（直した形はそのまま）');I().render()}return false}
  if(!TOOLS.has(tool)){if(hov){hov=null}return false}
  if(D&&D.k==='cmt'){let c=q;if(e.shiftKey){const dx=q.x-D.tip.x,dy=q.y-D.tip.y,L=Math.hypot(dx,dy),a=Math.round(Math.atan2(dy,dx)/(Math.PI/4))*(Math.PI/4);c={x:D.tip.x+L*Math.cos(a),y:D.tip.y+L*Math.sin(a)}}D.cur=c;I().render();return true}
  if(D&&D.k==='dim'){if(!D.b){D.hb=snapW(q,e);D.hm=e.shiftKey?(Math.abs(D.hb.x-D.a.x)>=Math.abs(D.hb.y-D.a.y)?'h':'v'):'al'}else{const g={m:D.m};let ux,uy;if(D.m==='h'){D.off=q.y-D.a.y}else if(D.m==='v'){D.off=q.x-D.a.x}else{const L=Math.hypot(D.b.x-D.a.x,D.b.y-D.a.y)||1;ux=(D.b.x-D.a.x)/L;uy=(D.b.y-D.a.y)/L;D.off=(q.x-D.a.x)*-uy+(q.y-D.a.y)*ux}}I().render();return true}
  if(tool==='notch'||tool==='notchN'){hov={k:'nt',n:notchAt(q,e)};I().render();return tool==='notchN'}
  if(tool==='lentool'||tool==='slant'||tool==='lenlab'){hov={k:'seg',s:findSeg(q)};I().render();return true}
  if(tool==='hline'){const na=I().nearAnchor(q,9);hov=na?{k:'anc',P:na.P,i:na.i}:null;I().render();return true}
  if(tool==='arealab'||tool==='pnum'){const P=I().pieceAt(q);hov=P&&P.kind!=='line'?{k:'pc',P}:null;I().render();return true}
  if(tool==='dim'||tool==='cmt'){const na=I().nearAnchor(q,9);hov=na?{k:'anc',P:na.P,i:na.i}:null;I().render();return true}
  return false}
function up(e,q){if(JNd)return jnUp(e,q);if(!D||D.k!=='cmt')return false;const A=app(),d=D;D=null;const tip=d.tip,at=d.cur||q,far=Math.hypot(at.x-tip.x,at.y-tip.y)>6*px();
  const NT={id:G.uid('tx'),x:+at.x.toFixed(2),y:+at.y.toFixed(2),t:'',s:A.opt.memoS||2,c:A.opt.memoC||'#ffd84d'};if(far)NT.ar={x:+tip.x.toFixed(3),y:+tip.y.toFixed(3)};const L=st().layers&&(st().layers.find(x=>x.id===(PS.lyActive&&PS.lyActive()))||st().layers[0]);if(L)NT.lyr=L.id;I().memoEdit(NT,true);return true}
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

/* ===== パターン修正（突き合わせ）：1つ目の線→2つ目の線をクリックすると、2つ目が回って1つ目にくっつく。
   線は、パーツの辺・内部線・ガイド（パスのガイドの辺、縦・横・斜めの定規ガイド）のどれでもよい。
   くっついたまま縫い目をまたぐ線を直して、Enter で元の位置へ戻す（直した形はそのまま）・Esc でこのまま置く =====
   項目は {t:'p',p,ids:[辺の番号]}（パーツか線のオブジェクト）／{t:'l',p,l,ids:[内部線の id]}／{t:'g',g,ids:[辺の番号]} */
let PJ=null,PJ2=null,PJdone=null;
const pjPc=id=>st().pieces.find(P=>P.id===id),pjGd=id=>(st().guides||[]).find(g=>g.id===id);
const pjLy=id=>(st().layers||[]).find(L=>L.id===id)||{};
const pjHid=o=>o.hidden||pjLy(o.lyr).hidden,pjLk=o=>o.locked||pjLy(o.lyr).locked;
const pjInf=g=>g.k!=='path';
const pjLine=(P,id)=>(P&&P.lines||[]).find(L=>L.id===id);
const pjGrp=(P,L)=>L.path?P.lines.filter(x=>x.path===L.path):[L];
/* 同じ物か（内部線はつながったパスごとに1つの物） */
const pjSame=(a,b)=>{if(a.t!==b.t)return false;if(a.t==='g')return a.g===b.g;if(a.p!==b.p)return false;if(a.t==='p')return true;const P=pjPc(a.p),A=pjLine(P,a.l),B=pjLine(P,b.l);return!!A&&!!B&&(A===B||!!A.path&&A.path===B.path)};
const pjOk=s=>!!s&&(s.t==='g'?!!pjGd(s.g):!!pjPc(s.p)&&(s.t==='p'?s.ids.every(i=>i<pjPc(s.p).pts.length):s.ids.every(i=>pjLine(pjPc(s.p),i))));
const pjName=s=>{if(s.t==='g')return'ガイド';if(s.t==='l')return'内部線';const P=pjPc(s.p);return P.kind==='line'?'内部線':`「${P.name}」`};
const pjUnit=s=>s.t==='p'&&pjPc(s.p).kind!=='line'?'辺':'線';
/* カーソルに一番近い線（10px 以内）。重なっている時は、細かい物（内部線→ガイド→パーツの辺）を優先 */
function pjFind(q,o){o=o||{};const r=10*px();let best=null;const add=(d,bonus,s)=>{if(d<r&&(!best||d-bonus<best.v))best={v:d-bonus,s}},bl=2*px(),bg=px();
  const segs=(pts,q)=>{let d=1e9;for(let k=0;k<pts.length-1;k++)d=Math.min(d,segD(q,pts[k],pts[k+1]).d);return d};
  for(const P of st().pieces){if(pjHid(P))continue;const l={x:q.x-P.ox,y:q.y-P.oy};for(let i=0;i<nEdges(P);i++)add(segs(edgePts(P,i),l),P.kind==='line'?bl:0,{t:'p',p:P.id,ids:[i]});
    for(const L of P.lines||[])if(!o.noLine&&!pjHid(L))add(segD(l,L.a,L.b).d,bl,{t:'l',p:P.id,l:L.id,ids:[L.id]})}
  if(!o.noGuide&&app().opt.guides!==false)for(const g of st().guides||[]){if(pjHid(g))continue;if(pjInf(g)){const L=E.gLine(g);add(Math.abs((q.x-L.x)*L.dy-(q.y-L.y)*L.dx),bg,{t:'g',g:g.id,ids:[0]})}else for(let i=0;i<(g.closed?g.pts.length:g.pts.length-1);i++)add(segs(edgePts(g,i),q),bg,{t:'g',g:g.id,ids:[i]})}
  return best&&best.s}
/* 選んだ線それぞれの点列（ワールド座標） */
const pjPolys=s=>{if(s.t==='g'){const g=pjGd(s.g);if(pjInf(g)){const L=E.gLine(g),v=E.view,k=v.w+v.h;return[[{x:L.x-L.dx*k,y:L.y-L.dy*k},{x:L.x+L.dx*k,y:L.y+L.dy*k}]]}return s.ids.map(i=>edgePts(g,i))}
  const P=pjPc(s.p);return s.t==='p'?s.ids.map(i=>edgePts(P,i).map(p=>W(P,p))):s.ids.map(i=>{const L=pjLine(P,i);return[W(P,L.a),W(P,L.b)]})};
/* 続いた線のひとつながりの両端。1本なら線の両端 */
const pjRun=(ids,n)=>{if(ids.length<2)return[ids[0],ids[0]];const S=new Set(ids);let a0=ids.find(i=>!S.has((i-1+n)%n));if(a0==null)a0=Math.min(...ids);let k=a0;while(S.has((k+1)%n)&&(k+1)%n!==a0)k=(k+1)%n;return[a0,k]};
/* つながった内部線の両端（1回しか出てこない点）。閉じていれば null */
const lnEnds=ls=>{const E2=[];for(const L of ls)for(const k of['a','b'])E2.push({L,k,x:L[k].x,y:L[k].y});const o=E2.filter(a=>!E2.some(b=>b!==a&&Math.hypot(a.x-b.x,a.y-b.y)<1e-3));return o.length>=2?[o[0],o[o.length-1]]:null};
const pjEnds=s=>{if(s.t==='g'){const g=pjGd(s.g);if(pjInf(g)){const L=E.gLine(g);return[{x:L.x-L.dx*20,y:L.y-L.dy*20},{x:L.x+L.dx*20,y:L.y+L.dy*20}]}const n=g.pts.length,[a,b]=pjRun(s.ids,n),p=g.pts[a],q=g.pts[(b+1)%n];return[{x:p.x,y:p.y},{x:q.x,y:q.y}]}
  const P=pjPc(s.p);if(s.t==='l'){const e=lnEnds(s.ids.map(i=>pjLine(P,i)));if(e)return e.map(p=>W(P,p));const L=pjLine(P,s.ids[0]);return[W(P,L.a),W(P,L.b)]}
  const n=P.pts.length,[a,b]=pjRun(s.ids,n);return[W(P,P.pts[a]),W(P,P.pts[(b+1)%n])]};
/* 物の中心（どちら側に体があるか）。まっすぐな線や定規ガイドには無い */
const pjCen=s=>{if(s.t==='l')return null;if(s.t==='g'){const g=pjGd(s.g);if(pjInf(g))return null;const b=G.bbox(G.flat(g.pts,!g.closed));return{x:b.cx,y:b.cy}}const P=pjPc(s.p),b=G.bbox(G.fl(P));return{x:b.cx+P.ox,y:b.cy+P.oy}};
const pjInfS=s=>s.t==='g'&&pjInf(pjGd(s.g));
const pjMovable=s=>{if(s.t==='g'){const g=pjGd(s.g);return!app().opt.glock&&!pjLk(g)}const P=pjPc(s.p);return!pjLk(P)&&(s.t==='p'||!pjLk(pjLine(P,s.l)))};
const pjToggle=(s,i)=>{const k=s.ids.indexOf(i);if(k>=0){if(s.ids.length>1)s.ids.splice(k,1)}else s.ids.push(i)};
/* 使い方：①くっつける側の線をクリック（同じ物の線を続けてクリックで何本でも）→ Enter ②相手の線をクリック（何本でも）→ Enter でくっつく。
   1本ずつでよければ、1本目→相手の線をクリックですぐくっつく。くっつけた後に Enter で元の位置へ戻す */
function pjDown(e,q){const A=app();if(PJ&&!pjOk(PJ)){PJ=null;PJ2=null}if(PJ2&&!pjOk(PJ2))PJ2=null;{const t=!PJ&&pjTagAt(q);if(t)return pjBack(t.m)}const s=pjFind(q);
  if(!s){A.hint(PJ2||PJ&&PJ.ok?'相手の線をクリック（続けてクリックで足す）→ Enter でくっつける':PJ?'同じ物の線を足す／Enter で決定（相手の線を直接クリックでもすぐくっつきます）':HINT.pjoin);return true}
  if(!PJ){PJdone=null;PJ={...s,q};A.hint(`${pjName(s)}の${pjUnit(s)}を選びました。相手の線（パーツの辺・内部線・ガイド）をクリックするとくっつきます（同じ物の線をクリックで足す → Enter で決定）`);I().render();return true}
  if(!PJ.ok){if(pjSame(s,PJ)){pjToggle(PJ,s.ids[0]);A.hint(`${pjName(PJ)}の${pjUnit(PJ)} ${PJ.ids.length} 本を選んでいます。Enter で決定`);I().render();return true}
    PJ2={...s,q};return pjJoin()}
  if(pjSame(s,PJ)){A.hint('相手は別の物の線をクリックしてください');return true}
  if(!PJ2||!pjSame(PJ2,s))PJ2=s;else pjToggle(PJ2,s.ids[0]);
  PJ2.q=q;A.hint(`相手の${pjName(s)}の${pjUnit(s)} ${PJ2.ids.length} 本。Enter でくっつける（Esc でやめる）`);I().render();return true}
/* 物 s を点 piv のまわりに deg 回して、piv を tgt へ運ぶ */
function pjMove(s,piv,tgt,deg){const A=app(),a=deg*Math.PI/180,co=Math.cos(a),si=Math.sin(a),V=v=>({x:v.x*co-v.y*si,y:v.x*si+v.y*co}),T=p=>{const r=V({x:p.x-piv.x,y:p.y-piv.y});return{x:r.x+tgt.x,y:r.y+tgt.y}};
  if(s.t==='p'){const P=pjPc(s.p);E.rotPiece(P,JSON.parse(JSON.stringify(P)),piv,deg);P.ox+=tgt.x-piv.x;P.oy+=tgt.y-piv.y;A.sel={type:'piece',p:P.id};return}
  if(s.t==='l'){const P=st().pieces.find(P=>pjLine(P,s.l)),grp=pjGrp(P,pjLine(P,s.l));for(const L of grp)for(const k of['a','b']){const p=T(W(P,L[k]));L[k]={...L[k],x:+(p.x-P.ox).toFixed(4),y:+(p.y-P.oy).toFixed(4)}}A.sel={type:'line',p:P.id,l:s.l};E.rehostLines(P,grp);return}
  const g=pjGd(s.g);E.gXf(g,JSON.parse(JSON.stringify(g)),T,V);A.sel={type:'guide',g:g.id}}
function pjJoin(){const A=app();if(!PJ||!PJ2)return false;let a=PJ,b=PJ2;
  /* ふつうは2つ目が動く。2つ目がロック中か、1つ目が「2つ目のパーツの中の線」の時は1つ目を動かす（パーツを動かすと中の線もついて来るため） */
  const inB=b.t==='p'&&a.p===b.p&&a.t==='l'||b.t==='p'&&a.t==='p'&&pjPc(a.p).host===b.p;if(!pjMovable(b)||inB)[a,b]=[b,a];
  if(!pjMovable(b)){A.hint('ロックされているので動かせません（ロックを解除してください）');PJ2=null;I().render();return true}
  const [A0,A1]=pjEnds(a),[B0,B1]=pjEnds(b),LA=Math.hypot(A1.x-A0.x,A1.y-A0.y),LB=Math.hypot(B1.x-B0.x,B1.y-B0.y);if(LA<1e-6||LB<1e-6){A.hint('両端が同じ所にある線は突き合わせできません');PJ2=null;return true}
  /* クリックに近い方の端を、相手の線の同じ側の端に合わせる。向きは、2つが線をはさんで反対側に来る方。どちら側とも言えない線（まっすぐな内部線・定規ガイド）は、回る角度が小さい方 */
  const side=p=>{if(!p)return 0;const d=((A1.x-A0.x)*(p.y-A0.y)-(A1.y-A0.y)*(p.x-A0.x))/LA;return Math.abs(d)<.05?0:Math.sign(d)},on=(p,U,V2,L)=>{const k=((p.x-U.x)*(V2.x-U.x)+(p.y-U.y)*(V2.y-U.y))/(L*L);return{x:U.x+(V2.x-U.x)*k,y:U.y+(V2.y-U.y)*k}};
  const q=b.q||B0,near=Math.hypot(q.x-B0.x,q.y-B0.y)<=Math.hypot(q.x-B1.x,q.y-B1.y)?0:1,sa=side(pjCen(a)),cb=pjCen(b),ia=pjInfS(a),ib=pjInfS(b);
  let best=null;for(const rev of [false,true]){const T0=rev?A1:A0,T1=rev?A0:A1;let deg=(Math.atan2(T1.y-T0.y,T1.x-T0.x)-Math.atan2(B1.y-B0.y,B1.x-B0.x))*180/Math.PI;deg=((deg+540)%360+360)%360-180;const ang=deg*Math.PI/180;
    let piv=near?B1:B0,tgt=near?T1:T0;/* 定規ガイドは端がないので、いちばん近い所へまっすぐ寄せる */if(ib){tgt=ia?A0:tgt;piv=on(tgt,B0,B1,LB)}else if(ia)tgt=on(piv,A0,A1,LA);
    const co=Math.cos(ang),si=Math.sin(ang),rc=cb&&{x:(cb.x-piv.x)*co-(cb.y-piv.y)*si+tgt.x,y:(cb.x-piv.x)*si+(cb.y-piv.y)*co+tgt.y},sb=side(rc),ok=!!sa&&!!sb&&sa!==sb;
    if(!best||(ok&&!best.ok)||(ok===best.ok&&Math.abs(deg)<Math.abs(best.deg)-1e-6))best={deg,piv,tgt,ok}}
  const nm=pjName(b);PJdone={m:{t:b.t,p:b.p,l:b.l,g:b.g},a:{...a,ids:a.ids.slice()}};PJ=null;PJ2=null;
  ap(()=>{PJdone.n=pjMark(b,best);pjMove(b,best.piv,best.tgt,best.deg);return true});
  A.hint(`${nm}をくっつけました。${b.t==='p'?'縫い目をまたぐ線をそのまま直せます。':''}Enter で元の位置に戻す${b.t==='p'?'（直した形はそのまま）':''}・Esc でこのまま置く（あとからでも戻せます）`);I().render();return true}
/* ---- くっつけた物を、ほかの作業をした後でも元の位置へ戻せるようにする ----
   くっつける直前の各点の位置を、動かした物そのもの（パーツ・内部線・ガイド）の pjb に積んでおく（型紙といっしょに保存され、⌘Z でもずれない）。
   {n:通し番号, d:回した角度, p:回す中心（元の位置）, t:その移動先, h:{点の id:[x,y]}} */
const pjObj=m=>{if(m.t==='g')return pjGd(m.g);if(m.t==='p')return pjPc(m.p);for(const P of st().pieces){const L=pjLine(P,m.l);if(L)return L}return null};
const pjKeys=m=>{const o={},r=(k,p)=>{o[k]=[+p.x.toFixed(6),+p.y.toFixed(6)]};if(m.t==='g'){const g=pjGd(m.g);if(pjInf(g)){const L=E.gLine(g);r('a',L);r('b',{x:L.x+L.dx*20,y:L.y+L.dy*20})}else g.pts.forEach((p,i)=>r(p.id||i,p));return o}
  if(m.t==='p'){const P=pjPc(m.p);for(const p of P.pts)r(p.id,W(P,p));return o}
  const P=st().pieces.find(P=>pjLine(P,m.l));for(const L of pjGrp(P,pjLine(P,m.l)))for(const k of['a','b'])r(L.id+k,W(P,L[k]));return o};
const pjAll=()=>{const L=[];for(const P of st().pieces){if(P.pjb)L.push({t:'p',p:P.id});for(const l of P.lines||[])if(l.pjb)L.push({t:'l',p:P.id,l:l.id})}for(const g of st().guides||[])if(g.pjb)L.push({t:'g',g:g.id});return L};
/* まだ戻せる一番新しい記録（点が作り直されて手がかりが2つ未満になった物は戻せない） */
const pjRec=m=>{const o=m&&pjObj(m);if(!o||!(o.pjb||[]).length)return null;const r=o.pjb[o.pjb.length-1],now=pjKeys(m);return Object.keys(r.h).filter(k=>now[k]).length>1?r:null};
function pjMark(b,v){const o=pjObj(b);let n=1;for(const m of pjAll())for(const r of pjObj(m).pjb)n=Math.max(n,r.n+1);const xy=p=>[+p.x.toFixed(6),+p.y.toFixed(6)];
  /* 線は、のっていたパーツの位置も覚える（あとでパーツごと動かしても、パーツの中の元の場所へ戻る） */const P=b.t==='l'?pjPc(b.p):b.t==='p'&&pjPc(o.host),H=P&&{p:P.id,h:pjKeys({t:'p',p:P.id})};
  o.pjb=[...(o.pjb||[]),{n,d:v.deg,p:xy(v.piv),t:xy(v.tgt),h:pjKeys(b),...(H?{o:H}:{})}].slice(-8);return n}
/* 今の位置→元の位置の動かし方。くっつけた後に形を直したり、別の場所へ動かしたり回したりしていても、
   「形が変わっていない点」がいちばん多く元の場所にぴったり重なる動かし方を選ぶ（直した点に引っぱられて傾かない） */
function pjFit(now,home,t0){const L=Object.keys(home).filter(k=>now[k]).map(k=>({c:now[k],h:home[k]}));
  const mk=(c,h,a)=>({piv:{x:c[0],y:c[1]},tgt:{x:h[0],y:h[1]},deg:a*180/Math.PI}),hit=T=>L.filter(({c,h})=>{const q=pjTo(T,c);return Math.hypot(q[0]-h[0],q[1]-h[1])<.05});
  const fit=S=>{const av=(k,i)=>S.reduce((t,o)=>t+o[k][i],0)/S.length,c=[av('c',0),av('c',1)],h=[av('h',0),av('h',1)];let X=0,D2=0;for(const o of S){const cx=o.c[0]-c[0],cy=o.c[1]-c[1],hx=o.h[0]-h[0],hy=o.h[1]-h[1];D2+=cx*hx+cy*hy;X+=cx*hy-cy*hx}return mk(c,h,Math.atan2(X,D2))};
  let bs=t0?hit(t0):[],own=bs.length>0;if(own&&bs.length===L.length)return t0;
  const st0=Math.max(1,Math.ceil(L.length/60)),S=L.filter((_,i)=>i%st0===0);
  for(let i=0;i<S.length;i++)for(let j=i+1;j<S.length;j++){const a=S[i],b=S[j],cx=b.c[0]-a.c[0],cy=b.c[1]-a.c[1],hx=b.h[0]-a.h[0],hy=b.h[1]-a.h[1],lc=Math.hypot(cx,cy);if(lc<.5||Math.abs(lc-Math.hypot(hx,hy))>.02)continue;const s=hit(mk(a.c,a.h,Math.atan2(hy,hx)-Math.atan2(cy,cx)));if(s.length>bs.length){bs=s;own=false}}
  return own?t0:fit(bs.length>1?bs:L)}
/* 動かし方 T（piv を tgt へ運んで deg 回す）で点を動かす */
const pjTo=(T,c)=>{const a=T.deg*Math.PI/180,co=Math.cos(a),si=Math.sin(a),x=c[0]-T.piv.x,y=c[1]-T.piv.y;return[x*co-y*si+T.tgt.x,x*si+y*co+T.tgt.y]};
function pjHome(m,r){const now=pjKeys(m);let home=r.h,still=true;const H=r.o&&pjPc(r.o.p);if(H){const nh=pjKeys({t:'p',p:H.id});if(Object.keys(r.o.h).filter(k=>nh[k]).length>1){const id={piv:{x:0,y:0},tgt:{x:0,y:0},deg:0},T=pjFit(r.o.h,nh,id);if(T!==id){still=false;home={};for(const k in r.h)home[k]=pjTo(T,r.h[k])}}}
  if(m.t==='g'&&pjInf(pjGd(m.g))){/* 定規ガイドは向きの区別がないので、小さく回る方で */const dir=o=>Math.atan2(o.b[1]-o.a[1],o.b[0]-o.a[0]);let d=(dir(home)-dir(now))*180/Math.PI;d=((d+90)%180+180)%180-90;return{piv:{x:now.a[0],y:now.a[1]},tgt:{x:home.a[0],y:home.a[1]},deg:d}}
  return pjFit(now,home,still?{piv:{x:r.t[0],y:r.t[1]},tgt:{x:r.p[0],y:r.p[1]},deg:-r.d}:null)}
/* 元の位置に戻す。何回か続けてくっつけた物は、1回ずつさかのぼる */
function pjBackOne(m){const r=pjRec(m);if(!r)return false;const T=pjHome(m,r),o=pjObj(m);o.pjb.pop();if(!o.pjb.length)delete o.pjb;pjMove(m,T.piv,T.tgt,T.deg);return true}
function pjBack(m){const A=app(),L=(Array.isArray(m)?m:[m]).filter(pjRec).map(m=>m.t==='l'?{...m,p:st().pieces.find(P=>pjLine(P,m.l)).id}:m);if(!L.length)return false;PJdone=null;const ok=L.filter(pjMovable);if(!ok.length){A.hint('ロックされているので動かせません（ロックを解除してください）');return true}
  ap(()=>{for(const x of ok)pjBackOne(x);return true});hov=null;A.hint(`元の位置に戻しました（直した形はそのまま・⌘Zで取り消し）${ok.some(pjRec)?'。もう1つ前の位置にも戻せます':''}`);I().render();return true}
/* 選んでいる物のうち、元の位置に戻せる物 */
const pjSel=()=>{const s=app().sel||{},L=[];if(s.type==='line')L.push({t:'l',p:s.p,l:s.l});else if(s.type==='guide')for(const g of[s.g,...(s.more||[]).map(x=>x&&x.g||x)])L.push({t:'g',g});else if(s.p)for(const p of[s.p,...(s.type==='piece'?s.multi||[]:[])])L.push({t:'p',p});
  return L.map(m=>{if(m.t!=='l')return m;const P=pjPc(m.p),l=pjLine(P,m.l);/* つながった線は、どの1本を選んでも同じ物 */const k=l&&pjGrp(P,l).find(x=>x.pjb);return k?{...m,l:k.id}:m}).filter(pjRec)};
/* パターン修正ツールの間、戻せる物の上に出すボタン */
const pjTags=()=>{const u=px(),L=[];for(const m of pjAll()){const o=pjObj(m);if(pjHid(o)||m.t==='l'&&pjHid(pjPc(m.p))||m.t==='g'&&app().opt.guides===false||!pjRec(m))continue;const v=Object.values(pjKeys(m)),xs=v.map(p=>p[0]),b=m.t==='p'?G.bbox(G.fl(o)):null,cx=b?b.cx+o.ox:(Math.min(...xs)+Math.max(...xs))/2,y0=b?b.y0+o.oy:Math.min(...v.map(p=>p[1]));/* 画面で大きく見えているパーツは文字つき、小さい物は丸い ↩ だけ（まわりの辺を隠さない） */const big=b&&b.w>150*u&&b.h>90*u,w=(big?116:24)*u,h=24*u;L.push({m,big,x:cx-w/2,y:b?b.cy+o.oy+(big?16*u:b.h>70*u?14*u:-h/2):y0-34*u,w,h})}return L};
const pjTagAt=q=>pjTags().reverse().find(t=>q.x>=t.x&&q.x<=t.x+t.w&&q.y>=t.y&&q.y<=t.y+t.h);
function pjKey(e){if(app().tool==='joinT')return jnKey(e);if(app().tool!=='pjoin')return false;if(e.key==='Escape'){if(PJ){PJ=null;PJ2=null;I().render();app().hint('やめました');return true}if(PJdone){PJdone=null;I().render();app().hint('このまま置きました（あとからでも「↩ 元の位置に戻す」で戻せます）');return true}}
  if(e.key==='Enter'&&!e.target.matches('input,textarea,select')){if(PJ&&!pjOk(PJ)){PJ=null;PJ2=null}if(PJ&&!PJ.ok){e.preventDefault();PJ.ok=true;app().hint(`くっつける側の${pjUnit(PJ)} ${PJ.ids.length} 本を決めました。次に相手の線をクリック（続けてクリックで足す）→ Enter`);I().render();return true}if(PJ&&PJ2&&pjOk(PJ2)){e.preventDefault();return pjJoin()}if(!PJ){/* くっつけた直後ならそれを、あとからなら選んでいる物を戻す */const d=PJdone,r=d&&pjRec(d.m),L=r&&r.n===d.n?[d.m]:pjSel();if(L.length){e.preventDefault();return pjBack(L)}}}return false}
const pjHi=(c,s,col,thin)=>pjPolys(s).map(p=>(thin?'':`<path d="${polyD(p)}" fill="none" stroke="${col}" stroke-opacity=".3" stroke-width="${c.sw(9)}" stroke-linecap="round" pointer-events="none"/>`)+`<path d="${polyD(p)}" fill="none" stroke="${col}" stroke-width="${c.sw(3)}"${thin?' stroke-opacity=".65"':''} stroke-linecap="round" pointer-events="none"/>`).join('');
function pjSvg(c){const t=app().tool;if(t==='joinT')return jnSvg(c);if(t!=='pjoin')return'';let s='';if(hov&&hov.k==='pj'&&pjOk(hov.s))s+=pjHi(c,hov.s,PJ?'#7dde6b':'#ffb84d',1);
  if(pjOk(PJ))s+=pjHi(c,PJ,'#ffb84d');if(pjOk(PJ2))s+=pjHi(c,PJ2,'#7dde6b');if(PJdone&&pjOk(PJdone.a)&&pjRec(PJdone.m))s+=pjHi(c,PJdone.a,'#5bc0ff');
  if(!PJ)for(const b of pjTags()){const on=hov&&hov.k==='pjb'&&JSON.stringify(hov.m)===JSON.stringify(b.m);s+=`<g class="pjtag" pointer-events="none"><rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="${b.h/2}" fill="${on?'#2f8fd0':'#1d2733'}" stroke="#5bc0ff" stroke-width="${c.sw(1.2)}"/><text x="${b.x+b.w/2}" y="${b.y+b.h*.66}" font-size="${b.h*(b.big?.46:.6)}" text-anchor="middle" style="fill:#fff;stroke:none;font-weight:700">↩${b.big?' 元の位置に戻す':''}</text></g>`}
  return s}

/* ===== 連結ツール：使い方はパターン修正と同じ。1つ目をクリック → 2つ目をクリックでつながる。
   線と線：クリックに近い方の端どうしを結んで1本にする（同じ線の両端なら閉じる）。
   パーツの辺と辺：2枚目が1枚目の辺にくっついて1枚のパーツになる（辺を何本か続けて選ぶ時は Enter で決定） ===== */
let JN=null,JN2=null,JNd=null,JNdone=null;
/* クリックした所の {t:'e'（線の端）,p,l?,i?,x,y} か {t:'p'（パーツの辺）,p,ids} */
function jnFind(q){const ed=!!JN&&JN.t==='p',s=pjFind(q,{noGuide:true,noLine:ed});/* 1つ目がパーツの辺なら、相手も辺だけを探す */if(!s)return null;const P=pjPc(s.p);if(pjLk(P)||s.t==='l'&&pjLk(pjLine(P,s.l)))return{no:'ロックされています'};
  const nr=(a,b)=>Math.hypot(a.x-q.x,a.y-q.y)<=Math.hypot(b.x-q.x,b.y-q.y)?0:1;
  if(s.t==='l'){const L=pjLine(P,s.l),e=lnEnds(pjGrp(P,L));if(!e)return{no:'閉じた線には端がないので、つなげません'};const w=e.map(p=>W(P,p)),k=nr(w[0],w[1]);return{t:'e',p:P.id,l:e[k].L.id,k:e[k].k,x:w[k].x,y:w[k].y}}
  if(P.kind==='line'&&P.open&&!(ed&&P.pts.length>2)){const n=P.pts.length-1,k=nr(W(P,P.pts[0]),W(P,P.pts[n])),w=W(P,P.pts[k?n:0]);return{t:'e',p:P.id,i:k?n:0,x:w.x,y:w.y,ids:s.ids}}
  /* 閉じた線・開いたパーツも、辺どうしでつなげる（開いた所は joinSides が閉じる） */if(P.pts.length<3)return{no:'まっすぐな線1本は辺どうしでつなげません'};return s}
const jnOk=s=>!!s&&(s.t==='p'?pjOk(s):!!pjPc(s.p)&&(s.l?!!pjLine(pjPc(s.p),s.l):s.i<pjPc(s.p).pts.length));
function jnClick(q){const A=app();if(JN&&!jnOk(JN)){JN=null;JN2=null}if(JN2&&!jnOk(JN2))JN2=null;let s=jnFind(q);if(!s||s.no){A.hint(s?s.no:JN?'相手の線（または辺）をクリックしてください（Esc でやめる）':'連結：つなぎたい線、またはパーツの辺をクリックしてください');return true}
  s.q=q;JNdone=null;if(!JN){JN=s;A.hint(s.t==='e'?'線の端を選びました。つなぐ相手の線をクリック（同じ線の反対の端をクリックすると閉じます）':`「${pjPc(s.p).name}」の辺を選びました。つなぐ相手のパーツの辺をクリック（同じパーツの辺をクリックで足す → Enter で決定）`);return true}
  /* 片方が開いた線で、もう片方がパーツの辺なら、線の方もクリックした辺としてつなぐ */const asE=x=>x.t==='e'&&!x.l&&pjPc(x.p).pts.length>2?{t:'p',p:x.p,ids:x.ids.slice(),q:x.q}:x;if(s.t!==JN.t){JN=asE(JN);s=asE(s)}
  if(s.t!==JN.t){A.hint('線は線と、パーツの辺はパーツの辺とつなげます（Esc で選び直し）');return true}
  if(s.t==='e')return jnEnds(JN,s);
  if(!JN.ok){if(s.p===JN.p){pjToggle(JN,s.ids[0]);A.hint(`辺 ${JN.ids.length} 本を選んでいます。Enter で決定`);return true}JN2=s;return jnEdges()}
  if(s.p===JN.p){A.hint('相手は別のパーツの辺をクリックしてください');return true}
  if(JN2&&JN2.p===s.p){pjToggle(JN2,s.ids[0]);JN2.q=q}else JN2=s;A.hint(`相手の辺 ${JN2.ids.length} 本。Enter でつなぐ（Esc でやめる）`);return true}
/* 選んである辺を1本目として始める（⌘J から） */
function jnStart(p,i){const P=pjPc(p);if(!P||pjLk(P)||P.pts.length<3)return false;lastTool='joinT';JN={t:'p',p,ids:[i]};JN2=null;app().hint(`「${P.name}」の辺を選びました。つなぐ相手のパーツの辺をクリック（Esc でやめる）`);I().render();return true}
function jnEdges(){const A=app(),sd=s=>{const P=pjPc(s.p),n=P.pts.length,[a,b]=pjRun(s.ids,n);if((b-a+n)%n+1!==s.ids.length||s.ids.length>=n)return null;return{p:P.id,from:P.pts[a].id,to:P.pts[(b+1)%n].id}},a=sd(JN),b=sd(JN2);
  if(!a||!b){(b?JN:JN2).ids.splice(1);JN.ok=false;JN2=null;A.hint('続いた辺だけをまとめて選んでください（離れた辺はいっしょにつなげません）');return true}
  const L=s=>{const [u,v]=pjEnds(s);return Math.hypot(u.x-v.x,u.y-v.y)},[B0,B1]=pjEnds(JN2),q=JN2.q||B0,d=Math.abs(L(JN)-L(JN2)),end=Math.hypot(q.x-B0.x,q.y-B0.y)<=Math.hypot(q.x-B1.x,q.y-B1.y)?'from':'to';
  JN=null;JN2=null;if(!A.joinSides(a,b,{end,step:true})){A.hint('この2つの辺はつなげませんでした');return true}
  JNdone=jnKeyOf();A.hint(`連結して1枚にしました。${d>.2?`辺の長さが ${fmt(d)} 違うので、クリックに近い端を合わせ、反対の端は段のまま残しました。`:''}Enter で元に戻す・Esc でこのまま`);return true}
/* 連結した直後から形が変わっていないか（Enter で元に戻してよいか） */
const jnKeyOf=()=>JSON.stringify(st().pieces.map(P=>[P.id,P.ox,P.oy,P.pts]));
/* パターン修正と同じく、押した時に選ぶ。そのままドラッグして相手の辺の上で離しても、くっつく */
function jnDown(e,q){const s=jnFind(q);if(!s)return false;jnClick(q);JNd=JN&&!JN.ok&&!s.no?{q,j:JN}:null;I().render();return true}
function jnUp(e,q){const d=JNd;JNd=null;if(e.type==='pointercancel'||JN!==d.j||Math.hypot(q.x-d.q.x,q.y-d.q.y)<12*px())return true;const s=jnFind(q);if(s&&!s.no&&(s.p!==JN.p||s.t==='e'&&JN.t==='e'&&(s.l!==JN.l||s.i!==JN.i||s.k!==JN.k))){jnClick(q);I().render()}return true}
/* パーツの中の線（P.lines）を、線のオブジェクトにする。縫い合わせなどに使われていれば null */
function jnFree(s){const P=pjPc(s.p);if(!s.l)return{O:P,i:s.i};const L=pjLine(P,s.l),grp=pjGrp(P,L),ids=new Set(grp.map(x=>x.id)),{pieces,...rest}=st(),used=JSON.stringify([rest.seams,rest.labels,P.stitches,P.elastic]);if(grp.some(x=>x.kind)||[...ids].some(id=>used.includes('"'+id+'"')))return null;
  const eq=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)<1e-3,left=grp.filter(x=>x!==L),pts=[L[s.k],L[s.k==='a'?'b':'a']];for(;;){const t=pts[pts.length-1],k=left.findIndex(x=>eq(x.a,t)||eq(x.b,t));if(k<0)break;const x=left.splice(k,1)[0];pts.push(eq(x.a,t)?x.b:x.a)}
  if(left.length)return null;const O=I().mkLineObj(pts.map(p=>G.P(p.x+P.ox,p.y+P.oy)),false,'内部線');O.ox=0;O.oy=0;O.lyr=L.lyr||P.lyr;if(+L.w>0)O.sw=L.w;P.lines=P.lines.filter(x=>!ids.has(x.id));pieces.splice(pieces.indexOf(P)+1,0,O);return{O,i:0}}
function jnEnds(a,b){const A=app();JN=null;JN2=null;const same=a.p===b.p&&a.l===b.l&&a.i===b.i&&a.k===b.k;if(same){JN=a;A.hint('同じ端です。つなぐ相手の線か、この線の反対の端の近くをクリックしてください');return true}
  const P=pjPc(a.p);
  if(a.l&&b.l&&a.p===b.p){/* 同じパーツの中の線どうし：間を結んで1本のパスにする（縫い目などの設定は残る） */const La=pjLine(P,a.l),Lb=pjLine(P,b.l),g1=pjGrp(P,La);if(La===Lb){A.hint('まっすぐな線1本だけは閉じられません');return true}
    ap(()=>{const pa={x:La[a.k].x,y:La[a.k].y},pb={x:Lb[b.k].x,y:Lb[b.k].y},np=La.path||Lb.path||G.uid('lp'),g2=pjGrp(P,Lb);for(const L of[...g1,...g2])L.path=np;
      if(Math.hypot(pa.x-pb.x,pa.y-pb.y)<.01)Lb[b.k]={...Lb[b.k],...pa};else{const N=La.kind?{}:JSON.parse(JSON.stringify(La));P.lines.push({...N,id:G.uid('l'),path:np,a:pa,b:pb})}A.sel={type:'line',p:P.id,l:La.id};return true});A.hint('連結しました');return true}
  if(!a.l&&a.p===b.p&&P.pts.length<3){A.hint('まっすぐな線1本だけは閉じられません');return true}
  const snap=JSON.stringify(st()),sel0=A.sel,oa=A.apply;let ok=false;A.apply=f=>{if(f()!==false)ok=true};
  try{const x=jnFree(a),y=x&&jnFree(b);if(x&&y){A.sel={type:'point',p:x.O.id,i:x.i,more:[{p:y.O.id,i:y.i}]};A.joinPaths()}}finally{A.apply=oa}
  if(ok){A.commit(snap,true);A.hint('連結しました（⌘Zで戻せます）')}else{A.st=JSON.parse(snap);A.sel=sel0;A.hint('この線は縫い合わせやタックなどに使われているので、別の線とはつなげません')}return true}
function jnKey(e){if(e.key==='Escape'&&JN){JN=null;JN2=null;I().render();app().hint('やめました');return true}
  if(JNdone&&!JN&&(e.key==='Escape'||e.key==='Enter')&&!e.target.matches('input,textarea,select')){const same=JNdone===jnKeyOf();JNdone=null;if(e.key==='Enter'&&same){e.preventDefault();app().undoLast();app().hint('連結する前に戻しました');return true}if(e.key==='Escape'){app().hint('このまま置きました');return true}}
  if(e.key==='Enter'&&JN&&JN.t==='p'&&jnOk(JN)&&!e.target.matches('input,textarea,select')){e.preventDefault();if(!JN.ok){JN.ok=true;app().hint('次に相手のパーツの辺をクリック（続けてクリックで足す）→ Enter でつなぐ')}else if(jnOk(JN2))jnEdges();I().render();return true}return false}
function jnSvg(c){const dot=(s,col)=>{const u=c.u;return`<circle cx="${s.x}" cy="${s.y}" r="${8*u}" fill="${col}" fill-opacity=".3" pointer-events="none"/><circle cx="${s.x}" cy="${s.y}" r="${4*u}" fill="${col}" pointer-events="none"/>`},all=s=>{const P=pjPc(s.p);return s.l?{t:'l',p:s.p,l:s.l,ids:pjGrp(P,pjLine(P,s.l)).map(x=>x.id)}:{t:'p',p:s.p,ids:P.pts.slice(1).map((_,i)=>i)}},mk=(s,col,thin)=>s.t==='p'?pjHi(c,s,col,thin):pjHi(c,all(s),col,thin)+dot(s,col);let s='';
  if(hov&&hov.k==='jn'&&jnOk(hov.s))s+=mk(hov.s,JN?'#7dde6b':'#ffb84d',1);if(jnOk(JN)){s+=mk(JN,'#ffb84d');if(JN.t==='e'&&hov&&hov.k==='jn'&&hov.s.t==='e'&&jnOk(hov.s))s+=`<line x1="${JN.x}" y1="${JN.y}" x2="${hov.s.x}" y2="${hov.s.y}" stroke="#7dde6b" stroke-width="${c.sw(1.5)}" stroke-dasharray="${c.sw(4)} ${c.sw(3)}" pointer-events="none"/>`}if(jnOk(JN2))s+=mk(JN2,'#7dde6b');return s}
PS.draft={TOOLS,down,move,up,key,svg,notchSvg,NK,fillet,filletDlg,renumber,HINT,labGeo,dimGeo,reset:()=>{D=null;hov=null;pnumN=1;PJ=PJ2=PJdone=JN=JN2=JNd=JNdone=null},pjBack:()=>pjBack(pjSel()),pjHas:()=>pjSel().length>0,jnClick:q=>jnClick(q),jnStart:(p,i)=>jnStart(p,i),findSeg:(q,o)=>findSeg(q,o)};
})();
