/* ひな形：パーツ（局所座標 cm, y下向き）＋縫製（点番号の範囲） */
(()=>{
const G=PS.G;
const TOP_FRONT=[[-26,66],[-25,22],[-21,18.5],[-19.5,12],[-19,4],[-8,0],[-6,5.5],[0,8.5],[6,5.5],[8,0],[19,4],[19.5,12],[21,18.5],[25,22],[26,66]];
const TOP_BACK =[[-26,66],[-25,22],[-21.5,17],[-20,11],[-19,4],[-8,0],[-5,2],[0,2.5],[5,2],[8,0],[19,4],[20,11],[21.5,17],[25,22],[26,66]];
const SLEEVE=[[-17,22],[-18,10],[-12,4],[-6,.8],[0,0],[6,.8],[12,4],[18,10],[17,22]];
const dressify=a=>[[-34,100],[-24.5,52],[-22,40],...a.slice(1,-1),[22,40],[24.5,52],[34,100]];
const SK=[[-19,0],[19,0],[23.5,14],[31,58],[-31,58],[-23.5,14]];
const COL={tshirt:'#2f4a7a',skirt:'#7a2f3c',dress:'#3f6b5a'};
function piece(name,coords,o){return Object.assign({id:G.uid('pc'),name,pts:coords.map(([x,y])=>G.P(x,y)),lines:[],ox:0,oy:0,slot:'front',top:1.6,shift:0,fabric:'cotton',color:'#2f4a7a',print:'plain',grain:0,sa:1},o)}
function seam(pa,a0,a1,pb,b0,b1){return{id:G.uid('s'),a:{p:pa.id,from:pa.pts[a0].id,to:pa.pts[a1].id},b:{p:pb.id,from:pb.pts[b0].id,to:pb.pts[b1].id},rev:null}}
function top(kind){
  const d=kind==='dress',f=d?dressify(TOP_FRONT):TOP_FRONT,b=d?dressify(TOP_BACK):TOP_BACK,o=d?2:0,c=COL[kind];
  const F=piece('前身頃',f,{ox:-42,oy:0,slot:'front',color:c}),B=piece('後ろ身頃',b,{ox:42,oy:0,slot:'back',color:c});
  const SL=piece('左袖',SLEEVE,{ox:-28,oy:d?112:80,slot:'armL',color:c}),SR=piece('右袖',SLEEVE,{ox:28,oy:d?112:80,slot:'armR',color:c});
  const n=f.length-1,iU=1+o,iSh=4+o,iN=5+o,iN2=9+o,iSh2=10+o,iU2=13+o;
  const s=[seam(F,0,iU,B,iU2,n),seam(F,iU2,n,B,0,iU),seam(F,iSh,iN,B,iN2,iSh2),seam(F,iN2,iSh2,B,iSh,iN),
    seam(SL,0,1,SL,7,8),seam(SR,0,1,SR,7,8),
    seam(F,iSh2,iU2,SL,4,7),seam(B,iU,iSh,SL,1,4),seam(F,iU,iSh,SR,4,7),seam(B,iSh2,iU2,SR,1,4)];
  return{pieces:[F,B,SL,SR],seams:s};
}
function skirt(){
  const c=COL.skirt,F=piece('前スカート',SK,{ox:-38,oy:0,slot:'front',top:1.045,color:c}),B=piece('後ろスカート',SK,{ox:38,oy:0,slot:'back',top:1.045,color:c});
  const seams=[seam(F,1,3,B,4,0),seam(F,4,0,B,1,3)];
  /* ウエストダーツ：前後に2本ずつ（ウエストの辺は 0→1） */
  for(const P of [F,B]){const depth=P===F?8:11;for(const xd of [9,-9]){const n=P.pts.length,e=P.pts.findIndex((p,i)=>{const q=P.pts[(i+1)%n];return p.y===0&&q.y===0&&p.x<xd&&q.x>xd});if(e<0)continue;const a=P.pts[e],b=P.pts[(e+1)%n];const d=G.dart(P,e,(xd-a.x)/(b.x-a.x),2,depth);if(d)seams.push(d)}}
  return{pieces:[F,B],seams};
}
/* 座標で点を探して縫製の範囲を作る（左右反転で点の並びが逆になっても向きを自動で合わせる） */
function at(P,x,y){return P.pts.find(p=>Math.abs(p.x-x)<.01&&Math.abs(p.y-y)<.01)}
function span(P,a,b){const n=P.pts.length,i=P.pts.indexOf(at(P,...a)),j=P.pts.indexOf(at(P,...b)),fw=(j-i+n)%n,bw=(i-j+n)%n;return fw<=bw?{p:P.id,from:P.pts[i].id,to:P.pts[j].id}:{p:P.id,from:P.pts[j].id,to:P.pts[i].id}}
function pants(){
  const c='#3b4250',FLc=[[0,0],[16.5,0],[23,18],[21.5,58],[20,96],[0,96],[-1,58],[-4.5,26],[-1.5,20.5],[0,14]],BRc=[[0,-2.5],[17.5,0],[25,19],[23,58],[22,96],[-2,96],[-3,58],[-9.5,28],[-3,22],[-.5,15]];
  const mir=a=>a.map(([x,y])=>[-x,y]).reverse();
  const o={top:1.045,ax:0,color:c,fabric:'denim'};
  const FL=piece('前パンツ（左）',FLc,{...o,ox:-26,slot:'front'}),FR=piece('前パンツ（右）',mir(FLc),{...o,ox:-58,slot:'front'});
  const BR=piece('後ろパンツ（右）',BRc,{...o,ox:58,slot:'back'}),BL=piece('後ろパンツ（左）',mir(BRc),{...o,ox:26,slot:'back'});
  const m=(x,y)=>[-x,y],S=(a,b)=>({id:G.uid('s'),a,b,rev:null});
  const seams=[
    S(span(FL,[16.5,0],[20,96]),span(BL,m(17.5,0),m(22,96))),   /* 脇（左） */
    S(span(FR,m(16.5,0),m(20,96)),span(BR,[17.5,0],[22,96])),   /* 脇（右） */
    S(span(FL,[0,96],[-4.5,26]),span(BL,m(-2,96),m(-9.5,28))),  /* 股下（左） */
    S(span(FR,m(0,96),m(-4.5,26)),span(BR,[-2,96],[-9.5,28])),  /* 股下（右） */
    S(span(FL,[-4.5,26],[0,0]),span(FR,m(-4.5,26),m(0,0))),       /* 前股上 */
    S(span(BL,m(-9.5,28),m(0,-2.5)),span(BR,[-9.5,28],[0,-2.5]))  /* 後ろ股上 */
  ];
  return{pieces:[FR,FL,BL,BR],seams};
}
/* 原型（身頃）：アバターの寸法から前後身頃の基本形を作る（ゆとり 8cm・袖なし） */
function block(){const bd=(window.__ps&&window.__ps.app&&window.__ps.app.body)||{},B=bd.B||bd.bust||84,W=bd.W||bd.waist||66,H=bd.height||160,SH=bd.shoulder||38;
  const r=v=>+v.toFixed(1),hb=(B+(bd.ease??8))/4,L=H*.25+5,ad=B/12+12,nw=B/24+4.5,sw=SH/2,hw=Math.max(hb-3,(W+6)/4);
  const half=(back)=>{const sd=(sw-nw)*Math.tan((back?18:22)*Math.PI/180),cw=B/8+(back?6.8:5.6),nd=back?2.5:nw+1,len=back?L-1.5:L;
    return[[-hw,len],[-hb,ad],[-(hb-1.2),ad-3.2],[-cw,ad*.58],[-sw,sd],[-nw,0],[-nw*(back?.55:.72),back?nd*.85:nd*.62],[0,nd]].map(([x,y])=>[r(x),r(y)])};
  const full=h=>[...h,...h.slice(0,-1).reverse().map(([x,y])=>[-x,y])];
  const c='#8a7f6a',F=piece('前身頃（原型）',full(half(false)),{ox:-30,slot:'front',color:c}),Bk=piece('後ろ身頃（原型）',full(half(true)),{ox:30,slot:'back',color:c});
  const s=[seam(F,0,1,Bk,13,14),seam(F,13,14,Bk,0,1),seam(F,4,5,Bk,9,10),seam(F,9,10,Bk,4,5)];return{pieces:[F,Bk],seams:s}}
PS.presets={
  block:{name:'原型（身頃・アバターの寸法から）',make:block},
  tshirt:{name:'Tシャツ（セットインスリーブ）',make:()=>top('tshirt')},
  dress:{name:'ワンピース',make:()=>top('dress')},
  skirt:{name:'ダーツ入りタイトスカート',make:skirt},
  pants:{name:'ストレートパンツ',make:pants},
  empty:{name:'空のプロジェクト',make:()=>({pieces:[],seams:[]})}
};
/* 新しく作ったパーツはすぐ着せずに3Dで平面に置いておき、再生したときに着せる（マーベラスと同じ） */
PS.newPiece=(...a)=>{const P=piece(...a);const o=a[2]||{};if(P.kind!=='line'&&o.kind!=='line'&&!PS.noFresh3){P.flat3=true;P.fresh3=1}return P};
})();
