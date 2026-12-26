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
  const [a,b]=G.segEnds(P,i),g=G.grainDeg(P)*Math.PI/180,sg=Math.sign(G.area(G.flat(P.pts)))||1,t=unit({x:b.x-a.x,y:b.y-a.y}),nx=t.y*sg,ny=-t.x*sg;return nx*Math.sin(g)+ny*Math.cos(g)>.8};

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
    if(!window.__noToast)app.autoSnap('縫い代の角');let n=0;app.apply(()=>{n=run(L.map(pcOf).filter(Boolean),{join:v.join,dart:v.dart==='yes',width:v.width});return true});if(!window.__noToast)window.__ps.toast(n?`縫い代の角を ${n} か所整えました（裾・袖口は折り返した形）`:'直す角はありません')},{any:true})}

/* ===== 直角処理（手書きの「縫代処理」）=====
   ① 先に縫う辺のでき上がり線をまっすぐ延ばす → ② 次に縫う辺の縫い代を付ける → ③ その縫い代線と①の交点から直角に出して、先に縫う辺の縫い代を付ける
   P.saC[角の点] が sq1＝前の辺を先に縫う、sq2＝次の辺を先に縫う（sq は幅の広い方） */
const toast=t=>window.__ps.toast(t),typeAt=(P,i)=>(P.saC||{})[(P.pts[i]||{}).id]||'',isSq=(P,i)=>/^sq/.test(typeAt(P,i));
const pw=(P,i)=>{const n=P.pts.length;return[wOf(P,(i-1+n)%n),wOf(P,i)]};
/* sq（自動）を、どちらの辺が先かに直す */
const sideOf=(P,i)=>{const t=typeAt(P,i);if(t==='sq1')return 1;if(t==='sq2')return 2;const[a,b]=pw(P,i);return a>=b?1:2};
/* 縫い代が外に付く、とがった角か（まっすぐな所・へこんだ角は直角処理できない） */
const canSq=(P,i)=>{if(!P||P.open||G.isLine(P)||P.pts.length<3||!P.pts[i])return false;const p=P.pts[i],d=dirs(P,i),c=d.in.x*d.out.x+d.in.y*d.out.y;return Math.acos(Math.max(-1,Math.min(1,c)))<165*Math.PI/180&&G.inside(G.flat(P.pts),p.x+(d.in.x+d.out.x)*.05,p.y+(d.in.y+d.out.y)*.05)};
/* 先に縫う辺：縫い合わせから決める。決まらなければ、まっすぐな方（脇・肩 → 袖ぐり・衿ぐりの順） */
function firstOf(P,i,st){const n=P.pts.length,k=(i-1+n)%n,S1=seamOf(P,k,st),S2=seamOf(P,i,st);if(S1&&!S2)return 1;if(S2&&!S1)return 2;if(S1&&S2){const a=rank(S1),b=rank(S2);if(a!==b)return a<b?1:2}
  const b1=bulge(P,k),b2=bulge(P,i);if(Math.abs(b1-b2)>.004)return b1<b2?1:2;return G.segLen(P,k)>=G.segLen(P,i)?1:2}
/* 辺の呼び名：「左の辺（24.5 cm）」 */
const edgeNm=(P,i)=>{const[a,b]=G.segEnds(P,i),sg=Math.sign(G.area(G.flat(P.pts)))||1,v=G.nrm(a,b,sg),s=Math.abs(v.x)>Math.abs(v.y)?(v.x>0?'右':'左'):(v.y>0?'下':'上');return`${s}の辺（${A().fmtL(G.segLen(P,i),1)}）`};
const names=(P,i)=>{const n=P.pts.length;return{1:edgeNm(P,(i-1+n)%n),2:edgeNm(P,i)}};
/* 左右連動の相方の、同じ角 */
const mates=(P,i)=>P.link?A().st.pieces.filter(Q=>Q!==P&&Q.link===P.link&&!Q.locked).map(Q=>{const id=P.pts[i].id,j=G.idx(Q,(Q.lmap||{})[id]);return{Q,j,mir:!!P.mir!==!!Q.mir}}).filter(o=>o.j>=0):[];
const put1=(P,i,t)=>{const id=P.pts[i].id,C={...(P.saC||{})};if(t)C[id]=t;else delete C[id];if(Object.keys(C).length)P.saC=C;else delete P.saC};
const setC=(P,i,t)=>{if(!P.pts[i])return;put1(P,i,t);for(const m of mates(P,i))put1(m.Q,m.j,m.mir?t.replace(/[12]$/,d=>d==='1'?'2':'1'):t)};
const setW=(P,i,w1,w2)=>{const go=(Q,j,a,b)=>{const n=Q.pts.length,E=Q.saE||(Q.saE={});const p=(k,w)=>{if(Math.abs(wOf(Q,k)-w)>1e-6)E[Q.pts[k].id]=w};p((j-1+n)%n,a);p(j,b);if(!Object.keys(E).length)delete Q.saE};go(P,i,w1,w2);for(const m of mates(P,i))m.mir?go(m.Q,m.j,w2,w1):go(m.Q,m.j,w1,w2)};
const ensure=P=>{if(!(P.sa>0)&&!Object.values(P.saE||{}).some(w=>w>0))P.sa=1};
const NO='ここは直角処理できません（とがった角で使います）';
function sqAt(P,i,first){if(P.locked){toast('このパーツはロックされています');return}if(!canSq(P,i)){toast(NO);return}const app=A(),id=P.pts[i].id;let f=first;
  app.apply(()=>{const Q=pcOf(P.id),k=G.idx(Q,id);ensure(Q);f=first||firstOf(Q,k,app.st);setC(Q,k,'sq'+f);app.sel={type:'point',p:Q.id,i:k};return true});const Q=pcOf(P.id);toast(`直角処理しました。先に縫う辺：${names(Q,G.idx(Q,id))[f]}`)}
