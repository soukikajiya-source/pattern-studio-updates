/* リアルな人体：MakeHuman（CC0）のメッシュを寸法とポーズに合わせて変形し、
   そのメッシュから布の衝突用の距離場（SDF）も作る。PS.body.bake / mesh を置き換える */
(()=>{
const D=PS.mhdata;if(!D)return;
const b64=(s,T)=>{const bin=atob(s),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return new T(u.buffer)};
const N=D.n,NB=D.nb,PF=b64(D.pf,Int16Array),DM=b64(D.dm,Int16Array),IB=b64(D.ib,Uint16Array),IH=b64(D.ih,Uint16Array);
const AG=PS.mhage?{m:{i:b64(PS.mhage.mold.i,Uint16Array),d:b64(PS.mhage.mold.d,Int16Array)},f:{i:b64(PS.mhage.fold.i,Uint16Array),d:b64(PS.mhage.fold.d,Int16Array)}}:null;
const MU=PS.mhmus?Object.fromEntries(Object.entries(PS.mhmus).map(([k,v])=>[k,{i:b64(v.i,Uint16Array),d:b64(v.d,Int16Array)}])):null;
const WG={};for(const k in D.w){const u=b64(D.w[k],Uint8Array),f=new Float32Array(N);for(let i=0;i<N;i++)f[i]=u[i]/255;WG[k]=f}
const old={bake:PS.body.bake,mesh:PS.body.mesh};
/* 隣り合う頂点の一覧（なめらかにする処理で使う） */
const ADJ=(()=>{const sets=Array.from({length:NB},()=>new Set());for(let t=0;t<IB.length;t+=3)for(let e=0;e<3;e++){const a=IB[t+e],b=IB[t+(e+1)%3];sets[a].add(b);sets[b].add(a)}
  const off=new Int32Array(NB+1),list=[];for(let i=0;i<NB;i++){off[i]=list.length;for(const j of sets[i])list.push(j)}off[NB]=list.length;return{off,list:Int32Array.from(list)}})();
/* Taubin 平滑化：縮まずに細かい凸凹だけを消す。w は頂点ごとの強さ（0〜1） */
function taubin(Y,w,iters,lap){const T=new Float32Array(NB*3);for(let it=0;it<iters*2;it++){const f=lap?.5:it%2?-.53:.5;
  for(let i=0;i<NB;i++){if(!w[i])continue;let sx=0,sy=0,sz=0;const a=ADJ.off[i],b=ADJ.off[i+1];for(let k=a;k<b;k++){const j=ADJ.list[k];sx+=Y[j*3];sy+=Y[j*3+1];sz+=Y[j*3+2]}const n=b-a;T[i*3]=sx/n-Y[i*3];T[i*3+1]=sy/n-Y[i*3+1];T[i*3+2]=sz/n-Y[i*3+2]}
  for(let i=0;i<NB;i++){if(!w[i])continue;const k=f*w[i];Y[i*3]+=T[i*3]*k;Y[i*3+1]+=T[i*3+1]*k;Y[i*3+2]+=T[i*3+2]*k}}}
const lerp3=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
/* 凸包の周長（メジャーで測った周囲に近い） */
function hullLen(pts){if(pts.length<3)return 0;pts.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);const lo=[],up=[];
  for(const p of pts){while(lo.length>1&&cr(lo[lo.length-2],lo[lo.length-1],p)<=0)lo.pop();lo.push(p)}
  for(let i=pts.length-1;i>=0;i--){const p=pts[i];while(up.length>1&&cr(up[up.length-2],up[up.length-1],p)<=0)up.pop();up.push(p)}
  const h=lo.slice(0,-1).concat(up.slice(0,-1));let L=0;for(let i=0;i<h.length;i++){const a=h[i],b=h[(i+1)%h.length];L+=Math.hypot(a[0]-b[0],a[1]-b[1])}return L}
function rotAbout(p,c,ax,ang){/* ロドリゲスの回転 */const x=p[0]-c[0],y=p[1]-c[1],z=p[2]-c[2],cs=Math.cos(ang),sn=Math.sin(ang),d=(ax[0]*x+ax[1]*y+ax[2]*z)*(1-cs);
  return[c[0]+x*cs+(ax[1]*z-ax[2]*y)*sn+ax[0]*d,c[1]+y*cs+(ax[2]*x-ax[0]*z)*sn+ax[1]*d,c[2]+z*cs+(ax[0]*y-ax[1]*x)*sn+ax[2]*d]}

/* 顔の形（MakeHuman CC0 のターゲット）：疎な差分を足す */
const FD=(()=>{const F=PS.mhface;if(!F)return null;const o={};for(const k in F)o[k]={i:b64(F[k].i,Uint16Array),d:b64(F[k].d,Int16Array)};return o})();
function addFace(X,o){if(!FD)return;const add=(k,w)=>{const T=FD[k];if(!w||!T)return;const I=T.i,Dd=T.d;for(let n=0;n<I.length;n++){const v=I[n]*3;X[v]+=Dd[n*3]*1e-4*w;X[v+1]+=Dd[n*3+1]*1e-4*w;X[v+2]+=Dd[n*3+2]*1e-4*w}};
  /* 何も選んでいない時の顔：CLO のモデルのような、卵形で鼻と顎がすっきりした若い顔（女性） */
  if(!o.faceShape&&!o.faceEth&&o.form!=='m'){add('h_oval',.45);add('h_diamond',.35);add('h_round',.15);for(const [k,v] of Object.entries({nose_w:-.4,nose_l:-.1,chin_w:-.4,chin_p:.25,cheek:.8,lips:.6,mouth_w:-.02}))add(k,v)}
  if(o.faceShape)add('h_'+o.faceShape,o.faceShapeK??.8);const FP={sharp:{h_oval:.5,nose_w:-.5,nose_l:.25,chin_p:.5,chin_w:-.3,cheek:.5,lips:-.08,mouth_w:-.1}}[o.faceEth];if(FP)for(const k in FP)add(k,FP[k]*(o.faceEthK??1));
  for(const [k,f] of [['noseW','nose_w'],['noseL','nose_l'],['mouthW','mouth_w'],['lips','lips'],['chinW','chin_w'],['chinP','chin_p'],['cheek','cheek']])add(f,(+o[k]||0)*.5)}
/* ポーズに関係する値（これ以外が同じなら、ポーズの前までの形を使い回す＝ポーズの切り替えがなめらか） */
const POSEK=['abdL','abdR','armAngle','elbow','armFwd','legSpread','swingL','swingR','elbowL','elbowR','elbowInL','elbowInR','legFwdL','legFwdR','kneeL','kneeR','skin','hair','hairColor','model'];
PS.body.POSEK=POSEK;let CACHE=null;
function build(o){
  const M=PS.body.define(o),key=JSON.stringify(Object.keys(o).filter(k=>!POSEK.includes(k)).sort().map(k=>[k,o[k]]));
  let Y,J,hs;if(CACHE&&CACHE.key===key){Y=new Float32Array(CACHE.Y);J=JSON.parse(CACHE.J);hs=CACHE.hs}else{const r=shape(o,M);Y=r.Y;J=r.J;hs=r.hs;CACHE={key,Y:new Float32Array(Y),J:JSON.stringify(J),hs}}
  return pose(o,M,Y,J,hs)}
function shape(o,M){
  const g=o.form==='m'?1:0,X=new Float32Array(N*3);
  for(let i=0;i<N*3;i++)X[i]=(PF[i]+DM[i]*g)*1e-4;
  /* 筋肉の付き方・肉付き（MakeHuman のターゲットを混ぜる。-1〜1、0が標準） */
  if(MU){const mus=Math.max(-1,Math.min(1,(o.muscle??40)/100)),fl=Math.max(-1,Math.min(1,(o.flesh??0)/100));
    const add=(T,k)=>{if(!T||!k)return;const I=T.i,Dd=T.d;for(let q=0;q<I.length;q++){const b=I[q]*3;X[b]+=Dd[q*3]*k*1e-4;X[b+1]+=Dd[q*3+1]*k*1e-4;X[b+2]+=Dd[q*3+2]*k*1e-4}};
    if(mus>0){add(MU.fmax,mus*(1-g));add(MU.mmax,mus*g)}else if(mus<0){add(MU.fmin,-mus*(1-g));add(MU.mmin,-mus*g)}
    if(fl>0){add(MU.fwmax,fl*(1-g));add(MU.mwmax,fl*g)}else if(fl<0){add(MU.fwmin,-fl*(1-g));add(MU.mwmin,-fl*g)}}
  /* 年齢感（MakeHuman の年配ターゲット）：25歳が基準、上がるほど肌のたるみ・姿勢・顔つきが年配に */
  if(AG){const w=Math.max(0,Math.min(1,((o.age??28)-25)/55));if(w>0){/* 頭（目・髪・まつげは別の部品なので、ずれないように頭は動かさない）：首から上はだんだん弱く */let ym=-1e9,yn=1e9;for(let i=0;i<NB;i++){ym=Math.max(ym,X[i*3+1]);yn=Math.min(yn,X[i*3+1])}const Hh=ym-yn,y1=ym-Hh*.155,y0=y1-Hh*.035;
      const add=(T,k)=>{if(!T||!k)return;const I=T.i,Dd=T.d;for(let q=0;q<I.length;q++){const b=I[q]*3;if(b>=N*3)continue;const y=X[b+1],f=y<=y0?1:y>=y1?0:(y1-y)/(y1-y0);if(!f)continue;const kk=k*f*1e-4;X[b]+=Dd[q*3]*kk;X[b+1]+=Dd[q*3+1]*kk;X[b+2]+=Dd[q*3+2]*kk}};add(AG.m,w*g);add(AG.f,w*(1-g))}}
  addFace(X,o);
  const J={};for(const k in D.j.f)J[k]=lerp3(D.j.f[k],D.j.m[k],g);
  const aw=i=>Math.max(WG.aL[i],WG.aR[i]),lw=i=>Math.max(WG.lL[i],WG.lR[i]);
  /* 足の裏を y=0 に */
  let ymin=1e9,ymax=-1e9;for(let i=0;i<NB;i++){ymin=Math.min(ymin,X[i*3+1]);ymax=Math.max(ymax,X[i*3+1])}
  let crotch=1e9;for(let i=0;i<NB;i++){const x=X[i*3],y=X[i*3+1];if(Math.abs(x)<.006&&y-ymin>.5&&y-ymin<1.1&&X[i*3+2]<.05&&X[i*3+2]>-.12)crotch=Math.min(crotch,y)}
  crotch-=ymin;const Hm=ymax-ymin,ins=o.inseam/100,Ht=o.height/100,fL=ins/crotch,fT=(Ht-ins)/(Hm-crotch);
  const vmap=y=>{y-=ymin;return y<=crotch?y*fL:ins+(y-crotch)*fT};
  const hs=Math.min(fL,fT)*.35+(fL+fT)/2*.65;/* 横方向は縦の伸びに少し追従 */
  for(let i=0;i<N;i++){X[i*3+1]=vmap(X[i*3+1]);X[i*3]*=hs;X[i*3+2]*=hs}
  for(const k in J){J[k][1]=vmap(J[k][1]);J[k][0]*=hs;J[k][2]*=hs}
  /* 胴回り：バスト・ウエスト・ヒップの高さで周囲を測り、その高さごとに横に伸縮 */
  const yB=M.map(1.21),yW=M.map(1.04),yH=M.map(.90),yC=ins,yA=M.map(1.33),yS=M.map(1.40);
  const sect=y=>{const pts=[];let z0=1e9,z1=-1e9;for(let i=0;i<NB;i++){if(aw(i)>.25)continue;const yy=X[i*3+1];if(Math.abs(yy-y)>.008)continue;const p=[X[i*3],X[i*3+2]];pts.push(p);z0=Math.min(z0,p[1]);z1=Math.max(z1,p[1])}return{C:hullLen(pts)*100,zc:(z0+z1)/2}};
  const sb=sect(yB),sw=sect(yW),sh=sect(yH),sc=sect(yC+.02);
  const fB=o.B/sb.C,fW=o.W/sw.C,fH=o.H/sh.C;
  /* 股から下は太ももの途中までゆっくり戻す（急に戻すと太ももの外側がボコっと出る） */const keys=[[yC-.36,1,sc.zc],[yC-.12,(fH+1)/2*.5+fH*.5,sc.zc],[yC,fH,sc.zc],[yH,fH,sh.zc],[yW,fW,sw.zc],[yB,fB,sb.zc],[yA,(fB+1)/2,sb.zc],[yS+.02,1,sb.zc]];
  /* 高さごとの伸び率はなめらかな曲線でつなぐ（区間ごとのS字だと、キーの高さで横線のような段ができる） */const KN=keys.length,tg=j=>{const c=[1,2].map(q=>{if(j===0||j===KN-1)return 0;const a=keys[j-1],b=keys[j+1],d0=(keys[j][q]-a[q])/(keys[j][0]-a[0]),d1=(b[q]-keys[j][q])/(b[0]-keys[j][0]);return d0*d1<=0?0:2/(1/d0+1/d1)});return c};
  const TG=keys.map((_,j)=>tg(j));
  const prof=y=>{if(y<=keys[0][0])return[1,keys[0][2]];if(y>=keys[KN-1][0])return[1,keys[KN-1][2]];let k=0;while(keys[k+1][0]<y)k++;const A=keys[k],B=keys[k+1],h=B[0]-A[0],t=(y-A[0])/h,t2=t*t,t3=t2*t,h00=2*t3-3*t2+1,h10=t3-2*t2+t,h01=-2*t3+3*t2,h11=t3-t2;return[1,2].map(q=>h00*A[q]+h10*h*TG[k][q-1]+h01*B[q]+h11*h*TG[k+1][q-1])};
  const tdisp=(x,y,z)=>{const [f,zc]=prof(y);return[x*(f-1),0,(z-zc)*(f-1)]};
  /* 肩幅：肩の関節の位置を合わせ、腕ごと動かす */
  const shoulderX=.163*o.shoulder/38*1.02,al=o.arm/53;
  const armShift={};for(const s of ['L','R']){const sg=s==='L'?1:-1,j=J['sh'+s],td=tdisp(j[0],j[1],j[2]);armShift[s]=[sg*shoulderX-j[0]+tdisp(j[0],j[1]-.07,j[2])[0]*.9,0,td[2]]}
  const Y=new Float32Array(X);
  for(let i=0;i<N;i++){const x=X[i*3],y=X[i*3+1],z=X[i*3+2],wa=aw(i),s=WG.aL[i]>=WG.aR[i]?'L':'R',wc=Math.max(WG.sL[i],WG.sR[i],WG.cL[i]*.5,WG.cR[i]*.5),w=Math.min(1,wa+wc);
    /* 脚（股から下）は体の真ん中ではなく、それぞれの脚の中心で太くする：真ん中から広げると太ももが外へ押し出されてボコっとなる */const lk=lw(i)*Math.max(0,Math.min(1,(yC+.08-y)/.14)),hx=Math.abs(J[x>=0?'hpL':'hpR'][0])*(x>=0?1:-1)*(lk*lk*(3-2*lk)),td=tdisp(x-hx,y,z),as=armShift[(x>=0)?'L':'R'];Y[i*3]=x+td[0]*(1-w)+as[0]*w;Y[i*3+2]=z+td[2]*(1-w)+as[2]*w}
  for(const s of ['L','R'])for(const k of ['sh','el','wr']){const j=J[k+s];j[0]+=armShift[s][0];j[2]+=armShift[s][2]}
  /* 腕の太さと長さ、太ももの太さ */
  for(const s of ['L','R']){const S=J['sh'+s],E=J['el'+s],Wr=J['wr'+s],ua=[E[0]-S[0],E[1]-S[1],E[2]-S[2]],ul=Math.hypot(...ua),u=ua.map(v=>v/ul),fa=[Wr[0]-E[0],Wr[1]-E[1],Wr[2]-E[2]],fl=Math.hypot(...fa);
    const dE=(al-1)*ul,dW=(al-1)*(ul+fl);
    /* 二の腕回りを実測して寸法に合わせる */
    const e1=Math.abs(u[2])<.9?[0,0,1]:[1,0,0],v1=[u[1]*e1[2]-u[2]*e1[1],u[2]*e1[0]-u[0]*e1[2],u[0]*e1[1]-u[1]*e1[0]],l1=Math.hypot(...v1),b1=v1.map(c=>c/l1),b2=[u[1]*b1[2]-u[2]*b1[1],u[2]*b1[0]-u[0]*b1[2],u[0]*b1[1]-u[1]*b1[0]];
    const cut=[];for(let i=0;i<NB;i++){if(WG['a'+s][i]<.6)continue;const px=Y[i*3]-S[0],py=Y[i*3+1]-S[1],pz=Y[i*3+2]-S[2];if(Math.abs(px*u[0]+py*u[1]+pz*u[2]-ul*.45)>.008)continue;cut.push([px*b1[0]+py*b1[1]+pz*b1[2],px*b2[0]+py*b2[1]+pz*b2[2]])}
    const ra=cut.length>8?Math.max(.7,Math.min(1.8,o.upperArm/(hullLen(cut)*100))):1;
    for(let i=0;i<N;i++){const wa=WG['a'+s][i];if(wa<.01)continue;const we=WG['e'+s][i];let x=Y[i*3],y=Y[i*3+1],z=Y[i*3+2];
      const px=x-S[0],py=y-S[1],pz=z-S[2],t=px*u[0]+py*u[1]+pz*u[2];
      if(t>0){const rx=px-u[0]*t,ry=py-u[1]*t,rz=pz-u[2]*t,k=(ra-1)*Math.max(0,Math.min(1,t/(ul*.3)))*Math.max(0,1-we)*wa;x+=rx*k;y+=ry*k;z+=rz*k}
      const sh=wa*Math.min(1,t/ul)*(dE)*(1-we)+we*dE;x+=u[0]*sh;y+=u[1]*sh;z+=u[2]*sh;Y[i*3]=x;Y[i*3+1]=y;Y[i*3+2]=z}
    for(const k of ['el','wr']){const j=J[k+s],d=k==='el'?dE:dW;j[0]+=u[0]*(k==='el'?dE:dE+(al-1)*fl);j[1]+=u[1]*(k==='el'?dE:dE+(al-1)*fl);j[2]+=u[2]*(k==='el'?dE:dE+(al-1)*fl)}
    const sg=s==='L'?1:-1,Hp=J['hp'+s];
    const tc=[];for(let i=0;i<NB;i++){if(WG['l'+s][i]<.6)continue;if(Math.abs(Y[i*3+1]-(ins-.04))>.008)continue;tc.push([Y[i*3],Y[i*3+2]])}
    const rt=tc.length>8?Math.max(.7,Math.min(1.6,o.thigh/(hullLen(tc)*100))):1;
    for(let i=0;i<NB;i++){const wl=WG['l'+s][i];if(wl<.05)continue;const y=Y[i*3+1];if(y>Hp[1]+.05)continue;const k=(rt-1)*wl*Math.max(0,Math.min(1,(y-(Hp[1]-.42))/.3));Y[i*3]+=(Y[i*3]-Hp[0])*k;Y[i*3+2]+=(Y[i*3+2]-Hp[2]*.6)*k}}
  /* 体の不自然な凸凹をならす（顔はマネキンのように強めに、手先・足先は弱めに） */
  {const ey=(J.eyL[1]+J.eyR[1])/2,ez=(J.eyL[2]+J.eyR[2])/2,w=new Float32Array(NB),wf=new Float32Array(NB);
    for(let i=0;i<NB;i++){const x=Y[i*3],y=Y[i*3+1],z=Y[i*3+2];let k=1;
      for(const s2 of ['L','R']){const Wr=J['wr'+s2];if(Math.hypot(x-Wr[0],y-Wr[1],z-Wr[2])<.05)k=Math.min(k,.15);else{const El=J['el'+s2],ux=Wr[0]-El[0],uy=Wr[1]-El[1],uz=Wr[2]-El[2],t=((x-Wr[0])*ux+(y-Wr[1])*uy+(z-Wr[2])*uz);if(t>0&&Math.hypot(x-Wr[0],y-Wr[1],z-Wr[2])<.25)k=0}}
      if(y<.07)k=Math.min(k,.15);w[i]=k;
      /* 顔：目・鼻・口のまわり */
      if(y>ey-.14&&y<ey+.05&&z>ez-.06)wf[i]=Math.min(1,(z-(ez-.06))/.03)*Math.min(1,(ey+.05-y)/.03)}
    /* 胸の先・股：形は残して細かい突起だけ消す */
    const wn=new Float32Array(NB),yb=M.map(1.21);for(let i=0;i<NB;i++){const x=Math.abs(Y[i*3]),y=Y[i*3+1],z=Y[i*3+2];if(Math.abs(y-yb)<.08&&x>.02&&x<.17&&z>0)wn[i]=Math.min(1,(.08-Math.abs(y-yb))/.03);if(Math.abs(y-ins)<.07&&x<.06&&z>-.05)wn[i]=Math.min(1,(.07-Math.abs(y-ins))/.03)}
    taubin(Y,w,Number(PS.body.smoothN??3));taubin(Y,wf,{mannequin:10,soft:5,natural:2,scan:2}[o.faceLook]??Number(PS.body.faceN??10),true);taubin(Y,wn,30);
    /* 脇の下：胴の横が脇の少し下でコブのように出て、その下がくぼむのをならす（胸囲を大きくした時や男性で目立つ） */
    {const wp=new Float32Array(NB),sm=(e0,e1,v)=>{const t=Math.min(1,Math.max(0,(v-e0)/(e1-e0)));return t*t*(3-2*t)};
      for(let i=0;i<NB;i++){const x=Y[i*3],y=Y[i*3+1],z=Y[i*3+2],S=J[x>=0?'shL':'shR'],dx=Math.abs(x)-Math.abs(S[0]),dy=y-S[1],dz=z-S[2];
        const k=sm(-.26,-.19,dy)*(1-sm(-.03,.01,dy))*sm(-.11,-.07,dx)*(1-sm(.02,.05,dx))*(1-sm(.07,.10,Math.abs(dz)));if(k>0)wp[i]=k}
      taubin(Y,wp,Number(PS.body.pitN??60))}
    /* 口：唇のすき間を閉じる（男性の形などで口が開いて見えるのを防ぐ） */
    {const cx=(J.eyL[0]+J.eyR[0])/2,sc=Math.abs(J.eyL[0]-J.eyR[0])/2/.032,y0=-.096,Nb=20,has=new Uint8Array(Nb);
      for(let i=0;i<NB;i++){const fx=(Y[i*3]-cx)/sc,fy=(Y[i*3+1]-ey)/sc;if(Math.abs(fx)<.004&&fy>=y0&&fy<y0+Nb*.002&&Y[i*3+2]>ez-.06*sc)has[Math.floor((fy-y0)/.002)]=1}
      let best=null;for(let i=0;i<Nb;){if(has[i]){i++;continue}let j=i;while(j<Nb&&!has[j])j++;const c=y0+(i+j)/2*.002;if(j-i>=2&&(!best||j-i>best.L||(j-i===best.L&&Math.abs(c+.075)<Math.abs(best.c+.075))))best={c,L:j-i};i=j}
      J.mouthFy=-.072;
      if(best){let ya=9,yb=-9;for(let i=0;i<NB;i++){const fx=(Y[i*3]-cx)/sc,fy=(Y[i*3+1]-ey)/sc;if(Math.abs(fx)<.004&&Y[i*3+2]>ez-.06*sc&&Math.abs(fy-best.c)<.012){if(fy>best.c)ya=Math.min(ya,fy);else yb=Math.max(yb,fy)}}
        if(ya<9&&yb>-9){const mf=(ya+yb)/2,c0=(ya-yb)/2*sc,my=ey+mf*sc,g=.012*sc,e=.00025;J.mouthFy=mf;
          if(c0>e)for(let i=0;i<NB;i++){const fx=Math.abs((Y[i*3]-cx)/sc)/.0255;if(fx>1.2||Y[i*3+2]<ez-.08*sc)continue;const d=Y[i*3+1]-my,ad=Math.abs(d);if(ad>=g)continue;
            const t=Math.max(0,Math.min(1,(fx-.75)/.45)),c=c0*(1-t*t*(3-2*t));if(c<=e)continue;const nd=ad<c?ad/c*e:e+(ad-c)*(g-e)/(g-c);Y[i*3+1]=my+Math.sign(d)*nd}}
        /* 口の中の壁（唇の裏側）を口の線へ寄せてつぶす：唇の間から口の中や暗い帯が見えない、閉じた口にする */
        {const my2=ey+J.mouthFy*sc,NC=24,zc=new Float32Array(NC*2).fill(-9),col=x=>Math.max(0,Math.min(NC-1,Math.floor((x/sc/.0255+1.1)/2.2*NC)));
          for(let i=0;i<NB;i++){const x=Y[i*3]-cx,fx=Math.abs(x/sc)/.0255;if(fx>1.1)continue;const d=Y[i*3+1]-my2;if(Math.abs(d)>.012*sc||Y[i*3+2]<ez-.07*sc)continue;const c=col(x)*2+(d>0?1:0);zc[c]=Math.max(zc[c],Y[i*3+2])}
          for(let i=0;i<NB;i++){const x=Y[i*3]-cx,fx=Math.abs(x/sc)/.0255;if(fx>1.1)continue;const d=Y[i*3+1]-my2;if(Math.abs(d)>.011*sc)continue;const z=Y[i*3+2],zf=zc[col(x)*2+(d>0?1:0)];if(zf<-8||z<ez-.07*sc)continue;
            const back=zf-z;if(back<.003*sc)continue;const k=Math.min(1,(back-.003*sc)/(.003*sc))*(1-Math.max(0,(fx-.85)/.25));Y[i*3+1]=my2+d*(1-.97*k)}}}}
  }
  /* 頭を少し小さく（CLO のモデルのような8頭身）：あごから上を首の付け根を中心に縮め、縮めた分は胴を縦に伸ばして身長は変えない */
  {const hk=Math.max(.8,Math.min(1.05,o.headK??.9));if(hk!==1&&J.eyL){const ey=J.eyL[1],pv=ey-.1*Ht/1.65,zp=J.eyL[2]-.085*hs,L=(Ht-pv)*(1-hk),y0=ins+.05,str=(pv-y0+L)/(pv-y0);
    const sm=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
    const tf=(p,xw)=>{let [x,y,z]=p;const w=sm(pv-.035,pv,y)*(xw?sm(.12,.075,Math.abs(x)):1),k=1-(1-hk)*w;x*=k;z=zp+(z-zp)*k;y=y>pv?pv+(y-pv)*hk:y-(1-hk)*0;
      /* 胴を伸ばす（股から上） */if(y>y0)y=y<=pv?y0+(y-y0)*str:y+L*0+ (pv-y0)*(str-1);return[x,y,z]};
    for(let i=0;i<N;i++){const q=tf([Y[i*3],Y[i*3+1],Y[i*3+2]],true);Y[i*3]=q[0];Y[i*3+1]=q[1];Y[i*3+2]=q[2]}
    for(const k in J){if(!Array.isArray(J[k]))continue;const q=tf(J[k],k.startsWith('ey')||k.startsWith('et'));J[k][0]=q[0];J[k][1]=q[1];J[k][2]=q[2]}}}
  return{Y,J,hs}}
function pose(o,M,Y,J,hs){
  const ss=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
  /* ポーズ：肩から腕を開く角度・腕を前へ・ひじの曲げ（骨の重みで変形） */
  const arms=[],axX=[1,0,0];
  for(const s of ['L','R']){const sg=s==='L'?1:-1,S=J['sh'+s],E=J['el'+s],Wr=J['wr'+s],fw=-((o.armFwd||0)+(o['swing'+s]||0))*Math.PI/180,ein=-sg*(o['elbowIn'+s]||0)*Math.PI/180;
    const rest=Math.atan2(sg*(E[0]-S[0]),-(E[1]-S[1])),da=((o.armAngle+(o["abd"+s]||0))*Math.PI/180-rest)*sg;
    const ax1=[0,0,1],eb=((o.elbow||0)+(o['elbow'+s]||0))*Math.PI/180;
    const ud=[E[0]-S[0],E[1]-S[1],0],ul=Math.hypot(ud[0],ud[1]);
    /* ひじ：前（+z）に曲がる向きの軸 */
    const ex=[-ud[1]/ul,ud[0]/ul,0];const t1=rotAbout([E[0]+ud[0],E[1]+ud[1],E[2]],E,ex,.1);const ax=t1[2]>E[2]?ex:[-ex[0],-ex[1],0];
    for(let i=0;i<N;i++){const wa=WG['a'+s][i],ws=WG['s'+s][i]*.5,we=WG['e'+s][i];if(wa+ws<.003)continue;let p=[Y[i*3],Y[i*3+1],Y[i*3+2]];
      if(we>0&&(eb||ein)){let q=p;if(ein)q=rotAbout(q,E,ax1,ein);if(eb)q=rotAbout(q,E,ax,eb);p=[p[0]+(q[0]-p[0])*we,p[1]+(q[1]-p[1])*we,p[2]+(q[2]-p[2])*we]}
      /* 角度を重みで割り振って回す（位置を混ぜると脇の下がふくらむ・つぶれるので） */const w=Math.min(1,wa+ws);if(PS.body.lerpArm){let q=rotAbout(p,S,ax1,da);if(fw)q=rotAbout(q,S,axX,fw);Y[i*3]=p[0]+(q[0]-p[0])*w;Y[i*3+1]=p[1]+(q[1]-p[1])*w;Y[i*3+2]=p[2]+(q[2]-p[2])*w}else{let q=rotAbout(p,S,ax1,da*w);if(fw)q=rotAbout(q,S,axX,fw*w);Y[i*3]=q[0];Y[i*3+1]=q[1];Y[i*3+2]=q[2]}}
    const fr=p=>fw?rotAbout(p,S,axX,fw):p,Wp=fr(rotAbout(rotAbout(ein?rotAbout(Wr,E,ax1,ein):Wr,E,ax,eb),S,ax1,da)),Ep=fr(rotAbout(E,S,ax1,da)),Hd=[Wp[0]+(Wp[0]-Ep[0])*.6,Wp[1]+(Wp[1]-Ep[1])*.6,Wp[2]+(Wp[2]-Ep[2])*.6];
    const Er=rotAbout(E,S,ax1,da),dl=Math.hypot(Er[0]-S[0],Er[1]-S[1]);arms.push({s:sg,S,Sw:S,E:Ep,W:Wp,Hd,dw:[(Er[0]-S[0])/dl,(Er[1]-S[1])/dl,0],fwd:fw})}
  /* 脚を開く（股関節まわりの回転）→ 足の裏を床にそろえ直す */
  /* ひざの曲げ・脚を前後に出す（歩く・片足重心など） */
  for(const s of ['L','R']){const kn=(o['knee'+s]||0)*Math.PI/180,lf=(o['legFwd'+s]||0)*Math.PI/180;if(!kn&&!lf)continue;const Hp=J['hp'+s],kY=Hp[1]*.53;
    let kx=0,kz=0,kc=0;for(let i=0;i<NB;i++){if(WG['l'+s][i]<.6||Math.abs(Y[i*3+1]-kY)>.01)continue;kx+=Y[i*3];kz+=Y[i*3+2];kc++}const K=[kc?kx/kc:Hp[0],kY,kc?kz/kc:Hp[2]];
    for(let i=0;i<N;i++){const wl=WG['l'+s][i];if(wl<.003)continue;let p=[Y[i*3],Y[i*3+1],Y[i*3+2]];
      if(kn){const wk=wl*ss(kY+.035,kY-.035,p[1]);if(wk>0){const q=rotAbout(p,K,axX,kn);p=[p[0]+(q[0]-p[0])*wk,p[1]+(q[1]-p[1])*wk,p[2]+(q[2]-p[2])*wk]}}
      if(lf){const q=rotAbout(p,Hp,axX,-lf);p=[p[0]+(q[0]-p[0])*wl,p[1]+(q[1]-p[1])*wl,p[2]+(q[2]-p[2])*wl]}Y[i*3]=p[0];Y[i*3+1]=p[1];Y[i*3+2]=p[2]}}
  /* 自然な立ち方：脚を少しだけ外へ開いて、つま先と膝を外向きに（内股に見えないように） */const LO=(PS.body.legOut??8)*Math.PI/180,LS=(PS.body.legBase??1.2);
  if(LO)for(const s of ['L','R']){const sg=s==='L'?1:-1,Hp=J['hp'+s];for(let i=0;i<N;i++){const wl=WG['l'+s][i];if(wl<.003)continue;const p=[Y[i*3],Y[i*3+1],Y[i*3+2]],q=rotAbout(p,Hp,[0,1,0],sg*LO*(PS.body.legOutSg??1));Y[i*3]=p[0]+(q[0]-p[0])*wl;Y[i*3+2]=p[2]+(q[2]-p[2])*wl}}
  const legPose=true;
  if(legPose){const la=((o.legSpread||0)+LS)*Math.PI/180;if(la)for(const s of ['L','R']){const sg=s==='L'?1:-1,Hp=J['hp'+s];
      for(let i=0;i<N;i++){const wl=WG['l'+s][i];if(wl<.003)continue;const p=[Y[i*3],Y[i*3+1],Y[i*3+2]],q=rotAbout(p,Hp,[0,0,1],sg*la);Y[i*3]=p[0]+(q[0]-p[0])*wl;Y[i*3+1]=p[1]+(q[1]-p[1])*wl;Y[i*3+2]=p[2]+(q[2]-p[2])*wl}}
    let mn=1e9;for(let i=0;i<NB;i++)mn=Math.min(mn,Y[i*3+1]);for(let i=0;i<N;i++)Y[i*3+1]-=mn;for(const A of arms){for(const k of ['S','E','W','Hd'])if(A[k]!==A.S||k==='S')A[k]=[A[k][0],A[k][1]-mn,A[k][2]];A.Sw=A.S}for(const k in J)J[k]=[J[k][0],J[k][1]-mn,J[k][2]]}
  /* 衝突側のメタ情報（袖の置き場所など）を実際の腕に合わせる */
  for(const A of M.arm){const B=arms.find(a=>a.s===A.s),off=Number(PS.body.sleeveOff??.13);A.Sw=[B.Sw[0]+B.dw[0]*off,B.Sw[1]+B.dw[1]*off,B.Sw[2]];A.dw=B.dw;A.fwd=B.fwd;A.piv=B.S}
  const eyes=['L','R'].map(s=>{const c=J['ey'+s];return{c:[c[0],c[1],c[2]],r:.0118*hs,mfy:J.mouthFy}});
  /* 関節ギズモ用：股関節とひざの位置（ポーズ後のおおよその位置） */const legs=['L','R'].map(s=>{const Hp=J['hp'+s];if(!Hp)return null;const L=Hp[1]*.47,lf=(o['legFwd'+s]||0)*Math.PI/180;return{s,Hp:[Hp[0],Hp[1],Hp[2]],K:[Hp[0],Hp[1]-L*Math.cos(lf),Hp[2]+L*Math.sin(lf)]}}).filter(Boolean);
  return{X:Y,M,arms,eyes,legs};
}
/* メッシュから符号付き距離場を作る（表面の近くだけ正確に計算し、内外は塗りつぶしで判定） */
function sdfFromMesh(P,I,nT,box,h){
  const [x0,y0,z0]=box,nx=Math.ceil((box[3]-x0)/h)+1,ny=Math.ceil((box[4]-y0)/h)+1,nz=Math.ceil((box[5]-z0)/h)+1,NN=nx*ny*nz,band=2.6*h;
  const Dd=new Float32Array(NN).fill(1e9),SG=new Int8Array(NN);
  const v=(a,k)=>P[a*3+k];
  for(let t=0;t<nT;t++){const a=I[t*3],b=I[t*3+1],c=I[t*3+2];const ax=v(a,0),ay=v(a,1),az=v(a,2),bx=v(b,0),by=v(b,1),bz=v(b,2),cx=v(c,0),cy=v(c,1),cz=v(c,2);
    const abx=bx-ax,aby=by-ay,abz=bz-az,acx=cx-ax,acy=cy-ay,acz=cz-az;let nxv=aby*acz-abz*acy,nyv=abz*acx-abx*acz,nzv=abx*acy-aby*acx;const nl=Math.hypot(nxv,nyv,nzv)||1;nxv/=nl;nyv/=nl;nzv/=nl;
    const i0=Math.max(0,Math.floor((Math.min(ax,bx,cx)-band-x0)/h)),i1=Math.min(nx-1,Math.ceil((Math.max(ax,bx,cx)+band-x0)/h)),j0=Math.max(0,Math.floor((Math.min(ay,by,cy)-band-y0)/h)),j1=Math.min(ny-1,Math.ceil((Math.max(ay,by,cy)+band-y0)/h)),k0=Math.max(0,Math.floor((Math.min(az,bz,cz)-band-z0)/h)),k1=Math.min(nz-1,Math.ceil((Math.max(az,bz,cz)+band-z0)/h));
    const d00=abx*abx+aby*aby+abz*abz,d01=abx*acx+aby*acy+abz*acz,d11=acx*acx+acy*acy+acz*acz;
    for(let k=k0;k<=k1;k++){const pz=z0+k*h;for(let j=j0;j<=j1;j++){const py=y0+j*h;for(let i=i0;i<=i1;i++){const px=x0+i*h;
      /* 点と三角形の最近点（Ericson） */
      const apx=px-ax,apy=py-ay,apz=pz-az,d1=abx*apx+aby*apy+abz*apz,d2=acx*apx+acy*apy+acz*apz;let qx,qy,qz;
      if(d1<=0&&d2<=0){qx=ax;qy=ay;qz=az}else{const bpx=px-bx,bpy=py-by,bpz=pz-bz,d3=abx*bpx+aby*bpy+abz*bpz,d4=acx*bpx+acy*bpy+acz*bpz;
        if(d3>=0&&d4<=d3){qx=bx;qy=by;qz=bz}else{const vc=d1*d4-d3*d2;
          if(vc<=0&&d1>=0&&d3<=0){const w=d1/(d1-d3);qx=ax+abx*w;qy=ay+aby*w;qz=az+abz*w}else{const cpx=px-cx,cpy=py-cy,cpz=pz-cz,d5=abx*cpx+aby*cpy+abz*cpz,d6=acx*cpx+acy*cpy+acz*cpz;
            if(d6>=0&&d5<=d6){qx=cx;qy=cy;qz=cz}else{const vb=d5*d2-d1*d6;
              if(vb<=0&&d2>=0&&d6<=0){const w=d2/(d2-d6);qx=ax+acx*w;qy=ay+acy*w;qz=az+acz*w}else{const va=d3*d6-d5*d4;
                if(va<=0&&(d4-d3)>=0&&(d5-d6)>=0){const w=(d4-d3)/((d4-d3)+(d5-d6));qx=bx+(cx-bx)*w;qy=by+(cy-by)*w;qz=bz+(cz-bz)*w}
                else{const dn=1/(va+vb+vc),vv=vb*dn,ww=vc*dn;qx=ax+abx*vv+acx*ww;qy=ay+aby*vv+acy*ww;qz=az+abz*vv+acz*ww}}}}}}
      const dx=px-qx,dy=py-qy,dz=pz-qz,d=Math.sqrt(dx*dx+dy*dy+dz*dz);if(d>band)continue;const q=i+nx*(j+ny*k);
      if(d<Dd[q]-1e-7){Dd[q]=d;SG[q]=(dx*nxv+dy*nyv+dz*nzv)>=0?1:-1}}}}}
  /* 外側を塗りつぶし（帯に囲まれていない格子＝外） */
  const OUT=new Uint8Array(NN),st=new Int32Array(NN);let sp=0;
  const push=q=>{if(!OUT[q]&&!(Dd[q]<1e9&&SG[q]<0)){OUT[q]=1;st[sp++]=q}};
  for(let k=0;k<nz;k++)for(let j=0;j<ny;j++){push(nx*(j+ny*k));push(nx-1+nx*(j+ny*k))}
  for(let k=0;k<nz;k++)for(let i=0;i<nx;i++){push(i+nx*ny*k);push(i+nx*((ny-1)+ny*k))}
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){push(i+nx*j);push(i+nx*(j+ny*(nz-1)))}
  while(sp){const q=st[--sp];if(Dd[q]<1e9)continue;const i=q%nx,j=((q/nx)|0)%ny,k=(q/(nx*ny))|0;
    if(i>0)push(q-1);if(i<nx-1)push(q+1);if(j>0)push(q-nx);if(j<ny-1)push(q+nx);if(k>0)push(q-nx*ny);if(k<nz-1)push(q+nx*ny)}
  /* 帯の外は面取り距離変換（2パス）で距離を広げる：体の奥まで正しい向きに押し出せるように */
  const A=new Float32Array(NN);for(let q=0;q<NN;q++)A[q]=Dd[q]<1e9?Dd[q]:1e9;
  const h2=h*Math.SQRT2,h3=h*Math.sqrt(3),NBR=[];for(let dk=-1;dk<=1;dk++)for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const o=di+nx*(dj+ny*dk),m=Math.abs(di)+Math.abs(dj)+Math.abs(dk);if(m&&o<0)NBR.push([di,dj,dk,o,m===1?h:m===2?h2:h3])}
  for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const q=i+nx*(j+ny*k);let v=A[q];for(const [di,dj,dk,o,w] of NBR){const ii=i+di,jj=j+dj,kk=k+dk;if(ii<0||jj<0||kk<0||ii>=nx||jj>=ny)continue;const c=A[q+o]+w;if(c<v)v=c}A[q]=v}
  for(let k=nz-1;k>=0;k--)for(let j=ny-1;j>=0;j--)for(let i=nx-1;i>=0;i--){const q=i+nx*(j+ny*k);let v=A[q];for(const [di,dj,dk,o,w] of NBR){const ii=i-di,jj=j-dj,kk=k-dk;if(ii<0||jj<0||ii>=nx||jj>=ny||kk>=nz)continue;const c=A[q-o]+w;if(c<v)v=c}A[q]=v}
  const Dist=new Float32Array(NN);for(let q=0;q<NN;q++)Dist[q]=Dd[q]<1e9?Dd[q]*SG[q]:(OUT[q]?A[q]:-A[q]);
  return{Dist,nx,ny,nz,x0,y0,z0};
}
function blur(R,n){const {Dist,nx,ny,nz}=R;let A=Dist,B=new Float32Array(A.length);const sx=1,sy=nx,sz=nx*ny;
  for(let it=0;it<n;it++){for(const [st,len,dim] of [[sx,nx,0],[sy,ny,1],[sz,nz,2]]){for(let q=0;q<A.length;q++){const c=dim===0?q%nx:dim===1?((q/nx)|0)%ny:(q/(nx*ny))|0;B[q]=(A[c>0?q-st:q]+2*A[q]+A[c<len-1?q+st:q])*.25}const t=A;A=B;B=t===Dist?new Float32Array(A.length):t}}
  R.Dist=A;return R}
