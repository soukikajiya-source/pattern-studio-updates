/* ひな形：パーツ（局所座標 cm, y下向き）＋縫製（点番号の範囲） */
(()=>{
const G=PS.G;
const TOP_FRONT=[[-26,66],[-25,22],[-21,18.5],[-19.5,12],[-19,4],[-8,0],[-6,5.5],[0,8.5],[6,5.5],[8,0],[19,4],[19.5,12],[21,18.5],[25,22],[26,66]];
const TOP_BACK =[[-26,66],[-25,22],[-21.5,17],[-20,11],[-19,4],[-8,0],[-5,2],[0,2.5],[5,2],[8,0],[19,4],[20,11],[21.5,17],[25,22],[26,66]];
/* 袖：いせは入れない。袖山を CAP cm にして、前（x>0）・後ろ（x<0）それぞれの袖山のカーブが、身頃の袖ぐりと同じ長さになる袖幅にする（袖丈は変えない） */
const CAP=8,sleevePts=(b,f)=>{const h=CAP/10;return[[-(b-1),22],[-b,CAP],[-b*2/3,4*h],[-b/3,.8*h],[0,0],[f/3,.8*h],[f*2/3,4*h],[f,CAP],[f-1,22]]};
const runLen=(P,i,j)=>{let L=0;for(;i<j;i++)L+=G.segLen(P,i);return L};
function sleeveFor(back,front){let b=17,f=17;const draw=()=>sm({pts:sleevePts(b,f).map(([x,y])=>G.P(x,y))},[2,3,4,5,6]);
  for(let k=0;k<40;k++){const S=draw();b+=back-runLen(S,1,4);f+=front-runLen(S,4,7)}return sleevePts(b,f)}
/* 身幅の振り分け：前後を同じ幅にすると、着た時に後ろへ引っ張られる。後ろを広く・前を狭くして、脇の縫い目を少し前に回す（1周の寸法は同じ） */
const wide=(a,d)=>a.map(([x,y])=>[Math.abs(x)>=20&&y>=22?x+Math.sign(x)*d:x,y]);
/* 裾：広がった脇線に直角に出る、ゆるいカーブにする（まっすぐのままだと、縫った時に脇で角が出る）。i＝裾の辺の番号 */
function hem(P,i){const n=P.pts.length,a=P.pts[i],b=P.pts[(i+1)%n],y=a.y;for(let k=0;k<4;k++){const S=[...G.segPts(P.pts,(i-1+n)%n),a],q=S[S.length-2],dx=Math.abs(a.x-q.x),dy=a.y-q.y,l=Math.hypot(dx,dy)||1,h=Math.abs(a.x-b.x)/3,g=Math.sign(b.x-a.x);a.ho={x:+(g*h*dy/l).toFixed(3),y:+(h*dx/l).toFixed(3)};b.hi={x:-a.ho.x,y:a.ho.y};a.y=b.y=+(y-.75*a.ho.y).toFixed(3)}return P}
const dressify=a=>[[-34,100],[-24.5,52],[-22,40],...a.slice(1,-1),[22,40],[24.5,52],[34,100]];
const SK=[[-19,0],[19,0],[23.5,14],[31,58],[-31,58],[-23.5,14]];
const COL={tshirt:'#2f4a7a',skirt:'#7a2f3c',dress:'#3f6b5a'};
function piece(name,coords,o){return Object.assign({id:G.uid('pc'),name,pts:coords.map(([x,y])=>G.P(x,y)),lines:[],ox:0,oy:0,slot:'front',top:1.6,shift:0,fabric:'cotton',color:'#2f4a7a',print:'plain',grain:0,sa:1},o)}
/* カクカク防止：袖ぐり・襟ぐり・袖山・ヒップなど本来カーブの所は、折れ線ではなく本物の曲線（なめらかな自動カーブ点）にする */
function sm(P,idx){const n=P.pts.length;for(const i of idx){const p=P.pts[(i+n)%n],a=P.pts[(i-1+n)%n],b=P.pts[(i+1)%n];if(!p)continue;let dx=b.x-a.x,dy=b.y-a.y;const L=Math.hypot(dx,dy)||1;dx/=L;dy/=L;const la=Math.hypot(p.x-a.x,p.y-a.y)/3,lb=Math.hypot(b.x-p.x,b.y-p.y)/3;p.hi={x:-dx*la,y:-dy*la};p.ho={x:dx*lb,y:dy*lb};p.smooth=true;p.auto=true}return P}
const TOP_SM=[2,3,6,7,8,11,12];
function seam(pa,a0,a1,pb,b0,b1){return{id:G.uid('s'),a:{p:pa.id,from:pa.pts[a0].id,to:pa.pts[a1].id},b:{p:pb.id,from:pb.pts[b0].id,to:pb.pts[b1].id},rev:null}}
function top(kind){
  const d=kind==='dress',f=wide(d?dressify(TOP_FRONT):TOP_FRONT,d?-.5:-1),b=wide(d?dressify(TOP_BACK):TOP_BACK,d?.5:1),o=d?2:0,c=COL[kind];
  const F=piece('前身頃',f,{ox:-42,oy:0,slot:'front',color:c}),B=piece('後ろ身頃',b,{ox:42,oy:0,slot:'back',color:c});
  const n=f.length-1,iU=1+o,iSh=4+o,iN=5+o,iN2=9+o,iSh2=10+o,iU2=13+o;
  {const ix=TOP_SM.map(i=>i+o).concat(d?[1,2,n-2,n-1]:[]);sm(F,ix);sm(B,ix);if(d){hem(F,n);hem(B,n);/* 脇の長さを前にそろえる */const e=runLen(F,0,iU)-runLen(B,0,iU);B.pts[0].y+=e;B.pts[n].y+=e}}
  const SV=sleeveFor(runLen(B,iU,iSh),runLen(F,iU,iSh));
  const SL=piece('左袖',SV,{ox:-28,oy:d?112:80,slot:'armL',color:c}),SR=piece('右袖',SV,{ox:28,oy:d?112:80,slot:'armR',color:c});
  sm(SL,[2,3,4,5,6]);sm(SR,[2,3,4,5,6]);
  const s=[seam(F,0,iU,B,iU2,n),seam(F,iU2,n,B,0,iU),seam(F,iSh,iN,B,iN2,iSh2),seam(F,iN2,iSh2,B,iSh,iN),
    seam(SL,0,1,SL,7,8),seam(SR,0,1,SR,7,8),
    seam(F,iSh2,iU2,SL,4,7),seam(B,iU,iSh,SL,1,4),seam(F,iU,iSh,SR,4,7),seam(B,iSh2,iU2,SR,1,4)];
  return{pieces:[F,B,SL,SR],seams:s};
}
function skirt(){
  const c=COL.skirt,F=piece('前スカート',SK,{ox:-38,oy:0,slot:'front',top:1.045,color:c}),B=piece('後ろスカート',SK,{ox:38,oy:0,slot:'back',top:1.045,color:c});sm(F,[2,5]);sm(B,[2,5]);hem(F,3);hem(B,3);
  const seams=[seam(F,1,3,B,4,0),seam(F,4,0,B,1,3)];
  /* ウエストダーツ：前後に2本ずつ（ウエストの辺は 0→1） */
  for(const P of [F,B]){const depth=P===F?8:11;for(const xd of [9,-9]){const n=P.pts.length,e=P.pts.findIndex((p,i)=>{const q=P.pts[(i+1)%n];return p.y===0&&q.y===0&&p.x<xd&&q.x>xd});if(e<0)continue;const a=P.pts[e],b=P.pts[(e+1)%n];const d=G.dart(P,e,(xd-a.x)/(b.x-a.x),2,depth);if(d)seams.push(d)}}
  return{pieces:[F,B],seams};
}
/* 座標で点を探して縫製の範囲を作る（左右反転で点の並びが逆になっても向きを自動で合わせる） */
function at(P,x,y){return P.pts.find(p=>Math.abs(p.x-x)<.01&&Math.abs(p.y-y)<.01)}
function span(P,a,b){const n=P.pts.length,i=P.pts.indexOf(at(P,...a)),j=P.pts.indexOf(at(P,...b)),fw=(j-i+n)%n,bw=(i-j+n)%n;return fw<=bw?{p:P.id,from:P.pts[i].id,to:P.pts[j].id}:{p:P.id,from:P.pts[j].id,to:P.pts[i].id}}
function pants(){
  const c='#3b4250',FLc=[[0,0],[16.5,0],[23,18],[21.5,58],[20,96],[0,96],[-1,58],[-4.5,26],[-1.5,20.5],[0,14]],BRc=[[0,-2.5],[17.5,0],[25,19],[23,58],[22,96],[-2,96],[-3,58],[-9.5,26.5],[-3,22],[-.5,15]];
  const mir=a=>a.map(([x,y])=>[-x,y]).reverse();
  const o={top:1.045,ax:0,color:c,fabric:'denim'};
  const FL=piece('前パンツ（左）',FLc,{...o,ox:-26,slot:'front',leg:'L'}),FR=piece('前パンツ（右）',mir(FLc),{...o,ox:-58,slot:'front',leg:'R'});
  const BR=piece('後ろパンツ（右）',BRc,{...o,ox:58,slot:'back',leg:'R'}),BL=piece('後ろパンツ（左）',mir(BRc),{...o,ox:26,slot:'back',leg:'L'});
  for(const P of [FL,BR])sm(P,[2,3,6,8,9]);for(const P of [FR,BL])sm(P,[7,6,3,1,0]);
  const m=(x,y)=>[-x,y],S=(a,b)=>({id:G.uid('s'),a,b,rev:null});
  const seams=[
    S(span(FL,[16.5,0],[20,96]),span(BL,m(17.5,0),m(22,96))),   /* 脇（左） */
    S(span(FR,m(16.5,0),m(20,96)),span(BR,[17.5,0],[22,96])),   /* 脇（右） */
    S(span(FL,[0,96],[-4.5,26]),span(BL,m(-2,96),m(-9.5,26.5))),  /* 股下（左） */
    S(span(FR,m(0,96),m(-4.5,26)),span(BR,[-2,96],[-9.5,26.5])),  /* 股下（右） */
    S(span(FL,[-4.5,26],[0,0]),span(FR,m(-4.5,26),m(0,0))),       /* 前股上 */
    S(span(BL,m(-9.5,26.5),m(0,-2.5)),span(BR,[-9.5,26.5],[0,-2.5]))  /* 後ろ股上 */
  ];
  /* ウエストを少しだけ締めて（ゴム 92%）、ずり落ちて膝にたまらないように */for(const P of [FL,BR])P.elastic={[P.pts[0].id]:92};for(const P of [FR,BL])P.elastic={[P.pts[P.pts.length-2].id]:92};
  return{pieces:[FR,FL,BL,BR],seams};
}
/* 原型（身頃）：アバターの寸法から前後身頃の基本形を作る（ゆとり 8cm・袖なし） */
function block(){const bd=(window.__ps&&window.__ps.app&&window.__ps.app.body)||{},B=bd.B||bd.bust||84,W=bd.W||bd.waist||66,H=bd.height||160,SH=bd.shoulder||38;
  const r=v=>+v.toFixed(2),hb=(B+(bd.ease??8))/4,L=H*.25+5,ad=B/12+12,nw=B/24+4.5,sw=SH/2,hw=Math.max(hb-3,(W+6)/4);
  const half=(back)=>{const sd=(sw-nw)*Math.tan(22*Math.PI/180),cw=B/8+(back?6.8:5.6),nd=back?2.5:nw+1,/* 前後の縫い目は同じ長さに（いせなし）：丈は前後とも L、後ろの肩先は肩線が前と同じ長さになる所 */sx=back?nw+(sw-nw)*Math.cos(18*Math.PI/180)/Math.cos(22*Math.PI/180):sw,sy=back?(sx-nw)*Math.tan(18*Math.PI/180):sd;
    return[[-hw,L],[-hb,ad],[-(hb-1.2),ad-3.2],[-cw,ad*.58],[-sx,sy],[-nw,0],[-nw*(back?.55:.72),back?nd*.85:nd*.62],[0,nd]].map(([x,y])=>[r(x),r(y)])};
  const full=h=>[...h,...h.slice(0,-1).reverse().map(([x,y])=>[-x,y])];
  /* top：3Dに置く高さ。1.6 だと脇が腕の上に引っかかって着られない */const c='#8a7f6a',F=piece('前身頃（原型）',full(half(false)),{ox:-30,top:1.52,slot:'front',color:c}),Bk=piece('後ろ身頃（原型）',full(half(true)),{ox:30,top:1.52,slot:'back',color:c});
  sm(F,TOP_SM);sm(Bk,TOP_SM);const s=[seam(F,0,1,Bk,13,14),seam(F,13,14,Bk,0,1),seam(F,4,5,Bk,9,10),seam(F,9,10,Bk,4,5)];return{pieces:[F,Bk],seams:s}}
/* ---------- アイテムの自動生成（アバターの寸法から）：スカート・トップス・小物 ---------- */
const BD=()=>{const bd=(window.__ps&&window.__ps.app&&window.__ps.app.body)||{};return{B:bd.B||bd.bust||84,W:bd.W||bd.waist||66,Hp:bd.H||bd.hip||92,ht:bd.height||160,head:bd.head||57}};
const R1=v=>+v.toFixed(2);
/* 円の一部（扇形）：内側の弧の長さ inner、幅 w、角度 th（ラジアン）。中心は真上、ウエストが y=0 */
function sector(r,R,th,ni,no){const P=[];for(let i=0;i<ni;i++){const a=-th/2+th*i/(ni-1);P.push([R1(r*Math.sin(a)),R1(-r+r*Math.cos(a))])}for(let i=0;i<no;i++){const a=th/2-th*i/(no-1);P.push([R1(R*Math.sin(a)),R1(-r+R*Math.cos(a))])}return P}
/* フレアスカート（frac：1＝円・.5＝半円・.25＝1/4円）。前後2枚・脇で縫う */
function flare(frac){const {W,ht}=BD(),L=R1(ht*.36),th=Math.PI*frac,r=(W+1)/(2*th),c='#6a3b5a',ni=9,no=17;
  const pts=sector(r,r+L,th,ni,no),o={top:1.045,color:c,fabric:'rayon'};const F=piece('前スカート',pts,{...o,ox:-(r+L)*Math.sin(Math.min(th/2,Math.PI/2))-6,slot:'front'}),B=piece('後ろスカート',pts,{...o,ox:(r+L)*Math.sin(Math.min(th/2,Math.PI/2))+6,slot:'back'});
  {const ix=[];for(let i=1;i<ni-1;i++)ix.push(i);for(let i=ni+1;i<ni+no-1;i++)ix.push(i);sm(F,ix);sm(B,ix)}
  /* ウエストは少しだけ縮めて（ゴム 90%）、裾の重さでずり落ちないように */for(const P of [F,B]){P.elastic={};for(let i=0;i<ni-1;i++)P.elastic[P.pts[i].id]=90}
  return{pieces:[F,B],seams:[seam(F,ni-1,ni,B,ni+no-1,0),seam(F,ni+no-1,0,B,ni-1,ni)]}}
/* ギャザースカート：長方形2枚をウエストでゴム（縮める）にして寄せる */
function gather(){const {W,ht}=BD(),k=1.8,w=R1(W*k/2),L=R1(ht*.38),c='#4b6a3b',pts=[[-w/2,0],[w/2,0],[w/2,L],[-w/2,L]],o={top:1.045,color:c,fabric:'cotton'};
  const F=piece('前スカート（ギャザー）',pts,{...o,ox:-w/2-4,slot:'front'}),B=piece('後ろスカート（ギャザー）',pts,{...o,ox:w/2+4,slot:'back'});
  for(const P of [F,B])P.elastic={[P.pts[0].id]:Math.round(100/k)};
  return{pieces:[F,B],seams:[seam(F,1,2,B,3,0),seam(F,3,0,B,1,2)]}}
/* タンクトップ：Tシャツの身頃から袖を外して、袖ぐりを深く・肩を細く */
function tank(){const {B,ht}=BD(),sx=(B+20)/104,sy=ht/160,sc=a=>a.map(([x,y])=>[R1(x*sx),R1(y*sy)]);
  const f=sc([[-26,66],[-25,24],[-21,21],[-17.5,14],[-15,3],[-8,0],[-6,7],[0,11],[6,7],[8,0],[15,3],[17.5,14],[21,21],[25,24],[26,66]]),b=sc([[-26,66],[-25,24],[-21.5,19],[-18,12],[-15,3],[-8,0],[-5,2],[0,2.5],[5,2],[8,0],[15,3],[18,12],[21.5,19],[25,24],[26,66]]);
  const c='#a0522d',F=piece('前身頃（タンクトップ）',f,{ox:-32,slot:'front',color:c,fabric:'jersey'}),Bk=piece('後ろ身頃（タンクトップ）',b,{ox:32,slot:'back',color:c,fabric:'jersey'});
  sm(F,TOP_SM);sm(Bk,TOP_SM);return{pieces:[F,Bk],seams:[seam(F,0,1,Bk,13,14),seam(F,13,14,Bk,0,1),seam(F,4,5,Bk,9,10),seam(F,9,10,Bk,4,5)]}}
/* パーカー：Tシャツ＋フード（フードは平らに置いておき、首まわりに合わせてから着せる） */
function hoodie(){const T=top('tshirt');const hc=[[0,34],[25,34],[27.5,22],[26,9],[19,1.5],[9,0],[2,3],[0,12]],mir=a=>a.map(([x,y])=>[-x,y]).reverse();
  const c='#556070',HL=piece('フード（左）',hc,{ox:-30,oy:-50,color:c,flat3:true,shift:-95,top:1.75}),HR=piece('フード（右）',mir(hc),{ox:30,oy:-50,color:c,flat3:true,shift:-60,top:1.75});sm(HL,[2,3,4,5,6]);sm(HR,[1,2,3,4,5]);
  const m=(x,y)=>[-x,y];T.seams.push({id:G.uid('s'),a:span(HL,[25,34],[2,3]),b:span(HR,m(25,34),m(2,3)),rev:null});for(const P of T.pieces)P.color=c;
  return{pieces:[...T.pieces,HL,HR],seams:T.seams}}
/* トートバッグ：前・後ろ・マチ（底と脇）・持ち手2本。小物は体に着せず、平らに置いておく */
function tote(){const W=36,H=38,g=10,c='#c8b48a',o={color:c,fabric:'canvas',flat3:true};const S2=(a,b)=>({id:G.uid('s'),a,b,rev:null});
  const F=piece('バッグ前',[[0,0],[W,0],[W,H],[0,H]],{...o,ox:-W-g-8,oy:0}),Bk=piece('バッグ後ろ',[[0,0],[W,0],[W,H],[0,H]],{...o,ox:g+8,oy:0});
  const Gu=piece('マチ（脇・底）',[[0,0],[g,0],[g,H],[g,H+W],[g,2*H+W],[0,2*H+W],[0,H+W],[0,H]],{...o,ox:-g/2,oy:0});
  const h1=piece('持ち手',[[0,0],[4,0],[4,60],[0,60]],{...o,ox:-W-g-20,oy:H+10}),h2=piece('持ち手',[[0,0],[4,0],[4,60],[0,60]],{...o,ox:W+g+16,oy:H+10});
  const seams=[S2(span(F,[0,0],[0,H]),span(Gu,[g,0],[g,H])),S2(span(F,[0,H],[W,H]),span(Gu,[g,H],[g,H+W])),S2(span(F,[W,H],[W,0]),span(Gu,[g,H+W],[g,2*H+W])),
    S2(span(Bk,[W,0],[W,H]),span(Gu,[0,0],[0,H])),S2(span(Bk,[W,H],[0,H]),span(Gu,[0,H],[0,H+W])),S2(span(Bk,[0,H],[0,0]),span(Gu,[0,H+W],[0,2*H+W]))];
  /* 3D では体の右横に、2D と同じ並びで平らに置く（体に重ならないように） */for(const P of [F,Bk,Gu,h1,h2]){P.shift=R1(P.ox+110);P.top=1.35}
  return{pieces:[F,Bk,Gu,h1,h2],seams}}
/* バケットハット：トップ（円）・サイド（帯）・ブリム（つば：円すい形を開いた扇形）。頭まわり（既定 57cm）から */
function bucket(){const C=BD().head,rc=C/(2*Math.PI),n=24,c='#8a8f6a',o={color:c,fabric:'canvas',flat3:true},S2=(a,b)=>({id:G.uid('s'),a,b,rev:null});
  const crown=[];for(let i=0;i<n;i++){const a=2*Math.PI*i/n;crown.push([R1(rc*Math.sin(a)),R1(-rc*Math.cos(a))])}
  const bh=7,band=[[0,0],[R1(C/2),0],[R1(C),0],[R1(C),bh],[R1(C/2),bh],[0,bh]];
  const Rin=12,Rout=18,th=C/Rin,ni=13,no=19,brim=sector(Rin,Rout,th,ni,no);
  const Cr=piece('トップ',crown,{...o,ox:-C/2-rc-8,oy:0}),Bd=piece('サイド',band,{...o,ox:-C/2,oy:rc+6}),Br=piece('ブリム（つば）',brim,{...o,ox:C/2+Rout+6,oy:0});
  sm(Cr,crown.map((_,i)=>i));{const ix=[];for(let i=1;i<ni-1;i++)ix.push(i);for(let i=ni+1;i<ni+no-1;i++)ix.push(i);sm(Br,ix)}
  const seams=[S2(span(Bd,[0,0],[0,bh]),span(Bd,[R1(C),0],[R1(C),bh])),
    S2({p:Br.id,from:Br.pts[ni-1].id,to:Br.pts[ni].id},{p:Br.id,from:Br.pts[ni+no-1].id,to:Br.pts[0].id}),
    S2({p:Cr.id,from:Cr.pts[0].id,to:Cr.pts[n/2].id},span(Bd,[0,0],[R1(C/2),0])),S2({p:Cr.id,from:Cr.pts[n/2].id,to:Cr.pts[0].id},span(Bd,[R1(C/2),0],[R1(C),0])),
    S2({p:Br.id,from:Br.pts[0].id,to:Br.pts[(ni-1)/2].id},span(Bd,[0,bh],[R1(C/2),bh])),S2({p:Br.id,from:Br.pts[(ni-1)/2].id,to:Br.pts[ni-1].id},span(Bd,[R1(C/2),bh],[R1(C),bh]))];
  /* 3D では体の左横に平らに置く */for(const P of [Cr,Bd,Br]){P.shift=R1(P.ox-110);P.top=1.5}
  return{pieces:[Cr,Bd,Br],seams}}
PS.presets={
  block:{name:'原型（身頃・アバターの寸法から）',make:block},
  tshirt:{name:'Tシャツ（セットインスリーブ）',make:()=>top('tshirt')},
  dress:{name:'ワンピース',make:()=>top('dress')},
  skirt:{name:'ダーツ入りタイトスカート',make:skirt},
  pants:{name:'ストレートパンツ',make:pants},
  flare:{name:'フレアスカート（半円）',make:()=>flare(.5)},
  gather:{name:'ギャザースカート',make:gather},
  tank:{name:'タンクトップ',make:tank},
  hoodie:{name:'パーカー（フード付き）',make:hoodie},
  tote:{name:'トートバッグ',make:tote},
  bucket:{name:'バケットハット',make:bucket},
  empty:{name:'空のプロジェクト',make:()=>({pieces:[],seams:[]})}
};
/* 新しく作ったパーツはすぐ着せずに3Dで平面に置いておき、再生したときに着せる（マーベラスと同じ） */
PS.newPiece=(...a)=>{const P=piece(...a);const o=a[2]||{};if(P.kind!=='line'&&o.kind!=='line'&&!PS.noFresh3){P.flat3=true;P.fresh3=1}return P};
})();
