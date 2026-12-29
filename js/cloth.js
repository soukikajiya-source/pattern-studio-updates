/* 布シミュレーション：型紙パーツを格子でメッシュ化 → 体の周りに配置 → 縫製ペアで引き寄せ → Verlet＋位置拘束で落ち着かせる */
(()=>{
const G=PS.G;
/* 生地：物性（重さ g/m²・曲げ・せん断・伸び〈小さいほど伸びる〉・減衰・厚み mm）と見た目（vis：織り・つや・透け） */
const FAB={
  cotton:{name:'コットン（ブロード）',cat:'薄手・普通',weight:150,bend:.1,shear:.8,stretch:1,damp:.986,limit:true,thick:.4,rmin:1.3,vis:{w:'plain',r:.88,sh:.35}},
  oxford:{name:'オックスフォード',cat:'薄手・普通',weight:160,bend:.14,shear:.85,stretch:1,damp:.985,limit:true,thick:.5,rmin:1.6,vis:{w:'basket',r:.9,sh:.3}},
  gauze:{name:'ダブルガーゼ',cat:'薄手・普通',weight:110,bend:.025,shear:.4,stretch:.9,damp:.989,limit:true,thick:.8,rmin:0.5,vis:{w:'gauze',r:.95,sh:.45}},
  linen:{name:'リネン',cat:'薄手・普通',weight:180,bend:.22,shear:.9,stretch:1,damp:.984,limit:true,thick:.5,rmin:1.8,vis:{w:'slub',r:.92,sh:.25}},
  poly:{name:'ポリエステル',cat:'薄手・普通',weight:120,bend:.06,shear:.6,stretch:1,damp:.988,limit:true,thick:.3,rmin:0.9,vis:{w:'plain',r:.6,sh:.5}},
  silk:{name:'シルク',cat:'薄手・とろみ',weight:60,bend:.008,shear:.35,stretch:1,damp:.993,limit:true,thick:.2,rmin:0.3,vis:{w:'fine',r:.42,sh:.9,shr:.35}},
  chiffon:{name:'シフォン',cat:'薄手・とろみ',weight:45,bend:.004,shear:.3,stretch:.95,damp:.994,limit:true,thick:.15,rmin:0.2,vis:{w:'fine',r:.6,sh:.7,op:.55}},
  georgette:{name:'ジョーゼット',cat:'薄手・とろみ',weight:70,bend:.006,shear:.32,stretch:.9,damp:.993,limit:true,thick:.2,rmin:0.25,vis:{w:'crepe',r:.8,sh:.5,op:.8}},
  satin:{name:'サテン',cat:'薄手・とろみ',weight:120,bend:.03,shear:.5,stretch:1,damp:.99,limit:true,thick:.3,rmin:0.45,vis:{w:'satin',r:.28,sh:1,shr:.25,coat:.15}},
  organza:{name:'オーガンジー',cat:'透ける・ネット',weight:40,bend:.05,shear:.7,stretch:1,damp:.99,limit:true,thick:.15,rmin:0.9,vis:{w:'fine',r:.35,sh:.9,op:.42}},
  tulle:{name:'チュール',cat:'透ける・ネット',weight:25,bend:.02,shear:.5,stretch:.8,damp:.992,limit:true,thick:.2,rmin:0.35,vis:{w:'net',r:.6,sh:.5,alpha:'net'}},
  lace:{name:'レース',cat:'透ける・ネット',weight:90,bend:.02,shear:.4,stretch:.85,damp:.99,limit:true,thick:.4,rmin:0.4,vis:{w:'lace',r:.7,sh:.4,alpha:'lace'}},
  wool:{name:'ウール',cat:'厚手・ジャケット',weight:260,bend:.3,shear:.85,stretch:1,damp:.982,limit:true,thick:1,rmin:2.2,vis:{w:'wool',r:.95,sh:.6,shr:.8}},
  gabardine:{name:'ギャバジン',cat:'厚手・ジャケット',weight:240,bend:.32,shear:.9,stretch:1,damp:.975,friction:1.2,limit:true,thick:.6,rmin:2.2,vis:{w:'twill',r:.82,sh:.35}},
  tweed:{name:'ツイード',cat:'厚手・ジャケット',weight:380,bend:.45,shear:.92,stretch:1,damp:.98,limit:true,thick:1.6,rmin:3,vis:{w:'tweed',r:.98,sh:.5,shr:.9}},
  denim:{name:'デニム',cat:'厚手・ジャケット',weight:400,bend:.75,shear:1,stretch:1,damp:.962,limit:true,thick:.9,friction:1.6,rmin:3.8,vis:{w:'twill',r:1,sh:.1,shr:.95}},
  sdenim:{name:'ストレッチデニム',cat:'厚手・ジャケット',weight:340,bend:.55,shear:.8,stretch:.6,stretchX:0.5,stretchY:0.9,damp:.966,friction:1.5,limit:false,thick:.8,rmin:3,vis:{w:'twill',r:.98,sh:.12,shr:.9}},
  canvas:{name:'キャンバス（帆布）',cat:'厚手・ジャケット',weight:420,bend:.9,shear:1,stretch:1,damp:.964,friction:1.5,limit:true,thick:1.2,rmin:5.5,vis:{w:'basket',r:.97,sh:.2}},
  corduroy:{name:'コーデュロイ',cat:'起毛・ふわふわ',weight:320,bend:.35,shear:.85,stretch:1,damp:.981,limit:true,thick:1.5,rmin:2.6,vis:{w:'cord',r:.95,sh:.8,shr:.5}},
  velvet:{name:'ベルベット',cat:'起毛・ふわふわ',weight:300,bend:.2,shear:.7,stretch:1,damp:.984,limit:true,thick:1.4,rmin:1.6,vis:{w:'pile',r:1,sh:1,shr:.3}},
  fleece:{name:'フリース',cat:'起毛・ふわふわ',weight:280,bend:.12,shear:.5,stretch:.6,stretchX:0.55,stretchY:0.75,damp:.985,limit:false,thick:2.5,rmin:1.6,vis:{w:'fleece',r:1,sh:.7,shr:.9}},
  suede:{name:'スエード',cat:'起毛・ふわふわ',weight:500,bend:.8,shear:.95,stretch:1,damp:.978,limit:true,thick:1.2,rmin:3.5,vis:{w:'suede',r:1,sh:.5,shr:.6}},
  knit:{name:'ニット（天竺・ジャージー）',cat:'伸びる',weight:200,bend:.04,shear:.3,stretch:.35,stretchX:0.3,stretchY:0.55,damp:.988,limit:false,thick:.6,rmin:0.55,vis:{w:'knit',r:.9,sh:.4}},
  rib:{name:'リブ',cat:'伸びる',weight:260,bend:.06,shear:.25,stretch:.25,stretchX:0.18,stretchY:0.5,damp:.987,limit:false,thick:1,rmin:0.7,vis:{w:'rib',r:.9,sh:.4}},
  sweat:{name:'スウェット（裏毛）',cat:'伸びる',weight:300,bend:.15,shear:.5,stretch:.5,stretchX:0.45,stretchY:0.7,damp:.985,limit:false,thick:1.4,rmin:1.5,vis:{w:'knit',r:.95,sh:.45}},
  spandex:{name:'ストレッチ（スパンデックス）',cat:'伸びる',weight:180,bend:.02,shear:.2,stretch:.2,stretchX:0.18,stretchY:0.25,damp:.99,limit:false,thick:.4,rmin:0.35,vis:{w:'fine',r:.5,sh:.6,coat:.1}},
  leather:{name:'レザー（本革）',cat:'革・特殊',weight:900,bend:1.2,shear:1,stretch:1,damp:.975,limit:true,thick:1.2,friction:1.3,rmin:4.5,vis:{w:'leather',r:.55,sh:.2,coat:.3}},
  fauxlea:{name:'フェイクレザー',cat:'革・特殊',weight:600,bend:.9,shear:1,stretch:.9,damp:.976,limit:true,thick:1,rmin:3.6,vis:{w:'leather',r:.4,sh:.15,coat:.5}},
  nylon:{name:'ナイロン（タフタ）',cat:'革・特殊',weight:70,bend:.05,shear:.6,stretch:1,damp:.99,limit:true,thick:.15,friction:.7,rmin:0.9,vis:{w:'fine',r:.32,sh:.5,coat:.25}},
  cableknit:{name:'ケーブル編みニット（縄編み）',cat:'伸びる',weight:420,bend:.18,shear:.3,stretch:.4,stretchX:0.32,stretchY:0.6,damp:.985,limit:false,thick:5,friction:1.2,rmin:2.2,vis:{w:'cable',r:.95,sh:.45}},
  waffle:{name:'ワッフル',cat:'伸びる',weight:240,bend:.08,shear:.4,stretch:.6,damp:.986,limit:false,thick:2.5,rmin:1.2,vis:{w:'waffle',r:.92,sh:.35}},
  wcord:{name:'太畝コーデュロイ',cat:'起毛・ふわふわ',weight:380,bend:.42,shear:.85,stretch:1,damp:.98,limit:true,thick:2.5,rmin:3,vis:{w:'wcord',r:.95,sh:.85,shr:.5}},
  down:{name:'ダウン（キルト）',cat:'革・特殊',weight:220,bend:.4,shear:.6,stretch:1,damp:.98,limit:true,thick:6,friction:.7,rmin:6,vis:{w:'quilt',r:.35,sh:.5,coat:.3}},
  poplin:{name:'ポプリン',cat:'薄手・普通',weight:120,bend:.07,shear:.75,stretch:1,damp:.987,limit:true,thick:.3,rmin:1.0,vis:{w:'plain',r:.8,sh:.4}},
  chambray:{name:'シャンブレー',cat:'薄手・普通',weight:140,bend:.09,shear:.8,stretch:1,damp:.986,limit:true,thick:.35,rmin:1.2,vis:{w:'slub',r:.88,sh:.3}},
  seersucker:{name:'シアサッカー',cat:'薄手・普通',weight:130,bend:.06,shear:.6,stretch:.95,damp:.987,limit:true,thick:.9,rmin:0.9,vis:{w:'crepe',r:.9,sh:.3}},
  voile:{name:'ボイル',cat:'薄手・とろみ',weight:60,bend:.01,shear:.4,stretch:1,damp:.992,limit:true,thick:.15,rmin:0.35,vis:{w:'fine',r:.8,sh:.4,op:.7}},
  cdc:{name:'クレープデシン',cat:'薄手・とろみ',weight:85,bend:.009,shear:.35,stretch:.95,damp:.993,limit:true,thick:.2,rmin:0.3,vis:{w:'crepe',r:.6,sh:.7}},
  taffeta:{name:'タフタ',cat:'薄手・とろみ',weight:90,bend:.09,shear:.8,stretch:1,damp:.989,limit:true,thick:.2,rmin:1.4,vis:{w:'satin',r:.35,sh:.9,shr:.3}},
  chino:{name:'チノ（ツイル）',cat:'厚手・ジャケット',weight:260,bend:.36,shear:.9,stretch:1,damp:.972,friction:1.3,limit:true,thick:.6,rmin:2.2,vis:{w:'twill',r:.85,sh:.3}},
  flannel:{name:'フランネル',cat:'起毛・ふわふわ',weight:220,bend:.15,shear:.7,stretch:1,damp:.984,limit:true,thick:1,rmin:1.6,vis:{w:'wool',r:.95,sh:.2}},
  melton:{name:'メルトン',cat:'厚手・ジャケット',weight:480,bend:.6,shear:.9,stretch:1,damp:.979,limit:true,thick:2.2,rmin:3.2,vis:{w:'wool',r:.97,sh:.15}},
  cashmere:{name:'カシミヤ',cat:'起毛・ふわふわ',weight:300,bend:.12,shear:.6,stretch:.95,damp:.985,limit:true,thick:1.4,rmin:1.4,vis:{w:'wool',r:.9,sh:.35}},
  boucle:{name:'ブークレ',cat:'厚手・ジャケット',weight:400,bend:.35,shear:.8,stretch:.95,damp:.981,limit:true,thick:2.5,rmin:2.4,vis:{w:'tweed',r:.98,sh:.15}},
  moleskin:{name:'モールスキン',cat:'起毛・ふわふわ',weight:340,bend:.4,shear:.9,stretch:1,damp:.98,limit:true,thick:1.2,rmin:2.6,vis:{w:'suede',r:.92,sh:.2}},
  ponte:{name:'ポンチ（ダブルニット）',cat:'伸びる',weight:300,bend:.12,shear:.35,stretch:.5,stretchX:0.45,stretchY:0.65,damp:.985,limit:false,thick:1.2,rmin:1.4,vis:{w:'knit',r:.85,sh:.3}},
  scuba:{name:'ダンボールニット（スクーバ）',cat:'伸びる',weight:330,bend:.25,shear:.4,stretch:.55,stretchX:0.5,stretchY:0.7,damp:.983,limit:false,thick:2.5,rmin:2.2,vis:{w:'knit',r:.6,sh:.5}},
  terry:{name:'タオル（パイル）',cat:'起毛・ふわふわ',weight:400,bend:.2,shear:.5,stretch:.85,damp:.983,limit:true,thick:3,rmin:2,vis:{w:'pile',r:.98,sh:.1}},
  mesh:{name:'メッシュ',cat:'透ける・ネット',weight:110,bend:.05,shear:.4,stretch:.6,stretchX:0.55,stretchY:0.7,damp:.988,limit:false,thick:.6,rmin:0.8,vis:{w:'net',r:.7,sh:.4,op:.6}},
  sequin:{name:'スパンコール',cat:'革・特殊',weight:380,bend:.35,shear:.7,stretch:.9,damp:.982,limit:true,thick:1,friction:.5,rmin:1.8,vis:{w:'sequin',r:.22,sh:.3,metal:.75,coat:.6,ccr:.15}},
  lame:{name:'ラメ（メタリック）',cat:'革・特殊',weight:140,bend:.05,shear:.55,stretch:1,damp:.988,limit:true,thick:.3,rmin:.7,vis:{w:'fine',r:.3,sh:.4,metal:.6,coat:.3}},
  pvc:{name:'ビニール（PVC・透明）',cat:'革・特殊',weight:420,bend:.9,shear:1,stretch:1,damp:.975,limit:true,thick:.5,friction:1.4,rmin:2.5,vis:{w:'neo',r:.08,sh:0,coat:1,ccr:.05,op:.45}},
  fur:{name:'フェイクファー',cat:'起毛・ふわふわ',weight:450,bend:.5,shear:.7,stretch:.95,damp:.978,limit:true,thick:12,friction:1.6,rmin:3,vis:{w:'fur',r:1,sh:1,shr:.9}},
  neoprene:{name:'ネオプレン（ウェットスーツ）',cat:'伸びる',weight:520,bend:.8,shear:.5,stretch:.6,stretchX:.55,stretchY:.65,damp:.98,limit:false,thick:3,friction:1.2,rmin:3,vis:{w:'neo',r:.6,sh:.2}},
  ripstop:{name:'リップストップ',cat:'革・特殊',weight:80,bend:.07,shear:.75,stretch:1,damp:.989,limit:true,thick:.2,friction:.6,rmin:1.3,vis:{w:'basket',r:.5,sh:.6}},
};
const SLOTS={front:'体の前',back:'体の後ろ',around:'体のまわり（前後つながり）',armL:'左腕',armR:'右腕'};
/* 前中心・後ろ中心・前開きの線：3Dではこの線を体の中心に合わせる（手で置き直したパーツはそのまま） */
function centerLine(pc){if(pc.t3)return null;for(const l of pc.lines||[]){if(!['cf','cb','open'].includes(l.mk)||Math.abs(l.a.x-l.b.x)>Math.abs(l.a.y-l.b.y)*.3)continue;if(pc.slot==='around'&&(l.mk==='cb')!==!!pc.aroundBack)continue;return(l.a.x+l.b.x)/2}return null}
function placer(pc,F){
  const bb=G.bbox(G.flat(pc.pts)),rows=F.M.rows,zs=Math.max(.12,...rows.map(r=>r.rz))+.025,ea=Math.max(...rows.map(r=>r.rx))+.12,tab=[[0,0]];
  for(let k=1,s=0;k<=200;k++){const f0=(k-1)/200*Math.PI/2,f1=k/200*Math.PI/2;s+=Math.hypot(ea*(Math.sin(f1)-Math.sin(f0)),zs*(Math.cos(f1)-Math.cos(f0)));tab.push([s,f1])}
  const Q=tab[200][0];
  const wrap=(xm,side)=>{const s=Math.abs(xm),sg=xm<0?-1:1;if(s>=Q)return[sg*(ea+s-Q),side*.004];let k=1;while(tab[k][0]<s)k++;const [sA,fA]=tab[k-1],[sB,fB]=tab[k],f=fA+(fB-fA)*(s-sA)/((sB-sA)||1);return[sg*ea*Math.sin(f),side*zs*Math.cos(f)]};
  const sh=(pc.shift||0)/100,top=F.M.map(pc.top??1.6)+(F.M.dy||0),cl=centerLine(pc),cx0=cl??pc.ax??bb.cx,y0r=pc.yref??bb.y0;
  /* 平面モード：体の前（後ろ・横）に平らな板のまま置く（シミュレーションしない） */
  if(pc.flat3){if(pc.slot==='armL'||pc.slot==='armR'){const A=F.M.arm.find(a=>a.s===(pc.slot==='armL'?1:-1)),s=A.s;return(x,y)=>[s*(ea+.2),Math.max(.02,A.Sw[1]+.08-(y-y0r)/100),-s*((x-bb.cx)/100+sh)*(pc.mirArm?-1:1)]}
    const sd=pc.slot==='back'?-1:1,zf=sd*(zs+.16);return(x,y)=>[sd*((x-cx0)/100+sh),Math.max(.02,top+.04-(y-y0r)/100),zf]}
  if(pc.slot==='armL'||pc.slot==='armR'){
    const A=F.M.arm.find(a=>a.s===(pc.slot==='armL'?1:-1)),d=A.dw,n1=A.s>0?[-d[1],d[0],0]:[d[1],-d[0],0],rc=Math.max(.058,bb.w/100/(2*Math.PI*(PS.rcK||(F.mh?.8:.9))));
    return(x,y)=>{const u=(pc.mirArm?-1:1)*((x-bb.cx)/100+sh),v=(y-y0r)/100,th=u/rc,c=Math.cos(th),s=Math.sin(th);
      const P=[A.Sw[0]+d[0]*v+rc*c*n1[0],A.Sw[1]+d[1]*v+rc*c*n1[1],A.Sw[2]+rc*s];if(!A.fwd)return P;
      /* 腕を前に出したポーズ：肩を中心に袖も同じだけ回す */
      const o=A.piv,cs=Math.cos(A.fwd),sn=Math.sin(A.fwd),yy=P[1]-o[1],zz=P[2]-o[2];return[P[0],o[1]+yy*cs-zz*sn,o[2]+yy*sn+zz*cs]}}
  const side=pc.slot==='back'?-1:1;
  /* パンツ（脚の配置）：前・後ろのパーツを、その脚のまわりの円柱に半周ずつ巻く（マーベラスの脚の配置と同じ）。
     脇線は脚の外側、股下は脚の内側にはじめから来るので、縫い目が短く、変な所で縫われない */
  if(pc.leg==='L'||pc.leg==='R'){const LG=legAxis(F,pc.leg);if(LG){const R=Math.max(LG.r+.03,bb.w/100/(pc.legRing?2*Math.PI:Math.PI)*1.04),uc=bb.cx;
    return(x,y)=>{const ph=side*((x-uc)/100+sh)/R,Y=top-(y-y0r)/100,c=LG.at(Y);return[c[0]+R*Math.sin(ph),Y,c[1]+side*R*Math.cos(ph)]}}}
  /* 肩より上にはみ出す部分は肩越しに前後から折り返して置く（肩線をはじめから体の真上に近づける） */
  const yS=F.M.map(1.40)+(F.M.dy||0);
  /* 体のまわり（前後がつながったパーツ）：中心から左右へ、前→横→後ろと一周巻く */
  const kk=pc.slot==='around'?Math.max(1,bb.w/100/(4*Q)*1.04):1,ar=pc.slot==='around'?(xm=>{const s=Math.abs(xm),sg=xm<0?-1:1,sq=s/kk;let w;if(sq<=Q)w=wrap(sg*sq,1);else{w=wrap(sg*Math.max(0,2*Q-sq),1);w[1]=-w[1]}w[0]*=kk;w[1]*=kk;if(pc.aroundBack){w[0]=-w[0];w[1]=-w[1]}return w}):null;
  /* カーブベルト・衿（bend）：まっすぐな帯に戻した場所で体に巻く。曲がったまま巻くと、端だけ高い所から始まって縫い目がからまる */
  const B=pc.slot==='around'&&pc.bend,ub=B&&Math.abs(B.k)>1e-6?(x,y)=>{const g=x<B.m?-1:1,a=Math.abs(x-B.m)-B.z;if(a<=0)return[x,y];const q=B.k<0?-1:1,dy=y-B.y-1/B.k,f=Math.atan2(q*a,-q*dy);return[B.m+g*(B.z+f/B.k),B.y-(q*Math.hypot(a,dy)-1/B.k)]}:null;
  /* 折り返る衿（bend.f＝返り線の高さ・bend.d＝前へ行くほど低くなる割合）：返り線から先は、はじめから外側へ折った形で置く */
  if(B&&B.f>0){const raw=(x,y)=>{const u=(x-cx0)/100+sh,w=ar(u);return[w[0],top-(y-y0r)/100,w[1]]};return(x,y)=>{if(ub)[x,y]=ub(x,y);const h=B.y-y,v=Math.max(0,Math.min(1,(Math.abs(x-B.m)-B.z)/((B.L/2-B.z)||1))),f=B.f*(1-(B.d||0)*v*v);if(h<=f)return raw(x,y);const p=raw(x,B.y-(2*f-h)),r=Math.hypot(p[0],p[2])||1,o=1+Math.min(.022,.012+(h-f)*.002)/r;return[p[0]*o,p[1],p[2]*o]}}
  return(x,y)=>{if(ub)[x,y]=ub(x,y);const u=(x-cx0)/100+sh,w=ar?ar(u):wrap(side*u,side),Y=top-(y-y0r)/100,a=Y-yS,R=Math.max(.06,Math.abs(w[1]));
    if(a<=0)return[w[0],Y,w[1]];const ph=Math.min(a/R,Math.PI/2),rest=a-ph*R;return[w[0],yS+R*Math.sin(ph)+rest,w[1]*Math.cos(ph)]};
}
/* 3Dの配置（移動・回転）：配置した形の中心まわりに回して、そのあと平行移動。t3 = {x,y,z (cm), rx,ry,rz (°)} */
function withT3(place,pc,bb){const T=pc.flat3?pc.t3f:pc.t3;if(!T||!(T.x||T.y||T.z||T.rx||T.ry||T.rz))return place;const c=place(bb.cx,bb.cy),d=Math.PI/180;
  const cx=Math.cos((T.rx||0)*d),sx=Math.sin((T.rx||0)*d),cy=Math.cos((T.ry||0)*d),sy=Math.sin((T.ry||0)*d),cz=Math.cos((T.rz||0)*d),sz=Math.sin((T.rz||0)*d);
  return(x,y)=>{const p=place(x,y);let X=p[0]-c[0],Y=p[1]-c[1],Z=p[2]-c[2];
    let t=Y*cx-Z*sx;Z=Y*sx+Z*cx;Y=t;t=X*cy+Z*sy;Z=-X*sy+Z*cy;X=t;t=X*cz-Y*sz;Y=X*sz+Y*cz;X=t;
    return[c[0]+X+(T.x||0)/100,Math.max(.005,c[1]+Y+(T.y||0)/100),c[2]+Z+(T.z||0)/100]}}
/* 脚の軸：股下より下の2つの高さで、片脚の断面の中心と太さを体の距離場から求める（ポーズで脚を開いていても合う） */
function legAxis(F,which){F._leg=F._leg||{};if(F._leg[which]!==undefined)return F._leg[which];const s=which==='L'?1:-1,o=(F.M&&F.M.o)||{},ins=(o.inseam||72)/100,dy=(F.M&&F.M.dy)||0;
  const sec=y=>{let n=0,sx=0,sz=0;for(let x=.004;x<=.24;x+=.008)for(let z=-.22;z<=.22;z+=.008){if(F.sample(s*x,y,z)<0){n++;sx+=s*x;sz+=z}}return n>4?{x:sx/n,z:sz/n,r:Math.sqrt(n*.008*.008/Math.PI)}:null};
  let r=null;try{const y1=ins*.86,y2=ins*.4,A=sec(y1),B=sec(y2);if(A&&B){const at=Y=>{const t=Y>=y1?0:(Y-y1)/(y2-y1);return[A.x+(B.x-A.x)*t,A.z+(B.z-A.z)*t]};r={r:A.r,at,y1,y2,dy}}}catch(e){r=null}
  return F._leg[which]=r}
function isBottom(pc){return !pc.flat3&&pc.slot!=='armL'&&pc.slot!=='armR'&&(pc.top??1.6)<1.25}
function autoLayers(st){const M=new Map(),L=st.pieces.filter(pc=>!pc.simOff);const bot=L.filter(isBottom),topP=L.filter(pc=>!isBottom(pc));const mix=bot.length&&topP.length;
  const ex=pc=>pc.layer!=null&&pc.layer!=='',bmax=Math.max(0,...bot.map(pc=>ex(pc)?+pc.layer||0:0));
  for(const pc of L)M.set(pc,ex(pc)?+pc.layer||0:(mix&&!isBottom(pc)?bmax+1:0));return M}
function build(st,F,opt){
  /* 重ね着の順番：レイヤーを決めていないパーツは、パンツ・スカート（ウエストから下）を内側、トップス・袖を外側にする（トップスの中からパンツが透けて出てこないように） */
  const LV=autoLayers(st);
  const BA=[],BB=[],BMIN=[],BK=[],h=opt.h||2,GM=[],FR=[],TH=[],LAY=[],X=[],Y=[],Z=[],PX=[],PY=[],DAMP=[],BND=[],PID=[],ca=[],cb=[],cr=[],ck=[],pieces=[],prev=opt.prev;let reused=false;
  for(const pc of st.pieces){
    if(pc.simOff)continue;/* 隠したパーツも計算する（見えなくするだけ） */
    const poly=G.flat(pc.pts);if(pc.pts.length<2||poly.length<3||Math.abs(G.area(poly))<4)continue;
    const fab={...(FAB[pc.fabric]||FAB.cotton),...(pc.phys||{})};if(pc.fuse){fab.bend=Math.min(1,fab.bend*3+.05);fab.shear=Math.max(fab.shear,.9);fab.stretch=Math.max(fab.stretch,.95)}if(pc.strong){fab.bend=Math.max(fab.bend*8,.6);fab.shear=1;fab.stretch=1;fab.limit=true}const bb=G.bbox(poly),place=withT3(placer(pc,F),pc,bb),x0=bb.x0-h,y0=bb.y0-h,NX=Math.ceil((bb.w+2*h)/h)+1,NY=Math.ceil((bb.h+2*h)/h)+1;
    const g=new Int32Array(NX*NY).fill(-1),start=X.length,gr=(G.grainDeg?G.grainDeg(pc):pc.grain||0)*Math.PI/180,cg=Math.cos(gr),sg=Math.sin(gr),uv=[];
    const cuts=(pc.shapes||[]).filter(q=>q.cut).map(q=>{const cx=q.x+q.w/2,cy=q.y+q.h/2;if(q.k==='rect')return(x,y)=>x>q.x&&x<q.x+q.w&&y>q.y&&y<q.y+q.h;if(q.k==='ell')return(x,y)=>((x-cx)/(q.w/2))**2+((y-cy)/(q.h/2))**2<1;
      const n=q.n||6,P=[];for(let k=0;k<n;k++){const a=-Math.PI/2+k*2*Math.PI/n;P.push({x:cx+q.w/2*Math.cos(a),y:cy+q.h/2*Math.sin(a)})}return(x,y)=>G.inside(P,x,y)});
    /* 格子の点を決める：内側はそのまま、外側で縁に近い点は縁の上へ。そのあと縁のとなりに残った内側の点も縁へ寄せ、型紙の角には点を置く。
       縁の点が縁から最大で網目半分ずれていた（ガタガタの縁・角の欠け）のを、2Dの形どおりの縁にする */
    const GX=new Float64Array(NX*NY),GY=new Float64Array(NX*NY),ON=new Uint8Array(NX*NY);/* ON: 0=なし 1=内側 2=縁の上 */
    for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){let x=x0+i*h,y=y0+j*h,on=1;
      if(!G.inside(poly,x,y)){const q=G.nearestEdge(poly,x,y);if(q.d>h*.55)continue;x=q.x;y=q.y;on=2}
      if(cuts.length&&cuts.some(f=>f(x,y)))continue;
      const k=j*NX+i;GX[k]=x;GY[k]=y;ON[k]=on}
    {const near=(k0,x,y,r)=>{const i0=k0%NX,j0=(k0-i0)/NX;for(let dj=-2;dj<=2;dj++)for(let di=-2;di<=2;di++){const ii=i0+di,jj=j0+dj;if(ii<0||jj<0||ii>=NX||jj>=NY)continue;const k=jj*NX+ii;if(k===k0||!ON[k])continue;if((GX[k]-x)**2+(GY[k]-y)**2<r*r)return true}return false};
      const edgeNb=k=>{const i=k%NX,j=(k-i)/NX;return [[1,0],[-1,0],[0,1],[0,-1]].some(([p,q])=>{const ii=i+p,jj=j+q;return ii<0||jj<0||ii>=NX||jj>=NY||!ON[jj*NX+ii]})};
      for(let k=0;k<NX*NY;k++){if(ON[k]!==1||!edgeNb(k))continue;const q=G.nearestEdge(poly,GX[k],GY[k]);if(q.d>h*.62||q.d<1e-6)continue;if(cuts.length&&cuts.some(f=>f(q.x,q.y)))continue;if(near(k,q.x,q.y,h*.38))continue;GX[k]=q.x;GY[k]=q.y;ON[k]=2}
      /* 角（アンカー）：いちばん近い縁の点をアンカーの位置へ */
      for(const a of pc.pts){let bk=-1,bd=(h*.8)**2;const ci=Math.round((a.x-x0)/h),cj=Math.round((a.y-y0)/h);for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const ii=ci+di,jj=cj+dj;if(ii<0||jj<0||ii>=NX||jj>=NY)continue;const k=jj*NX+ii;if(!ON[k]||(ON[k]===1&&!edgeNb(k)))continue;const d=(GX[k]-a.x)**2+(GY[k]-a.y)**2;if(d<bd){bd=d;bk=k}}
        if(bk>=0&&!near(bk,a.x,a.y,h*.3)){GX[bk]=a.x;GY[bk]=a.y;ON[bk]=2}}}
    for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const k0=j*NX+i;if(!ON[k0])continue;const x=GX[k0],y=GY[k0];
      g[j*NX+i]=X.length;PX.push(x);PY.push(y);const w=place(x,y),lay=(LV.get(pc)||0)*.012;if(lay){const r=Math.hypot(w[0],w[2])||1;w[0]*=(r+lay)/r;w[2]*=(r+lay)/r}X.push(w[0]);LAY.push(LV.get(pc)||0);Y.push(w[1]);Z.push(w[2]);DAMP.push(fab.damp);GM.push(Math.max(.5,Math.min(1.6,Math.sqrt((fab.weight||150)/150))));FR.push(fab.friction??1);TH.push((fab.cthick??fab.thick??.5)/1000);PID.push(pieces.length);uv.push((x-bb.x0)/(bb.w||1),1-(y-bb.y0)/(bb.h||1))}
    /* 2D編集後も3Dの状態を引き継ぐ：同じパーツ・同じ配置なら、型紙上でいちばん近い旧粒子の位置をコピー */
    const sig=[pc.slot,pc.top,pc.shift,centerLine(pc)??pc.ax,pc.yref,pc.aroundBack,pc.bend?JSON.stringify(pc.bend):0,JSON.stringify(pc.t3||0),JSON.stringify(pc.flat3&&pc.t3f||0),pc.rf||0,pc.flat3?1:0,LV.get(pc)||0,pc.leg||'',JSON.stringify((pc.shapes||[]).filter(q=>q.cut))].join('|'),op=prev&&prev.pieces.find(q=>q.pc.id===pc.id&&q.sig===sig);
    if(op){reused=true;for(let k=start;k<X.length;k++){let bi=-1,bd=1e9;for(let q=op.start;q<op.end;q++){const d=(prev.PX[q]-PX[k])**2+(prev.PY[q]-PY[k])**2;if(d<bd){bd=d;bi=q}}
      if(bi>=0){const bd1=Math.sqrt(bd);X[k]=prev.x[bi];Y[k]=prev.y[bi];Z[k]=prev.z[bi];
        if(bd1>h*.6){/* 新しく増えた部分：旧メッシュの局所的な向き（ヤコビアン）で外挿する */
          const nr=(tx,ty)=>{let b2=-1,d2=1e9;for(let q=op.start;q<op.end;q++){const d=(prev.PX[q]-tx)**2+(prev.PY[q]-ty)**2;if(d<d2){d2=d;b2=q}}return b2};
          const px=prev.PX[bi],py=prev.PY[bi],dxp=PX[k]-px,dyp=PY[k]-py;
          const qx=nr(px+(dxp>=0?h:-h),py),qy=nr(px,py+(dyp>=0?h:-h));
          const sx=qx>=0&&qx!==bi?(prev.PX[qx]-px):0,sy=qy>=0&&qy!==bi?(prev.PY[qy]-py):0;
          if(Math.abs(sx)>1e-6){X[k]+=(prev.x[qx]-prev.x[bi])*dxp/sx;Y[k]+=(prev.y[qx]-prev.y[bi])*dxp/sx;Z[k]+=(prev.z[qx]-prev.z[bi])*dxp/sx}
          if(Math.abs(sy)>1e-6){X[k]+=(prev.x[qy]-prev.x[bi])*dyp/sy;Y[k]+=(prev.y[qy]-prev.y[bi])*dyp/sy;Z[k]+=(prev.z[qy]-prev.z[bi])*dyp/sy}
          else Y[k]-=dyp/100}}}}
    const Gi=(i,j)=>i<0||j<0||i>=NX||j>=NY?-1:g[j*NX+i];
    /* シュリンク（縮み）：たて・よこ別の％で布の自然な長さを縮める／広げる */
    let shX=(pc.phys&&pc.phys.shrinkX||100)/100,shY=(pc.phys&&pc.phys.shrinkY||100)/100;if(Math.abs(sg)>.7)[shX,shY]=[shY,shX];
    const add=(a,b,k)=>{if(a<0||b<0)return;ca.push(a);cb.push(b);cr.push(Math.hypot((PX[a]-PX[b])*shX,(PY[a]-PY[b])*shY)/100);ck.push(k)};
    const tris=[];
    /* 縦地（たて）と横地（よこ）で伸びにくさを分ける：地の目が横向きなら入れ替え */
    const ph=pc.phys||{},ps=pc.fuse?fab.stretch:ph.stretch;let kX=ph.stretchX??ps??fab.stretchX??fab.stretch,kY=ph.stretchY??ps??fab.stretchY??fab.stretch;if(Math.abs(sg)>.7)[kX,kY]=[kY,kX];const TB=(PS.cloth.TUNE||{}).bend||1;let bX=Math.min(1,(pc.fuse||pc.strong?fab.bend:(ph.bendX??ph.bend??fab.bend))*TB),bY=Math.min(1,(pc.fuse||pc.strong?fab.bend:(ph.bendY??ph.bend??fab.bend))*TB);if(Math.abs(sg)>.7)[bX,bY]=[bY,bX];
    /* バイアス：地の目が斜めの時は、網目のたて・よこが布のバイアス方向になる（よく伸びる）。斜めの糸が、たて糸・よこ糸の硬さになる */
    const bw=Math.sin(2*gr)**2,kS=fab.shear+((kX+kY)/2-fab.shear)*bw,kD=Math.min(kX,kY,fab.shear*.6);if(bw>.02){kX+=(kD-kX)*bw;kY+=(kD-kY)*bw}
    for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const a=Gi(i,j),b=Gi(i+1,j),c=Gi(i,j+1),d=Gi(i+1,j+1);
      if(a>=0){add(a,b,kX);add(a,c,kY);add(a,d,kS);add(a,Gi(i-1,j+1),kS);add(a,Gi(i+2,j),bX);add(a,Gi(i,j+2),bY);
        if(fab.limit&&bw>.5)for(const q of [3,7]){let o1=1,o2=1;for(let r=1;r<=q;r++){if(Gi(i+r,j+r)<0)o1=0;if(Gi(i-r,j+r)<0)o2=0}if(o1)add(a,Gi(i+q,j+q),-1);if(o2)add(a,Gi(i-q,j+q),-1)}
        else if(fab.limit)for(const q of [3,7,15]){let o1=1,o2=1;for(let r=1;r<=q;r++){if(Gi(i+r,j)<0)o1=0;if(Gi(i,j+r)<0)o2=0}if(o1)add(a,Gi(i+q,j),-1);if(o2)add(a,Gi(i,j+q),-1)}
        BND[a]=[[1,0],[-1,0],[0,1],[0,-1]].some(([p,q])=>Gi(i+p,j+q)<0)}
      const T=(p,q,r)=>tris.push(p-start,q-start,r-start),n=(a>=0)+(b>=0)+(c>=0)+(d>=0);
      if(n===4){T(a,c,b);T(b,c,d)}else if(n===3){if(d<0)T(a,c,b);else if(a<0)T(b,c,d);else if(b<0)T(a,c,d);else T(a,d,b)}}
    /* 曲げの硬さ（曲率の上限）：生地ごとの「自然に折れる最小の半径 rmin」より急に曲がらないよう、離れた2点の間が縮みすぎないようにする。
       硬いデニムやレザーは大きな太いしわ、サテンやシフォンは細かくとろっと落ちる */
    {const R=(fab.rmin??(.3+fab.bend*5))*(pc.fuse?1.8:1)*(pc.strong?3:1)*((PS.cloth.TUNE||{}).rmin||1);for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const a=Gi(i,j);if(a<0)continue;
      for(const s of (globalThis.__SPANS||[2,3,5]))for(const [di,dj] of [[1,0],[0,1],[1,1],[1,-1]]){const b=Gi(i+di*s,j+dj*s),m=Gi(i+Math.round(di*s/2),j+Math.round(dj*s/2));if(b<0||m<0)continue;
        const L=Math.hypot(PX[a]-PX[b],PY[a]-PY[b]),th=L/(2*R),ratio=th>=Math.PI/2?2*R/L:Math.sin(th)/th;if(ratio<.55)continue;BA.push(a);BB.push(b);BMIN.push(L/100*ratio);BK.push(Math.min(1,.25+R*.12))}}}
    pieces.push({pc,start,end:X.length,tris,uv,sig});
  }
  /* ゴム：辺や内部線に沿った布を縮める（P.elastic[アンカーid または 内部線id] = 縮んだ長さの割合 %） */
  for(const pp of pieces){const pc=pp.pc,el=pc.elastic||{};for(const key in el){const r=Math.max(.3,Math.min(1,el[key]/100));let pl=null;
      const L=(pc.lines||[]).find(l=>l.id===key);if(L)pl=[L.a,L.b];else{const e=G.idx(pc,key);if(e>=0)pl=[...G.segPts(pc.pts,e),pc.pts[(e+1)%pc.pts.length]]}if(!pl)continue;
      const on=new Set();for(let i=pp.start;i<pp.end;i++){let d=1e9;for(let k=0;k<pl.length-1;k++)d=Math.min(d,G.proj(pl[k],pl[k+1],PX[i],PY[i]).d);if(d<h*.6)on.add(i)}
      for(let c=0;c<ca.length;c++)if(on.has(ca[c])&&on.has(cb[c]))cr[c]*=r}}
  /* いせる・伸ばす（辺のきわ）／追い込む（辺から 5cm の中まで）：P.ez[アンカーid]={k,r%} */
  for(const pp of pieces){const pc=pp.pc;for(const key in pc.ez||{}){const z=pc.ez[key],e=G.idx(pc,key);if(e<0||!z.r)continue;const q=Math.min(30,z.r)/100,r=z.k==='nobasu'?1+q:1-q,band=z.k==='oikomi'?5:h*.6,pl=[...G.segPts(pc.pts,e),pc.pts[(e+1)%pc.pts.length]],on=new Set();
      for(let i=pp.start;i<pp.end;i++){let d=1e9;for(let k=0;k<pl.length-1;k++)d=Math.min(d,G.proj(pl[k],pl[k+1],PX[i],PY[i]).d);if(d<band)on.add(i)}
      for(let c=0;c<ca.length;c++)if(on.has(ca[c])&&on.has(cb[c]))cr[c]*=r}}
  /* ストップ位置：P.stopE[アンカーid] の辺の布は、体に触れた高さより下へずり落ちない（パンツやスカートのウエストを体のウエストで止める） */
  const STOP=new Uint8Array(PX.length);for(const pp of pieces){const pc=pp.pc;for(const key in pc.stopE||{}){const e=G.idx(pc,key);if(e<0)continue;const pl=[...G.segPts(pc.pts,e),pc.pts[(e+1)%pc.pts.length]];
      for(let i=pp.start;i<pp.end;i++){let d=1e9;for(let k=0;k<pl.length-1;k++)d=Math.min(d,G.proj(pl[k],pl[k+1],PX[i],PY[i]).d);if(d<h*.75)STOP[i]=1}}}
  /* パッカリング：縫い目のまわりの布を少し縮めて、細かいしわを寄せる（s.pucker = 縮み %） */
  for(const sm of st.seams){if(!sm.pucker)continue;const r=1-Math.min(30,sm.pucker)/100;for(const side of [sm.a,sm.b])for(const q of G.parts(side)){const pp=pieces.find(x=>x.pc.id===q.p);if(!pp)continue;const pl=G.sidePts(pp.pc,q);if(!pl)continue;
      const on=new Set();for(let i=pp.start;i<pp.end;i++){let d=1e9;for(let k=0;k<pl.length-1;k++)d=Math.min(d,G.proj(pl[k],pl[k+1],PX[i],PY[i]).d);if(d<h*1.2)on.add(i)}
      for(let c=0;c<ca.length;c++)if(on.has(ca[c])&&on.has(cb[c])&&ck[c]>0)cr[c]*=r}}
  /* 折り目：内部線をまたぐ曲げの拘束を短くして、その角度に折る（L.fold 度） */
  const cross=(a,b,c,d)=>{const o=(p,q,r)=>(q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x);return o(a,b,c)*o(a,b,d)<0&&o(c,d,a)*o(c,d,b)<0};
  const FOLDR={},FOLDL=[];
  for(const pp of pieces)for(const L of pp.pc.lines||[]){if(L.no3d)continue;const pi=pieces.indexOf(pp),rec=[];
    const ex=G.dist(L.a,L.b)||1,ux=(L.b.x-L.a.x)/ex,uy=(L.b.y-L.a.y)/ex,A={x:L.a.x-ux*h,y:L.a.y-uy*h},B={x:L.b.x+ux*h,y:L.b.y+uy*h};
    for(let c=0;c<ca.length;c++){const a=ca[c],b=cb[c];if(PID[a]!==pi||ck[c]<0)continue;const P1={x:PX[a],y:PY[a]},P2={x:PX[b],y:PY[b]};if(!cross(A,B,P1,P2))continue;
      /* 折れ線の両側の距離から折った後の長さを出す */rec.push({c,da:Math.abs((P1.x-L.a.x)*uy-(P1.y-L.a.y)*ux),db:Math.abs((P2.x-L.a.x)*uy-(P2.y-L.a.y)*ux),r0:cr[c],k0:ck[c]})}
    FOLDR[L.id]=rec;if(L.fold)FOLDL.push(L)}
  /* ボタン・ボタンホール：最寄りの布の点にくっつける */
  const BTN=[];for(const pp of pieces)for(const B of pp.pc.buttons||[]){let bi=-1,bd=1e9;for(let i=pp.start;i<pp.end;i++){const d=(PX[i]-B.x)**2+(PY[i]-B.y)**2;if(d<bd){bd=d;bi=i}}if(bi>=0)BTN.push({...B,i:bi,y:Y[bi],pi:pieces.indexOf(pp)})}
  const n=X.length,S={n,x:new Float32Array(X),y:new Float32Array(Y),z:new Float32Array(Z),ox:new Float32Array(X),oy:new Float32Array(Y),oz:new Float32Array(Z),
    w:new Float32Array(n).fill(1),damp:new Float32Array(DAMP),ca:Int32Array.from(ca),cb:Int32Array.from(cb),cr:Float32Array.from(cr),ck:Float32Array.from(ck),
    ba:Int32Array.from(BA),bb:Int32Array.from(BB),bmin:Float32Array.from(BMIN),bk:Float32Array.from(BK),pieces,t:0,wake:0,settled:false,grab:null,pins:new Set(),PX,PY,seamOf:[],pid:Int16Array.from(PID),h,rad:Math.min(.016,h*.0058),partner:new Set()};
  S.foldRec=FOLDR;for(const L of FOLDL)setFold(S,L.id,L.fold,L.foldK);S.settled=false;S.wake=0;
  if(reused){S.t=S.wake=2}
  /* 縫製：両側の線を同じ数の点で等分し、最寄りの布の点どうしをペアにする（長さが違えば自動で「いせ込み」になる） */
  const sa=[],sb=[],seen=new Set();
  const near=(P,line,pt)=>{let bi=-1,bd=1e9;for(let i=P.start;i<P.end;i++){if(!line&&!BND[i])continue;const d=(PX[i]-pt.x)**2+(PY[i]-pt.y)**2;if(d<bd){bd=d;bi=i}}return bi};
  /* 片側（1本または複数の線）を、長さに比例した数の布の点の列にする */
  const sideIdx=(side,N)=>{const parts=[];for(const q of G.parts(side)){const P=pieces.find(p=>p.pc.id===q.p);if(!P)return null;const pts=G.sidePts(P.pc,q);if(!pts)return null;parts.push({P,q,pts,L:G.polyLen(pts)})}
    const L=parts.reduce((a,b)=>a+b.L,0)||1,out=[];for(const r of parts){const k=Math.max(2,Math.round(N*r.L/L));for(const pt of G.sample(r.pts,k)){const i=near(r.P,!!r.q.line,pt);if(i<0)return null;out.push(i)}}return out};
  const sideLen=side=>{let L=0;for(const q of G.parts(side)){const P=pieces.find(p=>p.pc.id===q.p);const pts=P&&G.sidePts(P.pc,q);if(pts)L+=G.polyLen(pts)}return L};
  /* 片側の縁の点を、線に沿った順に重複なしで並べる（t=0..1 は線の上の位置） */
  const denseIdx=side=>{const parts=[];for(const q of G.parts(side)){const P=pieces.find(p=>p.pc.id===q.p);if(!P)return null;const pts=G.sidePts(P.pc,q);if(!pts)return null;parts.push({P,q,pts,L:G.polyLen(pts)})}
    const L=parts.reduce((a,b)=>a+b.L,0)||1,out=[];let acc=0;
    for(const r of parts){const K=Math.max(3,Math.ceil(r.L/(h*.2))+1),sm=G.sample(r.pts,K);for(let k=0;k<K;k++){const i=near(r.P,!!r.q.line,sm[k]);if(i<0)return null;const t=(acc+r.L*k/(K-1))/L,last=out[out.length-1];
      if(last&&last.i===i){last.s+=t;last.c++;}else if(!out.some(o=>o.i===i))out.push({i,s:t,c:1})}acc+=r.L}
    for(const o of out)o.t=o.s/o.c;return out};
  const FA=[],FB=[],FRS=[],FK=[];
  const inward=(arr,k)=>{const i=arr[k],p=arr[Math.max(0,k-1)],q=arr[Math.min(arr.length-1,k+1)],tx=PX[q]-PX[p],ty=PY[q]-PY[p],tl=Math.hypot(tx,ty)||1,d=h*2;const pi=PID[i],pp=pieces[pi];
    let best=-1;for(const sg of [1,-1]){const gx=PX[i]-ty/tl*d*sg,gy=PY[i]+tx/tl*d*sg;let bi=-1,bd=(h*.75)**2;for(let j=pp.start;j<pp.end;j++){const e=(PX[j]-gx)**2+(PY[j]-gy)**2;if(e<bd){bd=e;bi=j}}if(bi>=0){best=bi;break}}return best};
  const seamAng=(s,pr)=>{const th=Math.max(0,Math.min(360,s.fang))*Math.PI/180,A=pr.map(q=>q[0]),B=pr.map(q=>q[1]);
    for(let k=0;k<pr.length;k++){const ia=inward(A,k),ib=inward(B,k);if(ia<0||ib<0)continue;const da=Math.hypot(PX[ia]-PX[A[k]],PY[ia]-PY[A[k]])/100,db=Math.hypot(PX[ib]-PX[B[k]],PY[ib]-PY[B[k]])/100;
      FA.push(ia);FB.push(ib);FRS.push(Math.max(.002,Math.sqrt(da*da+db*db-2*da*db*Math.cos(th))));FK.push((th<Math.PI?.5:.35)*Math.max(.05,Math.min(2,(s.fstr??50)/50)));S.partner.add(ia<ib?ia*1e6+ib:ib*1e6+ia)}};
  const ea=[],e0=[],e1=[],eu=[],tied=new Set(),process_pairs_as_ties=(typeof globalThis!=='undefined'&&globalThis.__PT!==undefined)?globalThis.__PT:true;S.onSeamX=[];
  for(const s of st.seams){if(s.kind==='zipper'&&s.open)continue;
    const N=Math.max(2,Math.ceil(Math.max(sideLen(s.a),sideLen(s.b))/(h*.9))+1),ia=sideIdx(s.a,N),ib=sideIdx(s.b,N);if(!ia||!ib)continue;
    const NA=ia.length,NB=ib.length,M=Math.max(NA,NB),at=(arr,k)=>arr[Math.round(k*(arr.length-1)/(M-1))];
    const d3=(i,j)=>Math.hypot(S.x[i]-S.x[j],S.y[i]-S.y[j],S.z[i]-S.z[j]);
    let rev=G.tuckRev?G.tuckRev(s):s.rev;if(rev==null)rev=d3(ia[0],ib[0])+d3(ia[NA-1],ib[NB-1])>d3(ia[0],ib[NB-1])+d3(ia[NA-1],ib[0]);s._rev=rev;
    const ua=new Set(),ub=new Set(),myPairs=[];
    for(let k=0;k<M;k++){const a=at(ia,k),b=at(ib,rev?M-1-k:k),key=a<b?a*1e6+b:b*1e6+a;if(a===b||seen.has(key)||ua.has(a)||ub.has(b))continue;ua.add(a);ub.add(b);seen.add(key);sa.push(a);sb.push(b);myPairs.push([a,b]);S.seamOf.push(s.id);S.partner.add(key)}
    /* 縫い目を閉じる：両側の縁の点を全部、相手側の縁（となり合う2点の間の位置）へ縫い付ける。点の数や長さが違っても隙間が開かない */
    const da=['dart','tuck','pleat'].includes(s.kind)?null:denseIdx(s.a),db=da&&denseIdx(s.b);if(da&&db&&da.length>1&&db.length>1){
      /* 組にした点どうしの位置（t）を目印にして、A側の位置→B側の位置の対応表を作る（組と矛盾しないように） */
      const tA=new Map(da.map(o=>[o.i,o.t])),tB=new Map(db.map(o=>[o.i,o.t]));let an=[[0,rev?1:0],[1,rev?0:1]];
      for(const [a,b] of myPairs)if(tA.has(a)&&tB.has(b))an.push([tA.get(a),tB.get(b)]);an.sort((p,q)=>p[0]-q[0]);
      {const mono=[];for(const q of an){const L=mono[mono.length-1];if(!L||(q[0]>L[0]&&(rev?q[1]<L[1]:q[1]>L[1])))mono.push(q)}an=mono}
      const mapT=(A,t)=>{let k=0;while(k<A.length-2&&A[k+1][0]<t)k++;const p=A[k],q=A[k+1]||p,u=(t-p[0])/((q[0]-p[0])||1e-9);return p[1]+(q[1]-p[1])*Math.max(0,Math.min(1,u))};
      const anB=an.map(q=>[q[1],q[0]]).sort((p,q)=>p[0]-q[0]);
      const tie=(src,dst,A,used)=>{for(const o of src){if(used.has(o.i))continue;const t=mapT(A,o.t);let j=0;while(j<dst.length-2&&dst[j+1].t<t)j++;const P0=dst[j],P1=dst[j+1],u=Math.max(0,Math.min(1,(t-P0.t)/((P1.t-P0.t)||1e-9)));
        if(o.i===P0.i||o.i===P1.i)continue;ea.push(o.i);e0.push(P0.i);e1.push(P1.i);eu.push(u);S.onSeamX.push(o.i,P0.i,P1.i);S.partner.add(o.i<P0.i?o.i*1e6+P0.i:P0.i*1e6+o.i);S.partner.add(o.i<P1.i?o.i*1e6+P1.i:P1.i*1e6+o.i)}};
      tie(da,db,an,ua);tie(db,da,anB,ub);if(process_pairs_as_ties)for(const [a,b] of myPairs){ea.push(a);e0.push(b);e1.push(b);eu.push(0)}tied.add(s.id)}
    /* 縫い目の折り角度（マーベラスの Fold Angle）：s.fang＝縫い目をはさんだ2枚の開き角（180°＝平ら、0°＝中表にぴったり折り返す、360°＝外へ折り返す） */
    if(s.fang!=null&&Math.abs(s.fang-180)>.5&&myPairs.length>1)seamAng(s,myPairs)}
  /* 留める：ボタンとボタンホールを上から順に組にして縫い止める */
  if(st.fasten){const bs=BTN.filter(b=>b.kind!=='hole').sort((a,b)=>b.y-a.y),hs=BTN.filter(b=>b.kind==='hole').sort((a,b)=>b.y-a.y);
    for(let k=0;k<Math.min(bs.length,hs.length);k++){const a=bs[k].i,b=hs[k].i;if(a===b)continue;sa.push(a);sb.push(b);S.seamOf.push('btn');S.partner.add(a<b?a*1e6+b:b*1e6+a)}}
  S.btn=BTN;
  /* タック止め：2点を縫い止める（st.tacks=[{a:{p,x,y},b:{p,x,y}}]） */
  const nearPt=(pid,x,y)=>{const pp=pieces.find(q=>q.pc.id===pid);if(!pp)return -1;let bi=-1,bd=1e9;for(let i=pp.start;i<pp.end;i++){const d=(PX[i]-x)**2+(PY[i]-y)**2;if(d<bd){bd=d;bi=i}}return bi};
  const sid=new Set(st.seams.map(m=>m.id));for(const t of st.tacks||[]){/* タックの倒す向きの縫い止め：タックを消したら使わない */if(t.tuck&&!sid.has(t.tuck))continue;const a=nearPt(t.a.p,t.a.x,t.a.y),b=nearPt(t.b.p,t.b.x,t.b.y);if(a<0||b<0||a===b)continue;sa.push(a);sb.push(b);S.seamOf.push(t.id||'tack');S.partner.add(a<b?a*1e6+b:b*1e6+a)}
  /* タック・プリーツの倒す向き（s.fd）：たたんだ山を倒す側の布へ縫い止める */if(G.foldTacks){const tk=new Set((st.tacks||[]).map(t=>t.tuck));for(const s of st.seams){if(!['tuck','pleat'].includes(s.kind)||!s.a.line||tk.has(s.id))continue;const pp=pieces.find(q=>q.pc.id===s.a.p);if(!pp)continue;for(const t of G.foldTacks(pp.pc,s)){const a=nearPt(s.a.p,t.a.x,t.a.y),b=nearPt(s.a.p,t.b.x,t.b.y);if(a<0||b<0||a===b)continue;sa.push(a);sb.push(b);S.seamOf.push(s.id+':fd');S.partner.add(a<b?a*1e6+b:b*1e6+a)}}}
  S.lay=Float32Array.from(LAY);S.multiLay=new Set(LAY).size>1;S.gm=Float32Array.from(GM);/* 付属品の重さ：ボタン・スナップなどの重さ（g）をその点に足す（重いほど下に引っぱられ、動きにくくなる） */
  {const DW={button:.6,shank:1.2,hole:0,snap:1.4,hook:1,toggle:4,rivet:1.5},MW={metal:2,horn:1.3,wood:.9,shell:1.1};for(const B of BTN){if(B.kind==='hole')continue;const pc=pieces[B.pi]&&pieces[B.pi].pc,fb={...(FAB[pc&&pc.fabric]||FAB.cotton),...((pc&&pc.phys)||{})},mp=Math.max(.02,(fb.weight||150)*((h||1)/100)**2);
    const wt=B.wt!=null?+B.wt:(DW[B.kind||'button']??.6)*(MW[B.mat]||1)*Math.max(.5,((B.d||1.15)/1.15)**2);/* 1点に集めるとそこだけ尖って垂れるので、ボタンの大きさ（最低でも網目1つ分）の範囲に分けて持たせる */const pp=pieces[B.pi],R=Math.max(h*1.25,(B.d||1.15)/2),ids=[];for(let i=pp.start;i<pp.end;i++)if((PX[i]-PX[B.i])**2+(PY[i]-PY[B.i])**2<=R*R)ids.push(i);if(!ids.length)ids.push(B.i);const k=Math.min(6,1+wt/ids.length/mp);for(const i of ids){S.gm[i]*=k;S.w[i]=Math.max(.15,S.w[i]/k)}B.wt3=+wt.toFixed(2)}}S.fr=Float32Array.from(FR);S.th=Float32Array.from(TH);
  S.bnd=BND;S.sa=Int32Array.from(sa);S.sb=Int32Array.from(sb);S.onSeam=new Uint8Array(n);for(const i of sa)S.onSeam[i]=1;for(const i of sb)S.onSeam[i]=1;for(const i of S.onSeamX)S.onSeam[i]=1;delete S.onSeamX;S.ea=Int32Array.from(ea);if(process_pairs_as_ties)S.pairOn=Uint8Array.from(S.seamOf,id=>tied.has(id)?0:1);S.e0=Int32Array.from(e0);if(FA.length){S.fa=Int32Array.from(FA);S.fb=Int32Array.from(FB);S.frs=Float32Array.from(FRS);S.fk=Float32Array.from(FK)}S.e1=Int32Array.from(e1);S.eu=Float32Array.from(eu);
  /* フリーズしたパーツは動かさない */
  S.flatP=new Uint8Array(S.n);for(const pp of pieces){if(pp.pc.frozen||pp.pc.flat3)for(let i=pp.start;i<pp.end;i++)S.w[i]=0;if(pp.pc.flat3)S.flatP.fill(1,pp.start,pp.end)}
  if(STOP.some(v=>v)){S.stopP=STOP;S.stopY=new Float32Array(S.n).fill(NaN)}
  /* 続きから計算する時でも、新しく縫った（まだ離れている）縫い目があれば、重力をかける前に縫い目を閉じる時間を取り直す。
     そうしないと縫い合わせる前に布が落ちてしまう（パンツが床に落ちる原因） */
  if(reused){let open=0;const sa2=S.sa,sb2=S.sb;for(let c=0;c<sa2.length;c++){const a=sa2[c],b=sb2[c],d=Math.hypot(S.x[a]-S.x[b],S.y[a]-S.y[b],S.z[a]-S.z[b]);if(d>.03)open++}
    if(open>Math.max(3,sa2.length*.05)){S.t=S.wake=0;S.reopen=open}}
  return S;
}
const SUB=3,ITER=14;
/* 縁の点 a を、相手の縁の2点 b0-b1 の間（割合 u）にぴったり合わせる */
function tieSeams(S,sk,fix){const {x,y,z,w,ea,e0,e1,eu,ox,oy,oz}=S,fp=S.flatP;for(let c=0;c<ea.length;c++){const a=ea[c],b=e0[c],d=e1[c],u=eu[c],v=1-u,wa=w[a],wb=w[b]*v,wd=w[d]*u,ws=wa+wb*v+wd*u;if(ws<=0||(fp&&(fp[a]||fp[b]||fp[d])))continue;
  const k=sk/ws,cx=(x[b]*v+x[d]*u-x[a])*k,cy=(y[b]*v+y[d]*u-y[a])*k,cz=(z[b]*v+z[d]*u-z[a])*k;
  x[a]+=cx*wa;y[a]+=cy*wa;z[a]+=cz*wa;x[b]-=cx*wb;y[b]-=cy*wb;z[b]-=cz*wb;x[d]-=cx*wd;y[d]-=cy*wd;z[d]-=cz*wd;
  /* fix：位置だけ直して速さは変えない（揺れの原因にしない） */if(fix){ox[a]+=cx*wa;oy[a]+=cy*wa;oz[a]+=cz*wa;ox[b]-=cx*wb;oy[b]-=cy*wb;oz[b]-=cz*wb;ox[d]-=cx*wd;oy[d]-=cy*wd;oz[d]-=cz*wd}}}
