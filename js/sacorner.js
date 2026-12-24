/* 縫い代の角を、仕立てに合わせてまとめて付ける（「縫い代つけ」の表）
     A でき上がり線に平行（''）　　：衿・カフスなど縫い返す角
     B 延長したでき上がり線に対称（mir）：裾・袖口など折り上げる角、割る縫い代
     C 延長したでき上がり線に直角（sq） ：肩・脇・切り替えなど縫い合わせる角
     D 縫い合わせる相手と同じ形（like） ：片返しの倒さない側
   延長するのは先に縫う方の辺。1＝前の辺を延長、2＝次の辺を延長 */
(()=>{
const G=PS.G,A=()=>window.__ps&&window.__ps.app,pcOf=id=>A().st.pieces.find(P=>P.id===id);
const unit=v=>{const l=Math.hypot(v.x,v.y)||1;return{x:v.x/l,y:v.y/l}};
const TURN=/衿|襟|カラー|カフス|前立|ベルト|ポケット|フラップ|短冊|持ち?出し|タブ/;
const HEM=new Set(['hem3m','hem3s','hem2m','hem2s','okum','blind','hand','roll','facing']);
/* 角 i から出る2つの辺の向き（カーブは接線）：out＝次の辺・in＝前の辺（どちらも角から離れる向き） */
const dirs=(P,i)=>{const n=P.pts.length,p=P.pts[i],a=P.pts[(i-1+n)%n],b=P.pts[(i+1)%n],h=v=>v&&Math.hypot(v.x,v.y)>1e-3;
  return{out:unit(h(p.ho)?p.ho:h(b.hi)?{x:b.x+b.hi.x-p.x,y:b.y+b.hi.y-p.y}:{x:b.x-p.x,y:b.y-p.y}),in:unit(h(p.hi)?p.hi:h(a.ho)?{x:a.x+a.ho.x-p.x,y:a.y+a.ho.y-p.y}:{x:a.x-p.x,y:a.y-p.y})}};
const wOf=(P,i)=>(P.saE||{})[P.pts[i].id]??(P.sa??0);
/* 辺 i を縫っている縫製（ダーツ・タックは除く） */
const seamOf=(P,i,st)=>{const n=P.pts.length;for(const m of st.seams||[]){if(m.kind)continue;for(const k of ['a','b'])for(const q of G.parts(m[k])){if(q.p!==P.id||q.line||!q.from)continue;const i0=G.idx(P,q.from),i1=G.idx(P,q.to);if(i0<0||i1<0)continue;for(let j=i0,g=0;j!==i1&&g++<n;j=(j+1)%n)if(j===i)return{m,k,q}}}return null};

/* D：縫い合わせる相手の角の角度と、相手のとなりの辺の縫い代。geom.js の saPoly から呼ばれる */
G.saMate=(P,id,ty)=>{const app=A();if(!app||!app.st)return null;const n=P.pts.length,i=G.idx(P,id);if(i<0)return null;const e=ty==='like1'?(i-1+n)%n:i,S=seamOf(P,e,app.st);if(!S)return null;
  const X=G.parts(S.m[S.k]),Y=G.parts(S.m[S.k==='a'?'b':'a']),atEnd=X[X.length-1].to===id,atStart=X[0].from===id;if(!atEnd&&!atStart)return null;
  const rev=S.m.rev!=null?S.m.rev:S.m._rev!=null?S.m._rev:true,end=atEnd!==!!rev,y=end?Y[Y.length-1]:Y[0],Q=pcOf(y.p);if(!Q||y.line)return null;const j=G.idx(Q,end?y.to:y.from);if(j<0)return null;
  const d=dirs(Q,j),m=Q.pts.length;return{th:Math.acos(Math.max(-1,Math.min(1,d.in.x*d.out.x+d.in.y*d.out.y))),w:wOf(Q,end?j:(j-1+m)%m)}};

/* 先に縫う順番：小さいほど先（肩・脇・股下 → 股上 → 袖ぐり・衿ぐり） */
const rank=S=>{const w=PS.seamfin&&PS.seamfin.where(S.m);return w==='armhole'||w==='collar'?3:w==='crotch'?2:1};
const bulge=(P,i)=>{const [a,b]=G.segEnds(P,i),c=G.dist(a,b);return c?G.segLen(P,i)/c-1:0};
/* 折り上げる辺（裾・袖口）：始末が折る物になっている辺か、縫っていない下向きの辺 */
const isHem=(P,i,st)=>{const id=P.pts[i].id;if(G.dartOf(P,st.seams,id)&&!(st.seams||[]).some(s=>s.kind==='dart'&&s.a.p===P.id&&s.b.to===id))return false;/* ダーツの足 */if((P.foldE||{})[id]||seamOf(P,i,st)||!(wOf(P,i)>0))return false;const f=(P.finE||{})[id];if(f&&f!=='none')return HEM.has(f);
  const [a,b]=G.segEnds(P,i),g=G.grainOn&&!G.grainOn(P)?0:(P.grain||0)*Math.PI/180,sg=Math.sign(G.area(G.flat(P.pts)))||1,t=unit({x:b.x-a.x,y:b.y-a.y}),nx=t.y*sg,ny=-t.x*sg;return nx*Math.sin(g)+ny*Math.cos(g)>.8};

/* パーツ P の角を決める。{アンカーid:種類}（''＝平行のまま） */
function plan(P,st,o){o=o||{};const R={},n=P.pts.length;if(P.open||G.isLine(P)||n<3)return R;const F=G.flat(P.pts),turn=TURN.test(P.name||''),dart=new Set();for(const s of st.seams||[])if(s.kind==='dart'&&s.a.p===P.id)for(const id of [s.a.from,s.a.to,s.b.to])dart.add(id);
  for(let i=0;i<n;i++){const p=P.pts[i],k=(i-1+n)%n;if(dart.has(p.id))continue;const d=dirs(P,i),ang=Math.acos(Math.max(-1,Math.min(1,d.in.x*d.out.x+d.in.y*d.out.y)))*180/Math.PI;
    if(ang>165||!G.inside(F,p.x+(d.in.x+d.out.x)*.05,p.y+(d.in.y+d.out.y)*.05))continue;/* なめらかな所・へこんだ角 */
    if(!(wOf(P,i)>0)||!(wOf(P,k)>0))continue;R[p.id]='';if(turn||Math.abs(ang-90)<.5)continue;
    const h1=isHem(P,k,st),h2=isHem(P,i,st);if(h1!==h2){R[p.id]=h1?'mir1':'mir2';continue}
    const S1=seamOf(P,k,st),S2=seamOf(P,i,st);if(!S1&&!S2)continue;let first=0;
    if(S1&&!S2)first=1;else if(S2&&!S1)first=2;else{const r1=rank(S1),r2=rank(S2);if(r1!==r2)first=r1<r2?1:2;else{const b1=bulge(P,k),b2=bulge(P,i);if(Math.abs(b1-b2)>.02)first=b1<b2?1:2}}
    if(!first)continue;let ty='sq';if(o.join==='fold'){const S=first===1?S1:S2,pr=S.m.press;let down=true;if(pr==='a'||pr==='b')down=pr===S.k;else if(pr==='fhigh')down=/後/.test(P.name||'');else if(pr==='bhigh')down=!/後/.test(P.name||'');ty=down?'mir':'like'}
    R[p.id]=ty+first}
  return R}
/* ダーツをたたんだ形の縫い代：縦のダーツは中心側、横のダーツ（袖ぐり・脇）は下側へ倒す */
function caps(P,st){const R={},b=G.bbox(G.flat(P.pts));let cx=b.cx;const fe=Object.keys(P.foldE||{}).map(id=>G.idx(P,id)).find(i=>i>=0);if(fe!=null){const [a,c]=G.segEnds(P,fe);cx=(a.x+c.x)/2}
  for(const s of st.seams||[]){if(s.kind!=='dart'||s.a.p!==P.id)continue;const l1=P.pts[G.idx(P,s.a.from)],ap=P.pts[G.idx(P,s.a.to)],l2=P.pts[G.idx(P,s.b.to)];if(!l1||!ap||!l2)continue;const M={x:(l1.x+l2.x)/2-ap.x,y:(l1.y+l2.y)/2-ap.y};
    const side=Math.abs(M.y)>Math.abs(M.x)*1.6?(Math.abs(l1.x-cx)<Math.abs(l2.x-cx)?'a':'b'):(l1.y>l2.y?'a':'b');if(G.dartCapPt(P,ap.id,side))R[ap.id]=side}return R}
/* 縫い代幅の目安（cm）：[衿ぐり・袖ぐり・袖山・衿など, 肩・脇（片返し）, 肩・脇（割る）, 裾・袖口, カーブの強い裾] */
const WID={men:[1,1,1.2,3,1.5],wool:[1.2,1.5,1.5,3,1.5]};
function widths(P,st,key){const W=WID[key],turn=TURN.test(P.name||'');P.saE=P.saE||{};for(let i=0;i<P.pts.length;i++){const id=P.pts[i].id;if((P.foldE||{})[id]){P.saE[id]=0;continue}const S=seamOf(P,i,st);let w=W[0];if(!turn){if(isHem(P,i,st)||(!S&&HEM.has((P.finE||{})[id])))w=bulge(P,i)>.02?W[4]:W[3];else if(S&&rank(S)<3)w=S.m.press==='open'?W[2]:W[1]}P.saE[id]=w}}

function run(L,o){o=o||{};const app=A(),st=app.st;let n=0;for(const P of L){if(!(P.sa>0)&&!Object.values(P.saE||{}).some(w=>w>0))P.sa=1;if(o.width&&WID[o.width])widths(P,st,o.width);
    const R=plan(P,st,o),C={...(P.saC||{})};for(const id in R){if((C[id]||'')!==R[id])n++;if(R[id])C[id]=R[id];else delete C[id]}if(Object.keys(C).length)P.saC=C;else delete P.saC;
    if(o.dart!==false){const D=caps(P,st);for(const id in D)if(!(P.dartCap||{})[id]){(P.dartCap||(P.dartCap={}))[id]=D[id];n++;/* ダーツの足の縫い代が 0 の時は、山を付けるので外す */const k=G.idx(P,id),a=P.pts[(k-1+P.pts.length)%P.pts.length].id;if(P.saE)for(const q of [a,id])if(!(P.saE[q]>0))delete P.saE[q]}}}return n}
function dlg(){const app=A(),s=app.sel,ids=new Set([s.p,...(s.multi||[])].filter(Boolean)),L=app.st.pieces.filter(P=>!G.isLine(P)&&!P.open&&!P.locked&&(!ids.size||ids.has(P.id))).map(P=>P.id);if(!L.length){window.__ps.toast('縫い代を付けるパーツがありません');return}
  app.dialog(`縫い代の角を仕立てに合わせる（${L.length}枚）`,[['join','肩・脇などの角','sq',{sq:'直角（延長したでき上がり線に直角）',fold:'たたんだ形（割る・倒す側は対称、倒さない側は相手と同じ形）'}],['dart','ダーツ','yes',{yes:'たたんだ形の縫い代にする',no:'そのまま'}],['width','縫い代の幅','',{'':'今のまま',men:'綿の目安（肩・脇・ぐり 1、裾 3cm）',wool:'ウールの目安（ぐり 1.2、肩・脇 1.5、裾 3cm）'}]],v=>{
    if(!window.__noToast)app.autoSnap('縫い代の角');let n=0;app.apply(()=>{n=run(L.map(pcOf).filter(Boolean),{join:v.join,dart:v.dart==='yes',width:v.width});return true});if(!window.__noToast)window.__ps.toast(n?`縫い代の角を ${n} か所整えました（裾・袖口は折り返した形）`:'直す角はありませんでした')},{any:true})}
PS.sacorner={plan,caps,run,dlg};
})();
