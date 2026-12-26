/* 仕様書（テックパック）：工場にそのまま出せる形。型紙と3Dから画像・寸法指示図・寸法表（グレーディング・許容差）・資材・縫製仕様・ラベル位置を取り込み、
   表紙・承認欄・改訂履歴までA4横のシートにまとめる。PDF保存・印刷ができる */
(()=>{
const X=()=>window.__ps,A=()=>X().app,G=()=>PS.G,$=s=>document.querySelector(s);
const esc=t=>String(t??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const today=()=>{const d=new Date();return `${d.getFullYear()}/${String(d.getMonth()+1).padStart(2,'0')}/${String(d.getDate()).padStart(2,'0')}`};
const INFO={style:'',name:'',brand:'',season:'',category:'',gender:'',date:'',designer:'',patternMaker:'',factory:'',sizes:'',base:'',sample:'',fabric:'',status:'1st サンプル',rev:'1',delivery:'',qty:''};
const FIELDS=[['style','品番'],['name','品名'],['brand','ブランド'],['season','シーズン'],['category','アイテム'],['gender','対象'],['sizes','サイズ展開'],['base','基準サイズ'],['sample','サンプルサイズ'],['fabric','主な生地'],['designer','デザイナー'],['patternMaker','パタンナー'],['factory','工場'],['qty','予定数量'],['delivery','納期'],['status','段階'],['rev','版（Rev）'],['date','日付']];
/* 見出しつきの選択肢：[見出し,[候補…]] */
const STAT=[
  ['企画・デザイン',['企画','デザイン検討中','デザイン決定','生地・素材選び','仕様書作成中','見積もり依頼中','見積もり確認済み']],
  ['パターン',['パターン作成中','トワル（シーチング）チェック','パターン修正中','パターン決定','グレーディング','マーキング（用尺出し）']],
  ['サンプル',['プロトタイプ（試作）','1st サンプル','2nd サンプル','3rd サンプル','4th サンプル','ファイナルサンプル','修正','フィッティング（試着確認）','色・プリント・刺繍サンプル','洗い・加工サンプル','SMS（セールスサンプル）','展示会サンプル','撮影用サンプル','サイズセットサンプル']],
  ['承認・量産前',['サンプル承認待ち','承認サンプル（ゴールドサンプル）','PP（量産前サンプル）','生地・付属の検査','物性・品質試験','受注・数量確定','生地・付属の手配']],
  ['量産・納品',['量産準備','裁断中','縫製中','仕上げ・プレス','TOP（量産の先上げサンプル）','量産','検品中','船積み見本（シップメント）','出荷準備','出荷済み','納品済み']],
  ['その他',['追加生産（リピート）','保留','中止','完了']]];
const FABRICS=[
  ['綿（コットン）',['コットン ブロード','コットン ローン','コットン ボイル','コットン シーチング','コットン オックスフォード','シャンブレー','ダンガリー','ギンガム','コットン ツイル（綾）','チノクロス','ギャバジン（綿）','コットン サテン','ピケ','ドビー','ジャカード（綿）','シアサッカー（リップル）','ワッフル（織り）','ダブルガーゼ','キャンバス（帆布）','タイプライター','ベンタイル','コーデュロイ','別珍（ベルベティーン）','フランネル（綿ネル）']],
  ['デニム',['デニム 6oz','デニム 8oz','デニム 10oz','デニム 12oz','デニム 14oz','ストレッチデニム','ブラックデニム','ヒッコリー']],
  ['麻',['リネン','リネン キャンバス','ラミー','綿麻（コットンリネン）','レーヨン麻','ヘンプ']],
  ['ウール・獣毛',['ウール ギャバジン','ウール サージ','ウール トロピカル（サマーウール）','ウール フラノ','ウール ツイード','ヘリンボーン','ウール メルトン','モッサ','ビーバー','圧縮ウール','ウール ジョーゼット','カシミヤ','アルパカ','モヘア','キャメル','グレンチェック','タータンチェック']],
  ['シルク・とろみ・フォーマル',['シルク','シルク シャンタン','シルク オーガンジー','シフォン','ジョーゼット','デシン（クレープデシン）','サテン','バックサテン','タフタ','ベルベット','ブロケード','ふくれ織り']],
  ['レーヨン・再生繊維',['レーヨン','レーヨン ツイル','キュプラ','テンセル（リヨセル）','モダール','トリアセテート','アセテート']],
  ['化学繊維・機能素材',['ポリエステル ツイル','ポリエステル タフタ','ポリエステル ポンジー','T/C ブロード（ポリエステル綿）','T/R ストレッチ（ポリエステルレーヨン）','ナイロン タフタ','ナイロン リップストップ','ナイロン オックス','コーデュラナイロン','マイクロファイバー','撥水・防水生地（3レイヤー）','ストレッチ ツイル','吸汗速乾メッシュ','ネオプレン風（ボンディング）']],
  ['ニット・カットソー',['コットン 天竺','度詰め天竺','ベア天竺（ストレッチ）','フライス','テレコ','スムース','カノコ（鹿の子）','ワッフル（ニット）','ニット（ポンチ）','ミラノリブ','リブニット','ジャージー（トリコット）','ダンボールニット','裏毛（ミニ裏毛）','裏起毛（スウェット）','パイル','ジャカードニット','ケーブル編み','水着用 2WAY トリコット']],
  ['起毛・ファー・キルト',['フリース','ボア（シープボア）','フェイクファー','ベロア','フェルト','キルティング','ダウン・中綿入り']],
  ['レース・透ける生地',['チュール','オーガンジー','ラッセルレース','コードレース','ケミカルレース','コットンレース（アイレット）','パワーネット','メッシュ']],
  ['革・合皮',['本革（牛）','本革（羊・ラム）','本革（豚）','スエード','合成皮革（PU）','フェイクスエード','エナメル','PVC（ビニール）']],
  ['サステナブル素材',['オーガニックコットン','リサイクルコットン','リサイクルポリエステル','リサイクルナイロン','リサイクルウール']]];
/* 選択肢（入力欄をクリックすると候補が出る。自由に書いてもいい） */
const OPTS={season:['2026SS','2026AW','2027SS','2027AW','通年'],category:['Tシャツ','カットソー','シャツ','ブラウス','ワンピース','スカート','パンツ','ショートパンツ','ジャケット','コート','ベスト','ニット','パーカー'],gender:['メンズ','レディース','ユニセックス','キッズ'],
  sizes:['S・M・L','XS〜XL','F（フリー）','1・2・3','36・38・40','90〜150（キッズ）'],base:['S','M','L','F','2','38'],sample:['S','M','L','F','2','38'],fabric:FABRICS,status:STAT,rev:['1','2','3','4','5'],
  'pom.tol':['0.3','0.5','1.0','1.5','2.0'],'pom.how':['いちばん広い所を水平に測る','上端から下端まで垂直に測る','縫い線に沿って測る','脇下2.5cmの位置で水平に測る','肩先から袖口まで測る','ウエスト位置で一周測る','ヒップ（いちばん広い所）で一周測る','HPS（首の付け根）から裾まで測る'],
  'bom.item':['表地','裏地','別布','配色布','袖裏','スレーキ（ポケット袋布）','リブ','メッシュ','レース','キルティング','中綿','ダウン','接着芯','毛芯','衿芯','ベルト芯','不織布芯','伸び止めテープ','肩パッド','ゆき綿（袖山）','ボタン','足つきボタン','くるみボタン','力ボタン','予備ボタン','トグルボタン','タックボタン','ファスナー','コンシールファスナー','オープンファスナー','ダブルファスナー','ビスロンファスナー','スライダー引き手','スナップ','ホック','カギホック','スプリングホック','前カン','面ファスナー（マジックテープ）','リベット','ハトメ','バックル','Dカン・角カン','アジャスター','コードストッパー','ゴムテープ','平ゴム','丸ゴム','綾テープ','バイアステープ','パイピングテープ','グログランテープ','ストレッチテープ','リボン','サテンリボン','レーステープ','フリンジ','ブレード','ひも・コード','ドローコード','スピンドル','縫い糸（本縫い）','縫い糸（ロック）','ステッチ糸','刺繍糸','ボタン付け糸','ワッペン','刺繍','プリント','スパンコール','ビーズ','ラインストーン','ネームラベル','サイズラベル','洗濯表示・品質表示','ピスネーム','革パッチ','下げ札','下げ札のひも・ロックス','OPP袋','ハンガー','たたみ台紙','段ボール箱','乾燥剤'],'bom.unit':['m／枚','cm／枚','個','本','枚','式'],
  'bom.comp':['綿100%','ポリエステル100%','綿60% ポリエステル40%','麻100%','ウール100%','レーヨン100%','ナイロン100%','綿95% ポリウレタン5%'],'bom.size':['巾110cm','巾140cm','巾150cm','11.5mm','15mm','20mm','#3','#5'],'bom.place':['全体','身頃','衿','カフス','前立て','ポケット','見返し','後ろ中心','左脇'],
  'sew.stitch':['301 本縫い','301 本縫い ＋ 504 ロック（割り）','504 3本ロック','514 4本ロック','516 5本ロック（安全縫い）','401 二重環縫い','401 二重環縫い（折り伏せ）','406 カバーステッチ','602 偏平縫い','607 フラットシーマ','301 本縫い（袋縫い）','301 本縫い（パイピング）','301 本縫い（端ミシン・押さえ）','304 ジグザグ'],
  'sew.spi':['10針／3cm','12針／3cm','13〜14針／3cm','15針／3cm','16針／3cm'],'sew.sa':['—','0.5','0.7','1.0','1.5','2.0','2.5','3.0','4.0'],'sew.fin':['割る（縫い代を左右に開く）','片倒し・前高（縫い代は後ろへ）','片倒し・後ろ高（縫い代は前へ）','折り伏せ縫い','袋縫い','三つ巻き縫い（巻き伏せ）','三つ折り＋まつり縫い','三つ折り＋ステッチ','ロック＋折り返し＋まつり縫い','ロック＋折り返し＋ステッチ','三つ巻き','ロック始末','パイピング（バインダー）','裁ち切り（始末なし）'],'sew.thread':['#30','#50','#60','#80','#90'],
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
const ISO={plain:['301 本縫い ＋ 504 ロック（割り）','1.0'],felled:['401 二重環縫い（折り伏せ）','1.0'],french:['301 本縫い（袋縫い）','1.0'],overlock:['514 4本ロック（片倒し）','1.0'],bind:['301 本縫い（パイピング）','0.7'],flat:['607 フラットシーマ','0.6'],mfell:['401 二重環縫い（巻き伏せ・2本ステッチ）','1.0']};
/* 縫い代の始末（倒す向き）と、縫わない端の始末。名前はアプリの一覧（app.STYPE・SDIR・EFIN）があればそれを使う */
const STY0={plain:'割る',felled:'折り伏せ縫い',french:'袋縫い',overlock:'片倒し',bind:'パイピング始末',flat:'フラットシーマ',mfell:'三つ巻き縫い（巻き伏せ）'};
const EFIN0={hem3:'三つ折り＋まつり縫い',hem3s:'三つ折り＋ステッチ',hem2:'ロック＋折り返し＋まつり縫い',hem2s:'ロック＋折り返し＋ステッチ',roll:'三つ巻き',lock:'ロック始末',bind:'パイピング（バインダー）',raw:'裁ち切り（始末なし）'};
const EISO={hem3:['301 本縫い（三つ折り）＋ 103 すくい縫い','2.5'],hem3m:['301 本縫い（三つ折り）＋ 103 すくい縫い','2.5'],hem3s:['301 本縫い（三つ折り端ミシン）','2.5'],hem2:['504 ロック ＋ 103 すくい縫い（二つ折り）','3.0'],hem2m:['504 ロック ＋ 103 すくい縫い（二つ折り）','3.0'],hem2s:['504 ロック ＋ 301 本縫い（二つ折りステッチ）','2.5'],
  okum:['504 ロック ＋ 103 奥まつり','3.0'],blind:['103 すくい縫い（ブラインドミシン）','3.0'],hand:['手まつり（千鳥がけ）','3.0'],roll:['301 本縫い（三つ巻き）','0.6'],rlock:['504 巻きロック','0.3'],facing:['301 本縫い（見返し付け ＋ コバ押さえ）','1.0'],bias:['301 本縫い（バイアス始末）','0.7'],bindE:['301 本縫い（パイピング）','0.7'],bind:['301 本縫い（パイピング）','0.7'],
  cover:['406 カバーステッチ','2.0'],binder:['406 カバーステッチ（バインダー）','—'],rib:['514 4本ロック（リブ付け）','1.0'],lock:['504 3本ロック（端始末）','0.5'],heat:['ヒートカット（ミシンなし）','—'],raw:['始末なし（切りっぱなし）','—']};
/* 縫製ごとの始末（PS.seamfin の m.fin）から ISO の縫い目 */
const FISO={lock2:['301 本縫い ＋ 504 ロック（2枚合わせ）','1.0'],lock:['301 本縫い ＋ 504 ロック（割り）','1.0'],ilock:['516 安全縫い（インターロック）','0.7'],flatlock:['607 フラットシーマ','0.6'],french:['301 本縫い（袋縫い）','1.0'],felled:['401 二重環縫い（折り伏せ）','1.0'],mfell:['401 二重環縫い（巻き伏せ・2本ステッチ）','1.0'],
  warifuse:['301 本縫い（割り伏せ）','1.0'],double:['301 本縫い（二重縫い）','1.0'],hashi:['301 本縫い（縫い代の端ミシン）','1.5'],bind:['301 本縫い（パイピング）','1.0'],hong:['301 本縫い（ハンブルグ始末）','1.5'],binder:['406 カバーステッチ（バインダー）','0.7'],zig:['301 本縫い ＋ 304 ジグザグ','1.0'],pinking:['301 本縫い（ピンキング）','1.0'],heat:['301 本縫い（ヒートカット）','1.0'],flat:['607 フラットシーマ','0.6'],raw:['301 本縫い（切りっぱなし）','1.0']};
const SISO={press:'301 押さえステッチ',koba:'301 コバステッチ',ditch:'301 落としミシン',wari:'301 割りステッチ（両側）',dn2:'401 二本針ステッチ',dn3:'401 三本針ステッチ',cover:'406 カバーステッチ',zz:'304 千鳥',hoshi:'星止め',hand:'手まつり'};
const SF=()=>PS.seamfin||{};
const lab=(o,k,d)=>{const t=o&&o[k];return typeof t==='string'?t:(t&&(t.name||t.label))||d[k]||k};
function finOf(m,nm){const F=SF();
  if(m.press||m.fin){const pr=m.press&&m.press!=='none'?(m.press==='a'?`片倒し・${nm(m.a)}側へ`:m.press==='b'?`片倒し・${nm(m.b)}側へ`:lab(F.PRESS,m.press,{})):'',fn=m.fin&&m.fin!=='none'?lab(F.FIN,m.fin,{}):'';return [pr,fn].filter(Boolean).join('・')||'—'}
  const app=A(),st=m.stype||'plain',name=lab(app.STYPE&&{...app.STYPE,plain:'割る',overlock:'片倒し'},st,STY0).replace(/^地縫い（割る）$/,'割る').replace(/^ロック始末（片倒し）$/,'片倒し');
  const d=m.sdir,dir=d==='fhigh'?'前高（縫い代は後ろへ）':d==='bhigh'?'後ろ高（縫い代は前へ）':d==='a'?`${nm(m.a)}側へ倒す`:d==='b'?`${nm(m.b)}側へ倒す`:'';
  if(st==='plain'&&!dir)return '割る（縫い代を左右に開く）';return dir?`${name}・${dir}`:name}
/* ステッチと補強（メモ欄へ） */
const extraOf=m=>{const F=SF(),o=[];if(m.stitch&&m.stitch!=='none')o.push(lab(F.STITCH,m.stitch,{}));if(m.reinf&&m.reinf!=='none')o.push(lab(F.REINF,m.reinf,{}));return o.join('・')};
function autoSEW(){const st=A().st,rows=[];let no=1;const sa=P=>P&&P.sa>0?n1(P.sa):'1.0';
  st.seams.forEach((m,k)=>{const ps=G().parts(m.a).concat(G().parts(m.b)).map(q=>st.pieces.find(p=>p.id===q.p)).filter(Boolean),nm=x=>[...new Set(G().parts(x).map(q=>(st.pieces.find(p=>p.id===q.p)||{}).name).filter(Boolean))].join('・');
    const I=m.fin&&FISO[m.fin]?[FISO[m.fin][0]+(m.stitch&&SISO[m.stitch]&&!(m.fin==='mfell'&&m.stitch==='dn2')?` ＋ ${SISO[m.stitch]}`:''),FISO[m.fin][1]]:m.stitch&&SISO[m.stitch]?[`301 本縫い ＋ ${SISO[m.stitch]}`,'1.0']:(m.stype||'plain')==='plain'&&m.sdir?['301 本縫い ＋ 504 ロック（2枚一緒に・片倒し）','1.0']:ISO[m.stype||'plain']||ISO.plain,kind=m.kind==='dart'?['301 本縫い（ダーツ）','—']:m.kind==='tuck'?['301 本縫い（タック）','—']:m.kind==='pleat'?['301 本縫い（プリーツ押さえ）','—']:m.kind==='zipper'?['301 本縫い（ファスナー付け・片押さえ）','1.0']:I;
    rows.push({no:String(no++),part:`${nm(m.a)} × ${nm(m.b)}（縫い目${k+1}）`,stitch:kind[0],fin:m.kind?(m.kind==='zipper'?'片倒し':'—'):finOf(m,nm),spi:'13〜14針／3cm',sa:kind[1]==='—'?'—':sa(ps[0]),thread:'#60',note:[m.kind?'':extraOf(m),m.pucker?`いせ ${m.pucker}%`:''].filter(Boolean).join('・'),auto:1})});
  /* 縫わない端（裾・袖口・衿ぐりなど）の始末 */let anyFin=false;for(const P of st.pieces){if(P.hidden)continue;for(const [aid,f] of Object.entries(P.finE||{})){if(!f||f==='none')continue;anyFin=true;const I=EISO[f]||['',''];rows.push({no:String(no++),part:`${P.name}（端の始末）`,stitch:I[0],fin:lab(SF().EDGE||A().EFIN,f,EFIN0),spi:f==='raw'?'—':'12針／3cm',sa:I[1],thread:f==='lock'?'ウーリー #90':'#60',note:'',fe:P.id+':'+aid,auto:1})}}
  for(const P of st.pieces)for(const S of P.stitches||[])rows.push({no:String(no++),part:P.name,stitch:'301 本縫い（端ミシン・押さえ）',spi:S.len?`${Math.round(3/S.len)}針／3cm`:'12針／3cm',sa:'—',thread:'#30',note:`端から ${S.off??''}cm`,auto:1});
  if(fabs().length&&!anyFin)rows.push({no:String(no++),part:'裾・袖口',stitch:'406 カバーステッチ（三つ折り）',fin:'三つ折り',spi:'12針／3cm',sa:'2.5',thread:'#60',note:'',auto:1});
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
    for(const B of P.buttons||[]){const c=ap(t,B);if(B.kind==='hole'){const a=(+B.rot||0)*Math.PI/180,r=(B.d||1.5)/2,u=ap(t,{x:B.x+Math.cos(a)*r,y:B.y-Math.sin(a)*r}),w=ap(t,{x:B.x-Math.cos(a)*r,y:B.y+Math.sin(a)*r}),g=Math.hypot(u.x-w.x,u.y-w.y)||1,nx=-(u.y-w.y)/g*.25,ny=(u.x-w.x)/g*.25,l=(p,q)=>`M${X2(p)} ${Y2(p)}L${X2(q)} ${Y2(q)}`,br=p=>l({x:p.x-nx,y:p.y-ny},{x:p.x+nx,y:p.y+ny});out+=`<path d="${l(w,u)}${br(w)}${br(u)}" fill="none" stroke="#1a1a1a" stroke-width="1.2"/>`;continue}out+=`<circle cx="${X2(c)}" cy="${Y2(c)}" r="${Math.max(2.5,(B.d||1.5)*sc/2)}" fill="#fff" stroke="#1a1a1a" stroke-width="1"/>`}}
  const w=Math.round((bb.w+pad*2)*sc),h=Math.round((bb.h+pad*2)*sc);
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" style="background:#fff">${out}</svg>`)}

/* ---------- 3Dから読み取る ----------
   プロの仕様書（テックパック）の寸法表は「着丈（HPS〜裾）」「身幅（袖ぐり下2.5cm）」「肩幅」「袖丈」「股上」などの決まった測り位置（POM）で書く。
   着せた3Dを水平・垂直の面で切って、切り口を型紙の上の長さ（布の実寸）に戻して測る。だから平置きで測った寸法と同じになる。 */
const SKIP3=/見返し|裏地|ポケット|芯|pocket|facing|lining|ベルト通し/i;
const isSlv=P=>/袖|sleeve|カフ/i.test(P.name||'')||P.slot==='armL'||P.slot==='armR';
const origOf=pp=>A().st.pieces.find(p=>p.id===pp.pc.id)||pp.pc;
/* 面で切る：axis 0=x 1=y 2=z、値 v。keep(三角形の重心)で残す側を選ぶ。切り口の線分は 3Dの両端と型紙上の差（cm）を持つ */
function cut3(S,ks,axis,v,keep){const P=[S.x,S.y,S.z],out=[];
  for(const k of ks){const pp=S.pieces[k],T=pp.tris,o=pp.start;
    for(let t=0;t<T.length;t+=3){const id=[o+T[t],o+T[t+1],o+T[t+2]],d=id.map(i=>P[axis][i]-v),sg=d.map(x=>x>0);if(sg[0]===sg[1]&&sg[1]===sg[2])continue;
      const h=[];for(let e=0;e<3;e++){const f=(e+1)%3;if(sg[e]===sg[f])continue;const a=id[e],b=id[f],u=d[e]/(d[e]-d[f]);
        h.push({w:[S.x[a]+(S.x[b]-S.x[a])*u,S.y[a]+(S.y[b]-S.y[a])*u,S.z[a]+(S.z[b]-S.z[a])*u],p:[S.PX[a]+(S.PX[b]-S.PX[a])*u,S.PY[a]+(S.PY[b]-S.PY[a])*u]})}
      if(h.length!==2)continue;const c=[0,1,2].map(q=>(P[q][id[0]]+P[q][id[1]]+P[q][id[2]])/3);if(keep&&!keep(c))continue;
      out.push({k,a:h[0].w,b:h[1].w,dx:h[1].p[0]-h[0].p[0],dy:h[1].p[1]-h[0].p[1]})}}
  return out}
/* サイズ違い：3Dは今着せているサイズ。ほかのサイズはパーツごとの縦横の伸び（グレーディング後の外形の比）で換算する */
function sizeFac(S){const sz=sizesOf(),cache=new Map();return (k,si)=>{const key=k+'|'+si;if(cache.has(key))return cache.get(key);const pp=S.pieces[k],z=sz[si];let r=[1,1];
  if(z){const P=origOf(pp),bt=G().bbox(G().flat(G().graded(P,z).pts)),ba=G().bbox(G().flat(pp.pc.pts));if(ba.w>0&&ba.h>0)r=[bt.w/ba.w,bt.h/ba.h]}cache.set(key,r);return r}}
const segLen=(segs,fac,si)=>segs.reduce((t,s)=>{const f=fac(s.k,si);return t+Math.hypot(s.dx*f[0],s.dy*f[1])},0);
const ext=(segs,ax)=>{let lo=1e9,hi=-1e9;for(const s of segs)for(const p of [s.a,s.b]){lo=Math.min(lo,p[ax]);hi=Math.max(hi,p[ax])}return [lo,hi]};
function spanAt(pts,y){const xs=[];for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];if((a.y>y)!==(b.y>y))xs.push(a.x+(b.x-a.x)*(y-a.y)/(b.y-a.y))}return xs.length>1?Math.max(...xs)-Math.min(...xs):0}
function read3D(){const S=X()&&X().S,F=X()&&X().F;if(!S||!S.pieces||!S.pieces.length||!S.PX)return null;const sz=sizesOf(),fac=sizeFac(S),st=A().st;
  const body=[],slv=[],all=[];S.pieces.forEach((pp,k)=>{const P=origOf(pp);if(P.hidden||P.hide3||G().isLine(P))return;all.push(k);if((P.layer||0)>0||SKIP3.test(P.name||''))return;(isSlv(P)?slv:body).push(k)});if(!body.length)return null;
  const inB=new Uint8Array(S.n),inS=new Uint8Array(S.n);for(const k of body)inB.fill(1,S.pieces[k].start,S.pieces[k].end);for(const k of slv)inS.fill(1,S.pieces[k].start,S.pieces[k].end);
  let yMin=1e9,yMax=-1e9,zs=0,n=0;for(let i=0;i<S.n;i++)if(inB[i]){yMin=Math.min(yMin,S.y[i]);yMax=Math.max(yMax,S.y[i]);zs+=S.z[i];n++}const zc=zs/n,M=F&&F.M,map=v=>M&&M.map?M.map(v):v;
  const front=c=>c[2]>zc,back=c=>c[2]<zc,cm=v=>v*100,rows=[];let ci=0;
  const add=(name,how,tol,val,seg,view)=>{const v=sz.map((z,i)=>{const x=val(i);return isFinite(x)&&x>0?n1(x):''});if(!v.some(Boolean))return;rows.push({code:code(ci++),name,how,tol,v,auto:1,k3:1,seg,view:view||'F'})};
  /* 幅：水平に切った一周の布の長さの半分（平置きの幅） */
  const width=(name,how,tol,y,ks,keep,half=2)=>{const sg=cut3(S,ks,1,y,keep);if(!sg.length)return;const f=sg.filter(s=>front([(s.a[0]+s.b[0])/2,y,(s.a[2]+s.b[2])/2])),[x0,x1]=ext(f.length?f:sg,0),zf=Math.max(...(f.length?f:sg).map(s=>s.a[2]));
    add(name,how,tol,i=>segLen(sg,fac,i)/half,{a:[x0,y,zf],b:[x1,y,zf]})};
  /* 丈：垂直の面（x=一定）で切った布の長さ */
  const length=(name,how,tol,x,keep,view)=>{const sg=cut3(S,body,0,x,keep);if(!sg.length)return null;const [y0,y1]=ext(sg,1),zf=sg[0].a[2];add(name,how,tol,i=>segLen(sg,fac,i),{a:[x,y1,zf],b:[x,y0,zf]},view);return [y0,y1]};
  const scaleV=(v,k,ax)=>i=>v*fac(k,i)[ax];
  /* 裾の高さ：服のまわりを24の向きに分け、それぞれの一番低い所のうち一番高い所（裾がカーブしていても一周切れる高さ） */
  const hemY=(sel,cx)=>{const lo=new Array(24).fill(1e9);for(let i=0;i<S.n;i++){if(!inB[i]||(sel&&!sel(S.x[i])))continue;const a=Math.floor((Math.atan2(S.z[i]-zc,S.x[i]-cx)+Math.PI)/(2*Math.PI)*24)%24;lo[a]=Math.min(lo[a],S.y[i])}const v=lo.filter(x=>x<1e8);return v.length?Math.max(...v)+.02:yMin+.025};
  const topY=()=>{const hi=new Array(24).fill(-1e9);for(let i=0;i<S.n;i++){if(!inB[i])continue;const a=Math.floor((Math.atan2(S.z[i]-zc,S.x[i])+Math.PI)/(2*Math.PI)*24)%24;hi[a]=Math.max(hi[a],S.y[i])}const v=hi.filter(x=>x>-1e8);return v.length?Math.min(...v)-.02:yMax-.02};
  const isTop=yMax>map(1.30);let kind='top';
  /* パンツか：股（中心の一番低い所）より下で、左右の脚が分かれている */
  let crotch=-1;if(!isTop){let c=1e9;for(let i=0;i<S.n;i++)if(inB[i]&&Math.abs(S.x[i])<.012)c=Math.min(c,S.y[i]);const mid=(c+yMin)/2;if(c>yMin+.15&&!cut3(S,body,1,mid).some(s=>s.a[0]*s.b[0]<=0)){crotch=c;kind='pants'}else kind='skirt'}
  else if(yMin<((A().body&&A().body.inseam)||75)/100+.02)kind='dress';/* 股より下まである上着＝ワンピース */
  if(isTop){
    /* 肩先（SP）と脇下：袖と身頃の縫い目から。袖がない時は人体の位置 */
    let sp=null,yU=1e9;for(let c=0;c<S.sa.length;c++){const a=S.sa[c],b=S.sb[c],bi=inB[a]&&inS[b]?a:inB[b]&&inS[a]?b:-1;if(bi<0)continue;yU=Math.min(yU,S.y[bi]);if(S.x[bi]>0&&(!sp||S.y[bi]>sp[1]))sp=[S.x[bi],S.y[bi],S.z[bi]]}
    if(yU>1e8)yU=map(1.33);if(!sp){let bx=-1;for(let i=0;i<S.n;i++)if(inB[i]&&S.y[i]>map(1.35)&&S.x[i]>bx){bx=S.x[i];sp=[S.x[i],S.y[i],S.z[i]]}}
    /* HPS（首の付け根の肩）：身頃のいちばん高い点 */
    let hps=null;for(let i=0;i<S.n;i++)if(inB[i]&&S.x[i]>.015&&(!hps||S.y[i]>hps[1]))hps=[S.x[i],S.y[i],S.z[i]];let hpsR=null;for(let i=0;i<S.n;i++)if(inB[i]&&S.x[i]<-.015&&(!hpsR||S.y[i]>hpsR[1]))hpsR=[S.x[i],S.y[i],S.z[i]];
    const kF=body.find(k=>/前|front/i.test(origOf(S.pieces[k]).name||'')||origOf(S.pieces[k]).slot==='front')??body[0],kB=body.find(k=>/後|back/i.test(origOf(S.pieces[k]).name||'')||origOf(S.pieces[k]).slot==='back')??body[0];
    if(hps)length('着丈（HPS〜裾）','HPS（首の付け根の肩の点）から裾まで まっすぐ下へ','1.0',hps[0],c=>front(c)&&c[1]<=hps[1]+.005);
    const cb=length('後ろ丈（後ろ中心）','後ろ衿ぐりの中心から裾まで 後ろ中心で','1.0',.0005,back,'B');
    width('身幅（袖ぐり下2.5cm）','脇の下から2.5cm下を 脇から脇へ水平に（平置き・半分）','1.0',yU-.025,body);
    if(hps&&hpsR)add('衿ぐり幅（HPS〜HPS）','左右のHPSの間を まっすぐ','0.5',scaleV(cm(hps[0]-hpsR[0]),kF,0),{a:[hpsR[0],hps[1],hps[2]],b:[hps[0],hps[1],hps[2]]});
    if(hps){let cf=-1e9,cbk=-1e9;for(let i=0;i<S.n;i++)if(inB[i]&&Math.abs(S.x[i])<.012){if(S.z[i]>zc)cf=Math.max(cf,S.y[i]);else cbk=Math.max(cbk,S.y[i])}
      if(cf>-1e8)add('前衿ぐりの深さ','HPSを結ぶ線から 前中心の衿ぐりまで 垂直に','0.5',scaleV(cm(hps[1]-cf),kF,1),{a:[0,hps[1],hps[2]],b:[0,cf,hps[2]]});
      if(cbk>-1e8)add('後ろ衿ぐりの深さ','HPSを結ぶ線から 後ろ中心の衿ぐりまで 垂直に','0.3',scaleV(cm(hps[1]-cbk),kB,1),{a:[0,hps[1],hps[2]],b:[0,cbk,hps[2]]},'B')}
    if(sp)add('肩幅（肩先〜肩先）','左右の肩先（袖付けの縫い目の上）の間を まっすぐ','1.0',scaleV(cm(sp[0]*2),kB,0),{a:[-sp[0],sp[1],sp[2]],b:[sp[0],sp[1],sp[2]]},'B');
    if(hps&&sp)add('肩下がり','HPSから肩先まで 垂直に','0.3',scaleV(cm(hps[1]-sp[1]),kF,1),null);
    if(slv.length){/* 袖：型紙で測る（袖山の頂点〜袖口・袖幅・袖口幅） */const kS=slv.find(k=>{const pp=S.pieces[k];let sx=0;for(let i=pp.start;i<pp.end;i++)sx+=S.x[i];return sx>0})??slv[0],pp=S.pieces[kS],PS0=origOf(pp);
      const sh=z=>G().flat((z?G().graded(PS0,z):pp.pc).pts),bb=pts=>G().bbox(pts);let cuff=null,bd=-1;if(sp)for(let i=pp.start;i<pp.end;i++){const d=Math.hypot(S.x[i]-sp[0],S.y[i]-sp[1],S.z[i]-sp[2]);if(d>bd){bd=d;cuff=[S.x[i],S.y[i],S.z[i]]}}
      add('袖丈（肩先〜袖口）','袖山の頂点（肩先）から袖口まで 袖の中心で','1.0',i=>bb(sh(sz[i])).h,sp&&cuff?{a:sp,b:cuff}:null);
      add('袖幅（袖ぐり下）','袖の脇の下の位置で 袖を平らにして横に（半分）','0.5',i=>bb(sh(sz[i])).w/2,null);
      add('袖口幅','袖口の端を 平らにして横に（半分）','0.5',i=>{const p=sh(sz[i]),b=bb(p);return spanAt(p,b.y0+b.h-.4)/2},null);
      const am=st.seams.find(m=>!m.kind&&[m.a,m.b].some(x=>G().parts(x).some(q=>q.p===PS0.id)));if(am){const side=[am.a,am.b].find(x=>!G().parts(x).some(q=>q.p===PS0.id));
        if(side)add('袖ぐり（カーブに沿って）','肩先から脇の下まで 縫い目に沿って','0.5',i=>{let t=0;for(const q of G().parts(side)){let P=st.pieces.find(p=>p.id===q.p);if(!P)continue;if(sz[i])P=G().graded(P,sz[i]);const s2=G().sidePts(P,q);if(s2)t+=G().polyLen(s2)}return t},null)}}
    if(kind==='dress'||yMin<map(1.04)-.04)width('ウエスト幅','ウエストの位置で 脇から脇へ水平に（半分）','1.0',map(1.04),body);
    if(kind==='dress'||yMin<map(.90)-.03)width('ヒップ幅','ヒップのいちばん広い所で 水平に（半分）','1.0',map(.90),body);
    width('裾幅','裾の端に沿って 脇から脇へ（半分）','1.0',hemY(),body)}
  else{width('ウエスト幅','ウエストの上端を 端から端へ（半分）','1.0',topY(),body);
    const yH=crotch>0?Math.max(crotch+.04,Math.min(map(.90),yMax-.18)):Math.min(map(.90),yMax-.18);width('ヒップ幅','ウエストから18cm下 いちばん広い所で（半分）','1.0',yH,body);
    if(kind==='pants'){const leg=c=>c[0]>0;length('前股上','ウエストの上端から股の縫い目まで 前中心の縫い目に沿って','0.5',.0005,c=>front(c)&&c[1]>=crotch-.005);
      length('後ろ股上','ウエストの上端から股の縫い目まで 後ろ中心の縫い目に沿って','0.5',.0005,c=>back(c)&&c[1]>=crotch-.005,'B');
      width('わたり幅（股下2.5cm）','股の縫い目から2.5cm下で 脚に直角に（半分）','0.5',crotch-.025,body,leg);
      width('ひざ幅','股下の中間から5cm上で（半分）','0.5',(crotch+yMin)/2+.05,body,leg);{let sx=0,c=0;for(let i=0;i<S.n;i++)if(inB[i]&&S.x[i]>0){sx+=S.x[i];c++}width('裾幅','裾の端を 平らにして横に（半分）','0.5',hemY(x=>x>0,c?sx/c:.1),body,leg)}
      const kL=body[0];add('股下','股の縫い目から裾まで 内股の縫い目に沿って','1.0',scaleV(cm(crotch-yMin),kL,1),{a:[.01,crotch,zc+.08],b:[.01,yMin,zc+.08]});
      add('脇丈','ウエストの上端から裾まで 脇で','1.0',scaleV(cm(yMax-yMin),kL,1),null)}
    else{length('前丈（前中心）','ウエストの上端から裾まで 前中心で','1.0',.0005,front);length('後ろ丈（後ろ中心）','ウエストの上端から裾まで 後ろ中心で','1.0',.0005,back,'B');width('裾幅（スイープ）','裾の端に沿って 脇から脇へ（半分）','1.0',hemY(),body)}}
  return {rows,kind,all,body,zc}}

/* ---------- ハンガーイラスト（線画）を3Dから描く ----------
   プロのハンガーイラストの決まり：前と後ろを同じ縮尺で並べる／左右対称／外形は太い線、縫い目・切り替えは細い線、ステッチは点線／陰や色は付けない／ボタン・ダーツ・ポケット位置も描く。
   3Dの服を真正面（真後ろ）から影なしで描き、パーツの境目と輪郭だけを線にする。人体は描かないので、後ろの衿ぐりも見える */
function lineArt(view,S,sym){const T=window.THREE,R=X().renderer;if(!T||!R)return null;const ks=[];S.pieces.forEach((pp,k)=>{const P=origOf(pp);if(pp.mesh&&!P.hidden&&!P.hide3)ks.push(k)});if(!ks.length)return null;
  let xm=0,y0=1e9,y1=-1e9;for(const k of ks){const pp=S.pieces[k];for(let i=pp.start;i<pp.end;i++){xm=Math.max(xm,Math.abs(S.x[i]));y0=Math.min(y0,S.y[i]);y1=Math.max(y1,S.y[i])}}
  xm+=.03;y0-=.03;y1+=.03;const H=2400,ppm=H/(y1-y0),W=Math.round(2*xm*ppm),NEAR=.01,FAR=10,CZ=5;
  const cam=new T.OrthographicCamera(-xm,xm,y1,y0,NEAR,FAR);cam.position.set(0,0,view==='B'?-CZ:CZ);cam.up.set(0,1,0);cam.lookAt(0,0,0);cam.updateMatrixWorld();cam.updateProjectionMatrix();
  const sc=new T.Scene(),mats=[];const mk=id=>{const m=new T.ShaderMaterial({uniforms:{id:{value:id}},vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'uniform float id;void main(){float d=gl_FragCoord.z*255.0;gl_FragColor=vec4(id/255.0,floor(d)/255.0,fract(d),1.0);}',side:T.DoubleSide});mats.push(m);return m};
  for(const k of ks){const pp=S.pieces[k],m=new T.Mesh(pp.mesh.geometry,mk(k%240+1));m.matrixAutoUpdate=false;m.matrix.copy(pp.mesh.matrixWorld);m.frustumCulled=false;sc.add(m)}
  const bm=mk(250);X().scene.traverse(o=>{if(o.userData&&o.userData.B&&o.visible!==false){o.updateMatrixWorld(true);const c=o.clone(true);c.traverse(q=>{if(q.isMesh)q.material=bm});c.matrixAutoUpdate=false;c.matrix.copy(o.matrixWorld);sc.add(c)}});
  const rt=new T.WebGLRenderTarget(W,H),cc=R.getClearColor(new T.Color()),ca=R.getClearAlpha(),buf=new Uint8Array(W*H*4);
  R.setRenderTarget(rt);R.setClearColor(0x000000,0);R.clear(true,true,true);R.render(sc,cam);R.readRenderTargetPixels(rt,0,0,W,H,buf);R.setRenderTarget(null);R.setClearColor(cc,ca);rt.dispose();mats.forEach(m=>m.dispose());
  const id=new Uint8Array(W*H),dp=new Float32Array(W*H);for(let j=0;j<H;j++)for(let i=0;i<W;i++){const s=((H-1-j)*W+i)*4,o=j*W+i;id[o]=buf[s+3]?buf[s]:0;dp[o]=(buf[s+1]+buf[s+2]/255)/255}
  const toPx=p=>{const u=(view==='B'?xm-p[0]:p[0]+xm)*ppm,v=(y1-p[1])*ppm,d=((view==='B'?CZ+p[2]:CZ-p[2])-NEAR)/(FAR-NEAR);return [u,v,d]};
  const TH=.012/(FAR-NEAR),vis=p=>{const [u,v,d]=toPx(p),i=Math.round(u),j=Math.round(v);if(i<0||j<0||i>=W||j>=H)return false;const o=j*W+i;return id[o]>0&&dp[o]>=d-TH};
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,W,H);g.fillStyle='#161616';
  /* 線の太さ：外形 太・縫い目 細（プロの描き分け）。境目の点をつないで線にし、しわの細かい波を間引いてまっすぐな線で描く */
  const LO=3.4,LS=1.9,E=new Uint8Array(W*H);for(let j=0;j<H-1;j++)for(let i=0;i<W-1;i++){const o=j*W+i,a=id[o];for(const q of [o+1,o+W]){const b=id[q];if(a===b){if(!a||Math.abs(dp[o]-dp[q])<TH*2.5)continue;const f=dp[o]<dp[q]?o:q;E[f]=Math.max(E[f],1);continue}
    if(!a||!b){const f=a?o:q;E[f]=2}else E[o]=Math.max(E[o],1)}}
  const DP=(P,eps)=>{if(P.length<3)return P;const keep=new Uint8Array(P.length);keep[0]=keep[P.length-1]=1;const st2=[[0,P.length-1]];while(st2.length){const [a,b]=st2.pop();const ax=P[a][0],ay=P[a][1],dx=P[b][0]-ax,dy=P[b][1]-ay,L=Math.hypot(dx,dy)||1;let mi=-1,md=eps;
      for(let k=a+1;k<b;k++){const d=Math.abs((P[k][0]-ax)*dy-(P[k][1]-ay)*dx)/L;if(d>md){md=d;mi=k}}if(mi>0){keep[mi]=1;st2.push([a,mi],[mi,b])}}return P.filter((_,k)=>keep[k])};
  const NB=[1,-1,W,-W,W+1,W-1,-W+1,-W-1],seen=new Uint8Array(W*H),walk=(p0,path)=>{let p=p0;for(;;){let nx=-1;for(const d of NB){const q=p+d;if(q>=0&&q<W*H&&E[q]&&!seen[q]){nx=q;break}}
      if(nx<0){for(const d of NB){const q=p+d;if(q>=0&&q<W*H&&E[q]&&seen[q]&&q!==path[path.length-2]){path.push(q);break}}return}seen[nx]=1;path.push(nx);p=nx}};
  g.lineJoin='round';g.lineCap='round';g.strokeStyle='#161616';
  for(let o=0;o<W*H;o++){if(!E[o]||seen[o])continue;seen[o]=1;const f=[o];walk(o,f);const b=[o];walk(o,b);const path=b.reverse().concat(f.slice(1));if(path.length<2)continue;
    let n2=0,nb=0;for(const q of path){if(E[q]===2)n2++;if(id[q]===250||id[q+1]===250||id[q+W]===250)nb++}const outer=n2*2>=path.length;
    /* 3cmより短い内側の切れ端（小さいしわ）は描かない。ボタンは残す */if(!outer&&!nb&&path.length<ppm*.03)continue;
    /* 8mmより小さい波は間引いてまっすぐに。それより大きいしわ（わざと入れたギャザーや大きなドレープ）は残る */const P=DP(path.map(q=>[q%W,q/W|0]),nb?1.5:ppm*(outer?.008:.006));
    g.lineWidth=outer?LO:LS;g.beginPath();g.moveTo(P[0][0],P[0][1]);
    /* ゆるい曲がり（35°未満）はなめらかに、角（裾の角・股など）はとがったまま */
    for(let k=1;k<P.length-1;k++){const a2=P[k-1],b2=P[k],c2=P[k+1],t=Math.abs(Math.atan2((b2[0]-a2[0])*(c2[1]-b2[1])-(b2[1]-a2[1])*(c2[0]-b2[0]),(b2[0]-a2[0])*(c2[0]-b2[0])+(b2[1]-a2[1])*(c2[1]-b2[1])));
      if(t<.6)g.quadraticCurveTo(b2[0],b2[1],(b2[0]+c2[0])/2,(b2[1]+c2[1])/2);else g.lineTo(b2[0],b2[1])}g.lineTo(P[P.length-1][0],P[P.length-1][1]);g.stroke()}
  /* ステッチ（点線）と内部線（ダーツ・ポケット位置など） */
  const C=PS.cloth,w3=(k,x,y)=>{const b=C.bary(S,k,x,y);if(!b)return null;const [a,b2,c,u,v,w]=b;return [S.x[a]*u+S.x[b2]*v+S.x[c]*w,S.y[a]*u+S.y[b2]*v+S.y[c]*w,S.z[a]*u+S.z[b2]*v+S.z[c]*w]};
  const runs=(ws,dash,lw)=>{g.setLineDash(dash);g.lineWidth=lw;g.strokeStyle='#161616';let R2=[];const fl=()=>{if(R2.length>1){const P=DP(R2,ppm*.004);g.beginPath();g.moveTo(P[0][0],P[0][1]);for(let k=1;k<P.length;k++)g.lineTo(P[k][0],P[k][1]);g.stroke()}R2=[]};for(const w of ws){if(w&&vis(w))R2.push(toPx(w));else fl()}fl();g.setLineDash([])};
  const stroke=(k,pts2,dash,lw)=>runs(pts2.map(p=>w3(k,p.x,p.y)),dash,lw);
  for(const k of ks){const pc=S.pieces[k].pc;for(const T2 of pc.stitches||[])for(let r=0;r<(T2.rows||1);r++){const sp=G().stitchPts&&G().stitchPts(pc,{...T2,off:(T2.off||0)+r*.6});if(sp)stroke(k,G().sample(sp,Math.max(8,Math.round(G().polyLen(sp)/.5))),[9,6],1.6)}
    for(const L of pc.lines||[]){if(!L.a||!L.b)continue;const q=[];for(let t=0;t<=24;t++)q.push({x:L.a.x+(L.b.x-L.a.x)*t/24,y:L.a.y+(L.b.y-L.a.y)*t/24});stroke(k,q,L.fold?[]:[10,6],1.6)}}
  /* ダーツ・タック・プリーツ（わざと入れたひだ）：同じパーツの中の縫い目なので境目が出ない。縫い目の点を結んで細線で描く */
  for(const m of A().st.seams){if(m.kind!=='dart'&&m.kind!=='tuck'&&m.kind!=='pleat')continue;const q=[];for(let c=0;c<S.sa.length;c++)if(S.seamOf[c]===m.id)q.push(S.sa[c]);if(q.length<2)continue;q.sort((a,b)=>S.y[b]-S.y[a]);
    runs(q.map(i=>[S.x[i],S.y[i],S.z[i]]),[],LS)}
  /* 左右対称：見る人の右半分を左へ写す */
  let out=cv;if(sym){out=document.createElement('canvas');out.width=W;out.height=H;const o2=out.getContext('2d');o2.drawImage(cv,W/2,0,W/2,H,W/2,0,W/2,H);o2.translate(W,0);o2.scale(-1,1);o2.drawImage(cv,W/2,0,W/2,H,W/2,0,W/2,H)}
  const sm=document.createElement('canvas');sm.width=Math.round(W/2);sm.height=H/2;const s2=sm.getContext('2d');s2.imageSmoothingQuality='high';s2.drawImage(out,0,0,sm.width,sm.height);
  return {url:sm.toDataURL('image/png'),w:sm.width,h:sm.height,uv:p=>{const [u,v]=toPx(p);return [u/W,v/H]},vis,keepSide:p=>view==='B'?p[0]<=.004:p[0]>=-.004}}

/* 縫製指示図：縫い目ごとに、見える位置に番号（縫製仕様の No. と同じ）を置く */
function callouts(S,arts,sewRows){const st=A().st,out=[],used=new Set();
  st.seams.forEach((m,k)=>{const no=String(k+1),row=sewRows.find(r=>r.no===no);if(!row)return;const cs=[];for(let c=0;c<S.sa.length;c++)if(S.seamOf[c]===m.id)cs.push(S.sa[c]);if(!cs.length)return;
    for(const vw of ['F','B']){const L=arts[vw];if(!L)continue;const ok=cs.filter(i=>{const p=[S.x[i],S.y[i],S.z[i]];return L.keepSide(p)&&L.vis(p)});if(ok.length<2)continue;const i=ok[Math.floor(ok.length/2)],[u,v]=L.uv([S.x[i],S.y[i],S.z[i]]);out.push({no,view:vw,u,v});used.add(no);break}
    if(!used.has(no)&&arts.F){/* 輪郭の上にある縫い目（脇など）：見える判定に入らなくても前に置く */const ok=cs.filter(i=>arts.F.keepSide([S.x[i],S.y[i],S.z[i]]));if(ok.length){const mx=Math.max(...ok.map(q=>Math.abs(S.x[q]))),o2=ok.filter(q=>Math.abs(S.x[q])>mx*.9).sort((p2,q)=>S.y[p2]-S.y[q]),i=o2[Math.floor(o2.length/2)],[u,v]=arts.F.uv([S.x[i],S.y[i],S.z[i]]);out.push({no,view:'F',u,v});used.add(no)}}});
  for(const r of sewRows){if(!r.fe||used.has(r.no))continue;const [pid,aid]=r.fe.split(':'),k=S.pieces.findIndex(pp=>pp.pc.id===pid);if(k<0)continue;const Q=S.pieces[k].pc,e=Q.pts.findIndex(p=>p.id===aid);if(e<0)continue;
    const sp=G().sidePts(Q,{from:aid,to:Q.pts[(e+1)%Q.pts.length].id});if(!sp)continue;const smp=G().sample(sp,11),ws=smp.map(p=>{const b=PS.cloth.bary(S,k,p.x,p.y);if(!b)return null;const [a,b2,c,u,v,w]=b;return [S.x[a]*u+S.x[b2]*v+S.x[c]*w,S.y[a]*u+S.y[b2]*v+S.y[c]*w,S.z[a]*u+S.z[b2]*v+S.z[c]*w]}).filter(Boolean);
    for(const vw of ['F','B']){const L=arts[vw];if(!L)continue;const ok=ws.filter(p=>L.keepSide(p)&&L.vis(p));if(!ok.length)continue;const [u,v]=L.uv(ok[Math.floor(ok.length/2)]);out.push({no:r.no,view:vw,u,v});used.add(r.no);break}}
  const hem=sewRows.find(r=>/裾/.test(r.part||'')&&!r.fe);if(hem&&arts.F&&!used.has(hem.no)){let lo=null;const ks=S.pieces.map((pp,k)=>k);for(const k of ks){const pp=S.pieces[k];for(let i=pp.start;i<pp.end;i++){const p=[S.x[i],S.y[i],S.z[i]];if(p[0]>.02&&arts.F.vis(p)&&(!lo||p[1]<lo[1]))lo=p}}if(lo){const [u,v]=arts.F.uv([lo[0],lo[1]+.01,lo[2]]);out.push({no:hem.no,view:'F',u,v})}}
  return out}

/* ---------- 寸法指示図：型紙（2D）の全部の寸法 ----------
   外形の辺（角から角まで・曲線は線に沿った長さ）、内部線、パーツ全体の幅・丈を、今の型紙からそのつど測って描く。
   書き方は2通り：val＝線の近くに「24.5cm」、code＝線には記号（1A・1B…）だけ書いて、横の一覧に「1A＝24.5cm」 */
const dimMode=()=>spec().dimMode==='code'?'code':'val';
const cmOf=v=>v==null||v===''?'':isFinite(+v)?n1(+v)+'cm':String(v);
const dimSwitch=()=>`<div class="spui spdim"><span>寸法の書き方</span>${[['val','線の近くに「24.5cm」'],['code','記号（A・B…）と一覧']].map(([k,t])=>`<button type="button" class="${dimMode()===k?'on':''}" data-dim="${k}" aria-pressed="${dimMode()===k}">${t}</button>`).join('')}</div>`;
/* 線を寸法の単位に分ける。角・縫い目の端・まっすぐな辺どうしの点で切り、なめらかに続く曲線は1本にまとめる */
function edgesOf(P,keep){const g=G(),n=P.pts.length,m=P.open?n-1:n;if(n<2)return [];const segs=[];for(let i=0;i<m;i++)segs.push([...g.segPts(P.pts,i),P.pts[(i+1)%n]]);
  const dir=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x),brk=i=>{if(P.open&&(i===0||i===n-1))return true;const a=segs[(i+m-1)%m],b=segs[i%m];if(keep&&keep.has(P.pts[i].id))return true;if(a.length<3&&b.length<3)return true;
    const d=Math.abs(Math.atan2(Math.sin(dir(b[0],b[1])-dir(a[a.length-2],a[a.length-1])),Math.cos(dir(b[0],b[1])-dir(a[a.length-2],a[a.length-1]))));return d>.26};
  let st=0;if(!P.open){st=P.pts.findIndex((_,i)=>brk(i));if(st<0)return [{pts:segs.flat(),closed:true}]}
  const out=[];let cur=null;for(let k=0;k<m;k++){const i=(st+k)%m;if(!cur||brk(i)){cur={pts:segs[i].slice()};out.push(cur)}else cur.pts.push(...segs[i].slice(1))}
  return out}
