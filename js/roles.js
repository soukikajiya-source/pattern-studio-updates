/* パーツの役割（右クリック → パーツの役割）：襟・見返し・前立て・ポケット・カフス・ウエストバンドなどを
   選ぶだけで、折り目・重なり（内側／外側）・3Dの置き場所をまとめて設定する。
   makeCollar は、衿ぐりの長さから襟のパターンを作って縫い付ける（画面は edgegen.js） */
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
    case'collar':{/* 衿ぐり側（長い辺の下）から 4割の所で返る：返り線を 180° の折り目に */add(.6,180);P.layer=2;P.slot='around';return'襟にしました：返り線で折って、身頃に重ねます'}
    case'stand':P.layer=1;P.slot='around';return'台衿・スタンドカラーにしました：身頃に重ねて立たせます'
    case'facing':P.layer=-1;return'見返しにしました：身頃の内側に置きます（衿ぐり・前端を縫うと中に返ります）'
    case'placket':add(.5,180);P.layer=1;return'前立てにしました：二つ折りで、身頃に重ねます'
    case'pocket':P.layer=1;return'ポケットにしました：下のパーツに重ねます（3辺を縫ってください）'
    case'cuff':add(.5,180);P.layer=1;P.slot=P.slot&&/arm/.test(P.slot)?P.slot:'armL';return'カフスにしました：二つ折りで、袖口に重ねます'
    case'waist':add(.5,180);P.layer=1;P.slot='around';return'ウエストバンドにしました：二つ折りで、胴まわりに置きます'
    case'hood':P.slot='back';P.layer=1;return'フードにしました：後ろに置きます'
    case'lining':P.layer=-1;return'裏地にしました：表地の内側に置きます'}
  return''}
function run(r,ids){const A=app();let msg='';A.apply(()=>{for(const id of ids){const P=A.st.pieces.find(q=>q.id===id);if(P&&P.kind!=='line')msg=setRole(P,r)}return true});if(msg)toast(msg)}
function menuHTML(it,grp,P){return grp('パーツの役割（簡単設定）',ROLES.filter(([k])=>k!=='none'||(P&&P.role)).map(([k,n])=>it('role:'+k,(P&&P.role===k?'✓ ':'')+n)).join('')+'<hr>'+it('mkCollar','衿ぐりから襟を自動で作る…'))}
/* ===== 襟を自動で作る：v.L＝付ける長さ・sides＝衿ぐりの辺（つながる順） =====
   衿は「付け線のカーブ」で立ち方が決まる。
   ・台衿：両端（前）が上がるカーブ。上の辺が短くなって首に沿う
   ・上衿・一枚衿：台衿と反対向きのカーブ。外回りが長くなって、折り返した時に付け線の外まで届く
     （外回りが短い＝辛い・首に沿って立つ ／ 長い＝甘い・寝る）
   ・フラットカラー：前後の身頃の肩を突き合わせて（肩先は少し重ねて）、衿ぐりの形をそのまま写す */
const r3=v=>+v.toFixed(3);
/* 点と向き（t）の列を、なめらかな曲線の点にする */
function nodes(L){const ps=L.map(q=>G.P(r3(q.x),r3(q.y)));for(let i=0;i<L.length-1;i++){const a=L[i],b=L[i+1],d=Math.hypot(b.x-a.x,b.y-a.y),an=Math.abs(Math.atan2(a.t.x*b.t.y-a.t.y*b.t.x,a.t.x*b.t.x+a.t.y*b.t.y)),ch=Math.atan2(b.y-a.y,b.x-a.x),off=t=>Math.abs(Math.sin(Math.atan2(t.y,t.x)-ch));if(off(a.t)<1e-4&&off(b.t)<1e-4)continue;
    const k=d*(an<.01?1/3:4/3*Math.tan(an/4)/(2*Math.sin(an/2)));ps[i].ho={x:r3(a.t.x*k),y:r3(a.t.y*k)};ps[i+1].hi={x:r3(-b.t.x*k),y:r3(-b.t.y*k)}}
  for(let i=1;i<ps.length-1;i++)if(ps[i].hi&&ps[i].ho)ps[i].smooth=true;return ps}