/* 折り角度をその場で変える（作り直さない）。記録した元の長さ・強さから計算し直す */
function setFold(S,lid,deg,K){const r=S.foldRec&&S.foldRec[lid];if(!r)return false;const th=Math.min(170,Math.abs(deg))*Math.PI/180,fk=.15+.85*((K??50)/100);
  for(const q of r){if(!deg){S.cr[q.c]=q.r0;S.ck[q.c]=q.k0;continue}S.cr[q.c]=Math.sqrt(q.da*q.da+q.db*q.db-2*q.da*q.db*Math.cos(Math.PI-th))/100||q.r0*Math.cos(th/2);S.ck[q.c]=Math.max(q.k0,fk)}S.settled=false;S.wake=S.t;return true}
function collide(S,F,fric){
  const {n,x,y,z,ox,oy,oz,w}=S,m0=.006,g=F.g,LY=S.lay,FY=S.floorY||0;
  for(let i=0;i<n;i++){if(w[i]===0)continue;let px=x[i],py=y[i],pz=z[i];const d=F.sample(px,py,pz);let hit=false;const m=(LY?m0+LY[i]*.006:m0)+(S.th?Math.max(0,S.th[i]-.0005):0);
    if(d<m){const vx=px-ox[i],vy=py-oy[i],vz=pz-oz[i];
      /* 細い腕や脚を突き抜けた（内側で外向きに進んでいる）ときは、来た側へ戻す */
      if(d<-.004&&g[0]*vx+g[1]*vy+g[2]*vz>0){const gx=g[0],gy=g[1],gz=g[2],od=F.sample(ox[i],oy[i],oz[i]);if(od>d){px=ox[i];py=oy[i];pz=oz[i];const d2=F.sample(px,py,pz);if(d2<m){const k=m-d2;px+=g[0]*k;py+=g[1]*k;pz+=g[2]*k}}else{const k=m-d;px+=gx*k;py+=gy*k;pz+=gz*k}}
      else{const k=m-d;px+=g[0]*k;py+=g[1]*k;pz+=g[2]*k}hit=true}
    if(py<FY+.002){py=FY+.002;hit=true}
    if(!hit)continue;
    if(fric){const dx=px-x[i],dy=py-y[i],dz=pz-z[i],dl=Math.sqrt(dx*dx+dy*dy+dz*dz);
      if(dl>1e-7){const nx=dx/dl,ny=dy/dl,nz=dz/dl,vx=px-ox[i],vy=py-oy[i],vz=pz-oz[i],vn=vx*nx+vy*ny+vz*nz,tx=vx-vn*nx,ty=vy-vn*ny,tz=vz-vn*nz,tl=Math.sqrt(tx*tx+ty*ty+tz*tz),fr=S.fr?S.fr[i]:1,lim=fric*fr*(dl+.00022*fr)+(globalThis.__STICK??.00028)*fr,s=tl<=lim?1:lim/tl;/* 静止摩擦（マーベラスと同じく体に密着した所はずり落ちない）：ゆっくりした滑りは止める */
        ox[i]+=tx*s;oy[i]+=ty*s;oz[i]+=tz*s}}
    x[i]=px;y[i]=py;z[i]=pz}
}
/* 布の辺の中点でも体との当たりを判定：粒子と粒子の間を細い指・手・腕・脚がすり抜けないように、辺ごと外へ押し出す */
function collideEdges(S,F){const {x,y,z,w,ca,cb,ck}=S,g=F.g,m=.005;if(!S.eIdx){const L=[];for(let c=0;c<ca.length;c++)if(ck[c]>=.7)L.push(c);S.eIdx=Int32Array.from(L)}const E=S.eIdx;
  for(let q=0;q<E.length;q++){const c=E[q],a=ca[c],b=cb[c],wa=w[a],wb=w[b];if(wa+wb===0)continue;const mx=(x[a]+x[b])*.5,my=(y[a]+y[b])*.5,mz=(z[a]+z[b])*.5,d=F.sample(mx,my,mz);if(d>=m)continue;
    const k=(m-d)*2/(wa+wb),gx=g[0],gy=g[1],gz=g[2];if(wa){x[a]+=gx*k*wa;y[a]+=gy*k*wa;z[a]+=gz*k*wa}if(wb){x[b]+=gx*k*wb;y[b]+=gy*k*wb;z[b]+=gz*k*wb}}}
