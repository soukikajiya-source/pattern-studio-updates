/* 作図の記号（文化式の「作図表示の記号」）：ツールで描いた物から自動で作る。
   ・記号そのものは保存しない。タック・プリーツ・ダーツ・ボタン・わ・地の目・縫い合わせなどのデータから毎回作るので、形を直せば記号も直る
   ・prims(P,…) がパーツの座標（cm）の線・丸・文字の一覧を返し、2D の表示・PDF・SVG・DXF が同じ物を使う
   ・新しいツール：製図線（mkl：CF・CB・前開き・タック・ダーツ・見返し線など）／地の目（grainT）／いせ・わ（mke：辺をクリック） */
(()=>{
const G=PS.G,E=PS.editor;
const A=()=>window.__ps&&window.__ps.app,I=()=>E._;
const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const RAD=Math.PI/180,hyp=Math.hypot;

/* ---------- 種類 ---------- */
/* d：線の種類（b 太い実線・t 細い実線・dash 太い破線・thin 細い破線・dd 太い一点鎖線）／t：文字／ax：クリックだけの時に引く向き／pt：点の印／no3d：2Dだけ／c：画面の色（書き出しは黒）／q：短い名前
   sh：形のある記号（tuck・dart・dia）。線は a→b の1本で持ち、q＝幅（たたむ量 cm）・td＝倒す向き（a→b の左右、+1／-1／0）から毎回形を作る／q0・l0：はじめの幅と長さ */
const LINES={
  open:{n:'前開き',t:'前開き',d:'b',ax:'v',c:'or'},cf:{n:'前中心（CF）',q:'CF',t:'CF',d:'b',ax:'v',c:'red'},cb:{n:'後ろ中心（CB）',q:'CB',t:'CB',d:'b',ax:'v',c:'blue'},front:{n:'前端',t:'前端',d:'b',ax:'v',c:'or',no3d:1},
  tuck:{n:'タック',t:'タック',sh:'tuck',d:'b',c:'green',q0:3,l0:6,no3d:1},pleat:{n:'プリーツ',t:'プリーツ',sh:'tuck',d:'b',c:'green',q0:4,l0:15,no3d:1},
  dart:{n:'ダーツ',t:'ダーツ',sh:'dart',d:'b',c:'pur',q0:3,l0:10,no3d:1},dia:{n:'ひし形ダーツ',t:'ダーツ',sh:'dia',d:'b',c:'pur',q0:3,l0:22,no3d:1},gather:{n:'ギャザー',t:'ギャザー',d:'t',ax:'h',c:'green',no3d:1},
  facing:{n:'見返し線',q:'見返し',t:'見返し',d:'dd',ax:'v',c:'teal',no3d:1},fold:{n:'折返し線・折り山線',q:'折り山',t:'折り山',d:'dash',ax:'v',c:'teal'},yoke:{n:'切替線',t:'切替',d:'b',ax:'h',c:'or',no3d:1},pocket:{n:'ポケット口',t:'ポケット口',d:'dash',ax:'h',c:'blue',no3d:1},stitch:{n:'ステッチ線',q:'ステッチ',t:'ステッチ',d:'thin',ax:'h',c:'gray',no3d:1},
  sew:{n:'出来上り線',t:'',d:'b',ax:'h',no3d:1},guide:{n:'案内線',t:'',d:'thin',ax:'h',c:'gray',no3d:1},div:{n:'等分線',t:'',d:'t',ax:'h',c:'gray',no3d:1},
  BL:{n:'BL（バスト）',q:'BL',t:'BL',d:'t',ax:'h',c:'navy',no3d:1},WL:{n:'WL（ウエスト）',q:'WL',t:'WL',d:'t',ax:'h',c:'navy',no3d:1},MHL:{n:'MHL（ミドルヒップ）',q:'MHL',t:'MHL',d:'t',ax:'h',c:'navy',no3d:1},HL:{n:'HL（ヒップ）',q:'HL',t:'HL',d:'t',ax:'h',c:'navy',no3d:1},EL:{n:'EL（ひじ）',q:'EL',t:'EL',d:'t',ax:'h',c:'navy',no3d:1},KL:{n:'KL（ひざ）',q:'KL',t:'KL',d:'t',ax:'h',c:'navy',no3d:1},
  cw:{n:'胸幅線',t:'胸幅線',d:'t',ax:'v',c:'navy',no3d:1},bw:{n:'背幅線',t:'背幅線',d:'t',ax:'v',c:'navy',no3d:1},
  tatamu:{n:'たたむ',t:'たたむ',d:'dash',ax:'h',c:'green',no3d:1},kiri:{n:'切り開く',t:'切り開く',d:'b',ax:'v',c:'red',no3d:1},
  BP:{n:'BP（バストポイント）',q:'BP',t:'BP',pt:1,no3d:1},SNP:{n:'SNP',t:'SNP',pt:1,no3d:1},FNP:{n:'FNP',t:'FNP',pt:1,no3d:1},BNP:{n:'BNP',t:'BNP',pt:1,no3d:1},SP:{n:'SP',t:'SP',pt:1,no3d:1},AH:{n:'AH',t:'AH',pt:2,no3d:1},
  nstop:{n:'縫い止まり',t:'縫い止まり',pt:1,c:'red',no3d:1},astop:{n:'あき止まり',t:'あき止まり',pt:1,c:'red',no3d:1},
  cross:{n:'線の交差',t:'',pt:3,no3d:1}};
const EDGES={wa:{n:'わに裁つ'},ise:{n:'いせる',r:5},nobasu:{n:'伸ばす',r:5},oikomi:{n:'追い込む',r:5},join:{n:'続けて裁つ'}};
const GRAINS={line:'布目線（地の目線）',nade:'毛並み：なで毛',gyaku:'毛並み：逆毛'};
const opt=()=>A().opt,lineK=()=>LINES[opt().mkLine]?opt().mkLine:'open',edgeK=()=>EDGES[opt().mkEdge]?opt().mkEdge:'ise',grainK=()=>GRAINS[opt().mkGrain]?opt().mkGrain:'line';

/* ---------- 形の計算 ---------- */
const add=(p,v,k)=>({x:p.x+v.x*k,y:p.y+v.y*k}),sub=(a,b)=>({x:a.x-b.x,y:a.y-b.y}),dot=(a,b)=>a.x*b.x+a.y*b.y;
const unit=v=>{const l=hyp(v.x,v.y)||1;return{x:v.x/l,y:v.y/l}},mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t}),perp=v=>({x:-v.y,y:v.x});
/* 布の下の向き（地の目に沿う）。パーツを回すと地の目も回るので、記号も一緒に回る */
const down=P=>{const g=(P.grain||0)*RAD;return{x:Math.sin(g),y:Math.cos(g)}};
const lineOf=(P,id)=>(P.lines||[]).find(l=>l.id===id);
const edgePts=(P,i)=>{const b=P.pts[(i+1)%P.pts.length];return[...G.segPts(P.pts,i),{x:b.x,y:b.y}]};
/* 折れ線の長さ d の所の点と向き */
const along=(pts,d)=>{let acc=0;for(let k=0;k<pts.length-1;k++){const l=G.dist(pts[k],pts[k+1]);if(acc+l>=d||k===pts.length-2){const t=l?Math.max(0,Math.min(1,(d-acc)/l)):0;return{...mix(pts[k],pts[k+1],t),T:unit(sub(pts[k+1],pts[k]))}}acc+=l}return{...pts[0],T:{x:1,y:0}}};

/* 地の目の線。P.gl があれば地の目ツールで引いた場所と長さ（重心から地の目に沿って u・横に s） */
const cen=P=>{let x=0,y=0;for(const p of P.pts){x+=p.x;y+=p.y}const n=P.pts.length||1;return{x:x/n,y:y/n}};
/* 地の目の線は、布になるパーツ全部に出す（線のオブジェクトには出さない） */
G.grainOn=P=>!!P&&P.kind!=='line'&&!P.open&&!!P.pts&&P.pts.length>1;
/* 地の目の角度（°）。0＝縦地・90＝横地・左回りが＋。斜めになるのは自分で決めた時（ツール・ドラッグ・右クリック・数字）だけ。
   パーツを回しただけで斜めになった物は縦地として扱う。画面の線・3Dの布・柄・用尺・書き出しは、全部ここの角度を使う */
G.grainDeg=P=>{const g=+P.grain||0,r=Math.abs(g%90);return P.gl||P.gs||r<.5||r>89.5?g:0};
const gdown=P=>{const g=G.grainDeg(P)*RAD;return{x:Math.sin(g),y:Math.cos(g)}};
G.grainSeg=(P,b)=>{const D=gdown(P),seg=(c,l)=>[add(c,D,-l/2),add(c,D,l/2)],F=G.flat(P.pts);
  /* 切って形が変わり、決めた場所がパーツの外になった時は、真ん中に出し直す */
  if(P.gl){const c=add(add(cen(P),D,P.gl.u),perp(D),P.gl.s);if(G.inside(F,c.x,c.y))return seg(c,P.gl.l)}
  /* 場所を決めていない時：パーツの真ん中。横の位置は、その高さでのパーツの幅の真ん中に合わせる */
  b=b||G.bbox(F);const N=perp(D),mid={x:b.cx,y:b.cy},w=Math.abs(N.x)*b.w+Math.abs(N.y)*b.h,L0=Math.min((Math.abs(D.x)*b.w+Math.abs(D.y)*b.h)*.45,30);
  const X=[];for(let i=0;i<F.length;i++){const p=sub(F[i],mid),q=sub(F[(i+1)%F.length],mid),a=dot(p,D),c=dot(q,D);if((a>0)!==(c>0))X.push(dot(p,N)+(dot(q,N)-dot(p,N))*a/(a-c))}X.sort((a,c)=>a-c);
  let o=0,bw=0;for(let i=0;i+1<X.length;i+=2)if(X[i+1]-X[i]>bw+1e-6){bw=X[i+1]-X[i];o=(X[i]+X[i+1])/2}
  /* 前中心・折り山など、同じ向きの線がちょうど真ん中にある時は、重なって見えなくならないよう少しだけ横へ */
  const st=A()&&A().st,ref=st?st.pieces.filter(Q=>Q.kind==='line'&&Q.host===P.id&&Q.pts.length===2).map(Q=>{const T=p=>({x:p.x+Q.ox-P.ox,y:p.y+Q.oy-P.oy});return{a:T(Q.pts[0]),b:T(Q.pts[1])}}):[];
  const near=[...(P.lines||[]),...ref].some(L=>{const v=unit(sub(L.b,L.a));return Math.abs(dot(v,D))>.98&&Math.abs(dot(sub(mix(L.a,L.b,.5),mid),N)-o)<w*.03});if(near)o+=(N.x+N.y<0?-1:1)*w*.06;
  const c=add(mid,N,o);for(const k of [1,.8,.6]){const S=seg(c,L0*k);if([0,.25,.5,.75,1].every(t=>{const q=mix(S[0],S[1],t);return G.inside(F,q.x,q.y)}))return S}
  return seg(c,L0*.5)};
