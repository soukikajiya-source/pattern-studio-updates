/* 内部線・ガイドの右クリックメニュー：パーツのメニューと同じ並び（この辺 → 複製 → 取り消し → 変形 ▶ → 重ね順・表示 ▶ → 選択 ▶ → 線の見た目 ▶ … → 削除）。
   line()・guide() がメニューの中身を作り、run() が押された項目を実行する（ここに無い項目は app.js の ctxMenu がそのまま実行する） */
(()=>{
const G=PS.G,E=PS.editor,A=()=>window.__ps.app,T=m=>{if(!window.__noToast)window.__ps.toast(m)};
const pcOf=id=>A().st.pieces.find(P=>P.id===id),gOf=id=>(A().st.guides||[]).find(g=>g.id===id),J=x=>JSON.parse(JSON.stringify(x));
const inf=g=>g.k==='h'||g.k==='v'||g.k==='a',r3=v=>+v.toFixed(3),near=(a,b)=>Math.abs(a.x-b.x)<1e-6&&Math.abs(a.y-b.y)<1e-6;
const COL=[['','標準'],['#ff5c5c','赤'],['#ffa94d','オレンジ'],['#e6b800','黄'],['#37b24d','緑'],['#4dabf7','青'],['#9775fa','紫'],['#868e96','グレー'],['#000000','黒']];
const MK=['cf','cb','front','open','fold','facing','yoke','pocket','stitch','sew','guide','tuck','pleat','dart','gather','BL','WL','HL','EL','KL'];
/* ガイドのパスを、辺の計算（G.seg…）に渡す形にする。点は同じ物なので、書きかえるとガイドが変わる */
const asP=g=>({pts:g.pts,open:!g.closed});
/* 開いたパスの端の辺でも、となりの点がある物として計算できるように、まっすぐ先へ仮の点を足す */
const pad=(g,i)=>{if(g.closed)return[asP(g),i];const p=g.pts,n=p.length,ex=(a,b)=>({x:2*a.x-b.x,y:2*a.y-b.y});return[{pts:[ex(p[0],p[1]),...p,ex(p[n-1],p[n-2])],open:true},i+1]};
const tAt=(Q,i,d)=>{const[a,c]=G.segEnds(Q,i),cv=G.curve(a,c),M=400;let acc=0,pv=a;for(let k=1;k<=M;k++){const t=k/M,q=cv?G.bez(cv,t):{x:a.x+(c.x-a.x)*t,y:a.y+(c.y-a.y)*t},l=Math.hypot(q.x-pv.x,q.y-pv.y);if(acc+l>=d)return(k-1+(d-acc)/(l||1))/M;acc+=l;pv=q}return 1};
const hitT=(Q,i,q)=>{const[a,c]=G.segEnds(Q,i),cv=G.curve(a,c);let b=.5,bd=1/0;for(let k=1;k<100;k++){const t=k/100,o=cv?G.bez(cv,t):{x:a.x+(c.x-a.x)*t,y:a.y+(c.y-a.y)*t},d=Math.hypot(o.x-q.x,o.y-q.y);if(d<bd){bd=d;b=t}}return b};
/* 折れ線を片側へずらす（左が＋）。角はとがったまま延ばす */
const offOpen=(pts,d)=>{const F=pts.filter((p,i)=>!i||Math.hypot(p.x-pts[i-1].x,p.y-pts[i-1].y)>1e-6),n=F.length,N=[];for(let i=0;i<n-1;i++){const dx=F[i+1].x-F[i].x,dy=F[i+1].y-F[i].y,l=Math.hypot(dx,dy);N.push({x:dy/l,y:-dx/l})}
  return F.map((p,i)=>{const a=N[Math.max(0,i-1)],b=N[Math.min(n-2,i)],k=1+a.x*b.x+a.y*b.y,s=k>.2?d/k:d/2;return{x:r3(p.x+(a.x+b.x)*s),y:r3(p.y+(a.y+b.y)*s)}})};
const thinOpen=(p,tol)=>{const K=new Set([0,p.length-1]),rec=(i,j)=>{let m=-1,md=tol;for(let k=i+1;k<j;k++){const q=G.proj(p[i],p[j],p[k].x,p[k].y);if(q.d>md){md=q.d;m=k}}if(m>0){K.add(m);rec(i,m);rec(m,j)}};rec(0,p.length-1);return p.filter((_,i)=>K.has(i))};

/* 選んでいる内部線（つながった線はまとめて）とガイド */
const pathOf=(P,L)=>L.path?P.lines.filter(l=>l.path===L.path):[L];
const selLines=()=>{const o=[];for(const k of E.mixGet(A().sel).K){if(k.t!=='line')continue;const P=pcOf(k.p),L=P&&(P.lines||[]).find(l=>l.id===k.id);if(!L)continue;for(const l of A().tool==='direct'?[L]:pathOf(P,L))if(!o.some(x=>x.L===l))o.push({P,L:l})}return o};
const selGuides=()=>E.mixGet(A().sel).D.map(gOf).filter(Boolean);
const objs=()=>[...selLines().map(x=>x.L),...selGuides()];
const count=()=>{const M=E.mixGet(A().sel),s=new Set(M.K.map(k=>{const P=pcOf(k.p),L=k.t==='line'&&P&&(P.lines||[]).find(l=>l.id===k.id);return L&&L.path?k.p+L.path:k.id}));return M.P.length+s.size+M.D.length+M.T.length};
const allLines=()=>A().st.pieces.flatMap(P=>(P.lines||[]).map(L=>({p:P.id,t:'line',id:L.id,L})));
const pick=(K,D)=>{let M={P:[],K:K.map(({p,t,id})=>({p,t,id})),D,T:[]};if(PS.layers)M=PS.layers.okM(M);const n=M.K.length+M.D.length;A().select(n?E.mixMake(M):{type:null});T(n?`${n}個を選びました`:'ほかに選べる物がありません')};

/* ---------- 内部線・ガイドで同じ項目 ---------- */
const sw=(c,cur)=>`<div class="cfab">${COL.map(([v,n])=>`<button data-c="mCol:${v}" class="${(cur||'')===v?'on':''}"><i style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${v||'transparent'};border:1px solid #888;margin-right:4px"></i>${n}</button>`).join('')}</div>`;
const look=(o,it,grp,hr)=>{const u=A().opt.lineWu||'px',W=u==='mm'?[.1,.2,.35,.5,1]:[.5,1,1.5,2,3,5],ck=(on,l)=>(on?'✓ ':'')+l;
  return grp('線の色',sw('mCol',o.col))+grp('線の太さ・種類',[['','実線'],['dash','破線'],['dot','点線']].map(([k,l])=>it('mDash:'+k,ck((o.dash||'')===k,l))).join('')+hr+it('mW:0',ck(!(+o.w>0),'標準の太さ'))+W.map(w=>it('mW:'+w,ck(+o.w===w,`${w} ${u}`))).join(''))};
const xform=(it,grp,hr,extra)=>grp('変形',it('gmir','左右反転')+it('gflv','上下反転')+it('gr90','90°回す')+it('gr-90','-90°回す')+it('gr180','180°回す')+it('rotT','回転ツールで回す','R')+it('sclT','拡大・縮小ツール','S')+it('refT','リフレクトツール','O')+(extra?hr+extra:'')+hr+it('tfMove','移動…','Enter')+it('tfRot','回転…')+it('tfRef','リフレクト…')+it('tfScale','拡大・縮小…')+it('tfShear','シアー…')+it('tfIndiv','個別に変形…','⌘⌥⇧D'));
const arrange=(it,grp,hr,oth)=>{const st=A().st,all=[...st.pieces.flatMap(P=>[P,...(P.lines||[]),...(P.shapes||[])]),...(st.guides||[]),...(st.texts||[])];
  return grp('重ね順・表示',it('zFF','最前面へ','⌘⇧]')+it('zF','前面へ','⌘]')+it('zB','背面へ','⌘[')+it('zBB','最背面へ','⌘⇧[')+hr+it('mLock','ロック（動かないように）','⌘2')+(all.some(o=>o.locked)?it('mUnlock','ロックをすべて解除','⌘⌥2'):'')+it('mHide','隠す','⌘3')+it('mHideO',oth)+(all.some(o=>o.hidden)?it('mShow','隠した物をすべて表示','⌘⌥3'):''))};
const undo=(it,hr)=>it('undo','取り消し','⌘Z')+it('redo','やり直し','⇧⌘Z')+hr,back=(it,hr)=>PS.draft.pjHas()?it('pjBk','くっつける前の元の位置に戻す')+hr:'';

/* ---------- 内部線のメニュー ---------- */
function line(P,id,ex,it,grp,hr,lk){const app=A(),L=(P.lines||[]).find(l=>l.id===id);if(!L)return'';const run=pathOf(P,L);
  /* 選んでいる物の中を右クリックしたら選び直さない（全部に効く）。つながった線は、V ならまとめて・A なら1本だけ選ぶ */
  if(!E.mixGet(app.sel).K.some(k=>k.id===id))app.select(app.tool!=='direct'&&run.length>1?E.mixMake({P:[],K:run.map(l=>({p:P.id,t:'line',id:l.id})),D:[]}):{type:'line',p:P.id,l:id});
  app._lkSel=app.sel;const n=ex._probe?1:count(),len=G.dist(L.a,L.b),tot=run.reduce((t,l)=>t+G.dist(l.a,l.b),0),mk=PS.marks&&PS.marks.LINES,sel=ex._probe?[]:selLines(),one=sel.length>1&&sel.every(x=>x.P===P)&&chainable(sel.map(x=>x.L))&&!sel.every(x=>x.L.path&&x.L.path===sel[0].L.path);
  return`<div class="ch">${n>1?`${n}個のオブジェクト（全部に効きます）`:`内部線（${app.fmtL(len,1)}${run.length>1?`・つながった ${run.length}本で ${app.fmtL(tot,1)}`:''}）`}</div>`+(l=>l?l+hr:'')(lk())+back(it,hr)
    +`<div class="ch sub">この線（${app.fmtL(len,1)}）</div>`+it('lLen','長さを変更…')+it('lDiv','等分割…（同じ長さで分ける）')+it('lSplitHere','ここで分割')+it('lSplitLen','始点からの長さで分割…')+it('lMid','中点で分割')
    +grp('形',it('lHor','水平にする')+it('lVer','垂直にする')+it('lAng','角度を変える…')+it('lRev','向きを反転（始点と終点を入れ替え）'))
    +grp('セグメント',it('lEdge','外周まで伸ばす／はみ出しを切る')+it('lExt','近くの線まで伸ばす')+it('lMark','外周との交点に点を追加')+it('lOff','平行にコピー（オフセット）…')+it('lArr','等間隔に並べる…')+it('lPerp','ここから垂線を引く…'))
    +(one?it('lChain','つないで1本の線にする'):'')+(run.length>1?it('lUnch','つながりをほどく（1本ずつの線にする）'):'')+hr
    +it('lDup','複製')+it('mDupH','左右反転コピー（パーツの反対側へ）')+it('mDupV','上下反転コピー（パーツの反対側へ）')+it('mCopy','コピー','⌘C')+hr+undo(it,hr)
    +app.cutMenu({p:P.id,l:id},it)+hr+xform(it,grp,hr)+arrange(it,grp,hr,'このパーツのほかの内部線を隠す')
    +grp('選択',it('lsPath','つながった線を全部')+it('lsPc','このパーツの内部線を全部')+it('lsAll','すべての内部線')+it('msCol','共通：線の色')+it('msW','共通：線の太さ')+it('msLen','共通：同じ長さ')+it('msInv','選択範囲を反転（このパーツの内部線）'))
    +(L.mk?'':look(L,it,grp,hr))
    +(mk&&L.kind!=='tuck'&&L.kind!=='pleat'&&!(mk[L.mk]||{}).pt&&L.mk!=='div'?grp('線の意味（製図線）',it('lMk:',(L.mk?'':'✓ ')+'ふつうの内部線')+hr+MK.filter(k=>mk[k]&&!(run.length>1&&mk[k].sh)).map(k=>it('lMk:'+k,(L.mk===k?'✓ ':'')+mk[k].n)).join('')):'')
    +grp('縫製・3D',it('lSt','この線にステッチを入れる')+it('lFold',`折り目の角度…（今 ${L.fold||0}°）`)+it('lEl',(P.elastic||{})[L.id]!=null?`ゴムの縮み…（今 ${P.elastic[L.id]} %）`:'ゴムを入れる…')+it('l3d',L.no3d?'3Dに反映する（折り・形に影響）':'3Dに反映しない（2Dだけの線）'))
    +grp('変換',it('cvG','ガイドに変換','⌘5')+it('cvP','パーツに変換（開いた線は線のまま）'))+hr
    +it('aPiece',`パーツ全体のメニュー（${esc(P.name)}）`)+hr+(run.length>1?it('lDel1','この線だけ削除（そこが開きます）')+it('lDel','つながった線を全部削除'):it('lDel','削除','Del'))}
const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
/* 端と端が全部つながっている線の集まりか */
const chainable=L=>{const R=L.slice(1),S=[L[0]];for(let i=0;i<S.length;i++)for(let k=R.length-1;k>=0;k--)if([[S[i].a,R[k].a],[S[i].a,R[k].b],[S[i].b,R[k].a],[S[i].b,R[k].b]].some(([a,b])=>Math.hypot(a.x-b.x,a.y-b.y)<1e-3))S.push(...R.splice(k,1));return!R.length};

/* ---------- ガイドのメニュー ---------- */
function guide(id,ex,it,grp,hr){const app=A(),g=gOf(id);if(!g)return'';if(!E.mixGet(app.sel).D.includes(id))app.select({type:'guide',g:id});
  const n=count(),p=g.k==='path'&&g.pts&&g.pts.length>1,Q=p&&asP(g),m=p?g.pts.length:0,ga=p&&ex.ga!=null?ex.ga:null,ge=p&&ga==null&&ex.ge!=null&&ex.ge<(g.closed?m:m-1)?ex.ge:null,mid=ga!=null&&(g.closed||(ga>0&&ga<m-1));
  const L=ge!=null?G.segLen(Q,ge):0,nm={h:'水平',v:'垂直',a:'斜め'}[g.k],pt=ga!=null?g.pts[ga]:null;
  let h=`<div class="ch">${n>1?`${n}個のオブジェクト（全部に効きます）`:nm?`ガイド（${nm}）`:p?`ガイド（${g.closed?'一周':'全体'} ${app.fmtL(G.polyLen(p&&g.closed?[...G.flat(g.pts),g.pts[0]]:G.flat(g.pts,true)),1)}）`:'ガイド'}</div>`+back(it,hr);
  if(pt)h+=`<div class="ch sub">このアンカー</div>`+it('gaDel','アンカーを削除（つながる辺も消えて開きます）',app.tool==='direct'?'Del':'')+(m>(g.closed?3:2)?it('gaKeep','アンカーだけ削除（線はつないだまま）'):'')+(mid?it('gaSm','スムーズポイントにする')+(pt.hi||pt.ho?it('gaCo','コーナーポイントにする'):it('gaFil','角を丸める…')+it('gaCham','角を面取り…')):'')+hr;
  if(ge!=null){const pv=g.closed&&m>2||ge>0,nx=g.closed&&m>2||ge<m-2;h+=`<div class="ch sub">この辺（${app.fmtL(L,1)}）</div>`+it('geDel','この辺だけ削除（そこが開きます）',app.tool==='direct'?'Del':'')+it('geLen','長さを変更…')+it('geDiv','等分割…（点を同じ間隔で足す）')+it('geHere','ここに点を追加（分割）')+it('geAt','始点からの長さで分割…')+it('geMid','中点に点を追加')
    +grp('形',it('geStr','直線にする')+it('geSmo','なめらかなカーブにする')+it('geFlip','カーブを反転')+it('geHor','水平にする')+it('geVer','垂直にする'))
    +grp('セグメント',it('geSlide','平行移動（となりの線に沿って）…')+(pv?it('gePerpP','前の辺と直角にする'):'')+(nx?it('gePerpN','次の辺と直角にする'):'')+it('geBul',`カーブのふくらみ…（長さはそのまま・今 ${G.segBulge(Q,ge).toFixed(1)} cm）`)+it('geFit','曲線の長さを指定（端は動かさない）…')+it('gePl','ここから垂線を引く…')+it('geTl','ここに接線を引く…')+it('geCopy','この辺だけガイドとしてコピー'))+hr}
  if(!p)h+=it('giPos',g.k==='a'?'通る点を数字で決める…':'位置を数字で決める…')+(g.k==='a'?'':it('giTurn',g.k==='h'?'垂直のガイドにする':'水平のガイドにする'))+it('giAng','角度を変える…')+hr;
  h+=it('gdup','複製（少しずらして）')+(p?it('mDupH','左右反転コピー')+it('mDupV','上下反転コピー'):'')+it('gOff',g.closed?'ひと回り大きく・小さくコピー（オフセット）…':'平行にコピー（オフセット）…')+it('gArr','等間隔に並べる…')+it('mCopy','コピー','⌘C')+hr+undo(it,hr);
  if(!g.closed)h+=app.cutMenu({g:id},it)+hr;
  return h+xform(it,grp,hr,p?'':'')+arrange(it,grp,hr,'ほかのガイドを隠す')
    +grp('選択',it('gsAll','すべてのガイド')+it('gsKind',`共通：${nm?nm+'のガイド':'線のガイド'}`)+it('msCol','共通：線の色')+it('msW','共通：線の太さ')+it('msInv','選択範囲を反転（ガイド）'))
    +look(g,it,grp,hr)+(p?grp('パス',(g.closed?it('gOpen','パスを開く（最後の線を切る）'):m>2?it('gClose','パスを閉じる'):'')+it('gRev','向きを反転（始点と終点を入れ替え）')):'')
    +grp('変換',it('grel','ガイドを解除（元の線に戻す）','⌘⌥5')+it('grelL','内部線に変換')+it('grelP','パーツに変換'))
    +grp('ガイド全体',it('glock',app.opt.glock?'ガイドのロックを解除':'ガイドをすべてロック','⌘⌥;')+it('ghide','ガイドをすべて隠す','⌘;')+it('gclear','ガイドをすべて削除'))+hr+it('gdel','削除',app.tool==='direct'?'':'Del')}

/* ---------- 実行 ---------- */
/* 選んでいる物を反転してコピーする。V＝上下。内部線はパーツの中心をはさんだ反対側、ガイドは右（下）どなり */
function flipCopy(V){const app=A(),K=selLines(),P=K[0]&&K[0].P,b=P?null:E.mixBox();if(!P&&(!b||b.inf))return;const bb=P&&G.bbox(G.flat(P.pts)),piv=P?{x:bb.cx+P.ox,y:bb.cy+P.oy}:{x:b.x1+.5,y:b.y1+.5};
  app.once(()=>{E.xMove(0,0,true);E.xRefl(V,piv)});T(P?`パーツの${V?'上下':'左右'}反対側にコピーしました`:'反転したコピーを作りました')}
/* 線の端を動かす。つながっている線の同じ端もついて来る */
const setAB=(P,L,a,b)=>{for(const[k,n]of[['a',a],['b',b]]){const o={...L[k]};if(L.path)for(const M of P.lines)if(M!==L&&M.path===L.path)for(const e of['a','b'])if(near(M[e],o))M[e]={...M[e],x:n.x,y:n.y};L[k]={...L[k],x:n.x,y:n.y}}};
const turnL=(P,L,deg)=>{const c={x:(L.a.x+L.b.x)/2,y:(L.a.y+L.b.y)/2},l=G.dist(L.a,L.b)/2,cur=Math.atan2(-(L.b.y-L.a.y),L.b.x-L.a.x),d=deg*Math.PI/180,s=Math.cos(d-cur)<0?-1:1,x=Math.cos(d)*l*s,y=-Math.sin(d)*l*s;setAB(P,L,{x:r3(c.x-x),y:r3(c.y-y)},{x:r3(c.x+x),y:r3(c.y+y)})};
/* 斜めのガイドの向き（画面で左回りが＋） */
const gAng=g=>g.k==='h'?0:g.k==='v'?90:-(g.ang||0);
const setAng=(g,deg)=>{const L=E.gLine(g),b=E.mixBox({type:'guide',g:g.id}),c=b?{x:b.cx,y:b.cy}:L,a=((-deg)%180+180)%180;for(const k of['pos','x','y','ang'])delete g[k];if(a<1e-4||180-a<1e-4){g.k='h';g.pos=r3(c.y)}else if(Math.abs(a-90)<1e-4){g.k='v';g.pos=r3(c.x)}else{g.k='a';g.x=r3(c.x);g.y=r3(c.y);g.ang=+a.toFixed(4)}};
/* ガイドを d だけ平行にずらした新しいガイド */
function offG(g,d){const c=J(g);c.id=G.uid('gd');delete c.from;delete c.name;if(g.k==='h')c.pos=r3(g.pos-d);else if(g.k==='v')c.pos=r3(g.pos+d);else if(g.k==='a'){const L=E.gLine(g);c.x=r3(g.x+L.dy*d);c.y=r3(g.y-L.dx*d)}
  else if(g.closed){const o=G.rdp(G.offset(G.flat(g.pts),d),.02);if(o.length<3||Math.abs(G.area(o))<.05||(d<0&&Math.abs(G.area(o))>=Math.abs(G.area(G.flat(g.pts)))))return null;c.pts=o.map(p=>({x:r3(p.x),y:r3(p.y)}))}
  else c.pts=thinOpen(offOpen(G.flat(g.pts,true),d),.02);return c}
const pushG=(L,sel)=>{const app=A();L=L.filter(Boolean);if(!L.length){T('その距離ではコピーできません');return false}app.st.guides.push(...L);if(sel!==false)app.sel={type:'guide',g:L[0].id,more:L.slice(1).map(g=>g.id)};return true};

function run(c,o){const app=A(),{ex}=o,ap=fn=>app.apply(()=>fn()!==false),P=o.P,L=P&&o.il&&(P.lines||[]).find(l=>l.id===o.il),gid=o.gid,g=gid&&gOf(gid);
  /* ---- 共通 ---- */
  if(c.startsWith('mCol:')||c.startsWith('mDash:')||c.startsWith('mW:')){const[k,v]=c.split(':'),f={mCol:'col',mDash:'dash',mW:'w'}[k],val=k==='mW'?+v:v,X=objs();ap(()=>{for(const x of X){if(val)x[f]=val;else delete x[f]}});return true}
  if(c==='mLock'){app.markSel('locked','ロックしました（⌥⌘2 ですべて解除）');return true}
  if(c==='mHide'){app.markSel('hidden','隠しました（⌥⌘3 ですべて表示）');return true}
  if(c==='mUnlock'){app.unmarkAll('locked','lockL','すべてロック解除');return true}
  if(c==='mShow'){app.unmarkAll('hidden','hidL','すべて表示（2D・3D）');return true}
  if(c==='mHideO'){const X=new Set(objs());ap(()=>{for(const x of g?app.st.guides:P.lines)if(!X.has(x))x.hidden=true});T('ほかの線を隠しました（⌥⌘3 ですべて表示）');return true}
  if(c==='mCopy'){const n=app.clipTake(false);if(n)T('コピーしました（⌘V で貼り付け）');return true}
  if(c==='mDupH'||c==='mDupV'){flipCopy(c==='mDupV');return true}
  if(c==='msCol'||c==='msW'){const f=c==='msCol'?'col':'w',b=(g||L||{})[f]||0;pick(g?[]:allLines().filter(k=>!k.L.mk&&(k.L[f]||0)===b),g?app.st.guides.filter(x=>(x[f]||0)===b).map(x=>x.id):[]);return true}
  if(c==='msLen'&&L){const l=G.dist(L.a,L.b);pick(allLines().filter(k=>Math.abs(G.dist(k.L.a,k.L.b)-l)<.01),[]);return true}
  if(c==='msInv'){const X=new Set(objs());pick(g?[]:allLines().filter(k=>k.p===P.id&&!X.has(k.L)),g?app.st.guides.filter(x=>!X.has(x)).map(x=>x.id):[]);return true}
  if(L)return runL(c,P,L,ex,ap);if(g)return runG(c,g,ex,ap);return false}

function runL(c,P,L,ex,ap){const app=A(),run=pathOf(P,L);
  if(c==='lsPath'){pick(run.map(l=>({p:P.id,t:'line',id:l.id})),[]);return true}if(c==='lsPc'){pick(allLines().filter(k=>k.p===P.id),[]);return true}if(c==='lsAll'){pick(allLines(),[]);return true}
  if(c==='lDup'){E.xMove(2,2,true);return true}
  if(c==='l3d'){const X=selLines(),on=!L.no3d;ap(()=>{for(const x of X.length?X:[{L}]){if(on)x.L.no3d=true;else delete x.L.no3d}});return true}
  if(c==='lHor'||c==='lVer'){ap(()=>turnL(P,L,c==='lHor'?0:90));return true}
  if(c==='lAng'){const cur=Math.atan2(-(L.b.y-L.a.y),L.b.x-L.a.x)*180/Math.PI;app.askNum('線の角度（0＝水平・90＝垂直、真ん中を中心に回します）',+cur.toFixed(1),'°').then(v=>{if(v!=null&&!isNaN(v))ap(()=>turnL(P,L,+v))});return true}
  if(c==='lArr'){app.dialog('等間隔に並べる',[['d','間隔 (cm)　左が＋、右が−',2],['n','増やす本数',3]],v=>{const d=+v.d,n=Math.max(1,Math.min(50,Math.round(+v.n)||0));if(!d)return;const dx=L.b.x-L.a.x,dy=L.b.y-L.a.y,l=Math.hypot(dx,dy)||1,ux=dy/l*d,uy=-dx/l*d;ap(()=>{const Q=pcOf(P.id),R=run.map(J);for(let k=1;k<=n;k++){const np=G.uid('lp');for(const r of R)Q.lines.push({...J(r),id:G.uid('l'),a:{x:r3(r.a.x+ux*k),y:r3(r.a.y+uy*k)},b:{x:r3(r.b.x+ux*k),y:r3(r.b.y+uy*k)},...(r.path?{path:np}:{})})}});T(`${n}本並べました`)},{any:1,mem:'lArr'});return true}
  if(c==='lPerp'){app.askNum('垂線の長さ（左が＋、右が−）',5,'cm').then(v=>{if(!v)return;const t=ex.t??.5,dx=L.b.x-L.a.x,dy=L.b.y-L.a.y,l=Math.hypot(dx,dy)||1,a={x:r3(L.a.x+dx*t),y:r3(L.a.y+dy*t)};ap(()=>{pcOf(P.id).lines.push({id:G.uid('l'),kind:'internal',a,b:{x:r3(a.x+dy/l*v),y:r3(a.y-dx/l*v)}})});T('垂線を引きました')});return true}
  if(c==='lChain'){const X=selLines();ap(()=>{const id=G.uid('lp');for(const x of X)x.L.path=id});T('1本の線にしました（まとめて動きます）');return true}
  if(c==='lUnch'){ap(()=>{for(const l of run)delete l.path});app.select({type:'line',p:P.id,l:L.id});T('1本ずつの線にしました');return true}
  if(c.startsWith('lMk:')){const k=c.slice(4),K=PS.marks.LINES[k];ap(()=>{for(const l of run){if(!k){if(l.mk==='fold')delete l.fold;if((PS.marks.LINES[l.mk]||{}).no3d)delete l.no3d;delete l.mk;delete l.q;delete l.td;delete l.n;continue}l.mk=k;if(K.no3d)l.no3d=true;else delete l.no3d;if(k==='fold')l.fold=l.fold||180;else delete l.fold;if(K.sh)l.q=l.q||K.q0;else{delete l.q;delete l.td}}});T(k?`「${K.n}」にしました`:'ふつうの内部線にしました');return true}
  if(c==='lSt'){if((P.stitches||[]).some(s=>s.side&&s.side.line===L.id)){T('この線にはもうステッチが入っています');return true}ap(()=>{for(const l of run)(P.stitches||(P.stitches=[])).push({id:G.uid('t'),side:{p:P.id,line:l.id},off:0,len:app.opt.stLen,color:app.opt.stColor,rows:app.opt.stRows})});T('ステッチを入れました');return true}
  if(c==='lFold'){app.askNum('折り目の角度（0で折らない、180で二つ折り）',L.fold||0,'°').then(v=>{if(v==null||isNaN(v))return;ap(()=>{for(const l of run){if(+v)l.fold=+v;else delete l.fold}})});return true}
  if(c==='lEl'){app.askNum('ゴムで縮んだ長さ（元の長さの何%か。100でゴムなし）',(P.elastic||{})[L.id]??80,'%').then(v=>{if(!(v>0))return;ap(()=>{const Q=pcOf(P.id);Q.elastic=Q.elastic||{};for(const l of run){if(v>=100)delete Q.elastic[l.id];else Q.elastic[l.id]=Math.max(30,Math.round(v))}})});return true}
  if(c==='lDel1'){ap(()=>{P.lines=P.lines.filter(l=>l!==L);app.st.seams=app.st.seams.filter(m=>![m.a,m.b].some(x=>G.parts(x).some(q=>q.line===L.id)));app.sel=E.mixMake({P:[],K:run.filter(l=>l!==L).map(l=>({p:P.id,t:'line',id:l.id})),D:[]})});return true}
  if(c==='lDel'&&run.length>1&&app.tool==='direct'&&selLines().length<2){app.sel=E.mixMake({P:[],K:run.map(l=>({p:P.id,t:'line',id:l.id})),D:[]});return false}
  return false}

function runG(c,g,ex,ap){const app=A(),id=g.id,i=ex.ge,a=ex.ga,Q=g.pts&&asP(g);
  /* 辺・点の番号はメニューを開いた時の物。形が変わったら、点の選択は外す */
  const ed=fn=>ap(()=>{const g2=gOf(id);if(!g2)return false;const r=fn(g2,asP(g2));if(r===false)return false;for(const p of g2.pts){p.x=r3(p.x);p.y=r3(p.y)}app.sel={type:'guide',g:id}});
  const part=(t,k)=>{app.sel={type:'guide',g:id,gq:{a:[],e:[],[t]:[{g:id,i:k}]}};E.gqDel()};
  if(c==='gdel'){const s=app.sel;app.sel={...s,gq:undefined};app.once(()=>{const M=E.mixGet(app.sel),D=new Set(M.D);if(!M.P.length&&!M.K.length&&!M.T.length)ap(()=>{app.st.guides=app.st.guides.filter(x=>!D.has(x.id));app.sel={type:null}});else app.delSel()});return true}
  if(c==='gsAll'){pick([],app.st.guides.map(x=>x.id));return true}if(c==='gsKind'){pick([],app.st.guides.filter(x=>x.k===g.k).map(x=>x.id));return true}
  if(c==='gOff'){app.askNum(g.closed?'ずらす距離（外側が＋、内側が−）':g.k==='h'?'ずらす距離（上が＋、下が−）':g.k==='v'?'ずらす距離（右が＋、左が−）':'ずらす距離（左が＋、右が−）',2,'cm').then(v=>{if(v)ap(()=>pushG(selGuides().map(x=>offG(x,+v))))});return true}
  if(c==='gArr'){app.dialog('等間隔に並べる',[['d',`間隔 (cm)　${g.closed?'外側が＋、内側が−':g.k==='h'?'上が＋、下が−':g.k==='v'?'右が＋、左が−':'左が＋、右が−'}`,5],['n','増やす本数',3]],v=>{const d=+v.d,n=Math.max(1,Math.min(50,Math.round(+v.n)||0));if(d)ap(()=>{const g2=gOf(id);return pushG([...Array(n)].map((_,k)=>offG(g2,d*(k+1))))})},{any:1,mem:'gArr'});return true}
  if(c==='giTurn'){ap(()=>setAng(g,g.k==='h'?90:0));return true}
  if(c==='giAng'){app.askNum('ガイドの角度（0＝水平・90＝垂直）',+gAng(g).toFixed(1),'°').then(v=>{if(v!=null&&!isNaN(v))ap(()=>setAng(gOf(id),+v))});return true}
  if(c==='giPos'){const og=app.org?app.org():{x:0,y:0};if(g.k==='a')app.dialog('ガイドが通る点',[['x','X (cm)',+(g.x-og.x).toFixed(2)],['y','Y (cm)',+(g.y-og.y).toFixed(2)]],v=>ap(()=>{const h=gOf(id);h.x=+v.x+og.x;h.y=+v.y+og.y}),{any:1});else{const k=g.k==='h'?'y':'x';app.askNum(g.k==='h'?'ガイドの位置 Y':'ガイドの位置 X',+(g.pos-og[k]).toFixed(2),'cm').then(v=>{if(v!=null&&!isNaN(v))ap(()=>{gOf(id).pos=r3(+v+og[k])})})}return true}
  if(!Q)return false;
  if(c==='gClose'){ed(h=>{h.closed=true});T('パスを閉じました');return true}
  if(c==='gOpen'){ed(h=>{h.closed=false;delete h.pts[0].hi;delete h.pts[h.pts.length-1].ho;if(h.from&&h.from.t==='shape')delete h.from});T('パスを開きました');return true}
  if(c==='gRev'){ed(h=>{h.pts=h.pts.reverse().map(p=>{const q={...p};delete q.hi;delete q.ho;if(p.ho)q.hi=p.ho;if(p.hi)q.ho=p.hi;return q})});return true}
  if(a!=null&&g.pts[a]){
    if(c==='gaDel'){part('a',a);return true}
    if(c==='gaKeep'){ed(h=>{h.pts.splice(a,1);if(!h.closed){delete h.pts[0].hi;delete h.pts[h.pts.length-1].ho}});return true}
    if(c==='gaSm'){ed(h=>{const n=h.pts.length,p=h.pts[a],u=h.pts[(a-1+n)%n],w=h.pts[(a+1)%n],dx=(w.x-u.x)/6,dy=(w.y-u.y)/6;p.hi={x:-dx,y:-dy};p.ho={x:dx,y:dy};p.smooth=true});return true}
    if(c==='gaCo'){ed(h=>{const p=h.pts[a];delete p.hi;delete p.ho;p.smooth=false});return true}
    if(c==='gaFil'||c==='gaCham'){app.askNum(c==='gaFil'?'角を丸める半径':'面取りの長さ（角から）',1,'cm').then(v=>{if(!(v>0))return;let ok=false;ed((h,q)=>{ok=G.cornerCut(q,a,+v,c==='gaFil'?'r':'c');h.pts=q.pts;return ok});if(!ok)T('この角は丸められません')});return true}}
  if(i==null||!/^ge/.test(c))return false;
  const len=G.segLen(Q,i),t=ex.q?Math.max(.02,Math.min(.98,hitT(Q,i,ex.q))):.5,cut=(h,q,tt)=>{G.splitAt(q,i,Math.max(.01,Math.min(.99,tt)));h.pts=q.pts};
  if(c==='geDel')part('e',i);
  if(c==='geLen')app.dialog('辺の長さを変更',[['L','長さ (cm)',+len.toFixed(2)],['pv','起点（動かさない所）',app.opt.segPivot||'a',{a:'始点',m:'中央',b:'終点'}]],v=>{if(v.L>0)ed((h,q)=>{G.segScale(q,i,+v.L,v.pv)})});
  if(c==='geDiv')app.askNum('いくつに等分割しますか',2,'等分').then(v=>{if(v>=2)ed((h,q)=>{if(!G.segDivide(q,i,v))return false;h.pts=q.pts})});
  if(c==='geHere')ed((h,q)=>cut(h,q,t));if(c==='geMid')ed((h,q)=>cut(h,q,tAt(q,i,len/2)));
  if(c==='geAt')app.askNum(`始点からの長さ（全体 ${app.fmtL(len,1)}）`,+(len/2).toFixed(1),'cm').then(v=>{if(v>0&&v<len)ed((h,q)=>cut(h,q,tAt(q,i,v)))});
  if(c==='geStr')ed((h,q)=>{G.setBulge(q,i,0)});if(c==='geFlip')ed((h,q)=>G.segFlip(q,i));if(c==='geSmo')ed(h=>{G.segSmooth(...pad(h,i))});
  if(c==='geHor'||c==='geVer')ed((h,q)=>{const cur=G.segAng(q,i),d=c==='geHor'?0:90,df=x=>Math.abs(((x-cur+540)%360+360)%360-180);G.segRotate(q,i,df(d)<=df(d+180)?d:d+180,'m')});
  if(c==='gePerpP'||c==='gePerpN')ed((h,q)=>{G.segPerp(q,i,c==='gePerpN'?'next':'prev')});
  if(c==='geSlide')app.askNum(g.closed?'平行移動する距離（外へ＋・内へ−）':'平行移動する距離（＋と−で反対側）',1,'cm').then(v=>{if(v)ed(h=>{G.segOffsetSlide(...pad(h,i),+v)})});
  if(c==='geBul')app.askNum('カーブのふくらみ（0で直線）',+G.segBulge(Q,i).toFixed(2),'cm').then(v=>{if(v!=null&&!isNaN(v))ed((h,q)=>{G.setBulgeKeep(q,i,+v,app.opt.segPivot||'a')})});
  if(c==='geFit'){const[p,r]=G.segEnds(Q,i),ch=G.dist(p,r);app.askNum(`曲線の長さ（直線だと ${app.fmtL(ch,1)}）`,+len.toFixed(2),'cm').then(v=>{if(!(v>0))return;if(v<ch-.001){T('端と端の距離より短くはできません');return}ed((h,q)=>{G.segFitLen(q,i,+v)})})}
  if(c==='gePl'||c==='geTl')app.askNum(c==='gePl'?'垂線の長さ（＋と−で反対側）':'接線の長さ',c==='gePl'?10:20,'cm').then(v=>{if(!v)return;const[p,r]=G.segEnds(Q,i),cv=G.curve(p,r),o=cv?G.bez(cv,t):{x:p.x+(r.x-p.x)*t,y:p.y+(r.y-p.y)*t},d=cv?G.bezD(cv,t):{x:r.x-p.x,y:r.y-p.y},l=Math.hypot(d.x,d.y)||1,ux=d.x/l,uy=d.y/l,R=c==='gePl'?[o,{x:o.x-uy*v,y:o.y+ux*v}]:[{x:o.x-ux*v/2,y:o.y-uy*v/2},{x:o.x+ux*v/2,y:o.y+uy*v/2}];ap(()=>pushG([{id:G.uid('gd'),k:'path',lyr:g.lyr,closed:false,pts:R.map(z=>({x:r3(z.x),y:r3(z.y)}))}]))});
  if(c==='geCopy')ap(()=>{const[p,r]=J(G.segEnds(Q,i));delete p.hi;delete r.ho;const n=J({...g,pts:[],from:undefined});return pushG([{...n,id:G.uid('gd'),closed:false,pts:[p,r]}])});
  return true}

/* 「カット」に渡す線：ガイドを、線のパーツと同じ形にした物（ガイドは切ったあとも残る） */
function cutLine(id){const g=gOf(id);if(!g||g.closed)return null;let pts=g.pts;if(inf(g)){const l=E.gLine(g),b=A().st.pieces.reduce((m,P)=>Math.max(m,...P.pts.map(p=>Math.hypot(p.x+P.ox-l.x,p.y+P.oy-l.y))),10)+10;pts=[-b,b].map(k=>({x:l.x+l.dx*k,y:l.y+l.dy*k}))}
  return pts&&pts.length>1?{id,gd:1,kind:'line',open:true,ox:0,oy:0,pts:J(pts),name:'ガイド'}:null}
/* 上にカーソルを置いた時、押す前に結果を見せる項目 */
const PV=['mDupH','mDupV','lHor','lVer','lDel1','gaDel','gaKeep','gaSm','gaCo','geDel','geMid','geHere','geStr','geSmo','geFlip','geHor','geVer','gePerpP','gePerpN','giTurn','gOpen','gClose','mHideO','mHide',...COL.map(x=>'mCol:'+x[0]),'mDash:','mDash:dash','mDash:dot',...[0,.1,.2,.35,.5,1,1.5,2,3,5].map(w=>'mW:'+w),...MK.map(k=>'lMk:'+k),'lMk:'];
PS.lmenu={line,guide,run,cutLine,PV};
})();