/* 布どうしの衝突：空間ハッシュで近い粒子を押し離す（同じパーツの近傍と縫い合わせ相手は除外） */
function selfCollide(S){
  /* 軽く：升目を当たりの距離の2倍にして、粒子が升目のどちら寄りにいるかで隣の升目を 2×2×2＝8 個だけ見る（前は 3×3×3＝27 個） */
  const {n,x,y,z,w,pid,PX,PY}=S,r=S.rad,r2=r*r,inv=1/(2*r),T=8191,skip=(2.2*S.h)**2;
  if(!S.cs){S.cs=new Int32Array(T+2);S.cfp=new Int32Array(T+1);S.ce=new Int32Array(n);S.hc=new Int32Array(n)}
  const cs=S.cs,ce=S.ce,hc=S.hc,fillp=S.cfp,onS=S.onSeam,part=S.partner;cs.fill(0);
  const H=(a,b,c)=>(((a*92837111)^(b*689287499)^(c*283923481))>>>0)%T;
  for(let i=0;i<n;i++){const k=H(Math.floor(x[i]*inv),Math.floor(y[i]*inv),Math.floor(z[i]*inv));hc[i]=k;cs[k+1]++}
  for(let k=1;k<=T+1;k++)cs[k]+=cs[k-1];fillp.set(cs.subarray(0,T+1));for(let i=0;i<n;i++)ce[fillp[hc[i]]++]=i;
  for(let i=0;i<n;i++){const fx=x[i]*inv,fy=y[i]*inv,fz=z[i]*inv,ix=Math.floor(fx),iy=Math.floor(fy),iz=Math.floor(fz),sx=fx-ix<.5?-1:1,sy=fy-iy<.5?-1:1,sz=fz-iz<.5?-1:1;
    for(let m=0;m<8;m++){const k=H(ix+(m&1?sx:0),iy+(m&2?sy:0),iz+(m&4?sz:0));
      for(let q=cs[k];q<cs[k+1];q++){const j=ce[q];if(j<=i)continue;const dx=x[j]-x[i],dy=y[j]-y[i],dz=z[j]-z[i],d2=dx*dx+dy*dy+dz*dz;if(d2>=r2||d2<1e-12)continue;
        if(pid[i]===pid[j]&&(PX[i]-PX[j])**2+(PY[i]-PY[j])**2<skip)continue;if(onS[i]&&onS[j]&&pid[i]!==pid[j])continue;if(part.has(i<j?i*1e6+j:j*1e6+i))continue;
        const ws=w[i]+w[j];if(ws===0)continue;const d=Math.sqrt(d2),f=(r-d)/d/ws;
        x[i]-=dx*f*w[i];y[i]-=dy*f*w[i];z[i]-=dz*f*w[i];x[j]+=dx*f*w[j];y[j]+=dy*f*w[j];z[j]+=dz*f*w[j]}}}
}
/* 重ね着の当たり：レイヤーの違う布どうしは、体からの距離で順番を守らせる（外側の布は内側の布より必ず体から遠く）。
   粒子どうしの押し合いだけだと網目のすき間からすり抜けて、トップスの上にパンツが出てきてしまうため */