/* ラベルの追加情報（品番・備考など）：空の行を除いた行の列 */
G.lblLines=P=>String(P.lbl||'').split(/\r?\n/).map(t=>t.trim()).filter(Boolean);
/* パーツ名の高さ（文字の下の線の y）。真ん中の地の目線と重ならないよう、線のすぐ下（入らなければ上）に置く。up：1行目の高さ・tot：全体の高さ */
G.nameY=(P,up,tot,b)=>{b=b||G.bbox(G.flat(P.pts));const y0=b.cy-b.h*.08;if(!G.grainOn(P))return y0;const S=G.grainSeg(P,b),lo=Math.min(S[0].x,S[1].x),hi=Math.max(S[0].x,S[1].x),gap=up*.5,x=b.w*.18;
  if(hi<b.cx-x||lo>b.cx+x)return y0;const t=Math.min(S[0].y,S[1].y),d=Math.max(S[0].y,S[1].y);return d+gap+tot<=b.y1||t-gap-tot<b.y0?d+gap+up:t-gap-tot+up};

/* 布目線の形（文化式）：細めの実線の両端に、開いた矢じり。なで毛は下だけ・逆毛は上だけ。
   線の列 [軸, 矢じり…] を返し、2D の表示・SVG・PDF・DXF・プロッターが同じ物を使う。min：矢じりの長さの下限（画面で小さくなりすぎない用） */
const grainPts=(a,b,nap,min)=>{const l=G.dist(a,b);if(l<1e-6)return[];const v=unit(sub(b,a)),n=perp(v),h=Math.min(l*.3,Math.max(min||0,.8,Math.min(1.6,l*.06)));
  const head=(t,d)=>[add(add(t,d,-h),n,h*.36),t,add(add(t,d,-h),n,-h*.36)],R=[[a,b]];if(nap!=='gyaku')R.push(head(b,v));if(nap!=='nade')R.push(head(a,{x:-v.x,y:-v.y}));return R};
G.grainMark=(P,o)=>{if(!G.grainOn(P))return[];const[a,b]=G.grainSeg(P,o&&o.b);return grainPts(a,b,P.nap,o&&o.min)};

/* タック・プリーツの倒す向き：+1＝2本目の線の側・-1＝1本目の側・0＝倒さない。
   前の版のプリーツは rev に向きが入っていた（縫う向きではない） */
const isLegacyPleat=s=>s.kind==='pleat'&&s.fd==null&&!!s.ptype;
G.foldDir=(s,st,P)=>{if(s.fd!=null)return s.fd;if(isLegacyPleat(s))return s.ptype==='knife'?(s.rev?-1:1):(s.rev?1:-1);
  const t=st&&P&&(st.tacks||[]).find(k=>k.tuck===s.id),a=lineOf(P||{},s.a.line),b=lineOf(P||{},s.b.line);if(t&&a&&b)return dot({x:t.b.x-t.a.x,y:t.b.y-t.a.y},sub(b.a,a.a))>=0?1:-1;return null};
G.tuckRev=s=>s.kind==='pleat'&&(s.fd!=null||isLegacyPleat(s))?false:s.rev;
/* 画面で右（dir=1）・左（-1）へ倒す時の fd。T は 1本目→2本目の向き */
const fdOf=(T,dir)=>dir*((Math.abs(T.x)>.05?T.x:T.y)>=0?1:-1);
/* 3D：たたんだ山を倒す側の布に縫い止める位置 [{a,b}] */
G.foldTacks=(P,s)=>{const a=lineOf(P,s.a.line),b=lineOf(P,s.b.line);if(!a||!b||!s.fd&&!isLegacyPleat(s))return[];const d=G.foldDir(s);if(!d)return[];
  return[.25,.6,.92].map(f=>{const p=mix(a.a,a.b,f),q=mix(b.a,b.b,f),m=mix(p,q,.5);return{a:m,b:add(m,sub(q,p),d)}})};

/* ---------- 記号を作る ---------- */
/* 返す物：{pts,w:'b'|'t',d:破線の種類,c?:閉じる,f?:塗る}・{c:{x,y},r,w}・{s:文字,x,y,h,rot} */
function arrow(out,tip,dir,h,w){const n=perp(dir);out.push({pts:[add(add(tip,dir,-h),n,h*.42),tip,add(add(tip,dir,-h),n,-h*.42)],w})}
const ang=v=>{let a=Math.atan2(v.y,v.x)/RAD;if(a>90.01)a-=180;if(a<=-89.99)a+=180;return a};
const text=(out,s,p,h,rot)=>out.push({s,x:p.x,y:p.y,h,rot:rot||0});
/* 線に沿って、線の横に文字 */
const label=(out,s,a,b,t,h,side)=>{const T=unit(sub(b,a)),n=perp(T);text(out,s,add(mix(a,b,t),n,(side||1)*h*.85),h,ang(T))};

/* タック（斜線1本）・片返し／インバーテッドプリーツ（斜線2本）：裾を下にして、高い方が低い方の上にのる */
function tuckMark(out,P,s,st,k){const L1=lineOf(P,s.a.line),L2=lineOf(P,s.b.line);if(!L1||!L2)return;const D=down(P),pl=s.kind==='pleat';
  for(const L of [L1,L2])out.push({pts:[L.a,L.b],w:'b'});
  let fd=G.foldDir(s,st,P);if(fd===0)return;if(fd==null)fd=1;const len=G.dist(L1.a,L1.b),w=G.dist(L1.a,L2.a)||1;if(len<.4)return;
  const N=unit(sub(L1.b,L1.a)),up=dot(N,D)>=-.05?0:1;/* up：線の始まり（口）が裾側 */const rise=Math.min(len*.5,Math.max(w*.55,.5)),gap=Math.min(len*.2,Math.max(.45,w*.22)),t0=Math.min(len*.12,.6);
  const at=(L,d)=>{const e=up?L.b:L.a,v=unit(up?sub(L.a,L.b):sub(L.b,L.a));return add(e,v,d)},hi=fd>0?L2:L1,lo=fd>0?L1:L2;
  const n=pl?2:1;for(let i=0;i<n;i++)out.push({pts:[at(hi,t0+gap*i),at(lo,t0+rise+gap*i)],w:'t'})}
/* 製図線のタック・ダーツの形。口（a）が外周の上なら、口の両端も外周の上にのせる */
const onEdge=(F,p,tol)=>{const q=F.length>2?G.nearestEdge(F,p.x,p.y):null;return q&&q.d<=(tol||.12)?q:null};
/* 外周の上の点 p から、外周に沿って d 進んだ所 */
const walk=(F,q,p,d)=>{const n=F.length,s=d<0?-1:1;let r=Math.abs(d),c={x:p.x,y:p.y},i=s>0?(q.i+1)%n:q.i;for(let k=0;k<=n;k++){const e=F[i],l=G.dist(c,e);if(l>=r)return l?mix(c,e,r/l):c;r-=l;c={x:e.x,y:e.y};i=(i+s+n)%n}return c};
const lineQ=L=>+L.q>0?+L.q:(LINES[L.mk]||{}).q0||3;
G.markShape=(P,L)=>{const K=LINES[L.mk];if(!K||!K.sh)return null;const N=unit(sub(L.b,L.a)),n=perp(N),w=lineQ(L);
  if(K.sh==='dia'){const m=mix(L.a,L.b,.5);return{N,n,w,s1:add(m,n,-w/2),s2:add(m,n,w/2)}}
  const F=P&&P.pts&&!P.open?G.flat(P.pts):[],q=onEdge(F,L.a);let s1=add(L.a,n,-w/2),s2=add(L.a,n,w/2);
  if(K.sh==='dart'){if(q){const A=walk(F,q,L.a,w/2),B=walk(F,q,L.a,-w/2);[s1,s2]=dot(sub(A,L.a),n)<dot(sub(B,L.a),n)?[A,B]:[B,A]}return{N,n,w,s1,s2,edge:!!q}}
  if(q){const hit=p=>{let b=null;for(let i=0;i<F.length;i++){const e=F[i],v=sub(F[(i+1)%F.length],e),D=N.x*v.y-N.y*v.x;if(Math.abs(D)<1e-9)continue;const z=sub(e,p),t=(z.x*v.y-z.y*v.x)/D,u=(z.x*N.y-z.y*N.x)/D;if(u<-1e-6||u>1+1e-6||Math.abs(t)>w*2)continue;if(b==null||Math.abs(t)<Math.abs(b))b=t}return b==null?p:add(p,N,b)};s1=hit(s1);s2=hit(s2)}
  return{N,n,w,s1,s2,e1:add(L.b,n,-w/2),e2:add(L.b,n,w/2),edge:!!q}};
