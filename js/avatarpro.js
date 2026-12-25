/* リアルなアバター（肌・筋肉の陰影・髪のツヤ・靴）：見た目をつくる部品をここにまとめる。
   - 肌：くぼみの陰（AO）、薄い所（耳・鼻・指）の赤い透け、毛穴、皮下で光がにじむ柔らかい陰、場所ごとのツヤの違い
   - 体：もとの形のでこぼこ（筋肉・鎖骨・肋骨）を法線で強調して、寸法は変えずに立体感だけ出す
   - 髪：毛束ごとのツヤ（白い主ツヤ＋髪色の副ツヤ）、内側ほど暗い、毛先が細く透ける
   どれも形（寸法・布の当たり）は変えない。表示だけ。 */
(()=>{
window.PS=window.PS||{};
const ss=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};

/* ---------- 体：頂点ごとの「くぼみの暗さ」と「薄さ」を距離場から求める ----------
   AO：法線の向きに少しずつ離れた点で、体までの距離が離れた分より短ければ、そこは周りに囲まれている（わき・指の間・耳の中・おへそ）
   薄さ：内側へ進んで、反対側の皮ふに出るまでの距離（耳・鼻・指は薄い → 光が透ける） */
function bodyShade(F,m){if(!F||!F.sample||!m||!m.pos)return null;const P=m.pos,N=m.nrm,n=P.length/3,rv=m.rv,out=new Float32Array(n*3);
  const S=F.sample,D=[.01,.025,.05,.09,.14],Wt=[1,.9,.75,.6,.45];
  /* 法線のまわりに少し傾けた向きも見る（細いすき間でも暗くなるように） */
  const done=new Map();
  for(let i=0;i<n;i++){const key=rv?rv[i]:i;const c=done.get(key);if(c!==undefined){out[i*3]=out[c*3];out[i*3+1]=out[c*3+1];out[i*3+2]=out[c*3+2];continue}done.set(key,i);
    const x=P[i*3],y=P[i*3+1],z=P[i*3+2];let nx=N[i*3],ny=N[i*3+1],nz=N[i*3+2];const nl=Math.hypot(nx,ny,nz)||1;nx/=nl;ny/=nl;nz/=nl;
    /* 体の表面からの基準のずれ（表示面は少し内側にあるので） */
    const s0=S(x,y,z);let occ=0,ws=0;
    /* 法線と、それを50°ほど傾けた6方向（半球をざっと見る） */
    let tx=Math.abs(ny)<.9?-nz:0,ty=Math.abs(ny)<.9?0:nz,tz=Math.abs(ny)<.9?nx:-ny;{const l=Math.hypot(tx,ty,tz)||1;tx/=l;ty/=l;tz/=l}const bx=ny*tz-nz*ty,by=nz*tx-nx*tz,bz=nx*ty-ny*tx;
    for(let r=0;r<7;r++){let dx=nx,dy=ny,dz=nz,cw=1;if(r){const an=r/6*Math.PI*2+i*.37,c=Math.cos(an)*.77,sn=Math.sin(an)*.77;dx=nx*.64+tx*c+bx*sn;dy=ny*.64+ty*c+by*sn;dz=nz*.64+tz*c+bz*sn;cw=.64}
      for(let k=0;k<D.length;k++){const d=D[k],s=S(x+dx*d,y+dy*d,z+dz*d)-s0,exp=d*cw;occ+=Wt[k]*Math.max(0,Math.min(1,(exp-s)/exp));ws+=Wt[k]}}
    let ao=1-Math.min(1,occ/ws*2);ao=Math.max(0,ao);
    /* 薄さ：内側へ */let th=.06;for(let d=.004;d<.06;d+=.003){if(S(x-nx*d,y-ny*d,z-nz*d)>s0+.001){th=d;break}}
    out[i*3]=1-ao;out[i*3+1]=(1-ss(.006,.03,th))*.7;out[i*3+2]=0}
  return out}

/* ---------- 肌のシェーダー：bodyMat の onBeforeCompile の最後に呼ぶ ---------- */
const _tl=new THREE.TextureLoader(),_skT=(n)=>{const t=_tl.load('vendor/'+n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t};
const U={uSkD:{value:_skT('rb_skin_d.png')},uSkN:{value:_skT('rb_skin_n.png')},uSSS:{value:.4},uPore:{value:1},uAOk:{value:.7},uDbg:{value:0}};
function skin(sh){Object.assign(sh.uniforms,U);
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 aSk;attribute vec3 aRest;attribute float aCl;attribute float aPt;varying vec3 vSk;varying vec3 vRest;varying float vCl;varying float vPt;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\nvSk=aSk;vRest=aRest;vCl=aCl;vPt=aPt;');
  let f=sh.fragmentShader;
  /* スキャン顔をのせる時は、体の頭を首の所から上だけ消す */f=f.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(vCl>0.)discard;');
  f=f.replace('#include <common>',`#include <common>
varying vec3 vSk;varying vec3 vRest;varying float vCl;varying float vPt;uniform float uSSS,uPore,uAOk,uDbg;uniform sampler2D uSkD,uSkN;
/* 本物の肌（スキャン顔の首の肌）の細かい模様を、3方向から貼る */
vec3 avTri(sampler2D t,vec3 p,vec3 n){vec3 w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z;return texture2D(t,p.yz).rgb*w.x+texture2D(t,p.xz).rgb*w.y+texture2D(t,p.xy).rgb*w.z;}
float avH(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
vec3 avH3(vec3 p){return vec3(avH(p),avH(p+17.13),avH(p+41.7));}
/* 毛穴：細胞模様（いちばん近い点までの距離）でくぼみを作る */
float avPore(vec3 x){vec3 i=floor(x),f=fract(x);float d=8.;for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++)for(int c=-1;c<=1;c++){vec3 g=vec3(float(a),float(b),float(c));vec3 o=avH3(i+g);vec3 r=g+o-f;d=min(d,dot(r,r));}return d;}
float avN(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(avH(i),avH(i+vec3(1,0,0)),f.x),mix(avH(i+vec3(0,1,0)),avH(i+vec3(1,1,0)),f.x),f.y),mix(mix(avH(i+vec3(0,0,1)),avH(i+vec3(1,0,1)),f.x),mix(avH(i+vec3(0,1,1)),avH(i+vec3(1,1,1)),f.x),f.y),f.z);}
float avFbm(vec3 x){return avN(x)*.55+avN(x*2.03+5.1)*.3+avN(x*4.1+9.7)*.15;}
float avCurv=0.;
vec3 avSSS(vec3 N,vec3 L,vec3 V,vec3 col,float curv,float thin){float nl=dot(N,L);vec3 w=vec3(.62,.3,.2)*(.55+.9*curv)*uSSS;
 vec3 d=clamp((vec3(nl)+w)/(1.+w),0.,1.);d=d*d*(3.-2.*d)*.35+d*d*.65;
 vec3 tr=vec3(1.,.32,.18)*pow(clamp(dot(V,-normalize(L+N*.3)),0.,1.),3.)*thin*.55*uSSS;
 return (d+tr)*col;}
float avPH(vec3 x){float p=avPore(x);return smoothstep(.0,.16,p)*.8+.2*avN(x*3.7);}
`);
  /* 色：ごく薄いむら（赤み・黄み）と、くぼみの赤み（皮ふの中で光がにじむ色） */
  f=f.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
{float m1=avFbm(vRest*9.),m2=avFbm(vRest*31.+3.),m3=avFbm(vRest*3.+7.);
 diffuseColor.rgb*=1.+(m1-.5)*vec3(.1,.15,.18)*-1.+(m2-.5)*vec3(.07,.05,.04)+(m3-.5)*vec3(-.04,.02,.05);
 vec3 nR=normalize(cross(dFdx(vRest),dFdy(vRest)));vec3 sd=avTri(uSkD,vRest*16.,nR);diffuseColor.rgb*=1.+(sd-.5)*2.6;
 /* 骨の出た所（ひざ・ひじ・指の関節・くるぶし）と、指・耳など薄い所は赤み */
 {vec3 nW=normalize(vNormal);float cv=clamp(length(fwidth(nW))/max(length(fwidth(vFW)),1e-5)*.012,0.,1.);diffuseColor.rgb*=mix(vec3(1.),vec3(1.03,.9,.86),clamp(cv*1.4+vSk.y*.6,0.,1.));}
 float ao=1.-vSk.x*uAOk;diffuseColor.rgb*=mix(vec3(.93,.85,.82),vec3(1.),smoothstep(.15,.95,ao));}`);
  /* 毛穴と細かいしわ：残る頂点の位置（ポーズで動かない座標）で作るので歩いても模様が泳がない。遠くでは消してちらつかせない */
  f=f.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
{vec3 q=vRest*900.;float fw=length(fwidth(q));float fade=(1.-smoothstep(.35,.9,fw))*uPore;
 if(fade>.001){vec3 dx=dFdx(vFW),dy=dFdy(vFW);float e=.18;float h0=avPH(q);
  vec3 g=vec3(avPH(q+vec3(e,0,0))-h0,avPH(q+vec3(0,e,0))-h0,avPH(q+vec3(0,0,e))-h0)/e;
  float w2=avN(q*.31)*.5+avN(vec3(q.x*.9,q.y*.12,q.z*.9))*.5;
  vec3 gV=(viewMatrix*vec4(g,0.)).xyz;gV-=normal*dot(gV,normal);
  normal=normalize(normal-gV*.006*fade*(.7+.6*w2));}
}`);
  f=f.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
{vec3 nR=normalize(cross(dFdx(vRest),dFdy(vRest)));vec3 w=pow(abs(nR),vec3(4.));w/=w.x+w.y+w.z;vec3 p=vRest*16.;
 vec2 a=texture2D(uSkN,p.yz).xy*2.-1.,b=texture2D(uSkN,p.xz).xy*2.-1.,c=texture2D(uSkN,p.xy).xy*2.-1.;
 vec3 g=vec3(0.,a.x,a.y)*w.x+vec3(b.x,0.,b.y)*w.y+vec3(c.x,c.y,0.)*w.z;vec3 gV=(viewMatrix*vec4(g,0.)).xyz;gV-=normal*dot(gV,normal);
 float fw=length(fwidth(p));normal=normalize(normal+gV*1.6*(1.-smoothstep(.25,.9,fw)));}`);
  /* ツヤ：場所ごとにわずかに違う（毛穴のくぼみはつやが少ない）。くぼみは映り込みも弱く */
  f=f.replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>
{float rv=avFbm(vRest*60.);material.roughness=clamp(material.roughness*(.88+.28*rv),.3,1.);}`);
  /* 光：皮下でにじむ（赤い光ほど陰の奥まで回り込む）。曲がりの強い所・薄い所ほど強く。逆光では耳や指が赤く透ける */

  f=f.replace(/vec3 irradiance = mix\( vec3\( dotNL \), wrapNL \* vec3\( 1\.0, 0\.78, 0\.68 \), 0\.22 \) \* directLight\.color;/,
    'vec3 irradiance = avSSS( geometry.normal, directLight.direction, geometry.viewDir, directLight.color, avCurv, vSk.y );');
  /* ツヤは回り込ませない：光の当たらない向き（あごの下・首の横のふち）でツヤの計算があふれて、白い線が光っていた */
  f=f.replace(/reflectedLight\.directSpecular \+= irradiance \*/g,'reflectedLight.directSpecular += dotNL * directLight.color *').replace(/sheenSpecular \+= irradiance \* BRDF_Sheen/g,'sheenSpecular += dotNL * directLight.color * BRDF_Sheen');
  f=f.replace('#include <lights_fragment_begin>','{vec3 nW=normalize(vNormal);avCurv=clamp(length(fwidth(nW))/max(length(fwidth(vFW)),1e-5)*.012,0.,1.);}\n#include <lights_fragment_begin>');
  /* くぼみ：環境光と映り込みを暗く（色つき）、直接光も少しだけ */
  f=f.replace('#include <aomap_fragment>',`#include <aomap_fragment>
{float ao=1.-vSk.x*uAOk;vec3 aoc=pow(vec3(ao),vec3(.75,.95,1.05));reflectedLight.indirectDiffuse*=aoc;reflectedLight.directDiffuse*=mix(vec3(1.),aoc,.3);reflectedLight.indirectSpecular*=ao*ao;reflectedLight.directSpecular*=mix(1.,ao,.6);}`);
  f=f.replace('#include <dithering_fragment>','#include <dithering_fragment>\nif(uDbg>.5)gl_FragColor=vec4(uDbg>1.5?vec3(vSk.y):vec3(1.-vSk.x),1.);');
  sh.fragmentShader=f}