function layerCollide(S,F){const {x,y,z,w,lay}=S;if(!S.multiLay)return;const c=S.h/100,inv=1/c,T=8191,gap=.007,tl2=(c*1.1)**2,c4=4*c*c;
  /* 軽く：内側の布（いちばん外のレイヤー以外）だけを升目に入れ、外側の布（いちばん内のレイヤー以外）だけが近くを探す。同じレイヤーどうしの組は最初から数えない */
  if(!S.lc){const n=S.n;let mn=1e9,mx=-1e9;for(let i=0;i<n;i++){if(lay[i]<mn)mn=lay[i];if(lay[i]>mx)mx=lay[i]}const inn=[],out=[];for(let i=0;i<n;i++){if(lay[i]<mx)inn.push(i);if(lay[i]>mn)out.push(i)}
    S.lc={cs:new Int32Array(T+2),fp:new Int32Array(T+1),inn:Int32Array.from(inn),out:Int32Array.from(out),ce:new Int32Array(inn.length),hc:new Int32Array(inn.length),d:new Float32Array(n),g:new Float32Array(n*3),st:new Uint32Array(n),k:0}}
  const L=S.lc,cs=L.cs,fp=L.fp,inn=L.inn,out=L.out,ce=L.ce,hc=L.hc,D=L.d,Gd=L.g,ST=L.st,K=++L.k;cs.fill(0);
  const H=(a,b,cc)=>(((a*92837111)^(b*689287499)^(cc*283923481))>>>0)%T;
  const smp=i=>{if(ST[i]!==K){ST[i]=K;D[i]=F.sample(x[i],y[i],z[i]);Gd[i*3]=F.g[0];Gd[i*3+1]=F.g[1];Gd[i*3+2]=F.g[2]}return D[i]};
  let X0=1e9,X1=-1e9,Y0=1e9,Y1=-1e9,Z0=1e9,Z1=-1e9;for(let q=0;q<inn.length;q++){const i=inn[q],xi=x[i],yi=y[i],zi=z[i],k=H(Math.floor(xi*inv),Math.floor(yi*inv),Math.floor(zi*inv));hc[q]=k;cs[k+1]++;if(xi<X0)X0=xi;if(xi>X1)X1=xi;if(yi<Y0)Y0=yi;if(yi>Y1)Y1=yi;if(zi<Z0)Z0=zi;if(zi>Z1)Z1=zi}
  /* 内側の布の範囲（＋当たりの距離）の外にある外側の布は調べない（パンツ＋トップスなら重なるのは腰まわりだけ） */const m2=2*c;X0-=m2;X1+=m2;Y0-=m2;Y1+=m2;Z0-=m2;Z1+=m2;
  for(let k=1;k<=T+1;k++)cs[k]+=cs[k-1];fp.set(cs.subarray(0,T+1));for(let q=0;q<inn.length;q++)ce[fp[hc[q]]++]=inn[q];
  for(let p=0;p<out.length;p++){const o=out[p],xo=x[o],yo=y[o],zo=z[o];if(xo<X0||xo>X1||yo<Y0||yo>Y1||zo<Z0||zo>Z1)continue;const lo=lay[o],ix=Math.floor(x[o]*inv),iy=Math.floor(y[o]*inv),iz=Math.floor(z[o]*inv);
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let cc=-1;cc<=1;cc++){const k=H(ix+a,iy+b,iz+cc);
      for(let q=cs[k];q<cs[k+1];q++){const u=ce[q];if(lay[u]>=lo)continue;const ws=w[o]+w[u];if(ws===0)continue;
        const dx=x[o]-x[u],dy=y[o]-y[u],dz=z[o]-z[u],d2=dx*dx+dy*dy+dz*dz;if(d2>c4)continue;
        const dO=smp(o),dU=smp(u);if(dO>.06&&dU>.06)continue;/* 体から離れた所（すそが広がった所など）は普通の当たりに任せる */
        const gx=Gd[o*3],gy=Gd[o*3+1],gz=Gd[o*3+2],sn=dx*gx+dy*gy+dz*gz,t2=d2-sn*sn;if(t2>tl2)continue;
        const need=gap+(S.th?(S.th[o]+S.th[u])*.5:0),def=need-(dO-dU);if(def<=0)continue;const s=def/ws;
        x[o]+=gx*s*w[o];y[o]+=gy*s*w[o];z[o]+=gz*s*w[o];x[u]-=gx*s*w[u];y[u]-=gy*s*w[u];z[u]-=gz*s*w[u];D[o]+=s*w[o];D[u]-=s*w[u]}}}
}
/* ストレイン（布の伸び率）：粒子ごとに縦横の拘束の最大伸び */
function strain(S,out){out.fill(0);const {ca,cb,cr,ck,x,y,z}=S;for(let c=0;c<ca.length;c++){if(ck[c]<.7)continue;const a=ca[c],b=cb[c],L=Math.hypot(x[b]-x[a],y[b]-y[a],z[b]-z[a]),e=L/cr[c]-1;if(e>out[a])out[a]=e;if(e>out[b])out[b]=e}return out}
/* 1コマ＝SUB 回の小さな計算。sub1 は小さな計算を1回だけ進め、SUB 回たまったら1コマの終わりの判定をする。
   画面のループは時間の予算内で sub1 を回して途中で描くので、計算が重くても画面が止まらない（前は1コマ分を全部終えるまで描けずカクカクした） */