function shapeMark(out,P,L,k){const K=LINES[L.mk],g=G.markShape(P,L),len=G.dist(L.a,L.b),name=`${K.t} ${qTxt(g.w)}`,h=.8*k,flat=Math.abs(g.N.y)<.7;
  const end=(p,d)=>text(out,name,add(p,d,flat?h*(name.length*.32+.8):h*1.05),h);
  if(K.sh==='tuck'){out.push({pts:[g.s1,g.e1],w:'b'},{pts:[g.s2,g.e2],w:'b'});const fd=L.td==null?1:Math.sign(L.td);
    if(fd&&len>.4){const hi=fd>0?[g.s2,g.e2]:[g.s1,g.e1],lo=fd>0?[g.s1,g.e1]:[g.s2,g.e2],/* 縫えるタックの記号と同じ：裾を下にして、高い方が上にのる */up=dot(g.N,down(P))>=-.05?0:1,at=(l,d)=>add(l[up],unit(sub(l[1-up],l[up])),d),rise=Math.min(len*.5,Math.max(g.w*.55,.5)),gap=Math.min(len*.2,Math.max(.45,g.w*.22)),t0=Math.min(len*.12,.6);
      for(let i=0;i<(L.mk==='pleat'?2:1);i++)out.push({pts:[at(hi,t0+gap*i),at(lo,t0+rise+gap*i)],w:'t'})}
    end(L.b,g.N);return}
  if(K.sh==='dart'){out.push({pts:[g.s1,L.b,g.s2],w:'b'},{pts:[L.a,L.b],w:'t',d:'thin'},{c:{x:L.b.x,y:L.b.y},r:.2,w:'t'});if(!g.edge)out.push({pts:[g.s1,g.s2],w:'t',d:'thin'});end(L.b,g.N);return}
  out.push({pts:[L.a,g.s1,L.b,g.s2,L.a],w:'b'},{pts:[L.a,L.b],w:'t',d:'thin'},{pts:[g.s1,g.s2],w:'t',d:'thin'});end(L.b,g.N)}
const qTxt=w=>{const a=A();return a&&a.fmtL?a.fmtL(w,1):w+' cm'};
/* ギャザー：波線 */
function waveMark(out,pts,k){const L=G.polyLen(pts),n=Math.max(2,Math.round(L/(1.1*Math.min(k,2)))),h=.22*Math.min(k,2),q=[];for(let i=0;i<=n*8;i++){const p=along(pts,L*i/(n*8));q.push(add(p,perp(p.T),h*Math.sin(i/8*2*Math.PI)))}out.push({pts:q,w:'t'})}
function dartMark(out,P,s){const l1=P.pts[G.idx(P,s.a.from)],ap=P.pts[G.idx(P,s.a.to)],l2=P.pts[G.idx(P,s.b.to)];if(!l1||!ap||!l2)return;const M=mix(l1,l2,.5);
  out.push({pts:[l1,ap],w:'b'},{pts:[ap,l2],w:'b'},{pts:[l1,l2],w:'t',d:'thin'},{pts:[M,ap],w:'t',d:'thin'},{c:{x:ap.x,y:ap.y},r:.2,w:'t'})}
/* ボタン（○に＋）・ボタンホール（穴の線と両端の＋印・2mm の線・中心のボタン） */
function buttonMark(out,B){const r=(B.d||1.5)/2,p={x:B.x,y:B.y};if(B.kind==='hole'){out.push(...G.holeMarks(B));return}
  const q=r*.4;if(B.kind==='snap'||B.kind==='hook'){const v=r*.8;out.push({pts:[{x:p.x-v,y:p.y-v},{x:p.x+v,y:p.y+v}],w:'t'},{pts:[{x:p.x-v,y:p.y+v},{x:p.x+v,y:p.y-v}],w:'t'});return}
  out.push({c:p,r,w:'t',btn:1},{pts:[{x:p.x-q,y:p.y},{x:p.x+q,y:p.y}],w:'t'},{pts:[{x:p.x,y:p.y-q},{x:p.x,y:p.y+q}],w:'t'})}
/* 辺に沿う印：いせる（矢印が内向き）・伸ばす（外向き）・追い込む（二重の弧）・続けて裁つ（二重の半円） */
function edgeMark(out,P,pts,kind,k,r){const L=G.polyLen(pts);if(L<1)return;const F=G.flat(P.pts),m=along(pts,L/2);let sg=1;{const n=perp(m.T);if(!G.inside(F,m.x+n.x*.2,m.y+n.y*.2))sg=-1}
  const at=(d,o)=>{const q=along(pts,d);return add(q,perp(q.T),sg*o)};
  if(kind==='join'){for(const R of [.55*k,1*k]){const a=[];for(let i=0;i<=16;i++){const t=Math.PI*i/16;a.push(add(add(m,m.T,Math.cos(t)*R),perp(m.T),sg*Math.sin(t)*R))}out.push({pts:a,w:'t'})}return}
  const span=Math.min(L*.7,Math.max(6,12*k)),d0=(L-span)/2,h=Math.min(1.1*k,span*.16),arc=(s0,s1,o0,o1)=>{const a=[];for(let i=0;i<=20;i++){const t=i/20;a.push(at(s0+(s1-s0)*t,o0+(o1-o0)*4*t*(1-t)))}return a};
  const o=.35*k;if(kind==='oikomi'){out.push({pts:arc(d0,d0+span,o,o+h),w:'t'},{pts:arc(d0+span*.14,d0+span*.86,o,o+h*.75),w:'t'})}
  else{const a=arc(d0,d0+span,o+h*.9,o);out.push({pts:a,w:'t'});const s=Math.min(.6*k,span*.12),v0=unit(sub(a[1],a[0])),v1=unit(sub(a[19],a[20]));
    if(kind==='nobasu'){arrow(out,a[0],{x:-v0.x,y:-v0.y},s,'t');arrow(out,a[20],{x:-v1.x,y:-v1.y},s,'t')}else{arrow(out,add(a[0],v0,s*.6),v0,s,'t');arrow(out,add(a[20],v1,s*.6),v1,s,'t')}}
  const q=at(L/2,o+h+.75*k);text(out,EDGES[kind].n+(r?` ${r}%`:''),q,.75*k,ang(m.T))}
/* 等分線：同じ長さの弧を並べる */
function divMark(out,a,b,n,k){const L=G.dist(a,b),T=unit(sub(b,a)),nv=perp(T),w=L/n,h=Math.min(w*.28,1.4*k);out.push({pts:[a,b],w:'t'});
  for(let i=0;i<n;i++){const q=[];for(let j=0;j<=12;j++){const t=j/12;q.push(add(add(a,T,w*(i+t)),nv,-h*4*t*(1-t)))}out.push({pts:q,w:'t'})}}
function lineMark(out,P,L,k,first,run){const K=LINES[L.mk];if(!K)return;if(K.sh){if(G.dist(L.a,L.b)>.05)shapeMark(out,P,L,k);return}const T=unit(sub(L.b,L.a)),m=mix(L.a,L.b,.5);
  if(K.pt){const r=.45*k;if(K.pt===3){/* 線の交差を区別する印：斜めの2本線を2組 */for(const s of [1,-1]){const d=unit({x:T.x*Math.cos(.42*s)-T.y*Math.sin(.42*s),y:T.x*Math.sin(.42*s)+T.y*Math.cos(.42*s)}),n=perp(d),c=add(m,perp(T),s*.35*k);for(const o of [-.13,.13])out.push({pts:[add(add(c,n,o*k),d,-1.1*k),add(add(c,n,o*k),d,1.1*k)],w:'t'})}return}
    if(K.pt===1){const u=unit({x:T.x-T.y,y:T.x+T.y}),v=perp(u);out.push({pts:[add(m,u,-r),add(m,u,r)],w:'t'},{pts:[add(m,v,-r),add(m,v,r)],w:'t'})}
    text(out,K.t,add(m,{x:0,y:1},K.pt===1?1.15*k:0),.8*k);return}
  if(L.mk==='div'){divMark(out,L.a,L.b,Math.max(2,Math.min(20,Math.round(L.n||2))),k);return}
  const R=run||[L.a,L.b];if(L.mk==='gather')waveMark(out,R,k);else out.push({pts:R,w:K.d==='t'||K.d==='thin'?'t':'b',d:K.d==='b'||K.d==='t'?null:K.d});
  if(K.t&&first){if(run){/* カーブ：長さの真ん中の傾きに合わせる */const m2=along(run,G.polyLen(run)/2);label(out,K.t,m2,add(m2,m2.T,1),0,.8*k,1.4)}else if(L.mk==='gather')label(out,K.t,L.a,L.b,.5,.8*k,1.4);else label(out,K.t,L.a,L.b,Math.abs(T.y)>.7?.5:.12,.8*k)}}
/* カーブで引いた製図線（path が同じ線の列）を1本の折れ線にまとめる。破線の模様が途切れない。つながっていない所があれば null */
const runOf=(P,L,hid)=>{const ls=P.lines.filter(l=>l.path===L.path),eq=(a,b)=>G.dist(a,b)<1e-3;if(ls.length<2||ls.some(l=>l.mk!==L.mk||l.hidden||hid&&hid(l)))return null;const r=[ls[0].a,ls[0].b];for(let i=1;i<ls.length;i++){const l=ls[i],e=r[r.length-1];if(eq(l.a,e))r.push(l.b);else if(eq(l.b,e))r.push(l.a);else return null}return r};

