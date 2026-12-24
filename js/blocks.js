/* 原型の自動作図：ホームの「パンツ原型」「身頃原型」。サイズを入力すると、作図資料の計算式どおりに型紙を引く。
   ・パンツ原型：「パンツ基本型」「スラックス原型」の資料（前後ダーツ2本ずつ・ストレート・ベルト付き）
   ・身頃原型：女子（2024年度改訂／2022年10月改訂、肩ダーツあり・なし）、男子（ベーシックスローパー。袖つき）
   座標は cm・y 下向き。前後とも中心線が x=0、脇が +x の半身で計算し、反対側は左右反転で作る */
(()=>{
const G=PS.G,A=()=>window.__ps&&window.__ps.app;
const r3=v=>+v.toFixed(3),V=(x,y)=>({x,y}),add=(a,b,k=1)=>V(a.x+b.x*k,a.y+b.y*k),sub=(a,b)=>V(a.x-b.x,a.y-b.y),len=a=>Math.hypot(a.x,a.y),unit=a=>{const l=len(a)||1;return V(a.x/l,a.y/l)},mix=(a,b,t)=>V(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t);
/* アンカー。handle(p,'ho',向き,長さ) でカーブのハンドルを付ける */
const N=(x,y)=>G.P(r3(x),r3(y)),handle=(p,k,d,l)=>{const u=unit(d);p[k]=V(r3(u.x*l),r3(u.y*l));return p};
const smooth=p=>{p.smooth=true;return p};
/* a→b を、弦から side の向きへ amt だけふくらんだ（へこんだ）カーブにする */
const bow=(a,b,amt,side)=>{const d=sub(b,a),l=len(d);let n=V(-d.y/l,d.x/l);if(n.x*side.x+n.y*side.y<0)n=V(-n.x,-n.y);const k=amt*4/3;a.ho=V(r3(d.x/3+n.x*k),r3(d.y/3+n.y*k));b.hi=V(r3(-d.x/3+n.x*k),r3(-d.y/3+n.y*k))};
const curveLen=(...p)=>{let t=0;for(let i=0;i<p.length-1;i++)t+=G.polyLen([...G.segPts([p[i],p[i+1]],0),p[i+1]]);return t};
const bisect=(f,a,b)=>{let fa=f(a);if(fa*f(b)>0)return Math.abs(fa)<Math.abs(f(b))?a:b;for(let i=0;i<50;i++){const m=(a+b)/2,v=f(m);if(fa*v<=0)b=m;else{a=m;fa=v}}return(a+b)/2};
const piece=(name,pts,o)=>Object.assign({id:G.uid('pc'),name,pts,lines:[],notches:[],ox:0,oy:0,slot:'front',top:1.6,shift:0,fabric:'cotton',color:'#6f7f95',print:'plain',grain:0,sa:1},o);
/* パーツはどれも外側から見て時計回りに点が並ぶので、縫い合わせる2辺はいつも逆向き（rev）。自動判定だと左右でねじれることがある */
const seam=(a,b,kind)=>({id:G.uid('s'),a,b,rev:true,...(kind?{kind}:{})}),side=(P,a,b)=>({p:P.id,from:a.id,to:b.id}),pack=L=>L.length===1?L[0]:{list:L};
/* ダーツの中（2本の脚）には縫い代を付けない */
const noSA=(P,ids)=>{P.saE=P.saE||{};for(const i of ids)P.saE[i]=0};
const notch=(P,p)=>P.notches.push({id:G.uid('n'),a:p.id,d:0});

/* 右（左）半分から反対側のパーツを作る。左右は連動（片方を直すともう片方も同じ形になる）。
   戻り値の S は、縫い目の辺を反対側の辺に置きかえる関数 */
function mirrored(P,name,o){const Q=piece(name,P.pts.map(p=>({x:-p.x,y:p.y,id:G.uid('p'),...(p.hi?{hi:V(-p.hi.x,p.hi.y)}:{}),...(p.ho?{ho:V(-p.ho.x,p.ho.y)}:{})})),{...o,mir:true,lmap:{}});/* linkSync はパーツの真ん中を合わせて写すので、先に反転した形を入れておく */
  P.link=Q.link=G.uid('lk');P.mir=false;G.linkSync(P,Q);P.lmap={};for(const k in Q.lmap)P.lmap[Q.lmap[k]]=k;
  /* 辺の始まりの点は反転すると終わりの点になる */if(P.saE)noSA(Q,Object.keys(P.saE).map(i=>Q.lmap[P.pts[(G.idx(P,i)+1)%P.pts.length].id]));
  return{Q,S:s=>({p:Q.id,from:Q.lmap[s.to],to:Q.lmap[s.from]})}}
/* 中心が「わ」の半身（中心上 → 肩 → 脇 → 裾の脇）から、左右つながった1枚の外周を作る。M[id]＝反対側の点 */
function unfold(half){const M={},rev=half.filter(p=>Math.abs(p.x)>1e-6).map(p=>{const q={...p,id:G.uid('p'),x:-p.x};delete q.hi;delete q.ho;if(p.hi)q.ho=V(-p.hi.x,p.hi.y);if(p.ho)q.hi=V(-p.ho.x,p.ho.y);M[p.id]=q.id;return q}).reverse();
  const c=half[0];if(c.ho)c.hi=V(-c.ho.x,c.ho.y),c.smooth=true;return{pts:[...half,...rev],S:(P,s)=>({p:P.id,from:M[s.to],to:M[s.from]})}}

/* 参考線（HL・BL など）。型紙の線なので 3D の布には影響しない。パーツを動かすと一緒に動く */
function refLine(P,name,pts,out){const L=piece(name,pts.map(p=>N(p.x,p.y)),{kind:'line',fabric:null,color:'none',open:true,no3d:true,host:P.id,ox:P.ox,oy:P.oy,sa:0});delete L.lines;delete L.notches;out.lines.push(L);return L}
const label=(P,t,x,y,out,al)=>out.texts.push({id:G.uid('tx'),x:r3(x+P.ox),y:r3(y+P.oy),t,s:1.1,c:'#1e6fd9',al:al||'middle',p:P.id,ox0:P.ox,oy0:P.oy});
/* 外周と水平線・垂直線の交点（小さい順） */
const cuts=(P,ax,v)=>{const F=G.flat(P.pts),o=ax==='y'?'x':'y',R=[];for(let i=0;i<F.length;i++){const a=F[i],b=F[(i+1)%F.length];if((a[ax]>v)!==(b[ax]>v))R.push(a[o]+(b[o]-a[o])*(v-a[ax])/(b[ax]-a[ax]))}return R.sort((x,y)=>x-y)};
const hLine=(P,name,y,out)=>{const c=cuts(P,'y',y);if(c.length<2)return;const a=c[0],b=c[c.length-1];refLine(P,name,[V(a,y),V(b,y)],out);label(P,name,a+(b-a)*.12,y-.4,out)};
const vLine=(P,name,x,y0,y1,out)=>refLine(P,name,[V(x,y0),V(x,y1)],out);
/* ウエストの線 a→b の上の点 c に、幅 w・先端 tip のダーツ。2本の脚の長さをそろえる */
function dart(a,b,c,w,tip){const u=unit(sub(b,a));let l1=add(c,u,-w/2),l2=add(c,u,w/2);const m=(len(sub(l1,tip))+len(sub(l2,tip)))/2;l1=add(tip,unit(sub(l1,tip)),m);l2=add(tip,unit(sub(l2,tip)),m);return[N(l1.x,l1.y),N(tip.x,tip.y),N(l2.x,l2.y)]}

/* いせ・伸ばしは勝手に入れない：既定（'0'）では縫い合わせる2辺を必ず同じ長さに引く。
   資料に書いてある分（後ろ股下 −1cm・男子の前肩 −0.8cm・男子の袖山）は、画面で「資料どおり」（'1'）を選んだときだけ入れる */
const EASE=['ease','いせ・伸ばし',[['0','入れない'],['1','資料どおり入れる']]];
/* ==================== パンツ原型 ==================== */
const PANTS_DEF={W:64,H:91,rise:26,inseam:74,thick:22,belt:3,ext:3,ease:'0'};
/* 作図の計算（数値だけ）。資料の 9AR（W64・H91・股上26・股下74・厚み22）で資料の数値と一致する */
function pantsCalc(v){const R=v.rise,fin=v.W+4,q=fin/4,fH=v.H/4+1,bH=v.H/4+1.5,crot=v.thick-v.thick/8,fc=crot/3,bc=crot*2/3;
  const knee=Math.round(((fH+fc)/2-4)*2)/2;/* 膝・裾の半分：わたり幅の半分から 4cm 内側（資料は 11cm なので 0.5cm きざみ） */
  /* 前ウエスト：前中心は WL から 1cm 下、脇は 1.5cm 内側・0.5cm 上 */
  let inset=1.5,FWL=Math.hypot(fH-inset,1.5),total=FWL-q,nd=total>=2?2:total>=.8?1:0;
  if(!nd){/* ダーツを取るほどの差がない：ウエストが仕上がり寸法になるように脇で調節 */inset=fH-Math.sqrt(Math.max(1,q*q-2.25));FWL=q;total=0}
  return{R,fin,q,fH,bH,crot,fc,bc,knee,inset,FWL,total,nd,dw:nd?total/nd:0,BWL:q+total,ky:R+v.inseam/2-8,hy:R+v.inseam-6,beltLen:fin+v.ext}}
function pants(v){v={...PANTS_DEF,...v};const c=pantsCalc(v),R=c.R,out={lines:[],texts:[]};
  /* ---- 前（左前：前中心が x=0・脇が +x） ---- */
  const cr=(c.fH-c.fc)/2,CF=N(0,1),SW=N(c.fH-c.inset,-.5),SC=N(c.fH,R),KS=N(cr+c.knee,c.ky),HS=N(cr+c.knee,c.hy),HI=N(cr-c.knee,c.hy),KI=N(cr-c.knee,c.ky),C=N(-c.fc,R);
  /* 前ぐり：前中心の下から 1/3 の所で 0.7cm 出して、クロッチへカーブ */
  const third=(R-1)/3,A1=N(-.7,R-third);handle(C,'ho',V(1,-.08),(c.fc-.7)*.62);handle(A1,'hi',V(-.7,R-third-1),third*.62);
  const onW=x=>mix(CF,SW,(x-CF.x)/(SW.x-CF.x)),fd=[];
  if(c.nd){const p=onW(cr);fd.push(dart(CF,SW,p,c.dw,V(cr,p.y+9)));
    if(c.nd>1){const p2=mix(fd[0][2],SW,.5);fd.push(dart(CF,SW,p2,c.dw,V(p2.x+.5,p2.y+8)))}}
  legSide(SW,SC,KS);bow(KI,C,.2,V(1,0));
  const o={top:1.045,yref:0,color:'#6f7f95',fabric:'cotton'};
  const FL=piece('前パンツ（左）',[CF,...fd.flat(),SW,SC,KS,HS,HI,KI,C,A1],{...o,ax:0,ox:0,slot:'front',leg:'L'});notch(FL,KS);notch(FL,KI);
  /* ---- 後ろ（右後ろ：後ろ中心側が x=0・脇が +x） ---- */
  const q0=Math.max(4,R/2-3),u=unit(V(4,-(R-q0))),CB=N(4+u.x*4,u.y*4),bSW=N(0,0),bSC=N(c.bH,R),bcr=(c.bH-c.bc)/2,bk=c.knee+2;
  const bKS=N(bcr+bk,c.ky),bHS=N(bcr+bk,c.hy),bHI=N(bcr-bk,c.hy),bKI=N(bcr-bk,c.ky),Q=N(0,R-q0),M=N(-c.bc/2,R),bC=N(-c.bc,R);
  /* 後ろ脇：ウエストの幅 BWL を保ったまま、脇線が前と同じ長さになる高さにする（資料の「0.5cm 上」とほぼ同じ） */
  const sideB=y=>{bSW.y=r3(y);bSW.x=r3(CB.x+Math.sqrt(Math.max(1,c.BWL**2-(CB.y-y)**2)));legSide(bSW,bSC,bKS);return curveLen(bSW,bSC,bKS)},sideF=curveLen(SW,SC,KS);sideB(bisect(y=>sideB(y)-sideF,-3,3));
  /* 股下：クロッチ点を下げて前（◎）と同じ長さに合わせる。「資料どおり」なら前より 1cm 短く（縫うときに伸ばす） */
  const inF=curveLen(KI,C),inB=d=>{bC.y=r3(R+d);bow(bKI,bC,.5,V(1,0));return curveLen(bKI,bC)};const drop=bisect(d=>inB(d)-(inF-(v.ease==='1'?1:0)),0,4);inB(drop);
  /* 後ろぐり：股上/2−3 の所から、クロッチの真ん中で股上線を通り、下げたクロッチ点へ */
  /* 下げる量が小さいときは、カーブが波打たないように真ん中の点を少し上げる */const rel=Math.max(1.1,drop);M.y=r3(bC.y-rel);const mt=unit(V(c.bc*.5,-rel-1.4));handle(bC,'ho',V(1,-.12),c.bc*.17);handle(M,'hi',V(-mt.x,-mt.y),c.bc*.17);handle(M,'ho',mt,c.bc*.24);smooth(M);handle(Q,'hi',V(-u.x,-u.y),q0*.55);
  handle(Q,'ho',u,(R-q0)*.33);smooth(Q);
  const bd=[],wv=unit(sub(bSW,CB)),nv=V(-wv.y,wv.x);
  if(c.nd)for(let k=1;k<=c.nd;k++){const p=mix(CB,bSW,k/(c.nd+1)),dep=k===1?10:9;bd.push(dart(CB,bSW,p,c.dw,add(add(p,nv,dep),wv,.5)))}
  const BR=piece('後ろパンツ（右）',[CB,...bd.flat(),bSW,bSC,bKS,bHS,bHI,bKI,bC,M,Q],{...o,ax:0,ox:0,slot:'back',leg:'R'});notch(BR,bKS);notch(BR,bKI);
  noSA(FL,fd.flatMap(d=>[d[0].id,d[1].id]));noSA(BR,bd.flatMap(d=>[d[0].id,d[1].id]));
  /* 並べ方：前右・前左・後ろ左・後ろ右 */const gap=8;FL.ox=-(c.fH+gap/2);BR.ox=c.bH*2+gap*1.5+6;
  const fr=mirrored(FL,'前パンツ（右）',{...o,ax:0,ox:FL.ox-c.fc*2-gap-4,slot:'front',leg:'R'}),bl=mirrored(BR,'後ろパンツ（左）',{...o,ax:0,ox:BR.ox-c.bc*2-gap,slot:'back',leg:'L'});
  {/* 重ならないように、実際の幅で左から並べ直す */let x=0;for(const P of [fr.Q,FL,bl.Q,BR]){const b=G.bbox(G.flat(P.pts));P.ox=r3(x-b.x0);x+=b.w+gap}}
  const FR=fr.Q,BL=bl.Q;
  /* ---- ベルト：左から 前中心・左脇・後ろ中心・右脇・前中心・持ち出し ---- */
  const q=c.q,bw=v.belt,ext=v.ext,top=[0,1,2,3,4].map(k=>N(q*k,0)),bot=[4,3,2,1,0].map(k=>N(q*k,bw)),ex=ext>0?[N(q*4+ext,0),N(q*4+ext,bw)]:[];
  const BT=piece('ベルト',[...top,...ex,...bot],{...o,color:'#56657a',slot:'around',aroundBack:true,ax:r3(q*2),yref:0,top:r3(1.045+bw/100),oy:-bw-22,ox:0});BT.ox=r3((FR.ox+BR.ox)/2-q*2);
  for(const p of [top[1],top[2],top[3],top[4],bot[0],bot[1],bot[2],bot[3]])notch(BT,p);
  ['前中心','左脇','後ろ中心','右脇','前中心'].forEach((t,k)=>label(BT,t,q*k+(k<4?.4:-.4),bw/2+.4,out,k<4?'start':'end'));if(ext>0)label(BT,'持ち出し',q*4+ext/2,-.6,out);
  for(let k=1;k<4;k++)vLine(BT,['左脇','後ろ中心','右脇'][k-1],q*k,0,bw,out);
  /* ---- 縫い目 ---- */
  const segs=(P,a,ds,b)=>{const L=[];let p=a;for(const d of ds){L.push(side(P,p,d[0]));p=d[2]}L.push(side(P,p,b));return L},seams=[];
  const fW=segs(FL,CF,fd,SW),bW=segs(BR,CB,bd,bSW),mir=(S,L)=>L.map(S).reverse();
  const dj=(P,d)=>seam(side(P,d[0],d[1]),side(P,d[1],d[2]),'dart');
  for(const d of fd){const s=dj(FL,d);seams.push(s,seam(fr.S(s.b),fr.S(s.a),'dart'))}for(const d of bd){const s=dj(BR,d);seams.push(s,seam(bl.S(s.b),bl.S(s.a),'dart'))}
  const fs=side(FL,SW,HS),bs=side(BR,bSW,bHS),fi=side(FL,HI,C),bi=side(BR,bHI,bC),fg=side(FL,C,CF),bg=side(BR,bC,CB);
  seams.push(seam(fs,bl.S(bs)),seam(fr.S(fs),bs),seam(fi,bl.S(bi)),seam(fr.S(fi),bi),seam(fg,fr.S(fg)),seam(bl.S(bg),bg));
  const bb=k=>side(BT,bot[k],bot[k+1]);/* bot は 前中心(右)→…→前中心(左) の順 */
  seams.push(seam(pack(mir(fr.S,fW)),bb(0)),seam(pack(bW),bb(1)),seam(pack(mir(bl.S,bW)),bb(2)),seam(pack(fW),bb(3)));
  /* ベルトの前：左端を右の前中心の線にとめる（持ち出しは重なって下に入る） */
  if(ext>0){const L={id:G.uid('l'),a:V(r3(q*4),0),b:V(r3(q*4),bw)};BT.lines.push(L);seams.push(seam(side(BT,bot[4],top[0]),{p:BT.id,line:L.id}))}else seams.push(seam(side(BT,bot[4],top[0]),side(BT,top[4],bot[0])));
  BT.stopE={};for(let k=0;k<4;k++)BT.stopE[top[k].id]=1;
  for(const P of [FR,FL,BL,BR]){const f=P===FL||P===FR,sg=P.mir?-1:1;hLine(P,'HL',19,out);hLine(P,'股上線',R,out);hLine(P,'KL',c.ky,out);const x=sg*(f?cr:bcr),y=cuts(P,'x',x);vLine(P,'折り山線',x,y[y.length-2],y[y.length-1],out)}
  return{pieces:[FR,FL,BL,BR,BT,...out.lines],seams,texts:out.texts,calc:c}}
/* 脇線：腰は少しふくらませ、膝へは自然に入るカーブ（股上線でなめらかにつなぐ） */
function legSide(w,s,k){const a=sub(s,w),b=sub(k,s),t=unit(add(unit(a),unit(b))),l1=len(a),l2=len(b);handle(s,'hi',V(-t.x,-t.y),l1*.36);handle(w,'ho',add(unit(a),V(.035,0)),l1*.33);handle(s,'ho',t,l2*.33);handle(k,'hi',V(0,-1),l2*.33);smooth(s)}

/* ==================== 身頃原型 ==================== */
const VER={
  w24:{name:'女子（2024年度改訂）',bw:B=>(B+10)/4,fw:B=>(B+10)/4,back:B=>B/8+7.5,slope:3.5,nd:0,chestY:6.5,chest:B=>B/8+6.5,fl:B=>B/5+8.5,bp:B=>B/12,dh:B=>B/12-3.2},
  std:{name:'基本（袖ぐりダーツ・基本袖）'},
  w22:{name:'女子（2022年10月改訂）',bw:B=>(B+12)/4+.75,fw:B=>(B+12)/4-.75,back:B=>B/8+8,slope:4,nd:-.5,chestY:6,chest:B=>B/8+7,fl:B=>B/5+7.4,bp:B=>B/12+1,dh:B=>B/10-4.3}};
/* 3D で置く高さ：丈が短いので、脇の縫い目が腕の下に来る高さから着せる（1.6 だと腕の上で縫われてしまう） */
const TOP=1.49;
const BODICE_DEF={ver:'w24',sd:'1',B:88,back:38.5,sh:38,C:92,neck:38,mback:44,total:0,sleeve:'1',sl:58,ease:'0',nk:36,BW:35,CW:33,loose:8,BPw:16,form:'full'};
/* 基本：教科書「原型」「基本袖」の引き方（block.js） */
const bodiceS=v=>{const {pieces,seams,info}=PS.block.make({neck:v.nk,SH:v.sh,BW:v.BW,CW:v.CW,B:v.B,ease:v.loose,BL:v.back,BPw:v.BPw,SL:v.sl},{half:v.form==='half',sleeve:v.sleeve!=='0',noEase:v.ease!=='1'});for(const P of pieces){delete P.flat3;delete P.fresh3}return{pieces,seams,texts:[],calc:info}};
/* 袖ぐり：肩先 S → 背幅（胸幅）W → 案内線から直角に入った点 M → 脇 U。ut＝脇での向き */
function armhole(S,W,M,U,ut,neckDir){const l0=len(sub(W,S)),l1=len(sub(M,W)),l2=len(sub(U,M)),mt=unit(add(unit(sub(M,W)),unit(sub(U,M))));
  handle(S,'ho',neckDir,l0*.3);handle(W,'hi',V(0,-1),l0*.36);handle(W,'ho',V(0,1),l1*.4);handle(M,'hi',V(-mt.x,-mt.y),l1*.36);handle(M,'ho',mt,l2*.36);handle(U,'hi',V(-ut.x,-ut.y),l2*.45);smooth(W);smooth(M)}
/* 案内線 W→U の、U から割合 t の点から直角に d だけ身頃側へ入った点 */
const inPt=(W,U,t,d)=>{const p=mix(U,W,t),e=unit(sub(U,W));return N(p.x-e.y*d,p.y+e.x*d)};
/* 肩の線に直角で、袖ぐりの始まりの向き（身頃の内側ぎみ・下） */
const perp=(a,b)=>{const u=unit(sub(b,a));return V(-u.y,u.x)};
/* 前衿ぐり：中心の角 (0,0) から対角線の上 d cm の点を通るカーブ */
function frontNeck(SNP,FNP,d){const w=SNP.x,h=FNP.y,L=Math.hypot(w,h),at=k=>{const c=[V(w,0),V(w,h*k),V(w*k,h),V(0,h)];let lo=0,hi=1;for(let i=0;i<40;i++){const t=(lo+hi)/2,p=G.bez(c,t);if(p.x/w>p.y/h)lo=t;else hi=t}return len(G.bez(c,lo))};
  const k=d<L?bisect(k=>at(k)-d,.05,.98):.55;handle(FNP,'ho',V(1,0),w*k);handle(SNP,'hi',V(0,1),h*k)}
/* 後ろ衿ぐり：中心は直角に出て、肩へ */
function backNeck(BNP,SNP,SP){const p=perp(SNP,SP);handle(BNP,'ho',V(1,0),SNP.x*.5);handle(SNP,'hi',p,BNP.y*.45)}
function bodiceF(v){const ver=VER[v.ver]||VER.w24,B=v.B,T=B/30+4.8,bnp=T/3,bl=B/10+12.7,low=v.back-bl,out={lines:[],texts:[]},c={T,bl,low,ver};
  /* ---- 後ろ身頃 ---- */
  const wB=ver.bw(B),bk=ver.back(B),BLy=bnp+bl,WLy=bnp+v.back,BWy=bnp+bl/2,BNP=N(0,bnp),SNP=N(T,0);let SP,sdart=null;
  if(v.sd!=='0'){const x=bk+2;SP=N(x,(x-T)*ver.slope/10);const m=mix(SNP,SP,.5),dn=perp(SNP,SP),tip=add(m,dn,7),a=add(m,dn,-.7);
    /* a から 2cm 左、先端から 7.7cm の点 */const D=7.7,f=Math.acos(1-4/(2*D*D)),d=sub(a,tip),b=V(tip.x+d.x*Math.cos(-f)-d.y*Math.sin(-f),tip.y+d.x*Math.sin(-f)+d.y*Math.cos(-f));sdart=[N(b.x,b.y),N(tip.x,tip.y),N(a.x,a.y)]}
  else{const h=v.sh/2;SP=N(Math.sqrt(Math.max(1,h*h-(2.5-bnp)**2)),2.5)}
  const shoulder=sdart?len(sub(sdart[0],SNP))+len(sub(SP,sdart[2])):len(sub(SP,SNP)),W=N(bk,BWy),U=N(wB,BLy-1),M=inPt(W,U,1/3,2.2),WS=N(wB,WLy);
  backNeck(BNP,SNP,sdart?sdart[0]:SP);armhole(SP,W,M,U,V(1,0),perp(sdart?sdart[2]:SNP,SP));
  const hb=[BNP,SNP,...(sdart||[]),SP,W,M,U,WS],ub=unfold(hb);
  /* ---- 前身頃 ---- */
  const wF=ver.fw(B),n=T-.5,fd=T+ver.nd,fbl=ver.fl(B),cy=fd+ver.chestY,ch=ver.chest(B),fSNP=N(n,0),FNP=N(0,fd),s0=unit(V(10,4.5)),fSP=N(n+s0.x*shoulder,s0.y*shoulder),fW=N(ch,cy);
  const bp=ver.bp(B),tip=N(bp+1.5,fbl),SB=N(wF,fbl),dl=wF-tip.x,dh=ver.dh(B),E=N(tip.x+Math.sqrt(Math.max(1,dl*dl-dh*dh)),fbl-dh),du=unit(sub(E,tip)),fU=N(E.x+du.y,E.y-du.x),fM=inPt(fW,fU,1/3,2),fWS=N(wF,fbl+low);
  frontNeck(fSNP,FNP,T-.5);armhole(fSP,fW,fM,fU,du,perp(fSNP,fSP));
  const hf=[FNP,fSNP,fSP,fW,fM,fU,E,tip,SB,fWS],uf=unfold(hf);
  const F=piece('前身頃（原型）',uf.pts,{slot:'front',top:TOP,color:'#8a7f6a',ox:-wF-6}),K=piece('後ろ身頃（原型）',ub.pts,{slot:'back',top:TOP,color:'#8a7f6a',ox:wB+6});
  const seams=[],two=(fa,ba,kind)=>{const f1=fa.map(s=>side(F,...s)),b1=ba.map(s=>side(K,...s));seams.push(seam(pack(f1),pack(b1.map(s=>ub.S(K,s)).reverse()),kind),seam(pack(f1.map(s=>uf.S(F,s)).reverse()),pack(b1),kind))};
  two([[fSNP,fSP]],sdart?[[SNP,sdart[0]],[sdart[2],SP]]:[[SNP,SP]]);two([[fU,E],[SB,fWS]],[[U,WS]]);
  const dj=(P,un,d)=>{const a=side(P,d[0],d[1]),b=side(P,d[1],d[2]);for(const e of [a,b,un.S(P,a),un.S(P,b)])noSA(P,[e.from]);seams.push(seam(a,b,'dart'),seam(un.S(P,b),un.S(P,a),'dart'))};
  dj(F,uf,[E,tip,SB]);if(sdart)dj(K,ub,sdart);
  /* ---- 参考線 ---- */
  hLine(F,'胸幅線',cy,out);{refLine(F,'BL',[V(-wF,fbl),V(wF,fbl)],out);label(F,'BL',-wF*.8,fbl+1.3,out)}hLine(K,'背幅線',BWy,out);hLine(K,'BL',BLy,out);
  vLine(F,'前中心（CF）',0,fd,fbl+low,out);vLine(K,'後ろ中心（CB）',0,bnp,WLy,out);label(F,'CF',.4,fbl+low*.6,out,'start');label(K,'CB',.4,BLy+low*.6,out,'start');
  for(const s of [-1,1]){vLine(F,'BP',s*bp,fbl-1,fbl+1,out);label(F,'BP',s*bp,fbl-1.4,out);vLine(K,'背幅の縦線',s*bk,BWy,WLy,out);vLine(F,'胸幅の縦線',s*ch,cy,fbl+low,out)}
  label(F,'WL',-wF*.8,fbl+low-.5,out);label(K,'WL',-wB*.8,WLy-.5,out);
  Object.assign(c,{wB,wF,bk,ch,shoulder,dh,bnp,BAH:curveLen(SP,W,M,U),FAH:curveLen(fSP,fW,fM,fU),fd,n,fbl,bp,sdart:!!sdart});
  return{pieces:[F,K,...out.lines],seams,texts:out.texts,calc:c}}
function bodiceM(v){const C=v.C,T=v.neck/5+.7,bl=C/6+8,out={lines:[],texts:[]},low=v.mback-bl,bnp=T/3;
  /* ---- 後ろ身頃 ---- */
  const wB=(C+16)/4+1.5,bk=C/6+5.5,BLy=bnp+bl,WLy=bnp+v.mback,BWy=bnp+bl/2,BNP=N(0,bnp),SNP=N(T,0),SP=N(bk+1.5,(bk+1.5-T)*.43),W=N(bk,BWy),U=N(wB,BLy),M=inPt(W,U,.5,3),WS=N(wB,WLy),sh=len(sub(SP,SNP));
  backNeck(BNP,SNP,SP);armhole(SP,W,M,U,V(1,0),perp(SNP,SP));const ub=unfold([BNP,SNP,SP,W,M,U,WS]);
  /* ---- 前身頃 ---- */
  const wF=(C+16)/4-1.5,n=T-1.5,fd=T-.5,s0=unit(V(10,3.4)),fsh=sh-(v.ease==='1'?.8:0),fSNP=N(n,0),FNP=N(0,fd),fSP=N(n+s0.x*fsh,s0.y*fsh),ch=C/6+3,cy=fd+(bl-fd)*2/3-1,fW=N(ch,cy),fU=N(wF,bl),fM=inPt(fW,fU,.5,2.3),fWS=N(wF,bl+low);
  /* 前衿ぐり：前中心からは、首の縦線の下から 1/4 の点へ向かう線に沿わせる */
  handle(FNP,'ho',V(n,-fd/4),n*.6);handle(fSNP,'hi',V(0,1),fd*.52);armhole(fSP,fW,fM,fU,V(1,0),perp(fSNP,fSP));
  const uf=unfold([FNP,fSNP,fSP,fW,fM,fU,fWS]);delete FNP.smooth;
  const F=piece('前身頃（男子原型）',uf.pts,{slot:'front',top:TOP,color:'#5f6f7f',ox:-wF-6}),K=piece('後ろ身頃（男子原型）',ub.pts,{slot:'back',top:TOP,color:'#5f6f7f',ox:wB+6}),seams=[];
  const two=(f,b)=>{const f1=side(F,...f),b1=side(K,...b);seams.push(seam(f1,ub.S(K,b1)),seam(uf.S(F,f1),b1))};two([fSNP,fSP],[SNP,SP]);two([fU,fWS],[U,WS]);
  const FAH=curveLen(fSP,fW,fM,fU),BAH=curveLen(SP,W,M,U),c={T,bl,low,wB,wF,bk,ch,shoulder:sh,fsh,FAH,BAH,bnp,n,fd},P=[F,K];
  hLine(F,'胸幅線',cy,out);hLine(K,'背幅線',BWy,out);
  for(const [Q,w,y,b0,t] of [[F,wF,bl,fd,'CF'],[K,wB,BLy,bnp,'CB']]){refLine(Q,'BL',[V(-w,y),V(w,y)],out);label(Q,'BL',-w*.8,y-.4,out);vLine(Q,t==='CF'?'前中心（CF）':'後ろ中心（CB）',0,b0,y+low,out);label(Q,t,.4,y+low*.4,out,'start');label(Q,'WL',-w*.8,y+low-.5,out);
    /* 意匠背丈（総丈/4＋7）の線：総丈を入れたときだけ */if(v.total>0){const yy=y-bl+v.total/4+7;if(yy>y&&yy<y+low){refLine(Q,'意匠背丈',[V(-w,yy),V(w,yy)],out);label(Q,'意匠背丈',-w*.7,yy-.4,out)}}}
  /* ---- 袖：山の高さ C/6、前は FAH、後ろは BAH＋0.9 の斜線 ---- */
  if(v.sleeve!=='0'){const h=C/6,cap=(cf,cb)=>{const wf=Math.sqrt(Math.max(1,cf*cf-h*h)),wb=Math.sqrt(Math.max(1,cb*cb-h*h)),tot=wf+wb,k=tot/10+1;
    /* 右袖（外側から見て前が +x）。左袖は反転で作る。案内線（上は▲、下は前▲・後ろは 7 割）の真ん中を通るカーブ */const top=N(0,0),UF=N(wf,h),UB=N(-wb,h),kb=k*.7,MF=N(wf/2,h/2),MB=N(-(k+wb-kb)/2,h/2),gf=unit(V(wf-2*k,h)),gb=unit(V(wb-kb-k,h)),lf=len(V(wf-2*k,h)),lb=len(V(wb-kb-k,h));
    handle(top,'ho',V(1,0),k*.95);handle(top,'hi',V(-1,0),k*.95);smooth(top);handle(MF,'hi',V(-gf.x,-gf.y),lf*.27);handle(MF,'ho',gf,lf*.3);smooth(MF);handle(UF,'hi',V(-1,0),k*.8);handle(MB,'ho',V(gb.x,-gb.y),lb*.27);handle(MB,'hi',V(-gb.x,gb.y),lb*.3);smooth(MB);handle(UB,'ho',V(1,0),kb*.8);
    return{wf,wb,tot,top,UF,UB,MF,MB,LF:curveLen(top,MF,UF),LB:curveLen(UB,MB,top)}};
    /* 「資料どおり」は斜線が FAH・BAH＋0.9（袖山にいせが入る）。入れないときは、山の高さはそのままで、袖山のカーブが袖ぐりと同じ長さになる袖幅にする */
    let cf=FAH,cb=BAH+.9,K0=cap(cf,cb);if(v.ease!=='1')for(let i=0;i<60;i++){cf+=(FAH-K0.LF)*.8;cb+=(BAH-K0.LB)*.8;K0=cap(cf,cb)}
    const {wf,wb,tot,top,UF,UB,MF,MB}=K0;Object.assign(c,{capH:h,wf,wb,tot});
    const HF=N(wf,v.sl),HB=N(-wb,v.sl),so={color:'#5f6f7f',top:1.6,oy:r3(bnp+v.mback+12),shift:r3((wf-wb)/2)},SR=piece('右袖（男子原型）',[UB,MB,top,MF,UF,HF,HB],{...so,slot:'armR',ox:-tot/2-8}),m=mirrored(SR,'左袖（男子原型）',{...so,shift:-so.shift,slot:'armL',mirArm:true,ox:tot/2+8}),SL=m.Q;notch(SR,top);notch(SL,SL.pts.find(p=>p.id===SL.lmap[top.id]));
    const f=side(F,fSP,fU),b=side(K,SP,U),sf=side(SR,top,UF),sb=side(SR,UB,top);seams.push(seam(uf.S(F,f),sf),seam(b,sb),seam(f,m.S(sf)),seam(ub.S(K,b),m.S(sb)));
    const us=[side(SR,UF,HF),side(SR,HB,UB)];seams.push(seam(us[0],us[1]),seam(m.S(us[0]),m.S(us[1])));P.push(SR,SL);c.cap=curveLen(UB,MB,top,MF,UF);
    for(const S of [SL,SR]){const g=S.mir?-1:1;hLine(S,'袖幅線',h+.001,out);const el=v.sl/2+3;hLine(S,'EL',el,out);vLine(S,'袖中心線',0,0,v.sl,out);label(S,'前',g*wf*.7,h+3,out);label(S,'後ろ',-g*wb*.7,h+3,out)}}
  return{pieces:[...P,...out.lines],seams,texts:out.texts,calc:c}}
const bodice=v=>{v={...BODICE_DEF,...v};return v.ver==='m'?bodiceM(v):v.ver==='std'?bodiceS(v):bodiceF(v)};

/* ==================== サイズ入力の画面 ==================== */
/* [キー, 名前, 最小, 最大, 補足] */
const f1=v=>(Math.round(v*10)/10).toFixed(1).replace(/\.0$/,'');
const KINDS={
  pants:{title:'パンツ原型を作図',def:PANTS_DEF,make:pants,av:b=>({W:b.W,H:b.H,inseam:b.inseam}),
    fields:()=>[['W','ウエスト',40,150],['H','ヒップ',60,180],['rise','股上',18,45],['inseam','股下',45,110,'床まで（裾は 6cm 上）'],['thick','厚み',12,50,'ヒップの厚み'],['belt','ベルト幅',1,12],['ext','持ち出し',0,12],EASE],
    info:(c,v)=>[['仕上がりウエスト',f1(c.fin)],['前／後ろの幅（股上線）',`${f1(c.fH)}／${f1(c.bH)}`],['前／後ろのまた幅',`${f1(c.fc)}／${f1(c.bc)}`],['裾幅 前／後ろ',`${f1(c.knee*2)}／${f1(c.knee*2+4)}`],['ダーツ（前・後ろ）',c.nd?`${c.nd}本ずつ・1本 ${f1(c.dw)}`:'なし'],['ベルトの長さ',f1(c.beltLen)]],
    warn:c=>c.nd===2&&c.dw>4?'ウエストとヒップの差が大きいので、ダーツが 1本 4cm を超えます。':c.nd<2?`ウエストとヒップの差が小さいので、ダーツは${c.nd?'1本ずつ':'なし'}にします。`:''},
  bodice:{title:'身頃原型を作図',def:BODICE_DEF,make:bodice,av:(b,v)=>v.ver==='m'?{C:b.B,neck:b.neck,sl:b.arm}:v.ver==='std'?{B:b.B,nk:b.neck,sh:b.shoulder,BW:b.shoulder-3,CW:b.shoulder-5,BPw:b.B*16/84,sl:b.arm}:{B:b.B,sh:b.shoulder},
    fields:v=>[['ver','種類',[['w24',VER.w24.name],['w22',VER.w22.name],['std',VER.std.name],['m','男子（ベーシックスローパー）']]],...(v.ver==='m'?[['C','チェスト',70,140],['neck','カラー寸法',30,52,'首回り'],['mback','背丈',34,56],['total','総丈',0,175,'意匠背丈の線を引くとき。なければ 0'],['sleeve','袖',[['1','作図する'],['0','作図しない']]],...(v.sleeve!=='0'?[['sl','袖丈',25,75]]:[]),EASE]
      :v.ver==='std'?[['form','形',[['full','全身（3Dで着せる）'],['half','半身（中心はわ）']]],['nk','首回り',28,50],['sh','背肩幅',30,56],['BW','背幅',26,50],['CW','胸幅',24,48],['B','胸回り',70,130],['loose','ゆるみ',0,30],['back','背丈',32,50],['BPw','乳頭間',12,26],['sleeve','袖',[['1','作図する'],['0','作図しない']]],...(v.sleeve!=='0'?[['sl','袖丈',25,75],EASE]:[])]
      :[['sd','後ろの肩ダーツ',[['1','あり'],['0','なし']]],['B','バスト',70,130],['back','背丈',32,50],...(v.sd==='0'?[['sh','肩幅',32,56]]:[])])],
    info:(c,v)=>[['前／後ろの身幅',`${f1(c.wF)}／${f1(c.wB)}`],['胸幅／背幅',`${f1(c.ch)}／${f1(c.bk)}`],['後ろの天幅',f1(c.T)],['肩の長さ 前／後ろ',`${f1(c.fsh||c.shoulder)}／${f1(c.shoulder)}`],['袖ぐり 前／後ろ',`${f1(c.FAH)}／${f1(c.BAH)}`],c.dh?['胸ダーツ',f1(c.dh)]:null,c.tot?['袖幅',f1(c.tot)]:null].filter(Boolean),
    warn:(c,v)=>v.ver!=='m'&&v.ver!=='std'&&v.sd==='0'&&v.sh/2<c.bk?'肩幅の半分が背幅より小さいので、肩先が背幅線より内側に入ります。':''}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function preview(o){const ps=o.pieces.filter(P=>P.kind!=='line');let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const P of ps){const b=G.bbox(G.flat(P.pts));x0=Math.min(x0,b.x0+P.ox);y0=Math.min(y0,b.y0+P.oy);x1=Math.max(x1,b.x1+P.ox);y1=Math.max(y1,b.y1+P.oy)}
  const d=(P,z)=>'M'+G.flat(P.pts,P.open).map(p=>`${(p.x+P.ox).toFixed(2)} ${(p.y+P.oy).toFixed(2)}`).join('L')+z,m=3;
  return `<svg viewBox="${x0-m} ${y0-m} ${x1-x0+2*m} ${y1-y0+2*m}" role="img" aria-label="作図の見本">${ps.map(P=>`<path d="${d(P,'Z')}" fill="var(--sel,#4a90e2)" fill-opacity=".16" stroke="currentColor" stroke-width="1.4" vector-effect="non-scaling-stroke"/>`).join('')}${o.pieces.filter(P=>P.kind==='line').map(P=>`<path d="${d(P,'')}" fill="none" stroke="currentColor" stroke-opacity=".45" stroke-width=".8" stroke-dasharray="4 3" vector-effect="non-scaling-stroke"/>`).join('')}</svg>`}
function ask(kind,done){const K=KINDS[kind],store=window.__ps.store,old=store.get('blk.'+kind,{});const v={...K.def};for(const k in v)if(typeof old[k]===typeof v[k])v[k]=old[k];
  const d=document.createElement('div');d.className='dlg blk';document.body.appendChild(d);
  d.innerHTML=`<form novalidate><h3>${K.title}</h3><div class="blkb"><div class="blkf"></div><div class="blkp"><div class="blks"></div><dl></dl></div></div><p class="note blkw" role="status"></p><div class="btns"><button type="button" class="btn" data-av>アバターの寸法を入れる</button><span style="flex:1"></span><button type="button" class="btn" data-x>キャンセル</button><button class="btn primary">作図する</button></div></form>`;
  const f=d.querySelector('form'),box=f.querySelector('.blkf'),go=f.querySelector('.primary');
  const draw=()=>{box.innerHTML=K.fields(v).map(F=>typeof F[2]==='object'?`<div class="row"><label for="bk-${F[0]}">${F[1]}</label><select id="bk-${F[0]}" name="${F[0]}">${F[2].map(([k,l])=>`<option value="${k}"${v[F[0]]===k?' selected':''}>${esc(l)}</option>`).join('')}</select></div>`
    :`<div class="row"><label for="bk-${F[0]}">${F[1]} (cm)${F[4]?`<small>${F[4]}</small>`:''}</label><input type="number" inputmode="decimal" step="0.1" id="bk-${F[0]}" name="${F[0]}" value="${v[F[0]]}"></div>`).join('')};
  /* 入力の範囲を確かめて、見本と寸法を描き直す。作図できるときだけ true */
  const upd=()=>{let bad='';for(const F of K.fields(v)){if(typeof F[2]==='object')continue;const el=f.elements[F[0]],n=el.value.trim()===''?NaN:+el.value,ok=n>=F[2]&&n<=F[3];el.setAttribute('aria-invalid',ok?'false':'true');if(ok)v[F[0]]=n;else bad=bad||`${F[1]}は ${F[2]}〜${F[3]}cm で入れてください。`}
    let o=null;if(!bad)try{o=K.make(v)}catch(e){console.error(e);bad='この寸法では作図できませんでした。'}
    if(o&&kind==='bodice'&&o.calc.low<4){bad='背丈が短すぎます（バストラインより下が 4cm 以上必要です）。';o=null}
    if(o){d.querySelector('.blks').innerHTML=preview(o);d.querySelector('dl').innerHTML=K.info(o.calc,v).map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('')}
    const w=d.querySelector('.blkw');w.textContent=bad||K.warn(o.calc,v);w.classList.toggle('bad',!!bad);go.disabled=!!bad;d.querySelector('.blkp').style.opacity=bad?.35:1;return !bad};
  draw();upd();{const i=f.querySelector('input');i.focus();i.select()}
  f.addEventListener('input',e=>{if(e.target.tagName==='INPUT')upd()});
  f.addEventListener('change',e=>{if(e.target.tagName!=='SELECT')return;v[e.target.name]=e.target.value;draw();upd();const s=f.elements[e.target.name];s&&s.focus()});
  d.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')d.remove()});
  d.querySelector('[data-x]').onclick=()=>d.remove();
  d.querySelector('[data-av]').onclick=()=>{const b=K.av((A()||{}).body||{},v);for(const k in b)if(+b[k]>0){v[k]=+(+b[k]).toFixed(1);const el=f.elements[k];if(el)el.value=v[k]}upd()};
  f.onsubmit=e=>{e.preventDefault();if(!upd())return;store.set('blk.'+kind,v);d.remove();done({...v})}}

/* ひな形の一覧の先頭に出す。ask があるひな形は、作る前にサイズ入力の画面を出す（tpl.js の newFrom） */
let last={};const preset=(kind,name)=>({name,tag:'サイズを入力して作図',ask:done=>ask(kind,v=>{last[kind]=v;try{done()}finally{delete last[kind]}}),make:()=>{const {calc,...o}=KINDS[kind].make(last[kind]||{});return o}});
PS.presets={pantsBlock:preset('pants','パンツ原型'),bodiceBlock:preset('bodice','身頃原型'),...PS.presets};
PS.blocks={pants,bodice,pantsCalc,ask};
})();