/* ---------- 体の法線を強調（形はそのまま、陰影だけ筋肉・骨の起伏をはっきり） ---------- */
function sharpenNormals(nr,adj,n,k,iters){if(!adj)return nr;let A=nr.slice(),B=new Float32Array(nr.length);
  for(let it=0;it<iters;it++){for(let i=0;i<n;i++){const a=adj.off[i],b=adj.off[i+1];let x=A[i*3]*2,y=A[i*3+1]*2,z=A[i*3+2]*2;for(let q=a;q<b;q++){const j=adj.list[q];x+=A[j*3];y+=A[j*3+1];z+=A[j*3+2]}const l=Math.hypot(x,y,z)||1;B[i*3]=x/l;B[i*3+1]=y/l;B[i*3+2]=z/l}const t=A;A=B;B=t}
  const out=new Float32Array(nr.length);for(let i=0;i<n;i++){const kk=typeof k==='function'?k(i):k;let x=nr[i*3]+(nr[i*3]-A[i*3])*kk,y=nr[i*3+1]+(nr[i*3+1]-A[i*3+1])*kk,z=nr[i*3+2]+(nr[i*3+2]-A[i*3+2])*kk;const l=Math.hypot(x,y,z)||1;out[i*3]=x/l;out[i*3+1]=y/l;out[i*3+2]=z/l}
  return out}