function grid(R,h){const {Dist:Dg,nx,ny,nz,x0,y0,z0}=R,id=(i,j,k)=>i+nx*(j+ny*k),GX=new Float32Array(Dg.length),GY=new Float32Array(Dg.length),GZ=new Float32Array(Dg.length);
  for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const q=id(i,j,k);
    const xm=i>0?Dg[q-1]:Dg[q],xp=i<nx-1?Dg[q+1]:Dg[q],ym=j>0?Dg[q-nx]:Dg[q],yp=j<ny-1?Dg[q+nx]:Dg[q],zm=k>0?Dg[q-nx*ny]:Dg[q],zp=k<nz-1?Dg[q+nx*ny]:Dg[q];
    const gx=xp-xm,gy=yp-ym,gz=zp-zm,l=Math.hypot(gx,gy,gz)||1;GX[q]=gx/l;GY[q]=gy/l;GZ[q]=gz/l}
  const out={h,x0,y0,z0,nx,ny,nz,D:Dg,GX,GY,GZ,g:[0,0,0]};
  out.sample=(x,y,z)=>{const fx=(x-x0)/h,fy=(y-y0)/h,fz=(z-z0)/h;if(fx<0||fy<0||fz<0||fx>=nx-1||fy>=ny-1||fz>=nz-1)return 1;
    const i=fx|0,j=fy|0,k=fz|0,u=fx-i,v=fy-j,w=fz-k,b=i+nx*(j+ny*k),sy=nx,sz=nx*ny;
    const c0=b,c1=b+1,c2=b+sy,c3=b+1+sy,c4=b+sz,c5=b+1+sz,c6=b+sy+sz,c7=b+1+sy+sz,w0=(1-u)*(1-v)*(1-w),w1=u*(1-v)*(1-w),w2=(1-u)*v*(1-w),w3=u*v*(1-w),w4=(1-u)*(1-v)*w,w5=u*(1-v)*w,w6=(1-u)*v*w,w7=u*v*w;
    const d=Dg[c0]*w0+Dg[c1]*w1+Dg[c2]*w2+Dg[c3]*w3+Dg[c4]*w4+Dg[c5]*w5+Dg[c6]*w6+Dg[c7]*w7;
    const gx=GX[c0]*w0+GX[c1]*w1+GX[c2]*w2+GX[c3]*w3+GX[c4]*w4+GX[c5]*w5+GX[c6]*w6+GX[c7]*w7,gy=GY[c0]*w0+GY[c1]*w1+GY[c2]*w2+GY[c3]*w3+GY[c4]*w4+GY[c5]*w5+GY[c6]*w6+GY[c7]*w7,gz=GZ[c0]*w0+GZ[c1]*w1+GZ[c2]*w2+GZ[c3]*w3+GZ[c4]*w4+GZ[c5]*w5+GZ[c6]*w6+GZ[c7]*w7;
    const l=Math.sqrt(gx*gx+gy*gy+gz*gz)||1;out.g[0]=gx/l;out.g[1]=gy/l;out.g[2]=gz/l;return d};
  return out}