const unit=(x,y)=>{const l=Math.hypot(x,y)||1;return{x:x/l,y:y/l}};
/* 付け線：長さ L、真ん中の zf の割合はまっすぐ、その外は丸みが一定。th＝全体で曲がる角度（＋は両端が下がる＝外回りが長い）
   at(s,h,b)＝付け線の s の所から、直角に h・外向きに b の点 */
function neckLine(L,th,zf){const m=L/2,z=m*zf,k=(th/2)/(m-z);const at=(s,h,b)=>{const t=s-m,g=t<0?-1:1,a=Math.abs(t),e=Math.max(0,a-z),f=e*k,c=Math.cos(f),n=Math.sin(f),x=Math.min(a,z)+(Math.abs(k)<1e-7?e:n/k),y=Math.abs(k)<1e-7?0:(1-c)/k;return{x:m+g*(x+n*(h||0)+c*(b||0)),y:y-c*(h||0)+n*(b||0)}};
  /* 端から真ん中へ向けて、丸みの所での進みぐあい（真ん中 0・端 1） */const u=s=>Math.max(0,Math.min(1,(Math.abs(s-m)-z)/(m-z)));
  const edge=(s0,s1,must,H,B)=>{H=H||(()=>0);B=B||(()=>0);const f=s=>at(s,H(s),B(s)),lo=Math.min(s0,s1),hi=Math.max(s0,s1),S=[lo,hi,m,...(must||[])];if(zf>0&&(th||H(m)!==H(lo)||B(lo)))S.push(m-z,m+z);let U=[...new Set(S.map(x=>r3(x)))].filter(x=>x>=lo-2e-3&&x<=hi+2e-3).sort((a,b)=>a-b),V=[];U.forEach((x,i)=>{if(i){const p=U[i-1],n=Math.max(1,Math.ceil(Math.abs(x-p)*Math.abs(k)/.6));for(let j=1;j<n;j++)V.push(p+(x-p)*j/n)}V.push(x)});
    const e=1e-3,dir=s1<s0?-1:1;V=V.map(x=>{const a=f(Math.max(lo,x-e)),b=f(Math.min(hi,x+e)),q=f(x);return{x:q.x,y:q.y,s:x,t:unit((b.x-a.x)*dir,(b.y-a.y)*dir)}});if(dir<0)V.reverse();const P=nodes(V);P.s=V.map(q=>q.s);return P};
  return{L,at,edge,u,th,bend:{m:r3(m),y:0,k:+k.toFixed(7),z:r3(z)}}}
/* 端の上がり（下がり）c cm ↔ 曲がる角度 */
const Z=1/3;
function angOf(c,L,zf){const l=L/2*(1-zf),a=Math.abs(c)/l;let lo=0,hi=2;for(let i=0;i<40;i++){const t=(lo+hi)/2;if((1-Math.cos(t))/t<a)lo=t;else hi=t}return Math.sign(c)*(lo+hi)}
function dropOf(th,L,zf){const l=L/2*(1-zf),f=Math.abs(th)/2;return f<1e-6?0:Math.sign(th)*l*(1-Math.cos(f))/f}
const nodeAt=(P,s)=>P[P.s.reduce((b,x,i)=>Math.abs(x-s)<Math.abs(P.s[b]-s)?i:b,0)];
const lenOf=(p,i,j)=>{let t=0;for(;i<j;i++)t+=G.segLen({pts:p},i);return t};
/* 前端の上げ寸法のおまかせ：台衿の上の辺が「首まわり＋ゆとり2.6cm」になる傾斜（首まわりが 38cm の衿ぐりで約1.5cm）。1〜2.5cm */
function autoLift(L,hb,neck){const th=Math.max(0,(L-((+neck||34)+2.6))/Math.max(1,hb));return+Math.max(1,Math.min(2.5,dropOf(Math.min(th,2),L,Z))).toFixed(1)}
/* 衿の寸法：turn＝衿ぐりが身頃の上で曲がる角度（衿ぐりから d 外側の長さは L＋d×turn） */
const LOOK={sharp:'辛い（首に沿って立つ）',std:'標準',soft:'甘い（寝てやわらかい）'};
function collarCalc(v,L,topL){const w=+v.w,hb=+v.hb,turn=v.turn??5.5;
  if(v.type==='shirt'){/* 上衿は、台衿と同じ傾斜の線から ★ だけ余分にくる。★ が大きいほど外回りが長い。標準は、上衿4.5・台衿3・上げ1.5 で くり2cm（★0.5）。衿が台衿より広いほど下まで届かせるので増やす */
    const star=Math.max(0,.5+Math.max(-1,w-hb-1.5)*.2*turn/5.5+({sharp:-.5,soft:.8}[v.look]||0)),c=Math.min(topL*.3,+v.lift+star);return{star,drop:c,th:angOf(c,topL,Z)}}
  /* 一枚衿：折り返した外回りが、衿ぐりから（衿幅−衿腰）だけ外の身頃の長さに届くカーブ */
  const th=Math.min(3.4,Math.max(0,w-hb)*turn/(w+hb)*({sharp:.75,soft:1.25}[v.look]||1));return{th,drop:dropOf(th,L,Z)}}