function step(S,F){S._sk=0;S._mv=0;for(let s=0;s<SUB;s++)sub1(S,F)}
function sub1(S,F){
  const {n,x,y,z,ox,oy,oz,w,damp,ca,cb,cr,ck,sa,sb,ea}=S,TS=Math.min(1,S.ts||1),dt=1/60/SUB*TS;let maxV=S._mv||0;const fp=S.flatP,po=S.ea?S.pairOn:null;
  {S.t+=dt;const age=S.t;
    const gg=9.8*dt*dt*Math.max(0,Math.min(1,(age-.8)/.8)),early=age<1.6,upC=(S.grab?3:.35)*dt;
    for(let i=0;i<n;i++){if(w[i]===0){ox[i]=x[i];oy[i]=y[i];oz[i]=z[i];continue}const dm=early?.93:damp[i],vx=(x[i]-ox[i])*dm,vz=(z[i]-oz[i])*dm;let vy=(y[i]-oy[i])*dm;/* 上向きの勢いは小さく抑える（縫い縮みや体との当たりで服が上へ飛んでいかないように） */if(vy>upC)vy=upC;
      ox[i]=x[i];oy[i]=y[i];oz[i]=z[i];x[i]+=vx;y[i]+=vy-gg*(S.gm?S.gm[i]:1);z[i]+=vz;const v=Math.abs(vx)+Math.abs(vy)+Math.abs(vz);if(v>maxV)maxV=v}
    if(S.wind&&S.wind.s>0){const W=S.wind,g=(1+.45*Math.sin(age*2.1)+.25*Math.sin(age*5.3+1.7))*W.s*dt*dt,ax=W.x*g,az=W.z*g;for(let i=0;i<n;i++){if(w[i]===0)continue;const k=.75+.25*Math.sin(age*3.7+y[i]*9+x[i]*5);x[i]+=ax*k;z[i]+=az*k;y[i]+=g*.08*Math.sin(age*4.1+x[i]*7)}}
    const G0=S.grab;if(G0){x[G0.i]=G0.x;y[G0.i]=G0.y;z[G0.i]=G0.z}
    const sk=Math.min(1,age/1.0);
    for(let it=0;it<ITER;it++){
      for(let c=0;c<sa.length;c++){if(po&&!po[c])continue;const a=sa[c],b=sb[c],wa=w[a],wb=w[b],ws=wa+wb;if(ws===0||(fp&&(fp[a]||fp[b])))continue;const f=sk/ws,dx=(x[b]-x[a])*f,dy=(y[b]-y[a])*f,dz=(z[b]-z[a])*f;
        x[a]+=dx*wa;y[a]+=dy*wa;z[a]+=dz*wa;x[b]-=dx*wb;y[b]-=dy*wb;z[b]-=dz*wb}
      if(ea)tieSeams(S,sk);
      /* 毎回同じ順で拘束を解くと、その順番のくせで布が片方へねじれて回っていく（パンツが右に回る原因）。行きと帰りを交互にして打ち消す */
      const rev=(it&1)===1,nC=ca.length,c0=rev?nC-1:0,cd=rev?-1:1;for(let q=0,c=c0;q<nC;q++,c+=cd){const a=ca[c],b=cb[c],wa=w[a],wb=w[b],ws=wa+wb;if(ws===0)continue;const dx=x[b]-x[a],dy=y[b]-y[a],dz=z[b]-z[a],L2=dx*dx+dy*dy+dz*dz,r0=cr[c];let k0=ck[c];
        /* 伸び止め（k0<0）は伸びていなければ平方根を取らずに飛ばす */if(k0<0){if(L2<=r0*r0)continue;k0=-k0}const L=Math.sqrt(L2)||1e-9,f=(L-r0)/L*k0/ws;x[a]+=dx*f*wa;y[a]+=dy*f*wa;z[a]+=dz*f*wa;x[b]-=dx*f*wb;y[b]-=dy*f*wb;z[b]-=dz*f*wb}
      if(S.fa){const {fa,fb,frs,fk}=S;for(let c=0;c<fa.length;c++){const a=fa[c],b=fb[c],wa=w[a],wb=w[b],ws=wa+wb;if(ws===0)continue;const dx=x[b]-x[a],dy=y[b]-y[a],dz=z[b]-z[a],L=Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-9,f=(L-frs[c])/L*fk[c]/ws;x[a]+=dx*f*wa;y[a]+=dy*f*wa;z[a]+=dz*f*wa;x[b]-=dx*f*wb;y[b]-=dy*f*wb;z[b]-=dz*f*wb}}
      if(S.ba&&(it&1)===0){const {ba,bb,bmin,bk}=S;for(let c=0;c<ba.length;c++){const a=ba[c],b=bb[c],wa=w[a],wb=w[b],ws=wa+wb;if(ws===0)continue;const dx=x[b]-x[a],dy=y[b]-y[a],dz=z[b]-z[a],L2=dx*dx+dy*dy+dz*dz,mn=bmin[c];if(L2>=mn*mn)continue;const L=Math.sqrt(L2)||1e-9,f=(L-mn)/L*bk[c]/ws;x[a]+=dx*f*wa;y[a]+=dy*f*wa;z[a]+=dz*f*wa;x[b]-=dx*f*wb;y[b]-=dy*f*wb;z[b]-=dz*f*wb}}
      for(let c=0;c<sa.length;c++){if(po&&!po[c])continue;const a=sa[c],b=sb[c],wa=w[a],wb=w[b],ws=wa+wb;if(ws===0||(fp&&(fp[a]||fp[b])))continue;const f=sk/ws,dx=(x[b]-x[a])*f,dy=(y[b]-y[a])*f,dz=(z[b]-z[a])*f;
        x[a]+=dx*wa;y[a]+=dy*wa;z[a]+=dz*wa;x[b]-=dx*wb;y[b]-=dy*wb;z[b]-=dz*wb}
      if(ea)tieSeams(S,sk);
      if(it%4===3){collide(S,F,0);if(S.multiLay&&age>.6&&it>=7)layerCollide(S,F)}}
    if(age>1.2&&S.self!==false)selfCollide(S);if(age>.6&&S.multiLay)layerCollide(S,F);
    collideEdges(S,F);collide(S,F,globalThis.__FRIC??.9);
    /* 着せ始め（3秒）は最初に置いた高さより 6cm 以上は上がらない：服が上へ飛ぶのを防ぐ */if(age<3&&!S.grab){if(!S.yCap)S.yCap=Float32Array.from(y,v=>v+.06);const yc=S.yCap;for(let i=0;i<n;i++)if(y[i]>yc[i]){y[i]=yc[i];if(oy[i]>y[i])oy[i]=y[i]}}
    if(S.stopP){const sp=S.stopP,sy=S.stopY;for(let i=0;i<n;i++){if(!sp[i]||w[i]===0)continue;if(sy[i]!==sy[i]){if(age>1.6&&(F.sample(x[i],y[i],z[i])<.014||age>3.2))sy[i]=y[i];continue}
      if(y[i]<sy[i]){y[i]=sy[i];if(oy[i]<y[i])oy[i]=y[i]}}}
    /* 最後にもう一度縫い目を閉じる（体との当たりで縫い目が開いたままにならないように） */if(ea&&!globalThis.__NOFINAL){tieSeams(S,sk,0);tieSeams(S,sk,0)}}
  S._mv=maxV;S._sk=(S._sk||0)+1;if(S._sk<SUB)return false;S._sk=0;S._mv=0;
  if(!S.grab&&S.t-S.wake>4&&maxV<1.2e-4*TS)S.settled=true;
  /* 実際の動き（20フレームでの移動量）でも落ち着いたか判定する：縫い目の補正で速さの値だけが残っても止められるように */
  S.fc=(S.fc||0)+1;if(S.fc%20===0){if(S.snapX&&!S.grab&&S.t-S.wake>4){let m=0;for(let i=0;i<n;i++){const d=Math.abs(x[i]-S.snapX[i])+Math.abs(y[i]-S.snapY[i])+Math.abs(z[i]-S.snapZ[i]);if(d>m)m=d}if(m<6e-3*TS)S.settled=true}
    if(!S.snapX){S.snapX=new Float32Array(n);S.snapY=new Float32Array(n);S.snapZ=new Float32Array(n)}S.snapX.set(x);S.snapY.set(y);S.snapZ.set(z)}if(S.t-S.wake>30)S.settled=true;if(S.wind&&S.wind.s>0)S.settled=false;return true
}
/* 型紙上の点 (x,y) が布のどの三角形のどこにあるか（ステッチやプリントを布に貼り付けるため） */
function bary(S,k,x,y){const p=S.pieces[k],T=p.tris,PX=S.PX,PY=S.PY;let best=null,bd=1e9;
  for(let t=0;t<T.length;t+=3){const a=p.start+T[t],b=p.start+T[t+1],c=p.start+T[t+2],x1=PX[a],y1=PY[a],x2=PX[b],y2=PY[b],x3=PX[c],y3=PY[c],det=(y2-y3)*(x1-x3)+(x3-x2)*(y1-y3);if(Math.abs(det)<1e-9)continue;
    const u=((y2-y3)*(x-x3)+(x3-x2)*(y-y3))/det,v=((y3-y1)*(x-x3)+(x1-x3)*(y-y3))/det,w=1-u-v,out=Math.max(0,-u,-v,-w);if(out<bd){bd=out;best=[a,b,c,u,v,w]}if(out===0)break}return best}