function normals(P,I,n){const Nn=new Float32Array(n*3);for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
  for(const q of [a,b,c]){Nn[q]+=x;Nn[q+1]+=y;Nn[q+2]+=z}}for(let i=0;i<n;i++){const l=Math.hypot(Nn[i*3],Nn[i*3+1],Nn[i*3+2])||1;Nn[i*3]/=l;Nn[i*3+1]/=l;Nn[i*3+2]/=l}return Nn}
function bake(o){
  o=Object.assign({},PS.body.DEF,o);if(o.model==='simple')return old.bake(o);
  const R=build(o),P=R.X,h=.012;let bx0=1e9,by0=1e9,bz0=1e9,bx1=-1e9,by1=-1e9,bz1=-1e9;
  for(let i=0;i<NB;i++){const x=P[i*3],y=P[i*3+1],z=P[i*3+2];bx0=Math.min(bx0,x);bx1=Math.max(bx1,x);by0=Math.min(by0,y);by1=Math.max(by1,y);bz0=Math.min(bz0,z);bz1=Math.max(bz1,z)}
  const pad=.06,S=sdfFromMesh(P,IB,IB.length/3,[bx0-pad,Math.min(-.012,by0-pad),bz0-pad,bx1+pad,by1+pad,bz1+pad],h);
  const F=grid(blur(S,Number(PS.body.blurN??0)),h);
  /* 実際の肩の高さ（標準体との差）を測って、服の置き場所をそろえる */
  {const xs=.13*o.shoulder/38;let top=null;for(let y=R.M.map(1.6);y>R.M.map(1.1);y-=.002)if(F.sample(xs,y,0)<0||F.sample(-xs,y,0)<0){top=y;break}const sim=top?R.M.map(1.398)-0:0;R.M.dy=top?Math.max(-.08,Math.min(.03,top-R.M.map(1.398))):0}R.M.Ht=o.height/100;R.M.hair=true;R.M.eyes=R.eyes;F.M=R.M;F.mh=R;return F}