function dimsOf(P0,size){const g=G(),st=A().st,P=size?g.graded(P0,size):P0,keep=new Set();
  for(const m of st.seams||[])for(const x of [m.a,m.b])if(x)for(const q of g.parts(x))if(q.p===P.id){keep.add(q.from);keep.add(q.to)}
  const mk=(e,k)=>({k,pts:e.pts,closed:e.closed,len:g.polyLen(e.pts)}),F=g.flat(P.pts,P.open),R=edgesOf(P,keep).map(e=>mk(e,'edge'));
  /* パーツの中の内部線：続いている線はまとめる */let run=null;for(const L of P.lines||[]){if(!L.a||!L.b)continue;const z=run&&run[run.length-1],y=run&&run[run.length-2];
    if(z&&g.dist(z,L.a)<.01&&Math.abs(Math.sin((Math.atan2(L.b.y-L.a.y,L.b.x-L.a.x)-Math.atan2(z.y-y.y,z.x-y.x))/2))<.13){run.push(L.b);continue}if(run)R.push(mk({pts:run},'line'));run=[L.a,L.b]}if(run)R.push(mk({pts:run},'line'));
  /* このパーツの上に乗っている内部線（別に描いた線・ポケット位置など） */for(const O0 of st.pieces){if(!g.isLine(O0)||O0.hidden||!O0.pts||O0.pts.length<2)continue;const O=size?g.graded(O0,size):O0,W=g.fl(O),m=W[Math.floor(W.length/2)],at=q=>({x:q.x+O.ox-P.ox,y:q.y+O.oy-P.oy});if(hostOf(m.x+O.ox,m.y+O.oy)!==P0.id)continue;
    for(const e of edgesOf(O))R.push(mk({pts:e.pts.map(at),closed:e.closed},'line'))}
  return{F,b:g.bbox(F),dims:R.filter(e=>e.len>=.15)}}