/* 圧力（体への接触圧, Pa）：布の張力 T=E·伸び と体表の曲がり（SDFのラプラシアン）から P≈T·(κ1+κ2)。体に触れていない点は -1 */
function pressure(S,F,E,out,tmp){const {n,x,y,z,ca,cb,cr,ck}=S;tmp.fill(0);const cnt=new Uint8Array(n);
  for(let c=0;c<ca.length;c++){if(ck[c]<.7)continue;const a=ca[c],b=cb[c],e=Math.hypot(x[b]-x[a],y[b]-y[a],z[b]-z[a])/cr[c]-1;if(e>0){tmp[a]+=e;tmp[b]+=e}cnt[a]++;cnt[b]++}
  const h=.012;for(let i=0;i<n;i++){const s=cnt[i]?tmp[i]/cnt[i]:0,px=x[i],py=y[i],pz=z[i],d=F.sample(px,py,pz),th=S.th?S.th[i]:.0005;
    if(d>.006+th+.006){out[i]=-1;continue}
    const L=(F.sample(px+h,py,pz)+F.sample(px-h,py,pz)+F.sample(px,py+h,pz)+F.sample(px,py-h,pz)+F.sample(px,py,pz+h)+F.sample(px,py,pz-h)-6*d)/(h*h);
    const k=Math.max(4,Math.min(60,L));out[i]=E[i]*s*k}
  /* となり同士で一度ならす（ノイズを抑える） */
  const acc=new Float32Array(n);for(let it=0;it<3;it++){tmp.set(out);acc.fill(0);cnt.fill(0);for(let c=0;c<ca.length;c++){if(ck[c]<.7)continue;const a=ca[c],b=cb[c];if(tmp[a]<0||tmp[b]<0)continue;acc[a]+=tmp[b];acc[b]+=tmp[a];cnt[a]++;cnt[b]++}
    for(let i=0;i<n;i++)if(cnt[i]&&tmp[i]>=0)out[i]=tmp[i]*.5+acc[i]/cnt[i]*.5}
  return out}