/* 直角の印（角の内側に、辺に触れない小さな L）：外周の角と、内部線が外周に当たる所。90°になっていれば自動で付く */
const SQ=.5*RAD;
const rightAt=(out,p,u,v,room,k)=>{if(Math.abs(Math.PI/2-Math.acos(Math.max(-1,Math.min(1,dot(u,v)))))>SQ)return;const z=Math.min(k,2,room*.6);if(z<.25)return;const c=add(add(p,u,.2*z),v,.2*z),s=.32*z;out.push({pts:[add(c,u,s),c,add(c,v,s)],w:'t',sq:1})};
function rightMarks(out,P,skip,k){const n=P.pts.length;if(n<3)return;const F=G.flat(P.pts);
  /* 角での辺の向き：カーブの辺はハンドルの向き（接線） */
  const dirOut=i=>{const p=P.pts[i],q=P.pts[(i+1)%n];if(p.ho&&hyp(p.ho.x,p.ho.y)>1e-3)return unit(p.ho);if(q.hi)return unit({x:q.x+q.hi.x-p.x,y:q.y+q.hi.y-p.y});return unit(sub(q,p))};
  const dirIn=i=>{const p=P.pts[i],q=P.pts[(i-1+n)%n];if(p.hi&&hyp(p.hi.x,p.hi.y)>1e-3)return unit(p.hi);if(q.ho)return unit({x:q.x+q.ho.x-p.x,y:q.y+q.ho.y-p.y});return unit(sub(q,p))};
  for(let i=0;i<n;i++){const p=P.pts[i];if(skip.has(p.id))continue;const u=dirOut(i),v=dirIn(i),room=Math.min(G.dist(p,P.pts[(i+1)%n]),G.dist(p,P.pts[(i-1+n)%n]));if(!G.inside(F,p.x+(u.x+v.x)*.05,p.y+(u.y+v.y)*.05))continue;rightAt(out,p,u,v,room,k)}
  for(const L of P.lines||[]){if(L.hidden||L.path||L.kind==='tuck'||L.kind==='pleat'||L.kind==='shirr'||(L.mk&&LINES[L.mk]&&(LINES[L.mk].pt||LINES[L.mk].sh)))continue;const len=G.dist(L.a,L.b);if(len<1)continue;
    for(const [p,o] of [[L.a,L.b],[L.b,L.a]]){const q=G.nearestEdge(F,p.x,p.y);if(!q||q.d>.06)continue;const e=unit(sub(F[(q.i+1)%F.length],F[q.i]));if(P.pts.some(z=>G.dist(z,p)<.3))continue;rightAt(out,p,unit(sub(o,p)),e,len,k)}}}

/* パーツ P の記号ぜんぶ。k：文字や矢印の大きさの倍率（画面で小さくなりすぎない用）。いせる・伸ばすなどの印は「いせ・わ」ツールで付けた辺（P.ez）だけ。縫い合わせる長さが違っても自動では付けない */
function prims(P,st,o){o=o||{};const k=o.k||1,out=[];if(!P.pts)return out;
  /* 折り角度を入れた内部線（線のオブジェクト）は、折り山線の記号にする */if(P.kind==='line'){if(P.fold&&P.pts.length>1){const F=G.fl(P),h=Math.floor((F.length-1)/2);out.push({pts:F,w:'b',d:'dash'});label(out,LINES.fold.t,F[h],F[h+1],.5,.8*k)}return out}const skip=new Set();
  for(const s of st.seams||[]){if(s.kind==='dart'&&s.a.p===P.id){for(const id of [s.a.from,s.a.to,s.b.to])skip.add(id);dartMark(out,P,s)}else if((s.kind==='tuck'||s.kind==='pleat')&&s.a.p===P.id&&s.a.line)tuckMark(out,P,s,st,k)}
  if(!P.open){const ez=P.ez||{};for(let i=0;i<P.pts.length;i++){const id=P.pts[i].id,z=ez[id];if(z&&EDGES[z.k])edgeMark(out,P,edgePts(P,i),z.k,k,z.k==='join'?0:z.r);}}
  const seen=new Set(),runs=new Set();for(const L of P.lines||[]){if(L.hidden||(o.hid&&o.hid(L)))continue;const first=!L.path||!seen.has(L.path);if(L.path)seen.add(L.path);
    if(L.mk){const K=LINES[L.mk],n0=out.length;let run=null;if(L.path&&K&&!K.pt&&!K.sh&&L.mk!=='div'){if(runs.has(L.path))continue;run=runOf(P,L,o.hid);if(run)runs.add(L.path)}
      lineMark(out,P,L,k,first,run);if(K&&K.c)for(let i=n0;i<out.length;i++)out[i].col=K.c}else if(L.fold&&L.kind!=='tuck'&&L.kind!=='pleat')lineMark(out,P,{...L,mk:'fold'},k,first)}
  for(const B of P.buttons||[])buttonMark(out,B);
  if(!P.open&&opt().mkSq!==false)rightMarks(out,P,skip,k);
  /* 毛並みの文字（矢印の線は地の目の線として別に描く） */
  {const g=G.grainSeg(P),t=P.nap==='nade'?'なで毛':P.nap==='gyaku'?'逆毛':'';if(t&&P.pts.length>2&&G.grainOn(P)){const T=unit(sub(g[1],g[0])),h=.8*k,r0=ang(T);if(Math.abs(r0)<45)label(out,t,g[0],g[1],.5,h);
    /* たてに近い線では、本と同じく線の左に1文字ずつたて書き */else{const r=r0>0?r0-90:r0+90,d={x:-Math.sin(r*RAD),y:Math.cos(r*RAD)},m=add(mix(g[0],g[1],g[1].y>g[0].y?.7:.3),{x:-Math.cos(r*RAD),y:-Math.sin(r*RAD)},h*.95);[...t].forEach((c,i)=>text(out,c,add(m,d,(i-(t.length-1)/2)*h*1.05),h,r))}}}
  return out}

/* ---------- 描く（2D・SVG・DXF） ---------- */
const DASH={dash:[1,.45],thin:[.4,.25],dd:[1.2,.3,.2,.3]};
const f3=v=>(+v).toFixed(3);
/* 2Dの画面 */
const mkK=c=>Math.max(1,Math.min(4,9*c.u/.8));
const svg=(P,st,c)=>opt().mkShow===false?'':drawP(prims(P,st,{k:mkK(c),hid:c.hid}),c);
function drawP(M,c){const k=mkK(c),cl=opt().mkCol!==false;let s='';
  for(const m of M){if(m.btn)continue;const cs=cl&&m.col?` style="stroke:var(--mk-${m.col})"`:'',ct=cl&&m.col?` style="fill:var(--mk-${m.col})"`:'';
    if(m.s!=null){s+=`<text class="mkt"${ct} x="${f3(m.x)}" y="${f3(m.y)}" font-size="${f3(m.h)}" text-anchor="middle" dominant-baseline="central"${m.rot?` transform="rotate(${m.rot.toFixed(1)} ${f3(m.x)} ${f3(m.y)})"`:''}>${esc(m.s)}</text>`;continue}
    const w=`stroke-width="${c.sw(m.w==='b'?1.8:1)}"`;if(m.c){s+=`<circle class="mk"${cs} cx="${f3(m.c.x)}" cy="${f3(m.c.y)}" r="${f3(m.r)}" ${w}/>`;continue}
    s+=`<polyline class="mk${m.sq?' sq':''}"${cs} points="${m.pts.map(p=>f3(p.x)+','+f3(p.y)).join(' ')}" ${w}${m.d?` stroke-dasharray="${DASH[m.d].map(v=>f3(v*Math.min(k,2))).join(' ')}"`:''}/>`}
  return s}
/* 書き出す時：T でパーツの座標 → 用紙の座標 */
const exp=(P,st,T)=>prims(P,st).map(m=>m.s!=null?{...m,...T(m)}:m.c?{...m,c:T(m.c)}:{...m,pts:m.pts.map(T)});
const svgOut=L=>L.map(m=>m.s!=null?`<text x="${f3(m.x)}" y="${f3(m.y+m.h*.35)}" font-size="${f3(m.h)}" text-anchor="middle" font-family="Hiragino Sans, sans-serif" fill="#000" stroke="none"${m.rot?` transform="rotate(${m.rot.toFixed(1)} ${f3(m.x)} ${f3(m.y)})"`:''}>${esc(m.s)}</text>`
  :m.c?`<circle cx="${f3(m.c.x)}" cy="${f3(m.c.y)}" r="${f3(m.r)}" fill="none" stroke="#000" stroke-width="0.03"/>`
  :`<polyline points="${m.pts.map(p=>f3(p.x)+','+f3(p.y)).join(' ')}" fill="none" stroke="#000" stroke-width="${m.w==='b'?.06:.03}"${m.d?` stroke-dasharray="${DASH[m.d].join(' ')}"`:''}/>`).join('');
/* DXF：線・文字の書き方は呼ぶ側が渡す */
const dxfOut=(L,o)=>{for(const m of L){if(m.s!=null)o.text(m,m.h,m.s);else if(m.c){const n=24,q=[];for(let i=0;i<n;i++)q.push({x:m.c.x+m.r*Math.cos(2*Math.PI*i/n),y:m.c.y+m.r*Math.sin(2*Math.PI*i/n)});o.poly(q,true)}else if(m.pts.length===2)o.line(m.pts[0],m.pts[1]);else o.poly(m.pts,false)}};

/* ---------- ツール ---------- */
let D=null,hov=null,C=null;/* C：カーブで引いている途中の点（パーツの座標）{P,pts,cur} */
const TOOLS=new Set(['mkl','grainT','mke']);
const HINT={mkl:'製図線：右のパネルで種類を選び、パーツをドラッグ（Shiftで45°）。クリックなら端から端まで引きます。タック・ダーツは辺から内側へドラッグ。BP などはクリック',
  grainT:'地の目：布目の向きにドラッグ（Shiftで45°きざみ）。3Dの布の伸び方も変わります',
  mke:'いせ・わ：右のパネルで種類を選び、辺をクリック（もう一度で外す）。3Dの布も縮む・伸びる'};