const hostOf=(x,y)=>{const L=fabs();for(let i=L.length-1;i>=0;i--)if(G().inside(G().flat(L[i].pts),x-L[i].ox,y-L[i].oy))return L[i].id;return null};
const PER=4,LEGN=66;/* 1ページのパーツ数と、一覧に入る行数 */
function dimPages(){const g=G(),s=spec(),sz=sizesOf(),size=sz[baseIdx()],mode=dimMode();
  /* 左右の対のパーツは寸法が同じなので1つにまとめる */const L=[],LR=/[（(]?(左|右)[)）]?/g,sig=o=>o.dims.map(d=>n1(d.len)).sort().join()+'|'+n1(o.b.w)+'|'+n1(o.b.h);
  for(const P of fabs()){const o={P,...dimsOf(P,size)},nm=P.name||'',tw=L.find(q=>!q.twin&&((P.link&&q.P.link===P.link)||(/左|右/.test(nm)&&/左|右/.test(q.P.name||'')&&nm.replace(LR,'')===(q.P.name||'').replace(LR,'')))&&sig(q)===sig(o));if(tw)tw.twin=true;else L.push(o)}
  if(!L.length)return [dimSwitch()+'<p class="spmut">型紙がまだありません</p>'];
  L.forEach((o,i)=>{o.no=i+1;o.name=(o.twin?(o.P.name||'').replace(LR,'')+'（左右）':o.P.name)||'パーツ';o.dims.forEach((d,k)=>{d.code=o.no+code(k);d.name=d.k==='line'?'内部線':d.closed?'周囲':d.len>g.dist(d.pts[0],d.pts[d.pts.length-1])*1.002?'曲線':'直線'});
    const pc=d=>{const r=s.pom.find(x=>x.pc===o.P.id&&x.dim===d);return r&&r.code};o.all=[...o.dims,{k:'w',len:o.b.w,code:pc('w')||o.no+code(o.dims.length),name:'全体の幅'},{k:'h',len:o.b.h,code:pc('h')||o.no+code(o.dims.length+1),name:'全体の丈'}]});
  const out=[],pages=[];let rows=0;for(const o of L){const n=o.all.length+2,z=pages[pages.length-1];if(z&&z.length<PER&&(mode!=='code'||rows+n<=LEGN)){z.push(o);rows+=n}else{pages.push([o]);rows=n}}
  for(const pg of pages){const nr=pg.reduce((t,o)=>t+o.all.length+2,0);
    out.push(`${dimSwitch()}<div class="spdims${mode==='code'?' code':''}"><div class="spflatw">${dimSVG(pg,mode)}</div>${mode==='code'?`<div class="spdleg"${nr>LEGN+6?` style="font-size:${Math.max(4,9.5*LEGN/nr).toFixed(1)}px"`:''}>${pg.map(o=>`<div class="spdl1"><b>${o.no}. ${esc(o.name)}</b></div>${o.all.map(d=>`<div><i class="k${d.k}">${esc(d.code)}</i>${d.name}<em>${n1(d.len)}cm</em></div>`).join('')}`).join('')}</div>`:''}</div>
      <p class="spmut"><span style="color:#1f55b5">青＝外形の辺</span>、<span style="color:#1b7f3b">緑＝内部線</span>、<span style="color:#c0392b">赤＝パーツ全体の幅・丈</span>。型紙のできあがり線の寸法で、縫い代は入りません${size?`（基準サイズ ${esc(size)}）`:''}。曲線は線に沿った長さです。黒い点が寸法の区切りです。</p>`)}
  return out}