function mesh(F){if(!F.mh)return old.mesh(F);const P=F.mh.X.slice(0,NB*3),E=F.mh.eyes,yN=(E[0].c[1]+E[1].c[1])/2-.13;
  /* 体の表示面をほんの少し内側に下げる（服のすき間から体が透けないように）。顔・手先はそのまま */
  const Nn=normals(P,IB,NB);const ar=F.mh.arms.map(A=>{const d=[A.W[0]-A.E[0],A.W[1]-A.E[1],A.W[2]-A.E[2]],l=Math.hypot(...d);return{W:A.W,u:d.map(v=>v/l)}});
  for(let i=0;i<NB;i++){const x=P[i*3],y=P[i*3+1],z=P[i*3+2];if(y>yN||y<.06)continue;let k=Math.min(1,(yN-y)/.04)*Math.min(1,(y-.06)/.05);/* 足首で急に段にならないよう、少しずつ下げる */for(const A of ar){const t=(x-A.W[0])*A.u[0]+(y-A.W[1])*A.u[1]+(z-A.W[2])*A.u[2];if(t>-.06&&Math.hypot(x-A.W[0],y-A.W[1],z-A.W[2])<.25)k=Math.min(k,Math.max(0,(-.03-t)/.03))}
    const d=.004*k;P[i*3]-=Nn[i*3]*d;P[i*3+1]-=Nn[i*3+1]*d;P[i*3+2]-=Nn[i*3+2]*d}
  let nr=normals(P,IB,NB);
  /* 筋肉・鎖骨・肋骨・ひざのお皿などの起伏を、形は変えずに陰影だけ強める（頭と手先は控えめ） */
  if(PS.avp&&!PS.avp.noSharpen){const yH=yN+.02;/* 胴の細い折れ線（形の継ぎ目）を先にぼかしてから、筋肉の起伏を強める */const sm=(e0,e1,x)=>{const t=Math.min(1,Math.max(0,(x-e0)/(e1-e0)));return t*t*(3-2*t)};/* 境目で急に変えると横線が出るので、なめらかに切りかえる */nr=PS.avp.sharpenNormals(nr,ADJ,NB,i=>{const y=P[i*3+1];return -(1-sm(yH-.08,yH,y))*sm(.06,.12,y)},3);nr=PS.avp.sharpenNormals(nr,ADJ,NB,i=>{const y=P[i*3+1],a=sm(yH-.08,yH,y),c=1-sm(.06,.12,y);return 1.1+(.3-1.1)*a+(.4-1.1)*c*(1-a)},7)}
  /* 肌の画像を貼るため、UV の縫い目で頂点を分けた表示用の網目にする（法線は分ける前に計算して縫い目で段が出ないように） */
  /* 同じ位置に重なった頂点（網目の継ぎ目）は法線をそろえる：背中や首に出る細い横線を消す */
  {const m=new Map(),grp=[];for(let i=0;i<NB;i++){const k=Math.round(P[i*3]*2e4)+','+Math.round(P[i*3+1]*2e4)+','+Math.round(P[i*3+2]*2e4);const g=m.get(k);if(g===undefined)m.set(k,grp.push([i])-1);else grp[g].push(i)}
    for(const g of grp){if(g.length<2)continue;let x=0,y=0,z=0;for(const i of g){x+=nr[i*3];y+=nr[i*3+1];z+=nr[i*3+2]}const l=Math.hypot(x,y,z)||1;for(const i of g){nr[i*3]=x/l;nr[i*3+1]=y/l;nr[i*3+2]=z/l}}}
  if(UVX){const n=UVX.n,p2=new Float32Array(n*3),n2=new Float32Array(n*3);for(let r=0;r<n;r++){const v=UVX.rv[r]*3;p2[r*3]=P[v];p2[r*3+1]=P[v+1];p2[r*3+2]=P[v+2];n2[r*3]=nr[v];n2[r*3+1]=nr[v+1];n2[r*3+2]=nr[v+2]}return{pos:p2,nrm:n2,uv:UVX.uv,idx:UVX.tri,rv:UVX.rv}}
  return{pos:P,nrm:nr,idx:new Uint32Array(IB)}}
const UVX=(()=>{const U=PS.mhuv;if(!U)return null;const dec=(s,T)=>{const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return new T(a.buffer)};const rv=dec(U.rv,Uint16Array),uq=dec(U.uv,Uint16Array),tri=dec(U.tri,Uint16Array),uv=new Float32Array(uq.length);for(let i=0;i<uq.length;i++)uv[i]=uq[i]/65535;return{n:U.n,rv,uv,tri:new Uint32Array(tri)}})();
/* 髪：頭の皮ふのうち髪の生える範囲を少し浮かせて「短い髪」にする（女性は襟足まで長め） */
function capMesh(F,st){const X=F.mh.X,E=F.mh.eyes,ey=(E[0].c[1]+E[1].c[1])/2,ez=(E[0].c[2]+E[1].c[2])/2,ex=Math.abs(E[0].c[0]),fem=st==='buzz'?false:st==='short'?F.M.o.form!=='m':true;
  const ss=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
  const nape=st==='buzz'?.07:fem?.115:.075;
  /* 髪の生える範囲を0〜1のなめらかな値で決める（額の生え際・もみあげ・後頭部・耳は除く） */
  const mask=v=>{const x=X[v*3],y=X[v*3+1],z=X[v*3+2],dz=z-ez,ax=Math.abs(x);if(y<ey-nape-.03)return 0;
    const r=Math.max(0,ax-ex*.6),front=ss(ey+(fem?.022:.03),ey+(fem?.05:.058),y-r*r*14+Math.max(0,-dz-.03)*.5);
    const back=ss(-.045,-.075,dz)*ss(ey-nape-.012,ey-nape+.012,y);
    const side=ss(ex*1.9,ex*2.3,ax)*ss(ey-.012,ey+.018,y)*ss(.005,-.015,dz);
    const ear=ss(ex*2.2,ex*2.45,ax)*ss(ey-.06,ey-.04,y)*ss(ey+.035,ey+.015,y)*ss(-.085,-.065,dz)*ss(.02,.0,dz);
    return Math.max(front,back,side)*(1-ear)};
  const m=new Float32Array(NB);for(let i=0;i<NB;i++)m[i]=X[i*3+1]>ey-.2?mask(i):0;
  const used=new Map(),pos=[],idx=[],mm=[];for(let t=0;t<IB.length;t+=3){const a=IB[t],b=IB[t+1],c=IB[t+2];if(Math.max(m[a],m[b],m[c])<.005)continue;for(const v of [a,b,c]){if(!used.has(v)){used.set(v,pos.length/3);pos.push(X[v*3],X[v*3+1],X[v*3+2]);mm.push(m[v])}idx.push(used.get(v))}}
  const P=new Float32Array(pos),I=new Uint32Array(idx),Nn=normals(P,I,P.length/3);
  /* 範囲外は皮ふの内側に沈めるので、生え際は三角形に関係なくなめらかな線になる */
  for(let i=0;i<P.length/3;i++){const k=mm[i],y=P[i*3+1],crown=ss(ey,ey+.09,y),th=-.003+k*(st==='buzz'?.0038+crown*.0015:(.0045+crown*(fem?.009:.005)));P[i*3]+=Nn[i*3]*th;P[i*3+1]+=Nn[i*3+1]*th;P[i*3+2]+=Nn[i*3+2]*th}
  return{pos:P,nrm:normals(P,I,P.length/3),idx:I,uv:capUV(P)}}