/* 平面に戻す時の置き場所：最後に体のまわりに配置した場所（配置の中心と向き）に、平らな板のまま置くための t3f を作る */
function arrT3f(pc,F){const bb=G.bbox(G.flat(pc.pts)),A=withT3(placer({...pc,flat3:false},F),{...pc,flat3:false},bb),B=placer({...pc,flat3:true},F);
  const nrm=f=>{const p=f(bb.cx,bb.cy),a=f(bb.cx+1,bb.cy),b=f(bb.cx,bb.cy+1),u=[a[0]-p[0],a[1]-p[1],a[2]-p[2]],v=[b[0]-p[0],b[1]-p[1],b[2]-p[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];return{p,n}};
  const a=nrm(A),b=nrm(B);/* 外向きにそろえる（体の中心から外へ） */const out=(q)=>{let nx=q.n[0],nz=q.n[2];if(nx*q.p[0]+nz*q.p[2]<0){nx=-nx;nz=-nz}const l=Math.hypot(nx,nz)||1;return[nx/l,nz/l]};
  const na=out(a),nb=out(b),ry=Math.atan2(nb[1]*na[0]-nb[0]*na[1],nb[0]*na[0]+nb[1]*na[1])*180/Math.PI;
  /* 体に刺さらないよう、配置した場所から少し外へ浮かせる */const off=.03,t={x:+((a.p[0]+na[0]*off-b.p[0])*100).toFixed(2),y:+((a.p[1]-b.p[1])*100).toFixed(2),z:+((a.p[2]+na[1]*off-b.p[2])*100).toFixed(2),rx:0,ry:+(((ry+540)%360)-180).toFixed(1),rz:0};return t}
/* 平面モードでの、パーツの真ん中の置き場所（t3f を入れる前） */
const flatC=(pc,F)=>{const bb=G.bbox(G.flat(pc.pts));return placer({...pc,flat3:true},F)(bb.cx,bb.cy)};
PS.cloth={flatC,SUB,sub1,legAxis,tieSeams,setFold,build,step,strain,pressure,FAB,SLOTS,bary,arrT3f};
})();