const DCOL={edge:'#1f55b5',line:'#1b7f3b',w:'#c0392b',h:'#c0392b'};
function dimSVG(pg,mode){const g=G(),W=mode==='code'?780:1060,H=580,MG=46,HX=mode==='code'?32:54,MR=HX+(mode==='code'?16:24);/* 左・上下の余白、丈の矢印の位置、右の余白 */
  const fit=(o,cw,ch)=>Math.min((cw-MG-MR)/Math.max(o.b.w,1),(ch-MG*2-14)/Math.max(o.b.h,1),14);
  /* いちばん大きく描ける並べ方（横に何個）を選ぶ */let best=null;for(let c=1;c<=pg.length;c++){const r=Math.ceil(pg.length/c),cw=W/c,ch=H/r,ks=pg.map(o=>fit(o,cw,ch)),sum=Math.min(...ks)*10+ks.reduce((t,v)=>t+v,0);if(!best||sum>best.sum)best={sum,c,cw,ch}}
  const f=v=>v.toFixed(1);let out='';
  pg.forEach((o,i)=>{const {c,cw,ch}=best,x0=(i%c)*cw,y0=Math.floor(i/c)*ch,b=o.b,k=fit(o,cw,ch),ox=x0+MG+(cw-MG-MR-b.w*k)/2,oy=y0+14+(ch-14-b.h*k)/2,X=p=>ox+(p.x-b.x0)*k,Y=p=>oy+(p.y-b.y0)*k,path=pts=>pts.map((p,j)=>`${j?'L':'M'}${f(X(p))} ${f(Y(p))}`).join('');
    const x1=ox+b.w*k,y1=oy+b.h*k,boxes=[],FS=mode==='code'?10:10.5;let top='';
    const sz2=t=>({w:t.length*FS*.6+5,h:FS+3.5}),hit=(q,r)=>Math.max(0,Math.min(q.x+q.w,r.x+r.w)-Math.max(q.x,r.x))*Math.max(0,Math.min(q.y+q.h,r.y+r.h)-Math.max(q.y,r.y));
    out+=`<path d="${path(o.F)}Z" fill="#f6f6f4" stroke="#222" stroke-width="1.3"/>`;
    const lab=(d,cx,cy)=>{const t=mode==='code'?d.code:n1(d.len)+'cm',z=sz2(t),r={x:cx-z.w/2,y:cy-z.h/2,...z};boxes.push(r);top+=`<rect x="${f(r.x)}" y="${f(r.y)}" width="${f(r.w)}" height="${f(r.h)}" rx="3" fill="#fff" fill-opacity=".93"${mode==='code'?` stroke="${DCOL[d.k]}" stroke-width=".8"`:''}/><text x="${f(cx)}" y="${f(cy+FS*.36)}" font-size="${FS}" font-weight="700" fill="${DCOL[d.k]}" text-anchor="middle" font-family="sans-serif">${esc(t)}</text>`};
    /* 全体の幅・丈（下と右） */const wy=y1+32,hx=x1+HX,dw=o.all[o.all.length-2],dh=o.all[o.all.length-1],red=(a,b2,c2,d2,w,m)=>`<line x1="${f(a)}" y1="${f(b2)}" x2="${f(c2)}" y2="${f(d2)}" stroke="#c0392b" stroke-width="${w}"${m?' marker-start="url(#spa)" marker-end="url(#spa)"':''}/>`;
    out+=red(ox,wy,x1,wy,1.1,1)+red(ox,y1+3,ox,wy+4,.5)+red(x1,y1+3,x1,wy+4,.5)+red(hx,oy,hx,y1,1.1,1)+red(x1+3,oy,hx+4,oy,.5)+red(x1+3,y1,hx+4,y1,.5);lab(dw,(ox+x1)/2,wy);lab(dh,hx,(oy+y1)/2);
    const nm=`${o.no}. ${o.name}`;top+=`<text x="${f(x0+cw/2)}" y="${f(Math.max(y0+11,oy-MG+16))}" font-size="11.5" font-weight="700" fill="#222" text-anchor="middle" font-family="sans-serif">${esc(nm)}</text>`;boxes.push({x:x0+cw/2-nm.length*6,y:Math.max(y0,oy-MG+4),w:nm.length*12,h:15});
    const poly=o.F.map(p=>({x:X(p),y:Y(p)})),lines=o.dims.map(d=>d.pts.map(p=>({x:X(p),y:Y(p)}))),over=r=>{let n=0;for(const l of lines)for(let j=0;j<l.length-1;j++){const a=l[j],b2=l[j+1];for(let u=0;u<=8;u++){const x=a.x+(b2.x-a.x)*u/8,y=a.y+(b2.y-a.y)*u/8;if(x>r.x&&x<r.x+r.w&&y>r.y&&y<r.y+r.h){n++;break}}}return n};
    /* 短い辺から順に、重ならない所へ文字を置く。離れたら引き出し線を付ける */
    o.dims.forEach((d,j)=>{const l=lines[j];if(d.k==='line')out+=`<path d="${path(d.pts)}" fill="none" stroke="#1b7f3b" stroke-width="1" stroke-dasharray="4 3"/>`;for(const e of d.closed?[l[0]]:[l[0],l[l.length-1]])out+=`<circle cx="${f(e.x)}" cy="${f(e.y)}" r="${d.k==='line'?1.5:2}" fill="${d.k==='line'?'#1b7f3b':'#222'}"/>`});
    for(const d of o.dims.slice().sort((a,b2)=>a.len-b2.len)){const l=lines[o.dims.indexOf(d)],z=sz2(mode==='code'?d.code:n1(d.len)+'cm'),S=g.sample(l,41);let bst=null;
      for(const u of [20,16,24,12,28,8,32]){const a=S[u-1],c2=S[u+1],p=S[u],q=Math.hypot(c2.x-a.x,c2.y-a.y)||1;let nx=(c2.y-a.y)/q,ny=-(c2.x-a.x)/q;if(d.k==='edge'&&g.inside(poly,p.x+nx*2,p.y+ny*2)){nx=-nx;ny=-ny}
        for(const sg of [1,-1])for(const gap of [3,10,20,32]){const off=gap+Math.abs(nx)*z.w/2+Math.abs(ny)*z.h/2,cx=p.x+nx*sg*off,cy=p.y+ny*sg*off,r={x:cx-z.w/2,y:cy-z.h/2,...z};
          let cost=gap*.5+Math.abs(u-20)*.35+(d.k==='edge'&&sg<0?5:0)+over(r)*14+boxes.reduce((t,q2)=>t+hit(r,q2),0)*3;if(r.x<x0+1||r.x+r.w>x0+cw-1||r.y<y0+1||r.y+r.h>y0+ch-1)cost+=400;if(!bst||cost<bst.cost)bst={cost,cx,cy,gap,p}}}
      if(bst.gap>=10)out+=`<line x1="${f(bst.p.x)}" y1="${f(bst.p.y)}" x2="${f(bst.cx)}" y2="${f(bst.cy)}" stroke="${DCOL[d.k]}" stroke-width=".6"/>`;lab(d,bst.cx,bst.cy)}
    out+=top});
  return `<svg class="spflat" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg"><defs><marker id="spa" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#c0392b"/></marker></defs>${out}</svg>`}