/* ---------- 髪：束にまとめる ----------
   strands: [{pts:[[x,y,z]...],w,br,hu}]。毛根の近い毛を芯の毛（ガイド）に寄せる。毛先ほど強く（とがった毛束）。
   さらに毛ごとに「内側ほど暗い」値（頭からの距離）を持たせる */
function clump(strands,o){const T0=performance.now();const S=o.S,grad=o.grad,rnd=o.rnd;if(!strands.length)return;
  const R=o.sh||o.tb?.0065:o.tied?.007:.0095;/* 束の太さ（毛根の間隔） */const cell=R,H=new Map(),kk3=(a,b,c)=>((a+512)*1024+(b+512))*1024+(c+512),key=(x,y,z)=>kk3(Math.floor(x/cell),Math.floor(y/cell),Math.floor(z/cell));
  /* 芯の毛を間引いて選ぶ（ポアソン円盤のように重ならない） */const guides=[];
  const order=strands.map((_,i)=>i).sort(()=>rnd()-.5);
  for(const i of order){const p=strands[i].pts[0];let ok=true;const cx=Math.floor(p[0]/cell),cy=Math.floor(p[1]/cell),cz=Math.floor(p[2]/cell);
    for(let a=-1;a<=1&&ok;a++)for(let b=-1;b<=1&&ok;b++)for(let c=-1;c<=1&&ok;c++){const L=H.get(kk3(cx+a,cy+b,cz+c));if(!L)continue;for(const g of L){const q=strands[g].pts[0];if(Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])<R){ok=false;break}}}
    if(ok){guides.push(i);const k=key(p[0],p[1],p[2]);(H.get(k)||H.set(k,[]).get(k)).push(i)}}
  const gset=new Set(guides);
  /* 毛ごとに一番近い芯へ */
  for(let i=0;i<strands.length;i++){const sd=strands[i],p=sd.pts[0];if(gset.has(i)){sd.g=i;continue}let best=-1,bd=1e9;const cx=Math.floor(p[0]/cell),cy=Math.floor(p[1]/cell),cz=Math.floor(p[2]/cell);
    for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)for(let c=-2;c<=2;c++){const L=H.get(kk3(cx+a,cy+b,cz+c));if(!L)continue;for(const g of L){const q=strands[g].pts[0],d=Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);if(d<bd){bd=d;best=g}}}
    sd.g=best}
  /* 芯ごとの集まり具合（束ごとに少し違う）と、毛先の「ほつれ」 */const amt=new Map();for(const g of guides)amt.set(g,(o.tied?.55:o.sh||o.tb?.6:.82)*(.75+.35*rnd()));
  const tmp=[0,0,0];
  for(let i=0;i<strands.length;i++){const sd=strands[i];if(sd.g<0||sd.g===i)continue;const G=strands[sd.g].pts,P=sd.pts,m=P.length,gm=G.length,ca=amt.get(sd.g)*(rnd()<.08?.25:1),fr=rnd()*.25;
    let dl=[0,0,0];
    for(let k=1;k<m;k++){const f=k/(m-1),q=P[k];
      if(k>=gm){q[0]+=dl[0];q[1]+=dl[1];q[2]+=dl[2];continue}/* 芯より長い所は、最後のずれのまま */
      const g=G[k],dist=Math.hypot(q[0]-g[0],q[1]-g[1],q[2]-g[2]);
      /* 芯と離れて別の方へ流れた毛（肩で前後に分かれた等）は寄せない */
      const w=ca*Math.pow(ss(0,1,f),.7)*(1-fr*ss(.7,1,f))*ss(R*5,R*1.6,dist);
      tmp[0]=g[0]+(q[0]-g[0])*(1-w);tmp[1]=g[1]+(q[1]-g[1])*(1-w);tmp[2]=g[2]+(q[2]-g[2])*(1-w);
      dl=[tmp[0]-q[0],tmp[1]-q[1],tmp[2]-q[2]];q[0]=tmp[0];q[1]=tmp[1];q[2]=tmp[2]}}
  /* めり込み戻しと、内側ほど暗い値 */
  for(const sd of strands){const P=sd.pts,m=P.length,ao=new Float32Array(m);for(let k=0;k<m;k++){const q=P[k];let d=S(q[0],q[1],q[2]);if(k>0&&d<o.offMin){const g=grad(q),e=o.offMin-d;q[0]+=g[0]*e;q[1]+=g[1]*e;q[2]+=g[2]*e;d=o.offMin}
      ao[k]=.42+.58*ss(.002,.012,d)}sd.ao=ao}
  PS.avp.lastClumpMs=performance.now()-T0}
