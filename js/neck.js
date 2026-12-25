/* 首のつなぎ：体の首の根もとと、スキャン顔のあごの下・うなじの間を、1枚のなめらかな皮ふでつなぐ。
   - 体とスキャンを、首の軸のまわりの角度ごとに縦に切って断面の線を求める
   - 両方の断面の「位置」と「向き」をそろえた曲線で間を埋めるので、段差・すき間・折れ線ができない
   - 体側は体の三角形の上の点、顔側は顔の上の点として覚えておき、歩く・ポーズの時は毎回そこから作り直す */
(()=>{
window.PS=window.PS||{};
const NA=128,NT=18,TAU=Math.PI*2;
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
  /* スキャンの点ごとの「切り口からの高さ」。首から上へたどれる皮ふだけ（首の外にたれる髪は切らない） */
  const reach=new Uint8Array(hn),Q=loop.L.slice();Q.forEach(v=>reach[v]=1);for(let i=0;i<Q.length;i++){const v=Q[i];for(const b of adj.get(v)||[]){if(reach[b]||H[b*3+1]<H[v*3+1]-.004*k||H[b*3+1]>M[1]-.02*k)continue;reach[b]=1;Q.push(b)}}
  const hh=new Float32Array(hn);for(let v=0;v<hn;v++)hh[v]=reach[id[v]]?H[v*3+1]-at(yT,angIx(H[v*3]-ax,H[v*3+2]-az)):.2;
  /* 体の点ごとの「つなぎはじめからの高さ」。頭からつながっている所だけ消す（上げた腕は消さない） */
  const hb=new Float32Array(n),cl=new Float32Array(n);for(let v=0;v<n;v++){const x=P[v*3]-ax,z=P[v*3+2]-az,y=P[v*3+1],r=Math.hypot(x,z);const h=y-at(yB,angIx(x,z));hb[v]=h;cl[v]=r<(y>M[1]-.1*k?.17:.11+.025*(z/(r||1))**2)*Math.max(1,k)?clamp(h,-.05,.05):-.05}
  /* 近くの体の点の、色と影のつき方の平均（[色3, 影3]）：顔側とつなぎ側で同じ値を使うので境目で色が変わらない */
  const C=[];for(let v=0;v<n;v++)if(hb[v]>-.05&&hb[v]<.16&&Math.hypot(P[v*3]-ax,P[v*3+2]-az)<.14)C.push(v);
  const near2=(x,y,z,o)=>{o.fill(0);let W=0;for(const v of C){const dx=P[v*3]-x,dy=P[v*3+1]-y,dz=P[v*3+2]-z,w=1/Math.pow(dx*dx+dy*dy+dz*dz+5e-5,3);W+=w;for(let c=0;c<3;c++){o[c]+=(GA.color?GA.color.array[v*3+c]:1)*w;if(GA.aSk)o[3+c]+=GA.aSk.array[v*3+c]*w}}for(let c=0;c<6;c++)o[c]/=W||1;return o};
  return{P,I,H,HI,M,k,ax,az,yT,yB,hh,hb,cl,Sb,near:near2}}
/* スキャンの髪の板は、面の向きが入っていない点や裏返しの三角が混ざっていて真っ黒に見える：頭の真ん中から外への向きにそろえ、三角の表裏も合わせる */
function hairNormals(P,N,I,C){const n=P.length/3;for(let v=0;v<n;v++){const x=P[v*3]-C[0],y=(P[v*3+1]-C[1])*.5,z=P[v*3+2]-C[2],l=Math.hypot(x,y,z)||1;N[v*3]=x/l;N[v*3+1]=y/l;N[v*3+2]=z/l}
  for(let t=0;t<I.length;t+=3){const a=I[t],b=I[t+1],c=I[t+2],u=[0,1,2].map(d=>P[b*3+d]-P[a*3+d]),w=[0,1,2].map(d=>P[c*3+d]-P[a*3+d]);
    if((u[1]*w[2]-u[2]*w[1])*N[a*3]+(u[2]*w[0]-u[0]*w[2])*N[a*3+1]+(u[0]*w[1]-u[1]*w[0])*N[a*3+2]<0){I[t+1]=c;I[t+2]=b}}}

/* つなぎの皮ふ（体と同じ肌の材質） */
function make(W,body,head,mat){const {P,H,HI,ax,az,yT,yB,hh,hb,Sb,k}=W,near=v=>hh[v]<.05&&hh[v]>-.05,Sh=slice(H,HI,ax,az,(a,b,c)=>near(a)&&near(b)&&near(c));
  const B=L=>fill(Sb.map(s=>onLevel(s,hb,L))),T=L=>fill(Sh.map(s=>onLevel(s,hh,L))),e=.0035*k,g=.009*k;
  const b0=B(0),b1=B(-e),b2=B(-g),t0=T(0),t1=T(e),t2=T(g);
  /* 行：下の重なり・下のふち・間・上のふち・上の重なり */
  const NR=NT+3,nv=NA*2*NR,at0=(n)=>new Float32Array(nv*n),col=at0(3).fill(1),uv=at0(2),sk=at0(3),rp=at0(3),cl=at0(1).fill(-1),pt=at0(1),idx=[];
  const GA=body.geometry.attributes,row=(a,j)=>j===0?b1[a]:j===1?b0[a]:j<=NT?null:0;
  /* 体の首の同じ高さの所から、色・影のつき方・肌の絵の位置をもらう */
  const src=[];for(let a=0;a<NA;a++){let last=b0[a];for(let j=0;j<NR;j++){const u=clamp((j-1)/NT,0,1),D=yT[a]-yB[a];const p=j===0?b1[a]:j===1?b0[a]:onLevel(Sb[a],hb,u*D)||last;src.push(last=p)}}
  const topA=t0.map(p=>W.near(pick(p,H,0),pick(p,H,1),pick(p,H,2),[0,0,0,0,0,0]));
  const U=GA.uv,get2=(p,A,c)=>A[p.i[0]*2+c]*p.w[0]+A[p.i[1]*2+c]*p.w[1]+A[p.i[2]*2+c]*p.w[2]+A[p.i[3]*2+c]*p.w[3];
  for(let a=0;a<NA;a++)for(let q=0;q<2;q++)for(let j=0;j<NR;j++){const v=(a*2+q)*NR+j,p=src[((a+q)%NA)*NR+j];
      for(let c=0;c<3;c++){if(GA.color)col[v*3+c]=pick(p,GA.color.array,c);if(GA.aSk)sk[v*3+c]=pick(p,GA.aSk.array,c);if(GA.aRP)rp[v*3+c]=pick(p,GA.aRP.array,c)}
      {const w=ss(.35,1,clamp((j-1)/NT,0,1)),T6=topA[(a+q)%NA];for(let c=0;c<3;c++){col[v*3+c]+=(T6[c]-col[v*3+c])*w;sk[v*3+c]+=(T6[3+c]-sk[v*3+c])*w}}
      if(U){let x=get2(p,U.array,0),y=get2(p,U.array,1);if(q||j){const o=q?v-NR:v-1;if(Math.hypot(x-uv[o*2],y-uv[o*2+1])>.05){x=uv[o*2];y=uv[o*2+1]}}uv[v*2]=x;uv[v*2+1]=y}
      pt[v]=ss(.1,1,clamp((j-1)/NT,0,1))}
  for(let a=0;a<NA;a++)for(let j=0;j<NR-1;j++){const p=a*2*NR+j,q=p+NR;idx.push(p,p+1,q,q,p+1,q+1)}
  const geo=new THREE.BufferGeometry(),set=(n,A,s)=>geo.setAttribute(n,new THREE.BufferAttribute(A,s));
  set('position',at0(3),3);set('normal',at0(3),3);set('color',col,3);if(U)set('uv',uv,2);set('aSk',sk,3);set('aRP',rp,3);set('aCl',cl,1);set('aPt',pt,1);geo.setIndex(idx);
  const o=new THREE.Mesh(geo,mat);o.castShadow=o.receiveShadow=true;o.frustumCulled=false;o.userData.nk={b0,b1,b2,t0,t1,t2,H,ax,az};
  o.raycast=()=>{};update(o,GA.position.array,GA.normal.array,head);
  /* 肌のむら・毛穴の模様は、体と同じ「動かない座標」で続ける */
  set('aRest',geo.attributes.position.array.slice(),3);const RA=GA.aRest&&GA.aRest.array;if(RA){const r=geo.attributes.aRest.array;for(let a=0;a<NA;a++){const d=[0,1,2].map(c=>pick(b0[a],RA,c)-pick(b0[a],GA.position.array,c));for(let q=0;q<2;q++)for(let j=0;j<NR;j++){const i=(((a-q+NA)%NA)*2+q)*NR+j,w=1-clamp((j-1)/NT,0,1);for(let c=0;c<3;c++)r[i*3+c]+=d[c]*w}}}
  return o}

/* 今の体の形 A と頭の位置から、つなぎの皮ふを作り直す */
const _v=new THREE.Vector3();
function update(o,A,N,head){const K=o.userData.nk,{b0,b1,b2,t0,t1,t2,H}=K,NR=NT+3,geo=o.geometry,p=geo.attributes.position.array,nr=geo.attributes.normal.array;if(head.matrixAutoUpdate)head.updateMatrix();const HN=head.children[0].geometry.attributes.normal.array;
  const bp=q=>[pick(q,A,0),pick(q,A,1),pick(q,A,2)],tp=q=>{_v.set(pick(q,H,0),pick(q,H,1),pick(q,H,2)).applyMatrix4(head.matrix);return[_v.x,_v.y,_v.z]};
  const un=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)},bn=q=>un([pick(q,N,0),pick(q,N,1),pick(q,N,2)]),tn=q=>{_v.set(pick(q,HN,0),pick(q,HN,1),pick(q,HN,2)).transformDirection(head.matrix);return[_v.x,_v.y,_v.z]};
  const ring=f=>Array.from({length:NA},(_,a)=>f(a)),blur=(R,n)=>{for(let k=0;k<n;k++)R=R.map((v,a)=>v.map((x,c)=>(R[(a+NA-1)%NA][c]+2*x+R[(a+1)%NA][c])/4));return R};
  const P0=ring(a=>bp(b0[a])),P1=ring(a=>tp(t0[a])),N0=ring(a=>bn(b0[a])),N1=ring(a=>tn(t0[a]));
  /* ふちでの皮ふの向き（まわりとならして、低い解像度のカクカクを拾わない）。スキャンの首は下の端が外へ広がるので、上のふちは体へ向かうまっすぐな向きと半々にして、ふくらみを出さない */
  const d0=blur(ring(a=>{const q=bp(b2[a]);return un(P0[a].map((x,c)=>x-q[c]))}),6),d1=blur(ring(a=>{const q=tp(t2[a]);const u=un(q.map((x,c)=>x-P1[a][c])),w=un(P1[a].map((x,c)=>x-P0[a][c]));return un(u.map((x,c)=>x*.5+w[c]*.5))}),6);
  const X=[];for(let a=0;a<NA;a++){const L=Math.hypot(P1[a][0]-P0[a][0],P1[a][1]-P0[a][1],P1[a][2]-P0[a][2]),R=[],e=.0005;R.push(bp(b1[a]).map((x,c)=>x-bn(b1[a])[c]*e));
    for(let j=0;j<=NT;j++){const t=j/NT,t2_=t*t,t3=t2_*t,h0=2*t3-3*t2_+1,h1=t3-2*t2_+t,h2=3*t2_-2*t3,h3=t3-t2_;R.push([0,1,2].map(c=>P0[a][c]*h0+d0[a][c]*L*h1+P1[a][c]*h2+d1[a][c]*L*h3))}
    R.push(tp(t1[a]).map((x,c)=>x-tn(t1[a])[c]*e));X.push(R)}
  /* 中ほどだけ横にもならす（ふちは動かさない） */
  for(let it=0;it<6;it++){const Y=X.map(R=>R.map(v=>v.slice()));for(let a=0;a<NA;a++)for(let j=2;j<=NT;j++){const w=Math.sin(Math.PI*(j-1)/NT)*.5;for(let c=0;c<3;c++)X[a][j][c]=Y[a][j][c]*(1-w)+(Y[(a+1)%NA][j][c]+Y[(a+NA-1)%NA][j][c])/2*w}}
  for(let a=0;a<NA;a++)for(let j=0;j<NR;j++){const jj=clamp(j,1,NT+1),u=(jj-1)/NT,A1=X[(a+1)%NA][jj],A0=X[(a+NA-1)%NA][jj],U1=X[a][Math.min(NT+1,jj+1)],U0=X[a][Math.max(1,jj-1)],q=[0,1,2].map(c=>A1[c]-A0[c]),w=[0,1,2].map(c=>U1[c]-U0[c]);
    let m=un([w[1]*q[2]-w[2]*q[1],w[2]*q[0]-w[0]*q[2],w[0]*q[1]-w[1]*q[0]]);if(m[0]*(X[a][jj][0]-K.ax)+m[2]*(X[a][jj][2]-K.az)<0)m=m.map(x=>-x);
    /* ふちでは体・顔の面の向きにぴったり合わせる（光の当たり方の線が出ない） */const k0=1-ss(0,.45,u),k1=ss(.55,1,u);m=un(m.map((x,c)=>x*(1-k0-k1)+N0[a][c]*k0+N1[a][c]*k1));
    for(const i of [a*2*NR+j,(((a+NA-1)%NA)*2+1)*NR+j])for(let c=0;c<3;c++){p[i*3+c]=X[a][j][c];nr[i*3+c]=m[c]}}
  geo.attributes.position.needsUpdate=geo.attributes.normal.needsUpdate=true}

/* 体の影：消した体の頭と首が影だけ落とさないようにする */
let dm=null;function depthMat(){if(dm)return dm;dm=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});dm.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float aCl;varying float vCl;').replace('#include <begin_vertex>','#include <begin_vertex>\nvCl=aCl;');sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vCl;').replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(vCl>0.)discard;')};return dm}
PS.neck={hairNormals,plan,make,update,depthMat};
})();