/* 測り方の図（ハンガーイラスト）の記号の一覧 */
const howLegend=()=>{const s=spec(),bi=baseIdx(),on=new Set(((s.flat3||{}).pom||[]).map(q=>q.code0));return `<div class="sphleg">${s.pom.filter(r=>on.has(r.code0)).map(r=>`<span><b>${esc(r.code)}</b>${esc(r.name)}＝${esc(cmOf((r.v||[])[bi])||'—')}</span>`).join('')}</div>`};

/* 3Dの線画の上に、寸法の矢印と記号（寸法表と同じ記号）を重ねる＝「測り方の図（How to measure）」 */
function howSVG(vw){const s=spec(),f=s.flat3&&s.flat3[vw],u=s.imgs[vw==='B'?'flatB':'flatF'];if(!f||!u)return '';const W=f.w,H=f.h,M=80,val=dimMode()==='val',bi=baseIdx();
  const ar=`<marker id="sph${vw}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#c0392b"/></marker>`;let o='',top='';const used=[];
  for(const r of s.pom){const g=(s.flat3.pom||[]).find(q=>q.code0===r.code0&&q.view===vw);if(!g)continue;const x1=g.a[0]*W,y1=g.a[1]*H,x2=g.b[0]*W,y2=g.b[1]*H,mx=(x1+x2)/2,my=(y1+y2)/2;
    o+=`<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#c0392b" stroke-width="${W*.0025}" marker-start="url(#sph${vw})" marker-end="url(#sph${vw})"/>`;const t=val?cmOf((r.v||[])[bi]):r.code,fs=W*(val?.026:.024),tw=val?fs*(t.length*.6+.5):W*.042,th=val?fs*1.35:W*.042;if(!t)continue;
    /* 記号・数字が重ならない所を探す：まず線の上をずらし、だめなら線から離して引き出し線を付ける */const free=(x,y)=>!used.some(q=>Math.abs(q.x-x)<(q.w+tw)/2&&Math.abs(q.y-y)<th),ln=Math.hypot(x2-x1,y2-y1)||1,nx=-(y2-y1)/ln,ny=(x2-x1)/ln,at=(u,d)=>[x1+(x2-x1)*u+nx*d,y1+(y2-y1)*u+ny*d];
    const cand=[...[.5,.35,.65,.22,.78].filter(u=>u===.5||ln>tw*1.5).map(u=>[u,0]),...[1.2,-1.2,2.4,-2.4,3.6,-3.6].map(m=>[.5,m*(Math.abs(nx)*tw+Math.abs(ny)*th)])],hit=cand.find(c=>free(...at(...c)))||cand[0],[px,py]=at(...hit);used.push({x:px,y:py,w:tw});if(hit[1])o+=`<line x1="${mx}" y1="${my}" x2="${px}" y2="${py}" stroke="#c0392b" stroke-width="${W*.0015}"/>`;
    top+=(val?`<rect x="${(px-tw/2).toFixed(1)}" y="${(py-fs*.65).toFixed(1)}" width="${tw.toFixed(1)}" height="${(fs*1.3).toFixed(1)}" rx="${fs*.25}" fill="#fff" stroke="#c0392b" stroke-width="1.4"/>`:`<circle cx="${px}" cy="${py}" r="${W*.02}" fill="#fff" stroke="#c0392b" stroke-width="2.4"/>`)+`<text x="${px.toFixed(1)}" y="${(py+fs*.36).toFixed(1)}" font-size="${fs}" font-weight="700" fill="#c0392b" text-anchor="middle" font-family="sans-serif">${esc(t)}</text>`}
  return `<svg viewBox="${-M} 0 ${W+M*2} ${H}" xmlns="http://www.w3.org/2000/svg" class="sphow"><defs>${ar}</defs><image href="${u}" x="0" y="0" width="${W}" height="${H}"/>${o}${top}<text x="${W/2}" y="${H-8}" font-size="${W*.024}" text-anchor="middle" fill="#555" font-family="sans-serif">${vw==='B'?'後ろ':'前'}</text></svg>`}
/* 縫製指示図：線画に番号の丸と引き出し線、横に縫い方の文字 */
function callSVG(){const s=spec(),f3=s.flat3,uF=s.imgs.flatF,uB=s.imgs.flatB;if(!f3||!f3.F||!uF)return '';const WF=f3.F.w,WB=f3.B&&uB?f3.B.w:0,H=f3.F.h,fs=H*.026,M=Math.round(fs*19),GAP=fs*2,xB=WF+GAP;let o='';
  /* 前の番号は左へ、後ろの番号は右へ引き出す（左右対称なので、近い側に写した位置に置く） */
  for(const [vw,x0,W,side] of [['F',0,WF,0],['B',xB,WB,1]]){if(!W)continue;const L=(f3.call||[]).filter(c=>c.view===vw).map(c=>({...c,u:side?Math.max(c.u,1-c.u):Math.min(c.u,1-c.u)})).sort((a,b)=>a.v-b.v);
    const gap=Math.max(fs*3.2,Math.min(fs*6,H/(L.length+1)));let y=Math.max(fs*2,(H-gap*(L.length-1))/2);
    for(const c of L){const row=s.sew.find(r=>r.no===c.no);if(!row){y+=gap;continue}const px=x0+c.u*W,py=c.v*H,lx=side?xB+WB+fs*.6:-fs*.6,ta=side?'start':'end';
      const t1=`${row.part||''}`.replace(/（縫い目\d+）/,''),t2=[row.fin&&row.fin!=='—'?row.fin:row.stitch,row.sa&&row.sa!=='—'?`縫い代${row.sa}`:''].filter(Boolean).join('・');
      o+=`<polyline points="${px},${py} ${side?xB+WB:0},${y} ${lx},${y}" fill="none" stroke="#2f6fd6" stroke-width="${fs*.09}"/><circle cx="${px}" cy="${py}" r="${fs*.8}" fill="#2f6fd6"/><text x="${px}" y="${py+fs*.36}" font-size="${fs}" font-weight="700" fill="#fff" text-anchor="middle" font-family="sans-serif">${esc(c.no)}</text>`;
      o+=`<text x="${lx}" y="${y-fs*.3}" font-size="${fs}" font-weight="700" fill="#1a1a1a" text-anchor="${ta}" font-family="sans-serif">${esc(c.no)}. ${esc(t1.slice(0,17))}</text><text x="${lx}" y="${y+fs*1.05}" font-size="${fs*.85}" fill="#333" text-anchor="${ta}" font-family="sans-serif">${esc(t2.slice(0,24))}</text>`;y+=gap}}
  const lab=(x,t)=>`<text x="${x}" y="${H-fs*.4}" font-size="${fs}" text-anchor="middle" fill="#555" font-family="sans-serif">${t}</text>`;
  return `<svg viewBox="${-M} 0 ${WF+(WB?GAP+WB:0)+M*2} ${H}" xmlns="http://www.w3.org/2000/svg" class="sphow"><image href="${uF}" x="0" y="0" width="${WF}" height="${H}"/>${WB?`<image href="${uB}" x="${xB}" y="0" width="${WB}" height="${H}"/>`:''}${o}${lab(WF/2,'前')}${WB?lab(xB+WB/2,'後ろ'):''}</svg>`}
/* サンプル検品：仕様の寸法と、届いたサンプルの実寸・差・判定（許容差の中か） */
function fitTable(){const s=spec(),bi=baseIdx(),sz=sizesOf();if(!s.pom.length)return '<p class="spmut">先に「型紙・3Dから全部取り込む」を押してください。</p>';
  const cell=(r,k)=>{const v=((s.fit||{})[r.code]||{})[k]??'';return `<td><input data-fit="${esc(r.code)}:${k}" value="${esc(v)}"></td>`};
  const jd=(r,k)=>{const a=parseFloat(((s.fit||{})[r.code]||{})[k]),sp=parseFloat((r.v||[])[bi]),t=parseFloat(r.tol)||0;if(!isFinite(a)||!isFinite(sp))return '<td></td><td></td>';const d=a-sp,ok=Math.abs(d)<=t+1e-9;return `<td class="spg">${d>=0?'+':''}${n1(d)}</td><td class="spg" style="color:${ok?'#1b7f3b':'#c0392b'};font-weight:700">${ok?'OK':'NG'}</td>`};
  return `<table class="sptb"><thead><tr><th style="width:40px">記号</th><th style="width:22%">測る所</th><th style="width:58px">仕様 ${esc(sz[bi]||'')}</th><th style="width:44px">±</th><th>1st 実寸</th><th style="width:44px">差</th><th style="width:40px">判定</th><th>2nd 実寸</th><th style="width:44px">差</th><th style="width:40px">判定</th><th style="width:24%">修正指示</th></tr></thead><tbody>${s.pom.map(r=>`<tr><td class="spcd">${esc(r.code)}</td><td>${esc(r.name)}</td><td class="spg">${esc((r.v||[])[bi]??'')}</td><td class="spg">${esc(r.tol)}</td>${cell(r,'a1')}${jd(r,'a1')}${cell(r,'a2')}${jd(r,'a2')}${cell(r,'note')}</tr>`).join('')}</tbody></table>`}