const locP=(P,q)=>({x:q.x-P.ox,y:q.y-P.oy}),r3=p=>({x:+p.x.toFixed(3),y:+p.y.toFixed(3)});
const target=q=>{const P=I().pieceAt(q);if(P&&P.kind!=='line'&&!P.open)return P;const s=PS.draft.findSeg(q,{noLine:true});return s&&s.P.kind!=='line'&&!s.P.open?s.P:null};
/* 点 p を通る縦／横の線を、パーツの端から端まで */
function through(P,p,ax){const F=G.flat(P.pts),h=ax==='h',c=h?p.y:p.x,v=h?p.x:p.y,X=[];for(let i=0;i<F.length;i++){const a=F[i],b=F[(i+1)%F.length],a1=h?a.y:a.x,b1=h?b.y:b.x;if((a1>c)===(b1>c))continue;const t=(c-a1)/(b1-a1);X.push(h?a.x+(b.x-a.x)*t:a.y+(b.y-a.y)*t)}
  X.sort((a,b)=>a-b);const lo=X.filter(x=>x<=v).pop(),hi=X.find(x=>x>=v);if(lo==null||hi==null||hi-lo<.5)return null;return h?[{x:lo,y:c},{x:hi,y:c}]:[{x:c,y:lo},{x:c,y:hi}]}
const snapQ=(q,e)=>{const s=I().snapPt?I().snapPt(q,e||{}):q;return{x:s.x,y:s.y}};
const ortho=(a,b,e)=>{if(!e||!e.shiftKey)return b;const dx=b.x-a.x,dy=b.y-a.y,l=hyp(dx,dy),t=Math.round(Math.atan2(dy,dx)/(Math.PI/4))*(Math.PI/4);return{x:a.x+l*Math.cos(t),y:a.y+l*Math.sin(t)}};
const isSh=k=>!!LINES[k].sh,canCv=k=>!LINES[k].sh&&!LINES[k].pt&&k!=='div'&&k!=='fold';
const shQ=k=>Math.max(.1,Math.min(50,+(opt().mkQ||{})[k]||LINES[k].q0));
/* タック・ダーツ：口を外周にのせて、口 → 先の向きにそろえる。クリックだけなら、近い辺から直角に内側へ */
function shapeEnds(P,k,a,b,far){const K=LINES[k],F=G.flat(P.pts),tol=Math.max(.4,12*I().px());
  if(K.sh==='dia'){if(far)return[a,b];const D=down(P);return[add(a,D,-K.l0/2),add(a,D,K.l0/2)]}
  const put=p=>{const q=G.nearestEdge(F,p.x,p.y);if(!q||q.d>tol)return null;return{...mix(F[q.i],F[(q.i+1)%F.length],q.t),i:q.i}};let pa=put(a);
  if(!far){if(!pa)return null;const T=unit(sub(F[(pa.i+1)%F.length],F[pa.i]));let n=perp(T);if(!G.inside(F,pa.x+n.x*.2,pa.y+n.y*.2))n={x:-n.x,y:-n.y};return[pa,add(pa,n,K.l0)]}
  const pb=put(b);if(!pa&&pb){return[pb,a]}return[pa||a,b]}
/* 画面の左右（dir=1 右・-1 左）→ a→b の線から見た向き */
const tdOf=(a,b,dir)=>dir?fdOf(perp(unit(sub(b,a))),dir):0;
/* クリックした点を通る、なめらかな線（折れ線にして返す） */
function smooth(p){if(p.length<3)return p.slice();const o=[p[0]];for(let i=0;i<p.length-1;i++){const a=p[i-1]||p[i],b=p[i],c=p[i+1],d=p[i+2]||c,n=Math.max(4,Math.min(24,Math.round(G.dist(b,c)/1.2)));for(let j=1;j<=n;j++){const t=j/n,t2=t*t,t3=t2*t,f=e=>.5*(2*b[e]+(c[e]-a[e])*t+(2*a[e]-5*b[e]+4*c[e]-d[e])*t2+(3*b[e]-a[e]-3*c[e]+d[e])*t3);o.push({x:f('x'),y:f('y')})}}return o}
function curveEnd(){const c=C,app=A();C=null;if(!c||c.pts.length<2||!app.st.pieces.includes(c.P)){I().render();return}const k=lineK(),q=smooth(c.pts),path=q.length>2?G.uid('lp'):null;let f=null;
  app.apply(()=>{for(let i=0;i+1<q.length;i++){const L=newLine(c.P,k,q[i],q[i+1]);if(path)L.path=path;f=f||L}app.select({type:'line',p:c.P.id,l:f.id});return true});app.hint(`${LINES[k].n}をカーブで入れました`)}
function newLine(P,k,a,b){const K=LINES[k],L={id:G.uid('l'),kind:'mark',mk:k,a:r3(a),b:r3(b)};if(K.no3d)L.no3d=true;if(k==='fold')L.fold=Math.max(0,Math.min(180,+(opt().mkFold??180)));if(k==='div')L.n=Math.max(2,Math.min(20,Math.round(opt().mkDiv||2)));if(isSh(k)){L.q=shQ(k);if(LINES[k].sh==='tuck')L.td=tdOf(a,b,+(opt().tuckDir??1))}(P.lines||(P.lines=[])).push(L);return L}
function setGrain(P,a,b){const k=grainK(),v=k==='gyaku'?sub(a,b):sub(b,a);let g=Math.atan2(v.x,v.y)/RAD;if(k==='line'){if(g>90.001)g-=180;if(g<=-89.999)g+=180}/* だいたい縦・横・45° なら、ぴったりにそろえる */{const n=Math.round(g/45)*45;if(Math.abs(g-n)<3)g=n}if(k==='line')delete P.nap;else P.nap=k;G.grainPut(P,g,mix(a,b,.5),G.dist(a,b))}

/* ---------- 地の目の編集（線のドラッグ・右クリック・右のパネル） ---------- */
/* 矢じりが両側にある線は 180° 回しても同じなので、-90°〜90° にそろえる。毛並みがある時は上下の向きを残す */
const gnorm=(P,g)=>{g=((g%360)+540)%360-180;if(!P.nap){if(g>90.001)g-=180;if(g<=-89.999)g+=180}return +g.toFixed(1)||0};
/* 角度・線の真ん中（パーツの座標）・長さで決める */
G.grainPut=(P,deg,m,l)=>{P.grain=gnorm(P,deg);P.gs=1;const D=gdown(P),v=sub(m,cen(P));P.gl={u:+dot(v,D).toFixed(3),s:+dot(v,perp(D)).toFixed(3),l:+Math.max(1,l).toFixed(2)}};
/* 角度だけ変える。場所を決めてある線は、線の真ん中を動かさずに回す */
G.grainTurn=(P,deg)=>{deg=+deg||0;if(!P.gl){P.grain=gnorm(P,deg);P.gs=1;return}const s=G.grainSeg(P);G.grainPut(P,deg,mix(s[0],s[1],.5),G.dist(s[0],s[1]))};
/* 線の真ん中の位置（パーツの外枠の中心から。右・下が＋）と長さ */
G.grainPos=P=>{const s=G.grainSeg(P),b=G.bbox(G.flat(P.pts)),m=mix(s[0],s[1],.5),r=v=>+v.toFixed(2)||0;return{x:r(m.x-b.cx),y:r(m.y-b.cy),l:r(G.dist(s[0],s[1]))}};
/* 位置・長さを数字で決める。線の真ん中がパーツの外になる時は変えずに false */
G.grainMove=(P,o)=>{const q={...G.grainPos(P),...o},b=G.bbox(G.flat(P.pts)),m={x:b.cx+ +q.x,y:b.cy+ +q.y};if(!(+q.l>0)||!G.inside(G.flat(P.pts),m.x,m.y))return false;G.grainPut(P,G.grainDeg(P),m,+q.l);return true};
const GOUT='線の真ん中がパーツの外になるので、変えませんでした';
/* gE：線を編集しているパーツの id（この時だけ線の真ん中をつかんで動かせる）、gD：ドラッグ中、gC：線のクリック待ち */
let gE=null,gD=null,gC=null;
const gPiece=()=>{const s=A().sel;if(!s||s.type!=='piece'||(s.multi||[]).length||!['select','direct','ptrans'].includes(A().tool))return null;const P=A().st.pieces.find(x=>x.id===s.p);return P&&!P.hidden&&!P.locked&&G.grainOn(P)?P:null};
const gWorld=P=>G.grainSeg(P).map(p=>({x:p.x+P.ox,y:p.y+P.oy}));
/* 線が画面で短すぎる時は、編集を選んだ時だけ端の丸を出す（パーツを動かすじゃまにならないように） */
const gHandles=(P,s)=>A().opt.grShow!==false&&(gE===P.id||G.dist(s[0],s[1])>36*I().px());
const segD=(s,q)=>G.proj(s[0],s[1],q.x,q.y).d;
function gDown(e,q,h){if(e.button!==0||h.pt||h.hd||h.bbh||h.bbr||h.tx||h.il)return false;const P=gPiece();if(!P){gE=null;return false}
  const u=I().px(),s=gWorld(P),t=e.pointerType==='touch'?16:8,d=s.map(p=>G.dist(p,q)),i=d[0]<d[1]?0:1,near=segD(s,q)<(t*.75)*u;let k=null;
  if(gHandles(P,s)&&d[i]<t*u&&!e.shiftKey)k='turn';else if(gE===P.id&&near)k='move';
  if(k){/* 続けてつかんだ時にダブルクリックと数えない */E._ld=null;gE=P.id;gD={P,k,i,q0:q,m:mix(s[0],s[1],.5),o:JSON.stringify([P.grain,P.gs,P.gl]),snap:JSON.stringify(A().st),moved:false};I().render();return true}
  if(near&&!e.shiftKey&&!e.altKey&&A().opt.grShow!==false)gC={id:P.id,x:e.clientX,y:e.clientY};else gE=null;return false}