const capUV=P=>{const n=P.length/3,uv=new Float32Array(n*2);let cz=0;for(let i=0;i<n;i++)cz+=P[i*3+2];cz/=n||1;for(let i=0;i<n;i++){uv[i*2]=(Math.atan2(P[i*3],P[i*3+2]-cz)/Math.PI+1)*8;uv[i*2+1]=P[i*3+1]*12}return uv};
/* 髪型：ボブ・ロング・ポニーテール・おだんごは、頭のまわりに「髪の面」を作る（体の距離場に沿って垂らす） */
/* 毛束の板（ヘアカード）：髪の面に沿って細い板を何層も重ねる */
function hairCards(parts0,specs){let rs=12345;const rnd=()=>(rs=(rs*16807)%2147483647)/2147483647;
  const P=[],N=[],U=[],C=[],I=[],T=[];
  for(const sp of specs){const{pos,NA,NK,ix,wrap,n,len,w,off,lay,cen,crown}=sp,ext=sp.ext||0,lift=sp.lift||0;
    const at0=(a,k,o)=>{if(wrap)a=((a%NA)+NA)%NA;else a=Math.max(0,Math.min(NA,a));k=Math.max(0,Math.min(NK,k));const a0=Math.floor(a),k0=Math.floor(k),a1=wrap?(a0+1)%NA:Math.min(NA,a0+1),k1=Math.min(NK,k0+1),fa=a-a0,fk=k-k0;
      for(let c=0;c<3;c++){const v00=pos[ix(a0,k0)*3+c],v10=pos[ix(a1,k0)*3+c],v01=pos[ix(a0,k1)*3+c],v11=pos[ix(a1,k1)*3+c];o[c]=(v00*(1-fa)+v10*fa)*(1-fk)+(v01*(1-fa)+v11*fa)*fk}return o};
    /* 面の下端より先は、最後の向きのまま少し下へ垂らして伸ばす */
    const qa=[0,0,0],qb=[0,0,0];const at=(a,k,o)=>{if(k<=NK)return at0(a,k,o);at0(a,NK,qa);at0(a,NK-1,qb);const e=k-NK;o[0]=qa[0]+(qa[0]-qb[0])*e;o[1]=qa[1]+(qa[1]-qb[1])*e-.0006*e*e;o[2]=qa[2]+(qa[2]-qb[2])*e;return o};
    const p=[0,0,0],pa=[0,0,0],pb=[0,0,0],pk=[0,0,0],pm=[0,0,0];
    const card=(a0,k0,k1,wd,L,sw,fr,ph,br,hu,cv,da,lf,thin)=>{const NS=16,base=P.length/3;let fl=0;
      for(let s=0;s<=NS;s++){const t=s/NS,k=k0+(k1-k0)*t,a=a0+da*(1-cv*Math.pow(t,1.3))+sw*Math.sin(t*fr+ph)*t;
        at(a,k,p);at(a+.6,k,pa);at(a-.6,k,pb);at(a,k+.5,pk);at(a,Math.max(0,k-.5),pm);
        let dx=pa[0]-pb[0],dy=pa[1]-pb[1],dz=pa[2]-pb[2];const dl=Math.hypot(dx,dy,dz)||1;dx/=dl;dy/=dl;dz/=dl;
        let tx=pk[0]-pm[0],ty=pk[1]-pm[1],tz=pk[2]-pm[2];let nx=dy*tz-dz*ty,ny=dz*tx-dx*tz,nz=dx*ty-dy*tx;const tl=Math.hypot(tx,ty,tz)||1;tx/=tl;ty/=tl;tz/=tl;
        let ce=cen;if(sp.tube){ce=[0,0,0];const q=[0,0,0];for(let j=0;j<6;j++){at0(j*NA/6,k,q);ce[0]+=q[0]/6;ce[1]+=q[1]/6;ce[2]+=q[2]/6}}const ox=p[0]-ce[0],oy=p[1]-ce[1],oz=p[2]-ce[2];if(nx*ox+ny*oy+nz*oz<0){nx=-nx;ny=-ny;nz=-nz;if(s===0)fl=1}let nl=Math.hypot(nx,ny,nz);if(!(nl>1e-12)){nx=ox;ny=oy;nz=oz;nl=Math.hypot(nx,ny,nz)||1;if(!(nl>1e-12)){nx=0;ny=1;nz=0;nl=1}}nx/=nl;ny/=nl;nz/=nl;
        const o=off*(.35+L)*(.45+.55*Math.min(1,t*3))+lf*Math.pow(t,2.2)+(sp.curl?sp.curl*(.5+.5*Math.sin(t*fr*1.3+ph*1.7))*Math.min(1,t*4):0),hw=wd*(thin?1:(1-.7*Math.pow(t,1.4)))*(sp.rim?.12+.88*Math.min(1,t*2.2):.5+.5*Math.min(1,t*6));
        for(const sd of[-1,1]){P.push(p[0]+nx*o+dx*hw*sd,p[1]+ny*o+dy*hw*sd,p[2]+nz*o+dz*hw*sd);T.push(tx,ty,tz);
          const mx=nx+dx*sd*.4,my=ny+dy*sd*.4,mz=nz+dz*sd*.4,ml=Math.hypot(mx,my,mz)||1;N.push(mx/ml,my/ml,mz/ml);U.push(sd<0?0:1,t);
          /* 根元は暗く、外側の層ほど明るく、毛先はわずかに明るい */
          const sh=br*(.55+.45*Math.min(1,t*3.5))*(.8+.2*L/Math.max(1,lay-1))*(1+.1*t*t);C.push(sh*(1+hu),sh,sh*(1-hu*.8))}}
      for(let s=0;s<NS;s++){const v=base+s*2;if(fl)I.push(v,v+1,v+2,v+1,v+3,v+2);else I.push(v,v+2,v+1,v+1,v+2,v+3)}};
    /* 房（クランプ）ごとに数本の毛束：根元は広がり、毛先で集まってとがる */
    const per=sp.per||6,ncl=Math.ceil(n/per);
    for(let c=0;c<ncl;c++){const ac=sp.cols?sp.cols[Math.floor(rnd()*sp.cols.length)]+rnd():rnd()*NA,L0=rnd()*lay,k0=sp.rim?NK*(1-.01+.035*Math.pow(rnd(),1.4)):(crown||0)*rnd()*NK,kl=NK*(len[0]+(len[1]-len[0])*Math.pow(rnd(),.6))+ext*NK*rnd(),
        cw=(sp.cw||1.6)*(.6+.8*rnd()),sw=(rnd()-.5)*(sp.cs||1.4),fr=sp.fr?sp.fr*(.75+.5*rnd()):1.2+rnd()*2,ph=rnd()*6.3,br=(.8+.32*rnd())*(sp.rim?.62:1),hu=(rnd()-.5)*.07,cv=.55+.4*rnd(),lf=lift*rnd()*rnd();
      for(let j=0;j<per;j++){const L=Math.min(lay-1,Math.floor(L0+rnd()*1.2)),k1=sp.rim?Math.max(0,k0-kl*(.88+.12*rnd())):sp.rel?Math.min(NK-.5,k0+kl*(.88+.12*rnd())):kl*(.88+.12*rnd());
        card(ac,k0+rnd()*NK*.02,k1,w*(.6+.6*rnd()),L,sw+(rnd()-.5)*.25,fr,ph,br*(.92+.16*rnd()),hu,cv,(rnd()-.5)*cw,lf*(.7+.6*rnd()),0)}}
    /* はね毛：細くて少し浮いた毛を少しだけ */
    for(let c=0;c<(sp.fly||0);c++){const ac=rnd()*NA;card(ac,rnd()*NK*.3,NK*(.5+.55*rnd()),w*.16,lay-1,(rnd()-.5)*4,1+rnd()*3,rnd()*6.3,1,0,0,0,.004+.012*rnd(),1)}}
  if(!P.length)return null;return{pos:new Float32Array(P),nrm:new Float32Array(N),uv:new Float32Array(U),col:new Float32Array(C),idx:new Uint32Array(I),tng:new Float32Array(T)}}
