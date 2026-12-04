/* 仕様書（テックパック）：工場にそのまま出せる形。型紙と3Dから画像・寸法指示図・寸法表（グレーディング・許容差）・資材・縫製仕様・ラベル位置を取り込み、
   表紙・承認欄・改訂履歴までA4横のシートにまとめる。PDF保存・印刷ができる */
(()=>{
const X=()=>window.__ps,A=()=>X().app,G=()=>PS.G,$=s=>document.querySelector(s);
const esc=t=>String(t??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const today=()=>{const d=new Date();return `${d.getFullYear()}/${String(d.getMonth()+1).padStart(2,'0')}/${String(d.getDate()).padStart(2,'0')}`};
const INFO={style:'',name:'',brand:'',season:'',category:'',gender:'',date:'',designer:'',patternMaker:'',factory:'',sizes:'',base:'',sample:'',fabric:'',status:'1st サンプル',rev:'1',delivery:'',qty:''};
const FIELDS=[['style','品番'],['name','品名'],['brand','ブランド'],['season','シーズン'],['category','アイテム'],['gender','対象'],['sizes','サイズ展開'],['base','基準サイズ'],['sample','サンプルサイズ'],['fabric','主な生地'],['designer','デザイナー'],['patternMaker','パタンナー'],['factory','工場'],['qty','予定数量'],['delivery','納期'],['status','段階'],['rev','版（Rev）'],['date','日付']];
const STAT=['1st サンプル','2nd サンプル','SMS（セールスサンプル）','PP（量産前サンプル）','量産','修正'];
/* 選択肢（入力欄をクリックすると候補が出る。自由に書いてもいい） */
const OPTS={season:['2026SS','2026AW','2027SS','2027AW','通年'],category:['Tシャツ','カットソー','シャツ','ブラウス','ワンピース','スカート','パンツ','ショートパンツ','ジャケット','コート','ベスト','ニット','パーカー'],gender:['メンズ','レディース','ユニセックス','キッズ'],
  sizes:['S・M・L','XS〜XL','F（フリー）','1・2・3','36・38・40','90〜150（キッズ）'],base:['S','M','L','F','2','38'],sample:['S','M','L','F','2','38'],fabric:['コットン ブロード','コットン 天竺','デニム 12oz','リネン','ウール ギャバジン','ポリエステル ツイル','レーヨン','ナイロン タフタ','ニット（ポンチ）'],
  status:null,rev:['1','2','3','4','5'],qty:['50','100','300','500','1000'],
  'pom.tol':['0.3','0.5','1.0','1.5','2.0'],'pom.how':['いちばん広い所を水平に測る','上端から下端まで垂直に測る','縫い線に沿って測る','脇下2.5cmの位置で水平に測る','肩先から袖口まで測る','ウエスト位置で一周測る','ヒップ（いちばん広い所）で一周測る','HPS（首の付け根）から裾まで測る'],
  'bom.item':['表地','裏地','別布','接着芯','ボタン','ファスナー','スナップ','ホック','ゴムテープ','綾テープ','縫い糸（本縫い）','縫い糸（ロック）','ネームラベル','サイズラベル','洗濯表示・品質表示','下げ札','OPP袋'],'bom.unit':['m／枚','cm／枚','個','本','枚','式'],
  'bom.comp':['綿100%','ポリエステル100%','綿60% ポリエステル40%','麻100%','ウール100%','レーヨン100%','ナイロン100%','綿95% ポリウレタン5%'],'bom.size':['巾110cm','巾140cm','巾150cm','11.5mm','15mm','20mm','#3','#5'],'bom.place':['全体','身頃','衿','カフス','前立て','ポケット','見返し','後ろ中心','左脇'],
  'sew.stitch':['301 本縫い','301 本縫い ＋ 504 ロック（割り）','504 3本ロック','514 4本ロック','516 5本ロック（安全縫い）','401 二重環縫い','401 二重環縫い（折り伏せ）','406 カバーステッチ','602 偏平縫い','607 フラットシーマ','301 本縫い（袋縫い）','301 本縫い（パイピング）','301 本縫い（端ミシン・押さえ）','304 ジグザグ'],
  'sew.spi':['10針／3cm','12針／3cm','13〜14針／3cm','15針／3cm','16針／3cm'],'sew.sa':['—','0.5','0.7','1.0','1.5','2.0','2.5','3.0','4.0'],'sew.thread':['#30','#50','#60','#80','#90'],
  'labels.item':['ネームラベル','サイズラベル','洗濯表示・品質表示','下げ札','ブランドタグ','原産国ラベル'],'labels.attach':['両端を本縫いで縫い付け','4辺を縫い付け','ネームと一緒に縫い込み','脇の縫い目に挟み込み','ループ（ピン）','接着（熱圧着）'],
  'labels.place':['後ろ中心（衿ぐり／ウエスト）から 下 1.5cm','ネームラベルの下 中央','左脇 縫い目（着た時の左）裾から 10cm','右脇 縫い目 裾から 10cm','洗濯表示ラベルに通す']};
const CARE='洗濯：手洗い 液温30℃まで（ネット使用）\n漂白：塩素系・酸素系漂白剤 使用不可\n乾燥：タンブル乾燥不可・陰干し（平干し）\nアイロン：底面温度150℃まで（当て布）\nクリーニング：ドライ（石油系）可・ウェット不可';
const PACK='1枚ずつ たたんで OPP袋（透明）に入れる。\nたたみ寸法：幅 25cm × 丈 32cm（前を上にして、袖・裾は後ろへ折り込む）\n下げ札は左脇ラベルに通す。カートン入数：○枚／箱、サイズ・色ごとに分ける。';
const blank=()=>({info:{...INFO,date:today()},flist:FIELDS.map(([k,label])=>({k,label})),colh:{},colx:{},xc:{},imgs:{},pom:[],bom:[],sew:[],labels:[],rev:[],care:CARE,pack:PACK,notes:'',appr:{}});
const spec=()=>{const st=A().st;if(!st.spec)st.spec=blank();const s=st.spec;s.info=Object.assign({...INFO,date:today()},s.info||{});s.imgs=s.imgs||{};s.appr=s.appr||{};
  for(const k of ['pom','bom','sew','labels','rev'])s[k]=s[k]||[];if(!s.flist)s.flist=FIELDS.map(([k,label])=>({k,label}));s.colh=s.colh||{};s.colx=s.colx||{};s.xc=s.xc||{};if(s.care==null)s.care=CARE;if(s.pack==null)s.pack=PACK;return s};
const commit=fn=>{A().apply(()=>{fn(spec());return true})};
const n1=v=>(Math.round(v*10)/10).toFixed(1);
const code=i=>i<26?String.fromCharCode(65+i):String.fromCharCode(65+Math.floor(i/26)-1)+String.fromCharCode(65+i%26);
const fabs=()=>A().st.pieces.filter(P=>!G().isLine(P)&&P.pts&&P.pts.length>2&&!P.hidden);

/* ---------- 型紙から取り込む ---------- */
function sizesOf(){const gr=A().st.grading;return gr&&gr.sizes&&gr.sizes.length?gr.sizes:[null]}
function baseIdx(){const gr=A().st.grading,sz=sizesOf();const i=gr&&gr.base?sz.indexOf(gr.base):-1;return i>=0?i:Math.floor((sz.length-1)/2)}
function autoPOM(){const st=A().st,sz=sizesOf(),rows=[];let k=0;
  for(const P of fabs()){const v=d=>sz.map(s=>{const Q=s?G().graded(P,s):P,b=G().bbox(G().flat(Q.pts));return n1(d==='w'?b.w:b.h)});
    rows.push({code:code(k++),name:`${P.name}　幅`,how:'いちばん広い所を水平に測る',tol:'0.5',v:v('w'),pc:P.id,dim:'w',auto:1});
    rows.push({code:code(k++),name:`${P.name}　丈`,how:'上端から下端まで垂直に測る',tol:'1.0',v:v('h'),pc:P.id,dim:'h',auto:1})}
  st.seams.forEach((m,j)=>{if(m.kind)return;const len=(x,s)=>{let t=0;for(const q of G().parts(x)){let P=st.pieces.find(p=>p.id===q.p);if(!P)continue;if(s)P=G().graded(P,s);const sp=G().sidePts(P,q);if(sp)t+=G().polyLen(sp)}return t};
    const nm=x=>[...new Set(G().parts(x).map(q=>(st.pieces.find(p=>p.id===q.p)||{}).name).filter(Boolean))].join('・');
    rows.push({code:code(k++),name:`縫い目${j+1}　${nm(m.a)} × ${nm(m.b)}`,how:'縫い線に沿って測る（A側）',tol:'0.3',v:sz.map(s=>n1(len(m.a,s))),auto:1})});
  return rows}
function autoBOM(){const st=A().st,C=PS.cloth,g=new Map();for(const P of fabs()){const F=C.FAB[P.fabric]||{},f=F.name||P.fabric||'生地',k=f+'|'+(P.color||'');
    if(!g.has(k))g.set(k,{f,color:P.color||'',area:0,parts:[]});const o=g.get(k);o.parts.push(P.name);o.area+=Math.abs(G().area(G().flat(P.pts)))*(P.sa>0?1.12:1)}
  const W=145;/* 有効巾 cm */let n=0;const rows=[...g.values()].map(o=>({place:o.parts.join('、'),item:n++?'別布':'表地',material:o.f,comp:'',supplier:'',art:'',color:o.color,size:'巾 150cm',qty:n1(o.area*1.18/W/100),unit:'m／枚',auto:1}));
  const fuse=st.pieces.filter(P=>P.fuse);if(fuse.length)rows.push({place:fuse.map(P=>P.name).join('、'),item:'接着芯',material:'不織布 接着芯',comp:'',supplier:'',art:'',color:'白／黒',size:'巾 100cm',qty:n1(fuse.reduce((t,P)=>t+Math.abs(G().area(G().flat(P.pts))),0)*1.2/95/100),unit:'m／枚',auto:1});
  let btn=0,hole=0;for(const P of st.pieces)for(const B of P.buttons||[])B.kind==='hole'?hole++:btn++;if(btn)rows.push({place:'前立て など',item:'ボタン',material:'',comp:'',supplier:'',art:'',color:'',size:'15mm',qty:String(btn+1),unit:'個（予備1）',auto:1});
  const zip=st.seams.filter(m=>m.kind==='zipper');if(zip.length)rows.push({place:'',item:'ファスナー',material:'コイル',comp:'',supplier:'',art:'',color:zip[0].zc||'',size:'',qty:String(zip.length),unit:'本',auto:1});
  rows.push({place:'全体',item:'縫い糸（本縫い）',material:'ポリエステル スパン #60',comp:'',supplier:'',art:'',color:'表地に合わせる',size:'',qty:'',unit:'',auto:1});
  rows.push({place:'全体',item:'縫い糸（ロック）',material:'ウーリー #90',comp:'',supplier:'',art:'',color:'表地に合わせる',size:'',qty:'',unit:'',auto:1});
  rows.push({place:'後ろ中心',item:'ネームラベル',material:'織りネーム',comp:'',supplier:'',art:'',color:'',size:'',qty:'1',unit:'枚',auto:1});
  rows.push({place:'左脇',item:'洗濯表示・品質表示',material:'プリントラベル',comp:'',supplier:'',art:'',color:'',size:'',qty:'1',unit:'枚',auto:1});
  rows.push({place:'',item:'下げ札・OPP袋',material:'',comp:'',supplier:'',art:'',color:'',size:'',qty:'1',unit:'式',auto:1});return rows}
/* ISO 4915 のステッチ番号で縫い方を書く（301 本縫い・504 3本ロック・514 4本ロック・401 二重環縫い・406 カバーステッチ・607 フラットシーマ） */
const ISO={plain:['301 本縫い ＋ 504 ロック（割り）','1.0'],felled:['401 二重環縫い（折り伏せ）','1.0'],french:['301 本縫い（袋縫い）','1.0'],overlock:['514 4本ロック（片倒し）','1.0'],bind:['301 本縫い（パイピング）','0.7'],flat:['607 フラットシーマ','0.6']};
function autoSEW(){const st=A().st,rows=[];let no=1;const sa=P=>P&&P.sa>0?n1(P.sa):'1.0';
  st.seams.forEach((m,k)=>{const ps=G().parts(m.a).concat(G().parts(m.b)).map(q=>st.pieces.find(p=>p.id===q.p)).filter(Boolean),nm=x=>[...new Set(G().parts(x).map(q=>(st.pieces.find(p=>p.id===q.p)||{}).name).filter(Boolean))].join('・');
    const I=ISO[m.stype||'plain']||ISO.plain,kind=m.kind==='dart'?['301 本縫い（ダーツ）','—']:m.kind==='tuck'?['301 本縫い（タック）','—']:m.kind==='pleat'?['301 本縫い（プリーツ押さえ）','—']:m.kind==='zipper'?['301 本縫い（ファスナー付け・片押さえ）','1.0']:I;
    rows.push({no:String(no++),part:`${nm(m.a)} × ${nm(m.b)}（縫い目${k+1}）`,stitch:kind[0],spi:'13〜14針／3cm',sa:kind[1]==='—'?'—':sa(ps[0]),thread:'#60',note:m.pucker?`いせ ${m.pucker}%`:'',auto:1})});
  for(const P of st.pieces)for(const S of P.stitches||[])rows.push({no:String(no++),part:P.name,stitch:'301 本縫い（端ミシン・押さえ）',spi:S.len?`${Math.round(3/S.len)}針／3cm`:'12針／3cm',sa:'—',thread:'#30',note:`端から ${S.off??''}cm`,auto:1});
  if(fabs().length)rows.push({no:String(no++),part:'裾・袖口',stitch:'406 カバーステッチ（三つ折り）',spi:'12針／3cm',sa:'2.5',thread:'#60',note:'',auto:1});
  return rows}
function autoLabels(){return [
  {item:'ネームラベル',place:'後ろ中心（衿ぐり／ウエスト）から 下 1.5cm',size:'5 × 2cm',attach:'両端を本縫いで縫い付け',note:'',auto:1},
  {item:'サイズラベル',place:'ネームラベルの下 中央',size:'1.5 × 1.5cm',attach:'ネームと一緒に縫い込み',note:'',auto:1},
  {item:'洗濯表示・品質表示',place:'左脇 縫い目（着た時の左）裾から 10cm',size:'3 × 8cm',attach:'脇の縫い目に挟み込み',note:'組成・原産国・洗濯記号',auto:1},
  {item:'下げ札',place:'洗濯表示ラベルに通す',size:'',attach:'ループ（ピン）',note:'品番・サイズ・価格',auto:1}]}
function patternURL(){const s=A().svgString&&A().svgString();if(!s)return null;return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s.replace(/<svg /,'<svg style="background:#fff" '))}

/* ---------- フラット図（ハンガーイラスト）：型紙を縫い合わせの通りにつなげて、前・後ろの平置きの線画を描く ---------- */
function viewOf(P){const n=P.name||'';if(/袖|カフ|sleeve/i.test(n)||P.slot==='armL'||P.slot==='armR')return 'FB';if(P.slot==='around'||/衿|襟|ベルト|帯/.test(n))return 'FB';if(/後|back/i.test(n))return 'B';if(/前|front/i.test(n))return 'F';return P.slot==='back'?'B':'F'}
function hangerSVG(view){const st=A().st,Gm=G(),L=fabs().filter(P=>viewOf(P).includes(view));if(!L.length)return null;
  const ends=x=>{const ps=Gm.parts(x);if(!ps.length||ps.some(q=>q.line||q.p!==ps[0].p))return null;const P=L.find(p=>p.id===ps[0].p);if(!P)return null;const f=Gm.sidePts(P,ps[0]),l=Gm.sidePts(P,ps[ps.length-1]);if(!f||!l)return null;return{P,a:f[0],b:l[l.length-1]}};
  const T=new Map();/* パーツ → 変換（mirror, 角度, 移動） */const ap=(t,p)=>{const x=t.m?-p.x:p.x,c=Math.cos(t.r),s2=Math.sin(t.r);return{x:x*c-p.y*s2+t.x,y:x*s2+p.y*c+t.y}};
  const cen=P=>{const b=Gm.bbox(Gm.flat(P.pts));return{x:b.cx,y:b.cy}};
  const big=L.slice().sort((a,b)=>{const A2=Gm.bbox(Gm.flat(a.pts)),B2=Gm.bbox(Gm.flat(b.pts));return B2.w*B2.h-A2.w*A2.h}).find(P=>viewOf(P)===view)||L[0];
  T.set(big.id,{m:false,r:0,x:0,y:0});let grow=true;
  while(grow){grow=false;for(const m of st.seams){if(m.kind)continue;const A0=ends(m.a),B0=ends(m.b);if(!A0||!B0||A0.P===B0.P)continue;let [S1,S2]=T.has(A0.P.id)&&!T.has(B0.P.id)?[A0,B0]:T.has(B0.P.id)&&!T.has(A0.P.id)?[B0,A0]:[null,null];if(!S1)continue;
      const t1=T.get(S1.P.id),A0w=ap(t1,S1.a),A1w=ap(t1,S1.b),isSl=P=>/袖|sleeve/i.test(P.name||'')||P.slot==='armL'||P.slot==='armR';let pick;
      if(isSl(S2.P)&&!isSl(S1.P)){/* 袖：肩先（縫い目の上の端）から、外側斜め下（縦から40°）へ下ろす */const sh=A0w.y<A1w.y?A0w:A1w,bc=Gm.bbox(L.filter(q=>!isSl(q)&&T.has(q.id)).flatMap(q=>Gm.fl(q).map(v=>ap(T.get(q.id),v)))),sg=Math.sign(sh.x-bc.cx)||1;
        const F=Gm.flat(S2.P.pts),bb2=Gm.bbox(F),top=F.reduce((m2,v)=>v.y<m2.y?v:m2,F[0]),hem={x:bb2.cx,y:bb2.y0+bb2.h},ang=40*Math.PI/180,r=Math.atan2(Math.cos(ang),sg*Math.sin(ang))-Math.atan2(hem.y-top.y,hem.x-top.x);
        pick={m:false,r,x:0,y:0};const tp=ap(pick,top);pick.x=sh.x-tp.x-sg*1.5;pick.y=sh.y-tp.y+1}
      else{/* 身頃どうし（中心の縫い目・ヨークなど）：型紙の向きのまま、縫い目の上（横向きの縫い目は左）の端どうしを合わせる */const vert=Math.abs(A1w.y-A0w.y)>=Math.abs(A1w.x-A0w.x),key=v=>vert?v.y:v.x;
        const aw=key(A0w)<=key(A1w)?A0w:A1w,bl=key(S2.a)<=key(S2.b)?S2.a:S2.b;pick={m:false,r:0,x:aw.x-bl.x,y:aw.y-bl.y};
        /* パンツの脚：中心の縫い目でつないだ縦長のパーツは、股から下が重ならないよう少し外へ開く（平置きの絵と同じ） */const b2=Gm.bbox(Gm.flat(S2.P.pts));if(vert&&b2.h>b2.w*2.2){const o1=Gm.bbox(Gm.fl(S1.P).map(v=>ap(t1,v))),out=Math.sign(((b2.x0+b2.cx)/2+pick.x)-o1.cx)||1,ext=Math.abs(S2.b.x-S2.a.x)+3,th=-out*Math.atan2(ext,b2.h)*.9;
          const c=Math.cos(th),s3=Math.sin(th),rot=v=>({x:aw.x+(v.x+pick.x-aw.x)*c-(v.y+pick.y-aw.y)*s3,y:aw.y+(v.x+pick.x-aw.x)*s3+(v.y+pick.y-aw.y)*c});const z=rot({x:0,y:0});pick={m:false,r:th,x:z.x,y:z.y};
          if(!t1.leg){const P1=S1.P,b1=Gm.bbox(Gm.flat(P1.pts));if(b1.h>b1.w*2.2){const th1=-th,c1=Math.cos(th1),s1=Math.sin(th1),r1=v=>({x:aw.x+(v.x-aw.x)*c1-(v.y-aw.y)*s1,y:aw.y+(v.x-aw.x)*s1+(v.y-aw.y)*c1});const q0=r1(ap(t1,{x:0,y:0}));T.set(P1.id,{m:t1.m,r:t1.r+th1,x:q0.x,y:q0.y,leg:1})}}pick.leg=1}}
      T.set(S2.P.id,pick);grow=true}}
  /* つながらなかったパーツは右に並べる */let all=[...T.keys()].map(id=>L.find(p=>p.id===id)).flatMap(P=>Gm.fl(P).map(q=>ap(T.get(P.id),q)));let bb=Gm.bbox(all),xr=bb.x0+bb.w+8;
  for(const P of L)if(!T.has(P.id)){const b=Gm.bbox(Gm.flat(P.pts));T.set(P.id,{m:false,r:0,x:xr-b.x0,y:bb.y0-b.y0});xr+=b.w+8}
  /* 前から見た向きにそろえる：一番大きいパーツの上下が逆なら全体を回す */
  const isS=P=>/袖|sleeve/i.test(P.name||'')||P.slot==='armL'||P.slot==='armR';const polys=L.slice().sort((a,b)=>(isS(b)?1:0)-(isS(a)?1:0)).map(P=>({P,pts:Gm.fl(P).map(q=>ap(T.get(P.id),q))}));const allP=polys.flatMap(o=>o.pts);bb=Gm.bbox(allP);const pad=6,sc=Math.min(560/(bb.w+pad*2),760/(bb.h+pad*2));
  const X2=p=>((p.x-bb.x0+pad)*sc).toFixed(1),Y2=p=>((p.y-bb.y0+pad)*sc).toFixed(1);let out='';
  for(const o of polys){const P=o.P,t=T.get(P.id);out+=`<path d="${o.pts.map((p,k)=>`${k?'L':'M'}${X2(p)} ${Y2(p)}`).join('')}${P.open?'':'Z'}" fill="#fff" stroke="#1a1a1a" stroke-width="1.6" stroke-linejoin="round"/>`;
    for(const L2 of P.lines||[]){const a=ap(t,L2.a),b=ap(t,L2.b);out+=`<line x1="${X2(a)}" y1="${Y2(a)}" x2="${X2(b)}" y2="${Y2(b)}" stroke="#1a1a1a" stroke-width=".9" stroke-dasharray="${L2.fold?'0':'3 2'}"/>`}
    if((P.sa||0)>0||true){/* 端ミシン風のステッチ（裾・袖口に1本） */}
    for(const B of P.buttons||[]){const c=ap(t,B);out+=`<circle cx="${X2(c)}" cy="${Y2(c)}" r="${Math.max(2.5,(B.d||1.5)*sc/2)}" fill="#fff" stroke="#1a1a1a" stroke-width="1"/>`}}
  const w=Math.round((bb.w+pad*2)*sc),h=Math.round((bb.h+pad*2)*sc);
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" style="background:#fff">${out}</svg>`)}

/* ---------- 寸法指示図：パーツごとに幅・丈の矢印とコード（寸法表のコードと同じ） ---------- */
function flatSVG(){const s=spec(),L=fabs();if(!L.length)return '<p class="spmut">型紙がまだありません</p>';
  const lab=(P,d)=>{const r=s.pom.find(x=>x.pc===P.id&&x.dim===d);return r?r.code:''};
  const items=L.map(P=>{const F=G().flat(P.pts),b=G().bbox(F);return{P,F,b}}),gap=14,W=1000,H=520;
  /* 行に並べる（縮尺はすべて同じ） */const tw=items.reduce((t,o)=>t+o.b.w+gap,0),mh=Math.max(...items.map(o=>o.b.h));let rows=1,sc=0;
  for(let r=1;r<=4;r++){const per=Math.ceil(items.length/r),rw=Math.max(...Array.from({length:r},(_,k)=>items.slice(k*per,(k+1)*per).reduce((t,o)=>t+o.b.w+gap*1.6,0))),k2=Math.min((W-40)/rw,(H-30*r)/(mh*r+gap*r));if(k2>sc){sc=k2;rows=r}}
  const per=Math.ceil(items.length/rows);let out='',y=14;const ar=`<marker id="spa" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#c0392b"/></marker>`;
  for(let r=0;r<rows;r++){const row=items.slice(r*per,(r+1)*per);let x=20;const rh=Math.max(...row.map(o=>o.b.h))*sc;
    for(const o of row){const {P,F,b}=o,tx=v=>x+(v-b.x0)*sc,ty=v=>y+(v-b.y0)*sc,d=F.map((p,k)=>`${k?'L':'M'}${tx(p.x).toFixed(1)} ${ty(p.y).toFixed(1)}`).join('')+'Z';
      const bx0=tx(b.x0),bx1=tx(b.x0+b.w),by0=ty(b.y0),by1=ty(b.y0+b.h),cx=(bx0+bx1)/2,cy=(by0+by1)/2,wl=lab(P,'w'),hl=lab(P,'h');
      out+=`<path d="${d}" fill="#f4f4f4" stroke="#222" stroke-width="1.2"/>`;
      for(const L2 of P.lines||[])out+=`<line x1="${tx(L2.a.x)}" y1="${ty(L2.a.y)}" x2="${tx(L2.b.x)}" y2="${ty(L2.b.y)}" stroke="#555" stroke-dasharray="4 3"/>`;
      if(P.grain!=null||true){const g=(P.grain||0)*Math.PI/180,l=Math.min(b.h,b.w*2)*sc*.28;out+=`<line x1="${cx-Math.sin(g)*l}" y1="${cy-Math.cos(g)*l}" x2="${cx+Math.sin(g)*l}" y2="${cy+Math.cos(g)*l}" stroke="#888" marker-start="url(#spa)" marker-end="url(#spa)" opacity=".5"/>`}
      const wy=by1+12;out+=`<line x1="${bx0}" y1="${wy}" x2="${bx1}" y2="${wy}" stroke="#c0392b" stroke-width="1.1" marker-start="url(#spa)" marker-end="url(#spa)"/><line x1="${bx0}" y1="${by1+3}" x2="${bx0}" y2="${wy+4}" stroke="#c0392b" stroke-width=".6"/><line x1="${bx1}" y1="${by1+3}" x2="${bx1}" y2="${wy+4}" stroke="#c0392b" stroke-width=".6"/>`;
      if(wl)out+=`<circle cx="${cx}" cy="${wy}" r="8" fill="#fff" stroke="#c0392b"/><text x="${cx}" y="${wy+3.5}" class="spc">${esc(wl)}</text>`;
      const hx=bx1+12;out+=`<line x1="${hx}" y1="${by0}" x2="${hx}" y2="${by1}" stroke="#c0392b" stroke-width="1.1" marker-start="url(#spa)" marker-end="url(#spa)"/><line x1="${bx1+3}" y1="${by0}" x2="${hx+4}" y2="${by0}" stroke="#c0392b" stroke-width=".6"/><line x1="${bx1+3}" y1="${by1}" x2="${hx+4}" y2="${by1}" stroke="#c0392b" stroke-width=".6"/>`;
      if(hl)out+=`<circle cx="${hx}" cy="${cy}" r="8" fill="#fff" stroke="#c0392b"/><text x="${hx}" y="${cy+3.5}" class="spc">${esc(hl)}</text>`;
      out+=`<text x="${cx}" y="${cy-6}" class="spn">${esc(P.name)}</text><text x="${cx}" y="${cy+8}" class="spn2">${P.mirror?'左右 2枚':'1枚'}${P.fabric?' ・ '+esc((PS.cloth.FAB[P.fabric]||{}).name||''):''}</text>`;
      x+=b.w*sc+gap*1.6*sc+26}
    y+=rh+40}
  return `<svg class="spflat" viewBox="0 0 ${W} ${Math.max(y,200)}" xmlns="http://www.w3.org/2000/svg"><defs>${ar}</defs>${out}</svg>`}

/* ---------- 画面 ---------- */
const img=(k,label,big)=>{const u=spec().imgs[k];return `<figure class="spimg${big?' big':''}" data-img="${k}">${u?`<img src="${u}" alt="${esc(label)}">`:`<div class="spph">${esc(label)}<small>上の「取り込む」か、ここに画像をドロップ</small></div>`}<figcaption>${esc(label)}${u?`<button class="spx" data-rm="${k}" title="外す">×</button>`:''}</figcaption></figure>`};
const optsOf=k=>k==='status'?STAT:OPTS[k];
const fld=f=>{const s=spec(),v=s.info[f.k]??'',o=optsOf(f.k);return `<div class="spk"><input class="splab" data-flab="${f.k}" value="${esc(f.label)}" title="項目名（書き換えられます）"><button class="spx" data-fdel="${f.k}" title="この項目を消す">×</button></div><div class="spv"><input data-info="${f.k}" value="${esc(v)}"${o?` list="spdl-${f.k}"`:''} placeholder="${o?'選ぶか書く':''}"></div>`};
function dls(){let h='';for(const [k,o] of Object.entries({...OPTS,status:STAT}))if(o)h+=`<datalist id="spdl-${k.replace('.','-')}">${o.map(v=>`<option value="${esc(v)}">`).join('')}</datalist>`;return h}
function tbl(key,cols0,rows,o={}){const s=spec(),H=s.colh[key]||{},X=s.colx[key]||{};let cols=cols0.filter((c,i)=>i===0||!X[c[0]]).map(c=>[c[0],H[c[0]]??c[1],c[2],c[3]]);const xc=(s.xc[key]||[]).map(c=>[c.k,H[c.k]??c.label,null,'']);
  const gi=cols.findIndex(c=>c[0]==='_grade');if(gi>=0)cols.splice(gi,0,...xc);else cols=cols.concat(xc);
  return `<table class="sptb" data-tb="${key}"><thead><tr>${cols.map((c,i)=>`<th${c[2]?` style="width:${c[2]}"`:''}${c[3]?' class="'+c[3]+'"':''}>${/^v\d+$/.test(c[0])||c[0]==='_grade'?esc(c[1]):`<input class="spth" data-colh="${key}:${c[0]}" value="${esc(c[1])}" title="列の名前（書き換えられます）">${i?`<button class="spx spxh" data-coldel="${key}:${c[0]}" title="この列を消す">×</button>`:''}`}</th>`).join('')}<th class="spop"><button class="spx spcadd" data-coladd="${key}" title="列を足す">＋</button></th></tr></thead><tbody>${rows.map((r,i)=>`<tr>${cols.map(([k,,,cl])=>{if(k==='_grade'){const v=(r.v||[]).map(parseFloat);const d=v.length>1&&v.every(isFinite)?v.slice(1).map((x,j)=>x-v[j]):[];const avg=d.length?d.reduce((a,b)=>a+b,0)/d.length:null;return `<td class="spg">${avg==null?'':(avg>=0?'+':'')+n1(avg)}</td>`}
      const v=/^v\d+$/.test(k)&&Array.isArray(r.v)?r.v[+k.slice(1)]:r[k];const dl=OPTS[key+'.'+k]?` list="spdl-${key}-${k}"`:'';return `<td${cl?' class="'+cl+'"':''}><input data-r="${i}" data-c="${k}" value="${esc(v)}"${dl}></td>`}).join('')}<td class="spop"><button class="spx" data-del="${key}:${i}" title="行を削除">×</button></td></tr>`).join('')}</tbody></table><button class="btn spadd" data-add="${key}">＋ 行を追加</button>`}
const area=(k,cls)=>`<textarea class="spnote ${cls||''}" data-txt="${k}">${esc(spec()[k])}</textarea>`;
const PAGES=['表紙・デザイン','寸法指示図','寸法表・グレーディング','資材（BOM）','縫製仕様','ラベル・付属位置','洗濯表示・たたみ・改訂履歴','型紙（サイズ展開）','マーキング（用尺）'];
/* 型紙のサイズ展開：パーツごとに全サイズの外形を重ねて描く（基準サイズは太線） */
const SZC=['#2f6fd6','#1b9e77','#d95f02','#7570b3','#e7298a','#66a61e','#a6761d','#e6ab02'];
function sizePatSVG(){const g=G(),st=A().st,sz=sizesOf(),bi=baseIdx(),ps=(st.pieces||[]).filter(P=>!P.hidden);if(!ps.length)return'<p class="spmut">パーツがありません</p>';
  const cells=ps.map(P=>{const outs=sz.map((z,i)=>({i,z,pts:g.flat((z?g.graded(P,z):P).pts)}));let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const o of outs)for(const p of o.pts){x0=Math.min(x0,p.x);y0=Math.min(y0,p.y);x1=Math.max(x1,p.x);y1=Math.max(y1,p.y)}return{P,outs,x0,y0,w:x1-x0,h:y1-y0}});
  const cols=Math.min(4,cells.length),cw=Math.max(...cells.map(c=>c.w))+8,ch=Math.max(...cells.map(c=>c.h))+12,rows=Math.ceil(cells.length/cols);
  let o=`<svg viewBox="0 0 ${cols*cw} ${rows*ch}" style="width:100%;max-height:118mm" xmlns="http://www.w3.org/2000/svg">`;
  cells.forEach((c,k)=>{const ox=(k%cols)*cw+4-c.x0+(cw-8-c.w)/2,oy=Math.floor(k/cols)*ch+8-c.y0;
    for(const q of c.outs)o+=`<polygon points="${q.pts.map(p=>`${(p.x+ox).toFixed(2)},${(p.y+oy).toFixed(2)}`).join(' ')}" fill="${q.i===bi?'rgba(47,111,214,.06)':'none'}" stroke="${sz.length>1?SZC[q.i%SZC.length]:'#222'}" stroke-width="${q.i===bi?.45:.22}"/>`;
    o+=`<text x="${(k%cols)*cw+cw/2}" y="${Math.floor(k/cols)*ch+5}" font-size="3" text-anchor="middle" fill="#222">${esc(c.P.name)}（${c.w.toFixed(1)}×${c.h.toFixed(1)}cm）</text>`});
  o+='</svg>';const leg=sz.length>1?`<div class="spleg">${sz.map((z,i)=>`<span><i style="background:${SZC[i%SZC.length]}"></i>${esc(z)}${i===bi?'（基準）':''}</span>`).join('')}</div>`:'<p class="spmut">グレーディングを設定すると、全サイズの外形を重ねて表示します。</p>';return leg+o}
function markPage(){const W=+(A().opt.fabW||145),R=PS.pro&&PS.pro.marker?PS.pro.marker(W):null;if(!R||!R.length)return'<p class="spmut">パーツがありません</p>';
  return `<p class="spmut">有効布幅 ${W}cm で自動配置した目安のマーキングです（縫い代込み・1枚ずつ）。布幅は 用尺（マーカー）画面で変えられます。</p><div class="spmk">${R.map(m=>m.err?`<p class="spmut">${esc(m.fab)}：${esc(m.err)}</p>`:`<div><h4>${esc(m.name)}：用尺 ${(m.len/100).toFixed(2)} m（効率 ${Math.round(m.eff*100)}%）</h4>${PS.pro.markerSVG(m)}</div>`).join('')}</div>`}
function draw(){const el=$('#spec');if(!el||!A()||!A().st)return;const s=spec(),I=s.info,sz=sizesOf(),bi=baseIdx(),N=PAGES.length;
  const head=(n)=>`<header class="sphd"><div class="spbr">${esc(I.brand||'BRAND')}<small>${esc(I.season||'シーズン')}</small></div>
      <div class="spttl"><b>${n+1}. ${esc(PAGES[n])}</b><small>TECH PACK ／ 仕様書</small></div>
      <table class="sphdt"><tr><th>品番</th><td>${esc(I.style||'—')}</td><th>品名</th><td>${esc(I.name||'—')}</td></tr><tr><th>段階</th><td>${esc(I.status)}</td><th>版</th><td>Rev.${esc(I.rev||'1')}　${esc(I.date)}</td></tr></table></header>`;
  const foot=n=>`<footer class="spft"><span>社外秘 ・ 無断転載禁止</span><span>寸法の単位：cm</span><span>${n+1} / ${N}</span></footer>`;
  const page=(n,body)=>`<section class="sppage">${head(n)}<div class="spbody">${body}</div>${foot(n)}</section>`;
  const cws=(A().st.colorways||[]);
  const p1=`<div class="spcov"><div class="spinfo">${s.flist.map(fld).join('')}<button class="btn spadd spfadd" data-fadd="1">＋ 項目を追加</button></div>
      <div class="spimgs">${img('flatF','前（フラット図）')}${img('flatB','後ろ（フラット図）')}${img('sketch','デザイン画・参考')}</div></div>
    <div class="spcw"><b>カラー</b>${cws.length?cws.map(c=>`<span>${[...new Set(Object.values(c.map).map(v=>v.color))].slice(0,4).map(col=>`<i style="background:${col}"></i>`).join('')}${esc(c.name)}</span>`).join(''):`<span>${[...new Set(fabs().map(P=>P.color))].slice(0,6).map(col=>`<i style="background:${col}"></i>`).join('')}現在の色</span>`}</div>
    <table class="spappr"><tr>${['デザイナー','パタンナー','生産管理','工場','品質（QC）'].map(k=>`<td><div class="spak">${k}</div><input data-appr="${k}" value="${esc(s.appr[k]||'')}" placeholder="署名・日付"></td>`).join('')}</tr></table>`;
  const p2=`<div class="spflatw">${flatSVG()}</div><p class="spmut">赤い矢印の記号（A・B…）は「寸法表」の記号と同じです。灰色の両矢印は地の目。点線は内部線（ダーツ・ポケット位置など）。</p>`;
  const p3=`${tbl('pom',[['code','記号','46px','spcd'],['name','測る所','22%'],['how','測り方','20%'],['tol','許容差 ±','58px'],...sz.map((z,i)=>['v'+i,z||'寸法',null,i===bi&&sz.length>1?'spbase':'']),['_grade','ピッチ','52px']],s.pom)}<p class="spmut">${sz.length>1?`色の付いた列が基準サイズ（${esc(sz[bi])}）。ピッチはサイズ間の平均の差です。`:'グレーディングを設定すると、サイズごとの列が自動で出ます。'}</p>`;
  const p4=tbl('bom',[['place','使う所','16%'],['item','資材','11%'],['material','品名・素材','15%'],['comp','組成','9%'],['supplier','仕入れ先','10%'],['art','品番','8%'],['color','色','9%'],['size','巾・サイズ','8%'],['qty','用尺・数量','7%'],['unit','単位','7%']],s.bom)+'<p class="spmut">生地の用尺は有効巾 145cm・ロス 18% で計算した目安です。マーキング後に確定してください。</p>';
  const p5=tbl('sew',[['no','No.','38px'],['part','縫う所','26%'],['stitch','ステッチ（ISO 4915）','24%'],['spi','針目','11%'],['sa','縫い代','58px'],['thread','糸','50px'],['note','注意点','']],s.sew)+`<h4>全体の注意点</h4>${area('notes','sm')}`;
  const p6=`<div class="sp2"><div>${tbl('labels',[['item','ラベル・付属','18%'],['place','付ける位置','34%'],['size','大きさ','12%'],['attach','付け方','20%'],['note','メモ','']],s.labels)}</div>${img('label','ラベル・付属の位置（画像）',1)}</div>`;
  const p7=`<div class="sp3"><div><h4>洗濯表示・取り扱い</h4>${area('care')}<h4>たたみ方・包装</h4>${area('pack')}</div><div><h4>改訂履歴</h4>${tbl('rev',[['r','版','46px'],['date','日付','90px'],['what','変更内容',''],['by','担当','70px']],s.rev)}${img('pattern','型紙（全パーツ）',1)}</div></div>`;
  const p8=sizePatSVG(),p9=markPage();
  el.innerHTML=`<div class="spbar"><b>仕様書（テックパック）</b><span class="spsp"></span>
    <button class="btn" data-act="pat">型紙から全部取り込む</button>
    <label class="btn" style="cursor:pointer">デザイン画を追加<input type="file" accept="image/*" data-file="sketch" hidden></label>
    <button class="btn" data-act="print">印刷</button><button class="btn primary" data-act="pdf">PDFで保存</button></div>
  <div class="sppages">${[p1,p2,p3,p4,p5,p6,p7,p8,p9].map((b,i)=>page(i,b)).join('')}</div>${dls()}`}

/* 3Dの画像のまわりの白い余白を切り落として、服を大きく見せる */
function trim(url){return new Promise(res=>{const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d');g.drawImage(im,0,0);const d=g.getImageData(0,0,c.width,c.height).data;let x0=c.width,y0=c.height,x1=0,y1=0;
  for(let y=0;y<c.height;y+=2)for(let x=0;x<c.width;x+=2){const i=(y*c.width+x)*4;if(d[i]<240||d[i+1]<240||d[i+2]<240){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}}
  if(x1<=x0||y1<=y0)return res(url);const m=Math.round(Math.max(x1-x0,y1-y0)*.04);x0=Math.max(0,x0-m);y0=Math.max(0,y0-m);x1=Math.min(c.width,x1+m);y1=Math.min(c.height,y1+m);const o=document.createElement('canvas');o.width=x1-x0;o.height=y1-y0;const og=o.getContext('2d');og.fillStyle='#fff';og.fillRect(0,0,o.width,o.height);og.drawImage(c,-x0,-y0);res(o.toDataURL('image/jpeg',.9))};im.onerror=()=>res(url);im.src=url})}
async function capture(){const app=A();if(!app.shot3D){X().toast('3Dが準備できていません');return}const u={};for(const k of ['front','back','side'])u[k]=await trim(app.shot3D(k));commit(s=>Object.assign(s.imgs,u));draw();X().toast('3Dの正面・背面・横を取り込みました')}
function fromPattern(){const u=patternURL();const keep=(arr,auto)=>[...auto,...arr.filter(r=>!r.auto)];
  const fF=hangerSVG('F'),fB=hangerSVG('B');commit(s=>{if(u)s.imgs.pattern=u;if(fF)s.imgs.flatF=fF;if(fB)s.imgs.flatB=fB;s.pom=keep(s.pom,autoPOM());s.bom=keep(s.bom,autoBOM());s.sew=keep(s.sew,autoSEW());if(!s.labels.some(r=>!r.auto))s.labels=autoLabels();
    if(!s.rev.length)s.rev.push({r:s.info.rev||'1',date:today(),what:'初版',by:s.info.designer||''});
    const gr=A().st.grading;if(gr&&gr.sizes&&!s.info.sizes){s.info.sizes=gr.sizes.join('・');s.info.base=gr.base||''}if(!s.info.fabric){const f=s.bom.find(r=>r.item==='表地');if(f)s.info.fabric=f.material}});
  draw();X().toast('型紙からフラット図（前・後ろ）・寸法指示図・寸法表・資材・縫製・ラベルを取り込みました（自分で書いた行はそのまま）')}
function readImg(file,k){if(!file||!/^image\//.test(file.type))return;const fr=new FileReader();fr.onload=()=>{const im=new Image();im.onload=()=>{const c=document.createElement('canvas'),sc=Math.min(1,1600/Math.max(im.width,im.height));c.width=im.width*sc;c.height=im.height*sc;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);const u=c.toDataURL('image/jpeg',.88);commit(s=>{s.imgs[k]=u});draw()};im.src=fr.result};fr.readAsDataURL(file)}
/* PDF：入力欄を文字に置き換えた、きれいなページだけのHTMLを作る */
function cleanHTML(){const src=$('#spec .sppages');if(!src)return '';const c=src.cloneNode(true);
  c.querySelectorAll('.spadd,.spx,.spop,.spph small').forEach(e=>e.remove());
  c.querySelectorAll('input,select,textarea').forEach(e=>{const o=src.querySelector(`[data-info="${e.dataset.info}"]`);const v=e.tagName==='SELECT'?(e.querySelector('option[selected]')||e.options[0]||{}).textContent||'':e.tagName==='TEXTAREA'?e.textContent:e.getAttribute('value')||'';const s=document.createElement(e.tagName==='TEXTAREA'?'div':'span');s.className=e.tagName==='TEXTAREA'?'sptxt':'spval';s.textContent=v;e.replaceWith(s)});
  return c.outerHTML}
async function savePDF(){draw();const body=cleanHTML(),css=CSS+'.sppages{padding:0!important;gap:0!important;display:block!important}.sppage{box-shadow:none!important;margin:0!important;page-break-after:always}.spval,.sptxt{display:block;white-space:pre-wrap}';
  if(window.desktop&&window.desktop.exportPDF){try{const r=await window.desktop.exportPDF(`<svg width="29.7cm" height="21cm" style="display:none"></svg><style>${css}body{margin:0}</style>${body}`);if(r){X().toast('PDFを保存しました：'+r);return}return}catch(e){}}
  document.body.classList.add('printSpec');setTimeout(()=>{window.print();setTimeout(()=>document.body.classList.remove('printSpec'),400)},50)}

function bind(){const el=$('#spec');if(!el||el.__b)return;el.__b=1;
  el.addEventListener('click',e=>{const t=e.target,a=t.closest('[data-act]');if(a){const k=a.dataset.act;if(k==='cap3d')capture();if(k==='pat')fromPattern();if(k==='pdf')savePDF();if(k==='print'){document.body.classList.add('printSpec');setTimeout(()=>{window.print();setTimeout(()=>document.body.classList.remove('printSpec'),400)},50)}return}
    const ad=t.closest('[data-add]');if(ad){const k=ad.dataset.add,sz=sizesOf();commit(s=>{s[k].push(k==='pom'?{code:code(s.pom.length),name:'',how:'',tol:'0.5',v:sz.map(()=>'')}:k==='rev'?{r:String((+s.info.rev||1)+(s.rev.length?1:0)),date:today(),what:'',by:''}:{no:String(s[k].length+1)})});draw();return}
    const fa=t.closest('[data-fadd]');if(fa){commit(s=>{s.flist.push({k:'f'+Date.now().toString(36),label:'新しい項目'})});draw();return}
    const fd=t.closest('[data-fdel]');if(fd){const k=fd.dataset.fdel;commit(s=>{s.flist=s.flist.filter(f=>f.k!==k)});draw();return}
    const ca=t.closest('[data-coladd]');if(ca){const k=ca.dataset.coladd;commit(s=>{(s.xc[k]=s.xc[k]||[]).push({k:'x'+Date.now().toString(36),label:'新しい列'})});draw();return}
    const cd=t.closest('[data-coldel]');if(cd){const [tb,k]=cd.dataset.coldel.split(':');commit(s=>{if((s.xc[tb]||[]).some(c=>c.k===k))s.xc[tb]=s.xc[tb].filter(c=>c.k!==k);else (s.colx[tb]=s.colx[tb]||{})[k]=1});draw();X().toast('列を消しました。⌘Zで戻せます');return}
    const dl=t.closest('[data-del]');if(dl){const [k,i]=dl.dataset.del.split(':');commit(s=>{s[k].splice(+i,1)});draw();return}
    const rm=t.closest('[data-rm]');if(rm){commit(s=>{delete s.imgs[rm.dataset.rm]});draw();return}});
  el.addEventListener('change',e=>{const t=e.target;if(t.dataset.file){readImg(t.files[0],t.dataset.file);return}
    if(t.dataset.info){const k=t.dataset.info,v=t.value;commit(s=>{s.info[k]=v});draw();return}
    if(t.dataset.flab){const k=t.dataset.flab,v=t.value;commit(s=>{const f=s.flist.find(f=>f.k===k);if(f)f.label=v});return}
    if(t.dataset.colh){const [tb,k]=t.dataset.colh.split(':'),v=t.value;commit(s=>{(s.colh[tb]=s.colh[tb]||{})[k]=v});return}
    if(t.dataset.appr){const k=t.dataset.appr,v=t.value;commit(s=>{s.appr[k]=v});return}
    if(t.dataset.txt){const k=t.dataset.txt,v=t.value;commit(s=>{s[k]=v});return}
    if(t.dataset.r!=null){const tb=t.closest('[data-tb]').dataset.tb,i=+t.dataset.r,c=t.dataset.c,v=t.value;commit(s=>{const r=s[tb][i];if(!r)return;delete r.auto;if(/^v\d+$/.test(c)){r.v=r.v||[];r.v[+c.slice(1)]=v}else r[c]=v});if(tb==='pom')draw()}});
  el.addEventListener('dragover',e=>{if(e.target.closest('[data-img]'))e.preventDefault()});
  el.addEventListener('drop',e=>{const f=e.target.closest('[data-img]');if(!f)return;e.preventDefault();readImg(e.dataTransfer.files[0],f.dataset.img)})}

const CSS2='.spleg{display:flex;gap:12px;flex-wrap:wrap;font-size:11px;margin:0 0 4px}.spleg i{display:inline-block;width:14px;height:3px;margin-right:4px;vertical-align:middle}.spmk{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px}.spmk svg{max-height:110mm!important}';
const CSS=CSS2+`.sppage{width:1123px;height:794px;box-sizing:border-box;background:#fff;color:#1a1a1a;padding:22px 28px 16px;box-shadow:0 4px 18px rgba(0,0,0,.45);font:11px/1.4 -apple-system,"Hiragino Sans","Noto Sans JP",sans-serif;display:flex;flex-direction:column;overflow:hidden}
.sphd{display:grid;grid-template-columns:200px 1fr 400px;align-items:stretch;border:1.5px solid #1a1a1a;margin-bottom:10px}
.spbr{font-size:17px;font-weight:800;letter-spacing:.06em;padding:6px 10px;border-right:1.5px solid #1a1a1a;display:flex;flex-direction:column;justify-content:center}.spbr small{font-size:10px;font-weight:500;color:#666;letter-spacing:0}
.spttl{display:flex;flex-direction:column;justify-content:center;align-items:center;font-size:15px}.spttl small{font-size:9px;color:#888;letter-spacing:.12em}
.sphdt{border-collapse:collapse;border-left:1.5px solid #1a1a1a;font-size:10px;height:100%}.sphdt th{background:#1a1a1a;color:#fff;font-weight:600;padding:3px 6px;width:44px;text-align:left}.sphdt td{padding:3px 6px;border-bottom:1px solid #ddd;min-width:110px}
.spbody{flex:1;min-height:0;display:flex;flex-direction:column}
.spft{display:flex;justify-content:space-between;border-top:1px solid #1a1a1a;padding-top:4px;margin-top:6px;font-size:9px;color:#666}
.spcov{display:grid;grid-template-columns:330px 1fr;gap:12px;flex:1;min-height:0}
.spinfo{display:grid;grid-template-columns:120px 1fr;border:1px solid #1a1a1a;align-content:start}.spk{background:#efefef;padding:0 2px 0 0;border-bottom:1px solid #ccc;font-size:10px;color:#333;display:flex;align-items:center}.splab{flex:1;min-width:0;border:0;background:transparent;font:inherit;color:#333;padding:3px 6px}.splab:focus{background:#fff;outline:1px solid #999}.spk .spx{font-size:11px;opacity:0;padding:0 3px}.spk:hover .spx{opacity:1}.spfadd{grid-column:1/-1;margin:4px}
.sptb th .spth{width:calc(100% - 14px);border:0;background:transparent;color:#fff;font:inherit;font-weight:600;padding:0}.sptb th .spth:focus{outline:1px solid #888}.spxh{color:#aaa!important;font-size:11px!important;padding:0 2px;opacity:0}.sptb th:hover .spxh{opacity:1}.spcadd{color:#666!important;font-size:13px!important}.spv{border-bottom:1px solid #ccc;border-left:1px solid #ccc}
.spv input,.spv select{width:100%;box-sizing:border-box;border:0;padding:3px 6px;font:inherit;background:transparent;color:#111}.spv .spval{padding:3px 6px;min-height:14px}
.spimgs{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;min-height:0}
.spimg{margin:0;border:1px solid #bbb;display:flex;flex-direction:column;min-height:0;overflow:hidden}.spimg img{width:100%;flex:1;min-height:0;object-fit:contain;background:#fff}.spimg.big{min-height:280px}
.spimg figcaption{font-size:10px;padding:3px 6px;border-top:1px solid #ddd;color:#333;display:flex;justify-content:space-between;background:#fafafa}
.spph{flex:1;display:flex;flex-direction:column;gap:4px;align-items:center;justify-content:center;text-align:center;color:#999;background:#f5f5f5;font-size:12px}.spph small{font-size:10px}
.spcw{display:flex;gap:14px;align-items:center;margin:8px 0;font-size:11px}.spcw span{display:flex;gap:3px;align-items:center}.spcw i{width:14px;height:14px;border:1px solid #999;display:inline-block}
.spappr{width:100%;border-collapse:collapse}.spappr td{border:1px solid #1a1a1a;padding:0;width:20%;vertical-align:top;height:46px}.spak{background:#1a1a1a;color:#fff;font-size:10px;padding:2px 6px}.spappr input{border:0;width:100%;box-sizing:border-box;padding:6px;font:inherit;background:transparent}
.spflatw{flex:1;min-height:0;border:1px solid #ccc;display:flex;align-items:center;justify-content:center;padding:6px}.spflat{width:100%;height:100%}.spc{font:700 10px sans-serif;fill:#c0392b;text-anchor:middle}.spn{font:600 10px sans-serif;fill:#222;text-anchor:middle}.spn2{font:9px sans-serif;fill:#777;text-anchor:middle}
.spmut{font-size:10px;color:#777;margin:4px 0}
.sppage h4{margin:6px 0 4px;font-size:12px;border-left:3px solid #1a1a1a;padding-left:6px}
.sptb{width:100%;border-collapse:collapse;margin-bottom:4px;table-layout:fixed}.sptb th{background:#1a1a1a;color:#fff;font-weight:600;font-size:10px;padding:4px 5px;text-align:left;border:1px solid #1a1a1a}.sptb td{border:1px solid #ccc;padding:0;font-size:10.5px}
.sptb input{width:100%;box-sizing:border-box;border:1px solid transparent;padding:3px 5px;font:inherit;color:#111;background:transparent}.sptb input:hover,.sptb input:focus{border-color:#999}.sptb .spval{display:block;padding:3px 5px;min-height:14px}
.sptb tr{break-inside:avoid}.sptb tbody tr:nth-child(even) td{background:#fafafa}.sptb td.spcd{font-weight:700;text-align:center;color:#c0392b}.sptb td.spcd input{text-align:center;color:#c0392b;font-weight:700}
.sptb td.spbase,.sptb th.spbase{background:#fff4d6!important}.sptb th.spbase{color:#1a1a1a}.spg{text-align:center;color:#555}
.spop{width:22px;border:0!important;background:none!important}.spx{border:0;background:none;color:#999;cursor:pointer;font-size:14px}.spx:hover{color:#c0392b}
.sppage .spadd{background:#fff;color:#333;border:1px dashed #aaa;font-size:10px;padding:2px 10px;align-self:flex-start}.sppage .spadd:hover{background:#f3f3f3}
.sppage .spnote{width:100%;box-sizing:border-box;min-height:120px;border:1px solid #ccc;border-radius:0;padding:6px;font:inherit;color:#111;background:#fff;resize:vertical}.sppage .spnote.sm{min-height:70px}.sptxt{border:1px solid #ccc;padding:6px;min-height:60px}
.sp2{display:grid;grid-template-columns:1.3fr 1fr;gap:12px;flex:1;min-height:0}.sp3{display:grid;grid-template-columns:1fr 1fr;gap:14px;flex:1;min-height:0}.sp3>div{display:flex;flex-direction:column;min-height:0}`;
function css(){if(document.getElementById('spec-css'))return;const s=document.createElement('style');s.id='spec-css';s.textContent=CSS;document.head.appendChild(s)}
PS.spec={open(){css();bind();draw()},draw,flatSVG,cleanHTML,CSS};
})();