function gMove(e,q){if(!gD)return false;const {P,k,i,q0,m}=gD,u=I().px();if(!gD.moved&&G.dist(q,q0)<3*u)return true;gD.moved=true;
  if(k==='turn'){const v=i?sub(q,m):sub(m,q),l=hyp(v.x,v.y);if(l<.5)return true;let g=Math.atan2(v.x,v.y)/RAD;if(e.shiftKey)g=Math.round(g/15)*15;else if(!e.altKey){const n=Math.round(g/45)*45;if(Math.abs(g-n)<3)g=n}
    G.grainPut(P,g,{x:m.x-P.ox,y:m.y-P.oy},l*2);
    /* -90°〜90° にそろえて線の上下が入れ替わったら、つかんでいる端も入れ替える */const s=gWorld(P);gD.i=G.dist(s[0],q)<G.dist(s[1],q)?0:1}
  else{let c=add(m,sub(q,q0),1);if(e.shiftKey){if(Math.abs(q.x-q0.x)>Math.abs(q.y-q0.y))c.y=m.y;else c.x=m.x}const F=G.flat(P.pts),b=G.bbox(F);c={x:c.x-P.ox,y:c.y-P.oy};
    if(!e.altKey&&!e.shiftKey){if(Math.abs(c.x-b.cx)<6*u)c.x=b.cx;if(Math.abs(c.y-b.cy)<6*u)c.y=b.cy}
    if(G.inside(F,c.x,c.y)){const s=G.grainSeg(P);G.grainPut(P,G.grainDeg(P),c,G.dist(s[0],s[1]))}}
  I().render();return true}
const gBack=()=>{const [a,b,c]=JSON.parse(gD.o),P=gD.P;for(const [k,v] of [['grain',a],['gs',b],['gl',c]])if(v==null)delete P[k];else P[k]=v;gD=null;I().render()};
const gSay=P=>{const g=gnorm(P,G.grainDeg(P)),a=Math.abs(g);return`${g}°${a===0||a===180?'・縦地':a===90?'・横地':a===45||a===135?'・バイアス':''}`};
function gUp(){if(!gD)return false;const d=gD,app=A();if(!d.moved){gD=null;I().render();return true}gD=null;app.commit(d.snap,true);app.refreshMats&&app.refreshMats();app.panel();const p=G.grainPos(d.P);app.hint(d.k==='turn'?`「${d.P.name}」の地の目：${gSay(d.P)}`:`「${d.P.name}」の地の目の位置：横 ${app.fmtL(p.x,1)}・縦 ${app.fmtL(p.y,1)}`);return true}
/* 選んだパーツの線を動かさずにクリックしたら、線の編集にする */
addEventListener('pointerup',e=>{const c=gC;gC=null;if(!c||Math.hypot(e.clientX-c.x,e.clientY-c.y)>4)return;setTimeout(()=>{const P=gPiece();if(P&&P.id===c.id)grainEdit(P)},0)});
function grainEdit(P){const app=A();if(!['select','direct'].includes(app.tool))app.setTool('select');app.select({type:'piece',p:P.id});gE=P.id;I().render();app.hint('地の目の編集：端の丸をドラッグで向きと長さ（Shiftで15°きざみ）・線をドラッグで移動・Escで終わり')}
/* 右クリックした所に地の目の線があれば、そのパーツ */
const grainHit=q=>{if(A().opt.grShow===false)return null;const P=I().pieceAt(q);return P&&!P.locked&&G.grainOn(P)&&segD(gWorld(P),q)<7*I().px()?P:null};
function gOverlay(c){if(gE&&A().sel.p!==gE)gE=null;const P=gPiece();if(!P||A().opt.grShow===false)return'';const s=gWorld(P),on=gE===P.id;if(!gHandles(P,s))return'';let h='';
  if(on)h+=`<line class="glE" x1="${f3(s[0].x)}" y1="${f3(s[0].y)}" x2="${f3(s[1].x)}" y2="${f3(s[1].y)}" stroke-width="${c.sw(2)}"/>`;
  for(const p of s)h+=`<circle class="glH${on?' on':''}" cx="${f3(p.x)}" cy="${f3(p.y)}" r="${c.sw(on?5:4)}" stroke-width="${c.sw(1.4)}"/>`;
  if(gD&&gD.moved&&gD.k==='turn'){const p=s[gD.i];h+=`<text class="len" x="${f3(p.x+12*c.u)}" y="${f3(p.y-10*c.u)}" font-size="${c.fs(12)}">${gSay(P)}</text>`}
  return h}
/* 右クリックの項目。ei：右クリックした辺 */
const grainMenu=(P,it,ei)=>{const g=gnorm(P,G.grainDeg(P)),on=(k,v,l)=>it(k,(Math.abs(g-v)<.05?'✓ ':'')+l);
  return it('gnEdit','線をドラッグで編集')+it('gnDlg',`角度・位置を数字で決める…（今 ${g}°）`)+'<hr>'+on('gn0',0,'縦地（0°）')+on('gn90',90,'横地（90°）')+on('gn45',45,'バイアス（45°）')+on('gn-45',-45,'バイアス（-45°）')+(ei!=null?it('gnE','この辺と平行にする'):'')+'<hr>'+it('gnR','90° 回す')+it('gnC','線をパーツの真ん中に戻す')};
function grainRun(c,P,L,ei){const app=A();if(c==='gnEdit'){grainEdit(P);return}
  if(c==='gnDlg'){const p=G.grainPos(P),m=L.length>1;app.dialog(`地の目 — ${m?L.length+'枚':P.name}`,[['a','角度 (°)',gnorm(P,G.grainDeg(P))],...(m?[]:[['x','横（右が＋）(cm)',p.x],['y','縦（下が＋）(cm)',p.y],['l','線の長さ (cm)',p.l]])],v=>{app.apply(()=>{for(const Q of L)G.grainTurn(Q,v.a);if(!m&&['x','y','l'].some(k=>+v[k]!==p[k])&&!G.grainMove(P,{x:+v.x,y:+v.y,l:+v.l}))app.hint(GOUT);return true});app.refreshMats&&app.refreshMats()},{any:1});return}
  app.apply(()=>{for(const Q of L){if(c==='gnC')delete Q.gl,Q.gs=1;else if(c==='gnR')G.grainTurn(Q,G.grainDeg(Q)+90);else if(c==='gnE'){const a=P.pts[ei],b=a&&P.pts[(ei+1)%P.pts.length];if(!b)return false;G.grainTurn(Q,Math.atan2(b.x-a.x,b.y-a.y)/RAD)}else G.grainTurn(Q,+c.slice(2))}return true});
  app.refreshMats&&app.refreshMats();if(!window.__noToast)app.hint(`地の目：${gSay(P)}${L.length>1?`（${L.length}枚）`:''}`)}
/* 右のパネル */
function grainHTML(P,n){if(!G.grainOn(P))return'';const g=gnorm(P,G.grainDeg(P)),p=G.grainPos(P),nr=(k,l,v,st)=>`<div class="row"><label for="f-${k}">${l}</label><input type="number" id="f-${k}" data-k="${k}" step="${st}" value="${v}"></div>`;
  return`<h3>地の目</h3><div class="btns" style="flex-wrap:wrap">${[[0,'縦地 0°'],[90,'横地 90°'],[45,'バイアス 45°'],[-45,'バイアス -45°']].map(([v,l])=>`<button class="btn sm${Math.abs(g-v)<.05?' on':''}" data-gna="${v}">${l}</button>`).join('')}</div>`
    +nr('grain','角度 (°)',g,1)+(n>1?'':nr('gl.x','横の位置 (cm)',p.x,.5)+nr('gl.y','縦の位置 (cm)',p.y,.5)+nr('gl.l','線の長さ (cm)',p.l,1))+`<p class="note">位置はパーツの中心から（右・下が＋）。型紙の線の端の丸をドラッグしても回せます。</p>`}

function down2(e,q,h,tool){if(!TOOLS.has(tool))return false;const app=A();
  if(tool==='mke'){const s=PS.draft.findSeg(q,{noLine:true});if(!s||s.P.open||s.P.kind==='line'){app.hint(HINT.mke);return true}const P=s.P,id=P.pts[s.i].id,k=edgeK();let on=true;
    app.apply(()=>{if(k==='wa'){P.foldE=P.foldE||{};if(P.foldE[id]){delete P.foldE[id];on=false}else P.foldE[id]=true;if(!Object.keys(P.foldE).length)delete P.foldE}
      else{P.ez=P.ez||{};if(P.ez[id]&&P.ez[id].k===k){delete P.ez[id];on=false}else{P.ez[id]={k};if(EDGES[k].r)P.ez[id].r=Math.max(1,Math.min(30,+(opt().mkEz??EDGES[k].r)))}if(!Object.keys(P.ez).length)delete P.ez}
      app.select({type:'edge',p:P.id,i:s.i});return true});
    app.hint(on?`「${EDGES[k].n}」を入れました${k==='wa'?'・半身は右のパネルの「全身に開く」で3Dに着せられます':''}`:`「${EDGES[k].n}」を外しました`);return true}
  if(tool==='mkl'&&C&&!canCv(lineK()))C=null;
  if(tool==='mkl'&&opt().mkCv&&canCv(lineK())){const P=C?C.P:target(q);if(!P||!app.st.pieces.includes(P)){C=null;app.hint('パーツの中をクリックして始めてください');return true}
    const p=locP(P,C?ortho({x:C.pts[C.pts.length-1].x+P.ox,y:C.pts[C.pts.length-1].y+P.oy},e.shiftKey?q:snapQ(q,e),e):snapQ(q,e));if(C&&G.dist(C.pts[C.pts.length-1],p)<Math.max(.05,(e.pointerType==='touch'?14:6)*I().px())){curveEnd();return true}
    if(C)C.pts.push(p);else C={P,pts:[p]};C.cur=null;app.hint('カーブ：通る点を順にクリック・最後の点をもう一度クリックか Enter で決定（Delete で1つ戻す・Esc でやめる）');I().render();return true}
  /* タック・ダーツは、辺の少し外側からでも始められる */const P=target(q);if(!P){app.hint(HINT[tool]);return true}
  const a=snapQ(q,e);D={P,tool,a,b:a,q0:q};return true}