function hairShell(F,st){const X=F.mh.X,E=F.mh.eyes,ey=(E[0].c[1]+E[1].c[1])/2;
  const ss=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
  let top=-1e9,z0=1e9,z1=-1e9;for(let i=0;i<NB;i++){const y=X[i*3+1];if(y<ey-.02||Math.abs(X[i*3])>.12)continue;top=Math.max(top,y);z0=Math.min(z0,X[i*3+2]);z1=Math.max(z1,X[i*3+2])}
  const zc=(z0+z1)/2,slick=(st==='pony'||st==='bun')&&!!PS.avp,tied=st==='pony'||st==='bun'||st==='short'||st==='buzz',sh=st==='short'||st==='buzz',bz=st==='buzz',af=st==='afro',lng=st==='long',dr=st==='dread';
  const side={bob:ey-.1,long:ey-.15,pony:ey-.008,bun:ey-.008,short:ey+.005,buzz:ey+.01,afro:ey-.062,perm:ey-.115,mash:ey-.025,cpart:ey-.075,dread:ey-.035}[st],back={bob:ey-.115,long:ey-.42,pony:ey-.085,bun:ey-.085,short:ey-.095,buzz:ey-.08,afro:ey-.11,perm:ey-.16,mash:ey-.08,cpart:ey-.12,dread:ey-.1}[st];
  /* 前髪：少し斜めに流す。結ぶ髪型は前髪なし（生え際まで） */
  const bangsY=th=>af?ey+.078-.025*ss(.3,.9,Math.abs(th)):st==='mash'?ey+.014+.003*Math.cos(th*6):st==='cpart'?ey+.08-.095*ss(.03,.42,Math.abs(th)):st==='dread'?ey+.072-.03*ss(.3,.9,Math.abs(th)):sh?ey+.056-.016*ss(.3,.9,Math.abs(th))+.006*Math.tanh(th*2):slick?ey+.04-.012*ss(.3,.9,Math.abs(th))+.003*Math.exp(-th*th*60):tied?ey+.06-.022*ss(.3,.9,Math.abs(th)):ey+.03+.012*Math.tanh(th*2)+.006*(1-Math.cos(th*3));
  /* まとめ髪（CLO 風）：耳の後ろからえり足まで、頭にぴったり沿わせて下ろす */const bot0=slick?th=>{const a=Math.abs(th);return bangsY(th)+(ey+.03-bangsY(th))*ss(.6,1.2,a)+(ey-.005-(ey+.03))*ss(1.2,1.6,a)+(ey-.088-(ey-.005))*ss(1.75,2.5,a)}:th=>{const a=Math.abs(th);return bangsY(th)+(side-bangsY(th))*ss(.55,1.15,a)+(back-side)*ss(lng?2.35:1.7,lng?2.85:2.6,a)};
  const NT=144,NR=80,yTop=top+.014;
  const rAt=(th,y,off)=>{const dx=Math.sin(th),dz=Math.cos(th);let r=.3;for(;r>0;r-=.003)if(F.sample(dx*r,y,zc+dz*r)<off)break;if(r<=0)return 0;let lo=r,hi=r+.003;for(let q=0;q<5;q++){const m=(lo+hi)/2;if(F.sample(dx*m,y,zc+dz*m)<off)lo=m;else hi=m}return lo};
  /* 耳の上と後ろを通る生え際：耳を出す髪型は、耳の上で生え際を上げる（耳に髪がかぶって飛び出さないように） */
  const EB=new Float32Array(NT+1).fill(-9);if(tied){const raw=new Float32Array(NT+1).fill(-9);
    for(let a=0;a<=NT;a++){const th=-Math.PI+a/NT*2*Math.PI,at=Math.abs(th);if(at<1.05||at>(slick?1.95:2.35))continue;let rp=rAt(th,ey+.045,.002);
      for(let y=ey+.04;y>ey-.09;y-=.003){const r=rAt(th,y,.002);if(r>rp+.0045){raw[a]=y+.003;break}rp=Math.min(rp,r)}}
    for(let a=0;a<=NT;a++){let m=-9;for(let d=-6;d<=6;d++){const q=a+d;if(q<0||q>NT)continue;if(raw[q]>-9)m=Math.max(m,raw[q]+.012-.0008*Math.abs(d))}EB[a]=m}
    const E2=EB.slice();for(let a=0;a<=NT;a++){if(E2[a]<=-9)continue;let s0=0,w=0;for(let d=-5;d<=5;d++){const q=a+d;if(q<0||q>NT)continue;const wt=1-Math.abs(d)/6;s0+=(E2[q]>-9?E2[q]:E2[a]-.03)*wt;w+=wt}EB[a]=Math.max(E2[a]-.006,s0/w)}}
  const bot=th=>{const b=bot0(th),a=Math.max(0,Math.min(NT,Math.round((th+Math.PI)/(2*Math.PI)*NT)));return Math.max(b,EB[a])};
  const R=new Float32Array((NT+1)*(NR+1)),Rmin=new Float32Array((NT+1)*(NR+1)),Yv=new Float32Array((NT+1)*(NR+1)),T=new Float32Array(R.length);
  for(let a=0;a<=NT;a++){const th=-Math.PI+a/NT*2*Math.PI,b=bot(th);let rp=0;
    const AFc=ey+.025,AFV=.128,AFH=.122,ph0=0,ph1=Math.acos(Math.max(-1,Math.min(1,(b-AFc)/AFV)));
    for(let k=0;k<=NR;k++){const t=k/NR,y=af?AFc+AFV*Math.cos(ph0+(ph1-ph0)*t):yTop-(yTop-b)*Math.pow(t,1.1),crown=ss(ey+.02,top,y),off=(bz?.0028:.005)+crown*(bz?.002:sh?.005:tied?.001:.0035)+(tied?0:.003*ss(ey+.03,ey-.06,y))+(st==='perm'?.014:st==='mash'?.009:st==='dread'?.008:0);
      /* 生え際（おでこ・こめかみ）は髪の面を肌に寄せて段にしない */const offE=b>ey-.03?Math.max(.0028,off*(1-.88*ss(.72,1,t))):off;
      const r0=rAt(th,y,offE);let r=r0;if(af){/* アフロ：頭を包むふっくらした丸（中まで髪・大きすぎない） */const dy=(y-AFc)/AFV,q=1-dy*dy;r=Math.max(r0>0?r0+.012:0,q>0?AFH*Math.sqrt(q)*(1+.05*Math.abs(Math.sin(th))):0)}else if(k>0){r=Math.max(r,rp-(sh?.02:tied?.03:.003));if(!tied&&y<ey)r=Math.max(r,rp*.997)}
      /* ロングは肩から先へ広がらないように（背中に沿う幅に抑える） */
      if(lng&&y<ey-.13){const mx=.085+.01*ss(ey-.13,ey-.4,y),sx=Math.abs(Math.sin(th))*r;if(sx>mx)r=Math.max(r0,mx/Math.max(.2,Math.abs(Math.sin(th))))}
      rp=r;const v=a*(NR+1)+k;R[v]=r;Rmin[v]=r0;Yv[v]=y}}
  /* 耳などの出っぱりで髪がとがらないよう、周りの最大値で広げてからならす */
  if(!tied&&!af){const D=new Float32Array(R.length);for(let a=0;a<=NT;a++)for(let k=0;k<=NR;k++){let m=0;for(let da=-4;da<=4;da++){const aa=((a+da)%NT+NT)%NT;for(let dk=-2;dk<=2;dk++){const kk=Math.max(0,Math.min(NR,k+dk));m=Math.max(m,R[aa*(NR+1)+kk]*(1-.002*Math.abs(da)-.002*Math.abs(dk)))}}D[a*(NR+1)+k]=m}
    for(let v=0;v<R.length;v++)R[v]=Math.max(R[v],D[v]);
    /* 下のふくらみに向かってなだらかに広がるように（段にしない） */if(!tied)for(let a=0;a<=NT;a++)for(let k=NR-1;k>=0;k--){const v=a*(NR+1)+k;R[v]=Math.max(R[v],R[v+1]-.0019)}}
  /* なめらかにする（角度方向と縦方向）→ 体にめり込まないよう最小値は守る */
  for(let it=0;it<(sh?6:14);it++){for(let a=0;a<=NT;a++)for(let k=0;k<=NR;k++){const v=a*(NR+1)+k,am=((a-1+NT)%NT)*(NR+1)+k,ap=((a+1)%NT)*(NR+1)+k,km=k?v-1:v,kp=k<NR?v+1:v;T[v]=(R[v]*4+R[am]+R[ap]+R[km]+R[kp])/8}
    for(let v=0;v<R.length;v++)R[v]=Math.max(Rmin[v],T[v])}
  const pos=new Float32Array(R.length*3),uv=new Float32Array(R.length*2);
  for(let a=0;a<=NT;a++){const th=-Math.PI+a/NT*2*Math.PI,dx=Math.sin(th),dz=Math.cos(th);for(let k=0;k<=NR;k++){const v=a*(NR+1)+k,t=k/NR;let r=R[v];
      if(!tied&&!af)r=Math.max(Rmin[v]*.985,r-.007*ss(.86,1,t));else if(tied)r=Rmin[v]+(r-Rmin[v])*(.25+.75*ss(1,.88,t));/* 結ぶ・短い髪は、えり足やもみあげで頭皮に沿わせる *//* 毛先は内側に入れて厚みを見せる */
      if(af)r=Rmin[v]+(r-Rmin[v])*ss(1,.78,t);/* アフロのふちは内側へ丸めて、生え際で頭皮につなげる（中が空洞に見えない） */
      if(af||st==='perm'){/* 縮れ毛の細かいでこぼこ */const aw=a%NT,nz=Math.sin(aw*1.9+k*.7)*Math.sin(aw*.83-k*1.31+1.7)+.5*Math.sin(aw*3.7+k*2.3);r+=(af?.006*ss(1,.85,t):.0025)*nz}
      pos[v*3]=dx*r;pos[v*3+1]=Yv[v];pos[v*3+2]=zc+dz*r;uv[v*2]=a/NT*36;uv[v*2+1]=(yTop-Yv[v])*10}}
  /* 頭のてっぺんが抜けないように：頭の中心から見た向きごとに、肌（頭の点）より必ず外側に髪の面を置く（どの体型・髪型でも頭皮が見えない） */
  {const C=[0,ey-.01,zc],NTH=48,NPH=24,mx=new Float32Array(NTH*NPH),bin=(x,y,z)=>{const dx=x-C[0],dy=y-C[1],dz=z-C[2],r=Math.hypot(dx,dy,dz)||1e-9,th=Math.atan2(dx,dz),ph=Math.acos(Math.max(-1,Math.min(1,dy/r)));return[Math.min(NTH-1,Math.floor((th+Math.PI)/(2*Math.PI)*NTH)),Math.min(NPH-1,Math.floor(ph/Math.PI*NPH)),r]};
    for(let i=0;i<NB;i++){const x=X[i*3],y=X[i*3+1],z=X[i*3+2];if(y<ey-.04||Math.abs(x)>.14||z<zc-.16||z>zc+.16)continue;const [a,b,r]=bin(x,y,z);if(r>mx[b*NTH+a])mx[b*NTH+a]=r}
    const M2=new Float32Array(mx.length);for(let b=0;b<NPH;b++)for(let a=0;a<NTH;a++){let m=0;for(let db=-1;db<=1;db++)for(let da=-1;da<=1;da++){const bb=b+db,aa=(a+da+NTH)%NTH;if(bb<0||bb>=NPH)continue;m=Math.max(m,mx[bb*NTH+aa])}M2[b*NTH+a]=m}
    /* てっぺん：上の数段は、頭頂の一点から放射状に下りる形に作り直す（輪のまま開かない・段もできない） */
    const offC=bz?.003:sh||slick?.0045:.008,ray=(dx,dy,dz)=>{let r=.26;for(;r>.02;r-=.003)if(F.sample(C[0]+dx*r,C[1]+dy*r,C[2]+dz*r)<0)break;return r+.003},rad=(dx,dy,dz)=>{const [a,b]=bin(C[0]+dx,C[1]+dy,C[2]+dz);return Math.max(M2[b*NTH+a]||0,ray(dx,dy,dz))};
    if(!bz&&!af)for(let a=0;a<=NT;a++){let ks=0;for(let k=0;k<=NR;k++){if(pos[(a*(NR+1)+k)*3+1]<ey+.055){ks=k;break}}if(!ks)ks=Math.round(NR*.6);if(ks<2)continue;
      const vs=(a*(NR+1)+ks)*3,qx=pos[vs]-C[0],qy=pos[vs+1]-C[1],qz=pos[vs+2]-C[2],ql=Math.hypot(qx,qy,qz),p1=Math.acos(Math.max(-1,Math.min(1,qy/ql))),az=Math.atan2(qx,qz);
      for(let k=0;k<ks;k++){const t=k/ks,ph=p1*Math.pow(t,.85),dx=Math.sin(ph)*Math.sin(az),dy=Math.cos(ph),dz=Math.sin(ph)*Math.cos(az),need=rad(dx,dy,dz),L=Math.max(need+offC,ql*(.97+.03*t));const v=(a*(NR+1)+k)*3;pos[v]=C[0]+dx*L;pos[v+1]=C[1]+dy*L;pos[v+2]=C[2]+dz*L}}
    const capY=ey+.035;if(!bz&&!af)for(let v=0;v<R.length;v++){const y=pos[v*3+1];if(y<capY)continue;const [a,b,r]=bin(pos[v*3],y,pos[v*3+2]);let need=M2[b*NTH+a];if(!need){const L=r||1;need=ray((pos[v*3]-C[0])/L,(y-C[1])/L,(pos[v*3+2]-C[2])/L)}const want=need+(bz?.003:sh||slick?.0045:.008)*ss(capY,capY+.03,y);if(r<want){const k=want/r;pos[v*3]=C[0]+(pos[v*3]-C[0])*k;pos[v*3+1]=C[1]+(y-C[1])*k;pos[v*3+2]=C[2]+(pos[v*3+2]-C[2])*k}}}
  const idx=[];for(let a=0;a<NT;a++)for(let k=0;k<NR;k++){const v=a*(NR+1)+k,w=(a+1)*(NR+1)+k;idx.push(v,w,v+1,v+1,w,w+1)}
  const parts=[{pos,idx:new Uint32Array(idx),uv}];
  /* おでこ・こめかみの生え際の列（ここから細い毛を生やす） */const FC=[];for(let a=0;a<NT;a++){const th=-Math.PI+a/NT*2*Math.PI;if(Math.abs(th)<1.35&&bot(th)>ey-.035)FC.push(a)}
  const cen=[0,ey-.03,zc],specs=bz?[]:af?[{pos,NA:NT,NK:NR,ix:(a,k)=>a*(NR+1)+k,wrap:true,n:9000,len:[.05,.12],ext:0,lift:.003,fly:80,per:3,cw:3,cs:3.5,fr:16,curl:.006,w:.0065,off:.003,lay:3,cen,crown:1}]:dr?[{pos,NA:NT,NK:NR,ix:(a,k)=>a*(NR+1)+k,wrap:true,n:1600,len:[.85,1],ext:0,lift:.002,fly:0,per:6,cw:1,w:.005,off:.0018,lay:3,cen,crown:.06}]:st==='perm'?[{pos,NA:NT,NK:NR,ix:(a,k)=>a*(NR+1)+k,wrap:true,n:3800,len:[.75,1],ext:.05,lift:.006,fly:30,per:6,cw:2,cs:2.2,fr:9,curl:.004,w:.0058,off:.0026,lay:3,cen,crown:.06},{pos,NA:NT,NK:NR,ix:(a,k)=>a*(NR+1)+k,wrap:true,n:1600,len:[.1,.26],rel:true,ext:0,lift:.002,fly:0,per:6,cw:2,cs:2.2,fr:9,curl:.003,w:.0052,off:.004,lay:3,cen,crown:0}]:[{pos,NA:NT,NK:NR,ix:(a,k)=>a*(NR+1)+k,wrap:true,n:sh?2600:lng?6500:5200,len:sh?[.5,.8]:[.8,1],ext:sh||tied?0:lng?.04:.05,lift:sh?.002:tied?.002:.006,fly:sh?6:18,per:8,cw:1.5,w:sh?.0034:.0042,off:sh?.0015:.0022,lay:3,cen,crown:sh?.3:.06}].concat(!bz&&FC.length?[{pos,NA:NT,NK:NR,ix:(a,k)=>a*(NR+1)+k,wrap:true,cols:FC,rim:true,n:sh||tied?2600:1400,len:[.08,.22],ext:0,lift:0,fly:0,per:3,cw:.8,cs:.8,w:.0024,off:.0007,lay:1,cen,crown:0}]:[]).concat(!bz?[{pos,NA:NT,NK:NR,ix:(a,k)=>a*(NR+1)+k,wrap:true,n:sh?1200:1800,len:[.1,.26],rel:true,ext:0,lift:.001,fly:0,per:6,cw:1.2,w:sh?.0036:.0046,off:sh?.0022:.003,lay:3,cen,crown:0}]:[]).concat(sh&&!bz?[{pos,NA:NT,NK:NR,ix:(a,k)=>a*(NR+1)+k,wrap:true,n:4200,len:[.14,.28],rel:true,ext:0,lift:.002,fly:0,per:6,cw:1.5,w:.0042,off:.0026,lay:3,cen,crown:.88}]:[]);
  /* ドレッド：太い縄状の束を頭皮から下ろす（体にめり込まないように外へ逃がす） */
  if(dr){let rs=11;const rnd=()=>{rs=(rs*16807)%2147483647;return rs/2147483647},tp=[],tu=[],ti=[],NC=7;
    for(let d=0;d<170;d++){const a=Math.floor(rnd()*NT),th=-Math.PI+a/NT*2*Math.PI,at=Math.abs(th);if(at<.75)continue;
      const k0=Math.floor(NR*(at>2.2?.05+.5*rnd():.15+.5*rnd())),path=[];
      for(let k=k0;k<=NR;k+=2){const v=(a*(NR+1)+k)*3,hx=pos[v],hz=pos[v+2]-zc,hl=Math.hypot(hx,hz)||1;path.push([hx+hx/hl*.006,pos[v+1],pos[v+2]+hz/hl*.006])}
      const last=path[path.length-1],endY=(at>2.2?ey-.36:at>1.6?ey-.27:ey-.17)-.05*rnd();let [x,y,z]=last;const ox=Math.sin(th),oz=Math.cos(th),sway=(rnd()-.5)*.02,pz=at>1.6?-1:1;
      for(let q=0;y>endY&&q<80;q++){y-=.012;x+=ox*.0006+sway*.05;z+=oz*.0006;for(let w=0;w<30&&F.sample(x,y,z)<.014;w++){if(y<ey-.15&&at<2.4){z+=pz*.003;x+=ox*.0008}else{x+=ox*.003;z+=oz*.003}}path.push([x,y,z])}
      const base=tp.length/3,rad=.0062+.002*rnd(),NS=path.length;
      for(let i=0;i<NS;i++){const p=path[i],n=path[Math.min(NS-1,i+1)],pr=path[Math.max(0,i-1)];let tx=n[0]-pr[0],ty=n[1]-pr[1],tz=n[2]-pr[2];const tl=Math.hypot(tx,ty,tz)||1;tx/=tl;ty/=tl;tz/=tl;
        let ux=ty*oz-tz*0,uy=tz*ox-tx*oz,uz=tx*0-ty*ox;const ul=Math.hypot(ux,uy,uz)||1;ux/=ul;uy/=ul;uz/=ul;const vx=ty*uz-tz*uy,vy=tz*ux-tx*uz,vz=tx*uy-ty*ux;
        const tt=i/(NS-1),rr=rad*(1-.35*Math.pow(tt,3))*(.85+.15*Math.sin(i*2.1+d))*(i===0?.6:1);
        for(let j=0;j<=NC;j++){const an=j/NC*2*Math.PI,c=Math.cos(an),s2=Math.sin(an);tp.push(p[0]+(ux*c+vx*s2)*rr,p[1]+(uy*c+vy*s2)*rr,p[2]+(uz*c+vz*s2)*rr);tu.push(j/NC*2,i*.35)}}
      for(let i=0;i<NS-1;i++)for(let j=0;j<NC;j++){const v=base+i*(NC+1)+j,w=v+NC+1;ti.push(v,w,v+1,v+1,w,w+1)}}
    parts.push({pos:new Float32Array(tp),idx:new Uint32Array(ti),uv:new Float32Array(tu)})}
  /* ポニーテール・おだんご：根元は髪の面の少し内側から出す */
  if(st==='pony'||st==='bun'){const cy=st==='pony'?ey+.035:slick?ey-.045:ey+.08,ar=Math.round(NT/2),kk=(()=>{let best=0,bd=1e9;for(let k=0;k<=NR;k++){const d=Math.abs(Yv[ar*(NR+1)+k]-cy);if(d<bd){bd=d;best=k}}return best})(),rr=R[ar*(NR+1)+kk],P0=[0,cy,zc-rr];
    if(st==='pony'){const NS=30,NC=20,tp=[],tu=[],ti=[];let pz=P0[2]+.012;
      for(let k=0;k<=NS;k++){const t=k/NS,y=P0[1]-.012-t*.3,rad=.026*(1-.7*t)*(.55+.45*ss(0,.12,t)),bulge=.012*Math.sin(Math.min(1,t*2.2)*Math.PI*.5);
        let z=P0[2]+.012-.03*ss(0,.2,t)-bulge+.01*t;const cl=(rad+.005)*ss(.08,.3,t)-.004;for(let q=0;q<25&&F.sample(0,y,z)<cl;q++)z-=.003;if(k>0)z=Math.min(z,pz+.008);pz=z;
        for(let j=0;j<=NC;j++){const an=j/NC*2*Math.PI;tp.push(Math.cos(an)*rad,y,z+Math.sin(an)*rad*.8);tu.push(j/NC*6,t*5)}}
      for(let k=0;k<NS;k++)for(let j=0;j<NC;j++){const v=k*(NC+1)+j,w=v+NC+1;ti.push(v,v+1,w,v+1,w+1,w)}parts.push({pos:new Float32Array(tp),idx:new Uint32Array(ti),uv:new Float32Array(tu)});specs.push({pos:new Float32Array(tp),NA:NC,NK:NS,ix:(j,k)=>k*(NC+1)+j,wrap:true,n:360,len:[.75,1],ext:.04,lift:.006,fly:8,per:6,cw:2,w:.007,off:.0018,lay:3,cen:[0,0,0],tube:true})}
    else{const g=[],gi=[],gu=[],Rb=.034,c=[0,cy,P0[2]-Rb*.45],NA=28,NB2=18;for(let i=0;i<=NB2;i++){const ph=i/NB2*Math.PI;for(let j=0;j<=NA;j++){const an=j/NA*2*Math.PI,w=1+.04*Math.sin(an*5+ph*3);g.push(c[0]+Math.sin(ph)*Math.cos(an)*Rb*w,c[1]+Math.cos(ph)*Rb*.82,c[2]+Math.sin(ph)*Math.sin(an)*Rb*.88*w);gu.push(j/NA*8+i*.3,i/NB2*3)}}
      for(let i=0;i<NB2;i++)for(let j=0;j<NA;j++){const v=i*(NA+1)+j,w=v+NA+1;gi.push(v,w,v+1,v+1,w,w+1)}parts.push({pos:new Float32Array(g),idx:new Uint32Array(gi),uv:new Float32Array(gu)})}}
  let nv=0,ni=0;for(const q of parts){nv+=q.pos.length/3;ni+=q.idx.length}const P=new Float32Array(nv*3),U=new Float32Array(nv*2),I=new Uint32Array(ni);let ov=0,oi=0;
  for(const q of parts){P.set(q.pos,ov*3);U.set(q.uv,ov*2);for(let i=0;i<q.idx.length;i++)I[oi+i]=q.idx[i]+ov;ov+=q.pos.length/3;oi+=q.idx.length}
  const NM=normals(P,I,nv);/* 後ろの継ぎ目（一周のつなぎ目）で線が見えないよう、法線をそろえる */for(let k=0;k<=NR;k++){const i0=k*3,i1=(NT*(NR+1)+k)*3;let x=NM[i0]+NM[i1],y=NM[i0+1]+NM[i1+1],z=NM[i0+2]+NM[i1+2];const l=Math.hypot(x,y,z)||1;NM[i0]=NM[i1]=x/l;NM[i0+1]=NM[i1+1]=y/l;NM[i0+2]=NM[i1+2]=z/l}
  /* 生え際（面の下のふち）ほど毛がまばらになるよう、ふちからの近さを持たせる（表示で点々に抜く） */const CUT=new Float32Array(nv);for(let v=0;v<R.length;v++){const t=(v%(NR+1))/NR;CUT[v]=ss(bz?.8:.86,1,t)}if(slick)CUT.fill(0);
  return{pos:P,nrm:NM,idx:I,uv:U,cut:CUT,shell:true,cards:hairCards(parts,specs)}}
