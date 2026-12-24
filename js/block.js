/* 身頃の原型と基本袖（ダーツ入り）：背丈・背肩幅・背幅・胸幅・胸回りから、教科書の引き方どおりに引く。
   ・後ろ身頃（中心が x=0・SNP の高さが y=0）
       後ろ天幅＝首回り/6+1、深さ＝天幅/3、肩の傾き 12:3.8、肩先＝背肩幅/2
       胸回り線（BL）＝BNP から 背丈/2+2、背幅線＝BNP と BL の真ん中、ダーツ 1cm、カマ底＝BL の 1cm 上、幅＝(胸回り+ゆるみ)/4
   ・前身頃：前天幅＝後ろ天幅−0.5、深さ＝前天幅+0.5、肩の傾き 12:4.5（長さは後ろ肩線と同寸）
       胸幅線＝FNP と BL の真ん中、BP＝(乳頭間+2)/2、ダーツ 2.5cm
   ・基本袖：袖山の高さ＝ダーツをたたんだ前後の肩先の平均から 3cm 下がった所 〜 カマ底。後ろ・前の AH 寸法で斜めの線を引き、袖幅を決める */
(()=>{
const G=PS.G,hyp=Math.hypot,r3=v=>+v.toFixed(3);
const unit=v=>{const l=hyp(v.x,v.y)||1;return{x:v.x/l,y:v.y/l}},rot=(v,a)=>({x:v.x*Math.cos(a)-v.y*Math.sin(a),y:v.x*Math.sin(a)+v.y*Math.cos(a)}),mul=(v,k)=>({x:v.x*k,y:v.y*k});
const sub=(a,b)=>({x:a.x-b.x,y:a.y-b.y}),add=(a,b,k=1)=>({x:a.x+b.x*k,y:a.y+b.y*k});

/* アバターの寸法から、入力らんの最初の値 */
function defaults(b){b=b||{};const B=+(b.B||b.bust||84),h=+(b.height||160),SH=+(b.shoulder||38);const r=v=>+v.toFixed(1);
  return{neck:r(+b.neck||36),SH:r(SH),BW:r(SH-3),CW:r(SH-5),B:r(B),ease:+(b.ease??8),BL:r(h*38/160),BPw:r(B*16/84),SL:r(h*52/160)}}

/* 片側（x>0）の形。anchors：[中心の衿ぐり, SNP, SP, ダーツ上, ダーツ先, ダーツ下, カマ底, 裾の脇] */
function half(o,back){
  const bw=o.neck/6+1,nd=bw/3,sl=(o.SH/2-bw)/12*hyp(12,3.8),bl=nd+o.BL/2+2,wl=nd+o.BL,W=(o.B+o.ease)/4,ua={x:W,y:bl-1};
  let CN,SNP,SP,D1,AP,D2;
  if(back){CN={x:0,y:nd};SNP={x:bw,y:0};SP={x:o.SH/2,y:(o.SH/2-bw)*3.8/12};const y=nd+(o.BL/2+2)/2;D1={x:o.BW/2,y:y-1};AP={x:Math.min((o.BL/2+2)/2,o.BW/2-4),y};D2={x:o.BW/2,y}}
  else{const fw=bw-.5,fd=fw+.5,s=unit({x:12,y:4.5});CN={x:0,y:fd};SNP={x:fw,y:0};SP=add(SNP,s,sl);const y=(fd+bl)/2;D1={x:o.CW/2,y};AP={x:(o.BPw+2)/2,y:bl};const u=unit(sub(AP,D1));D2=add(D1,{x:-u.y,y:u.x},-2.5);if(D2.x<D1.x)D2=add(D1,{x:-u.y,y:u.x},2.5)}
  const sh=unit(sub(SP,SNP)),pr={x:-sh.y,y:sh.x};/* 肩線に直角（下向き） */
  const da=Math.atan2(D2.y-AP.y,D2.x-AP.x)-Math.atan2(D1.y-AP.y,D1.x-AP.x);/* ダーツの角度 */
  const t2=rot({x:0,y:1},da),h1=hyp(D1.x-SP.x,D1.y-SP.y)/3,h2=ua.y-D2.y;
  /* 衿ぐり：中心で直角、SNP で肩線に直角 */const nk=back?{c:bw*.5,s:nd*.45}:{c:CN.x+bw*.5,s:CN.y*.5};
  CN.ho={x:nk.c,y:0};CN.hi={x:-nk.c,y:0};SNP.hi=mul(pr,nk.s);
  SP.ho=mul(pr,h1);D1.hi={x:0,y:-h1};D2.ho=mul(t2,h2*.55);ua.hi={x:-(W-D2.x)*.6,y:0};
  /* ダーツをたたんだ時の肩先の高さ（袖山の高さを決める） */const spc=add(AP,rot(sub(SP,AP),da));
  return{pts:[CN,SNP,SP,D1,AP,D2,ua,{x:W,y:wl}],bl,wl,W,spY:spc.y,yW:back?D2.y:D1.y,kY:ua.y}}
const flipH=q=>({x:-q.x,y:q.y,hi:q.ho&&{x:-q.ho.x,y:q.ho.y},ho:q.hi&&{x:-q.hi.x,y:q.hi.y}});
const anchor=q=>{const p=G.P(r3(q.x),r3(q.y));for(const k of ['hi','ho'])if(q[k]&&hyp(q[k].x,q[k].y)>1e-6)p[k]={x:r3(q[k].x),y:r3(q[k].y)};return p};
const mk=(P,k,a,b,o)=>P.lines.push({id:G.uid('l'),kind:'mark',mk:k,a:{x:r3(a.x),y:r3(a.y)},b:{x:r3(b.x),y:r3(b.y)},...(k==='cf'||k==='cb'?{}:{no3d:true}),...o});

/* 全身：左の裾から時計回りに 15 点（Tシャツのひな形と同じ並び）／半身：後ろは右側・前は左側の 9 点 */
function body(name,H,o,back,full,ox){const R=H.pts,L=R.slice(1).reverse().map(flipH),P=PS.newPiece(name,[],{ox,oy:0,color:'#8a7f6a',slot:back?'back':'front',top:1.6});P.lines=[];
  const cn={...R[0]},ce={x:0,y:H.wl};
  if(full)P.pts=[...L,cn,...R.slice(1)].map(anchor);else if(back){delete cn.hi;P.pts=[cn,...R.slice(1),ce].map(anchor)}else{delete cn.ho;P.pts=[...L,cn,ce].map(anchor)}
  const x0=full||!back?-H.W:0,x1=full||back?H.W:0;
  mk(P,back?'cb':'cf',R[0],ce);mk(P,'BL',{x:x0,y:H.bl},{x:x1,y:H.bl});mk(P,'guide',{x:full||!back?-(back?R[5].x:R[3].x):0,y:H.yW},{x:full||back?(back?R[5].x:R[3].x):0,y:H.yW});
  if(!back)for(const s of full?[1,-1]:[-1]){const b=R[4];mk(P,'BP',{x:s*b.x-.5,y:b.y},{x:s*b.x+.5,y:b.y})}
  if(!full){const id=back?P.pts[P.pts.length-1].id:P.pts[P.pts.length-2].id;P.foldE={[id]:true};P.saE={[id]:0}}
  return P}
const side=(P,i,j)=>({p:P.id,from:P.pts[i].id,to:P.pts[j].id}),seam=(a,b)=>({id:G.uid('s'),a,b,rev:null});
const dart=(P,i)=>({id:G.uid('s'),a:side(P,i,i+1),b:side(P,i+1,i+2),rev:null,kind:'dart'});
const lenOf=(P,i,j)=>G.polyLen(G.sidePts(P,side(P,i,j)));
/* i〜j の辺を続けてたどり、始まりから d cm の所に合印（n2：2本） */
function notch(P,edges,d,n2){let i=0;while(i<edges.length-1&&d>G.segLen(P,edges[i])){d-=G.segLen(P,edges[i]);i++}(P.notches||(P.notches=[])).push({id:G.uid('n'),a:P.pts[edges[i]].id,d:r3(d)});if(n2)P.notches.push({id:G.uid('n'),a:P.pts[edges[i]].id,d:r3(d+.5)})}

function sleeve(o,cap,AB,AF,elb,slot,ox,oy,name){
  const xb=-Math.sqrt(Math.max(AB*AB-cap*cap,16)),xf=Math.sqrt(Math.max(AF*AF-cap*cap,16)),T={x:0,y:0},B={x:xb,y:cap},F={x:xf,y:cap},H=o.SL+3;
  const ub=unit(sub(T,B)),uf=unit(sub(F,T)),nb={x:ub.y,y:-ub.x},nf={x:uf.y,y:-uf.x},mid=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
  /* 後ろ：線の真ん中から 3cm カマ底側で交わり、上半分の真ん中で 2cm ふくらむ。前：真ん中で交わり、1.5cm ふくらむ */
  const BX=mid(B,T,Math.max(.2,.5-3/AB)),BQ=add(mid(B,T,.75),nb,2),FQ=add(mid(T,F,.25),nf,1.5),FX=mid(T,F,.5),d=(a,b)=>hyp(a.x-b.x,a.y-b.y);
  const set=(q,t,i,j)=>{q.hi=mul(t,-i);q.ho=mul(t,j)},tb=unit(rot(ub,-.36)),tf=unit(rot(uf,.45));
  B.ho={x:d(B,BX)*.45,y:0};set(BX,tb,d(B,BX)*.33,d(BX,BQ)*.33);set(BQ,ub,d(BX,BQ)*.33,d(BQ,T)*.33);T.hi={x:-d(BQ,T)*.42,y:0};T.ho={x:d(T,FQ)*.42,y:0};
  set(FQ,uf,d(T,FQ)*.33,d(FQ,FX)*.33);set(FX,tf,d(FQ,FX)*.33,d(FX,F)*.33);F.hi={x:-d(FX,F)*.5,y:0};
  /* 脇線は、カマ底線の直角から肘線で 1cm 後ろへ */const k=-1/elb,at=(q,y)=>({x:q.x+(y-cap)*k,y});
  let A=[at(B,H),B,BX,BQ,T,FQ,FX,F,at(F,H)],c={a:{x:-cap*k*0,y:0},b:{x:(H-cap)*k,y:H}},e=[at(B,cap+elb),at(F,cap+elb)],base=[B,F];
  /* 引いた形（左が後ろ・右が前）は右袖。左袖は反転 */const mir=slot==='armL';if(mir){A=A.slice().reverse().map(flipH);const f=q=>({x:-q.x,y:q.y});c={a:f(c.a),b:f(c.b)};e=e.map(f);base=base.map(f)}
  const P=PS.newPiece(name,[],{ox,oy,color:'#8a7f6a',slot,top:1.6});P.pts=A.map(anchor);P.lines=[];if(mir)P.armF=-1;
  mk(P,'guide',base[0],base[1]);mk(P,'EL',e[0].x<e[1].x?e[0]:e[1],e[0].x<e[1].x?e[1]:e[0]);mk(P,'guide',c.a,c.b);return P}

function make(o0,opt){const o={...defaults(),...o0},full=!(opt&&opt.half),hb=half(o,true),hf=half(o,false),gap=6;
  const F=body('前身頃（原型）',hf,o,false,full,-(full?hf.W+gap:gap)),B=body('後ろ身頃（原型）',hb,o,true,full,full?hb.W+gap:gap);
  /* 点の番号：[カマ底, ダーツ, 肩先, SNP]（右側＝x>0・左側＝x<0） */
  const Rt=full?{hs:14,ua:13,d2:12,d1:10,sp:9,sn:8}:{hs:7,ua:6,d2:5,d1:3,sp:2,sn:1},Lt={hs:0,ua:1,d2:2,d1:4,sp:5,sn:6};
  const seams=[],join=(l,r,fl)=>{/* fl：前が左側（x<0）を使う */const f=fl?l:r,b=fl?r:l;seams.push(fl?seam(side(F,f.hs,f.ua),side(B,b.ua,b.hs)):seam(side(F,f.ua,f.hs),side(B,b.hs,b.ua)),fl?seam(side(F,f.sp,f.sn),side(B,b.sn,b.sp)):seam(side(F,f.sn,f.sp),side(B,b.sp,b.sn)))};
  join(Lt,Rt,true);if(full)join(Lt,Rt,false);
  if(full)for(const P of [F,B])seams.push(dart(P,2),dart(P,10));else seams.push(dart(F,2),dart(B,3));
  const pieces=[F,B],info={};
  /* 袖：AH はダーツを除いた長さ */
  const fi=full?Rt:Lt,ah=(P,n)=>n===Lt?[lenOf(P,1,2),lenOf(P,4,5)]:[lenOf(P,n.d2,n.ua),lenOf(P,n.sp,n.d1)],bA=ah(B,Rt),fA=ah(F,fi),AB=bA[0]+bA[1],AF=fA[0]+fA[1],cap=hb.kY-((hb.spY+hf.spY)/2+3),elb=hb.wl-hb.kY;
  Object.assign(info,{AB,AF,cap});
  if(!opt||opt.sleeve!==false){const y=hb.wl+10,SA=sleeve(o,cap,AB,AF,elb,'armR',full?-20:0,y,full?'右袖（基本袖）':'基本袖'),all=[SA];if(full)all.push(sleeve(o,cap,AB,AF,elb,'armL',20,y,'左袖（基本袖）'));pieces.push(...all);
    const cB=lenOf(SA,1,4),cF=lenOf(SA,4,7);info.easeB=cB-AB;info.easeF=cF-AF;
    const ls=(P,n)=>n===Lt?{list:[side(P,1,2),side(P,4,5)]}:{list:[side(P,n.sp,n.d1),side(P,n.d2,n.ua)]};
    for(const S of all)seams.push(seam(side(S,0,1),side(S,7,8)));
    if(full){const SB=all[1];/* 着る人の右袖（SA）＝前の左側と後ろの右側 */seams.push(seam(ls(F,Lt),side(SA,4,7)),seam(ls(B,Rt),side(SA,1,4)),seam(ls(F,Rt),side(SB,1,4)),seam(ls(B,Lt),side(SB,4,7)))}
    else seams.push(seam(ls(F,Lt),side(SA,4,7)),seam(ls(B,Rt),side(SA,1,4)));
    /* 合印：カマ底から 2.5cm 上の所と、背幅線の高さ。袖はいせ分を足した所（カマ底のそばは 0、上へ行くほど多い） */
    const fromUA=(P,n,yy)=>{const e=n===Lt?[1,4]:[n.sp,n.d2],pick=n===Lt?e:e.slice().reverse();let acc=0,best=null;for(const i of pick){const sp=G.sidePts(P,side(P,i,i+1)),q=n===Lt?sp:sp.slice().reverse();for(let k=0;k<q.length-1;k++){const a=q[k],b=q[k+1],l=G.dist(a,b);if((a.y-yy)*(b.y-yy)<=0&&best==null)best=acc+l*(Math.abs(a.y-yy)/(Math.abs(a.y-b.y)||1));acc+=l}}return best};
    const put=(P,n,d,k)=>{/* カマ底から d の所 */if(n===Lt){const l=G.segLen(P,1);d<=l?notch(P,[1],d,k):notch(P,[4],d-l,k)}else{const l=G.segLen(P,n.d2);d<=l?notch(P,[n.d2],l-d,k):notch(P,[n.sp],G.segLen(P,n.sp)-(d-l),k)}};
    const lowB=fromUA(B,Rt,hb.kY-2.5),lowF=fromUA(F,fi,hf.kY-2.5),upB=bA[0]-.1,upF=fromUA(F,fi,hb.yW);
    for(const [P,nn,ds] of [[F,full?[Lt,Rt]:[Lt],[[lowF],[upF]]],[B,full?[Lt,Rt]:[Rt],[[lowB,2],[upB]]]])for(const n of nn)for(const [d,k] of ds)if(d!=null)put(P,n,d,k);
    for(const S of all){const m=S.slot==='armL',eB=Math.max(0,info.easeB),eF=Math.max(0,info.easeF),n=S.pts.length;
      const cap1=(isB,d,k)=>{const st=m?!isB:isB,E=st?[1,2,3]:[6,5,4];let r=d,i=0;while(i<2&&r>G.segLen(S,E[i])){r-=G.segLen(S,E[i]);i++}notch(S,[E[i]],st?r:G.segLen(S,E[i])-r,k)};
      cap1(true,lowB,2);cap1(true,upB+eB*.29);cap1(false,lowF);if(upF!=null)cap1(false,upF+eF*.17)}}
  return{pieces,seams,info}}

/* 今の型紙に足す（プレビュー付き） */
function dlg(){const app=window.__ps.app,d=defaults(app.body);
  app.dialog('身頃の原型と基本袖を引く',[['neck','首回り (cm)',d.neck],['SH','背肩幅 (cm)',d.SH],['BW','背幅 (cm)',d.BW],['CW','胸幅 (cm)',d.CW],['B','胸回り (cm)',d.B],['ease','胸回りのゆるみ (cm)',8],['BL','背丈 (cm)',d.BL],['BPw','乳頭間 (cm)',d.BPw],['SL','袖丈 (cm)',d.SL],
    ['form','形','full',{full:'全身（3Dで着せる）',half:'半身（中心はわ・本の図と同じ）'}],['sl','袖','yes',{yes:'基本袖も引く',no:'身頃だけ'}]],v=>{
    for(const k of ['neck','SH','BW','CW','B','BL','BPw','SL'])if(!(v[k]>0))v[k]=d[k];
    const out=make(v,{half:v.form==='half',sleeve:v.sl==='yes'});if(!window.__noToast)app.autoSnap('身頃の原型');
    app.apply(()=>{let x1=-1e9;for(const P of app.st.pieces){const b=G.bbox(G.flat(P.pts));x1=Math.max(x1,b.x0+b.w+P.ox)}const b0=Math.min(...out.pieces.map(P=>G.bbox(G.flat(P.pts)).x0+P.ox)),dx=app.st.pieces.length?x1+15-b0:0;for(const P of out.pieces)P.ox+=dx;
      app.st.pieces.push(...out.pieces);app.st.seams.push(...out.seams);app.sel={type:'piece',p:out.pieces[0].id,multi:out.pieces.slice(1).map(P=>P.id)};return true})},{any:true})}

/* ひな形の一覧にも出す（原型のすぐ下） */
{const o=PS.presets,rest={...o};for(const k in o)delete o[k];for(const k in rest){o[k]=rest[k];if(k==='block')o.genkei={name:'身頃の原型＋基本袖（ダーツ入り・背丈と背肩幅から）',make:()=>{const {pieces,seams}=make(defaults((window.__ps&&window.__ps.app&&window.__ps.app.body)||{}));for(const P of pieces){delete P.flat3;delete P.fresh3}return{pieces,seams}}}}}
PS.block={make,defaults,dlg};
})();