function move(e,q){const t=A().tool;if(D){if(D.tool!==t)D=null;else{D.b=ortho(D.a,e.shiftKey?q:snapQ(q,e),e);I().render();return true}}
  if(C){if(t!=='mkl')C=null;else{C.cur=locP(C.P,snapQ(q,e));I().render();return true}}
  if(t==='mke'){const s=PS.draft.findSeg(q,{noLine:true});hov=s&&!s.P.open?{P:s.P,i:s.i}:null;I().render();return true}hov=null;return false}
function up(){if(!D)return false;const app=A(),{P,tool,a,b}=D;D=null;const la=locP(P,a),lb=locP(P,b),far=G.dist(a,b)>Math.max(.3,5*I().px());
  if(!app.st.pieces.includes(P))return true;
  if(tool==='grainT'){if(!far){app.hint(HINT.grainT);I().render();return true}app.apply(()=>{setGrain(P,la,lb);app.select({type:'piece',p:P.id});return true});app.hint(`「${P.name}」の地の目を入れました（${P.grain}°${P.nap?'・'+GRAINS[P.nap].slice(4):''}）`);return true}
  const k=lineK(),K=LINES[k];let p=[la,lb];if(K.pt)p=[{x:la.x-.5,y:la.y},{x:la.x+.5,y:la.y}];else if(isSh(k)){p=shapeEnds(P,k,la,lb,far);if(!p){app.hint(`${K.n}：辺の上をクリックするか、辺から内側へドラッグしてください`);I().render();return true}if(G.dist(p[0],p[1])<.3)return true}else if(!far){p=through(P,la,K.ax);if(!p){app.hint('パーツの内側をクリックかドラッグしてください');I().render();return true}}
  app.apply(()=>{const L=newLine(P,k,p[0],p[1]);app.select({type:'line',p:P.id,l:L.id});return true});
  app.hint(`${K.n}を入れました${k==='open'?'・右のパネルの「前を開く」で、3Dでも開きます':k==='cf'||k==='cb'?'・3Dではこの線を体の中心に合わせます':K.sh?`（幅 ${qTxt(shQ(k))}）・右のパネルで幅を変えられます`:''}`);return true}
function key(e){if(C){if(e.key==='Enter'){curveEnd();return true}if(e.key==='Escape'){C=null;I().render();return true}if(e.key==='Backspace'||e.key==='Delete'){C.pts.pop();if(!C.pts.length)C=null;I().render();return true}}if(e.key==='Escape'&&gD){gBack();return true}if(e.key==='Escape'&&gE){gE=null;I().render();A().hint('地の目の編集を終わりました');return true}if(e.key==='Escape'&&D){D=null;I().render();return true}return false}
function overlay(c){const t=A().tool;let s='';if(D&&t==='grainT'){const k=grainK(),r=k==='gyaku';for(const L of grainPts(r?D.b:D.a,r?D.a:D.b,k,9*c.u))s+=`<polyline class="prev" points="${L.map(p=>p.x+','+p.y).join(' ')}" fill="none" stroke-width="${c.sw(1)}"/>`}
  /* 引いている途中も、できあがりと同じ見た目で出す */if(t==='mkl'&&(D||C)&&A().st.pieces.includes((D||C).P)){const k=lineK(),K=LINES[k],P=(D||C).P,out=[];
    if(C){const p=C.cur?[...C.pts,C.cur]:C.pts,r=smooth(p);if(r.length>1)lineMark(out,P,{mk:k,a:r[0],b:r[1]},mkK(c),true,r);for(const z of C.pts)out.push({c:z,r:3*c.u,w:'t'})}
    else if(!K.pt&&G.dist(D.a,D.b)>.3){let p=[locP(P,D.a),locP(P,D.b)];if(K.sh)p=shapeEnds(P,k,p[0],p[1],true);lineMark(out,P,{mk:k,a:p[0],b:p[1],n:Math.max(2,Math.min(20,Math.round(opt().mkDiv||2))),q:K.sh?shQ(k):undefined,td:K.sh==='tuck'?tdOf(p[0],p[1],+(opt().tuckDir??1)):undefined},mkK(c),true)}
    for(const m of out)m.col=K.c;s+=`<g transform="translate(${P.ox} ${P.oy})">${drawP(out,c)}</g>`}
  if(hov&&t==='mke'&&A().st.pieces.includes(hov.P)&&hov.i<hov.P.pts.length)s+=`<polyline class="dhl" points="${edgePts(hov.P,hov.i).map(p=>(p.x+hov.P.ox)+','+(p.y+hov.P.oy)).join(' ')}" fill="none" stroke-width="${c.sw(3)}"/>`;return s}
/* 作図ツールの入口に足す（editor2d は PS.draft だけを呼ぶ） */
{const d=PS.draft,o={...d};d.down=(e,q,h,t)=>down2(e,q,h,t)||gDown(e,q,h)||o.down(e,q,h,t);d.move=(e,q)=>gMove(e,q)||move(e,q)||o.move(e,q);d.up=(e,q)=>gUp()||up()||o.up(e,q);d.key=e=>key(e)||o.key(e);d.svg=c=>o.svg(c)+overlay(c)+gOverlay(c);Object.assign(d.HINT,HINT)}

/* ---------- 右のパネル ---------- */
const btn=(at,v,cur,l)=>`<button class="btn sm${v===cur?' on':''}" data-${at}="${v}">${l}</button>`;
const numRow=(k,l,v,st)=>`<div class="row"><label for="f-${k}">${l}</label><input type="number" id="f-${k}" data-k="${k}" step="${st||1}" value="${v}"></div>`;
const LG=[['中心・あき',['cf','cb','open','front']],['タック・ダーツ',['tuck','pleat','dart','dia','gather']],['線',['facing','fold','yoke','pocket','stitch','sew','guide','div']],['基準線',['BL','WL','MHL','HL','EL','KL','cw','bw']],['点',['BP','SNP','FNP','BNP','SP','AH','nstop','astop','cross']],['操作',['tatamu','kiri']]];
/* 2D の上に出る線種バーに、いつも出す物（残りは「ほか」） */
const QUICK=['cf','cb','open','tuck','dart','dia','facing','fold','BL','WL','HL','BP'];
const sName=x=>LINES[x].q||LINES[x].n;
/* 線種の見本 */
function swatch(x){const K=LINES[x],st=K.c?`style="stroke:var(--mk-${K.c})"`:'',da={dash:'5 2.5',thin:'2 2',dd:'7 2 1.5 2'}[K.d],g=K.pt===3?'<path d="M9 2l6 10M12 2l6 10M18 2L12 12M15 2L9 12"/>':K.pt===2?'<path d="M5 12Q13 10 21 2"/>':K.pt?'<path d="M9 3l8 8M17 3l-8 8"/>':x==='tuck'?'<path d="M8 1v12M18 1v12M8 9L18 3"/>':x==='pleat'?'<path d="M8 1v12M18 1v12M8 8l10-5M8 12l10-5"/>':x==='dart'?'<path d="M7 1l6 12 6-12"/>':x==='dia'?'<path d="M13 1l5 6-5 6-5-6z"/>':x==='gather'?'<path d="M2 7q2.75-6 5.5 0t5.5 0 5.5 0 5.500 0"/>':x==='div'?'<path d="M2 10h22M2 10q5.500-8 11 0q5.500-8 11 0"/>':`<path d="M1 7h24"${da?` stroke-dasharray="${da}"`:''} stroke-width="${K.d==='b'||K.d==='dash'||K.d==='dd'?2.2:1.2}"/>`;return`<svg class="mksw" viewBox="0 0 26 14" ${st}>${g}</svg>`}
const kindBtn=(x,cur,nm)=>`<button class="btn sm mkk${x===cur?' on':''}" data-mkl="${x}" aria-pressed="${x===cur}" title="${esc(LINES[x].n)}">${swatch(x)}<span>${esc(nm||LINES[x].n)}</span></button>`;
const dirSeg=(at,cur)=>`<span class="seg3">${[[-1,'← 左'],[1,'右 →'],[0,'なし']].map(([v,l])=>btn(at,String(v),String(cur),l)).join('')}</span>`;
const cvSeg=()=>`<span class="seg3">${[['','直線'],['1','カーブ']].map(([v,l])=>btn('mkcv',v,opt().mkCv?'1':'',l)).join('')}</span>`;
const qRow=(at,l,v)=>`<div class="row"><label for="f-${at}">${l}</label><input type="number" id="f-${at}" data-${at} min="0.1" max="50" step="0.5" value="${v}"></div>`;
const qLbl=k=>LINES[k].sh==='tuck'?'たたむ量 (cm)':'ダーツの幅 (cm)';
/* 2D の上の線種バー：製図線ツールの時だけ出す */
let more=false;
function bar(){const cv=document.getElementById('cv'),a=A();if(!cv||!a)return;let b=document.getElementById('mkBar');if(a.tool!=='mkl'){C=null;if(b)b.remove();return}
  if(!b){b=document.createElement('div');b.id='mkBar';b.setAttribute('role','toolbar');b.setAttribute('aria-label','製図線の種類');cv.appendChild(b)}
  /* 上のボタン（吸着・影・表示）に重ならない所へ */{const t=document.getElementById('tb2'),r=t&&t.getBoundingClientRect();b.style.top=(r&&r.height?Math.round(r.bottom-cv.getBoundingClientRect().top)+6:104)+'px'}
  const k=lineK(),L=QUICK.includes(k)?QUICK:[...QUICK,k];
  b.innerHTML=(more?LG.map(([n,G0])=>`<div class="mkg"><i>${n}</i>${G0.map(x=>kindBtn(x,k,sName(x))).join('')}</div>`).join(''):`<div class="mkg">${L.map(x=>kindBtn(x,k,sName(x))).join('')}</div>`)
    +`<div class="mkg mko"><button class="btn sm" data-mkmore aria-expanded="${more}">${more?'▴ 閉じる':'▾ ほかの線'}</button>${canCv(k)?cvSeg():''}${isSh(k)?`<label>${LINES[k].sh==='tuck'?'たたむ量':'幅'} <input type="number" data-mkq0 min="0.1" max="50" step="0.5" value="${shQ(k)}" aria-label="${qLbl(k)}"> cm</label>`:''}${LINES[k].sh==='tuck'?dirSeg('mktd',opt().tuckDir??1):''}</div>`}