/* ---------- 選ぶ小窓（一覧・カレンダー）と数量の増減 ---------- */
let pop=null;
function closePop(ok=true){if(!pop)return;const p=pop;pop=null;p.el.remove();document.removeEventListener('pointerdown',p.out,true);document.removeEventListener('keydown',p.key,true);removeEventListener('resize',p.rs);if(p.done)p.done(ok)}
function openPop(inp,cls,html,done){closePop();css();const el=document.createElement('div');el.className='sppop '+cls;el.innerHTML=html;document.body.appendChild(el);
  const box=inp.closest('.spv')||inp,place=()=>{const r=box.getBoundingClientRect(),w=el.offsetWidth,h=el.offsetHeight,below=innerHeight-r.bottom-8,y=h<=below||below>=r.top?r.bottom+3:r.top-h-3;el.style.left=Math.max(6,Math.min(r.left,innerWidth-w-6))+'px';el.style.top=Math.max(6,Math.min(y,innerHeight-h-6))+'px'};
  const p={el,inp,done,place,rs:()=>place(),out:e=>{if(!el.contains(e.target)&&!box.contains(e.target))closePop()},key:e=>{if(e.key==='Escape'){e.stopPropagation();closePop(false)}}};
  document.addEventListener('pointerdown',p.out,true);document.addEventListener('keydown',p.key,true);addEventListener('resize',p.rs);pop=p;place();return p}
const fire=inp=>inp.dispatchEvent(new Event('change',{bubbles:true}));
/* 候補の一覧：▼ か欄のクリックで全部、字を打つと絞り込み。自由に書いてもいい */
function openList(inp,q=''){const k=inp.dataset.info,o=OPTS[k];if(!o)return;let gs=typeof o[0]==='string'?[['',o]]:o;
  if(k==='fabric'){const F=PS.cloth.FAB||{},u=[...new Set(fabs().map(P=>(F[P.fabric]||{}).name).filter(Boolean))];if(u.length)gs=[['この型紙で使っている生地',u],...gs]}
  const nz=t=>half(t).toLowerCase().replace(/[\s（）()・]/g,''),w=nz(q);gs=gs.map(([h,L])=>[h,w&&!nz(h).includes(w)?L.filter(t=>nz(t).includes(w)):L]).filter(x=>x[1].length);if(!gs.length){closePop();return}
  const html=gs.map(([h,L])=>`${h?`<h5>${esc(h)}</h5>`:''}${L.map(t=>`<button type="button" data-v="${esc(t)}"${t===inp.value?' class="on"':''}>${esc(t)}</button>`).join('')}`).join('');
  if(pop&&pop.inp===inp&&pop.el.classList.contains('splist')){pop.el.innerHTML=html;pop.place();return}
  const {el}=openPop(inp,'splist',html);el.addEventListener('mousedown',e=>e.preventDefault());el.addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(!b)return;inp.value=b.dataset.v;closePop();fire(inp)});
  const on=el.querySelector('.on');if(on)el.scrollTop=on.offsetTop-el.clientHeight/2}
/* 納期：カレンダーと、年・月・日を回して選ぶドラム。どちらを動かしてももう一方が付いてくる */
const parseD=t=>{const m=/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/.exec(half(t||''));if(!m)return null;const y=+m[1],mo=+m[2]-1,d=new Date(y,mo,+m[3]);return d.getMonth()===mo?d:null};
const fmtD=d=>`${d.getFullYear()}/${String(d.getMonth()+1).padStart(2,'0')}/${String(d.getDate()).padStart(2,'0')}`;
const RH=32;/* ドラムの1段の高さ */
function openCal(inp){const v0=inp.value,now=new Date(),d0=parseD(v0),cur=d0||now;let y=cur.getFullYear(),m=cur.getMonth(),d=cur.getDate(),picked=!!d0;
  const Y0=Math.min(now.getFullYear()-5,y),Y1=Math.max(now.getFullYear()+15,y),YS=Array.from({length:Y1-Y0+1},(_,i)=>Y0+i),dim=()=>new Date(y,m+1,0).getDate();
  const {el}=openPop(inp,'spcal',`<div class="spcA"><div class="spcH"><button type="button" data-mv="-1" aria-label="前の月">‹</button><b></b><button type="button" data-mv="1" aria-label="次の月">›</button></div><div class="spcG"></div></div>
    <div class="spcW"><div class="spcS"></div>${[['y','年'],['m','月'],['d','日']].map(([k,t])=>`<div class="spcR" data-w="${k}" tabindex="0" role="listbox" aria-label="${t}"></div>`).join('')}</div>
    <div class="spcF"><button type="button" data-c="today">今日</button><button type="button" data-c="clear">消す</button><span></span><button type="button" class="ok" data-c="ok">決定</button></div>`,ok=>{if(!ok)inp.value=v0;else if(inp.value!==v0)fire(inp)});
  const R={y:el.querySelector('[data-w=y]'),m:el.querySelector('[data-w=m]'),d:el.querySelector('[data-w=d]')},mk=(L,u)=>L.map(n=>`<div data-n="${n}">${n}${u}</div>`).join('');R.y.innerHTML=mk(YS,'年');R.m.innerHTML=mk([1,2,3,4,5,6,7,8,9,10,11,12],'月');
  const idx=k=>k==='y'?y-Y0:k==='m'?m:d-1,mark=()=>{for(const k in R)[...R[k].children].forEach((c,i)=>c.classList.toggle('on',i===idx(k)))};
  const grid=()=>{el.querySelector('.spcH b').textContent=`${y}年 ${m+1}月`;const f=new Date(y,m,1).getDay();let h=['日','月','火','水','木','金','土'].map((t,i)=>`<i class="w${i}">${t}</i>`).join('')+'<i></i>'.repeat(f);for(let k=1;k<=dim();k++)h+=`<button type="button" data-d="${k}" class="w${(f+k-1)%7}${k===d&&picked?' on':''}${y===now.getFullYear()&&m===now.getMonth()&&k===now.getDate()?' td':''}">${k}</button>`;el.querySelector('.spcG').innerHTML=h};
  /* skip：今まわしているドラムは動かさない */const show=skip=>{const n=dim();d=Math.min(d,n);if(R.d.children.length!==n)R.d.innerHTML=mk(Array.from({length:n},(_,i)=>i+1),'日');grid();mark();for(const k in R)if(k!==skip)R[k].scrollTop=idx(k)*RH};
  const set=(ny,nm,nd,skip)=>{const t=new Date(ny,nm,1);y=Math.max(Y0,Math.min(Y1,t.getFullYear()));m=t.getMonth();d=nd;picked=true;show(skip);inp.value=fmtD(new Date(y,m,d))};
  const spin=(k,i,skip)=>{if(!el.isConnected)return;i=Math.max(0,Math.min(R[k].children.length-1,i));if(i===idx(k)&&picked)return;set(k==='y'?Y0+i:y,k==='m'?i:m,k==='d'?i+1:d,skip)};
  for(const k in R){let acc=0;R[k].addEventListener('scroll',()=>{const i=Math.round(R[k].scrollTop/RH);if(i!==idx(k))spin(k,i,k)});
    R[k].addEventListener('wheel',e=>{e.preventDefault();acc+=e.deltaMode?e.deltaY*RH:e.deltaY;if(Math.abs(acc)<24)return;const n=Math.sign(acc);acc=0;spin(k,idx(k)+n)},{passive:false});
    R[k].addEventListener('keydown',e=>{const n=e.key==='ArrowDown'?1:e.key==='ArrowUp'?-1:0;if(n){e.preventDefault();e.stopPropagation();spin(k,idx(k)+n)}})}
  el.addEventListener('click',e=>{const t=e.target,c=t.closest('[data-c]'),mv=t.closest('[data-mv]'),dd=t.closest('[data-d]'),n=t.closest('[data-n]');
    if(mv)set(y,m+ +mv.dataset.mv,d);else if(dd)set(y,m,+dd.dataset.d);else if(n){const w=n.parentNode;spin(w.dataset.w,[...w.children].indexOf(n))}
    else if(c){const a=c.dataset.c;if(a==='today')set(now.getFullYear(),now.getMonth(),now.getDate());else{if(a==='clear')inp.value='';closePop()}}});
  show()}
/* 予定数量：1つずつ増減（押したままで連続）。「120枚」のように単位が付いていても数字だけ動かす。続けて押した分はまとめて1回で記録する */
const half=t=>String(t??'').replace(/[０-９]/g,c=>String.fromCharCode(c.charCodeAt(0)-65248));
let qtyT=0,qtyV=null;
const flushQty=()=>{clearTimeout(qtyT);if(qtyV==null)return;const v=qtyV;qtyV=null;if(v!==(spec().info.qty??''))commit(s=>{s.info.qty=v})};
const setQty=(inp,v)=>{inp.value=v;inp.setAttribute('value',v);qtyV=v;clearTimeout(qtyT);qtyT=setTimeout(flushQty,400)};
const stepQty=(inp,n)=>{const v=half(inp.value).trim(),m=/\d[\d,]*/.exec(v);if(!m){setQty(inp,String(Math.max(0,n))+v);return}const c=m[0].includes(','),k=Math.max(0,+m[0].replace(/,/g,'')+n);setQty(inp,v.slice(0,m.index)+(c?k.toLocaleString('en-US'):k)+v.slice(m.index+m[0].length))};
function bindPick(el){let rep=0;const stop=()=>{clearTimeout(rep);rep=0};const inpOf=t=>t.closest('.spv').querySelector('input[data-info]');
  el.addEventListener('mousedown',e=>{if(e.target.closest('.spv .spui'))e.preventDefault()});
  el.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-step]');if(!b||e.button)return;const inp=inpOf(b),n=+b.dataset.step,go=()=>{if(!inp.isConnected)return;stepQty(inp,n);rep=setTimeout(go,60)};stop();stepQty(inp,n);rep=setTimeout(go,450)});
  for(const ev of ['pointerup','pointercancel','blur'])addEventListener(ev,stop);
  el.addEventListener('contextmenu',e=>{if(e.target.closest('[data-step]'))e.preventDefault()});
  el.addEventListener('click',e=>{const t=e.target,st=t.closest('[data-step]');if(st){if(e.detail===0)stepQty(inpOf(st),+st.dataset.step);return}
    const b=t.closest('[data-list],[data-cal]');if(b){const inp=inpOf(b);if(pop&&pop.inp===inp){closePop();return}b.dataset.cal?openCal(inp):openList(inp);return}
    if(t.matches('.spv input[data-info]')&&OPTS[t.dataset.info]&&!(pop&&pop.inp===t))openList(t)});
  el.addEventListener('input',e=>{const t=e.target;if(t.dataset.info&&OPTS[t.dataset.info])openList(t,t.value)});
  el.addEventListener('keydown',e=>{const t=e.target;if(t.dataset.info==='qty'&&(e.key==='ArrowUp'||e.key==='ArrowDown')&&!e.isComposing){e.preventDefault();stepQty(t,e.key==='ArrowUp'?1:-1)}
    if(e.key==='Tab'||(e.key==='Enter'&&!e.isComposing&&t.dataset.info))closePop()});
  el.addEventListener('scroll',()=>closePop(),{passive:true})}


/* ---------- 画面 ---------- */
const img=(k,label,big)=>{const u=spec().imgs[k];return `<figure class="spimg${big?' big':''}" data-img="${k}">${u?`<img src="${u}" alt="${esc(label)}">`:`<div class="spph">${esc(label)}<small>上の「取り込む」か、ここに画像をドロップ</small></div>`}<figcaption>${esc(label)}${u?`<button class="spx" data-rm="${k}" title="外す">×</button>`:''}</figcaption></figure>`};
const GEAR=k=>{/* 欄の横に付ける操作ボタン（印刷・PDFには出ない） */
  if(k==='qty')return `<span class="spui spstp"><button type="button" data-step="1" title="1つ増やす（押したままで続けて増える）" aria-label="1つ増やす"></button><button type="button" data-step="-1" title="1つ減らす（押したままで続けて減る）" aria-label="1つ減らす"></button></span>`;
  if(k==='delivery')return `<button type="button" class="spui sparr" data-cal="${k}" title="カレンダーを開く" aria-label="カレンダーを開く">▼</button>`;
  return `<button type="button" class="spui sparr" data-list="${k}" title="一覧から選ぶ" aria-label="一覧から選ぶ">▼</button>`};
const fld=f=>{const s=spec(),v=s.info[f.k]??'',o=OPTS[f.k],num=f.k==='qty',cal=f.k==='delivery',ph=num?'数字を打つか ▲▼':cal?'▼ で日付を選ぶ':o?'選ぶか書く':'';return `<div class="spk"><input class="splab" data-flab="${f.k}" value="${esc(f.label)}" title="項目名（書き換えられます）"><button class="spx" data-fdel="${f.k}" title="この項目を消す">×</button></div><div class="spv"><input data-info="${f.k}" value="${esc(v)}"${num?' inputmode="numeric"':''} autocomplete="off" placeholder="${ph}">${o||num||cal?GEAR(f.k):''}</div>`};
function dls(){let h='';for(const [k,o] of Object.entries(OPTS))if(k.includes('.'))h+=`<datalist id="spdl-${k.replace('.','-')}">${o.map(v=>`<option value="${esc(v)}">`).join('')}</datalist>`;return h}
function tbl(key,cols0,rows,o={}){const s=spec(),H=s.colh[key]||{},X=s.colx[key]||{};let cols=cols0.filter((c,i)=>i===0||!X[c[0]]).map(c=>[c[0],H[c[0]]??c[1],c[2],c[3]]);const xc=(s.xc[key]||[]).map(c=>[c.k,H[c.k]??c.label,null,'']);
  const gi=cols.findIndex(c=>c[0]==='_grade');if(gi>=0)cols.splice(gi,0,...xc);else cols=cols.concat(xc);
  return `<table class="sptb" data-tb="${key}"><thead><tr>${cols.map((c,i)=>`<th${c[2]?` style="width:${c[2]}"`:''}${c[3]?' class="'+c[3]+'"':''}>${/^v\d+$/.test(c[0])||c[0]==='_grade'?esc(c[1]):`<input class="spth" data-colh="${key}:${c[0]}" value="${esc(c[1])}" title="列の名前（書き換えられます）">${i?`<button class="spx spxh" data-coldel="${key}:${c[0]}" title="この列を消す">×</button>`:''}`}</th>`).join('')}<th class="spop"><button class="spx spcadd" data-coladd="${key}" title="列を足す">＋</button></th></tr></thead><tbody>${rows.map((r,i)=>`<tr>${cols.map(([k,,,cl])=>{if(k==='_grade'){const v=(r.v||[]).map(parseFloat);const d=v.length>1&&v.every(isFinite)?v.slice(1).map((x,j)=>x-v[j]):[];const avg=d.length?d.reduce((a,b)=>a+b,0)/d.length:null;return `<td class="spg">${avg==null?'':(avg>=0?'+':'')+n1(avg)}</td>`}
      const v=/^v\d+$/.test(k)&&Array.isArray(r.v)?r.v[+k.slice(1)]:r[k];const dl=OPTS[key+'.'+k]?` list="spdl-${key}-${k}"`:'';return `<td${cl?' class="'+cl+'"':''}><input data-r="${i}" data-c="${k}" value="${esc(v)}"${dl}></td>`}).join('')}<td class="spop"><button class="spx" data-del="${key}:${i}" title="行を削除">×</button></td></tr>`).join('')}</tbody></table><button class="btn spadd" data-add="${key}">＋ 行を追加</button>`}