/* ===== 頭皮から1本ずつ生やす髪（マーベラスなどと同じ考え方）=====
   1) 頭皮の上に毛根を置く（生え際：おでこ・もみあげ・耳の上と後ろ・うなじ。耳はよける）
   2) つむじから流れる向き（分け目・結ぶ髪型は別の流れ）に毛を伸ばす
   3) 毛は頭の形に沿って寝て、重力で落ち、頭や耳にめり込まない。髪型ごとの長さで切りそろえる
   4) 上の方から生えた毛ほど外側に重なる → 自然なボリューム */
/* 毛の束で作る髪型（ほかは CLO 風のなめらかな髪の面で作る） */const STRAND={twoblock:1,short:1};
function hairStrands(F,st){const X=F.mh.X,E=F.mh.eyes,ey=(E[0].c[1]+E[1].c[1])/2;
  const ss=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)},mix=(a,b,t)=>a+(b-a)*t;
  let top=-1e9,z0=1e9,z1=-1e9;for(let i=0;i<NB;i++){const y=X[i*3+1];if(y<ey-.02||Math.abs(X[i*3])>.12)continue;top=Math.max(top,y);z0=Math.min(z0,X[i*3+2]);z1=Math.max(z1,X[i*3+2])}
  const zc=(z0+z1)/2,C=[0,ey-.01,zc],S=(x,y,z)=>F.sample(x,y,z);
  let rs=7;const rnd=()=>{rs=(rs*16807)%2147483647;return rs/2147483647};
  const nrm=v=>{const l=Math.hypot(v[0],v[1],v[2])||1;return[v[0]/l,v[1]/l,v[2]/l]},add=(a,b,k)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const grad=p=>{const h=.0015;return nrm([S(p[0]+h,p[1],p[2])-S(p[0]-h,p[1],p[2]),S(p[0],p[1]+h,p[2])-S(p[0],p[1]-h,p[2]),S(p[0],p[1],p[2]+h)-S(p[0],p[1],p[2]-h)])};
  const ray=d=>{let r=.26;for(;r>.02;r-=.002)if(S(C[0]+d[0]*r,C[1]+d[1]*r,C[2]+d[2]*r)<0)break;let lo=r,hi=r+.002;for(let q=0;q<6;q++){const m=(lo+hi)/2;if(S(C[0]+d[0]*m,C[1]+d[1]*m,C[2]+d[2]*m)<0)lo=m;else hi=m}return lo};
  const thOf=p=>Math.atan2(p[0],p[2]-zc);
  /* 耳の上端（角度ごと）：耳の上と後ろを生え際が通るように */
  const NA=144,ear=new Float32Array(NA+1).fill(-9);{const rAt=(th,y)=>{const dx=Math.sin(th),dz=Math.cos(th);let r=.3;for(;r>0;r-=.003)if(S(dx*r,y,zc+dz*r)<.002)break;return r};
    const raw=new Float32Array(NA+1).fill(-9);for(let a=0;a<=NA;a++){const th=-Math.PI+a/NA*2*Math.PI,at=Math.abs(th);if(at<1.05||at>2.35)continue;let rp=rAt(th,ey+.045);for(let y=ey+.04;y>ey-.09;y-=.003){const r=rAt(th,y);if(r>rp+.0045){raw[a]=y+.003;break}rp=Math.min(rp,r)}}
    for(let a=0;a<=NA;a++){let m=-9;for(let d=-7;d<=7;d++){const q=a+d;if(q<0||q>NA)continue;if(raw[q]>-9)m=Math.max(m,raw[q]+.01-.0009*Math.abs(d))}ear[a]=m}}
  const earAt=th=>ear[Math.max(0,Math.min(NA,Math.round((th+Math.PI)/(2*Math.PI)*NA)))];
  /* 生え際（角度ごとの高さ）：おでこ → こめかみ → もみあげ → 耳の上・後ろ → うなじ */
  const HL=th=>{const at=Math.abs(th);let b=ey+.07-.012*ss(.2,.55,at);b=mix(b,ey-.03,ss(.62,1.06,at));b=mix(b,ey-.092,ss(2.15,2.75,at));const e=earAt(th);return e>-9?Math.max(b,e):b};
  const tied=st==='pony'||st==='bun',sh=st==='short',tb=st==='twoblock';
  /* ツーブロック：横と後ろの下は刈り上げ、上は長めに残して横へ流す（分け目は左寄り） */const blockY=th=>{const at=Math.abs(th);return mix(ey+.05,ey+.032,ss(1.2,2.7,at))},PART=.028;
  const P={twoblock:{n:7400,len:[.055,.085],vol:.007,grav:.1,w:.0042},short:{n:5600,len:[.03,.055],vol:.004,grav:.05,w:.0042},mash:{n:6200,len:[.12,.2],vol:.008,grav:.45,w:.0045},cpart:{n:6200,len:[.2,.26],vol:.008,grav:.6,w:.0045},bob:{n:6500,len:[.2,.28],vol:.008,grav:.6,w:.0046},
    long:{n:7200,len:[.5,.62],vol:.008,grav:.85,w:.0048},perm:{n:5600,len:[.2,.3],vol:.016,grav:.5,w:.005,curl:.007},pony:{n:5600,len:[.25,.3],vol:.0025,grav:.2,w:.0042},bun:{n:5200,len:[.25,.3],vol:.0025,grav:.2,w:.0042}}[st];
  /* 切りそろえる高さ（前髪・横・後ろ） */
  const cut={twoblock:null,short:null,mash:[ey+.012,ey-.03,ey-.075],cpart:[ey-.085,ey-.095,ey-.125],bob:[ey+.02,ey-.105,ey-.115],long:[ey+.02,ey-.42,ey-.45],perm:[ey+.0,ey-.16,ey-.17],pony:null,bun:null}[st];
  const cutY=th=>{if(!cut)return -9;const at=Math.abs(th);return mix(mix(cut[0],cut[1],ss(.5,1.05,at)),cut[2],ss(1.7,2.6,at))};
  const dirOf=(az,ph)=>[Math.sin(ph)*Math.sin(az),Math.cos(ph),Math.sin(ph)*Math.cos(az)];
  const Wd=dirOf(Math.PI*.98,.45),W=add(C,Wd,ray(Wd));/* つむじ（頭頂のやや後ろ） */
  const TP=tied?(()=>{const d=nrm(st==='pony'?[0,.35,-1]:[0,1,-.55]);return add(C,d,ray(d)+.012)})():null;
  /* 毛根 */const roots=[];let tries=0;const cmax=Math.cos(2.25);
  while(roots.length<P.n&&tries<P.n*6){tries++;const az=(rnd()*2-1)*Math.PI,cz=cmax+(1-cmax)*rnd(),ph=Math.acos(cz),d=dirOf(az,ph),r=ray(d),p=add(C,d,r);if(r<.04)continue;const th=thOf(p),hl=HL(th);if(p[1]<hl)continue;
    /* 生え際の近くは少しまばらに（やわらかい生え際） */const dh=p[1]-hl;if(dh<.006&&rnd()>.35+dh/.006*.65)continue;roots.push({p,th,dep:Math.max(0,Math.min(1,(p[1]-hl)/Math.max(.02,top-hl)))})}
  const strands=[],down=[0,-1,0];
  for(const R of roots){const n0=grad(R.p);let flow;
    if(tied)flow=nrm(add(TP,R.p,-1));
    else if(st==='cpart'&&Math.abs(R.th)<1.3){const sx=R.p[0]>=0?1:-1;flow=nrm([sx*(1-ss(.0,.012,Math.abs(R.p[0]))*.0+1)*.8,-.6,R.th>-1.6&&R.th<1.6?.15:-.4])}
    else if(tb){const inB=Math.abs(R.th)>.85&&R.p[1]<blockY(R.th);R.blk=inB;if(inB)flow=nrm(add(R.p,W,-1));else{const sx=R.p[0]>PART?1:-1,fr=ss(.9,.2,Math.abs(R.th));/* 分け目から外へ、前は斜めに上げて横へ */flow=nrm([sx*(.85+.4*fr),.15+.35*fr,-.55+.75*fr])}}
    else if(sh&&Math.abs(R.th)<1.0){/* ショートの前：生え際から上・後ろへ流す（おでこから生えているのが見える） */const bk=nrm(add(W,R.p,-1)),fw=nrm(add(R.p,W,-1)),k=ss(1.0,.55,Math.abs(R.th));flow=nrm(add(fw,add(bk,fw,-1),k*.85))}
    else flow=nrm(add(R.p,W,-1));
    /* 頭皮の接平面へ */let d=nrm(add(flow,n0,-dot(flow,n0)));if(!(Math.abs(d[0])+Math.abs(d[1])+Math.abs(d[2])>1e-6))d=[0,-1,0];
    /* 頭皮に沿わせる（浮かせない） */const lift=(tied?.03:sh?.2:tb?(R.blk?.45:.25):.1)*(.6+.8*rnd());d=nrm(add(d,n0,lift));
    const L=tb&&R.blk?.006+.004*rnd():(P.len[0]+(P.len[1]-P.len[0])*rnd())*(tb?mix(1,.45,ss(1.5,2.6,Math.abs(R.th))):1),seg=sh||tb?.004:.006,offT=.0028+P.vol*.55*R.dep*(.75+.5*rnd()),cj=(rnd()-.5)*.008,ph=rnd()*6.3;
    let p=add(R.p,n0,.0012),s=0,tied2=false,far=false;const pts=[p];
    while(s<L&&pts.length<160){const gk=P.grav*ss(0,.05,s)*.35;d=nrm(add(d,down,gk));if(tied)d=nrm(add(d,nrm(add(TP,p,-1)),.35));
      if(st==='cpart'&&Math.abs(R.th)<1.3&&p[1]>ey-.06)d=nrm(add(d,[R.p[0]>=0?1:-1,0,-.15],.6));
      if(p[1]<ey-.09&&Math.abs(p[0])>.055)d=nrm(add(d,[0,0,p[2]>zc+.01?1:-1],.35));/* 肩の手前で前か後ろへ分かれて落ちる */
      if(P.curl){const sd=nrm(cross(d,grad(p)));d=nrm(add(d,sd,Math.sin(s*90+ph)*.45))}
      const q=add(p,d,seg);let dist=S(q[0],q[1],q[2]);const g=grad(q);
      if(dist<offT){const k=offT-dist;q[0]+=g[0]*k;q[1]+=g[1]*k;q[2]+=g[2]*k;/* 肩に乗った毛は前か後ろへすべり落ちる */if(q[1]<ey-.14&&g[1]>.45){const zb=q[2]<zc+.03?-1:1;d=nrm(add(d,[0,0,zb],.9))}}
      else if(q[1]>ey-.03&&dist<offT+.03){const k=(dist-offT)*.55;q[0]-=g[0]*k;q[1]-=g[1]*k;q[2]-=g[2]*k}
      else if(q[1]<ey-.12&&dist>offT+.03&&Math.abs(g[2])>.6){/* 肩より下：背中・胸から大きく離れた毛だけ、前後方向に体へ寄せる（横には広げない） */const k=Math.min(seg*.6,(dist-offT-.03)*.3);q[2]-=g[2]*k}
      d=nrm(add(q,p,-1));p=q;pts.push(p);s+=seg;
      if(cut&&p[1]<cutY(thOf(p))+cj)break;if(sh&&p[1]<HL(thOf(p))-.01+cj*.5)break;if(!tied&&S(p[0],p[1],p[2])>(p[1]>ey-.07?.035:.13)){far=true;break}/* 頭の上で浮いた毛だけ捨てる（背中・肩へ垂れる長い毛は残す） */if(tied&&Math.hypot(p[0]-TP[0],p[1]-TP[1],p[2]-TP[2])<.014){tied2=true;break}}
    /* ポニーテール：結び目から下へ束になって落ちる */
    if(tied2&&st==='pony'){const an=rnd()*6.283,rr=Math.sqrt(rnd()),Lt=.24+.08*rnd();for(let u=.03;u<=1;u+=.035){const y=TP[1]-u*Lt,rad=.02*(1-.55*u)*(.6+.4*Math.min(1,u*6));let z=TP[2]-.012-.035*Math.sin(Math.min(1,u*1.6)*Math.PI*.5)+.012*u;
        const c=[Math.cos(an)*rad*rr,y,z+Math.sin(an)*rad*rr*.8];for(let w=0;w<20&&S(c[0],c[1],c[2])<.012;w++)c[2]-=.003;pts.push(c)}}
    if(far||R.blk)continue;/* 刈り上げ部分は下地（短い毛の色）だけで見せる：短い板が灰色のうろこに見えないように */if(pts.length>=3)strands.push({pts,w:P.w*(.75+.5*rnd()),br:.78+.32*rnd(),hu:(rnd()-.5)*.06})}
  /* 束にまとめる（マーベラスなどの「クランプ」と同じ考え）：近くの毛根の毛を1本の「芯」の毛に寄せ、毛先ほど強く集める → 毛束がはっきり見える。
     そのあと頭にめり込んだ所は外へ戻す */
  if(PS.avp&&PS.avp.clump)PS.avp.clump(strands,{S,grad,st,tied,sh,tb,offMin:.0025,rnd});
  /* 毛のリボン（毛束カード）にする */const Pp=[],Nn=[],Uu=[],Cc=[],Ii=[],Tt=[];
  for(const sd of strands){const pts=sd.pts,m=pts.length,base=Pp.length/3;
    for(let i=0;i<m;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(m-1,i+1)],t=nrm(add(b,a,-1)),o=nrm(add(pts[i],C,-1)),sv=nrm(cross(t,o)),nn=nrm(cross(sv,t)),f=i/(m-1),hw=sd.w*(1-(sd.ao?.88:.65)*Math.pow(f,1.4))*(.45+.55*Math.min(1,f*5))/2;
      for(const sg of [-1,1]){Pp.push(pts[i][0]+sv[0]*hw*sg,pts[i][1]+sv[1]*hw*sg,pts[i][2]+sv[2]*hw*sg);Nn.push(nn[0],nn[1],nn[2]);Tt.push(t[0],t[1],t[2]);Uu.push(sg<0?0:1,f);
        const sh2=sd.br*(.5+.5*Math.min(1,f*3.5))*(sd.ao?sd.ao[i]:1);Cc.push(sh2*(1+sd.hu),sh2,sh2*(1-sd.hu*.8))}}
    for(let i=0;i<m-1;i++){const v=base+i*2;Ii.push(v,v+2,v+1,v+1,v+2,v+3)}}
  const cards={pos:new Float32Array(Pp),nrm:new Float32Array(Nn),uv:new Float32Array(Uu),col:new Float32Array(Cc),idx:new Uint32Array(Ii),tng:new Float32Array(Tt)};
  /* 下地：頭皮にぴったりの暗い面（すき間から肌が見えないように）＋おだんご */
  const cap=hairShell(F,'buzz');let pos=cap.pos,idx=cap.idx,uv=cap.uv;
  /* 下地は頭皮すれすれに（毛より内側に置いて、毛が下地に埋もれて見えなくならないように） */for(let v=0;v<pos.length;v+=3){const q=[pos[v],pos[v+1],pos[v+2]],d=S(q[0],q[1],q[2]),want=.0016;if(d>want){const g=grad(q);pos[v]-=g[0]*(d-want);pos[v+1]-=g[1]*(d-want);pos[v+2]-=g[2]*(d-want)}}
  if(st==='bun'){const g=[],gi=[],gu=[],Rb=.034,c=[TP[0],TP[1]+.012,TP[2]-.01],NA2=28,NB2=18;for(let i=0;i<=NB2;i++){const ph=i/NB2*Math.PI;for(let j=0;j<=NA2;j++){const an=j/NA2*2*Math.PI,w=1+.04*Math.sin(an*5+ph*3);g.push(c[0]+Math.sin(ph)*Math.cos(an)*Rb*w,c[1]+Math.cos(ph)*Rb*.82,c[2]+Math.sin(ph)*Math.sin(an)*Rb*.88*w);gu.push(j/NA2*8+i*.3,i/NB2*3)}}
    for(let i=0;i<NB2;i++)for(let j=0;j<NA2;j++){const v=i*(NA2+1)+j,w=v+NA2+1;gi.push(v,w,v+1,v+1,w,w+1)}const nv=pos.length/3,P2=new Float32Array(pos.length+g.length);P2.set(pos);P2.set(g,pos.length);const I2=new Uint32Array(idx.length+gi.length);I2.set(idx);for(let k=0;k<gi.length;k++)I2[idx.length+k]=gi[k]+nv;const U2=new Float32Array(uv.length+gu.length);U2.set(uv);U2.set(gu,uv.length);pos=P2;idx=I2;uv=U2}
  const CUT=new Float32Array(pos.length/3);CUT.set(cap.cut.subarray(0,Math.min(cap.cut.length,CUT.length)));
  return{pos,nrm:normals(pos,idx,pos.length/3),idx,uv,cut:CUT,shell:true,cards}}