/* 付け線から h の高さの折り目（返り線）。カーブに沿わせるので、短い線をつないだ1本にする */
function foldLine(P,N,H){const n=Math.abs(N.th)<.01?1:Math.min(16,Math.max(6,Math.ceil(Math.abs(N.th)*8))),path=G.uid('k');for(let i=0;i<n;i++){const q=j=>{const s=N.L*j/n,p=N.at(s,H(s),0);return{x:r3(p.x),y:r3(p.y)}},l={id:G.uid('l'),a:q(i),b:q(i+1),kind:'internal',fold:180,role:'collar'};if(n>1)l.path=path;P.lines.push(l)}}
function makeCollar(v,sides,P0){const A=app(),st=A.st,L=v.L;if(L<5){toast('衿ぐりの辺が短すぎます');return null}
  const fab=P0?P0.fabric:'cotton',col=P0?P0.color:'#2f4a7a',made=[],info={};let oy=0;
  const mk=(name,pts,o)=>{const Q=PS.newPiece(name,[],Object.assign({ox:0,oy,fabric:fab,color:col,slot:'around',top:1.5,fuse:true,sa:P0?P0.sa??1:1},o));Q.pts=pts;Q.lines=Q.lines||[];delete Q.flat3;delete Q.fresh3;st.pieces.push(Q);made.push(Q);return Q};
  const w=+v.w,hb=+v.hb,m=L/2,zf=v.even?0:Z,ext=Math.max(0,+v.ext||0),i0=Math.max(0,v.in0||0),i1=Math.max(0,v.in1||0),tip=v.tip==='point',nk={};let neckP,n0,nm,n1;
  /* 衿先：前の辺の長さ tipL・外への出 b */const tl=tip?Math.max(w*.6,+v.tipL||w+2):w,tb=tip?tl*.24:0,ta=Math.sqrt(tl*tl-tb*tb);
  if(v.type==='stand'||v.type==='shirt'){/* 台衿：前は後ろより低く（3cm なら 2.5cm） */const N=neckLine(L,-angOf(+v.lift||0,L,zf),zf),fr=v.type==='shirt'?.17:.1,H=s=>hb*(1-fr*N.u(s)**2),tl0=.5*hb/3,/* 前中心の線は付け線に直角ではなく、上を少し後ろへ倒す（着た時に身頃の前中心とまっすぐつながる） */bot=N.edge(-ext,L+ext,[0,L]),top=N.edge(L+ext,-ext,[i0,L-i1],H,s=>-tl0*N.u(s)**2);
    neckP=mk(v.type==='stand'?'スタンドカラー':'台衿',[...bot,...top],{role:'stand',layer:1});[n0,nm,n1]=[0,m,L].map(s=>nodeAt(bot,s));nk.N=N;
    if(v.type==='shirt'){const a=nodeAt(top,L-i1),b=nodeAt(top,i0),tL=lenOf(top,top.indexOf(a),top.indexOf(b)),c=collarCalc(v,L,tL),M=neckLine(tL,c.th,Z),lo=M.edge(0,tL),up=M.edge(tL,0,[],s=>w+(ta-w)*M.u(s)**2,s=>tb*M.u(s)**2);Object.assign(info,c);
      const C=mk('上衿',[...lo,...up],{role:'collar',layer:2});C.oy=neckP.oy-hb-4-c.drop;/* 付け根の少し上で外へ返る */foldLine(C,M,()=>Math.min(.6,w*.15));C._n={len:tL,N:M,f:Math.min(.6,w*.15)};
      st.seams.push({id:G.uid('s'),a:{p:neckP.id,from:a.id,to:b.id},b:{p:C.id,from:lo[0].id,to:lo[lo.length-1].id},rev:true})}}
  else if(v.type==='convert'){const c=collarCalc(v,L),N=neckLine(L,c.th,zf),W=hb+w,te=hb+ta,bot=N.edge(0,L),top=N.edge(L,0,[],s=>W+(te-W)*N.u(s)**2,s=>tb*N.u(s)**2);Object.assign(info,c);neckP=mk('一枚衿',[...bot,...top],{role:'collar',layer:2});[n0,nm,n1]=[0,m,L].map(s=>nodeAt(bot,s));nk.N=N;/* 返り線：後ろは衿腰の高さ、前の端へ向かって低くなる */foldLine(neckP,N,s=>hb*(1-.7*N.u(s)**2))}
  else{/* フラットカラー：写した衿ぐり（v.path）を外へ w だけ広げる。無ければ円の弧 */
    let F=v.path;if(!F||F.length<3){const N=neckLine(L,v.turn??5,0);F=Array.from({length:81},(_,i)=>N.at(L*i/80,0,0))}
    const n=2*Math.max(4,Math.ceil(L/8)),g0=G.polyLen(F),acc=[0];for(let i=1;i<F.length;i++)acc.push(acc[i-1]+G.dist(F[i-1],F[i]));
    const pos=s=>{s=Math.max(0,Math.min(g0,s));let i=1;while(i<F.length-1&&acc[i]<s)i++;const t=(s-acc[i-1])/((acc[i]-acc[i-1])||1);return{x:F[i-1].x+(F[i].x-F[i-1].x)*t,y:F[i-1].y+(F[i].y-F[i-1].y)*t}};
    const build=k=>{const e=g0/n*.3,I=[];for(let i=0;i<=n;i++){const s=g0*i/n,q=pos(s),a=pos(s-e),b=pos(s+e);I.push({x:q.x*k,y:q.y*k,t:unit(b.x-a.x,b.y-a.y)})}return I};
    let k=L/g0,I,bot;for(let i=0;i<5;i++){I=build(k);bot=nodes(I);k*=L/lenOf(bot,0,n)}
    const top=nodes(I.map(q=>({x:q.x+q.t.y*w,y:q.y-q.t.x*w,t:{x:-q.t.x,y:-q.t.y}})).reverse());neckP=mk('フラットカラー',[...bot,...top],{role:'collar',layer:1});n0=bot[0];nm=bot[n/2];n1=bot[n]}
  /* 合印：後ろ中心と、衿ぐりのパーツの境目（肩＝N.P）。N.P がずれると衿の形が崩れるので、必ず付ける */
  {const B=[n0],A0=neckP.pts;let i=A0.indexOf(n0);const e=A0.indexOf(n1);const D=[0];for(;i<e;i++){D.push(D[D.length-1]+G.segLen(neckP,i));B.push(A0[i+1])}neckP.notches=neckP.notches||[];const tot=D[D.length-1];for(const f of new Set([.5,...(v.marks||[])])){const d=f*tot;if(d<.3||d>tot-.3)continue;let j=0;while(j<D.length-2&&D[j+1]<=d+1e-3)j++;neckP.notches.push({id:G.uid('n'),a:B[j].id,d:Math.max(0,r3(d-D[j]))})}}
  neckP._n={len:L,N:nk.N,f:hb,d:.7};
  /* 衿ぐりと縫う。半身の型紙は衿の半分（a＝始まり側・b＝終わり側）だけ */const nb={p:neckP.id,from:(v.half==='b'?nm:n0).id,to:(v.half==='a'?nm:n1).id};
  if(sides.length)st.seams.push({id:G.uid('s'),a:sides.length===1?sides[0]:{list:sides},b:nb,rev:v.rev??null});
  const geo=new Map(made.map(Q=>{const g=Q._n;delete Q._n;return[Q,g]}));return{made,L,info,geo}}
PS.roles={ROLES,RN,setRole,run,menuHTML,makeCollar,autoLift,nodes,LOOK};
})();
