/* パーツの役割（右クリック → パーツの役割）：襟・見返し・前立て・ポケット・カフス・ウエストバンドなどを
   選ぶだけで、折り目・重なり（内側／外側）・3Dの置き場所をまとめて設定する。
   衿ぐりの辺を選んで「襟を自動で作る…」で、衿ぐりの長さから襟のパターンを作って縫い付ける */
(()=>{
const G=PS.G;
const app=()=>window.__ps&&window.__ps.app;
const E=()=>PS.editor;
const toast=t=>window.__ps&&window.__ps.toast&&window.__ps.toast(t);
const ROLES=[['collar','襟（折り返して立つ）'],['stand','台衿・スタンドカラー（立つ）'],['facing','見返し（内側に返す）'],['placket','前立て（中で二つ折り）'],['pocket','ポケット（表に重ねる）'],['cuff','カフス（二つ折り）'],['waist','ウエストバンド（二つ折り）'],['hood','フード（後ろに垂らす）'],['lining','裏地（内側）'],['none','役割を外す']];
const RN=Object.fromEntries(ROLES);
const bb=P=>G.bbox(G.flat(P.pts));
/* 長い方向に沿った線を、短い方向の t（0〜1）の位置に引く */
function lineAcross(P,t){const b=bb(P),hz=b.w>=b.h;if(hz){const y=b.y0+b.h*t;return{id:G.uid('l'),a:{x:b.x0-1,y},b:{x:b.x0+b.w+1,y},kind:'internal'}}const x=b.x0+b.w*t;return{id:G.uid('l'),a:{x,y:b.y0-1},b:{x,y:b.y0+b.h+1},kind:'internal'}}
/* はみ出した線を外周で切る（内部線ツールと同じ扱い）。無ければそのまま */
function clip(P,L){try{const F=G.flat(P.pts),n=F.length,dx=L.b.x-L.a.x,dy=L.b.y-L.a.y,ts=[];for(let i=0;i<n;i++){const p=F[i],q=F[(i+1)%n],ex=q.x-p.x,ey=q.y-p.y,den=dx*ey-dy*ex;if(Math.abs(den)<1e-9)continue;const t=((p.x-L.a.x)*ey-(p.y-L.a.y)*ex)/den,u=((p.x-L.a.x)*dy-(p.y-L.a.y)*dx)/den;if(u>=0&&u<=1)ts.push(t)}
  if(ts.length<2)return L;const t0=Math.min(...ts),t1=Math.max(...ts),a={x:+(L.a.x+dx*t0).toFixed(2),y:+(L.a.y+dy*t0).toFixed(2)},b={x:+(L.a.x+dx*t1).toFixed(2),y:+(L.a.y+dy*t1).toFixed(2)};return{...L,a,b}}catch(_){return L}}
function dropRoleLines(P){if(P.lines)P.lines=P.lines.filter(l=>!l.role)}
function setRole(P,r){dropRoleLines(P);if(P.role&&['collar','stand','cuff','waist','placket'].includes(P.role))delete P.fuse;delete P.role;if(r==='none'){delete P.layer;return'役割を外しました'}
  P.role=r;/* 襟・台衿・カフス・ベルト・前立ては接着芯を貼る（形が立つ） */if(['collar','stand','cuff','waist','placket'].includes(r))P.fuse=true;const add=(t,fold,why)=>{const L=clip(P,lineAcross(P,t));L.fold=fold;L.role=r;(P.lines||(P.lines=[])).push(L);return L};
  switch(r){
    case'collar':{/* 衿ぐり側（長い辺の下）から 4割の所で返る：返り線を 180° の折り目に */add(.6,180);P.layer=2;P.slot='around';return'襟にしました：返り線（折り目 180°）を入れて、身頃の上に重ねます。折り目は内部線なので位置を動かせます'}
    case'stand':P.layer=1;P.slot='around';return'台衿・スタンドカラーにしました：身頃の上に重ねて立たせます'
    case'facing':P.layer=-1;return'見返しにしました：身頃の内側に置きます（衿ぐり・前端を身頃と縫うと中に返ります）'
    case'placket':add(.5,180);P.layer=1;return'前立てにしました：真ん中で二つ折り（折り目 180°）、身頃の上に重ねます'
    case'pocket':P.layer=1;return'ポケットにしました：下のパーツの表に重ねます（3辺を縫い合わせると付きます）'
    case'cuff':add(.5,180);P.layer=1;P.slot=P.slot&&/arm/.test(P.slot)?P.slot:'armL';return'カフスにしました：真ん中で二つ折り（折り目 180°）、袖口に重ねます'
    case'waist':add(.5,180);P.layer=1;P.slot='around';return'ウエストバンドにしました：真ん中で二つ折り（折り目 180°）、胴まわりに置きます'
    case'hood':P.slot='back';P.layer=1;return'フードにしました：後ろに垂らす位置に置きます'
    case'lining':P.layer=-1;return'裏地にしました：表地の内側に置きます'}
  return''}
function run(r,ids){const A=app();let msg='';A.apply(()=>{for(const id of ids){const P=A.st.pieces.find(q=>q.id===id);if(P&&P.kind!=='line')msg=setRole(P,r)}return true});if(msg)toast(msg)}
function menuHTML(it,grp,P){return grp('パーツの役割（簡単設定）',ROLES.filter(([k])=>k!=='none'||(P&&P.role)).map(([k,n])=>it('role:'+k,(P&&P.role===k?'✓ ':'')+n)).join('')+'<hr>'+it('mkCollar','衿ぐりから襟を自動で作る…'))}
/* ===== 襟を自動で作る ===== */
const sideLen=s=>{const P=app().st.pieces.find(q=>q.id===s.p),sp=P&&G.sidePts(P,s);return sp?G.polyLen(sp):0};
function neckSides(){const A=app(),s=A.sel;if(s.type!=='edge'&&A._ctxEdge){const P=A.st.pieces.find(q=>q.id===A._ctxEdge.p);return P?[G.edgeSide(P,A._ctxEdge.i)]:[]}if(s.type==='edge'){return[{p:s.p,i:s.i},...(s.more||[])].map(m=>{const P=A.st.pieces.find(q=>q.id===m.p);return P?G.edgeSide(P,m.i):null}).filter(Boolean)}return[]}
const pt=(x,y,o)=>Object.assign(G.P(x,y),o||{});
/* 横に長い帯（下＝衿ぐり側）。lift だけ両端が上がる（衿ぐりのカーブに沿う）。下辺は 0→1→2 の順 */
function band(L,h,lift,tip){const m=L/2,k=L*.18;const P0=pt(0,-lift,{ho:{x:k,y:lift*.55},smooth:true}),P1=pt(m,0,{hi:{x:-k,y:0},ho:{x:k,y:0},smooth:true}),P2=pt(L,-lift,{hi:{x:-k,y:lift*.55},smooth:true});
  const T2=pt(L+(tip||0),-lift-h,{}),T1=pt(m,-h,{hi:{x:k,y:0},ho:{x:-k,y:0},smooth:true}),T0=pt(-(tip||0),-lift-h,{});return[P0,P1,P2,T2,T1,T0]}
function makeCollar(v,sides,P0){const A=app(),st=A.st,Ltot=sides.reduce((t,s)=>t+sideLen(s),0)*(v.len==='x2'?2:1);if(Ltot<5){toast('衿ぐりの辺が短すぎます');return null}
  const by=Math.max(...st.pieces.filter(q=>!q.hidden).map(q=>{const b=bb(q);return b.y0+b.h+q.oy}));const ox=(P0?P0.ox+bb(P0).x0:0);let oy;
  const lift0=Math.min(2.5,Ltot*.04),wv=+v.w||7,hv=+v.hb||3,need=v.type==='shirt'?(hv+lift0)+4+(wv+lift0):v.type==='convert'?hv+wv+lift0:v.type==='stand'?hv+lift0:0;const oy2=by+8+need;
  const fab=P0?P0.fabric:'cotton',col=P0?P0.color:'#2f4a7a';const made=[];oy=oy2;const mk=(name,pts,o)=>{const Q=PS.newPiece(name,[],Object.assign({ox,oy,fabric:fab,color:col,slot:'around',top:1.5,fuse:true,sa:P0?P0.sa??1:1},o));Q.pts=pts;delete Q.flat3;delete Q.fresh3;st.pieces.push(Q);made.push(Q);return Q};
  const lift=Math.min(2.5,Ltot*.04),w=+v.w||7,hb=+v.hb||3,tip=v.tip==='point'?1.5:0;let neckP;
  if(v.type==='stand'){neckP=mk('スタンドカラー',band(Ltot,hb,lift,0),{role:'stand',layer:1})}
  else if(v.type==='shirt'){neckP=mk('台衿',band(Ltot,hb,lift,0),{role:'stand',layer:1});const C=mk('上衿',band(Ltot,w,lift*.6,tip),{role:'collar',layer:2});C.oy=by+8+w+lift*.6;/* 上衿は付け根の少し上で外へ返る（返り線） */{const L=clip(C,lineAcross(C,.8));L.fold=180;L.role='collar';C.lines.push(L)}
    /* 台衿の上辺 ↔ 上衿の下辺 */const n=neckP.pts,c=C.pts;st.seams.push({id:G.uid('s'),a:{p:neckP.id,from:n[3].id,to:n[5].id},b:{p:C.id,from:c[0].id,to:c[2].id},rev:true})}
  else if(v.type==='convert'){neckP=mk('一枚衿',band(Ltot,hb+w,lift,tip),{role:'collar',layer:2});const b=bb(neckP),y=-lift-hb;const L={id:G.uid('l'),a:{x:b.x0-1,y},b:{x:b.x0+b.w+1,y},kind:'internal',fold:180,role:'collar'};neckP.lines.push(clip(neckP,L))}
  else{/* フラットカラー：内側の弧が衿ぐりの長さになる半円の帯 */const r=Ltot/Math.PI,R=r+w,N=8,pts=[];for(let k=0;k<=N;k++){const a=Math.PI-Math.PI*k/N;pts.push(pt(r*Math.cos(a)+R,-r*Math.sin(a)+R))}for(let k=N;k>=0;k--){const a=Math.PI-Math.PI*k/N;pts.push(pt(R*Math.cos(a)+R,-R*Math.sin(a)+R))}neckP=mk('フラットカラー',pts,{role:'collar',layer:1});neckP.flatNeck=N}
  /* 衿ぐりと縫う */const n=neckP.pts,nb=v.type==='flat'?{p:neckP.id,from:n[0].id,to:n[neckP.flatNeck].id}:{p:neckP.id,from:n[0].id,to:n[2].id};delete neckP.flatNeck;
  if(sides.length){st.seams.push({id:G.uid('s'),a:sides.length===1?sides[0]:{list:sides},b:nb,rev:null})}
  return{made,L:Ltot}}
function collarDlg(){const A=app(),sides=neckSides();if(!sides.length){toast('先に衿ぐりの辺を A（ダイレクト選択）で選んでください（Shift で前・後ろの両方）');return}
  const P0=A.st.pieces.find(q=>q.id===sides[0].p),L0=sides.reduce((t,s)=>t+sideLen(s),0),half=sides.every(s=>{const P=A.st.pieces.find(q=>q.id===s.p);return P&&(P.mirrorOf||/[（(]?[左右][）)]?/.test(P.name)===false)})&&false;
  A.dialog(`襟を自動で作る（選んだ衿ぐり ${A.fmtL?A.fmtL(L0,1):L0.toFixed(1)}）`,[['type','襟の種類','shirt',{shirt:'シャツカラー（台衿付き）',convert:'一枚衿（オープン・ステンカラー風）',stand:'スタンドカラー',flat:'フラットカラー（セーラー・丸衿）'}],['len','長さ','x1',{x1:'選んだ辺の合計',x2:'合計の2倍（半身の型紙のとき）'}],['w','衿幅 (cm)',7],['hb','台衿・立ち上がりの高さ (cm)',3],['tip','衿先','point',{point:'とがった衿先',round:'まっすぐ'}]],v=>{
      let res=null;A.apply(()=>{res=makeCollar(v,sides,P0);if(res)A.select({type:'piece',p:res.made[0].id,multi:res.made.slice(1).map(q=>q.id)});return !!res});if(res)toast(`${res.made.map(q=>q.name).join('・')}を作って衿ぐりに縫い付けました（長さ ${res.L.toFixed(1)} cm）`)},{any:true})}
PS.roles={ROLES,RN,setRole,run,menuHTML,collarDlg,makeCollar};
})();