const area=(k,cls)=>`<textarea class="spnote ${cls||''}" data-txt="${k}">${esc(spec()[k])}</textarea>`;
const PAGES=['表紙・デザイン','寸法指示図（測り方）','寸法指示図（型紙の全寸法）','寸法表・グレーディング','資材（BOM）','裁断指示（パーツ一覧）','縫製仕様','縫製指示図','縫製工程（縫う順番）','ラベル・付属位置','洗濯表示・たたみ・改訂履歴','型紙（サイズ展開）','マーキング（用尺）','サンプル検品・修正指示'];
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

/* 裁断指示（工場の裁断担当がそのまま使えるパーツ一覧）：パーツ名・生地・裁ち枚数（左右・わ）・地の目・縫い代・出来上がり寸法・芯。生地ごとの用尺も */
function cutPage(){const app=A(),st=app.st,g=G(),FAB=(PS.cloth&&PS.cloth.FAB)||{},L=(st.pieces||[]).filter(P=>!P.hidden&&!g.isLine(P));if(!L.length)return'<p class="spmut">パーツがありません</p>';
  const seen=new Set(),rows=[];let no=0;
  for(const P of L){if(seen.has(P.id))continue;seen.add(P.id);
    /* 左右対称（連動）のパーツは 1 行にまとめて「左右 1 組」 */const tw=P.link?L.find(Q=>Q.id===P.link):L.find(Q=>Q.link===P.id);let pair=false;if(tw&&!seen.has(tw.id)){seen.add(tw.id);pair=true}
    if(!pair){const base=(P.name||'').replace(/[（(]?(左|右)[)）]?/g,'');const tw2=L.find(Q=>!seen.has(Q.id)&&Q!==P&&(Q.name||'').replace(/[（(]?(左|右)[)）]?/g,'')===base&&/左|右/.test(Q.name||'')&&/左|右/.test(P.name||''));if(tw2){seen.add(tw2.id);pair=true}}
    const fold=P.foldE&&Object.keys(P.foldE).length>0,b=g.bbox(g.flat(P.pts)),q=Math.max(1,+P.qty||1),n=q*(pair?2:1),saE=P.saE?Object.values(P.saE):[],sa=P.sa??1,saTxt=saE.length?`${sa} cm（一部 ${[...new Set(saE)].join('・')} cm）`:`${sa} cm`;
    const nm=pair?(P.name||'').replace(/[（(]?(左|右)[)）]?/g,'')+'（左右）':P.name;
    rows.push(`<tr><td class="spcd">${++no}</td><td>${esc(nm)}</td><td>${esc((FAB[P.fabric]||{}).name||P.fabric||'表地')}</td><td><b>${n}</b> 枚${pair?'（左右 1 組）':''}${fold?'・わ裁ち':''}</td><td>${g.grainDeg(P)?`${g.grainDeg(P)}°`:'たて地'}</td><td>${saTxt}</td><td>${b.w.toFixed(1)} × ${b.h.toFixed(1)}</td><td>${P.fuse||P.interlining?'芯貼り':''}</td><td>${esc(P.note||'')}</td></tr>`)}
  let mk='';try{const W=PS.marker.width(145),R=PS.pro&&PS.pro.marker?PS.pro.marker(W,{tries:6}):null;if(R&&R.length)mk=`<h4>用尺の目安（有効布幅 ${W} cm・1 着・縫い代込み）</h4><table class="sptb"><tr><th>生地</th><th>用尺</th><th>余裕を見て</th><th>使用率</th></tr>${R.map(m=>m.err?`<tr><td colspan="4">${esc(m.err)}</td></tr>`:`<tr><td>${esc(m.name)}</td><td>${(m.len/100).toFixed(2)} m</td><td>${(Math.ceil((m.len*1.05+10)/10)/10).toFixed(1)} m</td><td>${(m.eff*100).toFixed(0)}%</td></tr>`).join('')}</table>`}catch(e){}
  return `<table class="sptb spcut"><tr><th style="width:34px">No.</th><th>パーツ</th><th>生地</th><th>裁ち枚数</th><th>地の目</th><th>縫い代</th><th>出来上がり寸法 (cm)</th><th>芯</th><th>メモ</th></tr>${rows.join('')}</table>${mk}<h4>裁断の注意</h4>${`<textarea class="spnote sm" data-txt="cutNote">${esc(spec().cutNote||'')}</textarea>`}<p class="spmut">左右対称のパーツは「左右 1 組」です（2 枚重ねで裁つ）。わ＝折り山で裁つ。地の目は矢印の向きです。</p>`}
/* 縫製工程（縫う順番）：縫製の情報からふつうの順番に並べたもの（「縫う順番」で並べ替えて保存した順があればそれ） */
function procPage(){const app=A();let L=[];try{L=(Array.isArray(app.st.sewOrder)&&app.st.sewOrder.length)?app.st.sewOrder:(app.sewOrder?app.sewOrder():[])}catch(e){}
  if(!L.length)return'<p class="spmut">縫製を入れると、縫う順番が自動で出ます。</p>';
  return `<table class="sptb spproc"><tr><th style="width:44px">工程</th><th>作業</th><th>部位</th><th style="width:30%">注意点（工場への指示）</th></tr>${L.map((x,i)=>`<tr><td class="spcd">${i+1}</td><td><b>${esc(x.what)}</b></td><td>${esc(x.detail||'')}${x.len?`（${(+x.len).toFixed(1)} cm）`:''}</td><td><input class="spin" data-txt="procN${i}" value="${esc(spec()['procN'+i]||'')}" placeholder="例：縫い代は前側へ倒す" style="width:100%;border:0;background:transparent"></td></tr>`).join('')}</table><h4>工程の注意点</h4><textarea class="spnote sm" data-txt="procNote">${esc(spec().procNote||'')}</textarea><p class="spmut">順番は 2D の右クリック →「縫う順番…」で変えられます。縫い方は「縫製仕様」、場所は「縫製指示図」の番号を見てください。</p>`}
function markPage(){const W=PS.marker.width(145),R=PS.pro&&PS.pro.marker?PS.pro.marker(W):null;if(!R||!R.length)return'<p class="spmut">パーツがありません</p>';
  return `<p class="spmut">有効布幅 ${W}cm での目安です（縫い代込み）。布幅と並べ方は「用尺」で変えられます。</p><div class="spmk">${R.map(m=>m.err?`<p class="spmut">${esc(m.fab)}：${esc(m.err)}</p>`:`<div><h4>${esc(m.name)}：用尺 ${(m.len/100).toFixed(2)} m（効率 ${Math.round(m.eff*100)}%）</h4>${PS.pro.markerSVG(m)}</div>`).join('')}</div>`}
function draw(){const el=$('#spec');if(!el||!A()||!A().st)return;flushQty();closePop();const s=spec(),I=s.info,sz=sizesOf(),bi=baseIdx();
  const head=(n,t)=>`<header class="sphd"><div class="spbr">${esc(I.brand||'BRAND')}<small>${esc(I.season||'シーズン')}</small></div>
      <div class="spttl"><b>${n+1}. ${esc(t)}</b><small>TECH PACK ／ 仕様書</small></div>
      <table class="sphdt"><tr><th>品番</th><td>${esc(I.style||'—')}</td><th>品名</th><td>${esc(I.name||'—')}</td></tr><tr><th>段階</th><td>${esc(I.status)}</td><th>版</th><td>Rev.${esc(I.rev||'1')}　${esc(I.date)}</td></tr></table></header>`;
  const foot=(n,N)=>`<footer class="spft"><span>社外秘 ・ 無断転載禁止</span><span>寸法の単位：cm</span><span>${n+1} / ${N}</span></footer>`;
  const page=(n,N,t,body)=>`<section class="sppage">${head(n,t)}<div class="spbody">${body}</div>${foot(n,N)}</section>`;
  const cws=(A().st.colorways||[]);
  const p1=`<div class="spcov"><div class="spinfo">${s.flist.map(fld).join('')}<button class="btn spadd spfadd" data-fadd="1">＋ 項目を追加</button></div>
      <div class="spimgs">${img('flatF','前（フラット図）')}${img('flatB','後ろ（フラット図）')}${img('sketch','デザイン画・参考')}</div></div>
    <div class="spcw"><b>カラー</b>${cws.length?cws.map(c=>`<span>${[...new Set(Object.values(c.map).map(v=>v.color))].slice(0,4).map(col=>`<i style="background:${col}"></i>`).join('')}${esc(c.name)}</span>`).join(''):`<span>${[...new Set(fabs().map(P=>P.color))].slice(0,6).map(col=>`<i style="background:${col}"></i>`).join('')}現在の色</span>`}</div>
    <table class="spappr"><tr>${['デザイナー','パタンナー','生産管理','工場','品質（QC）'].map(k=>`<td><div class="spak">${k}</div><input data-appr="${k}" value="${esc(s.appr[k]||'')}" placeholder="署名・日付"></td>`).join('')}</tr></table>`;
  const has3=s.flat3&&s.flat3.F&&s.imgs.flatF&&/^data:image\/png/.test(s.imgs.flatF);
  const p2=has3?`${dimSwitch()}<div class="sp2h">${howSVG('F')}${howSVG('B')}</div>${dimMode()==='code'?howLegend():''}<p class="spmut">3Dで着せた服から描いたハンガーイラストに、寸法表の寸法を矢印で重ねています${sz.length>1?`（基準サイズ ${esc(sz[bi])}）`:''}。幅は平置きで測った半分の寸法（身幅・裾幅など）。HPS＝首の付け根の肩の点、肩先＝袖付けの縫い目の上。</p>`:null;
  const pD=dimPages();
  const p3=`${tbl('pom',[['code','記号','46px','spcd'],['name','測る所','22%'],['how','測り方','20%'],['tol','許容差 ±','58px'],...sz.map((z,i)=>['v'+i,z||'寸法',null,i===bi&&sz.length>1?'spbase':'']),['_grade','ピッチ','52px']],s.pom)}<p class="spmut">${sz.length>1?`色の付いた列が基準サイズ（${esc(sz[bi])}）。ピッチはサイズ間の平均の差です。`:'グレーディングを設定すると、サイズの列が出ます。'}</p>`;
  const p4=tbl('bom',[['place','使う所','16%'],['item','資材','11%'],['material','品名・素材','15%'],['comp','組成','9%'],['supplier','仕入れ先','10%'],['art','品番','8%'],['color','色','9%'],['size','巾・サイズ','8%'],['qty','用尺・数量','7%'],['unit','単位','7%']],s.bom)+'<p class="spmut">生地の用尺は有効巾 145cm・ロス 18% で計算した目安です。マーキング後に確定してください。</p>';
  const p5=tbl('sew',[['no','No.','38px'],['part','縫う所','20%'],['stitch','ステッチ（ISO 4915）','22%'],['fin','縫い代の始末','17%'],['spi','針目','11%'],['sa','縫い代','58px'],['thread','糸','50px'],['note','注意点','']],s.sew)+`<h4>全体の注意点</h4>${area('notes','sm')}`;
  const p6=`<div class="sp2"><div>${tbl('labels',[['item','ラベル・付属','18%'],['place','付ける位置','34%'],['size','大きさ','12%'],['attach','付け方','20%'],['note','メモ','']],s.labels)}</div>${img('label','ラベル・付属の位置（画像）',1)}</div>`;
  const p7=`<div class="sp3"><div><h4>洗濯表示・取り扱い</h4>${area('care')}<h4>たたみ方・包装</h4>${area('pack')}</div><div><h4>改訂履歴</h4>${tbl('rev',[['r','版','46px'],['date','日付','90px'],['what','変更内容',''],['by','担当','70px']],s.rev)}${img('pattern','型紙（全パーツ）',1)}</div></div>`;
  const p8=sizePatSVG(),p9=markPage(),pCut=cutPage(),pProc=procPage();
  const pC=has3?`<div class="spflatw">${callSVG()}</div><p class="spmut">青い番号は「縫製仕様」の No. と同じです。線の決まり：外形＝太線、縫い目・切り替え＝細線、ステッチ＝点線。</p>`:'<p class="spmut">3Dで着せてから「型紙・3Dから全部取り込む」を押すと、縫い方の番号が付きます。</p>';
  const pF=`${fitTable()}<p class="spmut">サンプルを平置きで測って「実寸」に入れると、仕様との差と OK／NG が出ます。</p><h4>フィット・修正のコメント</h4>${area('fitNote','sm')}`;
  const L=[p1,p2,pD,p3,p4,pCut,p5,pC,pProc,p6,p7,p8,p9,pF].flatMap((b,i)=>b==null?[]:(Array.isArray(b)?b:[b]).map((x,k)=>[PAGES[i]+(Array.isArray(b)&&b.length>1?` ${k+1}/${b.length}`:''),x]));
  el.innerHTML=`<div class="spbar"><b>仕様書（テックパック）</b><span class="spsp"></span>
    <label class="btn" style="cursor:pointer" title="ハンガーイラストを左右対称に描く"><input type="checkbox" data-sym${s.flatSym!==false?' checked':''}> 左右対称</label><button class="btn" data-act="pat" title="3Dの服から、イラスト・測り方の図・寸法表・縫製指示図を作ります">型紙・3Dから全部取り込む</button>
    <label class="btn" style="cursor:pointer">デザイン画を追加<input type="file" accept="image/*" data-file="sketch" hidden></label>
    <button class="btn" data-act="print">印刷</button><button class="btn primary" data-act="pdf">PDFで保存</button></div>
  <div class="sppages">${L.map(([t,b],i)=>page(i,L.length,t,b)).join('')}</div>${dls()}`}

/* 3Dの画像のまわりの白い余白を切り落として、服を大きく見せる */
function trim(url){return new Promise(res=>{const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d');g.drawImage(im,0,0);const d=g.getImageData(0,0,c.width,c.height).data;let x0=c.width,y0=c.height,x1=0,y1=0;
  for(let y=0;y<c.height;y+=2)for(let x=0;x<c.width;x+=2){const i=(y*c.width+x)*4;if(d[i]<240||d[i+1]<240||d[i+2]<240){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}}
  if(x1<=x0||y1<=y0)return res(url);const m=Math.round(Math.max(x1-x0,y1-y0)*.04);x0=Math.max(0,x0-m);y0=Math.max(0,y0-m);x1=Math.min(c.width,x1+m);y1=Math.min(c.height,y1+m);const o=document.createElement('canvas');o.width=x1-x0;o.height=y1-y0;const og=o.getContext('2d');og.fillStyle='#fff';og.fillRect(0,0,o.width,o.height);og.drawImage(c,-x0,-y0);res(o.toDataURL('image/jpeg',.9))};im.onerror=()=>res(url);im.src=url})}