/* 辺の両端：この辺を先に縫う */
function sqEdge(P,e){if(P.locked){toast('このパーツはロックされています');return}const n=P.pts.length,L=[[e,2],[(e+1)%n,1]].filter(([i])=>canSq(P,i));if(!L.length){toast(NO);return}A().apply(()=>{ensure(P);for(const[i,f]of L)setC(P,i,'sq'+f);A().sel={type:'edge',p:P.id,i:e};return true});toast(`${edgeNm(P,e)}を先に縫う形で、${L.length} か所を直角処理しました`)}
/* パーツの角を全部。裾・袖口の折り返しや、丸みなど別の形を選んだ角、ダーツはそのまま */
function sqAll(L){const app=A(),st=app.st;let n=0;app.apply(()=>{for(const P of L){if(P.locked||P.open||G.isLine(P))continue;ensure(P);const pl=plan(P,st,{}),dart=new Set();for(const s of st.seams||[])if(s.kind==='dart'&&s.a.p===P.id)for(const id of [s.a.from,s.a.to,s.b.to])dart.add(id);
    P.pts.forEach((p,i)=>{const t=typeAt(P,i),[a,b]=pw(P,i);if(dart.has(p.id)||!canSq(P,i)||!(a>0)||!(b>0)||(t&&!/^sq/.test(t))||/^mir/.test(pl[p.id]||''))return;if(/^sq[12]$/.test(t))return;setC(P,i,/^sq/.test(pl[p.id]||'')?pl[p.id]:'sq'+firstOf(P,i,st));n++})}return n>0});toast(n?`${n} か所を直角処理しました`:'直角処理する角はありません')}
function sqDlg(P0,i0){const app=A(),id=P0.pts[i0]&&P0.pts[i0].id;if(!id)return;if(!canSq(P0,i0)){toast(NO);return}const N=names(P0,i0),[w1,w2]=pw(P0,i0),was=isSq(P0,i0);
  app.dialog('縫い代の直角処理',[['f','先に縫う辺（まっすぐ延ばす）',String(was?sideOf(P0,i0):firstOf(P0,i0,app.st)),{1:N[1],2:N[2]}],['w1',`${N[1].replace(/（.*/,'')}の縫い代 (cm)`,w1],['w2',`${N[2].replace(/（.*/,'')}の縫い代 (cm)`,w2],['t','角の形','sq',{sq:'直角処理',off:'直角処理をやめる（尖らせる）'}]],
    v=>app.apply(()=>{const P=pcOf(P0.id),i=P?G.idx(P,id):-1;if(i<0)return false;setW(P,i,Math.max(0,+v.w1||0),Math.max(0,+v.w2||0));setC(P,i,v.t==='sq'?'sq'+v.f:'');app.sel={type:'point',p:P.id,i};return true}),{any:true})}
/* 右クリックした所に近い方の角 */
const nearC=(P,e,ex)=>{if(ex&&ex.pt!=null)return ex.pt;if(e==null)return null;const n=P.pts.length,j=(e+1)%n;if(ex&&ex.q){const l={x:ex.q.x-P.ox,y:ex.q.y-P.oy};return G.dist(l,P.pts[e])<=G.dist(l,P.pts[j])?e:j}return ex&&ex.t>.5?j:e};
function menu(P,it,e,ex){if(!P||P.open||G.isLine(P))return'';const i=nearC(P,e,ex);let h='';
  if(i!=null&&canSq(P,i))h+=isSq(P,i)?it('sqSw','直角処理：先に縫う辺を入れ替える')+it('sqDlg','直角処理を編集…（先に縫う辺・縫い代の幅）')+it('sqOff','直角処理をやめる'):it('sqOn','縫い代を直角処理（近い方の角）')+it('sqDlg','縫い代を直角処理…（先に縫う辺を選ぶ）');
  if(e!=null)h+=it('sqEdge','この辺を先に縫う（両端を直角処理）');return h+it('sqAll','このパーツの角を全部直角処理')}