function hairMesh(F){if(!F.mh)return null;const st=F.M.o.hair||(F.M.o.form==='m'?'twoblock':'bun');if(st==='none')return null;
  /* CLO のような髪：なめらかな髪の面（形はくずれない）に、毛の筋とツヤを描く。毛先は櫛状に抜いて軽く見せる */
  if(PS.avp&&['bob','long','perm','mash','cpart','bun','pony'].includes(st)){try{const h=hairShell(F,st);h.cards=null;h.shellOnly=true;const n=h.pos.length/3,T=new Float32Array(n*3),P=h.pos,NR=80,NT=144,G=(NT+1)*(NR+1);
      /* 頭頂の段（粗いマスで押し出した跡）をならす：上の部分だけ格子でなめらかにし、頭にめり込んだら外へ戻す */
      {const E=F.mh.eyes,ey=(E[0].c[1]+E[1].c[1])/2;let cz=0,cn=0;for(let v=0;v<G;v++)if(P[v*3+1]>ey){cz+=P[v*3+2];cn++}cz/=cn||1;const Q=new Float32Array(G*3),wt=v=>{const y=P[v*3+1];const t=Math.max(0,Math.min(1,(y-(ey-.05))/.12));return t*t*(3-2*t)};
        for(let it=0;it<36;it++){for(let a=0;a<=NT;a++)for(let k=0;k<=NR;k++){const v=a*(NR+1)+k,w=wt(v);if(!w||k===0){Q[v*3]=P[v*3];Q[v*3+1]=P[v*3+1];Q[v*3+2]=P[v*3+2];continue}const am=((a-1+NT)%NT)*(NR+1)+k,ap=((a+1)%NT)*(NR+1)+k,km=v-1,kp=k<NR?v+1:v;
            for(let c=0;c<3;c++){const m=(P[am*3+c]+P[ap*3+c]+P[km*3+c]+P[kp*3+c])/4;Q[v*3+c]=P[v*3+c]+(m-P[v*3+c])*.6*w}}
          for(let a=0;a<=NT;a++)for(let k=0;k<=NR;k++){const v=a*(NR+1)+k,s=(a===NT?0:a)*(NR+1)+k;P[v*3]=Q[s*3];P[v*3+1]=Q[s*3+1];P[v*3+2]=Q[s*3+2]}
          if(it%6===5)for(let v=0;v<G;v++){if(P[v*3+1]<ey)continue;let x=P[v*3],y=P[v*3+1],z=P[v*3+2];const dx=x,dy=y-(ey-.01),dz=z-cz,l=Math.hypot(dx,dy,dz)||1,need=(st==='bun'||st==='pony'?.0035:.007)*Math.min(1,(y-ey)/.07);for(let q=0;q<12&&F.sample(x,y,z)<need;q++){x+=dx/l*.002;y+=dy/l*.002;z+=dz/l*.002}P[v*3]=x;P[v*3+1]=y;P[v*3+2]=z}}
        h.nrm=normals(P,h.idx,n)}
      for(let v=0;v<n;v++){let tx=0,ty=-1,tz=0;if(v<G){const k=v%(NR+1),a=v+(k<NR?1:0),b=v-(k>0?1:0);tx=P[a*3]-P[b*3];ty=P[a*3+1]-P[b*3+1];tz=P[a*3+2]-P[b*3+2];const l=Math.hypot(tx,ty,tz)||1;tx/=l;ty/=l;tz/=l}T[v*3]=tx;T[v*3+1]=ty;T[v*3+2]=tz}
      h.tng=T;return h}catch(e){console.error(e)}}if(STRAND[st]){try{return hairStrands(F,st)}catch(e){console.error(e)}}return hairShell(F,st)}
Object.assign(PS.body,{bake,mesh,hairMesh,real:true,preview:o=>{o=Object.assign({},PS.body.DEF,o);if(o.model==='simple')return null;const R=build(o);return{mh:R,M:R.M}}});
})();