async function capture(){const app=A();if(!app.shot3D){X().toast('3Dが準備できていません');return}const u={};for(const k of ['front','back','side'])u[k]=await trim(app.shot3D(k));commit(s=>Object.assign(s.imgs,u));draw();X().toast('3Dの正面・背面・横を取り込みました')}
function fromPattern(){const u=patternURL();const keep=(arr,auto)=>[...auto,...arr.filter(r=>!r.auto)];const S=X()&&X().S;
  let R=null,arts={};try{R=read3D();if(R&&S){const sym=spec().flatSym!==false;arts={F:lineArt('F',S,sym),B:lineArt('B',S,sym)}}}catch(e){console.warn('3D読み取り',e);R=null;arts={}}
  const sew=autoSEW(),f3=arts.F?{F:{w:arts.F.w,h:arts.F.h},B:arts.B?{w:arts.B.w,h:arts.B.h}:null,pom:[],call:[]}:null;
  let pom=R&&R.rows.length>2?R.rows:autoPOM();if(f3&&R){for(const r of R.rows){r.code0=r.code;const L=arts[r.view]||arts.F;if(r.seg&&L)f3.pom.push({code0:r.code,view:arts[r.view]?r.view:'F',a:L.uv(r.seg.a),b:L.uv(r.seg.b)})}try{f3.call=callouts(S,arts,sew)}catch(e){console.warn(e)}}
  pom=pom.map(r=>{const o={...r};delete o.seg;delete o.view;return o});
  const fF=arts.F?arts.F.url:hangerSVG('F'),fB=arts.B?arts.B.url:hangerSVG('B');commit(s=>{if(u)s.imgs.pattern=u;if(fF)s.imgs.flatF=fF;if(fB)s.imgs.flatB=fB;s.flat3=f3;s.pom=keep(s.pom,pom);s.bom=keep(s.bom,autoBOM());s.sew=keep(s.sew,sew);if(!s.labels.some(r=>!r.auto))s.labels=autoLabels();
    if(!s.rev.length)s.rev.push({r:s.info.rev||'1',date:today(),what:'初版',by:s.info.designer||''});
    const gr=A().st.grading;if(gr&&gr.sizes&&!s.info.sizes){s.info.sizes=gr.sizes.join('・');s.info.base=gr.base||''}if(!s.info.fabric){const f=s.bom.find(r=>r.item==='表地');if(f)s.info.fabric=f.material}
    if(!s.info.category&&R)s.info.category={pants:'パンツ',skirt:'スカート',dress:'ワンピース'}[R.kind]||''});
  draw();X().toast(f3?'3Dからイラスト・測り方の図・寸法表・縫製指示図を作りました（自分で書いた行はそのまま）':'型紙から取り込みました。3Dで着せてから押すと、3Dから測ります')}
function readImg(file,k){if(!file||!/^image\//.test(file.type))return;const fr=new FileReader();fr.onload=()=>{const im=new Image();im.onload=()=>{const c=document.createElement('canvas'),sc=Math.min(1,1600/Math.max(im.width,im.height));c.width=im.width*sc;c.height=im.height*sc;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);const u=c.toDataURL('image/jpeg',.88);commit(s=>{s.imgs[k]=u});draw()};im.src=fr.result};fr.readAsDataURL(file)}
/* PDF：入力欄を文字に置き換えた、きれいなページだけのHTMLを作る */
function cleanHTML(){const src=$('#spec .sppages');if(!src)return '';const c=src.cloneNode(true);
  c.querySelectorAll('.spui,.spadd,.spx,.spop,.spph small').forEach(e=>e.remove());
  c.querySelectorAll('input,select,textarea').forEach(e=>{const o=src.querySelector(`[data-info="${e.dataset.info}"]`);const v=e.tagName==='SELECT'?(e.querySelector('option[selected]')||e.options[0]||{}).textContent||'':e.tagName==='TEXTAREA'?e.textContent:e.getAttribute('value')||'';const s=document.createElement(e.tagName==='TEXTAREA'?'div':'span');s.className=e.tagName==='TEXTAREA'?'sptxt':'spval';s.textContent=v;e.replaceWith(s)});
  return c.outerHTML}
async function savePDF(){draw();const body=cleanHTML(),css=CSS+'.sppages{padding:0!important;gap:0!important;display:block!important}.sppage{box-shadow:none!important;margin:0!important;page-break-after:always}.spval,.sptxt{display:block;white-space:pre-wrap}';
  if(window.desktop&&window.desktop.exportPDF){try{const r=await window.desktop.exportPDF(`<svg width="29.7cm" height="21cm" style="display:none"></svg><style>${css}body{margin:0}</style>${body}`);if(r){X().toast('PDFを保存しました：'+r);return}return}catch(e){}}
  document.body.classList.add('printSpec');setTimeout(()=>{window.print();setTimeout(()=>document.body.classList.remove('printSpec'),400)},50)}

function bind(){const el=$('#spec');if(!el||el.__b)return;el.__b=1;bindPick(el);
  el.addEventListener('click',e=>{const t=e.target,a=t.closest('[data-act]');const dm=t.closest('[data-dim]');if(dm){const v=dm.dataset.dim;if(v!==dimMode()){commit(s=>{s.dimMode=v});draw()}return}
    if(a){const k=a.dataset.act;if(k==='cap3d')capture();if(k==='pat')fromPattern();if(k==='pdf')savePDF();if(k==='print'){document.body.classList.add('printSpec');setTimeout(()=>{window.print();setTimeout(()=>document.body.classList.remove('printSpec'),400)},50)}return}
    const ad=t.closest('[data-add]');if(ad){const k=ad.dataset.add,sz=sizesOf();commit(s=>{s[k].push(k==='pom'?{code:code(s.pom.length),name:'',how:'',tol:'0.5',v:sz.map(()=>'')}:k==='rev'?{r:String((+s.info.rev||1)+(s.rev.length?1:0)),date:today(),what:'',by:''}:{no:String(s[k].length+1)})});draw();return}
    const fa=t.closest('[data-fadd]');if(fa){commit(s=>{s.flist.push({k:'f'+Date.now().toString(36),label:'新しい項目'})});draw();return}
    const fd=t.closest('[data-fdel]');if(fd){const k=fd.dataset.fdel;commit(s=>{s.flist=s.flist.filter(f=>f.k!==k)});draw();return}
    const ca=t.closest('[data-coladd]');if(ca){const k=ca.dataset.coladd;commit(s=>{(s.xc[k]=s.xc[k]||[]).push({k:'x'+Date.now().toString(36),label:'新しい列'})});draw();return}
    const cd=t.closest('[data-coldel]');if(cd){const [tb,k]=cd.dataset.coldel.split(':');commit(s=>{if((s.xc[tb]||[]).some(c=>c.k===k))s.xc[tb]=s.xc[tb].filter(c=>c.k!==k);else (s.colx[tb]=s.colx[tb]||{})[k]=1});draw();X().toast('列を消しました。⌘Zで戻す');return}
    const dl=t.closest('[data-del]');if(dl){const [k,i]=dl.dataset.del.split(':');commit(s=>{s[k].splice(+i,1)});draw();return}
    const rm=t.closest('[data-rm]');if(rm){commit(s=>{delete s.imgs[rm.dataset.rm]});draw();return}});
  el.addEventListener('change',e=>{const t=e.target;if(t.dataset.file){readImg(t.files[0],t.dataset.file);return}
    if(t.dataset.info){const k=t.dataset.info;if(k==='qty'){setQty(t,half(t.value).trim());flushQty();return}const v=t.value;commit(s=>{s.info[k]=v});draw();return}
    if(t.dataset.flab){const k=t.dataset.flab,v=t.value;commit(s=>{const f=s.flist.find(f=>f.k===k);if(f)f.label=v});return}
    if(t.dataset.colh){const [tb,k]=t.dataset.colh.split(':'),v=t.value;commit(s=>{(s.colh[tb]=s.colh[tb]||{})[k]=v});return}
    if(t.dataset.fit){const [c,k]=t.dataset.fit.split(':'),v=t.value;commit(s=>{s.fit=s.fit||{};(s.fit[c]=s.fit[c]||{})[k]=v});draw();return}
    if(t.hasAttribute('data-sym')){const v=t.checked;commit(s=>{s.flatSym=v});return}
    if(t.dataset.appr){const k=t.dataset.appr,v=t.value;commit(s=>{s.appr[k]=v});return}
    if(t.dataset.txt){const k=t.dataset.txt,v=t.value;commit(s=>{s[k]=v});return}
    if(t.dataset.r!=null){const tb=t.closest('[data-tb]').dataset.tb,i=+t.dataset.r,c=t.dataset.c,v=t.value;commit(s=>{const r=s[tb][i];if(!r)return;delete r.auto;if(/^v\d+$/.test(c)){r.v=r.v||[];r.v[+c.slice(1)]=v}else r[c]=v});if(tb==='pom')draw()}});
  el.addEventListener('dragover',e=>{if(e.target.closest('[data-img]'))e.preventDefault()});
  el.addEventListener('drop',e=>{const f=e.target.closest('[data-img]');if(!f)return;e.preventDefault();readImg(e.dataTransfer.files[0],f.dataset.img)})}

const CSS2=`.spv{display:flex;align-items:stretch;min-width:0}.spv input{flex:1;min-width:0}.spv .spui{flex:none;border:0;border-left:1px solid #ddd;background:#f3f3f3;color:#444;cursor:pointer;padding:0;touch-action:manipulation;user-select:none;-webkit-user-select:none}.spv .spui:hover{background:#dfe8f8}.spv .sparr{width:24px;font-size:9px}.spv .spstp{width:22px;display:flex;flex-direction:column}.spv .spstp:hover{background:#f3f3f3}.spv .spstp button{flex:1;border:0;background:none;color:inherit;padding:0;cursor:pointer;display:grid;place-items:center}.spv .spstp button:hover{background:#dfe8f8}.spv .spstp button::before{content:'';width:7px;height:4px;background:currentColor;clip-path:polygon(50% 0,100% 100%,0 100%)}.spv .spstp button[data-step='-1']::before{transform:scaleY(-1)}
.sppop{position:fixed;z-index:200;box-sizing:border-box;background:#fff;color:#1a1a1a;border:1px solid #999;border-radius:8px;box-shadow:0 8px 28px rgba(0,0,0,.35);font:13px/1.4 -apple-system,"Hiragino Sans","Noto Sans JP",sans-serif}.sppop button{font:inherit;color:inherit;border:0;background:none;cursor:pointer;touch-action:manipulation}
.splist{width:280px;max-width:calc(100vw - 12px);max-height:min(340px,70vh);overflow:auto;padding:0 0 4px;overscroll-behavior:contain}.splist h5{position:sticky;top:0;margin:0;padding:5px 12px;font-size:11px;font-weight:700;color:#555;background:#eee}.splist button{display:block;width:100%;text-align:left;padding:6px 14px}.splist button:hover{background:#e6eefb}.splist button.on{background:#2f6fd6;color:#fff}
.spcal{padding:10px;display:grid;grid-template-columns:auto auto;gap:8px 14px;max-width:calc(100vw - 12px)}.spcH{display:flex;align-items:center;justify-content:space-between;margin-bottom:4px}.spcH button{width:32px;height:28px;font-size:18px;border-radius:6px}.spcH button:hover,.spcF button:hover{background:#eee}.spcG{display:grid;grid-template-columns:repeat(7,32px);text-align:center}.spcG i{font-style:normal;font-size:10px;color:#777;line-height:20px}.spcG button{height:30px;padding:0;border-radius:50%}.spcG button:hover{background:#e6eefb}.spcG .w0{color:#c0392b}.spcG .w6{color:#2f6fd6}.spcG .td{box-shadow:inset 0 0 0 1px #2f6fd6}.spcG button.on{background:#2f6fd6;color:#fff}
.spcW{position:relative;display:flex;height:160px;align-self:center}.spcS{position:absolute;left:0;right:0;top:64px;height:32px;background:#e6eefb;border-radius:6px}.spcR{position:relative;width:62px;height:160px;box-sizing:border-box;padding:64px 0;overflow-y:auto;scroll-snap-type:y mandatory;overscroll-behavior:contain;scrollbar-width:none;outline:0;-webkit-mask-image:linear-gradient(transparent,#000 35%,#000 65%,transparent);mask-image:linear-gradient(transparent,#000 35%,#000 65%,transparent)}.spcR::-webkit-scrollbar{display:none}.spcR:focus-visible{box-shadow:inset 0 0 0 1px #2f6fd6}.spcR div{height:32px;line-height:32px;text-align:center;scroll-snap-align:center;color:#888;cursor:pointer}.spcR div.on{color:#1a1a1a;font-weight:700}
.spcF{grid-column:1/-1;display:flex;gap:6px;border-top:1px solid #ddd;padding-top:8px}.spcF span{flex:1}.spcF button{padding:5px 14px;border-radius:6px}.spcF .ok{background:#2f6fd6!important;color:#fff}@media(max-width:480px){.spcal{grid-template-columns:auto;justify-items:center}.spcF{width:100%}}
.spdim{display:flex;gap:0;align-items:center;margin:0 0 6px;font-size:11px}.spdim span{margin-right:8px;color:#555}.spdim button{font:inherit;padding:4px 12px;border:1px solid #999;background:#fff;color:#333;cursor:pointer}.spdim button+button{border-left:0}.spdim button.on{background:#1a1a1a;color:#fff}
.spdims{flex:1;min-height:0;display:flex}.spdims .spflatw{min-width:0}.spdims.code{display:grid;grid-template-columns:1fr 264px;grid-template-rows:minmax(0,1fr);gap:8px}.spdleg{min-height:0;overflow:hidden;column-count:2;column-gap:8px;column-fill:auto;font-size:9.5px;line-height:1.45}.spdleg div{display:flex;align-items:baseline;gap:3px;border-bottom:1px solid #eee;break-inside:avoid;white-space:nowrap}.spdleg .spdl1{border-bottom:1px solid #1a1a1a;break-after:avoid;overflow:hidden;margin-top:3px}.spdleg i{font-style:normal;font-weight:700;color:#1f55b5;min-width:22px}.spdleg i.kline{color:#1b7f3b}.spdleg i.kw,.spdleg i.kh{color:#c0392b}.spdleg em{font-style:normal;font-weight:700;margin-left:auto}
.sphleg{display:flex;flex-wrap:wrap;gap:2px 14px;font-size:10px;margin-top:5px}.sphleg b{color:#c0392b;margin-right:4px}
@media print{.spui,.sppop{display:none!important}.spv input::placeholder{color:transparent}}
`+'.sp2h{display:grid;grid-template-columns:1fr 1fr;gap:10px;flex:1;min-height:0}.sphow{width:100%;height:100%;max-height:610px;border:1px solid #ddd;background:#fff}.spflatw .sphow{border:0}.spleg{display:flex;gap:12px;flex-wrap:wrap;font-size:11px;margin:0 0 4px}.spleg i{display:inline-block;width:14px;height:3px;margin-right:4px;vertical-align:middle}.spmk{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px}.spmk svg{max-height:110mm!important}';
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
PS.spec={open(){css();bind();draw()},draw,dimsOf,cleanHTML,CSS,read3D,cut3};
})();