const pick=k=>{const a=A();if(!a||!LINES[k])return;a.opt.mkLine=k;window.__ps.store.set('opt',a.opt);if(C)C=null;a.setTool('mkl')};
/* 製図線のタック・ダーツを、縫えるタック・ダーツ（3D でもたたむ物）に変える */
function toSeam(P,L){const app=A(),K=LINES[L.mk],q=G.nearestAnchorEdge(P,L.a.x,L.a.y);if(!K.sh||K.sh==='dia'||!q||q.d>.3){app.hint('口が辺の上にある時だけ変えられます。線の端を辺の上に動かしてください');return}
  const w=lineQ(L),N=unit(sub(L.b,L.a)),d=G.dist(L.a,L.b);let ok=false;
  app.apply(()=>{let s;if(K.sh==='dart')s=G.dart(P,q.e,q.t,w,d,N);else{const T=G.frameAt(P,q.e,Math.max(.05,Math.min(.95,q.t))).T;s=G.tuck(P,q.e,q.t,w,d,N);if(s){s.fd=(L.td==null?1:L.td)*(dot(perp(N),T)>=0?1:-1)||0;if(L.mk==='pleat'){s.kind='pleat';s.ptype='knife'}}}
    if(!s)return false;P.lines=P.lines.filter(l=>l.id!==L.id);app.st.seams.push(s);app.select({type:'seam',s:s.id});ok=true;return true});
  app.hint(ok?`縫える${K.n}に変えました。3Dでもたたまれます`:'辺が短すぎて変えられません')}
function toolHTML(t){
  if(t==='mkl'){const k=lineK();return`<h3>ツール設定：製図線</h3>`+LG.map(([n,L])=>`<p class="note" style="margin:6px 0 2px">${n}</p><div class="btns" style="flex-wrap:wrap">${L.map(x=>kindBtn(x,k)).join('')}</div>`).join('')+(canCv(k)?`<div class="kv"><span>引き方</span>${cvSeg()}</div>`:'')+(isSh(k)?qRow('mkq0',qLbl(k),shQ(k)):'')+(LINES[k].sh==='tuck'?`<div class="kv"><span>倒す向き</span>${dirSeg('mktd',opt().tuckDir??1)}</div>`:'')+(k==='fold'?numRow('o.mkFold','折る角度（°）',opt().mkFold??180,5):'')+(k==='div'?numRow('o.mkDiv','いくつに分けるか',opt().mkDiv||2):'')+`<p class="note">${esc(HINT.mkl)}</p>`}
  if(t==='grainT')return`<h3>ツール設定：地の目</h3><div class="btns" style="flex-wrap:wrap">${Object.entries(GRAINS).map(([x,l])=>btn('mkg',x,grainK(),l)).join('')}</div><p class="note">${esc(HINT.grainT)}</p>`;
  if(t==='mke'){const k=edgeK();return`<h3>ツール設定：いせ・わ</h3><div class="btns" style="flex-wrap:wrap">${Object.entries(EDGES).map(([x,l])=>btn('mke',x,k,l.n)).join('')}</div>`+(EDGES[k].r?numRow('o.mkEz','量（%）',opt().mkEz??EDGES[k].r):'')+`<p class="note">${esc(HINT.mke)}</p>`}
  if(t==='tuck')return`<div class="kv"><span>倒す向き</span><span class="seg3">${[[-1,'← 左'],[1,'右 →'],[0,'なし']].map(([v,l])=>btn('mktd',String(v),String(opt().tuckDir??1),l)).join('')}</span></div>`;
  return''}
/* 選んだ物の設定に足す */
function selHTML(s){const st=A().st,P=s.p&&st.pieces.find(x=>x.id===s.p);
  if(s.type==='seam'){const m=st.seams.find(x=>x.id===s.s);if(!m||!['tuck','pleat'].includes(m.kind)||!m.a.line)return'';const Q=st.pieces.find(x=>x.id===m.a.p),a=Q&&lineOf(Q,m.a.line),b=Q&&lineOf(Q,m.b.line);if(!a||!b)return'';const T=sub(b.a,a.a),fd=G.foldDir(m,st,Q);
    return`<div class="kv"><span>倒す向き</span><span class="seg3">${[[-1,'← 左'],[1,'右 →'],[0,'なし']].map(([v,l])=>btn('mkfd',String(v?fdOf(T,v):0),String(fd??''),l)).join('')}</span></div>`}
  if(s.type==='line'&&P){const L=lineOf(P,s.l);if(!L||!L.mk)return'';return`<div class="row"><label>線の種類</label><select data-mklk>${Object.entries(LINES).filter(([,K])=>!!K.pt===!!(LINES[L.mk]||{}).pt&&!(L.path&&K.sh)).map(([x,K])=>`<option value="${x}"${x===L.mk?' selected':''}>${K.n}</option>`).join('')}</select></div>`+(L.mk==='open'?`<div class="btns"><button class="btn primary" data-mkopen>前を開く（この線で左右に切り分ける）</button></div>`:'')+((K=>!K||!K.sh?'':qRow('mkq',qLbl(L.mk),lineQ(L))+(K.sh==='tuck'?`<div class="kv"><span>倒す向き</span>${dirSeg('mkltd',(t=>t?fdOf(perp(unit(sub(L.b,L.a))),t):0)(L.td==null?1:L.td))}</div>`:'')+(K.sh==='dia'?'':`<div class="btns"><button class="btn" data-mksew>縫える${K.n}に変える（3Dでもたたむ）</button></div>`))(LINES[L.mk]))}
  if(s.type==='edge'&&P&&!(s.more||[]).length){const a=P.pts[s.i],z=a&&(P.ez||{})[a.id];let h='';if(z&&z.r)h+=`<div class="row"><label>${EDGES[z.k].n}量（%）</label><input type="number" min="1" max="30" data-mkez value="${z.r}"></div>`;if(a&&(P.foldE||{})[a.id])h+=`<div class="btns"><button class="btn primary" data-mkwa>全身に開く（3Dに着せる）</button></div>`;return h}
  return''}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button');if(!b)return;const d=b.dataset,app=A();if(!app||!app.st)return;const save=()=>{window.__ps.store.set('opt',app.opt);app.panel();app.hint();I().render()};
  if(d.gna!=null){const L=[app.sel.p,...(app.sel.multi||[])].map(id=>app.st.pieces.find(x=>x.id===id)).filter(Q=>Q&&G.grainOn(Q));if(L.length){grainRun('gn'+d.gna,L[0],L);app.panel()}}else if(d.mkl){pick(d.mkl);save()}else if(d.mkcv!=null){app.opt.mkCv=!!d.mkcv;C=null;save();bar()}else if('mkmore' in d){more=!more;bar()}
  else if(d.mkltd!=null||'mksew' in d){const P=app.st.pieces.find(x=>x.id===app.sel.p),L=P&&lineOf(P,app.sel.l);if(!L)return;if('mksew' in d)toSeam(P,L);else app.apply(()=>{L.td=tdOf(L.a,L.b,+d.mkltd);return true});app.panel()}else if(d.mkg){app.opt.mkGrain=d.mkg;save()}else if(d.mke){app.opt.mkEdge=d.mke;app.opt.mkEz=EDGES[d.mke].r;save()}else if(d.mktd!=null){app.opt.tuckDir=+d.mktd;save();bar()}
  else if(d.mkfd!=null){const m=app.st.seams.find(x=>x.id===app.sel.s);if(m)app.apply(()=>{m.fd=+d.mkfd;if(m.kind==='pleat')m.rev=false;app.st.tacks=(app.st.tacks||[]).filter(t=>t.tuck!==m.id);return true});app.panel()}
  else if('mkopen' in d||'mkwa' in d){const P=app.st.pieces.find(x=>x.id===app.sel.p);if(!P)return;if('mkwa' in d)app.unfold(P,app.sel.i);else app.cutByLine(P,lineOf(P,app.sel.l),false)}});
document.addEventListener('change',e=>{const t=e.target,app=A();if(!t.dataset||!app||!app.sel)return;if('mkq0' in t.dataset){if(+t.value>0){app.opt.mkQ={...app.opt.mkQ,[lineK()]:Math.max(.1,Math.min(50,+t.value))};window.__ps.store.set('opt',app.opt)}bar();app.panel();return}const P=app.st&&app.st.pieces.find(x=>x.id===app.sel.p);if(!P)return;
  if('mklk' in t.dataset){const L0=lineOf(P,app.sel.l),K=LINES[t.value];if(L0&&K){app.apply(()=>{for(const L of L0.path?P.lines.filter(l=>l.path===L0.path):[L0]){L.mk=t.value;if(K.no3d)L.no3d=true;else delete L.no3d;if(t.value==='fold')L.fold=L.fold||180;else delete L.fold;if(t.value==='div')L.n=L.n||2;if(K.sh)L.q=L.q||shQ(t.value);else{delete L.q;delete L.td}}return true});app.panel()}}
  if('mkq' in t.dataset){const L=lineOf(P,app.sel.l);if(L&&+t.value>0){app.apply(()=>{L.q=Math.max(.1,Math.min(50,+t.value));return true});app.panel()}}
  if('mkez' in t.dataset){const a=P.pts[app.sel.i],z=a&&(P.ez||{})[a.id];if(z&&+t.value>0)app.apply(()=>{z.r=Math.max(1,Math.min(30,+t.value));return true})}});

PS.marks={LG,QUICK,swatch,sName,bar,pick,grainHTML,grainMenu,grainRun,grainHit,GOUT,LINES,EDGES,prims,svg,exp,svgOut,dxfOut,toolHTML,selHTML,fdOf,DASH};
})();