function cmd(c,P,e,ex,L){const i=nearC(P,e,ex);if(c==='sqAll')return sqAll(L&&L.length?L:[P]);if(c==='sqEdge')return sqEdge(P,e);if(i==null)return;if(c==='sqOn')return sqAt(P,i);if(c==='sqSw')return sqAt(P,i,3-sideOf(P,i));if(c==='sqDlg')return sqDlg(P,i);
  if(c==='sqOff'){if(P.locked){toast('このパーツはロックされています');return}A().apply(()=>{setC(P,i,'');return true});toast('直角処理をやめました')}}
/* 右のパネル（角の点を選んだ時）：角の形と、直角処理の編集 */
function panel(P,i,sel){if(!canSq(P,i))return'';const N=names(P,i),t=typeAt(P,i),n1=N[1].replace(/（.*/,''),n2=N[2].replace(/（.*/,'');
  return sel('pt.saC','縫い代の角',{'':'交点で尖らせる（標準）',sq1:`直角処理（先に縫う：${n1}）`,sq2:`直角処理（先に縫う：${n2}）`,...(t==='sq'?{sq:'直角処理（幅の広い縫い代に合わせる）'}:{}),bevel:'斜めにカット',mir:'折り返し（幅の広い縫い代で折る・裾など）',mir1:`折り返し（${n1}で折る）`,mir2:`折り返し（${n2}で折る）`,like1:`縫い合わせる相手と同じ形（${n1}）`,like2:`縫い合わせる相手と同じ形（${n2}）`,round:'丸み'},t)
    +`<div class="btns">${isSq(P,i)?'<button class="btn" data-sq="sqSw">先に縫う辺を入れ替える</button><button class="btn" data-sq="sqDlg">直角処理を編集…</button><button class="btn" data-sq="sqOff">やめる</button>':'<button class="btn" data-sq="sqOn">縫い代を直角処理</button>'}</div>`}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#panel [data-sq]');if(!b)return;const s=A().sel,P=s.type==='point'&&pcOf(s.p);if(P)cmd(b.dataset.sq,P,null,{pt:s.i})});
/* 2D：選んだパーツ（縫い代ツールの時は全部）の直角処理に、①の延長線と直角に出した線を引く。選んだ角には先・後の字も出す */
function guides(u){const app=A(),S=app.sel,all=app.tool==='satool';if(app.opt.saShow===false)return'';let s='';const f=v=>v.toFixed(3),ids=new Set([S.p,...(S.multi||[])]);
  for(const P of app.st.pieces){if(P.hidden||P.open||!P.saC||G.isLine(P)||!(all||ids.has(P.id)))continue;if(!Object.values(P.saC).some(t=>/^sq/.test(t)))continue;const I=[];G.saPoly0(P,I);
    for(const o of I){const i=G.idx(P,o.id),e={x:o.T.x-o.C.x,y:o.T.y-o.C.y},on=S.type==='point'&&S.p===P.id&&S.i===i,l=(a,b)=>`M${f(a.x)} ${f(a.y)}L${f(b.x)} ${f(b.y)}`;
      s+=`<g class="sqg${on?' on':''}" transform="translate(${P.ox} ${P.oy})"><path d="${l(o.P,o.C)}${l(o.P,{x:o.P.x+e.x,y:o.P.y+e.y})}" stroke-width="${f((on?1.8:1)*u)}" stroke-dasharray="${f(4*u)} ${f(3*u)}"/>`;
      if(on||all){const n=P.pts.length,k=(i-1+n)%n;for(const[ei,at,first]of [[k,1,o.one],[i,0,!o.one]]){const sp=G.sidePts(P,G.edgeSide(P,ei)),d=Math.min(34*u,G.segLen(P,ei)*.4),L=at?sp.slice().reverse():sp;let r=d,q=L[0];for(let j=1;j<L.length;j++){const g=G.dist(L[j-1],L[j]);if(r<=g){const t=r/(g||1);q={x:L[j-1].x+(L[j].x-L[j-1].x)*t,y:L[j-1].y+(L[j].y-L[j-1].y)*t};break}r-=g;q=L[j]}
        s+=`<circle cx="${f(q.x)}" cy="${f(q.y)}" r="${f(8*u)}" class="${first?'a':'b'}"/><text transform="translate(${f(q.x)} ${f(q.y)}) scale(${(u/2).toFixed(5)})" font-size="20" text-anchor="middle" dominant-baseline="central">${first?'先':'後'}</text>`}}
      s+='</g>'}}return s}
PS.sacorner={plan,caps,run,dlg,canSq,isSq,setC,sqDlg,sqAt,sqAll,menu,cmd,panel,guides,firstOf};
})();
