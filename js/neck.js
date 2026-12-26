/* 首のつなぎ：体の首の根もとと、スキャン顔のあごの下・うなじの間を、1枚のなめらかな皮ふでつなぐ。
   - 体とスキャンを、首の軸のまわりの角度ごとに縦に切って断面の線を求める
   - 肩〜首〜あごの下までの断面を1本の線にして、曲がり方がいちばんなだらかになる線（平滑化スプライン）を求めるので、段差・すき間・折れ線ができない
   - 顔側の首のふち（スキャンの切り口の広がり）も同じ線にそろえて動かす
   - 体側は体の三角形の上の点、顔側は顔の上の点として覚えておき、歩く・ポーズの時は毎回そこから作り直す */
(()=>{
window.PS=window.PS||{};
/* NV＝つなぎの皮ふの縦の分割（切り口まで）、NH＝顔側へなじませる分、NP＝動かす時に向きをそろえる顔側の行 */
const NA=128,NV=42,NH=16,NP=5,LAM=150,TAU=Math.PI*2;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const angIx=(x,z)=>((Math.atan2(z,x)/TAU+1)%1)*NA;
const at=(T,f)=>{const i=Math.floor(f),t=f-i;return T[(i%NA+NA)%NA]*(1-t)+T[((i+1)%NA+NA)%NA]*t};
/* 角度の輪にそってならす */
const smooth=(T,n)=>{let A=Float64Array.from(T);for(let k=0;k<n;k++){const B=new Float64Array(NA);for(let a=0;a<NA;a++)B[a]=(A[(a+NA-1)%NA]+2*A[a]+A[(a+1)%NA])/4;A=B}return A};
const ringMax=(T,w)=>{const B=new Float64Array(NA);for(let a=0;a<NA;a++){let m=-1e9;for(let d=-w;d<=w;d++)m=Math.max(m,T[(a+d+NA)%NA]);B[a]=m}return B};

/* 角度ごとの断面：[端1の頂点a,b,割合, 端2の頂点a,b,割合, r1,y1, r2,y2] の並び */
function slice(P,I,ax,az,use){const S=Array.from({length:NA},()=>[]);
  for(let t=0;t<I.length;t+=3){const T=[I[t],I[t+1],I[t+2]];if(!use(T[0],T[1],T[2]))continue;
    const X=T.map(v=>P[v*3]-ax),Z=T.map(v=>P[v*3+2]-az),f0=angIx(X[0],Z[0]);let lo=0,hi=0;
    for(let k=1;k<3;k++){let d=angIx(X[k],Z[k])-f0;if(d>NA/2)d-=NA;if(d<-NA/2)d+=NA;lo=Math.min(lo,d);hi=Math.max(hi,d)}
    if(hi-lo>NA/2)continue;
    for(let a=Math.ceil(f0+lo);a<=f0+hi;a++){const w=a/NA*TAU,c=Math.cos(w),s=Math.sin(w),e=[];
      for(let k=0;k<3&&e.length<2;k++){const j=(k+1)%3,s0=-X[k]*s+Z[k]*c,s1=-X[j]*s+Z[j]*c;if((s0<0)===(s1<0))continue;const q=s0/(s0-s1),r0=X[k]*c+Z[k]*s,r1=X[j]*c+Z[j]*s;e.push([T[k],T[j],q,r0+(r1-r0)*q,P[T[k]*3+1]+(P[T[j]*3+1]-P[T[k]*3+1])*q])}
      if(e.length===2&&e[0][3]>0&&e[1][3]>0)S[(a%NA+NA)%NA].push(e)}}
  return S}
/* 断面の上で、値 h がちょうど L になる点（いちばん内側＝首の表面）を、頂点4つの重みで返す */
function onLevel(seg,h,L){let best=null;for(const [e,g] of seg){const h0=h[e[0]]+(h[e[1]]-h[e[0]])*e[2],h1=h[g[0]]+(h[g[1]]-h[g[0]])*g[2];if((h0<L)===(h1<L))continue;const q=(L-h0)/(h1-h0),r=e[3]+(g[3]-e[3])*q;
    if(!best||r<best.r)best={r,y:e[4]+(g[4]-e[4])*q,i:[e[0],e[1],g[0],g[1]],w:[(1-q)*(1-e[2]),(1-q)*e[2],q*(1-g[2]),q*g[2]]}}
  return best}
/* 見つからなかった角度は、いちばん近い角度の点で補う */
function fill(L){const o=L.slice();let any=false;for(let a=0;a<NA;a++){if(o[a]){any=true;continue}for(let d=1;d<=NA/8;d++){const c=L[(a+d)%NA]||L[(a+NA-d)%NA];if(c){o[a]=c;break}}if(!o[a])throw new Error('neck: 断面が見つかりません')}if(!any)throw new Error('neck');return o}
const pick=(p,A,c)=>A[p.i[0]*3+c]*p.w[0]+A[p.i[1]*3+c]*p.w[1]+A[p.i[2]*3+c]*p.w[2]+A[p.i[3]*3+c]*p.w[3];

/* どこで切ってどこからつなぐかを決める。P,I＝体、H,HI＝スキャンの頭、M＝目の真ん中、k＝体の大きさの割合 */
function plan(P,I,H,HI,M,k,GA){k=clamp(k,.55,1.25);const n=P.length/3,hn=H.length/3;
  /* 首の軸：体の首の断面の真ん中 */
  let x0=9,x1=-9,z0=9,z1=-9;for(let v=0;v<n;v++){const x=P[v*3],y=P[v*3+1],z=P[v*3+2];if(Math.abs(y-(M[1]-.14*k))>.012||Math.abs(x)>.1||Math.abs(z-M[2]+.075)>.12)continue;x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z)}
  const ax=x1>x0?(x0+x1)/2:M[0],az=z1>z0?(z0+z1)/2:M[2]-.08;
  const near=v=>{const y=P[v*3+1]-M[1];return y<-.03*k&&y>-.34*k&&Math.hypot(P[v*3]-ax,P[v*3+2]-az)<.2};
  const Sb=slice(P,I,ax,az,(a,b,c)=>near(a)&&near(b)&&near(c));
  /* 肩の高さ：真横の断面が、首から肩へ寝はじめる所 */
  let ysh=0,nc=0;for(const c of [0,NA/2])for(let d=-3;d<=3;d++){let y=-1e9;for(const [e,g] of Sb[(c+d+NA)%NA]){const dr=Math.abs(g[3]-e[3]),dy=Math.abs(g[4]-e[4]),r=Math.min(e[3],g[3]);if(r>.035*k&&dr>dy*1.1&&Math.max(e[4],g[4])<M[1]-.115*k)y=Math.max(y,e[4],g[4])}if(y>-1e8){ysh+=y;nc++}}
  ysh=nc?ysh/nc:M[1]-.17*k;
  /* スキャンの首の下のふち：同じ位置の点をまとめ、三角が片側にしかない辺をつなげた輪のうち、首をひと回りする一番細いもの */
  const id=new Int32Array(hn),key=new Map();for(let v=0;v<hn;v++){const q=Math.round(H[v*3]*2e4)+','+Math.round(H[v*3+1]*2e4)+','+Math.round(H[v*3+2]*2e4);const g=key.get(q);if(g===undefined){key.set(q,v);id[v]=v}else id[v]=g}
  const ed=new Map(),adj=new Map(),link=(a,b)=>{(adj.get(a)||adj.set(a,new Set()).get(a)).add(b)};
  for(let t=0;t<HI.length;t+=3)for(let e=0;e<3;e++){const a=id[HI[t+e]],b=id[HI[t+(e+1)%3]];if(a===b)continue;link(a,b);link(b,a);const q=a<b?a*65536+b:b*65536+a;ed.set(q,(ed.get(q)||0)+1)}
  const badj=new Map();for(const [q,c] of ed){if(c!==1)continue;const a=Math.floor(q/65536),b=q%65536;(badj.get(a)||badj.set(a,[]).get(a)).push(b);(badj.get(b)||badj.set(b,[]).get(b)).push(a)}
  const seen=new Set();let loop=null;for(const v0 of badj.keys()){if(seen.has(v0))continue;const L=[v0];seen.add(v0);for(let i=0;i<L.length;i++)for(const b of badj.get(L[i]))if(!seen.has(b)){seen.add(b);L.push(b)}
    const cov=new Set();let r=0,y=0;for(const v of L){const f=angIx(H[v*3]-ax,H[v*3+2]-az);cov.add(Math.floor(f/NA*8));r+=Math.hypot(H[v*3]-ax,H[v*3+2]-az)/L.length;y+=H[v*3+1]/L.length}
    if(cov.size<7||y>M[1]-.07*k)continue;if(!loop||r<loop.r)loop={L,r}}
  if(!loop)throw new Error('neck: スキャンの首のふちが見つかりません');
  const bd=new Float64Array(NA).fill(-1e9);for(const a of loop.L)for(const b of badj.get(a)){const fa=angIx(H[a*3]-ax,H[a*3+2]-az);let d=angIx(H[b*3]-ax,H[b*3+2]-az)-fa;if(d>NA/2)d-=NA;if(d<-NA/2)d+=NA;const m=Math.max(1,Math.ceil(Math.abs(d)*2));for(let i=0;i<=m;i++){const j=((Math.round(fa+d*i/m))%NA+NA)%NA;bd[j]=Math.max(bd[j],H[a*3+1]+(H[b*3+1]-H[a*3+1])*i/m)}}
  /* 切り口の高さ（角度ごと）：スキャンのふちより少し上で、肩より上。なめらかな輪にする */
  const mg=.013*k,lo=ringMax(bd,3);let yT=ringMax(Float64Array.from(lo,b=>Math.max(b+mg,ysh+.022*k)),5);yT=smooth(yT,60);for(let a=0;a<NA;a++)yT[a]=Math.max(yT[a],bd[a]+.004*k);yT=smooth(yT,4);
  const yB=new Float64Array(NA);for(let a=0;a<NA;a++){const s=Math.sin(a/NA*TAU);yB[a]=Math.min(yT[a]-.016*k,Math.max(ysh+.004*k-.062*k*(s>0?s*s:s*s*s*s),yT[a]-.11*k))}
  /* つなぎはじめ yL：体の首の根もと yB からさらに肩・背中・胸の方へ少し下り、なだらかに立ち上がるようにする */
  const hy=new Float64Array(n);for(let v=0;v<n;v++)hy[v]=P[v*3+1];
  let yL=new Float64Array(NA);const rL=new Float64Array(NA);
  for(let a=0;a<NA;a++){const q0=onLevel(Sb[a],hy,yB[a]);let y=yB[a];if(q0)for(let d=.002*k;d<=.036*k;d+=.002*k){const q=onLevel(Sb[a],hy,yB[a]-d);if(!q||q.r>q0.r+.045*k||q.r>.12*k)break;y=yB[a]-d}yL[a]=y}
  yL=smooth(ringMax(yL,3),30);for(let a=0;a<NA;a++){yL[a]=Math.min(yL[a],yB[a]-.004*k);const q=onLevel(Sb[a],hy,yL[a]);rL[a]=q?q.r:.08*k}
  /* スキャンの点ごとの「切り口からの高さ」。首から上へたどれる皮ふだけ（首の外にたれる髪は切らない） */
  const reach=new Uint8Array(hn),Q=loop.L.slice();Q.forEach(v=>reach[v]=1);for(let i=0;i<Q.length;i++){const v=Q[i];for(const b of adj.get(v)||[]){if(reach[b]||H[b*3+1]<H[v*3+1]-.004*k||H[b*3+1]>M[1]-.02*k)continue;reach[b]=1;Q.push(b)}}
  const hh=new Float32Array(hn);for(let v=0;v<hn;v++)hh[v]=reach[id[v]]?H[v*3+1]-at(yT,angIx(H[v*3]-ax,H[v*3+2]-az)):.2;
  /* 体の点ごとの「つなぎはじめからの高さ」。頭からつながっている所だけ消す（上げた腕は消さない） */
  const hb=new Float32Array(n),cl=new Float32Array(n);for(let v=0;v<n;v++){const x=P[v*3]-ax,z=P[v*3+2]-az,y=P[v*3+1],r=Math.hypot(x,z);const f=angIx(x,z),h=y-at(yL,f);hb[v]=h;cl[v]=r<(y>M[1]-.1*k?.17:.11+.025*(z/(r||1))**2)*Math.max(1,k)||(y<=M[1]-.1*k&&r<at(rL,f)+.025*k)?clamp(h,-.05,.05):-.05}
  /* 近くの体の点の、色と影のつき方の平均（[色3, 影3]）：顔側とつなぎ側で同じ値を使うので境目で色が変わらない */
  const C=[];for(let v=0;v<n;v++)if(hb[v]>-.05&&hb[v]<.16&&Math.hypot(P[v*3]-ax,P[v*3+2]-az)<.14)C.push(v);
  const near2=(x,y,z,o)=>{o.fill(0);let W=0;for(const v of C){const dx=P[v*3]-x,dy=P[v*3+1]-y,dz=P[v*3+2]-z,w=1/Math.pow(dx*dx+dy*dy+dz*dz+5e-5,3);W+=w;for(let c=0;c<3;c++){o[c]+=(GA.color?GA.color.array[v*3+c]:1)*w;if(GA.aSk)o[3+c]+=GA.aSk.array[v*3+c]*w}}for(let c=0;c<6;c++)o[c]/=W||1;return o};
  return{P,I,H,HI,M,k,ax,az,yT,yB,yL,hh,hb,cl,Sb,near:near2}}
/* スキャンの髪の板は、面の向きが入っていない点や裏返しの三角が混ざっていて真っ黒に見える：頭の真ん中から外への向きにそろえ、三角の表裏も合わせる */
function hairNormals(P,N,I,C){const n=P.length/3;for(let v=0;v<n;v++){const x=P[v*3]-C[0],y=(P[v*3+1]-C[1])*.5,z=P[v*3+2]-C[2],l=Math.hypot(x,y,z)||1;N[v*3]=x/l;N[v*3+1]=y/l;N[v*3+2]=z/l}
  for(let t=0;t<I.length;t+=3){const a=I[t],b=I[t+1],c=I[t+2],u=[0,1,2].map(d=>P[b*3+d]-P[a*3+d]),w=[0,1,2].map(d=>P[c*3+d]-P[a*3+d]);
    if((u[1]*w[2]-u[2]*w[1])*N[a*3]+(u[2]*w[0]-u[0]*w[2])*N[a*3+1]+(u[0]*w[1]-u[1]*w[0])*N[a*3+2]<0){I[t+1]=c;I[t+2]=b}}}

/* 平滑化スプライン：Σw(x-y)²＋λΣ(2階差分)² を最小にする行列（行ごとの重み w から、元の点の足し合わせ方を求める） */
function fairing(w,lam){const n=w.length,B=4,A=new Float64Array(n*n);for(let i=0;i<n;i++)A[i*n+i]=w[i];
  for(let i=1;i<n-1;i++){const d=[1,-2,1];for(let p=0;p<3;p++)for(let q=0;q<3;q++)A[(i-1+p)*n+i-1+q]+=lam*d[p]*d[q]}
  /* 帯行列のコレスキー分解 */const L=new Float64Array(n*n);for(let i=0;i<n;i++)for(let j=Math.max(0,i-B);j<=i;j++){let v=A[i*n+j];for(let m=Math.max(0,i-B);m<j;m++)v-=L[i*n+m]*L[j*n+m];L[i*n+j]=i===j?Math.sqrt(Math.max(v,1e-12)):v/L[j*n+j]}
  const S=new Float64Array(n*n),y=new Float64Array(n);for(let c=0;c<n;c++){y.fill(0);y[c]=w[c];for(let i=0;i<n;i++){let v=y[i];for(let m=Math.max(0,i-B);m<i;m++)v-=L[i*n+m]*y[m];y[i]=v/L[i*n+i]}for(let i=n-1;i>=0;i--){let v=y[i];for(let m=i+1;m<=Math.min(n-1,i+B);m++)v-=L[m*n+i]*y[m];y[i]=v/L[i*n+i]}for(let i=0;i<n;i++)S[i*n+c]=y[i]}
  return S}
/* 断面の行 R（角度ごとに n 行・x,y,z）を、S でなだらかにしてから、横（角度の向き）にも中ほどだけならす */
function relax(R,S,n,hw,it){const X=new Float64Array(NA*n*3);for(let a=0;a<NA;a++){const M=S[a];for(let i=0;i<n;i++)for(let m=0;m<n;m++){const g=M[i*n+m];if(g>-1e-9&&g<1e-9)continue;for(let c=0;c<3;c++)X[(a*n+i)*3+c]+=g*R[(a*n+m)*3+c]}}
  let Y=X,Z=X.slice(),i0=0,i1=n;while(i0<n&&hw[i0]<1e-3)i0++;while(i1>i0&&hw[i1-1]<1e-3)i1--;for(let k=0;k<it;k++){for(let a=0;a<NA;a++){const p=((a+1)%NA)*n,q=((a+NA-1)%NA)*n;for(let i=i0;i<i1;i++){const w=hw[i];for(let c=0;c<3;c++){const o=(a*n+i)*3+c;Z[o]=Y[o]*(1-w)+(Y[(p+i)*3+c]+Y[(q+i)*3+c])/2*w}}}[Y,Z]=[Z,Y]}
  return Y}
/* 行の格子の面の向き。並び（角度は＋xから＋zへ、行は下から上へ）で必ず外向きになるので、前かがみで首が軸からずれても裏返らない */
function gridN(X,n,a,i,o){const p=((a+1)%NA*n+i)*3,q=((a+NA-1)%NA*n+i)*3,u=(a*n+Math.min(n-1,i+1))*3,d=(a*n+Math.max(0,i-1))*3,e0=X[p]-X[q],e1=X[p+1]-X[q+1],e2=X[p+2]-X[q+2],f0=X[u]-X[d],f1=X[u+1]-X[d+1],f2=X[u+2]-X[d+2];
  let x=f1*e2-f2*e1,y=f2*e0-f0*e2,z=f0*e1-f1*e0;const l=Math.hypot(x,y,z)||1;o[0]=x/l;o[1]=y/l;o[2]=z/l;return o}

/* つなぎの皮ふ（体と同じ肌の材質） */
function make(W,body,head,mat){const {P,HI,ax,az,yT,yB,yL,hh,hb,Sb,k}=W,HG=head.children[0].geometry.attributes,H=HG.position.array,HN=HG.normal.array,GA=body.geometry.attributes;
  const near=v=>hh[v]<.09&&hh[v]>-.05,Sh=slice(H,HI,ax,az,(a,b,c)=>near(a)&&near(b)&&near(c)),e=.0035*k,st=.002*k;
  const T=L=>fill(Sh.map(s=>onLevel(s,hh,L))),b0=fill(Sb.map(s=>onLevel(s,hb,0))),b1=fill(Sb.map(s=>onLevel(s,hb,-e))),t0=T(0),t1=T(e);
  const pt3=(p,A)=>[pick(p,A,0),pick(p,A,1),pick(p,A,2)],dist=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);
  /* 角度ごとに、体の断面（yL〜yB）→ 切り口 → 顔の断面 を1本の線にし、同じ間隔の行に割り直す。行は「体の点・切り口の点・顔の点」の足し合わせで覚える */
  const NR=NV+1+NH,rows=[],isB=new Float64Array(NA*NR),hl=new Float64Array(NA*NR),R0=new Float64Array(NA*NR*3);
  for(let a=0;a<NA;a++){const K=[{b:b0[a],p:pt3(b0[a],P)}],m=Math.max(1,Math.round((yB[a]-yL[a])/st));
    for(let i=1;i<=m;i++){const q=onLevel(Sb[a],hb,(yB[a]-yL[a])*i/m);if(!q)continue;const p=pt3(q,P);if(dist(p,K[K.length-1].p)>.03*k)break;K.push({b:q,p})}
    const nb=K.length;K.push({t:t0[a],p:pt3(t0[a],H),h:0});const nt=K.length-1;
    for(let L=st;L<=.075*k;L+=st){const q=onLevel(Sh[a],hh,L);if(!q)continue;const p=pt3(q,H);if(dist(p,K[K.length-1].p)>.03*k)break;K.push({t:q,p,h:L})}
    const s=[0];for(let i=1;i<K.length;i++)s.push(s[i-1]+dist(K[i].p,K[i-1].p));const ds=s[nt]/NV;let g=0;
    for(let j=0;j<NR;j++){const x=j===NV?s[nt]:j*ds;while(g<K.length-2&&s[g+1]<x)g++;if(j===NV)g=nt-1;const f=j===NV?1:(x-s[g])/((s[g+1]-s[g])||1),A=K[g],B=K[g+1]/* 顔の断面が短い時は、最後の向きのまま延ばす（f>1） */;
      rows.push([A,B,f]);isB[a*NR+j]=j<=NV?clamp((s[nb-1]-x)/Math.max(1e-6,s[nb-1]),0,1):0;hl[a*NR+j]=j<=NV?0:(A.h||0)+((B.h||0)-(A.h||0))*f;for(let c=0;c<3;c++)R0[(a*NR+j)*3+c]=A.p[c]+(B.p[c]-A.p[c])*f}}
  /* 重み：下の端は体にぴったり、上へ行くほどゆるめ、間はほぼ自由。顔側は切り口の近くだけゆるめて、スキャンの首のふちの広がりをならす */
  const wt=(a,hard)=>{const w=new Float64Array(NR);for(let j=0;j<NR;j++){if(j<NV){const u=isB[a*NR+j];w[j]=j<2?1e5:u>0?.01+120*u**3.5:2e-4}else{const u=(j-NV)/NH;w[j]=hard?1e5:j>=NR-2?1e5:.02+60*u**4}}return w};
  const hw=Float64Array.from({length:NR},(_,j)=>.5*ss(5,22,j)*(1-ss(NV+2,NR-2,j))),S0=[];for(let a=0;a<NA;a++)S0.push(fairing(wt(a,false),LAM));
  const X0=relax(R0,S0,NR,hw,24);
  /* 顔側：ならした線との差だけ、首のふちの近くの点を動かし、面の向きもそろえる */
  {const o=[0,0,0],D=[0,0,0],G=[0,0,0],n=hh.length;const row=(a,h)=>{let j=NV;while(j<NR-2&&hl[a*NR+j+1]<h)j++;const d=hl[a*NR+j+1]-hl[a*NR+j];return[j,d>1e-6?clamp((h-hl[a*NR+j])/d,0,1):0]};
    for(let v=0;v<n;v++){const h=hh[v];if(h>.07*k||h<-.04*k)continue;const fa=angIx(H[v*3]-ax,H[v*3+2]-az),a0=Math.floor(fa),ta=fa-a0;D.fill(0);G.fill(0);let far=0,end=0;
      for(let q=0;q<2;q++){const a=(a0+q)%NA,wa=q?ta:1-ta,[j,f]=row(a,Math.max(0,h));let r=0;for(let c=0;c<3;c++){const i=(a*NR+j)*3+c,x=X0[i]+(X0[i+3]-X0[i])*f,y=R0[i]+(R0[i+3]-R0[i])*f;D[c]+=(x-y)*wa;if(c!==1){r+=(y-(c?az:ax))**2}}
        for(let i=0;i<2;i++){gridN(X0,NR,a,j+i,o);for(let c=0;c<3;c++)G[c]+=o[c]*wa*(i?f:1-f)}far+=Math.abs(Math.hypot(H[v*3]-ax,H[v*3+2]-az)-Math.sqrt(r))*wa;end+=(j+f-NV)/NH*wa}
      /* 面に直角な向きだけ動かし、外へはふくらませない（えり足の髪から皮ふが出ないように） */{const l=Math.hypot(...G)||1,d=Math.min(0,(D[0]*G[0]+D[1]*G[1]+D[2]*G[2])/l);for(let c=0;c<3;c++)D[c]=G[c]/l*d}
      /* 首の表面から外へ離れた点（あごの先など）は動かさない */const w=h<=0?1:(1-ss(.006*k,.02*k,far))*(1-ss(.8,1,end)),wn=h<=0?1:w*(1-ss(.1,.8,end));for(let c=0;c<3;c++)H[v*3+c]+=D[c]*w;
      const m=[0,1,2].map(c=>HN[v*3+c]*(1-wn)+G[c]*wn),l=Math.hypot(...m)||1;for(let c=0;c<3;c++)HN[v*3+c]=m[c]/l}}
  const S=[];{const n=NV+1+NP;for(let a=0;a<NA;a++)S.push(Float64Array.from(fairing(wt(a,true).slice(0,n),LAM)))}
  /* 頂点の並び：下の重なり・つなぎの行・上の重なり */
  const NQ=NV+3,nv=NA*2*NQ,at0=n=>new Float32Array(nv*n),col=at0(3).fill(1),uv=at0(2),sk=at0(3),rp=at0(3),cl=at0(1).fill(-1),pt=at0(1),idx=[];
  /* 体の首の同じ高さの所から、色・影のつき方・肌の絵の位置をもらう */
  const src=[],uu=new Float64Array(NA*NQ);for(let a=0;a<NA;a++){let last=b0[a];for(let j=0;j<NQ;j++){const i=clamp(j-1,0,NV),y=R0[(a*NR+i)*3+1];uu[a*NQ+j]=i===NV?1:clamp((y-yB[a])/(yT[a]-yB[a]),0,1);const p=j===0?b1[a]:j===1?b0[a]:onLevel(Sb[a],hb,y-yL[a])||last;src.push(last=p)}}
  const topA=t0.map(p=>W.near(pick(p,H,0),pick(p,H,1),pick(p,H,2),[0,0,0,0,0,0]));
  const U=GA.uv,get2=(p,A,c)=>A[p.i[0]*2+c]*p.w[0]+A[p.i[1]*2+c]*p.w[1]+A[p.i[2]*2+c]*p.w[2]+A[p.i[3]*2+c]*p.w[3];
  for(let a=0;a<NA;a++)for(let q=0;q<2;q++)for(let j=0;j<NQ;j++){const v=(a*2+q)*NQ+j,aa=(a+q)%NA,p=src[aa*NQ+j],u=uu[aa*NQ+j];
      for(let c=0;c<3;c++){if(GA.color)col[v*3+c]=pick(p,GA.color.array,c);if(GA.aSk)sk[v*3+c]=pick(p,GA.aSk.array,c);if(GA.aRP)rp[v*3+c]=pick(p,GA.aRP.array,c)}
      {const w=ss(.1,1,u),T6=topA[aa];for(let c=0;c<3;c++){col[v*3+c]+=(T6[c]-col[v*3+c])*w;sk[v*3+c]+=(T6[3+c]-sk[v*3+c])*w}}
      if(U){let x=get2(p,U.array,0),y=get2(p,U.array,1);if(q||j){const o=q?v-NQ:v-1;if(Math.hypot(x-uv[o*2],y-uv[o*2+1])>.05){x=uv[o*2];y=uv[o*2+1]}}uv[v*2]=x;uv[v*2+1]=y}
      pt[v]=ss(.05,1,u)}
  for(let a=0;a<NA;a++)for(let j=0;j<NQ-1;j++){const p=a*2*NQ+j,q=p+NQ;idx.push(p,p+1,q,q,p+1,q+1)}
  const geo=new THREE.BufferGeometry(),set=(n,A,s)=>geo.setAttribute(n,new THREE.BufferAttribute(A,s));
  set('position',at0(3),3);set('normal',at0(3),3);set('color',col,3);if(U)set('uv',uv,2);set('aSk',sk,3);set('aRP',rp,3);set('aCl',cl,1);set('aPt',pt,1);geo.setIndex(idx);
  const o=new THREE.Mesh(geo,mat);o.castShadow=o.receiveShadow=true;o.frustumCulled=false;o.userData.nk={b0,b1,t0,t1,H,HN,rows,NR,S,hw};
  o.raycast=()=>{};update(o,GA.position.array,GA.normal.array,head);
  /* 肌のむら・毛穴の模様は、体と同じ「動かない座標」で続ける */
  set('aRest',geo.attributes.position.array.slice(),3);const RA=GA.aRest&&GA.aRest.array;if(RA){const r=geo.attributes.aRest.array;for(let a=0;a<NA;a++){const d=[0,1,2].map(c=>pick(b0[a],RA,c)-pick(b0[a],GA.position.array,c));for(let q=0;q<2;q++)for(let j=0;j<NQ;j++){const i=(((a-q+NA)%NA)*2+q)*NQ+j,w=1-uu[a*NQ+j];for(let c=0;c<3;c++)r[i*3+c]+=d[c]*w}}}
  return o}