/* ---------- 髪のシェーダー（毛束カード用） ----------
   毛の向き（tng）を使ったツヤ：R＝白い主ツヤ（根元寄り）、TRT＝髪色の副ツヤ（毛先寄り・ちらつく）、TT＝逆光で透ける髪色。
   内側の毛（頂点の色の緑＝暗さ）ほど陰になり、ツヤも弱い */
function hair(sh){
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 tng;varying vec3 vT;varying vec3 vHW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvT=normalize(normalMatrix*tng);vHW=(modelMatrix*vec4(position,1.)).xyz;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vT;varying vec3 vHW;uniform vec3 uL;uniform vec3 uHC;
float hH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float kk(vec3 T,vec3 H,float e){float d=dot(T,H);return pow(sqrt(max(0.,1.-d*d)),e);}`)
   .replace('#include <output_fragment>',`{vec3 Vv=normalize(vViewPosition);vec3 Nn=normalize(vNormal)*(gl_FrontFacing?1.:-1.);vec3 Tt=normalize(vT);vec3 Ll=normalize(uL);vec3 Hh=normalize(Ll+Vv);
      float m=smoothstep(.2,.9,diffuseColor.a);float ao=clamp(vColor.g*1.35,0.,1.);
      /* 毛ごとにツヤの位置を少しずらす（束ごとのむら） */float jit=hH(floor(vHW.xz*900.))-.5;
      vec3 T1=normalize(Tt+Nn*(.1+.06*jit)),T2=normalize(Tt-Nn*(.22+.08*jit));
      float tl=dot(Tt,Ll);float kd=sqrt(max(0.,1.-tl*tl));/* カジヤ・ケイの拡散（毛の円柱） */
      float nl=clamp(dot(Nn,Ll)*.5+.5,0.,1.);float sh0=mix(.35,1.,nl);
      float R=kk(T1,Hh,90.)*.5;
      float TRT=kk(T2,Hh,24.)*(.75+.5*hH(floor(vHW.xy*1400.)));
      float TT=pow(clamp(dot(-Ll,Vv),0.,1.),6.)*.6;
      outgoingLight*=mix(.55,1.,ao)*(.85+.15*kd);
      float tipF=1.-.75*smoothstep(.8,1.,vUv.y);outgoingLight+=(vec3(1.,.97,.93)*R+uHC*(TRT*1.1+TT))*sh0*m*(.15+.85*ao*ao)*tipF;}
#include <output_fragment>`)}
/* ---------- 髪の下地（頭皮にぴったりの面）：短い毛が点々と生えた頭皮に見せる ----------
   細かい点（毛穴から出た毛）の間から、少しだけ肌が見える。刈り上げ・分け目・つむじで自然に見える */
function cap(sh,skinC){sh.uniforms.uCapSk={value:skinC};
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vCW;attribute float aCut;varying float vCut;').replace('#include <begin_vertex>','#include <begin_vertex>\nvCW=(modelMatrix*vec4(position,1.)).xyz;vCut=aCut;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vCW;varying float vCut;uniform vec3 uCapSk;
float cH(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float cN(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(cH(i),cH(i+vec3(1,0,0)),f.x),mix(cH(i+vec3(0,1,0)),cH(i+vec3(1,1,0)),f.x),f.y),mix(mix(cH(i+vec3(0,0,1)),cH(i+vec3(1,0,1)),f.x),mix(cH(i+vec3(0,1,1)),cH(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
   .replace('#include <color_fragment>',`#include <color_fragment>
{if(vCut>.001){float dn=cN(vCW*1100.)*.65+cN(vCW*2300.+7.)*.35;if(dn<vCut*1.15-.08)discard;}
 vec3 q=vCW*2600.;float fw=length(fwidth(q));float dots=cN(q)*.6+cN(q*2.1+3.)*.4;float k=smoothstep(.62,.38,dots);float near=1.-smoothstep(.4,1.4,fw);
 diffuseColor.rgb=mix(uCapSk*.55,diffuseColor.rgb,mix(.94,.62+.38*k,near));}`)}
/* ---------- 靴（作り直し） ----------
   足の形を前後に測った値（かかと→つま先の各断面の中心・幅・甲の高さ）から、本物の靴の部品を作る：
   ソール（中底＋黒っぽい外底・ふちの丸み・つま先の反り上がり・底の溝）、アッパー（つま先の箱・甲・かかとの芯）、
   履き口のふっくらした縁、スニーカーは舌（タン）・はと目・交差する靴ひも、ステッチと革のしぼは凹凸の絵で。
   返す値：[{pos,uv,idx,mat:'upper'|'sole'|'out'|'lace'|'rim'}]（足の向きの座標のまま。動きは呼び出し側で付ける） */
const shoeTexC={};
function shoeTex(kind){if(shoeTexC[kind])return shoeTexC[kind];const soleT=kind.endsWith('_sole');kind=kind.replace('_sole','');const W=1024,H=512,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
  /* 凹凸：灰色(128)が平ら。暗いほどへこむ */g.fillStyle='rgb(128,128,128)';g.fillRect(0,0,W,H);
  let sd=3;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
  /* 革のしぼ・布の目 */const im=g.getImageData(0,0,W,H),d=im.data;for(let i=0;i<d.length;i+=4){const v=128+(rnd()-.5)*(kind==='boots'?10:kind==='sneaker'?6:3);d[i]=d[i+1]=d[i+2]=v}g.putImageData(im,0,0);g.filter='blur(1px)';g.drawImage(c,0,0);g.filter='none';
  /* u（0→1）は断面を一周（0:外側の横 .25:甲 .5:内側の横 .75:底）、v（0→1）はかかと→つま先 */
  const X=u=>u*W,Y=v=>(1-v)*H;
  const stitch=(pts,col)=>{g.strokeStyle=col||'rgba(40,40,40,.9)';g.lineWidth=2.2;g.setLineDash([7,5]);g.beginPath();pts.forEach(([u,v],i)=>i?g.lineTo(X(u),Y(v)):g.moveTo(X(u),Y(v)));g.stroke();g.setLineDash([])};
  const seam=(pts,w)=>{g.strokeStyle='rgba(60,60,60,1)';g.lineWidth=w||3;g.beginPath();pts.forEach(([u,v],i)=>i?g.lineTo(X(u),Y(v)):g.moveTo(X(u),Y(v)));g.stroke()};
  const curve=(f,a,b,n)=>{const r=[];for(let i=0;i<=n;i++){const t=a+(b-a)*i/n;r.push(f(t))}return r};
  if(soleT){}else if(kind==='sneaker'){
    /* つま先の重ね（トゥキャップ）の縫い目：甲を横切る弧 */for(const o of [0,.012]){seam(curve(u=>[u,.79-o+.05*Math.sin(Math.PI*u/.5)*0],-.02,.52,40),2);stitch(curve(u=>[u,.775-o-.035*Math.pow(Math.sin(Math.PI*u/.5),2)],-.02,.52,40))}
    /* 横のパネル（かかとから甲へ流れる帯）：両側に */for(const sx of [0,1]){const base=sx?.5:0,dir=sx?1:-1;const f=t=>[base+dir*(-.02+.11*Math.sin(Math.PI*Math.min(1,t/.7))),t];seam(curve(f,.08,.72,40),2.5);stitch(curve(t=>{const q=f(t);return[q[0]+dir*-.012,q[1]]},.08,.72,40))}
    /* かかとの芯（ヒールカウンター） */for(const sx of [0,1]){const base=sx?.5:0,dir=sx?1:-1;seam(curve(t=>[base+dir*(.05+.2*t/.3),t],0,.3,20),2.5);stitch(curve(t=>[base+dir*(.05+.2*t/.3)-dir*.012,t],0,.3,20))}
    /* 甲の通気穴（つま先の箱） */g.fillStyle='rgba(30,30,30,1)';for(let r=0;r<4;r++)for(let k=0;k<9;k++){const u=.13+k*.03+(r%2)*.015,v=.86+r*.022;if(u>.38)continue;g.beginPath();g.arc(X(u),Y(v),3,0,7);g.fill()}}
  else if(kind==='loafer'){/* モカシン縫い（甲を囲むU字）とサドル */const U=t=>[.25+.17*Math.cos(t),.62+.28*Math.sin(t)];seam(curve(U,-Math.PI*.5,Math.PI*1.5,60),3.5);stitch(curve(t=>{const q=U(t);return[.25+(q[0]-.25)*1.08,.62+(q[1]-.62)*1.06]},-Math.PI*.5,Math.PI*1.5,60));seam(curve(u=>[u,.5],.06,.44,20),3);seam(curve(u=>[u,.44],.06,.44,20),3)}
  else if(kind==='boots'){for(const sx of [0,1]){const b=sx?.5:0,dir=sx?1:-1;seam(curve(t=>[b+dir*(.02+.16*t),t*.5],0,1,20),3);stitch(curve(t=>[b+dir*(.03+.16*t),t*.5],0,1,20))}stitch(curve(u=>[u,.78],0,.5,30))}
  else{/* パンプス・ヒール：つま先のきれいな縫い目だけ */stitch(curve(u=>[u,.06],-.02,.52,20))}
  /* 底（u .55〜.95）：溝（トレッド） */if(soleT&&kind!=='pumps'&&kind!=='heel'){g.fillStyle='rgba(70,70,70,1)';for(let v=.03;v<.98;v+=.028){const u0=.58,u1=.92;for(let u=u0;u<u1;u+=.035)g.fillRect(X(u),Y(v),W*.022,H*.012)}}
  const t=new THREE.CanvasTexture(c);t.wrapS=THREE.RepeatWrapping;t.anisotropy=8;shoeTexC[kind+(soleT?'_sole':'')]=t;return t}
function shoe(o){const sm=(A0,it,keepMax)=>{let A=A0.slice();for(let k=0;k<it;k++){const B=A.slice();for(let i=1;i<A.length-1;i++)A[i]=(B[i-1]+2*B[i]+B[i+1])/4}if(keepMax!=null){for(let i=0;i<A.length;i++)A[i]=keepMax>0?Math.max(A[i],A0[i]):Math.min(A[i],A0[i]);for(let k=0;k<3;k++){const B=A.slice();for(let i=1;i<A.length-1;i++)A[i]=(B[i-1]+2*B[i]+B[i+1])/4}}return A};
  /* 足の測り値のでこぼこを靴の形に持ち込まない（革は張りがあるのでなめらか） */o=Object.assign({},o,{X0:sm(o.X0,8,-1),X1:sm(o.X1,8,1),YT:sm(o.YT,10,1)});
  const {ZA,ZB,X0,X1,YT,NZ,kind}=o,T=o.T,col=Math.max(.05,Math.min(T.top,.075)),heelT=!!T.heel,low=kind==='pumps'||kind==='heel';
  const at=(A,t)=>{const f=t*NZ,i=Math.max(0,Math.min(NZ-1,Math.floor(f))),u=Math.min(1,f-i);return A[i]+(A[i+1]-A[i])*u};
  const e=low?.004:.0055,soleH=Math.max(.008,Math.min(T.h+.006,.034)),yb=-T.h;
  const spring=t=>(low?0:kind==='boots'?.008:kind==='loafer'?.009:.014)*Math.pow(ss(.74,1,t),1.6)+(low?0:.003*ss(.06,0,t));
  const endW=t=>{const toe=t>.8?Math.sqrt(Math.max(0,1-((t-.8)/.2)**2)):1,heel=t<.13?Math.sqrt(Math.max(0,1-((.13-t)/.13)**2)):1;return Math.max(.02,Math.min(toe,heel))};
  const NT=72,K=64,ts=[];for(let i=0;i<=NT;i++){const q=i/NT;ts.push(.5-.5*Math.cos(Math.PI*q))}/* 端ほど細かく */
  const out=[];const push=(pos,uv,idx,mat)=>out.push({pos:new Float32Array(pos),uv:new Float32Array(uv),idx,mat});
  /* --- ソール：平面の輪郭を、高さごとに少しずつ内側へ（ふちの丸み） --- */
  const outline=(grow)=>{const L=[],R=[];for(const t of ts){const z=ZA+(ZB-ZA)*t,cx=(at(X0,t)+at(X1,t))/2,hw=((at(X1,t)-at(X0,t))/2+e+grow)*(.42+.58*endW(t));R.push([cx+hw,z,t]);L.push([cx-hw,z,t])}return R.concat(L.reverse())};
  {const prof=low?[[0,0],[.0015,.001],[soleH*.6,.0015],[soleH,0]]:[[0,-.002],[.002,.0008],[.0045,.0012],[soleH*.55,.004],[soleH-.003,.0035],[soleH,.0005]];
    const O=outline(0),M=O.length,pos=[],uv=[],idx=[];
    for(let r=0;r<prof.length;r++){const [hh,gr]=prof[r];const Og=outline(gr);for(let j=0;j<M;j++){const [x,z,t]=Og[j];pos.push(x,yb+hh+spring(t),z);uv.push(.975,.5)}}
    for(let r=0;r<prof.length-1;r++)for(let j=0;j<M;j++){const a=r*M+j,b=r*M+(j+1)%M,c=a+M,d=b+M;idx.push(a,b,c,b,d,c)}
    /* 底面（外底）：中心から放射に */const cb=pos.length/3;let mx=0,mz=0;for(let j=0;j<M;j++){mx+=pos[j*3];mz+=pos[j*3+2]}pos.push(mx/M,yb+spring(.5)+.001,mz/M);uv.push(.75,.5);
    const bot=[];for(let j=0;j<M;j++){bot.push(j)}const pb=pos.length/3;for(let j=0;j<M;j++){pos.push(pos[j*3],pos[j*3+1],pos[j*3+2]);const t=O[j][2];uv.push(.58+.34*(j<M/2?.85:.15),t)}
    for(let j=0;j<M;j++)idx.push(cb,pb+(j+1)%M,pb+j);
    /* 上面（足の下、見えない）を閉じる */const top=(prof.length-1)*M,ct=pos.length/3;pos.push(mx/M,yb+soleH+spring(.5),mz/M);uv.push(.75,.5);for(let j=0;j<M;j++)idx.push(ct,top+j,top+(j+1)%M);
    /* ソールの色：外底（下の数段）を濃く */const outIdx=[],midIdx=[];for(let q=0;q<idx.length;q+=3){const ys=Math.min(pos[idx[q]*3+1],pos[idx[q+1]*3+1],pos[idx[q+2]*3+1])-yb;(ys<.0035&&!low?outIdx:midIdx).push(idx[q],idx[q+1],idx[q+2])}
    push(pos,uv,midIdx,'sole');out.push({pos:out[out.length-1].pos,uv:out[out.length-1].uv,idx:outIdx,mat:'out'})}
  /* --- アッパー：断面を一周（下は平ら、横はほぼ垂直、上は丸い甲） --- */
  const ys0=t=>yb+soleH-.004+spring(t)*.9;
  const Htop=t=>{let yt=at(YT,t)+e;const w=ss(.36,.56,t);yt=col*(1-w)+Math.max(yt,col*.9*(1-ss(.5,.72,t)))*w;if(low){const lw=.03+.012*ss(.2,.62,t);yt=Math.min(yt,lw)+(yt-Math.min(yt,lw))*ss(.56,.74,t)}yt=Math.max(yt,t>.75?.03:.04);return yt};
  const sec=(t,a)=>{const z=ZA+(ZB-ZA)*t,cx=(at(X0,t)+at(X1,t))/2,ew=endW(t),hw=((at(X1,t)-at(X0,t))/2+e)*(.42+.58*ew),ys=ys0(t),toeH=t>.8?Math.pow(Math.max(0,1-((t-.8)/.2)**2),.55):1,H=(Htop(t)-ys)*(.35+.65*toeH)+ys;
    const c=Math.cos(a),s=Math.sin(a);let x,y;const hb=t<.1?Math.pow(Math.max(0,1-((.1-t)/.1)**2),.35):1;if(s>=0){x=cx+hw*Math.sign(c)*Math.pow(Math.abs(c),.55);y=ys+(H-ys)*hb*Math.pow(s,.7)}else{x=cx+hw*Math.sign(c)*Math.pow(Math.abs(c),.22);y=ys-.003*Math.pow(-s,.5)}
    return[x,y,z]};
  {const pos=[],uv=[],idx=[];for(let i=0;i<=NT;i++){const t=ts[i];for(let j=0;j<=K;j++){const a=j/K*Math.PI*2;pos.push(...sec(t,a));uv.push(j/K,t)}}
    for(let i=0;i<NT;i++)for(let j=0;j<K;j++){const a=i*(K+1)+j,b=a+1,c=a+K+1,d=c+1;idx.push(a,c,b,b,c,d)}
    /* かかと・つま先の端を閉じる */for(const [i,fl] of [[0,1],[NT,0]]){let mx=0,my=0,mz=0;for(let j=0;j<K;j++){const v=(i*(K+1)+j)*3;mx+=pos[v];my+=pos[v+1];mz+=pos[v+2]}const cc=pos.length/3;pos.push(mx/K,my/K,mz/K);uv.push(.25,i?.99:.01);const rb=pos.length/3;for(let j=0;j<=K;j++){const v=(i*(K+1)+j)*3;pos.push(pos[v],pos[v+1],pos[v+2]);uv.push(.25,i?.99:.01)}for(let j=0;j<K;j++){const a=rb+j,b=a+1;if(fl)idx.push(cc,b,a);else idx.push(cc,a,b)}}
    push(pos,uv,idx,'upper')}
  /* --- 履き口のふっくらした縁（足首のまわりの輪）：脚の断面に沿わせる --- */
  if(o.leg&&o.leg.length>5){const L=o.leg,n=L.length,pos=[],uv=[],idx=[],NC=10,rr=low?.0025:.0055;for(let i=0;i<=n;i++){const p=L[i%n],q=L[(i+1)%n],pr=L[(i-1+n)%n];let tx=q[0]-pr[0],tz=q[2]-pr[2];const tl=Math.hypot(tx,tz)||1;tx/=tl;tz/=tl;const nx=tz,nz=-tx;/* 外向き */
      for(let j=0;j<=NC;j++){const an=j/NC*Math.PI*2,c=Math.cos(an),s2=Math.sin(an);pos.push(p[0]+nx*c*rr*1.1,p[1]+s2*rr,p[2]+nz*c*rr*1.1);uv.push(.25,.2)}}
    for(let i=0;i<n;i++)for(let j=0;j<NC;j++){const a=i*(NC+1)+j,b=a+1,c=a+NC+1,d=c+1;idx.push(a,b,c,b,d,c)}push(pos,uv,idx,'rim')}
  /* --- スニーカー：舌・はと目・靴ひも --- */
  if(kind==='sneaker'){const topY=(t,x)=>{const cx=(at(X0,t)+at(X1,t))/2,hw=((at(X1,t)-at(X0,t))/2+e)*(.42+.58*endW(t)),ys=ys0(t),toeH=t>.8?Math.pow(Math.max(0,1-((t-.8)/.2)**2),.55):1,H=(Htop(t)-ys)*(.35+.65*toeH)+ys,r=Math.min(.999,Math.abs(x-cx)/hw),c=Math.pow(r,1/.55),s=Math.sqrt(Math.max(0,1-c*c));return ys+(H-ys)*Math.pow(s,.7)};
    const t0=.44,t1=.68,NE=6,pts=[];for(let k=0;k<NE;k++){const t=t0+(t1-t0)*k/(NE-1),z=ZA+(ZB-ZA)*t,cx=(at(X0,t)+at(X1,t))/2,hw=(at(X1,t)-at(X0,t))/2,w=hw*(.3-.08*k/(NE-1));pts.push([[cx-w,topY(t,cx-w)+.0035,z],[cx+w,topY(t,cx+w)+.0035,z]])}
    /* 舌：ひもの下の少し盛り上がった帯（履き口の前まで） */{const pos=[],uv=[],idx=[],NS=24,NW=8;for(let i=0;i<=NS;i++){const t=t0-.12+(t1+.06-(t0-.12))*i/NS,z=ZA+(ZB-ZA)*t,cx=(at(X0,t)+at(X1,t))/2,hw=(at(X1,t)-at(X0,t))/2*.26;for(let j=0;j<=NW;j++){const u=j/NW*2-1,x=cx+u*hw,lift=.0012+.0018*(1-u*u)+(t<t0?.004*ss(t0,t0-.12,t):0);pos.push(x,topY(t,x)+lift,z);uv.push(.25+u*.04,t)}}
      for(let i=0;i<NS;i++)for(let j=0;j<NW;j++){const a=i*(NW+1)+j,b=a+1,c=a+NW+1,d=c+1;idx.push(a,c,b,b,c,d)}push(pos,uv,idx,'upper')}
    /* ひも：はと目を交差してつなぐ細い管 */{const pos=[],uv=[],idx=[],tube=(A,B,r)=>{const NC=6,NS=6,base=pos.length/3;let dx=B[0]-A[0],dy=B[1]-A[1],dz=B[2]-A[2];const L=Math.hypot(dx,dy,dz)||1;dx/=L;dy/=L;dz/=L;let ux=-dz,uy=0,uz=dx;const ul=Math.hypot(ux,uz)||1;ux/=ul;uz/=ul;const vx=dy*uz-dz*uy,vy=dz*ux-dx*uz,vz=dx*uy-dy*ux;
        for(let i=0;i<=NS;i++){const f=i/NS,arc=.0025*Math.sin(Math.PI*f),px=A[0]+(B[0]-A[0])*f,py=A[1]+(B[1]-A[1])*f+arc,pz=A[2]+(B[2]-A[2])*f;for(let j=0;j<=NC;j++){const an=j/NC*Math.PI*2,c=Math.cos(an)*r,s2=Math.sin(an)*r*.55;pos.push(px+ux*c+vx*s2,py+uy*c+vy*s2,pz+uz*c+vz*s2);uv.push(.25,.6)}}
        for(let i=0;i<NS;i++)for(let j=0;j<NC;j++){const a=base+i*(NC+1)+j,b=a+1,c=a+NC+1,d=c+1;idx.push(a,c,b,b,c,d)}};
      for(let k=0;k<NE-1;k++){tube(pts[k][0],pts[k+1][1],.0019);tube(pts[k][1],pts[k+1][0],.0019)}tube(pts[NE-1][0],pts[NE-1][1],.0019);
      /* 結び目と垂れたひも */const tp=pts[0],mid=[(tp[0][0]+tp[1][0])/2,(tp[0][1]+tp[1][1])/2+.004,tp[0][2]];tube(tp[0],mid,.0021);tube(tp[1],mid,.0021);for(const sx of [-1,1]){tube(mid,[mid[0]+sx*.016,mid[1]+.003,mid[2]-.012],.0024);tube(mid,[mid[0]+sx*.01,mid[1]-.022,mid[2]+.004],.0017)}
      push(pos,uv,idx,'lace')}
    /* はと目（金属の小さな輪の代わりに少し濃い円盤） */{const pos=[],uv=[],idx=[];for(const pr of pts)for(const p of pr){const base=pos.length/3;pos.push(p[0],p[1]+.0004,p[2]);uv.push(.25,.5);for(let j=0;j<10;j++){const an=j/10*Math.PI*2;pos.push(p[0]+Math.cos(an)*.0032,p[1]-.0004,p[2]+Math.sin(an)*.0032);uv.push(.25,.5)}for(let j=0;j<10;j++)idx.push(base,base+1+(j+1)%10,base+1+j)}push(pos,uv,idx,'rim')}}
  return out}
/* ---------- CLO のような髪（なめらかな髪の面に描く） ----------
   uv.x＝頭のまわり、uv.y＝根元→毛先。tng＝毛の流れ。細い筋（明るさのむら＋筋に沿った凹凸）、白い主ツヤと髪色の副ツヤ、
   毛先（aCut）は束ごとに長さを変えて櫛状に抜く。裏側は暗く */
function shellHair(sh){
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 tng;attribute float aCut;varying vec3 vT;varying vec2 vHU;varying float vCut;').replace('#include <begin_vertex>','#include <begin_vertex>\nvT=normalize(normalMatrix*tng);vHU=uv;vCut=aCut;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vT;varying vec2 vHU;varying float vCut;uniform vec3 uL;uniform vec3 uHC;
float sH1(float x){return fract(sin(x*127.1)*43758.5453);}
float sN1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(sH1(i),sH1(i+1.),f);}
float strands(float u){return sN1(u*9.)*.4+sN1(u*26.+3.)*.35+sN1(u*80.+7.)*.25;}
float kk(vec3 T,vec3 H,float e){float d=dot(T,H);return pow(sqrt(max(0.,1.-d*d)),e);}`)
  .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
  if(vCut>.001){float u=vHU.x;float cl=sN1(u*4.)*.6+sN1(u*14.+2.)*.3+sH1(floor(u*60.))*.1;if(vCut>.05+cl*.95)discard;}`)
  .replace('#include <color_fragment>',`#include <color_fragment>
  float sv=strands(vHU.x+sN1(vHU.y*3.)*.02);diffuseColor.rgb*=.55+.8*sv;if(!gl_FrontFacing)diffuseColor.rgb*=.45;`)
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
  {float e=.0015;float d=strands(vHU.x+e)-strands(vHU.x-e);vec3 B=normalize(cross(normal,normalize(vT)));normal=normalize(normal+B*d*.35);}`)
  .replace('#include <output_fragment>',`{vec3 Vv=normalize(vViewPosition);vec3 Nn=normalize(normal);vec3 Tt=normalize(vT);vec3 Ll=normalize(uL);vec3 Hh=normalize(Ll+Vv);
    float jit=sN1(vHU.x*30.)-.5;vec3 T1=normalize(Tt+Nn*(.08+.12*jit)),T2=normalize(Tt-Nn*(.2+.1*jit));
    float nl=clamp(dot(Nn,Ll)*.5+.5,0.,1.);float R=kk(T1,Hh,70.)*.5;float TRT=kk(T2,Hh,18.)*(.5+.7*sN1(vHU.x*20.));
    float bk=gl_FrontFacing?1.:.25;outgoingLight+=(vec3(1.,.97,.93)*R+uHC*TRT*.9)*mix(.3,1.,nl)*(.55+.45*sv)*bk;}
#include <output_fragment>`)}
PS.avp={shellHair,shoe,shoeTex,cap,hair,clump,bodyShade,skin,skinU:U,sharpenNormals,ss};
})();