/* 今の体の形 A と頭の位置から、つなぎの皮ふを作り直す */
const _v=new THREE.Vector3();
function update(o,A,N,head){const {b0,b1,t0,t1,H,HN,rows,NR,S,hw}=o.userData.nk,NQ=NV+3,n=NV+1+NP,geo=o.geometry,p=geo.attributes.position.array,nr=geo.attributes.normal.array;if(head.matrixAutoUpdate)head.updateMatrix();
  const bp=q=>[pick(q,A,0),pick(q,A,1),pick(q,A,2)],tp=q=>{_v.set(pick(q,H,0),pick(q,H,1),pick(q,H,2)).applyMatrix4(head.matrix);return[_v.x,_v.y,_v.z]};
  const un=v=>{const l=Math.hypot(v[0],v[1],v[2])||1;return[v[0]/l,v[1]/l,v[2]/l]},bn=q=>un([pick(q,N,0),pick(q,N,1),pick(q,N,2)]),tn=q=>{_v.set(pick(q,HN,0),pick(q,HN,1),pick(q,HN,2)).transformDirection(head.matrix);return[_v.x,_v.y,_v.z]};
  const R=new Float64Array(NA*n*3);for(let a=0;a<NA;a++){let kA=null,kP=null;const g=K=>{if(K===kA)return kP;kA=K;return kP=K.b?bp(K.b):tp(K.t)};for(let j=0;j<n;j++){const [E,F,f]=rows[a*NR+j],x=g(E),y=g(F);for(let c=0;c<3;c++)R[(a*n+j)*3+c]=x[c]+(y[c]-x[c])*f}}
  /* 切り口とその上は顔にぴったり合わせたまま、間だけをならす */
  const h2=hw.slice(0,n).map((w,j)=>w*(1-ss(NV-12,NV,j))),X=relax(R,S,n,h2,24),m=[0,0,0],e=.0005;
  /* 面の向きもまわりとならす（肩の付け根に小さなくぼみのような影が出ないように） */let M=new Float64Array(NA*n*3),Z=new Float64Array(M.length);for(let a=0;a<NA;a++)for(let i=0;i<n;i++){gridN(X,n,a,i,m);for(let c=0;c<3;c++)M[(a*n+i)*3+c]=m[c]}
  for(let it=0;it<6;it++){for(let a=0;a<NA;a++){const l=(a+1)%NA*n,r=(a+NA-1)%NA*n;for(let i=0;i<n;i++)for(let c=0;c<3;c++)Z[(a*n+i)*3+c]=M[(a*n+i)*3+c]*.4+(M[(l+i)*3+c]+M[(r+i)*3+c]+M[(a*n+Math.min(n-1,i+1))*3+c]+M[(a*n+Math.max(0,i-1))*3+c])*.15}[M,Z]=[Z,M]}
  for(let a=0;a<NA;a++){const Nb=bn(b0[a]),Nt=tn(t0[a]),B1=bp(b1[a]),n1=bn(b1[a]),T1=tp(t1[a]),n2=tn(t1[a]);
    for(let j=0;j<NQ;j++){const i=clamp(j-1,0,NV);const o3=(a*n+i)*3;m[0]=M[o3];m[1]=M[o3+1];m[2]=M[o3+2];const k0=1-ss(0,9,i),k1=ss(NV-9,NV,i);let q=un([0,1,2].map(c=>m[c]*(1-k0-k1)+Nb[c]*k0+Nt[c]*k1));
      for(const v of [a*2*NQ+j,(((a+NA-1)%NA)*2+1)*NQ+j])for(let c=0;c<3;c++){p[v*3+c]=j===0?B1[c]-n1[c]*e:j===NQ-1?T1[c]-n2[c]*e:X[(a*n+i)*3+c];nr[v*3+c]=q[c]}}}
  geo.attributes.position.needsUpdate=geo.attributes.normal.needsUpdate=true}

/* 体の影：消した体の頭と首が影だけ落とさないようにする */
let dm=null;function depthMat(){if(dm)return dm;dm=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});dm.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float aCl;varying float vCl;').replace('#include <begin_vertex>','#include <begin_vertex>\nvCl=aCl;');sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vCl;').replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(vCl>0.)discard;')};return dm}
PS.neck={hairNormals,plan,make,update,depthMat};
})();
