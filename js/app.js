/* アプリ本体：状態管理・元に戻す・パネル・3Dシーン・つかむ／ピン・ファイル */
(()=>{
const G=PS.G,C=PS.cloth,E=PS.editor,$=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store={get(k,d){try{const v=localStorage.getItem('ps2.'+k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem('ps2.'+k,JSON.stringify(v))}catch(e){}}};
const REC={on:false};/* 3D録画の状態（ツールバーが先に描かれるので最初に作る） */
const toast=m=>{if(window.__noToast)return;const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('on'),1800)};
const COLORS=['#2f4a7a','#1f2a44','#7a2f3c','#c9473d','#3f6b5a','#8a7b5a','#d8cbb0','#f2f0ea','#2b2b2e','#c9a3d4','#e3a72f','#6f8fb0'];
const STYPE={plain:'地縫い（割る）',felled:'折り伏せ縫い',french:'袋縫い',overlock:'ロック始末（片倒し）',bind:'パイピング始末',flat:'フラットシーマ',mfell:'三つ巻き縫い（巻き伏せ）'};
const PRINTS={plain:'無地',stripe:'ストライプ',check:'チェック',gingham:'ギンガム',dot:'ドット',twill:'綾織り'};
/* パーツのカラーラベル（管理用の目印。レイヤーパネルに丸で出る） */const CTAGS=[['','なし'],['#ff5c5c','赤'],['#ffa94d','オレンジ'],['#ffd43b','黄'],['#69db7c','緑'],['#4dabf7','青'],['#b197fc','紫'],['#adb5bd','グレー']];
const TOOLS=[['select','選択','V'],['direct','ダイレクト選択','A'],0,['pen','ペン','P'],['curve','曲率（クリックでなめらかな曲線）','⇧~'],['pencil','鉛筆（ドラッグで自由な線）',''],['rect','長方形','M'],['text','文字（メモ）','T'],0,['sew','縫製','N'],['msew','複数縫製','⇧N'],['joinT','連結ツール（2本の線をつなぐ）',''],['esew','縫い合わせ編集','B'],['zip','ファスナー','⇧X'],['dart','ダーツ','D'],['tuck','タック','⇧T'],['pleat','プリーツ','⇧P'],['knife','展開','K'],['eraser','消しゴム（線を部分的に消す）','⇧E'],0,['iline','内部線','G'],['mkl','製図線（CF・CB・前開き・タック・ダーツ・見返し線・BP など）',''],['gpen','ガイド（ペン）',''],['notch','合印','U'],['button','ボタン（端からの距離と間隔で並べる）','⇧O'],['bhole','ボタンホール（端からの距離と間隔で並べる）',''],['stitch','ステッチ','J'],['print','プリント','Y'],['rotate','回転','R'],['scale','拡大・縮小','S'],['satool','縫い代','E'],0,['eyedrop','スポイト（見た目を写す）','I'],['hand','手のひら','H'],['zoom','ズーム','Z']];
/* 長押しで出てくる仲間のツール（イラストレーターのツールグループと同じ） */
/* イラレと同じ分け方：ペン（ペン・追加・削除・切り替え）／曲線／鉛筆（鉛筆・スムーズ・パス消しゴム）／長方形（長方形・角丸・楕円・多角形・スター）／回転（回転・リフレクト）／拡大・縮小（拡大・縮小・シアー）／消しゴム（消しゴム・はさみ・ナイフ）／スポイト（スポイト・計測…） */
const GROUPS={select:['select','ptrans'],rect:['rect','rrect','ellipse','poly','star'],eyedrop:['eyedrop','measure','lentool','lenlab','arealab','dim'],sew:['sew','fsew','pjoin'],eraser:['eraser','scissors','knifef'],mkl:['mkl','grainT','mke'],iline:['iline','irect','iell','ipoly','trace'],gpen:['gpen','grect','gell'],direct:['direct','seg','lasso','hline'],pen:['pen','aadd','adel','aconv'],pencil:['pencil','smooth','peras'],rotate:['rotate','reflect'],scale:['scale','slant'],notch:['notch','notchN'],button:['button','btnF'],bhole:['bhole','bholeF'],text:['text','cmt','pnum']};
const TOOLX=[['grainT','地の目（布目・バイアス・毛並み）',''],['mke','いせ・わ（いせる・伸ばす・追い込む・わ）',''],['ellipse','楕円','L'],['measure','計測（ドラッグで距離と角度）',''],['pjoin','パターン修正（辺を突き合わせ）',''],['btnF','ボタン自由配置（クリックした所に置く）',''],['bholeF','ボタンホール自由配置（クリックした所に置く）',''],['lentool','レングス（長さを見る・数字で変える）',''],['lenlab','長さラベル（自動で更新）',''],['arealab','面積ラベル（自動で更新）',''],['dim','寸法線',''],['notchN','数値で合印（距離・本数）',''],['slant','スラント（線を水平／垂直に）',''],['hline','ハンドルライン（ハンドルの向きに線）',''],['cmt','矢印コメント',''],['pnum','部品番号',''],['grect','ガイド（長方形）',''],['gell','ガイド（楕円）',''],['fsew','自由縫製（範囲を点で指定）','⇧M'],['ptrans','型紙の変形（まとめて拡大・回転）','⇧A'],['poly','多角形','⇧H'],['trace','トレース（内部線からパーツを作る）','⇧I'],['irect','内部の長方形','⇧G'],['iell','内部の楕円','⇧L'],['ipoly','内部の多角形',''],['seg','セグメント','\\'],['aadd','アンカーポイントの追加（線の分割）','+'],['adel','アンカーポイントの削除','-'],['aconv','アンカーポイントの切り替え','⇧C'],['lasso','なげなわ（自由な形で点を囲んで選ぶ）','Q'],['smooth','スムーズ（なぞって線をなめらかに）',''],['peras','パス消しゴム（なぞった所の線を消す）',''],['rrect','角丸長方形',''],['star','スター',''],['knifef','ナイフ（なぞってパーツを切り分ける）',''],['reflect','リフレクト（反転）','O'],['scissors','はさみ（切る線を描いてパーツを切る）','C']];
const TL=[...TOOLS.filter(Boolean),...TOOLX];
const DEFK={};
const TOOLS3=[['grab','選択・移動','Q'],['move3','3D移動（ギズモ）',''],['rot3','3D回転','E'],['scl3','3D拡大縮小',''],['arr','配置点','A'],['pin','ピン','W'],0,['sew','縫製','N'],['msew','複数縫製','⇧N'],0,['dart','ダーツ','D'],['tuck','タック','T'],['tack','タック止め','K'],['iron','アイロン','I'],['pen3','3Dペン（どこにでも線を描く）','P'],['gfx3','プリントを動かす（3D）','⇧G'],['btn3','付属品を付ける（3D）','B'],['meas3','服の寸法を測る','M'],['pose3','ポーズ（関節をドラッグ）','']];
const TL3=TOOLS3.filter(Boolean);const TOOLS0=TOOLS.slice();{const O=(store.get('opt',{})||{}).tbOrder;if(Array.isArray(O)){const by=new Map(TOOLS.filter(Boolean).map(t=>[t[0],t]));/* 並べ替えたあとに増えたツールは、内部線のとなりに足す */if(!O.includes('mkl')&&O.includes('iline'))O.splice(O.indexOf('iline')+1,0,'mkl');if(!O.includes('bhole'))O.splice(O.includes('button')?O.indexOf('button')+1:O.length,0,'bhole');if(!O.includes('joinT'))O.splice(O.includes('msew')?O.indexOf('msew')+1:O.length,0,'joinT');if(O.filter(Boolean).length===by.size&&O.every(k=>!k||by.has(k)))TOOLS.splice(0,TOOLS.length,...O.map(k=>k?by.get(k):0))}}
TL.forEach(t=>DEFK['2:'+t[0]]=t[2]||'');TL3.forEach(t=>DEFK['3:'+t[0]]=t[2]||'');
/* 自分で決めたキー（'' はキーなし）。⇧⌘⌥⌃ の組み合わせもOK（js/keys.js） */const kv=v=>{v=String(v);return v.length===1?v.toUpperCase():v};const applyKeys=K=>{K=K||{};TL.forEach(t=>{const v=K['2:'+t[0]];t[2]=v!=null?kv(v):DEFK['2:'+t[0]]});TL3.forEach(t=>{const v=K['3:'+t[0]];t[2]=v!=null?kv(v):DEFK['3:'+t[0]]})};applyKeys((store.get('opt',{})||{}).keys);
const HINTS3={pose3:'ポーズ：関節の丸をドラッグで曲げる',gfx3:'プリントを動かす：ロゴや画像をドラッグ。2Dにも反映',meas3:'服の寸法を測る：順にクリックで長さ・C で一周・Esc でやり直し',pen3:'3Dペン：どこにでも描けます。「手描き」「点で描く」「消す」は右上で切り替え。閉じた形は型紙になります',move3:'クリックで選択・矢印か中央の丸で移動（Shiftで1方向）・輪で回転・Altで複製・右クリックで数値入力',btn3:'付属品を付ける：布をクリックでボタンやホック。Alt＋クリックで向かいにボタンホールも付く',rot3:'3D回転：輪をドラッグで回す・布をドラッグで横回転（Shiftで15°ずつ）・右クリックで数値入力',scl3:'3D拡大縮小：四角をドラッグ・中央は縦横同じ・反対側へ引くと反転。型紙も変わります',arr:'布をクリック → 置きたい体の場所をクリック',grab:'右ドラッグ 回転・左ドラッグ 移動・ホイール 拡大・⇧クリック ピン',pin:'布をクリックでピン留め／解除',
  sew:'布のふちを2本クリックで縫う。Shift＋クリックで複数選び、Enter で相手側へ',msew:'複数縫製：線を順にクリック → Enter → 相手側も順にクリック → Enter',
  dart:'布のふちをクリック → 位置・幅・長さを決めてダーツを入れる',tuck:'布のふちをクリック → 位置・幅・長さ・向きを決めてタックを入れる',tack:'布の2か所をクリックで縫い止め（タック止め）',iron:'布をドラッグでアイロンがけ・ブラシの大きさはプロパティ'};
const ICON={"gpen":"<path d=\"M5 19L9 9l6-3-3 6z\"/><path d=\"M14 16h6M17 13v6\" stroke=\"#3fd0ff\"/>","grect":"<rect x=\"4\" y=\"6\" width=\"16\" height=\"12\" stroke=\"#3fd0ff\" stroke-dasharray=\"2.5 1.8\"/>","gell":"<ellipse cx=\"12\" cy=\"12\" rx=\"8\" ry=\"6\" stroke=\"#3fd0ff\" stroke-dasharray=\"2.5 1.8\"/>","gfx3":"<rect x=\"6\" y=\"7\" width=\"9\" height=\"7\" rx=\"1\"/><path d=\"M8 12l2-2 2 2 1-1 2 2\"/><path d=\"M17 15l4 4M21 15v4h-4\"/>","joinT":"<path d=\"M11 5H3v14h7\"/><path d=\"M13 5h8v14h-7\"/><path d=\"M12 4v16\" stroke=\"#ffb84d\" stroke-width=\"2.2\" stroke-dasharray=\"2.5 2\"/><path d=\"M6 12h3.5M18 12h-3.5\"/>","lasso":"<path d=\"M6 15c-3-3-1-9 6-9s8 5 5 8-8 2-9 0\"/><path d=\"M8 14c-1 2 0 5 2 6\"/>","pencil":"<path d=\"M4 20l1-4L16 5l3 3L8 19z\"/><path d=\"M14 7l3 3\"/>","smooth":"<path d=\"M4 20l1-4L16 5l3 3L8 19z\"/><path d=\"M3 9c2-2 4 2 6 0\"/>","peras":"<path d=\"M4 20l1-4L16 5l3 3L8 19z\"/><path d=\"M14 18h6\"/>","eraser":"<path d=\"M9 19l-5-5 9-9 7 7-7 7z\"/><path d=\"M9 19h11M7 11l6 6\"/>","rrect":"<rect x=\"4\" y=\"6\" width=\"16\" height=\"12\" rx=\"4\"/>","star":"<path d=\"M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z\"/>","eyedrop":"<path d=\"M5 19l1-4 8-8 3 3-8 8z\"/><path d=\"M13 6l2-2a2 2 0 013 3l-2 2\"/>","knifef":"<path d=\"M4 20L18 6c2-2 3 0 2 1L7 20z\"/>","fsew":"<path d=\"M4.5 3.5v17M19.5 3.5v17\"/><circle cx=\"4.5\" cy=\"8\" r=\"1.8\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"4.5\" cy=\"16\" r=\"1.8\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"19.5\" cy=\"8\" r=\"1.8\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"19.5\" cy=\"16\" r=\"1.8\" fill=\"currentColor\" stroke=\"none\"/><path d=\"M8 12h8\" stroke-dasharray=\"1.6 1.6\"/>","esew":"<path d=\"M4.5 3.5v17M19.5 3.5v17\"/><path d=\"M8 12h7.5\"/><path d=\"M13 9.5l2.5 2.5-2.5 2.5\"/><circle cx=\"4.5\" cy=\"6\" r=\"1.8\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"19.5\" cy=\"18\" r=\"1.8\" fill=\"currentColor\" stroke=\"none\"/>","ptrans":"<rect x=\"5\" y=\"5\" width=\"12\" height=\"12\" stroke-dasharray=\"2 1.6\"/><rect x=\"3.5\" y=\"3.5\" width=\"3\" height=\"3\" fill=\"currentColor\" stroke=\"none\"/><rect x=\"15.5\" y=\"15.5\" width=\"3\" height=\"3\" fill=\"currentColor\" stroke=\"none\"/><path d=\"M19 7.5a5 5 0 0 1 1.5 4\"/><path d=\"M20.8 9.5l-.3 2.3-2-1\"/>","poly":"<path d=\"M12 3.5l7.4 4.25v8.5L12 20.5l-7.4-4.25v-8.5z\"/>","trace":"<rect x=\"3.5\" y=\"3.5\" width=\"10\" height=\"10\" stroke-dasharray=\"2 1.6\"/><rect x=\"10.5\" y=\"10.5\" width=\"10\" height=\"10\"/><path d=\"M8.5 8.5l5 5\"/>","text":"<path d=\"M5 5.5h14M12 5.5V19M9.5 19h5\"/>","select":"<path d=\"M6 3.5l12 8.2-5.3 1.1 3.2 6.1-2.3 1.2-3.2-6.1L6.4 17.8z\" fill=\"currentColor\" stroke=\"none\"/>",
"direct":"<path d=\"M6 3.5l12 8.2-5.3 1.1 3.2 6.1-2.3 1.2-3.2-6.1L6.4 17.8z\"/>",
"grab":"<path d=\"M5 3.5l10 6.8-4.4.9 2.7 5.1-1.9 1-2.7-5.1L5.4 15.6z\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"18\" cy=\"17.5\" r=\"3\"/><path d=\"M18 14.5v-1.2M21 17.5h1.2\"/>",
"pen":"<path d=\"M12 3l5.2 8.6L14.6 19H9.4l-2.6-7.4z\"/><path d=\"M12 3v7.2\"/><circle cx=\"12\" cy=\"11.6\" r=\"1.3\"/><path d=\"M9.4 21h5.2\"/>",
"curve":"<path d=\"M3.5 18.5C6 8 10.5 6 12.5 12s6 5 8-6.5\"/><rect x=\"2\" y=\"17\" width=\"3\" height=\"3\" rx=\".6\" fill=\"currentColor\" stroke=\"none\"/><rect x=\"11\" y=\"10.5\" width=\"3\" height=\"3\" rx=\"1.5\"/><rect x=\"19\" y=\"4\" width=\"3\" height=\"3\" rx=\".6\" fill=\"currentColor\" stroke=\"none\"/>",
"aadd":"<path d=\"M9 5l4 6.6-2 5.4H7l-2-5.4z\"/><path d=\"M9 5v5\"/><path d=\"M7 19.5h4\"/><path d=\"M18 4v6M15 7h6\"/>",
"adel":"<path d=\"M9 5l4 6.6-2 5.4H7l-2-5.4z\"/><path d=\"M9 5v5\"/><path d=\"M7 19.5h4\"/><path d=\"M15 7h6\"/>",
"aconv":"<path d=\"M4 19.5L12 6l8 13.5\"/><rect x=\"10.3\" y=\"4.3\" width=\"3.4\" height=\"3.4\" rx=\".6\" fill=\"currentColor\" stroke=\"none\"/><path d=\"M7 9.5h10\" stroke-dasharray=\"1.6 1.6\"/>",
"seg":"<path d=\"M6.5 17.5l11-11\"/><rect x=\"3.5\" y=\"16\" width=\"4\" height=\"4\" rx=\".6\" fill=\"currentColor\" stroke=\"none\"/><rect x=\"16.5\" y=\"4\" width=\"4\" height=\"4\" rx=\".6\" fill=\"currentColor\" stroke=\"none\"/>",
"rect":"<rect x=\"4\" y=\"5.5\" width=\"16\" height=\"13\" rx=\"1.2\"/>",
"ellipse":"<ellipse cx=\"12\" cy=\"12\" rx=\"8.5\" ry=\"6.5\"/>",
"sew":"<path d=\"M4.5 3.5v17M19.5 3.5v17\"/><path d=\"M7.5 12h3.2M16.5 12h-3.2\"/><path d=\"M9 9.5l2.5 2.5L9 14.5M15 9.5L12.5 12l2.5 2.5\"/>",
"msew":"<path d=\"M4.5 3.5v17M19.5 3.5v7M19.5 13v7.5\"/><path d=\"M7.5 12h3.2M16.5 12h-3.2\"/><path d=\"M9 9.5l2.5 2.5L9 14.5M15 9.5L12.5 12l2.5 2.5\"/><circle cx=\"19.5\" cy=\"12\" r=\"1\" fill=\"currentColor\" stroke=\"none\"/>",
"zip":"<path d=\"M12 2.5v19\"/><path d=\"M8.5 5h3.5M12 7.5h3.5M8.5 10h3.5M12 12.5h3.5\" /><rect x=\"9.5\" y=\"14.5\" width=\"5\" height=\"6\" rx=\"1.4\"/>",
"dart":"<path d=\"M3.5 5.5h17\"/><path d=\"M8.5 5.5l3.5 13 3.5-13\"/><path d=\"M12 18.5v2\" stroke-dasharray=\"1 1.2\"/>",
"tuck":"<path d=\"M3.5 5.5h17\"/><path d=\"M8 5.5v6.5M13 5.5v6.5\"/><path d=\"M8 12l5-3\" /><path d=\"M3.5 18.5h17\" stroke-dasharray=\"2 1.8\"/>",
"pleat":"<path d=\"M3.5 4.5h17\"/><path d=\"M3.5 8l3.4 11.5L10.3 8l3.4 11.5L17.1 8l3.4 11.5\"/>",
"knife":"<path d=\"M4 20.5h16\"/><path d=\"M12 20.5L6.5 6.5M12 20.5l5.5-14\"/><path d=\"M6.5 6.5c3.5-2.4 7.5-2.4 11 0\"/><path d=\"M12 20.5V9\" stroke-dasharray=\"1.6 1.6\"/>",
"scissors":"<circle cx=\"6.5\" cy=\"17\" r=\"2.7\"/><circle cx=\"17.5\" cy=\"17\" r=\"2.7\"/><path d=\"M8.4 15L18 3.5M15.6 15L6 3.5\"/>",
"iline":"<rect x=\"3.5\" y=\"3.5\" width=\"17\" height=\"17\" rx=\"1.5\"/><path d=\"M7.5 16.5l9-9\" stroke-dasharray=\"2 1.8\"/>",
"irect":"<rect x=\"3.5\" y=\"3.5\" width=\"17\" height=\"17\" rx=\"1.5\"/><rect x=\"8\" y=\"8\" width=\"8\" height=\"8\" stroke-dasharray=\"2 1.6\"/>",
"iell":"<rect x=\"3.5\" y=\"3.5\" width=\"17\" height=\"17\" rx=\"1.5\"/><circle cx=\"12\" cy=\"12\" r=\"4.3\" stroke-dasharray=\"2 1.6\"/>",
"ipoly":"<rect x=\"3.5\" y=\"3.5\" width=\"17\" height=\"17\" rx=\"1.5\"/><path d=\"M12 7.3l4.2 2.4v4.6L12 16.7l-4.2-2.4V9.7z\" stroke-dasharray=\"2 1.6\"/>",
"notch":"<path d=\"M3.5 15.5h17\"/><path d=\"M12 15.5V8.5\"/><path d=\"M3.5 19.5h17\" stroke-dasharray=\"2 1.8\"/>",
"button":"<circle cx=\"14.5\" cy=\"4.8\" r=\"2.6\"/><circle cx=\"14.5\" cy=\"12\" r=\"2.6\"/><circle cx=\"14.5\" cy=\"19.2\" r=\"2.6\"/><path d=\"M6 4.8v14.4M4 4.8h4M4 12h4M4 19.2h4\"/>",
"btnF":"<circle cx=\"12\" cy=\"12\" r=\"8\"/><circle cx=\"10\" cy=\"10\" r=\".9\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"14\" cy=\"10\" r=\".9\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"10\" cy=\"14\" r=\".9\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"14\" cy=\"14\" r=\".9\" fill=\"currentColor\" stroke=\"none\"/>",
"stitch":"<path d=\"M3 15c3-5 6-5 9 0s6 5 9 0\" stroke-dasharray=\"2.2 1.8\"/><path d=\"M3 8.5h18\"/>",
"print":"<rect x=\"3.5\" y=\"4.5\" width=\"17\" height=\"15\" rx=\"1.5\"/><path d=\"M8.5 9h7M12 9v7\"/>",
"rotate":"<path d=\"M19.5 12a7.5 7.5 0 11-2.2-5.3\"/><path d=\"M19.8 3.8v3.6h-3.6\"/>",
"reflect":"<path d=\"M12 3v18\" stroke-dasharray=\"2 1.8\"/><path d=\"M9 7v10L3.5 17z\"/><path d=\"M15 7v10l5.5 0z\" fill=\"currentColor\"/>",
"scale":"<rect x=\"3.5\" y=\"12.5\" width=\"8\" height=\"8\" rx=\"1\"/><path d=\"M3.5 9.5V4.5a1 1 0 011-1h15a1 1 0 011 1v15a1 1 0 01-1 1h-5\" stroke-dasharray=\"2 1.8\"/><path d=\"M13 11l6-6M14.5 5H19v4.5\"/>",
"satool":"<rect x=\"7\" y=\"7\" width=\"10\" height=\"10\" rx=\".8\"/><rect x=\"3.5\" y=\"3.5\" width=\"17\" height=\"17\" rx=\"2\" stroke-dasharray=\"2 1.8\"/>",
"measure":"<path d=\"M3.5 16.5l13-13 4 4-13 13z\"/><path d=\"M7 13l1.8 1.8M10 10l1.8 1.8M13 7l1.8 1.8\"/>",
"hand":"<path d=\"M8 13.5V6.8a1.4 1.4 0 012.8 0v5.2M10.8 11.5V5a1.4 1.4 0 012.8 0v6.5M13.6 11.5V6.5a1.4 1.4 0 012.8 0v6.8M16.4 12V9.3a1.4 1.4 0 012.8 0V14c0 4.3-2.8 7-6.6 7-2.8 0-4.4-1.2-5.8-3.3L4.6 14.4a1.4 1.4 0 012.3-1.6L8 14.3\"/>",
"zoom":"<circle cx=\"10.5\" cy=\"10.5\" r=\"6.5\"/><path d=\"M15.3 15.3l5.2 5.2M10.5 7.8v5.4M7.8 10.5h5.4\"/>",
"rot3":"<path d=\"M19 12a7 7 0 11-2.05-4.95\"/><path d=\"M19.5 4v4h-4\"/><circle cx=\"12\" cy=\"12\" r=\"1.6\" fill=\"currentColor\" stroke=\"none\"/>",
"scl3":"<rect x=\"3.5\" y=\"10.5\" width=\"10\" height=\"10\"/><path d=\"M10 14l10-10M14 4h6v6\"/>",
"btn3":"<circle cx=\"12\" cy=\"12\" r=\"7.5\"/><circle cx=\"10\" cy=\"10\" r=\"1\" fill=\"currentColor\"/><circle cx=\"14\" cy=\"10\" r=\"1\" fill=\"currentColor\"/><circle cx=\"10\" cy=\"14\" r=\"1\" fill=\"currentColor\"/><circle cx=\"14\" cy=\"14\" r=\"1\" fill=\"currentColor\"/>",
"move3":"<path d=\"M12 3v18M3 12h18\"/><path d=\"M9.5 5.5L12 3l2.5 2.5M9.5 18.5L12 21l2.5-2.5M5.5 9.5L3 12l2.5 2.5M18.5 9.5L21 12l-2.5 2.5\"/>",
"pose3":"<circle cx=\"12\" cy=\"4.5\" r=\"2\"/><path d=\"M12 7v7M12 9l-5 3M12 9l5-3.5M12 14l-3.5 6.5M12 14l3 6.5\"/><circle cx=\"7\" cy=\"12\" r=\"1.3\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"15\" cy=\"17.5\" r=\"1.3\" fill=\"currentColor\" stroke=\"none\"/>","arr":"<circle cx=\"12\" cy=\"12\" r=\"7.5\"/><circle cx=\"12\" cy=\"12\" r=\"2.2\" fill=\"currentColor\" stroke=\"none\"/><path d=\"M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3\"/>",
"pin":"<path d=\"M12 21s-6.5-6.2-6.5-11.2a6.5 6.5 0 0113 0C18.5 14.8 12 21 12 21z\"/><circle cx=\"12\" cy=\"9.8\" r=\"2.3\"/>",
"tack":"<path d=\"M5 5l14 14M19 5L5 19\"/><circle cx=\"5\" cy=\"5\" r=\"1.6\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"19\" cy=\"19\" r=\"1.6\" fill=\"currentColor\" stroke=\"none\"/>",
"iron":"<path d=\"M3.5 17.5h17v-2.5a6.5 6.5 0 00-6.5-6.5H8.5\"/><path d=\"M8.5 8.5V6h9\"/><path d=\"M6 20.5h1.5M11 20.5h1.5M16 20.5h1.5\"/>",
"meas3":"<path d=\"M3 16.5L16.5 3 21 7.5 7.5 21z\"/><path d=\"M7 12.5l2 2M9.5 10l1.5 1.5M12 7.5l2 2M14.5 5l1.5 1.5\"/>","pen3":"<path d=\"M14.5 3.5l6 6-9.5 9.5-6.5 1.5 1.5-6.5z\"/><path d=\"M12.5 5.5l6 6\"/><path d=\"M3 21l3.5-3.5\" stroke-dasharray=\"1.4 1.4\"/>"};
Object.assign(ICON,{"mkl":"<path d=\"M6 3v18\"/><path d=\"M13 3v18\" stroke-dasharray=\"5 2 1 2\"/><path d=\"M20.5 8.5a2.5 2.5 0 10 0 5\" stroke=\"#ffd84d\"/>","grainT":"<path d=\"M12 3v18M8.5 6.5L12 3l3.5 3.5M8.5 17.5L12 21l3.5-3.5\"/>","mke":"<path d=\"M3 6h18\"/><path d=\"M4 15c4-6 12-6 16 0\"/><path d=\"M4.5 11.5L7 12l-.5 2.8M19.5 11.5L17 12l.5 2.8\"/>","bhole":"<path d=\"M14.5 2v8M11.5 3.5h6M11.5 8.5h6M14.5 14v8M11.5 15.5h6M11.5 20.5h6\"/><path d=\"M5 6v12M3 6h4M3 18h4\"/>","bholeF":"<path d=\"M12 2.5v19M8.5 6h7M8.5 18h7\"/><circle cx=\"12\" cy=\"12\" r=\"4.2\" stroke-dasharray=\"2 1.6\"/>","pjoin":"<path d=\"M3 5h7l-2 14H3z\"/><path d=\"M21 5h-7l2 14h5z\"/><path d=\"M10.5 5l-2 14\" stroke=\"#ffb84d\" stroke-width=\"2.2\"/><path d=\"M13.5 5l2 14\" stroke=\"#5bc0ff\" stroke-width=\"2.2\"/>","lentool": "<path d=\"M3.5 16.5l13-13 4 4-13 13z\"/><path d=\"M7 13l1.8 1.8M10 10l1.8 1.8\"/><path d=\"M14 20h7M14 18v4M21 18v4\" stroke=\"#ffd84d\"/>", "lenlab": "<path d=\"M3 17h18\"/><path d=\"M3 15v4M21 15v4\"/><rect x=\"7\" y=\"6\" width=\"10\" height=\"6\" rx=\"1.5\" stroke=\"#ffd84d\"/>", "arealab": "<path d=\"M4 5h16v14H4z\" stroke-dasharray=\"2 2\"/><path d=\"M8 13l2.5-5 2.5 5M9 11.5h3M15 9v4\" stroke=\"#ffd84d\"/>", "dim": "<path d=\"M4 6v12M20 6v12\"/><path d=\"M4 12h16M4 12l3-2.2M4 12l3 2.2M20 12l-3-2.2M20 12l-3 2.2\"/>", "notchN": "<path d=\"M3.5 15.5h17\"/><path d=\"M8 15.5v-5M12 15.5v-5M16 15.5v-5\"/><path d=\"M6 6h12\" stroke=\"#ffd84d\" stroke-dasharray=\"1.5 1.5\"/>", "slant": "<path d=\"M4 18L18 6\"/><path d=\"M4 18h16\"/><path d=\"M13 18a9 9 0 0 0-2.5-6\" stroke=\"#ffd84d\"/>", "hline": "<path d=\"M4 18c4-10 12-10 16-2\"/><circle cx=\"10\" cy=\"11\" r=\"1.6\" fill=\"currentColor\"/><path d=\"M10 11L4 7M10 11l6 4\" stroke=\"#3fd0ff\"/>", "cmt": "<path d=\"M4 20l7-7\"/><path d=\"M4 20l1-4 3 3z\" fill=\"currentColor\"/><rect x=\"11\" y=\"4\" width=\"10\" height=\"8\" rx=\"1.5\"/><path d=\"M13.5 7h5M13.5 9.5h3\"/>", "pnum": "<circle cx=\"12\" cy=\"12\" r=\"8\"/><path d=\"M10.5 9l2-1.5V16.5M10 16.5h5\"/>"});
const HINTS={joinT:'連結：辺をクリック → 相手の辺をクリックで1枚に。複数は クリックで足す → Enter → 相手 → Enter',lasso:'なげなわ：囲んだ点を選ぶ（Shiftで追加・Altで外す）',pencil:'鉛筆：ドラッグで自由に描く（始点に戻ると閉じる）',smooth:'スムーズ：線をなぞってなめらかに',peras:'パス消しゴム：なぞった所を消す',eraser:'消しゴム：なぞった所を消して線を分ける（Shift+[ ] で太さ）',rrect:'角丸長方形：ドラッグで描く（↑↓で角の丸さ）',star:'スター：中心からドラッグ（↑↓で角の数）',eyedrop:'スポイト：クリックした物の色・生地・線を写す',knifef:'ナイフ：なぞった形で切る（Altで直線・Alt＋Shiftで45°・囲むとくり抜き）。クリックで点を打って切ることもできます',fsew:'自由縫製：① 始まり → ② 終わり → 相手側も2点クリック（Altで反対回り・Backspaceで戻る・Escでやめる）',esew:'縫い合わせ編集：縫い線をクリック → 端の●で範囲・F で向き反転・S で左右入れ替え・Delete で削除',ptrans:'型紙の変形：パーツをクリック（Shiftで追加）→ □で拡大縮小・角の外側で回転',poly:'多角形：中心からドラッグ（↑↓で角の数・Shiftで向きをそろえる）・クリックで数値入力',trace:'トレース：内部の図形や線で区切った所をクリックで新しいパーツに',text:'文字：クリックでメモを書く（Enterで確定・Shift+Enterで改行）・メモをクリックで編集・V で移動',curve:'カーブ：辺をドラッグで曲げる・Alt＋クリックで角⇔なめらか・何もない所から新しいパーツ',aadd:'辺をクリックしてアンカーポイントを追加',adel:'点をクリックで削除（縫い目は隣の点へ）',aconv:'点をクリックで角⇔なめらか',reflect:'クリックで左右反転・Shift＋クリックで上下反転',scale:'ドラッグで拡大縮小（Shiftで縦横べつ）・クリックで％入力',irect:'パーツの中をドラッグで長方形・クリックで数値入力',iell:'パーツの中をドラッグで円（Shiftで正円）・クリックで数値入力',ipoly:'パーツの中をドラッグで多角形（角の数はプロパティ）',seg:'セグメント：辺をクリックで長さ・分割・ダーツなどを編集。ドラッグで平行移動・Shiftで直角方向・Alt+ドラッグでカーブ',satool:'辺をクリックで縫い代を入力（全部の辺を同じにもできます）',rotate:'ドラッグで回転（Shiftで45°ずつ）・何もない所をクリックで中心を決める・角度はプロパティ',select:'クリックで選択・ドラッグで移動（Shiftで水平／垂直・Altでコピー）・矢印キーで0.1cm（Shiftで1cm）・何もない所をドラッグで範囲選択・Space＋ドラッグで画面移動',
  direct:'点・ハンドル・辺をドラッグで動かす・Alt＋点をドラッグでハンドル・Alt＋クリックで角⇔なめらか・何もない所をドラッグで範囲選択・辺をダブルクリックで点を追加',
  pen:'クリックで角・ドラッグで曲線・Shiftで45°・最初の点をクリックで閉じてパーツに・線の端をクリックで続きを描いてつなぐ・Enter で終わる',
  rect:'ドラッグで長方形（Shiftで正方形・Altで中心から）・クリックで数値入力',ellipse:'ドラッグで楕円（Shiftで正円・Altで中心から）・クリックで数値入力',
  sew:'2本の辺を順にクリックで縫う・Shift＋クリックで1本目を延長',dart:'ダーツ：① 辺をクリック → ② 先の位置をクリック（ホイールか数字＋Enterで幅・Shiftで直角）',
  tuck:'タック：① 辺をクリック → ② 縫い止まりをクリック（ホイールか数字＋Enterで幅・Shiftで直角）',scissors:'はさみ：パーツの外から外まで線を引いて切る。クリックで直線・ドラッグでカーブ・Shiftで45°・Escでやめる。線の上をクリックするとその点で切る',knife:'展開：パーツをクリック → 右か左と量（cm）を決めて全体を広げる。ドラッグで軸の線を引くと切り開き：① 起点から線を引く（Shiftで45°）→ ② 広げる側をクリック → ③ 展開量を数字で入れて Enter（マウスで決めてクリックでも可・Tabで回転／平行）',
  measure:'ドラッグで距離と角度を測る（Shiftで45°）',zip:'2本の辺をクリックでファスナー（開閉はプロパティ）',stitch:'辺か内部線をクリックでステッチ・幅や色はプロパティ',print:'パーツの中をクリックで文字や画像・ドラッグで移動・内容はプロパティ',iline:'パーツの中をドラッグで内部線（Shiftで45°）・縫製・ゴム・折り目に使えます',button:'ボタン：パーツをクリック → 端からの距離・上から・下から・個数を決めて並べる',bhole:'ボタンホール：パーツをクリック → 端からの距離・上から・下から・個数を決めて並べる',btnF:'ボタン自由配置：クリックした所に置く・ドラッグで移動・種類はプロパティ',bholeF:'ボタンホール自由配置：クリックした所に置く・ドラッグで移動・大きさはプロパティ',pleat:'① 範囲の始まり → ② 同じ辺で終わり → ③ 長さと向きをクリック（ホイール＝本数・Shift+ホイール＝幅・Tab＝種類・F＝倒す向き）',notch:'辺をクリックで合印・合印をクリックで位置を調整・Deleteで削除',msew:'辺を何本でもクリック → Enter → 相手側をクリック → Enter で縫う（Escで中止）',hand:'ドラッグで画面を移動（いつでも Space＋ドラッグ）',zoom:'クリックで拡大・Alt＋クリックで縮小・ドラッグで範囲拡大'};
const app={st:null,sel:{type:null},tool:'select',tool3:'grab',multi:null,pending:null,opt:Object.assign({dartW:2.5,dartD:9,tuckW:3,tuckD:6,slashAmt:4,slashMode:'rotate',snap:true,ironR:6,ironK:.5,btnD:1.5,btnKind:'button',stOff:.6,stLen:.4,stColor:'#f2e9d8',stRows:1,prText:'LOGO',prH:4,prW:10,prColor:'#ffffff',pleatN:6,pleatW:3,pleatD:20,nest:true,grW:2,grH:1},(()=>{const o=store.get('opt',{})||{};/* ショートカットは別にも保存しておき、設定が消えても戻せるように */const K=store.get('keys',null);if(K&&typeof K==='object'&&!(o.keys&&Object.keys(o.keys).length))o.keys=K;return o})()),
  body:Object.assign({},PS.body.DEF,{skin:'skin'},store.get('body',{})),sim:Object.assign({h:2.2,seams:true},store.get('sim',{}))};
app.STYPE=STYPE;/* 髪の初期値を変更（メンズ＝ツーブロック・レディース＝ボブ）：前の初期値のままの人だけ切り替える */if(!app.body.hairV2){if(!app.body.hair||app.body.hair==='short')delete app.body.hair;app.body.hairV2=1;store.set('body',app.body)}Object.defineProperty(app,'EFIN',{get:()=>PS.seamfin&&PS.seamfin.EDGE});
const undo=[],redo=[];
const BODYP={f:{name:'女性 M',height:165,inseam:72,shoulder:38,arm:53,neck:34,B:84,W:66,H:90,thigh:52,upperArm:26,form:'f'},
  m:{name:'男性 M',height:172,inseam:78,shoulder:44,arm:57,neck:38,B:92,W:78,H:94,thigh:54,upperArm:29,form:'m'},
  k:{name:'子ども 130',height:130,inseam:56,shoulder:30,arm:42,neck:28,B:64,W:56,H:66,thigh:38,upperArm:19,form:'m'}};
const MEAS=[['height','身長',100,200],['inseam','股下',45,100],['shoulder','肩幅',26,52],['arm','腕の長さ',36,70],['neck','首回り',24,46],['B','バスト',55,130],['W','ウエスト',45,120],['H','ヒップ',60,135],['thigh','太もも回り',30,75],['upperArm','二の腕回り',16,42],['armAngle','腕を開く角度',15,90],['elbow','肘の曲げ',0,100],['armFwd','腕を前に出す',-40,80],['legSpread','脚の開き',0,25]];
app.hint=m=>{const h=$('#hint');h.textContent=m||HINTS[app.tool]||(PS.draft&&PS.draft.HINT[app.tool])||'';/* イラレのステータスバーと同じ：今のツール名を出す */const t=TL.find(t=>t[0]===app.tool),tn=$('#tnm');if(tn)tn.textContent=t?'・'+t[1]:''};
app.select=s=>{if(app._pickEdge&&s&&s.type==='edge'){const f=app._pickEdge;app._pickEdge=null;f(s);app.hint&&app.hint();return}if(app._pickEdge&&s&&s.type!=='edge'&&s.type!=='piece'&&s.type!==null)app._pickEdge=null;app.sel=s;E.render();app.panel();if(app.onSel)app.onSel();/* 選んだパーツの行まで、レイヤー・パーツ一覧を自動でスクロール */const pid=s&&s.p;if(pid)requestAnimationFrame(()=>{for(const r of document.querySelectorAll(`.lyr[data-p="${pid}"],[data-prow="${pid}"]`)){if(!r.offsetParent)continue;const b=r.closest('.lylist,.lyscroll')||r.parentElement;r.scrollIntoView({block:'nearest',inline:'nearest'})}})};
app.clonePiece=(P,dx,dy)=>{const Q=JSON.parse(JSON.stringify(P));delete Q.host;delete Q.pjb;(Q.lines||[]).forEach(l=>delete l.pjb);Q.id=G.uid('pc');G.reId(Q);(Q.lines||[]).forEach(l=>l.id=G.uid('l'));Q.ox+=dx;Q.oy+=dy;return Q};
/* イラレと同じ：数値ダイアログの「プレビュー」。入力中から結果を見せて、キャンセルなら元に戻す */
/* 縫い目の長さを合わせる／いせで合わせる：どちら側を・どの辺で・どう合わせるかを選んでプレビュー */
app.seamFitDlg=(id,mode)=>{const m=app.st.seams.find(x=>x.id===id);if(!m)return;const G=PS.G,L=x=>G.parts(x).reduce((t,q)=>{const Q=piece(q.p),sp=Q&&G.sidePts(Q,q);return t+(sp?G.polyLen(sp):0)},0),la=L(m.a),lb=L(m.b),nm=m.name||('縫製 '+(app.st.seams.indexOf(m)+1));
  const ez=mode==='ease',o=app.opt;app.dialog(`${ez?'いせで合わせる':'長さを合わせる'}：${nm}（A ${app.fmtL(la,1)}・B ${app.fmtL(lb,1)}）`,[
    ['side','変える側',ez?(o.sfSideE||'long'):(o.sfSide||'b'),{b:'B側を変える（Aに合わせる）',a:'A側を変える（Bに合わせる）',long:'長い方を変える',short:'短い方を変える'}],
    ['how','合わせ方',ez?(o.sfHowE||'best'):(o.sfHow||'best'),{best:'いちばんなめらか（自動で選ぶ）',auto:'おまかせ（まずカーブ・無理なら端の点）',end:'端の点を動かす（始まりを基準に固定）',start:'始まりの点を動かす（終わりを基準に固定）',mid:'辺の真ん中を基準に両側へ伸び縮み',curve:'カーブで合わせる（両端は動かない）'}],
    ['edge','使う辺',o.sfEdge||'auto',{auto:'おまかせ',last:'最後の辺',first:'最初の辺',longest:'いちばん長い辺'}],
    ['ease',ez?'いせ量（変える側を何 cm 長く）':'差を残す（何 cm 長くするか・0で同じ）',ez?(o.sfEase??1):0]],v=>{
    if(ez){o.sfSideE=v.side;o.sfHowE=v.how;o.sfEase=+v.ease}else{o.sfSide=v.side;o.sfHow=v.how}o.sfEdge=v.edge;let r=null;
    app.apply(()=>{r=PS.pro.fitSeam(id,{side:v.side,how:v.how,edge:v.edge,ease:+v.ease});return !!(r&&r.ok)});
    if(r&&r.ok)app.hint(`${r.used==='best'?`${r.tried}通りためして「${r.label}」がいちばんなめらかでした。`:''}${r.used==='curve'?'カーブで':r.used==='end'?'終わりの点で':r.used==='start'?'始まりの点で':''}${r.side.toUpperCase()}側を ${app.fmtL(r.len,1)} にしました（もう一方 ${app.fmtL(r.other,1)}）${r.hit?`・ほかの縫い目 ${r.hit} 本の長さも変わりました（端の点が同じため。カーブで合わせると変わりません）`:''}`);else app.hint(r?r.msg:'合わせられません')},{any:true})};
app.pvHook=(d,f,run)=>{const row=document.createElement('div');row.className='row pvrow';row.innerHTML='<label class="pvl"><input type="checkbox" class="pvck"'+(store.get('dlgPv',true)?' checked':'')+'> プレビュー</label>';const btns=f.querySelector('.btns');btns.before(row);const ck=row.querySelector('input');let snap=null,su=0,ssel=null,end=false;
  let refs=null;const fill=(v,top)=>{if(Array.isArray(v))return v.map(x=>fill(x));if(!v||typeof v!=='object')return v;let o=top||(typeof v.id==='string'&&refs.get(v.id));if(o&&!Array.isArray(o)&&typeof o==='object'){for(const k of Object.keys(o))delete o[k];for(const k in v)o[k]=fill(v[k]);return o}const n={};for(const k in v)n[k]=fill(v[k]);return n};
  const restore=()=>{if(snap==null)return;/* 元のオブジェクトをそのまま戻す（ダイアログが持っているパーツの参照が古くならないように） */app.st=fill(JSON.parse(snap),app.st);refs=null;app.sel=ssel;undo.length=su;snap=null;E.render()};/* プレビュー中は後ろのプロパティを描き直さない（数値の窓を出しても後ろの画面が変わらないように） */
  const pv=()=>{if(end)return;/* 閉じる時に欄が値を整えて input を出しても、プレビューをかけ直さない（Enter で決めると2回かかっていた） */restore();if(!ck.checked)return;snap=JSON.stringify(app.st);refs=new Map();{const bad=new Set(),walk=v=>{if(Array.isArray(v)){for(const x of v)walk(x);return}if(!v||typeof v!=='object')return;if(typeof v.id==='string'){if(refs.has(v.id)&&refs.get(v.id)!==v)bad.add(v.id);else refs.set(v.id,v)}for(const k in v)walk(v[k])};walk(app.st);for(const k of bad)refs.delete(k)}su=undo.length;ssel=app.sel;const oc=app.commit;app.commit=()=>{};window.__noToast=1;app.__pvLock=1;try{run()}catch(e){}finally{app.commit=oc;window.__noToast=0;app.__pvLock=0}E.render()};
  f.addEventListener('input',e=>{if(e.target!==ck)pv()});ck.addEventListener('change',()=>{store.set('dlgPv',ck.checked);pv()});
  const mo=new MutationObserver(()=>{if(!d.isConnected){mo.disconnect()}});mo.observe(document.body,{childList:true});setTimeout(pv,0);return{restore,pv,stop:()=>{end=true;restore()}}};
app.dialog=(title,fields,cb,opt0)=>{opt0=opt0||{};/* mem：イラレと同じく、前回 OK した数値を次に出す（ツールのクリックで出る窓・変形の窓など） */const MK=opt0.mem&&('dlgMem.'+opt0.mem),M0=MK?store.get(MK,{}):{},memOn=k=>MK&&M0[k]!=null&&!(opt0.memSkip||[]).includes(k);fields=fields.map(f=>memOn(f[0])&&typeof M0[f[0]]===typeof f[2]&&(!f[3]||f[3][M0[f[0]]]!=null)?[f[0],f[1],M0[f[0]],...f.slice(3)]:f);const memSave=v=>{if(MK)store.set(MK,Object.assign({},M0,v))};const d=document.createElement('div');d.className='dlg';
  d.innerHTML=`<form><h3>${esc(title)}</h3>${fields.map(([k,l,v,opt])=>opt?`<div class="row"><label for="dl-${k}">${esc(l)}</label><select id="dl-${k}" name="${k}">${Object.entries(opt).map(([ov,on])=>`<option value="${ov}"${ov===v?' selected':''}>${esc(on)}</option>`).join('')}</select></div>`:typeof v==='string'?`<div class="row"><label for="dl-${k}">${esc(l)}</label><input type="text" id="dl-${k}" name="${k}" value="${esc(v)}"></div>`:`<div class="row"><label for="dl-${k}">${esc(l)}</label><input type="number" step="0.1" id="dl-${k}" name="${k}" value="${v}"></div>`).join('')}<div class="btns" style="justify-content:flex-end"><button type="button" class="btn" data-x>キャンセル</button>${opt0.copy?'<button type="button" class="btn" data-cp>コピー</button>':''}<button class="btn primary">OK</button></div></form>`;
  document.body.appendChild(d);unitize(d);const f=d.querySelector('form'),close0=()=>d.remove();for(const [k,l,v0,op] of fields)if(!op&&typeof v0==='number'){if(/[(（]°[)）]/.test(l))app.angDial(f.elements[k]);app.sfxRow(f,f.elements[k])}if(f.elements.dx&&f.elements.dy)app.moveLink(f);const TK=f.elements.dx&&f.elements.dy&&fields.length===2?'move':{tfRot:'rotate',tfScale:'scale',sclTool:'scale',tfRefl:'reflect',spread:'spread'}[opt0.mem];const i1=TK&&app.aiTf(f,TK);if(/^(i?shape\.|rrect$)/.test(opt0.mem||''))app.aiChain(f);{const i0=i1||f.querySelector('input');if(i0){i0.focus();i0.select()}else{const s0=f.querySelector('select');if(s0)s0.focus()}}
  const vals=()=>{const v={};for(const [k,,v0,opt] of fields){const el=f.elements[k];/* 単位つきの欄は type=text に変わるので、元の値の型で文字か数字かを決める（「40 cm」が文字のままで OK しても何もできなかった不具合） */if(opt||typeof v0==='string'){v[k]=el.value;continue}v[k]=el.dataset.u?app.parseL(el.value):app.numOf(el);if(v[k]==null||isNaN(v[k]))v[k]=0}return v},ok=v=>opt0.any||fields.every(([k,,,opt])=>opt||v[k]>0);
  const PV=app.pvHook(d,f,()=>{const v=vals();if(ok(v))cb(v)}),close=()=>{PV.stop();close0()};
  d.querySelector('[data-x]').onclick=close;d.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
  if(opt0.copy)d.querySelector('[data-cp]').onclick=()=>{const v=vals();close();if(ok(v)){memSave(v);cb(v,true)}};f.onsubmit=e=>{e.preventDefault();const v=vals();close();if(ok(v)){memSave(v);cb(v)}}};
/* ガイドのペン・長方形・楕円：中身はふつうのペン・長方形・楕円で描いて、できた物をすぐガイドにする（イラレで描いてから ⌘5 と同じ） */
const GBASE={gpen:'pen',grect:'rect',gell:'ellipse'};{let _t=app.tool;Object.defineProperty(app,'tool',{get(){return GBASE[_t]||_t},set(v){_t=v},configurable:true});Object.defineProperty(app,'toolRaw',{get(){return _t},configurable:true})}
/* パーツ名に昔自動で付けていた「（反転）」「（切った片方）」などを外す。1つのパーツにつき1回だけ（nmv が印）なので、あとから自分で入れたカッコは消えない */
const AUTO_NM=/(?:（(?:切った片方|反転|反転コピー|コピー[^（）]*|くり抜き|トレース|対称|回転-?[\d.]+°|オフセット [+-]?[\d.]+|線)）| のコピー)+$/;
function tidyNames(st){for(const P of(st&&st.pieces)||[]){if(P.nmv)continue;P.nmv=1;if(typeof P.name==='string')P.name=P.name.replace(AUTO_NM,'')||P.name}}
app.commit=(snap,rebuild)=>{tidyNames(app.st);if(GBASE[app.toolRaw]&&app.sel&&app.sel.type==='piece'&&!app.__mkG){const P=piece(app.sel.p);if(P&&typeof snap==='string'&&!snap.includes('"'+P.id+'"')){setTimeout(()=>{if(app.sel.type!=='piece'||app.sel.p!==P.id)return;app.__mkG=1;const n=undo.length;try{makeGuide()}finally{app.__mkG=0}if(undo.length===n+1)undo.splice(n,1);{const gs=app.st.guides||[],g=gs[gs.length-1];if(g){app.sel={type:'guide',g:g.id};E.render();app.panel()}}},0)}}syncLinks(E.lkCommit?E.lkCommit(snap):null);folSync();folCap();setTimeout(()=>vis3&&vis3(),0);if(app.queueRecent)app.queueRecent();undo.push(snap);while(undo.length>(+app.opt.undoMax||80))undo.shift();redo.length=0;store.set('st',app.st);E.render();app.panel();if(rebuild!==false)scheduleRebuild();PS.buttons.flipAsk()};
let apN=0;app.apply=fn=>{const snap=JSON.stringify(app.st);if(!apN)G.flipped.clear();/* プレビューで裏返した分は忘れる */apN++;let ok;try{ok=fn()}finally{apN--}if(ok===false)return;app.commit(snap,true)};
function selSeams(){const s=app.sel;if(s.type!=='seam')return[];const ids=new Set([s.s,...(s.more||[])]);return app.st.seams.filter(m=>ids.has(m.id))}
app.addSeam=(a,b,kind)=>{if(a.p===b.p&&a.from===b.from&&a.to===b.to&&!a.line){app.hint('同じ辺どうしは縫えません');return}
  let dropped=0,mirN=0;app.apply(()=>{const s={id:G.uid('s'),a,b,rev:null};if(kind)s.kind=kind;app.st.seams.push(s);if(!kind)dropped=dropOverlaps(s);mirN=kind?0:addMirror(s);app.select({type:'seam',s:s.id});return true});app.hint((mirN?'左右対称のパーツも縫いました。':'')+(dropped?`縫い合わせました。重なっていた古い縫製 ${dropped} 本を置き換えました（⌘Zで戻す）`:'縫い合わせました（続けて選べます）'))};
/* 左右対称の縫製（マーベラスの Symmetric Sewing）：左右対称に連動したパーツを縫うと、反対側も同じように縫う */
const SMC=new WeakMap();function selfMir(P){const key=JSON.stringify(P.pts.map(p=>[p.id,p.x,p.y])),c=SMC.get(P);if(c&&c.k===key)return c.m;const b=G.bbox(G.flat(P.pts)),cx=(b.x0+b.x1)/2,m={};let ok=0;
  for(const p of P.pts){let best=null,bd=.35;for(const q of P.pts){const d=Math.hypot(2*cx-p.x-q.x,p.y-q.y);if(d<bd){bd=d;best=q}}if(best){m[p.id]=best.id;ok++}}
  const r=ok>=P.pts.length*.8?m:null;SMC.set(P,{k:key,m:r});return r}
function mirSide(x,st){let linked=0;const mp=q=>{if(q.line)return null;const P=piece(q.p);if(!P)return null;let Q=P.link?st.pieces.find(o=>o!==P&&o.link===P.link):null,map=null,mir=true;
    if(Q){map=Q.lmap||{};mir=!!P.mir!==!!Q.mir;linked++}else{Q=P;map=selfMir(P);if(!map)return null}
    const f=map[q.from],t=map[q.to];if(!f||!t)return null;const o={...q,p:Q.id};if(mir){o.from=t;o.to=f;o.flip=!q.flip}else{o.from=f;o.to=t}return o};
  const L=G.parts(x).map(mp);if(L.some(v=>!v))return null;return{side:x.list?{...x,list:L}:L[0],linked}}
function addMirror(s){if(app.opt.mirrorSew===false||s.kind)return 0;const st=app.st,A=mirSide(s.a,st),B=mirSide(s.b,st);if(!A||!B||A.linked+B.linked===0)return 0;
  const m={id:G.uid('s'),a:A.side,b:B.side,rev:s.rev,mirOf:s.id};if(s.pucker)m.pucker=s.pucker;if(JSON.stringify([m.a,m.b])===JSON.stringify([s.a,s.b]))return 0;
  if(st.seams.some(o=>o!==s&&!o.kind&&overlaps(o,m)))return 0;st.seams.push(m);return 1}
/* 同じ辺を2回縫うと、布が両方向に引っぱられて着られなくなる。新しく縫った辺と半分以上重なる古い縫製（普通の縫い合わせだけ）は外す */
function seamPts(x){const out=[];for(const q of G.parts(x)){if(q.line)continue;const P=piece(q.p),sp=P&&G.sidePts(P,q);if(sp&&sp.length>1)for(const t of G.sample(sp,9))out.push({P,x:t.x,y:t.y})}return out}
function overlaps(s1,s2){const A=[...seamPts(s1.a),...seamPts(s1.b)];if(!A.length)return false;let hit=0;for(const sd of [s2.a,s2.b])for(const q of G.parts(sd)){if(q.line)continue;const P=piece(q.p),sp=P&&G.sidePts(P,q);if(!sp)continue;for(const t of A){if(t.P!==P)continue;for(let k=0;k<sp.length-1;k++){if(G.proj(sp[k],sp[k+1],t.x,t.y).d<.3){hit++;break}}}}return hit>=A.length*.5}
function dropOverlaps(ns){const old=app.st.seams.filter(m=>m!==ns&&!m.kind&&overlaps(m,ns));if(old.length)app.st.seams=app.st.seams.filter(m=>!old.includes(m));return old.length}
app.dupSeams=()=>{const L=app.st.seams.filter(m=>!m.kind),out=[];for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++)if(overlaps(L[i],L[j])||overlaps(L[j],L[i]))out.push([L[i],L[j]]);return out};
const piece=id=>app.st.pieces.find(p=>p.id===id);
/* 左右対称の連動：選択中のパーツの形を相方へ写す */
function syncLinks(more){const did=new Set();for(const id of [app.sel.p,...(more||[])]){const P=piece(id);if(P&&P.link&&!did.has(P.link)){did.add(P.link);syncLink1(P)}}}
function syncLink1(P){for(const Q of app.st.pieces)if(Q!==P&&Q.link===P.link){Q.lmap=Q.lmap||{};G.linkSync(P,Q);P.lmap=P.lmap||{};for(const k in Q.lmap)P.lmap[Q.lmap[k]]=k}}
/* シミュレーションには布のパーツだけを渡す。線（内部線オブジェクト）は、その下にあるパーツの内部線（折り目など）として渡す */
const simState=()=>{const R=simState0();return{...R,pieces:R.pieces.filter(P=>!(G.isLine(P)&&P.no3d)).map(P=>P.lines&&P.lines.some(l=>l.no3d)?{...P,lines:P.lines.filter(l=>!l.no3d)}:P)}};
const simState0=()=>{const gr=app.st.grading,TL0=new Set((app.st.layers||[]).filter(L=>L.template).map(L=>L.id)),src=TL0.size?app.st.pieces.filter(P=>!TL0.has(P.lyr)):app.st.pieces;const ps=(!gr||gr.active===gr.base)?src:src.map(P=>G.graded(P,gr.active));if(!src.some(G.isLine))return ps===app.st.pieces?app.st:{...app.st,pieces:ps};
  const fab=ps.filter(P=>!G.isLine(P)&&P.pts&&P.pts.length>2).map(P=>P),out=new Map();
  for(const O of ps){if(!G.isLine(O)||O.hidden||O.no3d||!O.pts||O.pts.length<2)continue;const F=G.fl(O).map(q=>({x:q.x+O.ox,y:q.y+O.oy}));if(F.length<2)continue;const m=F[Math.floor(F.length/2)];
    let host=null;for(let k=fab.length-1;k>=0;k--){const H=fab[k];if(G.inside(G.flat(H.pts),m.x-H.ox,m.y-H.oy)){host=H;break}}if(!host)continue;
    let H=out.get(host.id);if(!H){H={...host,lines:[...(host.lines||[])]};out.set(host.id,H)}
    for(let i=0;i<F.length-1;i++)H.lines.push({id:O.id+'_'+i,kind:'internal',fold:O.fold||0,foldK:O.foldK,a:{x:F[i].x-host.ox,y:F[i].y-host.oy},b:{x:F[i+1].x-host.ox,y:F[i+1].y-host.oy}})}
  return{...app.st,pieces:fab.map(P=>out.get(P.id)||P)}};
const sameSide=(a,b)=>a.p===b.p&&(a.line?a.line===b.line:(a.from===b.from&&a.to===b.to));
/* 縫製：1本目 → 2本目（2D・3D共通） */
app.sewClick=(side,extend,kind)=>{const pd=app.pending;
  if(pd&&extend&&pd.p===side.p&&!pd.line&&!side.line){if(side.from===pd.to)pd.to=side.to;else if(side.to===pd.from)pd.from=side.from;E.render();return}
  if(!pd){app.pending=side;E.render();app.hint('もう一方の線をクリック');return}
  app.pending=null;app.addSeam(pd,side,kind)};
/* 複数縫製：A側の線を何本でも → Enter → B側の線を何本でも → Enter */
/* 複数縫製の向き：同じパーツで続けてクリックした線は、クリックした順に一続き（前の線の終わり→次の線の始まり）になるよう向きを決める。
   端がぴったり一致しなくても一番近いつながり方を選ぶ（マーベラスと同じく、最初にクリックした線から順に縫う） */
function chainFlip(L){const d=(u,v)=>Math.hypot(u.x-v.x,u.y-v.y);let i=0;while(i<L.length){let j=i;const P=piece(L[i].p);while(j+1<L.length&&piece(L[j+1].p)===P)j++;
    if(P&&j>i){const S=[];for(let k=i;k<=j;k++){const o=G._sidePts(P,L[k]);S.push(o&&o.length>1?[o[0],o[o.length-1]]:null)}
      if(S.every(Boolean)){const n=j-i+1,cost=[[0,0]],from=[[0,0]];/* f=0:そのまま（始→終） f=1:逆向き */const en=(k,f)=>f?S[k][0]:S[k][1],stt=(k,f)=>f?S[k][1]:S[k][0];
        for(let k=1;k<n;k++){cost[k]=[0,0];from[k]=[0,0];for(const f of [0,1]){let bc=1e9,bf=0;for(const g of [0,1]){const c=cost[k-1][g]+d(en(k-1,g),stt(k,f));if(c<bc){bc=c;bf=g}}cost[k][f]=bc;from[k][f]=bf}}
        let f=cost[n-1][0]<=cost[n-1][1]?0:1;for(let k=n-1;k>=0;k--){L[i+k].flip=!!f;f=from[k][f]}}}
    i=j+1}}
app.multiAdd=side=>{const m=app.multi||(app.multi={a:[],b:[],stage:'a'});/* 相手側をまだ選んでない時に1組目の最後の線をもう一度押したら、1組目に戻ってその線を取り消す */if(m.stage==='b'&&!m.b.length&&m.a.length&&sameSide(m.a[m.a.length-1],side)){m.stage='a'}const L=m[m.stage],i=L.findIndex(x=>sameSide(x,side));
  if(i>=0)L.splice(i,1);else{L.push(side);
    /* つながった辺を続けてクリックしたら、クリックした順に一続きで縫う（1本ずつのクリック位置で向きが逆にならない） */
    chainFlip(L)}
  E.render();
  app.hint(m.stage==='a'?`1組目：${m.a.length}本選択中。Enterで相手側へ（Escで中止）`:`2組目：${m.b.length}本選択中。Enterで縫う（Escで中止）`)};
app.multiNext=()=>{const m=app.multi;if(!m)return false;
  if(m.stage==='a'){if(!m.a.length){app.hint('縫う線をクリック');return true}m.stage='b';app.hint('相手側の線をクリック → Enter');E.render();return true}
  if(!m.b.length){app.hint('相手側の線をクリック');return true}
  const pack=L=>L.length===1?L[0]:{list:L};app.multi=null;let dropped=0,mirN=0;app.apply(()=>{const man=[...m.a,...m.b].some(x=>'flip' in x||x.ord),s={id:G.uid('s'),a:pack(m.a),b:pack(m.b),rev:man?false:null};app.st.seams.push(s);dropped=dropOverlaps(s);mirN=addMirror(s);app.select({type:'seam',s:s.id});return true});app.hint((mirN?'左右対称のパーツも縫いました。':'')+(dropped?`まとめて縫いました。重なっていた古い縫製 ${dropped} 本を置き換えました（⌘Zで戻す）`:'複数の線を縫い合わせました'));return true};
/* 以前の内部線（パーツの中の線分）を、イラレと同じ「普通の線」オブジェクトに変える。縫製・ゴム・ストップで使っている線はそのまま */
function liftLines(st){if(!st||!st.pieces)return;const used=new Set();for(const m of st.seams||[])for(const x of [m.a,m.b])for(const q of G.parts(x))if(q.line)used.add(q.line);
  for(const P of st.pieces)for(const k of Object.keys(P.elastic||{}).concat(Object.keys(P.stopE||{})))used.add(k);
  const out=[];for(const P of st.pieces){out.push(P);if(G.isLine(P)||!(P.lines||[]).length)continue;const keep=[],objs=[];let cur=null;
    for(const L of P.lines){if(used.has(L.id)||(L.kind&&L.kind!=='internal')){keep.push(L);cur=null;continue}
      const same=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)<.01;if(cur&&cur.path&&cur.path===L.path&&same(cur.pts[cur.pts.length-1],L.a)){cur.pts.push(G.P(L.b.x,L.b.y));continue}
      cur={path:L.path,fold:L.fold,pts:[G.P(L.a.x,L.a.y),G.P(L.b.x,L.b.y)]};objs.push(cur)}
    if(!objs.length)continue;P.lines=keep;const gid=P.grp||null;
    objs.forEach((o,i)=>{let pts=o.pts,open=true;if(pts.length>3&&Math.hypot(pts[0].x-pts[pts.length-1].x,pts[0].y-pts[pts.length-1].y)<.01){pts=pts.slice(0,-1);open=false}
      const O=PS.newPiece('内部線'+(objs.length>1?' '+(i+1):''),[],{kind:'line',fabric:null,color:'none',ox:P.ox,oy:P.oy,lyr:P.lyr});if(gid)O.grp=gid;delete O.lines;O.pts=pts;if(open)O.open=true;if(o.fold)O.fold=o.fold;out.push(O)})}
  st.pieces=out;
  /* 前の版で自動で作った「パーツ名のグループ（パーツ1つ＋線だけ）」はほどいて、並列のパスに戻す */
  const gn=st.grpNames||{},by={};for(const P of out)if(P.grp)(by[P.grp]=by[P.grp]||[]).push(P);for(const [g,L] of Object.entries(by)){const body=L.filter(P=>!G.isLine(P));if(body.length===1&&L.length>1&&gn[g]===body[0].name){for(const P of L)delete P.grp;delete gn[g]}}}
const selIds=()=>{const s=app.sel;return s.type==='piece'?[s.p,...(s.multi||[])]:s.p&&['point','edge'].includes(s.type)?[s.p]:[]};
/* ⌘J 連結：オープンパス2本の端どうし（Aで選んだ2つの端点、または線2本）をつなぐ。1本の両端なら閉じる */
/* 連結（イラレの ⌘J と同じ考え方）：Shift で選んだ2本の辺（または辺の両端の点）どうしを突き合わせて、2つのパーツを1枚に合体 */
app.joinEdges=(say)=>{const s=app.sel;let ea=null,eb=null;
  if(s.type==='edge'&&(s.more||[]).length===1){ea={p:s.p,i:s.i};eb={p:s.more[0].p,i:s.more[0].i}}
  else if(s.type==='point'){const by={};for(const m of [{p:s.p,i:s.i},...(s.more||[])])(by[m.p]||(by[m.p]=[])).push(m.i);const ks=Object.keys(by);
    if(ks.length===2&&ks.every(k=>by[k].length===2)){const ed=k=>{const P=piece(k),n=P.pts.length,[a,b]=by[k].slice().sort((x,y)=>x-y);if(b-a===1)return{p:k,i:a};if(a===0&&b===n-1)return{p:k,i:b};return null};ea=ed(ks[0]);eb=ed(ks[1])}}
  if(!ea||!eb||ea.p===eb.p){if(say)app.joinStart(s.type==='edge'&&!(s.more||[]).length?s:null);return false}
  const A0=piece(ea.p),B0=piece(eb.p);if(!A0||!B0||A0.pts.length<3||B0.pts.length<3){if(say)toast('直線1本はつなげません。端の点を2つ選んで ⌘J を押してください');return false}
  return app.joinSides(G.edgeSide(A0,ea.i),G.edgeSide(B0,eb.i))};
/* 辺でつなぐ前の下ごしらえ：開いたパーツ（はさみで切った物など）は閉じる。始点と終点が同じ位置なら1つの点にまとめ、終点を指していた縫い目なども付け替える。返り値は {まとめて消えた点の id: 残した点の id} */
const closeForJoin=P=>{const map={};if(!P.open)return map;delete P.open;const a=P.pts[0],b=P.pts[P.pts.length-1];if(P.pts.length<4||Math.hypot(a.x-b.x,a.y-b.y)>=.01)return map;
  P.pts.pop();if(b.hi)a.hi=b.hi;else delete a.hi;map[b.id]=a.id;const re=o=>JSON.parse(JSON.stringify(o).split('"'+b.id+'"').join('"'+a.id+'"'));
  app.st.seams=re(app.st.seams);for(const k of Object.keys(P))if(k!=='pts'&&P[k]&&typeof P[k]==='object')P[k]=re(P[k]);return map};
/* 連結ツールに切り替える。辺を1本選んでいれば、それを1本目にする */
app.joinStart=s=>{setTool('joinT');if(!(s&&PS.draft.jnStart(s.p,s.i)))toast('連結：つなぐ辺（線）→ 相手の辺をクリック')};
/* 2枚のパーツを、辺（続いた何本かの辺でもよい：{p,from,to}）どうしでくっつけて1枚に合体。1枚目は動かない */
/* o.end：2枚目のどちらの端（from／to）を合わせるか。o.step：長さが違う時、余った分を段として残す（連結ツール） */
app.joinSides=(sa,sb,o)=>{const A0=piece(sa.p),B0=piece(sb.p);if(!A0||!B0||A0===B0||A0.pts.length<3||B0.pts.length<3)return false;
  const snap=JSON.stringify(app.st),ends=(s,m)=>({...s,from:m[s.from]||s.from,to:m[s.to]||s.to});sa=ends(sa,closeForJoin(A0));sb=ends(sb,closeForJoin(B0));
  /* 線とパーツをつないだ物はパーツ、線どうしなら閉じた線のまま */if(G.isLine(A0)&&!G.isLine(B0)){delete A0.kind;delete A0.no3d;A0.color=B0.color;A0.fabric=B0.fabric;A0.flat3=true;A0.fresh3=1}for(const P of [A0,B0])delete P.host;
  const okS=m=>[m.a,m.b].every(x=>G.parts(x).every(q=>{if(q.line)return true;const P=piece(q.p);return!!P&&G.idx(P,q.from)>=0&&G.idx(P,q.to)>=0})),good=new Set(app.st.seams.filter(okS).map(m=>m.id));
  const sel0=app.sel,oa=app.apply,tmp={id:G.uid('s'),a:sa,b:sb};let did=false;
  app.apply=fn=>{if(fn()!==false)did=true};try{app.st.seams.unshift(tmp);app.sel={type:'piece',p:A0.id,multi:[B0.id]};app.joinPieces(o)}finally{app.apply=oa}
  if(did){/* つないで無くなった点を使っていた縫い目は外す */app.st.seams=app.st.seams.filter(m=>m.id!==tmp.id&&(!good.has(m.id)||okS(m)));app.commit(snap,true);toast('1枚に合体しました（⌘Zで戻す）');return true}
  app.st=JSON.parse(snap);app.sel=sel0;E.render();return false};
/* ---- つながって閉じた線をパーツ（布）にする ---- */
/* 閉じた形の線を、その場でパーツに変える。辺を消して線になったパーツなら、元の生地と色に戻る */
app.lineToPiece=P=>{if(!P||P.pts.length<3)return false;const n=P.pts.length,a=P.pts[0],b=P.pts[n-1];
  if(n>3&&Math.hypot(a.x-b.x,a.y-b.y)<.05){/* 始点と終点が同じ位置なら1つの点にまとめる */if(b.hi){a.hi=b.hi;a.smooth=false}else delete a.hi;P.pts.pop()}
  delete P.open;if(!G.isLine(P))return true;const w=P.was,old=w||Array.isArray(P.lines);delete P.kind;delete P.host;delete P.no3d;delete P.was;delete P.lfill;
  P.fabric=(w&&w.fabric)||P.fabric||'cotton';P.color=(w&&w.color)||(P.color&&P.color!=='none'?P.color:'#5a7b8a');if(!P.lines)P.lines=[];P.flat3=true;P.fresh3=1;
  if(!old){if(/^(線|内部線)( ?\d+)?$/.test(P.name||''))P.name='パーツ'+app.st.pieces.length;const m=G.bbox(G.flat(P.pts));for(const p of P.pts){p.x-=m.x0;p.y-=m.y0}P.ox+=m.x0;P.oy+=m.y0}return true};
const wasPiece=P=>!G.isLine(P)||!!P.was||Array.isArray(P.lines),openPath=P=>!!P&&P.open&&!P.hidden&&!P.locked&&P.pts.length>1;
/* P から端どうし（tol cm 以内）をたどって、ひと回りして閉じる線の並びを探す。[{P,rev}…]／なければ null */
app.findLoop=(P,tol)=>{if(!openPath(P))return null;const at=(Q,e)=>{const p=Q.pts[e?Q.pts.length-1:0];return{x:p.x+Q.ox,y:p.y+Q.oy}},d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),L=app.st.pieces.filter(Q=>Q!==P&&openPath(Q)),s0=at(P,0);
  const big=ch=>Math.abs(G.area(loopPts(ch)))>.5;let left=4000;
  const go=(ch,end,max)=>{if(--left<0)return null;if(d(end,s0)<tol&&big(ch))return ch;if(ch.length>=max)return null;
    const N=[];for(const Q of L)if(!ch.some(c=>c.P===Q))for(const rev of [false,true]){const g=d(at(Q,rev),end);if(g<tol)N.push({Q,rev,g})}N.sort((a,b)=>a.g-b.g);
    for(const x of N){const r=go([...ch,{P:x.Q,rev:x.rev}],at(x.Q,!x.rev),max);if(r)return r}return null};
  for(let m=1;m<=Math.min(12,L.length+1);m++){const r=go([{P,rev:false}],at(P,1),m);if(r)return r}return null};
const flipPts=L=>L.reverse().map(p=>{const q={...p};delete q.hi;delete q.ho;if(p.ho)q.hi=p.ho;if(p.hi)q.ho=p.hi;return q});
const loopPts=ch=>ch.flatMap(({P,rev})=>{const F=G.flat(P.pts,true).map(p=>({x:p.x+P.ox,y:p.y+P.oy}));return rev?F.reverse():F});
/* 見つけた並びを1つの閉じたパーツにまとめる（app.apply の中で使う）。元がパーツだった物を土台にして、名前・縫い代・点の id を残す */
app.weldLoop=ch=>{const rank=P=>!G.isLine(P)?3:P.was?2:Array.isArray(P.lines)?1:0,k=ch.reduce((b,c,i)=>rank(c.P)>rank(ch[b].P)?i:b,0);ch=[...ch.slice(k),...ch.slice(0,k)];
  if(ch[0].rev)ch=[ch[0],...ch.slice(1).reverse()].map(c=>({P:c.P,rev:!c.rev}));const B=ch[0].P;let out=[];
  for(const c of ch){let L=c.P.pts.map(p=>({...p,x:p.x+c.P.ox-B.ox,y:p.y+c.P.oy-B.oy}));if(c.rev)L=flipPts(L);if(out.length){const pa=out[out.length-1],pb=L.shift();delete pa.ho;if(pb.ho)pa.ho=pb.ho;if(pa.hi||pa.ho)pa.smooth=false}out.push(...L)}
  /* 最後の点は最初の点と同じ所 */const z=out.pop(),a=out[0];delete a.hi;if(z.hi)a.hi=z.hi;if(ch.length>1&&(a.hi||a.ho))a.smooth=false;B.pts=out;
  const gone=new Set(ch.slice(1).map(c=>c.P.id));if(gone.size){app.st.pieces=app.st.pieces.filter(P=>!gone.has(P.id));app.st.seams=app.st.seams.filter(m=>![m.a,m.b].some(x=>G.parts(x).some(q=>gone.has(q.p))))}
  app.lineToPiece(B);app.sel={type:'piece',p:B.id};return B};
/* 線を描いたあと：穴の空いたパーツ（辺を消して線になった物）とつながって閉じたら、パーツに戻す（app.apply の中で使う） */
app.healLoop=P=>{const ch=app.findLoop(P,.05);return ch&&ch.some(c=>wasPiece(c.P))?app.weldLoop(ch):null};
/* 右クリック「パーツにする」：端が合っている線はまとめて1枚に。閉じていない線は、始点と終点をまっすぐ結ぶ */
app.makePiece=ids=>{let n=0,bad=0;const out=[];app.apply(()=>{for(const id of ids){const P=piece(id);if(!P||P.locked||!(G.isLine(P)||P.open))continue;const ch=app.findLoop(P,.5);if(ch){out.push(app.weldLoop(ch).id);n++}else if(P.pts.length>2&&app.lineToPiece(P)){out.push(P.id);n++}else bad++}
    if(n)app.sel={type:'piece',p:out[0],multi:out.slice(1)};return n>0});toast(n?`パーツにしました${n>1?`（${n}枚）`:''}`:bad?'線の端がつながっていないので、パーツにできません。ペンツールで端どうしをつないでください':'パーツにできる線がありません')};
app.joinPaths=()=>{const s=app.sel;let A=null,B=null,ia=null,ib=null;
  if(s.type==='point'&&(s.more||[]).length===1){A=piece(s.p);ia=s.i;B=piece(s.more[0].p);ib=s.more[0].i}
  else if(s.type==='piece'&&(s.multi||[]).length===1){A=piece(s.p);B=piece(s.multi[0])}
  else if(s.type==='piece'&&!(s.multi||[]).length){A=piece(s.p);B=A}
  if(!A||!B||!A.open||!B.open)return false;if(s.type==='point'&&(ia===ib&&A===B||!([0,A.pts.length-1].includes(ia)&&[0,B.pts.length-1].includes(ib))))return false;
  if(A===B){let pc1=false;app.apply(()=>{pc1=app.lineToPiece(A);if(!pc1)delete A.open;return true});toast(pc1?'つながって閉じたので、パーツにしました':'パスを閉じました');return true}
  const W=(P,p)=>({x:p.x+P.ox,y:p.y+P.oy}),ea=[0,A.pts.length-1],eb=[0,B.pts.length-1];
  if(ia==null||!ea.includes(ia)||ib==null||!eb.includes(ib)){let bd=1e9;for(const i of ea)for(const j of eb){const p=W(A,A.pts[i]),q=W(B,B.pts[j]),d=Math.hypot(p.x-q.x,p.y-q.y);if(d<bd){bd=d;ia=i;ib=j}}}
  /* 元がパーツだった線を土台にする（名前などを残す） */if(!wasPiece(A)&&wasPiece(B)){[A,B]=[B,A];[ia,ib]=[ib,ia]}
  let done='連結しました';app.apply(()=>{let a=A.pts.map(p=>({...p,x:p.x+A.ox,y:p.y+A.oy})),b=B.pts.map(p=>({...p,x:p.x+B.ox,y:p.y+B.oy}));const flip=L=>L.reverse().map(p=>{const q={...p};const hi=p.hi,ho=p.ho;delete q.hi;delete q.ho;if(ho)q.hi=ho;if(hi)q.ho=hi;return q});
    if(ia===0)a=flip(a);if(ib!==0)b=flip(b);const pa=a[a.length-1],pb=b[0];if(Math.hypot(pa.x-pb.x,pa.y-pb.y)<.01){if(pb.ho)pa.ho=pb.ho;b.shift()}
    A.pts=[...a,...b].map(p=>({...p,x:p.x-A.ox,y:p.y-A.oy}));app.st.pieces=app.st.pieces.filter(P=>P!==B);app.sel={type:'piece',p:A.id};const ch=app.findLoop(A,.05);if(ch){app.weldLoop(ch);done='つながって閉じたので、パーツにしました'}return true});toast(done);return true};
/* ---- オブジェクト＞パス（イラレと同じ）：単純化・アンカーポイントの追加・グリッドに分割 ---- */
function simplifyPts(P,tol){const open=!!P.open,ref=JSON.stringify(app.st.seams||[])+JSON.stringify(P.lines||[])+JSON.stringify(P.notches||[])+JSON.stringify(P.saE||{}),pts=P.pts.map(p=>({...p,hi:p.hi&&{...p.hi},ho:p.ho&&{...p.ho}}));
  const keep=(i)=>{const n=pts.length,p=pts[i];if(open&&(i===0||i===n-1))return true;if(p.id&&ref.includes('"'+p.id+'"'))return true;if(!p.hi&&!p.ho&&!p.smooth){const a=pts[(i-1+n)%n],b=pts[(i+1)%n],v1=Math.atan2(a.y-p.y,a.x-p.x),v2=Math.atan2(b.y-p.y,b.x-p.x);let d=Math.abs(v1-v2);if(d>Math.PI)d=2*Math.PI-d;if(d<2.6)return true}return false};
  for(let guard=0;guard<500;guard++){const n=pts.length;if(n<=(open?2:3))break;let best=null;
    for(let i=0;i<n;i++){if(keep(i))continue;const ia=(i-1+n)%n,ib=(i+1)%n;if(open&&(i===0||i===n-1))continue;const A=pts[ia],M=pts[i],D=pts[ib],orig=[...G.segPts(pts,ia),...G.segPts(pts,i)];
      const hA=A.ho?{...A.ho}:null,hD=D.hi?{...D.hi}:null;let ho,hi;
      if(hA&&hD){const sx=hA.x+hD.x,sy=hA.y+hD.y,mx=M.x-(A.x+D.x)/2,my=M.y-(A.y+D.y)/2,dd=sx*sx+sy*sy;const k=dd>1e-9?Math.max(.2,Math.min(4,(mx*sx+my*sy)/dd*8/3)):1;ho={x:hA.x*k,y:hA.y*k};hi={x:hD.x*k,y:hD.y*k}}
      else{const X={x:(8*M.x-A.x-D.x)/6,y:(8*M.y-A.y-D.y)/6};ho={x:(X.x-A.x)*.75,y:(X.y-A.y)*.75};hi={x:(X.x-D.x)*.75,y:(X.y-D.y)*.75}}
      const tmp=[{...A,ho},{...D,hi}],nw=G.segPts(tmp,0);let err=0;for(const q of orig){let dm=1e9;for(let k=0;k<nw.length;k++){const a=nw[k],b=nw[k+1]||{x:D.x,y:D.y},vx=b.x-a.x,vy=b.y-a.y,L=vx*vx+vy*vy,t=L?Math.max(0,Math.min(1,((q.x-a.x)*vx+(q.y-a.y)*vy)/L)):0;dm=Math.min(dm,Math.hypot(q.x-a.x-vx*t,q.y-a.y-vy*t))}err=Math.max(err,dm)}
      if(err<=tol&&(!best||err<best.err))best={i,ia,ib,ho,hi,err}}
    if(!best)break;pts[best.ia].ho=best.ho;pts[best.ib].hi=best.hi;pts[best.ia].smooth=pts[best.ib].smooth=undefined;delete pts[best.ia].auto;delete pts[best.ib].auto;pts.splice(best.i,1)}
  for(const p of pts){if(p.smooth===undefined)delete p.smooth;if(!p.hi)delete p.hi;if(!p.ho)delete p.ho}return pts}
app.simplifyDlg=()=>{const ids=selIds().filter(id=>{const P=piece(id);return P&&!P.locked&&P.pts.length>3});if(!ids.length){toast('単純化：先にパスやパーツを選んでください');return}
  const snap=JSON.stringify(app.st),orig=Object.fromEntries(ids.map(id=>[id,JSON.parse(JSON.stringify(piece(id).pts))])),n0=ids.reduce((a,id)=>a+orig[id].length,0);
  const d=document.createElement('div');d.className='dlg';d.innerHTML=`<form><h3>単純化</h3><div class="row"><label for="smpR">アンカーの数（少ない ←→ 多い）</label><input type="range" id="smpR" min="0" max="100" value="60"></div><p class="note" id="smpN"></p><div class="btns" style="justify-content:flex-end"><button type="button" class="btn" data-x>キャンセル</button><button class="btn primary">OK</button></div></form>`;document.body.appendChild(d);
  const r=d.querySelector('#smpR'),upd=()=>{const t=Math.pow(10,(100-r.value)/100*2.3-2.3)*2.5;let n=0;for(const id of ids){const P=piece(id);P.pts=JSON.parse(JSON.stringify(orig[id]));P.pts=simplifyPts(P,t);n+=P.pts.length}d.querySelector('#smpN').textContent=`元のアンカー ${n0} → ${n}`;E.render()};upd();r.oninput=upd;
  const close=ok=>{if(!ok){for(const id of ids)piece(id).pts=orig[id];E.render()}else app.commit(snap);d.remove()};d.querySelector('[data-x]').onclick=()=>close(false);d.querySelector('form').onsubmit=e=>{e.preventDefault();close(true)};d.addEventListener('keydown',e=>{if(e.key==='Escape')close(false)})};
app.addAnchors=()=>{const ids=selIds().filter(id=>{const P=piece(id);return P&&!P.locked});if(!ids.length){toast('先にパスかパーツを選んでください');return}
  app.apply(()=>{for(const id of ids){const P=piece(id),n=P.pts.length,m=P.open?n-1:n;for(let e=m-1;e>=0;e--)G.splitAt(P,e,.5)}return true});toast('各辺の真ん中に点を足しました')};
app.splitGrid=()=>{const P=piece(app.sel.p);if(!P||app.sel.type!=='piece'){toast('先にパスかパーツを1つ選んでください');return}
  app.dialog('グリッドに分割',[['r','行の数',2],['c','列の数',2],['g','間隔 (cm)',.5]],v=>{const b=G.bbox(G.flat(P.pts,P.open)),R=Math.max(1,Math.round(v.r)),Cn=Math.max(1,Math.round(v.c)),gp=Math.min(v.g,Math.min(b.w/Cn,b.h/R)*.5),w=(b.w-gp*(Cn-1))/Cn,h=(b.h-gp*(R-1))/R,nw=[];
    app.apply(()=>{for(let i=0;i<R;i++)for(let j=0;j<Cn;j++){const x=P.ox+b.x0+j*(w+gp),y=P.oy+b.y0+i*(h+gp),Q=PS.newPiece(P.name+'-'+(i*Cn+j+1),[],{ox:x,oy:y,color:P.color,kind:P.kind,fabric:P.fabric,lyr:P.lyr});Q.pts=[G.P(0,0),G.P(w,0),G.P(w,h),G.P(0,h)];if(P.kind==='line'){delete Q.lines}app.st.pieces.push(Q);nw.push(Q.id)}
      app.st.pieces=app.st.pieces.filter(q=>q!==P);app.select({type:'piece',p:nw[0],multi:nw.slice(1)});return true});toast(`${R}×${Cn} に分割しました`)},{mem:'gridSplit'})};
/* 変形の数値ダイアログ（イラレの オブジェクト＞変形：移動・回転・リフレクト・拡大縮小・シアー・個別に変形）。「コピー」で複製して変形 */
app.tfDlg=(kind,opt)=>{opt=opt||{};/* イラレと同じ：A でアンカーを選んでいるときの「移動」は、そのアンカーだけを動かす */if(kind==='move'&&['point','edge'].includes(app.sel.type)&&E.selMoveList){if(opt.run)return;const ed=app.sel.type==='edge',n=1+(app.sel.more||[]).length,nm=ed?`辺 ${n}本`:`アンカー ${n}個`;app.dialog(`移動（選んだ${nm}）`,[['dx','水平方向 (cm)',(app.lastTfDlg||{}).moveAdx??0],['dy','垂直方向 (cm)',(app.lastTfDlg||{}).moveAdy??0]],v=>{const dx=+v.dx||0,dy=+v.dy||0;(app.lastTfDlg=app.lastTfDlg||{}).moveAdx=dx;app.lastTfDlg.moveAdy=dy;app.apply(()=>{const L=ed?E.edgeMoveList():E.selMoveList();for(const o of L){o.pp.x=+(o.x+dx).toFixed(3);o.pp.y=+(o.y+dy).toFixed(3)}return L.length>0});if(!window.__noToast)toast(`${nm}を移動しました`)},{any:1});return}/* ガイド・内部線が入った選択：まとめて変形（プレビュー・コピー付き） */if(E.mixGet){const M=E.mixGet(app.sel);if((M.D.length||M.K.length||M.T.length&&E.mixMany(app.sel))&&(['move','rotate','scale','reflect'].includes(kind)||(['shear','indiv'].includes(kind)&&!M.P.length))){const doX=(k,v,copy)=>{const piv=E.pivot?{x:E.pivot.x,y:E.pivot.y}:null;if(k==='move')E.xMove(+v.dx||0,+v.dy||0,copy);else{if(copy)E.xMove(0,0,true);if(k==='rotate')E.xRot(-v.a,piv);if(k==='shear')E.xShear(+v.a||0,+v.ax||0,piv);if(k==='indiv')E.xIndiv({sx:+v.sx||100,sy:+v.sy||100,dx:+v.dx||0,dy:+v.dy||0,a:+v.a||0});if(k==='scale')E.xScale(v.sx/100,v.sy/100,piv);if(k==='reflect')E.xRefl(Math.abs(Math.round((+v.ax||0)/90))%2===1,piv)}if(!window.__noToast)app.lastTf={k,v:{...v},dx:+v.dx||0,dy:+v.dy||0,dup:!!copy,piv}};if(opt.run){doX(kind,opt.run.v,opt.run.dup);return}
      if(kind==='move')app.dialog('移動',[['dx','水平方向 (cm)',0],['dy','垂直方向 (cm)',0]],(v,c)=>doX(kind,v,c),{copy:1,any:1,mem:'tfMove'});
      if(kind==='rotate')app.dialog('回転',[['a','角度 (°)',90]],(v,c)=>doX(kind,v,c),{copy:1,any:1,mem:'tfRot'});
      if(kind==='scale')app.dialog('拡大・縮小',[['sx','水平方向 (%)',100],['sy','垂直方向 (%)',100]],(v,c)=>doX(kind,v,c),{copy:1,any:1,mem:'tfScale'});
      if(kind==='reflect')app.dialog('リフレクト',[['ax','軸',"0",{'0':'垂直軸（左右反転）','90':'水平軸（上下反転）'}]],(v,c)=>doX(kind,v,c),{copy:1,any:1,mem:'tfRefl'});
      if(kind==='shear')app.dialog('シアー',[['a','シアーの角度 (°)',15],['ax','方向の角度（0＝水平、90＝垂直）',0]],(v,c)=>doX(kind,v,c),{copy:1,any:1,mem:'tfShear'});
      if(kind==='indiv')app.dialog('個別に変形（1つずつの中心で）',[['sx','拡大縮小：水平 (%)',100],['sy','拡大縮小：垂直 (%)',100],['dx','移動：水平 (cm)',0],['dy','移動：垂直 (cm)',0],['a','回転 (°)',0]],(v,c)=>doX(kind,v,c),{copy:1,any:1,mem:'tfIndiv'});return}}
  const ids=selIds().filter(id=>{const P=piece(id);return P&&!P.locked});if(!ids.length){toast('先にパーツやパスを選んでください');return}
  const F={move:[['dx','水平方向 (cm)',0],['dy','垂直方向 (cm)',0]],rotate:[['a','角度 (°)',90]],reflect:[['ax','軸（0＝左右反転、90＝上下反転）',0]],scale:[['sx','水平方向 (%)',100],['sy','垂直方向 (%)',100]],shear:[['a','シアーの角度 (°)',15],['ax','方向の角度（0＝水平、90＝垂直）',0]],indiv:[['sx','拡大縮小：水平 (%)',100],['sy','拡大縮小：垂直 (%)',100],['dx','移動：水平 (cm)',0],['dy','移動：垂直 (cm)',0],['a','回転 (°)',0]]}[kind];
  const T={move:'移動',rotate:'回転',reflect:'リフレクト',scale:'拡大・縮小',shear:'シアー',indiv:'個別に変形'}[kind];if(!F)return;
  const d=document.createElement('div');d.className='dlg';d.innerHTML=`<form><h3>${T}</h3>${F.map(([k,l,v])=>`<div class="row"><label for="tf-${k}">${esc(l)}</label><input type="number" step="any" id="tf-${k}" name="${k}" value="${(app.lastTfDlg||{})[kind+k]??v}"></div>`).join('')}<div class="btns" style="justify-content:flex-end"><button type="button" class="btn" data-x>キャンセル</button><button type="button" class="btn" data-cp>コピー</button><button class="btn primary">OK</button></div></form>`;document.body.appendChild(d);
  const f=d.querySelector('form');unitize(d);if(kind==='move')app.moveLink(f);if(kind==='rotate'||kind==='indiv')app.angDial(f.elements.a);if(kind==='shear')app.angDial(f.elements.a,{lim:85});for(const [k] of F)app.sfxRow(f,f.elements[k]);{const i0=app.aiTf(f,kind)||f.querySelector('input');i0.focus();i0.select()}let PV=null;const close=()=>{PV&&PV.restore();d.remove()};d.querySelector('[data-x]').onclick=close;d.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
  const go=(copy,prev,vv)=>{const v={};for(const [k] of F){v[k]=vv?+vv[k]||0:app.cmOf(f.elements[k])||0;if(!prev&&!vv)(app.lastTfDlg=app.lastTfDlg||{})[kind+k]=v[k]}if(!prev)close();
    const mat=()=>{const r=x=>x*Math.PI/180;/* 左回りが＋（イラレ・プロパティの「回転」・ドラッグの回転と同じ） */if(kind==='rotate'){const c=Math.cos(r(-v.a)),s=Math.sin(r(-v.a));return[c,-s,s,c]}if(kind==='reflect'){const t=r(v.ax)*2+Math.PI;const c=Math.cos(t),s=Math.sin(t);return[c,s,s,-c]}
      if(kind==='scale')return[v.sx/100,0,0,v.sy/100];if(kind==='shear'){const k=Math.tan(r(v.a)),t=r(v.ax),c=Math.cos(t),s=Math.sin(t);/* 方向 t に沿ったシアー */return[1-k*c*s,k*c*c,-k*s*s,1+k*c*s]}
      if(kind==='indiv'){const c=Math.cos(r(-v.a)),s=Math.sin(r(-v.a)),a=v.sx/100,b=v.sy/100;return[c*a,-s*b,s*a,c*b]}return[1,0,0,1]};
    const M=mat(),ap=(q,C)=>({x:C.x+M[0]*(q.x-C.x)+M[1]*(q.y-C.y),y:C.y+M[2]*(q.x-C.x)+M[3]*(q.y-C.y)}),li=h=>({x:M[0]*h.x+M[1]*h.y,y:M[2]*h.x+M[3]*h.y});
    app.apply(()=>{let L=ids.map(piece);if(copy){L=L.map(P=>{const Q=app.clonePiece(P,0,0);app.st.pieces.push(Q);return Q})}
      const wb=P=>{const b=G.bbox(G.flat(P.pts,P.open));return{x:b.x0+P.ox,y:b.y0+P.oy,w:b.w,h:b.h}};let C;{const bs=L.map(wb),x0=Math.min(...bs.map(b=>b.x)),y0=Math.min(...bs.map(b=>b.y)),x1=Math.max(...bs.map(b=>b.x+b.w)),y1=Math.max(...bs.map(b=>b.y+b.h));C={x:(x0+x1)/2,y:(y0+y1)/2}}/* 回転・リフレクト・拡大ツールで Alt＋クリックした所（基準点）があればそこを中心に（イラレと同じ） */if(E.pivot&&kind!=='indiv')C={x:E.pivot.x,y:E.pivot.y}
      for(const P of L){if(kind==='move'){P.ox+=v.dx;P.oy+=v.dy;continue}const Cc=kind==='indiv'?(b=>({x:b.x+b.w/2,y:b.y+b.h/2}))(wb(P)):C;
        for(const p of P.pts){const q=ap({x:p.x+P.ox,y:p.y+P.oy},Cc);p.x=q.x-P.ox;p.y=q.y-P.oy;if(p.hi)p.hi=li(p.hi);if(p.ho)p.ho=li(p.ho)}
        for(const l of P.lines||[])for(const k of ['a','b'])if(l[k]){const q=ap({x:l[k].x+P.ox,y:l[k].y+P.oy},Cc);l[k]={...l[k],x:q.x-P.ox,y:q.y-P.oy}}
        if(kind==='reflect'||(M[0]*M[3]-M[1]*M[2])<0){P.pts.reverse();G.revKeys(P);for(const p of P.pts){const h=p.hi;p.hi=p.ho;p.ho=h;if(!p.hi)delete p.hi;if(!p.ho)delete p.ho}}
        if(kind==='indiv'){P.ox+=v.dx;P.oy+=v.dy}}
      if(copy)app.select({type:'piece',p:L[0].id,multi:L.slice(1).map(P=>P.id)});if(kind==='move')app.lastTf={dx:v.dx,dy:v.dy,dup:copy};else if(!prev)app.lastTf={k:kind,v:{...v},dup:copy,piv:E.pivot?{x:E.pivot.x,y:E.pivot.y}:null};return true});toast(T+(copy?'（コピー）':'')+'しました')};
  /* ⌘D（変形の繰り返し）：ダイアログを出さずに同じ数値でもう一度 */if(opt.run){d.style.display='none';go(!!opt.run.dup,false,opt.run.v);return}
  PV=app.pvHook(d,f,()=>go(false,true));d.querySelector('[data-cp]').onclick=()=>go(true);f.onsubmit=e=>{e.preventDefault();go(false)}};
/* 縫い目の自動提案：まだ縫っていない辺どうしで、長さがほぼ同じ（差 3% 以内・3cm 以上）で、お互いにいちばん合う組を候補に出す。チェックした物だけ縫う（プレビュー付き） */
app.suggestSeams=()=>{const st=app.st,used=new Set();for(const m of st.seams)for(const x of [m.a,m.b])for(const q of G.parts(x)){if(q.line)continue;const P=piece(q.p);if(!P)continue;const i0=G.idx(P,q.from),i1=G.idx(P,q.to),n=P.pts.length;if(i0<0||i1<0)continue;let g=0;for(let i=i0;i!==i1&&g++<n;i=(i+1)%n)used.add(P.id+'|'+P.pts[i].id)}
  const E2=[];for(const P of st.pieces){if(P.hidden||G.isLine(P))continue;const n=P.pts.length;for(let i=0;i<n;i++){const a=P.pts[i];if(used.has(P.id+'|'+a.id)||(P.foldE||{})[a.id])continue;const L=G.segLen(P,i);if(L>=3)E2.push({P,i,L})}}
  /* 左右対：連動しているか、同じ場所（前・後ろ）で辺の長さが反転した並びでそろう物。map は P の辺 i → Q の辺 */
  const TW=new Map(),tmap=(P,Q)=>{const k0=P.id+'/'+Q.id;if(TW.has(k0))return TW.get(k0);let r=null;const n=P.pts.length;if(P!==Q&&n===Q.pts.length&&(P.link&&P.link===Q.link||(P.slot||'')===(Q.slot||''))){const a=P.pts.map((_,i)=>G.segLen(P,i)),b=Q.pts.map((_,i)=>G.segLen(Q,i));for(let k=0;k<n&&!r;k++){let ok=true;for(let i=0;i<n&&ok;i++)ok=Math.abs(a[i]-b[((k-i)%n+n)%n])<=Math.max(.15,a[i]*.01);if(ok)r=i=>((k-i)%n+n)%n}}TW.set(k0,r);return r};
  const twin=(P,Q)=>!!tmap(P,Q),twinOf=P=>st.pieces.find(Q=>Q!==P&&!Q.hidden&&!G.isLine(Q)&&tmap(P,Q));const free=q=>{const P=piece(q.p);if(!P||q.line)return null;const i=G.idx(P,q.from);if(i<0||G.idx(P,q.to)!==(i+1)%P.pts.length||used.has(P.id+'|'+P.pts[i].id))return null;return E2.find(e=>e.P===P&&e.i===i)};
  /* 1) 左右対のパーツですでに縫ってある縫い目を、反対側にも（いちばん確かな候補） */const C=[],seen=new Set(),key=(a,b)=>[a.P.id+a.i,b.P.id+b.i].sort().join('/'),taken=new Set();
  /* 辺の範囲（from→to、点の並び順）を左右対の相手へ写す。反転するので向きも逆になる */
  const mapSide=(q,Q)=>{const P=piece(q.p);if(!P||q.line||q.list)return null;const m=tmap(P,Q);if(!m)return null;const n=P.pts.length,f=G.idx(P,q.from),t=G.idx(P,q.to);if(f<0||t<0)return null;const pm=i=>(m(i)+1)%n;
    const a=pm(t),b=pm(f),edges=[];let L=0;for(let i=a,g=0;i!==b&&g++<n;i=(i+1)%n){if(used.has(Q.id+'|'+Q.pts[i].id)||taken.has(Q.id+i))return null;edges.push(i);L+=G.segLen(Q,i)}if(!edges.length)return null;
    return{P:Q,i:edges[0],i2:edges[edges.length-1],L,edges,side:{p:Q.id,from:Q.pts[a].id,to:Q.pts[b].id}}};
  for(const m of st.seams){if(m.kind||m.a.list||m.b.list||m.a.line||m.b.line)continue;const P1=piece(m.a.p),P2=piece(m.b.p);if(!P1||!P2)continue;const A2=twinOf(P1),B2=twinOf(P2);if(!A2||!B2)continue;
    /* 左右対どうしの中心線（前右⇔前左）は反対側も同じ縫い目なので飛ばす */if(A2===P2&&B2===P1)continue;
    const ea=mapSide(m.a,A2),eb=mapSide(m.b,B2);if(!ea||!eb||ea.P===eb.P)continue;if(st.seams.some(o=>!o.kind&&overlaps(o,{a:ea.side,b:eb.side})))continue;
    const k=key(ea,eb);if(seen.has(k))continue;seen.add(k);for(const e of [ea,eb])for(const x of e.edges)taken.add(e.P.id+x);C.push({a:ea,b:eb,d:Math.abs(ea.L-eb.L)/Math.max(ea.L,eb.L),why:'反対側と同じ',on:1})}
  /* 2) 長さがそろう辺（左右対どうしは同じ形なので全部の辺がそろってしまう。中心線だけ縫う物なので、別枠にしてチェックを外しておく） */
  /* すでに縫ってあるパーツどうしを優先。相手の左右対と縫ってあるなら（右前と左後ろのような）たすき掛けの組は出さない */
  const conn=new Set();for(const m of st.seams){if(m.kind)continue;for(const x of G.parts(m.a))for(const y of G.parts(m.b)){conn.add(x.p+'/'+y.p);conn.add(y.p+'/'+x.p)}}
  const cross=(P,Q)=>{if(conn.has(P.id+'/'+Q.id))return false;const P2=twinOf(P),Q2=twinOf(Q);return!!(Q2&&Q2!==P&&conn.has(P.id+'/'+Q2.id)||P2&&P2!==Q&&conn.has(P2.id+'/'+Q.id))};
  const best=(e,tw)=>{let b=null;for(const f of E2){if(f.P===e.P||twin(e.P,f.P)!==tw||taken.has(f.P.id+f.i)||cross(e.P,f.P))continue;const d=Math.abs(f.L-e.L)/Math.max(e.L,f.L);if(d>.03)continue;if(!b||d<b.d)b={f,d}}return b};
  for(const tw of [false,true])for(const e of E2){if(taken.has(e.P.id+e.i))continue;const b=best(e,tw);if(!b)continue;const r=best(b.f,tw);if(!r||r.f!==e)continue;const k=key(e,b.f);if(seen.has(k))continue;seen.add(k);C.push({a:e,b:b.f,d:b.d,why:tw?'左右対（中心線なら）':'長さが同じ',on:tw?0:1})}
  /* となり合う辺が同じ相手のとなり合う辺と組になっていれば、1本の縫い目にまとめる（股下・脇のように点で分かれた長い辺）。まとまらない1本だけの組は、長さの差が 1% 以内のときだけチェックを入れる */
  {const L2=C.filter(c=>c.why==='長さが同じ');const used2=new Set();const mod=(P,i)=>((i%P.pts.length)+P.pts.length)%P.pts.length;
    for(const c of L2){if(used2.has(c))continue;let A=[c.a.i],B=[c.b.i],dir=0;for(let go=true;go;){go=false;for(const o of L2){if(o===c||used2.has(o)||o.a.P!==c.a.P||o.b.P!==c.b.P)continue;const na=mod(c.a.P,A[A.length-1]+1),pa=mod(c.a.P,A[0]-1);
        for(const dd of dir?[dir]:[-1,1]){if(o.a.i===na&&o.b.i===mod(c.b.P,B[B.length-1]+dd)){A.push(o.a.i);B.push(o.b.i);dir=dd;used2.add(o);go=true;break}if(o.a.i===pa&&o.b.i===mod(c.b.P,B[0]-dd)){A.unshift(o.a.i);B.unshift(o.b.i);dir=dd;used2.add(o);go=true;break}}if(go)break}}
      if(A.length>1){const sd=(P,I)=>{const lo=I[0],hi=I[I.length-1];return{P,i:lo,i2:hi,L:I.reduce((t,i)=>t+G.segLen(P,i),0),side:{p:P.id,from:P.pts[lo].id,to:P.pts[mod(P,hi+1)].id}}};const Bs=dir<0?[...B].reverse():B;Object.assign(c,{a:sd(c.a.P,A),b:sd(c.b.P,Bs)});c.d=Math.abs(c.a.L-c.b.L)/Math.max(c.a.L,c.b.L);c.chain=1}else c.on=c.d<=.01?1:0}
    for(const o of used2)C.splice(C.indexOf(o),1)}
  /* 左右対の候補は同じ組から1本ずつ全部出ると多すぎるので、組ごとに最大2本 */{const cnt={};for(let i=0;i<C.length;i++){const c=C[i];if(c.why[0]!=='左')continue;const g=c.a.P.link;if((cnt[g]=(cnt[g]||0)+1)>2){C.splice(i,1);i--}}}
  if(!C.length){toast('縫えそうな辺が見つかりません（長さの差 3% 以内の辺を探します）');return}
  const d=document.createElement('div');d.className='dlg';d.innerHTML=`<form style="width:460px;max-width:94vw"><h3>縫い目の自動提案（${C.length}組）</h3><p class="note">まだ縫っていない辺の候補です。左右対どうしの組は、中心線だけ縫うことが多いのでオフにしてあります。</p><div style="max-height:46vh;overflow:auto">${C.map((c,i)=>`<label style="display:flex;gap:6px;align-items:center;padding:2px 0"><input type="checkbox" data-sg="${i}"${c.on?' checked':''}><span style="flex:1">${esc(c.a.P.name)} の辺${c.a.i+1}${c.a.i2!=null&&c.a.i2!==c.a.i?'〜'+(c.a.i2+1):''}（${c.a.L.toFixed(1)}）⇔ ${esc(c.b.P.name)} の辺${c.b.i+1}${c.b.i2!=null&&c.b.i2!==c.b.i?'〜'+(c.b.i2+1):''}（${c.b.L.toFixed(1)}）</span><small style="white-space:nowrap">${c.why}・差 ${(Math.abs(c.a.L-c.b.L)).toFixed(1)}cm</small></label>`).join('')}</div><div class="btns" style="justify-content:flex-end"><button type="button" class="btn" data-x>キャンセル</button><button class="btn primary">縫う</button></div></form>`;document.body.appendChild(d);
  const f=d.querySelector('form'),pick=()=>[...f.querySelectorAll('[data-sg]')].filter(c=>c.checked).map(c=>C[+c.dataset.sg]);
  /* 向き：A の辺の始点側と、B の辺の終点側を合わせる（中表で向かい合う形） */const add=L=>{for(const c of L)app.st.seams.push({id:G.uid('s'),a:c.a.side||G.edgeSide(c.a.P,c.a.i),b:c.b.side||G.edgeSide(c.b.P,c.b.i)})};
  const PV=app.pvHook(d,f,()=>{add(pick());return true});const close=()=>{PV.restore();d.remove()};f.addEventListener('change',()=>f.dispatchEvent(new Event('input')));
  d.querySelector('[data-x]').onclick=close;d.addEventListener('keydown',e=>{if(e.key==='Escape')close()});f.onsubmit=e=>{e.preventDefault();PV.restore();const L=pick();d.remove();if(!L.length)return;app.autoSnap('縫い目の自動提案');app.apply(()=>{add(L);return true});toast(`${L.length}組を縫い合わせました`)}};
/* 表示の保存（イラレの「新規表示」）：倍率と位置に名前を付けて型紙に残す。表示 →「保存した表示…」から呼び出し・名前変更・削除 */
app.viewNew=()=>{const v=E.view,L=((app.st.doc||{}).views||[]);app.dialog('新規表示',[['name','名前','表示 '+(L.length+1)]],o=>{if(window.__noToast)return;app.apply(()=>{const D=app.st.doc||(app.st.doc={});(D.views||(D.views=[])).push({name:String(o.name||'表示').trim()||'表示',x:+v.x.toFixed(2),y:+v.y.toFixed(2),w:+v.w.toFixed(2),h:+v.h.toFixed(2)});return true});toast(`「${o.name}」を保存しました（表示 → 保存した表示…）`)},{any:true})};
app.viewGo=i=>{const q=((app.st.doc||{}).views||[])[i];if(!q)return;const sv=document.getElementById('svg'),r=sv&&sv.clientWidth?sv.clientWidth/Math.max(1,sv.clientHeight):q.w/q.h;let w=q.w,h=q.h;if(w/h<r)w=h*r;else h=w/r;E.view={x:q.x+q.w/2-w/2,y:q.y+q.h/2-h/2,w,h};E.render()};
app.viewDlg=()=>{const L=((app.st.doc||{}).views||[]);const d=document.createElement('div');d.className='dlg';const keep={...E.view};
  d.innerHTML=`<form style="width:380px;max-width:94vw"><h3>保存した表示</h3>${L.length?`<div style="max-height:46vh;overflow:auto">${L.map((q,i)=>`<div class="hsi"><button type="button" class="hpi" data-vg="${i}" title="この表示にする">${esc(q.name)}</button><button type="button" class="lyb" data-vr="${i}" title="名前を変える">✎</button><button type="button" class="lyb" data-vx="${i}" title="削除">×</button></div>`).join('')}</div><p class="note">名前にカーソルでプレビュー、クリックで決定。</p>`:'<p class="note">まだありません。表示 →「新規表示…」で倍率と位置を保存できます。</p>'}<div class="btns" style="justify-content:space-between"><button type="button" class="btn" data-vn>＋ 今の表示を保存</button><button type="button" class="btn primary" data-x>閉じる</button></div></form>`;document.body.appendChild(d);
  const close=back=>{if(back){E.view=keep;E.render()}d.remove()};d.addEventListener('pointerover',e=>{const b=e.target.closest('[data-vg]');if(b)app.viewGo(+b.dataset.vg)});d.addEventListener('pointerout',e=>{if(e.target.closest('[data-vg]')&&!e.relatedTarget?.closest?.('[data-vg]')){E.view={...keep};E.render()}});
  d.addEventListener('click',e=>{const t=e.target;if(t.closest('[data-x]')){close(true);return}if(t.closest('[data-vn]')){close(true);app.viewNew();return}const g=t.closest('[data-vg]');if(g){app.viewGo(+g.dataset.vg);d.remove();return}
    const x=t.closest('[data-vx]');if(x){app.apply(()=>{app.st.doc.views.splice(+x.dataset.vx,1);return true});close(true);app.viewDlg();return}const r=t.closest('[data-vr]');if(r){const i=+r.dataset.vr;close(true);app.dialog('表示の名前',[['name','名前',L[i].name]],o=>{if(window.__noToast)return;app.apply(()=>{app.st.doc.views[i].name=String(o.name).trim()||L[i].name;return true});app.viewDlg()},{any:true})}});d.addEventListener('keydown',e=>{if(e.key==='Escape')close(true)})};
/* 大きな操作の前に自動でスナップショット（履歴パネルの上に残る。最大 8 件） */
app.autoSnap=lbl=>{try{const L=app.snaps||(app.snaps=[]);const j=JSON.stringify(app.st);if(L.length&&L[L.length-1].st===j)return;const t=new Date();L.push({name:'自動：'+lbl+'の前',at:`${t.getHours()}:${String(t.getMinutes()).padStart(2,'0')}`,st:j,auto:1});const a=L.filter(q=>q.auto);if(a.length>8)L.splice(L.indexOf(a[0]),1)}catch(e){}};
/* 地の目のチェック：0°・90°・45°以外、左右対称のパーツどうしで向きが違う、地の目と長い辺が大きくずれている物を探して選ぶ */
app.grainCheck=()=>{const bad=[],why=[];for(const P of app.st.pieces){if(P.hidden||G.isLine(P))continue;const g=(G.grainDeg(P)%180+180)%180;const off=Math.min(...[0,45,90,135,180].map(a=>Math.abs(g-a)));if(off>1){bad.push(P.id);why.push(`${P.name}：${G.grainDeg(P).toFixed(0)}°`);continue}
    if(P.link){const Q=piece(P.link);if(Q&&Math.abs(G.grainDeg(Q)+G.grainDeg(P))>1&&Math.abs(G.grainDeg(Q)-G.grainDeg(P))>1){bad.push(P.id);why.push(`${P.name}：対のパーツと向きが違う`)}}}
  if(!bad.length){toast('地の目は 0°・45°・90° にそろっています');return}app.select({type:'piece',p:bad[0],multi:bad.slice(1)});toast(`地の目を確かめてください（${bad.length}枚）：${why.slice(0,3).join('／')}${why.length>3?' ほか':''}`)};
/* ---------- 自動バックアップ：決めた間隔（分）ごとに、変わっていれば今の型紙を残す（最大 12 件）。ファイル →「バックアップから復元…」 ---------- */
{let lastBk='';const bk=()=>{try{if(!app.st||page!=='work')return;const j=JSON.stringify(app.st);if(j===lastBk)return;lastBk=j;const L=store.get('bk',[]);const t=new Date();L.unshift({at:`${t.getMonth()+1}/${t.getDate()} ${t.getHours()}:${String(t.getMinutes()).padStart(2,'0')}`,name:app.docName||'型紙',n:app.st.pieces.length,st:j});while(L.length>Math.max(1,+app.opt.bkMax||12))L.pop();store.set('bk',L);if(JSON.stringify(L).length>4e6){L.splice(6);store.set('bk',L)}}catch(e){}};
  let tm=null;app.bkStart=()=>{clearInterval(tm);const m=+app.opt.bkMin;if(m===0)return;tm=setInterval(bk,Math.max(1,m||5)*60000)};setTimeout(app.bkStart,3000);app.bkNow=bk;
  app.bkDlg=()=>{const L=store.get('bk',[]);const d=document.createElement('div');d.className='dlg';d.innerHTML=`<form style="width:460px;max-width:94vw"><h3>バックアップから復元</h3><div class="row"><label for="bk-min">自動バックアップの間隔</label><select id="bk-min">${[[0,'しない'],[1,'1分'],[5,'5分'],[10,'10分'],[30,'30分']].map(([v,l])=>`<option value="${v}"${(+(app.opt.bkMin??5))===v?' selected':''}>${l}</option>`).join('')}</select></div><div style="max-height:46vh;overflow:auto;margin:6px 0">${L.length?L.map((q,i)=>`<div class="hsi"><button type="button" class="hpi" data-bk="${i}" title="この時点の型紙を開く（⌘Z で戻す）">${esc(q.at)}　${esc(q.name)}（${q.n}パーツ）</button><button type="button" class="lyb" data-bkd="${i}" title="削除">×</button></div>`).join(''):'<p class="note">まだバックアップはありません。</p>'}</div><div class="btns" style="justify-content:space-between"><button type="button" class="btn" data-bknow>今すぐバックアップ</button><button type="button" class="btn primary" data-x>閉じる</button></div></form>`;document.body.appendChild(d);
    d.addEventListener('change',e=>{if(e.target.id==='bk-min'){app.opt.bkMin=+e.target.value;store.set('opt',app.opt);app.bkStart()}});
    d.addEventListener('click',e=>{const b=e.target.closest('[data-bk]'),x=e.target.closest('[data-bkd]');if(e.target.closest('[data-x]')){d.remove();return}if(e.target.closest('[data-bknow]')){bk();d.remove();app.bkDlg();return}
      if(x){L.splice(+x.dataset.bkd,1);store.set('bk',L);d.remove();app.bkDlg();return}if(b){const q=L[+b.dataset.bk];const snap=JSON.stringify(app.st);load(JSON.parse(q.st));undo.push(snap);redo.length=0;store.set('st',app.st);d.remove();toast(`${q.at} のバックアップを開きました（⌘Z で戻す）`)}});d.addEventListener('keydown',e=>{if(e.key==='Escape')d.remove()})}}
/* ---------- 自動生成：体型・寸法からパターンを作る（今の型紙に足す。プレビュー付き） ---------- */
app.autoGen=kind0=>{const bd=app.body||{},PK=Object.fromEntries(Object.entries(PS.presets).filter(([k,v])=>k!=='empty'&&!v.ask).map(([k,v])=>[k,v.name]));
  const F=[...(kind0?[]:[['kind','作るもの','block',PK]]),['height','身長 (cm)',bd.height||160],['B','バスト (cm)',bd.B||84],['W','ウエスト (cm)',bd.W||66],['H','ヒップ (cm)',bd.H||92],['ease','バストのゆとり (cm)',8]];
  app.dialog(kind0==='block'?'体型から原型を作る':'寸法からパターンを作る',F,v=>{const k=kind0||v.kind,keep=app.body,tmp={...keep,height:v.height,B:v.B,W:v.W,H:v.H,bust:v.B,waist:v.W,hip:v.H,ease:v.ease};let out;try{app.body=tmp;out=PS.presets[k].make()}finally{app.body=keep}
    if(!window.__noToast)app.autoSnap('パターンの自動生成');app.apply(()=>{let x1=-1e9;for(const P of app.st.pieces){const b=G.bbox(G.flat(P.pts));x1=Math.max(x1,b.x0+b.w+P.ox)}const b0=out.pieces.reduce((m,P)=>{const b=G.bbox(G.flat(P.pts));return Math.min(m,b.x0+P.ox)},1e9),dx=app.st.pieces.length?x1+15-b0:0;
      for(const P of out.pieces)P.ox+=dx;app.st.pieces.push(...out.pieces);app.st.seams.push(...(out.seams||[]));app.sel={type:'piece',p:out.pieces[0].id,multi:out.pieces.slice(1).map(P=>P.id)};return true})},{any:true})};
/* 縫い目の長さが合わないものを全部、いちばんなめらかなカーブで合わせる */
app.autoFitAll=()=>{app.autoSnap('縫い目の長さを全部合わせる');const L=app.st.seams.filter(m=>!m.kind);let n=0,bad=0;const snap=JSON.stringify(app.st);const W=window.__noToast;window.__noToast=1;try{for(const m of L){const len=x=>G.parts(x).reduce((t,q)=>{const P=piece(q.p),sp=P&&G.sidePts(P,q);return t+(sp?G.polyLen(sp):0)},0);if(Math.abs(len(m.a)-len(m.b))<.2||m.ease)continue;const r=PS.pro&&PS.pro.fitSeam(m.id,{how:'best'});if(r&&r.ok)n++;else bad++}}finally{window.__noToast=W}
  if(n)app.commit(snap,true);E.render();toast(n||bad?`${n}本の縫い目の長さをカーブで合わせました${bad?`（${bad}本は合わせられません）`:''}`:'長さが合わない縫い目はありません（いせ量つきは除く）')};
/* 縫い代を一括で（選んでいればそのパーツだけ、なければ全部） */
/* はさみ（イラレと同じ）：パスの上をクリックしたところで切る。閉じたパスは開いたパスに、開いたパスは2本に。切った所には同じ位置に端点が2つできる。
   Alt＋クリック：直前に切った所からここまでの区間を取り除く */
app.scissorsAt=(P,e,t,alt)=>{if(!P||P.locked)return false;const last=app._scLast&&app._scLast.p===P.id?app._scLast:null;
  app.apply(()=>{const n0=P.pts.length;t=Math.max(.001,Math.min(.999,t));const M=G.splitAt(P,e,t),mi=P.pts.indexOf(M);const cp=o=>{const c=JSON.parse(JSON.stringify(o));c.id=G.uid('p');return c};
    const fixSeams=()=>{const ids=new Set(P.pts.map(p=>p.id));app.st.seams=app.st.seams.filter(m=>![m.a,m.b].some(x=>x&&G.parts(x).some(q=>q.p===P.id&&!q.line&&(!ids.has(q.from)||!ids.has(q.to)))))};
    if(!P.open){/* 閉じたパス → ここを始点・終点にした開いたパス */const rot=[...P.pts.slice(mi),...P.pts.slice(0,mi)],end=cp(M);delete rot[0].hi;delete end.ho;rot.push(end);P.pts=rot;P.open=true;app._scLast={p:P.id,a:M.id,b:end.id};app.select({type:'point',p:P.id,i:0,more:[{p:P.id,i:P.pts.length-1}]});
      if(!window.__noToast)toast('ここで切りました（もう1か所クリックで2本に分かれます）');return true}
    if(alt&&last){/* Alt：前に切った端点からここまでの区間を取り除く（開いたパスの端から） */const ia=P.pts.findIndex(p=>p.id===last.a),ib=P.pts.findIndex(p=>p.id===last.b);if(ia===0&&mi>0){P.pts=P.pts.slice(mi);delete P.pts[0].hi}else if(ib===P.pts.length-1&&mi<P.pts.length-1){P.pts=P.pts.slice(0,mi+1);delete P.pts[P.pts.length-1].ho}fixSeams();app._scLast=null;if(!window.__noToast)toast('区間を取り除きました');return true}
    /* 開いたパス → 2本に */const A=P.pts.slice(0,mi+1),B=[cp(M),...P.pts.slice(mi+1)];delete A[A.length-1].ho;delete B[0].hi;if(A.length<2||B.length<2){P.pts.splice(mi,1);return false}
    const Q=JSON.parse(JSON.stringify(P));Q.id=G.uid('pc');Q.pts=B;P.pts=A;for(const X of [P,Q])if(X.gl){delete X.gl;X.gs=1}for(const k of ['notches','darts','stitches','buttons','prints'])delete Q[k];delete Q.link;delete Q.grp;app.st.pieces.splice(app.st.pieces.indexOf(P)+1,0,Q);fixSeams();
    app._scLast={p:P.id,a:P.pts[0].id,b:P.pts[P.pts.length-1].id,q:Q.id};app.select({type:'piece',p:P.id,multi:[Q.id]});if(!window.__noToast)toast('2本に切りました（右クリックで「2つのパーツとして閉じる」）');return true});return true};
app.scClosePair=ids=>{const L=ids.map(piece).filter(P=>P&&P.open&&P.pts.length>=2);if(!L.length){toast('開いたパスを選んでください');return}app.apply(()=>{for(const P of L){delete P.open;if(G.isLine(P)){delete P.kind;if(!P.color||P.color==='none')P.color='#d9e2ec';P.fabric=P.fabric||'cotton'}P.flat3=true;P.fresh3=1;P.rf=(P.rf||0)+1}return true});toast(`${L.length}つのパーツとして閉じました`)};
/* 閉じた切る線で囲んだ所をくり抜く（A＝カーブ付きのアンカー）。囲んだ形は新しいパーツに、元のパーツには切り口を内部線で残す */
app.knifeLoop=(W,A)=>{const F=G.rdp(W,.3);if(F.length<3)return 0;let n=0;const made=[];
  app.apply(()=>{for(const P of app.cutTargets()){const fl=G.flat(P.pts);const loc=F.map(q=>({x:q.x-P.ox,y:q.y-P.oy}));if(!loc.every(q=>G.inside(fl,q.x,q.y)))continue;
    const Q=PS.newPiece(P.name,loc.map(q=>[+q.x.toFixed(2),+q.y.toFixed(2)]),{ox:P.ox,oy:P.oy,color:P.color});if(A)Q.pts=app.cutLocal(P,A).map(q=>({id:G.uid('p'),...q}));Q.fabric=P.fabric;Q.sa=P.sa;app.st.pieces.push(Q);made.push(Q.id,P.id);
    P.lines=P.lines||[];for(let i=0;i<loc.length;i++){const a=loc[i],b=loc[(i+1)%loc.length];P.lines.push({id:G.uid('l'),a:{x:+a.x.toFixed(2),y:+a.y.toFixed(2)},b:{x:+b.x.toFixed(2),y:+b.y.toFixed(2)},cut:true})}n++}return n>0});
  if(n){app._knifeLast=made;app.select({type:'piece',p:made[0],multi:made.slice(1)})}return n};
/* 任意の軸（2点 A→B、ワールド座標）でパーツを反転。copy なら元を残して鏡像を作る */
app.reflectAxis=(P0,A,B,copy)=>{const dx=B.x-A.x,dy=B.y-A.y,l=Math.hypot(dx,dy);if(!P0||l<1e-6)return null;const u={x:dx/l,y:dy/l},R=v=>{const k=2*(v.x*u.x+v.y*u.y);return{x:k*u.x-v.x,y:k*u.y-v.y}};let out=null;
  app.apply(()=>{let P=P0;if(copy){P=app.clonePiece(P0,0,0);delete P.link;app.st.pieces.push(P)}const cen=Q=>{let x=0,y=0;for(const p of Q.pts){x+=p.x;y+=p.y}return{x:x/Q.pts.length+Q.ox,y:y/Q.pts.length+Q.oy}};
    const g0=cen(P),g1=(()=>{const r=R({x:g0.x-A.x,y:g0.y-A.y});return{x:A.x+r.x,y:A.y+r.y}})();
    G.transform(P,(x,y)=>R({x,y}),v=>R(v));
    P.pts.reverse();G.revKeys(P);P.pts.forEach(q=>{const t=q.hi;q.hi=q.ho;q.ho=t;if(!q.hi)delete q.hi;if(!q.ho)delete q.ho});if(!copy)for(const m of app.st.seams)for(const x of [m.a,m.b])for(const q of G.parts(x))if(q.p===P.id&&!q.line){const f=q.from;q.from=q.to;q.to=f}
    const g2=cen(P);P.ox=+(P.ox+g1.x-g2.x).toFixed(3);P.oy=+(P.oy+g1.y-g2.y).toFixed(3);P.rf=(P.rf||0)+1;out=P;return true});if(out&&copy)app.select({type:'piece',p:out.id});return out};
/* 半身 → 全身：わ（折り山）の辺、または選んだ辺で鏡に映して1枚につなげる */
app.unfold=(P,eidx)=>{if(!P||G.isLine(P)||P.open){toast('閉じたパーツを選んでください');return}const n=P.pts.length;let e=eidx;
  if(e==null){const fe=Object.keys(P.foldE||{}).filter(k=>P.foldE[k]);if(fe.length)e=P.pts.findIndex(p=>p.id===fe[0]);}
  if(e==null||e<0){/* 中心線らしい辺：まっすぐで縦に長く、いちばん左か右にある辺 */const b=G.bbox(G.flat(P.pts));let best=-1,bs=0;for(let i=0;i<n;i++){const a=P.pts[i],c=P.pts[(i+1)%n];if(a.ho||c.hi)continue;const L=Math.hypot(c.x-a.x,c.y-a.y),vert=Math.abs(c.y-a.y)/(L||1),edge=Math.min(Math.abs(a.x-b.x0)+Math.abs(c.x-b.x0),Math.abs(a.x-b.x0-b.w)+Math.abs(c.x-b.x0-b.w));const sc=L*vert-edge*3;if(vert>.9&&sc>bs){bs=sc;best=i}}e=best}
  if(e==null||e<0){toast('わの辺が見つかりません。中心の辺を右クリック →「この辺で全身に展開」を選んでください');return}
  app.apply(()=>{const A=P.pts[e],B=P.pts[(e+1)%n],dx=B.x-A.x,dy=B.y-A.y,l=Math.hypot(dx,dy)||1,u={x:dx/l,y:dy/l},R=v=>{const k=2*(v.x*u.x+v.y*u.y);return{x:k*u.x-v.x,y:k*u.y-v.y}},Rp=p=>{const r=R({x:p.x-A.x,y:p.y-A.y});return{x:+(A.x+r.x).toFixed(3),y:+(A.y+r.y).toFixed(3)}};
    const ring=[];for(let k=1;k<=n;k++)ring.push(P.pts[(e+k)%n]);/* ring: B ... A */const mid=ring.slice(1,-1),mir=mid.slice().reverse().map(p=>{const q=G.P(0,0);Object.assign(q,Rp(p));if(p.ho)q.hi=R(p.ho);if(p.hi)q.ho=R(p.hi);return q});
    const Bn=ring[0],An=ring[ring.length-1];delete Bn.hi;delete An.ho;P.pts=[Bn,...mid,An,...mir];if(P.foldE){delete P.foldE[A.id];if(!Object.keys(P.foldE).length)delete P.foldE}
    /* いせ・伸ばしなども反対側の辺へ */if(P.ez)for(let j=0;j+1<ring.length;j++){const z=P.ez[ring[j].id],d=j+1===ring.length-1?An:mir[mid.length-1-j];if(z)P.ez[d.id]={...z}}
    /* 製図線とタック・プリーツも反対側へ。わに届く線は、分けずにそのまま伸ばす */{const LM={},PM={},on=q=>Math.abs((q.x-A.x)*u.y-(q.y-A.y)*u.x)<.05,tk=(app.st.seams||[]).filter(m=>(m.kind==='tuck'||m.kind==='pleat')&&m.a&&m.b&&m.a.p===P.id&&m.b.p===P.id&&m.a.line&&m.b.line),use=new Set(tk.flatMap(m=>[m.a.line,m.b.line]));
      for(const L of (P.lines||[]).slice()){if(!L.mk&&!use.has(L.id)||on(L.a)&&on(L.b))continue;if(L.mk&&L.mk!=='div'&&!L.path&&!(PS.marks&&(PS.marks.LINES[L.mk]||{}).sh)&&(on(L.a)||on(L.b))){if(on(L.a))L.a={...L.a,...Rp(L.b)};else L.b={...L.b,...Rp(L.a)};continue}
        const M=JSON.parse(JSON.stringify(L));M.id=LM[L.id]=G.uid('l');Object.assign(M.a,Rp(L.a));Object.assign(M.b,Rp(L.b));if(M.td)M.td=-M.td;if(M.path)M.path=PM[L.path]=PM[L.path]||G.uid('lp');P.lines.push(M)}
      for(const m of tk){const c=JSON.parse(JSON.stringify(m));if(!LM[m.a.line]||!LM[m.b.line])continue;c.id=G.uid('s');c.a.line=LM[m.a.line];c.b.line=LM[m.b.line];app.st.seams.push(c)}}
    P.name=P.name.replace(/（半身）|（わ）/,'');P.rf=(P.rf||0)+1;return true});toast(`「${P.name}」を全身に展開しました`)};
/* グレーディング：サイズごとの差（幅・丈の合計 cm）をまとめて編集 → 全パーツに展開 */
app.gradeRuleDlg=()=>{const gr=app.st.grading;if(!gr){toast('先にグレーディングを始めてください');return}const bi=gr.sizes.indexOf(gr.base),R=gr.rule||{},F=[];
  for(const [i,z] of gr.sizes.entries()){if(z===gr.base)continue;const k=i-bi,r=R[z]||{w:+(app.opt.grW*k).toFixed(2),h:+(app.opt.grH*k).toFixed(2)};F.push(['w_'+z,`${z}：幅の差 (cm)`,r.w],['h_'+z,`${z}：丈の差 (cm)`,r.h])}
  F.push(['who','展開するパーツ',selIds().length?'sel':'all',{all:'全パーツ',sel:'選んだパーツ'}]);
  app.dialog(`グレードルール（基準 ${gr.base} からの差）`,F,v=>{app.apply(()=>{const nr={};for(const z of gr.sizes)if(z!==gr.base)nr[z]={w:+v['w_'+z]||0,h:+v['h_'+z]||0};gr.rule=nr;const L=v.who==='sel'?selIds().map(piece).filter(Boolean):app.st.pieces;for(const Q of L)if(!G.isLine(Q))G.autoGrade(Q,gr.sizes,gr.base,app.opt.grW,app.opt.grH,nr);app.opt.nest=true;return true});if(!window.__noToast)toast('グレードルールで全サイズに展開しました')},{any:true})};
/* サイズ別に書き出し：サイズごとに型紙を確定して、別々のファイル（ZIP）に */
app.gradeExport=()=>{const gr=app.st.grading;if(!gr||!PS.biz){toast('先にグレーディングを始めてください');return}const F=[];const nm=(app.st.doc&&app.st.doc.meta&&app.st.doc.meta.title)||'型紙';
  for(const z of gr.sizes){const st=JSON.parse(JSON.stringify(app.st));st.pieces=st.pieces.map(P=>{const Q=G.graded(P,z);const R=JSON.parse(JSON.stringify(Q));for(const p of R.pts)delete p.g;return R});delete st.grading;F.push(PS.biz.patFile(`${nm}_${z}`,st,app.body))}
  PS.biz.dl(PS.biz.zip(F),`${nm}_サイズ別.zip`);toast(`${gr.sizes.length}サイズ別に書き出しました`)};
app.saDlg=pid=>{const ids=selIds(),P0=piece(pid)||piece(ids[0]);if(!P0){toast('パーツを選んでください');return}const sel=(ids.length>1?ids:[P0.id]).map(piece).filter(Boolean);
  const bottomEdges=P=>{const F=G.flat(P.pts),b=G.bbox(F),n=P.pts.length,out=[];for(let i=0;i<n;i++){const a=P.pts[i],c=P.pts[(i+1)%n];if(a.y>b.y0+b.h*.85&&c.y>b.y0+b.h*.85&&Math.abs(c.x-a.x)>b.w*.15)out.push(a.id)}return out};
  app.dialog(`縫い代を設定 — ${sel.length>1?sel.length+'枚':P0.name}`,[['w','縫い代 (cm)',P0.sa??1],['hem','裾（下の辺）の縫い代 (cm)　0＝同じ',0],['who',sel.length>1?'選んだパーツ':'このパーツ',sel.length>1?'sel':'one',sel.length>1?{sel:`選んだ ${sel.length} 枚`,all:'すべてのパーツ'}:{one:'このパーツだけ',all:'すべてのパーツ'}],['keep','辺ごとに決めた幅','keep',{keep:'辺ごとの幅は残す',reset:'全部この幅にそろえる'}]],
    v=>app.apply(()=>{const L=v.who==='all'?app.st.pieces.filter(P=>!G.isLine(P)):sel;for(const P of L){P.sa=Math.max(0,+v.w||0);if(v.keep==='reset')delete P.saE;if(+v.hem>0){P.saE=P.saE||{};for(const id of bottomEdges(P))P.saE[id]=+v.hem}}if(!window.__noToast)toast(`縫い代を ${v.w} cm にしました${+v.hem>0?`（裾 ${v.hem} cm）`:''}・${L.length}枚`);return true}),{any:true});
  setTimeout(()=>{const f=document.querySelector('.dlg form');if(!f||f.querySelector('.saq'))return;const r=document.createElement('div');r.className='saq';r.style.cssText='display:flex;gap:4px;flex-wrap:wrap;margin:2px 0 8px';r.innerHTML='<span style="font-size:11px;opacity:.7;align-self:center">よく使う幅：</span>'+[.5,.7,1,1.5,2,3,4].map(x=>`<button type="button" class="btn" data-w="${x}" style="height:22px;padding:0 8px">${x}</button>`).join('');const inp=f.querySelector('input');if(inp)inp.closest('.row,label,div').after(r);r.onclick=e=>{const b=e.target.closest('[data-w]');if(!b||!inp)return;inp.value=b.dataset.w;inp.dispatchEvent(new Event('input',{bubbles:true}));inp.dispatchEvent(new Event('change',{bubbles:true}))}},30)};
app.pieceInfo=pid=>{const P=piece(pid);if(!P)return;const F=G.flat(P.pts),b=G.bbox(F),n=P.pts.length;let per=0;for(let i=0;i<(P.open?n-1:n);i++)per+=G.segLen(P,i);const A=Math.abs(G.area(F)),sa=P.sa??1,Asa=A+per*sa+Math.PI*sa*sa;
  const seams=app.st.seams.filter(m=>[m.a,m.b].some(x=>x&&G.parts(x).some(q=>q.p===P.id))),fab=(C.FAB[P.fabric]||{}).name||P.fabric||'—',cut=G.cuts(P).label;
  const darts=(P.darts||[]).length,notch=(P.notches||[]).length,lines=(P.lines||[]).length,saE=Object.keys(P.saE||{}).length;const f=x=>app.fmtL?app.fmtL(x):x.toFixed(1)+' cm';
  const rows=[['名前',P.name],['大きさ（幅 × 高さ）',`${f(b.w)} × ${f(b.h)}`],['面積（できあがり線）',(A/1e4).toFixed(4)+' m²（'+A.toFixed(0)+' cm²）'],['面積（縫い代こみ・約）',(Asa/1e4).toFixed(4)+' m²'],['外周の長さ',f(per)],['縫い代',`${sa} cm${saE?`（辺ごとに違う幅 ${saE} 本）`:''}`],['アンカーポイント',n+' 個'],['縫い合わせ',seams.length+' 本'],['ダーツ・内部線・合印',`${darts}・${lines}・${notch}`],['生地',fab],['裁断枚数',cut],['地の目',G.grainDeg(P)+'°'],['ロック／非表示',(P.locked?'ロック':'—')+'／'+(P.hidden?'隠す':'—')]];
  const d=document.createElement('div');d.className='prowrap';d.innerHTML=`<div class="probox" style="width:min(460px,94vw);max-height:86vh"><div class="prohead"><h2>パーツ情報</h2><span style="flex:1"></span><button class="btn" data-cp>コピー</button><button class="btn" data-x>閉じる</button></div><div class="probody" style="padding:10px 16px;overflow:auto"><table style="width:100%;border-collapse:collapse;font-size:12.5px">${rows.map(([k,v])=>`<tr><td style="opacity:.7;padding:5px 8px 5px 0;white-space:nowrap">${k}</td><td style="padding:5px 0">${String(v).replace(/</g,'&lt;')}</td></tr>`).join('')}</table></div></div>`;document.body.appendChild(d);
  d.querySelector('[data-x]').onclick=()=>d.remove();d.addEventListener('pointerdown',e=>{if(e.target===d)d.remove()});d.querySelector('[data-cp]').onclick=()=>{navigator.clipboard&&navigator.clipboard.writeText(rows.map(r=>r.join('\t')).join('\n'));toast('パーツ情報をコピーしました')}};
app.autoSA=()=>{const ids=selIds(),L=(ids.length?ids.map(piece):app.st.pieces).filter(P=>P&&!G.isLine(P));app.dialog(`縫い代を一括で付ける（${L.length}枚）`,[['w','縫い代の幅 (cm)',1],['keep','辺ごとに決めた幅','reset',{reset:'全部この幅にそろえる',keep:'辺ごとの幅は残す'}]],v=>app.apply(()=>{if(!window.__noToast)app.autoSnap('縫い代の一括');for(const P of L){P.sa=v.w;if(v.keep==='reset')delete P.saE}return true}),{any:true})};
/* 衿ぐり・袖ぐり：選んだ辺をカーブのまま指定の長さに */
app.autoCurveLen=()=>{const s=app.sel;if(s.type!=='edge'){toast('先に A で衿ぐり・袖ぐりの辺を選んでください');return}app.ctxRun('eLen',s.p,s.i)};
/* 選択＞共通・再選択（⌘6）・選択範囲を反転 */
app.selSame=k=>{const P=piece(app.sel.p);if(!P){toast('先に基準になるものを1つ選んでください');return}const f={fill:Q=>(Q.color||'')===(P.color||''),kind:Q=>(Q.kind||'piece')===(P.kind||'piece'),fabric:Q=>(Q.fabric||'')===(P.fabric||''),layer:Q=>(Q.lyr||'')===(P.lyr||'')}[k];if(!f)return;
  const L=app.st.pieces.filter(Q=>!Q.hidden&&!Q.locked&&f(Q)).map(Q=>Q.id);app.lastSame=k;app.select({type:'piece',p:L[0],multi:L.slice(1)});toast(`${L.length}個を選びました`)};
/* ドキュメント設定（イラレの ⌘⌥P）：用紙サイズと向き。2D に用紙の枠を出す */
app.docSetup=()=>{const D=app.st.doc||{w:0,h:0,show:true},PR={A0:[84.1,118.9],A1:[59.4,84.1],A2:[42,59.4],A3:[29.7,42],A4:[21,29.7],B1:[72.8,103],B2:[51.5,72.8],B3:[36.4,51.5],B4:[25.7,36.4],'マーカー紙 (110cm幅)':[110,200],'マーカー紙 (150cm幅)':[150,200]};
  const d=document.createElement('div');d.className='dlg';const land=D.w>D.h,cur=Object.keys(PR).find(k=>{const [a,b]=PR[k];return(Math.abs(Math.min(D.w,D.h)-a)<.05&&Math.abs(Math.max(D.w,D.h)-b)<.05)})||(D.w>0?'custom':'none');
  d.innerHTML=`<form><h3>ドキュメント設定</h3><div class="row"><label for="ds-p">用紙サイズ</label><select id="ds-p"><option value="none">なし</option>${Object.keys(PR).map(k=>`<option${k===cur?' selected':''}>${k}</option>`).join('')}<option value="custom"${cur==='custom'?' selected':''}>カスタム</option></select></div><div class="row"><label for="ds-w">幅 (cm)</label><input type="number" step="0.1" id="ds-w" value="${D.w||21}"></div><div class="row"><label for="ds-h">高さ (cm)</label><input type="number" step="0.1" id="ds-h" value="${D.h||29.7}"></div><div class="row"><label for="ds-o">方向</label><select id="ds-o"><option value="p">縦</option><option value="l"${land?' selected':''}>横</option></select></div><div class="row"><label for="ds-u">単位</label><select id="ds-u">${Object.entries({cm:'cm（センチ）',mm:'mm（ミリ）',in:'inch（インチ）',px:'px',pt:'pt'}).map(([v,l])=>`<option value="${v}"${v===app.unit()?' selected':''}>${l}</option>`).join('')}</select></div><div class="row"><label for="ds-sa">既定の縫い代 (cm)</label><input type="number" step="0.1" min="0" id="ds-sa" value="${(app.st.doc&&app.st.doc.saDef)??1}"></div><div class="row"><label for="ds-s">用紙の枠を表示</label><input type="checkbox" id="ds-s"${D.show!==false?' checked':''}></div><div class="btns" style="justify-content:flex-end"><button type="button" class="btn" data-x>キャンセル</button><button class="btn primary">OK</button></div></form>`;
  document.body.appendChild(d);const q=x=>d.querySelector(x),close=()=>{app.unitTmp=null;d.remove()},LN=['#ds-w','#ds-h','#ds-sa'];unitize(d);
  /* 単位を選び直したら、幅・高さ・縫い代もその単位に直して見せる */q('#ds-u').onchange=()=>{const v=LN.map(k=>app.cmOf(q(k)));app.unitTmp=q('#ds-u').value;LN.forEach((k,i)=>app.setCm(q(k),v[i]||0))};
  const fit=()=>{const k=q('#ds-p').value;if(PR[k]){let [a,b]=PR[k];if(q('#ds-o').value==='l')[a,b]=[b,a];app.setCm(q('#ds-w'),a);app.setCm(q('#ds-h'),b)}};
  q('#ds-p').onchange=fit;q('#ds-o').onchange=()=>{const w=q('#ds-w').value,h=q('#ds-h').value,l=q('#ds-o').value==='l';if((app.cmOf(q('#ds-w'))>app.cmOf(q('#ds-h')))!==l){q('#ds-w').value=h;q('#ds-h').value=w}};
  q('#ds-w').oninput=q('#ds-h').oninput=()=>{q('#ds-p').value='custom'};
  q('[data-x]').onclick=close;d.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
  q('form').onsubmit=e=>{e.preventDefault();const none=q('#ds-p').value==='none',w=app.cmOf(q('#ds-w'))||0,h=app.cmOf(q('#ds-h'))||0,show=q('#ds-s').checked;const u=q('#ds-u').value,sa=Math.max(0,app.cmOf(q('#ds-sa'))||0);close();const u0=app.unit();app.apply(()=>{/* 品番・メモ・保存した表示などは残す */const DD=app.st.doc=app.st.doc||{};if(none){DD.w=0;DD.h=0}else Object.assign(DD,{w:Math.max(1,w),h:Math.max(1,h),show});DD.saDef=sa;DD.unit=u;return true});if(u!==u0||u!==app.opt.unit){app.opt.unit=u;store.set('opt',app.opt);app.panel();const h2=$('#u2d');if(h2)h2.textContent=app.uLabel()}}};
app.openShortcuts=()=>{location.hash='#settings';setTimeout(()=>{const h=[...document.querySelectorAll('#setpanel h3')].find(x=>x.textContent.trim()==='キーボードショートカット');if(h)h.scrollIntoView({block:'start'})},150)};
/* 重ね順（イラレと同じ）：パーツ・内部線・ガイド（パス）を種類に関係なく1つの重ね順に並べて入れ替える。
   パーツは st.pieces の並び（z＝番号）、ガイドと前後に出した内部線は z（パーツ番号のあいだの小数）で位置が決まる。
   内部線は z が無ければ自分のパーツと一緒に描く（今までどおり）。動かすと z を持ち、ほかのパーツの上や下にも出せる。
   同じレイヤーの中だけで動かす。dir：1 前面へ／-1 背面へ、top：最前面へ・最背面へ */
app.zStack=(dir,top)=>{const st=app.st,E=PS.editor,M=E.mixGet(app.sel),gLy=g=>PS.gLy?PS.gLy(g):g.lyr;
  const selP=new Set(M.P),selD=new Set(M.D),selK=new Set(),selT=new Set(M.T||[]);
  for(const k of M.K){if(k.t!=='line')continue;const P=piece(k.p),L=P&&(P.lines||[]).find(x=>x.id===k.id);if(!L)continue;for(const Q of P.lines)if(Q===L||(L.path&&Q.path===L.path))selK.add(Q)}
  const items=[];st.pieces.forEach((P,i)=>{items.push({t:'P',o:P,z:i,ly:P.lyr||''});for(const L of P.lines||[]){if(L.z==null&&!selK.has(L))continue;items.push({t:'K',o:L,P,z:L.z!=null?L.z:i+.5,ly:L.lyr||P.lyr||''})}});
  for(const g of st.guides||[])if(g.k==='path'||g.z!=null)items.push({t:'D',o:g,z:E.gZ(g),ly:gLy(g)||''});
  (st.texts||[]).forEach((T,i)=>{if(T.z!=null||selT.has(T.id))items.push({t:'T',o:T,z:T.z??2e5+i,ly:T.lyr||''})});
  items.forEach((x,i)=>x.i=i);items.sort((a,b)=>a.z-b.z||a.i-b.i);
  const isSel=x=>x.t==='P'?selP.has(x.o.id):x.t==='D'?selD.has(x.o.id):x.t==='T'?selT.has(x.o.id):selK.has(x.o);
  const me=items.filter(isSel);if(!me.length)return false;
  /* 動かす：選んだ物をまとめて（並びは保つ）、同じレイヤーのほかの物1つ分（最前面・最背面ならその端）へ */
  let moved=false;const lys=new Set(me.map(x=>x.ly));
  for(const ly of lys){const grp=me.filter(x=>x.ly===ly);const rest=items.filter(x=>!grp.includes(x));const pos=rest.map((x,i)=>x.ly===ly?i:-1).filter(i=>i>=0);
    const firstI=items.indexOf(grp[0]),lastI=items.indexOf(grp[grp.length-1]);const before=items.slice(0,firstI).filter(x=>!grp.includes(x)).length,beforeL=items.slice(0,lastI).filter(x=>!grp.includes(x)).length;
    let at;if(!pos.length)continue;
    if(top)at=dir>0?pos[pos.length-1]+1:pos[0];
    else if(dir>0){const nx=pos.find(i=>i>=beforeL);if(nx==null)continue;at=nx+1}
    else{const pv=[...pos].reverse().find(i=>i<before);if(pv==null)continue;at=pv}
    const nw=[...rest.slice(0,at),...grp,...rest.slice(at)];if(nw.every((x,i)=>x===items[i]))continue;items.splice(0,items.length,...nw);moved=true}
  if(!moved)return false;
  /* 書き戻す：パーツの並び＋あいだの物の z */
  const pcs=[];let gap=[];const flush=()=>{const n=gap.length,b=pcs.length-1;gap.forEach((x,k)=>{const z=b+(k+1)/(n+1);x.o.z=+z.toFixed(6)});gap=[]};
  for(const x of items){if(x.t==='P'){flush();pcs.push(x.o)}else gap.push(x)}flush();
  st.pieces.splice(0,st.pieces.length,...pcs);app.__zw=1;return true};
app.selStack=dir=>{const P=piece(app.sel.p);const L0=app.st.pieces.filter(Q=>!Q.hidden&&!Q.locked);if(!P){const Q=dir>0?L0[0]:L0[L0.length-1];if(Q){app.select({type:'piece',p:Q.id});E.render()}return}const bb=Q=>{const b=G.bbox(G.flat(Q.pts,Q.open));return{x:b.x0+Q.ox,y:b.y0+Q.oy,X:b.x1+Q.ox,Y:b.y1+Q.oy}},a=bb(P),A=app.st.pieces,i=A.indexOf(P);
  for(let j=i+dir;j>=0&&j<A.length;j+=dir){const Q=A[j];if(Q.hidden||Q.locked)continue;const b=bb(Q);if(b.x<a.X&&b.X>a.x&&b.y<a.Y&&b.Y>a.y){app.select({type:'piece',p:Q.id});return}}/* 重なっている物がなければ、並び順で次（前）のパーツへ（キーボードだけで全部を順に選べる） */const k=L0.indexOf(P),Q=L0[(k+dir+L0.length)%L0.length];if(Q&&Q!==P){app.select({type:'piece',p:Q.id});E.render();app.hint(`「${Q.name}」（重なっている物がないので並び順で次へ）`)}};
app.reselect=()=>{if(!app.lastSame){toast('再選択：まだ「選択＞共通」を使っていません');return}app.selSame(app.lastSame)};
app.selInverse=()=>{const cur=new Set(selIds()),L=app.st.pieces.filter(Q=>!Q.hidden&&!Q.locked&&!cur.has(Q.id)).map(Q=>Q.id);if(!L.length){app.select({type:null});return}app.select({type:'piece',p:L[0],multi:L.slice(1)})};
/* ⌘⌥J 平均：選んだアンカーの位置をそろえる（Shiftで水平だけ・何もなしで両方） */
app.averagePts=()=>{const s=app.sel;if(s.type!=='point')return;const L=[{p:s.p,i:s.i},...(s.more||[])].map(m=>{const P=piece(m.p);return P&&P.pts[m.i]?{P,p:P.pts[m.i]}:null}).filter(Boolean);if(L.length<2){toast('A で2つ以上のアンカーを選んでください');return}
  const cx=L.reduce((t,o)=>t+o.p.x+o.P.ox,0)/L.length,cy=L.reduce((t,o)=>t+o.p.y+o.P.oy,0)/L.length;app.apply(()=>{for(const o of L){o.p.x=+(cx-o.P.ox).toFixed(2);o.p.y=+(cy-o.P.oy).toFixed(2)}return true});toast('点を平均の位置にそろえました')};
function load(st){app._fresh=true;liftLines(st);tidyNames(st);app.st=st;app.sel={type:null};app.pending=null;if(!$('#svg').clientWidth)app.needFit=true;E.fit();E.render();app.panel();scheduleRebuild(false)}
/* ひな形の「袖山のいせ」「後ろ肩のいせ」などわざと長さを変えてある縫い目は、いせ量として登録（注意が出ないように） */function presetEase(d){try{const L=x=>G.parts(x).reduce((t,q)=>{const P=d.pieces.find(y=>y.id===q.p),sp=P&&G.sidePts(P,q);return t+(sp?G.polyLen(sp):0)},0);for(const m of d.seams||[]){if(m.kind||m.ease)continue;const df=L(m.a)-L(m.b);if(Math.abs(df)>.25&&Math.abs(df)<=3)m.ease=+df.toFixed(2)}}catch(e){}return d}
function fromPreset(k){const snap=app.st?JSON.stringify(app.st):null;load(presetEase(PS.presets[k].make()));if(snap){undo.push(snap);redo.length=0}store.set('st',app.st)}
/* 操作の手応え：取り消し／やり直しで変わったパーツを一瞬光らせる（どこが戻ったか分かる） */
const FL={ids:[],t:0};const flashApply=()=>{const dt=performance.now()-FL.t;if(dt>700||!FL.ids.length)return;for(const id of FL.ids)for(const el of document.querySelectorAll(`#svg [data-p="${id}"]`))if(!el.classList.contains('flashP')){el.style.animationDelay=-dt+'ms';el.classList.add('flashP')}};E.postRender=flashApply;
const flashChanged=(a,b)=>{try{const m=new Map(a.pieces.map(P=>[P.id,JSON.stringify(P)]));FL.ids=b.pieces.filter(P=>m.get(P.id)!==JSON.stringify(P)).map(P=>P.id);FL.t=performance.now();flashApply()}catch(e){}};
function doUndo(){if(E.drawUndo&&E.drawUndo())return;if(!undo.length){toast('これ以上戻せません');return}const a=app.st;redo.push(JSON.stringify(app.st));app.st=JSON.parse(undo.pop());app.sel={type:null};store.set('st',app.st);E.render();app.panel();scheduleRebuild();flashChanged(a,app.st)}
function doRedo(){if(!redo.length){toast('これ以上やり直せません');return}const a=app.st;undo.push(JSON.stringify(app.st));app.st=JSON.parse(redo.pop());store.set('st',app.st);E.render();app.panel();scheduleRebuild();flashChanged(a,app.st)}
/* Delete キー：最後にクリックしたのがレイヤーパネルの行なら、その行を消す。それ以外は選んでいる物を消す */const delKey=()=>{if(!(PS.layers&&PS.layers.delHi&&PS.layers.delHi()))delSel()};
/* fn の中の変更を1回の ⌘Z にまとめる */app.once=fn=>{const n0=undo.length;fn();if(undo.length>n0+1)undo.splice(n0+1,undo.length-n0-1)};
function delSel(){/* ガイドの点・辺だけを A で選んでいる時：そこだけ消して、開いたまま残す */if(app.tool==='direct'&&E.gqDel&&(app.sel.gq||((app.sel.type==='point'||app.sel.type==='edge')&&(app.sel.gx||[]).length))){let r;app.once(()=>{r=E.gqDel();if(r==='more')delSel()});if(r)return}
  const s=app.sel;/* イラレと同じ：パーツ・内部線・ガイドが混ざった選択は全部いっしょに消す */if(E.mixGet&&((s.gx||[]).length||(s.tx||[]).length||(s.type==='piece'&&(s.xtra||[]).length)||(s.type==='guide'&&(s.xtra||[]).length))){const M=E.mixGet(s),pi=new Set(M.P),gi=new Set(M.D);app.apply(()=>{for(const k of M.K){const P=piece(k.p);if(!P||pi.has(P.id))continue;if(k.t==='line')P.lines=(P.lines||[]).filter(x=>x.id!==k.id);else P.shapes=(P.shapes||[]).filter(x=>x.id!==k.id)}app.st.pieces=app.st.pieces.filter(P=>!pi.has(P.id));app.st.seams=app.st.seams.filter(m=>![m.a,m.b].some(x=>G.parts(x).some(q=>pi.has(q.p))));app.st.guides=(app.st.guides||[]).filter(g=>!gi.has(g.id));if((M.T||[]).length){const ti=new Set(M.T);app.st.texts=(app.st.texts||[]).filter(t=>!ti.has(t.id))}app.sel={type:null};return true});return}
  if(s.type==='text'){app.apply(()=>{app.st.texts=(app.st.texts||[]).filter(t=>t.id!==s.t);return true});app.select({type:null});return}
  if(s.type==='piece'&&(s.multi||[]).length){const ids=new Set([s.p,...s.multi]);app.apply(()=>{app.st.pieces=app.st.pieces.filter(P=>!ids.has(P.id));app.st.seams=app.st.seams.filter(m=>![m.a,m.b].some(x=>G.parts(x).some(q=>ids.has(q.p))));app.sel={type:null};return true});return}
  if(s.type==='ishape'){app.apply(()=>{const P=piece(s.p);P.shapes=(P.shapes||[]).filter(x=>x.id!==s.s);app.sel={type:null};return true});return}
  if(s.type==='guide'){app.apply(()=>{const gi=new Set([s.g,...(s.more||[])]);app.st.guides=(app.st.guides||[]).filter(g=>!gi.has(g.id));app.sel={type:null};return true});return}
  /* A で選んだ点・辺・内部線の端・内部図形を消す。パーツは点を消しても辺を消しても、輪郭を閉じたまま残す（穴を空けない）。線は、イラレと同じくつながる線も消えて開いたパスになる */
  if(s.type==='edge'||((s.xtra||[]).length&&['point','line','ishape'].includes(s.type))||(s.type==='point'&&app.tool!=='adel'&&app.tool!=='curve'&&(app.opt.aiDelPt!==false||[{p:s.p},...(s.more||[])].every(m=>{const Q=piece(m.p);return Q&&Q.kind==='line'})))){const by={},add=(p,i)=>(by[p]||(by[p]=new Set())).add(i);
    const keep={},flatE=[];if(s.type==='edge'){const eg={};for(const m of [{p:s.p,i:s.i},...(s.more||[])]){const P=piece(m.p);if(P&&!P.locked&&!P.open&&!G.isLine(P))(eg[P.id]||(eg[P.id]=new Set())).add(m.i);else add(m.p,m.i)}
      /* パーツの辺：続いた辺の間の点を消して、両端をまっすぐ結ぶ。全部の辺を選んでいる時は、パーツごと消す */
      for(const [pid,D] of Object.entries(eg)){const P=piece(pid),n=P.pts.length;if(D.size>=n){for(const i of D)add(pid,i);continue}keep[pid]=new Set();for(const i of D){if(D.has((i-1+n)%n))keep[pid].add(i);else{let j=(i+1)%n;while(D.has(j))j=(j+1)%n;flatE.push({p:pid,a:P.pts[i].id,b:P.pts[j].id})}}}
      if(!Object.keys(by).length&&!(s.xtra||[]).length&&Object.values(keep).every(k=>!k.size)&&flatE.every(x=>{const P=piece(x.p),a=P.pts[G.idx(P,x.a)],b=P.pts[G.idx(P,x.b)];return !a.ho&&!b.hi})){toast('まっすぐな辺は、穴が空かないようにそのまま残します（開きたい時は 右クリック → パス →「パスを開く」か、はさみ）');return}}
    if(s.type==='point')for(const m of [{p:s.p,i:s.i},...(s.more||[])]){const P=piece(m.p);if(P&&!P.locked&&!P.open&&!G.isLine(P))(keep[P.id]||(keep[P.id]=new Set())).add(m.i)}
    /* 全部の点を選んでいる時は、パーツごと消す */for(const k in keep)if(keep[k].size>=piece(k).pts.length)delete keep[k];
    for(const k in keep)if(piece(k).pts.length-keep[k].size<3){toast('点が3つ未満になるので消せません（パーツごと消す時は V で選んで Delete）');return}
    if(s.type==='point')for(const m of [{p:s.p,i:s.i},...(s.more||[])]){const P=piece(m.p);if(!P||keep[P.id])continue;const n=P.pts.length;if(P.open){if(m.i>0)add(m.p,m.i-1);if(m.i<n-1)add(m.p,m.i)}else{add(m.p,(m.i-1+n)%n);add(m.p,m.i)}}
    let made=0,lost=0,gone=0;const left=[];
    app.apply(()=>{for(const [pid,I] of Object.entries(keep)){const P=piece(pid);for(const i of [...I].sort((a,b)=>b-a))if(E.delAnchor(P,i,true)!==false)gone++;left.push(pid)}
      for(const x of flatE){const P=piece(x.p),a=P.pts[G.idx(P,x.a)],b=P.pts[G.idx(P,x.b)];if(!a||!b)continue;delete a.ho;delete b.hi;for(const q of [a,b]){delete q.auto;q.smooth=false}gone++}
      for(const m of s.xtra||[]){const P=piece(m.p);if(!P)continue;if(m.l){const L=(P.lines||[]).find(x=>x.id===m.l);if(L){P.lines.splice(P.lines.indexOf(L),1);gone++}}else if(m.s){const k=(P.shapes||[]).findIndex(x=>x.id===m.s);if(k>=0){P.shapes.splice(k,1);gone++}}}
      if(s.type==='line'&&!(s.xtra||[]).some(m=>m.l===s.l)){const P=piece(s.p);if(P&&P.lines){const k=P.lines.findIndex(x=>x.id===s.l);if(k>=0){P.lines.splice(k,1);gone++}}}
      for(const [pid,D] of Object.entries(by)){const P=piece(pid);if(!P||P.locked)continue;const n=P.pts.length,ne=P.open?n-1:n,chains=[];let cur=null;
        const start=P.open?0:(()=>{for(let k=0;k<ne;k++)if(D.has(k))return(k+1)%ne;return 0})();
        for(let c=0;c<ne;c++){const e=(start+c)%ne;if(D.has(e)){if(cur){chains.push(cur);cur=null}continue}if(!cur)cur=[e];else cur.push(e)}if(cur)chains.push(cur);
        const pidSeams=app.st.seams.filter(m=>[m.a,m.b].some(x=>G.parts(x).some(q=>q.p===P.id)));lost+=pidSeams.length;app.st.seams=app.st.seams.filter(m=>!pidSeams.includes(m));
        const mk=ch=>{const ids=[...ch,(ch[ch.length-1]+1)%n];return ids.map((k,j)=>{const p=JSON.parse(JSON.stringify(P.pts[k]));if(j===0)delete p.hi;if(j===ids.length-1)delete p.ho;return p})};
        if(!chains.length){app.st.pieces=app.st.pieces.filter(q=>q!==P);gone++;continue}
        const base=JSON.parse(JSON.stringify(P)),toLine=Q=>{Q.open=true;if(Q.kind!=='line'){/* つなぎ直した時に戻せるように、元の生地と色を覚えておく */Q.was={fabric:Q.fabric,color:Q.color};Q.kind='line';Q.fabric=null;Q.color='none'}};
        /* P.pts を書き換える前に、全部の区間を切り出しておく */const cut=chains.map(mk);P.pts=cut[0];toLine(P);made++;left.push(P.id);
        for(const pts of cut.slice(1)){const Q=app.clonePiece?app.clonePiece(base,0,0):null;if(!Q)continue;Q.pts=pts.map(p=>({...p,id:G.uid('p')}));toLine(Q);Q.name=P.name;delete Q.lines;app.st.pieces.splice(app.st.pieces.indexOf(P)+1,0,Q);made++;left.push(Q.id)}}
      /* イラレと同じ：残ったパスが選ばれた状態になり、もう一度 Delete で全部消える */app.sel=left.length?{type:'piece',p:left[0],multi:left.slice(1)}:{type:null};return made+gone>0});
    toast(Object.keys(keep).length&&!made&&!lost?(flatE.length?'辺を消して、両端をまっすぐつなぎました。⌘Zで戻す':'アンカーを消しました（輪郭はつながったままです）。⌘Zで戻す'):`消しました${made?`（残りは ${made} 本の開いたパス）`:''}${lost?`。この型紙の縫い合わせ ${lost} 本も外れました`:''}。⌘Zで戻す`);return}
  if(s.type==='point'&&(s.more||[]).length){/* 型紙の点を複数：形は閉じたまま点だけ消す */let bad=0;app.apply(()=>{const by={};for(const m of [{p:s.p,i:s.i},...s.more])(by[m.p]||(by[m.p]=[])).push(m.i);for(const [pid,I] of Object.entries(by)){const P=piece(pid);if(!P)continue;if(P.pts.length-I.length<3){bad++;continue}/* 縫い合わせは外さない：縫い目の端をとなりの点へ移す */for(const i of I.slice().sort((a,b)=>b-a))E.delAnchor(P,i,true)}app.sel={type:'piece',p:s.p};return true});if(bad)toast('点が3つ未満になるので、消せないパーツがありました');return}
  if(s.type==='point')app.apply(()=>{const P=piece(s.p);if(P.pts.length<=((P.open||G.isLine(P))?2:3)){toast('点は3つ以上必要です');return false}/* 縫い合わせは外さない（縫い目の端をとなりの点へ） */if(E.delAnchor(P,s.i,true)===false)return false;app.sel={type:'piece',p:P.id};return true});
  else if(s.type==='seam')app.apply(()=>{const ids=new Set([s.s,...(s.more||[])]);app.st.seams=app.st.seams.filter(m=>!ids.has(m.id));app.sel={type:null};return true});
  else if(s.type==='stitch')app.apply(()=>{const P=piece(s.p);P.stitches=(P.stitches||[]).filter(t=>t.id!==s.t);app.sel={type:null};return true});
  else if(s.type==='prt')app.apply(()=>{const P=piece(s.p);P.prints=(P.prints||[]).filter(r=>r.id!==s.r);app.sel={type:null};return true});
  else if(s.type==='tack')app.apply(()=>{app.st.tacks=(app.st.tacks||[]).filter(t=>t.id!==s.k);app.sel={type:null};return true});
  else if(s.type==='btn')app.apply(()=>{const P=piece(s.p);P.buttons=(P.buttons||[]).filter(b=>b.id!==s.b);app.sel={type:null};return true});
  else if(s.type==='notch')app.apply(()=>{const P=piece(s.p);P.notches=(P.notches||[]).filter(n=>n.id!==s.n);app.sel={type:null};return true});
  else if(s.type==='line')app.apply(()=>{const P=piece(s.p),L0=P.lines.find(l=>l.id===s.l),ids=new Set(L0&&L0.path&&app.tool!=='direct'?P.lines.filter(l=>l.path===L0.path).map(l=>l.id):[s.l]);/* A で端の点を選んでいる時は、その点につながる線を全部消す（イラレと同じ） */if(L0&&L0.path&&s.le&&app.tool==='direct'){const w=L0[s.le];for(const M of P.lines)if(M.path===L0.path&&['a','b'].some(k=>Math.abs(M[k].x-w.x)<1e-6&&Math.abs(M[k].y-w.y)<1e-6))ids.add(M.id)}/* V で選んでいればパス全体、A なら1本だけ消す（イラレと同じ） */P.lines=P.lines.filter(l=>!ids.has(l.id));app.st.seams=app.st.seams.filter(m=>![m.a,m.b].some(x=>G.parts(x).some(q=>ids.has(q.line))));app.sel={type:null};return true});
  else if(s.type==='piece')app.apply(()=>{app.st.pieces=app.st.pieces.filter(p=>p.id!==s.p);app.st.seams=app.st.seams.filter(m=>![m.a,m.b].some(x=>G.parts(x).some(q=>q.p===s.p)));app.sel={type:null};return true})}

/* ---------- パネル ---------- */
/* ---------- 単位（中身はいつも cm。表示と入力だけを選んだ単位にする） ---------- */
const UF={cm:1,mm:10,in:1/2.54,px:96/2.54,pt:72/2.54},UL={cm:'cm',mm:'mm',in:'inch',px:'px',pt:'pt'},UD={cm:1,mm:0,in:2,px:0,pt:0};
/* Web 版（https）だけ：オフラインで使えるようにする（デスクトップ版・ファイルで開いたときは何もしない） */if('serviceWorker' in navigator&&location.protocol==='https:'&&!window.desktop&&window.top===window){navigator.serviceWorker.register('sw.js').catch(()=>{});navigator.serviceWorker.addEventListener('message',e=>{if(e.data==='ps-update')toast('新しい版があります。再読み込みで更新します')})}
app.toolList=()=>TL.slice();/* 矢印キーで動く量（cm）。設定は mm（keyIncMm）。前の cm の設定も読む */app.keyStep=()=>{const o=app.opt||{};return o.keyIncMm!=null&&+o.keyIncMm>0?+o.keyIncMm/10:o.keyInc!=null&&+o.keyInc>0?+o.keyInc:.1};/* 定規の原点（イラレと同じ：定規の角からドラッグで動かす） */app.org=()=>(app.st&&app.st.doc&&app.st.doc.org)||{x:0,y:0};app.unit=()=>{/* ドキュメント設定で単位を選び直している間は、その単位で見せる */if(UF[app.unitTmp])return app.unitTmp;const u=(app.st&&app.st.doc&&app.st.doc.unit)||app.opt.unit;return UF[u]?u:'cm'};
/* 見やすさ：言語・大きさ・ハイコントラスト・タッチ用の大きいボタン */app.a11y=()=>{const o=app.opt,h=document.documentElement,z=+o.uiScale||1;h.classList.toggle('hc',!!o.hc);h.classList.toggle('bigui',!!o.bigUI);if(window.desktop&&window.desktop.setZoom)window.desktop.setZoom(z);else h.style.zoom=z===1?'':z;if(PS.i18n)PS.i18n.set(o.lang||'ja')};setTimeout(()=>app.a11y(),500);app.uLabel=()=>UL[app.unit()];
app.fmtN=(cm,extra)=>{const u=app.unit(),d=UD[u]+(extra||0);return (+(cm*UF[u]).toFixed(d)).toString()};
app.fmtL=(cm,extra)=>app.fmtN(cm,extra)+' '+app.uLabel();
/* 辺の長さ：0.01mm まで（mm は小数2桁、cm は3桁、inch は3桁）。端数の無い長さは 290 のまま */
app.fmtEN=cm=>app.fmtN(cm,app.unit()==='in'?1:2);app.fmtEL=cm=>app.fmtEN(cm)+' '+app.uLabel();
/* 数値欄の計算式（イラレと同じ）：50+2・120/4・30*2・(10+5)*2。単位つきの数（5mm＋2cm）も混ぜられる。tok(n,単位) で各数を換算
   全角の数字・記号（５０／２・（１０＋５）×２）や x（30x2）、演算子の前後のスペースもそのまま使える */
const exprNorm=str=>String(str).replace(/[０-９]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xFEE0)).replace(/[×＊✕]/g,'*').replace(/[÷／]/g,'/').replace(/＋/g,'+').replace(/[－−ー–—]/g,'-').replace(/（/g,'(').replace(/）/g,')').replace(/[．。]/g,'.').replace(/[，、]/g,',').replace(/(\d)\s*,\s*(?=\d)/g,'$1.').replace(/([\d.)])\s*[xX]\s*(?=[\d.(])/g,'$1*').replace(/[°%]/g,'').replace(/\s+/g,'');
app.evalExpr=(str,tok)=>{const src=exprNorm(str);let i=0;
  const num=()=>{const m=src.slice(i).match(/^(\d*\.?\d+)(cm|mm|m|inch|in|"|px|pt)?/i);if(!m)throw 0;i+=m[0].length;return tok?tok(+m[1],(m[2]||'').toLowerCase()):+m[1]};
  const atom=()=>{if(src[i]==='-'){i++;return-atom()}if(src[i]==='+'){i++;return atom()}if(src[i]==='('){i++;const v=add();if(src[i]!==')')throw 0;i++;return v}return num()};
  const mul=()=>{let v=atom();while(src[i]==='*'||src[i]==='/'){const o=src[i++],r=atom();v=o==='*'?v*r:v/r}return v};
  const add=()=>{let v=mul();while(src[i]==='+'||src[i]==='-'){const o=src[i++],r=mul();v=o==='+'?v+r:v-r}return v};
  try{if(!src)return null;const v=add();if(i!==src.length||!isFinite(v))return null;return v}catch(e){return null}};
/* 式かどうか：演算子が2つの値の間にある・かっこで始まる・全角の数字や記号が入っている・「*2」「/2」「+5」のように演算子で始まる（今の値に対して計算） */
const isExpr=v=>{const s=exprNorm(v);return /[\d.)a-z"]\s*[-+*/]\s*[-+\d(.]/i.test(s)||/^\(/.test(s)||/^[*/+]/.test(s)||s!==String(v).trim().replace(/\s*[°%]/g,'')};
/* イラレと同じ相対入力：「*2」「/2」「+5」と打つと、欄に入っていた値に対して計算（-5 はふつうのマイナスの数） */
const exprRel=(inp,str)=>{const s=exprNorm(str);if(!/^[*/+]/.test(s))return str;const pv=inp.dataset.prev;if(pv==null||pv===''||isExpr(pv)&&!/^-?[\d.]+\s*[a-z"]*$/i.test(pv.trim()))return str;return '('+pv+')'+s};
/* すべての数値欄を計算式が打てる欄にする（↑↓で増減も残す） */
const NUMP='#panel,#avpanel,#setpanel,#pn-msize',NUMQ='input[data-num],input[data-u]';
function exprInputs(root){for(const inp of (root||document).querySelectorAll('input[type=number]')){inp.type='text';if(!inp.dataset.kp)inp.inputMode='decimal';inp.dataset.num='1'}}
new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(n.nodeType===1){if(n.matches&&n.matches('input[type=number]'))exprInputs(n.parentNode);else if(n.querySelector&&n.querySelector('input[type=number]'))exprInputs(n);
  /* ▲▼ を付ける（プロパティなどのパネルは、単位の作り替えが済んでから wireNum が付ける） */if(n.isConnected&&!n.closest('.spw,'+NUMP)&&(n.matches(NUMQ)||n.querySelector(NUMQ)))spinDeco(n.matches(NUMQ)?n.parentNode:n)}}).observe(document.documentElement,{childList:true,subtree:true});
setTimeout(()=>exprInputs(document),0);
const exprIn=inp=>inp&&inp.tagName==='INPUT'&&(inp.type==='text'||inp.type==='number')&&(inp.dataset.num||inp.dataset.u||inp.dataset.kp||inp.inputMode==='decimal'||inp.inputMode==='numeric'||(inp.closest('.row,.cbar,.dlg,.nu')&&/^\s*-?\d*\.?\d+\s*$/.test(inp.dataset.prev||'')));/* 名前やメモの欄（「2-1」など）は計算しない */
/* 欄に入ったときの値を覚えておく（相対入力と、式がまちがっていたときに戻す用） */
document.addEventListener('focusin',e=>{const t=e.target;if(t&&t.tagName==='INPUT'&&(t.type==='text'||t.type==='number'))t.dataset.prev=t.value},true);
const exprFix=inp=>{if(!exprIn(inp))return;const raw=inp.value;if(!isExpr(raw))return;const str=exprRel(inp,raw);
  if(inp.dataset.u){const v=app.parseL(str);if(v!=null){inp.value=app.fmtN(v,4)+' '+UL[app.unit()];inp.dataset.prev=inp.value}else toast('計算できません。例 50+2・120/4・5mm+2cm');return}
  const v=app.evalExpr(str);if(v!=null){inp.value=+v.toFixed(4);inp.dataset.prev=inp.value}else if(inp.dataset.num)toast('計算できません。例 50+2・120/4・(10+5)*2')};
app.exprFix=exprFix;/* iPad の数字キー（js/touch.js）が途中の答えを出すのに使う */PS.exprPeek=inp=>{const str=exprRel(inp,inp.value);if(inp.dataset.u){const v=app.parseL(str);return v==null?null:app.fmtN(v,2)+' '+UL[app.unit()]}const v=app.evalExpr(str);return v==null?null:String(+v.toFixed(4))};
document.addEventListener('change',e=>exprFix(e.target),true);
/* 数値欄の増減（イラレと同じ：↑↓ で 1、⇧ で 10。▲▼ ボタンも同じ） */
const numStep=(t,dir,big)=>{if(t.disabled||t.readOnly)return;const k=big?10:1,mn=t.getAttribute('min'),mx=t.getAttribute('max'),st0=+(t.getAttribute('step'))||1,small=mn!=null&&mx!=null&&mn!==''&&mx!==''&&(+mx- +mn)<=5,st=small?st0:1;
  if(t.dataset.u){const cm=app.parseL(t.value);if(cm==null)return;const u=app.unit(),f=u==='in'?2.54*.1:1/UF[u]*(u==='px'||u==='pt'?1:1);let v=cm+dir*st*k*(u==='in'?.254:1/UF[u]);t.value=app.fmtN(v,4)+' '+UL[u]}
  else{exprFix(t);const s=t.value.trim().replace(/\s*[^\d.\-]+$/,'');if(s===''||isNaN(+s))return;let v=+s+dir*st*k;if(mn!=null&&mn!=='')v=Math.max(+mn,v);if(mx!=null&&mx!=='')v=Math.min(+mx,v);t.value=+v.toFixed(4);app.setSfx(t)}
  t.dataset.prev=t.value;t.dispatchEvent(new Event('input',{bubbles:true}));t.dispatchEvent(new Event('change',{bubbles:true}))};app.numStep=numStep;
/* 入力欄を選んでいる時はホイールでも増減（イラレと同じ） */document.addEventListener('wheel',e=>{const t=e.target;if(t&&t===document.activeElement&&t.dataset&&(t.dataset.num||t.dataset.u)&&Math.abs(e.deltaY)>0){e.preventDefault();numStep(t,e.deltaY<0?1:-1,e.shiftKey)}},{passive:false,capture:true});
document.addEventListener('keydown',e=>{const t=e.target;if(e.key==='Enter'&&!e.isComposing)exprFix(t);if(t&&t.dataset&&(t.dataset.num||t.dataset.u)&&(e.key==='ArrowUp'||e.key==='ArrowDown')&&!e.isComposing){e.preventDefault();numStep(t,e.key==='ArrowUp'?1:-1,e.shiftKey)}},true);
app.parseL=str=>{if(str==null)return null;if(isExpr(str)){/* 計算式は「打った数字のまま」計算して、答えだけを今の単位として読む（980/4 → 245。前は数字ごとに cm へ直してから割っていたので ×10 になっていた）。単位を付けた数字（5mm・2cm）だけは今の単位に直してから計算 */const cu=app.unit(),toU=(n,u)=>{if(!u)return n;u=u.toLowerCase();if(u==='inch'||u==='"')u='in';const cm=u==='m'?n*100:n/UF[u];return cm*UF[cu]};const v=app.evalExpr(str,toU);return v==null?null:v/UF[cu]}const m=exprNorm(str).match(/^(-?\d*\.?\d+)(cm|mm|m|inch|in|"|px|pt)?$/i);if(!m)return null;const n=+m[1];let u=(m[2]||'').toLowerCase();
  if(!u)u=app.unit();if(u==='m')return n*100;if(u==='inch'||u==='"')u='in';return n/UF[u]};
const unitize=root=>{if(!root)return;const u=app.unit(),L=UL[u];for(const inp of root.querySelectorAll('input[type=number],input[data-num]')){if(inp.dataset.u)continue;
  const row=inp.closest('.row'),lab=row&&row.querySelector('label'),sp=(inp.closest('.spw')||inp).parentNode.querySelector(':scope>span:not(.spw,.spb)');
  const byLab=lab&&/\(cm\)|（cm）/.test(lab.textContent),bySp=sp&&sp.textContent.trim()==='cm';if(!byLab&&!bySp)continue;
  const v=inp.value===''?null:+inp.value;inp.type='text';if(!inp.dataset.kp)inp.inputMode='decimal';inp.dataset.u='1';inp.value=v==null?'':app.fmtN(v,4)+' '+L;/* 小数点以下を勝手に丸めない（1.25 は 1.25 のまま） */inp.title=`${L} で入力（5mm・2cm・1in も可）`;
  /* イラレと同じく単位は欄の中に（10 cm） */if(byLab)for(const n of lab.childNodes){if(n.nodeType===3)n.nodeValue=n.nodeValue.replace(/\s*(\(cm\)|（cm）)/,'')};if(bySp)sp.remove()}};
app.unitize=unitize;
/* 長さの欄の読み書き。中身はいつも cm、見た目は設定した単位（unitize していない欄は cm のまま） */
app.cmOf=inp=>{if(!inp||inp.value.trim()==='')return NaN;const v=inp.dataset.u?app.parseL(inp.value):app.numOf(inp);return v==null?NaN:v};
/* イラレと同じく、角度と割合の単位も欄の中に出す（45°・100%）。中身を読むときは numOf */
app.numOf=inp=>{const v=app.evalExpr(inp.value);return v==null?NaN:v};
app.setSfx=(inp,u)=>{if(u){inp.dataset.sfx=u;if(inp.type==='number'){inp.type='text';if(!inp.dataset.kp)inp.inputMode='decimal';inp.dataset.num='1'}}const s=inp.dataset.sfx;if(s&&/^\s*-?\d*\.?\d+\s*$/.test(inp.value)){inp.value=inp.value.trim()+s;inp.dataset.prev=inp.value}};
document.addEventListener('change',e=>{if(e.target.dataset&&e.target.dataset.sfx)app.setSfx(e.target)},true);
/* ラベルの (°)・(%) を取って、単位を欄の中へ移す */
app.sfxRow=(f,inp)=>{const l=inp.closest('.row')?.querySelector('label'),m=l&&l.textContent.match(/\s*[（(]([°%])[)）]/);if(m&&!inp.dataset.u){l.textContent=l.textContent.replace(m[0],'');app.setSfx(inp,m[1])}};
app.setCm=(inp,cm)=>{inp.value=inp.dataset.u?app.fmtN(cm,4)+' '+UL[app.unit()]:String(+(+cm).toFixed(4))};
/* 角度の丸（イラレと同じ）：中の線をドラッグすると角度が変わる。Shift で 45° ずつ。0°＝右・左回りが＋。
   sgn・off：欄の数字と見た目の向きが違う物（リフレクトの軸など）用。lim：動かせる範囲 */
app.angDial=(inp,o)=>{o=o||{};const sgn=o.sgn||1,off=o.off||0,w=document.createElement('div');w.className='angw';inp.before(w);
  const b=document.createElement('div');b.className='angd';b.tabIndex=-1;b.title='ドラッグで角度を変える（Shift で 45°）';b.innerHTML='<svg viewBox="-20 -20 40 40" aria-hidden="true"><circle class="r" r="18"/><line class="h" x1="0" y1="0"/><circle class="c" r="1.6"/></svg>';w.append(b,inp);
  const L=b.querySelector('.h'),draw=()=>{const v=app.evalExpr(inp.value);if(v==null)return;const a=(sgn*v+off)*Math.PI/180,x=(Math.cos(a)*18).toFixed(2),y=(-Math.sin(a)*18).toFixed(2);L.setAttribute('x2',x);L.setAttribute('y2',y)};
  let on=false,raf=0;const send=()=>{raf=0;inp.dispatchEvent(new Event('input',{bubbles:true}))};
  const set=e=>{const r=b.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;if(Math.hypot(x,y)<2)return;const st=e.shiftKey?45:1;let v=sgn*(Math.atan2(-y,x)*180/Math.PI-off);v=Math.round(v/st)*st;v=((v+180)%360+360)%360-180;if(v===-180)v=180;if(o.lim)v=Math.max(-o.lim,Math.min(o.lim,v));v=v||0;
    if(v===app.numOf(inp))return;inp.value=String(v);app.setSfx(inp);inp.dataset.prev=inp.value;draw();if(!raf)raf=requestAnimationFrame(send)};
  const end=()=>{if(!on)return;on=false;if(raf){cancelAnimationFrame(raf);send()}};
  b.addEventListener('pointerdown',e=>{if(e.button)return;e.preventDefault();on=true;try{b.setPointerCapture(e.pointerId)}catch(_){}set(e)});b.addEventListener('pointermove',e=>{if(on)set(e)});b.addEventListener('pointerup',end);b.addEventListener('pointercancel',end);
  inp.addEventListener('input',draw);inp.addEventListener('change',draw);inp.__dial=draw;draw();return b};
/* 移動のダイアログ（イラレと同じ）：水平・垂直と、距離・角度がつながって動く */
app.moveLink=f=>{const X=f.elements.dx,Y=f.elements.dy,mk=(k,l)=>{const r=document.createElement('div');r.className='row';r.innerHTML=`<label for="mv-${k}">${l}</label><input type="number" step="any" id="mv-${k}" data-mv="${k}">`;return r},rd=mk('dist','移動距離 (cm)'),ra=mk('ang','角度');Y.closest('.row').after(rd,ra);unitize(f);
  const D=rd.querySelector('input'),A=ra.querySelector('input'),n=i=>app.cmOf(i)||0,r3=v=>+v.toFixed(3)||0,
    fromXY=()=>{const x=n(X),y=n(Y);app.setCm(D,r3(Math.hypot(x,y)));if(x||y)A.value=r3(Math.atan2(-y,x)*180/Math.PI);app.setSfx(A);A.__dial()},fromDA=()=>{const d0=n(D),a=(app.evalExpr(A.value)||0)*Math.PI/180;app.setCm(X,r3(d0*Math.cos(a)));app.setCm(Y,r3(-d0*Math.sin(a)))};
  A.value=0;app.setSfx(A,'°');app.angDial(A);fromXY();for(const i of [X,Y]){i.addEventListener('input',fromXY);i.addEventListener('change',fromXY)}for(const i of [D,A]){i.addEventListener('input',fromDA);i.addEventListener('change',fromDA)}};
const rng=(k,label,min,max,step,val,unit)=>`<div class="row"><label for="f-${k}">${label}</label><div class="nu nur"><input type="range" class="nr" data-k="${k}" min="${min}" max="${max}" step="${step}" value="${+(+val).toFixed(4)}" aria-label="${label}" tabindex="-1"><input type="number" id="f-${k}" data-k="${k}" min="${min}" max="${max}" step="${step}" value="${+(+val).toFixed(4)}"><span>${unit.trim()}</span></div></div>`;
const num=(k,label,val,step)=>`<div class="row"><label for="f-${k}">${label}</label><input type="number" id="f-${k}" data-k="${k}" step="${step||.1}" value="${+(+val).toFixed(4)}"></div>`;
const AHS={none:'なし',arrow:'矢印',tri:'三角（細）',circle:'丸',square:'四角',bar:'線'};
const sel=(k,label,opts,val)=>`<div class="row"><label for="f-${k}">${label}</label><select id="f-${k}" data-k="${k}">${Object.entries(opts).map(([v,t])=>`<option value="${v}"${v===val?' selected':''}>${esc(t)}</option>`).join('')}</select></div>`;
/* 複数選んだパーツで値がちがう欄は空欄（イラレと同じ）。入れた値は選んだ全部に入る */
function mixMark(){const L=selIds().map(piece).filter(Boolean);if(L.length<2)return;const get=(Q,k)=>k.startsWith('ph.')?(Q.phys||{})[k.slice(3)]:Q[k];
  for(const el of document.querySelectorAll('#panel [data-k]')){const k=el.dataset.k;if(!/^(ph\.)?[a-zA-Z0-9]+$/.test(k)||k==='name'||el.type==='range')continue;const v0=get(L[0],k);if(L.every(Q=>JSON.stringify(get(Q,k))===JSON.stringify(v0)))continue;
    if(el.tagName==='SELECT'){const o=document.createElement('option');o.value='';o.textContent='—（いろいろ）';o.disabled=true;el.prepend(o);el.value=''}else if(el.type==='checkbox')el.indeterminate=true;else if(el.type!=='color'){el.value='';el.placeholder='いろいろ'}el.classList.add('mix');el.title=(el.title?el.title+'・':'')+`選んだ ${L.length} 枚で値がちがいます。入れると全部変わります`}}
/* 文字のプロパティ：イラレと同じ並び（変形 → 文字 → 段落 → アピアランス）。入力欄はなし（文字は画面の上でそのまま打つ） */
function txPanel(T){const X=PS.text,PT=X.PT,B=X.base(T),fs=T.s||12*PT,FL=X.fonts()||{},fam=T.ff||'',sts=FL[fam]||[];
  const rs=app.txSel&&app.txSel.t===T.id&&app.txSel.b>app.txSel.a?app.txSel:null;/* 一部の文字を選んでいる時はそこだけ（イラレと同じ） */
  const R=rs?(()=>{const g=X.base(T);for(const r of T.runs||[])if(r.a<=rs.a&&r.b>=rs.b)Object.assign(g,r);return g})():B;
  const n1=(k,l,v,st,u)=>`<div class="row"><label for="f-${k}">${l}</label><div class="nu"><input type="number" id="f-${k}" data-k="${k}" step="${st||1}" value="${+(+v).toFixed(4)}"${u?` data-unit="${u}"`:''}>${u?`<span class="u">${u}</span>`:''}</div></div>`;
  const col=(k,l,v,none)=>`<div class="row"><label for="f-${k}">${l}</label><input type="color" id="f-${k}" data-k="${k}" value="${/^#[0-9a-f]{6}$/i.test(v||'')?v:'#000000'}"><label class="ck"><input type="checkbox" data-k="${k}n"${!v||v==='none'?' checked':''}> なし</label></div>`;
  const kind=T.path?'path':T.w?'area':'point';
  let h=`<h3>変形</h3>`+num('tx.x','X (cm)',T.x)+num('tx.y','Y (cm)',T.y)+sel('tx.kind','文字の種類',{point:'ポイント文字',area:'エリア内文字',...(T.path?{path:'パス上文字'}:{})},kind)+(T.w?num('tx.w','エリア幅 (cm)',T.w,.5):'')
    +sel('tx.v','文字の方向',{h:'横組み',v:'縦組み'},T.v?'v':'h')+sel('tx.p','パーツに紐付け',Object.assign({'':'なし（自由に置く）'},Object.fromEntries(app.st.pieces.filter(q=>!q.hidden||q.id===T.p).map(q=>[q.id,q.name||'パーツ']))),T.p||'');
  h+=`<h3>文字${rs?`<span class="note" style="font-weight:400"> ・選んだ ${rs.b-rs.a} 文字だけ</span>`:''}</h3>`
    +`<div class="row"><label for="f-tx.ff">フォント</label><input id="f-tx.ff" data-k="tx.ff" list="txFonts" value="${esc(R.ff||'')}" placeholder="ヒラギノ角ゴシック（標準）" style="flex:1;min-width:0"><datalist id="txFonts">${Object.keys(FL).sort((a,b)=>a.localeCompare(b,'ja')).map(f=>`<option value="${esc(f)}">`).join('')}</datalist></div>`
    +(R.ff&&(FL[R.ff]||[]).length?sel('tx.fst','スタイル',Object.fromEntries((FL[R.ff]).map(x=>[x,x])),R.fst||FL[R.ff][0]):sel('tx.b','スタイル',{'300':'Light','400':'Regular','500':'Medium','700':'Bold','900':'Black'},String(R.b||'400'))+`<div class="row"><label for="f-tx.i">斜体</label><input type="checkbox" id="f-tx.i" data-k="tx.i"${R.i?' checked':''}></div>`)
    +n1('tx.pt','サイズ',(R.s||fs)/PT,1,'pt')+n1('tx.ld','行送り（0 で自動）',T.ld?T.ld/PT:0,1,'pt')
    +sel('tx.kn','カーニング',{auto:'自動',0:'0'},T.kn==='0'?'0':'auto')+n1('tx.tr','トラッキング',T.tr||0,10)
    +n1('tx.vs','垂直比率',T.vs||100,1,'%')+n1('tx.hs','水平比率',T.hs||100,1,'%')+n1('tx.bs','ベースラインシフト',(R.bs||0)/PT,1,'pt')+n1('tx.cr','文字回転',T.cr||0,1,'°')
    +`<div class="row"><label>下線・打ち消し線</label><label class="ck"><input type="checkbox" data-k="tx.ul"${R.ul?' checked':''}> <u>下線</u></label><label class="ck"><input type="checkbox" data-k="tx.st"${R.st?' checked':''}> <s>打ち消し線</s></label></div>`;
  const AL=[['start','左揃え','⇧⌘L'],['middle','中央揃え','⇧⌘C'],['end','右揃え','⇧⌘R'],['jl','均等配置（最終行左揃え）','⇧⌘J'],['jc','均等配置（最終行中央揃え）',''],['jr','均等配置（最終行右揃え）',''],['ja','両端揃え','⇧⌘F']],al=T.al||'start';
  const ico=k=>{const L=(w,x)=>`<line x1="${x}" x2="${x+w}" y1="0" y2="0"/>`;const rows=[[14,0],[10,0],[14,0],[8,0]].map(([w],r)=>{let x=1,ww=w;const last=r===3;if(k==='middle'||(k==='jc'&&last))x=1+(14-w)/2;else if(k==='end'||(k==='jr'&&last))x=15-w;if(/^j/.test(k)&&(!last||k==='ja')){x=1;ww=14}return`<line x1="${x}" x2="${x+ww}" y1="${3+r*3.5}" y2="${3+r*3.5}"/>`}).join('');return`<svg viewBox="0 0 16 16" width="16" height="16" stroke="currentColor" stroke-width="1.4">${rows}</svg>`};
  h+=`<h3>段落</h3><div class="row txal">${AL.map(([k,t,sk])=>`<button class="btn ib${k===al?' on':''}" data-a="txal" data-v="${k}" title="${t}${sk?' '+sk:''}" aria-label="${t}">${ico(k)}</button>`).join('')}</div>`
    +n1('tx.li','左インデント',(T.li||0)/PT,1,'pt')+n1('tx.ri','右インデント',(T.ri||0)/PT,1,'pt')+n1('tx.fi','1行目左インデント',(T.fi||0)/PT,1,'pt')+n1('tx.pb','段落前のアキ',(T.pb||0)/PT,1,'pt')+n1('tx.pa','段落後のアキ',(T.pa||0)/PT,1,'pt');
  h+=`<h3>アピアランス</h3>`+col('tx.c','塗り',R.c)+col('tx.sc','線',R.sc)+n1('tx.sw','線幅',R.sw||1,.25,'pt')+num('tx.op','不透明度 (%)',T.op??100,5)
    +`<div class="btns"><button class="btn" data-a="txol" title="⇧⌘O">アウトラインを作成</button><button class="btn" data-a="del">削除</button></div>`;
  if(!PS.text.fonts())PS.text.loadFonts().then(()=>{if(app.sel.type==='text')app.panel()});return h}
{const os=app.select;app.select=function(x,...r){/* 文字の一部の選択は、入力を終えた直後の選択の時だけ残す */if(!app._txKeep)app.txSel=null;return os.call(this,x,...r)}}
app.txNudge=(T,k,b)=>PS.text.nudge(T,k,b);app.txAlign=(T,k)=>PS.text.align(T,k);
/* プロパティのアイコンボタン（定規・ガイド・ガイドのロック・スマートガイド等）の色を、今のオン／オフに合わせる。ボタン以外（⌘⌥; ・メニュー・右クリック）で切り替えた時も色が変わるように */
app.syncIb=()=>{const pn=document.getElementById('panel');if(!pn)return;for(const el of pn.querySelectorAll('label.ib>input[type=checkbox][data-k^="o."]')){const k=el.dataset.k.slice(2),v=app.opt[k],on=['guides','smart','grid'].includes(k)?v!==false:!!v;if(el.checked!==on)el.checked=on;el.parentNode.classList.toggle('on',on)}};
app.panel=()=>{
  app.mszDraw&&app.mszDraw();
  if(!app.st||app.__pvLock)return;const s=app.sel,st=app.st;let h='';
    if(PS.marks&&app.tool!=='tuck')h+=PS.marks.toolHTML(app.tool);
    if(['curve','direct','pen','aconv'].includes(app.tool))h+=`<h3>アンカーとハンドル</h3>`+rng('o.ancSize','アンカーの大きさ',3,10,.5,+app.opt.ancSize||4,' px')+`<div class="row"><label for="f-o.hdSym">両側のハンドルを同じ長さで動かす</label><input type="checkbox" id="f-o.hdSym" data-k="o.hdSym"${app.opt.hdSym||app.tool==='curve'?' checked':''}${app.tool==='curve'?' disabled':''}></div>`+(app.tool==='curve'?'<p class="note">なめらかな点は両側のハンドルが一緒に、角の点は片方だけ動きます。⌥クリックで片方だけ消す、ダブルクリックで角⇔なめらか、Delete で点だけ消します。</p>':'')
    if(['button','btnF','bhole','bholeF','pleat','stitch','print'].includes(app.tool)||['dart','tuck','knife'].includes(app.tool)||['dart','tuck','iron'].includes(app.tool3)){const tn=['dart','tuck','knife'].includes(app.tool)?app.tool:app.tool3;if(!['button','btnF','bhole','bholeF','pleat','stitch','print'].includes(app.tool))h+=`<h3>ツール設定：${(TL.find(t=>t[0]===tn)||TL3.find(t=>t[0]===tn))[1]}</h3>`;
    if(app.tool==='rotate')h+=`<h3>回転</h3>`+num('o.rotA','角度（°・左回りが＋）',app.opt.rotA||90,1)+`<div class="btns"><button class="btn primary" data-a="rotApply">選んだパーツを回す</button><button class="btn" data-a="pivReset">回転の中心をパーツの中央に</button></div>`;
    if(app.tool==='dart'||app.tool3==='dart')h+=rng('o.dartW','ダーツ幅',.5,8,.5,app.opt.dartW,' cm')+rng('o.dartD','ダーツ長さ',2,25,.5,app.opt.dartD,' cm');
    if(app.tool==='tuck'||app.tool3==='tuck')h+=rng('o.tuckW','タック幅',.5,10,.5,app.opt.tuckW,' cm')+rng('o.tuckD','縫い止まり',1,25,.5,app.opt.tuckD,' cm')+(app.tool==='tuck'&&PS.marks?PS.marks.toolHTML('tuck'):'');
    if(app.tool3==='iron')h+=`<h3>アイロン</h3>`+rng('o.ironR','ブラシの大きさ',1,30,.5,app.opt.ironR,' cm')+rng('o.ironK','強さ',.05,1,.05,app.opt.ironK,'');
    if(PS.buttons.isHole(app.tool))h+=`<h3>ツール設定：ボタンホール</h3>`+num('o.bhB','ボタンの直径 (cm)',app.opt.bhB||app.opt.btnD||1.5)+num('o.bhT','ボタンの厚み (cm)',app.opt.bhT??.3)+num('o.bhEz','足すゆとり (cm)',app.opt.bhEz??.2)+num('o.bhRot','向き (°・90=縦・0=横)',app.opt.bhRot??90)+`<p class="note">穴の長さ＝ボタンの直径＋厚み${(app.opt.bhEz??.2)?'＋ゆとり':''}：${app.fmtL(PS.buttons.lenOf(app.opt),2)}</p>`;if(app.tool==='button'||app.tool==='btnF')h+=`<h3>ツール設定：ボタン</h3>`+sel('o.btnKind','種類',BKIND,app.opt.btnKind)+sel('o.btnShape','形',BSHAPE,app.opt.btnShape||'round')+sel('o.btnHoles','穴の数',{0:'なし',2:'2つ穴',4:'4つ穴'},String(app.opt.btnHoles??4))+sel('o.btnMat','素材',BMAT,app.opt.btnMat||'plastic')+rng('o.btnD','大きさ',.5,5,.1,app.opt.btnD,' cm')+`<h3>ボタンの種類集</h3><div class="blib">${BLIB.map(([n],i)=>`<button class="btn" data-a="blib" data-i="${i}">${n}</button>`).join('')}</div>`;
    if(app.tool==='stitch')h+=`<h3>ツール設定：ステッチ</h3>`+rng('o.stOff','端からの幅',0,5,.1,app.opt.stOff,' cm')+rng('o.stLen','針目',.1,2,.05,app.opt.stLen,' cm')+rng('o.stRows','本数',1,3,1,app.opt.stRows,'本')+`<div class="row"><label for="f-stc">糸の色</label><input type="color" id="f-stc" data-k="o.stColor" value="${app.opt.stColor}"></div>`;
    if(app.tool==='print')h+=`<h3>ツール設定：プリント</h3><div class="row"><label for="f-prt">文字</label><input type="text" id="f-prt" data-k="o.prText" value="${esc(app.opt.prText)}"></div>`+rng('o.prH','文字の高さ',.5,40,.5,app.opt.prH,' cm')+`<div class="row"><label for="f-prc">文字の色</label><input type="color" id="f-prc" data-k="o.prColor" value="${app.opt.prColor}"></div>`+rng('o.prW','画像の幅',1,80,.5,app.opt.prW,' cm')+`<div class="row"><label>画像</label><div class="btns" style="margin:0"><label class="btn" style="display:inline-flex;align-items:center">${app.printImg?'画像を選び直す':'画像を選ぶ'}<input type="file" id="f-primg" accept="image/*" hidden></label> ${app.printImg?'<button class="btn" data-a="primgx">画像をやめる</button>':''}</div></div><p class="note">画像を選ばなければ文字を置きます。</p>`;
    if(app.tool==='pleat')h+=`<h3>ツール設定：プリーツ</h3>`+rng('o.pleatN','本数',1,40,1,app.opt.pleatN,'本')+rng('o.pleatW','ひだの幅',.5,10,.5,app.opt.pleatW,' cm')+rng('o.pleatD','長さ',1,120,.5,app.opt.pleatD,' cm')+`<div class="kv"><span>種類</span><span class="seg3">${[['knife','ナイフ'],['box','ボックス'],['inv','インバーテッド']].map(([k,l])=>`<button class="btn sm${(app.opt.pleatType||'knife')===k?' on':''}" data-pltype="${k}">${l}</button>`).join('')}</span></div><div class="kv"><span>倒す向き</span><button class="btn sm" data-plflip="1">${app.opt.pleatFlip?'← 左':'右 →'}</button></div><p class="muted" style="font-size:11px">① 始まり → ② 終わり → ③ 長さと向き。ホイール＝本数、Shift+ホイール＝幅、Tab＝種類</p>`;
    if(app.tool==='scissors')h+=`<h3>はさみ</h3><div class="row"><label><input type="checkbox" id="o-cutSew"${app.opt.cutSew!==false?' checked':''}> 切り口を縫い合わせたままにする</label></div><p class="note">切り口は縫われたままなので、3Dの形は変わりません。外すと別々のパーツになります。</p>`;
    if(app.tool==='knife')h+=rng('o.slashAmt','開き量',.5,20,.5,app.opt.slashAmt,' cm')+sel('o.slashMode','方式',{rotate:'回転（ヒンジ）展開',parallel:'平行展開'},app.opt.slashMode)+`<p class="note">パーツをクリックすると、そこから右か左へ全体を広げるダイアログが出ます。<br>切り開き：① 起点から線をドラッグ → ② 広げる側をクリック → ③ 展開量を数字で入れて Enter（マウスで決めてクリックでも可・Tabで回転／平行）。起点は、ドラッグを始めた側の端です。</p>`}
  if(s.type==='piece'||s.type==='point'||s.type==='edge'){const P=piece(s.p);if(P){const FL=G.flat(P.pts),b=G.bbox(FL);
    if(s.type==='point'){const p=P.pts[s.i];if(p)h+=`<h3>アンカーポイント</h3><div class="tfg2"><label class="tfi" title="X 位置"><span>X</span><input type="number" id="f-pt.x" data-k="pt.x" step=".1" value="${+(+p.x).toFixed(4)}"><i>cm</i></label><label class="tfi" title="Y 位置"><span>Y</span><input type="number" id="f-pt.y" data-k="pt.y" step=".1" value="${+(+p.y).toFixed(4)}"><i>cm</i></label></div>`+((P.sa||Object.keys(P.saE||{}).length)?PS.sacorner.panel(P,s.i,sel):'')+`<div class="tfg2 anc"><span class="lab">変換</span><button class="ib${p.hi||p.ho?'':' on'}" data-a="corner" title="選択したアンカーをコーナーポイントに変換"><svg viewBox="0 0 24 24"><path d="M4 19L12 6l8 13"/><rect x="10" y="4" width="4" height="4" fill="currentColor"/></svg></button><button class="ib${p.hi||p.ho?' on':''}" data-a="smooth" title="選択したアンカーをスムーズポイントに変換"><svg viewBox="0 0 24 24"><path d="M3 18C6 8 18 8 21 18"/><path d="M4 9h16" stroke-dasharray="2 2"/><rect x="10" y="7" width="4" height="4" fill="currentColor"/></svg></button>${p.hi&&p.ho?'<button class="ib" data-a="hdEq" title="ハンドルを同じ長さにそろえる"><svg viewBox="0 0 24 24"><path d="M3 12h18"/><circle cx="3.5" cy="12" r="2"/><circle cx="20.5" cy="12" r="2"/><rect x="10" y="10" width="4" height="4" fill="currentColor"/><path d="M7 8v2M17 8v2"/></svg></button>':''}<span class="lab">アンカー</span><button class="ib" data-a="del" title="選択したアンカーポイントを削除"><svg viewBox="0 0 24 24"><path d="M3 15c4-6 14-6 18 0"/><path d="M9 5h6"/></svg></button></div>`}
    if(s.type==='edge'){const n=P.pts.length,a=P.pts[s.i],c=P.pts[(s.i+1)%n],cv=G.curve(a,c),L=G.segLen(P,s.i);if((s.more||[]).length){const all=[{p:s.p,i:s.i},...s.more];let tot=0;for(const m of all){const Q=piece(m.p);if(!Q)continue;tot+=G.segLen(Q,m.i)}h+=`<h3>選んだ辺 ${all.length} 本</h3><p class="note">合計の長さ ${app.fmtEL(tot)}（Shift＋クリックで追加・外す）</p>`}h+=`<h3>辺${cv?'（曲線）':''}</h3>`+num('edge.len','長さ (cm)',L)+`<p class="note">終点側の点が動きます。</p>`+(PS.marks?PS.marks.selHTML(s):'')+num('edge.sa','この辺の縫い代 (cm)',(P.saE||{})[a.id]??(P.sa??1))+(PS.seamfin?PS.seamfin.edgeHTML(P,a.id,sel):'')+(()=>{const ev=(P.elastic||{})[a.id];/* マーベラスの「エラスティック」と同じ：オンにして、縮んだ長さ（比率）をスライダーで */return `<div class="row"><label for="f-edge.elOn">ゴム（エラスティック）</label><input type="checkbox" id="f-edge.elOn" data-k="edge.elOn"${ev!=null?' checked':''}></div>`+(ev!=null?rng('edge.el','縮んだ長さ（比率）',30,99,1,ev,' %'):'')})()+`<div class="row"><label for="f-efold">わ（折り山・この辺で布を折る。縫い代なし）</label><input type="checkbox" id="f-efold" data-k="edge.fold"${(P.foldE||{})[a.id]?' checked':''}></div>`+`<div class="row"><label for="f-cord">ドローコードを通す</label><input type="checkbox" id="f-cord" data-k="edge.cord"${(P.cords||{})[a.id]?' checked':''}></div>`+((P.cords||{})[a.id]?`<div class="row"><label for="f-cordc">コードの色</label><input type="color" id="f-cordc" data-k="edge.cordc" value="${(P.cords[a.id].c)||'#f2f2f2'}"></div><p class="note">締め具合は「ゴム（縮んだ長さ %）」で変更。</p>`:'')+`<div class="btns"><button class="btn" data-a="straight">直線にする</button><button class="btn" data-a="split">中点にアンカー追加</button></div>`+app.segOpsHTML(P.id,s.i)}
    h+=`<h3>パーツ</h3><div class="row"><label for="f-name">名前</label><input type="text" id="f-name" data-k="name" value="${esc(P.name)}"></div>${G.isLine(P)?'':`<div class="row"><label for="f-lbl">ラベルの追加情報</label><textarea id="f-lbl" data-k="lbl" class="nu2" rows="2" style="resize:vertical" placeholder="品番・備考など（改行できます）">${esc(P.lbl||'')}</textarea></div><div class="row"><label for="f-lblNS">ラベルにサイズを出さない</label><input type="checkbox" id="f-lblNS" data-k="lblNS"${P.lblNS?' checked':''}></div>`}`;{const c=G.cuts(P);h+=`<div class="row"><label for="f-cutCt">裁断枚数</label><div class="nu"><input type="number" id="f-cutCt" data-k="cutCt" min="0" max="99" step="1" value="${c.n}" title="0 にすると裁断しません"><span>枚</span></div></div>`+(c.n>1?sel('cutDr','裁つ向き',{m:'左右対称',s:'同じ向き'},c.same?'s':'m'):'')}h+=sel('cutM','裁断する生地',{'':'表地','lining':'裏地','fuse':'芯','contrast':'別布'},P.cutM||'');
    h+='<h3>配置（3D）</h3>'+sel('slot','配置',C.SLOTS,P.slot)+rng('top','配置の高さ',.3,1.9,.01,P.top??1.6,' m')+rng('shift','周方向ずらし',-40,40,.5,P.shift||0,' cm');
    h+='<h3>外観</h3>';{const cats={};for(const [k,v] of Object.entries(C.FAB))(cats[v.cat||'その他']||(cats[v.cat||'その他']=[])).push([k,v.name]);
      h+=`<div class="row"><label for="f-fabric">生地</label><select id="f-fabric" data-k="fabric">${Object.entries(cats).map(([c,L])=>`<optgroup label="${esc(c)}">${L.map(([k,n])=>`<option value="${k}"${k===P.fabric?' selected':''}>${esc(n)}</option>`).join('')}</optgroup>`).join('')}</select></div><div class="btns"><button class="btn sm" data-a="matLib" title="厚み・透け感・仕上げ・織り目など">素材を細かく設定…</button></div>`}
    h+=sel('print','柄',PRINTS,P.print||'plain');if((P.print&&P.print!=='plain')||P.texImg)h+=rng('prS','柄の大きさ',20,400,5,P.prS||100,' %')+rng('prA','柄の角度',-180,180,1,P.prA||0,'°');
    {const vs=(C.FAB[P.fabric]||C.FAB.cotton).vis||{};h+=rng('gloss','光沢',0,100,1,P.gloss??Math.round(Math.min(1,Math.max(0,((vs.sh??.35)-.15)/.85))*100),'')+rng('op3','透け（3D・100＝透けない）',15,100,1,P.op3??Math.round((vs.op??1)*100),' %')+`<div class="btns"><button class="btn sm" data-a="mkLining" title="同じ形の裏地を内側に縫い付けます">裏地を作る</button>${P.gloss!=null||P.op3!=null||P.prS||P.prA||P.look?'<button class="btn sm" data-a="lookReset">生地の見た目を戻す</button>':''}</div>`}
    h+=`<div class="row"><label>生地の画像</label><div class="btns" style="margin:0"><label class="btn" for="f-teximg" style="cursor:pointer">${P.texImg?'画像を変える':'画像を読み込む'}</label><input type="file" id="f-teximg" accept="image/*" hidden>${P.texImg?'<button class="btn" data-a="texx">外す</button>':''}</div></div>`+(P.texImg?rng('texCm','画像1枚の大きさ',1,100,.5,P.texCm||20,' cm'):'');
    h+=`<div class="row"><label>色</label><div class="sws">${[...COLORS,...(app.opt.swatches||[])].map(c=>`<button class="sw${c===P.color?' on':''}" data-color="${c}" style="background:${c}" aria-label="色 ${c}"></button>`).join('')}<button class="sw swadd" data-a="swAdd" title="いまの色をスウォッチに登録">＋</button></div></div><div class="row"><label for="f-pcolor">色を指定</label><input type="color" id="f-pcolor" data-k="color" value="${/^#[0-9a-f]{6}$/i.test(P.color||'')?P.color:'#2f4a7a'}"></div>`;
    h+=`<div class="row"><label for="f-backOn">裏の色を決める（オフなら薄い色）</label><input type="checkbox" id="f-backOn" data-k="backOn"${P.backColor?' checked':''}></div>`+(P.backColor?`<div class="row"><label for="f-backColor">裏の色</label><input type="color" id="f-backColor" data-k="backColor" value="${P.backColor}"></div><div class="row"><label for="f-inside">裏返す（裏を外に）</label><input type="checkbox" id="f-inside" data-k="inside"${P.inside?' checked':''}></div>`:'')+`<div class="row"><label for="f-fuse">接着芯を貼る</label><input type="checkbox" id="f-fuse" data-k="fuse"${P.fuse?' checked':''}></div>`+`<div class="row"><label for="f-note">メモ</label><input id="f-note" data-k="note" class="nu2" value="${esc(P.note||'')}" placeholder="テックパックに載ります"></div>`;h+=rng('layer','重ね順（0が内側）',0,5,1,P.layer||0,'')+rng('sa','縫い代',0,4,.1,P.sa??1,' cm');
    {const fb={...C.FAB[P.fabric]},ph=P.phys||{},val=k=>ph[k]??fb[k]??{friction:1,thick:.5}[k];
      h+=`<h3>布の物性${P.phys&&Object.keys(P.phys).length?'（調整済み）':''}</h3>`+rng('ph.stretch','伸びにくさ',.05,1,.01,val('stretch'),'')+rng('ph.stretchY','　たて（縦地）',.05,1,.01,(ph.stretchY??ph.stretch??fb.stretchY??fb.stretch),'')+rng('ph.stretchX','　よこ（横地）',.05,1,.01,(ph.stretchX??ph.stretch??fb.stretchX??fb.stretch),'')+rng('ph.shrinkY','縮み：たて',80,120,.5,ph.shrinkY||100,' %')+rng('ph.shrinkX','縮み：よこ',80,120,.5,ph.shrinkX||100,' %')+rng('ph.shear','斜めの伸びにくさ',.05,1,.01,val('shear'),'')+rng('ph.bend','曲げの硬さ',.001,1,.001,val('bend'),'')+rng('ph.bendY','　たて（縦地）',.001,1,.001,(ph.bendY??ph.bend??fb.bend),'')+rng('ph.bendX','　よこ（横地）',.001,1,.001,(ph.bendX??ph.bend??fb.bend),'')+rng('ph.rmin','しわの大きさ（素材感）',.1,6,.05,(ph.rmin??fb.rmin??(.3+fb.bend*5)),' cm')
        +rng('ph.weight','重さ',20,800,5,val('weight'),' g/m²')+rng('ph.friction','すべりにくさ',0,2,.05,val('friction'),'')+rng('ph.cthick','厚み（衝突）',.1,20,.1,(ph.cthick??fb.cthick??fb.thick??.5),' mm')+rng('ph.thick','厚み（レンダリング）',.1,20,.1,val('thick'),' mm')+'<p class="note">衝突＝体や布との距離、レンダリング＝見た目の厚み。</p>'+rng('ph.damp','動きの落ち着き',.95,.999,.001,val('damp'),'')+`<div class="btns"><button class="btn" data-a="physMeas" title="生地テスターや手で測った数値から物性を作る">測った値から作る…</button><button class="btn" data-a="phReset">生地の初期値に戻す</button></div>`+`<h3>凹凸の質感（ノーマルマップ）</h3><div class="btns"><label class="btn" style="cursor:pointer">ノーマルマップ画像を読み込む<input type="file" accept="image/*" data-nrm="1" hidden></label>${P.nrmImg?'<button class="btn" data-a="nrmDel">外す</button>':''}</div>`+(P.nrmImg?num('nrmCm','画像1枚の大きさ (cm)',P.nrmCm||10)+rng('nrmK','凹凸の強さ',0,3,.05,P.nrmK??1,''):'<p class="note">なければ生地に合った凹凸を使います。</p>')+(()=>{const L=app._myFabs?app._myFabs.get():[];return`<h3>マイ生地</h3><div class="btns"><button class="btn" data-a="matLib">素材ライブラリを開く…</button></div>${L.length?`<div class="msl">${L.map(f=>`<span class="ms"><button class="btn" data-a="mf-ap" data-mf="${f.id}" title="選んだパーツにこの生地を使う"><i style="display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:4px;background:${esc(f.fab.color||'#ccc')}"></i>${esc(f.name)}</button><button class="btn msx" data-a="mf-del" data-mf="${f.id}" title="削除">×</button></span>`).join('')}</div>`:'<p class="note">生地・色・物性・柄を保存して、ほかの服でも使えます。</p>'}<div class="btns"><button class="btn" data-a="mf-save">＋ この生地を保存</button><button class="btn" data-a="mf-exp" title=".psfabric ファイルで書き出す">ファイルに保存</button><button class="btn" data-a="mf-imp">ファイルから読み込む</button></div>`})()}
    if(PS.marks)h+=PS.marks.grainHTML(P,1+(s.type==='piece'?(s.multi||[]).length:0));
    h+='<h3>情報</h3>';h+=`<div class="kv"><span>幅 × 丈</span><b>${b.w.toFixed(1)} × ${b.h.toFixed(1)} cm</b><span>外周</span><b>${G.perim(FL).toFixed(1)} cm</b><span>面積</span><b>${(Math.abs(G.area(FL))/100).toFixed(1)} dm²</b><span>点の数</span><b>${P.pts.length}</b></div>`;if(s.type==='piece'&&(s.multi||[]).length){/* 複数選択：合計の面積・外周と、生地の目安（150cm幅・ロス15%） */const L=[P,...s.multi.map(piece)].filter(Boolean);let ar=0,pe=0;for(const Q of L){const f=G.flat(Q.pts);ar+=Math.abs(G.area(f));pe+=G.perim(f)}const need=ar*1.15/150/100;h+=`<div class="kv"><span>選んだ ${L.length} 枚の面積</span><b>${(ar/100).toFixed(1)} dm²</b><span>外周の合計</span><b>${pe.toFixed(1)} cm</b><span>生地の目安（150cm幅）</span><b>約 ${need.toFixed(2)} m</b></div>`}
    h+='<h3>クイック操作</h3>';h+=`<div class="btns"><button class="btn" data-a="dup">複製</button><button class="btn" data-a="dupm">左右反転コピー</button><button class="btn" data-a="mirror">左右反転</button><button class="btn" data-a="del">パーツを削除</button><button class="btn" data-a="mslash" title="等分に切って広げる（フレア・ギャザー）">スラッシュ展開（複数）…</button><button class="btn" data-a="shirr">シャーリング…</button><button class="btn" data-a="smock">スモッキング…</button></div>`;h+=app.cmtHTML(P.id);
    if((app.sel.multi||[]).length===1)h+='<div class="btns"><button class="btn" data-a="blend" title="2つのパーツのあいだの形を作る（⌥⌘B）">ブレンド（あいだの形）…</button></div>';if((app.sel.multi||[]).length){/* イラレの整列パネルと同じ：オブジェクトの整列 6・オブジェクトの分布 6・等間隔に分布 2・整列の基準 */
      const ic=(k)=>{const R=(x,y,w,h)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}"/>`,V=x=>`<path d="M${x} 1v14"/>`,H=y=>`<path d="M1 ${y}h14"/>`;const d={l:V(2)+R(3,3,9,4)+R(3,9,6,4),c:V(8)+R(3,3,10,4)+R(5,9,6,4),r:V(14)+R(4,3,9,4)+R(7,9,6,4),t:H(2)+R(3,3,4,9)+R(9,3,4,6),m:H(8)+R(3,3,4,10)+R(9,5,4,6),b:H(14)+R(3,4,4,9)+R(9,7,4,6),
        dt:H(3)+H(9)+R(2,3,4,5)+R(10,9,4,5),dm:H(5)+H(11)+R(2,3,4,4)+R(10,9,4,4),db:H(7)+H(13)+R(2,2,4,5)+R(10,8,4,5),dl:V(3)+V(9)+R(3,2,5,4)+R(9,10,5,4),dc:V(5)+V(11)+R(3,2,4,4)+R(9,10,4,4),dr:V(7)+V(13)+R(2,2,5,4)+R(8,10,5,4),dv:R(4,1,8,3)+R(4,7,8,3)+R(4,13,8,2),dh:R(1,4,3,8)+R(7,4,3,8)+R(13,4,2,8)}[k];return`<svg viewBox="0 0 16 16" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.1">${d}</svg>`};
      const B=(k,t)=>`<button class="btn ib" data-a="pal-${k}" title="${t}" aria-label="${t}">${ic(k)}</button>`;
      h+=`<h3>整列（${app.sel.multi.length+1}つ選択中）</h3><p class="note" style="margin:2px 0">オブジェクトの整列</p><div class="btns alg">${B('l','水平方向左に整列')+B('c','水平方向中央に整列')+B('r','水平方向右に整列')+B('t','垂直方向上に整列')+B('m','垂直方向中央に整列')+B('b','垂直方向下に整列')}</div>`
        +`<p class="note" style="margin:2px 0">オブジェクトの分布</p><div class="btns alg">${B('dt','垂直方向上に分布')+B('dm','垂直方向中央に分布')+B('db','垂直方向下に分布')+B('dl','水平方向左に分布')+B('dc','水平方向中央に分布')+B('dr','水平方向右に分布')}</div>`
        +`<p class="note" style="margin:2px 0">等間隔に分布</p><div class="btns alg">${B('dv','垂直方向等間隔に分布')+B('dh','水平方向等間隔に分布')}</div>`+num('o.pgap','間隔を指定 (cm)',app.opt.pgap||5)+`<div class="btns alg">${B('gv','この間隔で垂直方向に分布').replace('</button>','')+'</button>'}${B('gh','この間隔で水平方向に分布')}</div>`
        +sel('o.alignTo','整列',{sel:'選択範囲に整列',key:'キーオブジェクトに整列',board:'アートボードに整列'},app.opt.alignTo||'sel')}h+=`<h3>パスファインダー</h3><p class="note" style="margin:2px 0">形状モード</p><div class="btns al"><button class="btn" data-a="pf-union" title="重なった形を1つにまとめる">合体</button><button class="btn" data-a="pf-minus" title="いちばん後ろの形から前の形を切り抜く">前面で型抜き</button><button class="btn" data-a="pf-intersect" title="重なっている所だけ残す">交差</button><button class="btn" data-a="pf-exclude" title="重なっている所を抜く">中マド</button></div><p class="note" style="margin:2px 0">パスファインダー</p><div class="btns al"><button class="btn" data-a="pf-divide" title="重なりの線で全部ばらばらに分ける">分割</button><button class="btn" data-a="pf-trim" title="後ろの形の、前の形に隠れた所を消す">刈り込み</button><button class="btn" data-a="pf-merge" title="刈り込みをして、同じ色どうしはつなげる">合流</button><button class="btn" data-a="pf-crop" title="いちばん前の形で、後ろの形を切り抜く">切り抜き</button><button class="btn" data-a="pf-outline" title="形を線（パーツにならない線）にする">アウトライン</button><button class="btn" data-a="pf-minusBack" title="いちばん前の形から、後ろの形を切り抜く">背面オブジェクトで型抜き</button></div><div class="btns al"><button class="btn" data-a="join" title="2つのパーツを縫い目で1枚にする（Ctrl+J）">連結（Ctrl+J）</button></div>`;
    {const b=G.bbox(G.flat(P.pts)),rp=+app.opt.refPt||0,rx=(rp%3)/2,ry=Math.floor(rp/3)/2;/* イラレのプロパティパネルと同じ並び：基準点｜X・Y｜W・H（鎖で縦横比）、下の段に回転・シアー・反転 */
      const fi=(k,l,v,u,t)=>{/* 長さは書類の単位（mm など）で表示・入力 */if(u==='cm'){v=v*UF[app.unit()];u=UL[app.unit()]}return `<label class="tfi" title="${t}"><span>${l}</span><input type="number" id="f-${k}" data-k="${k}" step=".1" value="${+(+v).toFixed(4)}"><i>${u}</i></label>`};
      h+=`<h3>変形</h3><div class="tfg">`
        +`<div class="tfc">${fi('tf.x','X',b.x0+b.w*rx+P.ox-app.org().x,'cm','X 位置')}${fi('tf.y','Y',b.y0+b.h*ry+P.oy-app.org().y,'cm','Y 位置')}</div>`
        +`<div class="tfc">${fi('tf.w','W',b.w,'cm','幅')}${fi('tf.h','H',b.h,'cm','高さ')}</div>`
        +`<label class="tflink${app.opt.tfk?' on':''}" title="縦横比を固定"><input type="checkbox" id="f-o.tfk" data-k="o.tfk"${app.opt.tfk?' checked':''} hidden><svg viewBox="0 0 12 24"><path d="M3 9V5.5a3 3 0 016 0V9M3 15v3.5a3 3 0 006 0V15M6 9.5v5"/></svg></label></div>`
        +`<div class="tfg tfg3"><div class="refpt" title="基準点（X・Y・拡大縮小・回転の基準）">${[0,1,2,3,4,5,6,7,8].map(i=>`<button data-refpt="${i}" class="${i===rp?'on':''}" aria-label="基準点 ${i+1}"></button>`).join('')}</div><div class="tfc">${fi('tf.a','⟲',0,'°','回転')}${fi('tf.sh','⧄',0,'°','シアー')}</div><div class="tfc tfib"><button class="ib" data-a="flipH" title="水平方向に反転"><svg viewBox="0 0 24 24"><path d="M12 3v18M9 6L3 18h6zM15 6l6 12h-6z"/></svg></button><button class="ib" data-a="flipV" title="垂直方向に反転"><svg viewBox="0 0 24 24"><path d="M3 12h18M6 9L18 3v6zM6 15l12 6v-6z"/></svg></button></div></div>`}
    {const T=P.t3||{};h+=`<h3>3Dの配置</h3>`+[['x','左右 (cm)'],['y','上下 (cm)'],['z','前後 (cm)']].map(([k,l])=>num('t3.'+k,l,T[k]||0)).join('')+[['rx','回転 X (°)'],['ry','回転 Y (°)'],['rz','回転 Z (°)']].map(([k,l])=>num('t3.'+k,l,T[k]||0)).join('')
      +`<div class="btns"><button class="btn" data-a="t3reset">3Dの配置をリセット</button><button class="btn" data-a="tool-move3">矢印と輪で動かす（G）</button></div>`}
    if(PS.draft.pjHas())h+=`<div class="btns"><button class="btn" data-a="pjBk" title="くっつける前の位置に戻す。直した形はそのまま">↩ くっつける前の元の位置に戻す</button></div>`;
    h+=P.conn?`<p class="note" style="border-left:3px solid ${E.connColor(P.conn)};padding-left:6px">🔗${E.connLabel(P.conn)} 接続中：${app.st.pieces.filter(Q=>Q!==P&&Q.conn===P.conn).map(Q=>esc(Q.name)).join('・')} と一緒に編集・移動できます。</p><div class="btns"><button class="btn" data-a="disc">接続を解除</button></div>`:'';
    h+=P.link?`<p class="note">${P.lsame?'⇉ 連動中：片方を直すと、もう片方も同じ形になります。':'⇋ 左右対称で連動中：片方を直すと、もう片方も変わります。'}</p><div class="btns"><button class="btn" data-a="unlink">連動を解除</button></div>`:`<div class="btns"><button class="btn" data-a="link">左右対称の連動パーツを作る</button></div>`}}
  if(s.type==='seam'){const m=st.seams.find(x=>x.id===s.s);if(m){const k=st.seams.indexOf(m),L=x=>G.parts(x).reduce((t,q)=>{const P=piece(q.p),sp=P&&G.sidePts(P,q);return t+(sp?G.polyLen(sp):0)},0),la=L(m.a),lb=L(m.b);
    const nm=x=>[...new Set(G.parts(x).map(q=>{const P=piece(q.p);return P?P.name:'?'}))].join('＋')+(x.list?`（${x.list.length}本）`:'');
    {const nm2=(s.more||[]).length;if(nm2)h+=`<p class="note">縫製 ${nm2+1} 本を選択中。設定は全部に入ります</p>`}
    h+=`<h3><span style="color:${E.seamColor(k)}">●</span> ${m.name?esc(m.name):'縫製 '+(k+1)}${m.kind==='dart'?'（ダーツ）':m.kind==='tuck'?'（タック）':m.kind==='pleat'?'（プリーツ）':m.kind==='zipper'?'（ファスナー）':''}</h3><div class="kv"><span>${esc(nm(m.a))}</span><b>${la.toFixed(1)} cm</b><span>${esc(nm(m.b))}</span><b>${lb.toFixed(1)} cm</b><span>差（いせ量）</span><b>${(la-lb).toFixed(1)} cm</b></div>`;
    /* 縫い代をこの縫い目の左右（A側・B側）で別々に（イラレ／CLO の縫い代と同じく辺ごと） */{const saOf=x=>{const q=G.parts(x)[0],P=q&&piece(q.p);if(!P||q.line)return null;const f=P.pts.find(p=>p.id===q.from);return f?((P.saE||{})[f.id]??(P.sa??1)):null},sa=saOf(m.a),sb=saOf(m.b);
      if(sa!=null||sb!=null)h+=`<h3>縫い代</h3><div class="tfg2">${sa!=null?`<label class="tfi" title="${esc(nm(m.a))} 側の縫い代"><span>A</span><input type="number" id="f-sm.saA" data-k="sm.saA" step=".1" value="${+(+sa).toFixed(4)}"><i>cm</i></label>`:''}${sb!=null?`<label class="tfi" title="${esc(nm(m.b))} 側の縫い代"><span>B</span><input type="number" id="f-sm.saB" data-k="sm.saB" step=".1" value="${+(+sb).toFixed(4)}"><i>cm</i></label>`:''}</div>`}
    if(PS.marks)h+=PS.marks.selHTML(s);
    h+=`<div class="row"><label for="f-sm.name">名前</label><input id="f-sm.name" data-k="sm.name" value="${esc(m.name||'')}" placeholder="縫製 ${k+1}"></div>`;
    if(!m.kind&&la>0&&lb>0){const lg=Math.max(la,lb),sh=Math.min(la,lb),rt=(lg/sh-1)*100;h+=`<div class="kv" title="長い側が何 % 長いか（いせ・伸ばしの目安）"><span>長さ A／B</span><b>${la.toFixed(1)}／${lb.toFixed(1)} cm・差 ${(la-lb).toFixed(1)}・伸縮率 ${rt.toFixed(1)}%</b></div>`+num('sm.easeP','伸縮率（いせ・伸ばしを % で決める）',+(((m.ease||0)/sh)*100).toFixed(1),.5)}
    h+=num('sm.pucker','パッカリング（縮み %）',m.pucker||0,1);
    if(!m.kind)h+=num('sm.fstr','折りの強さ（0〜100）',m.fstr??50,5);
    if(!m.kind){const fa=m.fang??180;h+=sel('sm.ftype','縫製タイプ',{flat:'普通（平ら・180°）',turn:'ターン（中表に折り返す・0°）',out:'外へ折り返す（360°）',ang:'折り角度を指定'},fa===180?'flat':fa===0?'turn':fa===360?'out':'ang')+num('sm.fang','縫い目の折り角度（°）',fa,5)}
    if(!m.kind&&PS.seamfin)h+=PS.seamfin.seamHTML(m,sel);
    {const A=piece((G.parts(m.a)[0]||{}).p),B=piece((G.parts(m.b)[0]||{}).p);if(A&&B&&A!==B&&!m.a.list&&!m.b.list&&(B.print&&B.print!=='plain'||B.texImg))h+=`<div class="btns"><button class="btn" data-a="pmatch" data-s="${m.id}" title="B側の柄をずらして、A側とつなげる">柄を合わせる</button></div>`}
    if(m.kind==='zipper')h+=`<div class="blib">${ZLIB.map(([n],i)=>`<button class="btn" data-a="zlib" data-i="${i}">${n}</button>`).join('')}</div>`+sel('zip.t','種類',ZT,m.zt||'coil')+sel('zip.s','ムシの大きさ',{3:'3号（細い）',5:'5号（標準）',8:'8号（太い）',10:'10号（とても太い）'},String(m.zs||5))+sel('zip.e','開き方',ZE,m.ze||'closed')+sel('zip.p','引き手',ZP,m.zp||'std')+num('zip.l',`長さ (cm・0で縫い目いっぱい ${la.toFixed(1)} cm)`,m.zl||0,.5)
      +`<div class="row"><label for="f-zip.c">テープ・ムシの色</label><input type="color" id="f-zip.c" data-k="zip.c" value="${m.zc||'#2a2c30'}"></div><div class="row"><label for="f-zo">ファスナーを開く</label><input type="checkbox" id="f-zo" data-k="zip.open"${m.open?' checked':''}></div>`;
    h+=sel('rev','向き',{auto:'自動',same:'そのまま',flip:'反転'},m.rev==null?'auto':m.rev?'flip':'same')+`<div class="btns">${!m.b.list&&!m.b.line&&Math.abs(la-lb)>.05?`<button class="btn" data-a="sk-fix" data-s="${m.id}" title="B側の最後の辺をA側と同じ長さにする">長さを合わせる</button>`:''}<button class="btn" data-a="del">縫製を削除</button></div>`}}
  if(s.type==='ishape'){const P=piece(s.p),Sh=P&&(P.shapes||[]).find(x=>x.id===s.s);if(Sh)h+=`<h3>${Sh.k==='rect'?'内部の長方形':Sh.k==='ell'?'内部の楕円':'内部の多角形'}</h3>`+num('ish.x','X (cm)',Sh.x)+num('ish.y','Y (cm)',Sh.y)+num('ish.w','幅 (cm)',Sh.w)+num('ish.h','高さ (cm)',Sh.h)+(Sh.k==='poly'?num('ish.n','角の数',Sh.n||6,1):'')+`<div class="row"><label for="f-ishcut">くり抜く（穴にする）</label><input type="checkbox" id="f-ishcut" data-k="ish.cut"${Sh.cut?' checked':''}></div><p class="note">オンで3Dのこの形の布を抜きます（カットアウトなど）。</p><div class="btns"><button class="btn" data-a="del">削除</button></div>`}
  if(s.type==='text'){const T=(st.texts||[]).find(t=>t.id===s.t);if(T)h+=txPanel(T)}
  if(s.type==='guide'){const g=(app.st.guides||[]).find(x=>x.id===s.g);if(g){const n=1+(s.more||[]).length+(s.xtra||[]).length;
    h+=`<h3>ガイド${n>1?`（${n}つ選択中）`:''}</h3>`;
    /* 長方形などと同じく：変形（位置・大きさ・回転）→ 外観 → クイック操作 */
    if(g.k==='h'||g.k==='v')h+=`<h3>変形</h3>`+num('gd.pos',g.k==='h'?'Y 位置 (cm)':'X 位置 (cm)',g.pos)+`<div class="btns"><button class="btn sm" data-a="gd.turn">${g.k==='h'?'垂直のガイドにする':'水平のガイドにする'}</button></div>`;
    else if(g.k==='a')h+=`<h3>変形</h3>`+num('gd.ax','X 通る点 (cm)',+g.x.toFixed(3))+num('gd.ay','Y 通る点 (cm)',+g.y.toFixed(3))+num('gd.ang','角度 (°)',+(-(g.ang||0)).toFixed(2));
    else{const b=E.mixBox?E.mixBox():null,rp=+app.opt.refPt||0,rx=(rp%3)/2,ry=Math.floor(rp/3)/2;/* イラレと同じ 9 マスの基準点：X・Y はこの点の位置、幅・高さ・回転もこの点を動かさずに変える */if(b)h+=`<h3>変形</h3><div class="row"><label>基準点</label><div class="refpt" title="基準点（X・Y・拡大縮小・回転の基準）">${[0,1,2,3,4,5,6,7,8].map(i=>`<button data-refpt="${i}" class="${i===rp?'on':''}" aria-label="基準点 ${i+1}"></button>`).join('')}</div></div>`+num('gx.x','X 位置 (cm)',+(b.x0+b.w*rx).toFixed(2))+num('gx.y','Y 位置 (cm)',+(b.y0+b.h*ry).toFixed(2))+num('gx.w','幅 W (cm)',+b.w.toFixed(2))+num('gx.h','高さ H (cm)',+b.h.toFixed(2))+num('gx.a','回転 (°)',0)+`<div class="row"><label for="f-gx.k">縦横比を保つ</label><input type="checkbox" id="f-gx.k" data-k="gx.k"${app.opt.gxKeep!==false?' checked':''}></div><div class="btns"><button class="btn sm" data-ctx="gmir">⇋ 水平反転</button><button class="btn sm" data-ctx="gflv">⇵ 垂直反転</button><button class="btn sm" data-ctx="gr90">90° 回転</button></div>`}
    h+=`<h3>外観</h3>`+num('gd.w',`線の太さ (${app.opt.lineWu||'px'})`,+(+g.w>0?g.w:E.wpx('wGd',1)/E.wUF()).toFixed(4))+`<div class="row"><label for="f-gd.col">線の色</label><input type="color" id="f-gd.col" data-k="gd.col" value="${g.col||app.opt.guideColor||'#3fd0ff'}"></div>`+sel('gd.dash','線の種類',{'':'実線',dash:'破線',dot:'点線'},g.dash||'')
      +`<div class="row"><label for="f-gd.lock">ロック</label><input type="checkbox" id="f-gd.lock" data-k="gd.lock"${g.locked?' checked':''}></div>`;
    h+=`<h3>クイック操作</h3><div class="btns"><button class="btn" data-ctx="gdup">複製</button><button class="btn" data-a="grel">元の線に戻す</button><button class="btn" data-a="grelL">内部線に変換</button><button class="btn" data-a="grelP">パーツに変換</button><button class="btn" data-a="del">削除</button></div><p class="note">ドラッグで移動。⌘; で表示、⌘⌥; でロック。</p>`}}
  if(s.type==='notch'){const P=piece(s.p),N=P&&(P.notches||[]).find(n=>n.id===s.n);if(N)h+=`<h3>合印（ノッチ）</h3>`+num('nt.d','角からの距離 (cm)',N.d)+num('nt.dep','深さ (cm)　0＝縫い代に合わせる',N.dep||0)+num('nt.wid','幅 (cm)　0＝自動',N.wid||0)+sel('nt.k','形',PS.draft?PS.draft.NK:{'':'I'},N.k||'')+`<p class="note">辺の始まりの点から外周に沿った距離です。</p><div class="btns"><button class="btn" data-a="del">合印を削除</button></div>`}
  {const gr=st.grading;if(gr&&s.type==='point'){const P=piece(s.p),p=P&&P.pts[s.i];if(p){h+=`<h3>この点のグレーディング（基準 ${esc(gr.base)} からの差 cm）</h3>`;
    h+=gr.sizes.filter(z=>z!==gr.base).map(z=>{const g=(p.g&&p.g[z])||{x:0,y:0};return`<div class="row"><label>${esc(z)}</label><div class="nu2"><input type="number" step="0.1" data-k="g.${esc(z)}.x" value="${g.x}" aria-label="${esc(z)} 横"><input type="number" step="0.1" data-k="g.${esc(z)}.y" value="${g.y}" aria-label="${esc(z)} 縦"></div></div>`}).join('')+`<p class="note">左が横（＋で右）、右が縦（＋で下）。</p>`}}}
  if(s.type==='line'){const P=piece(s.p),L=P&&(P.lines||[]).find(l=>l.id===s.l);h+=`<h3>内部線${L&&L.kind==='tuck'?'（タック）':L&&L.kind==='pleat'?'（プリーツ）':''}</h3>`+(L?`<div class="kv"><span>長さ</span><b>${G.dist(L.a,L.b).toFixed(1)} cm</b></div>`+num('line.w',`線の太さ (${app.opt.lineWu||'px'})`,+(+L.w>0?L.w:E.wpx('wIl',E.lineWpx()/1.2)/E.wUF()).toFixed(2))+(()=>{const ev=(P.elastic||{})[L.id];/* マーベラスの「エラスティック」と同じ：オンにして、縮んだ長さ（比率）をスライダーで */return `<div class="row"><label for="f-line.elOn">ゴム（エラスティック）</label><input type="checkbox" id="f-line.elOn" data-k="line.elOn"${ev!=null?' checked':''}></div>`+(ev!=null?rng('line.el','縮んだ長さ（比率）',30,99,1,ev,' %'):'')})()+num('line.fold','折り目の角度（°）',L.fold||0,1)+`<div class="row"><label for="f-line.no3d">3Dに反映する</label><input type="checkbox" id="f-line.no3d" data-k="line.no3d"${!L.no3d?' checked':''}></div>`+`<p class="note">0で折らない、180で二つ折り。</p>`:'')+(PS.marks?PS.marks.selHTML(s):'')+`<div class="btns"><button class="btn" data-a="del">内部線を削除</button></div>`+(P&&L?app.segOpsHTML(P.id,null,L.id):'')}
  if(s.type==='stitch'){const P=piece(s.p),T=P&&(P.stitches||[]).find(t=>t.id===s.t);if(T)h+=`<h3>ステッチ</h3>`+rng('stc.tw','糸の太さ（3D）',.2,3,.1,T.tw||.8,' mm')+num('stc.off','端からの幅 (cm)',T.off)+num('stc.len','針目 (cm)',T.len)+`<div class="row"><label>本数</label><div class="seg">${[1,2,3,4].map(n=>`<button class="btn sm${(T.rows||1)===n?' on':''}" data-a="stc-rows" data-n="${n}" title="${n} 本ステッチ（押すとすぐ変わります）">${n}本</button>`).join('')}</div></div>`+`<div class="row"><label for="f-stcc">糸の色</label><input type="color" id="f-stcc" data-k="stc.color" value="${T.color}"></div><div class="btns"><button class="btn" data-a="del">ステッチを削除</button></div>`}
  if(s.type==='prt'){const P=piece(s.p),R=P&&(P.prints||[]).find(r=>r.id===s.r);if(R)h+=`<h3>プリント</h3>`+(R.img?'':`<div class="row"><label for="f-prtt">文字</label><input type="text" id="f-prtt" data-k="prt.text" value="${esc(R.text)}"></div><div class="row"><label for="f-prtc">色</label><input type="color" id="f-prtc" data-k="prt.color" value="${R.color}"></div>`)+num('prt.x','X',R.x)+num('prt.y','Y',R.y)+num('prt.w','幅 (cm)',R.w)+num('prt.h','高さ (cm)',R.h)+num('prt.rot','回転 (°)',R.rot||0,1)+`<div class="row"><label for="f-prte">刺繍・ワッペン（盛り上がり）</label><input type="checkbox" id="f-prte" data-k="prt.emb"${R.emb?' checked':''}></div>`+(R.emb?rng('prt.embH','盛り上がりの強さ',.2,3,.1,R.embH||1,''):'')+`<div class="btns"><button class="btn" data-a="del">プリントを削除</button></div>`}
  if(s.type==='tack')h+=`<h3>タック止め</h3><p class="note">2つの点を縫い止めています。</p><div class="btns"><button class="btn" data-a="del">タック止めを削除</button></div>`;
  if(s.type==='btn'){const P=piece(s.p),B=P&&(P.buttons||[]).find(b=>b.id===s.b);if(B){h+=`<h3>${esc(BKIND[B.kind]||'ボタン')}</h3>`+`<div class="blib">${BLIB.map(([n],i)=>`<button class="btn" data-a="blib" data-i="${i}">${n}</button>`).join('')}</div>`+sel('btn.kind','種類',BKIND,B.kind||'button');if(!['hole','snap','hook','rivet'].includes(B.kind))h+=sel('btn.shape','形',BSHAPE,B.shape||'round');if((B.kind||'button')==='button')h+=sel('btn.holes','穴の数',{0:'なし',2:'2つ穴',4:'4つ穴'},String(B.holes??4));
      if(B.kind==='hole'){const o=G.holeOf(B);h+=num('btn.bd','ボタンの直径 (cm)',o.bd)+num('btn.th','ボタンの厚み (cm)',o.th)+num('btn.ez','足すゆとり (cm)',o.ez)+`<div class="kv"><span>穴の長さ（直径＋厚み${o.ez?'＋ゆとり':''}）</span><b>${app.fmtL(o.d,2)}</b></div>`+num('btn.rot','向き (°・0=横・90=縦)',+(B.rot||0))+num('btn.off','端からボタン位置の線まで (cm・0で消す)',o.off)+`<div class="row"><label for="f-btn.fl">位置の線を反対の端に付ける</label><input type="checkbox" id="f-btn.fl" data-k="btn.fl"${B.fl?' checked':''}></div>`+((P.buttons||[]).filter(b=>b.kind==='hole').length>1?'<div class="btns"><button class="btn" data-a="bhSame">このパーツの全部のボタンホールを同じ大きさ・向きにする</button></div>':'')}if(B.kind!=='hole')h+=sel('btn.mat','素材',BMAT,B.mat||(B.kind==='snap'||B.kind==='hook'||B.kind==='rivet'?'metal':'plastic'));h+=`<div class="row"><label for="f-btn.color">色</label><input type="color" id="f-btn.color" data-k="btn.color" value="${B.color||'#f2efe8'}"></div>`;
      h+=num('btn.x','X (cm)',B.x)+num('btn.y','Y (cm)',B.y)+(B.kind==='hole'?'':num('btn.d','大きさ (cm)',B.d));if(B.kind!=='hole'){const b3=S&&(S.btn||[]).find(x=>x.id===B.id);h+=num('btn.wt',`重さ (g・0で自動${b3&&b3.wt3!=null&&B.wt==null?' 約'+b3.wt3+'g':''})`,B.wt||0,.1)}
      const n=(P.buttons||[]).length;if(n>1)h+=`<h3>整列（このパーツのボタン ${n}個）</h3><div class="btns"><button class="btn" data-a="balx">縦にそろえる</button><button class="btn" data-a="baly">横にそろえる</button><button class="btn" data-a="bdist">等間隔に並べる</button></div>`+num('o.bgap','間隔を指定 (cm)',app.opt.bgap||8)+`<div class="btns"><button class="btn" data-a="bgap">この間隔で並べる</button></div>`;
      h+=`<div class="btns"><button class="btn" data-a="del">削除</button></div>`}}
  /* イラレのプロパティパネル（何も選んでいない時）：ドキュメント・定規とグリッド・ガイド・スナップ・クイック操作 */
  if(!s.type){const o=app.opt,tg=(k,l,on,svg)=>`<label class="ib${on?' on':''}" title="${l}"><input type="checkbox" id="f-${k}" data-k="${k}"${on?' checked':''} hidden><svg viewBox="0 0 24 24">${svg}</svg></label>`;
    h+=`<h3>ドキュメント</h3><div class="row"><label for="f-doc.style">品番</label><input type="text" id="f-doc.style" data-k="doc.style" value="${esc((st.doc||{}).style||'')}" placeholder="例 PS-2401"></div>`+sel('o.unit','単位',{cm:'センチ（cm）',mm:'ミリ（mm）',in:'インチ（inch）',px:'ピクセル（px）',pt:'ポイント（pt）'},app.unit())+`<div class="btns"><button class="btn sm" data-a="docSetup">ドキュメント設定…</button></div>`
      +`<h3>定規とグリッド</h3><div class="tfg2">`+tg('o.rulers','定規を表示（⌘R）',!!o.rulers,'<path d="M3 3h18v5H8v13H3z"/><path d="M6 3v2M9 3v3M12 3v2M15 3v3M18 3v2M3 11h2M3 14h3M3 17h2"/>')+tg('o.grid','グリッドを表示（⌘\'\'）',o.grid!==false,'<path d="M3 3h18v18H3zM9 3v18M15 3v18M3 9h18M3 15h18"/>')+`</div>`
      +`<h3>ガイド</h3><div class="tfg2">`+tg('o.guides','ガイドを表示（⌘;）',o.guides!==false,'<path d="M8 2v20M2 8h20" stroke-dasharray="3 2"/>')+tg('o.glock','ガイドをロック（⌘⌥;）',!!o.glock,'<rect x="6" y="11" width="12" height="9" rx="1"/><path d="M9 11V8a3 3 0 016 0v3"/>')+tg('o.smart','スマートガイド（⌘U）',o.smart!==false,'<path d="M4 20L20 4" stroke-dasharray="2 2"/><circle cx="12" cy="12" r="2.5"/>')+`</div>`
      +`<h3>スナップオプション</h3><div class="tfg2">`+tg('o.snap','グリッドにスナップ',!!o.snap,'<path d="M3 3h18v18H3zM12 3v18M3 12h18"/><circle cx="12" cy="12" r="3" fill="currentColor"/>')+`</div>`
      +`<h3>クイック操作</h3><div class="btns"><button class="btn sm" data-a="openPrefs">環境設定</button><button class="btn sm" data-a="fitAll">全体を表示</button></div>`}
  h+=`<h3>オブジェクト</h3><div class="list">${st.pieces.map(P=>`<button data-sp="${P.id}" class="${s.p===P.id&&s.type==='piece'?'on':''}"><span><i style="background:${P.color}"></i>${esc(P.name)}</span><span class="note">${C.SLOTS[P.slot]||''}</span></button>`).join('')||'<p class="note">パーツがありません。ペンなどで描くか、テンプレートを選んでください。</p>'}</div>`;
  h+=`<p class="note">縫製 ${st.seams.length} 組</p>`;
  h+=`<p class="note">アバター：${app.body.height} cm・B${app.body.B}・W${app.body.W}・H${app.body.H}　<a href="#avatar" style="color:var(--sel)">アバター編集 →</a></p>`;
  h+=`<div class="btns"><button class="btn sm" data-a="mszWin" title="アバターの寸法ウィンドウを出す／消す">モデルのサイズを出す／消す</button></div>`;
  {const gr=st.grading;h+=`<h3>グレーディング（サイズ展開）</h3>`;
    if(!gr)h+=`<p class="note">サイズごとに型紙の大きさを変えます。</p><div class="btns"><button class="btn" data-a="grOn">グレーディングを始める</button></div>`;
    else{h+=`<div class="row"><label for="f-grs">サイズ</label><input type="text" id="f-grs" data-k="gr.sizes" value="${esc(gr.sizes.join(' '))}"></div>`+sel('gr.base','基準サイズ',Object.fromEntries(gr.sizes.map(z=>[z,z])),gr.base)+sel('gr.active','表示・試着',Object.fromEntries(gr.sizes.map(z=>[z,z])),gr.active)
      +`<div class="row"><label for="f-nest">全サイズ重ね</label><input type="checkbox" id="f-nest" data-k="o.nest"${app.opt.nest?' checked':''}></div>`+`<div class="row"><label>重ねて見せるサイズ</label><div class="cfab">${gr.sizes.filter(z=>z!==gr.base).map(z=>`<button class="btn sm${(gr.hide||[]).includes(z)?'':' on'}" data-a="grVis" data-z="${esc(z)}" style="height:22px">${esc(z)}</button>`).join('')}</div></div>`
      +rng('o.grW','1サイズの幅',0,20,.1,app.opt.grW,' cm')+rng('o.grH','1サイズの丈',0,20,.1,app.opt.grH,' cm')
      +`<div class="btns"><button class="btn" data-a="grRule">グレードルール…</button><button class="btn" data-a="grExp">サイズ別に書き出し</button><button class="btn" data-a="grAuto">${s.p?'選択パーツ':'全パーツ'}を自動グレーディング</button><button class="btn" data-a="grOff">グレーディングをやめる</button></div><p class="note">点を選ぶとサイズごとの差を直せます。3Dは「表示・試着」のサイズで着せます。</p>`}}
  {const nb=PS.pro&&PS.pro.notchCheck?PS.pro.notchCheck():[];if(nb.length)h+=`<h3>合印（ノッチ）合わせチェック</h3><p class="note">両側の合印の位置がずれている縫い目です。</p>`+nb.slice(0,12).map(r=>`<div class="schk"><span>縫製 ${r.i+1}：${r.msg}</span><button class="btn" data-a="sk-sel" data-s="${r.s.id}">選ぶ</button>${r.fix?`<button class="btn" data-a="nk-fix" data-s="${r.s.id}" title="B側の合印をA側と同じ位置に動かす">合わせる</button>`:''}</div>`).join('')}
  {const bad=PS.pro?PS.pro.seamCheck():[];if(bad.length)h+=`<h3>縫い目の長さチェック</h3><div class="schw">⚠ 長さが合っていない縫い目が ${bad.length} 本あります</div><p class="note">両側の長さが ${app.opt.seamTol??.3} cm 以上ちがう縫い目です（いせ・パッカリングつきは除く）。</p>`+bad.slice(0,12).map(r=>{const nm=x=>[...new Set(G.parts(x).map(q=>{const P=piece(q.p);return P?P.name:'?'}))].join('＋'),d=r.a-r.b;return `<div class="schk"><div class="schh"><i style="background:${E.seamColor(r.i)}"></i><b class="schn">${r.s.name?esc(r.s.name):'縫製 '+(r.i+1)}</b><span class="schd">差 ${d>0?'+':''}${d.toFixed(1)} cm</span></div><div class="schl"><span>A ${esc(nm(r.s.a))}</span><b>${r.a.toFixed(1)}</b><span>B ${esc(nm(r.s.b))}</span><b>${r.b.toFixed(1)}</b></div><div class="schb"><button class="btn" data-a="sk-sel" data-s="${r.s.id}">選ぶ</button><button class="btn" data-a="sk-curve" data-s="${r.s.id}" title="点は動かさず、カーブで長さを合わせる">カーブで合わせる</button><button class="btn" data-a="sk-fix" data-s="${r.s.id}" title="合わせ方を選ぶ（端の点・カーブなど）">合わせる…</button><button class="btn" data-a="sk-ease" data-s="${r.s.id}" title="いせ量を決めて、長い側のカーブで合わせる（袖山など）">いせで合わせる</button></div></div>`}).join('')}
  {const L=st.colorways||[];h+=`<h3>カラーウェイ</h3><div class="cwl">${L.map(c=>`<span class="cw"><button class="btn" data-a="cw-ap" data-cw="${c.id}" title="この色の組み合わせにする">${[...new Set(Object.values(c.map).map(v=>v.color))].slice(0,4).map(col=>`<i style="background:${col}"></i>`).join('')}${esc(c.name)}</button><button class="btn cwx" data-a="cw-del" data-cw="${c.id}" title="削除">×</button></span>`).join('')}</div><div class="btns"><button class="btn" data-a="cw-save">＋ 今の色・生地を保存</button></div>`}
  h+=app.cmtHTML(null);
  h+=`<h3>メモ</h3><textarea id="f-notes" class="nu2" rows="3" style="width:100%;resize:vertical" placeholder="仕様・注意点など（テックパックに載ります）">${esc(st.notes||'')}</textarea>`;
  h+=`<h3>風</h3>`+rng('o.wind','風の強さ',0,10,.5,app.opt.wind||0,'')+rng('o.windDir','風向き（0=前から後ろへ）',-180,180,5,app.opt.windDir||0,'°');
  {const U=st.under;h+=`<h3>下絵（トレース用）</h3>`+(U?num('und.w','幅 (cm)',U.w)+num('und.x','X (cm)',U.x)+num('und.y','Y (cm)',U.y)+rng('und.op','濃さ',.1,1,.05,U.op??.5,'')+`<div class="btns"><button class="btn" data-a="und-h">${U.hide?'表示する':'隠す'}</button><label class="btn" for="f-und" style="cursor:pointer">画像を変える</label><button class="btn" data-a="und-x">下絵を消す</button></div><div class="btns"><button class="btn primary" data-a="imgTrace" title="下絵の輪郭を実寸のパーツにする">下絵から型紙を読み取る…</button></div>`:`<p class="note">写真やスケッチを型紙の下に敷けます。輪郭を実寸のパーツにもできます。</p><div class="btns"><label class="btn" for="f-und" style="cursor:pointer">画像を読み込む</label><button class="btn" data-a="imgTrace">画像から型紙を読み取る…</button></div>`)+`<input type="file" id="f-und" accept="image/*" hidden>`}
  h+=`<h3>配置</h3><div class="btns"><button class="btn" data-a="autoArr" title="パーツ名（前・後ろ・袖など）から置き場所を自動で決める">名前から自動で配置</button></div>`;
  h+=`<h3>シミュレーション</h3><div class="kv"><span>品質</span><b>完全（いつも）</b></div>`+rng('m.h','布の細かさ',1,1.6,.05,Math.min(1.6,app.sim.h),' cm')+(()=>{const hh=Math.min(1.6,app.sim.h||1.6),Q=[['fast','速い',1.6],['norm','ふつう',1.3],['fine','細かい',1]];return`<div class="btns simq">${Q.map(([k,l,v])=>`<button class="btn${Math.abs(hh-v)<.051?' on':''}" data-a="simq-${k}" title="布の細かさ ${v} cm">${l}</button>`).join('')}</div>`})()+sel('o.wrinkle','しわ',{big:'深い・大きいしわだけ（おすすめ）',norm:'ふつう',fine:'細かいしわも'},app.opt.wrinkle||'big')+rng('o.smooth3','しわを減らす（見た目）',0,6,1,app.opt.smooth3??6,'')+`<p class="note">速い＝形を決める時、細かい＝仕上げ・書き出し前。</p>`+`<div class="row"><label for="f-fas">ボタンを留める</label><input type="checkbox" id="f-fas" data-k="st.fasten"${st.fasten?' checked':''}></div>`+`<div class="row"><label for="f-snap">方眼スナップ</label><input type="checkbox" id="f-snap" data-k="o.snap"${app.opt.snap?' checked':''}></div>`;
  if(s.type==='piece'||((s.type==='point'||s.type==='edge')&&G.isLine(piece(s.p)))){/* イラレのプロパティパネルと同じ順：パーツ → 変形 → 外観 → クイック操作 → ほか *//* イラレと同じく変形がいちばん上、次にアピアランス。3D の設定はマーベラスのプロパティエディターと同じ順（パーツ → 物性 → 配置 → 生地） */const ord=['変形','アピアランス','アンカーポイント','パス','パーツ','布の物性','3Dの配置','配置（3D）','地の目','外観','透明','クイック操作','整列','情報'];const parts=h.split(/(?=<h3[ >])/),head=parts[0].startsWith('<h3')?'':parts.shift();
    const key=c=>{const m=c.match(/^<h3[^>]*>([^<]*)/);const t=m?m[1].replace(/（\d+つ選択中）|（調整済み）/g,'').trim():'';const i=ord.findIndex(o=>t.startsWith(o));return i<0?99:i};
    {const TP=piece(s.p);if(TP&&TP.kind!=='line'){/* アピアランス（イラレと同じ）：塗り・線・線幅・不透明度・描画モード */const hx=v=>/^#[0-9a-f]{6}$/i.test(v||'')?v:null;
      parts.push(`<h3>アピアランス</h3><div class="row"><label for="f-pc.fill">塗り</label><input type="color" id="f-pc.fill" data-k="pc.fill" value="${hx(TP.color)||'#ffffff'}"></div><div class="row"><label for="f-pc.lc">線</label><input type="color" id="f-pc.lc" data-k="pc.lc" value="${hx(TP.lc)||'#000000'}"><label class="ck"><input type="checkbox" data-k="pc.lcA"${TP.lc?'':' checked'}> 自動</label></div>`+num('pc.ow',`線幅 (${app.opt.lineWu||'px'})`,+(+TP.ow>0?TP.ow:E.lineWpx()/1.2/E.wUF()).toFixed(2))
        +num('top2d','不透明度 (%)',TP.op2d??100,5)+sel('tblend','描画モード',{normal:'通常',multiply:'乗算',screen:'スクリーン',overlay:'オーバーレイ',darken:'比較（暗）',lighten:'比較（明）',difference:'差の絶対値'},TP.blend||'normal')+`<p class="note">2D の見た目です。3D は「外観」で変更。</p>`)}}
    let PS2=parts;const LP=piece(s.p);if(LP&&G.isLine(LP)){/* 線（パーツにならないパス）：イラレのパスと同じプロパティ */
      PS2=parts.filter(c=>!/^<h3[^>]*>(配置（3D）|3Dの配置|地の目|外観|布の物性|情報)/.test(c)).map(c=>c.replace(/^<h3>パーツ<\/h3>/,'<h3>パス</h3>'));
      const FLn=G.fl(LP),len=G.polyLen(FLn);
      PS2.push(`<h3>外観</h3><div class="row"><label for="f-lstroke">線の色</label><input type="color" id="f-lstroke" data-k="lstroke" value="${LP.stroke||'#e3e6ec'}"></div>`+num('lsw','線幅 (pt)',LP.sw||1.2)
        +sel('lkind','線の種類',{line:'実線',dash:'破線'},LP.dash?'dash':'line')
        +(LP.dash?num('ldashA','線分 (pt)',LP.dashA||6)+num('ldashG','間隔 (pt)',LP.dashG||4):'')
        +sel('lcap','線端',{butt:'なし',round:'丸型',square:'突出'},LP.cap||'round')+sel('ljoin','角の形状',{miter:'マイター',round:'ラウンド',bevel:'ベベル'},LP.join||'round')
        +(LP.join==='miter'?num('lmit','比率（角の比率）',LP.mit||10,1):'')+sel('larS','矢印（始点）',AHS,LP.arS?(LP.arS===true?'arrow':LP.arS):'none')+sel('larE','矢印（終点）',AHS,LP.arE?(LP.arE===true?'arrow':LP.arE):'none')+((LP.arS||LP.arE)?num('larSc','矢印の倍率 (%)',LP.arSc||100,10):''));
      PS2.push(`<h3>情報</h3><div class="kv"><span>長さ</span><b>${app.fmtL?app.fmtL(len):len.toFixed(1)+' cm'}</b><span>アンカー</span><b>${LP.pts.length}</b><span>パス</span><b>${LP.open?'オープンパス':'クローズパス'}</b></div>`
        +num('lfold','折り目の角度 (°)',LP.fold||0,1)+`<div class="row"><label for="f-lno3d">3Dに反映する</label><input type="checkbox" id="f-lno3d" data-k="lno3d"${!LP.no3d?' checked':''}></div>`+(LP.fold?num('lfoldK','折り目の強さ (0〜100)',LP.foldK??50,5):'')+`<p class="note">線は布になりません。下のパーツの内部線（折り目など）になります。</p>`
        +`<div class="btns"><button class="btn" data-a="lclose">${LP.open?'パスを閉じる':'パスを開く'}</button><button class="btn" data-a="lsel2p">線からパーツを作る</button></div>`)}
    h=head+PS2.map((c,i)=>({c,i,k:key(c)})).sort((a,b)=>a.k-b.k||a.i-b.i).map(x=>x.c).join('')}
  /* 描き直しても、打っている欄（Tab で移った次の欄など）のフォーカス・打ちかけの数字・選択を残す（3D の着せ直しなどで後から描き直されても途切れない） */
  {const pn=$('#panel'),ae=document.activeElement,selK=JSON.stringify(app.sel||{}),sameSel=app._pnSelK===selK;app._pnSelK=selK;/* 選んでいる物が変わったら欄のフォーカスは戻さない（戻すと Delete が欄に吸われてパーツ・ガイドを消せない） */const keep=sameSel&&ae&&pn.contains(ae)&&/INPUT|SELECT|TEXTAREA/.test(ae.tagName)&&(ae.dataset.k||ae.id)?{k:ae.dataset.k,id:ae.id,v:ae.value,typed:ae.dataset.typed==='1',all:ae.value.length>0&&(ae.selectionStart==null||(ae.selectionStart===0&&ae.selectionEnd===ae.value.length)),a:ae.selectionStart,b:ae.selectionEnd}:null;
   pn.innerHTML=h;/* 数値欄の作り替え（計算式・単位・▲▼）を今すぐ済ませる。後から型が変わると、Tab で選んだ数字の選択が外れる */try{exprInputs(pn);unitize(pn);spinDeco(pn);numFit(pn)}catch(_){}
   if(PS.panelSec)PS.panelSec.apply();
   if(keep){const t=(keep.k&&pn.querySelector(`[data-k="${CSS.escape(keep.k)}"]`))||(keep.id&&document.getElementById(keep.id));
    if(t&&pn.contains(t)&&t.offsetParent!==null){if(keep.typed&&t.tagName!=='SELECT'&&t.type!=='checkbox'){t.value=keep.v;t.dataset.typed='1'}t.focus({preventScroll:true});
     try{if(keep.all)t.select();else if(keep.typed&&keep.a!=null)t.setSelectionRange(keep.a,keep.b)}catch(_){}}}}
  mixMark();if(!app._gxW){app._gxW=1;$('#panel').addEventListener('click',e=>{const b=e.target.closest('[data-ctx],[data-a="gd.turn"]');if(!b)return;const c=b.dataset.ctx;if(c==='gmir')E.xRefl(false);else if(c==='gflv')E.xRefl(true);else if(c==='gr90')E.xRot(-90);else if(c==='gdup')E.xMove(2,2,true);else if(b.dataset.a==='gd.turn'){const s=app.sel,g=(app.st.guides||[]).find(x=>x.id===s.g);if(g&&(g.k==='h'||g.k==='v'))app.apply(()=>{g.k=g.k==='h'?'v':'h';return true})}})}if(!app._refW){app._refW=1;$('#panel').addEventListener('click',e=>{const b=e.target.closest('[data-refpt]');if(!b)return;app.opt.refPt=+b.dataset.refpt;store.set('opt',app.opt);app.panel()})}
  const gr=st.grading,ss=$('#sizeSel');ss.hidden=!gr;if(gr){ss.innerHTML=gr.sizes.map(z=>`<option${z===gr.active?' selected':''}>${esc(z)}</option>`).join('')}{const sg=gr?gr.sizes.join(',')+'|'+gr.active:'';if(app._grSig!==sg){app._grSig=sg;try{app.viewsUI&&app.viewsUI()}catch(e){}}}
};
/* ---------- ツールごとのマウスカーソル（イラレ式：ツールの形＋正確な照準点） ---------- */
(function(){const css=[],enc=t=>'data:image/svg+xml;utf8,'+encodeURIComponent(t);
  const glyph=(k,tf)=>{const g=(ICON[k]||'').replace(/currentColor/g,'#fff');return`<g transform="${tf}"><g fill="none" stroke="#000" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${g.replace(/fill="#fff"/g,'fill="#000"').replace(/stroke="none"/g,'stroke="#000"')}</g><g fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${g}</g></g>`};
  const cross=`<g stroke-linecap="round"><path d="M6 1v10M1 6h10" stroke="#000" stroke-width="3"/><path d="M6 1.5v9M1.5 6h9" stroke="#fff" stroke-width="1.2"/></g>`;
  const arrow=(hollow,extra)=>`<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><path d="M4 2l17 11.6-7.5 1.5 4.4 8.6-3.2 1.7-4.4-8.6L4.6 21.8z" fill="${hollow?'#fff':'#000'}" stroke="${hollow?'#000':'#fff'}" stroke-width="1.4" stroke-linejoin="round"/>${extra||''}</svg>`;
  const tool=(k,extra)=>`<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">${cross}${glyph(k,'translate(11 11) scale(.82)')}${extra||''}</svg>`;
  const put=(sel,svgT,x,y,fb)=>css.push(`${sel}{cursor:url("${enc(svgT)}") ${x} ${y},${fb||'crosshair'}}`);
  const T=t=>`#svg[data-tool="${t}"]`;
  put(T('select'),arrow(false),4,2,'default');put(T('direct'),arrow(true),4,2,'default');
  put(T('direct')+'.onA',arrow(true,'<rect x="18" y="20" width="7" height="7" fill="#fff" stroke="#000" stroke-width="1.3"/>'),4,2,'default');
  put(T('direct')+'.onE',arrow(true,'<path d="M17 25l9-6" stroke="#000" stroke-width="3"/><path d="M17 25l9-6" stroke="#fff" stroke-width="1.3"/>'),4,2,'default');
  put(T('select')+'.onA',arrow(false,'<rect x="18" y="20" width="7" height="7" fill="#000" stroke="#fff" stroke-width="1.3"/>'),4,2,'default');
  /* ペン系は先端が照準 */
  const pen=extra=>`<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">${glyph('pen','translate(2 0) scale(1.05)')}${extra||''}</svg>`;
  put(T('pen'),pen('<path d="M23 23l6 6M29 23l-6 6" stroke="#000" stroke-width="3"/><path d="M23 23l6 6M29 23l-6 6" stroke="#fff" stroke-width="1.2"/>'),14,3);
  put(T('pen')+'.onA',pen('<circle cx="26" cy="26" r="3.5" fill="#fff" stroke="#000" stroke-width="1.3"/>'),14,3);
  put(T('aadd'),pen('<path d="M26 21v10M21 26h10" stroke="#000" stroke-width="3.2"/><path d="M26 21.5v9M21.5 26h9" stroke="#fff" stroke-width="1.4"/>'),14,3);
  put(T('adel'),pen('<path d="M21 26h10" stroke="#000" stroke-width="3.2"/><path d="M21.5 26h9" stroke="#fff" stroke-width="1.4"/>'),14,3);
  put(T('aconv'),pen('<path d="M21 30l5-8 5 8" fill="none" stroke="#000" stroke-width="3"/><path d="M21 30l5-8 5 8" fill="none" stroke="#fff" stroke-width="1.3"/>'),14,3);
  put(T('curve'),pen('<path d="M20 29c2-6 8-6 10 0" fill="none" stroke="#000" stroke-width="3"/><path d="M20 29c2-6 8-6 10 0" fill="none" stroke="#fff" stroke-width="1.3"/>'),14,3);
  for(const k of ['rect','ellipse','poly','fsew','esew','trace','sew','msew','zip','dart','tuck','pleat','knife','scissors','iline','irect','iell','ipoly','notch','button','btnF','bhole','bholeF','stitch','print','rotate','reflect','scale','satool','measure','seg','lasso','pencil','smooth','peras','eraser','rrect','star','eyedrop','knifef'])if(ICON[k])put(T(k),tool(k),6,6);
  put(T('zoom'),`<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><circle cx="12" cy="12" r="8" fill="rgba(255,255,255,.15)" stroke="#000" stroke-width="4"/><circle cx="12" cy="12" r="8" fill="none" stroke="#fff" stroke-width="1.8"/><path d="M18 18l9 9" stroke="#000" stroke-width="5" stroke-linecap="round"/><path d="M18 18l9 9" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/><path d="M8 12h8M12 8v8" stroke="#fff" stroke-width="1.6"/></svg>`,12,12,'zoom-in');
  css.push('#svg[data-tool="hand"],#svg[data-tool$=" pan"]{cursor:grab}#svg[data-tool="hand"]:active,#svg[data-tool$=" pan"]:active{cursor:grabbing}');
  /* 3D のツール */
  for(const k of ['move3','arr','pin','sew','msew','dart','tuck','tack','iron','pen3','meas3'])if(ICON[k])put(`#gl[data-tool3="${k}"]`,tool(k),6,6,'crosshair');
  css.push('#gl[data-tool3="grab"][data-on="p"]{cursor:grab}#gl[data-tool3="grab"][data-on="p"]:active{cursor:grabbing}#gl[data-tool3="move3"][data-on="p"]{cursor:move}#gl[data-on="d"]{cursor:pointer}');
  put('#gl[data-tool3="grab"]',arrow(false,`<g transform="translate(16 16) scale(.6)"><circle cx="12" cy="12" r="7" fill="#fff" stroke="#000" stroke-width="2"/></g>`),4,2,'default');
  const st=document.createElement('style');st.id='tcur';st.textContent=css.join('\n');document.head.appendChild(st)})();

$('#sizeSel').onchange=e=>{const gr=app.st.grading;if(!gr)return;app.apply(()=>{gr.active=e.target.value;return true})};
const PK=['armAngle','elbow','armFwd','legSpread','abdL','abdR','swingL','swingR','elbowL','elbowR','elbowInL','elbowInR','legFwdL','legFwdR','kneeL','kneeR'];
const POSES={a:{name:'Aポーズ',armAngle:50,elbow:0,armFwd:0,legSpread:0},t:{name:'Tポーズ',armAngle:85,elbow:0,armFwd:0,legSpread:0},down:{name:'腕を下ろす',armAngle:20,elbow:0,armFwd:0,legSpread:0},relax:{name:'自然に立つ',armAngle:24,elbow:12,armFwd:8,legSpread:3},
  bend:{name:'肘を曲げる',armAngle:40,elbow:70,armFwd:0,legSpread:0},front:{name:'腕を前に',armAngle:30,elbow:15,armFwd:45,legSpread:0},wide:{name:'脚を開く',armAngle:50,elbow:0,armFwd:0,legSpread:12},
  walk:{name:'歩く',armAngle:16,elbow:14,swingL:-16,swingR:20,legFwdL:20,legFwdR:-12,kneeL:4,kneeR:16},
  contra:{name:'片足重心',armAngle:18,elbow:10,swingL:4,legSpread:3,kneeR:12,legFwdR:5},
  hips:{name:'腰に手',armAngle:40,elbowInL:100,elbowInR:100,swingL:-6,swingR:-6},
  onehip:{name:'片手を腰に',armAngle:20,abdL:20,elbowInL:100,elbow:8,swingL:-6,kneeR:8},
  wave:{name:'片手を上げる',armAngle:20,abdR:100,elbowR:25,elbow:8},
  back:{name:'腕を後ろへ',armAngle:16,armFwd:-18,elbow:6},
  step:{name:'一歩前へ',armAngle:20,elbow:8,legFwdL:12,kneeL:6,swingR:8},
  run:{name:'走る',armAngle:14,elbowL:85,elbowR:85,swingL:-35,swingR:40,legFwdL:38,legFwdR:-22,kneeL:30,kneeR:50},
  raise:{name:'両手を上げる',armAngle:20,abdL:105,abdR:105,elbow:10},
  cross:{name:'腕を前で組む',armAngle:12,swingL:35,swingR:35,elbowInL:115,elbowInR:115},
  sit:{name:'座る（いす）',armAngle:16,elbow:35,swingL:14,swingR:14,legFwdL:82,legFwdR:82,kneeL:88,kneeR:88,legSpread:2},
  pocket:{name:'ポケットに手',armAngle:14,elbowL:30,elbowR:30,swingL:-14,swingR:-14,abdL:6,abdR:6}};
const POSEX=[['abdL','左腕を開く（追加）',-40,110],['abdR','右腕を開く（追加）',-40,110],['swingL','左腕を前後に',-60,90],['swingR','右腕を前後に',-60,90],['elbowL','左ひじ（追加）',0,120],['elbowR','右ひじ（追加）',0,120],['elbowInL','左ひじを内へ',0,130],['elbowInR','右ひじを内へ',0,130],['legFwdL','左脚を前後に',-30,95],['legFwdR','右脚を前後に',-30,95],['kneeL','左ひざ',0,110],['kneeR','右ひざ',0,110]];
const BKIND={button:'ボタン（穴あき）',shank:'足つきボタン',hole:'ボタンホール',snap:'スナップ',hook:'カギホック',toggle:'トグル',rivet:'リベット・ドット'};
const BSHAPE={round:'丸',square:'四角',oval:'楕円',dome:'ドーム'};const BMAT={plastic:'プラスチック',wood:'木',metal:'金属',shell:'貝（シェル）',horn:'水牛（ホーン）',fabric:'くるみ（布）'};
const BLIB=[['シャツ（11.5mm・4つ穴）',{btnKind:'button',btnShape:'round',btnHoles:4,btnMat:'shell',btnD:1.15}],['ブラウス（10mm・貝）',{btnKind:'button',btnShape:'round',btnHoles:2,btnMat:'shell',btnD:1}],['ジャケット（20mm・水牛）',{btnKind:'button',btnShape:'round',btnHoles:4,btnMat:'horn',btnD:2}],['コート（25mm）',{btnKind:'button',btnShape:'round',btnHoles:4,btnMat:'horn',btnD:2.5}],['カーディガン（15mm）',{btnKind:'button',btnShape:'dome',btnHoles:2,btnMat:'plastic',btnD:1.5}],['くるみボタン（12mm）',{btnKind:'shank',btnShape:'dome',btnHoles:0,btnMat:'fabric',btnD:1.2}],['ジーンズ（17mm・金属）',{btnKind:'shank',btnShape:'round',btnHoles:0,btnMat:'metal',btnD:1.7}],['ポロシャツ（11mm）',{btnKind:'button',btnShape:'round',btnHoles:2,btnMat:'plastic',btnD:1.1}],['木のボタン（18mm）',{btnKind:'button',btnShape:'round',btnHoles:2,btnMat:'wood',btnD:1.8}],['四角ボタン（15mm）',{btnKind:'button',btnShape:'square',btnHoles:4,btnMat:'plastic',btnD:1.5}],['スナップ（13mm）',{btnKind:'snap',btnShape:'round',btnHoles:0,btnMat:'metal',btnD:1.3}],['トグル（ダッフル）',{btnKind:'toggle',btnShape:'oval',btnHoles:0,btnMat:'wood',btnD:4}],['ドットボタン（リベット）',{btnKind:'rivet',btnShape:'round',btnHoles:0,btnMat:'metal',btnD:1.3}],['カギホック',{btnKind:'hook',btnShape:'round',btnHoles:0,btnMat:'metal',btnD:1.2}]];
const ZLIB=[['パンツの前あき（金属 5号）',{zt:'metal',zs:5,ze:'closed',zp:'std',zc:'#3a3226'}],['ジーンズ（金属 5号・真鍮）',{zt:'metal',zs:5,ze:'closed',zp:'std',zc:'#b08a3c'}],['スカート・ワンピース（コンシール 3号）',{zt:'concealed',zs:3,ze:'closed',zp:'std',zc:'#2a2c30'}],['ブルゾン（ビスロン 5号・オープン）',{zt:'vislon',zs:5,ze:'open',zp:'tab',zc:'#1d1f22'}],['パーカー（コイル 5号・オープン）',{zt:'coil',zs:5,ze:'open',zp:'std',zc:'#2a2c30'}],['アウター（ビスロン 8号・ダブル）',{zt:'vislon',zs:8,ze:'two',zp:'ring',zc:'#1d1f22'}],['バッグ・ポケット（コイル 3号）',{zt:'coil',zs:3,ze:'closed',zp:'leather',zc:'#4a3a2a'}]];
const ZT={coil:'コイル',metal:'金属',vislon:'ビスロン（樹脂）',concealed:'コンシール（隠し）'},ZE={closed:'止め（片開き）',open:'オープン（分かれる）',two:'ダブル（両開き）'},ZP={std:'標準',ring:'リング',tab:'細長タブ',leather:'革タブ'};
const HAIRS={twoblock:'ツーブロック（横流し）',short:'ショート',buzz:'ベリーショート（坊主）',mash:'マッシュ',cpart:'センターパート',bob:'ボブ',perm:'パーマ',afro:'アフロ',long:'ロング',dread:'ドレッド',pony:'ポニーテール',bun:'おだんご',none:'なし'};
const HAIRC={'#1a1614':'黒','#2f2012':'こげ茶','#5a3a22':'茶','#8a6040':'明るい茶','#c9a66b':'金','#7a3020':'赤茶','#8a8580':'グレー','#d8d4cc':'白','#b8707e':'ピンク','#36456e':'青'};
const SHOES_L={'':'はだし',sneaker:'スニーカー（底 3cm）',loafer:'ローファー（2.5cm）',pumps:'パンプス（ヒール 5cm）',heel:'ハイヒール（9cm）',boots:'ショートブーツ（4cm）'},SHOES={sneaker:{h:.03,hb:.03,c:0xf2f2f2,sole:0xd8d8d8,top:.085},loafer:{h:.025,hb:.025,c:0x3b2a20,sole:0x1d1612,top:.06},pumps:{h:.012,hb:.05,c:0x161616,sole:0x111111,top:.045,heel:1},heel:{h:.015,hb:.09,c:0x7a1020,sole:0x111111,top:.04,heel:1},boots:{h:.04,hb:.04,c:0x4a3324,sole:0x1d1612,top:.17}};
const FACES={'':'標準','oval':'たまご形','round':'丸顔','square':'四角','triangular':'三角（あごが広い）','diamond':'ひし形','rectangular':'面長'};
app.setGender=g=>{if((app.body.form==='m'?'m':'f')===g&&app.body.height!==130)return;const keep={armAngle:app.body.armAngle,elbow:app.body.elbow,skin:app.body.skin};Object.assign(app.body,BODYP[g],keep);delete app.body.name;store.set('body',app.body);
  if(page==='avatar')app.avPanel();syncGender();scheduleBody();toast(g==='m'?'男性の体に切り替えました':'女性の体に切り替えました')};
function syncGender(){document.querySelectorAll('[data-gender]').forEach(b=>b.classList.toggle('on',(app.body.form==='m'?'m':'f')===b.dataset.gender))}
/* ---------- 設定ページ ---------- */
/* 表示色：2D に出る数字・線・アンカーの色。[opt の名前, 見出し, CSS 変数（null は editor2d が別に入れる）, はじめの色（L 明るいテーマ・W パーツが白）]。
   変えていない色は opt に入れず、テーマに合わせた元の色のまま。設定（store の opt）に入るので、次に開いた時も残る */
const COLS=[['寸法の数字',[
  ['cGlen','ガイドの長さ','--c-glen',()=>'#3fd0ff'],['cElen','パーツの辺の長さ','--c-elen',()=>'#3d7bd9'],
  ['cIlen','内部線の長さ（長さラベル）','--c-ilen',()=>'#9fe0ff'],['cLbl','パーツの辺の長さラベル','--c-lbl',()=>'#9fe0ff'],
  ['cDim','寸法線','--c-dim',()=>'#7fd1ff'],['cLen','選んだ辺・描いている線の長さ','--c-len',()=>E.selCol()],
  ['cSz','サイズ（幅×高さ）','--c-sz',(L,W)=>L||W?'#555555':'#a6a6a6']]],
 ['線・文字',[
  ['cPc','パーツの輪郭線','--c-pc',(L,W)=>W?'#1c1c1c':L?'#2a2a2a':'#d9dde5'],['sac','縫い代の線',null,(L,W)=>L||W?'#6a6a6a':'#8a8f99'],
  ['ilc','内部線・内部図形',null,L=>L?'#0a58c2':'#35c8f0'],['cGl','地の目','--c-gl',(L,W)=>L||W?'#1c1c1c':'#e6e6e6'],
  ['cNt','合印','--c-nt',L=>L?'#222222':'#ffffff'],['cNm','パーツの名前','--c-nm',(L,W)=>L||W?'#1f1f1f':'#ffffff'],
  ['guideColor','ガイド',null,()=>'#3fd0ff'],['gridColor','グリッド',null,L=>L?'#c4c4c4':'#383838'],['sgColor','スマートガイド',null,()=>'#ff4fd8']]],
 ['アンカー',[['cAnc','アンカー','--c-anc',()=>E.selCol()],['cHd','ハンドル','--c-hd',()=>'#6a8cff']]]];
const colAll=COLS.flatMap(g=>g[1]),colDef=c=>{const v=c[3](document.documentElement.classList.contains('light'),(app.opt.pcFill||(app.opt.pcWhite===false?'trans':'white'))==='white');return/^#[0-9a-f]{6}$/i.test(v)?v:'#4f8bff'};
app.colVars=svg=>{const put=(n,v)=>v?svg.style.setProperty(n,v):svg.style.removeProperty(n);for(const c of colAll)if(c[2])put(c[2],app.opt[c[0]]);/* 黒いふちの付いた数字は、濃い色を選んだら白いふちにして読めるように */for(const [k,n] of [['cIlen','--c-ilen-o'],['cLbl','--c-lbl-o'],['cDim','--c-dim-o']]){const h=/^#([0-9a-f]{6})$/i.exec(app.opt[k]||''),v=h?parseInt(h[1],16):0;put(n,h&&(v>>16)*.299+(v>>8&255)*.587+(v&255)*.114<120?'#ffffff':null)}/* ガイドのアンカーはガイドと同じ色 */put('--gdc',app.opt.guideColor)};
app.colPanel=()=>'<h3>表示色</h3><p class="note">色の四角を押すと、カラーピッカーと色の見本から選べます。すぐ反映され、次に開いた時も残ります。</p>'+COLS.map(([t,L])=>`<h4 class="colh">${t}</h4>`+L.map(c=>{const v=app.opt[c[0]];return`<div class="row colr"><label for="f-o.${c[0]}">${c[1]}</label><button type="button" class="colx" data-colr="${c[0]}" title="元の色に戻す" aria-label="${c[1]}を元の色に戻す"${v?'':' hidden'}>↺</button><input type="color" id="f-o.${c[0]}" data-k="o.${c[0]}" value="${v||colDef(c)}"></div>`}).join('')).join('')+'<p class="note">1本ずつ色を変えたパーツ・内部線・ガイドは、その色が優先です。</p><div class="btns"><button class="btn" data-colreset="1">表示色を全部元に戻す</button></div>';
const colDraw=()=>{const s=$('#setcol');if(s)s.innerHTML=app.colPanel()};
app.openColors=()=>{location.hash='#settings';setTimeout(()=>{const s=$('#setcol');if(s)s.scrollIntoView({block:'start'})},80)};
app.setPanel=()=>{const o=app.opt,ck=(k,l,on,note)=>`<div class="row"><label for="f-${k}">${l}</label><input type="checkbox" id="f-${k}" data-k="${k}"${on?' checked':''}></div>${note?`<p class="note">${note}</p>`:''}`;
  let h=`<h2>設定</h2><div class="setcols"><section><h3>画面の色</h3>`+sel('o.theme','テーマ',{light:'ライト（明るいグレー）',dark:'ダーク'},document.documentElement.classList.contains('light')?'light':'dark')+sel('o.tone','明るいテーマの色',{gray:'ライトグレー',warm:'ウォームグレー',ivory:'オフホワイト',blue:'ブルーグレー',sage:'セージ',mid:'ミディアムグレー'},document.documentElement.dataset.tone||'mid')+sel('o.accent','強調の色',{pink:'ピンク（標準）',blue:'青（イラレと同じ）',orange:'オレンジ',gray:'グレー',custom:'好きな色…'},document.documentElement.dataset.accent||'pink')+`<div class="row"><label for="f-o.accentC">好きな色</label><input type="color" id="f-o.accentC" data-k="o.accentC" value="${(()=>{try{return localStorage.getItem('ps_accentC')||'#1473e6'}catch(e){return'#1473e6'}})()}"></div>`+`<h3>2D 型紙の表示</h3>`+sel('o.unit','長さの単位',{cm:'cm（センチ）',mm:'mm（ミリ）',in:'inch（インチ）',px:'px（ピクセル・96dpi）',pt:'pt（ポイント）'},app.unit())+`<p class="note">すべての寸法がこの単位になります。入力は「5mm」「1in」も使えます。</p>`
    +``+ck('o.pcWhite','2Dのパーツを白で表示（オフで生地の色）',(o.pcFill||(o.pcWhite===false?'trans':'white'))==='white')+`<div class="row"><label for="f-o.lineWv">型紙の線の太さ</label><div class="nu"><input type="number" id="f-o.lineWv" data-k="o.lineWv" min="0.05" max="20" step="0.05" value="${E.lineWv()}"><select data-k="o.lineWu" aria-label="線の太さの単位">${['px','pt','mm'].map(x=>`<option${x===(o.lineWu||'px')?' selected':''}>${x}</option>`).join('')}</select></div></div><p class="note">拡大縮小しても同じ太さです。</p>`+[['wIl','内部線・内部図形の太さ'],['wSm','縫い線の太さ'],['wSa','縫い代の線の太さ'],['wGd','ガイドの太さ'],['wGr','グリッドの太さ']].map(([k,l])=>`<div class="row"><label for="f-o.${k}">${l}</label><div class="nu"><input type="number" id="f-o.${k}" data-k="o.${k}" min="0.05" max="20" step="0.05" value="${+(E.wpx(k,E.wDef[k]())/E.wUF()).toFixed(4)}"><span class="u">${o.lineWu||'px'}</span></div></div>`).join('')+`<p class="note">1本ずつ変えるときは、線を選んでプロパティの「線の太さ」で。</p>`
    +ck('o.grid','方眼を表示',o.grid!==false)+ck('o.snap','方眼にスナップ（0.5cm）',!!o.snap)+ck('o.saShow','縫い代の線を表示',o.saShow!==false)+ck('o.rulers','定規を表示（Ctrl/⌘+R）',!!o.rulers)+ck('o.guides','ガイドを表示（Ctrl/⌘+;）',o.guides!==false)+ck('o.glock','ガイドをロック（Ctrl/⌘+Alt+;）',!!o.glock)
    +`<h3>選択の色</h3>`+sel('o.selMode','アンカー・選択線の色',{layer:'レイヤーの色（イラレと同じ）',custom:'自分で決めた色'},o.selMode||'layer')+`<div class="row"><label for="f-o.selColor">自分で決めた色</label><input type="color" id="f-o.selColor" data-k="o.selColor" value="${o.selColor||'#ffb84d'}"></div>`+rng('o.ancSize','アンカーの大きさ',3,10,.5,+o.ancSize||4,' px')+`<p class="note">レイヤーの色は、レイヤーの行をダブルクリックで変更（30色＋好きな色）。</p>`
    +`<h3>文字</h3><div class="row"><label for="f-o.memoC">新しい文字の色</label><input type="color" id="f-o.memoC" data-k="o.memoC" value="${/^#[0-9a-f]{6}$/i.test(o.memoC||'')?o.memoC:'#000000'}"></div>`+num('o.memoPt','新しい文字のサイズ (pt)',o.memoPt||12,1)+ck('o.txKeep','最後に使った文字の設定を次も使う',o.txKeep!==false)+`<h3>環境設定：ファイルの処理</h3>`+sel('o.bkMin','自動保存（バックアップ）の間隔',{0:'しない',1:'1 分ごと',3:'3 分ごと',5:'5 分ごと',10:'10 分ごと',15:'15 分ごと',30:'30 分ごと',60:'60 分ごと'},String(o.bkMin??5))+sel('o.bkMax','アプリ内に残すバックアップの数',{3:'3 個',6:'6 個',12:'12 個',20:'20 個',30:'30 個'},String(o.bkMax||12))+sel('o.recentN','メニューに出す最近のファイルの数',{5:'5',10:'10',12:'12',20:'20',30:'30'},String(o.recentN||12))+`<div class="row"><label>バックアップの保存場所</label><span class="note" style="flex:1">${esc(PS.fcollab&&PS.fcollab._bk&&PS.fcollab._bk.dir?'アプリ内 ＋ フォルダ「'+PS.fcollab._bk.dir.name+'」':'アプリ内（ファイル →「バックアップから復元…」）')}</span></div><div class="btns"><button class="btn" data-bkf="1">フォルダにも保存…</button><button class="btn" data-bko="1">バックアップから復元…</button><button class="btn" data-gd="1">Google ドライブ連携…</button></div>`+`<h3>環境設定：一般</h3>`+num('o.keyIncMm','キー入力（矢印キーで動く量 mm）',app.keyStep()*10)+num('o.cAng','角度の制限（°・Shift の向きの基準）',+o.cAng||0)+num('o.dragTh','ドラッグを始める距離（px・イラレは 3）',+o.dragTh||3,1)+ck('o.smartEq','スマートガイドで等間隔に吸い付く',o.smartEq!==false)+ck('o.wheelPan','ホイールで画面を上下に動かす（オフ＝拡大・縮小）',!!o.wheelPan)+num('o.z3spd','3D のズームの速さ（1＝標準）',+app.opt.z3spd||1,.1)+num('o.p3spd','3D の移動（パン）の速さ（1＝標準）',+app.opt.p3spd||1,.1)+ck('o.sysColor','Mac 標準の色選びを使う（オフ＝カラーピッカー）',!!o.sysColor)+ck('o.dblAnchor','パーツのダブルクリックで A に切り替える',o.dblAnchor===true)+ck('o.scaleCorners','角を拡大・縮小',!!o.scaleCorners)+ck('o.scaleStrokes','線幅も拡大・縮小',!!o.scaleStrokes)+num('o.undoMax','取り消しの回数',o.undoMax||80,1)
    +`<h3>環境設定：選択範囲・アンカー表示</h3>`+ck('o.selPathOnly','塗りをクリックしても選ばない',!!o.selPathOnly)+sel('o.hdShape','ハンドルの形',{circle:'丸',square:'四角'},o.hdShape||'circle')
    +`<h3>環境設定：ガイド・グリッド</h3>`+sel('o.guideStyle','ガイドのスタイル',{line:'ライン',dot:'点線'},o.guideStyle||'line')+rng('o.guideOp','ガイドの濃さ',5,100,5,o.guideOp??85,' %')+sel('o.gridStyle','グリッドのスタイル',{line:'ライン（線）',dot:'ドット（点）'},o.gridStyle||'line')+num('o.gridStep','グリッド（cm、0で自動）',o.gridStep||0)+num('o.gridDiv','分割数',o.gridDiv||10,1)+ck('o.showHint','2D の下に操作の説明を出す',!!o.showHint)+ck('o.grid','グリッドを表示（オン／オフ）',o.grid!==false)+ck('o.gridBack','グリッドをパーツの後ろに表示（オフで手前）',o.gridBack!==false)+'<p class="note">どれが何に効くか：<br>・ガイドのスタイル → 全部のガイド<br>・グリッドのスタイル → 方眼の線<br>・グリッドの間隔 → 太い線の間隔（0で自動）<br>・分割数 → 太い線の間を何等分するか<br>変えるとすぐ反映されます。色は「表示色」で変えられます。</p>'
    +`<h3>環境設定：スマートガイド</h3>`+ck('o.smart','位置揃えガイド',o.smart!==false)+ck('o.sgLabel','アンカー・パスのラベル',o.sgLabel!==false)+ck('o.sgMeasure','計測ラベル（移動量・角度）',o.sgMeasure!==false)+sel('o.snapAng','構築ガイドの角度',{45:'90°と45°',30:'90°と30°・60°',15:'15°きざみ'},String(o.snapAng||45))+ck('o.snap_join','パーツ・内部線・ガイドが重なったら止まる（辺・アンカー）',o.snap_join!==false)+num('o.holdPx','重なった時に止まる強さ (px)',PS.join.hold(o),1)
    +`<h3>操作</h3>`+ck('o.tips','ツールにマウスを乗せたとき説明を出す',o.tips!==false)+ck('o.homeStart','起動したときホームを表示',o.homeStart!==false)
    +`<h3>ショートカット（おもなもの）</h3><p class="note">【2D】V 選択・A ダイレクト選択・P ペン・X アンカー追加・⇧C アンカー切り替え・C はさみ・T 文字・⇧T タック・⇧P プリーツ・M 長方形・L 楕円・R 回転・O リフレクト・S 拡大縮小・E 縫い代・G 内部線・N 縫製・⇧N 複数縫製・Y プリント【3D】Q 選択・W ピン・F フォーカス・⇧A アバター・⇧W 服・⇧S 縫い目線・⌥1〜5 表示・⌘K フリーズ・Space シミュレーション／Alt+ドラッグで複製／Ctrl+5 ガイドにする・Ctrl+Alt+5 戻す／⌃⌘1 3Dだけ・⌃⌘2 2Dだけ・⌃⌘3 元に戻す・⌘1 100%表示・⌥⌘0 全体／数字キー 3Dの視点（2 正面・8 背面・4 右・6 左・5 上・0 下・1 右ななめ前・3 左ななめ前・7／9 ななめ後ろ）／右クリックでメニュー</p></section>`
    +`<section id="setcol">${app.colPanel()}</section>`
    +`<section><h3>アバターの寸法</h3><div class="seg gsw"><button class="btn${app.body.form!=='m'?' on':''}" data-gender="f">女性</button><button class="btn${app.body.form==='m'?' on':''}" data-gender="m">男性</button></div>`
    +MEAS.map(([k,l,mn,mx])=>`<div class="row"><label for="s-b${k}">${l}</label><div class="nu"><input type="number" id="s-b${k}" data-k="b.${k}" min="${mn}" max="${mx}" step="0.5" value="${app.body[k]}"><span>${['armAngle','elbow','armFwd','legSpread'].includes(k)?'°':'cm'}</span></div></div>`).join('')
    +`<div class="btns"><a class="btn" href="#avatar">アバター編集を開く</a></div></section></div>`;
  h+=`<h3>見やすさ・操作</h3>`+sel('o.lang','表示の言語',{ja:'日本語',en:'English（メニュー・ツール）'},o.lang||'ja')+sel('o.uiScale','文字・ボタンの大きさ',{'0.9':'小さめ（90%）','1':'標準（100%）','1.15':'大きめ（115%）','1.3':'とても大きい（130%）'},String(o.uiScale||1))+`<div class="row"><label for="f-o.hc">ハイコントラスト</label><input type="checkbox" id="f-o.hc" data-k="o.hc"${o.hc?' checked':''}></div><div class="row"><label for="f-o.bigUI">タッチ用の大きいボタン</label><input type="checkbox" id="f-o.bigUI" data-k="o.bigUI"${o.bigUI?' checked':''}></div><p class="note">ハイコントラスト＝文字と線をくっきり。大きいボタン＝iPad 向け。単位は型紙ごとに覚えます。</p>`;
  h+=PS.keys?PS.keys.html():'';
  $('#setpanel').innerHTML=h;PS.keys&&PS.keys.mount($('#setpanel .kset'))};
$('#setpanel').addEventListener('click',e=>{const r1=e.target.closest('[data-colr]');if(r1){delete app.opt[r1.dataset.colr];store.set('opt',app.opt);E.render();colDraw();return}if(e.target.closest('[data-colreset]')){for(const c of colAll)delete app.opt[c[0]];store.set('opt',app.opt);E.render();colDraw();toast('表示色を全部元に戻しました')}});
/* 色を変えたら「元に戻す」を出す。テーマ・パーツの塗り・選択の色を変えたら、変えていない色の見本も合わせる */
$('#setpanel').addEventListener('change',e=>{const k=e.target.dataset.k||'';if(e.target.closest('.colr')){const b=e.target.closest('.colr').querySelector('.colx');if(b)b.hidden=false}else if(['o.theme','o.pcWhite','o.selMode','o.selColor'].includes(k))setTimeout(colDraw,0)});
$('#setpanel').addEventListener('change',e=>{if(e.target.dataset.k==='o.theme')app.setTheme(e.target.value);if(e.target.dataset.k==='o.tone')app.setTone(e.target.value);if(e.target.dataset.k==='o.accentC'){try{localStorage.setItem('ps_accentC',e.target.value);localStorage.setItem('ps_accent','custom')}catch(_){}document.documentElement.dataset.accent='custom';document.documentElement.style.setProperty('--pro',e.target.value);const se=document.getElementById('f-o.accent');if(se)se.value='custom';E.render&&E.render()}if(e.target.dataset.k==='o.accent'){try{localStorage.setItem('ps_accent',e.target.value)}catch(_){}document.documentElement.dataset.accent=e.target.value;if(e.target.value==='custom'){let c='#1473e6';try{c=localStorage.getItem('ps_accentC')||c}catch(_){}document.documentElement.style.setProperty('--pro',c)}else document.documentElement.style.removeProperty('--pro');E.render&&E.render()}});
app.setTone=t=>{try{localStorage.setItem('ps_tone',t)}catch(e){}document.documentElement.dataset.tone=t;E.render&&E.render();app.floorTheme&&app.floorTheme()};
app.setTheme=t=>{try{localStorage.setItem('ps_theme',t)}catch(e){}document.documentElement.classList.toggle('light',t!=='dark');E.render&&E.render();app.floorTheme&&app.floorTheme()};
$('#setpanel').addEventListener('click',e=>{if(e.target.closest('[data-bkf]')){PS.fcollab&&PS.fcollab.bkDlg();return}if(e.target.closest('[data-bko]')){app.bkDlg();return}});
$('#setpanel').addEventListener('click',e=>{const gb=e.target.closest('[data-gender]');if(gb){app.setGender(gb.dataset.gender);app.setPanel()}});
app.avPanel=()=>{let h=`<h2>アバター編集</h2><p class="note">寸法を変えると体がすぐ変わり、服も着せ直します。</p><h3>性別</h3><div class="seg gsw"><button class="btn${app.body.form!=='m'?' on':''}" data-gender="f">女性</button><button class="btn${app.body.form==='m'?' on':''}" data-gender="m">男性</button></div><p class="note">標準の寸法に切り替わります（あとから変更可）。</p><h3>体型プリセット</h3><div class="btns">${Object.entries(BODYP).map(([k,v])=>`<button class="btn" data-bp="${k}">${v.name}</button>`).join('')}</div><h3>マイサイズ（保存した寸法）</h3>${(()=>{const L=store.get('mySizes',[]);return L.length?`<div class="msl">${L.map(m=>`<span class="ms"><button class="btn" data-ms="${m.id}" title="このサイズで開く">${esc(m.name)}<small>${m.body.height||''}・B${m.body.B||''} W${m.body.W||''} H${m.body.H||''}</small></button><button class="btn msx" data-msx="${m.id}" title="削除">×</button></span>`).join('')}</div>`:'<p class="note">名前を付けて保存すると、いつでも戻せます。</p>'})()}<div class="btns"><button class="btn primary" data-mssave>＋ 今のサイズを保存</button><button class="btn" data-a2="avexp" title="ほかの人に渡せるファイル（.psavatar）">ファイルに保存</button><button class="btn" data-a2="avimp">ファイルから読み込む</button></div><h3>ポーズ</h3><div class="btns">${Object.entries(POSES).map(([k,v])=>`<button class="btn" data-pose="${k}">${v.name}</button>`).join('')}</div>${(()=>{const L=app.opt.myPoses||[];return L.length?`<div class="btns mypose">${L.map((m,i)=>`<span class="msi"><button class="btn" data-mypose="${i}" title="このポーズにする">${esc(m.name)}</button><button class="btn msx" data-myposex="${i}" title="削除">×</button></span>`).join('')}</div>`:''})()}<div class="btns"><button class="btn" data-posesave title="今のポーズを保存">＋ 今のポーズを保存</button><button class="btn" data-posemir title="左右の腕・脚の角度を入れ替える">左右反転</button><button class="btn" data-a2="pose3" title="3Dで関節の丸をドラッグしてポーズを変える">関節をドラッグして動かす</button></div><div class="row"><label for="f-posekeep">服を着たまま動かす</label><input type="checkbox" id="f-posekeep" data-k="o.poseKeep"${app.opt.poseKeep?' checked':''}></div><p class="note">オンで、服を着せたままポーズを変えます。</p>
    <details class="pdet"><summary>細かいポーズ（左右べつべつ）</summary>${POSEX.map(([k,l,mn,mx])=>`<div class="row"><label for="f-b${k}">${l}</label><div class="nu"><input type="number" id="f-b${k}" data-k="b.${k}" min="${mn}" max="${mx}" step="1" value="${+(app.body[k]||0).toFixed(4)}"><span>°</span></div></div>`).join('')}<div class="btns"><button class="btn" data-pose="a">Aポーズに戻す</button></div></details><div class="btns"><button class="btn" data-a2="motion">モーションを読み込む（BVH）…</button><button class="btn" data-a2="obj" title="自作アバターや小物を OBJ で置く">3Dモデル（OBJ）…</button></div><p class="note">Mixamo などの BVH の動きで服を確認できます（「歩く」で停止）。</p>
    <h3>顔と髪</h3><p class="note">本物の人をスキャンした顔です（髪型つき）。</p><div class="btns sfc">${Object.entries(PS.rbheads||{}).filter(([k,h])=>h.sex===(app.body.form==='m'?'m':'f')).map(([k,h])=>`<button class="btn${scanFace()===h?' on':''}" data-sface="${k}">${h.label}</button>`).join('')}</div>
    <h3>靴</h3>${sel('b.shoes','靴',SHOES_L,app.body.shoes||'')}<p class="note">靴の高さの分だけ床が下がり、履いた状態の裾を確認できます。</p>
    <h3>寸法（cm）</h3>`;
  h+=MEAS.map(([k,l,mn,mx])=>`<div class="row"><label for="f-b${k}">${l}</label><div class="nu"><input type="number" id="f-b${k}" data-k="b.${k}" min="${mn}" max="${mx}" step="0.5" value="${app.body[k]}"><span>${['armAngle','elbow','armFwd','legSpread'].includes(k)?'°':'cm'}</span></div></div>`).join('');
  h+=`<h3>体つき</h3><div class="seg">${[['slim','細め',-55,0],['std','標準',0,40],['full','ふくよか',60,0]].map(([k,l,fl,mu])=>`<button class="btn${(app.body.flesh??0)===fl&&(app.body.muscle??40)===mu?' on':''}" data-btype="${fl},${mu}">${l}</button>`).join('')}</div>`+rng('b.age','年齢感（20〜80歳）',20,80,1,app.body.age??28,' 歳')+rng('b.muscle','筋肉（−100 やわらか〜＋100 筋肉質）',-100,100,5,app.body.muscle??40,'%')+rng('b.flesh','肉付き（−100 細身〜＋100 ふくよか）',-100,100,5,app.body.flesh??0,'%')+`<p class="note">寸法はそのままで、体の起伏だけ変わります。</p>`;
  h+=sel('b.model','体のモデル',{real:'リアルな人体',simple:'シンプル（軽い・旧モデル）'},app.body.model||'real')+sel('b.skin','肌の色・見た目',{light:'明るい肌',skin:'標準の肌',tan:'小麦色',deep:'濃い肌',mannequin:'マネキン（髪なし）',dark:'ダークマネキン（髪なし）'},app.body.skin);
  h+=`<h3>下着・インナー</h3>`+sel('b.inner','着せるもの',INNER,app.body.inner||'')+`<div class="hcol">${Object.entries(INNERC).map(([c,n])=>`<button class="sw${(app.body.innerColor||'#f2efe9')===c?' on':''}" data-inc="${c}" style="background:${c}" title="${n}" aria-label="インナーの色：${n}"></button>`).join('')}</div><p class="note">体に直接着せます。透ける生地や襟ぐりの確認に。</p>`;
  h+=`<div class="btns" style="margin-top:16px"><a class="btn primary" href="#work" style="display:inline-flex;align-items:center;text-decoration:none">服の編集に戻る</a></div>`;
  h+=`<h3>周囲を測る（メジャー）</h3><p class="note">床からの高さを決めると、体の一周を測ります（脚は片脚）。</p><div class="row"><label for="f-girth">高さ</label><input type="range" id="f-girth" min="10" max="${Math.round(app.body.height||165)-5}" step="0.5" value="${app.opt.girthH||Math.round((app.body.height||165)*.72)}"><output id="o-girth">${app.opt.girthH||Math.round((app.body.height||165)*.72)} cm</output></div><div class="kv"><span>周囲</span><b id="girthV">—</b></div><div class="btns"><button class="btn" id="girthB">測る</button><button class="btn" id="girthX">メジャーを消す</button></div>`;
  $('#avpanel').innerHTML=h};
/* スライダーと数字の欄を連動（スライダーは動かしている間は数字だけ、離したら反映） */const nrFill=r=>{const a=+r.min||0,b=+r.max;r.style.setProperty('--p',b>a?Math.max(0,Math.min(1,(r.value-a)/(b-a))):0)};
document.addEventListener('input',e=>{const t=e.target;if(!t.classList)return;if(t.classList.contains('nr')){const n=t.closest('.nur')?.querySelector('input:not(.nr)');if(n)n.dataset.u?app.setCm(n,+t.value):n.value=t.value}else if(t.dataset.num&&t.closest('.nur')){const r=t.closest('.nur').querySelector('.nr');if(r&&t.value!==''&&!isNaN(+t.value))r.value=t.value}const nr=t.closest('.nur')?.querySelector('.nr');if(nr)nrFill(nr)},true);
function onPanel(e,final){
  const t=e.target,k=t.dataset.k;if(!k||!final)return;const isN=t.type==='number'||(t.dataset.num&&!t.dataset.u);if(isN&&(t.value.trim()===''||isNaN(+t.value))){if(t.dataset.prev!=null&&!isNaN(+t.dataset.prev))t.value=t.dataset.prev;return}if(t.dataset.u&&app.parseL(t.value)==null){toast('数字（と単位）を入れてください：例 5mm');return}const v=t.dataset.u?+app.parseL(t.value).toFixed(4):t.type==='checkbox'?t.checked:t.type==='range'||isN?+t.value:t.value;
  if(t.type==='range'){const o=t.parentNode.querySelector('output');if(o)o.textContent=(+v).toFixed(+t.step<1?(+t.step<.1?2:1):0)+o.textContent.replace(/^[-\d.]+/,'')}
  if(k==='doc.style'){app.apply(()=>{app.st.doc=app.st.doc||{};app.st.doc.style=String(v).trim();if(!app.st.doc.style)delete app.st.doc.style;return true});return}
  if(k.startsWith('tf.')){const P=piece(app.sel.p);if(!P||P.locked)return;const kk=k.slice(3),b=G.bbox(G.flat(P.pts)),val=['x','y','w','h'].includes(kk)?(+v)/UF[app.unit()]:+v;
    const rp=+app.opt.refPt||0,rx=(rp%3)/2,ry=Math.floor(rp/3)/2,ref={x:b.x0+b.w*rx,y:b.y0+b.h*ry};
    app.apply(()=>{const OG=app.org();if(kk==='x')P.ox+=val+OG.x-(ref.x+P.ox);if(kk==='y')P.oy+=val+OG.y-(ref.y+P.oy);
      if(kk==='w'||kk==='h'){if(val<=0)return false;let sx=kk==='w'?val/(b.w||1):1,sy=kk==='h'?val/(b.h||1):1;if(app.opt.tfk){sx=sy=kk==='w'?sx:sy}E.scalePiece(P,JSON.parse(JSON.stringify(P)),ref,sx,sy)}
      if(kk==='a'){if(!val)return false;E.rotPiece(P,JSON.parse(JSON.stringify(P)),{x:ref.x+P.ox,y:ref.y+P.oy},-val)}
      if(kk==='sh'){if(!val||Math.abs(val)>=89)return false;const t=Math.tan(val*Math.PI/180);for(const p of P.pts){p.x=+(p.x-t*(p.y-ref.y)).toFixed(3);for(const hk of ['hi','ho'])if(p[hk])p[hk].x=+(p[hk].x-t*p[hk].y).toFixed(3)}for(const l of P.lines||[])for(const e of ['a','b'])l[e].x-=t*(l[e].y-ref.y)}return true});return}
  if(k.startsWith('t3.')){const P=piece(app.sel.p);if(!P)return;const kk=k.slice(3),T=Object.assign({x:0,y:0,z:0,rx:0,ry:0,rz:0},P.t3||{}),dv=+v-(T[kk]||0);if(!dv)return;
    const snap=JSON.stringify(app.st);T[kk]=+(+v).toFixed(4);P.t3=T;if(kk.length===1)move3(P,{[kk]:dv/100});else rot3(P,'xyz'.indexOf(kk[1]),dv*Math.PI/180);app.commit(snap,false);return}
  if(k==='o.wrinkle'){app.opt.wrinkle=v;store.set('opt',app.opt);scheduleRebuild(false);toast({big:'深い・大きいしわだけにします',norm:'しわ：ふつう',fine:'細かいしわも出します'}[v]+'（着せ直しています）');return}
  if(k==='o.bkMin'||k==='o.bkMax'||k==='o.recentN'){app.opt[k.slice(2)]=+v;store.set('opt',app.opt);if(k==='o.bkMin')app.bkStart();return}
  if(k==='o.p3spd'&&typeof controls!=='undefined')controls.panSpeed=+v||1;
  if((k==='o.memoC'||k==='o.memoPt')&&app.opt.txLast){delete app.opt.txLast[k==='o.memoC'?'c':'s']}
  if(k==='o.showHint')document.documentElement.classList.toggle('showHint',!!v);if(['o.lang','o.uiScale','o.hc','o.bigUI'].includes(k)){app.opt[k.slice(2)]=v;store.set('opt',app.opt);app.a11y();return}if(k==='o.unit'&&app.st){app.st.doc=app.st.doc||{};app.st.doc.unit=v;store.set('st',app.st)}if(k==='o.pcWhite')app.opt.pcFill=v?'white':'trans';if(k.startsWith('o.')){/* ステッチを選んだままツール設定（本数・幅・針目・色）を変えたら、選んでいるステッチにもすぐ反映 */{const M={'o.stRows':'rows','o.stOff':'off','o.stLen':'len','o.stColor':'color'};if(M[k]&&app.sel.type==='stitch'){const P2=piece(app.sel.p),T=P2&&(P2.stitches||[]).find(t=>t.id===app.sel.t);if(T)app.apply(()=>{T[M[k]]=k==='o.stColor'?v:k==='o.stRows'?Math.max(1,Math.round(+v)):+v;return true})}}if(k==='o.lineWu'){const cur=E.lineWpx(),F0=E.wUF(),F1={px:1,pt:96/72,mm:96/25.4}[v]||1;for(const w of ['wIl','wSm','wSa','wGd','wGr'])if(+app.opt[w]>0)app.opt[w]=+(app.opt[w]*F0/F1).toFixed(2);app.opt.lineWu=v;app.opt.lineWv=+(cur/{px:1,pt:96/72,mm:96/25.4}[v]).toFixed(2)}else app.opt[k.slice(2)]=v;store.set('opt',app.opt);E.render();if(k==='o.unit'||k==='o.lineWu'){app.setPanel();app.panel();const h=$('#u2d');if(h)h.textContent=app.uLabel()}if(k==='o.tips'&&!v)$('#tip').classList.remove('on');return}
  if(k.startsWith('b.')){const kk=k.slice(2);app.body[kk]=['skin','form','model','faceShape','faceEth','faceLook','hair','hairColor','shoes','inner','innerColor'].includes(kk)?v:Math.max(+t.min||0,Math.min(+t.max||999,+v));store.set('body',app.body);
    t.value=app.body[kk];app.mszDraw();
    if(kk==='skin'){skinMat();scheduleBody()}else if(kk==='hairColor'){hairColorSet()}else if(PK.includes(kk)&&!app.opt.poseKeep&&previewBody()){scheduleBody()}else scheduleBody();return}
  if(k.startsWith('m.')){if(!final)return;app.sim[k.slice(2)]=v;store.set('sim',app.sim);scheduleRebuild(false);return}
  if(t.type==='range'&&!final){const P=piece(app.sel.p);if(P&&k==='sa'){P[k]=v;E.render()}return}
  const s=app.sel,P=piece(s.p);
  if(k.startsWith('gl.')){if(P&&isFinite(+v))app.apply(()=>{if(!G.grainMove(P,{[k.slice(3)]:+v})){toast(PS.marks.GOUT);return false}return true});app.panel();return}
  if(k.startsWith('gr.')){app.apply(()=>{const gr=app.st.grading,kk=k.slice(3);if(kk==='sizes'){const z=String(v).split(/[\s,、]+/).filter(Boolean);if(!z.length)return false;gr.sizes=[...new Set(z)];if(!gr.sizes.includes(gr.base))gr.base=gr.sizes[0];if(!gr.sizes.includes(gr.active))gr.active=gr.base}else gr[kk]=v;return true});return}
  if(k.startsWith('g.')){const [,z,ax]=k.split('.'),P2=piece(s.p),p=P2&&P2.pts[s.i];if(p)app.apply(()=>{p.g=p.g||{};p.g[z]=p.g[z]||{x:0,y:0};p.g[z][ax]=v;return true});return}
  if(k==='edge.elOn'||k==='line.elOn'){const P2=piece(s.p);if(!P2)return;const id=k==='line.elOn'?s.l:P2.pts[s.i].id;app.apply(()=>{P2.elastic=P2.elastic||{};if(v)P2.elastic[id]=P2.elastic[id]??80;else delete P2.elastic[id];return true});app.panel();return}if(k==='edge.sa'||k==='edge.el'||k==='line.el'){const P2=piece(s.p);if(!P2)return;const id=k==='line.el'?s.l:P2.pts[s.i].id;app.apply(()=>{if(k==='edge.sa'){P2.saE=P2.saE||{};if(v===(P2.sa??1))delete P2.saE[id];else P2.saE[id]=Math.max(0,v)}else{P2.elastic=P2.elastic||{};if(v>=100)delete P2.elastic[id];else P2.elastic[id]=Math.max(30,v)}return true});return}
  if(k==='pc.fill'){app.fsSet('fill',v);return}if(k==='pc.lc'){app.fsSet('stroke',v);return}if(k==='pc.lcA'){if(v)app.fsSet('stroke',null);else app.fsSet('stroke','#000000');app.panel();return}
  if(k==='top2d'||k==='tblend'){const ids=selIds();app.apply(()=>{for(const id of ids){const P2=piece(id);if(!P2)continue;if(k==='top2d'){const o=Math.max(0,Math.min(100,+v));if(o>=100)delete P2.op2d;else P2.op2d=o}else{if(v==='normal')delete P2.blend;else P2.blend=v}}return true});return}
  if(k.startsWith('tx.')){const T=(app.st.texts||[]).find(t=>t.id===s.t);if(!T)return;const X=PS.text,PT=X.PT,kk=k.slice(3);
    const rs=app.txSel&&app.txSel.t===T.id&&app.txSel.b>app.txSel.a&&app.txSel.v===T.t?app.txSel:null;const CH={ff:1,fst:1,b:1,i:1,pt:1,c:1,cn:1,sc:1,scn:1,sw:1,ul:1,st:1,bs:1};
    app.apply(()=>{const put=(key,val)=>{if(rs&&CH[kk]){X.setRange(T,rs.a,rs.b,key,val);return}if(val==null||val===''||val===false)delete T[key];else T[key]=val};
      if(kk==='pt')put('s',Math.max(.02,+v*PT));else if(kk==='c')put('c',v);else if(kk==='cn')put('c',v?'none':'#000000');else if(kk==='sc')put('sc',v);else if(kk==='scn')put('sc',v?'':'#000000');else if(kk==='sw')put('sw',Math.max(0,+v));
      else if(kk==='ff'){const f=String(v).trim();put('ff',f);const L=(X.fonts()||{})[f];put('fst',L&&L.length?(L.find(x=>/^(regular|roman|book|w3|medium)$/i.test(x))||L[0]):'')}else if(kk==='fst')put('fst',v);else if(kk==='b')put('b',v==='400'?'':v);else if(kk==='i')put('i',v?1:'');
      else if(kk==='ul'||kk==='st')put(kk,v?1:'');else if(kk==='bs')put('bs',+v?+v*PT:'');
      else if(kk==='ld'){if(+v>0)T.ld=+v*PT;else delete T.ld}else if(['li','ri','fi','pb','pa'].includes(kk)){if(+v)T[kk]=+v*PT;else delete T[kk]}
      else if(kk==='tr'){if(+v)T.tr=+v;else delete T.tr}else if(kk==='kn'){if(v==='0')T.kn='0';else delete T.kn}else if(kk==='vs'||kk==='hs'){const o=Math.max(1,Math.min(1000,+v));if(o===100)delete T[kk];else T[kk]=o}else if(kk==='cr'){if(+v)T.cr=+v;else delete T.cr}
      else if(kk==='v'){if(v==='v')T.v=1;else delete T.v}else if(kk==='kind'){if(v==='point'){delete T.w;delete T.path}else if(v==='area'){delete T.path;if(!T.w)T.w=Math.max(2,+(X.lineW(T,{s:0,t:String(T.t||'').split('\n')[0]})+1).toFixed(1))}}
      else if(kk==='al'){if(v==='start')delete T.al;else T.al=v}else if(kk==='op'){const o=Math.max(0,Math.min(100,+v));if(o>=100)delete T.op;else T.op=o}else if(kk==='w'){if(+v>0)T.w=+v;else delete T.w}else if(kk==='p'){app.txLink(T,v?piece(v):null)}else if(kk==='x')T.x=+v;else if(kk==='y')T.y=+v;else if(kk==='t')T.t=v;return true});
    if(!rs)X.remember(T);return}
  if(['lstroke','lsw','lkind','lfold','ldashA','ldashG','lcap','ljoin','larS','larE','lfoldK','lmit','larSc'].includes(k)){const P2=piece(s.p);if(P2)app.apply(()=>{if(k==='ldashA')P2.dashA=Math.max(.1,+v);if(k==='ldashG')P2.dashG=Math.max(.1,+v);if(k==='lcap')P2.cap=v;if(k==='ljoin')P2.join=v;if(k==='larS'){if(v!=='none')P2.arS=v;else delete P2.arS}if(k==='larE'){if(v!=='none')P2.arE=v;else delete P2.arE}if(k==='lmit')P2.mit=Math.max(1,+v);if(k==='larSc')P2.arSc=Math.max(10,Math.min(1000,+v));if(k==='lstroke')P2.stroke=v;if(k==='lsw')P2.sw=Math.max(.1,+v);if(k==='lkind'){if(v==='dash')P2.dash=true;else delete P2.dash}if(k==='lfold'){if(+v)P2.fold=+v;else delete P2.fold}if(k==='lfoldK')P2.foldK=Math.max(0,Math.min(100,+v));return true});return}
  if(k.startsWith('ph.')){const L=selIds().map(piece).filter(Boolean);if(L.length)app.apply(()=>{for(const P2 of L){P2.phys=P2.phys||{};P2.phys[k.slice(3)]=v}return true});return}
  if(k==='sm.saA'||k==='sm.saB'){const w=Math.max(0,+v||0);app.apply(()=>{for(const m of selSeams()){for(const q of G.parts(k==='sm.saA'?m.a:m.b)){const P=piece(q.p);if(!P||q.line)continue;const i0=G.idx(P,q.from),i1=G.idx(P,q.to),n=P.pts.length;if(i0<0||i1<0)continue;P.saE=P.saE||{};let g=0;for(let i=i0;i!==i1&&g++<n;i=(i+1)%n)P.saE[P.pts[i].id]=w}}return true});return}
  if(k==='sm.ftype'||k==='sm.fang'){const f=k==='sm.fang'?Math.max(0,Math.min(360,+v)):{flat:180,turn:0,out:360}[v];if(f==null)return;app.apply(()=>{for(const m of selSeams()){if(m.kind)continue;if(f===180)delete m.fang;else m.fang=f}return true});return}
  if(k==='sm.fstr'){const f=Math.max(0,Math.min(100,+v||0));app.apply(()=>{for(const m of selSeams()){if(m.kind)continue;if(f===50)delete m.fstr;else m.fstr=f}return true});return}
  if(k==='sm.name'){const m=app.st.seams.find(x=>x.id===s.s);if(m)app.apply(()=>{const t=String(v).trim();if(t)m.name=t;else delete m.name;return true});return}
  if(k==='sm.easeP'){const pc=Math.max(-30,Math.min(60,+v||0));app.apply(()=>{for(const m of selSeams()){if(m.kind)continue;const L=x=>G.parts(x).reduce((t,q)=>{const P=piece(q.p),sp=P&&G.sidePts(P,q);return t+(sp?G.polyLen(sp):0)},0),sh=Math.min(L(m.a),L(m.b));if(!pc)delete m.ease;else m.ease=+(sh*pc/100).toFixed(2)}return true});toast(pc?`伸縮率 ${pc}%：この差までは「合っている」とします（いせ・伸ばし）`:'伸縮率をなしにしました');return}
  if(k==='sm.pucker'){app.apply(()=>{for(const m of selSeams())m.pucker=Math.max(0,Math.min(30,v));return true});return}
  if(k.startsWith('stc.')){const P2=piece(s.p),T=P2&&(P2.stitches||[]).find(t=>t.id===s.t);if(T)app.apply(()=>{T[k.slice(4)]=k==='stc.color'?v:k==='stc.rows'?Math.max(1,Math.round(+v)):Math.max(k==='stc.off'?0:.05,v);return true});return}
  if(k.startsWith('prt.')){const P2=piece(s.p),R=P2&&(P2.prints||[]).find(r=>r.id===s.r);if(R)app.apply(()=>{const kk=k.slice(4);if(kk==='text'){R.text=v;R.w=+(R.h*.62*Math.max(1,String(v).length)).toFixed(2)}else R[kk]=kk==='color'?v:(kk==='w'||kk==='h'?Math.max(.2,v):v);return true});refreshMats();return}
  if(k.startsWith('und.')){const U=app.st.under;if(U)app.apply(()=>{U[k.slice(4)]=k==='und.w'?Math.max(1,+v):+v;if(k==='und.w')U.h=+(U.w*U.r).toFixed(2);return true});return}
  if(k==='backOn'||k==='backColor'||k==='inside'){const P2=piece(s.p);if(P2)app.apply(()=>{if(k==='backOn'){if(v)P2.backColor='#e8e2d6';else{delete P2.backColor;delete P2.inside}}else if(k==='inside'){if(v)P2.inside=true;else delete P2.inside}else P2.backColor=v;return true});return}
  if(k==='edge.fold'){const P2=piece(s.p);if(!P2)return;const id=P2.pts[s.i].id;app.apply(()=>{P2.foldE=P2.foldE||{};if(v){P2.foldE[id]=true;P2.saE=P2.saE||{};P2.saE[id]=0}else{delete P2.foldE[id];if(P2.saE&&P2.saE[id]===0)delete P2.saE[id]}return true});return}
  if(k==='edge.cord'||k==='edge.cordc'){const P2=piece(s.p);if(!P2)return;const id=P2.pts[s.i].id;app.apply(()=>{P2.cords=P2.cords||{};if(k==='edge.cordc'){if(P2.cords[id])P2.cords[id].c=v;return true}
    if(v){P2.cords[id]={c:'#f2f2f2'};P2.elastic=P2.elastic||{};if(P2.elastic[id]==null)P2.elastic[id]=85}else{delete P2.cords[id];if(P2.elastic)delete P2.elastic[id]}if(!Object.keys(P2.cords).length)delete P2.cords;return true});return}
  if(['sm.press','sm.fin','sm.stitch','sm.reinf'].includes(k)){app.apply(()=>{for(const m of selSeams()){if(m.kind)continue;PS.seamfin.setSeam(m,k.slice(3),v)}return true});return}
  if(k==='edge.fin'){const P2=piece(s.p);if(!P2)return;const ids=[{p:s.p,i:s.i},...(s.more||[])];app.apply(()=>{for(const m of ids){const Q=piece(m.p);if(!Q)continue;const id=Q.pts[m.i].id;Q.finE=Q.finE||{};if(v==='none')delete Q.finE[id];else Q.finE[id]=v;if(!Object.keys(Q.finE).length)delete Q.finE}return true});return}
  if(k==='sm.stype'){app.apply(()=>{for(const m of selSeams()){if(m.kind)continue;if(v==='plain')delete m.stype;else m.stype=v}return true});return}
  if(k==='line.no3d'||k==='lno3d'){const P2=piece(s.p),T=k==='lno3d'?P2:P2&&(P2.lines||[]).find(l=>l.id===s.l);if(T)app.apply(()=>{if(v)delete T.no3d;else T.no3d=true;return true});return}
  if(k==='line.fold'){const P2=piece(s.p),L=P2&&(P2.lines||[]).find(l=>l.id===s.l);if(L)app.apply(()=>{L.fold=Math.max(-180,Math.min(180,v));return true});return}
  if(['zip.t','zip.s','zip.e','zip.p','zip.c'].includes(k)){const m=app.st.seams.find(x=>x.id===s.s);if(m)app.apply(()=>{m['z'+k[4]]=k==='zip.s'?+v:v;return true});return}
  if(k==='zip.l'){const m=app.st.seams.find(x=>x.id===s.s);if(m)app.apply(()=>{if(+v>0)m.zl=+v;else delete m.zl;return true});return}
  if(k==='zip.open'){const m=app.st.seams.find(x=>x.id===s.s);if(m)app.apply(()=>{m.open=v;return true});return}
  if(k==='btn.wt'){const P2=piece(s.p),B=P2&&(P2.buttons||[]).find(b=>b.id===s.b);if(B)app.apply(()=>{if(+v>0)B.wt=+v;else delete B.wt;return true});return}
  if(k.startsWith('btn.')){const P2=piece(s.p),B=P2&&(P2.buttons||[]).find(b=>b.id===s.b),kk=k.slice(4);if(B)app.apply(()=>{if(['bd','th','ez','off'].includes(kk)&&B.kind==='hole'){G.holeSet(B,{[kk]:+v||0});return true}if(kk==='fl'){if(v)B.fl=1;else delete B.fl;return true}if(kk==='kind'&&(v==='hole')!==(B.kind==='hole')){if(v==='hole'){const d=B.d||1.5;B.kind=v;B.holes=0;B.rot=B.rot??90;G.holeSet(B,{bd:d,th:app.opt.bhT??.3,ez:app.opt.bhEz??.2})}else{PS.buttons.toButton(B);B.kind=v}return true}B[kk]=['kind','shape','mat','color'].includes(kk)?v:kk==='holes'?+v:Math.max(kk==='d'?.3:-999,v);return true});return}
  if(k==='st.fasten'){app.apply(()=>{app.st.fasten=v;return true});return}
  if(k==='nt.k'){const P2=piece(s.p),N=P2&&(P2.notches||[]).find(n=>n.id===s.n);if(N)app.apply(()=>{if(v)N.k=v;else delete N.k;app.opt.ntK=v||'';return true});return}
  if(k==='nt.dep'||k==='nt.wid'){const P2=piece(s.p),N=P2&&(P2.notches||[]).find(n=>n.id===s.n);if(N)app.apply(()=>{const f=k.slice(3);if(+v>0)N[f]=+v;else delete N[f];return true});return}
  if(k==='nt.d'){const P2=piece(s.p),N=P2&&(P2.notches||[]).find(n=>n.id===s.n);if(N)app.apply(()=>{N.d=Math.max(0,v);return true});return}
  if(k.startsWith('ish.')){const P2=piece(s.p),Sh=P2&&(P2.shapes||[]).find(x=>x.id===s.s);if(Sh)app.apply(()=>{const f=k.slice(4);Sh[f]=f==='cut'?!!v:f==='n'?Math.max(3,Math.min(24,Math.round(v))):f==='w'||f==='h'?Math.max(.5,+v):+v;return true});return}
  if(k==='pc.ow'){const ids=selIds();app.apply(()=>{for(const id of ids){const P2=piece(id);if(!P2)continue;if(P2.kind==='line'){if(+v>0)P2.sw=Math.max(.1,+v)}else if(+v>0)P2.ow=+v;else delete P2.ow}return true});return}
  if(k==='gd.w'){const ids=new Set(E.mixGet(s).D);app.apply(()=>{for(const g of app.st.guides||[])if(ids.has(g.id)){if(+v>0)g.w=+v;else delete g.w}return true});return}
  if(k==='line.w'){const P2=piece(s.p),L=P2&&(P2.lines||[]).find(l=>l.id===s.l);if(L){const ids=new Set([L.id,...E.mixGet(s).K.filter(x=>x.t==='line').map(x=>x.id)]);app.apply(()=>{for(const Q of app.st.pieces)for(const l of Q.lines||[])if(ids.has(l.id)||(L.path&&l.path===L.path)){if(+v>0)l.w=+v;else delete l.w}return true})}return}
  if(['gd.ax','gd.ay','gd.ang','gd.col','gd.dash','gd.lock'].includes(k)){const ids=new Set(E.mixGet(s).D);app.apply(()=>{for(const g of app.st.guides||[]){if(!ids.has(g.id))continue;if(k==='gd.col'){g.col=v}else if(k==='gd.dash'){if(v)g.dash=v;else delete g.dash}else if(k==='gd.lock'){if(v)g.locked=true;else delete g.locked}else if(g.k==='a'){if(k==='gd.ax')g.x=+v;if(k==='gd.ay')g.y=+v;if(k==='gd.ang')g.ang=-(+v)}}return true});return}
  if(k.startsWith('gx.')){if(k==='gx.k'){app.opt.gxKeep=!!v;store.set('opt',app.opt);return}const b=E.mixBox&&E.mixBox();if(!b)return;const n=+v;if(!isFinite(n))return;const rp=+app.opt.refPt||0,ref={x:b.x0+b.w*(rp%3)/2,y:b.y0+b.h*Math.floor(rp/3)/2};if(k==='gx.x')E.xMove(n-ref.x,0);else if(k==='gx.y')E.xMove(0,n-ref.y);else if(k==='gx.w'||k==='gx.h'){if(n<=0)return;let sx=k==='gx.w'?n/(b.w||1):1,sy=k==='gx.h'?n/(b.h||1):1;if(app.opt.gxKeep!==false){if(k==='gx.w')sy=sx;else sx=sy}E.xScale(sx,sy,ref)}else if(k==='gx.a'&&n)E.xRot(n,ref);return}
  if(k==='gd.pos'){const g=(app.st.guides||[]).find(x=>x.id===s.g);if(g)app.apply(()=>{g.pos=+v;return true});return}
  if(k==='rev'){app.apply(()=>{const m=app.st.seams.find(x=>x.id===s.s);m.rev=v==='auto'?null:v==='flip';return true});return}
  if(k==='pt.saC'&&P){const id=P.pts[s.i]&&P.pts[s.i].id;if(id)app.apply(()=>{PS.sacorner.setC(P,s.i,t.value);return true});return}
  if(!P)return;
  app.apply(()=>{
    if(k==='pt.x'||k==='pt.y'){P.pts[s.i][k.slice(3)]=v;return true}
    if(k==='edge.len'){if(v<=0)return false;return G.segScale(P,s.i,v,app.opt.segPivot||'a')}
    if(k==='edge.ang')return G.segRotate(P,s.i,+v,app.opt.segPivot||'a');
    if(k==='edge.bulge')return G.setBulge(P,s.i,+v);
    if(k==='edge.off'){if(!v)return false;return G.segOffset(P,s.i,+v)}
    if(k==='edge.div'){app.opt.segDiv=Math.max(2,Math.min(50,Math.round(+v)||2));return false}
    /* 外観（生地・柄・色など）は選んでいるパーツ全部に入れる（範囲選択した全部に柄が入る） */if(['fabric','print','color','texCm','nrmCm','nrmK','grain','backColor','prS','prA','gloss','op3'].includes(k)){for(const Q of selIds().map(piece).filter(Boolean)){if(k==='grain'){if(G.grainOn(Q))G.grainTurn(Q,v);continue}if(k==='fabric'&&Q.fabric!==v)delete Q.look;Q[k]=v}return true}
    if(k==='cutCt'||k==='cutDr'){for(const Q of selIds().map(piece).filter(Boolean)){const c=G.cuts(Q);Q.cutN=k==='cutCt'?G.cutVal(v,c.same):G.cutVal(c.n,v==='s')}return true}
    if(k!=='name'){for(const Q of selIds().map(piece).filter(Boolean))Q[k]=v;return true}
    P[k]=v;return true});
  if(k==='color'||k==='print'||k==='grain'||k==='fabric'||k==='texCm'||k==='nrmCm'||k==='nrmK'||k==='prS'||k==='prA'||k==='gloss'||k==='op3')refreshMats();
}
$('#panel').addEventListener('change',e=>{if(!e.target.dataset.nrm||!e.target.files[0])return;const P=piece(app.sel.p);if(!P)return;const fr=new FileReader();fr.onload=()=>{const im=new Image();im.onload=()=>{const k=Math.min(1,1024/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);const url=c.toDataURL('image/png');app.apply(()=>{P.nrmImg=url;P.nrmCm=P.nrmCm||10;return true});refreshMats();toast('ノーマルマップを読み込みました')};im.src=fr.result};fr.readAsDataURL(e.target.files[0])});
$('#panel').addEventListener('change',e=>{if(e.target.id!=='f-teximg'||!e.target.files[0])return;const P=piece(app.sel.p);if(!P)return;const fr=new FileReader();fr.onload=()=>{const im=new Image();im.onload=()=>{const k=Math.min(1,512/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);
  const url=c.toDataURL('image/jpeg',.88),L=selIds().map(piece).filter(Boolean);app.apply(()=>{for(const Q of (L.length?L:[P])){Q.texImg=url;Q.texCm=Q.texCm||P.texCm||20}return true});refreshMats();toast('生地の画像を読み込みました（柄の大きさは「画像1枚の大きさ」で変更）')};im.src=fr.result};fr.readAsDataURL(e.target.files[0])});
$('#panel').addEventListener('change',e=>{if(e.target.id!=='f-primg'||!e.target.files[0])return;const fr=new FileReader();fr.onload=()=>{const im=new Image();im.onload=()=>{const k=Math.min(1,512/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);
  app.printImg={src:c.toDataURL('image/png'),w:c.width,h:c.height};toast('画像を読み込みました。パーツの中をクリックで置く');app.panel()};im.src=fr.result};fr.readAsDataURL(e.target.files[0])});

/* 数値欄の数字が欄からはみ出すときは、文字を小さくして全部見えるようにする（-910.6 mm が「-!」と切れないように） */
const numFitC=document.createElement('canvas').getContext('2d');const numFit=root=>{for(const inp of (root||document).querySelectorAll('input[data-num],input[data-u]')){if(inp.type==='range'||inp.hidden)continue;inp.style.fontSize='';const cs=getComputedStyle(inp),w=inp.offsetWidth-(parseFloat(cs.paddingLeft)||0)-(parseFloat(cs.paddingRight)||0)-4;/* clientWidth は入力欄だと余白を除いた幅になるので使わない */if(w<=0||!inp.value)continue;let f=parseFloat(cs.fontSize)||12;const tw=sz=>{numFitC.font=`${cs.fontStyle} ${cs.fontWeight} ${sz}px ${cs.fontFamily}`;return numFitC.measureText(inp.value).width};/* 入力欄の scrollWidth は文字の長さを返さないので、文字の幅を測って小さくする */if(tw(f)<=w)continue;while(f>7&&tw(f)>w)f-=.5;inp.style.fontSize=f+'px'}};
document.addEventListener('input',e=>{const t=e.target;if(t&&t.matches&&t.closest&&t.closest('#panel,#avpanel,#setpanel,#pn-msize')&&t.matches('input[data-num],input[data-u]'))numFit(t.parentNode)},true);
/* 数値欄に ▲▼（1 ずつ増減）と ▾（よく使う値）を付ける。イラレと同じ */
const PRE={pt:[6,7,8,9,10,11,12,14,18,21,24,36,48,60,72],pct:[0,10,25,50,75,100,125,150,200,400],deg:[-180,-135,-90,-45,-30,-15,0,15,30,45,90,135,180],len:{cm:[.1,.3,.5,1,1.5,2,3,5,10,20,50],mm:[1,3,5,10,15,20,30,50,100],in:[.125,.25,.5,1,2,4],px:[1,2,4,8,16,32],pt:[1,2,4,8,16,32]}};
const preOf=inp=>{if(inp.dataset.u)return PRE.len[app.unit()]||null;const row=inp.closest('.row,.tfi'),t=((row&&row.textContent)||'')+(inp.dataset.unit||'');if(/pt\b|（pt|\(pt/.test(t))return PRE.pt;if(/%/.test(t))return PRE.pct;if(/°/.test(t))return PRE.deg;return null};
const SPB='<span class="spb"><button type="button" tabindex="-1" data-sp="1" aria-label="1つ増やす"></button><button type="button" tabindex="-1" data-sp="-1" aria-label="1つ減らす"></button></span>';
const spinDeco=root=>{root.querySelectorAll('.nur>.nr').forEach(nrFill);for(const inp of root.querySelectorAll(NUMQ)){if(inp.closest('.spw')||inp.type==='range'||inp.type==='hidden'||inp.hidden)continue;
  /* X・Y などの小さな欄（.tfi）は、枠が外側にあるので右端に足すだけ */const tf=inp.closest('.tfi');if(tf){if(!tf.querySelector('.spb'))tf.insertAdjacentHTML('beforeend',SPB);continue}
  /* 入力中の欄を包むとフォーカスが外れるので、元に戻す */const foc=document.activeElement===inp,a=foc?inp.selectionStart:0,b=foc?inp.selectionEnd:0;
  const w=document.createElement('span');w.className='spw';/* 幅を決めてある欄は、その幅に ▲▼ の分を足す */const iw=inp.style.width;if(iw){w.style.width=/px$/.test(iw)?parseFloat(iw)+14+'px':iw;w.classList.add('fx');inp.style.width='100%'}inp.before(w);w.appendChild(inp);
  if(foc){inp.focus({preventScroll:true});try{inp.setSelectionRange(a,b)}catch(_){}}
  const pre=inp.closest(NUMP)&&!inp.closest('.nur')?preOf(inp):null;w.insertAdjacentHTML('beforeend',SPB+(pre?`<button type="button" class="spp" tabindex="-1" aria-label="よく使う値">▾</button>`:''))}};
document.addEventListener('pointerdown',e=>{const b=e.target.closest&&e.target.closest('.spb [data-sp],.spw .spp');if(!b)return;e.preventDefault();if(e.button)return;const inp=b.closest('.spw,.tfi').querySelector('input');
  if(b.dataset.sp){numStep(inp,+b.dataset.sp,e.shiftKey);return}document.querySelectorAll('.spMenu').forEach(m=>m.remove());const L=preOf(inp)||[],m=document.createElement('div');m.className='spMenu';const r=inp.getBoundingClientRect(),u=inp.dataset.u?' '+UL[app.unit()]:(inp.dataset.unit?' '+inp.dataset.unit:'');
  m.innerHTML=L.map(v=>`<button type="button" data-v="${v}">${v}${u}</button>`).join('');Object.assign(m.style,{left:r.left+'px',top:(r.bottom+2)+'px',minWidth:r.width+'px'});document.body.appendChild(m);
  const off=ev=>{if(m.contains(ev.target)){const x=ev.target.closest('[data-v]');if(x){inp.value=x.dataset.v+u;inp.dataset.prev=inp.value;inp.dispatchEvent(new Event('input',{bubbles:true}));inp.dispatchEvent(new Event('change',{bubbles:true}))}}m.remove();removeEventListener('pointerup',off,true)};setTimeout(()=>addEventListener('pointerup',off,true),150)},true);
/* Tab で次の欄へ（値を入れたあとパネルが描き直されても次の欄に入ったままにする）。イラレと同じ */
let tabTo=null;document.addEventListener('keydown',e=>{if(e.key!=='Tab'||e.metaKey||e.ctrlKey||e.altKey)return;const t=e.target,root=t&&t.closest&&t.closest('#panel,#setpanel,#avpanel,#pn-msize');if(!root||!/INPUT|SELECT/.test(t.tagName))return;
  const L=[...root.querySelectorAll('input:not([type=hidden]):not([hidden]):not([tabindex="-1"]),select,textarea')].filter(x=>x.id&&!x.disabled&&x.offsetParent);const i=L.indexOf(t),nx=L[i+(e.shiftKey?-1:1)];if(!nx)return;tabTo=nx.id;
  setTimeout(()=>{const id=tabTo;tabTo=null;if(!id)return;const el=document.getElementById(id);if(el&&document.activeElement!==el){el.focus();el.select&&el.select()}},30)},true);
/* 自分で描き直すページ（用尺）が、描いた直後に数字の欄を仕上げるのに使う */app.numUI=el=>{exprInputs(el);spinDeco(el)};
const wireNum=el=>{new MutationObserver(()=>unitize(el)).observe(el,{childList:true});new MutationObserver(()=>spinDeco(el)).observe(el,{childList:true});new MutationObserver(()=>numFit(el)).observe(el,{childList:true});new ResizeObserver(()=>numFit(el)).observe(el);el.addEventListener('input',e=>{if(e.isTrusted&&e.target.dataset)e.target.dataset.typed='1';onPanel(e,false)});el.addEventListener('change',e=>{if(e.target.dataset)delete e.target.dataset.typed;onPanel(e,true)})};
for(const el of [$('#panel'),$('#avpanel'),$('#setpanel')])wireNum(el);
/* モデルのサイズの小窓（ウィンドウ → モデルのサイズ）。型紙を引きながら見られて、ここで直すと 3D のアバターも変わる。要らない時は × で消せる */
app.mszWire=el=>{app.mszEl=el;wireNum(el)};
app.mszDraw=()=>{const el=app.mszEl;if(!el||el.hidden||!app.body)return;const u=app.unit(),deg=k=>['armAngle','elbow','armFwd','legSpread'].includes(k);
  if(el.dataset.u!==u||!el.firstChild){el.dataset.u=u;el.innerHTML=`<p class="note mszn"></p><div class="msz">`+MEAS.map(([k,l,mn,mx])=>`<div class="row"><label for="m-b${k}">${l}</label><div class="nu"><input type="number" id="m-b${k}" data-k="b.${k}" min="${mn}" max="${mx}" step="0.5" value="${app.body[k]??''}"><span>${deg(k)?'°':'cm'}</span></div></div>`).join('')+`</div><p class="note">数字を変えると3Dの体も変わります。</p>`;exprInputs(el);unitize(el);spinDeco(el);numFit(el)}
  const nm='モデル：'+(app.body.name||(app.body.form==='m'?'男性':'女性')),n=el.querySelector('.mszn');if(n.textContent!==nm)n.textContent=nm;
  /* 欄は作り直さず数字だけ直す（打っている途中の欄はそのまま） */for(const inp of el.querySelectorAll('input[data-k^="b."]')){if(inp===document.activeElement&&inp.dataset.typed==='1')continue;const b=app.body[inp.dataset.k.slice(2)],v=b==null?'':inp.dataset.u?app.fmtN(b,4)+' '+UL[u]:String(b);if(inp.value!==v){inp.value=v;inp.dataset.prev=v}}};
$('#avpanel').addEventListener('click',e=>{const sf=e.target.closest('[data-sface]');if(sf){app.body.scanFace=sf.dataset.sface;store.set('body',app.body);app.avPanel();skinMat();buildBody();return}const hb=e.target.closest('[data-hair]');if(hb){app.body.hair=hb.dataset.hair;store.set('body',app.body);app.avPanel();buildBody();return}const ic=e.target.closest('[data-inc]');if(ic){app.body.innerColor=ic.dataset.inc;store.set('body',app.body);innerU();app.avPanel();return}const bt=e.target.closest('[data-btype]');if(bt){const [fl,mu]=bt.dataset.btype.split(',').map(Number);app.body.flesh=fl;app.body.muscle=mu;store.set('body',app.body);app.avPanel();scheduleBody();return}const hc=e.target.closest('[data-hc]');if(hc){app.body.hairColor=hc.dataset.hc;store.set('body',app.body);hairColorSet();app.avPanel();return}
  if(e.target.closest('[data-a2="motion"]')){app.importMotion();return}if(e.target.closest('[data-a2="obj"]')){app.objDlg();return}if(e.target.closest('[data-a2="avexp"]')){app.exportPart('avatar');return}if(e.target.closest('[data-a2="avimp"]')){app.importPart();return}if(e.target.closest('[data-a2="pose3"]')){app.setTool3('pose3');toast('関節の丸をドラッグしてください');return}
  const ps=e.target.closest('[data-pose]');if(ps){animatePose(POSES[ps.dataset.pose]);return}
  /* マイポーズ：今のポーズを名前付きで保存・呼び出し・削除。左右反転は L と R の値を入れ替える */
  {const mp=e.target.closest('[data-mypose]');if(mp){const m=(app.opt.myPoses||[])[+mp.dataset.mypose];if(m)animatePose({...m.p,name:m.name});return}
   const mx=e.target.closest('[data-myposex]');if(mx){app.opt.myPoses.splice(+mx.dataset.myposex,1);store.set('opt',app.opt);app.avPanel();return}
   if(e.target.closest('[data-posesave]')){app.askText('ポーズの名前',`マイポーズ ${(app.opt.myPoses||[]).length+1}`).then(n=>{if(!n)return;const p={};for(const k of PK)p[k]=app.body[k]||0;(app.opt.myPoses||(app.opt.myPoses=[])).push({name:n,p});store.set('opt',app.opt);app.avPanel();toast(`ポーズ「${n}」を保存しました`)});return}
   if(e.target.closest('[data-posemir]')){const p={};for(const k of PK)p[k]=app.body[k]||0;for(const k of PK)if(/L$/.test(k)){const r=k.slice(0,-1)+'R';[p[k],p[r]]=[p[r]||0,p[k]||0]}animatePose({...p,name:'左右反転したポーズ'});return}}
  const gb=e.target.closest('[data-gender]');if(gb){app.setGender(gb.dataset.gender);return}
  if(e.target.closest('[data-mssave]')){app.askText('このサイズの名前',`マイサイズ ${store.get('mySizes',[]).length+1}`).then(n=>{if(!n)return;const L=store.get('mySizes',[]);const ex=L.find(m=>m.name===n);const body=JSON.parse(JSON.stringify(app.body));if(ex)ex.body=body;else L.push({id:'ms'+Date.now().toString(36),name:n,body});store.set('mySizes',L);app.avPanel();toast(`「${n}」を保存しました`)});return}
  const ms=e.target.closest('[data-ms]');if(ms){const m=store.get('mySizes',[]).find(x=>x.id===ms.dataset.ms);if(m){Object.assign(app.body,m.body);store.set('body',app.body);app.avPanel();scheduleBody();toast(`「${m.name}」のサイズにしました`)}return}
  const mx=e.target.closest('[data-msx]');if(mx){store.set('mySizes',store.get('mySizes',[]).filter(x=>x.id!==mx.dataset.msx));app.avPanel();return}
  const b=e.target.closest('[data-bp]');if(!b)return;const v=BODYP[b.dataset.bp];Object.assign(app.body,v);delete app.body.name;store.set('body',app.body);app.avPanel();scheduleBody()});
$('#panel').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.pltype){app.opt.pleatType=b.dataset.pltype;store.set('opt',app.opt);app.panel();return}if(b.dataset.plflip){app.opt.pleatFlip=!app.opt.pleatFlip;store.set('opt',app.opt);app.panel();return}
  if(b.dataset.color){const L=selIds().map(piece).filter(Boolean);app.apply(()=>{for(const Q of L)Q.color=b.dataset.color;return true});refreshMats();return}
  if(b.dataset.sp){app.select({type:'piece',p:b.dataset.sp});return}
  
  const a=b.dataset.a,P=piece(app.sel.p);
  if(a==='del')delSel();if(a==='grel')releaseGuide();if(a==='grelL')releaseGuide('line');if(a==='grelP')releaseGuide('piece');
  if(a==='rotApply'&&P){const deg=-(+app.opt.rotA||0),b=G.bbox(G.flat(P.pts)),c=E.pivot||{x:b.cx+P.ox,y:b.cy+P.oy};app.apply(()=>{E.rotPiece(P,JSON.parse(JSON.stringify(P)),c,deg);return true})}
  if(a==='pivReset'){E.pivot=null;E.render()}
  if(a==='phReset'&&P)app.apply(()=>{delete P.phys;return true});
  if(a==='primgx'){app.printImg=null;app.panel()}
  if(a==='lookReset'&&P){app.apply(()=>{for(const Q of selIds().map(piece).filter(Boolean))for(const k of ['gloss','op3','prS','prA','look'])delete Q[k];return true});refreshMats()}
  if(a==='mkLining'&&P){app.autoSnap('裏地を作る');/* 裏地：同じ形（縫い代も同じ）を内側の重ね順で、生地はポリエステル（キュプラのような薄く滑る生地）。同じ辺どうしを縫い合わせる */app.apply(()=>{const out=[];for(const Q0 of selIds().map(piece).filter(Q=>Q&&!G.isLine(Q))){const Q=app.clonePiece(Q0,0,0);Q.name=Q0.name+'（裏地）';Q.fabric='poly';Q.color='#e8e2d8';Q.layer=Math.max(0,(Q0.layer||0)-1);Q0.layer=Math.max(Q0.layer||0,1);Q.lining=Q0.id;delete Q.print;delete Q.texImg;delete Q.prints;delete Q.link;app.st.pieces.splice(app.st.pieces.indexOf(Q0)+1,0,Q);const n=Q0.pts.length;for(let i=0;i<n;i++)app.st.seams.push({id:G.uid('s'),a:G.edgeSide(Q0,i),b:G.edgeSide(Q,i)});out.push(Q.id)}if(!out.length)return false;app.select({type:'piece',p:out[0],multi:out.slice(1)});return true});toast('裏地を作りました（外周を縫い合わせ済み）')}
  if(a==='texx'&&P){app.apply(()=>{delete P.texImg;delete P.texCm;return true});refreshMats()}
  if(a==='grOn')app.apply(()=>{app.st.grading={sizes:['S','M','L','XL'],base:'M',active:'M'};return true});
  if(a==='grOff')app.apply(()=>{delete app.st.grading;for(const Q of app.st.pieces)for(const p of Q.pts)delete p.g;return true});
  if(a==='grVis'){const z=b.dataset.z,gr=app.st.grading;app.apply(()=>{const H=new Set(gr.hide||[]);if(H.has(z))H.delete(z);else H.add(z);gr.hide=[...H];if(!gr.hide.length)delete gr.hide;return true});return}
  if(a==='grRule'){app.gradeRuleDlg();return}if(a==='grExp'){app.gradeExport();return}
  if(a==='grAuto'){const gr=app.st.grading;app.apply(()=>{for(const Q of (P?[P]:app.st.pieces))G.autoGrade(Q,gr.sizes,gr.base,app.opt.grW,app.opt.grH,gr.rule);return true});toast('グレーディングしました')}
  if(a==='link'&&P)app.apply(()=>{const Q=app.clonePiece(P,G.bbox(G.flat(P.pts)).w+8,0);const gid=G.uid('lk');P.link=Q.link=gid;P.mir=false;Q.mir=true;
    P.lmap={};Q.lmap={};G.linkSync(P,Q);for(const k in Q.lmap)P.lmap[Q.lmap[k]]=k;/* 辺・角の縫い代とボタンも左右逆にして写す */for(const f of ['saE','saC','foldE','finE'])if(P[f]){Q[f]={};for(const k in P[f])if(Q.lmap[k])Q[f][Q.lmap[k]]=P[f][k]}G.revKeys(Q);{const cx=G.bbox(G.flat(Q.pts)).cx;for(const b of Q.buttons||[]){b.x=+(2*cx-b.x).toFixed(3);G.revHole(b)}}if(Q.slot==='armL')Q.slot='armR';else if(Q.slot==='armR')Q.slot='armL';else Q.shift=-(P.shift||0);
    app.st.pieces.push(Q);app.select({type:'piece',p:Q.id});return true});
  if(a==='pjBk')PS.draft.pjBack();
  if(a==='disc'&&P)app.disconnect(P.id);
  if(['balx','baly','bdist','bgap'].includes(a)&&P&&app.sel.type==='btn'){const B0=P.buttons.find(b=>b.id===app.sel.b),L=P.buttons.slice();app.apply(()=>{
      if(a==='balx')L.forEach(b=>b.x=B0.x);if(a==='baly')L.forEach(b=>b.y=B0.y);
      if(a==='bdist'||a==='bgap'){const vert=Math.abs(L[L.length-1].y-L[0].y)>=Math.abs(L[L.length-1].x-L[0].x)||a==='bgap',k2=vert?'y':'x';L.sort((p,q)=>p[k2]-q[k2]);const n=L.length,g=a==='bgap'?(app.opt.bgap||8):(L[n-1][k2]-L[0][k2])/(n-1);L.forEach((b,i)=>b[k2]=+(L[0][k2]+g*i).toFixed(2));if(a==='bgap')L.forEach(b=>b.x=L[0].x)}return true});toast('ボタンを整列しました')}
  if(a==='txal'||a==='txol'){const T=(app.st.texts||[]).find(t=>t.id===app.sel.t);if(T){if(a==='txal')app.txAlign(T,b.dataset.v);else PS.text.outline(T)}return}
  if(a==='pmatch'){app.matchPattern(b.dataset.s);return}if(a==='autoArr'){app.autoArrange();return}if(a&&a.startsWith('simq-')){app.sim.h={fast:1.6,norm:1.3,fine:1,ultra:1}[a.slice(5)]||1.6;store.set('sim',app.sim);scheduleRebuild(false);app.panel();toast(`シミュレーションの細かさ：${{fast:'速い',norm:'ふつう',fine:'細かい',ultra:'細かい'}[a.slice(5)]}（${app.sim.h} cm）`);return}
  if(a==='imgTrace'){PS.imgTrace&&PS.imgTrace.open(true);return}if(a==='und-x'){app.apply(()=>{delete app.st.under;return true});return}if(a==='und-h'){app.apply(()=>{app.st.under.hide=!app.st.under.hide;return true});return}
  if(a==='cw-save'){app.cwSave();return}if(a==='cw-ap'){app.cwApply(b.dataset.cw);return}if(a==='cw-del'){app.cwDel(b.dataset.cw);return}
  if(a==='bhSame'&&P&&app.sel.type==='btn'){const B0=(P.buttons||[]).find(b=>b.id===app.sel.b);if(B0){let n=0;app.apply(()=>{for(const b of P.buttons)if(b!==B0&&b.kind==='hole'){G.holeSet(b,G.holeOf(B0));for(const f of ['rot','fl'])if(B0[f])b[f]=B0[f];else delete b[f];n++}return n>0});toast(`ボタンホール ${n+1}個を同じ大きさ・向きにしました`)}return}
  if(a==='blib'){const L=BLIB[+e.target.closest('[data-i]').dataset.i];if(L){Object.assign(app.opt,L[1]);store.set('opt',app.opt);const S0=app.sel;if(S0&&S0.type==='btn'){const P2=piece(S0.p),B=P2&&(P2.buttons||[]).find(b=>b.id===S0.b);if(B)app.apply(()=>{B.kind=L[1].btnKind;B.shape=L[1].btnShape;B.holes=L[1].btnHoles;B.mat=L[1].btnMat;B.d=L[1].btnD;return true})}app.panel();toast(L[0]+' を選びました')}return}
  if(a==='zlib'){const L=ZLIB[+e.target.closest('[data-i]').dataset.i],m=app.st.seams.find(x=>x.id===app.sel.s);if(L&&m){app.apply(()=>{Object.assign(m,L[1]);return true});toast(L[0]+' にしました')}return}
  if(a==='nrmDel'&&P){app.apply(()=>{delete P.nrmImg;delete P.nrmCm;delete P.nrmK;return true});refreshMats();return}
  if(a==='mslash'&&P)app.multiSlash(P);
  if(a==='sk-ease'){app.seamFitDlg(b.dataset.s,'ease');return}
  if(/^cm-/.test(a)){e.preventDefault&&e.preventDefault();app.cmtAct(a,b);return}if(a==='sh-exp'){app.exportShare();return}if(a==='sh-imp'){app.importPart();return}
  if(a==='mf-save'&&P){app.saveMyFab(P);return}if(a==='mf-exp'){app.exportPart('fabric');return}if(a==='mf-imp'){app.importPart();return}
  if(a==='matLib'){app.matLib();return}
  if(a==='mf-ap'){const f=app._myFabs.get().find(x=>x.id===b.dataset.mf);if(f){const n=app.applyFab(f.fab);toast(`「${f.name}」を ${n} 枚のパーツに使いました`)}return}
  if(a==='mf-del'){app._myFabs.set(app._myFabs.get().filter(x=>x.id!==b.dataset.mf));app.panel();return}
  if(a==='blend')app.blendDlg();
  if(a==='shirr'&&P){app.dialog('シャーリング（ゴム糸で細かいギャザー）',[['n','本数',6],['g','間隔（cm）',1.2],['t','上端からの位置（cm）',3],['r','縮んだ長さ（%）',60]],v=>{const F2=G.flat(P.pts),b=G.bbox(F2);app.apply(()=>{P.lines=P.lines||[];P.elastic=P.elastic||{};P.stitches=P.stitches||[];let made=0;
      for(let k=0;k<Math.round(v.n);k++){const y=b.y0+v.t+k*v.g;if(y>=b.y1)break;const xs=[];for(let i=0;i<F2.length;i++){const p1=F2[i],p2=F2[(i+1)%F2.length];if((p1.y-y)*(p2.y-y)<0){xs.push(p1.x+(p2.x-p1.x)*(y-p1.y)/(p2.y-p1.y))}}if(xs.length<2)continue;xs.sort((a2,b2)=>a2-b2);
        const x0=xs[0]+.4,x1=xs[xs.length-1]-.4;if(x1-x0<1)continue;const L={id:G.uid('l'),a:{x:+x0.toFixed(2),y:+y.toFixed(2)},b:{x:+x1.toFixed(2),y:+y.toFixed(2)},kind:'shirr'};P.lines.push(L);P.elastic[L.id]=Math.max(30,Math.min(99,v.r));P.stitches.push({id:G.uid('t'),side:{line:L.id},off:0,len:.3,color:'#f4f0e6',rows:1,tw:.6});made++}
      return made>0});toast('シャーリングを入れました（縮み具合は線を選んで変更）')});return}
  if(a==='smock'&&P){app.dialog('スモッキング（ハニカム）',[['w','横の間隔（cm）',2],['h','縦の間隔（cm）',1.6],['n','行数',6],['t','上端からの位置（cm）',3]],v=>{const F2=G.flat(P.pts),b=G.bbox(F2);app.apply(()=>{const T=app.st.tacks||(app.st.tacks=[]);let made=0;
      for(let r=0;r<Math.round(v.n);r++){const y=b.y0+v.t+r*v.h;const pts=[];for(let x=b.x0+v.w/2;x<b.x1;x+=v.w)if(G.inside(F2,x,y)&&G.inside(F2,x+v.w,y))pts.push(x);for(let c=r%2;c+1<pts.length+1;c+=2){const x=pts[c];if(x==null)continue;T.push({id:G.uid('k'),a:{p:P.id,x:+x.toFixed(2),y:+y.toFixed(2)},b:{p:P.id,x:+(x+v.w).toFixed(2),y:+y.toFixed(2)}});made++}}
      return made>0});toast('スモッキングを入れました')});return}
  if(a==='physMeas'&&P){const fb=C.FAB[P.fabric]||C.FAB.cotton;app.dialog('測った値から生地を作る（同じ生地のパーツ全部）',[['w','目付（g/m²）',fb.weight||150],['t','厚み（mm）',fb.thick||.4],['cy','曲げ長さ たて・カンチレバー法（cm）',2],['cx','曲げ長さ よこ（cm）',1.8],['ey','伸び率 たて（%・荷重 500gf/5cm）',3],['ex','伸び率 よこ（%）',5],['eb','伸び率 斜め（%）',12]],v=>{
      /* 曲げ剛性 G = 目付 × 曲げ長さ³（mg·cm）→ シミュレーションの曲げの硬さ。伸び率 → 伸びにくさ（20% 伸びで 0.5） */
      const bend=c=>Math.max(.001,Math.min(1.5,Math.exp(-5.2+.7*(Math.log(Math.max(1,v.w*c*c*c))-3.8)))),st=e=>Math.max(.12,Math.min(1,1/(1+e/20)));
      const ph={weight:v.w,thick:v.t,bendY:+bend(v.cy).toFixed(4),bendX:+bend(v.cx).toFixed(4),bend:+bend(Math.sqrt(v.cx*v.cy)).toFixed(4),stretchY:+st(v.ey).toFixed(3),stretchX:+st(v.ex).toFixed(3),stretch:+st(Math.min(v.ex,v.ey)).toFixed(3),shear:+st(v.eb*.6).toFixed(3),rmin:+(.3+bend(Math.sqrt(v.cx*v.cy))*4).toFixed(2)};
      app.apply(()=>{for(const Q of app.st.pieces)if(Q===P||Q.fabric===P.fabric)Q.phys={...(Q.phys||{}),...ph,measured:{...v}};return true});toast('測った値から生地を作りました（同じ生地のパーツ全部）')});return}
  if(a==='sk-sel'){app.select({type:'seam',s:e.target.closest('[data-s]').dataset.s});return}if(a==='sk-fix'){app.seamFitDlg(e.target.closest('[data-s]').dataset.s,'fit');return}if(a==='stc-rows'&&app.sel.type==='stitch'){const s=app.sel,P2=piece(s.p),T=P2&&(P2.stitches||[]).find(t=>t.id===s.t),n=+e.target.closest('[data-n]').dataset.n;if(T&&n>0)app.apply(()=>{T.rows=n;app.opt.stRows=n;return true});return}if(a==='sk-curve'){/* 点を動かさずにカーブだけで合わせる（ワンクリック）。短い側をふくらませて長い側に合わせ、だめなら長い側を縮める */const id=e.target.closest('[data-s]').dataset.s;let r=null;for(const side of ['short','long']){app.apply(()=>{r=PS.pro.fitSeam(id,{side,how:'curve',edge:app.opt.sfEdge||'auto',ease:0});return !!(r&&r.ok)});if(r&&r.ok)break}app.hint(r&&r.ok?`点は動かさず、カーブで ${r.side.toUpperCase()} 側を ${app.fmtL(r.len,1)} にしました（もう一方 ${app.fmtL(r.other,1)}）`:(r&&r.msg)||'カーブだけでは合いません（「合わせる…」で端の点を動かせます）');return}if(a==='nk-fix'){PS.pro.matchNotches(e.target.closest('[data-s]').dataset.s);return}
  if(a&&a.startsWith('pf-')){app.pathfinder(a.slice(3));return}if(a==='join'){app.joinPieces();return}
  if(a&&a.startsWith('pal-')&&app.sel.type==='piece'){const ids=[app.sel.p,...(app.sel.multi||[])],L=ids.map(piece).filter(Boolean),bx=Q=>{const b=G.bbox(G.flat(Q.pts));return{x0:b.x0+Q.ox,y0:b.y0+Q.oy,x1:b.x0+b.w+Q.ox,y1:b.y0+b.h+Q.oy,w:b.w,h:b.h}},m=a.slice(4);
    app.apply(()=>{const B=L.map(bx),KB=app.opt.alignTo==='key'?bx(L[0]):app.opt.alignTo==='board'&&E.boardBox?E.boardBox():null,X0=KB?KB.x0:Math.min(...B.map(b=>b.x0)),X1=KB?KB.x1:Math.max(...B.map(b=>b.x1)),Y0=KB?KB.y0:Math.min(...B.map(b=>b.y0)),Y1=KB?KB.y1:Math.max(...B.map(b=>b.y1));
      L.forEach((Q,i)=>{const b=B[i];if(m==='l')Q.ox+=X0-b.x0;if(m==='r')Q.ox+=X1-b.x1;if(m==='c')Q.ox+=(X0+X1)/2-(b.x0+b.x1)/2;if(m==='t')Q.oy+=Y0-b.y0;if(m==='b')Q.oy+=Y1-b.y1;if(m==='m')Q.oy+=(Y0+Y1)/2-(b.y0+b.y1)/2});
      if(/^d[tmblcr]$/.test(m)&&L.length>2){const hz='lcr'.includes(m[1]),f=b=>m[1]==='t'?b.y0:m[1]==='b'?b.y1:m[1]==='m'?(b.y0+b.y1)/2:m[1]==='l'?b.x0:m[1]==='r'?b.x1:(b.x0+b.x1)/2;const o=L.map((Q,i)=>({Q,b:B[i],v:f(B[i])})).sort((p,q)=>p.v-q.v),a0=o[0].v,a1=o[o.length-1].v;o.forEach((e,k)=>{const t=a0+(a1-a0)*k/(o.length-1);if(hz)e.Q.ox+=t-e.v;else e.Q.oy+=t-e.v})}
      if(m==='dh'||m==='dv'||m==='gh'||m==='gv'){const hz=m==='dh'||m==='gh',o=L.map((Q,i)=>({Q,b:B[i]})).sort((p,q)=>hz?p.b.x0-q.b.x0:p.b.y0-q.b.y0),tot=o.reduce((t,e)=>t+(hz?e.b.w:e.b.h),0),gap=m[0]==='g'?(app.opt.pgap||5):((hz?X1-X0:Y1-Y0)-tot)/Math.max(1,o.length-1);let cur=hz?X0:Y0;
        for(const e of o){if(hz)e.Q.ox+=cur-e.b.x0;else e.Q.oy+=cur-e.b.y0;cur+=(hz?e.b.w:e.b.h)+gap}}return true});toast('整列しました')}if(a==='t3reset'&&P){app.apply(()=>{delete P.t3;delete P.shift;delete P.ax;return true});buildSim(false)}if(a==='tool-move3'){setTool3('move3')}
  if(a==='swAdd'&&P){const L=app.opt.swatches||(app.opt.swatches=[]);if(!L.includes(P.color)&&!COLORS.includes(P.color)){L.push(P.color);store.set('opt',app.opt);app.panel();toast('スウォッチに登録しました')}return}
  if(a==='lclose'&&P&&G.isLine(P))app.apply(()=>{if(!P.open)P.open=true;else if(!app.lineToPiece(P))delete P.open;return true});
  if(a==='lsel2p'&&P&&G.isLine(P)){if(P.pts.length<3){toast('点が3つ以上の線だけパーツにできます');return}app.apply(()=>{const Q=PS.newPiece(P.name==='線'?'パーツ'+(app.st.pieces.length+1):P.name,[],{ox:P.ox,oy:P.oy,lyr:P.lyr});Q.pts=P.pts.map(p=>{const q={...p,id:G.uid('p')};if(p.hi)q.hi={...p.hi};if(p.ho)q.ho={...p.ho};return q});const i=app.st.pieces.indexOf(P);app.st.pieces.splice(i+1,0,Q);app.select({type:'piece',p:Q.id});return true});toast('線からパーツを作りました（元の線は残ります）')}
  if(a==='unlink'&&P)app.apply(()=>{for(const Q of app.st.pieces)if(Q.link===P.link&&Q!==P){delete Q.link;delete Q.lmap;delete Q.lsame}delete P.link;delete P.lmap;delete P.lsame;return true});
  if(a==='hdEq'&&P&&app.sel.type==='point')app.apply(()=>{const p=P.pts[app.sel.i];if(!p||!p.hi||!p.ho)return false;const a1=Math.hypot(p.hi.x,p.hi.y),b1=Math.hypot(p.ho.x,p.ho.y),m=(a1+b1)/2;if(!a1||!b1)return false;p.hi={x:p.hi.x/a1*m,y:p.hi.y/a1*m};p.ho={x:p.ho.x/b1*m,y:p.ho.y/b1*m};delete p.auto;return true});
  if((a==='corner'||a==='smooth')&&P)app.apply(()=>{const i=app.sel.i,p=P.pts[i],n=P.pts.length;if(a==='corner'){delete p.hi;delete p.ho;p.smooth=false}else{const q0=P.pts[(i-1+n)%n],q1=P.pts[(i+1)%n],dx=(q1.x-q0.x)/6,dy=(q1.y-q0.y)/6;p.hi={x:-dx,y:-dy};p.ho={x:dx,y:dy};p.smooth=true}return true});
  if(a==='sfRec'||a==='sfNone'){app.apply(()=>{const L=selSeams();if(a==='sfRec')PS.seamfin.applyRec(L);else PS.seamfin.clear(L);return true});toast(a==='sfRec'?'おすすめの始末にしました':'処理なしに戻しました');return}
  if(a==='straight'&&P)app.apply(()=>{const i=app.sel.i,n=P.pts.length;delete P.pts[i].ho;delete P.pts[(i+1)%n].hi;P.pts[i].smooth=P.pts[(i+1)%n].smooth=false;return true});
  if(a==='split'&&P)app.apply(()=>{G.splitAt(P,app.sel.i,.5);app.select({type:'point',p:P.id,i:app.sel.i+1});return true});
  if(a==='docSetup'){app.docSetup();return}if(a==='mszWin'){PS.togglePanel&&PS.togglePanel('msize');return}if(a==='openPrefs'){location.hash='#settings';return}if(a==='fitAll'){E.fit();E.render();return}
  if((a==='flipH'||a==='flipV')&&P){try{run(a==='flipH'?'flip':'flipv')}catch(er){toast(String(er))}}
  if(a==='mirror'&&P)app.apply(()=>{G.mirror(P);for(const m of app.st.seams)for(const x of [m.a,m.b])for(const q of G.parts(x))if(q.p===P.id&&!q.line){const f=q.from;q.from=q.to;q.to=f}return true});
  if((a==='dup'||a==='dupm')&&P)app.apply(()=>{const Q=JSON.parse(JSON.stringify(P));Q.id=G.uid('pc');G.reId(Q);(Q.lines||[]).forEach(l=>l.id=G.uid('l'));
    const b0=G.bbox(G.flat(P.pts));Q.ox=P.ox+b0.w+8;if(a==='dupm'){G.mirror(Q);const b1=G.bbox(G.flat(Q.pts));for(const p of [...Q.pts,...(Q.buttons||[]),...(Q.shapes||[]),...(Q.lines||[]).flatMap(l=>[l.a,l.b])])p.x+=b0.x0-b1.x0
      if(Q.slot==='armL')Q.slot='armR';else if(Q.slot==='armR')Q.slot='armL';else Q.shift=-(P.shift||0)}
    app.st.pieces.push(Q);app.select({type:'piece',p:Q.id});return true})});

/* ---------- ガイド：選んだパーツ・内部線・描いている途中の線をガイドにする／戻す ---------- */
function makeGuide(){const s=app.sel,pen=E.penPath();
  if(pen){app.apply(()=>{(app.st.guides||(app.st.guides=[])).push({id:G.uid('gd'),k:'path',lyr:PS.lyActive&&PS.lyActive()||undefined,pts:pen,closed:false});return true});E.cancel();toast('描いていた線をガイドにしました');return}
  const P=piece(s.p);
  /* 内部線・内部図形だけをガイドに（パーツはそのまま）。Shift で複数選んだものもまとめて */
  if((s.type==='line'||s.type==='ishape')&&P){const items=[];const seen=new Set();const push=(Q,t,id)=>{const k=t+id;if(seen.has(k))return;seen.add(k);items.push({Q,t,id})};
    if(s.type==='line'){const L=(P.lines||[]).find(l=>l.id===s.l);if(L){const grp=L.path&&app.tool!=='direct'?P.lines.filter(x=>x.path===L.path):[L];for(const x of grp)push(P,'l',x.id)}}else push(P,'s',s.s);
    for(const m of s.xtra||[]){const Q=piece(m.p);if(Q)push(Q,m.l?'l':'s',m.l||m.s)}
    const K=.5523;const shPath=(Sh,Q)=>{const x=Sh.x+Q.ox,y=Sh.y+Q.oy,w=Sh.w,h=Sh.h,cx=x+w/2,cy=y+h/2;if(Sh.k==='ell'){const rx=w/2,ry=h/2;return[{x:cx,y:cy-ry,hi:{x:-rx*K,y:0},ho:{x:rx*K,y:0},smooth:true},{x:cx+rx,y:cy,hi:{x:0,y:-ry*K},ho:{x:0,y:ry*K},smooth:true},{x:cx,y:cy+ry,hi:{x:rx*K,y:0},ho:{x:-rx*K,y:0},smooth:true},{x:cx-rx,y:cy,hi:{x:0,y:ry*K},ho:{x:0,y:-ry*K},smooth:true}]}
      if(Sh.k==='poly'){const n=Sh.n||6,o=[];for(let k=0;k<n;k++){const a=-Math.PI/2+k*2*Math.PI/n;o.push({x:cx+w/2*Math.cos(a),y:cy+h/2*Math.sin(a)})}return o}return[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}]};
    /* つながった線をまるごと選んでいる時は、1本のガイドにまとめる（輪になっていれば閉じた形） */const chain=R=>{const q=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)<1e-3,c=[R[0].a,R[0].b],rest=R.slice(1);for(let go=true;go&&rest.length;){go=false;for(let i=0;i<rest.length;i++){const l=rest[i],z=c[c.length-1];if(q(l.a,z))c.push(l.b);else if(q(l.b,z))c.push(l.a);else if(q(l.b,c[0]))c.unshift(l.a);else if(q(l.a,c[0]))c.unshift(l.b);else continue;rest.splice(i,1);go=true;break}}if(rest.length)return null;const cl=c.length>3&&q(c[0],c[c.length-1]);if(cl)c.pop();return{pts:c,cl}};
    let n=0;app.apply(()=>{const gs=app.st.guides||(app.st.guides=[]);for(const it of items){const Q=it.Q;if(it.t==='l'){const L=(Q.lines||[]).find(l=>l.id===it.id);if(!L)continue;
        const R=L.path?Q.lines.filter(l=>l.path===L.path):[];if(R.length>1&&R.every(l=>items.some(x=>x.Q===Q&&x.id===l.id))){const c=chain(R);if(c){const o=JSON.parse(JSON.stringify(L));gs.push({id:G.uid('gd'),k:'path',lyr:L.lyr||Q.lyr,pts:c.pts.map(p=>({x:+(p.x+Q.ox).toFixed(3),y:+(p.y+Q.oy).toFixed(3)})),closed:c.cl,from:{t:'line',p:Q.id,o}});Q.lines=Q.lines.filter(l=>!R.includes(l));n++;continue}}
        gs.push({id:G.uid('gd'),k:'path',lyr:L.lyr||Q.lyr,pts:[{x:L.a.x+Q.ox,y:L.a.y+Q.oy},{x:L.b.x+Q.ox,y:L.b.y+Q.oy}],closed:false,from:{t:'line',p:Q.id,o:JSON.parse(JSON.stringify(L))}});Q.lines=Q.lines.filter(l=>l!==L);n++}
        else{const Sh=(Q.shapes||[]).find(x=>x.id===it.id);if(!Sh)continue;gs.push({id:G.uid('gd'),k:'path',lyr:Sh.lyr||Q.lyr,pts:shPath(Sh,Q),closed:true,from:{t:'shape',p:Q.id,o:JSON.parse(JSON.stringify(Sh))}});Q.shapes=Q.shapes.filter(x=>x!==Sh);n++}}app.sel={type:null};return n>0});
    toast(`${n}本の線をガイドにしました（パーツはそのまま）`);return}
  if(s.type==='line'&&P){const L=(P.lines||[]).find(l=>l.id===s.l);if(!L)return;app.apply(()=>{(app.st.guides||(app.st.guides=[])).push({id:G.uid('gd'),k:'path',lyr:P.lyr,pts:[{x:L.a.x+P.ox,y:L.a.y+P.oy},{x:L.b.x+P.ox,y:L.b.y+P.oy}],closed:false,from:{t:'line',p:P.id,o:JSON.parse(JSON.stringify(L))}});P.lines=P.lines.filter(l=>l!==L);app.sel={type:null};return true});toast('内部線をガイドにしました');return}
  if(P){app.apply(()=>{(app.st.guides||(app.st.guides=[])).push({id:G.uid('gd'),k:'path',lyr:P.lyr,pts:P.pts.map(p=>({...p,x:p.x+P.ox,y:p.y+P.oy})),closed:!P.open,from:{t:'piece',o:(()=>{const o=JSON.parse(JSON.stringify(P));delete o.pts;return o})()}});app.st.pieces=app.st.pieces.filter(q=>q!==P);app.st.seams=app.st.seams.filter(m=>![m.a,m.b].some(x=>G.parts(x).some(q=>q.p===P.id)));app.sel={type:null};return true});toast('ガイドにしました（Ctrl/⌘+Alt+5 で戻す）');return}
  toast('ガイドにしたいパーツか線を選んでください')}
/* ガイドを解除（イラレと同じ：ガイドを元の線に戻す）。mode: auto＝元の物（内部線から作ったら内部線、パーツならパーツ）／line＝下のパーツの内部線にする／piece＝パーツ（開いた線は線のパス） */
function releaseGuide(mode){mode=mode||'auto';const gs=app.st.guides||[],ids=E.mixGet?E.mixGet(app.sel).D:(app.sel.type==='guide'?[app.sel.g]:[]);const sel=ids.length?gs.filter(g=>ids.includes(g.id)):gs.filter(g=>g.k==='path');if(!sel.length){toast('戻せるガイドがありません');return}
  const solids=()=>app.st.pieces.filter(P=>!P.hidden&&P.kind!=='line'&&P.pts&&P.pts.length>=3);
  const hostAt=(x,y)=>{const L=solids();for(let k=L.length-1;k>=0;k--){const P=L[k];if(G.inside(G.flat(P.pts),x-P.ox,y-P.oy))return P}return null};
  const vinf=g=>{const v=E.view,R=(v.w+v.h)*4;if(g.k==='h')return[{x:v.x-R,y:g.pos},{x:v.x+v.w+R,y:g.pos}];if(g.k==='v')return[{x:g.pos,y:v.y-R},{x:g.pos,y:v.y+v.h+R}];const a=(g.ang||0)*Math.PI/180;return[{x:g.x-Math.cos(a)*R,y:g.y-Math.sin(a)*R},{x:g.x+Math.cos(a)*R,y:g.y+Math.sin(a)*R}]};
  /* 線分をパーツの形で切って、中に入っている所だけ返す */
  const clip=(a,b,P)=>{const F=G.flat(P.pts).map(p=>({x:p.x+P.ox,y:p.y+P.oy})),ts=[0,1];for(let i=0;i<F.length;i++){const c=F[i],d=F[(i+1)%F.length],r={x:b.x-a.x,y:b.y-a.y},q={x:d.x-c.x,y:d.y-c.y},den=r.x*q.y-r.y*q.x;if(Math.abs(den)<1e-12)continue;const t=((c.x-a.x)*q.y-(c.y-a.y)*q.x)/den,u=((c.x-a.x)*r.y-(c.y-a.y)*r.x)/den;if(t>0&&t<1&&u>=0&&u<=1)ts.push(t)}ts.sort((x,y)=>x-y);const out=[];for(let i=0;i<ts.length-1;i++){const t0=ts[i],t1=ts[i+1];if(t1-t0<1e-6)continue;const tm=(t0+t1)/2,m={x:a.x+(b.x-a.x)*tm,y:a.y+(b.y-a.y)*tm};if(G.inside(F,m.x,m.y))out.push([{x:a.x+(b.x-a.x)*t0,y:a.y+(b.y-a.y)*t0},{x:a.x+(b.x-a.x)*t1,y:a.y+(b.y-a.y)*t1}])}return out};
  const addLines=(P,segs,o,lyr)=>{if(!segs.length)return 0;P.lines=P.lines||[];const pid=segs.length>1?G.uid('lp'):null;for(const[a,b]of segs){const L={...(o||{}),id:G.uid('l'),a:{x:+(a.x-P.ox).toFixed(3),y:+(a.y-P.oy).toFixed(3)},b:{x:+(b.x-P.ox).toFixed(3),y:+(b.y-P.oy).toFixed(3)}};delete L.path;if(pid)L.path=pid;if(lyr&&lyr!==P.lyr)L.lyr=lyr;else delete L.lyr;P.lines.push(L)}return segs.length};
  const toPiece=(g,asLine)=>{const F=g.pts;if(!F||F.length<2)return 0;const b=G.bbox(G.flat(F,!g.closed)),o=!asLine&&g.from&&g.from.t==='piece'?g.from.o:null;let P;if(!asLine&&g.closed&&F.length>=3){P=PS.newPiece(o?o.name:'パーツ'+(app.st.pieces.length+1),[],{ox:b.x0,oy:b.y0,color:'#5a7b8a',top:1.45});if(o){for(const k in o)if(!['id','ox','oy','pts'].includes(k))P[k]=JSON.parse(JSON.stringify(o[k]))}}else{P=PS.newPiece(o?o.name:'線',[],{kind:'line',fabric:null,color:'none',ox:b.x0,oy:b.y0});delete P.lines;if(!(asLine&&g.closed&&F.length>=3))P.open=true}
    P.ox=b.x0;P.oy=b.y0;P.lyr=g.lyr||P.lyr;P.pts=F.map(p=>{const q=G.P(p.x-b.x0,p.y-b.y0);if(p.hi)q.hi=p.hi;if(p.ho)q.ho=p.ho;if(p.smooth)q.smooth=true;return q});app.st.pieces.push(P);return 1};
  let nP=0,nL=0,miss=0;
  app.apply(()=>{for(const g of sel){const fr=g.from||{},inf=g.k==='h'||g.k==='v'||g.k==='a';
      if(mode==='auto'&&fr.t==='line'&&!inf&&g.pts&&g.pts.length===2){const P=piece(fr.p)||hostAt((g.pts[0].x+g.pts[1].x)/2,(g.pts[0].y+g.pts[1].y)/2);if(P){nL+=addLines(P,[[g.pts[0],g.pts[1]]],fr.o,g.lyr);continue}}
      if(mode==='auto'&&fr.t==='shape'&&!inf&&g.pts){const P=piece(fr.p);if(P){const b=G.bbox(G.flat(g.pts));const Sh={...fr.o,id:G.uid('sh'),x:+(b.x0-P.ox).toFixed(3),y:+(b.y0-P.oy).toFixed(3),w:+b.w.toFixed(3),h:+b.h.toFixed(3)};if(g.lyr&&g.lyr!==P.lyr)Sh.lyr=g.lyr;else delete Sh.lyr;(P.shapes||(P.shapes=[])).push(Sh);nL++;continue}}
      const wantLine=mode==='line'||(mode==='auto'&&(inf||fr.t==='line'||(!g.closed&&!(fr.t==='piece'))));
      if(wantLine){let segs=[];if(inf){const[a,b]=vinf(g);let k=0;for(const P of solids()){const c=clip(a,b,P);if(c.length){nL+=addLines(P,c,null,g.lyr);k++}}if(!k)miss++;continue}
        const F=G.flat(g.pts,!g.closed);for(let i=0;i<F.length-1;i++)segs.push([F[i],F[i+1]]);if(g.closed&&F.length>2)segs.push([F[F.length-1],F[0]]);
        /* 辺ごとに、真ん中か端が乗っているパーツの内部線にする。どのパーツにも乗っていない所は消さずに「線（パス）」として残す */
        const byHost=new Map(),orphan=[];for(const sg of segs){const m={x:(sg[0].x+sg[1].x)/2,y:(sg[0].y+sg[1].y)/2},P=hostAt(m.x,m.y)||hostAt(sg[0].x,sg[0].y)||hostAt(sg[1].x,sg[1].y);if(!P){orphan.push(sg);continue}if(!byHost.has(P))byHost.set(P,[]);byHost.get(P).push(sg)}
        for(const[P,L]of byHost)nL+=addLines(P,L,fr.t==='line'?fr.o:null,g.lyr);
        /* どのパーツにも乗っていない所：内部線に変換なら「線（パス）」に（形・カーブはそのまま。閉じた形は閉じた線）。つながっている辺は1本の線にまとめる */if(orphan.length){if(orphan.length===segs.length){nL+=toPiece({...g,from:null},true)}else{const runs=[];for(const sg of orphan){const R=runs[runs.length-1];if(R&&Math.hypot(R[R.length-1].x-sg[0].x,R[R.length-1].y-sg[0].y)<1e-6)R.push(sg[1]);else runs.push([sg[0],sg[1]])}if(runs.length>1){const A=runs[0],Z=runs[runs.length-1];if(Math.hypot(Z[Z.length-1].x-A[0].x,Z[Z.length-1].y-A[0].y)<1e-6){runs[0]=Z.concat(A.slice(1));runs.pop()}}for(const R of runs)nL+=toPiece({k:'path',pts:R.map(q=>({x:q.x,y:q.y})),closed:false,lyr:g.lyr},true)}}
        continue}
      if(inf){miss++;continue}nP+=toPiece(g)}
    const gone=new Set(sel.filter(g=>!(miss&&(g.k==='h'||g.k==='v'||g.k==='a')&&mode!=='piece')).map(g=>g.id));app.st.guides=gs.filter(g=>!gone.has(g.id)||false);app.sel={type:null};return true});
  toast([nL?`内部線 ${nL} 本`:'',nP?`パーツ・線 ${nP} 個`:''].filter(Boolean).join('と')+(nL||nP?'に戻しました':'ガイドを解除しました')+(miss?`（パーツに重なっていないガイド ${miss} 本はそのまま）`:''))}
app.makeGuide=makeGuide;app.releaseGuide=releaseGuide;
/* 変換（どの向きにも）：パーツ・内部線・内部図形・ガイドを ガイド／内部線／パーツ に変える。1回の ⌘Z で戻る */
app.convertSel=to=>{const s=app.sel;if(!s||!s.type){toast('変換するものを選んでください');return}const M=E.mixGet?E.mixGet(s):{P:[],K:[],D:[]};const n0=undo.length;
  if(s.type==='guide'&&!M.P.length&&!M.K.length){if(to==='guide')return;releaseGuide(to==='line'?'line':'piece');return}
  if(to==='guide'){makeGuide();return}
  const before=new Set((app.st.guides||[]).map(g=>g.id));makeGuide();const nu=(app.st.guides||[]).filter(g=>!before.has(g.id)).map(g=>g.id);if(!nu.length)return;
  app.sel=E.mixMake?E.mixMake({P:[],K:[],D:nu}):{type:'guide',g:nu[0],more:nu.slice(1)};releaseGuide(to==='line'?'line':'piece');
  /* 途中のガイドの段階は ⌘Z の履歴に残さない */if(undo.length>n0+1)undo.splice(n0+1,undo.length-n0-1)};

/* ---------- 右クリックメニュー（2D・3D共通） ---------- */
/* ---------- 接続：別のパーツと一緒に編集する ---------- */
app.startConnect=(pid,mode)=>{app.connecting={from:pid,mode};app.hint(mode==='conn'?'接続：一緒に編集するパーツをクリック（Escでやめる）':'形の連動：相手をクリック（相手がこのパーツと同じ形になります・Escでやめる）');E.render()};
app.connectPieces=(a,b,mode)=>{const A=piece(a),B=piece(b);if(!A||!B||A===B)return;
  if(mode==='conn'){app.apply(()=>{const g=A.conn||B.conn||G.uid('cn');for(const Q of app.st.pieces)if(Q.conn&&(Q.conn===A.conn||Q.conn===B.conn))Q.conn=g;A.conn=B.conn=g;app.select({type:'piece',p:A.id});return true});
    toast(`「${A.name}」と「${B.name}」を接続しました：編集も移動も一緒になります`);return}
  app.apply(()=>{const g=G.uid('lk');for(const Q of app.st.pieces)if(Q!==A&&Q!==B&&(Q.link===A.link||Q.link===B.link)){delete Q.link;delete Q.lmap;delete Q.lsame}
    A.link=B.link=g;A.mir=false;B.mir=mode==='mir';if(mode==='same'){A.lsame=B.lsame=true}else{delete A.lsame;delete B.lsame}
    A.lmap={};B.lmap={};G.linkSync(A,B);for(const k in B.lmap)A.lmap[B.lmap[k]]=k;app.select({type:'piece',p:A.id});return true});
  toast(mode==='mir'?`「${B.name}」を「${A.name}」と左右対称に連動しました`:`「${B.name}」を「${A.name}」と同じ形で連動しました`)};
app.disconnect=pid=>{const P=piece(pid);if(!P||!P.conn)return;app.apply(()=>{const g=P.conn;delete P.conn;const rest=app.st.pieces.filter(Q=>Q.conn===g);if(rest.length<2)rest.forEach(Q=>delete Q.conn);return true});toast('接続を解除しました')};
app.panelAct=a=>panelAct(a);app.onPanel=(e,f)=>onPanel(e,f);
const panelAct=a=>{const b=document.createElement('button');b.dataset.a=a;b.hidden=true;$('#panel').appendChild(b);b.click();b.remove()};
/* 右クリックの操作をメニューを出さずに実行／一覧を取る（セグメントツールのパネルにまとめるため） */
app.ctxItems=(pid,eidx,ex)=>{const sv=app.select,n0=new Set(document.querySelectorAll('.ctx'));app.select=()=>{};let out=[];try{ctxMenu(-9999,-9999,pid,null,eidx,false,{...(ex||{}),_probe:1});const m=[...document.querySelectorAll('.ctx')].find(x=>!n0.has(x));if(m){out=[...m.querySelectorAll('button[data-c]')].map(b=>({c:b.dataset.c,l:b.textContent}));m.remove()}}finally{app.select=sv}return out};
app.ctxRun=(c,pid,eidx,ex)=>{ctxMenu(-9999,-9999,pid,null,eidx,false,ex||{});const m=document.querySelector('.ctx');if(!m)return false;m.style.visibility='hidden';const b=m.querySelector(`button[data-c="${c}"]`);if(!b){m.remove();return false}b.click();if(m.isConnected)m.remove();return true};
const SEGOPS=[['長さ・分割',['eLen','eFitLen','eMatch','eDiv','eSplitLen','eMid']],['形',['eStraight','eSmooth','eFlip','eBulge','eSlide','ePerpP','ePerpN']],['角',['eFil','eCham']],['線を引く',['ePerpL','eTanL','eToLine']],['縫製',['saE','stopE']],['この辺からパーツを作る',Object.keys(PS.edgegen.KINDS).map(k=>'mk:'+k)],['ダーツ',['dMove','dSplit','dGather','dTuck','dStyle','dCapA','dCapB','dCapOff']]];
const LINEOPS=[['長さ・分割',['lLen','lDiv','lSplitLen','lMid']],['のばす・切る',['lEdge','lExt','lMark']],['その他',['lRev','lOff','lDup','l3d']]];
const SEGL={...Object.fromEntries(Object.entries(PS.edgegen.KINDS).map(([k,n])=>['mk:'+k,n+'…'])),eLen:'長さを変更…',eFitLen:'曲線の長さを指定（端は動かさない）…',eMatch:'ほかの辺と同じ長さにする（次にクリック）',eDiv:'等分割…',eSplitLen:'始点からの長さで分割…',eMid:'中点に点を追加',eStraight:'直線にする',eSmooth:'なめらかなカーブにする',eFlip:'カーブを反転',eBulge:'カーブのふくらみ…（長さはそのまま）',eSlide:'平行移動（となりの線に沿って）…',ePerpP:'前の辺と直角にする',ePerpN:'次の辺と直角にする',eFil:'角を丸める…',eCham:'角を面取り…',ePerpL:'垂線を引く…',eTanL:'接線を引く…',eToLine:'内部線としてコピー（オフセット）…',saE:'この辺の縫い代…',stopE:'ストップ位置にする／外す',dMove:'ダーツを移動（次にクリックした辺へ）',dSplit:'ダーツを分散…',dGather:'ギャザーに変える',dTuck:'タックに変える',dStyle:'切り替え線に変える',dCapA:'ダーツ山（1本目の側へ）',dCapB:'ダーツ山（2本目の側へ）',dCapOff:'ダーツ山をなくす',lLen:'長さを変更…',lDiv:'等分割…',lSplitLen:'始点からの長さで分割…',lMid:'中点で分割',lEdge:'外周まで伸ばす／はみ出しを切る',lExt:'近くの線まで伸ばす',lMark:'外周との交点に点を追加',lRev:'向きを反転',lOff:'平行にコピー…',lDup:'複製',l3d:'3Dに反映する／しない'};
/* パネルを描くたびに右クリックメニューを作ると重い（ドラッグ中にカクつく）ので、出す項目は表から決める */
app.segOpsHTML=(pid,eidx,lid)=>{const P=piece(pid);if(!P)return'';let D=null;if(!lid&&eidx!=null)try{D=G.dartOf(P,app.st.seams,P.pts[eidx].id)}catch(e){}const cap=D&&(P.dartCap||{})[D.ap];
  const by={};for(const [k,l] of Object.entries(SEGL)){if(lid?k[0]!=='l':k[0]==='l')continue;if(k[0]==='d'&&!D)continue;if(k==='dCapOff'&&!cap)continue;by[k]=(k==='dCapA'&&cap==='a'||k==='dCapB'&&cap==='b'?'✓ ':'')+l}let h='';
  for(const [t,cs] of (lid?LINEOPS:SEGOPS)){const b=cs.filter(c=>by[c]).map(c=>`<button class="btn segop" data-cx="${c}" title="${esc(by[c])}">${esc(by[c].replace(/（[^）]*）$/,'').replace(/…$/,'…'))}</button>`).join('');if(b)h+=`<div class="segg"><div class="segt">${t}</div><div class="btns segb">${b}</div></div>`}
  return h?`<h3>${lid?'内部線の操作':'セグメント（この辺の操作）'}</h3>${lid?'':'<p class="note">「近い方の角」「ここから」はコントロールバーの基準点で決まります。</p>'}`+h:''};
document.addEventListener('click',e=>{const b=e.target.closest('#panel [data-cx]');if(!b)return;const s=app.sel;if(s.type==='edge'){const pv=app.opt.segPivot||'a',t=pv==='b'?.98:pv==='m'?.5:.02;app.ctxRun(b.dataset.cx,s.p,s.i,{t})}else if(s.type==='line')app.ctxRun(b.dataset.cx,s.p,null,{il:s.l})});
/* テキスト／ラベル：スタイル・紐付け・自動ラベル・表示切り替え */
app.txFind=id=>(app.st.texts||[]).find(t=>t.id===id);
app.txLink=(T,P)=>{if(!T)return;if(P){const a=E.txAbs(T);T.p=P.id;T.ox0=P.ox;T.oy0=P.oy;T.x=a.x;T.y=a.y}else{const a=E.txAbs(T);delete T.p;delete T.ox0;delete T.oy0;T.x=+a.x.toFixed(2);T.y=+a.y.toFixed(2)}};
app.txUnder=T=>{const a=E.txAbs(T);let best=null,bd=1e9;for(const P of app.st.pieces){if(P.hidden)continue;const b=G.bbox(P.pts.map(p=>({x:p.x+P.ox,y:p.y+P.oy})));const cx=Math.max(b.x0,Math.min(b.x1,a.x)),cy=Math.max(b.y0,Math.min(b.y1,a.y)),d=Math.hypot(a.x-cx,a.y-cy);if(d<bd){bd=d;best=P}}return best};
app.txStyleDlg=id=>{const T=app.txFind(id);if(!T)return;const F={'':'ゴシック',serif:'明朝',round:'丸ゴシック',mono:'等幅'};
  app.dialog('フォント・スタイル',[['t','文字',T.t||''],['f','フォント',T.f||'',F],['s','サイズ (cm)',T.s||2],['c','色 (#rrggbb)',T.c||'#ffd84d'],['b','太さ',String(T.b||''),{'':'標準','600':'中太','700':'太字','900':'極太'}],['i','斜体',T.i?'1':'',{'':'なし','1':'斜体'}],['al','揃え',T.al||'start',{start:'左',middle:'中央',end:'右'}],['w','エリア幅 (cm)　0＝自動',T.w||0]],v=>{app.apply(()=>{const t=app.txFind(id);if(!t)return false;t.t=v.t;if(v.f)t.f=v.f;else delete t.f;t.s=Math.max(.2,v.s||2);if(/^#[0-9a-f]{3,8}$/i.test(v.c))t.c=v.c;if(v.b)t.b=v.b;else delete t.b;if(v.i)t.i=1;else delete t.i;t.al=v.al;if(v.w>0)t.w=v.w;else delete t.w;if(!window.__noToast){app.opt.memoF=t.f||'';app.opt.memoB=t.b||'';app.opt.memoI=t.i||0;app.opt.memoS=t.s;app.opt.memoC=t.c;store.set('opt',app.opt)}return true})},{any:true})};
app.autoLabels=(o)=>{o=o||{};const L=app.st.texts||(app.st.texts=[]);let n=0;
  /* 前に自動で置いたラベルは置き直す */app.st.texts=L.filter(t=>!t.auto);const T=app.st.texts;
  for(const P of app.st.pieces){if(P.hidden||P.kind==='line')continue;const b=G.bbox(P.pts),cx=b.cx+P.ox,cy=b.cy+P.oy,sz=Math.max(1,Math.min(3,b.w/12));
    const add=(t,x,y,s,c,k)=>{T.push({id:G.uid('tx'),x:+x.toFixed(2),y:+y.toFixed(2),t,s:+s.toFixed(2),c,al:'middle',p:P.id,ox0:P.ox,oy0:P.oy,auto:k});n++};
    if(o.name!==false)add(P.name||'パーツ',cx,cy-b.h*.22,sz,'#222222','name');
    if(o.sa!==false&&(P.sa||P.saE)){const sa=P.sa||0;add(`縫い代 ${(+sa).toFixed(1)} cm`,cx,cy-b.h*.22+sz*1.3,sz*.55,'#1e6fd9','sa');
      if(P.saE)for(const [ei,w] of Object.entries(P.saE)){const i=+ei;if(w==null||Math.abs(w-sa)<.01)continue;let F=null;try{F=G.frameAt(P,i,.5)}catch(e){}if(!F)continue;add(`${(+w).toFixed(1)}`,F.M.x+P.ox+F.N.x*1.5,F.M.y+P.oy+F.N.y*1.5+.3,sz*.45,'#1e6fd9','sa')}}
    if(o.notch!==false)(P.notches||[]).forEach((N,k)=>{const q=G.atDist(P,N.a,N.d);if(!q)return;add(String(k+1),q.x+P.ox+(q.nx||0)*1.6,q.y+P.oy+(q.ny||0)*1.6+.35,Math.max(.6,sz*.4),'#e66a00','notch')})}
  return n};
app.autoLblDlg=()=>app.dialog('ラベルを自動配置',[['name','パーツ名','1',{'1':'入れる','':'入れない'}],['notch','合印の番号','1',{'1':'入れる','':'入れない'}],['sa','縫い代の値','1',{'1':'入れる','':'入れない'}]],v=>{app.apply(()=>{const n=app.autoLabels({name:!!v.name,notch:!!v.notch,sa:!!v.sa});if(!window.__noToast)toast(`ラベルを ${n} 個置きました（パーツと一緒に動きます）`);return true})},{any:true});
app.txCmd=(c,id,v)=>{const T=app.txFind(id);const ap=fn=>app.apply(()=>{const r=fn();return r===false?false:true});
  if(c==='autoLbl')return app.autoLblDlg();
  if(c==='txHideAll'){app.opt.txtHide=!app.opt.txtHide;store.set('opt',app.opt);E.render();toast(app.opt.txtHide?'ラベル・テキストを隠しました':'ラベル・テキストを表示しました');return}
  if(!T)return;
  if(c==='txEdit')return E.memoEdit(T,false);
  if(c==='txSty')return app.txStyleDlg(id);
  if(c==='txB')return ap(()=>{if(T.b)delete T.b;else T.b='700'});
  if(c==='txI')return ap(()=>{if(T.i)delete T.i;else T.i=1});
  if(c==='txFont'){const f=v||'';ap(()=>{if(f)T.ff=f;else delete T.ff;const L=(PS.text.fonts()||{})[f];if(L&&L.length)T.fst=L.find(x=>/^(regular|roman|book|w3|medium)$/i.test(x))||L[0];else delete T.fst});if(f){const R=(app.opt.txFontsRecent||[]).filter(x=>x!==f);R.unshift(f);app.opt.txFontsRecent=R.slice(0,6);store.set('opt',app.opt)}PS.text.remember(T);return}
  if(c==='txSz'){ap(()=>{T.s=+v*PS.text.PT});PS.text.remember(T);return}
  if(c==='txOl')return PS.text.outline(T);
  if(c==='txV')return ap(()=>{if(T.v)delete T.v;else T.v=1});
  if(c==='txFront'||c==='txBack')return ap(()=>{const L=app.st.texts;L.splice(L.indexOf(T),1);if(c==='txFront')L.push(T);else L.unshift(T)});
  if(c==='txUp')return ap(()=>{T.s=+((T.s||2)*1.2).toFixed(2)});
  if(c==='txDn')return ap(()=>{T.s=+Math.max(.2,(T.s||2)/1.2).toFixed(2)});
  if(c==='txLink'){const P=app.txUnder(T);if(!P){toast('紐付けるパーツがありません');return}ap(()=>app.txLink(T,P));toast(`「${P.name}」に紐付けました。一緒に動きます`);return}
  if(c==='txUnlink')return ap(()=>app.txLink(T,null));
  if(c==='txCopy'){app.select({type:'text',t:T.id});clipTake(false);toast('テキストをコピーしました');return}
  if(c==='txDup'){let N;ap(()=>{N={...T,id:G.uid('tx'),x:T.x+1,y:T.y+1};delete N.auto;app.st.texts.push(N)});if(N)app.select({type:'text',t:N.id});return}
  if(c==='txDel'){ap(()=>{app.st.texts=app.st.texts.filter(x=>x.id!==id)});app.select({type:null});return}};
function ctxMenu(x,y,pid,gid,eidx,in3,ex){ex=ex||{};if(!ex._probe)document.querySelectorAll('.ctx').forEach(m=>m.remove());let P=piece(pid);const m=document.createElement('div');m.className='ctx';m.setAttribute('role','menu');
  const it=(k,l,key)=>`<button data-c="${k}" role="menuitem">${l}${key?`<kbd>${PS.keys&&PS.keys.pretty?PS.keys.pretty(key):key}</kbd>`:''}</button>`,hr='<hr>';let h='';
  /* 長い項目はたたんでおき、見出しをクリックすると開く */
  const grp=(t,body)=>body?`<details class="cgrp"><summary>${t}</summary><div class="cgb">${body}</div></details>`:'';
  const others=P?app.st.pieces.filter(q=>q!==P&&!q.hidden):[];
  const fabs=P?`<div class="cfab">${Object.entries(C.FAB).filter(([k])=>['cotton','linen','silk','chiffon','satin','wool','denim','knit','rib','fleece','leather','nylon'].includes(k)||k===P.fabric).map(([k,f])=>`<button data-c="fab" data-f="${k}" class="${P.fabric===k?'on':''}">${esc(f.name.replace(/（.*?）/,''))}</button>`).join('')}</div>`:'';
  /* 選んだアンカー・辺・カーブ・内部線の連動（右クリックの項目） */const lkIt=()=>{const I=E.lkInfo?E.lkInfo(app._lkSel):{n:0};return(I.n>=2?it('aLink',`同じ動きで連動（選んだ${I.n}${I.u}）`)+it('aLinkM',`左右反転で連動（選んだ${I.n}${I.u}）`):'')+(I.on?it('aUnlink','動きの連動を解除'):'')};
  if(!ex._probe)app._lkSel=app.sel;
  const flatAllIt=()=>(app.st.pieces.some(q=>!q.flat3)?it('flatAll','すべてのパーツを平面にする'):'')+(app.st.pieces.some(q=>q.flat3)?it('flatOff','すべてのパーツを着せる'):'');
  if(P&&in3){if(app.sel.p!==P.id)app.select({type:'piece',p:P.id});
    /* マーベラスの3Dパターンの右クリックと同じ並び */
    h+=`<div class="ch">${esc(P.name)}</div>`
      +it('selAll','すべてを選択','⌘A')+it('hide3','パターンを隠す（3D）','⇧Q')+(app.st.pieces.some(q=>q.hidden||q.hide3)?it('showAll','すべて表示'):'')+hr
      +it('freeze',P.frozen?'フリーズを解除':'フリーズ（形を固定）','⌘K')+it('simoff',P.simOff?'有効化':'無効化（計算から外す）','⌘J')+it('strong',P.strong?'強化を解除':'強化（形を保つ）','⌘H')+hr
      +it('flatOne',P.flat3?'着せる（体に巻く）':'平らにする（平面に広げる）')+flatAllIt()+it('re3d','3D配置をリセット（このパターン）','⌘F')+it('flat3','形をリセット（平らに戻す）')+hr
      +grp('重ね着：上に重ねる',others.length?`<div class="cfab">${others.slice(0,12).map(q=>`<button data-c="sup" data-q="${q.id}">${esc(q.name)}</button>`).join('')}</div>`:'')+it('front','レイヤーを上へ（外側）','⌘[')+it('back','レイヤーを下へ（内側）','⌘]')+it('flipN',P.inside?'表裏を元に戻す':'表裏を反転（法線の反転）')+hr
      +it('mv3','移動・回転（ギズモ）')+it('arr3','配置点で置く','A')+grp('内部線で折る',(P.lines||[]).length?`<div class="cfab">${P.lines.map((L,k)=>`<button data-c="fold" data-l="${L.id}">線${k+1}</button>`).join('')}</div>`:'')+hr
      +it('dup3','複製','⌘D')+(P.link?'':it('link','対称パターンとして複製（左右連動）'))+it('mirror','左右反転','⌘G')+hr
      +(PS.marks&&G.grainOn(P)?grp('地の目',PS.marks.grainMenu(P,it)):'')+(PS.roles?PS.roles.menuHTML(it,grp,P):'')+grp('生地',fabs)+it('ydSel',(app.sel.multi||[]).length?`選んだパターン（${1+(app.sel.multi||[]).length}枚）の用尺…`:'このパターンの用尺…')+grp('配置のリセット',it('resim','着せ直す','⇧R')+it('autoArr','服を再配置（名前から体に置き直して着せる）'))+hr
      +it('del','削除','Del')}
  else if(P&&ex.gn){/* 地の目の線を右クリック：地の目だけのメニュー */if(app.sel.p!==P.id)app.select({type:'piece',p:P.id});h+=`<div class="ch">地の目（${esc(P.name)}）</div>`+PS.marks.grainMenu(P,it)+hr+it('aPiece',`パーツ全体のメニュー（${esc(P.name)}）`)}
  else if(P&&ex.il)h+=PS.lmenu.line(P,ex.il,ex,it,grp,hr,lkIt);
  else if(P&&ex.pt!=null){/* イラレと同じ：A でアンカーを右クリック → そのアンカー（選んだアンカー）だけのメニュー */const S=app.sel,AL=S.type==='point'?[{p:S.p,i:S.i},...(S.more||[])]:[{p:P.id,i:ex.pt}],n=AL.length,p=P.pts[ex.pt]||{},np=P.pts.length,op=P.open||G.isLine(P),ends=AL.filter(a=>{const Q=piece(a.p);return Q&&(Q.open||G.isLine(Q))&&(a.i===0||a.i===Q.pts.length-1)}),hasNx=!op||ex.pt<np-1,hasPv=!op||ex.pt>0;
    if(ex.hd&&p[ex.hd])h+=`<div class="ch">ハンドル</div>`+it('hDel','このハンドルを削除（片方だけ）')+hr;
    h+=`<div class="ch">アンカー（${n}個）</div>`+it('aDel','アンカーポイントを削除','Del')+it('aMove','移動…（選んだアンカーだけ）','⇧⌘M')+(n>=2?it('aJoinPts',ends.length===2?'連結（2つの端点をつなぐ）':'連結（選んだ点の辺どうしをつないで合体）','⌘J')+(n===2?it('aAvg','平均（2点を同じ位置に重ねる）','⌥⌘J'):''):'')+hr+lkIt()+hr
      +grp('分割',(hasNx?it('aDivN','次の辺を等分割…'):'')+(hasPv?it('aDivP','前の辺を等分割…'):'')+(hasNx?it('aAdd','次の辺の真ん中に点を追加'):'')+(hasNx?it('aSplitLen','次の辺を長さで分割…'):''))
      +grp('アンカーの種類',it('aSmooth','スムーズポイントにする')+it('aCorner','コーナーポイントにする')+(p.hi||p.ho?it('aCut','ハンドルを切断（左右を別々に動かす）'):'')+((p.hi||p.ho)&&p.smooth===false?it('aJoin','ハンドルをつなぐ（一直線にそろえる）'):'')+(p.hi||p.ho?it('aReset','ハンドルをリセット（直線に戻す）'):'')+it('aSegS','つながる線を直線にする')+it('aSegC','つながる線をカーブにする'))
      +(!op?grp('縫い代',PS.sacorner.menu(P,it,null,ex)+hr+it('aSaC','この角の縫い代…（形を選ぶ）')+it('aSaN','次の辺の縫い代…')):'')+hr+it('aPiece',`パーツ全体のメニュー（${esc(P.name)}）`)}
  else if(P&&ex.sa&&eidx!=null){/* 縫い代の線を右クリック：その辺の縫い代だけのメニュー */app._ctxEdge={p:P.id,i:eidx};const id=P.pts[eidx].id,w=(P.saE||{})[id]??(P.sa??1);if(app.sel.p!==P.id)app.select({type:'edge',p:P.id,i:eidx});
    h+=`<div class="ch">縫い代（この辺 ${w} cm）</div>`+it('sdW','この辺の縫い代を編集…（幅・角）')+PS.sacorner.menu(P,it,eidx,ex)+hr+it('saCA','縫い代の角を整える（直角・折り返し）…')+it('saC1','始点の角の処理…（直角にする辺を選ぶ）')+it('saC2','終点の角の処理…（直角にする辺を選ぶ）')+hr+it('sdAll',`この幅（${w} cm）を全辺に適用`)+it('saDlg',`パーツ全体の縫い代…（今 ${P.sa??1} cm）`)+it('sdDel','この辺の縫い代を削除')+hr+PS.edgegen.menuHTML(it,grp)+hr+it('aPiece',`パーツ全体のメニュー（${esc(P.name)}）`)}
  else if(P){const _eS=app.sel.type==='edge'&&[app.sel.p,...(app.sel.more||[]).map(m=>m.p)].includes(P.id);app._ctxEdge=eidx!=null?{p:P.id,i:eidx}:null;const _mS=app.sel.type==='piece'&&(app.sel.multi||[]).includes(P.id);/* イラレと同じ：Shift で複数選んでから右クリック → 選んだもの全部に効く（選び直さない） */if(app.sel.p!==P.id&&!_eS&&!_mS)app.select({type:'piece',p:P.id});const _nS=app.sel.type==='piece'?1+(app.sel.multi||[]).length:1;
    h+=`<div class="ch">${_nS>1?`${_nS}個のオブジェクト（全部に効きます）`:esc(P.name)}</div>`+(G.isLine(P)||P.open?it('mkPc','パーツにする')+hr:'')+(app.sel.type==='edge'&&_eS||app.sel.type==='point'?(l=>l?l+hr:'')(lkIt()):'')+(['measure','lentool','lenlab','arealab','dim'].includes(app.tool)?`<div class="ch sub">採寸</div>`+it('msPer',(app.st.labels||[]).some(x=>x.k==='per'&&x.p===P.id)?'周囲長・面積を非表示':'周囲長・面積を表示')+(app._lastMeas?it('msCopy',`計測値をコピー（${app._lastMeas}）`):'')+((app.st.labels||[]).some(x=>x.p===P.id||x.p2===P.id)?it('msDel','このパーツの計測ラベルを削除'):'')+(eidx!=null?it('eMatch','別のパーツの辺と同じ長さにする（次にクリック）'):'')+it('msLbl',app.opt.lblHide?'計測ラベル・寸法線を表示':'計測ラベル・寸法線を隠す')+it('msCmp',app.opt.cmpHide?'長さくらべを表示':'長さくらべを隠す')+'<hr>':'')+(app.st.grading?grp('グレーディング',(app.sel.type==='point'&&app.sel.p===P.id?it('grPt','このアンカーのグレード量をリセット'):'')+(app.sel.type==='point'&&app.sel.p===P.id?it('grPtCp','このアンカーのグレードをコピー')+(app._grPt?it('grPtPs','グレードを貼り付け（選んだ点）')+it('grPtPsX','左右反転して貼り付け（X を逆に）')+it('grPtPsY','上下反転して貼り付け（Y を逆に）'):'')+((app.sel.more||[]).filter(m=>m.p===P.id).length===1?it('grLerp','2点の間のアンカーのグレードを比例でならす'):''):'')+it('grAll','このパーツのグレードをリセット')+it('grCp','このパーツのグレードをコピー')+(app._grClip?it('grPs','コピーしたグレードを適用（選んだパーツ）'):'')+it('grRule2','グレードルール…')+it('grExp2','サイズ別に書き出し')):'')+(app.tool==='reflect'?`<div class="ch sub">反転</div>`+it('mirror','左右反転（垂直軸）')+it('flipv','上下反転（水平軸）')+it('dupm','左右反転してコピー')+it('fvCopy','上下反転してコピー')+it('tfRef','軸の角度を入力して反転…（コピーも可）')+(P.link?it('unlink','ミラー編集をオフ（連動を解除）'):it('link','ミラー編集をオン（左右対称で連動）'))+it('unfold',eidx!=null?'この辺で全身に展開':'半身から全身に展開')+'<hr>':'')+(app.tool==='scale'?`<div class="ch sub">拡大・縮小</div>`+it('sUni','縦横比を保って拡大・縮小…')+it('sH','横だけ拡大・縮小…')+it('sV','縦だけ拡大・縮小…')+it('sCopy','拡大・縮小してコピー…')+it('sSA',(app.opt.scaleSA?'✓ ':'')+'縫い代の幅も一緒に変える')+grp('基点',it('pvP','パーツの中心')+it('pvS','選択の中心')+it('pvO','原点（0, 0）'))+'<hr>':'')+(app.tool==='rotate'?`<div class="ch sub">回転</div>`+it('rCW','90° 回転（時計回り）')+it('rCCW','90° 回転（反時計回り）')+it('r180','180° 回転')+it('tfRot','角度を入力して回転…（コピーも可）')+it('rCopy','回転してコピー…')+grp('基点',it('pvP','パーツの中心')+it('pvS','選択の中心')+it('pvO','原点（0, 0）'))+'<hr>':'')+(['zoom','hand'].includes(app.tool)?`<div class="ch sub">表示</div>`+it('z100','100% 表示（実寸）','⌘1')+it('fit','全体フィット（全パーツ）','⌘0')+it('zSel','選択パーツにフィット','⇧⌘0')+it('z50','50% 表示')+it('z200','200% 表示')+'<hr>':'')+(app.sel.type==='notch'&&app.sel.p===P.id?(()=>{const N=(P.notches||[]).find(n=>n.id===app.sel.n);if(!N)return'';const NK=PS.draft?PS.draft.NK:{'':'I'};return `<div class="ch sub">合印（ノッチ）</div>`+it('ntDel','ノッチを削除','Del')+grp('ノッチの種類を変更',Object.entries(NK).map(([k,l])=>`<button data-c="ntK" data-nk="${k}" role="menuitem">${(N.k||'')===k?'✓ ':''}${l}</button>`).join(''))+it('ntPair','対応するノッチを2Dでハイライト')+(N.pair?'':it('ntMkPair','縫い合わせの相手に対のノッチを入れる'))+it('ntEdgeDel','この辺の全ノッチを削除')+'<hr>'})():'')+(app.tool==='satool'&&eidx!=null?(()=>{const id=P.pts[eidx].id,w=(P.saE||{})[id]??(P.sa??1);return `<div class="ch sub">縫い代（この辺 ${w} cm）</div>`+it('sdW','この辺の幅を入力…')+it('sdDel','この辺の縫い代を削除')+it('sdAll',`この幅（${w} cm）を全辺に適用`)+it('sdCor','角の処理を変える（近い方の角）…')+it('sdNotch','この辺の真ん中にノッチを追加')+'<hr>'})():'')+(app.tool==='knifef'?`<div class="ch sub">ナイフ</div>`+((app._knifeLast||[]).length?it('knSA','切ったパーツに縫い代を付ける…'):'')+it('undo','切断を取り消す','⌘Z')+'<hr>':'')+(app.tool==='scissors'?`<div class="ch sub">はさみ</div>`+(P.open||(app.sel.multi||[]).length?it('scSplit','2つのパーツとして分割（切り口を閉じる）'):'')+it('saDlg','縫い代を再設定…')+it('undo','元に戻す','⌘Z')+'<hr>':'')+(app.sel.type==='point'&&app.sel.p===P.id&&eidx==null?(()=>{const n=1+(app.sel.more||[]).length,p=P.pts[app.sel.i]||{};return `<div class="ch sub">アンカー（${n}個）</div>`+it('aDel','アンカーポイントを削除','Del')+it('aAdd','アンカーポイントを追加（次の線の真ん中）')+it('aSmooth','スムーズポイントにする')+it('aCorner','コーナーポイントにする')+((p.hi||p.ho)?it('aCut','ハンドルを切断（左右を別々に動かす）'):'')+((p.hi||p.ho)&&p.smooth===false?it('aJoin','ハンドルをつなぐ（一直線にそろえる）'):'')+((p.hi||p.ho)?it('aReset','ハンドルをリセット（直線に戻す）'):'')+it('aSegS','つながる線を直線にする')+it('aSegC','つながる線をカーブにする')+'<hr>'})():'')+(eidx!=null?`<div class="ch sub">この辺（${app.fmtEL(G.segLen(P,eidx))}）</div>`+(app.sel.type==='edge'&&(app.sel.more||[]).length===1&&app.sel.more[0].p!==app.sel.p?it('eJoin','連結（選んだ2辺をつないで1枚に合体）','⌘J'):'')+it('eLen','長さを変更…')+it('eDiv','等分割…（点を同じ間隔で足す）')+it('eSplitHere','ここに点を追加（分割）')+it('eSplitLen','始点からの長さで分割…')+it('eMid','中点に点を追加')+PS.edgegen.menuHTML(it,grp)+grp('形',it('eStraight','直線にする')+it('eSmooth','なめらかなカーブにする')+it('eFlip','カーブを反転')+it('eToLine','内部線としてコピー（オフセット）…'))+(()=>{const D=G.dartOf(P,app.st.seams,P.pts[eidx].id);if(!D)return'';const cap=(P.dartCap||{})[D.ap];return grp('ダーツ',it('dMove','ダーツを移動（次にクリックした辺へ）')+it('dSplit','ダーツを分散（2本に分ける）…')+it('dGather','ギャザーに変える')+it('dTuck','タックに変える')+it('dStyle','切り替え線に変える（ダーツ先から切り分け）')+hr+it('dCapA',(cap==='a'?'✓ ':'')+'ダーツ山を作る（1本目の足の側へ倒す）')+it('dCapB',(cap==='b'?'✓ ':'')+'ダーツ山を作る（2本目の足の側へ倒す）')+(cap?it('dCapOff','ダーツ山をなくす'):''))})()+grp('セグメント',it('eSlide','平行移動（となりの線に沿って）…')+it('ePerpP','前の辺と直角にする')+it('ePerpN','次の辺と直角にする')+it('eBulge',`カーブのふくらみ…（長さはそのまま・今 ${G.segBulge(P,eidx).toFixed(1)} cm）`)+it('eFitLen','曲線の長さを指定（端は動かさない）…')+it('eMatch','ほかの辺と同じ長さにする（次にクリック）')+it('ePerpL','ここから垂線を引く…')+it('eTanL','ここに接線を引く…')+it('eFil','近い方の角を丸める…')+it('eCham','近い方の角を面取り…'))+'<hr>'+it('saE',`この辺の縫い代…（今 ${((P.saE||{})[P.pts[eidx].id]??(P.sa??1))} cm）`,'E')+PS.sacorner.menu(P,it,eidx,ex)+it('stopE',(P.stopE||{})[P.pts[eidx].id]?'ストップ位置を外す':'この辺で止める（ずり落ちない）')+'<hr>':'')+it('dup','複製','⌘D')+it('dupm','左右反転コピー')+it('toPartLib','パーツライブラリに追加…')+(P.link?it('unlink',P.lsame?'形の連動を解除':'左右の連動を解除'):it('link','左右対称の連動コピー'))+hr
      +/* イラレと同じ：取り消し・やり直し → グループ → 変形 ▶ → 重ね順 ▶ → 選択 ▶ */it('undo','取り消し','⌘Z')+it('redo','やり直し','⇧⌘Z')+hr+(_nS===1&&!P.locked&&PS.join.gap(P,app.st.pieces,eidx)?it('jnGap','すき間をなくす（となりの辺にぴったり合わせる）')+hr:'')+(PS.draft.pjHas()?it('pjBk','くっつける前の元の位置に戻す')+hr:'')+((app.sel.multi||[]).length?it('grpMk','グループ','⌘G'):'')+(P.grp?it('grpUn','グループ解除','⇧⌘G'):'')+((app.sel.multi||[]).length?grp('複数のパーツ',it('join','連結（縫い目でつないで1枚に）','⌘J')+it('pf-union','合体')+it('pf-minus','前面で型抜き')+it('pf-intersect','交差')+it('pf-exclude','中マド')):'')
      +grp('変形',it('mirror','左右反転')+it('flipv','上下反転')+it('r90','90°回す')+it('r-90','-90°回す')+it('r180','180°回す')+it('rotT','回転ツールで回す','R')+it('offset','オフセット（パスをずらしたパーツを作る）…')+it('fillet','角を丸める…')+it('renum','部品番号を振り直す（左上から順に）')+hr+it('tfMove','移動…','Enter')+it('tfRot','回転…')+it('tfRef','リフレクト…')+it('tfScale','拡大・縮小…')+it('tfShear','シアー…')+it('tfIndiv','個別に変形…','⌘⌥⇧D'))
      +grp('重ね順・表示',it('front','前面へ（重ね順）')+it('back','背面へ（重ね順）')+it('lock',P.locked?'ロックを解除':'ロック（動かないように）')+it('hide','隠す（2D・3D）','⌘3')+it('hide3',P.hide3?'3Dに表示する':'3Dだけ隠す')+it('hideOth','ほかのパーツを隠す')+(app.st.pieces.some(q=>q.hidden||q.hide3)?it('showAll','隠したパーツをすべて表示','⌘⌥3'):''))
      +grp('選択',it('selAbove','前面のオブジェクト','⌘⌥]')+it('selBelow','背面のオブジェクト','⌘⌥[')+it('sameFill','共通：塗りの色')+it('sameKind','共通：種類（パーツ／線）')+it('sameFab','共通：生地')+it('selInv','選択範囲を反転'))
      +grp('接続・連動',it('conn','接続…（次にクリックしたパーツと）')+it('lnkS','形を連動…（同じ向き）')+it('lnkM','形を連動…（左右対称）')+(P.link?it('unlink',P.lsame?'形の連動を解除':'左右対称の連動を解除'):it('link','左右対称のパーツを作る'))+(P.conn?it('disc',`接続を解除（🔗${E.connLabel(P.conn)}）`):''))
      +grp('カラーラベル',`<div class="cfab">${CTAGS.map(([c,n])=>`<button data-c="ctag" data-tc="${c}" class="${(P.ctag||'')===c?'on':''}"><i style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${c||'transparent'};border:1px solid #888;margin-right:4px"></i>${n}</button>`).join('')}</div>`)
      +grp('パス',(P.open?it('pClose','パスを閉じる'):it('pOpen','パスを開く（最後の線を切る）'))+((P.exps||[]).length?it('exClr','展開線を消す（形はそのまま）'):'')+(P.open||G.isLine(P)?it('pCloseSA','縫い代を付けて閉じる（パーツにする）…'):''))+grp('パーツ',it('lblEd','ラベルを編集…','名前をダブルクリック')+it('pInfo','パーツ情報…')+it('ctrO','原点（0, 0）に中央を合わせる')+grp('対称',it('symLR','左右対称かチェック')+it('symTB','上下対称かチェック')+it('sym180','180°回転対称かチェック')+it('sym90','90°回転対称かチェック')+it('rotSym','回転対称に並べる…')+it('symClr','チェックの赤い表示を消す','Esc'))+it('saDlg',`縫い代を設定…（今 ${P.sa??1} cm）`)+it('dupm2','ミラー（左右反転コピー）')+it('unfold','半身から全身に展開')+((app.sel.multi||[]).length?(()=>{const ids=[P.id,...(app.sel.multi||[])];return (ids.length>1?it('parMk',`「${esc(P.name)}」を親にする（ほかを子に）`):'')+(P.parent?it('parUn',`親（${esc((piece(P.parent)||{}).name||'')}）から外す`):'')+(P.grp?it('grpIso','グループの中を編集（ダブルクリック）'):'')+it('ofSave','着せ替えセットに保存…')+((app.st.outfits||[]).length?it('ofDlg','着せ替えセットを開く…'):'')})()+it('grpMk','グループ','⌘G'):'')+(P.grp?it('grpUn','グループ解除','⇧⌘G'):''))
      +(PS.marks&&G.grainOn(P)?grp('地の目',PS.marks.grainMenu(P,it,eidx)):'')
      +(PS.roles&&!G.isLine(P)?PS.roles.menuHTML(it,grp,P):'')+grp('生地',fabs)+hr
      +(G.isLine(P)&&P.open&&_nS===1?app.cutMenu({p:P.id},it)+hr:'')+(G.isLine(P)?it('o3d',P.no3d?'3Dに反映する（折り・形に影響）':'3Dに反映しない（2Dだけの線）'):'')+it('sa',(P.sa||0)>0?'縫い代を外す':`縫い代 ${+((app.st.doc&&app.st.doc.saDef)??1)||1}cm を付ける`)+grp('変換',it('cvG','ガイドに変換','⌘5')+it('cvL','内部線に変換'))+it('del','削除','Del')}
  else if(gid)h+=PS.lmenu.guide(gid,ex,it,grp,hr);
  else if(in3)h+=it('selAll','すべてを選択','⌘A')+(app.st.pieces.some(q=>q.hidden||q.hide3)?it('showAll','すべて表示','⌘⌥3'):'')+(app.st.pieces.some(q=>q.frozen)?it('unfrAll','すべてのフリーズを解除'):'')+(app.st.pieces.some(q=>q.simOff)?it('actAll','すべて有効化'):'')+hr+flatAllIt()+it('autoArr','3D配置をリセット（名前から置き直す）')+it('resim','着せ直す','⇧R')+hr+(clip?it('paste','貼り付け','⌘V'):'')+it('avTog',app.opt.hideAv?'アバターを表示':'アバターを隠す','⇧A')+it('arrTog',app.opt.arrDots===false?'配置点を表示':'配置点を隠す','⇧F')
    /* マーベラスと同じ：ポーズの一覧・正投影カメラ（速さとカメラは下のシミュレーション▶・カメラ▶） */+hr+grp('ポーズ',Object.entries(POSES).map(([k,v])=>`<button data-c="pose3" data-v="${k}">${esc(v.name)}</button>`).join(''))
    +grp('投影（正投影カメラ）',[['p','透視（ふつう）'],['o2','正投影：正面'],['o8','正投影：背面'],['o6','正投影：左側面'],['o4','正投影：右側面'],['o5','正投影：上']].map(([v,l])=>`<button data-c="cam3" data-v="${v}">${(app.camOrtho||'p')===v?'✓ ':''}${l}</button>`).join(''));
  else if(ex.tx){const T=(app.st.texts||[]).find(t=>t.id===ex.tx);if(T){const lp=T.p&&piece(T.p),FL=PS.text.fonts()||{},cur=T.ff||'',fams=[...new Set([cur,...((app.opt.txFontsRecent)||[]),...Object.keys(FL)].filter(Boolean))].slice(0,14);
    /* イラレと同じ並び：取り消し → フォント ▶・サイズ ▶ → アウトラインを作成 → 変形 ▶・重ね順 ▶ → 編集 */
    h+=it('undo','取り消し','⌘Z')+it('redo','やり直し','⇧⌘Z')+hr+grp('フォント',`<button data-c="txFont" data-v="">ヒラギノ角ゴシック（標準）</button>`+fams.map(f=>`<button data-c="txFont" data-v="${esc(f)}"${f===cur?' class="on"':''} style="font-family:'${esc(f)}'">${esc(f)}</button>`).join(''))
      +grp('サイズ',[6,8,9,10,11,12,14,18,24,36,48,72].map(n=>`<button data-c="txSz" data-v="${n}"${Math.abs((T.s||0)/PS.text.PT-n)<.05?' class="on"':''}>${n} pt</button>`).join(''))+hr+it('txOl','アウトラインを作成','⇧⌘O')+hr
      +grp('変形',it('txUp','大きく','⇧⌘.')+it('txDn','小さく','⇧⌘,')+it('txV',T.v?'横組みにする':'縦組みにする')+it('txDup','複製'))+grp('重ね順',it('txFront','最前面へ','⇧⌘]')+it('txBack','最背面へ','⇧⌘['))+hr
      +it('txEdit','文字を編集','ダブルクリック')+it('txCopy','コピー','⌘C')+(lp?it('txUnlink',`「${esc(lp.name)}」との紐付けを解除`):it('txLink','パーツに紐付け（パーツと一緒に動く）'))+hr+it('txHideAll',app.opt.txtHide?'全ラベルを表示':'全ラベルを非表示')+it('autoLbl','ラベルを自動配置…')+hr+it('txDel','削除','⌫')}}
  else h+=/* イラレと同じ並び：取り消し・やり直し → ペースト → 定規・グリッド・ガイド → 選択 ▶ ・表示 ▶ */it('undo','取り消し','⌘Z')+it('redo','やり直し','⇧⌘Z')+hr+(clip?it('paste','ペースト','⌘V')+hr:'')+it('rul',app.opt.rulers?'定規を隠す':'定規を表示','⌘R')+it('gridT',app.opt.grid===false?'グリッドを表示':'グリッドを隠す',"⌘'")+it('ghide',app.opt.guides===false?'ガイドを表示':'ガイドを隠す','⌘;')+hr
    +grp('選択',it('selAll','すべてを選択','⌘A')+(app.st.pieces.some(q=>q.hidden)?it('showAll','隠したパーツをすべて表示','⌥⌘3'):''))+grp('表示',it('zin','ズームイン','⌘+')+it('zout','ズームアウト','⌘-')+it('z100','100% 表示','⌘1')+it('fit','すべてを全体表示','⌥⌘0')+it('zSel','選択範囲にズーム','⇧⌘0')+it('z50','50% 表示')+it('z200','200% 表示'))+hr+it('resim','着せ直す','⇧R')+((app.st.texts||[]).length||app.tool==='text'?it('txHideAll',app.opt.txtHide?'全ラベルを表示':'全ラベルを非表示'):'')+it('autoLbl','ラベルを自動配置…');
  /* マーベラスと同じ：3Dで今のツールに合わせた項目を一番上に出す（ピン・計測・タック止め） */
  if(in3){const t3=app.tool3;let th='',simH='';
    if(t3==='pin'&&S&&S.pins&&S.pins.size){const pp=P&&S.pieces.find(q=>q.pc.id===P.id),np=pp?[...S.pins].filter(i=>i>=pp.start&&i<pp.end).length:0;th+=`<div class="ch">ピン（${S.pins.size}本）</div>`+(np?it('pinDelPc',`このパターンのピンを削除（${np}本）`):'')+it('pinDelAll','すべてのピンを削除')}
    if(t3==='meas3'&&M3.pts.length)th+=`<div class="ch">服の寸法を測る</div>`+(M3.pts.length>2&&!M3.closed?it('m3Close','線を閉じる（一周の長さ）','C'):'')+it('m3Clear','測った線を消す','Esc');
    if(['move3','rot3','scl3'].includes(t3)&&P){const n=1+((app.sel.multi||[]).length),nm=n>1?`${n}個`:'';const chk=(on,l)=>(on?'✓ ':'')+l;
      if(t3==='move3')th+=`<div class="ch">3D移動${nm?'（'+nm+'）':''}</div>`+it('m3Num','数値で移動…')+it('m3Reset','元の位置に戻す（最後に置いた位置）')+it('m3To2D','2Dの並びをもとに置き直す')+grp('自動で置く',it('m3F','前に置く')+it('m3B','後ろに置く')+it('m3L','左横に置く（着る人の左）')+it('m3R','右横に置く（着る人の右）'))+it('m3Surf',chk(app.opt.surf3,'表面に沿って移動'))+it('m3Par',chk(app.opt.par3,'体と平行に保つ'));
      if(t3==='rot3')th+=`<div class="ch">3D回転${nm?'（'+nm+'）':''}</div>`+it('r3CW','90° 右回り（上から見て）')+it('r3CCW','90° 左回り（上から見て）')+it('r3180','180° 回す（表と裏の向き）')+it('r3Num','数値で回転…')+it('r3Reset','元の角度に戻す（最後に合わせた角度）')+it('r3Align','体の表面の向きに合わせる')+it('m3Par',chk(app.opt.par3,'体と平行に保つ'));
      if(t3==='scl3')th+=`<div class="ch">3D拡大縮小${nm?'（'+nm+'）':''}</div>`+it('s3Uni',chk(app.opt.scl3u,'均等に拡大縮小（オフで軸ごと）'))+it('s3Num','数値で拡大縮小…')+it('s3Reset','元の大きさに戻す')+it('s3Mir','左右に反転（−100%）')+it('resim','シミュレーションを再計算','R')+grp('基準と軸',it('s3PC',chk(app.opt.scl3p!=='k','中心を基準'))+it('s3PK',chk(app.opt.scl3p==='k','角（左上）を基準'))+it('s3WL',chk(app.opt.scl3w!=='world','パーツの軸（ローカル）'))+it('s3WW',chk(app.opt.scl3w==='world','画面の軸（ワールド）')))}
    {const hasF=!!(app._frame||(()=>{try{return localStorage.getItem('ps.frame.'+(app.docId||'cur'))}catch(e){return null}})());const hi=ex.hi;simH=grp('シミュレーション',it('sPlay',playing?'一時停止':'再生','Space')+it('sReset','リセット（着せ直す）','⇧R')+(hi!=null&&S?it('sPin',S.pins.has(hi)?'ここのピンを外す':'ここにピンを追加'):'')+(S&&S.pins&&S.pins.size?it('pinDelAll',`ピンをすべて外す（${S.pins.size}本）`):'')+it('sFrz','今のコマで固定')+(hasF?it('sFrzL','固定したコマに戻す'):'')+grp('速度',[.1,.25,.5,1,1.5,2].map(v=>it('sSpd'+v,(Math.abs((+app.opt.simSpd||1)-v)<.01?'✓ ':'')+v+' 倍')).join(''))+it('sRec',REC.on?'録画を止める':'録画を開始（MP4）')+(REC.on?'':it('sRecG','GIFで録画')))}
    if(t3==='tack'&&(app.st.tacks||[]).length)th+=`<div class="ch">タック止め（${app.st.tacks.length}）</div>`+it('tackDelAll','すべてのタック止めを削除');
    if(th)h=th+hr+h;if(simH)h+=hr+simH;if(!P)h+=grp('カメラ',[[2,'正面'],[8,'背面'],[6,'左'],[4,'右'],[5,'上'],[1,'斜め']].map(([k,t])=>it('cv'+k,t+'から見る',String(k))).join('')+it('cFol',(app.opt.camFollow?'✓ ':'')+'追従モード')+it('cSpin',(controls.autoRotate?'✓ ':'')+'ターンテーブル')+it('cQuad',(app.opt.quad3?'✓ ':'')+'4分割表示')+it('cCmpD',(app._cmpD?'✓ ':'')+'脱いだ／着たを左右で比べる')+it('cFov','画角を変える…'))}
  m.innerHTML=h;document.body.appendChild(m);const place=()=>{m.style.left=Math.max(6,Math.min(innerWidth-m.offsetWidth-6,x))+'px';m.style.top=Math.max(6,Math.min(innerHeight-m.offsetHeight-6,y))+'px'};place();m.addEventListener('toggle',place,true);
  const off=e=>{if(!m.contains(e.target)){m.remove();document.removeEventListener('pointerdown',off,true)}};setTimeout(()=>document.addEventListener('pointerdown',off,true));
  /* メニューの上にカーソルを置くと、押す前に結果をプレビュー（離れたら元に戻る。押したら決定） */
  const PVK=new Set(['gn0','gn90','gn45','gn-45','gnE','gnR','gnC','mirror','flipv','r90','r-90','r180','gmir','gflv','gr90','gr-90','gr180','gdup','grel','grelL','grelP','dup','dupm','del','gdel','lDel','lDup','lRev','eFlip','eStraight','eSmooth','eMid','lMid','join','front','back','zF','zFF','zB','zBB','hide','hideOth','showAll','lock','pf-union','pf-minus','pf-intersect','pf-exclude','flatOne','flatAll','flatOff','gclear',...PS.lmenu.PV]);let pv=null;
  const pvEnd=()=>{if(!pv)return;app.st=JSON.parse(pv.st);app.sel=pv.sel;undo.length=pv.u;pv=null;E.render();app.panel()};
  const pvRun=b=>{const c=b&&b.dataset.c;if(pv&&pv.c===c)return;pvEnd();if(!c||!PVK.has(c)||ex._probe)return;pv={c,st:JSON.stringify(app.st),sel:app.sel,u:undo.length};const rm=m.remove,oc=app.commit,tt=window.__noToast;const an=app.askNum,dg=app.dialog;/* プレビュー中は数値の入力ダイアログを出さない（選んだときだけ出す） */app.askNum=()=>new Promise(()=>{});app.dialog=()=>{};m.remove=()=>{};app.commit=()=>{E.render()};window.__noToast=1;try{m.__run({target:b})}catch(er){}finally{app.askNum=an;app.dialog=dg;m.remove=rm;app.commit=oc;window.__noToast=tt;document.addEventListener('pointerdown',off,true)}};
  m.addEventListener('mouseover',e=>pvRun(e.target.closest('[data-c]')));m.addEventListener('mouseleave',()=>pvEnd());document.addEventListener('pointerdown',e=>{if(!m.contains(e.target))pvEnd()},{capture:true,once:true});document.addEventListener('keydown',e=>{if(e.key==='Escape')pvEnd()},{once:true});
  m.onclick=e=>{pvEnd();m.__run(e)};
  m.__run=e=>{const b=e.target.closest('[data-c]');if(!b)return;/* プレビューで型紙のデータが入れ替わっているので、取り直す */P=piece(pid);m.remove();document.removeEventListener('pointerdown',off,true);const c=b.dataset.c;const ap=fn=>app.apply(()=>{fn();return true});if((gid||ex.il)&&PS.lmenu.run(c,{P,il:ex.il,gid,ex}))return;if(c==='pose3'){app.setPoseNow(b.dataset.v);return}if(c==='simSpd'){app.opt.simSpd=+b.dataset.v;store.set('opt',app.opt);toast('シミュレーションの速さ：'+b.textContent.replace('✓ ',''));return}if(c==='cam3'){app.setOrtho(b.dataset.v);return}
    /* 複数選んでいるときは、選んだパーツ全部に効かせる */const MP=()=>{const S=app.sel,ids=S.type==='piece'?[S.p,...(S.multi||[])]:[];return P&&ids.includes(P.id)?ids.map(piece).filter(Boolean):(P?[P]:[])};
    if(P&&MP().length>1&&['lock','hide','hide3','front','back','fab','sa','o3d','flipN'].includes(c)){const L=MP();
      if(c==='front'||c==='back'){ap(()=>{const a=app.st.pieces,keep=L.slice().sort((x,y)=>a.indexOf(x)-a.indexOf(y));for(const Q of keep)a.splice(a.indexOf(Q),1);if(c==='front')a.push(...keep);else a.unshift(...keep)});return}
      const on=c==='lock'?!L.every(Q=>Q.locked):c==='hide3'?!L.every(Q=>Q.hide3):c==='sa'?!L.every(Q=>(Q.sa||0)>0):c==='o3d'?!L.every(Q=>Q.no3d):c==='flipN'?!L.every(Q=>Q.inside):true;
      ap(()=>{for(const Q of L){if(c==='lock'){if(on)Q.locked=true;else delete Q.locked}if(c==='hide')Q.hidden=true;if(c==='hide3'){if(on)Q.hide3=true;else delete Q.hide3}if(c==='fab'){Q.fabric=b.dataset.f;delete Q.phys;delete Q.look}if(c==='sa'){if(on){if(!((Q.sa||0)>0))Q.sa=+((app.st.doc&&app.st.doc.saDef)??1)||1}else{Q.sa=0;delete Q.saE}}if(c==='o3d'){if(on)Q.no3d=true;else delete Q.no3d}if(c==='flipN'){if(on)Q.inside=true;else delete Q.inside}}});
      if(c==='hide')app.select({type:null});if(c==='fab'&&typeof refreshMats==='function')refreshMats();toast(`${L.length}個のパーツに適用しました`);return}
    if(c.startsWith('gn')&&P&&PS.marks){PS.marks.grainRun(c,P,MP().filter(Q=>G.grainOn(Q)&&!Q.locked),eidx);return}
    if(c==='hDel'&&P&&ex.pt!=null){E.delHandle(P,ex.pt,ex.hd);return}
    if(c==='aDel'&&P&&ex.pt!=null){/* メニューの「アンカーポイントを削除」はイラレと同じく形を閉じたまま点を消す（縫い合わせも保つ） */const S=app.sel,AL=S.type==='point'?[{p:S.p,i:S.i},...(S.more||[])]:[{p:P.id,i:ex.pt}];/* 線は Delete キーと同じ：つながる辺も消えて、そこが開く */if(AL.every(m=>G.isLine(piece(m.p)))){if(S.type!=='point')app.select({type:'point',...AL[0]});delSel();return}let n=0;app.apply(()=>{const by={};for(const m of AL)(by[m.p]||(by[m.p]=[])).push(m.i);for(const [pid,I] of Object.entries(by)){const Q=piece(pid);if(!Q||Q.locked)continue;for(const i of I.slice().sort((a,b)=>b-a))if(E.delAnchor(Q,i,true))n++}app.sel={type:'piece',p:P.id};return n>0});if(n)toast(`アンカーを${n}個削除しました`);return}
    if(c==='aPiece'&&P){app.select({type:'piece',p:P.id});ctxMenu(x,y,P.id,null,null,false,{});return}
    if(c==='aMove'){app.tfDlg('move');return}
    if(c==='aJoinPts'||c==='eJoin'){if(!app.joinPaths())app.joinEdges(true);return}
    if(c==='aAvg'){app.averagePts&&app.averagePts();return}
    if(c==='aLink'||c==='aLinkM'||c==='aUnlink'){const S0=app._lkSel||app.sel;let R=null;app.apply(()=>{R=c==='aUnlink'?E.lkOff(S0):E.lkOn(S0,c==='aLinkM');if(!R.n)return false;app.sel=S0;return true});
      toast(c==='aUnlink'?'動きの連動を解除しました':!R.n?'連動できません。左右で対になる物を選んでください':c==='aLinkM'?`左右反転で連動しました（${R.n}組・紫の点線）。左右逆に動きます${R.mid?'。真ん中の点は上下にだけ動きます':''}${R.rest?`。相手が見つからなかった${R.rest}${R.u}は連動していません`:''}`:`${R.n}${R.u}を連動しました（オレンジの点線）。一緒に動きます`);return}
    if((c==='aDivN'||c==='aDivP'||c==='aSplitLen'||c==='aSaN'||c==='aSaC')&&P&&ex.pt!=null){const n=P.pts.length,e2=c==='aDivP'?(ex.pt-1+n)%n:ex.pt;
      if(c==='aSaC'){E.saCornerDlg(P,ex.pt);return}if(c==='aSaN'){E.saEdge(P,e2);return}
      app.askNum(c==='aSplitLen'?`次の辺の始点からの長さ（全体 ${app.fmtL(G.segLen(P,e2),1)}）`:'いくつに等分割しますか',c==='aSplitLen'?+(G.segLen(P,e2)/2).toFixed(1):2,c==='aSplitLen'?'cm':'等分').then(v=>{if(c==='aSplitLen'){if(v>0&&v<G.segLen(P,e2))app.ctxRun('eSplitLen0',P.id,e2,{len:v});return}if(v>=2){ap(()=>G.segDivide(P,e2,v));toast(`辺を${Math.round(v)}等分しました`)}});return}
    if(c==='saCA'){PS.sacorner.dlg();return}if(/^sq(On|Sw|Dlg|Off|Edge|All)$/.test(c)&&P){PS.sacorner.cmd(c,P,eidx,ex,MP());return}
    if(c==='saC1'||c==='saC2'){E.saCornerDlg(P,c==='saC1'?eidx:(eidx+1)%P.pts.length);return}
    if(c.startsWith('tx')||c==='autoLbl'){app.txCmd(c,ex.tx,b.dataset.v);return}if(c==='ctrO'){const L=[P,...(app.sel.multi||[]).map(piece)].filter(Boolean);let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const Q of L){const b=G.bbox(G.flat(Q.pts));x0=Math.min(x0,b.x0+Q.ox);y0=Math.min(y0,b.y0+Q.oy);x1=Math.max(x1,b.x1+Q.ox);y1=Math.max(y1,b.y1+Q.oy)}const dx=-(x0+x1)/2,dy=-(y0+y1)/2;app.apply(()=>{for(const Q of L){Q.ox=+(Q.ox+dx).toFixed(3);Q.oy=+(Q.oy+dy).toFixed(3)}return true});toast('原点に中央を合わせました');return}if(c==='symLR'){app.symCheck('lr');return}if(c==='symTB'){app.symCheck('tb');return}if(c==='sym180'){app.symCheck('r180');return}if(c==='sym90'){app.symCheck('r90');return}if(c==='rotSym'){app.rotSymCopy(2);return}if(c==='symClr'){app.symClear();return}{const M3C={m3Num:()=>app.num3('mv'),m3Reset:app.reset3,m3To2D:app.to2D3,m3F:()=>app.side3('front'),m3B:()=>app.side3('back'),m3L:()=>app.side3('left'),m3R:()=>app.side3('right'),m3Surf:()=>{app.opt3('surf3',!app.opt.surf3);toast(app.opt.surf3?'表面に沿って移動：オン（中央の丸をドラッグ）':'表面に沿って移動：オフ')},m3Par:()=>{app.opt3('par3',!app.opt.par3);toast(app.opt.par3?'体と平行に保つ：オン':'体と平行に保つ：オフ')},
  r3CW:()=>app.rot3Step(-90),r3CCW:()=>app.rot3Step(90),r3180:()=>app.rot3Step(180),r3Num:()=>app.num3('rot'),r3Reset:app.reset3,r3Align:app.align3,
  s3Uni:()=>{app.opt3('scl3u',!app.opt.scl3u)},s3Num:()=>app.num3('scl'),s3Reset:app.sclReset3,s3Mir:()=>{const L=ids3();app.apply(()=>{for(const Q of L){const C3=Q.sc3||{x:1,y:1};C3.x=-C3.x;Q.sc3=C3;const s0=app.sel;app.sel={type:'piece',p:Q.id};const oc=app.commit;app.commit=()=>{};try{run('mirror')}finally{app.commit=oc;app.sel=s0}Q.rf=(Q.rf||0)+1}return true})},
  s3PC:()=>app.opt3('scl3p','c'),s3PK:()=>app.opt3('scl3p','k'),s3WL:()=>app.opt3('scl3w','local'),s3WW:()=>app.opt3('scl3w','world')};if(M3C[c]){M3C[c]();return}}if(/^cv\d$/.test(c)){setView(+c.slice(2));return}if(c==='cFol'){app.camFollow();return}if(c==='cCmpD'){app.cmpDress();return}if(c==='cQuad'){app.quad3();return}if(c==='cSpin'){const t=document.getElementById('tSpin');if(t)t.click();else controls.autoRotate=!controls.autoRotate;return}if(c==='cFov'){app.dialog('画角（°）',[['f','画角（小さいほど望遠）',Math.round(camera.fov)]],v=>app.camFov(v.f));return}if(c==='sPlay'){togglePlay();return}if(c==='sReset'){app.simReset();return}if(c==='sPin'&&S&&ex.hi!=null){const i=ex.hi;if(S.pins.has(i)){S.pins.delete(i);S.w[i]=1}else{S.pins.add(i);S.w[i]=0}updateMeshes();return}if(c==='sFrz'){app.simFreeze();return}if(c==='sFrzL'){app.simFrameLoad();return}if(c.startsWith('sSpd')){app.simSpeed(+c.slice(4));toast(`再生速度 ${c.slice(4)} 倍`);return}if(c==='sRec'){REC.on?app.recStop():app.recStart('mp4');return}if(c==='sRecG'){app.recStart('gif');return}
    try{if(c==='toPartLib'){PS.tpl&&PS.tpl.addParts();return}if(['dup','dupm','link','unlink'].includes(c))panelAct(c);
    {const TFK={tfMove:'move',tfRot:'rotate',tfRef:'reflect',tfScale:'scale',tfShear:'shear',tfIndiv:'indiv'};if(TFK[c])app.tfDlg(TFK[c]);
      if(c==='sameFill')app.selSame('fill');if(c==='sameKind')app.selSame('kind');if(c==='sameFab')app.selSame('fabric');if(c==='selInv')app.selInverse();if(c==='selAbove')app.selStack(1);if(c==='selBelow')app.selStack(-1);
      if(c==='pjBk'){PS.draft.pjBack();return}if(c==='undo')doUndo();if(c==='redo')doRedo();if(c==='zin')E.zoom(1/1.25);if(c==='z100')E.zoomPct(100);if(c==='z50')E.zoomPct(50);if(c==='z200')E.zoomPct(200);if(c==='zSel'){if(!E.fitSel())toast('全体を表示しました');E.render()}if(c==='zout')E.zoom(1.25);if(c==='gridT'){app.opt.grid=app.opt.grid===false;store.set('opt',app.opt);E.render()}
      if(c==='selAll'&&over!=='3d'&&PS.selAll)PS.selAll();else if(c==='selAll'){const L=app.st.pieces.filter(q=>!q.hidden&&!q.locked).map(q=>q.id);if(L.length)app.select({type:'piece',p:L[0],multi:L.slice(1)})}}
    if(/^ct(All|Sew|Top|X|Sel)$/.test(c)){app.cutCmd(c);return}
    if(c==='o3d')app.apply(()=>{if(P.no3d)delete P.no3d;else P.no3d=true;return true});
    if(c==='conn')app.startConnect(P.id,'conn');if(c==='lnkS')app.startConnect(P.id,'same');if(c==='lnkM')app.startConnect(P.id,'mir');if(c==='disc')app.disconnect(P.id);if(c==='mirror')run('mirror');if(c==='flipv')run('flipv');if(c==='r90')run('rotate 90');if(c==='r-90')run('rotate -90');if(c==='r180')run('rotate 180');if(c==='rotT')setTool('rotate');
    if(c==='front'||c==='back')ap(()=>{const a=app.st.pieces,i=a.indexOf(P);a.splice(i,1);c==='front'?a.push(P):a.unshift(P);P.layer=Math.max(0,(P.layer||0)+(c==='front'?1:-1));if(!P.layer)delete P.layer});
    if(c==='jnGap'){const r=PS.join.gap(P,app.st.pieces,eidx);if(r){ap(()=>{if(Math.abs(r.deg)>1e-7)E.rotPiece(P,JSON.parse(JSON.stringify(P)),r.piv,r.deg);P.ox+=r.x;P.oy+=r.y;return true});toast(`「${r.Q.name}」の辺にぴったり合わせました（すき間 ${(r.g*10).toFixed(2)}mm・角度 ${Math.abs(r.deg).toFixed(2)}°）`)}return}
    if(c==='lock')ap(()=>{P.locked=!P.locked;if(!P.locked)delete P.locked});
    if(c==='hide'){ap(()=>{P.hidden=true});app.select({type:null});toast('パーツを隠しました（⌘⌥3 か 右クリック→すべて表示 で戻す）')}
    if(c==='flipN'){ap(()=>{P.inside=!P.inside;if(!P.inside)delete P.inside});toast(P.inside?'表裏を反転しました':'表裏を元に戻しました');return}
    if(c==='dup3'){document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'d',code:'KeyD',metaKey:true,ctrlKey:true,bubbles:true}));return}
    if(c==='link')return;/* 上の panelAct で済み（2回動いて2枚できていた） */
    if(c==='hide3'){ap(()=>{P.hide3=!P.hide3;if(!P.hide3)delete P.hide3});toast(P.hide3?'3Dだけ隠しました（2Dには残ります）':'3Dに表示しました')}
    if(c&&c[0]==='a'&&['aDel','aAdd','aSmooth','aCorner','aCut','aJoin','aSegS','aSegC','aReset'].includes(c)){const L=[{p:app.sel.p,i:app.sel.i},...(app.sel.more||[])].filter(x=>x.p===P.id).map(x=>P.pts[x.i]).filter(Boolean);
    if(c==='aDel'){document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'Delete',code:'Delete',bubbles:true}));return}
    ap(()=>{const n=P.pts.length,ix=p=>P.pts.indexOf(p);
      if(c==='aAdd'){for(const p of L.slice().sort((a,b)=>ix(b)-ix(a))){const i=ix(p);if(P.open&&i===n-1)continue;G.splitAt(P,i,.5)}}
      if(c==='aSmooth'||c==='aCorner')for(const p of L){const i=ix(p),m=P.pts.length;if(c==='aCorner'){delete p.hi;delete p.ho;p.smooth=false}else{const q0=P.pts[(i-1+m)%m],q1=P.pts[(i+1)%m],dx=(q1.x-q0.x)/6,dy=(q1.y-q0.y)/6;p.hi={x:-dx,y:-dy};p.ho={x:dx,y:dy};p.smooth=true}}
      if(c==='aCut')for(const p of L)p.smooth=false;if(c==='aReset')for(const p of L){delete p.hi;delete p.ho;delete p.auto;p.smooth=false}
      if(c==='aJoin')for(const p of L){if(p.hi&&p.ho){const li=Math.hypot(p.hi.x,p.hi.y),lo=Math.hypot(p.ho.x,p.ho.y),dx=p.ho.x/(lo||1)-p.hi.x/(li||1),dy=p.ho.y/(lo||1)-p.hi.y/(li||1),l=Math.hypot(dx,dy)||1;p.ho={x:dx/l*lo,y:dy/l*lo};p.hi={x:-dx/l*li,y:-dy/l*li}}p.smooth=true}
      if(c==='aSegS'||c==='aSegC'){const m=P.pts.length;for(const p of L){const i=ix(p),pr=P.pts[(i-1+m)%m],nx=P.pts[(i+1)%m];if(c==='aSegS'){delete p.hi;delete p.ho;delete pr.ho;delete nx.hi}else{p.ho={x:(nx.x-p.x)/3,y:(nx.y-p.y)/3};p.hi={x:(pr.x-p.x)/3,y:(pr.y-p.y)/3};p.smooth=true}}}});
    toast({aAdd:'アンカーを追加しました',aSmooth:'スムーズポイントにしました',aCorner:'コーナーポイントにしました',aCut:'ハンドルを切り離しました（左右別々に動きます）',aJoin:'ハンドルをつなぎました',aSegS:'直線にしました',aReset:'ハンドルをリセットしました',aSegC:'カーブにしました'}[c]);return}
  if(c==='sSA'){app.opt.scaleSA=!app.opt.scaleSA;store.set('opt',app.opt);toast(app.opt.scaleSA?'拡大・縮小で縫い代の幅も変えます':'拡大・縮小しても縫い代の幅はそのまま');return}
  if(c==='sUni'||c==='sH'||c==='sV'||c==='sCopy'){const b2=P&&G.bbox(G.flat(P.pts));app.dialog(c==='sH'?'横だけ拡大・縮小':c==='sV'?'縦だけ拡大・縮小':c==='sCopy'?'拡大・縮小してコピー':'縦横比を保って拡大・縮小',[['k','倍率 (%)',100],['abs',c==='sV'?'または高さ (cm)　0＝倍率を使う':'または幅 (cm)　0＝倍率を使う',0]],(v,cb)=>{let k=+v.k/100;if(+v.abs>0&&b2)k=+v.abs/(c==='sV'?b2.h:b2.w);if(!(k>0))return;const sx=c==='sV'?1:k,sy=c==='sH'?1:k;const go=()=>{app.apply(()=>{let T=P;if(c==='sCopy'&&!window.__noToast){T=app.clonePiece(P,0,0);T.name=P.name+' のコピー';app.st.pieces.push(T)}const bb=G.bbox(G.flat(T.pts)),o=E.pivot?{x:E.pivot.x-T.ox,y:E.pivot.y-T.oy}:{x:bb.cx,y:bb.cy};E.scalePiece(T,JSON.parse(JSON.stringify(T)),o,sx,sy);T.rf=(T.rf||0)+1;return true})};go()},{any:true,mem:'scl.'+c});return}
  if(c==='fvCopy'){const b2=G.bbox(G.flat(P.pts)),y=b2.cy+P.oy;app.reflectAxis(P,{x:0,y},{x:1,y},true);return}if(c==='unfold'){app.unfold(P,eidx);return}if(c==='grPt'){const L=[app.sel.i,...(app.sel.more||[]).filter(m=>m.p===P.id).map(m=>m.i)];ap(()=>{for(const i of L)if(P.pts[i])delete P.pts[i].g});toast('このアンカーのグレード量をリセットしました');return}
  if(c==='grAll'){ap(()=>{for(const p of P.pts)delete p.g});toast(`「${P.name}」のグレード量をリセットしました`);return}
  if(c==='grPtCp'){const p=P.pts[app.sel.i];app._grPt=p&&p.g?JSON.parse(JSON.stringify(p.g)):{};toast(Object.keys(app._grPt).length?'グレードをコピーしました（ほかの点を右クリック→貼り付け）':'グレードがありません（0 をコピーしました）');return}
  if(c==='grPtPs'||c==='grPtPsX'||c==='grPtPsY'){const L=[{p:P.id,i:app.sel.i},...(app.sel.more||[])],sx=c==='grPtPsX'?-1:1,sy=c==='grPtPsY'?-1:1;let n=0;ap(()=>{for(const m of L){const Q=piece(m.p),q=Q&&Q.pts[m.i];if(!q)continue;q.g={};for(const [z,v] of Object.entries(app._grPt||{}))q.g[z]={x:+(v.x*sx).toFixed(3),y:+(v.y*sy).toFixed(3)};n++}});toast(`${n} 個のアンカーにグレードを貼り付けました${sx<0?'（左右反転）':sy<0?'（上下反転）':''}`);return}
  if(c==='grLerp'){/* イラレのブレンドと同じ考え方：2つのアンカーの間（短い方の道のり）にある点のグレードを、道のりの長さに比例してならす */const n=P.pts.length,a=app.sel.i,b=(app.sel.more||[]).find(m=>m.p===P.id).i,F=i=>P.pts[i],d=(i,j)=>Math.hypot(F(j).x-F(i).x,F(j).y-F(i).y);
    const path=dir=>{const L=[a];let i=a;while(i!==b){i=(i+dir+n)%n;L.push(i)}return L},p1=path(1),p2=path(-1),len=L=>L.slice(1).reduce((t,i,k)=>t+d(L[k],i),0),L=len(p1)<=len(p2)?p1:p2,T=len(L);if(L.length<3){toast('2点の間にアンカーがありません');return}
    const gr=app.st.grading,ga=F(a).g||{},gb=F(b).g||{};ap(()=>{let acc=0;for(let k=1;k<L.length-1;k++){acc+=d(L[k-1],L[k]);const t=acc/(T||1),q=F(L[k]);q.g={};for(const z of gr.sizes){if(z===gr.base)continue;const A=ga[z]||{x:0,y:0},B2=gb[z]||{x:0,y:0};q.g[z]={x:+(A.x+(B2.x-A.x)*t).toFixed(3),y:+(A.y+(B2.y-A.y)*t).toFixed(3)}}}});toast(`間の ${L.length-2} 個のアンカーのグレードを比例でならしました`);return}
  if(c==='grCp'){const gr=app.st.grading,b0=G.bbox(G.flat(P.pts)),r={};for(const z of gr.sizes){if(z===gr.base)continue;const Q=G.graded(P,z),b1=G.bbox(G.flat(Q.pts));r[z]={w:+(b1.w-b0.w).toFixed(2),h:+(b1.h-b0.h).toFixed(2)}}app._grClip=r;toast('グレードをコピーしました（ほかのパーツを右クリック→適用）');return}
  if(c==='grPs'&&app._grClip){const gr=app.st.grading,L=[P.id,...(app.sel.multi||[])].map(piece).filter(Boolean);ap(()=>{for(const Q of L)G.autoGrade(Q,gr.sizes,gr.base,app.opt.grW,app.opt.grH,app._grClip)});toast(`${L.length}枚にグレードを適用しました`);return}
  if(c==='grRule2'){app.gradeRuleDlg();return}if(c==='grExp2'){app.gradeExport();return}
  if(c==='msPer'){ap(()=>{const L=app.st.labels||(app.st.labels=[]),i=L.findIndex(x=>x.k==='per'&&x.p===P.id);if(i>=0)L.splice(i,1);else L.push({id:G.uid('lb'),k:'per',p:P.id})});return}
  if(c==='msCopy'){navigator.clipboard&&navigator.clipboard.writeText(app._lastMeas||'');toast('計測値をコピーしました：'+app._lastMeas);return}
  if(c==='msDel'){ap(()=>{app.st.labels=(app.st.labels||[]).filter(x=>x.p!==P.id&&x.p2!==P.id)});toast('計測ラベルを削除しました');return}
  if(c==='msLbl'||c==='msCmp'){const k=c==='msLbl'?'lblHide':'cmpHide';app.opt[k]=!app.opt[k];store.set('opt',app.opt);E.render();return}
  if(c==='rCW'){run('rotate -90');return}if(c==='rCCW'){run('rotate 90');return}if(c==='rCopy'){app.tfDlg('rotate',{copyDefault:1});setTimeout(()=>{const b2=[...document.querySelectorAll('.dlg button')].find(x=>/コピー/.test(x.textContent));if(b2)b2.classList.add('primary')},50);return}
  if(c==='pvP'||c==='pvS'||c==='pvO'){if(c==='pvO')E.pivot={x:0,y:0};else if(c==='pvP'){const b2=G.bbox(G.flat(P.pts));E.pivot={x:b2.cx+P.ox,y:b2.cy+P.oy}}else{const b2=E.mixBox?E.mixBox():null;E.pivot=b2?{x:(b2.x0+b2.x1)/2,y:(b2.y0+b2.y1)/2}:null}E.render();toast('回転の中心を決めました（ドラッグで回転・Shiftで45°）');return}
  if(c&&c.startsWith('nt')&&app.sel.type==='notch'){const N=(P.notches||[]).find(n=>n.id===app.sel.n);if(!N)return;
    if(c==='ntDel'){ap(()=>{P.notches=P.notches.filter(n=>n!==N)});app.select({type:'piece',p:P.id});return}
    if(c==='ntK'){const k=b.dataset.nk||'';ap(()=>{if(k)N.k=k;else delete N.k});app.opt.ntK=k;store.set('opt',app.opt);return}
    if(c==='ntMkPair'){let N2=null;ap(()=>{N2=PS._pairNotch&&PS._pairNotch(P,N)});toast(N2?'相手の辺に対のノッチを入れました':'この辺は縫い合わせていません');return}
    if(c==='ntPair'){const Q=piece(N.pp),N2=Q&&(Q.notches||[]).find(n=>n.id===N.pair);if(!N2){toast('対の合印がありません（「縫い合わせの相手に対のノッチを入れる」で作れます）');return}E.ntHi=[N.id,N2.id];E.render();setTimeout(()=>{E.ntHi=null;E.render()},2500);toast(`「${P.name}」と「${Q.name}」の対のノッチを表示しています`);return}
    if(c==='ntEdgeDel'){ap(()=>{P.notches=P.notches.filter(n=>n.a!==N.a)});app.select({type:'piece',p:P.id});toast('この辺のノッチを全部消しました');return}}
  if(c&&c.startsWith('sd')&&eidx!=null){const id=P.pts[eidx].id,w=(P.saE||{})[id]??(P.sa??1);
    if(c==='sdW'){E.saEdge(P,eidx);return}if(c==='sdDel'){ap(()=>{P.saE=P.saE||{};P.saE[id]=0});toast('この辺の縫い代を消しました');return}if(c==='sdAll'){ap(()=>{P.sa=w;delete P.saE});toast(`全部の辺を ${w} cm にしました`);return}
    if(c==='sdCor'){const n=P.pts.length,a=P.pts[eidx],b=P.pts[(eidx+1)%n],cp=(ex&&ex.q)?ex.q:null;let k=eidx;if(cp){const l={x:cp.x-P.ox,y:cp.y-P.oy};k=G.dist(l,a)<=G.dist(l,b)?eidx:(eidx+1)%n}E.saCornerDlg(P,k);return}
    if(c==='sdNotch'){ap(()=>{(P.notches||(P.notches=[])).push({id:G.uid('n'),a:id,d:+(G.segLen(P,eidx)/2).toFixed(2)})});toast('ノッチを追加しました');return}}
  if(c==='knSA'){const L=(app._knifeLast||[]).filter(id=>piece(id));if(L.length){app.select({type:'piece',p:L[0],multi:L.slice(1)});app.saDlg(L[0])}return}if(c==='scSplit'){app.scClosePair([P.id,...(app.sel.p===P.id?app.sel.multi||[]:[])]);return}    if(c==='exClr'){ap(()=>{delete P.exps});toast('展開線を消しました（形はそのままです）');return}
    if(c==='pClose'||c==='pOpen'){ap(()=>{if(c==='pOpen')P.open=true;else if(!app.lineToPiece(P))delete P.open});toast(c==='pOpen'?'パスを開きました':G.isLine(P)?'パスを閉じました':'閉じてパーツにしました');return}
  if(c==='mkPc'){app.makePiece(app.sel.type==='piece'?[...new Set([P.id,app.sel.p,...(app.sel.multi||[])])]:[P.id]);return}
  if(c==='pCloseSA'){ap(()=>{if(!app.lineToPiece(P))return false});if(G.isLine(P)){toast('点が3つ以上の線だけパーツにできます');return}app.select({type:'piece',p:P.id});app.saDlg(P.id);return}
  if(c==='lblEd'){E.labelEdit(P);return}if(c==='pInfo'){app.pieceInfo(P.id);return}if(c==='saDlg'){app.saDlg(P.id);return}if(c==='dupm2'){app.ctxRun('dupm',P.id);return}if(c==='parMk'){app.setParent((app.sel.multi||[]).slice(),P.id);return}if(c==='parUn'){app.setParent([P.id],null);return}if(c==='grpIso'){app.grpIsoEnter(P);return}if(c==='ofSave'){app.outfitSave();return}if(c==='ofDlg'){app.outfitDlg();return}if(c==='grpMk'||c==='grpUn'){document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'g',code:'KeyG',metaKey:true,ctrlKey:!/Mac/.test(navigator.platform),shiftKey:c==='grpUn',bubbles:true}));return}if(c==='hideOth'){ap(()=>{for(const q of app.st.pieces)if(q!==P&&!G.isLine(q))q.hidden=true});toast('ほかのパーツを隠しました（⌘⌥3 で戻す）')}
    if(c==='showAll')ap(()=>{for(const q of app.st.pieces){delete q.hidden;delete q.hide3}});
    if(c==='freeze')ap(()=>{P.frozen=!P.frozen;if(!P.frozen)delete P.frozen});
    if(c==='simoff')ap(()=>{P.simOff=!P.simOff;if(!P.simOff)delete P.simOff});
    if(c==='re3d'){ap(()=>{delete P.shift;delete P.ax;delete P.p3;delete P.r3;delete P.t3});buildSim(false)}
    if(c==='resim')buildSim(false);if(c==='autoArr'){app.autoArrange();app.setFlat(app.st.pieces.filter(q=>q.flat3).map(q=>q.id),false);clearTimeout(rb);buildSim(false);if(!playing)togglePlay()}
    if(c==='strong')ap(()=>{P.strong=!P.strong;if(!P.strong)delete P.strong});
    if(c==='flatOne')app.setFlat([P.id],!P.flat3);if(c==='flatAll')app.setFlat(null,true);if(c==='flatOff')app.setFlat(app.st.pieces.filter(q=>q.flat3).map(q=>q.id),false);
    if(c==='mv3'){setTool3('move3');app.select({type:'piece',p:P.id})}if(c==='arr3'){setTool3('arr');app.select({type:'piece',p:P.id});$('#help3').textContent=`「${P.name}」を置きたい体の場所をクリック`}
    if(c==='offset')app.askNum('オフセットの距離（外側が＋、内側が−）',1,'cm').then(v=>{if(v)app.offsetPiece(P,v)});
    if(c.startsWith('role:')){PS.roles.run(c.slice(5),[app.sel.p,...(app.sel.multi||[])].filter(Boolean));return}
    if(c==='mkCollar'){PS.edgegen.start('shirt');return}if(c.startsWith('mk:')){PS.edgegen.start(c.slice(3));return}
    if(c==='renum'){const n=PS.draft.renumber();toast(`${n} 枚のパーツに番号を振りました`);return}
    if(c==='fillet')app.askNum('角を丸める半径',2,'cm').then(v=>{if(v>0)app.filletPiece(P,v)});
    if(c==='ydSel'){PS.pro&&PS.pro.yardageDlg();return}if(c==='flat3'){ap(()=>{P.rf=(P.rf||0)+1});toast(`「${P.name}」を平らな状態から着せ直します`)}
    if(c==='sup'){const Q=piece(b.dataset.q);if(Q){ap(()=>{P.slot=Q.slot;if(Q.t3)P.t3={...Q.t3};else delete P.t3;P.shift=Q.shift;P.ax=Q.ax;P.top=Q.top;P.layer=(Q.layer||0)+1;P.rf=(P.rf||0)+1});toast(`「${P.name}」を「${Q.name}」の上に重ねました`)}}
    if(c==='fold')app.fold3(P,b.dataset.l);
    if(c==='join')app.joinPieces();if(c.startsWith('pf-'))app.pathfinder(c.slice(3));
    if(c==='sa')ap(()=>{if((P.sa||0)>0){P.sa=0;delete P.saE}else P.sa=+((app.st.doc&&app.st.doc.saDef)??1)||1});
    if(c==='fab'){ap(()=>{P.fabric=b.dataset.f;delete P.phys;delete P.look});refreshMats()}
    /* ---- 線の右クリック（マーベラス式）：長さ・等分割・分割・反転など ---- */
    const tAtLen=(i,d)=>{const [a,c2]=G.segEnds(P,i),cv=G.curve(a,c2),M=400;let acc=0,pv=a;for(let k=1;k<=M;k++){const tt=k/M,q=cv?G.bez(cv,tt):{x:a.x+(c2.x-a.x)*tt,y:a.y+(c2.y-a.y)*tt},l=Math.hypot(q.x-pv.x,q.y-pv.y);if(acc+l>=d)return(k-1+(d-acc)/(l||1))/M;acc+=l;pv=q}return 1};
    const splitE=tt=>ap(()=>{G.splitAt(P,eidx,Math.max(.01,Math.min(.99,tt)));app.select({type:'point',p:P.id,i:eidx+1})});
    if(c==='eLen'){const L0=G.segLen(P,eidx),PV0=app.opt.segPivot||'a';/* 起点（動かさない所）を選べる：始点・中央・終点（イラレの基準点と同じ考え方） */app.dialog('辺の長さを変更',[['L','長さ (cm)',+L0.toFixed(2)],['pv','起点（動かさない所）',PV0,{a:'始点',m:'中央',b:'終点'}]],v=>{if(v.L>0){app.opt.segPivot=v.pv;store.set('opt',app.opt);ap(()=>G.segScale(P,eidx,v.L,v.pv));toast(`辺の長さを ${app.fmtL(v.L,1)} にしました（起点：${{a:'始点',m:'中央',b:'終点'}[v.pv]}）`)}})}
    if(c==='eDiv')app.askNum('いくつに等分割しますか',2,'等分').then(v=>{if(v>=2){ap(()=>G.segDivide(P,eidx,v));toast(`辺を${Math.round(v)}等分しました`)}});
    if(c==='eSplitLen0'&&ex.len>0)splitE(tAtLen(eidx,ex.len));if(c==='eSplitHere')splitE(ex.t??.5);if(c==='eMid')splitE(tAtLen(eidx,G.segLen(P,eidx)/2));
    if(c==='eSplitLen'){const L0=G.segLen(P,eidx);app.askNum(`始点からの長さ（全体 ${app.fmtL(L0,1)}）`,+(L0/2).toFixed(1),'cm').then(v=>{if(v>0&&v<L0)splitE(tAtLen(eidx,v))})}
    {const D=eidx!=null&&G.dartOf(P,app.st.seams,P.pts[eidx]&&P.pts[eidx].id);if(D&&/^d[A-Z]/.test(c)){
      const dropSeam=()=>{app.st.seams=app.st.seams.filter(x=>x!==D.s)};
      if(c==='dMove'||c==='dSplit'){const go=share=>{const pt0=app.tool;if(app.tool!=='direct')app.setTool('direct');app.hint('新しいダーツを入れる辺をクリック（同じパーツの、ダーツ以外の辺）');
          app._pickEdge=t=>{if(pt0!=='direct')setTimeout(()=>app.setTool(pt0),0);if(t.p!==P.id){toast('同じパーツの辺を選んでください');return}const L=G.segLen(P,t.i);app.askNum(`辺の始点からの位置（辺の長さ ${app.fmtL(L,1)}）`,+(L/2).toFixed(1),'cm').then(v=>{if(!(v>0&&v<L))return;let ns=null;
            app.apply(()=>{const tt=v/L;ns=G.dartPivot(P,D,t.i,tt,share,share<1?1.5:0);if(!ns)return false;if(share>=.999){dropSeam();if(P.dartCap)delete P.dartCap[D.ap]}app.st.seams.push(ns);return true});toast(ns?(share<1?`ダーツを2本に分けました（${Math.round(share*100)}% を新しいダーツへ）`:'ダーツを移動しました'):'その辺には移せません')})}};
        if(c==='dMove')go(1);else app.askNum('新しいダーツに移す割合',50,'%').then(v=>{if(v>0&&v<100)go(v/100)})}
      if(c==='dGather'){let r=null;app.apply(()=>{const i1=G.idx(P,D.l1);r=G.dartRemove(P,D);if(!r)return false;dropSeam();if(P.dartCap)delete P.dartCap[D.ap];const j=G.idx(P,D.l1),n=P.pts.length,ids=[P.pts[(j-1+n)%n].id,D.l1,P.pts[(j+1)%n].id],L=G.segLen(P,(j-1+n)%n)+G.segLen(P,j)+G.segLen(P,(j+1)%n);P.elastic=P.elastic||{};const pc=Math.max(30,Math.round((L-r.w)/L*100));for(const id of ids)P.elastic[id]=pc;return true});if(r)toast(`ダーツ分 ${app.fmtL(r.w,1)} をギャザーにしました（この辺が縮みます）`)}
      if(c==='dTuck'){let r=null;app.apply(()=>{const L1=P.pts[G.idx(P,D.l1)],L2=P.pts[G.idx(P,D.l2)],m={x:(L1.x+L2.x)/2,y:(L1.y+L2.y)/2};r=G.dartRemove(P,D);if(!r)return false;dropSeam();const e=G.idx(P,D.l1),L=G.dist(L1,L2)||1,b2=P.pts[(e+1)%P.pts.length];const tt=Math.max(.05,Math.min(.95,G.dist(L1,m)/(G.dist(L1,b2)||1)));const ts=G.tuck(P,e,tt,r.w,Math.max(2,r.depth/2),null);app.st.seams.push(ts);return true});if(r)toast(`ダーツを幅 ${app.fmtL(r.w,1)} のタックにしました`)}
      if(c==='dStyle'){const A=P.pts[G.idx(P,D.ap)],L1=P.pts[G.idx(P,D.l1)],L2=P.pts[G.idx(P,D.l2)],m={x:(L1.x+L2.x)/2,y:(L1.y+L2.y)/2},dx=A.x-m.x,dy=A.y-m.y,l=Math.hypot(dx,dy)||1,b=G.bbox(G.flat(P.pts)),far=2*Math.max(b.w,b.h);
        app.apply(()=>{dropSeam();return true});const ok=app.cutPiece(P,{x:A.x-dx/l*.5,y:A.y-dy/l*.5},{x:A.x+dx/l*far,y:A.y+dy/l*far});toast(ok?'切り替え線にしました（縫製ツールで縫ってください）':'切り分けられません')}
      if(c==='dCapA'||c==='dCapB'){const side=c==='dCapA'?'a':'b';if(!G.dartCapPt(P,D.ap,side)){toast('この形ではダーツ山を作れません');return}app.apply(()=>{P.dartCap=P.dartCap||{};P.dartCap[D.ap]=side;if(!(P.sa>0))P.sa=1;return true});toast('ダーツ山を作りました（裁ち線に出ます）')}
      if(c==='dCapOff')app.apply(()=>{delete P.dartCap[D.ap];return true});
      return}}
    if(c==='eSlide')app.askNum('平行移動する距離（外へ＋・内へ−）',1,'cm').then(v=>{if(v){ap(()=>G.segOffsetSlide(P,eidx,+v));toast(`辺を ${app.fmtL(Math.abs(v),1)} ${v>0?'外':'内'}へ平行移動しました`)}});
    if(c==='ePerpP'||c==='ePerpN'){ap(()=>G.segPerp(P,eidx,c==='ePerpN'?'next':'prev'));toast(c==='ePerpN'?'次の辺と直角にしました':'前の辺と直角にしました')}
    if(c==='eBulge')app.askNum('カーブのふくらみ（＋で外・−で内・0で直線）',+G.segBulge(P,eidx).toFixed(2),'cm').then(v=>{if(v==null||isNaN(v))return;const L0=G.segLen(P,eidx);ap(()=>G.setBulgeKeep(P,eidx,+v,app.opt.segPivot||'a'));toast(`ふくらみを ${app.fmtL(v,1)} にしました（長さ ${app.fmtL(L0,1)} はそのまま）`)});
    if(c==='eFitLen'){const [a0,c0]=G.segEnds(P,eidx),ch=Math.hypot(c0.x-a0.x,c0.y-a0.y);app.askNum(`曲線の長さ（直線だと ${app.fmtL(ch,1)}）`,+G.segLen(P,eidx).toFixed(2),'cm').then(v=>{if(!(v>0))return;if(v<ch-.001){toast('端と端の距離より短くはできません');return}ap(()=>G.segFitLen(P,eidx,+v));toast(`曲線の長さを ${app.fmtL(v,1)} にしました`)})}
    if(c==='eMatch'){const src={p:P.id,i:eidx};const pt0=app.tool;if(app.tool!=='direct')app.setTool('direct');app.hint('長さを合わせる辺をクリック');app._pickEdge=t=>{if(pt0!=='direct')setTimeout(()=>app.setTool(pt0),0);const Q=piece(t.p);if(!Q)return;const L=G.segLen(Q,t.i);app.apply(()=>G.segScale(P,src.i,L,app.opt.segPivot||'a'));toast(`辺の長さを ${app.fmtL(L,1)} に合わせました`)}}
    if(c==='ePerpL'||c==='eTanL'){const tt=ex.t??.5,[a0,c0]=G.segEnds(P,eidx),cv=G.curve(a0,c0),q=cv?G.bez(cv,tt):{x:a0.x+(c0.x-a0.x)*tt,y:a0.y+(c0.y-a0.y)*tt};let dx,dy;if(cv){const e=.002,q2=G.bez(cv,Math.min(1,tt+e)),q1=G.bez(cv,Math.max(0,tt-e));dx=q2.x-q1.x;dy=q2.y-q1.y}else{dx=c0.x-a0.x;dy=c0.y-a0.y}const l=Math.hypot(dx,dy)||1;dx/=l;dy/=l;
      app.askNum(c==='ePerpL'?'垂線の長さ（内側へ）':'接線の長さ',c==='ePerpL'?10:20,'cm').then(v=>{if(!(v>0))return;let A,B;if(c==='ePerpL'){const nn=G.segNormal(P,eidx);const nx=cv?(G.area(P.pts)>0?dy:-dy):nn.x,ny=cv?(G.area(P.pts)>0?-dx:dx):nn.y;A={x:q.x,y:q.y};B={x:q.x-nx*v,y:q.y-ny*v}}else{A={x:q.x-dx*v/2,y:q.y-dy*v/2};B={x:q.x+dx*v/2,y:q.y+dy*v/2}}
        const r3=o=>({x:+o.x.toFixed(3),y:+o.y.toFixed(3)});ap(()=>{(P.lines=P.lines||[]).push({id:G.uid('l'),kind:'internal',a:r3(A),b:r3(B)})});toast(c==='ePerpL'?'垂線を引きました':'接線を引きました')})}
    if(c==='eFil'){const n=P.pts.length,ci=(ex.t??.5)<.5?eidx:(eidx+1)%n;PS.draft.filletDlg(P,ci);return}
    if(c==='eFil'||c==='eCham'){const n=P.pts.length,ci=(ex.t??.5)<.5?eidx:(eidx+1)%n;app.askNum(c==='eFil'?'角を丸める半径':'面取りの長さ（角から）',1,'cm').then(v=>{if(!(v>0))return;let ok=false;ap(()=>{ok=G.cornerCut(P,ci,+v,c==='eFil'?'r':'c');return ok});toast(ok?(c==='eFil'?'角を丸めました':'角を面取りしました'):'この角は丸められません')})}
    if(c==='eStraight')ap(()=>G.setBulge(P,eidx,0));if(c==='eSmooth')ap(()=>G.segSmooth(P,eidx));if(c==='eFlip')ap(()=>G.segFlip(P,eidx));
    if(c==='eToLine')app.askNum('内側へずらす距離（0でちょうど辺の上）',2,'cm').then(v=>{if(v==null||isNaN(v))return;const [a,c2]=G.segEnds(P,eidx),cv=G.curve(a,c2),nn=G.segNormal(P,eidx),N=cv?12:1,pts=[];for(let k=0;k<=N;k++){const tt=k/N,q=cv?G.bez(cv,tt):{x:a.x+(c2.x-a.x)*tt,y:a.y+(c2.y-a.y)*tt};pts.push({x:+(q.x-nn.x*v).toFixed(2),y:+(q.y-nn.y*v).toFixed(2)})}
      const pid2=G.uid('lp');ap(()=>{P.lines=P.lines||[];for(let k=0;k<N;k++)P.lines.push({id:G.uid('l'),kind:'internal',a:pts[k],b:pts[k+1],...(N>1?{path:pid2}:{})})});toast('辺を内部線としてコピーしました')});
    {const L=ex.il&&(P.lines||[]).find(q=>q.id===ex.il);if(L){const segAt=tt=>{const m={x:L.a.x+(L.b.x-L.a.x)*tt,y:L.a.y+(L.b.y-L.a.y)*tt};return m},pth=L.path||G.uid('lp');
      const splitL=ts=>ap(()=>{const pts=[L.a,...ts.map(segAt),L.b],i=P.lines.indexOf(L),nw=[];for(let k=0;k<pts.length-1;k++)nw.push({...JSON.parse(JSON.stringify(L)),id:k?G.uid('l'):L.id,a:{x:+pts[k].x.toFixed(2),y:+pts[k].y.toFixed(2)},b:{x:+pts[k+1].x.toFixed(2),y:+pts[k+1].y.toFixed(2)},path:pth});P.lines.splice(i,1,...nw)});
      const len=Math.hypot(L.b.x-L.a.x,L.b.y-L.a.y);
      if(c==='lLen')app.dialog('内部線の長さを変更',[['L','長さ (cm)',+len.toFixed(2)],['pv','起点（動かさない所）',app.opt.segPivot||'a',{a:'始点',m:'中央',b:'終点'}]],V=>{const v=V.L;if(v>0&&len>0){app.opt.segPivot=V.pv;store.set('opt',app.opt);const k=v/len;ap(()=>{if(V.pv!=='a'){/* 中央・終点を起点に：始点も動かす */const o={x:V.pv==='m'?(L.a.x+L.b.x)/2:L.b.x,y:V.pv==='m'?(L.a.y+L.b.y)/2:L.b.y},na={x:o.x+(L.a.x-o.x)*k,y:o.y+(L.a.y-o.y)*k},nb2={x:o.x+(L.b.x-o.x)*k,y:o.y+(L.b.y-o.y)*k};L.a=na;L.b=nb2;return}const nb={x:L.a.x+(L.b.x-L.a.x)*k,y:L.a.y+(L.b.y-L.a.y)*k};for(const o of P.lines)if(o!==L&&o.path&&o.path===L.path){if(Math.hypot(o.a.x-L.b.x,o.a.y-L.b.y)<1e-6)o.a={...nb}}L.b=nb});toast(`内部線の長さを ${app.fmtL(v,1)} にしました`)}});
      if(c==='lDiv')app.askNum('いくつに等分割しますか',2,'等分').then(v=>{v=Math.round(v);if(v>=2&&v<=50){splitL([...Array(v-1)].map((_,k)=>(k+1)/v));toast(`内部線を${v}等分しました`)}});
      if(c==='lSplitHere')splitL([ex.t??.5]);if(c==='lMid')splitL([.5]);
      if(c==='lSplitLen')app.askNum(`始点からの長さ（全体 ${app.fmtL(len,1)}）`,+(len/2).toFixed(1),'cm').then(v=>{if(v>0&&v<len)splitL([v/len])});
      if(c==='l3d')ap(()=>{if(L.no3d)delete L.no3d;else L.no3d=true});
      if(c==='lRev')ap(()=>{const a=L.a;L.a=L.b;L.b=a});
      if(c==='lEdge'||c==='lExt'||c==='lMark'){let k=0;app.apply(()=>{k=c==='lEdge'?(G.lineToEdge(P,L)?1:0):c==='lExt'?(G.lineExtend(P,L)?1:0):G.lineMarkEdge(P,L);return k>0});toast(k?(c==='lEdge'?'外周まで合わせました':c==='lExt'?'近くの線まで伸ばしました':`外周に点を ${k} 個足しました`):'交わる線が見つかりません');return}if(c==='lOff')app.askNum('ずらす距離（左が＋、右が−）',2,'cm').then(v=>{if(!v)return;const dx=L.b.x-L.a.x,dy=L.b.y-L.a.y,l=Math.hypot(dx,dy)||1,nx=-dy/l*v,ny=dx/l*v,grp=L.path?P.lines.filter(o=>o.path===L.path):[L],np=G.uid('lp');ap(()=>{for(const o of grp)P.lines.push({...JSON.parse(JSON.stringify(o)),id:G.uid('l'),a:{x:o.a.x+nx,y:o.a.y+ny},b:{x:o.b.x+nx,y:o.b.y+ny},...(L.path?{path:np}:{})})})});
      if(c==='lDup')ap(()=>{P.lines.push({...JSON.parse(JSON.stringify(L)),id:G.uid('l'),a:{x:L.a.x+2,y:L.a.y+2},b:{x:L.b.x+2,y:L.b.y+2},path:undefined})});
      if(c==='lDel')delSel()}}
    if(/^z(F|FF|B|BB)$/.test(c)){if(ex&&ex.il&&!E.mixGet(app.sel).K.some(k=>k.id===ex.il))app.select({type:'line',p:P.id,l:ex.il});document.body.dispatchEvent(new KeyboardEvent('keydown',{code:c[1]==='F'?'BracketRight':'BracketLeft',key:c[1]==='F'?']':'[',ctrlKey:true,shiftKey:c.length===3,bubbles:true}))}
    if(c==='saE')E.saEdge(P,eidx);
    if(c==='stopE'){const id=P.pts[eidx].id;ap(()=>{P.stopE=P.stopE||{};if(P.stopE[id])delete P.stopE[id];else P.stopE[id]=1;if(!Object.keys(P.stopE).length)delete P.stopE});toast((P.stopE||{})[id]?'この辺で止めました。ここから下にずり落ちません':'ストップ位置を外しました')}
    if(c==='guide')makeGuide();if(c==='del')delSel();
    if(c==='cvG')app.convertSel('guide');if(c==='cvL')app.convertSel('line');if(c==='cvP')app.convertSel('piece');if(c==='gmir')E.xRefl(false);if(c==='gflv')E.xRefl(true);if(c==='gr90')E.xRot(-90);if(c==='gr-90')E.xRot(90);if(c==='gr180')E.xRot(180);if(c==='sclT')setTool('scale');if(c==='refT')setTool('reflect');if(c==='gdup')E.xMove(2,2,true);
    if(c==='gmove')app.dialog('移動',[['dx','水平方向 (cm)',0],['dy','垂直方向 (cm)',0]],v=>E.xMove(+v.dx||0,+v.dy||0),{any:1,mem:'tfMove'});if(c==='grot')app.dialog('回転',[['a','角度 (°)',90]],v=>E.xRot(-(+v.a||0)),{any:1,mem:'tfRot'});if(c==='gscl')app.dialog('拡大・縮小',[['sx','横 (%)',100],['sy','縦 (%)',100]],v=>E.xScale((+v.sx||100)/100,(+v.sy||100)/100),{any:1,mem:'tfScale'});
    if(c==='gdel')delSel();if(c==='grel')releaseGuide();if(c==='grelL')releaseGuide('line');if(c==='grelP')releaseGuide('piece');if(c==='glock'){app.opt.glock=!app.opt.glock;store.set('opt',app.opt);app.syncIb()}if(c==='ghide'){app.opt.guides=app.opt.guides===false;store.set('opt',app.opt);E.render()}
    if(c==='gclear')ap(()=>{app.st.guides=[];app.sel={type:null}});
    if(c==='fit'){E.fit();E.render()}if(c==='rul'){app.opt.rulers=!app.opt.rulers;store.set('opt',app.opt);E.render()}
    if(c==='paste'&&clip){pasteClip('center')}
    if(c==='pinDelAll'&&S){for(const i of S.pins)S.w[i]=1;S.pins.clear();S.settled=false;S.wake=S.t;updateMeshes();toast('ピンをすべて削除しました')}
    if(c==='pinDelPc'&&S&&P){const pp=S.pieces.find(q=>q.pc.id===P.id);if(pp)for(const i of [...S.pins])if(i>=pp.start&&i<pp.end){S.pins.delete(i);S.w[i]=1}S.settled=false;S.wake=S.t;updateMeshes();toast(`「${P.name}」のピンを削除しました`)}
    if(c==='m3Close'){M3.closed=true;m3Draw()}if(c==='m3Clear'){M3.pts=[];M3.closed=false;m3Draw()}
    if(c==='tackDelAll')app.apply(()=>{app.st.tacks=[];return true});
    if(c==='ctag'){const tc=b.dataset.tc,ids=selIds();app.apply(()=>{for(const id of ids.length?ids:[P.id]){const Q=piece(id);if(!Q)continue;if(tc)Q.ctag=tc;else delete Q.ctag}return true})}
    if(c==='unfrAll')app.apply(()=>{for(const q of app.st.pieces)delete q.frozen;return true});if(c==='actAll')app.apply(()=>{for(const q of app.st.pieces)delete q.simOff;return true});
    if(c==='arrTog')app.toggleArrDots();if(c==='avTog'){app.opt.hideAv=!app.opt.hideAv;store.set('opt',app.opt);bodyView()}
    }catch(err){toast(String(err))}app.panel();E.render()}}
E.onContext=(e,pid,gid,ei,ex)=>ctxMenu(e.clientX,e.clientY,pid,gid,ei,false,ex);
app.ctxMenu=ctxMenu;

/* ---------- ツールバー ---------- */
$('#preset').innerHTML='<option value="">テンプレートから新規…</option>'+Object.entries(PS.presets).map(([k,v])=>`<option value="${k}">${esc(v.name)}</option>`).join('');
$('#preset').onchange=e=>{if(e.target.value)app.newFrom(e.target.value);e.target.value=''};
app.grp=store.get('grp',{});
/* ツールバーの列数（1〜4）。2D・3D それぞれ、右端のつまみをドラッグして変える。前の版の「2列」(tb2) も引き継ぐ */
const TB_MAX=4,tbKey=id=>id==='tools3'?'tbCols3':'tbCols',tbCols=id=>Math.max(1,Math.min(TB_MAX,Math.round(+app.opt[tbKey(id)])||(id==='tools'&&app.opt.tb2?2:1)));
const tbBtn=id=>{const n=tbCols(id),l=n>1?'ツールバーを1列に戻す':'2列に広げる（右端のドラッグで4列まで）';return`<button class="tbcol" data-tbcol aria-label="${l}" data-tip="${l}">${n>1?'«':'»'}</button>`};
const tbApply=id=>{const n=tbCols(id),el=$('#'+id),g=$('#'+id+'Grip');el.classList.toggle('two',n>1);el.parentElement.style.setProperty('--tn',n);el.parentElement.classList.toggle('tbwide',n>1);if(g)g.setAttribute('aria-valuenow',n)};
function setTbCols(id,n){n=Math.max(1,Math.min(TB_MAX,n));if(n===tbCols(id))return;app.opt[tbKey(id)]=n;if(id==='tools')delete app.opt.tb2;store.set('opt',app.opt);id==='tools'?drawPal():drawPal3();setTimeout(()=>dispatchEvent(new Event('resize')),30)}
/* 3Dの出し入れ：3Dは左に出るので、矢印は → で出す・← でしまう */
const off3Btn=()=>{const no=$('#pg-work').classList.contains('off3'),l=no?'3Dを表示':'3Dをしまう（2Dだけにして軽くする）';return`<button class="tb" id="off3B" data-off3 aria-label="${l}" data-tip="${l}"><svg viewBox="0 0 24 24"><path d="M3 3.5H8L9.5 5V6.5L8 8L9.5 9.5V11L8 12.5H3M5 8H8M13.5 3.5H18L21 6.5V9.5L18 12.5H13.5Z"/><path d="${no?'M3.5 18.5H20M16.5 15L20 18.5L16.5 22':'M20.5 18.5H4M7.5 15L4 18.5L7.5 22'}"/></svg></button>`};
function drawPal(){const HID=app.opt.tbHide||[];tbApply('tools');$('#tools').innerHTML=tbBtn('tools')+off3Btn()+'<hr>'+TOOLS.filter((t0,i,A)=>!t0||!HID.includes(t0[0])).map(t0=>{if(!t0)return'<hr>';const g=GROUPS[t0[0]],cur=g&&g.includes(app.grp[t0[0]])?app.grp[t0[0]]:t0[0],t=TL.find(x=>x[0]===cur);
  return `<button class="tb${(app.toolRaw||app.tool)===cur?' on':''}${g?' grp':''}" data-tool="${t[0]}"${g?` data-grp="${t0[0]}"`:''} aria-label="${t[1]}${t[2]?' ('+t[2]+')':''}">${'<svg viewBox="0 0 24 24">'+ICON[t[0]]+'</svg>'}</button>`}).join('')+fsHTML()+`<button class="tb tbmore" id="tbMore" aria-label="ツールバーを編集（すべてのツール）" title="ツールバーを編集（すべてのツール）"><svg viewBox="0 0 24 24"><circle cx="6" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="18" cy="12" r="1.6" fill="currentColor"/></svg></button>`}
/* ---------- 塗りと線（イラレのツールバー下の四角）：選んでいるパーツ・線の色。何も選んでいないときは、これから描く形の色 ---------- */
app.fsAct=store.get('fsAct','fill');
const FS_AUTO={fill:'#8a7b5a',stroke:'#d9dde5'};
const fsGet=P=>G.isLine(P)?{fill:P.open?null:(P.lfill||'none'),stroke:P.stroke||'#e4e4e4'}:{fill:P.color||'none',stroke:P.lc||null};
function fsCur(){const T=app.sel.type==='text'&&(app.st.texts||[]).find(x=>x.id===app.sel.t);if(T)return{fill:T.c||'#000000',stroke:T.sc||'none',txt:T};const L=selIds().map(piece).filter(Boolean);if(L.length)return{...fsGet(L[0]),sel:L};return{fill:app.opt.defFill||null,stroke:app.opt.defStroke||null,sel:null}}
const fsSw=(v,auto)=>v==='none'?'none':(v||auto);
function fsHTML(){const c=fsCur(),A=app.fsAct==='stroke'?'stroke':'fill',kk=id=>{const k=PS.keys&&PS.keys.keyOf(id);return k?` (${k})`:''};
  const sq=w=>{const v=fsSw(c[w],FS_AUTO[w]);return`<button class="fsq fs-${w}${A===w?' act':''}${v==='none'?' none':''}" data-fs="${w}" data-tip="${w==='fill'?'塗り':'線'}（クリックで色を選ぶ）${kk('x:fsToggle')}" style="--c:${v==='none'?'transparent':v}"></button>`};
  return`<div class="fsw" id="fsw"><div class="fsbox">${A==='fill'?sq('stroke')+sq('fill'):sq('fill')+sq('stroke')}<button class="fsx fsswap" data-fsx="swap" data-tip="塗りと線を入れ替え${kk('x:fsSwap')}"><svg viewBox="0 0 12 12"><path d="M3 9V4.5A1.5 1.5 0 0 1 4.5 3H9"/><path d="M7.3 1.3L9 3 7.3 4.7M1.3 7.3L3 9l1.7-1.7"/></svg></button><button class="fsx fsdef" data-fsx="def" data-tip="初期設定の塗りと線${kk('x:fsDef')}"><i></i><i></i></button></div><button class="fsx fsnone" data-fsx="none" data-tip="なし（${A==='fill'?'塗り':'線'}を消す）"><svg viewBox="0 0 12 12"><rect x="1.5" y="1.5" width="9" height="9" fill="#fff" stroke="#888"/><path d="M2 10L10 2" stroke="#e23" stroke-width="1.4"/></svg></button></div>`}
const fsUpd=()=>{const w=$('#fsw');if(!w)return;const t=document.createElement('div');t.innerHTML=fsHTML();w.replaceWith(t.firstChild)};app.fsUpd=fsUpd;
app.fsSet=(w,v)=>fsSet(w,v);function fsSet(w,v){const c=fsCur();if(c.txt){/* 文字の塗りと線（イラレと同じ。一部の文字を選んでいればそこだけ） */const T=c.txt,X=PS.text,rs=app.txSel&&app.txSel.t===T.id&&app.txSel.b>app.txSel.a&&app.txSel.v===T.t?app.txSel:null,key=w==='fill'?'c':'sc',val=v||(w==='fill'?'#000000':'');
    app.apply(()=>{if(rs)X.setRange(T,rs.a,rs.b,key,val);else if(val)T[key]=val;else delete T[key];return true});if(!rs)X.remember(T);fsUpd();return}
  if(c.sel){const L=c.sel;if(w==='fill'&&v==='none'&&L.some(P=>!G.isLine(P))){toast('パーツは塗りなしにできません（2Dの「表示」→「塗りなし」で線だけにできます）');return}
    app.apply(()=>{for(const P of L){if(G.isLine(P)){if(w==='fill'){if(P.open)continue;if(!v||v==='none')delete P.lfill;else P.lfill=v}else{if(v)P.stroke=v;else delete P.stroke}}else{if(w==='fill')P.color=v||FS_AUTO.fill;else{if(v)P.lc=v;else delete P.lc}}}return true});if(w==='fill')refreshMats()}
  else{const k=w==='fill'?'defFill':'defStroke';if(v)app.opt[k]=v;else delete app.opt[k];store.set('opt',app.opt)}fsUpd()}
app.fsToggle=()=>{app.fsAct=app.fsAct==='stroke'?'fill':'stroke';store.set('fsAct',app.fsAct);fsUpd()};
app.fsSwap=()=>{const c=fsCur();if(c.txt){const T=c.txt;app.apply(()=>{const f=T.c||'#000000',st=T.sc||'none';T.c=st;if(f==='none')delete T.sc;else T.sc=f;return true});PS.text.remember(T);fsUpd();return}if(c.sel){const L=c.sel;if(L.some(P=>!G.isLine(P))&&fsSw(c.stroke,FS_AUTO.stroke)==='none'){toast('線が「なし」なので入れ替えられません');return}
    app.apply(()=>{for(const P of L){const g=fsGet(P);if(G.isLine(P)){if(P.open)continue;const f=g.fill,st=g.stroke;if(st==='none')delete P.lfill;else P.lfill=st;P.stroke=f==='none'?'none':f}else{const f=g.fill,st=g.stroke||getComputedStyle(document.querySelector('#svg .pc:not(.on)')||document.body).stroke;P.color=/^#/.test(st)?st:FS_AUTO.stroke;if(f&&f!=='none')P.lc=f}}return true});refreshMats()}
  else{const f=app.opt.defFill,st=app.opt.defStroke;if(st)app.opt.defFill=st;else delete app.opt.defFill;if(f)app.opt.defStroke=f;else delete app.opt.defStroke;store.set('opt',app.opt)}fsUpd()};
app.fsDefault=()=>{const c=fsCur();if(c.txt){const T=c.txt;app.apply(()=>{T.c='#000000';delete T.sc;return true});fsUpd();return}if(c.sel){app.apply(()=>{for(const P of c.sel){if(G.isLine(P)){P.stroke='#000000';if(!P.open)P.lfill='#ffffff'}else{P.color='#ffffff';P.lc='#000000'}}return true});refreshMats()}else{app.opt.defFill='#ffffff';app.opt.defStroke='#000000';store.set('opt',app.opt)}app.fsAct='fill';store.set('fsAct','fill');fsUpd()};
{let pk=null;const pick=(w,b)=>{if(!pk){pk=document.createElement('input');pk.type='color';pk.className='fspick';pk.setAttribute('aria-hidden','true');pk.tabIndex=-1;document.body.appendChild(pk);pk.addEventListener('change',()=>fsSet(pk.dataset.w,pk.value))}
    const c=fsCur(),v=fsSw(c[w],FS_AUTO[w]),r=b.getBoundingClientRect();pk.dataset.w=w;pk.value=/^#[0-9a-f]{6}$/i.test(v)?v:/^#[0-9a-f]{3}$/i.test(v)?'#'+[...v.slice(1)].map(x=>x+x).join(''):FS_AUTO[w];pk.style.left=r.right+'px';pk.style.top=r.top+'px';try{pk.showPicker?pk.showPicker():pk.click()}catch(e){pk.click()}};
  $('#tools').addEventListener('click',e=>{const q=e.target.closest('[data-fs]');if(q){e.stopPropagation();const w=q.dataset.fs;if(app.fsAct!==w){app.fsAct=w;store.set('fsAct',w)}fsUpd();pick(w,$('#fsw [data-fs="'+w+'"]')||q);return}
    const x=e.target.closest('[data-fsx]');if(!x)return;e.stopPropagation();const k=x.dataset.fsx;if(k==='swap')app.fsSwap();else if(k==='def')app.fsDefault();else if(k==='none')fsSet(app.fsAct==='stroke'?'stroke':'fill','none')},true);
  /* 選び直した・元に戻した時なども四角の色を合わせる */let ft=0;const later=()=>{if(ft)return;ft=requestAnimationFrame(()=>{ft=0;fsUpd()})};const oS=app.select;app.select=function(...a){const r=oS.apply(this,a);later();return r};const oc=app.commit;app.commit=function(...a){const r=oc.apply(this,a);later();return r};if(E.render){const oR=E.render;E.render=function(...a){const r=oR.apply(this,a);later();return r}}}
/* これから描く形に、塗りと線の色を使う（ツールで描いた時だけ） */{const nP=PS.newPiece,DRAW=['pen','curve','pencil','rect','rrect','ellipse','poly','star'],TCOL=['#5a7b8a','#8a7b5a','#6f7f9a','#7a8a6a'];
  PS.newPiece=(...a)=>{const P=nP(...a),o=a[2]||{},d=app.opt;if(!DRAW.includes(app.tool))return P;if(G.isLine(P)){if(d.defStroke)P.stroke=d.defStroke;if(d.defFill&&d.defFill!=='none')P.lfill=d.defFill}else if(TCOL.includes(o.color)){if(d.defFill&&d.defFill!=='none')P.color=d.defFill;if(d.defStroke&&d.defStroke!=='none')P.lc=d.defStroke}return P}}
drawPal();
/* イラレの「ツールバーを編集」：すべてのツールの一覧。クリックで使う・チェックでツールバーに出す／隠す */
document.addEventListener('click',e=>{const b=e.target.closest('#tbMore');if(!b)return;e.stopPropagation();document.querySelectorAll('.fly').forEach(m=>m.remove());const m=document.createElement('div');m.className='fly allt';
  const draw=()=>{const HID=app.opt.tbHide||[];m.innerHTML=`<div class="allh">すべてのツール<span>オフでツールバーから隠れます（ここからは使えます）</span></div><div class="allg">`+TOOLS.filter(Boolean).map(t0=>{const ks=GROUPS[t0[0]]||[t0[0]];return`<div class="allr"><label class="allc"><input type="checkbox" data-pin="${t0[0]}"${HID.includes(t0[0])?'':' checked'}></label>`+ks.map(k=>{const t=TL.find(x=>x[0]===k);return t?`<button data-t="${k}" data-h="${t0[0]}" title="${esc(t[1])}${t[2]?' ('+t[2]+')':''}"><svg viewBox="0 0 24 24">${ICON[k]||''}</svg></button>`:''}).join('')+`<span class="alln">${esc(TL.find(x=>x[0]===t0[0])[1])}</span><span class="allo"><button data-up="${t0[0]}" title="上へ">↑</button><button data-dn="${t0[0]}" title="下へ">↓</button></span></div>`}).join('')+`</div><div class="btns"><button class="btn" data-reset>初期設定に戻す（表示と並び）</button></div>`};draw();
  document.body.appendChild(m);const r=b.getBoundingClientRect();m.style.left=r.right+6+'px';m.style.top=Math.max(8,Math.min(innerHeight-m.offsetHeight-8,r.top-200))+'px';m.style.maxHeight=(innerHeight-parseFloat(m.style.top)-8)+'px';
  const off=k=>{if(!m.contains(k.target)&&!k.target.closest('#tbMore')){m.remove();document.removeEventListener('pointerdown',off,true)}};setTimeout(()=>document.addEventListener('pointerdown',off,true));
  m.addEventListener('change',k=>{const c=k.target.closest('[data-pin]');if(!c)return;const H=new Set(app.opt.tbHide||[]);c.checked?H.delete(c.dataset.pin):H.add(c.dataset.pin);app.opt.tbHide=[...H];store.set('opt',app.opt);drawPal()});
  m.addEventListener('click',k=>{if(k.target.closest('[data-reset]')){app.opt.tbHide=[];delete app.opt.tbOrder;TOOLS.splice(0,TOOLS.length,...TOOLS0);store.set('opt',app.opt);drawPal();draw();return}{const u=k.target.closest('[data-up],[data-dn]');if(u){k.stopPropagation();const key=u.dataset.up||u.dataset.dn,dir=u.dataset.up?-1:1,i=TOOLS.findIndex(t=>t&&t[0]===key);let j=i+dir;if(j>=0&&j<TOOLS.length){/* 区切り線をまたいだら区切りの向こう側へ */const t=TOOLS[i];TOOLS.splice(i,1);TOOLS.splice(j,0,t);app.opt.tbOrder=TOOLS.map(t=>t?t[0]:0);store.set('opt',app.opt);drawPal();draw()}return}}const t=k.target.closest('[data-t]');if(!t)return;if(GROUPS[t.dataset.h])app.grp[t.dataset.h]=t.dataset.t;setTool(t.dataset.t);drawPal();m.remove()})},true);
/* 長押し（または右クリック）で仲間のツールを選ぶ */
{let lt=null;const fly=b=>{document.querySelectorAll('.fly').forEach(m=>m.remove());const head=b.dataset.grp,m=document.createElement('div');m.className='fly';
    m.innerHTML=`<div class="flyRow"><div class="flyL">`+GROUPS[head].map(k=>{const t=TL.find(x=>x[0]===k);return`<button data-t="${k}"><svg viewBox="0 0 24 24">${ICON[k]}</svg>${t[1]}${t[2]?`<kbd>${t[2]}</kbd>`:''}</button>`}).join('')+(head==='mkl'&&PS.marks?'<div style="border-top:1px solid var(--line);margin:4px 0"></div>'+PS.marks.QUICK.map(k=>`<button data-t="mkl" data-mkl="${k}">${PS.marks.swatch(k)}${PS.marks.LINES[k].n}</button>`).join(''):'')+`</div><button class="flyTear" data-tear title="切り離す（別の小さな窓にする）">▶</button></div>`;document.body.appendChild(m);const r=b.getBoundingClientRect();m.style.left=r.right+4+'px';m.style.top=Math.max(4,Math.min(r.top,innerHeight-m.offsetHeight-8))+'px';
    const off=e=>{if(!m.contains(e.target)){m.remove();document.removeEventListener('pointerdown',off,true)}};setTimeout(()=>document.addEventListener('pointerdown',off,true));
    m.onclick=e=>{if(e.target.closest('[data-tear]')){m.remove();tearOff(head,b.getBoundingClientRect());return}const x=e.target.closest('[data-t]');if(!x)return;app.grp[head]=x.dataset.t;store.set('grp',app.grp);m.remove();setTool(x.dataset.t)}};
  $('#tools').addEventListener('pointerdown',e=>{const b=e.target.closest('[data-grp]');if(!b)return;lt=setTimeout(()=>{lt='done';fly(b)},420)});
  $('#tools').addEventListener('pointerup',()=>{if(lt&&lt!=='done')clearTimeout(lt);setTimeout(()=>lt=null)});
  $('#tools').addEventListener('contextmenu',e=>{const b=e.target.closest('[data-grp]');if(b){e.preventDefault();fly(b)}});
  $('#tools').addEventListener('click',e=>{if(lt==='done'){e.stopImmediatePropagation();lt=null}},true)}
const setTool=t=>{if(E.tmpEnd)E.tmpEnd();if(t==='select'||t==='direct')E.lastSelT=t;if(app.tool==='curve'&&t!=='curve'&&E.curveDone)E.curveDone(false);/* ガイドのペンで描きかけのままツールを変えても、ガイドとして仕上げる */if(GBASE[app.toolRaw]&&t!==app.toolRaw&&E.isPen&&E.isPen()&&E.finishPen){try{E.finishPen()}catch(e){}}setTimeout(()=>document.querySelectorAll('.tearP').forEach(w=>w._draw&&w._draw()));app.tool=t;app.pending=null;app.multi=null;E.cancel();for(const [h,g] of Object.entries(GROUPS))if(g.includes(t)&&app.grp[h]!==t&&(app.grp[h]||h)!==t){app.grp[h]=t;store.set('grp',app.grp)}drawPal();if(PS.marks)PS.marks.bar();app.hint(t==='select'&&app.sel.type==='edge'?'選んだ辺だけ動きます（全体を動かす時は、パーツの中をクリックしてからドラッグ）':undefined);app.panel();E.render()};app.setTool=setTool;
/* イラレと同じ：ツールの仲間を「切り離す」と、小さな窓になって置いておける */
function tearOff(head,r){document.querySelector(`.tearP[data-head="${head}"]`)?.remove();const w=document.createElement('div');w.className='tearP';w.dataset.head=head;
  const draw=()=>{w.innerHTML=`<div class="tearH"><button data-x title="閉じる">×</button></div><div class="tearB">`+GROUPS[head].map(k=>{const t=TL.find(x=>x[0]===k);return t?`<button class="tb${(app.toolRaw||app.tool)===k?' on':''}" data-t="${k}" data-tool-tip="${k}" aria-label="${esc(t[1])}${t[2]?' ('+t[2]+')':''}" data-tip="${esc(t[1])}${t[2]?' ('+t[2]+')':''}"><svg viewBox="0 0 24 24">${ICON[k]||''}</svg></button>`:''}).join('')+'</div>'};draw();w._draw=draw;
  document.body.appendChild(w);w.style.left=Math.min(innerWidth-w.offsetWidth-8,r.right+8)+'px';w.style.top=r.top+'px';
  w.addEventListener('click',e=>{if(e.target.closest('[data-x]')){w.remove();return}const b=e.target.closest('[data-t]');if(b){app.grp[head]=b.dataset.t;store.set('grp',app.grp);setTool(b.dataset.t)}});
  w.querySelector('.tearH').addEventListener('pointerdown',e=>{if(e.target.closest('[data-x]'))return;const x0=e.clientX-w.offsetLeft,y0=e.clientY-w.offsetTop;const mv=ev=>{w.style.left=(ev.clientX-x0)+'px';w.style.top=Math.max(0,ev.clientY-y0)+'px'},up=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up)};addEventListener('pointermove',mv);addEventListener('pointerup',up)})}
let tbLast=null;$('#tools').addEventListener('click',e=>{if(e.target.closest('[data-tbcol]')){e.stopPropagation();setTbCols('tools',tbCols('tools')>1?1:2)}},true);
/* 右端のつまみ：ドラッグで列数、ダブルクリックで1列⇔2列、フォーカス中は ←→ */
for(const id of ['tools','tools3']){const g=$('#'+id+'Grip');let on=false;/* つまみの高さはツールバーと同じに（下の空いた所のクリックをじゃましない） */new ResizeObserver(()=>{const h=$('#'+id).offsetHeight;g.style.height=h+'px';g.style.visibility=h?'':'hidden'}).observe($('#'+id));const end=()=>{on=false;g.classList.remove('on')};
  g.addEventListener('pointerdown',e=>{if(e.button)return;e.preventDefault();on=true;g.classList.add('on');g.setPointerCapture(e.pointerId)});
  g.addEventListener('pointermove',e=>{if(!on)return;const el=$('#'+id),w=parseFloat(getComputedStyle(el).getPropertyValue('--tc'))||36;setTbCols(id,Math.round((e.clientX-el.getBoundingClientRect().left)/w))});
  g.addEventListener('pointerup',end);g.addEventListener('pointercancel',end);g.addEventListener('dblclick',()=>setTbCols(id,tbCols(id)>1?1:2));
  g.addEventListener('keydown',e=>{const d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(d){e.preventDefault();e.stopPropagation();setTbCols(id,tbCols(id)+d)}})}
$('#tools').onclick=e=>{const b=e.target.closest('[data-tool]');if(!b)return;const t=b.dataset.tool,now=performance.now();/* イラレと同じ：⌥＋クリックで同じグループの次のツールへ */if(e.altKey){const g=Object.values(GROUPS).find(L=>L.includes(t));if(g&&g.length>1){const nx=g[(g.indexOf(t)+1)%g.length];tbLast=null;setTool(nx);const T=TL.find(x=>x[0]===nx);T&&toast(T[1]+(T[2]?'（'+T[2]+'）':''));return}}/* ツールバーは押すたびに描き直すのでブラウザの dblclick が来ない：自前で2回目を判定 */if(tbLast&&tbLast.t===t&&now-tbLast.at<400){tbLast=null;toolDbl(t);return}tbLast={t,at:now};setTool(t)};
/* イラレと同じ：ツールのアイコンをダブルクリックすると、そのツールのダイアログ（選択→移動、回転→回転…）。手のひら→全体表示、ズーム→100% */
const toolDbl=t=>{
  if(t==='select'||t==='direct'){if(app.sel.type)app.tfDlg('move');else toast('先に動かしたい物を選んでください');return}
  if(['rotate','scale','reflect'].includes(t)){if(app.sel.type)app.tfDlg(t);else toast('先に変形したい物を選んでください');return}
  if(t==='hand'){E.fit();E.render();return}
  if(t==='zoom'){const sv=$('#svg');if(sv&&sv.clientWidth&&E.view)E.zoom(sv.clientWidth/E.view.w/(96/2.54));return}
  /* そのほかのツール：イラレの「ツールオプション」と同じく、そのツールの設定を出す（プロパティの「ツール設定」） */
  PS.showPanel&&PS.showPanel('panel');const dk=$('#dock');if(dk&&dk.classList.contains('off'))$('#dockT').click();setTimeout(()=>{const h=[...document.querySelectorAll('#panel h3')].find(x=>/ツール設定|アンカーとハンドル|オプション/.test(x.textContent));if(h){PS.panelSec&&PS.panelSec.reveal(h);h.scrollIntoView({block:'start',behavior:'smooth'});h.classList.add('flash');setTimeout(()=>h.classList.remove('flash'),1200)}else toast('このツールには設定がありません')},80)};
$('#undo').onclick=doUndo;$('#redo').onclick=doRedo;
$('#dockT').onclick=()=>{$('#dock').classList.toggle('off');$('#dock').style.width=$('#dock').classList.contains('off')?'':lay.dock+'px';$('#dockT').classList.toggle('on',!$('#dock').classList.contains('off'));requestAnimationFrame(()=>E.render())};$('#dockT').classList.add('on');
/* 「プロパティ」ボタンを矢印アイコンに：開いている時は ›（押すと右へしまう）、閉じている時は ‹（押すと開く） */
{const b=$('#dockT'),upd=()=>{const open=!$('#dock').classList.contains('off');b.innerHTML=`<svg viewBox="0 0 24 24" class="mxi"><path d="${open?'M9 5l7 7-7 7':'M15 5l-7 7 7 7'}"/><path d="M20 4v16" opacity=".55"/></svg>`;b.dataset.tip=open?'パネルを閉じる':'パネルを開く';b.removeAttribute('title');b.setAttribute('aria-label',b.dataset.tip)};
  b.classList.add('mxb');upd();b.addEventListener('click',()=>setTimeout(upd));new MutationObserver(upd).observe($('#dock'),{attributes:true,attributeFilter:['class']})}
/* マウスがどちらの画面上にあるか（Spaceの意味を切り替える） */
/* 2D・3D の画面をクリックしたら、プロパティなどの欄からフォーカスを外す（入れた数字は確定。欄に残ると Delete で選んだ物を消せない） */for(const el of [$('.v2'),$('#v3')])el&&el.addEventListener('pointerdown',e=>{const ae=document.activeElement;if(!ae||ae===document.body||ae.id==='memoEd'||!ae.matches('input,select,textarea,[contenteditable]'))return;if(e.target.closest&&e.target.closest('input,select,textarea,button,label,[contenteditable]'))return;ae.blur()},true);
let over='2d';$('.v2').addEventListener('pointerenter',()=>over='2d');$('#v3').addEventListener('pointerenter',()=>over='3d');
let clip=null;app.hasClip=()=>!!(clip&&clipN());
const nudge=(dx,dy)=>{const s=app.sel;if(s.type==='text'&&!(s.tx||[]).length){const T=(app.st.texts||[]).find(x=>x.id===s.t);if(T)app.apply(()=>{T.x=+(T.x+dx).toFixed(3);T.y=+(T.y+dy).toFixed(3);return true});return}/* 混ざった選択・ガイドも矢印キーで動かす（イラレと同じ） */if(E.mixMany&&s.type!=='point'&&s.type!=='edge'&&(E.mixMany(s)||['guide','line','ishape'].includes(s.type))){const M=E.mixMoveList(s);app.apply(()=>{E.mixApply(M,dx,dy);return true});return}const P=piece(s.p);if(!P)return;if((s.xtra||[]).length){app.apply(()=>{for(const o of E.selMoveList()){o.pp.x+=dx;o.pp.y+=dy}return true});return}app.apply(()=>{if(s.type==='point'){for(const m of [{p:s.p,i:s.i},...(s.more||[])]){const Q=piece(m.p),q=Q&&Q.pts[m.i];if(q){q.x+=dx;q.y+=dy}}return true}if(s.type==='edge'){/* 辺を選んでいるときは、その辺だけを動かす（曲線は角から角までをひとまとめに。ドラッグと同じ） */const L=E.edgeMoveList();for(const o of L){o.pp.x=o.x+dx;o.pp.y=o.y+dy}return L.length>0}P.ox+=dx;P.oy+=dy;return true})};
/* クリップボード（イラレと同じ：パーツ・内部線・内部の図形・ガイド・文字を、選んでいる物まるごと）：{P:パーツ, K:[{p,t,it}] 内部線・図形, D:ガイド, T:文字} */
const clipN=()=>clip?(clip.P.length+clip.K.length+clip.D.length+clip.T.length):0;
function clipTake(cut){const s=app.sel||{},M=E.mixGet?E.mixGet(s):{P:[],K:[],D:[]},pids=s.type==='text'?[]:selIds().filter(id=>piece(id)),C={P:[],K:[],D:[],T:[]};
  for(const id of pids)C.P.push(JSON.parse(JSON.stringify(piece(id))));
  for(const k of M.K){if(pids.includes(k.p))continue;const Q=piece(k.p),it=Q&&(k.t==='line'?(Q.lines||[]):(Q.shapes||[])).find(x=>x.id===k.id);if(it)C.K.push({p:k.p,t:k.t,it:JSON.parse(JSON.stringify(it))})}
  for(const id of M.D){const g=(app.st.guides||[]).find(x=>x.id===id);if(g)C.D.push(JSON.parse(JSON.stringify(g)))}
  for(const id of M.T||[]){if(s.type==='text'&&id===s.t)continue;const T=(app.st.texts||[]).find(x=>x.id===id);if(T)C.T.push(JSON.parse(JSON.stringify(T)))}
  if(s.type==='text'){const T=(app.st.texts||[]).find(x=>x.id===s.t);if(T){C.T.unshift(JSON.parse(JSON.stringify(T)));try{navigator.clipboard&&navigator.clipboard.writeText(T.t||'').catch(()=>{})}catch(e){}app._txClip=T.t||''}}
  const n=C.P.length+C.K.length+C.D.length+C.T.length;if(!n)return 0;clip=C;
  if(cut)app.apply(()=>{const goneP=new Set(C.P.map(P=>P.id).filter(id=>!(piece(id)||{}).locked));app.st.pieces=app.st.pieces.filter(P=>!goneP.has(P.id));app.st.seams=app.st.seams.filter(m=>![m.a,m.b].some(x=>G.parts(x).some(q=>goneP.has(q.p))));
    for(const k of C.K){const Q=piece(k.p);if(!Q)continue;if(k.t==='line')Q.lines=(Q.lines||[]).filter(x=>x.id!==k.it.id);else Q.shapes=(Q.shapes||[]).filter(x=>x.id!==k.it.id)}
    const gD=new Set(C.D.map(g=>g.id));app.st.guides=(app.st.guides||[]).filter(g=>!gD.has(g.id));const gT=new Set(C.T.map(T=>T.id));app.st.texts=(app.st.texts||[]).filter(T=>!gT.has(T.id));app.sel={type:null};return true});
  return n}
function pasteClip(mode){const C=clip;if(!C)return;let dx=0,dy=0;if(mode==='center'){const c=E.center();let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;const add=(x,y)=>{x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)};
    for(const P of C.P){const b=G.bbox(G.flat(P.pts));add(b.x0+P.ox,b.y0+P.oy);add(b.x0+b.w+P.ox,b.y0+b.h+P.oy)}for(const T of C.T)add(T.x,T.y);if(x0<1e9){dx=c.x-(x0+x1)/2;dy=c.y-(y0+y1)/2}}
  app.apply(()=>{const A=app.st.pieces,ids=selIds(),ix=ids.map(id=>A.findIndex(P=>P.id===id)).filter(i=>i>=0),ref=ix.length?A[mode==='back'?Math.min(...ix):Math.max(...ix)]:null;
    const nw=C.P.map(P=>{const Q=app.clonePiece(P,dx,dy);Q.name=P.name;if(ref&&(mode==='front'||mode==='back'))Q.lyr=ref.lyr;return Q});
    let at=mode==='back'?(ref?A.indexOf(ref):0):mode==='front'&&ref?A.indexOf(ref)+1:A.length;A.splice(at,0,...nw);if(typeof PS.layers==='object'&&app.sortByLayer)app.sortByLayer();
    /* 内部線・図形は元のパーツに（なければ選んでいるパーツに）、同じ位置へ */const nK=[],pmap={};for(const k of C.K){const Q=piece(k.p)||ref;if(!Q)continue;const c=JSON.parse(JSON.stringify(k.it));c.id=G.uid(k.t==='line'?'l':'sh');if(c.path)c.path=pmap[c.path]||(pmap[c.path]=G.uid('pa'));if(k.t==='line')(Q.lines||(Q.lines=[])).push(c);else(Q.shapes||(Q.shapes=[])).push(c);nK.push({p:Q.id,t:k.t,id:c.id})}
    const nD=C.D.map(g=>{const c=JSON.parse(JSON.stringify(g));c.id=G.uid('gd');(app.st.guides||(app.st.guides=[])).push(c);return c.id});
    const nT=C.T.map(T=>{const c=JSON.parse(JSON.stringify(T));c.id=G.uid('tx');c.x+=dx;c.y+=dy;(app.st.texts||(app.st.texts=[])).push(c);return c.id});
    if(nw.length+nK.length+nD.length+nT.length>1&&E.mixMake&&(nK.length||nD.length||nT.length)||nK.length||nD.length)app.sel=E.mixMake({P:nw.map(Q=>Q.id),K:nK,D:nD,T:nT});else if(nw.length)app.sel={type:'piece',p:nw[0].id,multi:nw.slice(1).map(Q=>Q.id)};else if(nT.length)app.sel={type:'text',t:nT[0]};return true});
  toast({front:'前面へペースト',back:'背面へペースト',place:'同じ位置にペースト',center:'ペースト'}[mode]+`（${clipN()}個）`)}
/* 複製した物どうしで新しいグループにする（元のグループに混ざらないように） */const regrp=L=>{const m={},gn=app.st.grpNames;for(const Q of L)if(Q.grp){const g=Q.grp;if(!m[g]){m[g]=G.uid('gp');if(gn&&gn[g])gn[m[g]]=gn[g]}Q.grp=m[g]}return L};
/* 選んでいる物を全部まとめてロック・隠す（パーツ・内部線・ガイド・文字）／すべて解除（イラレと同じ） */
const selObjs=()=>{const st=app.st,M=E.mixGet(app.sel),L=[];if(app.sel.type==='point'||app.sel.type==='edge')M.P=selIds();for(const id of M.P){const P=piece(id);if(P)L.push(P)}for(const k of M.K){const Q=piece(k.p);if(!Q)continue;const it=(k.t==='line'?Q.lines||[]:Q.shapes||[]).find(x=>x.id===k.id);if(!it)continue;if(it.path)L.push(...Q.lines.filter(x=>x.path===it.path));else L.push(it)}for(const id of M.D){const g=(st.guides||[]).find(x=>x.id===id);if(g)L.push(g)}for(const id of M.T){const T=(st.texts||[]).find(x=>x.id===id);if(T)L.push(T)}return L};
const markSel=(k,msg)=>{const L=selObjs();if(!L.length)return;app.apply(()=>{for(const o of L)o[k]=true;app.sel={type:null};return true});toast(msg)};
const unmarkAll=(k,fl,msg)=>{app.apply(()=>{let n=0;const st=app.st;for(const o of [...st.pieces.flatMap(P=>[P,...(P.lines||[]),...(P.shapes||[])]),...(st.guides||[]),...(st.texts||[])]){if(o[k]&&!o[fl]){delete o[k];n++}if(k==='hidden'&&o.hide3){delete o.hide3;n++}}return n>0});toast(msg)};
app.markSel=markSel;app.unmarkAll=unmarkAll;app.clipTake=clipTake;
/* ⌘D：変形の繰り返し（移動・複製移動・回転・拡大縮小・リフレクト）。内部線・ガイド・文字・アンカーでも */
app.again=()=>{const T=app.lastTf,s=app.sel;if(!T||!s.type)return;if(T.k&&T.k!=='move'){if(s.type==='point'||s.type==='edge')return;const sp=E.pivot;E.pivot=T.piv;try{app.tfDlg(T.k,{run:T})}finally{E.pivot=sp;app.lastTf=T}return}
  const dx=T.dx||0,dy=T.dy||0;if(s.type==='point'||s.type==='edge'){nudge(dx,dy);return}if(s.type==='btn'||s.type==='prt'){const P=piece(s.p),B=P&&((s.type==='btn'?P.buttons:P.prints)||[]).find(x=>x.id===(s.b||s.r));if(B)app.apply(()=>{let o=B;if(T.dup){o={...JSON.parse(JSON.stringify(B)),id:G.uid(s.type==='btn'?'b':'r')};(s.type==='btn'?P.buttons:P.prints).push(o);app.sel=s.type==='btn'?{type:'btn',p:P.id,b:o.id}:{type:'prt',p:P.id,r:o.id}}o.x+=dx;o.y+=dy;return true});return}
  const M=E.mixGet(s);if(M.K.length||M.D.length||M.T.length){E.xMove(dx,dy,T.dup);return}const ids=selIds();if(!ids.length)return;
  app.apply(()=>{if(T.dup){const nw=[];for(const id of ids){const P=piece(id);if(!P)continue;const Q=app.clonePiece(P,dx,dy);app.st.pieces.splice(app.st.pieces.indexOf(P)+1,0,Q);nw.push(Q)}if(!nw.length)return false;regrp(nw);app.sel={type:'piece',p:nw[0].id,multi:nw.slice(1).map(Q=>Q.id)}}else for(const id of ids){const P=piece(id);if(P&&!P.locked){P.ox+=dx;P.oy+=dy}}return true})};
function dup(P,dx,dy){const Q=app.clonePiece(P,dx,dy);app.apply(()=>{app.st.pieces.push(Q);app.select({type:'piece',p:Q.id});return true});return Q}
/* 重ね順キーの向き：イラレと同じく「]」で前・「[」で後ろ。JISキーボードは [ ] の位置（e.code）が US とずれるので、まず押した文字（e.key）で見る */
const zDir=e=>{const k=e.key;if(k===']'||k==='}'||k==='」'||k==='｝')return 1;if(k==='['||k==='{'||k==='「'||k==='｛')return -1;if(e.code==='BracketRight')return 1;if(e.code==='BracketLeft')return -1;return 0};
/* Enter で確定した欄（そのあと Delete で選んだ物を消せる）。打ち直したり欄をクリックしたら外す */let delCmt='';addEventListener('input',e=>{if(e.isTrusted)delCmt=''},true);addEventListener('pointerdown',()=>{delCmt=''},true);
addEventListener('keydown',e=>{
  if(location.hash==='#avatar')return;
  /* Space：チェックボックスやスライダー、ボタンにフォーカスが残っていても再生／着せ付けを優先（文字入力欄だけは除く） */
  const typing=e.target.matches('textarea,select,[contenteditable],input:not([type]),input[type=text],input[type=number],input[type=search],input[type=email],input[type=password]');
  if(e.code==='Space'&&!typing&&e.target.matches('input,select,button,summary,[role=button]'))e.target.blur();
  if(!typing&&E.cutKey&&E.cutKey(e)){e.preventDefault();e.stopImmediatePropagation();return}
  if(!typing&&app.tool==='pen'&&E.penKey&&E.penKey(e)){e.preventDefault();e.stopImmediatePropagation();return}
  else if(e.target.matches('input,select,textarea')){/* イラレと同じ：プロパティの欄にカーソルが残っていても、選んだ物を Delete で消す。
       ・チェックボックス・色などの欄、プルダウン（線の種類・線端など。文字は打たない欄）
       ・数字の欄も Enter で確定したあと（打ち直していない間）は欄の字ではなく選んだ物を消す（内部線の太さを変えたあとなど） */
    const tk=e.target.dataset&&e.target.dataset.k||e.target.id||'',done=delCmt&&delCmt===tk&&e.target.dataset.typed!=='1';
    if((e.key==='Delete'||e.key==='Backspace')&&app.sel&&app.sel.type&&(e.target.matches('select')||(!typing&&e.target.matches('input'))||(done&&e.target.matches('input')))){e.preventDefault();e.target.blur();delCmt='';delKey();return}
    if(e.key==='Enter'&&e.target.matches('input'))setTimeout(()=>{const a=document.activeElement;delCmt=a&&a.matches&&a.matches('input')?(a.dataset.k||a.id||''):''});else if(e.key!=='Shift'&&e.key!=='Meta'&&e.key!=='Control'&&e.key!=='Alt')delCmt='';return}
  if(E.slashKey&&!e.ctrlKey&&!e.metaKey&&E.slashKey(e)){e.preventDefault();e.stopImmediatePropagation();return}
  if(E.tools2Key&&E.tools2Key(e)){e.preventDefault();e.stopImmediatePropagation();return}
  if(E.pleatKey&&!e.ctrlKey&&!e.metaKey&&E.pleatKey(e)){e.preventDefault();e.stopImmediatePropagation();return}
  if(E.dartKey&&!e.ctrlKey&&!e.metaKey&&E.dartKey(e)){e.preventDefault();e.stopImmediatePropagation();return}
  const k=e.key.toLowerCase(),mod=e.ctrlKey||e.metaKey;
  /* ---- マーベラスと同じ：3D の上にマウスがある時のキー（2D の上ではイラレのキーのまま） ---- */
  if(over==='3d'&&page==='work'&&!e.repeat){const P3=selIds().map(piece).filter(Boolean),need=()=>{if(P3.length)return true;toast('先に3Dでパターンを選んでください');return false};
    const flag=(key,onMsg,offMsg)=>{e.preventDefault();if(!need())return;const on=!P3.every(Q=>Q[key]);app.apply(()=>{for(const Q of P3){if(on)Q[key]=true;else delete Q[key]}return true});toast(on?onMsg:offMsg)};
    if(mod&&!e.altKey&&!e.shiftKey){
      if(e.code==='KeyK'){flag('frozen','フリーズしました（⌘K で解除）','フリーズを解除しました');return}
      if(e.code==='KeyJ'){flag('simOff','無効にしました（⌘J で有効に）','有効化しました');return}
      if(e.code==='KeyH'){flag('strong','強化しました（⌘H で解除）','強化を解除しました');return}
      if(e.code==='KeyF'){e.preventDefault();if(!need())return;app.apply(()=>{for(const Q of P3){delete Q.shift;delete Q.ax;delete Q.p3;delete Q.r3;delete Q.t3}return true});buildSim(false);toast('3D配置をリセットしました');return}
      if(e.code==='KeyG'){e.preventDefault();if(!need())return;const s0=app.sel;for(const Q of P3){app.sel={type:'piece',p:Q.id};run('mirror')}app.select(s0);toast('左右反転しました');return}
      /* 重ね着：⌘[ 上に重ねる（外側）・⌘] 下に重ねる（内側） */
      if(zDir(e)){e.preventDefault();if(!need())return;const up=zDir(e)<0;app.apply(()=>{for(const Q of P3){Q.layer=Math.max(0,(Q.layer||0)+(up?1:-1));if(!Q.layer)delete Q.layer}return true});toast(up?'上に重ねました（外側へ）':'下に重ねました（内側へ）');return}}
    if(!mod&&!e.altKey&&e.shiftKey){
      if(e.code==='KeyA'){e.preventDefault();app.opt.hideAv=!app.opt.hideAv;store.set('opt',app.opt);bodyView();toast(app.opt.hideAv?'アバターを隠しました（⇧A で表示）':'アバターを表示しました');return}
      if(e.code==='KeyF'){e.preventDefault();app.toggleArrDots();return}
      if(e.code==='KeyW'){e.preventDefault();app.opt.hideCloth=!app.opt.hideCloth;store.set('opt',app.opt);vis3();toast(app.opt.hideCloth?'服を隠しました（⇧W で表示）':'服を表示しました');return}
      if(e.code==='KeyS'){e.preventDefault();$('#tSeam')&&$('#tSeam').click();toast(app.sim.seams?'3Dの縫い目線を表示（⇧S で隠す）':'3Dの縫い目線を隠しました');return}
      if(e.code==='KeyX'){e.preventDefault();app.view3(app.view3()==='xray'?'normal':'xray');toast(app.view3()==='xray'?'X線表示（⇧X で戻す）':'通常の表示');return}
      if(e.code==='KeyQ'){e.preventDefault();if(!need())return;app.apply(()=>{for(const Q of P3)Q.hide3=true;app.sel={type:null};return true});toast('3Dで隠しました（⇧C ですべて表示）');return}
      if(e.code==='KeyC'){e.preventDefault();app.apply(()=>{let n=0;for(const Q of app.st.pieces)if(Q.hide3){delete Q.hide3;n++}return n>0});toast('3Dのパターンをすべて表示しました');return}}
    if(!mod&&e.altKey&&!e.shiftKey&&/^Digit[1-57]$/.test(e.code)){e.preventDefault();const d=e.code.slice(-1);
      if(d==='7'){$('#tStrain')?$('#tStrain').click():(app.sim.strain=!app.sim.strain);return}
      const m={1:'normal',2:'normal',3:'sil',4:'xray',5:'wire'}[d];app.view3(m);toast({1:'表示：テクスチャ（厚み）',2:'表示：テクスチャ',3:'表示：単色（シルエット）',4:'表示：半透明（X線）',5:'表示：メッシュ（ワイヤーフレーム）'}[d]);return}
    if(!mod&&!e.altKey&&!e.shiftKey&&e.code==='KeyF'){e.preventDefault();focus3(P3);return}
    if(!mod&&!e.altKey&&e.key==='F10'){e.preventDefault();exportImage(null);return}
    if(!mod&&!e.altKey&&e.key==='F12'){e.preventDefault();app.renderDlg&&app.renderDlg();return}}
  /* ---- イラレ・マーベラス共通：⌘A すべてを選択・⇧⌘A 選択を解除・⇧⌘I 選択範囲を反転 ---- */
  if(mod&&!e.altKey&&e.code==='KeyA'&&page==='work'){e.preventDefault();if(e.shiftKey){if(E.isPen&&E.isPen()&&E.finishPen)E.finishPen();/* 描きかけのパスもそこで終える（イラレと同じ） */app.select({type:null});return}
    if(app.tool==='direct'&&over!=='3d'){const P0=piece(app.sel.p),L=(P0&&!P0.locked?[P0]:app.st.pieces.filter(P=>!P.hidden&&!P.locked&&P.kind!=='line')).flatMap(P=>P.pts.map((_,i)=>({p:P.id,i})));if(L.length){app.select({type:'point',p:L[0].p,i:L[0].i,more:L.slice(1)});E.render()}return}
    /* 2D はイラレと同じ：ガイド・内部線・文字も全部選ぶ */if(over!=='3d'&&PS.selAll){PS.selAll();return}
    const L=app.st.pieces.filter(q=>!q.hidden&&!q.locked&&!(over==='3d'&&q.hide3)).map(q=>q.id);if(L.length)app.select({type:'piece',p:L[0],multi:L.slice(1)});return}
  if(mod&&e.shiftKey&&!e.altKey&&e.code==='KeyI'&&page==='work'){e.preventDefault();app.selInverse();return}
  /* マーベラスと同じ（2D）：⇧Z 辺の長さを表示・⇧0 すべてを表示 */
  if(!mod&&!e.altKey&&e.shiftKey&&e.code==='KeyZ'&&page==='work'){e.preventDefault();app.opt.edgeLen=!app.opt.edgeLen;store.set('opt',app.opt);E.render();toast(app.opt.edgeLen?'辺の長さを表示（⇧Z で隠す）':'辺の長さを隠しました');return}
  if(!mod&&!e.altKey&&e.shiftKey&&e.code==='Digit0'&&page==='work'){e.preventDefault();E.fit();E.render();return}
  /* イラレと同じ：⌥⌘" でポイントにスナップ */if(mod&&e.altKey&&!e.shiftKey&&e.code==='Quote'){e.preventDefault();app.opt.snap_pt=app.opt.snap_pt===false?undefined:false;if(app.opt.snap_pt===undefined)delete app.opt.snap_pt;store.set('opt',app.opt);toast(app.opt.snap_pt===false?'ポイントにスナップ オフ':'ポイントにスナップ オン');E.render();return}
  /* イラレと同じ：⌘" でグリッド、⇧⌘" でグリッドにスナップ（日本語キーボードでは ⌘＠/⌘2 の位置にあるので、キーの場所＝Quote で判定） */if(mod&&!e.altKey&&(e.code==='Quote'||e.key==='"'||e.key==="'")){e.preventDefault();if(e.shiftKey){app.opt.snap=!app.opt.snap;toast(app.opt.snap?'グリッドにスナップ オン':'グリッドにスナップ オフ')}else{app.opt.grid=app.opt.grid===false;toast(app.opt.grid===false?'グリッド オフ':'グリッド オン')}store.set('opt',app.opt);E.render();app.panel();return}
  /* ⇧R：着せ直す（上のボタンの代わり） */if(!mod&&!e.altKey&&e.shiftKey&&e.code==='KeyR'){e.preventDefault();app.resim();return}
  /* グループ化（Ctrl/⌘+G）・解除（Ctrl/⌘+Shift+G） */
  /* ---- イラレのオブジェクトメニューのキー ---- */
  if(mod&&(k==='j'||e.code==='KeyJ')&&e.altKey){e.preventDefault();app.averagePts();return}
  if(mod&&k==='j'){e.preventDefault();if(app.joinPaths())return;if((app.sel.type==='edge'||app.sel.type==='point')&&app.joinEdges(true))return;if(app.sel.type==='edge'||app.sel.type==='point')return;app.joinPieces();return}
  if(e.metaKey&&e.ctrlKey&&['1','2','3'].includes(k)){e.preventDefault();if(k==='3'){lay.off3=false;lay.mode='both';applyLayout()}else app.layout(k==='1'?'3d':'2d');return}
  if(mod&&(k==='2'||e.code==='Digit2')){e.preventDefault();if(e.altKey)unmarkAll('locked','lockL','すべてロック解除');else markSel('locked','ロックしました（⌥⌘2 ですべて解除）');return}
  if(mod&&(k==='3'||e.code==='Digit3')){e.preventDefault();if(e.altKey)unmarkAll('hidden','hidL','すべて表示（2D・3D）');else markSel('hidden','隠しました（⌥⌘3 ですべて表示）');return}
  if(mod&&k==='u'&&!e.shiftKey&&!e.altKey){e.preventDefault();app.opt.smart=app.opt.smart===false;store.set('opt',app.opt);toast(app.opt.smart===false?'スマートガイド オフ（⌘U でオン）':'スマートガイド オン（整列・平行・角度の線を表示）');PS.editor&&PS.editor.render();return}
  if(mod&&k==='y'&&!e.shiftKey){e.preventDefault();app.opt.outline=!app.opt.outline;store.set('opt',app.opt);$('#svg').classList.toggle('outline',!!app.opt.outline);toast(app.opt.outline?'アウトライン表示（⌘Y で戻す）':'プレビュー表示');return}
  if(mod&&e.shiftKey&&k==='m'&&!e.altKey&&!e.target.matches('input,textarea,select')){e.preventDefault();app.tfDlg('move');return}
  if(mod&&e.shiftKey&&k==='b'){e.preventDefault();app.opt.bbox=app.opt.bbox===false;store.set('opt',app.opt);E.render();toast(app.opt.bbox===false?'バウンディングボックスを隠す':'バウンディングボックスを表示');return}
  if(mod&&k==='h'&&!e.shiftKey){e.preventDefault();app.opt.hideEdges=!app.opt.hideEdges;store.set('opt',app.opt);$('#svg').classList.toggle('noedge',!!app.opt.hideEdges);toast(app.opt.hideEdges?'境界線を隠す（⌘H で戻す）':'境界線を表示');return}

  if(mod&&k==='g'){e.preventDefault();const s=app.sel,ids=s.type==='piece'?[s.p,...(s.multi||[])]:[];if(e.shiftKey){app.grpUngroup(ids);return}
    if(ids.length<2){toast('Shift＋クリックで2つ以上のパーツを選んでください');return}app.grpMake(ids);return}
  /* 重ね順：Ctrl/⌘+] 前へ・[ 後ろへ、Shiftで最前面・最背面 */
  if(mod&&e.altKey&&zDir(e)){e.preventDefault();app.selStack(zDir(e));return}
  if(mod&&e.altKey&&e.shiftKey&&e.code==='KeyD'){e.preventDefault();app.tfDlg('indiv');return}
  if(mod&&zDir(e)&&(['piece','line','guide','text'].includes(app.sel.type)||(app.sel.xtra||[]).length||(app.sel.gx||[]).length)){e.preventDefault();const up=zDir(e)>0,top=e.shiftKey,ids=app.sel.type==='piece'?[app.sel.p,...(app.sel.multi||[])]:[];let ok=false;
    app.apply(()=>{ok=app.zStack(up?1:-1,top);if(ok)for(const id of ids){const P=piece(id);if(!P)continue;/* 3Dの重ね着もいっしょに */P.layer=Math.max(0,(P.layer||0)+(up?1:-1));if(!P.layer)delete P.layer}return ok});toast(ok?(up?(top?'最前面へ':'前面へ'):(top?'最背面へ':'背面へ')):(up?'これがいちばん前面です（同じレイヤー内）':'これがいちばん背面です（同じレイヤー内）'));return}
  if(mod&&zDir(e)&&app.sel.type!=='piece'){e.preventDefault();const s=app.sel,up=zDir(e)>0,top=e.shiftKey,msg=up?(top?'最前面へ':'前面へ'):(top?'最背面へ':'背面へ');
    /* 配列の中で動かす（同じパスの線はまとめて） */const mv=(arr,isMe)=>{const me=arr.filter(isMe),rest=arr.filter(x=>!isMe(x));if(!me.length)return false;let i=arr.indexOf(me[0]);if(top){arr.splice(0,arr.length,...(up?[...rest,...me]:[...me,...rest]));return true}
      const ri=arr.slice(0,i).filter(x=>!isMe(x)).length,ni=Math.max(0,Math.min(rest.length,ri+(up?1:-1)));rest.splice(ni,0,...me);arr.splice(0,arr.length,...rest);return true};
    if(s.type==='ishape'){const P=piece(s.p);if(!P)return;app.apply(()=>mv(P.shapes||[],x=>x.id===s.s));toast(msg);return}
    if(s.type==='text'){app.apply(()=>mv(app.st.texts||[],x=>x.id===s.t));toast(msg);return}
    if(s.type==='btn'){const P=piece(s.p);if(!P)return;app.apply(()=>mv(P.buttons||[],x=>x.id===s.b));toast(msg);return}
    if(s.type==='prt'){const P=piece(s.p);if(!P)return;app.apply(()=>mv(P.prints||[],x=>x.id===s.r));toast(msg);return}
    return}
  if(mod&&k==='z'){e.preventDefault();if(!e.shiftKey&&E.drawUndo&&E.drawUndo())return;e.shiftKey?doRedo():doUndo();return}
  if(mod&&k==='d'&&!e.shiftKey&&!e.altKey){e.preventDefault();app.again();return}
  /* コピー・カット・ペースト（イラレと同じ：選んでいるもの全部。⌘F 前面へ／⌘B 背面へ／⌘⇧V 同じ位置に） */
  if(mod&&(k==='c'||k==='x'||e.code==='KeyC'||e.code==='KeyX')&&!e.altKey&&!e.shiftKey){const cut=e.code==='KeyX'||k==='x',n=clipTake(cut);if(!n)return;e.preventDefault();toast(`${n}個を${cut?'カット':'コピー'}しました`);return}
  if(mod&&(k==='v'||((k==='f'||k==='b')&&!e.ctrlKey!==!e.metaKey))&&!e.altKey){if(!clipN())return;e.preventDefault();pasteClip(k==='f'?'front':k==='b'?'back':e.shiftKey?'place':'center');return}
  /* ガイド・定規（イラストレーターと同じ操作） */
  if(mod&&k==='r'&&!e.shiftKey){e.preventDefault();app.opt.rulers=!app.opt.rulers;store.set('opt',app.opt);E.render();toast(app.opt.rulers?'定規を表示しました（ドラッグでガイド）':'定規を隠しました');return}
  if(mod&&e.altKey&&!e.shiftKey&&e.code==='KeyP'){e.preventDefault();app.docSetup();return}
  if(mod&&e.altKey&&e.shiftKey&&e.code==='KeyK'){e.preventDefault();app.openShortcuts();return}
  if(mod&&e.code==='Digit6'){e.preventDefault();app.reselect();return}
  if(mod&&e.code==='Digit5'){e.preventDefault();e.altKey?releaseGuide():makeGuide();return}
  if(mod&&e.code==='Semicolon'){e.preventDefault();if(e.altKey){app.opt.glock=!app.opt.glock;toast(app.opt.glock?'ガイドをロックしました':'ガイドのロックを解除しました')}else{app.opt.guides=app.opt.guides===false;toast(app.opt.guides!==false?'ガイドを表示しました':'ガイドを隠しました')}store.set('opt',app.opt);E.render();return}
  if(mod&&(k==='='||k==='+')){e.preventDefault();E.zoom(1/1.25);return}
  if(mod&&k==='-'){e.preventDefault();E.zoom(1.25);return}
  if(mod&&e.code==='Digit0'&&e.shiftKey){e.preventDefault();if(!E.fitSel())toast('全体を表示しました');return}
  if(mod&&e.code==='Digit0'&&e.altKey){e.preventDefault();E.fit();E.render();return}
  if(mod&&(k==='0'||e.code==='Digit0')){e.preventDefault();E.fitBoard();E.render();return}
  if(mod&&e.shiftKey&&!e.altKey&&e.code==='KeyP'){e.preventDefault();PS.ai&&PS.ai.pickFile();return}
  if(mod&&!e.shiftKey&&!e.altKey&&e.code==='KeyK'&&over!=='3d'){e.preventDefault();location.hash='#settings';return}
  if(mod&&k==='p'&&!e.shiftKey&&!e.altKey){e.preventDefault();PS.ai&&PS.ai.printDlg();return}
  if(mod&&k==='1'&&!e.altKey&&!e.shiftKey){e.preventDefault();E.zoomPct(100);return}
  /* イラレと同じ：Alt＋矢印で、内部線・図形・ガイド・アンカー（そのパス）も複製して動かす（文字はトラッキング・行送り） */if(e.altKey&&!mod&&e.key.startsWith('Arrow')&&app.sel.type&&app.sel.type!=='piece'&&app.sel.type!=='text'&&!e.target.matches('input,textarea,select')){e.preventDefault();const ki=app.keyStep(),d=e.shiftKey?ki*10:ki,dx=e.key==='ArrowLeft'?-d:e.key==='ArrowRight'?d:0,dy=e.key==='ArrowUp'?-d:e.key==='ArrowDown'?d:0,s=app.sel;
    if(s.type==='point'||s.type==='edge'){const ids=[...new Set([s.p,...(s.more||[]).map(m=>m.p)])].filter(id=>{const P=piece(id);return P&&!P.locked});if(!ids.length)return;app.apply(()=>{const L=ids.map(id=>{const P=piece(id),Q=app.clonePiece(P,dx,dy);app.st.pieces.splice(app.st.pieces.indexOf(P)+1,0,Q);return Q});regrp(L);app.sel={type:'piece',p:L[0].id,multi:L.slice(1).map(Q=>Q.id)};app.lastTf={dx,dy,dup:true};return true});return}
    if(E.mixDup&&E.mixMoveList){app.apply(()=>{const M=E.mixMoveList(s),n=E.mixDup(M,s);app.sel=E.mixMake({P:n.nP,K:n.nK,D:n.nD,T:n.nT});const M2=E.mixMoveList(app.sel);E.mixApply(M2,dx,dy);app.lastTf={dx,dy,dup:true};return true});return}}
  /* Alt＋矢印：複製してから動かす（イラレと同じ。Shift で10倍） */if(e.altKey&&!mod&&e.key.startsWith('Arrow')&&app.sel.type==='piece'&&!e.target.matches('input,textarea,select')){e.preventDefault();const ki=app.keyStep(),d=e.shiftKey?ki*10:ki,dx=e.key==='ArrowLeft'?-d:e.key==='ArrowRight'?d:0,dy=e.key==='ArrowUp'?-d:e.key==='ArrowDown'?d:0;const ids=selIds().filter(id=>{const P=piece(id);return P&&!P.locked});if(!ids.length)return;
    app.apply(()=>{const L=ids.map(id=>{const P=piece(id),Q=app.clonePiece(P,dx,dy);app.st.pieces.splice(app.st.pieces.indexOf(P)+1,0,Q);return Q});regrp(L);app.sel={type:'piece',p:L[0].id,multi:L.slice(1).map(Q=>Q.id)};app.lastTf={dx,dy,dup:true};return true});return}
  /* イラレと同じ：⌘L 新規レイヤー・⌥⌘L オプションを出して新規レイヤー */if(mod&&!e.shiftKey&&e.code==='KeyL'&&page==='work'){e.preventDefault();if(e.repeat)return;if(PS.layers&&PS.layers.newLayer){PS.layers.newLayer({opt:e.altKey});if(!e.altKey)toast('新規レイヤーを作りました')}return}
  /* ⌘S 保存・⇧⌘S 別名で保存（Web 版。デスクトップ版は Mac のメニューから同じダイアログ） */if(mod&&!e.altKey&&e.code==='KeyO'&&!e.shiftKey&&!window.desktop&&page==='work'){e.preventDefault();app.fileCmd&&app.fileCmd('open');return}if(mod&&!e.altKey&&e.code==='KeyS'&&!window.desktop&&page==='work'){e.preventDefault();app.saveDlg(e.shiftKey);return}
  if(app.sel.type==='text'&&(e.metaKey||e.ctrlKey)&&e.shiftKey&&(e.key==='>'||e.key==='.'||e.key==='<'||e.key===',')&&!e.altKey&&!/INPUT|TEXTAREA|SELECT/.test((document.activeElement||{}).tagName||'')){e.preventDefault();app.txCmd(e.key==='>'||e.key==='.'?'txUp':'txDn',app.sel.t);return}
  /* イラレと同じ：⌘Space（拡大）・⌥⌘Space（縮小）。押している間だけ虫めがね */if(mod&&e.code==='Space'&&page==='work'&&over!=='3d'){e.preventDefault();E.spaceT=0;E.setSpace(true);return}
  if(mod||e.altKey)return;
  /* マーベラスと同じ：3D の上で ⇧S は 3D の縫い線の表示・非表示 */if(!mod&&!e.altKey&&e.shiftKey&&e.code==='KeyS'&&over==='3d'&&page==='work'){e.preventDefault();$('#tSeam').click();toast(app.sim.seams?'3D の縫い線を表示':'3D の縫い線を隠しました');return}
  if(!mod&&!e.altKey&&!e.shiftKey&&/^(Digit|Numpad)[0-9]$/.test(e.code)&&page==='work'){e.preventDefault();setView(+e.code.slice(-1));return}
  if(e.code==='Space'){e.preventDefault();/* ボタンにフォーカスがあると Space で二重に押されるので外す */if(document.activeElement&&document.activeElement.matches('button,[role=button],summary'))document.activeElement.blur();if(over==='3d'||lay.mode==='3d'){if(!e.repeat)spacePlay()}else{if(!e.repeat){E.spaceT=performance.now();E.spaceUsed=false}E.setSpace(true)}return}
  if(e.key.startsWith('Arrow')){e.preventDefault();const ki=app.keyStep(),d=e.shiftKey?ki*10:ki;{const dx=e.key==='ArrowLeft'?-d:e.key==='ArrowRight'?d:0,dy=e.key==='ArrowUp'?-d:e.key==='ArrowDown'?d:0;nudge(dx,dy);if(app.sel.type)app.lastTf={k:'move',dx,dy,dup:false}}return}
  if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();delKey();return}
  if(e.key==='Enter'&&app.tool==='curve'&&E.curveDone()){e.preventDefault();return}
  if(e.key==='Enter'&&E.chaining&&E.chaining()){e.preventDefault();E.cancel();app.hint('内部線を引き終わりました');return}
  if(app.tool3==='meas3'&&!mod&&(e.key==='c'||e.key==='C')&&M3.pts.length>2){M3.closed=true;m3Draw();return}
  if(e.key==='Escape'&&app.tool3==='meas3'&&M3.pts.length){app.meas3Clear();return}
  if(e.key==='Escape'){if(app.connecting){app.connecting=null;app.hint('接続をやめました');return}app.multi=null;E.cancel();app.select({type:null});return}
  /* 辺を選んで Enter：その辺からベルト・衿などを作る */if(e.key==='Enter'&&['select','direct'].includes(app.tool)&&app.sel.type==='edge'&&!app.multi&&PS.edgegen.enter()){e.preventDefault();return}
  if(e.key==='Enter'&&app.tool==='select'&&app.sel.type==='piece'&&!app.multi){e.preventDefault();app.tfDlg('move');return}
  if(app.multi&&e.key==='Enter'){if(app.multiNext())return}if(e.key==='Enter'){if(app.multiNext())return;E.finishPen();return}
  if(e.key==='/'){e.preventDefault();$('#cmd').focus();return}
  if(k==='f'){E.fit();E.render();return}
  if(over==='3d'){const K3=e.key.toUpperCase(),c3=e.shiftKey&&K3.length===1?'⇧'+K3:K3;const t3=TL3.find(t=>t[2]===c3)||(!e.shiftKey&&TL3.find(t=>t[2]===K3));if(t3)setTool3(t3[0]);return}
  if(e.key==='+'||e.key==='='||e.key===';'&&e.shiftKey){setTool('aadd');return}if(e.key==='-'){setTool('adel');return}
  {const K=e.key.toUpperCase(),combo=e.shiftKey&&K.length===1?'⇧'+K:K;const t=TL.find(t=>t[2]===combo)||((!e.shiftKey||!/^[A-Z]$/.test(K))&&TL.find(t=>t[2]===K));if(t){if(e.repeat)return;/* イラレと同じ：ツールのキーを押したままにすると一時的に切り替え、離すと前のツールに戻る */if(app.tool!==t[0])app._spring={code:e.code,from:app.tool,at:e.timeStamp||performance.now()};setTool(t[0])}}});
addEventListener('keyup',e=>{const S=app._spring;if(!S||S.code!==e.code)return;app._spring=null;/* キーを押した時刻と離した時刻で判定（処理が重くて遅れても、短く押しただけなら戻さない） */if((e.timeStamp||performance.now())-S.at>450&&TL.some(t=>t[0]===S.from)){setTool(S.from)}});
addEventListener('keyup',e=>{if(e.code==='Space'){/* 2Dの上でも Space を押してすぐ離せば再生／停止（押したままドラッグは画面の移動） */const tap=E.spaceT&&performance.now()-E.spaceT<600&&!E.spaceUsed;E.spaceT=0;E.setSpace(false);if(tap&&!e.target.matches('input,select,textarea'))spacePlay()}});
addEventListener('blur',()=>E.setSpace(false));

/* ---------- コマンドライン ---------- */
const CMDS=[['rect 幅 高さ [x y]','長方形のパーツを作る'],['square 辺','正方形'],['ellipse 幅 高さ [x y]','楕円'],['circle 直径','正円'],['move dx dy','選択を移動'],['rotate 角度','選択パーツを回転（反時計回り）'],
  ['scale % [縦%]','選択パーツを拡大縮小'],['mirror / flipv','左右／上下に反転'],['dup / del','複製／削除'],['len cm','選択した辺の長さ'],['sa cm','縫い代'],['name 名前','パーツ名'],
  ['dart 幅 長さ','ダーツツール'],['tuck 幅 深さ','タックツール'],['slash 量 [rotate|parallel]','展開ツール'],['grain 角度','地の目'],['fabric 種類','生地（silk cotton linen wool denim knit）'],
  ['zoom % / fit','表示'],['snap on|off','方眼スナップ'],['sim / reset','シミュレーション再生停止／着せ直し'],['avatar','アバター編集を開く'],['pleat 本数 幅 長さ','プリーツ'],['zip / stitch 幅 針目 / print 文字','ファスナー・ステッチ・プリント'],['fold 角度 / layer 番号 / tack','折り目・重ね順・タック止め'],['pose a|t|down|bend / render [white]','ポーズ・画像の書き出し'],['button 大きさ / hole ボタンの直径 厚み / fasten','ボタン・ボタンホール・留める'],['elastic %','選んだ辺・内部線をゴムに'],['grade on|off / grade sizes S M L / grade auto 幅 丈','グレーディング'],['size L / nest on|off','表示サイズ・全サイズ重ね'],['link / unlink','左右対称の連動'],['undo / redo','元に戻す／やり直す'],['v a p m l n d t k i h z','ツール切り替え']];
const hist=[];let hi=0;
function run(line){const a=line.trim().split(/\s+/),c=(a[0]||'').toLowerCase(),n=a.slice(1).map(Number),P=piece(app.sel.p),ctr=E.center();
  const need=()=>{if(!P)throw '先にパーツを選んでください';return P};const pos=(w,h)=>n.length>=4?[n[2],n[3]]:[ctr.x-w/2,ctr.y-h/2];
  /* 日本語の文（「袖を1cm広げて」など）はアシストで読む */if(/[ぁ-んァ-ヶ一-龠]/.test(line)&&PS.assist){const r=PS.assist.nl(line);if(r!=null)return r;throw '分かりません。例：「袖を1cm広げて」「前身頃の丈を2cm短く」'}
  switch(c){
    case'':return'';
    case'help':case'?':return CMDS.map(x=>x[0]).join('  ｜  ');
    case'rect':case'r':{const [w,h]=n;if(!(w>0&&h>0))throw '使い方：rect 幅 高さ [x y]';const [x,y]=pos(w,h);E.makeShape('rect',x,y,w,h);return`長方形 ${w}×${h} cm を作成`}
    case'square':{const w=n[0];if(!(w>0))throw '使い方：square 辺';const [x,y]=pos(w,w);E.makeShape('rect',x,y,w,w);return`正方形 ${w} cm を作成`}
    case'ellipse':case'el':{const [w,h]=n;if(!(w>0&&h>0))throw '使い方：ellipse 幅 高さ [x y]';const [x,y]=pos(w,h);E.makeShape('ellipse',x,y,w,h);return`楕円 ${w}×${h} cm を作成`}
    case'circle':{const w=n[0];if(!(w>0))throw '使い方：circle 直径';const [x,y]=pos(w,w);E.makeShape('ellipse',x,y,w,w);return`円 直径${w} cm を作成`}
    case'move':case'mv':{const [dx=0,dy=0]=n;if(!app.sel.p)throw '先に選んでください';nudge(dx,dy);return`${dx}, ${dy} cm 移動`}
    case'rotate':case'ro':{const p=need(),r=-(n[0]||0)*Math.PI/180,co=Math.cos(r),si=Math.sin(r),f=(x,y)=>({x:x*co-y*si,y:x*si+y*co});app.apply(()=>{G.transform(p,f,v=>f(v.x,v.y));p.grain=+((((p.grain||0)+(n[0]||0))+540)%360-180).toFixed(1);return true});return`${n[0]}° 回転`}
    case'scale':case'sc':{const p=need(),sx=(n[0]||100)/100,sy=(n[1]||n[0]||100)/100;app.apply(()=>{G.transform(p,(x,y)=>({x:x*sx,y:y*sy}),v=>({x:v.x*sx,y:v.y*sy}));return true});return`${n[0]}%${n[1]?' × '+n[1]+'%':''} に拡大縮小`}
    case'mirror':case'flip':{const p=need(),b=G.bbox(G.flat(p.pts)).cx;app.apply(()=>{G.mirror(p);const b2=G.bbox(G.flat(p.pts)).cx;for(const q of [...p.pts,...(p.buttons||[])])q.x+=b-b2;(p.lines||[]).forEach(l=>{l.a.x+=b-b2;l.b.x+=b-b2});(p.shapes||[]).forEach(h=>{h.x+=b-b2});for(const m of app.st.seams)for(const x of [m.a,m.b])for(const q of G.parts(x))if(q.p===p.id&&!q.line){const f=q.from;q.from=q.to;q.to=f}return true});return'左右反転'}
    case'flipv':{const p=need();app.apply(()=>{G.transform(p,(x,y)=>({x,y:-y}),v=>({x:v.x,y:-v.y}));p.pts.reverse();G.revKeys(p);p.pts.forEach(q=>{const t=q.hi;q.hi=q.ho;q.ho=t;if(!q.hi)delete q.hi;if(!q.ho)delete q.ho});for(const m of app.st.seams)for(const x of [m.a,m.b])for(const q of G.parts(x))if(q.p===p.id&&!q.line){const f=q.from;q.from=q.to;q.to=f}return true});return'上下反転'}
    case'dup':case'copy':{const p=need();dup(p,n[0]??G.bbox(G.flat(p.pts)).w+5,n[1]??0);return'複製しました'}
    case'del':case'delete':{if(!app.sel.type)throw '先に選んでください';delSel();return'削除しました'}
    case'len':case'length':{const s=app.sel;if(s.type!=='edge')throw 'ダイレクト選択で辺を選んでください';const v=n[0];if(!(v>0))throw '使い方：len 長さ';const p=piece(s.p),m=p.pts.length,A=p.pts[s.i],B=p.pts[(s.i+1)%m],L=G.segLen(p,s.i)||1;app.apply(()=>{B.x=A.x+(B.x-A.x)*v/L;B.y=A.y+(B.y-A.y)*v/L;return true});return`辺の長さ ${v} cm`}
    case'sa':{const p=need();if(!(n[0]>=0))throw '使い方：sa 縫い代cm';app.apply(()=>{p.sa=n[0];return true});return`縫い代 ${n[0]} cm`}
    case'grain':{const p=need();app.apply(()=>{G.grainTurn(p,n[0]||0);return true});refreshMats();return`地の目 ${n[0]||0}°`}
    case'name':{const p=need(),nm=a.slice(1).join(' ');if(!nm)throw '使い方：name 名前';app.apply(()=>{p.name=nm;return true});return`名前を「${nm}」に`}
    case'fabric':{const p=need(),f=(a[1]||'').toLowerCase();if(!C.FAB[f])throw '生地：'+Object.keys(C.FAB).join(' ');app.apply(()=>{p.fabric=f;delete p.look;return true});refreshMats();return`生地：${C.FAB[f].name}`}
    case'dart':{if(n[0]>0)app.opt.dartW=n[0];if(n[1]>0)app.opt.dartD=n[1];store.set('opt',app.opt);setTool('dart');return`ダーツ 幅${app.opt.dartW} 長さ${app.opt.dartD} cm：辺をクリック`}
    case'tuck':{if(n[0]>0)app.opt.tuckW=n[0];if(n[1]>0)app.opt.tuckD=n[1];store.set('opt',app.opt);setTool('tuck');return`タック 幅${app.opt.tuckW} 深さ${app.opt.tuckD} cm：辺をクリック`}
    case'slash':{const v=+a[1];if(v>0)app.opt.slashAmt=v;if(a[2]==='parallel'||a[2]==='rotate')app.opt.slashMode=a[2];store.set('opt',app.opt);setTool('knife');return`切り開き ${app.opt.slashAmt} cm（${app.opt.slashMode==='rotate'?'回転':'平行'}）：線を引いてください`}
    case'zoom':{const v=n[0];if(!(v>0))throw '使い方：zoom %';const w=220*100/v;E.zoom(w/E.view.w);return`${v}%`}
    case'fit':E.fit();E.render();return'全体を表示';
    case'snap':case'grid':{app.opt.snap=a[1]?a[1]!=='off':!app.opt.snap;store.set('opt',app.opt);app.panel();return'方眼スナップ '+(app.opt.snap?'オン':'オフ')}
    case'sim':case'play':togglePlay();return playing?'再生':'停止';
    case'reset':app.resim();return'着せ直し';
    case'avatar':location.hash='#avatar';return'';
    case'zip':case'zipper':setTool('zip');return'ファスナー：2本の辺をクリック';
    case'stitch':{if(n[0]>=0&&a[1]!=null)app.opt.stOff=n[0];if(n[1]>0)app.opt.stLen=n[1];store.set('opt',app.opt);setTool('stitch');return`ステッチ（端から${app.opt.stOff} cm・針目${app.opt.stLen} cm）：辺をクリック`}
    case'print':case'text':{const t=a.slice(1).join(' ');if(t)app.opt.prText=t;app.printImg=null;store.set('opt',app.opt);setTool('print');return`プリント「${app.opt.prText}」：パーツの中をクリック`}
    case'fold':{const s2=app.sel,p2=piece(s2.p),L=p2&&s2.type==='line'&&(p2.lines||[]).find(l=>l.id===s2.l);if(!L)throw '内部線を選んでください';const v=isNaN(n[0])?180:n[0];app.apply(()=>{L.fold=v;return true});return`折り目 ${v}°`}
    case'layer':{const p2=need(),v=Math.max(0,Math.round(n[0]||0));app.apply(()=>{p2.layer=v;return true});return`重ね順 ${v}`}
    case'tack':setTool3('tack');return'3D画面で布の2か所をクリック';
    case'render':case'shot':exportImage(a[1]==='white'?0xffffff:a[1]==='black'?0x111111:null);return'画像を書き出しています';
    case'pose':{const v=POSES[a[1]];if(!v)throw 'ポーズ：'+Object.keys(POSES).join(' ');animatePose(v);return v.name+'に変えています'}
    case'pleat':{if(n[0]>0)app.opt.pleatN=Math.round(n[0]);if(n[1]>0)app.opt.pleatW=n[1];if(n[2]>0)app.opt.pleatD=n[2];store.set('opt',app.opt);setTool('pleat');return`プリーツ ${app.opt.pleatN}本・幅${app.opt.pleatW}・長さ${app.opt.pleatD} cm：辺をクリック`}
    case'button':case'hole':{const ho=c==='hole';if(!ho)app.opt.btnKind='button';if(n[0]>0)app.opt[ho?'bhB':'btnD']=n[0];if(ho&&n[1]>=0)app.opt.bhT=n[1];store.set('opt',app.opt);setTool(ho?'bholeF':'btnF');return(ho?'ボタンホール':'ボタン')+`（${ho?'穴の長さ '+PS.buttons.lenOf(app.opt):app.opt.btnD} cm）：パーツの中をクリック`}
    case'fasten':app.apply(()=>{app.st.fasten=a[1]?a[1]!=='off':!app.st.fasten;return true});return'ボタンを'+(app.st.fasten?'留めました':'外しました');
    case'elastic':{const s2=app.sel,p2=piece(s2.p);if(!p2||!(s2.type==='edge'||s2.type==='line'))throw '辺か内部線を選んでください';const id=s2.type==='line'?s2.l:p2.pts[s2.i].id,v=n[0]||80;app.apply(()=>{p2.elastic=p2.elastic||{};if(v>=100)delete p2.elastic[id];else p2.elastic[id]=Math.max(30,v);return true});return`ゴム ${v}%`}
    case'size':{const gr=app.st.grading;if(!gr)throw '先に grade on と入れてください';const z=a[1];if(!gr.sizes.includes(z))throw 'サイズ：'+gr.sizes.join(' ');app.apply(()=>{gr.active=z;return true});return`サイズ ${z} を表示・試着`}
    case'grade':{const sub=(a[1]||'').toLowerCase();
      if(sub==='on'){app.apply(()=>{app.st.grading=app.st.grading||{sizes:['S','M','L','XL'],base:'M',active:'M'};return true});return'グレーディング開始（S M L XL、基準 M）'}
      if(sub==='off'){app.apply(()=>{delete app.st.grading;for(const Q of app.st.pieces)for(const p of Q.pts)delete p.g;return true});return'グレーディング終了'}
      if(sub==='sizes'){const z=a.slice(2);if(!z.length)throw '使い方：grade sizes S M L XL';app.apply(()=>{const gr=app.st.grading||(app.st.grading={});gr.sizes=z;gr.base=z.includes(gr.base)?gr.base:z[Math.floor((z.length-1)/2)];gr.active=gr.base;return true});return'サイズ：'+z.join(' ')}
      if(sub==='auto'){const gr=app.st.grading;if(!gr)throw '先に grade on';const w=+a[2]||app.opt.grW,hh=+a[3]||app.opt.grH;app.apply(()=>{for(const Q of (P?[P]:app.st.pieces))G.autoGrade(Q,gr.sizes,gr.base,w,hh);return true});return`自動グレーディング（1サイズ 幅${w} 丈${hh} cm）`}
      throw '使い方：grade on | off | sizes S M L | auto 幅 丈'}
    case'nest':app.opt.nest=a[1]?a[1]!=='off':!app.opt.nest;store.set('opt',app.opt);E.render();app.panel();return'全サイズ重ね '+(app.opt.nest?'オン':'オフ');
    case'link':{const p=need();if(p.link)throw 'すでに連動しています';document.querySelector('[data-a=link]')?.click();return'左右対称の連動パーツを作りました'}
    case'unlink':{const p=need();if(!p.link)throw '連動していません';document.querySelector('[data-a=unlink]')?.click();return'連動を解除しました'}
    case'undo':doUndo();return'元に戻しました';case'redo':doRedo();return'やり直しました';
  }
  const t=TL.find(t=>t[2].toLowerCase()===c||t[0]===c);if(t){setTool(t[0]);return t[1]+'ツール'}
  throw `「${c}」というコマンドはありません（help で一覧）`}
$('#cmdf').onsubmit=e=>{e.preventDefault();const inp=$('#cmd'),line=inp.value;if(line.trim()){hist.push(line);hi=hist.length}
  try{$('#cmdo').textContent=run(line);$('#cmdo').style.color=''}catch(err){$('#cmdo').textContent=String(err);$('#cmdo').style.color='var(--acc)'}inp.value='';
  if(!line.trim())inp.blur()};
$('#cmd').addEventListener('keydown',e=>{if(e.key==='Escape'){e.target.value='';e.target.blur()}
  if(e.key==='ArrowUp'&&hist.length){e.preventDefault();hi=Math.max(0,hi-1);e.target.value=hist[hi]}
  if(e.key==='ArrowDown'){e.preventDefault();hi=Math.min(hist.length,hi+1);e.target.value=hist[hi]||''}});
app.run=run;

/* ---------- 3D ---------- */
const stage=$('#v3'),canvas=$('#gl');let F=null,S=null,playing=true;
if(!window.THREE){$('#status').textContent='3Dライブラリを読み込めません'}
/* カクカク（ギザギザ）を出さない：MSAA（antialias）に加えて、画面の解像度に関係なく必ず2倍以上の細かさで描いて縮小表示する（スーパーサンプリング）。動かしている間も下げない */
const PR_MIN=Math.min(3,Math.max(2,window.devicePixelRatio||1));
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});renderer.setClearColor(0,0);renderer.setPixelRatio(PR_MIN);
/* くっきり表示（CLO / DrapeXD のようなシャープな画面）：4倍のなめらか処理で描いてから、輪郭だけを強める仕上げをかける。
   sRGB への変換もここで行う。うまく動かない環境では普通の描き方に戻す */
const SHP={on:true,k:.7,rt:null,fail:false};
function sharpRender(){if(!SHP.on||SHP.fail||!renderer.capabilities.isWebGL2){renderer.render(scene,camera);return}
  try{const s=renderer.getDrawingBufferSize(new THREE.Vector2());
    if(!SHP.rt||SHP.rt.width!==s.x||SHP.rt.height!==s.y){if(SHP.rt)SHP.rt.dispose();SHP.rt=new THREE.WebGLRenderTarget(s.x,s.y,{type:THREE.HalfFloatType,samples:4})}
    if(!SHP.sc){const m=new THREE.ShaderMaterial({uniforms:{t:{value:null},px:{value:new THREE.Vector2()},k:{value:SHP.k},ex:{value:1}},depthTest:false,depthWrite:false,blending:THREE.NoBlending,toneMapped:false,
      vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:`uniform sampler2D t;uniform vec2 px;uniform float k,ex;varying vec2 vU;
vec3 un(vec4 c){return c.rgb/max(c.a,1e-4);}
vec3 RRT(vec3 v){vec3 a=v*(v+.0245786)-.000090537;vec3 b=v*(.983729*v+.4329510)+.238081;return a/b;}
vec3 aces(vec3 c){const mat3 I=mat3(vec3(.59719,.07600,.02840),vec3(.35458,.90834,.13383),vec3(.04823,.01566,.83777));const mat3 O=mat3(vec3(1.60475,-.10208,-.00327),vec3(-.53108,1.10813,-.07276),vec3(-.07367,-.00605,1.07602));c*=ex/.6;c=I*c;c=RRT(c);c=O*c;return clamp(c,0.,1.);}
vec3 srgb(vec3 c){return mix(pow(c,vec3(.41666))*1.055-.055,c*12.92,step(c,vec3(.0031308)));}
void main(){vec4 c=texture2D(t,vU);vec4 n=texture2D(t,vU+vec2(0.,px.y)),s=texture2D(t,vU-vec2(0.,px.y)),e=texture2D(t,vU+vec2(px.x,0.)),w=texture2D(t,vU-vec2(px.x,0.));
  vec3 C=un(c),N=un(n),S=un(s),E=un(e),W=un(w);/* 色の仕上げ（フィルム調）は各素材ですでにかかっている */
  vec3 mn=min(C,min(min(N,S),min(E,W))),mx=max(C,max(max(N,S),max(E,W)));
  float on=step(.999,min(min(c.a,n.a),min(min(s.a,e.a),w.a)));
  vec3 R=clamp(C+(4.*C-N-S-E-W)*k*.25*on,mn,mx);
  gl_FragColor=vec4(srgb(R)*c.a,c.a);}`});
      const q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),m);q.frustumCulled=false;SHP.sc=new THREE.Scene();SHP.sc.add(q);SHP.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);SHP.m=m}
    const prev=renderer.getRenderTarget();renderer.setRenderTarget(SHP.rt);renderer.clear();renderer.render(scene,camera);renderer.setRenderTarget(prev);
    const U=SHP.m.uniforms;U.t.value=SHP.rt.texture;U.px.value.set(1/s.x,1/s.y);U.k.value=SHP.k;U.ex.value=renderer.toneMappingExposure;
    const ac=renderer.autoClear;renderer.autoClear=true;renderer.render(SHP.sc,SHP.cam);renderer.autoClear=ac}
  catch(e){console.error(e);SHP.fail=true;renderer.render(scene,camera)}}
renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(30,1,.05,50);
const controls=new THREE.OrbitControls(camera,canvas);/* ぬるぬる（慣性）させずに、マウスを止めたらすぐ止まる */controls.enableDamping=false;controls.rotateSpeed=1.15;controls.zoomSpeed=1.2;controls.mouseButtons={LEFT:THREE.MOUSE.PAN,MIDDLE:THREE.MOUSE.PAN,RIGHT:THREE.MOUSE.ROTATE}/* 空白の左ドラッグ・ホイールを押してドラッグで移動、右ドラッグで回転 */;controls.screenSpacePanning=true;controls.panSpeed=+app.opt.p3spd||1;controls.minDistance=.6;controls.maxDistance=7;controls.maxPolarAngle=Math.PI;controls.minPolarAngle=0;/* 360度：真上から真下までどこからでも見られる */
/* ホイールを上に回すと拡大（逆向きのズーム）・トラックパッドのピンチは広げると拡大／つまむと縮小 */
canvas.parentNode.addEventListener('wheel',e=>{if(e.target!==canvas)return;e.preventDefault();e.stopPropagation();const off=camera.position.clone().sub(controls.target),d=off.length(),nd=Math.max(controls.minDistance||.2,Math.min(controls.maxDistance===Infinity?20:controls.maxDistance,d*Math.exp((PS.wheelKind(e)==='pinch'?e.deltaY*.008:-e.deltaY*(e.deltaMode===1?.04:.0012))*(+app.opt.z3spd||1))));off.multiplyScalar(nd/d);camera.position.copy(controls.target).add(off);controls.update()},{capture:true,passive:false});
const front=()=>{camera.position.set(0,1.15,3.6);controls.target.set(0,.98,0);controls.update()};front();
/* 数字キー 3Dの視点（2 正面・8 背面・4 右・6 左・5 上・0 下・1 右ななめ前・3 左ななめ前・7／9 ななめ後ろ） */
const VIEWS={2:['正面',[0,1.15,3.6]],8:['背面',[0,1.15,-3.6]],6:['左側面',[3.6,1.1,0]],4:['右側面',[-3.6,1.1,0]],5:['上',[0,4.4,.02]],0:['下',[0,-2.3,.02]],3:['左ななめ前',[2.55,1.3,2.55]],1:['右ななめ前',[-2.55,1.3,2.55]],7:['左ななめ後ろ',[2.4,1.4,-2.6]],9:['右ななめ後ろ',[-2.4,1.4,-2.6]]};
let viewAnim=null;
function setView(k){const v=VIEWS[k];if(!v)return;const p0=camera.position.clone(),t0=controls.target.clone(),p1=new THREE.Vector3(...v[1]),t1=new THREE.Vector3(0,.98,0),T0=performance.now(),id={};viewAnim=id;if(app.camOrtho&&app.camOrtho!=='p'){const k=Math.tan(15*Math.PI/180)/Math.tan(.6*Math.PI/180);p1.sub(t1).multiplyScalar(k).add(t1)}
  (function an(){if(viewAnim!==id)return;const f=Math.min(1,(performance.now()-T0)/110),e=1-Math.pow(1-f,3);camera.position.lerpVectors(p0,p1,e);controls.target.lerpVectors(t0,t1,e);controls.update();if(f<1)requestAnimationFrame(an)})();
  toast(`視点：${v[0]}（${k}）`)}
app.setView=setView;
/* マーベラスと同じ：F でフォーカスズーム（選んだパターンへ。何も選んでいなければアバター全体） */
function focus3(L){let c=new THREE.Vector3(0,.98,0),r=.95;const B=new THREE.Box3();if(S&&L&&L.length){for(const P of L){const sp=S.pieces.find(q=>q.pc.id===P.id);if(!sp)continue;for(let i=sp.start;i<sp.end;i++)B.expandByPoint(new THREE.Vector3(S.x[i],S.y[i],S.z[i]))}if(!B.isEmpty()){B.getCenter(c);r=Math.max(.12,B.getSize(new THREE.Vector3()).length()/2)}}
  const dir=camera.position.clone().sub(controls.target);if(dir.lengthSq()<1e-6)dir.set(0,0,1);dir.normalize();const d=r/Math.sin(THREE.MathUtils.degToRad(camera.fov||40)/2)*1.6,p0=camera.position.clone(),t0=controls.target.clone(),p1=c.clone().add(dir.multiplyScalar(d)),T0=performance.now(),id={};viewAnim=id;
  (function an(){if(viewAnim!==id)return;const f=Math.min(1,(performance.now()-T0)/140),e=1-Math.pow(1-f,3);camera.position.lerpVectors(p0,p1,e);controls.target.lerpVectors(t0,c,e);controls.update();if(f<1)requestAnimationFrame(an)})();
  toast(L&&L.length&&!B.isEmpty()?'選んだパターンにズーム（F）':'アバター全体にズーム（F）')}
/* 正投影カメラ（マーベラスと同じ切り替え）：とても狭い画角で遠くから見ることで、遠近のゆがみがない正面・側面・上の図にする */
app.camOrtho='p';app.setOrtho=v=>{const T=controls.target.clone(),dir=camera.position.clone().sub(T);const on=v&&v!=='p',f0=30,f1=1.2,k=Math.tan(f0*Math.PI/360)/Math.tan(f1*Math.PI/360);
  if(on&&app.camOrtho==='p'){camera.fov=f1;camera.far=400;dir.multiplyScalar(k);camera.position.copy(T.clone().add(dir))}else if(!on&&app.camOrtho!=='p'){camera.fov=f0;camera.far=50;dir.multiplyScalar(1/k);camera.position.copy(T.clone().add(dir))}
  camera.updateProjectionMatrix();app.camOrtho=on?v:'p';controls.minDistance=on?.6*k:.6;controls.maxDistance=on?7*k:7;if(on){const n=+v.slice(1),V=VIEWS[n];if(V){const p1=new THREE.Vector3(...V[1]).sub(new THREE.Vector3(0,.98,0)).normalize().multiplyScalar(dir.length()*(app.camOrtho!=='p'&&on?1:k));camera.position.copy(new THREE.Vector3(0,.98,0).add(p1));controls.target.set(0,.98,0)}}controls.update();toast(on?'正投影カメラ：'+(VIEWS[+v.slice(1)]||[''])[0]:'透視カメラに戻しました')};
/* 視点ボタンと視点の保存（マーベラスと同じく、よく見る角度を名前を付けて残せる。型紙ファイルごとに保存） */
function camTo(p1,t1,ms){const p0=camera.position.clone(),t0=controls.target.clone(),T0=performance.now(),id={};viewAnim=id;p1=new THREE.Vector3(...p1);t1=new THREE.Vector3(...t1);
  (function an(){if(viewAnim!==id)return;const f=Math.min(1,(performance.now()-T0)/Math.min(ms||110,140)),e=1-Math.pow(1-f,3);camera.position.lerpVectors(p0,p1,e);controls.target.lerpVectors(t0,t1,e);controls.update();if(f<1)requestAnimationFrame(an)})()}
app.camTo=camTo;
{const bar=document.createElement('div');bar.id='vw3';bar.className='vw3';stage.appendChild(bar);let open=false,camOpen=false;
  const R=()=>{const V=(app.st&&app.st.views)||[];bar.innerHTML=`<div class="vwb"><button data-sim="play" title="シミュレーション 再生／停止（Space）">${playing?'■':'▶'}</button><button data-sim="step" title="コマ送り（止めている時に少しだけ進める）">▶|</button><button data-sim="reset" title="着せ直す（⇧R）">⟲</button><label class="vspd" title="再生速度（0.1〜2倍）"><input type="range" min="0.1" max="2" step="0.1" value="${+app.opt.simSpd||1}" data-spd="1"><span>${(+app.opt.simSpd||1).toFixed(1)}×</span></label><button data-frz="1" title="今のコマで固定（全部フリーズして保存）">固定</button><button data-rec="1" class="${REC.on?'on':''}" title="録画（MP4）。右クリックでGIF">${REC.on?'■ 録画中':'● 録画'}</button><span class="vsep"></span>${[[2,'正'],[8,'背'],[6,'左'],[4,'右'],[5,'上'],[1,'斜']].map(([k,t])=>`<button data-vk="${k}" title="${VIEWS[k][0]}（${k}）">${t}</button>`).join('')}<button data-camo="1" class="${camOpen?'on':''}" title="カメラ：画角・追従・ターンテーブル・4分割">カメラ</button><span class="vsep"></span><button data-vs="1" title="今の視点を保存">＋視点</button><button data-vl="1" class="${open?'on':''}" title="保存した視点" ${V.length?'':'disabled'}>保存した視点 ${V.length||''}</button><span class="vsep"></span><button data-varr="1" class="${app.opt.arrDots!==false?'on':''}" title="配置ポイント（体の青い丸）の表示／非表示（⇧F）">配置点</button>${(()=>{const gr=app.st&&app.st.grading;return gr&&gr.sizes&&gr.sizes.length>1?`<span class="vsep"></span><label class="vgsz" title="サイズを選んで 3D で試着">サイズ <select data-gsz="1">${gr.sizes.map(z=>`<option${z===gr.active?' selected':''}>${esc(z)}</option>`).join('')}</select></label>`:''})()}</div>`+(camOpen?`<div class="vwl vwc"><label>画角 <input type="range" min="10" max="100" step="1" value="${Math.round(camera.fov)}" data-fov="1"><span>${Math.round(camera.fov)}°</span></label><button data-cfol="1" class="${app.opt.camFollow?'on':''}">追従</button><button data-cspin="1" class="${controls.autoRotate?'on':''}">ターンテーブル</button><label>速さ <input type="range" min="0.5" max="12" step="0.5" value="${controls.autoRotateSpeed||4}" data-spin="1"></label><button data-cquad="1" class="${app.opt.quad3?'on':''}">4分割</button><button data-cmpd="1" class="${app._cmpD?'on':''}" title="脱いだ／着たを左右で比べる">比べる</button></div>`:'')+(open&&V.length?`<div class="vwl">${V.map((v,i)=>`<div class="vwi"><button data-vg="${i}">${esc(v.name)}</button><button data-vr="${i}" title="名前を変える">✎</button><button data-vd="${i}" title="削除">×</button></div>`).join('')}</div>`:'')};
  app.viewsUI=R;R();
  bar.addEventListener('pointerdown',e=>e.stopPropagation());bar.addEventListener('input',e=>{{const gz=e.target.closest('[data-gsz]');if(gz){const gr=app.st.grading;if(gr){app.apply(()=>{gr.active=gz.value;return true});toast(`サイズ ${gz.value} を 3D で試着しています`)}return}const f=e.target.closest('[data-fov]');if(f){f.nextElementSibling.textContent=f.value+'°';app.camFov(+f.value);return}const sp=e.target.closest('[data-spin]');if(sp){controls.autoRotateSpeed=+sp.value;app.opt.spinSpd=+sp.value;store.set('opt',app.opt);return}}const r=e.target.closest('[data-spd]');if(!r)return;const v=+r.value;r.nextElementSibling.textContent=v.toFixed(1)+'×';app.opt.simSpd=v;clearTimeout(bar._st);bar._st=setTimeout(()=>app.simSpeed(v),60)});
  bar.addEventListener('contextmenu',e=>{const b=e.target.closest('[data-rec]');if(!b)return;e.preventDefault();e.stopPropagation();document.querySelectorAll('.ctx').forEach(m=>m.remove());const m=document.createElement('div');m.className='ctx';m.innerHTML='<button data-f="mp4">MP4で録画</button><button data-f="gif">GIFで録画</button>';document.body.appendChild(m);m.style.left=e.clientX+'px';m.style.top=(e.clientY-m.offsetHeight-6)+'px';m.onclick=ev=>{const x=ev.target.closest('[data-f]');m.remove();if(x)app.recStart(x.dataset.f)};setTimeout(()=>addEventListener('pointerdown',function off(ev){if(!m.contains(ev.target)){m.remove();removeEventListener('pointerdown',off,true)}},true))});
  bar.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;e.stopPropagation();const V=app.st.views||(app.st.views=[]);
    if(b.dataset.sim){const k=b.dataset.sim;if(k==='play')$('#play').click();if(k==='reset')$('#reset').click();if(k==='step'&&S){if(playing)togglePlay();for(let f=0;f<6;f++)C.step(S,simF());updateMeshes();status();renderer.shadowMap.needsUpdate=true;app.wake3d&&app.wake3d()}R();return}
    if(b.dataset.camo){camOpen=!camOpen;R();return}if(b.dataset.cfol){app.camFollow();R();return}if(b.dataset.cquad){app.quad3();R();return}if(b.dataset.cmpd){app.cmpDress();R();return}if(b.dataset.cspin){const t=document.getElementById('tSpin');if(t)t.click();else{controls.autoRotate=!controls.autoRotate}if(app.opt.spinSpd)controls.autoRotateSpeed=app.opt.spinSpd;setTimeout(R,0);return}
    if(b.dataset.frz){app.simFreeze();return}if(b.dataset.rec){app.recStart('mp4');return}
    if(b.dataset.varr){app.toggleArrDots();return}
    if(b.dataset.vk){setView(+b.dataset.vk);return}
    if(b.dataset.vs){const n=`視点 ${V.length+1}`;app.apply(()=>{(app.st.views||(app.st.views=[])).push({name:n,p:camera.position.toArray().map(v=>+v.toFixed(4)),t:controls.target.toArray().map(v=>+v.toFixed(4))});return true});open=true;R();toast(`「${n}」を保存しました`);return}
    if(b.dataset.vl){open=!open;R();return}
    if(b.dataset.vg){const v=V[+b.dataset.vg];if(v){camTo(v.p,v.t);toast(`視点：${v.name}`)}return}
    if(b.dataset.vd){const i=+b.dataset.vd;app.apply(()=>{app.st.views.splice(i,1);return true});R();return}
    if(b.dataset.vr){const i=+b.dataset.vr,v=V[i];const row=b.parentNode,inp=document.createElement('input');inp.value=v.name;inp.className='vwin';row.replaceChildren(inp);inp.focus();inp.select();
      const done=ok=>{if(ok&&inp.value.trim())app.apply(()=>{app.st.views[i].name=inp.value.trim();return true});R()};inp.addEventListener('keydown',ev=>{ev.stopPropagation();if(ev.key==='Enter')done(true);if(ev.key==='Escape')done(false)});inp.addEventListener('blur',()=>done(true))}});
  let lk='';setInterval(()=>{const k=JSON.stringify((app.st&&app.st.views)||[]);if(k!==lk){lk=k;R()}},700)}
const hemi=new THREE.HemisphereLight(0xf2f4ff,0x5a5048,.62);scene.add(hemi);
const key=new THREE.DirectionalLight(0xfff6ee,1.3);key.position.set(1.6,3.2,2.4);key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-1.05,right:1.05,top:2.3,bottom:-.5,near:.5,far:8});key.shadow.radius=3;key.shadow.bias=-.0004;key.shadow.normalBias=.015;scene.add(key);
const fill=new THREE.DirectionalLight(0xdfe6ff,.6);fill.position.set(-2.2,1.6,1.4);scene.add(fill);
const rim=new THREE.DirectionalLight(0xffffff,.7);rim.position.set(-.5,2.4,-2.6);scene.add(rim);
/* 写真スタジオのような映り込み（環境光）：布の陰影と光沢をはっきりさせる */
{const es=new THREE.Scene(),box=new THREE.Mesh(new THREE.BoxGeometry(10,6,10),new THREE.MeshBasicMaterial({color:0x2a2c31,side:THREE.BackSide}));box.position.y=2.5;es.add(box);
  const pan=(c,w,h,x,y,z,ry,rx)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:c,side:THREE.DoubleSide}));m.position.set(x,y,z);m.rotation.set(rx||0,ry||0,0);es.add(m)};
  pan(0xfff3e6,3.2,2.2,2.6,3.2,3,-.75);pan(0xc9d8ff,2.4,2.4,-4.4,2.2,1.2,1.3);pan(0xffffff,4,1.2,0,5.4,0,0,Math.PI/2);pan(0xffffff,1.6,3,-.8,2.4,-4.6,.15);
  const pm=new THREE.PMREMGenerator(renderer);scene.environment=pm.fromScene(es,.03).texture;pm.dispose()}
const floor=new THREE.Mesh(new THREE.CircleGeometry(1.5,72),new THREE.MeshStandardMaterial({color:0x0f1013,roughness:.95}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);app.floorTheme=()=>floor.material.color.setHex(document.documentElement.classList.contains('light')?0x8c8f96:0x0f1013);app.floorTheme();
/* 4分割のときは左上（メインの視点）だけで操作する */function canvasRect(){const r=canvas.getBoundingClientRect();if(!app.opt.quad3)return r;return{left:r.left,top:r.top,width:r.width/2,height:r.height/2,right:r.left+r.width/2,bottom:r.top+r.height/2,x:r.left,y:r.top}}
const resize=()=>{const w=stage.clientWidth,h=stage.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()};new ResizeObserver(resize).observe(stage);resize();
/* 肌：リールのような暖かい肌色。光の当たらない縁がほんのり赤く透ける（シーンを赤みのある色に＝皮下散乱の代わり） */const SKIN={skin:{color:0xc8906f,roughness:.5,sheen:.14},light:{color:0xedcbb5,roughness:.55,sheen:.1},tan:{color:0xa86f4e,roughness:.5,sheen:.3},deep:{color:0x6b4430,roughness:.48,sheen:.25},mannequin:{color:0xe9e6e1,roughness:.7,sheen:0},dark:{color:0x3a3d44,roughness:.45,sheen:0}};
const bodyMat=new THREE.MeshPhysicalMaterial({envMapIntensity:.3,color:0xd7ae94,vertexColors:true,roughness:.5,sheen:.35,sheenRoughness:.7,sheenColor:new THREE.Color(0xffc9b0),clearcoat:.08,clearcoatRoughness:.6});
bodyMat.onBeforeCompile=sh=>{Object.assign(sh.uniforms,faceU);sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vFW;').replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvFW=(modelMatrix*vec4(transformed,1.0)).xyz;');sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vFW;uniform vec3 uFC;uniform float uFS;uniform float uFOn;uniform sampler2D uFT;uniform float uMO;').replace('#include <color_fragment>','#include <color_fragment>\nif(uFOn>.5&&vFW.z>uFC.z-.05*uFS){vec2 fq=(vFW.xy-uFC.xy)/uFS;fq.y-=uMO*(1.-smoothstep(-.062,-.046,fq.y));vec2 fuv=vec2((fq.x+.08)/.16,(fq.y+.14)/.22);if(fuv.x>0.&&fuv.x<1.&&fuv.y>0.&&fuv.y<1.){vec4 ft=texture2D(uFT,fuv);diffuseColor.rgb=mix(diffuseColor.rgb,ft.rgb,ft.a);if(fq.y<-.055&&fq.y>-.095){fLip=ft.a;vec3 gN=normalize(cross(dFdx(vFW),dFdy(vFW)));fIn=fLip*smoothstep(.4,.75,abs(gN.y));diffuseColor.rgb*=1.-.55*fIn;}}}').replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\n#ifdef USE_SHEEN\nmaterial.sheenColor*=1.-fLip;\n#endif\nmaterial.roughness=mix(mix(material.roughness,.74,fLip),.9,fIn);').replace('#include <color_fragment>','float fLip=0.,fIn=0.;\n#include <color_fragment>').replace('#include <common>','#include <common>\nfloat h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}').replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n{vec3 q=vFW*1300.;float e=.35,c0=n3(q)+.5*n3(q*2.3);vec3 gW=vec3(n3(q+vec3(e,0,0))+.5*n3((q+vec3(e,0,0))*2.3)-c0,n3(q+vec3(0,e,0))+.5*n3((q+vec3(0,e,0))*2.3)-c0,n3(q+vec3(0,0,e))+.5*n3((q+vec3(0,0,e))*2.3)-c0);vec3 gV=(viewMatrix*vec4(gW,0.)).xyz;gV-=normal*dot(gV,normal);normal=normalize(normal-gV*.1*smoothstep(1.4,.35,length(vFW-cameraPosition)));}');sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vSkUv;').replace('#include <begin_vertex>','#include <begin_vertex>\nvSkUv=uv;');sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vSkUv;uniform sampler2D uSk;uniform float uSkOn;uniform vec3 uSkAvg;').replace('#include <color_fragment>','#include <color_fragment>\nif(uSkOn>.5){vec3 skt=pow(texture2D(uSk,vSkUv).rgb,vec3(2.2));vec3 skr=skt/max(uSkAvg,vec3(.01));skr/=max(.01,dot(skr,vec3(.3,.5,.2)))*.6+.4;diffuseColor.rgb*=mix(vec3(1.),clamp(skr,vec3(.8),vec3(1.2)),.3*(1.-vPt));}');sh.fragmentShader=sh.fragmentShader.replace('#include <lights_fragment_begin>',THREE.ShaderChunk.lights_fragment_begin.replace('receiveShadow ) ) ? getShadow( directionalShadowMap','receiveShadow ) ) ? .42+.58*getShadow( directionalShadowMap'));sh.fragmentShader=sh.fragmentShader.replace('#include <lights_physical_pars_fragment>',THREE.ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;','float wrapNL = saturate( ( dot( geometry.normal, directLight.direction ) + 0.4 ) / 1.4 ); vec3 irradiance = mix( vec3( dotNL ), wrapNL * vec3( 1.0, 0.78, 0.68 ), 0.22 ) * directLight.color;'));sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 aRP;varying vec3 vRP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvRP=aRP;');sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vRP;uniform vec3 uInC;uniform float uInT,uInSh,uInHp;float bnd(float v,float a,float b){return step(a,v)*step(v,b);}float tkT(float x,float z){float u=x/uInSh;float nk=.815-(z>0.?.05:.022)*max(0.,1.-pow(u/.4,2.));float ar=.815-.075*pow(clamp((u-.6)/.34,0.,1.),.6);return u<.5?nk:min(nk,ar);}float innerK(){if(uInT<.5)return 0.;float x=vRP.x,f=vRP.y,z=vRP.z;float to=f>.6?step(x,uInSh*(f>.72?1.:.9)):step(x,uInHp),lb=.458+.075*smoothstep(uInHp*.25,uInHp*.95,x),lg=step(x,uInHp),lg2=step(x,uInHp*1.25);float br=bnd(f,lb,.548)*lg;float u=x/uInSh,st=bnd(f,.7,.815)*step(abs(u-.55),.035)*to;float c=0.;if(uInT<1.5)c=max(max(br,bnd(f,.692,z>0.?.756-.026*max(0.,1.-pow(u/.3,2.)):.728)*to),st);else if(uInT<2.5)c=bnd(f,.42,.56)*lg;else if(uInT<3.5)c=max(max(br,bnd(f,.55,z>0.?.765-.02*max(0.,1.-pow(u/.45,2.)):.75)*to),st);else if(uInT<4.5)c=max(bnd(f,.04,.585)*lg2,bnd(f,.55,tkT(x,z))*to);else c=bnd(f,lb,tkT(x,z))*to;return c;}').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nfloat inK=innerK();diffuseColor.rgb=mix(diffuseColor.rgb,uInC*(.92+.08*n3(vFW*900.)),inK);').replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.roughness=mix(material.roughness,.82,inK);\n#ifdef USE_SHEEN\nmaterial.sheenColor=mix(material.sheenColor,vec3(.35),inK);\n#endif\n')};{const ob=bodyMat.onBeforeCompile;bodyMat.onBeforeCompile=sh=>{ob(sh);if(PS.avp)PS.avp.skin(sh)}}bodyMat.customProgramCacheKey=()=>'skinwrap18';
/* 顔のメイク・眉・唇：正面から投影する高解像度の絵（頂点の色より細かく描ける） */
const faceU={uFC:{value:new THREE.Vector3(0,1.5,.1)},uFS:{value:1},uFOn:{value:0},uFT:{value:null},uMO:{value:0}};
/* 本物の肌の画像（MakeHuman・CC0）：形の UV に貼り、色は選んだ肌の色に合わせる（画像の平均色で割って、むら・陰影・唇・乳首などの細部だけ使う） */
const skinTex={};const skinTexFor=g=>{if(!PS.mhskin)return null;if(skinTex[g])return skinTex[g];const t=new THREE.TextureLoader().load(PS.mhskin[g]||PS.mhskin.m,()=>{const im=t.image,c=document.createElement('canvas');c.width=64;c.height=64;const x=c.getContext('2d');x.drawImage(im,0,0,64,64);const d=x.getImageData(0,0,64,64).data;let r=0,gg=0,b=0,n=0;for(let i=0;i<d.length;i+=4){r+=Math.pow(d[i]/255,2.2);gg+=Math.pow(d[i+1]/255,2.2);b+=Math.pow(d[i+2]/255,2.2);n++}t.userData.avg=new THREE.Vector3(r/n,gg/n,b/n);if(faceU.uSk.value===t)faceU.uSkAvg.value.copy(t.userData.avg)});t.anisotropy=8;t.flipY=true;skinTex[g]=t;return t};
Object.assign(faceU,{uSk:{value:null},uSkOn:{value:0},uSkAvg:{value:new THREE.Vector3(.5,.4,.33)}});faceU.uInC={value:new THREE.Color(0xf2efe9)};faceU.uInT={value:0};faceU.uInSh={value:.1};faceU.uInHp={value:.1};
/* 実際の口の位置（唇のすき間）を形から探す：顔の単位で返す */
function mouthY(P,cx,ey,ez,sc){const y0=-.094,N=17,has=new Array(N).fill(0);for(let k=0;k<P.length;k+=3){const fx=(P[k]-cx)/sc,fy=(P[k+1]-ey)/sc;if(Math.abs(fx)<.004&&fy>=y0&&fy<y0+N*.002&&P[k+2]>ez-.06*sc)has[Math.floor((fy-y0)/.002)]=1}let best=null;for(let i=0;i<N;){if(has[i]){i++;continue}let j=i;while(j<N&&!has[j])j++;const c=y0+(i+j)/2*.002,L=j-i;if(!best||L>best.L||(L===best.L&&Math.abs(c+.075)<Math.abs(best.c+.075)))best={c,L};i=j}return best&&best.L>=2?best.c:-.072}
function faceTex(hc,noLip){const W=1024,H=1408,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
  const X=x=>(x+.08)/.16*W,Y=y=>(.08-y)/.22*H,S=v=>v/.16*W;let sd=7;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
  const hx=parseInt((hc||'#3a2a20').slice(1),16),hr=(hx>>16&255),hg=(hx>>8&255),hb=(hx&255),br=`rgb(${Math.round(hr*.4+14)},${Math.round(hg*.36+10)},${Math.round(hb*.36+9)})`;
  /* 肌のむら（そばかす程度のごく薄い点） */for(let k=0;k<2600;k++){const x=rnd()*W,y=rnd()*H,r=1+rnd()*2.5;g.fillStyle=`rgba(${150+rnd()*40|0},${95+rnd()*30|0},${85+rnd()*25|0},${.04+rnd()*.05})`;g.beginPath();g.arc(x,y,r,0,7);g.fill()}
  /* 頬の赤み（ほお骨の上に少し高め） */for(const sx of [-1,1]){const gr=g.createRadialGradient(X(sx*.046),Y(-.032),0,X(sx*.046),Y(-.032),S(.026));gr.addColorStop(0,'rgba(215,125,115,.26)');gr.addColorStop(1,'rgba(215,125,115,0)');g.fillStyle=gr;g.fillRect(0,0,W,H)}
  /* 顔の立体感（CLO のモデルのような薄いメイク）：ほお骨の下の影、鼻すじの両脇の影と鼻すじの明るさ、あご先の明るさ */
  const soft=(x,y,rx,ry,col,a,rot)=>{g.save();g.translate(X(x),Y(y));g.rotate(rot||0);g.scale(1,ry/rx);const gr=g.createRadialGradient(0,0,0,0,0,S(rx));gr.addColorStop(0,`rgba(${col},${a})`);gr.addColorStop(1,`rgba(${col},0)`);g.fillStyle=gr;g.fillRect(-S(rx),-S(rx),S(rx*2),S(rx*2));g.restore()};
  for(const sx of [-1,1]){soft(sx*.058,-.058,.03,.009,'120,78,62',.2,sx*.55);soft(sx*.0085,-.012,.004,.022,'130,90,75',.16,0);soft(sx*.024,.0012,.011,.006,'120,85,75',.12,0)}
  soft(0,-.006,.0028,.026,'255,236,222',.18,0);soft(0,-.112,.012,.007,'255,236,222',.12,0);soft(0,.03,.02,.012,'255,236,222',.08,0);
  /* 目のまわり：まぶたの薄い陰・アイライン（まつ毛の生え際） */
  for(const sx of [-1,1]){const cx=sx*.032,cy=-.0012;
    {const gr=g.createRadialGradient(X(cx+sx*.003),Y(cy+.006),0,X(cx+sx*.003),Y(cy+.006),S(.019));gr.addColorStop(0,'rgba(115,78,62,.3)');gr.addColorStop(.6,'rgba(115,78,62,.12)');gr.addColorStop(1,'rgba(115,78,62,0)');g.fillStyle=gr;g.fillRect(0,0,W,H)}
    /* 二重のひだ（まぶたの折り目の細い影） */g.strokeStyle='rgba(95,62,52,.35)';g.lineWidth=S(.0007);g.beginPath();for(let t=.05;t<=.98;t+=.05){const a=Math.PI*(1-t),x=cx-Math.cos(a)*.0158*sx,y=cy+Math.sin(a)*.0062+.0032+.001*t;t>.06?g.lineTo(X(x),Y(y)):g.moveTo(X(x),Y(y))}g.stroke();
    g.strokeStyle='rgba(28,18,16,.95)';g.lineCap='round';
    /* アイラインの目じり：少し上へはねる */g.lineWidth=S(.0011);g.beginPath();g.moveTo(X(cx+sx*.0148),Y(cy+.0006));g.quadraticCurveTo(X(cx+sx*.0168),Y(cy+.0016),X(cx+sx*.0186),Y(cy+.0026));g.stroke();
    for(let k=0;k<3;k++){g.lineWidth=S(.0026-k*.0005);g.beginPath();for(let t=0;t<=1.0001;t+=.05){const a=Math.PI*(1-t),x=cx+Math.cos(a)*.0155*sx*-1,y=cy+Math.sin(a)*.0056+.0009+.0005*k;t?g.lineTo(X(x),Y(y)):g.moveTo(X(x),Y(y))}g.stroke()}
    /* 上まつ毛（外へ向かうほど長く） */g.lineWidth=S(.00045);g.strokeStyle='rgba(25,15,12,.9)';
    for(let t=.08;t<=.97;t+=.022){const a=Math.PI*(1-t),x=cx-Math.cos(a)*.0152*sx,y=cy+Math.sin(a)*.0052,L=.0022+.0026*t,ang=Math.PI/2-(t-.35)*1.3*sx;g.beginPath();g.moveTo(X(x),Y(y));g.quadraticCurveTo(X(x+Math.cos(ang)*L*.6),Y(y+Math.sin(ang)*L*.9),X(x+Math.cos(ang)*L*1.1),Y(y+Math.sin(ang)*L*.75));g.stroke()}
    /* 下まぶたの影 */g.strokeStyle='rgba(120,95,90,.16)';g.lineWidth=S(.0012);g.beginPath();for(let t=0;t<=1.0001;t+=.05){const a=Math.PI*(1+t),x=cx-Math.cos(a)*.013*sx,y=cy+Math.sin(a)*.0052-.0006;t?g.lineTo(X(x),Y(y)):g.moveTo(X(x),Y(y))}g.stroke()}
  /* 眉：毛の流れに沿って細い線をたくさん */
  for(const sx of [-1,1]){const P=t=>{const x=sx*(.0105+t*.042),y=.0172+Math.sin(Math.min(1,t*1.5)*Math.PI*.55)*.0042-t*.0028;return[x,y]},TH=t=>.0066*(1-Math.pow(t,1.6)*.72)*(t<.12?.6+t*3.3:1);
    {g.fillStyle=br.replace('rgb','rgba').replace(')',',.5)');g.beginPath();for(let t=0;t<=1;t+=.04){const [x,y]=P(t);g.lineTo(X(x),Y(y+TH(t)*.5))}for(let t=1;t>=0;t-=.04){const [x,y]=P(t);g.lineTo(X(x),Y(y-TH(t)*.5))}g.fill()}
    g.lineCap='round';for(let k=0;k<900;k++){const t=Math.pow(rnd(),.85),[x,y]=P(t),off=(rnd()-.5)*TH(t),L=.003+rnd()*.003,ang=(t<.2?1.25:.35-t*.5)*(sx>0?1:-1)+(sx>0?0:Math.PI)+(rnd()-.5)*.35;
      g.strokeStyle=`rgba(${Math.round(hr*.32+6)},${Math.round(hg*.3+5)},${Math.round(hb*.3+5)},${.55+rnd()*.4})`;g.lineWidth=S(.0003+rnd()*.00025);const x0=x,y0=y+off;g.beginPath();g.moveTo(X(x0),Y(y0));g.lineTo(X(x0+Math.cos(ang)*L*(sx>0?1:1)),Y(y0+Math.sin(ang)*L*.45));g.stroke()}}
  /* 唇：上唇の山（キューピッドボウ）と下唇のふくらみ（肌の画像を貼るときは画像の唇を使う） */
  if(!noLip){const my=-.0728,hw=.0255,up=t=>{const ax=Math.abs(t);return my+.0072*(1-Math.pow(ax/hw,2.2))+.0016*Math.exp(-Math.pow((ax-.0065)/.004,2))-.001*Math.exp(-Math.pow(ax/.0025,2))},lo=t=>my-.0145*(1-Math.pow(Math.abs(t)/hw,2))*(1-.15*Math.pow(Math.abs(t)/hw,6));
    const path=()=>{g.beginPath();for(let t=-hw;t<=hw;t+=hw/40)g.lineTo(X(t),Y(up(t)));for(let t=hw;t>=-hw;t-=hw/40)g.lineTo(X(t),Y(lo(t)));g.closePath()};
    const gr=g.createLinearGradient(0,Y(my+.008),0,Y(my-.0155));gr.addColorStop(0,'rgba(136,56,50,.8)');gr.addColorStop(.3,'rgba(126,48,44,.92)');gr.addColorStop(.4,'rgba(92,32,30,.9)');gr.addColorStop(.44,'rgba(126,48,44,.88)');gr.addColorStop(.62,'rgba(150,64,58,.92)');gr.addColorStop(.88,'rgba(140,60,54,.8)');gr.addColorStop(1,'rgba(132,62,56,.35)');g.fillStyle=gr;path();g.fill();
    g.save();path();g.clip();for(let k=0;k<160;k++){const t=(rnd()-.5)*2*hw,u=rnd();g.strokeStyle=`rgba(140,70,70,${.12+rnd()*.15})`;g.lineWidth=S(.00025);g.beginPath();const yA=up(t),yB=lo(t);g.moveTo(X(t),Y(yA-(yA-my)*u*.2));g.lineTo(X(t+(rnd()-.5)*.001),Y(yA-(yA-my)*(.6+u*.4)));g.moveTo(X(t),Y(yB+(my-yB)*u*.2));g.lineTo(X(t+(rnd()-.5)*.001),Y(yB+(my-yB)*(.6+u*.4)));g.stroke()}g.restore();
    /* 唇のすき間（口の中が見える所）を暗く */{g.fillStyle='rgba(70,32,34,.75)';g.beginPath();for(let t=-hw*.92;t<=hw*.92;t+=hw/40){const e=Math.sqrt(Math.max(0,1-Math.pow(t/(hw*.92),2)));g.lineTo(X(t),Y(my+.0003*e))}for(let t=hw*.92;t>=-hw*.92;t-=hw/40){const e=Math.sqrt(Math.max(0,1-Math.pow(t/(hw*.92),2)));g.lineTo(X(t),Y(my-.0008*e))}g.fill()}/* 口の合わせ目 */g.strokeStyle='rgba(80,35,38,.8)';g.lineWidth=S(.0006);g.beginPath();for(let t=-hw*.97;t<=hw*.97;t+=hw/30)g.lineTo(X(t),Y(my+.0006*Math.cos(t/hw*Math.PI)-.0004));g.stroke();
    /* 口角と唇の下の影 */for(const sx of [-1,1]){const gr2=g.createRadialGradient(X(sx*hw),Y(my),0,X(sx*hw),Y(my),S(.005));gr2.addColorStop(0,'rgba(120,70,65,.45)');gr2.addColorStop(1,'rgba(120,70,65,0)');g.fillStyle=gr2;g.fillRect(0,0,W,H)}
    {const gr3=g.createRadialGradient(X(0),Y(my-.016),0,X(0),Y(my-.016),S(.012));gr3.addColorStop(0,'rgba(170,120,110,.25)');gr3.addColorStop(1,'rgba(170,120,110,0)');g.fillStyle=gr3;g.fillRect(0,0,W,H)}}
  /* 小鼻の影 */for(const sx of [-1,1]){const gr=g.createRadialGradient(X(sx*.0135),Y(-.05),0,X(sx*.0135),Y(-.05),S(.006));gr.addColorStop(0,'rgba(150,95,90,.35)');gr.addColorStop(1,'rgba(150,95,90,0)');g.fillStyle=gr;g.fillRect(0,0,W,H)}
  const t=new THREE.CanvasTexture(c);t.anisotropy=8;t.colorSpace=THREE.SRGBColorSpace||undefined;if(THREE.sRGBEncoding&&!THREE.SRGBColorSpace)t.encoding=THREE.sRGBEncoding;return t}
/* 生え際：髪の外殻の下端を顔の絵に写し、細い毛と薄いぼかしでやわらかくつなぐ */
function hairlineTex(hm){const T=faceU.uFT.value;if(!T||!faceU.uFOn.value)return;const C=faceU.uFC.value,sc=faceU.uFS.value,P=hm.pos,NB=240,lo=new Float32Array(NB).fill(9);
  for(let k=0;k<P.length;k+=3){if(P[k+2]<C.z-.065*sc)continue;const fx=(P[k]-C.x)/sc,fy=(P[k+1]-C.y)/sc;if(fx<-.08||fx>.08||fy<-.03||fy>.09)continue;const b=Math.min(NB-1,Math.floor((fx+.08)/.16*NB));if(fy<lo[b])lo[b]=fy}
  {const K=[];for(let b=0;b<NB;b++)if(lo[b]<9)K.push(b);if(K.length<2)return;for(let b=K[0];b<=K[K.length-1];b++){if(lo[b]<9)continue;let i=0;while(K[i+1]<b)i++;const a0=K[i],a1=K[i+1];lo[b]=lo[a0]+(lo[a1]-lo[a0])*(b-a0)/(a1-a0)}}
  const hl=new Float32Array(NB);for(let b=0;b<NB;b++){let s0=0,w=0;for(let d=-4;d<=4;d++){const q=b+d;if(q>=0&&q<NB&&lo[q]<9){s0+=lo[q];w++}}hl[b]=w?s0/w:9}
  const c=T.image,g=c.getContext('2d'),W=c.width,H=c.height,X=x=>(x+.08)/.16*W,Y=y=>(.08-y)/.22*H,S=v=>v/.16*W;let sd=11;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
  const hx=parseInt((app.body.hairColor||'#3a2a20').slice(1),16),r=hx>>16&255,gg=hx>>8&255,bb=hx&255;
  /* うすいぼかし */if(0)for(let b=0;b<NB;b++){if(hl[b]>=9)continue;const x=-.08+(b+.5)/NB*.16,y=hl[b],gr=g.createLinearGradient(0,Y(y+.002),0,Y(y-.007));gr.addColorStop(0,`rgba(${r},${gg},${bb},.55)`);gr.addColorStop(1,`rgba(${r},${gg},${bb},0)`);g.fillStyle=gr;g.fillRect(X(x)-S(.16/NB)*.6,Y(y+.002),S(.16/NB)*1.2,Y(y-.007)-Y(y+.002))}
  /* 細い毛 */g.lineCap='round';for(let k=0;k<4200;k++){const b=Math.floor(rnd()*NB);if(hl[b]>=9)continue;/* 生え際の産毛：根元は肌の上（下ほどまばら）、毛先は上・後ろへ向かって髪の中に入る */const x=-.08+(b+rnd())/NB*.16,y=hl[b]-.0065*Math.pow(rnd(),2.2),L=-(.003+rnd()*.008),dx=(rnd()-.5)*.0014+(x>0?1:-1)*.0007;
    g.strokeStyle=`rgba(${r*.3|0},${gg*.3|0},${bb*.3|0},${.75+rnd()*.25})`;g.lineWidth=S(.0003+rnd()*.0003);g.beginPath();g.moveTo(X(x),Y(y));g.quadraticCurveTo(X(x+dx*.5),Y(y-L*.6),X(x+dx),Y(y-L));g.stroke()}
  T.needsUpdate=true}
function skinMat(){const o=SKIN[app.body.skin]||SKIN.skin;bodyMat.color.setHex(app.body.skin!=='mannequin'&&app.body.skin!=='dark'&&typeof RBK==='object'&&scanOn()?(scanFace().body??rbBody(scanFace())):o.color).convertSRGBToLinear();bodyMat.roughness=o.roughness;bodyMat.sheen=o.sheen;bodyMat.sheenColor.setHex(app.body.skin==='mannequin'||app.body.skin==='dark'?0xffffff:0xffd2bf).convertSRGBToLinear();bodyMat.sheenRoughness=.85;bodyMat.clearcoat=app.body.skin==='mannequin'?0:.05;bodyMat.needsUpdate=true}skinMat();
let bodyMesh=null,hairMeshObj=null,eyeObjs=[],scanHead=null;
const hairTex=(()=>{const c=document.createElement('canvas');c.width=256;c.height=64;const g=c.getContext('2d'),im=g.createImageData(256,64);let v=0;const col=[];for(let x=0;x<256;x++){v=v*.6+Math.random()*.4;col.push(.72+v*.28)}
  for(let y=0;y<64;y++)for(let x=0;x<256;x++){const k=col[x]*(.94+.06*Math.sin(y*.2+x))*255,i=(y*256+x)*4;im.data[i]=im.data[i+1]=im.data[i+2]=k;im.data[i+3]=255}g.putImageData(im,0,0);
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return t})();
const hairMat=new THREE.MeshPhysicalMaterial({color:0x070402,map:hairTex,roughness:.85,sheen:.15,sheenRoughness:.6,sheenColor:new THREE.Color(0x2a1c12),side:THREE.DoubleSide});hairMat.onBeforeCompile=sh=>{if(PS.avp&&PS.avp.cap)PS.avp.cap(sh,bodyMat.color)};hairMat.customProgramCacheKey=()=>'hcap2';
const cardTex=(()=>{/* 毛束の絵：細い毛を多く、毛先は細く薄く（1本ずつの毛が見えるように） */const W=256,H=1024,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.clearRect(0,0,W,H);g.lineCap='round';
  for(let i=0;i<620;i++){const x0=8+Math.random()*(W-16),edge=Math.min(x0,W-x0)/(W/2),end=H*(.6+.4*Math.random()),b=150+Math.random()*105,a0=(.75+.25*Math.random())*(.45+.55*Math.min(1,edge*1.8)),lw=1+Math.random()*1.8,wv=Math.random()*5,f=.004+Math.random()*.012,ph=Math.random()*6.3,cv=(x0-W/2)*-.22;
    let px=x0,py=0;for(let y=12;y<=end;y+=12){const t=y/end,x=x0+Math.sin(y*f+ph)*wv*t+t*t*cv;g.strokeStyle=`rgba(${b|0},${b|0},${b|0},${(a0*(1-Math.pow(t,6))).toFixed(3)})`;g.lineWidth=lw*(1-.5*Math.pow(t,2));g.beginPath();g.moveTo(px,py);g.lineTo(x,y);g.stroke();px=x;py=y}}
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;return t})();
const cardMat=new THREE.MeshStandardMaterial({color:0x2f2012,map:cardTex,alphaTest:.3,alphaToCoverage:true,vertexColors:true,roughness:.62,metalness:0,side:THREE.DoubleSide});
/* 髪のツヤ：毛の流れに直角な帯（天使の輪）。白い主ツヤと髪色の副ツヤの2本 */
cardMat.userData.hk={uL:{value:new THREE.Vector3(.5,.8,.4)},uHC:{value:new THREE.Color(.3,.2,.12)}};
cardMat.onBeforeCompile=sh=>{Object.assign(sh.uniforms,cardMat.userData.hk);if(PS.avp&&PS.avp.hair)return PS.avp.hair(sh);
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 tng;varying vec3 vT;').replace('#include <begin_vertex>','#include <begin_vertex>\nvT=normalize(normalMatrix*tng);');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vT;uniform vec3 uL;uniform vec3 uHC;\nfloat kk(vec3 T,vec3 H,float e){float d=dot(T,H);return pow(sqrt(max(0.,1.-d*d)),e);}')
   .replace('#include <output_fragment>',`{vec3 Vv=normalize(vViewPosition);vec3 Nn=normalize(vNormal)*(gl_FrontFacing?1.:-1.);vec3 Tt=normalize(vT);vec3 Ll=normalize(uL);vec3 Hh=normalize(Ll+Vv);
      float nl=clamp(dot(Nn,Ll)*.5+.5,0.,1.);float m=diffuseColor.a;
      vec3 T1=normalize(Tt+Nn*.12),T2=normalize(Tt-Nn*.18);
      float aoH=clamp(vColor.g*1.6,0.,1.);outgoingLight+=(vec3(1.,.97,.92)*kk(T1,Hh,140.)*.55+uHC*kk(T2,Hh,26.)*.9)*nl*smoothstep(.2,.9,m)*(.25+.75*aoH);}
#include <output_fragment>`)};

/* CLO のような髪の面（筋とツヤを描く） */
const shellHairMat=new THREE.MeshStandardMaterial({color:0x2f2012,roughness:.55,metalness:0,side:THREE.DoubleSide});shellHairMat.userData.hk={uL:{value:new THREE.Vector3(.5,.8,.4)},uHC:{value:new THREE.Color(.3,.2,.12)}};
shellHairMat.onBeforeCompile=sh=>{Object.assign(sh.uniforms,shellHairMat.userData.hk);if(PS.avp&&PS.avp.shellHair)PS.avp.shellHair(sh)};shellHairMat.customProgramCacheKey=()=>'shellhair1';
function hairColorSet(){const c=new THREE.Color(app.body.hairColor||'#2f2012').convertSRGBToLinear();shellHairMat.color.copy(c.clone().multiplyScalar(1.25));shellHairMat.userData.hk.uHC.value.copy(c.clone().multiplyScalar(2.2).lerp(new THREE.Color(.5,.4,.3),.08));hairMat.color.copy(c.clone().multiplyScalar(.34));cardMat.color.copy(c.clone().multiplyScalar(.72));cardMat.userData.hk.uHC.value.copy(c.clone().multiplyScalar(2.6).lerp(new THREE.Color(.5,.4,.3),.06));cardMat.needsUpdate=true;hairMat.sheenColor.copy(c.clone().multiplyScalar(.8));(()=>0)(c.clone().lerp(new THREE.Color(1,.95,.9),.25));hairMat.needsUpdate=true}hairColorSet();
const eyeSoftTex=(()=>{const c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d');g.fillStyle='#e9e1d8';g.fillRect(0,0,512,256);
  const gr=g.createRadialGradient(256,128,3,256,128,23);gr.addColorStop(0,'#2a1c13');gr.addColorStop(.55,'#4e3626');gr.addColorStop(1,'#3a281b');g.fillStyle=gr;g.beginPath();g.arc(256,128,23,0,7);g.fill();g.fillStyle='#1d140e';g.beginPath();g.arc(256,128,8,0,7);g.fill();
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t})();
const eyeSoftMat=new THREE.MeshStandardMaterial({map:eyeSoftTex,roughness:.45});
const eyeTex=(()=>{/* 目玉（球の展開図 512×256）：本物の比率で虹彩は半径約29°。放射状の筋・外周の濃い輪・白目の血色とうっすら血管 */const W=512,H=256,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),cx=W/2,cy=H/2,R=41,rp=11;
  const sg=g.createRadialGradient(cx,cy,R,cx,cy,W*.45);sg.addColorStop(0,'#f3eee8');sg.addColorStop(.55,'#efe6df');sg.addColorStop(1,'#e2c4bc');g.fillStyle=sg;g.fillRect(0,0,W,H);
  let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;g.strokeStyle='rgba(185,70,70,.18)';g.lineWidth=.8;for(let k=0;k<26;k++){const a=rnd()*Math.PI*2;let x=cx+Math.cos(a)*W*.42,y=cy+Math.sin(a)*H*.42;g.beginPath();g.moveTo(x,y);for(let q=0;q<6;q++){x+=(cx-x)*.16+(rnd()-.5)*10;y+=(cy-y)*.16+(rnd()-.5)*8;g.lineTo(x,y)}g.stroke()}
  const ig=g.createRadialGradient(cx,cy,rp,cx,cy,R);ig.addColorStop(0,'#4a2e17');ig.addColorStop(.35,'#7a5530');ig.addColorStop(.75,'#5b3b20');ig.addColorStop(.93,'#2e1d10');ig.addColorStop(1,'#1d130b');g.fillStyle=ig;g.beginPath();g.arc(cx,cy,R,0,7);g.fill();
  for(let k=0;k<180;k++){const a=k/180*Math.PI*2+rnd()*.03,r0=rp+2+rnd()*4,r1=R*(.7+rnd()*.28);g.strokeStyle=rnd()<.5?'rgba(160,120,70,.35)':'rgba(30,18,10,.35)';g.lineWidth=.6+rnd()*.7;g.beginPath();g.moveTo(cx+Math.cos(a)*r0,cy+Math.sin(a)*r0);g.lineTo(cx+Math.cos(a)*r1,cy+Math.sin(a)*r1);g.stroke()}
  g.fillStyle='#070504';g.beginPath();g.arc(cx,cy,rp,0,7);g.fill();
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return t})();
const eyeMat=new THREE.MeshPhysicalMaterial({map:eyeTex,roughness:.3,clearcoat:1,clearcoatRoughness:.03,envMapIntensity:.6});
/* 目：上まぶたの影を目玉に落とす（白目が丸く見えて見開いた顔にならないように）。白目は真っ白にしない */
eyeMat.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vEP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvEP=normalize(position);');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vEP;').replace('#include <color_fragment>','#include <color_fragment>\n{float lid=smoothstep(-.14,.3,vEP.y),low=smoothstep(-.12,-.4,vEP.y);diffuseColor.rgb*=(1.-.5*lid)*(1.-.18*low)*vec3(.93,.9,.88);}')};eyeMat.customProgramCacheKey=()=>'eyelid1';
function geo(m){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(m.pos,3));g.setAttribute('normal',new THREE.BufferAttribute(m.nrm,3));if(m.col)g.setAttribute('color',new THREE.BufferAttribute(m.col,3));if(m.uv)g.setAttribute('uv',new THREE.BufferAttribute(m.uv,2));g.setIndex(new THREE.BufferAttribute(m.idx,1));return g}
/* 肌の色むら：唇・頬・眉・目のまわり・手足の先をほんのり色づけ（頂点の色。マネキンの時は付けない） */
/* くぼみの陰影（キャビティ）：鎖骨・背骨のみぞ・肩甲骨・膝・肋骨のあたりのくぼみを少し暗く、出っ張りを少し明るくして、筋肉や骨の起伏を見せる */
function cavity(m){const P=m.pos,N=m.nrm,I=m.idx,n=P.length/3,sx=new Float32Array(n*3),cnt=new Float32Array(n),el=new Float32Array(n);
  for(let t=0;t<I.length;t+=3)for(let e=0;e<3;e++){const a=I[t+e],b=I[t+(e+1)%3];for(const[u,v]of[[a,b],[b,a]]){sx[u*3]+=P[v*3];sx[u*3+1]+=P[v*3+1];sx[u*3+2]+=P[v*3+2];cnt[u]++;el[u]+=Math.hypot(P[v*3]-P[u*3],P[v*3+1]-P[u*3+1],P[v*3+2]-P[u*3+2])}}
  let c=new Float32Array(n);for(let i=0;i<n;i++){if(!cnt[i])continue;const k=1/cnt[i],lx=sx[i*3]*k-P[i*3],ly=sx[i*3+1]*k-P[i*3+1],lz=sx[i*3+2]*k-P[i*3+2],L=el[i]*k||1e-3;c[i]=(lx*N[i*3]+ly*N[i*3+1]+lz*N[i*3+2])/(L*L)}
  /* となりと平均してなめらかに（細かいノイズを消して、広めの起伏だけ残す） */
  for(let it=0;it<3;it++){const c2=new Float32Array(n),w2=new Float32Array(n);for(let t=0;t<I.length;t+=3)for(let e=0;e<3;e++){const a=I[t+e],b=I[t+(e+1)%3];c2[a]+=c[b];w2[a]++;c2[b]+=c[a];w2[b]++}for(let i=0;i<n;i++)c[i]=w2[i]?(c[i]*2+c2[i])/(2+w2[i]):c[i]}
  return c}
function skinTint(F,m){faceU.uFOn.value=0;if(!F.mh||!F.M.eyes)return;const P=m.pos,n=P.length/3,col=new Float32Array(n*3).fill(1),CV=cavity(m),mq=app.body.skin==='mannequin'||app.body.skin==='dark';
  const E0=F.M.eyes,eyJ=(E0[0].c[1]+E0[1].c[1])/2,scJ=Math.abs(E0[0].c[0]-E0[1].c[0])/2/.032;
  for(let i=0;i<n;i++){const v=Math.max(-1,Math.min(1,CV[i]*1.6));if(v>0){const dy=(eyJ-P[i*3+1])/scJ,jw=dy>.1&&dy<.26?1-.6*Math.min(1,(dy-.1)/.04)*Math.min(1,(.26-dy)/.04):1;const k=Math.min(1,v)*(mq?.16:.24)*jw;col[i*3]*=1-k*.75;col[i*3+1]*=1-k;col[i*3+2]*=1-k*.95}else{const k=-v*.06;col[i*3]*=1+k;col[i*3+1]*=1+k;col[i*3+2]*=1+k}}
  faceU.uFOn.value=0;if(mq){m.col=col;return}const E=F.M.eyes,ey=(E[0].c[1]+E[1].c[1])/2,ez=(E[0].c[2]+E[1].c[2])/2,ex=Math.abs(E[0].c[0]-E[1].c[0])/2,sc=ex/.032;
  {const skOn=!!(PS.mhskin&&m.uv),hc0=(app.body.hairColor||'#3a2a20')+(skOn?'|sk':'');if(!faceU.uFT.value||faceU.key!==hc0){if(faceU.uFT.value)faceU.uFT.value.dispose();faceU.uFT.value=faceTex(app.body.hairColor||'#3a2a20',false);faceU.key=hc0;const bc=document.createElement('canvas'),im=faceU.uFT.value.image;bc.width=im.width;bc.height=im.height;bc.getContext('2d').drawImage(im,0,0);faceU.base=bc}else if(faceU.base){const im=faceU.uFT.value.image,g2=im.getContext('2d');g2.clearRect(0,0,im.width,im.height);g2.drawImage(faceU.base,0,0);faceU.uFT.value.needsUpdate=true}faceU.uFC.value.set((E[0].c[0]+E[1].c[0])/2,ey,ez);faceU.uFS.value=sc;/* 口の高さ：数値でない時（形の計算で出せなかった時）は網目から探す。NaN だと顔の描き込み（眉・まつ毛・唇）が丸ごと消えていた */{const mf=Number.isFinite(E[0].mfy)?E[0].mfy:mouthY(P,(E[0].c[0]+E[1].c[0])/2,ey,ez,sc),mo=Math.max(-.02,Math.min(.02,mf+.072));faceU.uMO.value=Number.isFinite(mo)?mo:0}faceU.uFOn.value=1}
  const mix=(i,r,g,b,k)=>{if(k<=0)return;k=Math.min(1,k);col[i*3]*=1+(r-1)*k;col[i*3+1]*=1+(g-1)*k;col[i*3+2]*=1+(b-1)*k};const hc=app.body.hairColor||'#3a2a20';
  for(let i=0;i<n;i++){const x=P[i*3],y=P[i*3+1],z=P[i*3+2];
    if(y>ey-.16*sc&&y<ey+.1*sc&&z>ez-.07*sc){const ax=Math.abs(x);
      
      /* 口の中・下唇の上面（上を向いた面） */{const N=m.nrm;if(ax<.024*sc&&y<ey-.06*sc&&y>ey-.088*sc&&z>ez-.07*sc){const ny=N[i*3+1],nz=N[i*3+2];if(nz<-.2)mix(i,.42,.27,.27,1);else if(nz<.15)mix(i,.6,.4,.4,1);else if(ny>.2)mix(i,.68,.44,.44,1)}}
      
      
      /* 目のまわりのくぼみ */{const k=1-Math.hypot((ax-ex)/(.02*sc),(y-ey)/(.014*sc));if(k>0)mix(i,.95,.93,.92,k*.8)}
      /* 鼻先 */{const k=1-Math.hypot(ax/(.012*sc),(y-(ey-.045*sc))/(.012*sc));if(k>0&&z>ez+.01*sc)mix(i,1,.93,.91,k*.7)}}
    if(y<.07)mix(i,1,.92,.89,(.07-y)/.07)}
  m.col=col}
/* 下着・インナー：ポーズに関係なく同じ所に付くよう、Aポーズの体で「どこを覆うか」を一度だけ決めて（寸法が変わったら作り直し）、頂点ごとの覆い具合として体に描く。服はその上に重なる */
const INNER={'':'なし',set:'ブラ＋ショーツ（男性はボクサー）',cami:'キャミソール＋ショーツ',tank:'タンクトップ＋レギンス',body:'ボディスーツ'},INNERC={'#f2efe9':'白','#d9c2ad':'ベージュ','#2b2b2e':'黒','#9a9ca3':'グレー','#2f3d5c':'ネイビー'};
let innC={k:'',m:null};
function innerMask(n){const t=app.body.inner||'';if(!t)return null;const rest={...app.body};for(const k of PK)rest[k]=0;rest.armAngle=50;const key=JSON.stringify(rest,Object.keys(rest).filter(k=>!['skin','hair','hairColor','shoes','inner','innerColor','faceLook','faceShape','faceEth'].includes(k)).sort());if(innC.k===key&&innC.m&&innC.m.length===n*3)return innC.m;
  let P;try{P=PS.body.mesh(PS.body.bake(rest)).pos}catch(e){return null}if(P.length/3!==n)return null;let y0=1e9,y1=-1e9;for(let i=1;i<P.length;i+=3){y0=Math.min(y0,P[i]);y1=Math.max(y1,P[i])}const H=y1-y0,m=new Float32Array(n*3);
  /* 頂点ごとに「Aポーズでの位置」（左右の距離・高さの割合・前後）を持たせ、どこを覆うかは画素ごとに決める（ふちがギザギザにならない） */for(let i=0;i<n;i++){m[i*3]=Math.abs(P[i*3])/H;m[i*3+1]=(P[i*3+1]-y0)/H;m[i*3+2]=P[i*3+2]/H}innC={k:key,m};return m}
function innerU(){const b=app.body,H=(b.height||165)/100,t=b.inner||'';faceU.uInT.value=t?({set:b.form==='m'?2:1,cami:3,tank:4,body:5})[t]:0;faceU.uInSh.value=(b.shoulder||38)/200*.84/H;faceU.uInHp.value=(b.H||92)/100/(2*Math.PI)*1.3/H;faceU.uInC.value.set(b.innerColor||'#f2efe9').convertSRGBToLinear()}
/* 座るポーズのときだけ、いすを置く（太ももの下の高さに合わせる） */let stoolObj=null;
function buildStool(m){if(stoolObj){scene.remove(stoolObj);stoolObj.geometry.dispose();stoolObj=null}const b=app.body;if(!((b.legFwdL||0)>55&&(b.legFwdR||0)>55))return;const P=m.pos;let zc=0,nc=0,ym=-1e9;for(let i=1;i<P.length;i+=3)ym=Math.max(ym,P[i]);for(let i=0;i<P.length;i+=3)if(P[i+1]>ym*.6){zc+=P[i+2];nc++}zc/=nc||1;let top=1e9;for(let i=0;i<P.length;i+=3)if(P[i+1]>.2&&P[i+2]<zc+.12&&Math.abs(P[i])<.2)top=Math.min(top,P[i+1]);if(top>5)return;
  const g=new THREE.CylinderGeometry(.21,.19,top-.004,40);stoolObj=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:0x8a7a68,roughness:.6}));stoolObj.position.set(0,(top-.004)/2,zc-.04);stoolObj.castShadow=stoolObj.receiveShadow=true;scene.add(stoolObj)}
/* スキャン顔（Microsoft Rocketbox・MIT）：本物の人をスキャンした頭（顔・髪・まつ毛）を、目の位置に合わせて今の体の首につなぐ */
function scanFace(){const H=PS.rbheads;if(!H)return null;const sx=app.body.form==='m'?'m':'f',k=app.body.scanFace;return H[k]&&H[k].sex===sx?H[k]:Object.values(H).find(h=>h.sex===sx)||null}
function scanOn(){return !!scanFace()}
const rbTx={};function rbT(n,srgb){if(rbTx[n])return rbTx[n];const t=new THREE.TextureLoader().load('vendor/rb_'+n);if(srgb)t.encoding=THREE.sRGBEncoding;t.anisotropy=8;return rbTx[n]=t}
/* 顔にも体と同じ肌の光り方（光の回り込み・影の濃さ・皮下のにじみ・毛穴）を使う：首の境目で光り方の違いが線に見えないように */
function skinLike(sh){sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vFW;').replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvFW=(modelMatrix*vec4(transformed,1.0)).xyz;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vFW;').replace('#include <lights_fragment_begin>',THREE.ShaderChunk.lights_fragment_begin.replace('receiveShadow ) ) ? getShadow( directionalShadowMap','receiveShadow ) ) ? .42+.58*getShadow( directionalShadowMap')).replace('#include <lights_physical_pars_fragment>',THREE.ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;','float wrapNL = saturate( ( dot( geometry.normal, directLight.direction ) + 0.4 ) / 1.4 ); vec3 irradiance = mix( vec3( dotNL ), wrapNL * vec3( 1.0, 0.78, 0.68 ), 0.22 ) * directLight.color;'));
  if(PS.avp)PS.avp.skin(sh)}
const rbMats={};function rbMat(R){if(rbMats[R.tex])return rbMats[R.tex];const tx=R.tex.slice(3);
  const head=new THREE.MeshPhysicalMaterial({map:rbT(tx+'_head.jpg',1),normalMap:rbT(tx+'_head_n.jpg'),normalScale:new THREE.Vector2(RBK.ns,RBK.ns),roughness:.5,sheen:.35,sheenRoughness:.7,sheenColor:new THREE.Color(0xffc9b0),clearcoat:.08,clearcoatRoughness:.6,envMapIntensity:.3});
  const hair=new THREE.MeshStandardMaterial({map:rbT(tx+'_hair.jpg',1),alphaMap:rbT(tx+'_hair_a.png'),alphaTest:.45,alphaToCoverage:true,side:THREE.DoubleSide,roughness:.85,envMapIntensity:.25,color:new THREE.Color(.62,.6,.6)});
  head.color.setScalar(RBK.head);const u={uBC:{value:new THREE.Color()}};head.userData.u=u;
  /* aH＝首の切り口からの高さ。切り口より下は消し、すぐ上は体の肌の色へなじませる（髪の色の所は短く、肌の所は長く） */head.onBeforeCompile=sh=>{sh.uniforms.uBC=u.uBC;sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float aH;attribute vec3 aBC;varying float vH;varying vec3 vBC;').replace('#include <begin_vertex>','#include <begin_vertex>\nvH=aH;vBC=aBC;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vH;varying vec3 vBC;uniform vec3 uBC;').replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(vH<0.)discard;').replace('#include <map_fragment>','#include <map_fragment>\n{const vec3 Lw=vec3(.3,.55,.15);float sk=smoothstep(.12,.45,dot(diffuseColor.rgb,Lw)/max(.01,dot(uBC*vBC,Lw)));diffuseColor.rgb=mix(uBC*vBC,diffuseColor.rgb,smoothstep(.001,mix(.014,.065,smoothstep(0.,.35,sk)),vH));}');skinLike(sh);
    /* 切り口の近くは凹凸の絵を弱めて、つなぎの皮ふと同じなめらかな面にする */sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(mix(normalize(vNormal)*(gl_FrontFacing?1.:-1.),normal,smoothstep(.002,.03,vH)));')};head.customProgramCacheKey=()=>'rbneck2';
  return rbMats[R.tex]={head,hair}}
let rbBun=null;function rbBunMat(){if(rbBun)return rbBun;rbBun=new THREE.MeshStandardMaterial({color:new THREE.Color(0x1d1612).convertSRGBToLinear(),roughness:.62,side:THREE.DoubleSide});rbBun.userData.hk={uL:{value:new THREE.Vector3(.5,.8,.4)},uHC:{value:new THREE.Color(.045,.038,.033)}};rbBun.onBeforeCompile=sh=>{Object.assign(sh.uniforms,rbBun.userData.hk);if(PS.avp&&PS.avp.shellHair)PS.avp.shellHair(sh)};rbBun.customProgramCacheKey=()=>'rbbun1';return rbBun}
function rbDec(b,T){const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return new T(u.buffer)}
var RBK={s:1.12,head:1.2,ns:1.6};
/* 体の肌の色：首の色（顔のテクスチャ）から、照明の違いを見込んで少し明るく・黄みを抑えた色にする */function rbBody(R){const c=R.bc,r=c>>16&255,g=c>>8&255,b=c&255,f=(v,k)=>Math.min(255,Math.round(v*k));return f(r,1.02)<<16|f(g,1.11)<<8|f(b,1.26)}
function buildScanHead(m){const R=scanFace(),E=F.M.eyes,M=[(E[0].c[0]+E[1].c[0])/2,(E[0].c[1]+E[1].c[1])/2,(E[0].c[2]+E[1].c[2])/2],hd=Math.abs(E[0].c[0]-E[1].c[0])/2,s=hd/R.ex*RBK.s;
  const P=m.pos,n=P.length/3;
  const D0h=R.head,Hq=rbDec(D0h.p,Int16Array),Hpos=new Float32Array(D0h.n*3);for(let v=0;v<D0h.n;v++)for(let d=0;d<3;d++)Hpos[v*3+d]=M[d]+Hq[v*3+d]*D0h.q*s;
  const NW=PS.neck.plan(P,m.idx,Hpos,rbDec(D0h.i,Uint16Array),M,app.body.height/165,bodyMesh.geometry.attributes);
  {const h=rbMat(R).head;h.userData.u.uBC.value.copy(bodyMat.color);/* 皮ふの表面のツヤも体とそろえる（首の境目で色みが変わらない） */for(const c of ['roughness','sheen','sheenRoughness','clearcoat','clearcoatRoughness'])h[c]=bodyMat[c];h.sheenColor.copy(bodyMat.sheenColor)}
  const part=(D,mat,neck)=>{const q=rbDec(D.p,Int16Array),N=rbDec(D.nr,Int8Array),U=rbDec(D.uv,Uint16Array),I=rbDec(D.i,Uint16Array),k=D.n,pos=new Float32Array(k*3),nrm=new Float32Array(k*3),uv=new Float32Array(k*2);
    for(let v=0;v<k;v++){for(let d=0;d<3;d++){pos[v*3+d]=M[d]+q[v*3+d]*D.q*s;nrm[v*3+d]=N[v*3+d]/127}uv[v*2]=U[v*2]/65535;uv[v*2+1]=U[v*2+1]/65535}
    if(!neck)PS.neck.hairNormals(pos,nrm,I,[M[0],M[1]+.02*s,M[2]-.08*s]);
    /* 切り口より下（体の首に置きかわる所）の三角は捨てる */const keep=[];for(let t=0;t<I.length;t+=3){if(neck&&NW.hh[I[t]]<0&&NW.hh[I[t+1]]<0&&NW.hh[I[t+2]]<0)continue;keep.push(I[t],I[t+1],I[t+2])}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nrm,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setIndex(keep);
    const o=new THREE.Mesh(g,mat);o.castShadow=true;o.receiveShadow=!!neck;if(!neck)return o;
    /* 切り口の近くは、いちばん近い体の点の色と影のつき方をもらう（境目で色が変わらない） */
    const bc=new Float32Array(k*3).fill(1),sk=new Float32Array(k*3),o3=[0,0,0,0,0,0];
    for(let v=0;v<k;v++){const d=NW.hh[v];if(d>.07)continue;NW.near(pos[v*3],pos[v*3+1],pos[v*3+2],o3);const w=Math.min(1,Math.max(0,(.055-d)/.04));for(let c=0;c<3;c++){bc[v*3+c]=o3[c];sk[v*3+c]=o3[3+c]*w}}
    g.setAttribute('aBC',new THREE.BufferAttribute(bc,3));g.setAttribute('aSk',new THREE.BufferAttribute(sk,3));g.setAttribute('aRest',new THREE.BufferAttribute(pos.slice(),3));g.setAttribute('aH',new THREE.BufferAttribute(NW.hh,1));
    return o};
  const Mt=rbMat(R),G=new THREE.Group();G.add(part(R.head,Mt.head,true));const hairO=R.hair?part(R.hair,Mt.hair,false):null;if(hairO)G.add(hairO);G.userData.scan=true;
  /* お団子：スキャンの毛の板はすき間だらけなので、なめらかなお団子（毛筋つき）に置きかえる */if(R.bun&&hairO){const g=hairO.geometry,hp=g.attributes.position.array,I=g.index.array,zb=M[2]-.12*s,lo=[9,9,9],hi=[-9,-9,-9],keep=[];
    {const hq=G.children[0].geometry.attributes.position.array;for(let v=0;v<hq.length;v+=3)if(hq[v+2]<zb-.03*s&&hq[v+1]>M[1]-.02)for(let d=0;d<3;d++){lo[d]=Math.min(lo[d],hq[v+d]);hi[d]=Math.max(hi[d],hq[v+d])}}
    for(let t=0;t<I.length;t+=3){const back=[I[t],I[t+1],I[t+2]].every(v=>hp[v*3+2]<zb);if(back){for(const v of [I[t],I[t+1],I[t+2]])for(let d=0;d<3;d++){lo[d]=Math.min(lo[d],hp[v*3+d]);hi[d]=Math.max(hi[d],hp[v*3+d])}}else keep.push(I[t],I[t+1],I[t+2])}
    if(hi[0]>lo[0]){g.setIndex(keep);const sg=new THREE.SphereGeometry(1,64,40);sg.rotateX(Math.PI/2-.5);const C=[(lo[0]+hi[0])/2,(lo[1]+hi[1])/2,(lo[2]+hi[2])/2+(hi[2]-lo[2])*.03],Rr=[(hi[0]-lo[0])*.46,(hi[1]-lo[1])*.46,(hi[2]-lo[2])*.42];sg.scale(...Rr);sg.translate(...C);sg.computeVertexNormals();
      const sp=sg.attributes.position.array,nv=sp.length/3,tg=new Float32Array(nv*3),uv=sg.attributes.uv.array;for(let v=0;v<nv;v++){const rx=sp[v*3]-C[0],ry=sp[v*3+1]-C[1],rz=sp[v*3+2]-C[2];let ax=-ry,ay=rx,az=0;const l1=Math.hypot(ax,ay)||1;ax/=l1;ay/=l1;let mx=ry*az-rz*ay,my=rz*ax-rx*az,mz=rx*ay-ry*ax;const l2=Math.hypot(mx,my,mz)||1;tg[v*3]=mx/l2;tg[v*3+1]=my/l2;tg[v*3+2]=mz/l2;uv[v*2]*=36}
      sg.setAttribute('tng',new THREE.BufferAttribute(tg,3));const c=new THREE.Mesh(sg,rbBunMat());c.onBeforeRender=(r,sc,cam)=>{rbBunMat().userData.hk.uL.value.copy(key.position).normalize().transformDirection(cam.matrixWorldInverse)};c.castShadow=true;G.add(c)}}
  /* 首：体の首の根もととスキャンのあごの下・うなじを、1枚のなめらかな皮ふでつなぐ */
  const nk=PS.neck.make(NW,bodyMesh,G,bodyMat);bodyMesh.geometry.setAttribute('aCl',new THREE.BufferAttribute(NW.cl,1));bodyMesh.customDepthMaterial=PS.neck.depthMat();bodyMesh.add(nk);bodyMesh.userData.neck=nk;
  return G}
function buildBody(){app.mszDraw();setTimeout(()=>{if(app.tool3==='arr')arrDots(true)},0);F=PS.body.bake(app.body);const m=PS.body.mesh(F);skinTint(F,m);
  if(scanHead){scene.remove(scanHead);scanHead.children.forEach(ch=>ch.geometry.dispose());scanHead=null}
  for(const o of [bodyMesh,hairMeshObj,...eyeObjs])if(o){scene.remove(o);o.geometry.dispose();o.children.forEach(ch=>ch.geometry&&ch.geometry.dispose())}
  {const real=app.body.skin!=='mannequin'&&app.body.skin!=='dark',t=real&&m.uv?skinTexFor(F.M.o.form==='m'?'m':'f'):null;faceU.uSk.value=t;faceU.uSkOn.value=t?1:0;if(t&&t.userData.avg)faceU.uSkAvg.value.copy(t.userData.avg)}
  if(bodyMat.vertexColors!==!!m.col){bodyMat.vertexColors=!!m.col;bodyMat.needsUpdate=true}bodyMesh=new THREE.Mesh(geo(m),bodyMat);{const n=m.pos.length/3,im=innerMask(n)||new Float32Array(n*3);bodyMesh.geometry.setAttribute('aRP',new THREE.BufferAttribute(im,3));innerU()}if(PS.avp){const n=m.pos.length/3;let sk=null;try{sk=PS.avp.bodyShade(F,m)}catch(e){console.error(e)}bodyMesh.geometry.setAttribute('aSk',new THREE.BufferAttribute(sk||new Float32Array(n*3),3));const NP=neutralPos();bodyMesh.geometry.setAttribute('aRest',new THREE.BufferAttribute(NP&&NP.length===n*3?NP.slice():m.pos.slice(),3))}bodyMesh.castShadow=bodyMesh.receiveShadow=true;scene.add(bodyMesh);buildShoes(m);buildStool(m);
  const real=app.body.skin!=='mannequin'&&app.body.skin!=='dark';hairMeshObj=null;eyeObjs=[];
  const scan=real&&scanOn();skinMat();if(scan)try{scanHead=buildScanHead(m)}catch(e){console.error(e);scanHead=null}
  if(scanHead){scene.add(scanHead);/* 体の顔は消してあるので、口や目の絵を首に描かない */faceU.uFOn.value=0}else if(real&&PS.body.hairMesh&&F.M.hair){const hm=PS.body.hairMesh(F);if(hm){if(!hm.shellOnly)try{hairlineTex(hm)}catch(e){}hairMeshObj=new THREE.Mesh(geo(hm),hm.shellOnly?shellHairMat:hairMat);if(hm.cut)hairMeshObj.geometry.setAttribute('aCut',new THREE.BufferAttribute(hm.cut,1));if(hm.shellOnly){hairMeshObj.geometry.setAttribute('tng',new THREE.BufferAttribute(hm.tng,3));hairMeshObj.onBeforeRender=(r,sc,cam)=>{shellHairMat.userData.hk.uL.value.copy(key.position).normalize().transformDirection(cam.matrixWorldInverse)}}hairMeshObj.castShadow=true;if(hm.cards){const cg=geo(hm.cards);if(hm.cards.tng)cg.setAttribute('tng',new THREE.BufferAttribute(hm.cards.tng,3));const cm=new THREE.Mesh(cg,cardMat);cm.onBeforeRender=(r,sc,cam)=>{cardMat.userData.hk.uL.value.copy(key.position).normalize().transformDirection(cam.matrixWorldInverse)};cm.castShadow=true;hairMeshObj.add(cm)}scene.add(hairMeshObj);hairMeshObj.userData.base=F.M.eyes[0].c.slice()}
    const nat=['natural','scan'].includes(app.body.faceLook||'scan');eyeObjs=F.M.eyes.map(E=>{const o=new THREE.Mesh(new THREE.SphereGeometry(E.r*(nat?1:1.04),32,24),nat?eyeMat:bodyMat);o.position.set(E.c[0],E.c[1],E.c[2]-(nat?.0012:0));o.rotation.set(0,-Math.PI/2,0);o.userData.c=E.c.slice();scene.add(o);return o});
    /* 口：唇のすき間を自然な暗い色でふさぐ */{const E2=F.M.eyes,ey=(E2[0].c[1]+E2[1].c[1])/2,ez=(E2[0].c[2]+E2[1].c[2])/2,sc=Math.abs(E2[0].c[0]-E2[1].c[0])/2/.032,P=m.pos;let zf=-9;for(let k=0;k<P.length;k+=3){const moY=ey+(-.0712+faceU.uMO.value)*sc;if(Math.abs(P[k])<.006*sc&&Math.abs(P[k+1]-moY)<.012*sc&&P[k+2]>ez-.03&&P[k+2]>zf)zf=P[k+2]}
      if(false&&zf>-9){const mo=new THREE.Mesh(new THREE.SphereGeometry(1,24,12),(()=>{const c=document.createElement('canvas');c.width=64;c.height=64;const g=c.getContext('2d'),gr=g.createLinearGradient(0,0,0,64);gr.addColorStop(0,'#a35d58');gr.addColorStop(.4,'#93504d');gr.addColorStop(.47,'#4a1c1d');gr.addColorStop(.53,'#4a1c1d');gr.addColorStop(.6,'#9a5753');gr.addColorStop(1,'#b26e68');g.fillStyle=gr;g.fillRect(0,0,64,64);const t=new THREE.CanvasTexture(c);if(THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;else if(THREE.sRGBEncoding)t.encoding=THREE.sRGBEncoding;return new THREE.MeshStandardMaterial({map:t,roughness:.55})})());mo.scale.set(.021*sc,.0036*sc,.009*sc);mo.position.set(0,ey+(-.0712+faceU.uMO.value)*sc,zf-.0128*sc);mo.userData.c=[0,ey+(-.0712+faceU.uMO.value)*sc,zf-.0128*sc];scene.add(mo);eyeObjs.push(mo)}}}try{followInit()}catch(e){console.error(e)}try{bodyView();sil2d()}catch(e){console.error(e)}}
/* 体の動き（歩く・ポーズ）に髪・目・靴をぴったりついていかせる：頭と足の点から回転と移動を求めて、そのまま動かす */
let FOL=[];const _fM3=new THREE.Matrix3(),_fM3b=new THREE.Matrix3(),_fM4=new THREE.Matrix4(),_fM4b=new THREE.Matrix4();
function mkFollow(objs,A,sel){const id=[],n=A.length/3;for(let i=0;i<n;i++)if(sel(A[i*3],A[i*3+1],A[i*3+2]))id.push(i);if(id.length<8)return null;const st=Math.max(1,Math.floor(id.length/400)),I=id.filter((_,k)=>k%st===0),R=new Float32Array(I.length*3),c=[0,0,0];
  I.forEach((v,k)=>{for(let d=0;d<3;d++){R[k*3+d]=A[v*3+d];c[d]+=A[v*3+d]/I.length}});for(let k=0;k<I.length;k++)for(let d=0;d<3;d++)R[k*3+d]-=c[d];
  const os=objs.filter(Boolean).map(o=>{o.updateMatrix();o.matrixAutoUpdate=false;return{o,b:o.matrix.clone()}});return{os,I,R,c}}
let NPc={k:'',p:null};function neutralPos(){const o={...app.body};let any=false;for(const k of PK){if(o[k])any=true;o[k]=0}if(!any)return null;const key=JSON.stringify(o);if(NPc.k===key)return NPc.p;let p=null;try{const B=PS.body.preview?PS.body.preview(o):null;p=PS.body.mesh(B||PS.body.bake(o)).pos}catch(e){console.error(e)}NPc={k:key,p};return p}
function followInit(){FOL=[];if(!bodyMesh)return;const A=bodyMesh.geometry.attributes.position.array;const E=F&&F.M&&F.M.eyes;if(E){const ey=(E[0].c[1]+E[1].c[1])/2;const f=mkFollow([hairMeshObj,scanHead,...eyeObjs],A,(x,y,z)=>y>ey-.05&&Math.abs(x)<.1);if(f)FOL.push(f)}
  if(shoeObj)for(const g of shoeObj.children){const sd=g.userData.sd;if(!sd)continue;const f=mkFollow([g],g.userData.rest||A,(x,y,z)=>x*sd>.01&&y<.1);if(f){f.dl=g.userData.dl;FOL.push(f)}}
  if(FOL.length){const g=bodyMesh.geometry,P0=A.slice(),N0=g.attributes.normal&&g.attributes.normal.array.slice();followUpd(A);g.attributes.position.needsUpdate=true;g.computeVertexNormals();
    /* 動かなかった所は元の法線（継ぎ目なし・起伏を強めたもの）に戻す：法線の計算し直しで背中や首に細い線が出ないように */
    if(N0){const Nn=g.attributes.normal.array;for(let v=0;v<A.length/3;v++){const k=v*3;if(A[k]===P0[k]&&A[k+1]===P0[k+1]&&A[k+2]===P0[k+2]){Nn[k]=N0[k];Nn[k+1]=N0[k+1];Nn[k+2]=N0[k+2]}}g.attributes.normal.needsUpdate=true}}try{scanNeckUpd(bodyMesh.geometry.attributes.position.array)}catch(e){}}
function followUpd(A){for(const f of FOL){const I=f.I,R=f.R,c=[0,0,0],n=I.length;for(const v of I){c[0]+=A[v*3]/n;c[1]+=A[v*3+1]/n;c[2]+=A[v*3+2]/n}
    const h=[0,0,0,0,0,0,0,0,0];for(let k=0;k<n;k++){const v=I[k],q0=A[v*3]-c[0],q1=A[v*3+1]-c[1],q2=A[v*3+2]-c[2],r0=R[k*3],r1=R[k*3+1],r2=R[k*3+2];h[0]+=q0*r0;h[1]+=q0*r1;h[2]+=q0*r2;h[3]+=q1*r0;h[4]+=q1*r1;h[5]+=q1*r2;h[6]+=q2*r0;h[7]+=q2*r1;h[8]+=q2*r2}
    /* 極分解で回転だけ取り出す */_fM3.set(...h);const s=Math.abs(_fM3.determinant())**(1/3)||1;_fM3.multiplyScalar(1/s);for(let it=0;it<12;it++){_fM3b.copy(_fM3).invert().transpose();const e=_fM3.elements,b=_fM3b.elements;for(let k=0;k<9;k++)e[k]=(e[k]+b[k])/2}
    const e=_fM3.elements;_fM4.set(e[0],e[3],e[6],0,e[1],e[4],e[7],0,e[2],e[5],e[8],0,0,0,0,1);_fM4.setPosition(c[0],c[1],c[2]);_fM4b.makeTranslation(-f.c[0],-f.c[1],-f.c[2]);_fM4.multiply(_fM4b);
    for(const {o,b} of f.os)o.matrix.multiplyMatrices(_fM4,b);
    /* 靴の中で細くした足の分も、そのまま動きに乗せる */if(f.dl)for(const [v,dx,dy,dz] of f.dl){A[v*3]+=e[0]*dx+e[3]*dy+e[6]*dz;A[v*3+1]+=e[1]*dx+e[4]*dy+e[7]*dz;A[v*3+2]+=e[2]*dx+e[5]*dy+e[8]*dz}}try{scanNeckUpd(A)}catch(e){}}
function scanNeckUpd(A){const nk=bodyMesh&&bodyMesh.userData.neck;if(nk&&scanHead&&A)PS.neck.update(nk,A,bodyMesh.geometry.attributes.normal.array,scanHead)}
app.followUpd=followUpd;app.bodyMeshRef=()=>bodyMesh;app.folRef=()=>FOL;
/* ポーズの途中：体の表示だけを作り直す（距離場は最後に1回だけ）＝なめらかに動く */
function previewBody(){if(!PS.body.preview||!bodyMesh||app.body.model==='simple')return false;const P=PS.body.preview(app.body);if(!P)return false;const m=PS.body.mesh(P),g=bodyMesh.geometry;
  if(g.attributes.position.count*3!==m.pos.length)return false;g.attributes.position.array.set(m.pos);g.attributes.normal.array.set(m.nrm);g.attributes.position.needsUpdate=g.attributes.normal.needsUpdate=true;g.computeBoundingSphere();
  followUpd(g.attributes.position.array);return true}
/* 服を着せたままポーズを少しずつ変える */
let posing=false;async function animatePose(to){if(posing)return;
  if(!(app.opt.poseKeep&&S&&page==='work')&&bodyMesh&&app.body.model!=='simple'&&PS.body.preview){posing=true;const from={};PK.forEach(k=>from[k]=app.body[k]||0);const dur=700,t0=performance.now();
    for(;;){const t=Math.min(1,(performance.now()-t0)/dur),e=t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;PK.forEach(q=>app.body[q]=from[q]+((to[q]||0)-from[q])*e);previewBody();if(t>=1)break;await new Promise(r=>requestAnimationFrame(r))}
    PK.forEach(q=>app.body[q]=to[q]||0);store.set('body',app.body);posing=false;if(page==='avatar')app.avPanel();scheduleBody();toast((to.name||'ポーズ')+'に変えました');return}
  posing=true;const from={};PK.forEach(k=>from[k]=app.body[k]||0);const n=Math.max(1,Math.ceil(Math.max(...PK.map(k=>Math.abs((to[k]||0)-from[k])))/8));
  for(let k=1;k<=n;k++){PK.forEach(q=>app.body[q]=+(from[q]+((to[q]||0)-from[q])*k/n).toFixed(1));
    $('#status').textContent=`ポーズを変えています… ${k}/${n}`;await new Promise(r=>setTimeout(r,30));buildBody();if(S){S.F=F;S.settled=false;S.wake=S.t;for(let f=0;f<25;f++){C.step(S,F);}updateMeshes()}}
  store.set('body',app.body);posing=false;if(page==='avatar')app.avPanel();toast('ポーズを変えました')}
app.animatePose=animatePose;
/* ---------- 関節ギズモでポーズ（3D の「ポーズ」ツール）：肩・ひじ・股関節・ひざの丸をドラッグして、その関節を曲げる ----------
   肩：上下＝腕を開く／閉じる・左右＝腕を前後に　ひじ：上下＝曲げる　股関節：上下＝脚を前後に・左右＝脚の開き　ひざ：上下＝曲げる */
const poseG=new THREE.Group();poseG.visible=false;poseG.renderOrder=20;scene.add(poseG);let poseF=null,pdragJ=null,poseHov=null;
const PJM=c=>new THREE.MeshBasicMaterial({color:c,depthTest:false,transparent:true,opacity:.92,toneMapped:false});
function poseJoints(){const mh=F&&F.mh;if(!mh)return[];const J=[];for(const A of mh.arms||[]){const s=A.s===1?'L':'R';J.push({k:'sh',s,p:A.S},{k:'el',s,p:A.E})}for(const L of mh.legs||[]){J.push({k:'hp',s:L.s,p:L.Hp},{k:'kn',s:L.s,p:L.K})}return J}
function poseGizUpdate(){const on=app.tool3==='pose3'&&(page==='work'||page==='avatar')&&!!(F&&F.mh);poseG.visible=on;if(!on)return;if(poseF!==F){poseF=F;while(poseG.children.length){const o=poseG.children.pop();o.geometry.dispose()}
    for(const j of poseJoints()){const m=new THREE.Mesh(new THREE.SphereGeometry(1,20,14),PJM(j.k==='sh'||j.k==='hp'?0x3aa0ff:0xffb020));m.position.set(j.p[0],j.p[1],j.p[2]);m.userData={j,base:m.material.color.getHex()};m.renderOrder=21;poseG.add(m)}}
  /* 画面上でいつも同じ大きさ（直径 14px くらい） */for(const m of poseG.children){const d=camera.position.distanceTo(m.position),k=d*Math.tan((camera.fov||45)*Math.PI/360)*2/Math.max(200,canvasRect().height);m.scale.setScalar(7*k)}}
const PKEY={sh:['abd','swing'],el:['elbow',null],hp:['legFwd','legSpread'],kn:['knee',null]};
const PRANGE={abd:[-40,110],swing:[-60,90],elbow:[0,120],legFwd:[-30,95],knee:[0,110],legSpread:[0,25]};
function poseHit(e){if(!poseG.visible)return null;ndcOf(e);const h=ray.intersectObjects(poseG.children,false)[0];return h?h.object:null}
canvas.addEventListener('pointermove',e=>{if(app.tool3!=='pose3'||pdragJ||e.buttons)return;const o=poseHit(e);if(o!==poseHov){if(poseHov)poseHov.material.color.setHex(poseHov.userData.base);poseHov=o;if(o)o.material.color.setHex(0xffe14d);canvas.style.cursor=o?'grab':'';const j=o&&o.userData.j;$('#help3').textContent=j?({sh:'肩：上下で腕の開き／左右で前後',el:'ひじ：上下にドラッグで曲げる',hp:'股関節：上下で前後／左右で開き',kn:'ひざ：上下にドラッグで曲げる'})[j.k]:HINTS3.pose3;app.wake3d&&app.wake3d()}},true);
/* 窓の捕捉段階で先に受ける（縫い目のドラッグなど、ほかの捕捉リスナーより先に） */window.addEventListener('pointerdown',e=>{if(app.tool3!=='pose3'||e.button!==0||e.target!==canvas)return;const o=poseHit(e);if(!o)return;e.stopImmediatePropagation();e.preventDefault();const j=o.userData.j,[k1,k2]=PKEY[j.k],key=n=>n==='legSpread'?n:n+j.s;
  pdragJ={j,x0:e.clientX,y0:e.clientY,v1:+(app.body[key(k1)]||0),v2:k2?+(app.body[key(k2)]||0):0,k1:key(k1),k2:k2&&key(k2),r1:PRANGE[k1],r2:k2&&PRANGE[k2],sx:j.s==='L'?1:-1};controls.enabled=false;canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing'},true);
let poseRaf=0;canvas.addEventListener('pointermove',e=>{if(!pdragJ)return;e.stopImmediatePropagation();const d=pdragJ,dx=e.clientX-d.x0,dy=e.clientY-d.y0,cl=(v,r)=>Math.max(r[0],Math.min(r[1],v));
  /* 上にドラッグ＝曲げる・上げる。左右は画面の外側へ＝開く（右腕・右脚は向きが逆） */const camR=new THREE.Vector3(1,0,0).applyQuaternion(camera.quaternion),side=Math.sign(camR.x||1)*d.sx;
  let a=cl(d.v1-dy*.45,d.r1),b=d.k2?cl(d.v2+(d.j.k==='hp'?dx*side*.15:dx*.45*(d.j.k==='sh'?-1:1)),d.r2):0;app.body[d.k1]=+a.toFixed(1);if(d.k2)app.body[d.k2]=+b.toFixed(1);
  $('#help3').textContent=`${({abd:'腕を開く',elbow:'ひじ',legFwd:'脚を前後に',knee:'ひざ'})[d.k1.replace(/[LR]$/,'')]} ${a.toFixed(0)}°`+(d.k2?`・${({swing:'腕を前後に',legSpread:'脚の開き'})[d.k2.replace(/[LR]$/,'')]} ${b.toFixed(0)}°`:'');
  if(!poseRaf)poseRaf=requestAnimationFrame(()=>{poseRaf=0;buildBody();if(S){S.F=F;S.settled=false;S.wake=S.t;for(let f=0;f<6;f++)C.step(S,F);updateMeshes()}app.wake3d&&app.wake3d()})},true);
canvas.addEventListener('pointerup',e=>{if(!pdragJ)return;e.stopImmediatePropagation();pdragJ=null;controls.enabled=true;canvas.style.cursor='';store.set('body',app.body);if(page==='avatar')app.avPanel();toast('ポーズを変えました（服の画面でも使えます）')},true);

/* 仕様書用：3Dを正面・背面・横から撮る（白背景・縫い目の線などは隠す）。カメラは元に戻す */
app.shot3D=(view)=>{const hide=[seamLines,pinPts,floor,...hiObj].filter(Boolean),vis=hide.map(o=>o.visible);hide.forEach(o=>o.visible=false);const cp=camera.position.clone(),ct=controls.target.clone(),pr=renderer.getPixelRatio();
  const d=3.1,y=1.0;if(view==='back')camera.position.set(0,y+.1,-d);else if(view==='side')camera.position.set(d,y+.1,0);else camera.position.set(0,y+.1,d);controls.target.set(0,y-.02,0);camera.lookAt(controls.target);
  const sz=renderer.getSize(new THREE.Vector2()),ca=camera.aspect;renderer.setPixelRatio(2);renderer.setSize(600,800,false);camera.aspect=.75;camera.updateProjectionMatrix();renderer.setClearColor('#ffffff',1);renderer.render(scene,camera);const url=canvas.toDataURL('image/jpeg',.9);renderer.setSize(Math.max(1,sz.x),Math.max(1,sz.y),false);camera.aspect=ca;camera.updateProjectionMatrix();renderer.setPixelRatio(pr);renderer.setClearColor(0,0);hide.forEach((o,i)=>o.visible=vis[i]);camera.position.copy(cp);controls.target.copy(ct);controls.update();resize();return url};
/* 3Dの画像を書き出す（背景透過PNG・高解像度） */
async function exportImage(bg){const hide=[seamLines,pinPts,...hiObj].filter(Boolean),vis=hide.map(o=>o.visible);hide.forEach(o=>o.visible=false);const pr=renderer.getPixelRatio();
  renderer.setPixelRatio(3);if(bg)renderer.setClearColor(bg,1);renderer.render(scene,camera);const url=canvas.toDataURL('image/png');renderer.setPixelRatio(pr);renderer.setClearColor(0,0);hide.forEach((o,i)=>o.visible=vis[i]);resize();
  if(window.desktop&&window.desktop.exportPNG){const r=await window.desktop.exportPNG(url);if(r)toast('画像を書き出しました：'+r);return}
  const a=document.createElement('a');a.href=url;a.download='pattern-studio.png';document.body.appendChild(a);a.click();a.remove();toast('画像を保存しました')}
/* ---------- レンダリング：照明・背景・影を決めて、写真のような画像を書き出す ---------- */
const LPRE={studio:{n:'スタジオ（標準）',k:1.6,kc:0xfff4e8,h:.38,f:.45,r:.7,sr:3},soft:{n:'やわらかい光',k:.95,kc:0xfff8f0,h:.75,f:.75,r:.45,sr:9},drama:{n:'ドラマチック',k:2.5,kc:0xfff0dc,h:.12,f:.08,r:1.5,sr:2},outdoor:{n:'屋外（太陽）',k:2.3,kc:0xfff1d2,h:.65,f:.3,r:.5,sr:1.5},night:{n:'夜・ネオン',k:.8,kc:0xb8c8ff,h:.15,f:.6,r:1.6,sr:4}};
const RBG={clear:'透明',white:'白',lgray:'薄いグレー',grad:'グラデーション（グレー）',warm:'グラデーション（ベージュ）',black:'黒',custom:'色を指定'};
app.render=Object.assign({light:'studio',ang:34,pow:1,shadow:true,floor:true,bg:'lgray',col:'#dde3ea',scale:3},store.get('render')||{});
function applyLight(){const R=app.render,L=LPRE[R.light]||LPRE.studio,a=R.ang*Math.PI/180,rr=Math.hypot(1.6,2.4);key.position.set(Math.sin(a)*rr,3.2,Math.cos(a)*rr);key.intensity=L.k*R.pow;key.color.setHex(L.kc);hemi.intensity=L.h*R.pow;fill.intensity=L.f*R.pow;rim.intensity=L.r*R.pow;key.shadow.radius=L.sr;key.castShadow=R.shadow!==false;if(hemi.groundColor&&R.light==='outdoor')hemi.color.setHex(0xbcd7ff);else hemi.color.setHex(0xeef2ff)}
applyLight();
async function renderImage(){const R=app.render,fv=floor.visible;floor.visible=R.floor!==false;const hide=[seamLines,pinPts,...hiObj].filter(Boolean),vis=hide.map(o=>o.visible);hide.forEach(o=>o.visible=false);const pr=renderer.getPixelRatio();
  renderer.setPixelRatio(+R.scale||3);renderer.render(scene,camera);const W=canvas.width,H=canvas.height,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
  if(R.bg!=='clear'){if(R.bg==='grad'||R.bg==='warm'){const gr=g.createRadialGradient(W/2,H*.3,0,W/2,H*.4,Math.max(W,H)*.8);const cs=R.bg==='warm'?['#fbf6ee','#e2d6c4']:['#f6f7f9','#c9ced6'];gr.addColorStop(0,cs[0]);gr.addColorStop(1,cs[1]);g.fillStyle=gr}else g.fillStyle={white:'#ffffff',lgray:'#eceef1',black:'#0d0e10'}[R.bg]||R.col||'#ffffff';g.fillRect(0,0,W,H)}
  g.drawImage(canvas,0,0);const url=c.toDataURL('image/png');renderer.setPixelRatio(pr);hide.forEach((o,i)=>o.visible=vis[i]);floor.visible=fv;resize();
  if(window.desktop&&window.desktop.exportPNG){const r=await window.desktop.exportPNG(url);if(r)toast('画像を書き出しました：'+r);return}
  const a=document.createElement('a');a.href=url;a.download=(app.docName||'pattern-studio')+'.png';document.body.appendChild(a);a.click();a.remove();toast('画像を保存しました')}
app.renderDlg=()=>{document.querySelector('.rdlg')?.remove();const R=app.render,d=document.createElement('div');d.className='rdlg';
  d.innerHTML=`<div class="rdh"><b>レンダリング</b><button class="btn" data-x>×</button></div>${sel('r.light','照明',Object.fromEntries(Object.entries(LPRE).map(([k,v])=>[k,v.n])),R.light)}
    <div class="row"><label for="f-r.ang">光の向き</label><input type="range" id="f-r.ang" data-r="ang" min="-180" max="180" step="5" value="${R.ang}"></div>
    <div class="row"><label for="f-r.pow">明るさ</label><input type="range" id="f-r.pow" data-r="pow" min=".3" max="2" step=".05" value="${R.pow}"></div>
    ${sel('r.bg','背景',RBG,R.bg)}<div class="row"><label for="f-r.col">背景の色</label><input type="color" id="f-r.col" data-r="col" value="${R.col}"></div>
    <div class="row"><label for="f-r.shadow">影</label><input type="checkbox" id="f-r.shadow" data-r="shadow"${R.shadow!==false?' checked':''}></div><div class="row"><label for="f-r.floor">床</label><input type="checkbox" id="f-r.floor" data-r="floor"${R.floor!==false?' checked':''}></div>
    ${sel('r.scale','画質',{2:'ふつう（2倍）',3:'高画質（3倍）',4:'とても高い（4倍）'},String(R.scale))}<div class="btns"><button class="btn primary" data-go>画像を保存</button></div>`;
  stage.appendChild(d);d.querySelectorAll('select[data-k]').forEach(el=>{el.dataset.r=el.dataset.k.slice(2);el.removeAttribute('data-k')});
  const upd=e=>{const t=e.target,k=t.dataset.r;if(!k)return;R[k]=t.type==='checkbox'?t.checked:t.type==='range'?+t.value:t.value;store.set('render',R);applyLight();stage.style.background=R.bg==='clear'?'':R.bg==='custom'?R.col:'';};
  d.addEventListener('input',upd);d.addEventListener('change',upd);d.querySelector('[data-x]').onclick=()=>d.remove();d.querySelector('[data-go]').onclick=()=>renderImage()};
/* ---------- ルックブック（プレゼン用の1枚）：3D をいくつかの向きから撮って、型紙・生地・品番と一緒に並べる ---------- */
function shot3(pos,tgt,w,h){const p0=camera.position.clone(),t0=controls.target.clone(),asp=camera.aspect,fv=floor.visible,hide=[seamLines,pinPts,...hiObj].filter(Boolean),vis=hide.map(o=>o.visible);hide.forEach(o=>o.visible=false);floor.visible=false;
  camera.position.set(...pos);controls.target.set(...tgt);camera.lookAt(controls.target);camera.updateProjectionMatrix();renderer.render(scene,camera);
  const W=canvas.width,H=canvas.height,c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),k=Math.min(W/w,H/h),sw=w*k,sh=h*k;g.drawImage(canvas,(W-sw)/2,(H-sh)/2,sw,sh,0,0,w,h);
  camera.position.copy(p0);controls.target.copy(t0);camera.lookAt(t0);hide.forEach((o,i)=>o.visible=vis[i]);floor.visible=fv;renderer.render(scene,camera);return c}
async function lookSheet(o,scale){const st=app.st,W=Math.round(1754*scale),H=Math.round(1240*scale),c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),dark=o.theme==='dark';
  g.fillStyle=dark?'#141518':o.theme==='warm'?'#f6f1e8':'#ffffff';g.fillRect(0,0,W,H);const ink=dark?'#f2f2f2':'#1d1d1f',mute=dark?'#9a9aa0':'#76767c',M=60*scale;
  g.fillStyle=ink;g.font=`600 ${44*scale}px system-ui,sans-serif`;g.fillText(o.title||app.docName||'Look',M,M+30*scale);g.fillStyle=mute;g.font=`${20*scale}px system-ui,sans-serif`;g.fillText([(st.doc||{}).style,o.sub].filter(Boolean).join('　'),M,M+64*scale);
  const V={f:[[0,1.15,3.2],'正面'],q:[[2.2,1.25,2.3],'ななめ'],s:[[3.2,1.1,0],'横'],b:[[0,1.15,-3.2],'後ろ']},keys=[...o.views].filter(k=>V[k]);const top=M+100*scale,pw=o.pat?W*.28:0,area=W-2*M-pw-(o.pat?30*scale:0),n=Math.max(1,keys.length),cw=(area-(n-1)*16*scale)/n,ch=H-top-M-170*scale;
  keys.forEach((k,i)=>{const im=shot3(V[k][0],[0,1.0,0],Math.round(cw),Math.round(ch));const x=M+i*(cw+16*scale);g.drawImage(im,x,top);g.fillStyle=mute;g.font=`${18*scale}px system-ui,sans-serif`;g.fillText(V[k][1],x,top+ch+26*scale)});
  if(o.pat){try{const out=svgString();if(out){const m=out.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/),vw=+m[1],vh=+m[2],bw=pw,bh=ch,k=Math.min(bw/vw,bh/vh),iw=vw*k,ih=vh*k;const img=new Image(),url=URL.createObjectURL(new Blob([out.replace(/width="[\d.]+cm" height="[\d.]+cm"/,`width="${Math.round(iw)}" height="${Math.round(ih)}"`)],{type:'image/svg+xml'}));await new Promise((ok,ng)=>{img.onload=ok;img.onerror=ng;img.src=url});const x=W-M-pw,y=top;g.fillStyle='#fff';g.fillRect(x,y,bw,bh);g.drawImage(img,x+(bw-iw)/2,y+(bh-ih)/2,iw,ih);URL.revokeObjectURL(url);g.fillStyle=mute;g.font=`${18*scale}px system-ui,sans-serif`;g.fillText('型紙',x,top+ch+26*scale)}}catch(e){}}
  /* 生地の見本（色と名前） */const fy=H-M-90*scale;const seen=new Map();for(const P of st.pieces){if(P.hidden||G.isLine(P))continue;const key=P.fabric+'|'+P.color;if(!seen.has(key))seen.set(key,P)}let fx=M;g.font=`${16*scale}px system-ui,sans-serif`;
  for(const P of [...seen.values()].slice(0,8)){g.fillStyle=P.color||'#888';g.fillRect(fx,fy,56*scale,56*scale);g.strokeStyle=dark?'#333':'#ddd';g.strokeRect(fx,fy,56*scale,56*scale);g.fillStyle=ink;const nm=(C.FAB[P.fabric]||{}).name||P.fabric||'';g.fillText(nm.length>12?nm.slice(0,12)+'…':nm,fx,fy+80*scale);fx+=Math.max(170*scale,g.measureText(nm).width+30*scale)}
  if(o.note){g.fillStyle=mute;g.font=`${18*scale}px system-ui,sans-serif`;g.textAlign='right';g.fillText(o.note,W-M,fy+30*scale);g.textAlign='left'}return c}
app._lookSheet=lookSheet;app.lookbook=()=>{document.querySelector('.lbdlg')?.remove();const o=Object.assign({title:app.docName||'',sub:'',views:'fqsb',pat:true,theme:'light',note:''},app.opt.lookbook||{});const d=document.createElement('div');d.className='dlg lbdlg';
  d.innerHTML=`<form style="width:760px;max-width:96vw"><h3>ルックブック（プレゼン用の1枚）</h3><div class="lbg"><div><div class="row"><label for="lb-t">タイトル</label><input id="lb-t" data-o="title" value="${esc(o.title)}"></div><div class="row"><label for="lb-s">サブタイトル</label><input id="lb-s" data-o="sub" value="${esc(o.sub)}" placeholder="例 2027 SS"></div>
    <div class="row"><label>向き</label><span class="lbv">${[['f','正面'],['q','ななめ'],['s','横'],['b','後ろ']].map(([k,l])=>`<label><input type="checkbox" data-v="${k}"${o.views.includes(k)?' checked':''}> ${l}</label>`).join(' ')}</span></div>
    <div class="row"><label for="lb-p">型紙も載せる</label><input type="checkbox" id="lb-p" data-o="pat"${o.pat?' checked':''}></div><div class="row"><label for="lb-th">背景</label><select id="lb-th" data-o="theme"><option value="light">白</option><option value="warm">生成り</option><option value="dark">黒</option></select></div>
    <div class="row"><label for="lb-n">メモ（右下）</label><input id="lb-n" data-o="note" value="${esc(o.note)}"></div></div><div class="lbpv"><img alt="プレビュー"></div></div>
    <div class="btns"><button type="button" class="btn" data-x>閉じる</button><button type="button" class="btn" data-pdf>PDF で保存</button><button type="submit" class="btn primary">PNG で保存</button></div></form>`;
  document.body.appendChild(d);d.querySelector('#lb-th').value=o.theme;const img=d.querySelector('.lbpv img');let tm=0;
  const read=()=>{for(const el of d.querySelectorAll('[data-o]'))o[el.dataset.o]=el.type==='checkbox'?el.checked:el.value;o.views=[...d.querySelectorAll('[data-v]:checked')].map(x=>x.dataset.v).join('');app.opt.lookbook={...o};store.set('opt',app.opt)};
  const pv=async()=>{read();const c=await lookSheet(o,.4);img.src=c.toDataURL('image/jpeg',.85)};pv();
  d.addEventListener('input',()=>{clearTimeout(tm);tm=setTimeout(pv,250)});d.addEventListener('change',()=>{clearTimeout(tm);tm=setTimeout(pv,100)});
  d.querySelector('[data-x]').onclick=()=>d.remove();d.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();d.remove()}});
  const save=async pdf=>{read();toast('ルックブックを作っています…');await new Promise(r=>setTimeout(r,30));const c=await lookSheet(o,1.5);const nm=fileSafe(o.title||app.docName||'lookbook')+'_ルックブック';
    if(!pdf){const u=c.toDataURL('image/png');if(window.desktop&&window.desktop.exportPNG){const r=await window.desktop.exportPNG(u);if(r)toast('ルックブックを保存しました：'+r);return}dl(nm+'.png',u);toast('ルックブックを PNG で保存しました');return}
    /* 画像1枚の PDF（A4 横） */const jpg=atob(c.toDataURL('image/jpeg',.9).split(',')[1]),bytes=new Uint8Array(jpg.length);for(let i=0;i<jpg.length;i++)bytes[i]=jpg.charCodeAt(i);const PW=842,PH=595,enc=new TextEncoder(),parts=[],off=[];let len=0;const push=x=>{const b=typeof x==='string'?enc.encode(x):x;parts.push(b);len+=b.length};
    const obj=(n,body,stream)=>{off[n]=len;push(`${n} 0 obj\n`);push(body);if(stream){push('\nstream\n');push(stream);push('\nendstream')}push('\nendobj\n')};const cs=`q ${PW} 0 0 ${PH} 0 0 cm /Im0 Do Q`;
    push('%PDF-1.4\n');obj(1,'<< /Type /Catalog /Pages 2 0 R >>');obj(2,'<< /Type /Pages /Kids [3 0 R] /Count 1 >>');obj(3,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`);
    obj(4,`<< /Type /XObject /Subtype /Image /Width ${c.width} /Height ${c.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${bytes.length} >>`,bytes);obj(5,`<< /Length ${cs.length} >>`,cs);
    const xr=len;let x='xref\n0 6\n0000000000 65535 f \n';for(let i=1;i<=5;i++)x+=String(off[i]).padStart(10,'0')+' 00000 n \n';push(x+`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xr}\n%%EOF`);dl(nm+'.pdf',new Blob(parts,{type:'application/pdf'}),'application/pdf');toast('ルックブックを PDF で保存しました')};
  d.querySelector('[data-pdf]').onclick=()=>save(true);d.querySelector('form').onsubmit=e=>{e.preventDefault();save(false)}};
$('#tShot').onclick=e=>{if(e.shiftKey)exportImage();else app.renderDlg()};
let bt=null;function scheduleBody(){clearTimeout(bt);bt=setTimeout(()=>{buildBody();if(S){S.F=F;buildSim(false)}},250)}
/* 布の見た目：パーツごとの素材と柄テクスチャ */
const mats=new Map();
function tileFor(P){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),col=P.color;
  if(P.texImg){const im=imgCache.get(P.texImg);if(im&&im.complete&&im.naturalWidth){g.drawImage(im,0,0,256,256);return c}if(!im){const n=new Image();n.onload=()=>{const m=mats.get(P.id);if(m)m.userData.key=null;refreshMats()};n.src=P.texImg;imgCache.set(P.texImg,n)}}
  const lum=parseInt(col.slice(1,3),16)*.3+parseInt(col.slice(3,5),16)*.59+parseInt(col.slice(5,7),16)*.11,ink=lum>165?'rgba(30,34,48,.75)':'rgba(255,255,255,.8)';
  g.fillStyle=col;g.fillRect(0,0,256,256);g.fillStyle=ink;const pr=P.print||'plain';
  if(pr==='stripe'){g.fillRect(20,0,26,256);g.fillRect(148,0,26,256)}
  if(pr==='check'){g.globalAlpha=.5;for(const o of [0,128]){g.fillRect(o+10,0,8,256);g.fillRect(0,o+10,256,8);g.fillRect(o+60,0,3,256);g.fillRect(0,o+60,256,3)}g.globalAlpha=1}
  if(pr==='gingham'){g.globalAlpha=.42;g.fillRect(0,0,64,256);g.fillRect(128,0,64,256);g.fillRect(0,0,256,64);g.fillRect(0,128,256,64);g.globalAlpha=1}
  if(pr==='dot'){for(const [x,y] of [[64,64],[192,192],[192,64],[64,192]]){g.beginPath();g.arc(x,y,13,0,7);g.fill()}}
  if(pr==='twill'){g.globalAlpha=.14;g.fillStyle='#000';for(let i=-256;i<256;i+=6){g.save();g.translate(i,0);g.rotate(.5);g.fillRect(0,-50,2,400);g.restore()}g.globalAlpha=1}
  return c}
const imgCache=new Map();
/* パーツ全体の布テクスチャ：10cmごとの柄を地の目の向きに敷き、プリントを重ねる（UVはパーツの外接矩形） */
/* 生地の目に見える質感（色のむら・綾目・節・畝）を生地の色に重ねる。デニムは綾目と縦のむら、ツイードは色の粒、コーデュロイは畝など */
function fabDetail(g,W,H,ppc,vs,grain,seed){const w=vs.w||'plain';let sd=[...String(seed)].reduce((a,c)=>a*31+c.charCodeAt(0)|0,7)>>>0||1;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
  g.save();g.translate(W/2,H/2);g.rotate(-grain*Math.PI/180);const R=Math.hypot(W,H)/2+4;const line=(x0,y0,x1,y1,col,lw)=>{g.strokeStyle=col;g.lineWidth=lw;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke()};
  const mm=ppc/10;
  /* 織り目そのものは js/fabric.js が描く。ここでは大きな色むらだけ：デニムの縦落ち・革や起毛のむら */
  if(vs.w==='twill'&&vs.shr){g.globalCompositeOperation='multiply';for(let x=-R;x<R;x+=Math.max(1.2,1.4*mm)){/* 縦のむらはごく薄く（濃いとひっかき傷やシワに見える） */if(rnd()<.25){const y0=-R+rnd()*2*R,L=(20+rnd()*120)*mm;line(x,y0,x,y0+L,'rgba(0,0,0,'+(.02+rnd()*.035)+')',Math.max(1,1.2*mm))}}
    g.globalCompositeOperation='screen';for(let x=-R;x<R;x+=Math.max(1.5,1.6*mm)){if(rnd()<.1){const y0=-R+rnd()*2*R,L=(10+rnd()*60)*mm;line(x,y0,x,y0+L,'rgba(255,255,255,'+(.015+rnd()*.03)+')',Math.max(1,1.1*mm))}}}
  else if(w==='leather'||w==='suede'||w==='pile'||w==='fleece'){for(let i=0;i<60;i++){const x=-R+rnd()*2*R,y=-R+rnd()*2*R,r=(15+rnd()*60)*mm,gr=g.createRadialGradient(x,y,0,x,y,r),dk=rnd()<.5;gr.addColorStop(0,dk?'rgba(0,0,0,.07)':'rgba(255,255,255,.05)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(x-r,y-r,2*r,2*r)}}
  g.restore();g.globalCompositeOperation='source-over'}
function texFor(P){const Q=simPiece(P),b=G.bbox(G.flat(Q.pts)),ppc=Math.min(24,4096/Math.max(b.w,b.h,1)),c=document.createElement('canvas');c.width=Math.max(8,Math.ceil(b.w*ppc));c.height=Math.max(8,Math.ceil(b.h*ppc));
  const g=c.getContext('2d'),pat=g.createPattern(tileFor(P),'repeat'),k=(P.texImg?(P.texCm||20):10)*ppc/256*((P.prS||100)/100),gr=G.grainDeg(P)*Math.PI/180;/* 柄の大きさ（%）・柄の角度（地の目に足す） */pat.setTransform((P.texO?new DOMMatrix().translate((P.texO.x-b.x0)*ppc,(P.texO.y-b.y0)*ppc):new DOMMatrix()).rotate(-G.grainDeg(P)-(P.prA||0)).scale(k));g.fillStyle=pat;g.fillRect(0,0,c.width,c.height);
  if(!P.texImg)fabDetail(g,c.width,c.height,ppc,(C.FAB[P.fabric]||C.FAB.cotton).vis||{},G.grainDeg(P),P.id);
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=renderer.capabilities.getMaxAnisotropy();
  const draw=()=>{for(const R of P.prints||[]){g.save();g.translate((R.x-b.x0)*ppc,(R.y-b.y0)*ppc);g.rotate((R.rot||0)*Math.PI/180);
      if(R.img){const im=imgCache.get(R.img);if(im&&im.complete)g.drawImage(im,-R.w/2*ppc,-R.h/2*ppc,R.w*ppc,R.h*ppc)}else{g.fillStyle=R.color;g.font=`700 ${R.h*ppc}px system-ui,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(R.text,0,0,R.w*ppc)}g.restore()}t.needsUpdate=true};
  let wait=0;for(const R of P.prints||[])if(R.img&&!imgCache.has(R.img)){const im=new Image();im.src=R.img;imgCache.set(R.img,im);wait++;im.onload=()=>{if(--wait===0){g.fillStyle=pat;g.fillRect(0,0,c.width,c.height);draw()}}}
  draw();return t}
const simPiece=P=>{const gr=app.st.grading;return gr?G.graded(P,gr.active):P};
function matFor(P){const fab=P.fabric;let m=mats.get(P.id);if(!m){m=new THREE.MeshPhysicalMaterial({side:THREE.DoubleSide,roughness:.9,sheenRoughness:.7,sheenColor:new THREE.Color(0xffffff),vertexColors:true});mats.set(P.id,m)}
  const bb=G.bbox(G.flat(simPiece(P).pts)),key=JSON.stringify([P.color,P.print,G.grainDeg(P),P.prints||[],bb,P.texImg?P.texImg.length:0,P.texCm,fab,P.nrmImg?P.nrmImg.length:0,P.nrmCm,P.nrmK,P.prS,P.prA,P.look&&[P.look.bump,P.look.scale]]);
  const f=C.FAB[fab]||C.FAB.cotton,vs=f.vis||{};
  if(m.userData.key!==key){if(m.map)m.map.dispose();m.map=texFor(P);m.userData.key=key;
    /* 織り目・毛羽・透け・ツヤは js/fabric.js が付ける。ここでは読み込んだ凹凸画像・刺繍・大きい凹凸だけを画像にする */
    if(m.normalMap){m.normalMap.dispose();m.normalMap=null}const UN=P.nrmImg&&imgCache.get(P.nrmImg);if(P.nrmImg&&!UN){const im=new Image();im.onload=()=>{m.userData.key=null;refreshMats()};im.src=P.nrmImg;imgCache.set(P.nrmImg,im)}
    if(UN&&UN.complete&&UN.naturalWidth){m.normalMap=bakeTile(UN,P.nrmCm||10,bb,G.grainDeg(P));m.normalScale.set(P.nrmK??1,P.nrmK??1)}else if((P.prints||[]).some(R=>R.emb)){m.normalMap=bakeTile(flatNrm(),4,bb,0);m.normalScale.set(.6,.6)}if(m.normalMap&&(P.prints||[]).some(R=>R.emb))embNormals(m.normalMap,P,bb,m.normalScale.x);
    /* 大きい凹凸（キルト・ケーブル編み・ワッフル・太畝コーデュロイ）は、表示用の細かい網目を本当に凸凹させる（光だけでなく形と輪郭も変わる） */
    if(m.displacementMap){m.displacementMap.dispose();m.displacementMap=null}{const sp=PS.fabric.spec(fab),R=sp.rel&&PS.fabric.tile(sp.t,sp).rel,lk=P.look||{},dz=(sp.rel||0)*(lk.bump??100)/100;if(R&&dz){m.displacementMap=bakeTile(R,sp.cm*(lk.scale||100)/100,bb,G.grainDeg(P));m.displacementScale=dz;m.displacementBias=-dz*.5}else{m.displacementScale=1;m.displacementBias=0}}
    m.needsUpdate=true}
  m.envMapIntensity=.75;{/* 光沢（シーン）の色は生地の色を明るくしたもの：白っぽく浮かず、布らしい柔らかい照りになる */const bc=new THREE.Color(P.color||'#888').convertSRGBToLinear(),hsl={};bc.getHSL(hsl);m.sheenColor.setHSL(hsl.h,Math.min(1,hsl.s*.8),Math.min(.95,.55+hsl.l*.6))}
  PS.fabric.apply(m,P,f,bb);return m}
let flatN=null;const flatNrm=()=>{if(!flatN){flatN=document.createElement('canvas');flatN.width=flatN.height=64;const g=flatN.getContext('2d');g.fillStyle='rgb(128,128,255)';g.fillRect(0,0,64,64)}return flatN};
/* 織りの模様をパーツの大きさの画像に敷き詰める（three.js r147 は地図ごとの繰り返し設定が効かないため） */
/* 刺繍・ワッペン：プリントの形を高さにして、斜めのサテン目の糸の凹凸を付け、法線マップに書き込む */
function embNormals(tex,P,bb,ns=1){const c=tex.image,g=c.getContext('2d'),ppc=c.width/Math.max(1e-6,bb.w);
  for(const R of P.prints||[]){if(!R.emb)continue;const w=Math.ceil(R.w*ppc)+8,h=Math.ceil(R.h*ppc)+8,m=document.createElement('canvas');m.width=w;m.height=h;const mg=m.getContext('2d');mg.translate(w/2,h/2);
    if(R.img){const im=imgCache.get(R.img);if(!im||!im.complete)continue;mg.drawImage(im,-R.w/2*ppc,-R.h/2*ppc,R.w*ppc,R.h*ppc)}else{mg.fillStyle='#000';mg.font=`700 ${R.h*ppc}px system-ui,sans-serif`;mg.textAlign='center';mg.textBaseline='middle';mg.fillText(R.text,0,0,R.w*ppc)}
    const A=mg.getImageData(0,0,w,h).data,H=new Float32Array(w*h);for(let i=0;i<w*h;i++)H[i]=A[i*4+3]/255;
    /* 縁を丸く盛り上げる（ぼかし）＋サテン目 */const B=new Float32Array(w*h),r=Math.max(1,Math.round(ppc*.12));for(let y=0;y<h;y++)for(let x=0;x<w;x++){let s2=0,n=0;for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=w||yy>=h)continue;s2+=H[yy*w+xx];n++}B[y*w+x]=s2/n}
    const st=Math.max(2,ppc*.08),k=(R.embH||1)*5/Math.max(.15,ns);for(let i=0;i<w*h;i++){const x=i%w,y=(i/w)|0;if(H[i]>0)B[i]+=.3*H[i]*Math.abs(Math.sin((x+y)/st*Math.PI))}
    const out=g.createImageData(w,h),O=out.data;const bx=(R.x-bb.x0)*ppc-w/2,by=(R.y-bb.y0)*ppc-h/2,base=g.getImageData(Math.round(bx),Math.round(by),w,h).data;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,hx=(B[y*w+Math.min(w-1,x+1)]-B[y*w+Math.max(0,x-1)])*k,hy=(B[Math.min(h-1,y+1)*w+x]-B[Math.max(0,y-1)*w+x])*k;let nx=-hx,ny=hy,nz=1;const l=Math.hypot(nx,ny,nz);nx/=l;ny/=l;nz/=l;const t=Math.min(1,B[i]*1.5);
      O[i*4]=base[i*4]*(1-t)+(nx*.5+.5)*255*t;O[i*4+1]=base[i*4+1]*(1-t)+(ny*.5+.5)*255*t;O[i*4+2]=base[i*4+2]*(1-t)+(nz*.5+.5)*255*t;O[i*4+3]=255}
    g.save();const tmp=document.createElement('canvas');tmp.width=w;tmp.height=h;tmp.getContext('2d').putImageData(out,0,0);g.translate(bx+w/2,by+h/2);g.rotate((R.rot||0)*Math.PI/180);g.drawImage(tmp,-w/2,-h/2);g.restore()}tex.needsUpdate=true}
function bakeTile(img,cm,bb,grain){const ppc=Math.min(20,3072/Math.max(bb.w,bb.h,1)),c=document.createElement('canvas');c.width=Math.max(8,Math.ceil(bb.w*ppc));c.height=Math.max(8,Math.ceil(bb.h*ppc));const g=c.getContext('2d'),tp=Math.max(10,cm*ppc);/* 織り目の画像を縮める時は、先にきれいに縮小してから敷き詰める（そのまま縮めると細かい綾目がつぶれて縦スジ＝にせのシワに見える） */let src=img;if(tp<img.width*.9){const sz=Math.max(4,Math.round(tp)),c2=document.createElement('canvas');c2.width=c2.height=sz;const g2=c2.getContext('2d');g2.imageSmoothingEnabled=true;g2.imageSmoothingQuality='high';let cur=img,w=img.width;while(w/2>=sz){const c3=document.createElement('canvas');c3.width=c3.height=Math.round(w/2);const g3=c3.getContext('2d');g3.imageSmoothingQuality='high';g3.drawImage(cur,0,0,c3.width,c3.height);cur=c3;w=c3.width}g2.drawImage(cur,0,0,sz,sz);src=c2}const pat=g.createPattern(src,'repeat');
  pat.setTransform(new DOMMatrix().rotate(-(grain||0)).scale(tp/src.width));g.fillStyle=pat;g.fillRect(0,0,c.width,c.height);const t=new THREE.CanvasTexture(c);t.anisotropy=renderer.capabilities.getMaxAnisotropy();t.userData.fine=Math.max(.25,Math.min(1,tp/64));return t}
/* 3Dの表示・非表示：隠したパーツも計算はそのまま続ける（消すのではなく見えなくするだけ。マーベラスと同じ） */
function vis3(){bodyView();if(!S)return;const flat=V3M==='wire'||V3M==='sil';for(const p of S.pieces){const Q=piece(p.pc.id),v=!app.opt.hideCloth&&!(Q&&(Q.hidden||Q.hide3));if(p.mesh)p.mesh.visible=v;if(p.back&&(!v||flat))p.back.visible=false;if(p.rim)p.rim.visible=v&&!flat}}
app.vis3=()=>vis3();
app.refreshMats=()=>refreshMats();
function refreshMats(){if(!S)return;for(const p of S.pieces){const P=piece(p.pc.id);if(P&&p.mesh)p.mesh.material=matFor(P)}}
let seamLines=null,pinPts=null,pinHot=null,pinMouse=null,btnMeshes=[],stLines=[],zipMeshes=[],cordObjs=[];const STG=new THREE.CylinderGeometry(1,1,1,6,1);const _sa=new THREE.Vector3(),_sb=new THREE.Vector3(),_sm=new THREE.Matrix4(),_sq=new THREE.Quaternion(),_sy=new THREE.Vector3(0,1,0),_ss=new THREE.Vector3();
const _m4=new THREE.Matrix4(),_q=new THREE.Quaternion(),_s=new THREE.Vector3(1,1,1),_p=new THREE.Vector3(),_d=new THREE.Vector3(),_x=new THREE.Vector3(1,0,0);
/* ステッチ（布に貼り付いた破線）とファスナーの務歯 */
function buildDeco(){stLines=[];zipMeshes=[];cordObjs=[];
  S.pieces.forEach((pp,k)=>{const P=piece(pp.pc.id);if(!P)return;const Q=simPiece(P);
    for(const [aid,cd] of Object.entries(P.cords||{})){const e=Q.pts.findIndex(p=>p.id===aid);if(e<0)continue;const sp=G.sidePts(Q,{from:aid,to:Q.pts[(e+1)%Q.pts.length].id});if(!sp)continue;
      const L=G.polyLen(sp),q=G.sample(sp,Math.max(8,Math.min(60,Math.round(L/1.5)))),f0=G.frameAt(Q,e,.5),inw=f0&&f0.N?f0.N:{x:0,y:0},bs=q.map(p=>C.bary(S,k,p.x+inw.x*.9,p.y+inw.y*.9)).filter(Boolean);if(bs.length<3)continue;
      const mat=new THREE.MeshStandardMaterial({color:new THREE.Color(cd.c||'#f2f2f2').convertSRGBToLinear(),roughness:.8}),o=new THREE.Mesh(new THREE.BufferGeometry(),mat),tl=new THREE.Mesh(new THREE.BufferGeometry(),mat);o.castShadow=tl.castShadow=true;o.frustumCulled=tl.frustumCulled=false;
      const ag=new THREE.MeshStandardMaterial({color:0x9a9a9a,metalness:.8,roughness:.3}),a1=new THREE.Mesh(new THREE.CylinderGeometry(.0022,.0022,.016,10),ag),a2=a1.clone();o.userData={bs,pk:k,tl,a1,a2};clothGroup.add(o,tl,a1,a2);cordObjs.push(o)}
    for(const T of P.stitches||[]){for(let r=0;r<(T.rows||1);r++){const sp=G.stitchPts(Q,{...T,off:(T.off||0)+r*.6});if(!sp)continue;const L=G.polyLen(sp),N=Math.max(2,Math.floor(L/T.len)),q=G.sample(sp,N+1);
      const bs=q.map(p=>C.bary(S,k,p.x,p.y)).filter(Boolean),pos=new Float32Array(Math.floor(bs.length/2)*6),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
      const o=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:T.color}));o.userData={bs,pk:k};o.frustumCulled=false;clothGroup.add(o);stLines.push(o);
      /* 糸を立体で：ひと針ずつ細い円柱（糸の太さ T.tw mm） */const ns=Math.floor(bs.length/2);if(ns>0){const im=new THREE.InstancedMesh(STG,new THREE.MeshStandardMaterial({color:new THREE.Color(T.color||'#f2e6c8').convertSRGBToLinear(),roughness:.55}),ns);im.frustumCulled=false;im.castShadow=true;im.userData.r=(T.tw||.8)/2000;clothGroup.add(im);o.userData.im=im;o.visible=false}}}});
  const ids=new Map();for(let c=0;c<S.sa.length;c++){const id=S.seamOf[c],m=app.st.seams.find(x=>x.id===id);if(m&&m.kind==='zipper'){if(!ids.has(id))ids.set(id,[]);ids.get(id).push(c)}}
  for(const [id,cs0] of ids){const m=app.st.seams.find(x=>x.id===id);let cs=cs0;if(m.zl>0){/* 長さを指定：上（縫い始め）から指定の長さまでムシを付ける */let d=0;cs=[cs0[0]];for(let k=1;k<cs0.length;k++){const a=S.sa[cs0[k-1]],b=S.sa[cs0[k]];d+=Math.hypot(S.PX[b]-S.PX[a],S.PY[b]-S.PY[a]);if(d>m.zl)break;cs.push(cs0[k])}}const zt=m.zt||'coil',zs=(m.zs||5)/5,col=new THREE.Color(m.zc||(zt==='metal'?'#c9a85a':'#2a2c30')).convertSRGBToLinear();
    const tg=zt==='coil'?new THREE.CylinderGeometry(.0012*zs,.0012*zs,.006*zs,8).rotateZ(Math.PI/2):zt==='vislon'?new THREE.BoxGeometry(.007*zs,.0032*zs,.0042*zs):zt==='concealed'?new THREE.BoxGeometry(.003*zs,.001,.002):new THREE.BoxGeometry(.006*zs,.0022*zs,.0036*zs);
    const tm=new THREE.MeshPhysicalMaterial({color:col,metalness:zt==='metal'?1:.05,roughness:zt==='metal'?.3:.45,clearcoat:zt==='vislon'?.5:0});
    const im=new THREE.InstancedMesh(tg,tm,cs.length);im.userData.cs=cs;im.castShadow=true;im.frustumCulled=false;clothGroup.add(im);zipMeshes.push(im);
    const pm=new THREE.MeshPhysicalMaterial({color:zt==='metal'?0xb8a060:0x8a8d94,metalness:.85,roughness:.28}),sl=new THREE.Group();sl.add(new THREE.Mesh(new THREE.BoxGeometry(.011*zs,.006*zs,.016*zs),pm));
    const zp=m.zp||'std';let tab;if(zp==='ring'){tab=new THREE.Mesh(new THREE.TorusGeometry(.007,.0012,8,20),pm);tab.position.set(0,-.012,.004)}else if(zp==='leather'){tab=new THREE.Mesh(new THREE.BoxGeometry(.008,.03,.0015),new THREE.MeshStandardMaterial({color:0x5a3a22,roughness:.7}));tab.position.set(0,-.02,.004)}
    else{tab=new THREE.Mesh(new THREE.BoxGeometry(.006,zp==='tab'?.03:.016,.0012),pm);tab.position.set(0,zp==='tab'?-.02:-.012,.004)}sl.add(tab);if((m.ze||'closed')==='two'){const s2=sl.clone();s2.position.y=-.03;sl.add(s2)}
    sl.userData.zip=im;clothGroup.add(sl);zipMeshes.push(sl)}}
function drawCords(){for(const o of cordObjs){const {bs,pk,tl,a1,a2}=o.userData,pts=bs.map(([A,B,Cc,u,v,w])=>new THREE.Vector3(S.x[A]*u+S.x[B]*v+S.x[Cc]*w,S.y[A]*u+S.y[B]*v+S.y[Cc]*w,S.z[A]*u+S.z[B]*v+S.z[Cc]*w));
    o.geometry.dispose();o.geometry=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),pts.length*2,.0022,6,false);
    /* 中央から垂れる2本のひもと先端の金具 */const mid=pts[Math.floor(pts.length/2)],out=new THREE.Vector3(mid.x,0,mid.z).normalize().multiplyScalar(.012);const tails=[];
    for(const sx of [-1,1]){const st=mid.clone().add(new THREE.Vector3(sx*.012,0,0)).add(out),c=[st,st.clone().add(new THREE.Vector3(sx*.006,-.06,0)).add(out.clone().multiplyScalar(.6)),st.clone().add(new THREE.Vector3(sx*.004,-.16,0)).add(out.clone().multiplyScalar(.9))];tails.push(c)}
    const g1=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tails[0]),12,.0022,6,false),g2=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tails[1]),12,.0022,6,false);tl.geometry.dispose();tl.geometry=mergeGeo([g1,g2]);
    a1.position.copy(tails[0][2]);a2.position.copy(tails[1][2])}}
function mergeGeo(L){let n=0,m=0;for(const g of L){n+=g.attributes.position.count;m+=g.index.count}const pos=new Float32Array(n*3),nrm=new Float32Array(n*3),idx=new Uint32Array(m);let o=0,q=0;
  for(const g of L){pos.set(g.attributes.position.array,o*3);nrm.set(g.attributes.normal.array,o*3);const I=g.index.array;for(let i=0;i<I.length;i++)idx[q+i]=I[i]+o;o+=g.attributes.position.count;q+=I.length;g.dispose()}
  const G2=new THREE.BufferGeometry();G2.setAttribute('position',new THREE.BufferAttribute(pos,3));G2.setAttribute('normal',new THREE.BufferAttribute(nrm,3));G2.setIndex(new THREE.BufferAttribute(idx,1));return G2}
function drawDeco(){drawCords();for(const o of stLines){const {bs,pk}=o.userData,p=S.pieces[pk],na=p.mesh.geometry.attributes.normal,a=o.geometry.attributes.position.array;let w=0;
    for(let i=0;i+1<bs.length;i+=2)for(const B of [bs[i],bs[i+1]]){const [A,Bb,Cc,u,v,ww]=B;let nx=0,ny=0,nz=0;for(const [id,f] of [[A,u],[Bb,v],[Cc,ww]]){const kk=id-p.start;nx+=na.getX(kk)*f;ny+=na.getY(kk)*f;nz+=na.getZ(kk)*f}
      const X=S.x[A]*u+S.x[Bb]*v+S.x[Cc]*ww,Y=S.y[A]*u+S.y[Bb]*v+S.y[Cc]*ww,Z=S.z[A]*u+S.z[Bb]*v+S.z[Cc]*ww,sg=nx*X+nz*Z<0?-1:1,o2=(.0009+(o.userData.im?o.userData.im.userData.r:0))*sg;a[w++]=X+nx*o2;a[w++]=Y+ny*o2;a[w++]=Z+nz*o2}o.geometry.attributes.position.needsUpdate=true;
    const im=o.userData.im;if(im){const r=im.userData.r;for(let q=0;q<im.count;q++){_sa.fromArray(a,q*6);_sb.fromArray(a,q*6+3);const L=_sa.distanceTo(_sb);_ss.subVectors(_sb,_sa).normalize();_sq.setFromUnitVectors(_sy,_ss);_sa.add(_sb).multiplyScalar(.5);_sm.compose(_sa,_sq,new THREE.Vector3(r,Math.max(L*.92,1e-4),r));im.setMatrixAt(q,_sm)}im.instanceMatrix.needsUpdate=true}}
  for(const im of zipMeshes){if(im.userData.zip){const z=im.userData.zip,c=z.userData.cs[0];if(c==null)continue;const i=S.sa[c],j=S.sb[c];im.position.set((S.x[i]+S.x[j])/2,(S.y[i]+S.y[j])/2+.008,(S.z[i]+S.z[j])/2);continue}
    const cs=im.userData.cs;cs.forEach((c,k)=>{const i=S.sa[c],j=S.sb[c];_p.set((S.x[i]+S.x[j])/2,(S.y[i]+S.y[j])/2,(S.z[i]+S.z[j])/2);const c2=cs[Math.min(cs.length-1,k+1)],c1=cs[Math.max(0,k-1)];
      _d.set(S.x[S.sa[c2]]-S.x[S.sa[c1]],S.y[S.sa[c2]]-S.y[S.sa[c1]],S.z[S.sa[c2]]-S.z[S.sa[c1]]).normalize();if(_d.lengthSq()<.5)_d.set(0,1,0);_q.setFromUnitVectors(_x,_d);_m4.compose(_p,_q,_s);im.setMatrixAt(k,_m4)});im.instanceMatrix.needsUpdate=true}}const btnMat=new THREE.MeshPhysicalMaterial({color:0xf2efe8,roughness:.3,clearcoat:.6}),holeMat=new THREE.MeshBasicMaterial({color:0x222222});
/* ボタンの3D：種類・形・穴・素材 */
const BMATS={};function bMat(mat,color){const key=mat+'|'+(color||'');if(BMATS[key])return BMATS[key];const c=new THREE.Color(color||{plastic:'#f2efe8',wood:'#8a5a32',metal:'#b8b4ac',shell:'#f3efe6',horn:'#3a2618',fabric:'#d8d2c8'}[mat]||'#f2efe8').convertSRGBToLinear();
  const o={plastic:{roughness:.35,clearcoat:.5},wood:{roughness:.75},metal:{metalness:1,roughness:.28},shell:{roughness:.2,clearcoat:1,sheen:1,sheenColor:new THREE.Color(.8,.9,1),iridescence:.6},horn:{roughness:.3,clearcoat:.8},fabric:{roughness:.95,sheen:.5}}[mat]||{};
  return BMATS[key]=new THREE.MeshPhysicalMaterial({color:c,side:THREE.DoubleSide,...o})}
function btnObj(B){const r=B.d/200,k=B.kind||'button',g=new THREE.Group(),M=bMat(B.mat||(['snap','hook','rivet'].includes(k)?'metal':'plastic'),B.color);
  if(k==='hole'){/* 切り込み1本と、両端のかんぬき止め */const q=new THREE.Group();q.add(new THREE.Mesh(new THREE.BoxGeometry(r*2,.0012,.0009),holeMat));for(const s of [-1,1]){const b=new THREE.Mesh(new THREE.BoxGeometry(.0009,.0012,.004),holeMat);b.position.x=s*r;q.add(b)}q.rotation.y=(+B.rot||0)*Math.PI/180;g.add(q);return g}
  if(k==='snap'){const a=new THREE.Mesh(new THREE.CylinderGeometry(r*.8,r*.8,.002,24),M),b=new THREE.Mesh(new THREE.TorusGeometry(r*.45,r*.12,8,24),M);b.rotation.x=Math.PI/2;b.position.y=.0014;g.add(a,b);return g}
  if(k==='rivet'){const d=new THREE.Mesh(new THREE.SphereGeometry(r*.8,20,10,0,Math.PI*2,0,Math.PI/2),M);d.scale.y=.45;g.add(d);return g}
  if(k==='hook'){const t=new THREE.Mesh(new THREE.TorusGeometry(r*.5,r*.09,8,16,Math.PI),M);t.rotation.x=-Math.PI/2;const bar=new THREE.Mesh(new THREE.BoxGeometry(r*1.4,.0012,r*.22),M);bar.position.z=-r*.5;g.add(t,bar);return g}
  if(k==='toggle'){const c=new THREE.Mesh(new THREE.CapsuleGeometry(r*.35,r*1.6,6,12),M);c.rotation.z=Math.PI/2;c.position.y=r*.35;g.add(c);return g}
  const sh=B.shape||'round';let body;
  if(sh==='square'){body=new THREE.Mesh(new THREE.BoxGeometry(r*1.8,.003,r*1.8),M);body.position.y=.0015}
  else if(sh==='dome'||k==='shank'){body=new THREE.Mesh(new THREE.SphereGeometry(r,24,12,0,Math.PI*2,0,Math.PI/2),M);body.scale.y=k==='shank'?.7:.5}
  else{const pr=[];for(let i=0;i<=8;i++){const t=i/8;pr.push(new THREE.Vector2(r*t,.0028-.0008*t*t))}pr.push(new THREE.Vector2(r,.0012),new THREE.Vector2(r*.98,0),new THREE.Vector2(0,0));body=new THREE.Mesh(new THREE.LatheGeometry(pr.reverse(),28),M);if(sh==='oval')body.scale.z=.7}
  g.add(body);const nh=k==='button'?(B.holes??4):0;if(nh&&sh!=='dome'){const hp=nh===2?[[-1,0],[1,0]]:[[-1,-1],[1,-1],[-1,1],[1,1]];for(const [u,v] of hp){const hm=new THREE.Mesh(new THREE.CylinderGeometry(r*.11,r*.11,.0032,10),holeMat);hm.position.set(u*r*.28,.0015,v*r*.28*(sh==='oval'?.7:1));g.add(hm)}}
  return g}const _up=new THREE.Vector3(0,1,0),_n=new THREE.Vector3();const clothGroup=new THREE.Group();scene.add(clothGroup);
/* ピンは自分で外すまで残す：作り直した布でも、同じパーツの同じ場所（2Dの位置が一番近い点）に、同じ3Dの位置で打ち直す */
/* ピン：ふだんは小さな点。カーソルが近い（60px 以内）ピンだけ大きく見せる */
const _pv=new THREE.Vector3();
function drawPinHot(){if(!pinHot)return;const g=pinHot.geometry,a=g.attributes.position;let k=0;
  if(S&&pinMouse&&S.pins.size){const r=renderer.domElement.getBoundingClientRect();for(const i of S.pins){if(k>=256)break;_pv.set(S.x[i],S.y[i],S.z[i]).project(camera);const sx=r.left+(_pv.x+1)/2*r.width,sy=r.top+(1-_pv.y)/2*r.height;if(Math.hypot(sx-pinMouse.x,sy-pinMouse.y)<60){a.array.set([S.x[i],S.y[i],S.z[i]],k*3);k++}}}
  g.setDrawRange(0,k);a.needsUpdate=true}
function carryPins(old,S){for(const i of old.pins){const op=old.pieces.find(p=>i>=p.start&&i<p.end);if(!op)continue;const np=S.pieces.find(p=>p.pc.id===op.pc.id);if(!np)continue;
  let bj=-1,bd=1e9;for(let j=np.start;j<np.end;j++){const d=(S.PX[j]-old.PX[i])**2+(S.PY[j]-old.PY[i])**2;if(d<bd){bd=d;bj=j}}if(bj<0)continue;
  S.pins.add(bj);S.w[bj]=0;S.x[bj]=S.ox[bj]=old.x[i];S.y[bj]=S.oy[bj]=old.y[i];S.z[bj]=S.oz[bj]=old.z[i]}}
/* 最後に置いた場所（配置した直後・3Dで動かし終えた時の布の位置）を覚えておく。「着せ直す」はここから */
function capPlace(){if(!S)return;const M=new Map();for(const p of S.pieces)M.set(p.pc.id,{n:p.end-p.start,x:S.x.slice(p.start,p.end),y:S.y.slice(p.start,p.end),z:S.z.slice(p.start,p.end)});app._pl=M}
app.capPlace=capPlace;
setTimeout(()=>canvas.addEventListener('pointerup',()=>{if(S&&(['move3','rot3','scl3'].includes(app.tool3)||(!playing&&app.tool3==='grab'))&&app.sel&&app.sel.type==='piece')setTimeout(capPlace,30)}),0);
function restorePlace(){if(!S||!app._pl)return 0;let n=0;for(const p of S.pieces){const r=app._pl.get(p.pc.id);if(!r||r.n!==p.end-p.start)continue;S.x.set(r.x,p.start);S.y.set(r.y,p.start);S.z.set(r.z,p.start);S.ox.set(r.x,p.start);S.oy.set(r.y,p.start);S.oz.set(r.z,p.start);n++}S.settled=false;S.t=0;updateMeshes();return n}
/* 着せた状態を覚えておく：再起動・開き直しでも服を着たまま戻す（型紙が同じ時だけ）
   localStorage は最近使ったファイルでいっぱいになりやすく、保存に失敗して再起動で服が脱げていたので IndexedDB に保存する。
   止まった時だけでなく、動いている間も数秒ごと・停止・画面を閉じる時に保存する */
function drapeKey(){if(!S)return null;let h=5381;const str=S.pieces.map(p=>p.pc.id+':'+(p.end-p.start)+':'+(p.sig||'')).join('|');for(let i=0;i<str.length;i++)h=((h*33)^str.charCodeAt(i))>>>0;return 'ps2.drape.'+h.toString(36)}
const b64d=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new Float32Array(u.buffer)};
const drDB=(()=>{let P=null;const db=()=>P||(P=new Promise((res,rej)=>{try{const r=indexedDB.open('ps2drape',1);r.onupgradeneeded=()=>r.result.createObjectStore('d');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}catch(e){rej(e)}}));
  const tx=(mode,f)=>db().then(d=>new Promise((res,rej)=>{const t=d.transaction('d',mode),s=t.objectStore('d');const r=f(s);t.oncomplete=()=>res(r&&r.result);t.onerror=()=>rej(t.error)}));
  return{get:k=>tx('readonly',s=>s.get(k)),put:(k,v)=>tx('readwrite',s=>{s.put(v,k)}),del:k=>tx('readwrite',s=>{s.delete(k)})}})();
let drPending=false,drLast=0;
function drapeSnap(){if(!S)return null;const o={};let n=0;for(const p of S.pieces){if(S.flatP&&S.flatP[p.start])continue;const m=p.end-p.start,a=new Float32Array(m*3);for(let i=0;i<m;i++){a[i*3]=S.x[p.start+i];a[i*3+1]=S.y[p.start+i];a[i*3+2]=S.z[p.start+i]}o[p.pc.id]=a;n++}return n?o:null}
function saveDrape(){if(drPending||!S||S.t<.3)return;const k=drapeKey(),o=k&&drapeSnap();if(!o)return;drLast=performance.now();S._dsv=S.t;
  drDB.put(k,{t:Date.now(),p:o}).then(()=>{let L=store.get('drapeKeys',[]).filter(x=>x!==k);L.unshift(k);for(const x of L.slice(20)){drDB.del(x).catch(()=>{});try{localStorage.removeItem(x)}catch(e){}}store.set('drapeKeys',L.slice(0,20))}).catch(e=>console.warn('drape save',e))}
function applyDrape(o){if(!o||!S)return 0;let n=0;for(const p of S.pieces){let a=o[p.pc.id];if(!a)continue;if(typeof a==='string')a=b64d(a);const m=p.end-p.start;if(a.length!==m*3||S.flatP&&S.flatP[p.start])continue;for(let i=0;i<m;i++){const j=p.start+i;S.x[j]=S.ox[j]=a[i*3];S.y[j]=S.oy[j]=a[i*3+1];S.z[j]=S.oz[j]=a[i*3+2]}n++}
  if(n){S.settled=false;S.t=Math.max(S.t,2);S.wake=S.t;S._dsv=S.t;try{updateMeshes()}catch(e){}}return n}
/* 前の版（localStorage）に残っている分も読めるように。読んだら IndexedDB へ移して localStorage は空ける */
function loadDrape(){const k=drapeKey();if(!k)return Promise.resolve(0);const S0=S;drPending=true;
  let old=null;try{old=JSON.parse(localStorage.getItem(k)||'null')}catch(e){}
  return drDB.get(k).catch(()=>null).then(v=>{drPending=false;const o=(v&&v.p)||old;if(old){try{localStorage.removeItem(k)}catch(e){}}if(!o||!S||drapeKey()!==k)return 0;
    /* 待っている間に作り直されていても、同じ型紙・同じ配置なら戻してよい（違えば drapeKey が変わる） */if(S!==S0&&S.t>3)return 0;const n=applyDrape(o);if(n&&old&&!v)saveDrape();return n})}
app.saveDrape=saveDrape;app.loadDrape=loadDrape;app._fresh=true;
window.addEventListener('beforeunload',()=>{try{if(S)saveDrape()}catch(e){}});window.addEventListener('pagehide',()=>{try{if(S)saveDrape()}catch(e){}});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')try{if(S)saveDrape()}catch(e){}});
/* 2Dだけの表示（3Dを映さない）の間は、布の作り直しも計算もしない。3Dを出した時・仕様書などで3Dが要る時に、まとめて1回だけ作り直す */
let late3=null;const off3=()=>!!lay.off3||(lay.mode==='2d'&&app.opt.mini3===false);
function flush3(){if(!late3)return;const k=late3.keep;late3=null;clearTimeout(rb);keepNext=true;buildSim(k,true)}
function buildSim(keep,now){if(!F)buildBody();if(off3()&&!now){late3={keep:!!keep&&(!late3||late3.keep)};E.render();app.panel();return}late3=null;const old=S;
  C.TUNE=Object.assign({},({big:{bend:1.7,rmin:1.9},norm:{bend:1.25,rmin:1.35},fine:{bend:1,rmin:1}})[app.opt.wrinkle||'big'],window.__TUNEX||{});S=C.build(simState(),F,{h:Math.min(1.6,app.sim.h||1.6),prev:keep&&old&&old.F===F?old:null});S.F=F;S.self=app.sim.self;if(old&&old.pins&&old.pins.size)carryPins(old,S);if(!(keep&&old&&old.F===F)||app._capNext){app._capNext=false;capPlace()}
  clothGroup.children.slice().forEach(o=>{clothGroup.remove(o);o.traverse(q=>{if(q.geometry)q.geometry.dispose()})});
  for(const p of S.pieces){const n=p.end-p.start,g=new THREE.BufferGeometry();
    /* 表示用に三角形を4つに割り、辺の中点を曲面に沿って持ち上げる（しわの輪郭をなめらかに）。布の点（計算）は増やさない */
    const levels=p.tris.length/3>5000?1:2;let T=p.tris,nv=n,uv=Float32Array.from(p.uv.slice(0,n*2));p.subs=[];
    for(let L=0;L<levels;L++){const em=new Map(),E=[];const mid=(a,b)=>{const k=a<b?a*262144+b:b*262144+a;let v=em.get(k);if(v==null){v=nv+E.length/2;em.set(k,v);E.push(a,b)}return v};const T2=[];
      for(let t=0;t<T.length;t+=3){const a=T[t],b=T[t+1],c=T[t+2],ab=mid(a,b),bc=mid(b,c),ca=mid(c,a);T2.push(a,ab,ca,ab,b,bc,ca,bc,c,ab,bc,ca)}
      const N2=nv+E.length/2,u2=new Float32Array(N2*2);u2.set(uv);for(let k=0;k<E.length;k+=2){const v=nv+k/2,a=E[k],b=E[k+1];u2[v*2]=(uv[a*2]+uv[b*2])/2;u2[v*2+1]=(uv[a*2+1]+uv[b*2+1])/2}
      p.subs.push({E:Int32Array.from(E),n:nv,T:Int32Array.from(T),cn:new Float32Array(nv*3)});T=T2;nv=N2;uv=u2}
    p.sub=p.subs[0];
    g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(nv*3),3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(nv*3).fill(1),3));g.setIndex(T);
    p.mesh=new THREE.Mesh(g,matFor(piece(p.pc.id)));p.mesh.castShadow=p.mesh.receiveShadow=true;{/* 重ね着（マーベラスのレイヤーと同じ）：外側の服ほど手前に描いて、内側の服が透けて見えない（重なりのちらつき防止） */const PP=piece(p.pc.id),ly=Math.max(0,+(PP&&PP.layer)||0),mm=p.mesh.material;if(mm&&ly>0){mm.polygonOffset=true;mm.polygonOffsetFactor=-ly*1.5;mm.polygonOffsetUnits=-ly*2;mm.needsUpdate=true}else if(mm&&mm.polygonOffset){mm.polygonOffset=false;mm.needsUpdate=true}p.mesh.renderOrder=ly}p.mesh.frustumCulled=false;p.mesh.userData.p=p;clothGroup.add(p.mesh);
    /* 布の厚み：外周の切り口に厚みの帯を付ける（デニムやレザーは厚く、シフォンはほぼ見えない） */
    {const cnt=new Map(),T0=p.tris;for(let t=0;t<T0.length;t+=3)for(const [a,b] of [[T0[t],T0[t+1]],[T0[t+1],T0[t+2]],[T0[t+2],T0[t]]]){const k=a<b?a*262144+b:b*262144+a;cnt.set(k,(cnt.get(k)||0)+1)}
      const B=[];for(const [k,c] of cnt)if(c===1)B.push(Math.floor(k/262144),k%262144);const P0=piece(p.pc.id),fb=C.FAB[(P0&&P0.fabric)]||C.FAB.cotton,th=Math.max(.0006,((P0&&P0.phys&&P0.phys.thick)??fb.thick??.5)/1000*1.6);
      if(B.length&&th>.0007){const rg=new THREE.BufferGeometry(),ne=B.length/2;rg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(ne*12),3));const ix=[];for(let e=0;e<ne;e++){const o=e*4;ix.push(o,o+1,o+2,o,o+2,o+3)}rg.setIndex(ix);
        const col=new THREE.Color((P0&&P0.color)||'#888').convertSRGBToLinear().multiplyScalar(.7);p.rim=new THREE.Mesh(rg,new THREE.MeshStandardMaterial({color:col,roughness:.95,side:THREE.DoubleSide}));p.rim.frustumCulled=false;p.rimB=Int32Array.from(B);p.rimT=th;clothGroup.add(p.rim)}}
    {const P=piece(p.pc.id);if(P){/* 裏面：指定がなければ表の色を白っぽく・くすませた色にして、表裏がひと目で分かるように */const bc=P.backColor?new THREE.Color(P.backColor):new THREE.Color(P.color||'#888').lerp(new THREE.Color('#dcd8d0'),.55).multiplyScalar(.82);p.back=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:bc.convertSRGBToLinear(),roughness:.97,side:THREE.BackSide}));PS.fabric.apply(p.back.material,P,C.FAB[P.fabric]||C.FAB.cotton,G.bbox(G.flat(simPiece(P).pts)),true);/* 透ける生地は影を落とさない */p.back.castShadow=p.mesh.castShadow=!(p.back.material.userData.sheer<.65);p.back.frustumCulled=false;p.back.userData.p=p;clothGroup.add(p.back)}}}
  const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(Math.max(1,S.sa.length)*6),3));
  const col=new Float32Array(Math.max(1,S.sa.length)*6),ids=app.st.seams.map(m=>m.id);for(let c=0;c<S.sa.length;c++){const cc=new THREE.Color(E.seamColor(Math.max(0,ids.indexOf(S.seamOf[c]))));col.set([cc.r,cc.g,cc.b,cc.r,cc.g,cc.b],c*6)}
  sg.setAttribute('color',new THREE.BufferAttribute(col,3));seamLines=new THREE.LineSegments(sg,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.6}));clothGroup.add(seamLines);buildSeamRib();seamCol();
  const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(3*64),3));pinPts=new THREE.Points(pg,new THREE.PointsMaterial({color:0xffb84d,size:3.5,sizeAttenuation:false,depthTest:false,transparent:true,opacity:.85}));pinPts.renderOrder=6;clothGroup.add(pinPts);
  {const hg=new THREE.BufferGeometry();hg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(3*256),3));pinHot=new THREE.Points(hg,new THREE.PointsMaterial({color:0xffb84d,size:11,sizeAttenuation:false,depthTest:false}));pinHot.renderOrder=7;clothGroup.add(pinHot)}
  for(const p of S.pieces){const P=piece(p.pc.id);if(P)p.mesh.material=matFor(P)}
  buildDeco();
  btnMeshes=(S.btn||[]).map(B=>{const m=btnObj(B);m.traverse(o=>o.castShadow=true);m.userData.B=B;clothGroup.add(m);return m});
  updateMeshes();E.render();app.panel();updateHi();
}
let rb=null,keepNext=true;function scheduleRebuild(keep){if(keep===false)keepNext=false;clearTimeout(rb);rb=setTimeout(()=>{buildSim(keepNext);keepNext=true},200)}
const strainMat=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.8});let strainBuf=null;
/* フィットマップ：その生地がどこまで伸びられるかに対する伸び。緑＝着やすい・黄＝きつい・赤＝着られない */
const fitThr=P=>{const fb=C.FAB[P&&P.fabric]||C.FAB.cotton,ph=(P&&P.phys)||{},st=Math.min(ph.stretchX??ph.stretch??fb.stretchX??fb.stretch??1,ph.stretchY??ph.stretch??fb.stretchY??fb.stretch??1);return .07+.3*(1-st)};
const fitC=(e,t)=>e<t*.5?[.2,.72,.33]:e<t?[.98,.8,.18]:[.9,.24,.2];
const sc=e=>{const t=Math.max(0,Math.min(1,e/.12));/* 0%=青 → 4%=緑 → 8%=黄 → 12%以上=赤 */const st=[[.15,.35,.9],[.2,.8,.4],[1,.85,.2],[.95,.2,.15]],f=t*3,i=Math.min(2,Math.floor(f)),u=f-i;return st[i].map((c,k)=>c+(st[i+1][k]-c)*u)};
/* 圧力マップ：0〜3kPa を 青→緑→黄→赤、体に触れていない所は灰色 */
let pressBuf=null,pressTmp=null,pressE=null,pressT=0;const PMAX=3;
const pc3=v=>v<0?[.3,.3,.33]:sc(Math.min(1,v/1000/PMAX)*.12);
function pressRegion(i){const p=S.pieces.find(q=>i>=q.start&&i<q.end);if(p&&(p.pc.slot==='armL'||p.pc.slot==='armR'))return'腕';const M=F&&F.M;if(!M||!M.map)return'体';const y=S.y[i],cr=(app.body.inseam||75)/100;
  if(y>M.map(1.38))return'首・肩';if(y>M.map(1.30))return'肩まわり';if(y>(M.map(1.21)+M.map(1.04))/2)return'バスト';if(y>(M.map(1.04)+M.map(.90))/2)return'ウエスト';if(y>cr-.02)return'ヒップ';if(y>cr*.55)return'太もも';return'ひざ下'}
function computePress(){if(!pressBuf||pressBuf.length!==S.n){pressBuf=new Float32Array(S.n);pressTmp=new Float32Array(S.n);pressE=new Float32Array(S.n)}
  {for(const p of S.pieces){const P=piece(p.pc.id),fb=C.FAB[P&&P.fabric]||C.FAB.cotton,st=(P&&P.phys&&P.phys.stretch)??fb.stretch??1,E=200+1000*st*st;pressE.fill(E,p.start,p.end)}}
  C.pressure(S,F,pressE,pressBuf,pressTmp)}
function pressReport(){const R={};for(let i=0;i<S.n;i++){const v=pressBuf[i];if(v<0)continue;const r=pressRegion(i);(R[r]=R[r]||[]).push(v)}
  const L=Object.entries(R).filter(([,a])=>a.length>=4).map(([r,a])=>{a.sort((u,v)=>u-v);return[r,a[Math.floor(a.length*.9)]/1000]}).sort((a,b)=>b[1]-a[1]);
  const lv=k=>k>=3?['きつい','#e5483b']:k>=1.5?['きつめ','#f0b429']:k>=.4?['ちょうど','#34a853']:['ゆったり','#5b8def'];
  $('#pressList').innerHTML=L.length?L.slice(0,5).map(([r,k])=>{const [t,c]=lv(k);return`<div class="prow"><span>${r}</span><b>${k.toFixed(1)} kPa</b><i style="background:${c}">${t}</i></div>`}).join(''):'<div class="prow">体に触れている所がありません</div>'}
/* しわを減らす：見た目だけ、細かいでこぼこ（計算の粒の跡）をならす。縮まないように行って戻す（Taubin）ので、形とシルエットは変わらない */
function smooth3(p,g,arr,it){const n=p.end-p.start;if(!p._adj||p._adj.n!==n){const ix=p.tris;if(!ix){p._adj={n,off:null};return}const S2=Array.from({length:n},()=>new Set());for(let t=0;t<ix.length;t+=3){const a=ix[t],b=ix[t+1],c=ix[t+2];if(a<n&&b<n){S2[a].add(b);S2[b].add(a)}if(b<n&&c<n){S2[b].add(c);S2[c].add(b)}if(a<n&&c<n){S2[a].add(c);S2[c].add(a)}}
    const off=new Uint32Array(n+1);for(let i=0;i<n;i++)off[i+1]=off[i]+S2[i].size;const nb=new Uint32Array(off[n]);for(let i=0;i<n;i++){let k=off[i];for(const j of S2[i])nb[k++]=j}const pin=new Uint8Array(n);for(let i=0;i<n;i++)if((S.pins&&S.pins.has(p.start+i))||(S.onSeam&&S.onSeam[p.start+i]))pin[i]=1;/* 布の縁（辺が1枚の三角形にしかない所）も動かさない：縁をならすと内側へ縮んで縫い目に隙間が見える */{const ec=new Map();for(let t=0;t<ix.length;t+=3)for(const [u,v] of [[ix[t],ix[t+1]],[ix[t+1],ix[t+2]],[ix[t+2],ix[t]]]){if(u>=n||v>=n)continue;const k=u<v?u*n+v:v*n+u;ec.set(k,(ec.get(k)||0)+1)}for(const [k,c] of ec)if(c===1){pin[Math.floor(k/n)]=1;pin[k%n]=1}}p._adj={n,off,nb,pin,tmp:new Float32Array(n*3)}}
  const A=p._adj;if(!A.off)return;const {off,nb,tmp}=A;const pass=f=>{for(let i=0;i<n;i++){const o=off[i],e=off[i+1];if(e-o<3||A.pin[i]){tmp[i*3]=arr[i*3];tmp[i*3+1]=arr[i*3+1];tmp[i*3+2]=arr[i*3+2];continue}let x=0,y=0,z=0;for(let k=o;k<e;k++){const j=nb[k]*3;x+=arr[j];y+=arr[j+1];z+=arr[j+2]}const m=1/(e-o),k3=i*3;tmp[k3]=arr[k3]+f*(x*m-arr[k3]);tmp[k3+1]=arr[k3+1]+f*(y*m-arr[k3+1]);tmp[k3+2]=arr[k3+2]+f*(z*m-arr[k3+2])}arr.set(tmp.subarray(0,n*3))};
  for(let r=0;r<it;r++){pass(.5);pass(-.53)}}
/* 縫い目の表示：縫い合わせた点どうしは同じ位置に描く（布の厚み分の小さなすき間も見せない）。まだ離れている（縫い寄せ中の）所はそのまま */
function seamSnap(){if(!S||!S.sa||app.opt.seamSnap===0)return null;const M=new Map(),X=S.x,Y=S.y,Z=S.z,lim=.025,acc=(i,x,y,z)=>{const q=M.get(i);if(q){q[0]+=x;q[1]+=y;q[2]+=z;q[3]++}else M.set(i,[x,y,z,1])};
  for(let c=0;c<S.sa.length;c++){if(S.seamOf[c]&&String(S.seamOf[c]).startsWith('tack'))continue;const a=S.sa[c],b=S.sb[c],dx=X[a]-X[b],dy=Y[a]-Y[b],dz=Z[a]-Z[b];if(dx*dx+dy*dy+dz*dz>lim*lim)continue;const mx=(X[a]+X[b])/2,my=(Y[a]+Y[b])/2,mz=(Z[a]+Z[b])/2;acc(a,mx,my,mz);acc(b,mx,my,mz)}
  if(S.ea)for(let c=0;c<S.ea.length;c++){const o=S.ea[c],p0=S.e0[c],p1=S.e1[c],u=S.eu[c],tx=X[p0]+(X[p1]-X[p0])*u,ty=Y[p0]+(Y[p1]-Y[p0])*u,tz=Z[p0]+(Z[p1]-Z[p0])*u,dx=X[o]-tx,dy=Y[o]-ty,dz=Z[o]-tz;if(dx*dx+dy*dy+dz*dz>lim*lim)continue;acc(o,(X[o]+tx)/2,(Y[o]+ty)/2,(Z[o]+tz)/2)}
  for(const q of M.values()){q[0]/=q[3];q[1]/=q[3];q[2]/=q[3]}return M}
/* 面の向き（法線）を配列のまま速く計算する（three.js の computeVertexNormals と同じ結果。あちらは点ごとに Vector3 を作るので、細かく割った服だと毎コマ重かった） */
function fastNormals(g){const I=g.index&&g.index.array;if(!I){g.computeVertexNormals();return}const P=g.attributes.position.array;let na=g.attributes.normal;if(!na||na.array.length!==P.length){na=new THREE.BufferAttribute(new Float32Array(P.length),3);g.setAttribute('normal',na)}const N=na.array;N.fill(0);
  for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
    N[a]+=x;N[a+1]+=y;N[a+2]+=z;N[b]+=x;N[b+1]+=y;N[b+2]+=z;N[c]+=x;N[c+1]+=y;N[c+2]+=z}
  for(let i=0;i<N.length;i+=3){const x=N[i],y=N[i+1],z=N[i+2],l=Math.sqrt(x*x+y*y+z*z);if(l>0){N[i]=x/l;N[i+1]=y/l;N[i+2]=z/l}}na.needsUpdate=true}
function updateMeshes(){renderer.shadowMap.needsUpdate=true;aoDirty=true;if(!S)return;const pressOn=app.sim.press,strainOn=(app.sim.strain||app.sim.fit)&&!pressOn,fitOn=app.sim.fit&&!app.sim.strain&&!pressOn;if(strainOn){if(!strainBuf||strainBuf.length!==S.n)strainBuf=new Float32Array(S.n);C.strain(S,strainBuf)}
  if(pressOn){computePress();const t=performance.now();if(t-pressT>400){pressT=t;pressReport()}}
  const SN=seamSnap();
  for(const p of S.pieces){const g=p.mesh.geometry,a=g.attributes.position,arr=a.array;for(let i=p.start,k=0;i<p.end;i++,k+=3){const q=SN&&SN.get(i);if(q){arr[k]=q[0];arr[k+1]=q[1];arr[k+2]=q[2]}else{arr[k]=S.x[i];arr[k+1]=S.y[i];arr[k+2]=S.z[i]}}if(app.opt.smooth3!==0)smooth3(p,g,arr,app.opt.smooth3??6);if(p.subs)subPos(p,arr);a.needsUpdate=true;fastNormals(g);g.computeBoundingSphere();if(p.rim){const B=p.rimB,na=g.attributes.normal.array,ra=p.rim.geometry.attributes.position.array,t=p.rimT;for(let e=0,o=0;e<B.length;e+=2,o+=12){const A=B[e]*3,Bb=B[e+1]*3;ra[o]=arr[A];ra[o+1]=arr[A+1];ra[o+2]=arr[A+2];ra[o+3]=arr[Bb];ra[o+4]=arr[Bb+1];ra[o+5]=arr[Bb+2];ra[o+6]=arr[Bb]-na[Bb]*t;ra[o+7]=arr[Bb+1]-na[Bb+1]*t;ra[o+8]=arr[Bb+2]-na[Bb+2]*t;ra[o+9]=arr[A]-na[A]*t;ra[o+10]=arr[A+1]-na[A+1]*t;ra[o+11]=arr[A+2]-na[A+2]*t}p.rim.geometry.attributes.position.needsUpdate=true;p.rim.geometry.computeVertexNormals()}
    if(p.mesh.material===silMat&&V3M!=='sil')p.mesh.material=matFor(piece(p.pc.id));
    if(strainOn||pressOn){if(!g.attributes.color)g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(arr.length),3));const ca=g.attributes.color.array,thr=fitThr(piece(p.pc.id));for(let i=p.start,k=0;i<p.end;i++,k+=3)ca.set(pressOn?pc3(pressBuf[i]):fitOn?fitC(strainBuf[i],thr):sc(strainBuf[i]),k);if(p.subs)for(const L of p.subs){const E=L.E,n=L.n;for(let k=0;k<E.length;k+=2){const v=(n+k/2)*3,x=E[k]*3,y=E[k+1]*3;ca[v]=(ca[x]+ca[y])/2;ca[v+1]=(ca[x+1]+ca[y+1])/2;ca[v+2]=(ca[x+2]+ca[y+2])/2}}g.attributes.color.needsUpdate=true;p.mesh.material=strainMat}
    else if(p.mesh.material===strainMat){p.mesh.material=matFor(piece(p.pc.id));aoPiece(p,!hqOn)}
    if(V3M==='sil'){p.mesh.material=silMat;if(p.back)p.back.visible=false;continue}p.mesh.material.wireframe=V3M==='wire';
    /* 表と裏の色：布の外側を向く面を一度だけ調べて、表／裏の材質を振り分ける（裏返すと逆） */
    if(p.back){p.back.visible=!(strainOn||pressOn)&&V3M!=='wire';if(p.outer==null&&S.t>.3){const na=g.attributes.normal.array;let sum=0;for(let i=p.start,k=0;i<p.end;i++,k+=3)sum+=na[k]*S.x[i]+na[k+2]*S.z[i];p.outer=sum>=0?THREE.FrontSide:THREE.BackSide}
      const P=piece(p.pc.id),o=p.outer??THREE.FrontSide,inv=o===THREE.FrontSide?THREE.BackSide:THREE.FrontSide,front=P&&P.inside?inv:o;if(!(strainOn||pressOn)&&p.mesh.material.side!==front){p.mesh.material.side=front;p.mesh.material.needsUpdate=true}const bs=front===THREE.FrontSide?THREE.BackSide:THREE.FrontSide;if(p.back.material.side!==bs){p.back.material.side=bs;p.back.material.needsUpdate=true}}
    else if(!(strainOn||pressOn)&&p.mesh.material.side!==THREE.DoubleSide){p.mesh.material.side=THREE.DoubleSide;p.mesh.material.needsUpdate=true}}
  vis3();seamLines.visible=app.sim.seams||seamHiOn();if(seamLines.visible){const a=seamLines.geometry.attributes.position,arr=a.array,br=!S.settled||seamHiOn();/* 細い線は「まだ縫い寄せ中（離れている）」組だけ。縫い終わった所は下の太い縫い線で見せる */for(let c=0;c<S.sa.length;c++){const i=S.sa[c],j=S.sb[c],dx=S.x[i]-S.x[j],dy=S.y[i]-S.y[j],dz=S.z[i]-S.z[j];if(!br||dx*dx+dy*dy+dz*dz<SEAM_OPEN2){arr.fill(0,c*6,c*6+6);continue}arr.set([S.x[i],S.y[i],S.z[i],S.x[j],S.y[j],S.z[j]],c*6)}a.needsUpdate=true;drawSeamRib()}
  for(const m of btnMeshes){const B=m.userData.B,p=S.pieces[B.pi],na=p.mesh.geometry.attributes.normal,k=B.i-p.start;_n.set(na.getX(k),na.getY(k),na.getZ(k));
    if(_n.x*S.x[B.i]+_n.z*S.z[B.i]<0)_n.negate();m.position.set(S.x[B.i]+_n.x*.003,S.y[B.i]+_n.y*.003,S.z[B.i]+_n.z*.003);m.quaternion.setFromUnitVectors(_up,_n)}
  drawDeco();drawHi();drawSeamHi();const pa=pinPts.geometry.attributes.position,pins=[...S.pins].slice(0,256);if(pa.count<256){pinPts.geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(3*256),3))}pins.forEach((i,k)=>pinPts.geometry.attributes.position.array.set([S.x[i],S.y[i],S.z[i]],k*3));pinPts.geometry.setDrawRange(0,pins.length);pinPts.geometry.attributes.position.needsUpdate=true;drawPinHot()}
function status(){if(!S){return}$('#status').textContent=!playing?'一時停止中':S.settled?`着せ付け完了・パーツ ${S.pieces.length}・布の点 ${S.n}`:S.t<1.4?'縫い合わせ中…':'ドレープ計算中…'}
/* Space：止まっている時は縫い合わせ＋着せ付けまでまとめて実行（平面のパーツは体に戻す・着せ終わった後なら最初から着せ直す）。再生中なら停止 */
function spacePlay(){/* マーベラス式：再生中なら停止。止まっている時は「今の位置・形のまま」続きから縫製・着せ付け（勝手に最初へ戻さない）。平面にして手で置いたパーツも、置いた位置から縫い始める */
  if(say3())return;const fl=app.st.pieces.filter(q=>q.flat3&&!q.hidden);if(playing&&!fl.length){togglePlay();return}const wasP=playing;
  const snap=new Map();if(S)for(const p of S.pieces){const a=[];for(let i=p.start;i<p.end;i++)a.push(S.x[i],S.y[i],S.z[i]);snap.set(p.pc.id,{a,n:p.end-p.start})}
  if(fl.length){app.setFlat(fl.map(q=>q.id),false);clearTimeout(rb);keepNext=true}
  buildSim(true);
  if(S)for(const p of S.pieces){const o=snap.get(p.pc.id);if(!o||o.n!==p.end-p.start)continue;for(let k=0;k<o.n;k++){const i=p.start+k;S.x[i]=S.ox[i]=o.a[k*3];S.y[i]=S.oy[i]=o.a[k*3+1];S.z[i]=S.oz[i]=o.a[k*3+2]}}
  /* 縫い目はいきなり引っ張らず、少しずつ締めていく（置いた位置から自然に寄っていく） */if(S){S.t=0;S.wake=0;S.settled=false;const fid=new Set(fl.map(q=>q.id));S.yCap=Float32Array.from(S.y,v=>v+.06);for(const p of S.pieces)if(fid.has(p.pc.id))for(let i=p.start;i<p.end;i++)S.yCap[i]=S.y[i]+.8}
  updateMeshes&&updateMeshes();toast(fl.length?'縫い合わせて着せます（Space で停止）':'続きから着せます（Space で停止）');
  if(!wasP)togglePlay();else{S.settled=false;S.wake=S.t}}
app.spacePlay=spacePlay;app.buildBody=()=>buildBody();{const _bs=buildSim;buildSim=function(k,now){const r=_bs(k,now);if(app._fresh&&S){app._fresh=false;try{loadDrape().then(n=>{if(n)toast('前回着せた状態から再開しました')}).catch(e=>console.error(e))}catch(e){console.error(e)}}return r}}
let simAcc=0;
/* 再生速度（0.1〜2倍）：1より遅いときは時間の進みを細かく、速いときは1コマに何回も計算する */
app.simSpeed=v=>{v=Math.max(.1,Math.min(2,+v||1));const old=Math.min(1,+app.opt.simSpd||1),nw=Math.min(1,v);app.opt.simSpd=v;store.set('opt',app.opt);
  if(S&&old!==nw){const r=nw/old,{x,y,z,ox,oy,oz}=S;for(let i=0;i<S.n;i++){ox[i]=x[i]-(x[i]-ox[i])*r;oy[i]=y[i]-(y[i]-oy[i])*r;oz[i]=z[i]-(z[i]-oz[i])*r}S.ts=nw}app.viewsUI&&app.viewsUI()};
/* 今のコマで固定：止めて、全部のパターンをフリーズ。形はこのアプリに保存しておき、あとで戻せる */
app.simFreeze=()=>{if(!S)return;if(playing)togglePlay();const fr={n:S.n,ids:S.pieces.map(p=>p.pc.id+':'+(p.end-p.start)).join(','),x:Array.from(S.x,v=>+v.toFixed(4)),y:Array.from(S.y,v=>+v.toFixed(4)),z:Array.from(S.z,v=>+v.toFixed(4)),t:Date.now()};
  try{localStorage.setItem('ps.frame.'+(app.docId||'cur'),JSON.stringify(fr))}catch(e){}app._frame=fr;app.apply(()=>{for(const q of app.st.pieces)if(!q.hidden)q.frozen=true;return true});toast('今のコマで固定しました（右クリック「固定したコマに戻す」で戻せます）')};
app.simFrameLoad=()=>{let fr=app._frame;if(!fr)try{fr=JSON.parse(localStorage.getItem('ps.frame.'+(app.docId||'cur'))||'null')}catch(e){}if(!fr||!S){toast('固定したコマがありません');return}
  const ids=S.pieces.map(p=>p.pc.id+':'+(p.end-p.start)).join(',');if(fr.n!==S.n||fr.ids!==ids){toast('型紙が変わったので、固定したコマに戻せません');return}
  if(playing)togglePlay();for(let i=0;i<S.n;i++){S.x[i]=S.ox[i]=fr.x[i];S.y[i]=S.oy[i]=fr.y[i];S.z[i]=S.oz[i]=fr.z[i]}updateMeshes();app.wake3d&&app.wake3d();toast('固定したコマに戻しました')};
app.simReset=()=>{if(say3())return;const pl=app._pl;buildSim(false);if(pl){app._pl=pl;restorePlace()}if(!playing)togglePlay();toast('最後に置いた場所から着せ直します')};
/* ---- 録画：MP4（使えないときは WebM）／GIF ---- */
function recGrab(now){if(now-REC.last<REC.iv)return;const c=REC.c,g=REC.g;g.drawImage(canvas,0,0,c.width,c.height);REC.frames.push({d:g.getImageData(0,0,c.width,c.height).data,t:now});REC.last=now;if(REC.frames.length>=REC.max)app.recStop()}
app.recStart=fmt=>{if(REC.on)return app.recStop();if(page!=='work'){toast('3Dの画面で録画してください');return}fmt=fmt||'mp4';REC.fmt=fmt;REC.on=true;REC.t0=performance.now();
  if(fmt==='gif'){const W=Math.min(480,canvas.width),H=Math.round(W*canvas.height/canvas.width);REC.c=document.createElement('canvas');REC.c.width=W;REC.c.height=H;REC.g=REC.c.getContext('2d',{willReadFrequently:true});REC.frames=[];REC.last=0;REC.iv=100;REC.max=200;REC.gif=true}
  else{REC.gif=false;const st=canvas.captureStream(30),ty=['video/mp4;codecs=avc1','video/mp4','video/webm;codecs=vp9','video/webm'].find(t=>window.MediaRecorder&&MediaRecorder.isTypeSupported(t));if(!ty){REC.on=false;toast('動画は録画できません。GIF で録画してください');return}
    REC.mime=ty;REC.chunks=[];REC.mr=new MediaRecorder(st,{mimeType:ty,videoBitsPerSecond:8e6});REC.mr.ondataavailable=e=>{if(e.data.size)REC.chunks.push(e.data)};REC.mr.onstop=()=>{const b=new Blob(REC.chunks,{type:REC.mime.split(';')[0]});dlBlob(b,`${(app.st.doc&&app.st.doc.name)||'pattern'}-3d.${REC.mime.includes('mp4')?'mp4':'webm'}`);toast(REC.mime.includes('mp4')?'MP4を書き出しました':'WebM で書き出しました（MP4 は使えません）')};REC.mr.start(250)}
  if(!playing)togglePlay();recUI();toast(fmt==='gif'?'GIF を録画中（最大20秒・もう一度押すと停止）':'録画中（もう一度押すと停止）')};
app.recStop=()=>{if(!REC.on)return;REC.on=false;recUI();if(REC.fmt==='gif'){const F=REC.frames;REC.frames=null;if(!F||F.length<2){toast('録画が短すぎました');return}toast('GIFを作っています…');setTimeout(()=>{const b=gifEncode(F,REC.c.width,REC.c.height);dlBlob(b,`${(app.st.doc&&app.st.doc.name)||'pattern'}-3d.gif`);toast(`GIFを書き出しました（${F.length}コマ）`)},30)}else if(REC.mr)REC.mr.stop()};
function recUI(){const b=document.querySelector('#vw3 [data-rec]');if(b){b.classList.toggle('on',REC.on);b.textContent=REC.on?'■ 録画中':'● 録画'}}
function dlBlob(b,name){const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000)}
/* GIF：6×7×6色＋ディザ（軽い）。LZW 圧縮 */
function gifEncode(F,W,H){const pal=[];for(let r=0;r<6;r++)for(let g=0;g<7;g++)for(let b=0;b<6;b++)pal.push([r*51,Math.round(g*42.5),b*51]);while(pal.length<256)pal.push([255,255,255]);
  const out=[],wb=b=>out.push(b&255),ww=v=>{wb(v);wb(v>>8)},ws=t=>{for(const ch of t)wb(ch.charCodeAt(0))};ws('GIF89a');ww(W);ww(H);wb(0xF7);wb(0);wb(0);for(const c of pal){wb(c[0]);wb(c[1]);wb(c[2])}
  wb(0x21);wb(0xFF);wb(11);ws('NETSCAPE2.0');wb(3);wb(1);ww(0);wb(0);const BY=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
  for(let f=0;f<F.length;f++){const d=F[f].d,dl=Math.max(2,Math.round(((F[f+1]?F[f+1].t:F[f].t+100)-F[f].t)/10)),idx=new Uint8Array(W*H);
    for(let y=0,k=0;y<H;y++)for(let x=0;x<W;x++,k++){const t=(BY[(y&3)*4+(x&3)]/16-.5),j=k*4,r=Math.max(0,Math.min(5,Math.round(d[j]/51+t))),g=Math.max(0,Math.min(6,Math.round(d[j+1]/42.5+t))),b=Math.max(0,Math.min(5,Math.round(d[j+2]/51+t)));idx[k]=r*42+g*6+b}
    wb(0x21);wb(0xF9);wb(4);wb(0);ww(dl);wb(0);wb(0);wb(0x2C);ww(0);ww(0);ww(W);ww(H);wb(0);wb(8);
    /* LZW */const clear=256,eoi=257;let dict=new Map(),code=258,size=9,buf=0,bits=0;const sub=[];const put=c=>{buf|=c<<bits;bits+=size;while(bits>=8){sub.push(buf&255);buf>>>=8;bits-=8}};
    put(clear);let w=idx[0];for(let i=1;i<idx.length;i++){const c=idx[i],key=w*256+c,v=dict.get(key);if(v!==undefined){w=v;continue}put(w);if(code<4096){dict.set(key,code++);if(code>(1<<size)&&size<12)size++}else{put(clear);dict=new Map();code=258;size=9}w=c}
    put(w);put(eoi);if(bits>0)sub.push(buf&255);for(let i=0;i<sub.length;i+=255){const n=Math.min(255,sub.length-i);wb(n);for(let j=0;j<n;j++)out.push(sub[i+j])}wb(0)}
  wb(0x3B);return new Blob([new Uint8Array(out)],{type:'image/gif'})}
app._gifEncode=gifEncode;
const say3=()=>{if(!off3())return false;toast('2Dだけの表示です。左上の「3D →」で3Dに戻せます');return true};
function togglePlay(){if(say3())return;playing=!playing;if(!playing)setTimeout(saveDrape,0);$('#play').textContent=playing?'■ 停止':'▶ シミュレーション';{const pb=document.querySelector('#vw3 [data-sim=play]');if(pb)pb.textContent=playing?'■':'▶'}if(playing&&S){S.settled=false;S.wake=S.t}status()}
$('#play').onclick=e=>{if(say3())return;if(!playing){const fr=app.st.pieces.filter(q=>q.fresh3&&q.flat3&&!q.hidden);if(fr.length){app.setFlat(fr.map(q=>q.id),false);clearTimeout(rb);buildSim(true)}}togglePlay();e.currentTarget.blur()};app.resim=()=>{if(say3())return;/* 着せ直しは、最後に置いた場所（配置した直後・3Dで動かし終えた位置）から始める */const pl=app._pl;buildSim(false);let n=0;if(pl){app._pl=pl;n=restorePlace()}if(app.hangerOn&&HF&&HF.pants){hangPins();updateMeshes()}if(!playing)togglePlay();toast(n?'最後の位置から着せ直しています（⇧R）':'着せ直しています（⇧R）')};{const rb0=$("#reset");if(rb0)rb0.remove()}
$('#tSeam').onclick=()=>{app.sim.seams=!app.sim.seams;store.set('sim',app.sim);$('#tSeam').classList.toggle('on',app.sim.seams);updateMeshes()};$('#tSeam').classList.toggle('on',app.sim.seams);
$('#tPins').onclick=()=>{if(!S)return;for(const i of S.pins)S.w[i]=1;S.pins.clear();S.settled=false;S.wake=S.t;updateMeshes()};

function mapUI(){$('#tStrain').classList.toggle('on',!!app.sim.strain);{const f=$('#tFit');if(f)f.classList.toggle('on',!!app.sim.fit)}{const l=$('#fitLeg');if(l)l.hidden=!app.sim.fit||app.sim.strain||app.sim.press}$('#tPress').classList.toggle('on',!!app.sim.press);$('#pressLeg').hidden=!app.sim.press;if(!app.sim.press)$('#pressTip').hidden=true}
$('#tFit').onclick=()=>{app.sim.fit=!app.sim.fit;if(app.sim.fit){app.sim.press=false;app.sim.strain=false}store.set('sim',app.sim);mapUI();updateMeshes()};
$('#tStrain').onclick=()=>{app.sim.strain=!app.sim.strain;if(app.sim.strain){app.sim.press=false;app.sim.fit=false}store.set('sim',app.sim);mapUI();updateMeshes()};
$('#tPress').onclick=()=>{app.sim.press=!app.sim.press;if(app.sim.press){app.sim.strain=false;app.sim.fit=false}store.set('sim',app.sim);mapUI();pressT=0;pressE=null;updateMeshes()};mapUI();
canvas.addEventListener('pointermove',e=>{const tip=$('#pressTip');if(!app.sim.press||!S||!pressBuf||e.buttons){tip.hidden=true;return}const h=pick(e);if(!h){tip.hidden=true;return}const v=pressBuf[h.i],r=$('#v3').getBoundingClientRect();
  tip.innerHTML=v<0?`${pressRegion(h.i)}：体から離れています`:`${pressRegion(h.i)}：<b>${(v/1000).toFixed(2)} kPa</b>（${(v/133.3).toFixed(1)} mmHg）`;tip.style.left=(e.clientX-r.left+14)+'px';tip.style.top=(e.clientY-r.top+14)+'px';tip.hidden=false});
canvas.addEventListener('pointerleave',()=>{$('#pressTip').hidden=true;if(hoverPid){hoverPid=null;glow()}});
$('#tSelf').onclick=()=>{app.sim.self=app.sim.self===false;store.set('sim',app.sim);$('#tSelf').classList.toggle('on',app.sim.self!==false);if(S){S.self=app.sim.self;S.settled=false;S.wake=S.t}};$('#tSelf').classList.toggle('on',app.sim.self!==false);
/* 布をつかむ・ピン留め */
const ray=new THREE.Raycaster(),ndc=new THREE.Vector2(),plane=new THREE.Plane();let grabbing=false;
/* 3Dの右クリック（ほとんど動かさずに離したとき）でメニュー。右ドラッグは回転のまま */
{let rd=null;canvas.addEventListener('pointerdown',e=>{if(e.button===2)rd={x:e.clientX,y:e.clientY}},true);canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('pointerup',e=>{if(e.button!==2||!rd)return;const mv=Math.hypot(e.clientX-rd.x,e.clientY-rd.y);rd=null;if(mv>5||page!=='work')return;const h=S&&pick(e);let pid=null;if(h){const p=S.pieces.find(q=>h.i>=q.start&&h.i<q.end);pid=p&&p.pc.id}ctxMenu(e.clientX,e.clientY,pid,null,null,true,{hi:h?h.i:null})})}
/* 辺の中点：両端の点と面の向き（法線）から3次曲線の真ん中を求める（PN三角形と同じ考え方） */
function subPos(p,arr){for(const L of p.subs){const {E,n,cn,T}=L;cn.fill(0);
  for(let t=0;t<T.length;t+=3){const a=T[t]*3,b=T[t+1]*3,c=T[t+2]*3,ux=arr[b]-arr[a],uy=arr[b+1]-arr[a+1],uz=arr[b+2]-arr[a+2],vx=arr[c]-arr[a],vy=arr[c+1]-arr[a+1],vz=arr[c+2]-arr[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
    cn[a]+=nx;cn[a+1]+=ny;cn[a+2]+=nz;cn[b]+=nx;cn[b+1]+=ny;cn[b+2]+=nz;cn[c]+=nx;cn[c+1]+=ny;cn[c+2]+=nz}
  for(let i=0;i<n*3;i+=3){const l=Math.sqrt(cn[i]*cn[i]+cn[i+1]*cn[i+1]+cn[i+2]*cn[i+2])||1;cn[i]/=l;cn[i+1]/=l;cn[i+2]/=l}
  /* 中点 = (a+b)/2 − (wa·na + wb·nb)/8（PN三角形と同じ3次曲線の真ん中） */
  for(let k=0;k<E.length;k+=2){const a=E[k]*3,b=E[k+1]*3,v=(n+k/2)*3,dx=arr[b]-arr[a],dy=arr[b+1]-arr[a+1],dz=arr[b+2]-arr[a+2],wa=dx*cn[a]+dy*cn[a+1]+dz*cn[a+2],wb=-(dx*cn[b]+dy*cn[b+1]+dz*cn[b+2]);
    arr[v]=(arr[a]+arr[b])/2-(wa*cn[a]+wb*cn[b])/8;arr[v+1]=(arr[a+1]+arr[b+1])/2-(wa*cn[a+1]+wb*cn[b+1])/8;arr[v+2]=(arr[a+2]+arr[b+2])/2-(wa*cn[a+2]+wb*cn[b+2])/8}}}
const subDown=(p,v)=>{if(!p.subs)return v;for(let L=p.subs.length-1;L>=0;L--){const s=p.subs[L];if(v>=s.n)v=s.E[(v-s.n)*2]}return v};
const pick=e=>{const r=canvasRect();ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(ndc,camera);
  /* 表と裏の両方をつかめる（裏面は別のメッシュで描いている） */const hit=ray.intersectObjects(S?S.pieces.flatMap(p=>[p.mesh,p.back]).filter(m=>m&&(m.visible||m===m.userData.p.back&&m.userData.p.mesh.visible)):[],false)[0];if(!hit)return null;const p=hit.object.userData.p,f=hit.face;
  let best=-1,bd=1e9;const vs=[f.a,f.b,f.c].map(v=>subDown(p,v));for(const v of vs){const i=p.start+v,d=(S.x[i]-hit.point.x)**2+(S.y[i]-hit.point.y)**2+(S.z[i]-hit.point.z)**2;if(d<bd){bd=d;best=i}}return{i:best,point:hit.point,face:f,uv:hit.uv}};
/* 3D側のツール */
setTimeout(()=>{const g=document.getElementById('gl');if(g)g.dataset.tool3=app.tool3});function drawPal3(){tbApply('tools3');$('#tools3').innerHTML=tbBtn('tools3')+TOOLS3.map(t=>t?`<button class="tb${app.tool3===t[0]?' on':''}" data-tool3="${t[0]}" aria-label="${t[1]}${t[2]?' ('+t[2]+')':''}"><svg viewBox="0 0 24 24">${ICON[t[0]]}</svg></button>`:'<hr>').join('')}drawPal3();
/* ショートカットの設定（js/keys.js）から呼ぶ：ツールの一覧・自分で決めたキーでツールを切り替え・設定が変わったら描き直し */
app.keyTools=()=>({TL,TL3,DEFK});
app.keyTool=(ids2,ids3,e)=>{if(location.hash==='#avatar')return false;if(over==='3d'){if(!ids3.length)return false;setTool3(ids3[0]);return true}if(!ids2.length)return false;if(e.repeat)return true;const t=ids2[0];if(app.tool!==t)app._spring={code:e.code,from:app.tool,at:performance.now()};setTool(t);return true};
app.keysChanged=()=>{applyKeys(app.opt.keys);drawPal();drawPal3()};
const setTool3=t=>{if(bz3&&t!=='pen3')bzCancel();app.tool3=t;if(typeof trimPal!=='undefined')trimPal.style.display=t==='btn3'?'':'none';arrDots(t==='arr');{const g=document.getElementById('gl');if(g)g.dataset.tool3=t}setTimeout(()=>E.render());tackA=null;app.pending=null;app.multi=null;document.querySelectorAll('#tools3 .tb').forEach(b=>b.classList.toggle('on',b.dataset.tool3===t));$('#help3').textContent=HINTS3[t];canvas.style.cursor=t==='grab'?'':t==='iron'?'cell':'crosshair';hoverSide=null;app.panel();E.render();updateHi();penUI()};app.setTool3=setTool3;
app._helpSrc={TL,TOOLS3,HINTS,setTool3:t=>setTool3(t)};
$('#tools3').onclick=e=>{if(e.target.closest('[data-tbcol]')){setTbCols('tools3',tbCols('tools3')>1?1:2);return}const b=e.target.closest('[data-tool3]');if(b)setTool3(b.dataset.tool3)};
/* 3Dでクリックした布の点 → 型紙のどの辺か */
const edgeAt=i=>{const p=S.pieces[S.pid[i]],P=piece(p.pc.id);if(!P)return null;const q=G.nearestAnchorEdge(P,S.PX[i],S.PY[i]);return q&&{P,...q}};
/* 線（片側）に乗っている布の点 */
const sideParticles=side=>{const out=[];if(!S)return out;for(const q of G.parts(side)){const p=S.pieces.find(x=>x.pc.id===q.p),P=piece(q.p);if(!p||!P)continue;const pts=G.sidePts(P,q);if(!pts)continue;
  for(let i=p.start;i<p.end;i++){if(!q.line&&!S.bnd[i])continue;let d=1e9;for(let k=0;k<pts.length-1;k++)d=Math.min(d,G.proj(pts[k],pts[k+1],S.PX[i],S.PY[i]).d);if(d<S.h*.75)out.push(i)}}return out};
let hoverSide=null;const hiObj=[0xffffff,0xffb84d,0x6a8cff].map(c=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(3*4000),3));const o=new THREE.Points(g,new THREE.PointsMaterial({color:c,size:7,sizeAttenuation:false,depthTest:false}));o.renderOrder=7;o.userData.idx=[];scene.add(o);return o});
/* 3Dの複数縫製の案内：1組目（オレンジ）・2組目（青）の本数と、次へ・縫い合わせ・やめるのボタン */
const bar3=document.createElement('div');bar3.className='bar3';bar3.style.display='none';stage.appendChild(bar3);
bar3.addEventListener('pointerdown',e=>e.stopPropagation());
bar3.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.k==='next'||b.dataset.k==='sew')app.multiNext();else{app.multi=null;app.pending=null;E.render()}$('#help3').textContent=HINTS3[app.tool3]||'';updateHi()});
addEventListener('keydown',e=>{if(e.key==='Escape'||e.key==='Enter')setTimeout(()=>{if(S)updateHi()},0)});
function multiBar(){const m=app.multi;if(!m||page!=='work'||!['sew','msew'].includes(app.tool3)){bar3.style.display='none';return}bar3.style.display='';
  bar3.innerHTML=m.stage==='a'?`<span class="ga">●</span><span>1組目 <b>${m.a.length}</b> 本（Shift＋クリックで追加）</span><button class="pri" data-k="next">相手側へ（Enter）</button><button data-k="x">やめる（Esc）</button>`
    :`<span class="ga">● ${m.a.length}本</span><span>→</span><span class="gb">●</span><span>2組目 <b>${m.b.length}</b> 本</span><button class="pri" data-k="sew">縫い合わせる（Enter）</button><button data-k="x">やめる（Esc）</button>`}
function updateHi(){multiBar();const sets=[hoverSide?sideParticles(hoverSide):[],[...(app.pending?sideParticles(app.pending):[]),...(app.multi?app.multi.a.flatMap(sideParticles):[])],app.multi?app.multi.b.flatMap(sideParticles):[]];
  hiObj.forEach((o,k)=>{o.userData.idx=sets[k].slice(0,4000);o.visible=page==='work'});drawHi()}
function drawHi(){if(!S)return;drawSel();for(const o of hiObj){const a=o.geometry.attributes.position,idx=o.userData.idx;idx.forEach((i,k)=>a.array.set([S.x[i],S.y[i],S.z[i]],k*3));o.geometry.setDrawRange(0,idx.length);a.needsUpdate=true}}
/* マウスを乗せたパーツ・選んでいるパーツを光らせる */
let hoverPid=null;const glow=()=>{if(!S)return;const sel=app.sel&&app.sel.type!=='seam'?[app.sel.p,...(app.sel.multi||[])]:[];for(const p of S.pieces){const m=p.mesh&&p.mesh.material;if(!m||!m.emissive||m===strainMat)continue;const on=p.pc.id===hoverPid,se=sel.includes(p.pc.id);
  m.emissive.setHex(on?0xfff0a0:0);m.emissiveIntensity=on?.14:0;/* 選んだパーツ：黄色の半透明を上に重ねる（CLO・Marvelous と同じ見せ方） */let ov=p.mesh.userData.selOv;if(se&&!ov){ov=new THREE.Mesh(p.mesh.geometry,selOvMat);ov.renderOrder=5;ov.frustumCulled=false;p.mesh.add(ov);p.mesh.userData.selOv=ov}if(ov){if(ov.geometry!==p.mesh.geometry)ov.geometry=p.mesh.geometry;ov.visible=se}}buildSel(sel)};
const selOvMat=new THREE.MeshBasicMaterial({color:0xffe000,transparent:true,opacity:.58,side:THREE.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
/* 選んだパーツのふち（3D）：黄色の線で囲む。マウスを乗せたパーツは薄い黄色 */
const selLn=[];function buildSel(sel){for(const o of selLn){scene.remove(o);o.geometry.dispose();o.material.dispose()}selLn.length=0;if(!S||!S.bnd)return;
  for(const p of S.pieces){const id=p.pc.id,se=sel.includes(id),on=id===hoverPid;if(!se&&!on&&V3M!=='sil')continue;const P=piece(id);if(!P||P.pts.length<2)continue;const n=P.pts.length,cum=[0];for(let k=0;k<n;k++)cum.push(cum[k]+G.segLen(P,k));const B=[];
    for(let i=p.start;i<p.end;i++){if(!S.bnd[i])continue;const r=G.distOf(P,S.PX[i],S.PY[i]);if(!r)continue;const k=G.idx(P,r.a);B.push({i,s:(k<0?0:cum[k])+r.d})}if(B.length<3)continue;B.sort((a,b)=>a.s-b.s);
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(B.length*3),3));const o=new THREE.LineLoop(g,new THREE.LineBasicMaterial({color:se?0xffd000:on?0xfff3b0:0x1a1a1a,transparent:true,opacity:se?1:.8}));o.userData.idx=B.map(b=>b.i);o.userData.S=S;o.renderOrder=6;o.frustumCulled=false;scene.add(o);selLn.push(o);if(se){/* 線を太く見せるため、ふちに点も並べる */const pt=new THREE.Points(g,new THREE.PointsMaterial({color:0xffd000,size:3.2,sizeAttenuation:false}));pt.userData=o.userData;pt.userData.skip=1;pt.renderOrder=6;pt.frustumCulled=false;scene.add(pt);selLn.push(pt)}}drawSel()}
function drawSel(){if(!S)return;for(const o of selLn){if(o.userData.skip&&o.isPoints)continue;const a=o.geometry.attributes.position,idx=o.userData.idx;if(o.userData.S!==S){o.visible=false;continue}for(let k=0;k<idx.length;k++){const i=idx[k];a.array[k*3]=S.x[i];a.array[k*3+1]=S.y[i];a.array[k*3+2]=S.z[i]}a.needsUpdate=true}}
app.onSel=()=>{updateHi();glow();seamCol();if(S&&!playing)updateMeshes()};
{const v=$('#v3mode');if(v){/* V3M はこの後で決まるので、設定から直接読む（読めないと欄が空白になる） */v.value=(app.opt&&app.opt.v3m)||'normal';v.onchange=()=>{app.view3(v.value);v.blur()}}}
/* ---------- 3D の表示モード：通常・ワイヤーフレーム・X線（体が透ける）・シルエット（色と輪郭だけ） ---------- */
var V3M=(app.opt&&app.opt.v3m)||'normal',silMat=new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1}),bodySilMat=new THREE.MeshBasicMaterial({color:0xd9d9d9}),hairSilMat=new THREE.MeshBasicMaterial({color:0xb4b4b4,side:THREE.DoubleSide});
function bodyView(){if(typeof bodyMat==='undefined')return;const x=V3M==='xray',sil=V3M==='sil';if(bodyMat.transparent!==x){bodyMat.transparent=x;bodyMat.depthWrite=!x;bodyMat.needsUpdate=true}bodyMat.opacity=x?.22:1;
  for(const m of [hairMat,cardMat]){if(m.transparent!==x&&m!==cardMat){m.transparent=x;m.needsUpdate=true}if(m!==cardMat)m.opacity=x?.15:1}
  if(bodyMesh){const want=sil?bodySilMat:bodyMat;if(bodyMesh.material!==want)bodyMesh.material=want}
  /* アバターを隠した時（ハンガー・OBJのアバターも）は体だけでなく髪・目・靴・いすも全部隠す（服だけが浮いて見える。マーベラスと同じ） */
  const hid=avHidden();if(bodyMesh)bodyMesh.visible=!hid;
  if(hairMeshObj){hairMeshObj.visible=!hid;hairMeshObj.traverse(o=>{if(!o.isMesh)return;if(o.userData.m0==null)o.userData.m0=o.material;o.material=sil?hairSilMat:o.userData.m0;o.visible=!x&&!hid})}
  for(const o of eyeObjs)if(o)o.visible=!x&&!sil&&!hid;
  try{if(shoeObj)shoeObj.visible=!hid;if(stoolObj)stoolObj.visible=!hid;/* スキャン顔の頭もいっしょに隠す（ハンガー・アバターを隠す時に頭だけ浮いていた） */if(typeof scanHead!=='undefined'&&scanHead)scanHead.visible=!x&&!hid}catch(e){}}
function avHidden(){let av=false;try{av=!!(OBJ.raw&&OBJ.o.mode==='avatar')}catch(e){}return !!app.opt.hideAv||!!app.hangerOn||av}
app.view3=m=>{if(m==null)return V3M;V3M=m;app.opt.v3m=m;store.set('opt',app.opt);renderer.setClearColor&&0;{const sel=$('#v3mode');if(sel)sel.value=m}vis3();glow();if(S)updateMeshes();renderer.shadowMap.needsUpdate=true;
  toast({normal:'3D：通常の表示',wire:'3D：ワイヤーフレーム（布の網目）',xray:'3D：X線（体が透けて内側が見えます）',sil:'3D：シルエット（色と輪郭だけ）'}[m]||m)};
/* 3Dの縫い線：縫い合わせた組の真ん中を、縫い目に沿ってつないだ太い線（画面上で一定の太さ）。表示している布の面の上に描くので、布の中に埋もれたり変な所を横切ったりしない。
   まだ離れている組（縫い寄せ中）や、型紙の上で離れた組どうし（別の辺）はつながない */
const SEAM_OPEN2=.015*.015;var seamRib=null;
const seamRibMat=new THREE.ShaderMaterial({uniforms:{uW:{value:1.7},uRes:{value:new THREE.Vector2(1,1)}},vertexColors:true,depthWrite:false,
  vertexShader:`uniform float uW;uniform vec2 uRes;attribute vec3 aOther;attribute float aSide;varying vec3 vC;
void main(){vC=color;vec4 a=modelViewMatrix*vec4(position,1.0),b=modelViewMatrix*vec4(aOther,1.0);a.xyz+=normalize(-a.xyz)*0.004;b.xyz+=normalize(-b.xyz)*0.004;
vec4 c=projectionMatrix*a,o=projectionMatrix*b;vec2 s=c.xy/c.w*uRes*0.5,t=o.xy/o.w*uRes*0.5,d=t-s;float l=length(d);vec2 n=l>1e-4?vec2(-d.y,d.x)/l:vec2(0.0);
c.xy+=n*aSide*uW/(uRes*0.5)*c.w;gl_Position=c;}`,
  fragmentShader:`varying vec3 vC;void main(){gl_FragColor=vec4(vC,1.0);}`});
function buildSeamRib(){seamRib=null;if(!S||!seamLines)return;const ok=new Set(app.st.seams.map(m=>m.id)),L=[],h2=(S.h*3)**2;
  for(let c=0;c+1<S.sa.length;c++){const id=S.seamOf[c];if(id!==S.seamOf[c+1]||!ok.has(id))continue;const a=S.sa[c],b=S.sa[c+1];if(S.pid[a]!==S.pid[b]||(S.PX[a]-S.PX[b])**2+(S.PY[a]-S.PY[b])**2>h2)continue;L.push(c)}
  if(!L.length)return;const m=L.length,g=new THREE.BufferGeometry(),side=new Float32Array(m*4),ix=new Uint32Array(m*6);
  for(let k=0;k<m;k++){side.set([1,-1,-1,1],k*4);const o=k*4;ix.set([o,o+1,o+2,o+1,o+3,o+2],k*6)}
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(m*12),3));g.setAttribute('aOther',new THREE.BufferAttribute(new Float32Array(m*12),3));g.setAttribute('aSide',new THREE.BufferAttribute(side,1));g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(m*12),3));g.setIndex(new THREE.BufferAttribute(ix,1));
  seamRib=new THREE.Mesh(g,seamRibMat);seamRib.userData.segs=Int32Array.from(L);seamRib.frustumCulled=false;seamRib.renderOrder=3;const v=new THREE.Vector2();seamRib.onBeforeRender=r=>{r.getSize(v);seamRibMat.uniforms.uRes.value.copy(v)};seamLines.add(seamRib)}
function drawSeamRib(){if(!seamRib||!S)return;const L=seamRib.userData.segs,pa=seamRib.geometry.attributes.position.array,oa=seamRib.geometry.attributes.aOther.array,P1=[0,0,0],P2=[0,0,0];
  /* 表示している布の位置（なめらか処理・縫い目合わせの後）を使う */const pos=(i,o)=>{const p=S.pieces[S.pid[i]],a=p.mesh.geometry.attributes.position.array,k=(i-p.start)*3;o[0]+=a[k]*.5;o[1]+=a[k+1]*.5;o[2]+=a[k+2]*.5;return p.mesh.visible};
  const mid=(c,o)=>{o[0]=o[1]=o[2]=0;const i=S.sa[c],j=S.sb[c],dx=S.x[i]-S.x[j],dy=S.y[i]-S.y[j],dz=S.z[i]-S.z[j];const v1=pos(i,o),v2=pos(j,o);return(v1||v2)&&dx*dx+dy*dy+dz*dz<SEAM_OPEN2};
  for(let k=0;k<L.length;k++){const c=L[k],ok=mid(c,P1)&mid(c+1,P2),o=k*12;if(!ok){pa.fill(0,o,o+12);oa.fill(0,o,o+12);continue}
    pa.set(P1,o);pa.set(P1,o+3);pa.set(P2,o+6);pa.set(P2,o+9);oa.set(P2,o);oa.set(P2,o+3);oa.set(P1,o+6);oa.set(P1,o+9)}
  seamRib.geometry.attributes.position.needsUpdate=true;seamRib.geometry.attributes.aOther.needsUpdate=true}
/* 選んだ縫い合わせを 3D で目立たせる：選んだ線はピンク、それ以外は薄く。点も重ねて太く見せる */
function seamSel(){const s=app.sel;return s&&s.type==='seam'?new Set([s.s,...(s.more||[])]):new Set()}
function seamHiOn(){return seamSel().size>0}
var seamHiPts=null;
function seamCol(){if(!seamLines||!S)return;const on=seamSel(),ids=app.st.seams.map(m=>m.id),ca=seamLines.geometry.attributes.color;if(!ca)return;const col=ca.array,hi=new THREE.Color(0xff2d78),idx=[];
  for(let c=0;c<S.sa.length;c++){const id=S.seamOf[c],se=on.has(id);let cc=se?hi:new THREE.Color(E.seamColor(Math.max(0,ids.indexOf(id))));if(on.size&&!se)cc=cc.clone().multiplyScalar(.3);col.set([cc.r,cc.g,cc.b,cc.r,cc.g,cc.b],c*6);if(se)idx.push(S.sa[c],S.sb[c])}ca.needsUpdate=true;
  if(seamRib){const L=seamRib.userData.segs,rc=seamRib.geometry.attributes.color.array;for(let k=0;k<L.length;k++){const id=S.seamOf[L[k]],se=on.has(id);let cc=se?hi.clone():new THREE.Color(E.seamColor(Math.max(0,ids.indexOf(id)))).multiplyScalar(.62);if(on.size&&!se)cc.multiplyScalar(.45);for(let q=0;q<4;q++)rc.set([cc.r,cc.g,cc.b],k*12+q*3)}seamRib.geometry.attributes.color.needsUpdate=true}
  seamLines.material.depthTest=!on.size;seamLines.renderOrder=on.size?7:0;
  if(seamHiPts){clothGroup.remove(seamHiPts);seamHiPts.geometry.dispose()}seamHiPts=null;if(idx.length){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(idx.length*3),3));seamHiPts=new THREE.Points(g,new THREE.PointsMaterial({color:0xff2d78,size:4,sizeAttenuation:false,depthTest:false}));seamHiPts.userData.idx=idx;seamHiPts.renderOrder=8;seamHiPts.frustumCulled=false;clothGroup.add(seamHiPts);drawSeamHi()}}
function drawSeamHi(){if(!seamHiPts||!S)return;const a=seamHiPts.geometry.attributes.position.array,idx=seamHiPts.userData.idx;for(let k=0;k<idx.length;k++){const i=idx[k];if(i>=S.n)continue;a[k*3]=S.x[i];a[k*3+1]=S.y[i];a[k*3+2]=S.z[i]}seamHiPts.geometry.attributes.position.needsUpdate=true}
/* 3D の縫い線をドラッグ → 縫い目の位置を動かす：片側のパーツの辺は外へ、もう片側は内へ同じだけ動き、2D 型紙にその場で反映。離すと 3D も着せ直し */
{const R=new THREE.Vector3(),scr=v=>{R.copy(v).project(camera);const r=canvasRect();return{x:(R.x+1)/2*r.width+r.left,y:(1-R.y)/2*r.height+r.top}};
  const nearSeam=e=>{if(!S||!seamLines||!seamLines.visible)return null;let best=null,bd=7;const A=new THREE.Vector3(),B=new THREE.Vector3();const step=S.sa.length>6000?2:1;
    for(let c=0;c<S.sa.length;c+=step){const i=S.sa[c],j=S.sb[c];A.set(S.x[i],S.y[i],S.z[i]);B.set(S.x[j],S.y[j],S.z[j]);const a=scr(A),b=scr(B);const dx=b.x-a.x,dy=b.y-a.y,L=dx*dx+dy*dy||1;let t=((e.clientX-a.x)*dx+(e.clientY-a.y)*dy)/L;t=Math.max(0,Math.min(1,t));const d=Math.hypot(a.x+dx*t-e.clientX,a.y+dy*t-e.clientY);if(d<bd){bd=d;best=S.seamOf[c]}}
    if(best==null)return null;/* 体の後ろに隠れた線は掴まない */return best};
  const outward=(P,side)=>{const n=P.pts.length,i0=G.idx(P,side.from),i1=G.idx(P,side.to);if(i0<0||i1<0)return null;let nx=0,ny=0,g=0;for(let i=i0;i!==i1;i=(i+1)%n){const f=G.frameAt(P,i,.5);nx-=f.N.x;ny-=f.N.y;if(++g>n)break}const l=Math.hypot(nx,ny)||1;const ids=[];for(let i=i0,k=0;k<=n;i=(i+1)%n,k++){ids.push(P.pts[i].id);if(i===i1)break}return{x:nx/l,y:ny/l,ids}};
  let drag=null;
  canvas.addEventListener('pointermove',e=>{if(drag||e.buttons||app.tool3&&app.tool3!=='grab'&&app.tool3!=='move3')return;const id=nearSeam(e);canvas.style.cursor=id?'grab':'';canvas.__seamHot=id},true);
  stage.addEventListener('pointerdown',e=>{if(e.target!==canvas||e.button!==0||!canvas.__seamHot||e.shiftKey||e.altKey||app.tool3==='pose3')return;const m=app.st.seams.find(x=>x.id===canvas.__seamHot);if(!m||!m.a||!m.b)return;
    const sides=[];for(const [sd,sg] of [[m.a,1],[m.b,-1]])for(const q of G.parts(sd)){if(q.line)continue;const P=piece(q.p);if(!P)continue;const o=outward(P,q);if(o)sides.push({P,o,sg,orig:P.pts.map(p=>({x:p.x,y:p.y}))})}if(!sides.length)return;
    /* 3D での「A 側の外向き」：縫い線の真ん中から、A のパーツの近くの布の点の平均へ向かう向きの逆 */const own=new Set(),pa=G.parts(m.a)[0];const pp=S.pieces.find(x=>x.pc.id===pa.p);if(!pp)return;
    let mx=0,my=0,mz=0,cnt=0;for(let c=0;c<S.sa.length;c++)if(S.seamOf[c]===m.id){const i=S.sa[c],j=S.sb[c];mx+=S.x[i]+S.x[j];my+=S.y[i]+S.y[j];mz+=S.z[i]+S.z[j];cnt+=2}if(!cnt)return;const M=new THREE.Vector3(mx/cnt,my/cnt,mz/cnt);
    let cx=0,cy=0,cz=0,k=0;for(let i=pp.start;i<pp.end;i++){const dx=S.x[i]-M.x,dy=S.y[i]-M.y,dz=S.z[i]-M.z,d=dx*dx+dy*dy+dz*dz;if(d<.01&&d>.0004){cx+=S.x[i];cy+=S.y[i];cz+=S.z[i];k++}}if(!k)return;const dirA=M.clone().sub(new THREE.Vector3(cx/k,cy/k,cz/k)).normalize();
    e.stopImmediatePropagation();e.preventDefault();controls.enabled=false;canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing';
    const pl=new THREE.Plane().setFromNormalAndCoplanarPoint(camera.getWorldDirection(new THREE.Vector3()).negate(),M);drag={m,sides,dirA,pl,M,snap:JSON.stringify(app.st),d:0};app.select({type:'seam',s:m.id});$('#help3').textContent='離すと着せ直します';},true);
  let raf=0;canvas.addEventListener('pointermove',e=>{if(!drag)return;e.stopImmediatePropagation();const r=canvasRect();ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(ndc,camera);const hit=new THREE.Vector3();if(!ray.ray.intersectPlane(drag.pl,hit))return;
    drag.d=Math.round(hit.sub(drag.M).dot(drag.dirA)*1000)/10;if(raf)return;raf=requestAnimationFrame(()=>{raf=0;if(!drag)return;for(const s of drag.sides){s.P.pts.forEach((p,i)=>{p.x=s.orig[i].x;p.y=s.orig[i].y});const dd=drag.d*s.sg;for(const id of s.o.ids){const p=s.P.pts[G.idx(s.P,id)];if(p){p.x+=s.o.x*dd;p.y+=s.o.y*dd}}}E.render();app.hint&&app.hint(`縫い目を ${drag.d>0?'+':''}${drag.d.toFixed(1)} cm 動かしています`)})},true);
  const end=e=>{if(!drag)return;e.stopImmediatePropagation();const d=drag;drag=null;controls.enabled=true;canvas.style.cursor='';if(Math.abs(d.d)<.1){for(const s of d.sides)s.P.pts.forEach((p,i)=>{p.x=s.orig[i].x;p.y=s.orig[i].y});E.render();return}for(const s of d.sides)s.P.rf=(s.P.rf||0)+1;app.commit(d.snap,true);toast(`縫い目を ${d.d>0?'+':''}${d.d.toFixed(1)} cm 動かしました（型紙に反映）`)};
  canvas.addEventListener('pointerup',end,true);canvas.addEventListener('pointercancel',end,true)}
/* アイロン：ブラシの範囲の布を周りの平均へ寄せ（しわを伸ばす）、動きを止めて押さえる */
let ironing=null,nb=null,tackA=null;
function iron(){if(!ironing||!ironing.pt||!S)return;const {x,y,z,ox,oy,oz,ca,cb,n}=S,c=ironing.pt,R=app.opt.ironR/100,R2=R*R,K=Math.max(.05,+app.opt.ironK||.5)*2.5;
  /* 強さ：以前の約2.5倍。周りの平均へ寄せるのを何回も繰り返し（しわを伸ばす）、さらに当てた面へ押し付けて平らにする */
  const passes=Math.max(1,Math.min(6,Math.round(K*2))),fL=Math.min(.9,.35+.2*K),fP=Math.min(.7,.15*K),N=ironing.n;
  if(!nb||nb.length!==n*4)nb=new Float32Array(n*4);const fall=d2=>{const q=d2/R2;return q>=1?0:1-q*q};
  const idx=[];for(let i=0;i<n;i++){if(S.w[i]===0)continue;const d2=(x[i]-c.x)**2+(y[i]-c.y)**2+(z[i]-c.z)**2;if(d2<R2)idx.push(i)}if(!idx.length)return;
  for(let ps=0;ps<passes;ps++){nb.fill(0);for(let k=0;k<ca.length;k++){if(S.ck&&S.ck[k]<.5)continue;const a=ca[k],b=cb[k];nb[a*4]+=x[b];nb[a*4+1]+=y[b];nb[a*4+2]+=z[b];nb[a*4+3]++;nb[b*4]+=x[a];nb[b*4+1]+=y[a];nb[b*4+2]+=z[a];nb[b*4+3]++}
    for(const i of idx){const m=nb[i*4+3];if(!m)continue;const f=fL*fall((x[i]-c.x)**2+(y[i]-c.y)**2+(z[i]-c.z)**2);x[i]+=(nb[i*4]/m-x[i])*f;y[i]+=(nb[i*4+1]/m-y[i])*f;z[i]+=(nb[i*4+2]/m-z[i])*f}}
  /* 当てた面（ブラシの中の布の平均の面）へ押し付ける */if(N){let cx=0,cy=0,cz=0,ws=0;for(const i of idx){const f=fall((x[i]-c.x)**2+(y[i]-c.y)**2+(z[i]-c.z)**2);cx+=x[i]*f;cy+=y[i]*f;cz+=z[i]*f;ws+=f}
    if(ws>0){cx/=ws;cy/=ws;cz/=ws;for(const i of idx){const f=fP*fall((x[i]-c.x)**2+(y[i]-c.y)**2+(z[i]-c.z)**2),d=(x[i]-cx)*N.x+(y[i]-cy)*N.y+(z[i]-cz)*N.z;x[i]-=N.x*d*f;y[i]-=N.y*d*f;z[i]-=N.z*d*f}}}
  for(const i of idx){ox[i]=x[i];oy[i]=y[i];oz[i]=z[i]}
  S.settled=false;S.wake=S.t;/* 止めている時もその場で見えるように */if(!playing)updateMeshes()}
/* 3Dのダーツ・タック：布のふちをクリック → 位置（クリックした所／左へ・右へずらす／左右対称に2本）・幅・長さ・タックの倒す向き（左・右）を決めるダイアログ。
   左右は今の3Dの画面で見た左右 */
function dartDlg3(kind,q){const P=q.P,isD=kind==='dart',k3=S.pieces.findIndex(p=>p.pc.id===P.id);
  const w3=(x,y)=>{const b=k3>=0&&C.bary(S,k3,x,y);if(!b)return null;const [a,bb,c,u,v,w]=b;return new THREE.Vector3(S.x[a]*u+S.x[bb]*v+S.x[c]*w,S.y[a]*u+S.y[bb]*v+S.y[c]*w,S.z[a]*u+S.z[bb]*v+S.z[c]*w)};
  /* 型紙の辺の向き（+T）が画面で右向きなら 1、左向きなら -1 */const scr=(e,t)=>{const f=G.frameAt(P,e,t),A=w3(f.M.x-f.T.x,f.M.y-f.T.y),B=w3(f.M.x+f.T.x,f.M.y+f.T.y);if(!A||!B)return 1;A.project(camera);B.project(camera);return B.x>=A.x?1:-1};
  const sg=scr(q.e,q.t),o=app.opt,L=[['pos','入れる位置',o.dart3Pos||'here',{here:'クリックした所',left:'クリックした所から左へずらす',right:'クリックした所から右へずらす',both:'左右対称に2本（パーツの中心で反転）'}],['off','ずらす量 (cm)',+o.dart3Off||0],
    ['w',isD?'ダーツ幅 (cm)':'タック幅 (cm)',isD?o.dartW:o.tuckW],['d',isD?'ダーツの長さ (cm)':'縫い止まりまでの長さ (cm)',isD?o.dartD:o.tuckD]];
  if(!isD)L.push(['dir','倒す向き',o.tuck3Dir||'right',{left:'左へ倒す',right:'右へ倒す',none:'倒さない（突き合わせ）'}]);
  const mkOne=(e,t,w,d,dirV)=>{const f=G.frameAt(P,e,t);const r=isD?G.dart(P,e,t,w,d):G.tuck(P,e,t,w,d);if(!r)return null;app.st.seams.push(r);
    /* タックの倒す向き：たたんだ山（2本の線の真ん中）を、倒す側へ幅の分だけ離れた布の上に縫い止める */
    if(!isD)r.fd=dirV?(Math.sign(f.T.x*dirV.x+f.T.y*dirV.y)||1):0;/* 倒す向きは r.fd に持たせる（3Dの縫い止めも記号もここから作る） */
    return{r,f}};
  app.dialog(isD?'ダーツを入れる（3D）':'タックを入れる（3D）',L,v=>{const w=Math.max(.2,v.w),d=Math.max(.5,v.d);if(!(w>0&&d>0))return;
    app.apply(()=>{let t=q.t;const len=G.segLen(P,q.e)||1;if(v.pos==='left'||v.pos==='right')t=Math.max(.05,Math.min(.95,t+(v.pos==='right'?sg:-sg)*Math.max(0,v.off)/len));
      const f0=G.frameAt(P,q.e,t),dirV=isD||v.dir==='none'?null:{x:f0.T.x*sg*(v.dir==='right'?1:-1),y:f0.T.y*sg*(v.dir==='right'?1:-1)};
      const one=mkOne(q.e,t,w,d,dirV);if(!one){$('#help3').textContent='辺が短すぎます';return false}let n=1;
      if(v.pos==='both'){const bb=G.bbox(G.flat(P.pts)),cx=P.ax??bb.cx,mx=2*cx-one.f.M.x,my=one.f.M.y,q2=G.nearestAnchorEdge(P,mx,my);
        if(q2&&q2.d<3&&Math.abs(mx-one.f.M.x)>w){const two=mkOne(q2.e,q2.t,w,d,dirV&&{x:-dirV.x,y:dirV.y});if(two)n=2}}
      app.select({type:'seam',s:one.r.id});app.hint&&app.hint(`${isD?'ダーツ':'タック'}を${n}本入れました（幅 ${w} cm・長さ ${d} cm）`);return true});
    if(!window.__noToast){Object.assign(app.opt,isD?{dartW:w,dartD:d}:{tuckW:w,tuckD:d},{dart3Pos:v.pos,dart3Off:v.off},isD?{}:{tuck3Dir:v.dir});store.set('opt',app.opt)}},{any:1})}
const ndcOf=e=>{const r=canvasRect();ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(ndc,camera)};
stage.addEventListener('pointerdown',e=>{if(app.tool3==='pen3'&&e.button===0&&e.target===canvas&&page==='work'){if(penDown(e)){e.stopPropagation();e.preventDefault()}return}if(e.button!==0||!S||e.target!==canvas||page!=='work')return;if(foldDown(e)){e.stopPropagation();e.preventDefault();return}if(gizDown(e)){e.stopPropagation();e.preventDefault();return}
  if(app.tool3==='btn3'){const h=pick(e);e.stopPropagation();e.preventDefault();if(!h){toast('布の上をクリック');return}trimAt(h.i,null,e.altKey);return}
  if(app.tool3==='gfx3'){/* 3Dでプリントをつかんで動かす */const h=pick(e);if(!h){return}const p=S.pieces[S.pid[h.i]],P=piece(p.pc.id);if(!P){return}const lx=S.PX[h.i],ly=S.PY[h.i];
    const R=(P.prints||[]).slice().reverse().find(r=>{const a=-(r.rot||0)*Math.PI/180,dx=lx-r.x,dy=ly-r.y,u=dx*Math.cos(a)-dy*Math.sin(a),v=dx*Math.sin(a)+dy*Math.cos(a);return Math.abs(u)<=r.w/2+1&&Math.abs(v)<=r.h/2+1});
    e.stopPropagation();e.preventDefault();if(!R){toast('プリントの上をドラッグ');return}app.select({type:'prt',p:P.id,r:R.id});const snap=JSON.stringify(app.st),o={x:R.x-lx,y:R.y-ly};controls.enabled=false;let raf=0,moved=false;
    const mv=ev=>{const h2=pick(ev);if(!h2||S.pieces[S.pid[h2.i]]!==p)return;R.x=+(S.PX[h2.i]+o.x).toFixed(2);R.y=+(S.PY[h2.i]+o.y).toFixed(2);moved=true;if(!raf)raf=requestAnimationFrame(()=>{raf=0;if(p.mesh)p.mesh.material=matFor(P);E.render()})};
    const up=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);controls.enabled=true;if(moved)app.commit(snap,true);app.panel()};addEventListener('pointermove',mv);addEventListener('pointerup',up);return}
  if(app.tool3==='meas3'){const h=pick(e);let pt=null;if(h)pt={i:h.i};else if(bodyMesh){ndcOf(e);const hb=ray.intersectObject(bodyMesh,false)[0];if(hb)pt={p:hb.point.clone()}}if(pt){M3.pts.push(pt);M3.closed=false;m3Draw()}e.stopPropagation();e.preventDefault();return}
  if(app.tool3==='arr'){const h0=pick(e);const P0=app.sel&&app.sel.p&&piece(app.sel.p);if(h0){const p=S.pieces[S.pid[h0.i]];app.select({type:'piece',p:p.pc.id});$('#help3').textContent=`「${p.pc.name}」を選びました。置きたい体の場所をクリック`;e.stopPropagation();e.preventDefault();return}
    {const d=arrPick(e);if(d){if(!P0){toast('先に置きたいパーツをクリック');e.stopPropagation();e.preventDefault();return}arrangeAt(P0,d.userData.hit);e.stopPropagation();e.preventDefault();return}}
    if(P0&&bodyMesh){ndcOf(e);const hb=ray.intersectObject(bodyMesh,false)[0];if(hb){arrangeAt(P0,hb);e.stopPropagation();e.preventDefault();return}}return}
  const h=pick(e);if(!h&&S&&['grab','move3','rot3','scl3'].includes(app.tool3)&&e.button===0&&!e.altKey&&!app.opt.marq3){/* 空白の左ドラッグは画面の移動（範囲選択なし）。動かさずに離したら選択解除 */const x0=e.clientX,y0=e.clientY;const up0=ev=>{removeEventListener('pointerup',up0,true);if(Math.hypot(ev.clientX-x0,ev.clientY-y0)<5&&app.sel&&app.sel.type&&!e.shiftKey)app.select({type:null})};addEventListener('pointerup',up0,true)}
  else if(!h&&S&&['grab','move3','rot3','scl3'].includes(app.tool3)&&e.button===0&&!e.altKey){/* マーベラスと同じ：空白を左ドラッグで範囲選択（Shiftで追加）。クリックだけなら選択解除。視点は右ドラッグで回転・ホイールを押してドラッグで移動 */
    e.stopPropagation();e.preventDefault();controls.enabled=false;const x0=e.clientX,y0=e.clientY,add=e.shiftKey,R=canvasRect();let box=null;
    const mv=ev=>{const w=Math.abs(ev.clientX-x0),hh=Math.abs(ev.clientY-y0);if(!box&&w+hh<5)return;if(!box){box=document.createElement('div');box.className='marq3';document.body.appendChild(box)}box.style.cssText=`left:${Math.min(x0,ev.clientX)}px;top:${Math.min(y0,ev.clientY)}px;width:${w}px;height:${hh}px`};
    const up=ev=>{removeEventListener('pointermove',mv,true);removeEventListener('pointerup',up,true);controls.enabled=true;
      if(!box){if(app.sel&&app.sel.type&&app.sel.type!=='none'&&!add)app.select({type:null});return}box.remove();
      const xa=Math.min(x0,ev.clientX),xb=Math.max(x0,ev.clientX),ya=Math.min(y0,ev.clientY),yb=Math.max(y0,ev.clientY),v=new THREE.Vector3(),hit=[];
      for(const pp of S.pieces){if(pp.pc.hidden||pp.pc.hide3)continue;const st=Math.max(1,Math.floor((pp.end-pp.start)/120));for(let i=pp.start;i<pp.end;i+=st){v.set(S.x[i],S.y[i],S.z[i]).project(camera);if(v.z>1)continue;const sx=R.left+(v.x+1)/2*R.width,sy=R.top+(1-v.y)/2*R.height;if(sx>=xa&&sx<=xb&&sy>=ya&&sy<=yb){hit.push(pp.pc.id);break}}}
      let ids=hit;if(add){const cur=app.sel.type==='piece'?[app.sel.p,...(app.sel.multi||[])]:[];ids=[...new Set([...cur,...hit])]}
      if(ids.length)app.select({type:'piece',p:ids[0],multi:ids.slice(1)});else if(!add)app.select({type:null});if(hit.length)toast(`${ids.length}個のパターンを選びました`)};
    addEventListener('pointermove',mv,true);addEventListener('pointerup',up,true);return}
  if(!h){/* 何もない所をクリック（ドラッグせずに離す）→ 選択を外して光りを消す（マーベラスと同じ） */const x0=e.clientX,y0=e.clientY;const up=ev=>{removeEventListener('pointerup',up,true);if(Math.hypot(ev.clientX-x0,ev.clientY-y0)<5&&app.sel&&app.sel.type&&app.sel.type!=='none')app.select({type:null})};addEventListener('pointerup',up,true);return}const t=app.tool3;e.stopPropagation();e.preventDefault();
  /* 布をクリックしたら、どのツールでもそのパーツを選び直す（光るのはクリックしたパーツだけ） */{const p=S.pieces[S.pid[h.i]];/* シミュレーション中に Q で布を引っ張るときは光らせない（マーベラスと同じ）。動かさずに離した＝クリックのときだけ選んで光らせる */const pull=t==='grab'&&playing&&!e.shiftKey&&p&&!(piece(p.pc.id)||{}).flat3;if(pull){if(hoverPid){hoverPid=null;glow()}const x0=e.clientX,y0=e.clientY,pid=p.pc.id;const upq=ev=>{removeEventListener('pointerup',upq,true);if(Math.hypot(ev.clientX-x0,ev.clientY-y0)<5&&app.sel.p!==pid)app.select({type:'piece',p:pid})};addEventListener('pointerup',upq,true)}else if(p&&app.sel.p!==p.pc.id&&!['sew','msew','tack','dart','tuck'].includes(t)&&(app.sel.type==='piece'||!app.sel.type||app.sel.type==='none'||t==='grab'||t==='pin'))app.select({type:'piece',p:p.pc.id})}
  if(t==='rot3'||t==='scl3'){const p=S.pieces[S.pid[h.i]],P0=p&&piece(p.pc.id);if(!P0)return;const ids=app.sel.type==='piece'?[app.sel.p,...(app.sel.multi||[])]:[];if(e.shiftKey){const L=ids.includes(P0.id)?ids.filter(x=>x!==P0.id):[...ids,P0.id];if(L.length)app.select({type:'piece',p:L[0],multi:L.slice(1)});return}if(!ids.includes(P0.id))app.select({type:'piece',p:P0.id});if(t==='rot3'){gizUpdate();gizDown(e,{k:'rotY',ax:1});$('#help3').textContent='左右にドラッグで横回転（Shiftで15°ずつ）'}return}
  {const p=S.pieces[S.pid[h.i]],P0=p&&piece(p.pc.id);if(P0&&(t==='move3'||(t==='grab'&&(P0.flat3||!playing)))){app.select({type:'piece',p:P0.id});
    /* 布をつかんでパーツごと動かす：画面に平行な面の上でドラッグ（Shift で上下だけ、Ctrl/⌘ で前後だけ） */const n=new THREE.Vector3();camera.getWorldDirection(n);const pl=new THREE.Plane().setFromNormalAndCoplanarPoint(n,h.point);
    pdrag={P:P0,pl,last:h.point.clone(),tot:new THREE.Vector3(),snap:JSON.stringify(app.st),alt:e.altKey};controls.enabled=false;canvas.setPointerCapture(e.pointerId);$('#help3').textContent='ドラッグで移動（Shiftで上下・Ctrlで前後）';return}}
  if(t==='move3'){const p=S.pieces[S.pid[h.i]];app.select({type:'piece',p:p.pc.id});return}
  if(t==='pin'||(t==='grab'&&e.shiftKey)){if(S.pins.has(h.i)){S.pins.delete(h.i);S.w[h.i]=1}else{S.pins.add(h.i);S.w[h.i]=0}updateMeshes();return}
  if(t==='tack'){const p=S.pieces[S.pid[h.i]],pt={p:p.pc.id,x:+S.PX[h.i].toFixed(2),y:+S.PY[h.i].toFixed(2)};
    if(!tackA){tackA=pt;hiObj[1].userData.idx=[h.i];drawHi();$('#help3').textContent='もう1か所クリックで縫い止め（Escで中止）';return}
    const A0=tackA;tackA=null;app.apply(()=>{(app.st.tacks||(app.st.tacks=[])).push({id:G.uid('k'),a:A0,b:pt});return true});$('#help3').textContent=HINTS3.tack;updateHi();return}
  if(t==='iron'){ironing={pt:h.point.clone(),n:h.face?h.face.normal.clone():null};controls.enabled=false;canvas.setPointerCapture(e.pointerId);return}
  if(t==='sew'||t==='msew'||t==='dart'||t==='tuck'){const q=edgeAt(h.i);if(!q)return;
    if(q.d>Math.max(3,S.h*1.6)){$('#help3').textContent='布のふち（端）の近くをクリック';return}
    const side=G.edgeSide(q.P,q.e);
    if(t==='sew'){/* Shift＋クリック：何本でも続けて選ぶ（複数縫製）。1組目を選んだら、Shiftなしのクリックで相手側（2組目）へ。Enter で縫い合わせ */
      if(e.shiftKey||app.multi){if(!app.multi){app.multi={a:app.pending?[app.pending]:[],b:[],stage:'a'};app.pending=null;if(app.multi.a.length&&sameSide(app.multi.a[0],side)){updateHi();return}}
        else if(!e.shiftKey&&app.multi.stage==='a'&&app.multi.a.length&&!app.multi.a.some(x=>sameSide(x,side)))app.multiNext();
        app.multiAdd(side);$('#help3').textContent=$('#hint').textContent;updateHi();return}
      app.sewClick(side,false);updateHi();return}
    if(t==='msew'){app.multiAdd(side);$('#help3').textContent=$('#hint').textContent;updateHi();return}
    dartDlg3(t,q);return}
  grabbing=true;controls.enabled=false;canvas.setPointerCapture(e.pointerId);const n=new THREE.Vector3();camera.getWorldDirection(n);plane.setFromNormalAndCoplanarPoint(n,new THREE.Vector3(S.x[h.i],S.y[h.i],S.z[h.i]));
  S.grab={i:h.i,x:S.x[h.i],y:S.y[h.i],z:S.z[h.i],w0:S.w[h.i]};S.w[h.i]=0;S.settled=false;S.wake=S.t},true);
canvas.addEventListener('pointermove',e=>{pinMouse={x:e.clientX,y:e.clientY};if(S&&S.pins.size)drawPinHot()});canvas.addEventListener('pointerleave',()=>{pinMouse=null;drawPinHot()});
canvas.addEventListener('pointermove',e=>{if(!S||page!=='work')return;if(!e.buttons&&gizHover(e))return;if(!e.buttons){const h=pick(e),pid=h?S.pieces[S.pid[h.i]].pc.id:null,gp=app.tool3==='grab'&&playing?null:pid;/* シミュレーション中の Q はマウスを乗せても光らせない */if(gp!==hoverPid){hoverPid=gp;glow()}let on=pid?'p':'';if(arrG){const d=arrPick(e);if(d!==arrHov)arrHover(d);if(d)on='d'}if(canvas.dataset.on!==on)canvas.dataset.on=on}if(fdrag){foldMove(e);return}if(gdrag){gizMove(e);return}if(pdrag){ndcOf(e);const q=new THREE.Vector3();if(!ray.ray.intersectPlane(pdrag.pl,q))return;const d=q.clone().sub(pdrag.last);if(e.shiftKey){d.x=0;d.z=0}else if(e.ctrlKey||e.metaKey){const f=new THREE.Vector3();camera.getWorldDirection(f);f.y=0;f.normalize();const k=-(e.movementY||0)*.003;d.copy(f.multiplyScalar(k))}pdrag.last.copy(q);pdrag.tot.add(d);move3(pdrag.P,{x:d.x,y:d.y,z:d.z});$('#help3').textContent=`移動 ${app.fmtL(pdrag.tot.length()*100,1)}`;return}
  if(ironing){ndcOf(e);const hit=ray.intersectObjects(S.pieces.flatMap(p=>[p.mesh,p.back]).filter(m=>m&&m.visible),false)[0];ironing.pt=hit?hit.point.clone():null;if(hit&&hit.face)ironing.n=hit.face.normal.clone();return}
  if(grabbing&&S.grab){ndcOf(e);const q=new THREE.Vector3();if(ray.ray.intersectPlane(plane,q)){S.grab.x=q.x;S.grab.y=Math.max(.01,q.y);S.grab.z=q.z}return}
  if(['sew','msew'].includes(app.tool3)&&!e.buttons){const h=pick(e),q=h&&edgeAt(h.i),ns=q&&q.d<=Math.max(3,S.h*1.6)?G.edgeSide(q.P,q.e):null;
    if(JSON.stringify(ns)!==JSON.stringify(hoverSide)){hoverSide=ns;updateHi()}}});
const endGrab=()=>{if(pdrag){const {P,tot,snap}=pdrag,pdragAlt=pdrag.alt;pdrag=null;controls.enabled=true;$('#help3').textContent=HINTS3[app.tool3]||'';if(tot.lengthSq()<1e-8)return;const key=P.flat3?'t3f':'t3';P.arrLast=key;const T=Object.assign({x:0,y:0,z:0,rx:0,ry:0,rz:0},P[key]||{});T.x=+(T.x+tot.x*100).toFixed(2);T.y=+(T.y+tot.y*100).toFixed(2);T.z=+(T.z+tot.z*100).toFixed(2);
  if(pdragAlt){/* Option(Alt)＋ドラッグで複製：元のパーツはそのまま、複製をドラッグ先に置く */const b=G.bbox(G.flat(P.pts)),Q=app.clonePiece(P,b.w+4,0);Q[key]=T;P.rf=(P.rf||0)+1;app.st.pieces.push(Q);app.commit(snap,true);app.select({type:'piece',p:Q.id});toast(`「${P.name}」を複製しました`);return}
  P[key]=T;app.commit(snap,false);return}if(foldUp())return;if(gizUp())return;if(ironing){ironing=null;controls.enabled=true;return}if(!grabbing)return;grabbing=false;controls.enabled=true;if(S&&S.grab){S.w[S.grab.i]=S.pins.has(S.grab.i)?0:1;S.grab=null;S.wake=S.t}};
canvas.addEventListener('pointerup',endGrab);canvas.addEventListener('pointercancel',endGrab);

/* ---------- 3Dの配置：矢印（移動）と輪（回転）・配置点 ---------- */
const pcRange=P=>S&&S.pieces.find(q=>q.pc.id===P.id);
function pcCenter(P){const r=pcRange(P);if(!r)return null;let x=0,y=0,z=0;for(let i=r.start;i<r.end;i++){x+=S.x[i];y+=S.y[i];z+=S.z[i]}const n=r.end-r.start||1;return new THREE.Vector3(x/n,y/n,z/n)}
function move3(P,d){const r=pcRange(P);if(!r)return;const dx=d.x||0,dy=d.y||0,dz=d.z||0;for(let i=r.start;i<r.end;i++){S.x[i]+=dx;S.ox[i]+=dx;S.y[i]=Math.max(.005,S.y[i]+dy);S.oy[i]=Math.max(.005,S.oy[i]+dy);S.z[i]+=dz;S.oz[i]+=dz}S.settled=false;S.wake=S.t;updateMeshes()}
function rot3(P,ax,ang,c){const r=pcRange(P);if(!r)return;c=c||pcCenter(P);const q=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(ax===0?1:0,ax===1?1:0,ax===2?1:0),ang),v=new THREE.Vector3();
  for(let i=r.start;i<r.end;i++){v.set(S.x[i]-c.x,S.y[i]-c.y,S.z[i]-c.z).applyQuaternion(q);S.x[i]=S.ox[i]=c.x+v.x;S.y[i]=S.oy[i]=Math.max(.005,c.y+v.y);S.z[i]=S.oz[i]=c.z+v.z}S.settled=false;S.wake=S.t;updateMeshes()}
const axV=i=>new THREE.Vector3(i===0?1:0,i===1?1:0,i===2?1:0);
const giz=new THREE.Group();giz.visible=false;giz.renderOrder=10;scene.add(giz);
/* マーベラス風ギズモ：赤緑青の矢印（軸移動）＋カメラ側の四分円の弧（回転）＋中央の四角（画面に沿って自由移動）。触れる部分は黄色に光る */
const gizArcs=new THREE.Group();giz.add(gizArcs);const gizHL=0xffd400;let gizHov=null;
const gizSector=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshBasicMaterial({color:0xffd400,transparent:true,opacity:.28,depthTest:false,side:THREE.DoubleSide}));gizSector.renderOrder=9;gizSector.visible=false;scene.add(gizSector);
const gLab=document.createElement('div');gLab.className='m3lab';gLab.style.display='none';stage.appendChild(gLab);
{const AX=[[1,0,0,0xe0303a],[0,1,0,0x34b04a],[0,0,1,0x2f6fe8]],mk=c=>new THREE.MeshBasicMaterial({color:c,depthTest:false,transparent:true,opacity:1,side:THREE.DoubleSide,toneMapped:false});
  const basis=(i)=>{const a=axV(i),u=axV((i+1)%3),v=axV((i+2)%3);return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(u,v,a))};
  AX.forEach(([x,y,z,c],i)=>{const m=mk(c),g=new THREE.Group();m.userData.base=c;
    /* 細い矢印（マーベラスと同じくらい）。つかめる範囲（見えない当たり）は見た目より広く */const sh=new THREE.Mesh(new THREE.CylinderGeometry(.0028,.0028,.25,10),m);sh.position.y=.04+.125;const hd=new THREE.Mesh(new THREE.ConeGeometry(.015,.045,20),m);hd.position.y=.32;
    const hit=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,.33,8),new THREE.MeshBasicMaterial({visible:false}));hit.position.y=.19;g.add(sh,hd,hit);
    g.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(x,y,z));[sh,hd,hit].forEach(o=>{o.userData={k:'mv',ax:i,mat:m};o.renderOrder=11});giz.add(g);
    /* 回転：その軸に垂直な面の四分円（u→v）。カメラ側の象限へ毎フレーム反転する */
    const rm=mk(c);rm.userData.base=c;rm.opacity=.95;const q=basis(i);
    /* 回転：一周の細い輪。つかめる幅は見た目より広い */const ag=new THREE.TorusGeometry(.2,.0028,8,96),hg=new THREE.TorusGeometry(.2,.04,6,64);
    const arc=new THREE.Mesh(ag,rm),ah=new THREE.Mesh(hg,new THREE.MeshBasicMaterial({visible:false}));
    arc.quaternion.copy(q);ah.quaternion.copy(q);arc.userData=ah.userData={k:'rot',ax:i,mat:rm};arc.renderOrder=10;gizArcs.add(arc,ah)});
  const cm=mk(0xf2f2f2);cm.userData.base=0xf2f2f2;cm.opacity=.9;const ctr=new THREE.Mesh(new THREE.CircleGeometry(.018,32),cm),ce=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.CircleGeometry(.018,32)),new THREE.LineBasicMaterial({color:0x222222,depthTest:false}));
  ctr.add(ce);ctr.userData={k:'mvS',mat:cm,bill:1};ctr.renderOrder=12;ce.renderOrder=12;giz.add(ctr);giz.userData.ctr=ctr;
  /* 拡大縮小：軸ごとの線＋先の四角（マーベラスのスケールと同じ見た目）、中央の四角は均等 */const sg=new THREE.Group();giz.add(sg);giz.userData.sg=sg;
  AX.forEach(([x,y,z,c],i)=>{const m=mk(c);m.userData.base=c;const g=new THREE.Group(),ln=new THREE.Mesh(new THREE.CylinderGeometry(.0028,.0028,.22,8),m);ln.position.y=.04+.11;const bx=new THREE.Mesh(new THREE.BoxGeometry(.03,.03,.03),m);bx.position.y=.28;
    const hit=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,.3,8),new THREE.MeshBasicMaterial({visible:false}));hit.position.y=.17;g.add(ln,bx,hit);g.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(x,y,z));[ln,bx,hit].forEach(o=>{o.userData={k:'scl',ax:i,mat:m};o.renderOrder=11});g.userData.ax=i;sg.add(g)});
  {const um=mk(0xf2f2f2);um.userData.base=0xf2f2f2;const ub=new THREE.Mesh(new THREE.BoxGeometry(.05,.05,.05),um);ub.userData={k:'sclU',mat:um};ub.renderOrder=12;sg.add(ub)}}
const GMODE=()=>app.tool3==='rot3'?{rot:1}:app.tool3==='scl3'?{scl:1,sclU:1}:{mvS:1,mv:1,rot:1};
let gdrag=null;
function gizSetHov(o){const u=o&&o.userData.k?o.userData:null;if(gizHov===(u&&u.mat))return;if(gizHov)gizHov.color.setHex(gizHov.userData.base);gizHov=u?u.mat:null;if(gizHov)gizHov.color.setHex(gizHL);canvas.style.cursor=gizHov?'pointer':''}
function gizHover(e){if(!giz.visible||gdrag)return false;ndcOf(e);const pr={mvS:0,sclU:0,mv:1,scl:1,rot:2},GM=GMODE(),h=ray.intersectObjects(giz.children,true).filter(h=>GM[h.object.userData.k]&&h.object.visible!==false).sort((x,y)=>pr[x.object.userData.k]-pr[y.object.userData.k]||x.distance-y.distance)[0];gizSetHov(h&&h.object);return !!h}
/* 3Dで付属品を付ける：布の点 i の型紙上の位置に、今の設定（またはライブラリの設定）で付ける */
function trimAt(i,preset,hole){const p=S.pieces[S.pid[i]],P=p&&piece(p.pc.id);if(!P)return;const o=Object.assign({},app.opt,preset||{}),x=+S.PX[i].toFixed(2),y=+S.PY[i].toFixed(2);
  app.apply(()=>{const B={id:G.uid('b'),x,y,d:o.btnD||1.15,kind:o.btnKind||'button',shape:o.btnShape||'round',holes:+(o.btnHoles??4),mat:o.btnMat||undefined};(P.buttons||(P.buttons=[])).push(B);
    /* Alt：向かい側（左右対称のパーツ）の同じ高さにボタンホール */if(hole){const Q=app.st.pieces.find(q=>q!==P&&(q.link===P.id||P.link===q.id||q.name.replace(/[左右前後]/g,'')===P.name.replace(/[左右前後]/g,'')&&q.name!==P.name));if(Q){const b=G.bbox(G.flat(Q.pts));(Q.buttons||(Q.buttons=[])).push(PS.buttons.make(true,b.x0+b.x1-x,y,{bd:B.d}))}else setTimeout(()=>toast('向かい側にパーツがないので、ボタンホールは付けていません'),1900)}
    app.select({type:'btn',p:P.id,b:B.id});return true});toast(`「${P.name}」に${BKIND[o.btnKind||'button']||'ボタン'}を付けました（2Dにも印が付いています）`)}
const trimPal=document.createElement('div');trimPal.className='trimPal';trimPal.style.display='none';stage.appendChild(trimPal);
trimPal.innerHTML='<b>付属品ライブラリ</b><small>布の上へドラッグ</small><div>'+BLIB.map(([n],i)=>`<span draggable="true" data-ti="${i}" title="ドラッグで布に置く・クリックで選んでから布をクリックでも可">${esc(n)}</span>`).join('')+'</div>';
trimPal.addEventListener('pointerdown',e=>e.stopPropagation());
trimPal.addEventListener('click',e=>{const t=e.target.closest('[data-ti]');if(!t)return;const L=BLIB[+t.dataset.ti];Object.assign(app.opt,L[1]);store.set('opt',app.opt);trimPal.querySelectorAll('[data-ti]').forEach(x=>x.classList.toggle('on',x===t));toast(`「${L[0]}」を付けます。布の上をクリック`)});
trimPal.addEventListener('dragstart',e=>{const t=e.target.closest('[data-ti]');if(!t)return;e.dataTransfer.setData('text/x-ps-trim',t.dataset.ti);e.dataTransfer.effectAllowed='copy'});
canvas.addEventListener('dragover',e=>{if([...e.dataTransfer.types].includes('text/x-ps-trim')){e.preventDefault();e.dataTransfer.dropEffect='copy'}});
canvas.addEventListener('drop',e=>{const ti=e.dataTransfer.getData('text/x-ps-trim');if(ti==='')return;e.preventDefault();const h=pick(e);if(!h){toast('布の上に落としてください');return}trimAt(h.i,BLIB[+ti][1])});
app._trimAt=(i,k)=>trimAt(i,BLIB[k]&&BLIB[k][1]);
/* 2Dの型紙の上に落としても置ける */setTimeout(()=>{const sv=document.getElementById('svg');if(!sv)return;sv.addEventListener('dragover',e=>{if([...e.dataTransfer.types].includes('text/x-ps-trim')){e.preventDefault();e.dataTransfer.dropEffect='copy'}});
  sv.addEventListener('drop',e=>{const ti=e.dataTransfer.getData('text/x-ps-trim');if(ti==='')return;e.preventDefault();const q=E.toSvg?E.toSvg(e):null;if(!q)return;const P=app.st.pieces.slice().reverse().find(P=>!P.hidden&&G.inside(G.flat(P.pts),q.x-P.ox,q.y-P.oy));if(!P){toast('型紙の中に落としてください');return}const o=BLIB[+ti][1];
    app.apply(()=>{const B={id:G.uid('b'),x:+(q.x-P.ox).toFixed(2),y:+(q.y-P.oy).toFixed(2),d:o.btnD||1.15,kind:o.btnKind||'button',shape:o.btnShape||'round',holes:+(o.btnHoles??4),mat:o.btnMat||undefined};(P.buttons||(P.buttons=[])).push(B);app.select({type:'btn',p:P.id,b:B.id});return true})})},0);
function gizUpdate(){try{poseGizUpdate();arrSize()}catch(e){}const P=app.sel&&app.sel.p&&piece(app.sel.p),on=page==='work'&&(['move3','rot3','scl3'].includes(app.tool3)||(app.tool3==='grab'&&!playing&&app.opt.giz3!==false))&&app.sel.type==='piece'&&P&&S&&pcRange(P);giz.visible=!!on;if(!on){gizSector.visible=false;gLab.style.display='none';if(gizHov)gizSetHov(null);return}
  {const GM=GMODE();giz.traverse(o=>{const k=o.userData&&o.userData.k;if(k&&o.material&&o.material.visible!==false)o.visible=!!GM[k]});giz.userData.ctr.visible=!!GM.mvS;giz.userData.sg.visible=!!GM.scl;}
  const c=selCenter3();if(!gdrag)giz.position.copy(c);
  if(app.tool3==='scl3'){const sg=giz.userData.sg;if(app.opt.scl3w!=='world'&&!gdrag){const F=pcFrame(P);if(F){sg.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(F.ex,F.ey,F.n))}}else if(app.opt.scl3w==='world')sg.quaternion.identity();sg.children.forEach(g=>{if(g.userData.ax===2)g.visible=app.opt.scl3w==='world'})}
  /* 画面上でいつも同じ大きさ（マーベラスと同じ） */
  const d=camera.position.distanceTo(giz.position),k=d*Math.tan((camera.fov||45)*Math.PI/360)/.5;giz.scale.setScalar(k*(app.opt.gizSz||.4));
  const v=camera.position.clone().sub(giz.position);if(!gdrag)gizArcs.scale.set(v.x<0?-1:1,v.y<0?-1:1,v.z<0?-1:1);giz.userData.ctr.quaternion.copy(camera.quaternion);
  if(gdrag&&gdrag.u.k==='rot'){const a=gdrag.u.ax,ang=gdrag.tot,n=48,R=.2*k,pos=[gdrag.c.x,gdrag.c.y,gdrag.c.z],v0=gdrag.q0.clone().sub(gdrag.c).normalize(),ax=axV(a);
    for(let j=0;j<=n;j++){const w=v0.clone().applyAxisAngle(ax,ang*j/n).multiplyScalar(R).add(gdrag.c);pos.push(w.x,w.y,w.z)}const idx=[];for(let j=1;j<=n;j++)idx.push(0,j,j+1);
    gizSector.geometry.dispose();gizSector.geometry=new THREE.BufferGeometry();gizSector.geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));gizSector.geometry.setIndex(idx);gizSector.material.color.setHex([0xe0303a,0x34b04a,0x2f6fe8][a]);gizSector.visible=true}else gizSector.visible=false;
  if(gdrag){const p=giz.position.clone().project(camera),r=canvasRect(),sr=stage.getBoundingClientRect();gLab.style.display='';gLab.style.left=(r.left-sr.left+(p.x*.5+.5)*r.width+28)+'px';gLab.style.top=(r.top-sr.top+(-p.y*.5+.5)*r.height-34)+'px';
    const u=gdrag.u;gLab.innerHTML=u.k==='rotY'?`<b>Y</b> ${(gdrag.tot*180/Math.PI).toFixed(1)}°`:u.k==='scl'||u.k==='sclU'?`<b>${gdrag.uni?'均等':'XYZ'[u.ax]}</b> ${((gdrag.f||1)*100).toFixed(0)}%`:u.k==='rot'?`<b>${'XYZ'[u.ax]}</b> ${(gdrag.tot*180/Math.PI).toFixed(1)}°`:u.k==='mv'?`<b>${'XYZ'[u.ax]}</b> ${app.fmtL(gdrag.tot*100,1)}`:`${app.fmtL(gdrag.tv.length()*100,1)}`}else gLab.style.display='none'}
/* ---------- 折り角度ハンドル：内部線を選ぶと 3D の折れ目にハンドルが出て、上下ドラッグで角度を変える ---------- */
const foldH=new THREE.Group(),fhMat=new THREE.MeshBasicMaterial({color:0xff7a00,depthTest:false,transparent:true,toneMapped:false});foldH.renderOrder=14;foldH.visible=false;scene.add(foldH);
{const s=new THREE.Mesh(new THREE.SphereGeometry(.012,16,12),fhMat);s.userData.fh=1;s.renderOrder=14;foldH.add(s);const t=new THREE.Mesh(new THREE.TorusGeometry(.024,.003,8,32,Math.PI*1.5),fhMat);t.renderOrder=14;foldH.add(t)}
const fLab=document.createElement('div');fLab.className='m3lab';fLab.style.display='none';stage.appendChild(fLab);let fdrag=null,fCache=null;
function foldTarget(){const s=app.sel;if(page!=='work'||!S||!s||s.type!=='line')return null;const P=piece(s.p),L=P&&(P.lines||[]).find(l=>l.id===s.l);if(!L||L.no3d||!S.foldRec||!S.foldRec[L.id])return null;const p=S.pieces.find(q=>q.pc.id===P.id);if(!p)return null;
  const key=L.id+':'+S.n+':'+L.a.x+','+L.a.y+','+L.b.x+','+L.b.y;if(!fCache||fCache.key!==key){const mx=(L.a.x+L.b.x)/2,my=(L.a.y+L.b.y)/2;let bi=-1,bd=1e9;for(let i=p.start;i<p.end;i++){const d=(S.PX[i]-mx)**2+(S.PY[i]-my)**2;if(d<bd){bd=d;bi=i}}fCache={key,i:bi}}return{P,L,i:fCache.i}}
function foldUpdate(){const T=foldTarget();foldH.visible=!!T;if(!T){fLab.style.display='none';return}const i=T.i;foldH.position.set(S.x[i],S.y[i],S.z[i]);foldH.quaternion.copy(camera.quaternion);foldH.scale.setScalar(Math.max(.5,camera.position.distanceTo(foldH.position)/3));
  const v=foldH.position.clone().project(camera),r=canvasRect(),sr=stage.getBoundingClientRect();fLab.style.display='';fLab.style.left=(r.left-sr.left+(v.x*.5+.5)*r.width+18)+'px';fLab.style.top=(r.top-sr.top+(-v.y*.5+.5)*r.height-10)+'px';
  const d=fdrag?fdrag.deg:(T.L.fold||0);fLab.textContent=`折り ${d}°`+(fdrag?'':'（上下にドラッグ）')}
function foldDown(e){if(!foldH.visible)return false;ndcOf(e);const hit=ray.intersectObjects(foldH.children,false).find(h=>h.object.userData.fh);if(!hit)return false;const T=foldTarget();if(!T)return false;
  fdrag={L:T.L,y0:e.clientY,d0:T.L.fold||0,deg:T.L.fold||0,snap:JSON.stringify(app.st)};controls.enabled=false;canvas.setPointerCapture(e.pointerId);if(!playing)togglePlay();return true}
function foldMove(e){if(!fdrag)return;let d=fdrag.d0+(fdrag.y0-e.clientY)*.75;d=e.shiftKey?Math.round(d):Math.round(d/5)*5;d=Math.max(-180,Math.min(180,d));if(d===fdrag.deg)return;fdrag.deg=d;C.setFold(S,fdrag.L.id,d,fdrag.L.foldK);foldUpdate()}
function foldUp(){if(!fdrag)return false;const {L,deg,d0,snap}=fdrag;fdrag=null;controls.enabled=true;if(deg!==d0){if(deg)L.fold=deg;else delete L.fold;app.commit(snap,false)}return true}
app._fold={foldTarget,foldH};
/* 画面上のピクセル位置（軸ドラッグ・回転は画面の動きで計算するので、軸がカメラの方を向いていても暴れない） */
function scr(v){const r=canvasRect(),p=v.clone().project(camera);return new THREE.Vector2(r.left+(p.x*.5+.5)*r.width,r.top+(-p.y*.5+.5)*r.height)}
/* 選んでいるパーツ（複数選択も）と、その中心 */
function selPs3(){const s=app.sel;if(!s||s.type!=='piece')return[];return[s.p,...(s.multi||[])].map(piece).filter(P=>P&&pcRange(P))}
function selCenter3(){const L=selPs3();if(!L.length)return new THREE.Vector3();const c=new THREE.Vector3();for(const P of L)c.add(pcCenter(P));return c.multiplyScalar(1/L.length)}
/* パーツの向き：型紙の横(ex)・縦(ey)が3Dでどちらを向いているか（最小二乗で求める）と面の向き(n) */
function pcFrame(P){const r=pcRange(P);if(!r)return null;const n=r.end-r.start;if(n<3)return null;let mx=0,my=0;const c=pcCenter(P);for(let i=r.start;i<r.end;i++){mx+=S.PX[i];my+=S.PY[i]}mx/=n;my/=n;
  const ex=new THREE.Vector3(),ey=new THREE.Vector3();let sxx=0,syy=0;const st=Math.max(1,Math.floor(n/400));for(let i=r.start;i<r.end;i+=st){const dx=S.PX[i]-mx,dy=S.PY[i]-my,px=S.x[i]-c.x,py=S.y[i]-c.y,pz=S.z[i]-c.z;ex.x+=dx*px;ex.y+=dx*py;ex.z+=dx*pz;ey.x+=dy*px;ey.y+=dy*py;ey.z+=dy*pz;sxx+=dx*dx;syy+=dy*dy}
  if(ex.lengthSq()<1e-12||ey.lengthSq()<1e-12)return null;ex.normalize();ey.normalize();const nn=new THREE.Vector3().crossVectors(ex,ey).normalize();ey.crossVectors(nn,ex).normalize();return{ex,ey,n:nn,c}}
/* 面の向き（体から外向き） */
function pcNormal(P){const r=pcRange(P);if(!r)return null;const pn=new THREE.Vector3(),a=new THREE.Vector3(),b=new THREE.Vector3(),tr=r.tris||[];for(let k=0;k<tr.length;k+=3){const i0=r.start+tr[k],i1=r.start+tr[k+1],i2=r.start+tr[k+2];a.set(S.x[i1]-S.x[i0],S.y[i1]-S.y[i0],S.z[i1]-S.z[i0]);b.set(S.x[i2]-S.x[i0],S.y[i2]-S.y[i0],S.z[i2]-S.z[i0]);pn.add(a.cross(b))}
  if(pn.lengthSq()<1e-12)return null;pn.normalize();const c=pcCenter(P),out=c.clone().setY(0);if(out.lengthSq()>1e-8&&pn.dot(out)<0)pn.negate();return pn}
/* 体の一番近い表面（パーツの中心から体の軸へ向けて当てる） */
function bodyHitNear(c){if(!bodyMesh)return null;const rc=new THREE.Raycaster(),o=c.clone(),d=new THREE.Vector3(-c.x,0,-c.z);if(d.lengthSq()<1e-8)return null;d.normalize();o.addScaledVector(d,-2);rc.set(o,d);const h=rc.intersectObject(bodyMesh,false)[0];if(!h)return null;return{point:h.point.clone(),n:h.face.normal.clone().transformDirection(bodyMesh.matrixWorld).normalize()}}
/* 移動・回転のあと、t3（最後に手で置いた位置）を書きかえる。c は回した中心 */
function t3Add(P,dv,ax,ang,c){const key=P.flat3?'t3f':'t3',T=Object.assign({x:0,y:0,z:0,rx:0,ry:0,rz:0},P[key]||{});
  if(dv)for(const k of 'xyz')T[k]=+((T[k]||0)+dv[k]*100).toFixed(2);
  if(ang){const k='r'+'xyz'[ax];T[k]=+(((T[k]||0)+ang*180/Math.PI+540)%360-180).toFixed(1)}
  P[key]=T;P.arrLast=key}
function gizDown(e,force){if(!giz.visible&&!force)return false;ndcOf(e);let hit;
  if(force)hit={object:{userData:force},point:selCenter3()};else{const GM=GMODE(),hs=ray.intersectObjects(giz.children,true).filter(h=>GM[h.object.userData.k]&&h.object.visible!==false&&(!h.object.parent||h.object.parent.visible!==false)&&(h.object.userData.k!=='scl'&&h.object.userData.k!=='sclU'||giz.userData.sg.visible));if(!hs.length)return false;
  /* 中央の四角 → 矢印 → 弧 の順で優先（重なっていても狙ったものをつかめる） */const pr={mvS:0,sclU:0,mv:1,scl:1,rot:2};hit=hs.sort((x,y)=>pr[x.object.userData.k]-pr[y.object.userData.k]||x.distance-y.distance)[0]}
  const Ps=selPs3();if(!Ps.length)return false;const P=Ps[0],u=hit.object.userData,c=selCenter3(),n=new THREE.Vector3();camera.getWorldDirection(n);const pl=new THREE.Plane().setFromNormalAndCoplanarPoint(n,c);
  const q0=new THREE.Vector3();if(!ray.ray.intersectPlane(pl,q0))return false;const m0=new THREE.Vector2(e.clientX,e.clientY),c2=scr(c);
  const g={P,Ps,cs:Ps.map(pcCenter),u,c,pl,q0,last:q0.clone(),m0,tot:0,tv:new THREE.Vector3(),snap:JSON.stringify(app.st),dup:e.altKey&&!force};
  if(u.k==='mv'){const L=.2*giz.scale.x,a2=scr(c.clone().addScaledVector(axV(u.ax),L)).sub(c2);g.a2=a2.lengthSq()>4?a2:null;g.L=L}
  if(u.k==='scl'||u.k==='sclU'){const sg=giz.userData.sg,L=.28*giz.scale.x;g.Fr=pcFrame(P);g.wld=app.opt.scl3w==='world';g.dir=u.k==='scl'?axV(u.ax).applyQuaternion(sg.quaternion).normalize():null;
    const dir2=g.dir||new THREE.Vector3(1,1,0).normalize().applyQuaternion(camera.quaternion),a2=scr(c.clone().addScaledVector(dir2,L)).sub(c2);g.a2=a2.lengthSq()>4?a2:new THREE.Vector2(60,-60);g.L=L;g.f=1;g.fu=1;
    if(app.opt.scl3p==='k'&&g.Fr&&Ps.length===1){const b=G.bbox(G.flat(P.pts)),r=pcRange(P);let mx=0,my=0;for(let i=r.start;i<r.end;i++){mx+=S.PX[i];my+=S.PY[i]}const n0=r.end-r.start;mx/=n0;my/=n0;g.c=g.Fr.c.clone().addScaledVector(g.Fr.ex,(b.x0-mx)/100).addScaledVector(g.Fr.ey,(b.y0-my)/100);g.piv2={x:b.x0,y:b.y0}}
    g.orig=Ps.map(Q=>{const r=pcRange(Q);return{r,x:S.x.slice(r.start,r.end),y:S.y.slice(r.start,r.end),z:S.z.slice(r.start,r.end)}})}
  if(u.k==='rot'){const a=axV(u.ax),hp=hit.point.clone(),r=hp.clone().sub(c);r.addScaledVector(a,-r.dot(a));if(r.lengthSq()<1e-10)r.copy(axV((u.ax+1)%3));g.q0=c.clone().add(r);
    const t=new THREE.Vector3().crossVectors(a,r).normalize().multiplyScalar(r.length()),t2=scr(g.q0.clone().add(t)).sub(scr(g.q0));g.t2=t2.lengthSq()>4?t2:new THREE.Vector2(1,0).multiplyScalar(60)}
  if(u.k==='mvS'&&app.opt.surf3&&bodyMesh){g.face=P.flat3?null:pcNormal(P)}
  gdrag=g;if(g.dup)$('#help3').textContent='Alt：離すと複製します';controls.enabled=false;canvas.setPointerCapture(e.pointerId);return true}
const each3=(g,fn)=>g.Ps.forEach((Q,i)=>fn(Q,i));
function rotAll(g,ax,ang){each3(g,Q=>rot3(Q,ax,ang,g.c))}
function gizMove(e){if(!gdrag)return;ndcOf(e);const g=gdrag,{u,c}=g,dm=new THREE.Vector2(e.clientX,e.clientY).sub(g.m0);
  if(u.k==='mvS'){const q=new THREE.Vector3();if(!ray.ray.intersectPlane(g.pl,q))return;
    if(app.opt.surf3&&bodyMesh&&!g.P.flat3){/* 表面に沿って：体の表面の上をすべらせる（体との間を3.5cm保ち、体の方を向く） */const hb=ray.intersectObject(bodyMesh,false)[0];if(hb){const n=hb.face.normal.clone().transformDirection(bodyMesh.matrixWorld);n.y=0;if(n.lengthSq()>1e-6){n.normalize();const tgt=hb.point.clone().addScaledVector(n,.035),cur=c.clone().add(g.tv),d=tgt.sub(cur);if(d.lengthSq()>1e-10){each3(g,Q=>move3(Q,d));g.tv.add(d);g.tot=g.tv.length();giz.position.copy(c.clone().add(g.tv))}
      if(g.face){const pn=g.face.clone();pn.y=0;if(pn.lengthSq()>1e-6){pn.normalize();const ang=Math.atan2(pn.clone().cross(n).y,pn.dot(n));if(Math.abs(ang)>.003){const cc=c.clone().add(g.tv);each3(g,Q=>rot3(Q,1,ang,cc));g.face.applyAxisAngle(axV(1),ang);g.ry=(g.ry||0)+ang}}}}}
      $('#help3').textContent='表面に沿って移動中（体の方を向いたまま）';return}
    let d=q.clone().sub(g.last);g.last.copy(q);
    if(e.shiftKey){/* Shift：一番大きく動いた軸だけ（イラレ・マーベラスと同じ軸固定） */const want=g.tv.clone().add(d),ab=[Math.abs(want.x),Math.abs(want.y),Math.abs(want.z)],k=ab.indexOf(Math.max(...ab)),lock=new THREE.Vector3();lock.setComponent(k,want.getComponent(k));d=lock.sub(g.tv)}
    if(c.y+g.tv.y+d.y<.005)d.y=.005-c.y-g.tv.y;if(!d.lengthSq())return;g.tv.add(d);g.tot=g.tv.length();each3(g,Q=>move3(Q,d));giz.position.add(d)}
  else if(u.k==='mv'){if(!g.a2)return;const a=axV(u.ax);let want=dm.dot(g.a2)/g.a2.lengthSq()*g.L;if(e.shiftKey)want=Math.round(want*100)/100;const d=want-g.tot;if(!d)return;g.tot=want;each3(g,Q=>move3(Q,{x:a.x*d,y:a.y*d,z:a.z*d}));giz.position.addScaledVector(a,d)}
  else if(u.k==='rotY'){let want=dm.x*.012;if(e.shiftKey){const st=Math.PI/12;want=Math.round(want/st)*st}const ang=want-g.tot;if(!ang)return;g.tot=want;rotAll(g,1,ang)}
  else if(u.k==='scl'||u.k==='sclU'){let f=1+dm.dot(g.a2)/g.a2.lengthSq();if(Math.abs(f)<.05)f=f<0?-.05:.05;if(!e.altKey)f=Math.round(f*100)/100;g.f=f;g.uni=u.k==='sclU'||e.shiftKey||!!app.opt.scl3u;
    g.orig.forEach(o=>{const r=o.r;for(let i=r.start,j=0;i<r.end;i++,j++){let px=o.x[j]-c.x,py=o.y[j]-c.y,pz=o.z[j]-c.z;
      if(g.uni&&g.Fr){const F=g.Fr,a=px*F.ex.x+py*F.ex.y+pz*F.ex.z,b=px*F.ey.x+py*F.ey.y+pz*F.ey.z;px+=(f-1)*(a*F.ex.x+b*F.ey.x);py+=(f-1)*(a*F.ex.y+b*F.ey.y);pz+=(f-1)*(a*F.ex.z+b*F.ey.z)}
      else if(g.dir){const a=px*g.dir.x+py*g.dir.y+pz*g.dir.z;px+=(f-1)*a*g.dir.x;py+=(f-1)*a*g.dir.y;pz+=(f-1)*a*g.dir.z}
      S.x[i]=S.ox[i]=c.x+px;S.y[i]=S.oy[i]=Math.max(.005,c.y+py);S.z[i]=S.oz[i]=c.z+pz}});S.settled=false;S.wake=S.t;updateMeshes();g.tot=Math.abs(f-1)>1e-4?1:0}
  else{/* 弧をつかんだ所の接線方向へ動かした分だけ回す（半径ぶん動かすと約57°） */let want=dm.dot(g.t2)/g.t2.lengthSq();if(e.shiftKey){const st=Math.PI/12;want=Math.round(want/st)*st}const ang=want-g.tot;if(!ang)return;g.tot=want;rotAll(g,u.ax,ang)}
  $('#help3').textContent=u.k==='mvS'?'ドラッグで移動（Shiftで1方向・矢印で軸ごと・弧で回転）':u.k==='mv'?`移動 ${app.fmtL(g.tot*100,1)}（Shiftで1cmずつ）`:u.k==='scl'||u.k==='sclU'?`${g.uni?'均等に':'XYZ'[u.ax]+' だけ'} ${(g.f*100).toFixed(0)}%${g.f<0?'（反転）':''}（Shiftで均等・Altで細かく）`:`回転 ${(g.tot*180/Math.PI).toFixed(1)}°（Shiftで15°ずつ）`}
/* 3Dの拡大縮小を型紙に入れる（横・縦の倍率に直す） */
function scl3Apply(Ps,Fr,dir,f,uni,piv){for(const P of Ps){const F=Ps.length===1?Fr:pcFrame(P)||Fr;let sx=f,sy=f;if(!uni&&dir&&F){const wx=dir.dot(F.ex)**2,wy=dir.dot(F.ey)**2;sx=wx>.02?Math.sign(f)**(wx>.5?1:0)*Math.abs(f)**wx:1;sy=wy>.02?Math.sign(f)**(wy>.5?1:0)*Math.abs(f)**wy:1}
  const b=G.bbox(G.flat(P.pts)),o=JSON.parse(JSON.stringify(P));E.scalePiece(P,o,piv||{x:b.cx,y:b.cy},Math.abs(sx),Math.abs(sy));
  const C3=P.sc3||{x:1,y:1};C3.x=+(C3.x*sx).toFixed(4);C3.y=+(C3.y*sy).toFixed(4);P.sc3=C3;if(Math.abs(C3.x-1)<1e-4&&Math.abs(C3.y-1)<1e-4)delete P.sc3;
  if(sx<0||sy<0){const s0=app.sel;app.sel={type:'piece',p:P.id};const oc=app.commit;app.commit=()=>{};try{run(sx<0?'mirror':'flipv')}finally{app.commit=oc;app.sel=s0}}
  P.rf=(P.rf||0)+1}}
app.scl3Apply=scl3Apply;
function gizUp(){if(!gdrag)return false;const g=gdrag,{P,Ps,u,tot,snap,dup,c}=g;gdrag=null;gizSector.visible=false;gLab.style.display='none';controls.enabled=true;$('#help3').textContent=HINTS3[app.tool3]||HINTS3.move3;if(!tot)return true;
  if(u.k==='scl'||u.k==='sclU'){/* 3Dの見た目を元に戻してから型紙を拡大縮小 → 着せ直し（シミュレーションも自動で更新） */g.orig.forEach(o=>{const r=o.r;S.x.set(o.x,r.start);S.ox.set(o.x,r.start);S.y.set(o.y,r.start);S.oy.set(o.y,r.start);S.z.set(o.z,r.start);S.oz.set(o.z,r.start)});
    if(Math.abs(g.f-1)<1e-3)return true;scl3Apply(Ps,g.Fr,g.dir,g.f,g.uni,g.piv2);app.commit(snap,true);toast(`${g.uni?'均等に':''}${(g.f*100).toFixed(0)}%${g.f<0?'（反転）':''}にしました。型紙も同じ大きさです`);return true}
  const ax=u.k==='rotY'?1:u.ax,isRot=u.k==='rot'||u.k==='rotY';
  if(dup){/* Alt：元は戻して、動かした位置に複製を置く */if(u.k==='mvS')each3(g,Q=>move3(Q,g.tv.clone().negate()));else if(u.k==='mv'){const a=axV(u.ax);each3(g,Q=>move3(Q,{x:-a.x*tot,y:-a.y*tot,z:-a.z*tot}))}else rotAll(g,ax,-tot);
    const ids=[];for(const Q0 of Ps){const T=Object.assign({},(Q0.flat3?Q0.t3f:Q0.t3)||{}),b=G.bbox(G.flat(Q0.pts)),Q=app.clonePiece(Q0,b.w+5,0);delete Q.link;delete Q.lsame;delete Q.conn;const tmp={t3:T,flat3:Q0.flat3,t3f:T};
      if(isRot){const v=g.cs[Ps.indexOf(Q0)].clone().sub(c).applyAxisAngle(axV(ax),tot).add(c).sub(g.cs[Ps.indexOf(Q0)]);t3Add(tmp,v,ax,tot)}else t3Add(tmp,u.k==='mvS'?g.tv:axV(u.ax).multiplyScalar(tot));Q.t3=tmp.flat3?Q0.t3:tmp.t3;if(tmp.flat3)Q.t3f=tmp.t3f;app.st.pieces.push(Q);ids.push(Q.id)}
    app.sel={type:'piece',p:ids[0],multi:ids.slice(1)};app.commit(snap,true);toast(Ps.length>1?`${Ps.length}個を複製しました`:`「${P.name}」を複製しました`);return true}
  Ps.forEach((Q,i)=>{if(isRot){const v=g.cs[i].clone().sub(c).applyAxisAngle(axV(ax),tot).add(c).sub(g.cs[i]);t3Add(Q,v,ax,tot)}else if(u.k==='mvS'){t3Add(Q,g.tv);if(g.ry)t3Add(Q,null,1,g.ry)}else t3Add(Q,axV(u.ax).multiplyScalar(tot))});
  if(app.opt.par3&&!isRot)Ps.forEach(Q=>faceBody(Q));
  app.commit(snap,false);return true}
/* ---- 3D移動・回転・拡大縮小の右クリック／数値入力 ---- */
const ids3=()=>selPs3();
/* 元の位置：最後に手で置いた位置（t3）へ置き直す。シミュで動いた分だけ戻る */
app.reset3=()=>{const L=ids3();if(!L.length)return;app.apply(()=>{for(const P of L)P.rf=(P.rf||0)+1;return true});toast(L.length>1?`${L.length}個を最後に置いた位置へ戻しました`:`「${L[0].name}」を最後に置いた位置へ戻しました`)};
app.to2D3=()=>{const L=ids3();if(!L.length)return;app.apply(()=>{for(const P of L){delete P.shift;delete P.ax;delete P.p3;delete P.r3;delete P.t3;P.rf=(P.rf||0)+1}return true});toast('2Dの型紙の並びをもとに置き直しました')};
app.rot3Step=(deg,ax)=>{const L=ids3();if(!L.length)return;ax=ax??1;const snap=JSON.stringify(app.st),g={Ps:L,c:selCenter3(),cs:L.map(pcCenter)},ang=deg*Math.PI/180;rotAll(g,ax,ang);L.forEach((Q,i)=>{const v=g.cs[i].clone().sub(g.c).applyAxisAngle(axV(ax),ang).add(g.c).sub(g.cs[i]);t3Add(Q,v,ax,ang)});app.commit(snap,false)};
app.side3=dir=>{const L=ids3();if(!L.length||!bodyMesh)return;const bb=new THREE.Box3().setFromObject(bodyMesh),A={front:0,back:180,left:90,right:-90}[dir]*Math.PI/180,rc=new THREE.Raycaster();
  for(const P of L){if(P.flat3)continue;const c=pcCenter(P),y=Math.max(bb.min.y+.05,Math.min(bb.max.y-.05,c.y));rc.set(new THREE.Vector3(Math.sin(A)*2,y,Math.cos(A)*2),new THREE.Vector3(-Math.sin(A),0,-Math.cos(A)));const h=rc.intersectObject(bodyMesh,false)[0];if(h)arrangeAt(P,h)}};
app.align3=()=>{const L=ids3();if(!L.length)return;const snap=JSON.stringify(app.st);let n=0;for(const P of L)if(faceBody(P,true))n++;if(n){app.commit(snap,false);toast('体の表面の向きに合わせました')}else toast('体が見つからないので合わせられません')};
/* 数値入力（プレビュー付き）：閉じたら（キャンセルでも）布を置き直す */
function dlg3(title,fields,cb){app.dialog(title,fields,v=>{cb(v);scheduleRebuild()},{any:true});const d=[...document.querySelectorAll('.dlg')].pop();if(d){const mo=new MutationObserver(()=>{if(!d.isConnected){mo.disconnect();scheduleRebuild()}});mo.observe(document.body,{childList:true})}}
app.num3=kind=>{const L=ids3();if(!L.length){toast('先にパーツを選んでください');return}const P=L[0],key=P.flat3?'t3f':'t3',T=Object.assign({x:0,y:0,z:0,rx:0,ry:0,rz:0},P[key]||{}),multi=L.length>1;
  if(kind==='mv')return dlg3(multi?`まとめて移動（${L.length}個・相対）`:'3Dの位置',multi?[['x','左右 (cm)',0],['y','上下 (cm)',0],['z','前後 (cm)',0]]:[['x','左右 X (cm)',T.x],['y','上下 Y (cm)',T.y],['z','前後 Z (cm)',T.z],['rel','入れ方','',{'':'この位置にする','1':'今の位置から動かす'}]],v=>{app.apply(()=>{for(const Q of L){const k=Q.flat3?'t3f':'t3',U=Object.assign({x:0,y:0,z:0,rx:0,ry:0,rz:0},Q[k]||{});for(const a of 'xyz')U[a]=+((multi||v.rel?(U[a]||0)+v[a]:v[a])).toFixed(2);Q[k]=U;Q.arrLast=k}return true})});
  if(kind==='rot')return dlg3(multi?`まとめて回転（${L.length}個・相対）`:'3Dの角度（°）',multi?[['rx','X 軸 (°)',0],['ry','Y 軸 (°)',0],['rz','Z 軸 (°)',0]]:[['rx','X 軸 (°)',T.rx],['ry','Y 軸 (°)',T.ry],['rz','Z 軸 (°)',T.rz],['rel','入れ方','',{'':'この角度にする','1':'今の角度から回す'}]],v=>{app.apply(()=>{for(const Q of L){const k=Q.flat3?'t3f':'t3',U=Object.assign({x:0,y:0,z:0,rx:0,ry:0,rz:0},Q[k]||{});for(const a of ['rx','ry','rz'])U[a]=+(((multi||v.rel?(U[a]||0)+v[a]:v[a])+540)%360-180).toFixed(1);Q[k]=U;Q.arrLast=k}return true})});
  if(kind==='scl')return app.dialog(`3Dで拡大縮小（${L.length>1?L.length+'個・':''}型紙も同じ倍率）`,[['sx','横 (%)',100],['sy','縦 (%)',100],['uni','縦横','1',{'1':'同じにする（横の値）','':'別々'}]],v=>{const sx=v.sx/100,sy=v.uni?sx:v.sy/100;if(!sx||!sy)return;app.apply(()=>{for(const Q of L){const b=G.bbox(G.flat(Q.pts)),o=JSON.parse(JSON.stringify(Q));E.scalePiece(Q,o,app.opt.scl3p==='k'?{x:b.x0,y:b.y0}:{x:b.cx,y:b.cy},Math.abs(sx),Math.abs(sy));const C3=Q.sc3||{x:1,y:1};C3.x=+(C3.x*sx).toFixed(4);C3.y=+(C3.y*sy).toFixed(4);Q.sc3=C3;
    if(sx<0||sy<0){const s0=app.sel;app.sel={type:'piece',p:Q.id};const oc=app.commit;app.commit=()=>{};try{run(sx<0?'mirror':'flipv')}finally{app.commit=oc;app.sel=s0}}Q.rf=(Q.rf||0)+1}return true})},{any:true})};
app.sclReset3=()=>{const L=ids3().filter(P=>P.sc3);if(!L.length){toast('3Dで拡大縮小したパーツがありません');return}app.apply(()=>{for(const Q of L){const C3=Q.sc3,b=G.bbox(G.flat(Q.pts)),o=JSON.parse(JSON.stringify(Q));E.scalePiece(Q,o,{x:b.cx,y:b.cy},1/Math.abs(C3.x),1/Math.abs(C3.y));if(C3.x<0||C3.y<0){const s0=app.sel;app.sel={type:'piece',p:Q.id};const oc=app.commit;app.commit=()=>{};try{if(C3.x<0)run('mirror');if(C3.y<0)run('flipv')}finally{app.commit=oc;app.sel=s0}}delete Q.sc3;Q.rf=(Q.rf||0)+1}return true});toast('3Dで拡大縮小する前の大きさに戻しました')};
app._g3={giz,selCenter3,pcFrame,pcCenter,scr:v=>scr(v),camera:()=>camera,S:()=>S};app.opt3=(k,v)=>{app.opt[k]=v;store.set('opt',app.opt);gizUpdate&&gizUpdate()};
/* 体と平行に保つ：パーツの面を体の表面の向きにそろえる（縦軸まわり。all で傾きも） */
function faceBody(P,all){if(P.flat3)return false;const c=pcCenter(P),pn=pcNormal(P),h=bodyHitNear(c);if(!pn||!h)return false;const n=h.n.clone();
  if(!all){n.y=0;pn.y=0;if(n.lengthSq()<1e-6||pn.lengthSq()<1e-6)return false;n.normalize();pn.normalize();const ang=Math.atan2(pn.clone().cross(n).y,pn.dot(n));if(Math.abs(ang)<1e-3)return true;rot3(P,1,ang,c);t3Add(P,null,1,ang);return true}
  const q=new THREE.Quaternion().setFromUnitVectors(pn,n),eu=new THREE.Euler().setFromQuaternion(q,'YXZ');for(const [ax,a] of [[1,eu.y],[0,eu.x],[2,eu.z]])if(Math.abs(a)>1e-4){rot3(P,ax,a,c);t3Add(P,null,ax,a)}return true}
/* 配置点：体の上の場所をクリックすると、そこに体へ向けて置き直す */
/* 配置点（青い点）：配置ツールのとき体のまわりに表示。クリックで選んだパーツをそこに体へ沿わせて置く */
let arrG=null,arrHov=null;
app.toggleArrDots=()=>{app.opt.arrDots=app.opt.arrDots===false;store.set('opt',app.opt);arrDots(app.tool3==='arr');app.viewsUI&&app.viewsUI();toast(app.opt.arrDots===false?'配置ポイントを隠しました（⇧F で表示）':'配置ポイントを表示します')};
/* 画面上でいつも同じ小ささ（青い点の半径 4px くらい）。拡大しても、マウスを乗せても大きくしない（乗せた時は色だけ変える） */
const ARR_PX=4,arrPx=m=>camera.position.distanceTo(m.position)*Math.tan((camera.fov||45)*Math.PI/360)*2/Math.max(200,canvasRect().height);
function arrSize(){if(arrG)for(const m of arrG.children){m.scale.setScalar(Math.min(1,ARR_PX*arrPx(m)/.018));/* 服の下に隠れないよう手前に描くので、体の裏側の点はここで隠す */const n=m.userData.n,p=m.position,c=camera.position;m.visible=n.x*(c.x-p.x)+n.y*(c.y-p.y)+n.z*(c.z-p.z)>0}}
function arrHover(d){if(arrHov)arrHov.material.color.set(0x2f7bff);arrHov=d;if(d)d.material.color.set(0x9fd0ff)}
canvas.addEventListener('pointerleave',()=>{if(arrHov)arrHover(null)});
function arrDots(on){on=on&&app.opt.arrDots!==false;arrHov=null;if(arrG){scene.remove(arrG);arrG.traverse(o=>{if(o.geometry)o.geometry.dispose()});arrG=null}if(!on||!bodyMesh)return;
  arrG=new THREE.Group();const bb=new THREE.Box3().setFromObject(bodyMesh),H=bb.max.y-bb.min.y,y0=bb.min.y,rc=new THREE.Raycaster(),geo=new THREE.SphereGeometry(.018,16,12);
  const mat=new THREE.MeshBasicMaterial({color:0x2f7bff,transparent:true,opacity:.95,depthTest:false}),ring=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.9,depthTest:false});
  const add=(o,d)=>{rc.set(o,d);const h=rc.intersectObject(bodyMesh,false)[0];if(!h)return;const n=h.face.normal.clone().transformDirection(bodyMesh.matrixWorld);for(const q of arrG.children)if(q.position.distanceTo(h.point)<.06)return;
    const m=new THREE.Mesh(geo,mat.clone());m.position.copy(h.point).addScaledVector(n,.012);m.userData.hit={point:h.point.clone(),face:{normal:h.face.normal.clone()}};m.userData.n=n;m.renderOrder=15;const r=new THREE.Mesh(new THREE.RingGeometry(.02,.026,24),ring);r.lookAt(n);r.renderOrder=15;m.add(r);arrG.add(m)};
  /* 脚の点：左右の脚それぞれの前・後ろ・外側（パンツを脚ごとに置く） */
  if(F&&C.legAxis)for(const lg of ['L','R']){const A=C.legAxis(F,lg);if(!A)continue;for(const f of [.33,.2])for(const a of [0,180,lg==='L'?90:-90]){const t=a*Math.PI/180,y=y0+H*f,c=A.at(y);add(new THREE.Vector3(c[0]+Math.sin(t)*.6,y,c[1]+Math.cos(t)*.6),new THREE.Vector3(-Math.sin(t),0,-Math.cos(t)))}}
  for(const f of [.74,.66,.6,.53,.45,.36,.27,.17])for(const a of [0,40,-40,90,-90,140,-140,180]){const t=a*Math.PI/180,y=y0+H*f;add(new THREE.Vector3(Math.sin(t)*2,y,Math.cos(t)*2),new THREE.Vector3(-Math.sin(t),0,-Math.cos(t)))}
  scene.add(arrG)}
/* 見た目は小さくても、まわり 10px までは当たる（重なったら手前の点） */
function arrPick(e){if(!arrG)return null;ndcOf(e);let best=null,bd=1/0;for(const m of arrG.children){if(!m.visible)continue;const d=camera.position.distanceTo(m.position);if(d<bd&&ray.ray.distanceToPoint(m.position)<10*arrPx(m)){bd=d;best=m}}return best}
app.arrDots=arrDots;
/* 脚の配置：パンツなど（ウエストから下のパーツ）を脚の上の点に置いたら、その脚のまわりに巻く（マーベラスの脚の配置と同じ）。
   体の前の点なら前パンツ、後ろなら後ろパンツとして置き、脇線が脚の外・股下が脚の内側へ来るので縫い目が変な所で縫われない */
function legPlace(P,hit){if(!F||!F.M||!hit||!hit.point||P.slot==='armL'||P.slot==='armR')return false;const ins=((F.M.o&&F.M.o.inseam)||72)/100,pt=hit.point;
  const bottomish=(P.top!=null&&P.top<1.25)||/パンツ|ズボン|スラックス|ショーツ|pants|trouser|short|slack|jean/i.test(P.name||'');if(!bottomish||pt.y>ins+.01||Math.abs(pt.x)<.015)return false;
  const leg=pt.x>0?'L':'R',A=C.legAxis&&C.legAxis(F,leg);let front=pt.z>=0;if(A){const c=A.at(pt.y);front=pt.z>=c[1]}
  const snap=JSON.stringify(app.st);P.leg=leg;P.slot=front?'front':'back';if(P.top==null||P.top>=1.25)P.top=1.045;delete P.t3;delete P.shift;P.rf=(P.rf||0)+1;P.arrLast='leg';app.commit(snap,false);clearTimeout(rb);buildSim(true);
  toast(`「${P.name}」を${leg==='L'?'左':'右'}脚の${front?'前':'後ろ'}に巻いて置きました（パンツは脚ごとに前・後ろを置くと着せやすい）`);return true}
function arrangeAt(P,hit){if(legPlace(P,hit))return;const r=pcRange(P);if(!r)return;const c=pcCenter(P),pt=hit.point,n=hit.face.normal.clone().transformDirection(bodyMesh.matrixWorld);n.y=0;if(n.lengthSq()<1e-4)n.set(0,0,1);n.normalize();
  /* 布の今の向き（面の平均の法線）を体の外向きにそろえる（Y軸まわり） */
  const pn=new THREE.Vector3(),a=new THREE.Vector3(),b=new THREE.Vector3();const tr=r.tris||[];for(let k=0;k<tr.length;k+=3){const i0=r.start+tr[k],i1=r.start+tr[k+1],i2=r.start+tr[k+2];a.set(S.x[i1]-S.x[i0],S.y[i1]-S.y[i0],S.z[i1]-S.z[i0]);b.set(S.x[i2]-S.x[i0],S.y[i2]-S.y[i0],S.z[i2]-S.z[i0]);pn.add(a.cross(b))}
  pn.y=0;if(pn.lengthSq()<1e-8)pn.copy(c.clone().setY(0)).normalize();pn.normalize();if(pn.dot(c.clone().setY(0))<0)pn.negate();
  const ang=Math.atan2(pn.clone().cross(n).y,pn.dot(n)),snap=JSON.stringify(app.st);rot3(P,1,ang,c);const tgt=pt.clone().addScaledVector(n,.035),d=tgt.sub(c);move3(P,{x:d.x,y:d.y,z:d.z});
  const T=Object.assign({x:0,y:0,z:0,rx:0,ry:0,rz:0},P.t3||{});T.x=+(T.x+d.x*100).toFixed(2);T.y=+(T.y+d.y*100).toFixed(2);T.z=+(T.z+d.z*100).toFixed(2);T.ry=+(((T.ry+ang*180/Math.PI)+540)%360-180).toFixed(1);P.t3=T;P.arrLast='t3';app.commit(snap,false);
  updateMeshes();toast(`「${P.name}」をその場所に置きました`)}

/* ---------- 書き出し（実寸 SVG：仕上がり線・裁断線・地の目・内部線） ---------- */
function svgString(){const GR=app.st.grading,ps=GR?app.st.pieces.map(P=>G.graded(P,GR.active)):app.st.pieces;if(!ps.length)return null;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  for(const P of ps){const FL=G.flat(P.pts),o=G.saPoly(P),b=G.bbox(o.length?o:FL);x0=Math.min(x0,b.x0+P.ox);y0=Math.min(y0,b.y0+P.oy);x1=Math.max(x1,b.x1+P.ox);y1=Math.max(y1,b.y1+P.oy)}
  x0-=3;y0-=3;x1+=3;y1+=3;const W=x1-x0,H=y1-y0,f=v=>v.toFixed(2);let s='';
  for(const P of ps){const tx=P.ox-x0,ty=P.oy-y0,T=p=>`${f(p.x+tx)},${f(p.y+ty)}`,FL=G.flat(P.pts),b=G.bbox(FL);
    {const SP=G.saPoly(P);if(SP.length)s+=`<polygon points="${SP.map(T).join(' ')}" fill="none" stroke="#000" stroke-width="0.05"/>`}
    for(const T of P.stitches||[])for(let r=0;r<(T.rows||1);r++){const sp=G.stitchPts(P,{...T,off:(T.off||0)+r*.6});if(sp)s+=`<polyline points="${sp.map(T2=>`${f(T2.x+tx)},${f(T2.y+ty)}`).join(' ')}" fill="none" stroke="#000" stroke-width="0.03" stroke-dasharray="${f(T.len)} ${f(T.len*.6)}"/>`}
    for(const R of P.prints||[])s+=R.img?`<rect x="${f(R.x-R.w/2+tx)}" y="${f(R.y-R.h/2+ty)}" width="${f(R.w)}" height="${f(R.h)}" fill="none" stroke="#000" stroke-width="0.03" stroke-dasharray="0.3 0.2" transform="rotate(${R.rot||0} ${f(R.x+tx)} ${f(R.y+ty)})"/>`:`<text x="${f(R.x+tx)}" y="${f(R.y+ty+R.h*.35)}" font-size="${f(R.h)}" text-anchor="middle" font-family="sans-serif" fill="none" stroke="#000" stroke-width="0.03" transform="rotate(${R.rot||0} ${f(R.x+tx)} ${f(R.y+ty)})">${esc(R.text)}</text>`;
    s+=PS.marks.svgOut(PS.marks.exp(P,app.st,p=>({x:p.x+tx,y:p.y+ty})));if(P.foldE)for(let i=0;i<P.pts.length;i++)if(P.foldE[P.pts[i].id]){const sp=[...G.segPts(P.pts,i),P.pts[(i+1)%P.pts.length]],m=sp[Math.floor(sp.length/2)];s+=`<polyline points="${sp.map(T).join(' ')}" fill="none" stroke="#000" stroke-width="0.06" stroke-dasharray="1 0.45"/><text x="${f(m.x+tx)}" y="${f(m.y+ty)}" font-size="1.1" text-anchor="middle" font-family="sans-serif">わ</text>`}
    s+=`<path d="${E.pathD(P.pts.map(p=>({...p,x:p.x+tx,y:p.y+ty})),true)}" fill="none" stroke="#000" stroke-width="0.03" stroke-dasharray="${P.sa>0?'0.6 0.3':'none'}"/>`;
    for(const N of P.notches||[]){const q=G.atDist(P,N.a,N.d);if(q){const L=Math.max(.7,P.sa||0);s+=`<line x1="${f(q.x+tx)}" y1="${f(q.y+ty)}" x2="${f(q.x+q.nx*L+tx)}" y2="${f(q.y+q.ny*L+ty)}" stroke="#000" stroke-width="0.06"/>`}}
    if(GR&&app.opt.nest){const src=app.st.pieces.find(Q=>Q.id===P.id);GR.sizes.forEach(z=>{if(z===GR.active)return;const Q=G.graded(src,z);if(Q!==src||z===GR.base)s+=`<path d="${E.pathD(Q.pts.map(p=>({...p,x:p.x+tx,y:p.y+ty})),true)}" fill="none" stroke="#888" stroke-width="0.02"/>`})}
    for(const L of P.lines||[])if(!L.mk)s+=`<line x1="${f(L.a.x+tx)}\" y1="${f(L.a.y+ty)}" x2="${f(L.b.x+tx)}" y2="${f(L.b.y+ty)}" stroke="#000" stroke-width="0.03" stroke-dasharray="0.4 0.2"/>`;
    s+=G.grainMark(P,{b}).map(L=>`<polyline points="${L.map(T).join(' ')}" fill="none" stroke="#000" stroke-width="0.03" stroke-linejoin="round"/>`).join('')+`<text x="${f(b.cx+tx)}" y="${f(G.nameY(P,1.6,2+G.lblLines(P).length*1.5,b)+ty)}" font-size="2" text-anchor="middle" font-family="sans-serif">${esc(P.name)}</text>`+G.lblLines(P).map((t,i)=>`<text x="${f(b.cx+tx)}" y="${f(G.nameY(P,1.6,2+G.lblLines(P).length*1.5,b)+ty+(i+1)*1.5)}" font-size="1.1" text-anchor="middle" font-family="sans-serif">${esc(t)}</text>`).join('')}
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${f(W)}cm" height="${f(H)}cm" viewBox="0 0 ${f(W)} ${f(H)}">${s}</svg>`}
app.svgString=svgString;
/* 型紙を画像（PNG・JPG）で書き出す：実寸の SVG を 150dpi で描いて保存 */
app.patternImage=async(fmt,dpi)=>{const out=svgString();if(!out){toast('パーツがありません');return}dpi=dpi||150;const m=out.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/),W=+m[1],H=+m[2];let k=dpi/2.54;const mx=12000;if(W*k>mx||H*k>mx)k=mx/Math.max(W,H);
  const cw=Math.round(W*k),ch=Math.round(H*k),img=new Image(),url=URL.createObjectURL(new Blob([out.replace(/width="[\d.]+cm" height="[\d.]+cm"/,`width="${cw}" height="${ch}"`)],{type:'image/svg+xml'}));
  await new Promise((ok,ng)=>{img.onload=ok;img.onerror=ng;img.src=url});const c=document.createElement('canvas');c.width=cw;c.height=ch;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,cw,ch);g.drawImage(img,0,0,cw,ch);URL.revokeObjectURL(url);
  const type=fmt==='jpg'?'image/jpeg':'image/png',data=c.toDataURL(type,.92);
  if(fmt==='png'&&window.desktop&&window.desktop.exportPNG){const r=await window.desktop.exportPNG(data);if(r)toast('型紙の画像を書き出しました：'+r);return}
  const a=document.createElement('a');a.href=data;a.download='pattern.'+(fmt==='jpg'?'jpg':'png');document.body.appendChild(a);a.click();a.remove();toast(`型紙を ${fmt.toUpperCase()}（${Math.round(k*2.54)}dpi・実寸）で書き出しました`)};
$('#export').onclick=async()=>{const out=svgString();if(!out){toast('パーツがありません');return}
  if(window.desktop){const r=await window.desktop.exportSVG(out);if(r)toast('書き出しました：'+r);return}
  try{await navigator.clipboard.writeText(out);toast('実寸 SVG（縫い代つき）をコピーしました')}catch(e){toast('コピーできません')}};
/* デスクトップ版：ファイル操作 */
if(window.desktop){let cur=null;const title=()=>document.title=(cur?cur.split(/[\\/]/).pop()+' — ':'')+'Pattern Studio';
  const valid=d=>d&&Array.isArray(d.pieces)&&Array.isArray(d.seams)&&d.pieces.every(p=>Array.isArray(p.pts));
  const save=async asNew=>{const isAI=!asNew&&cur&&/\.ai$/i.test(cur);let txt=JSON.stringify({app:'pattern-studio',version:2,...app.st,body:app.body},null,1);if(isAI&&PS.ai&&PS.ai.aiText){const t=await PS.ai.aiText();if(t)txt=t}const r=await window.desktop.savePattern(txt,asNew?null:cur);if(r){cur=r;title();toast('保存しました');PS.safety&&PS.safety.saved()}};
  app._dsave=async asNew=>{const was=cur;await save(asNew);/* 保存先が変わったときだけファイル名に合わせる（上書き保存で、付けた名前が元に戻らないように） */if(cur&&cur!==was){const b=cur.split(/[\\/]/).pop().replace(/\.[^.]+$/,'');if(b&&b!==app.docName)app.renameDoc(b)}return cur};app._dcur=()=>cur;
  /* 画面の中のメニュー（ファイル → 新規・開く・保存・別名で保存）からも同じ動き */app.fileCmd=cmd=>{if(cmd==='new'){location.hash='#home';cur=null;title()}else if(cmd==='open'){app.onOpened=p=>{cur=p;title()};app.openFile()}else if(cmd==='save')app.saveDlg(false);else if(cmd==='saveAs')app.saveDlg(true)};
  window.desktop.onMenu(async cmd=>{
    if(cmd==='new'){location.hash='#home';cur=null;title()}
    else if(cmd==='open'){app.onOpened=p=>{cur=p;title()};app.openFile()}
    else if(cmd==='save')app.saveDlg(false);else if(cmd==='saveAs')app.saveDlg(true);else if(cmd==='svg')$('#export').click();
    else if(cmd==='pdf'){/* Mac のメニューの ⌘P も、画面の中の ⌘P と同じプリント */if(PS.ai&&PS.ai.printDlg){PS.ai.printDlg();return}const out=svgString();if(!out)return;const r=await window.desktop.exportPDF(out);if(r)toast('PDFを書き出しました：'+r)}
    else if(cmd==='undo')doUndo();else if(cmd==='redo')doRedo()});$('#export').textContent='SVG'}else{$('#export').textContent='SVG';app.fileCmd=cmd=>{if(cmd==='new')location.hash='#home';else if(cmd==='open')app.openFile();else if(cmd==='save'||cmd==='saveAs')app.saveDlg(cmd==='saveAs')}}
/* 保存・別名で保存・名前の変更を1つのダイアログで（イラレの「別名で保存」と同じ：名前・タグ・場所・形式） */
app.renameDoc=n=>{n=String(n||'').trim()||'無題の型紙';app.docName=n;store.set('docName',n);app.rcRename&&app.rcRename(app.docId,n);app.renderTabs&&app.renderTabs();app.queueRecent&&app.queueRecent()};
app.saveDlg=asNew=>{if(!asNew&&window.desktop&&app._dcur&&app._dcur()){app._dsave(false);return}
  document.querySelectorAll('.svdlg').forEach(x=>x.remove());const D=app.st.doc||{},M=D.meta||{},desk=!!window.desktop,last=store.get('saveFmt','ps');
  const F=[['ps',desk?'Pattern Studio（型紙・アバター・すべて）':'Pattern Studio 型紙（.pspattern）'],['tpl','テンプレート（.pstemplate）'],['svg','SVG（実寸・縫い代つき）'],['pdf','PDF（実寸）']];
  const d=document.createElement('div');d.className='dlg svdlg';d.innerHTML=`<form style="width:min(460px,94vw)"><h3>${asNew?'別名で保存':'保存'}</h3>
    <div class="row"><label for="sv-n">名前</label><input id="sv-n" type="text" value="${esc(app.docName||'無題の型紙')}" style="flex:1"></div>
    <div class="row"><label for="sv-t">タグ</label><input id="sv-t" type="text" value="${esc((M.tags||[]).join(' '))}" placeholder="スペース区切り" style="flex:1"></div>
    <div class="row"><label>場所</label><span class="note" style="flex:1">${desk?'「保存」を押すと保存先を選べます':'ダウンロードフォルダ'}</span></div>
    <div class="row"><label for="sv-f">ファイル形式</label><select id="sv-f">${F.map(([v,l])=>`<option value="${v}"${v===last?' selected':''}>${l}</option>`).join('')}</select></div>
    <p class="note">名前だけ変えるときは「名前だけ変更」を押してください。</p>
    <div class="btns" style="justify-content:space-between"><button type="button" class="btn" data-rn>名前だけ変更</button><span><button type="button" class="btn" data-x>キャンセル</button> <button class="btn primary">保存</button></span></div></form>`;
  document.body.appendChild(d);const f=d.querySelector('form'),inp=d.querySelector('#sv-n');setTimeout(()=>{inp.focus();inp.select()},0);
  const meta=()=>{const tg=d.querySelector('#sv-t').value.split(/[\s　,、]+/).filter(Boolean);if(JSON.stringify(tg)!==JSON.stringify(M.tags||[]))app.apply(()=>{const DD=app.st.doc=app.st.doc||{};DD.meta={...(DD.meta||{}),tags:tg};return true});app.renameDoc(inp.value)};
  d.addEventListener('click',e=>{if(e.target.closest('[data-x]'))d.remove();if(e.target.closest('[data-rn]')){meta();d.remove();toast(`名前を「${app.docName}」にしました`)}});
  d.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();d.remove()}});
  f.onsubmit=async e=>{e.preventDefault();const fm=d.querySelector('#sv-f').value;store.set('saveFmt',fm);meta();d.remove();
    if(fm==='ps'){if(desk&&app._dsave)await app._dsave(true);else app.exportPart('pattern');PS.safety&&PS.safety.saved&&PS.safety.saved();app.dirty=false}
    else if(fm==='tpl'){PS.tpl&&PS.tpl.saveTpl()}else if(fm==='svg'){$('#export').click()}else if(fm==='pdf'){PS.ai&&PS.ai.exportAI('pdf')}}};

/* デスクトップ版：自動更新のお知らせ */
if(window.desktop&&window.desktop.onUpdate){window.desktop.onUpdate(info=>{let b=$('#upd');if(!b){b=document.createElement('div');b.id='upd';b.className='upd';b.setAttribute('role','status');document.body.appendChild(b)}
  b.innerHTML=info.needShell?`<b>新しいアプリ本体（v${esc(info.version)}）が出ています</b><span>この版は自動で更新できません。新しいアプリをダウンロードしてください。</span><button class="btn" data-x>閉じる</button>`
    :`<b>最新版 v${esc(info.version)} の準備ができました</b>${info.notes?`<span>${esc(info.notes)}</span>`:''}<span>作業中の型紙はそのまま残ります。</span><div class="btns"><button class="btn primary" data-go>今すぐ更新</button><button class="btn" data-x>あとで（次に開いたとき）</button></div>`;
  b.onclick=e=>{if(e.target.closest('[data-go]')){store.set('st',app.st);window.desktop.applyUpdate()}if(e.target.closest('[data-x]'))b.remove();if(e.target.closest('[data-manual]')){store.set('autoUpd',false);b.remove();toast('自動更新を止めました（設定で戻せます）')}};
  /* 自動更新：作業中の型紙を保存してから、操作が少し止まった時に自動で入れ替える（設定で手動に戻せる） */
  if(!info.needShell&&store.get('autoUpd',true)!==false){b.innerHTML=`<b>最新版 v${esc(info.version)} を自動で入れます</b>${info.notes?`<span>${esc(info.notes)}</span>`:''}<span>操作が止まると切り替わります。作業中の型紙はそのまま残ります。</span><div class="btns"><button class="btn primary" data-go>今すぐ更新</button><button class="btn" data-manual>自動更新を止める</button></div>`;
    let last=performance.now();const mark=()=>{last=performance.now()};['pointerdown','pointermove','keydown','wheel'].forEach(k=>addEventListener(k,mark,{passive:true,capture:true}));
    const iv=setInterval(()=>{if(store.get('autoUpd',true)===false){clearInterval(iv);return}const busy=document.activeElement&&document.activeElement.matches('input,textarea,select')||document.querySelector('.dlg');if(!busy&&performance.now()-last>6000){clearInterval(iv);store.set('st',app.st);window.desktop.applyUpdate()}},1000)}})}

/* ---------- 画面の広さ：境目のドラッグ・3Dだけ／2Dだけ・プロパティ欄の幅 ---------- */
const lay=Object.assign({l:50,mode:'both',dock:290},store.get('layout',{}));
function applyLayout(){const w=$('#pg-work');w.style.setProperty('--l',lay.l+'%');const no3=off3(),was=w.classList.contains('off3');w.classList.toggle('off3',no3);w.classList.toggle('only3',!no3&&lay.mode==='3d');w.classList.toggle('only2',no3||lay.mode==='2d');w.classList.toggle('mini3',!no3&&lay.mode==='2d');{const b=$('#off3B');if(b)b.outerHTML=off3Btn()}
  if(no3&&!was)setTimeout(free3,0);else if(!no3&&was)requestAnimationFrame(()=>{if(off3())return;flush3();lastAct=performance.now();renderer.shadowMap.needsUpdate=true});{const dk=$('#dock');w.style.setProperty('--dockw',(dk&&w.contains(dk)&&!dk.classList.contains('off')?dk.offsetWidth||lay.dock:0)+'px')}
  {const EXP='<svg viewBox="0 0 24 24" class="mxi"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/></svg>',SHR='<svg viewBox="0 0 24 24" class="mxi"><path d="M20 10h-6V4M4 14h6v6M14 10l7-7M10 14l-7 7"/></svg>';for(const [id,m,l] of [['#max3','3d','3D'],['#max2','2d','2D']]){const on=m==='2d'?no3||lay.mode===m:!no3&&lay.mode===m,b=$(id);b.innerHTML=on?SHR:EXP;b.title=on?'元の表示に戻す':l+'を大きく表示（⌃⌘'+(m==='3d'?1:2)+'）';b.setAttribute('aria-label',b.title);b.classList.add('mxb')}}$('#dock').style.width=$('#dock').classList.contains('off')?'':lay.dock+'px';store.set('layout',lay);requestAnimationFrame(()=>{resize();E.render()})}
app.layout=m=>{if(lay.off3){lay.off3=false;lay.mode=m==='2d'?'both':m}else lay.mode=lay.mode===m?'both':m;applyLayout()};
/* 3Dを消す：3D画面を閉じて、描画も布の計算も止める（重い端末・iPad 用）。着せた形は残しておき、出した時に続きから。2Dの見えている範囲は保つ（全部見えていた時は広い画面に合わせ直す） */
function free3(){try{if(walking)walking.stop=true;if(S)saveDrape();if(SHP.rt)SHP.rt.dispose();if(key.shadow.map){key.shadow.map.dispose();key.shadow.map=null}}catch(e){console.error(e)}}
app.off3=on=>{const cur=off3();on=on??!cur;if(on===cur)return;const sv=$('#svg'),v={...E.view},cw=sv.clientWidth,k=v.w/Math.max(1,cw),h=k*sv.clientHeight,P=app.st.pieces.filter(p=>!p.hidden&&p.pts&&p.pts.length),all=P.every(p=>{const b=G.bbox(G.flat(p.pts));return b.x0+p.ox>=v.x&&b.x1+p.ox<=v.x+v.w&&b.y0+p.oy>=v.y&&b.y1+p.oy<=v.y+h});
  if(on)lay.off3=true;else{lay.off3=false;if(off3())lay.mode='both'}applyLayout();if(cw)requestAnimationFrame(()=>{const W=sv.clientWidth,H=sv.clientHeight;if(!W)return;if(all)E.fit();else E.view={x:v.x+v.w/2-k*W/2,y:v.y+h/2-k*H/2,w:k*W,h:k*H};E.render()});
  toast(on?'2Dだけにしました（3Dは止まっています）':'3Dを表示しました')};
/* 3Dがないとできない操作を選んだ時は、先に3Dを出す */
for(const n of ['renderDlg','lookbook','exportOBJ','uvDlg','cmpDress','walkAnim','runAnim','recStart','toggleHanger','quad3'])setTimeout(()=>{const f=app[n];if(typeof f==='function')app[n]=function(...a){if(off3()){app.off3(false);flush3()}return f.apply(this,a)}},0);
setTimeout(()=>{const f=app.shot3D;app.shot3D=function(...a){flush3();return f.apply(this,a)}},0);
$('#tools').addEventListener('click',e=>{if(e.target.closest('[data-off3]'))app.off3()});app.relayout=()=>applyLayout();document.querySelector('.m3b').addEventListener('click',e=>{const b=e.target.closest('[data-m3]');if(!b)return;if(b.dataset.m3==='x'){app.off3(true);return}lay.mode='both';applyLayout()});
/* スナップの切り替え（イラレの表示メニューと同じ項目） */
{const b=$('#snapB');if(b){const items=[['snap_join','パーツ・内部線・ガイドが重なったら止まる（辺・アンカー）'],['joinPt','　└ アンカーとアンカー'],['joinEg','　└ 辺と辺（線の上も）'],['snap_pt','ポイントにスナップ（アンカー・中心・中点）'],['snap_path','パスにスナップ（外周・内部線の上）'],['smart','スマートガイド（整列・角度の線／⌘U）'],['smartPar','　└ 平行・垂直のガイドも出す'],['snap','グリッドにスナップ（0.5cm）']],on=k=>k==='snap'?!!app.opt.snap:app.opt[k]!==false;
  const upd=()=>b.classList.toggle('off',!items.some(([k])=>on(k)));upd();
  b.onclick=e=>{e.stopPropagation();document.querySelector('.snapm')?.remove();const m=document.createElement('div');m.className='snapm';m.innerHTML=items.map(([k,l])=>`<label><input type="checkbox" data-sk="${k}"${on(k)?' checked':''}>${l}</label>`+(k==='joinEg'?`<label>止まる強さ<input type="range" data-jt min="1" max="20" step="1" value="${PS.join.hold(app.opt)}" aria-label="止まる強さ（抜けるまでに引っぱる px）"><span class="jv">${PS.join.hold(app.opt)} px</span></label><div class="jh">重なった時に止まり、この分引っぱると抜けます。<br>⌘ を押しながら動かすと、止まりません</div><hr>`:'')).join('')+`<hr><label>Shift の角度<select data-sa>${[45,30,15].map(a=>`<option value="${a}"${(+app.opt.snapAng||45)===a?' selected':''}>${a}°</option>`).join('')}</select></label><label><input type="checkbox" data-sk="showCtr"${app.opt.showCtr!==false?' checked':''}>中心点を表示</label>`;
    document.body.appendChild(m);const r=b.getBoundingClientRect();m.style.top=(r.bottom+4)+'px';m.style.left=r.left+'px';
    m.oninput=ev=>{const t=ev.target;if(t.dataset.jt==null)return;app.opt.holdPx=+t.value;m.querySelector('.jv').textContent=t.value+' px';store.set('opt',app.opt)};
    m.onchange=ev=>{const t=ev.target;if(t.dataset.sk){const k=t.dataset.sk;app.opt[k]=k==='snap'?t.checked:t.checked?undefined:false;if(app.opt[k]===undefined)delete app.opt[k]}if(t.dataset.sa!=null)app.opt.snapAng=+t.value;store.set('opt',app.opt);upd();E.render()};
    const out=ev=>{if(!m.contains(ev.target)&&ev.target!==b){m.remove();document.removeEventListener('pointerdown',out,true)}};setTimeout(()=>document.addEventListener('pointerdown',out,true),0)};b.oncontextmenu=e=>{e.preventDefault();b.onclick(e)}}}
/* 「辺の長さ」の文字の大きさ（画面の px。8〜40、はじめは 10。ガイドの長さはその8割）。変えたら、消えていても表示する */
app.elenPx=()=>Math.max(8,Math.min(40,+app.opt.edgeLenPx||10));
app.setElenPx=(v,live)=>{app.opt.edgeLenPx=Math.max(8,Math.min(40,Math.round(+v)||10));app.opt.edgeLen=true;if(!live)store.set('opt',app.opt);E.render()};
/* 2Dの表示メニュー：パーツの塗り（白・生地の色・半透明・塗りなし）と、縫い代・内部線・地の目・縫い線・合印・名前・ガイド・グリッドの表示／非表示 */{const b=$('#dispB');if(b)b.onclick=e=>{e.stopPropagation();document.querySelector('.dispm')?.remove();const o=app.opt,fill=o.pcFill||(o.pcWhite===false?'trans':'white');const m=document.createElement('div');m.className='dispm';
  const rd=(v,l)=>`<label><input type="radio" name="pcf" value="${v}"${fill===v?' checked':''}> ${l}</label>`,ck=(k,l,on)=>`<label><input type="checkbox" data-o="${k}"${on?' checked':''}> ${l}</label>`;
  m.innerHTML='<h4>パーツの塗り</h4>'+rd('white','白')+rd('fabric','生地の色')+rd('trans','半透明')+rd('none','塗りなし（線だけ）')+'<h4>表示</h4>'+ck('saShow','縫い代',o.saShow!==false)+ck('ilShow','内部線・内部図形',o.ilShow!==false)+ck('grShow','地の目',o.grShow!==false)+ck('mkShow','記号（タック・ダーツ・CFなど）',o.mkShow!==false)+ck('exShow','展開線（展開した所）',o.exShow!==false)+ck('mkCol','製図線を色分け',o.mkCol!==false)+ck('mkSq','直角の印',o.mkSq!==false)+ck('smShow','縫い線',o.smShow!==false)+ck('ntShow','合印',o.ntShow!==false)+ck('names','名前',o.names!==false)+ck('sizeShow','サイズ（幅×高さ）',o.sizeShow!==false)+ck('edgeLen','辺の長さ（いつも）',!!o.edgeLen)+[['seg','アンカーごと'],['run','角から角までの合計']].map(([v,l])=>`<label style="padding-left:22px"><input type="radio" name="elb" value="${v}"${o.edgeLen&&(o.edgeLenBy==='run'?'run':'seg')===v?' checked':''}> ${l}</label>`).join('')+`<label class="elz"><span>文字の大きさ</span><input type="range" name="elz" min="8" max="40" step="1" value="${app.elenPx()}"><output>${app.elenPx()}</output></label>`+ck('guides','ガイド',o.guides!==false)+ck('grid','グリッド',o.grid!==false)+ck('mini','全体図（右下の小さい地図）',o.mini!==false)+'<button type="button" class="btn sm" data-colgo style="width:100%;margin-top:6px">数字や線の色を変える…</button>';m.querySelector('[data-colgo]').onclick=()=>{m.remove();app.openColors()};
  document.body.appendChild(m);const r=b.getBoundingClientRect();m.style.left=r.left+'px';m.style.top=(r.bottom+4)+'px';/* 低い画面では中でスクロール */m.style.boxSizing='border-box';m.style.overflowY='auto';m.style.maxHeight=Math.max(160,innerHeight-r.bottom-12)+'px';
  m.addEventListener('input',ev=>{const t=ev.target;if(t.name==='elz'){app.setElenPx(t.value,true);t.nextElementSibling.textContent=t.value}});
  m.addEventListener('change',ev=>{const t=ev.target;if(t.name==='pcf'){o.pcFill=t.value;delete o.pcWhite}else if(t.name==='elb'){/* 出し方を選んだら、消えていても表示する */o.edgeLenBy=t.value;o.edgeLen=true}else if(t.name==='elz'){app.setElenPx(t.value,true)}else if(t.dataset.o)o[t.dataset.o]=t.checked;m.querySelector('[data-o="edgeLen"]').checked=!!o.edgeLen;m.querySelectorAll('[name=elb]').forEach(r=>{r.checked=!!o.edgeLen&&r.value===(o.edgeLenBy==='run'?'run':'seg')});store.set('opt',app.opt);E.render();const nb=$('#nmTog');if(nb)nb.classList.toggle('off',o.names===false);if(app.__szUp)app.__szUp()});
  const off=ev=>{if(!m.contains(ev.target)&&ev.target!==b){m.remove();document.removeEventListener('pointerdown',off,true)}};setTimeout(()=>document.addEventListener('pointerdown',off,true))}}
{const sb=$('#silTog');if(sb){const NM={front:'前',side:'横',back:'後ろ'};const up=()=>{const L=silList();sb.classList.toggle('on',L.length>0);sb.textContent=L.length?(L.length===1?`影：${NM[L[0].v]}`:`影 ×${L.length}`):'影';const m=document.querySelector('.silpop');if(m&&m.__draw)m.__draw()};
  /* 押すと影の一覧：追加（前・横・後ろ）、それぞれの向きの切り替え・位置を戻す・消す */
  const open=()=>{const o=document.querySelector('.silpop');if(o){o.remove();return}const m=document.createElement('div');m.className='ctx silpop';m.setAttribute('role','menu');
    const draw=()=>{const L=silList();let h='<div class="ch">アバターの影（2D・実寸）</div>';
      L.forEach((s,i)=>{h+=`<div class="silrow"><span class="siln">影${i+1}</span><span class="silseg">${['front','side','back'].map(v=>`<button data-sv="${v}" data-id="${s.id}" class="${s.v===v?'on':''}" title="${NM[v]}から見た影にする">${NM[v]}</button>`).join('')}</span><button data-sr="${s.id}" class="silx" title="置いた場所をもとに戻す（中心 x=0）">⟲</button><button data-sd="${s.id}" class="silx" title="この影を消す">×</button></div>`});
      if(!L.length)h+='<div class="ch" style="padding-bottom:6px">影はありません。下のボタンで追加</div>';
      h+='<hr><div class="ch">影を追加</div><div class="silrow silsegw"><span class="silseg">'+['front','side','back'].map(v=>`<button data-sa="${v}" title="${NM[v]}から見た影を1体ふやす">＋ ${NM[v]}</button>`).join('')+'</span></div>';
      if(L.length)h+='<hr><button data-sc="1">影を全部隠す</button>';h+='<div class="ch" style="padding-top:6px">影の頭のつまみをドラッグで移動・タップで 前→横→後ろ</div>';m.innerHTML=h};
    m.__draw=draw;draw();document.body.appendChild(m);const r=sb.getBoundingClientRect();m.style.left=Math.max(6,Math.min(innerWidth-m.offsetWidth-6,r.left))+'px';m.style.top=Math.min(innerHeight-m.offsetHeight-6,r.bottom+4)+'px';
    m.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;const d=t.dataset;if(d.sv)app.silSet(d.id,d.sv);else if(d.sa)app.silAdd(d.sa);else if(d.sd)app.silDel(d.sd);else if(d.sr)app.silReset(d.sr);else if(d.sc)app.silClear();draw()});
    const off=e=>{if(!m.isConnected){document.removeEventListener('pointerdown',off,true);return}if(!m.contains(e.target)&&e.target!==sb){m.remove();document.removeEventListener('pointerdown',off,true)}};setTimeout(()=>document.addEventListener('pointerdown',off,true))};
  sb.onclick=()=>{open();sb.blur()};up();app.__silUp=up}}
{const T=(id,get,set)=>{const b=$(id);if(!b)return;const up=()=>b.classList.toggle('on',!!get());b.addEventListener('click',()=>{set(!get());up();lastAct=performance.now();renderer.shadowMap.needsUpdate=true});setTimeout(up,0)};
  {const b1=$('#tResim'),b2=$('#tReArr');if(b1)b1.onclick=()=>{const pl=app._pl;clearTimeout(rb);buildSim(false);if(pl){app._pl=pl;restorePlace()}if(!playing)togglePlay();toast('最後に置いた場所から着せ直しています')};if(b2)b2.onclick=()=>{if(playing)togglePlay();app.setFlat(null,true);toast('全部を平面に置き直しました（着せる時は「着せ直す」か「平面で配置」）')}}
  T('#tAv',()=>!app.opt.hideAv,v=>{app.opt.hideAv=!v;store.set('opt',app.opt);bodyView()});
  T('#tShd',()=>app.render.shadow!==false,v=>{app.render.shadow=v;store.set('render',app.render);applyLight()});
  T('#tFloor',()=>app.render.floor!==false,v=>{app.render.floor=v;store.set('render',app.render);floor.visible=v})}
{const sb=$('#szTog');if(sb){const up2=()=>sb.classList.toggle('off',app.opt.sizeShow===false);sb.onclick=()=>{app.opt.sizeShow=app.opt.sizeShow===false;store.set('opt',app.opt);up2();E.render();sb.blur()};up2();app.__szUp=up2}}{const nb=$('#nmTog')||document.createElement('b');const upd=()=>nb.classList.toggle('off',app.opt.names===false);nb.onclick=()=>{app.opt.names=app.opt.names===false;store.set('opt',app.opt);upd();E.render();nb.blur()};upd()}
$('#max3').onclick=()=>app.layout('3d');$('#max2').onclick=()=>app.layout('2d');
{const sp=$('#split');let on=false;sp.addEventListener('pointerdown',e=>{on=true;sp.classList.add('on');sp.setPointerCapture(e.pointerId)});
  sp.addEventListener('pointermove',e=>{if(!on)return;const r=$('#pg-work').getBoundingClientRect();lay.l=Math.max(12,Math.min(88,(e.clientX-r.left)/r.width*100));applyLayout()});
  sp.addEventListener('pointerup',()=>{on=false;sp.classList.remove('on')});sp.addEventListener('dblclick',()=>{lay.l=50;applyLayout()});
  sp.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'){lay.l=Math.max(12,lay.l-3);applyLayout()}if(e.key==='ArrowRight'){lay.l=Math.min(88,lay.l+3);applyLayout()}});
  const dg=$('#dgrip');let dn=false;dg.addEventListener('pointerdown',e=>{dn=true;dg.setPointerCapture(e.pointerId)});
  dg.addEventListener('pointermove',e=>{if(!dn)return;const r=$('#dock').getBoundingClientRect();lay.dock=Math.max(200,Math.min(560,r.right-e.clientX));applyLayout()});dg.addEventListener('pointerup',()=>dn=false)}
applyLayout();
/* ---------- ツールの説明（マウスを乗せると表示） ---------- */
{const tip=$('#tip');let cur=null,tm=null;
  const info=el=>{const t2=el.dataset.tool,t3=el.dataset.tool3;if(t2){const t=TL.find(x=>x[0]===t2);return{n:t[1],k:t[2],d:HINTS[t2]}}if(t3){const t=TL3.find(x=>x[0]===t3);return{n:t[1],k:t[2],d:HINTS3[t3]}}
    if(el.dataset.d&&el.dataset.tip)return{n:el.dataset.tip,d:el.dataset.d};const ti=el.dataset.tip||el.getAttribute('title');if(!ti)return null;if(el.getAttribute('title')){el.dataset.tip=ti;el.removeAttribute('title')}if(el.dataset.key){const k=el.dataset.key;return{n:ti,k:/Mac|iP(hone|ad|od)/.test(navigator.platform||'')?k:(k.includes('⌘')?'Ctrl+':'')+(k.includes('⇧')?'Shift+':'')+k.replace(/[⌘⇧]/g,'')}}const m=/^(.*?)[（(]([^）)]+)[）)](.*)$/.exec(ti);return m&&/^(Ctrl|Shift|[A-Z0-9]$)/.test(m[2])?{n:m[1],k:m[2],d:m[3].replace(/^[／\s]+/,'')}:{n:ti}};
  document.addEventListener('pointerover',e=>{if(app.opt.tips===false)return;const el=e.target.closest('[data-tool],[data-tool3],[title],[data-tip]');if(el===cur)return;cur=el;clearTimeout(tm);tip.classList.remove('on');if(!el||el.closest('#svg'))return;
    const I=info(el);if(!I)return;tm=setTimeout(()=>{tip.innerHTML=`<b>${esc(I.n)}</b>${I.k?`<kbd>${esc(I.k)}</kbd>`:''}${I.d?`<p>${esc(I.d)}</p>`:''}`;const r=el.getBoundingClientRect(),tw=300;
      let x=r.right+10,y=r.top;if(x+tw>innerWidth)x=Math.max(8,r.left-tw-10);if(el.closest('.top,.ov.tr,.vbtns')){x=Math.min(innerWidth-tw-8,Math.max(8,r.left));y=r.bottom+8}
      tip.style.left=x+'px';tip.style.top=Math.min(innerHeight-90,y)+'px';tip.classList.add('on')},350)});
  document.addEventListener('pointerdown',()=>{clearTimeout(tm);tip.classList.remove('on')})}

/* ---------- ページ（服の編集 ⇔ アバター編集） ---------- */
let page='work';
function route(){const home=location.hash==='#home';document.body.classList.toggle('isHome',home);$('#pg-home').classList.toggle('on',home);if(home){page='home';['pg-work','pg-avatar','pg-settings','pg-spec','pg-marker'].forEach(i=>$('#'+i).classList.remove('on'));['nWork','nAvatar','nSet','nSpec','nMarker'].forEach(i=>$('#'+i)&&$('#'+i).classList.remove('on'));saveRecent();app.homePanel();return}
  const mkp=location.hash==='#marker';$('#pg-marker').classList.toggle('on',mkp);$('#nMarker').classList.toggle('on',mkp);if(mkp){page='marker';['pg-work','pg-avatar','pg-settings','pg-spec'].forEach(i=>$('#'+i).classList.remove('on'));['nWork','nAvatar','nSet','nSpec'].forEach(i=>$('#'+i).classList.remove('on'));PS.marker&&PS.marker.open();return}
  const spc=location.hash==='#spec';document.getElementById('pg-spec')?.classList.toggle('on',spc);document.getElementById('nSpec')?.classList.toggle('on',spc);if(spc){page='spec';flush3();['pg-work','pg-avatar','pg-settings'].forEach(i=>$('#'+i).classList.remove('on'));['nWork','nAvatar','nSet'].forEach(i=>$('#'+i).classList.remove('on'));PS.spec&&PS.spec.open();return}
  const set=location.hash==='#settings';if(set){page='settings';['pg-work','pg-avatar'].forEach(i=>$('#'+i).classList.remove('on'));$('#pg-settings').classList.add('on');$('#nWork').classList.remove('on');$('#nAvatar').classList.remove('on');$('#nSet').classList.add('on');app.setPanel();return}
  $('#pg-settings').classList.remove('on');$('#nSet').classList.remove('on');
  const av=location.hash==='#avatar';page=av?'avatar':'work';$('#pg-work').classList.toggle('on',!av);$('#pg-avatar').classList.toggle('on',av);
  $('#nWork').classList.toggle('on',!av);$('#nAvatar').classList.toggle('on',av);
  const host=av?$('#avstage'):$('#pg-work');if(stage.parentNode!==host)host.insertBefore(stage,host.firstChild);
  clothGroup.visible=!av;skGroup.visible=!av;penUI();hiObj.forEach(o=>o.visible=!av);$('#ov3').style.display=av?'none':'';$('#tools3').style.display=av?'none':'';$('#help3').textContent=av?'右ドラッグ 回転・左ドラッグ 移動・ホイール 拡大':HINTS3[app.tool3];
  if(av){app.avPanel();$('#status').textContent='アバター編集'}else{app.panel();requestAnimationFrame(()=>{if(app.needFit&&$('#svg').clientWidth){app.needFit=false;E.fit()}E.render();resize()})}resize()}
addEventListener('hashchange',route);

/* ---------- ホーム（新規作成・最近使ったもの・開く） ---------- */
const thumbOf=st=>{const ps=(st.pieces||[]).filter(P=>!P.hidden&&P.pts&&P.pts.length>2);if(!ps.length)return'';let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  for(const P of ps){const b=G.bbox(G.flat(P.pts));x0=Math.min(x0,b.x0+P.ox);y0=Math.min(y0,b.y0+P.oy);x1=Math.max(x1,b.x0+b.w+P.ox);y1=Math.max(y1,b.y0+b.h+P.oy)}
  const w=x1-x0,h=y1-y0,m=Math.max(w,h)*.04,sw=Math.max(w,h)/160;
  const body=ps.map(P=>`<path transform="translate(${(P.ox-x0+m).toFixed(1)} ${(P.oy-y0+m).toFixed(1)})" d="${E.pathD(P.pts,true)}" fill="${P.color||'#777'}" fill-opacity=".55" stroke="#e7e9ee" stroke-width="${sw.toFixed(2)}"/>`).join('');
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${(w+2*m).toFixed(1)} ${(h+2*m).toFixed(1)}">${body}</svg>`)};
/* 最近使ったもの：ホームには作った型紙をぜんぶ出す（数で切らない）。
   中身（st・body）は IndexedDB（容量が大きい）に入れ、localStorage には名前・サムネイルだけの一覧を置く。
   前は localStorage に中身ごと入れていて、12 件を超えたり容量がいっぱいになると古いものから消えていた */
const rcDB=(()=>{let P=null;const db=()=>P||(P=new Promise((res,rej)=>{try{const r=indexedDB.open('ps2docs',1);r.onupgradeneeded=()=>r.result.createObjectStore('d',{keyPath:'id'});r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}catch(e){rej(e)}}));
  const tx=(mode,f)=>db().then(d=>new Promise((res,rej)=>{const t=d.transaction('d',mode),s=t.objectStore('d');const r=f(s);t.oncomplete=()=>res(r&&r.result);t.onerror=()=>rej(t.error)}));
  return{all:()=>tx('readonly',s=>s.getAll()),put:v=>tx('readwrite',s=>{s.put(v)}),del:id=>tx('readwrite',s=>{s.delete(id)})}})();
let RC=store.get('recent',[]),rcNoDB=false,rcLoaded=false;if(!Array.isArray(RC))RC=[];
const recents=()=>RC;app.recents=recents;
const rcLite=()=>{if(rcNoDB){for(let k=0;k<RC.length+1;k++){try{localStorage.setItem('ps2.recent',JSON.stringify(k?RC.slice(0,-k):RC));return}catch(e){}}return}
  const L=RC.map(r=>({id:r.id,name:r.name,t:r.t,n:r.n,thumb:r.thumb}));for(let k=0;k<3;k++){try{localStorage.setItem('ps2.recent',JSON.stringify(k?L.map(r=>({...r,thumb:k>1?'':r.thumb})):L));return}catch(e){}}};
const rcPut=r=>{rcLite();if(!rcNoDB&&r&&r.st)rcDB.put(r).catch(e=>console.warn('recent save',e))};
app.rcDel=id=>{RC=RC.filter(r=>r.id!==id);rcLite();if(!rcNoDB)rcDB.del(id).catch(()=>{})};
app.rcRename=(id,n)=>{const r=RC.find(x=>x.id===id);if(r){r.name=n;rcPut(r)}};
const rcReady=rcDB.all().then(A=>{const M=new Map();for(const r of A||[])if(r&&r.id)M.set(r.id,r);
  /* 前の版の一覧（中身つき）は IndexedDB へ移す。あとから保存された方を残す */
  const mig=[];for(const r of RC){const o=M.get(r.id);if(!o){if(r.st){M.set(r.id,r);mig.push(r)}continue}
    if(r.st&&(r.t||0)>(o.t||0)){M.set(r.id,r);mig.push(r)}else if(!r.st&&(r.t||0)>=(o.t||0)&&r.name&&r.name!==o.name){o.name=r.name;mig.push(o)}}
  RC=[...M.values()].sort((a,b)=>(b.t||0)-(a.t||0));rcLoaded=true;rcLite();for(const r of mig)rcDB.put(r).catch(()=>{});
  if(page==='home'&&app.homePanel)app.homePanel()}).catch(e=>{console.warn('recent db',e);rcNoDB=true;rcLoaded=true;RC=RC.filter(r=>r.st)});
app.docId=store.get('docId',null)||('d'+Date.now().toString(36));store.set('docId',app.docId);
app.docName=store.get('docName','無題の型紙');
let recentT=0;
function saveRecent(){if(!app.st||!app.st.pieces||!app.st.pieces.length)return;let L=recents().filter(r=>r.id!==app.docId);
  let r;try{r=JSON.parse(JSON.stringify({id:app.docId,name:app.docName,t:Date.now(),n:app.st.pieces.length,thumb:thumbOf(app.st),st:app.st,body:app.body}))}catch(e){return}
  L.unshift(r);RC=L;rcPut(r)}
app.recentDlg=()=>{const L=recents();document.querySelectorAll('.rcdlg').forEach(x=>x.remove());const d=document.createElement('div');d.className='dlg rcdlg';const ago=t=>{const m=Math.round((Date.now()-t)/60000);return m<1?'今':m<60?m+'分前':m<1440?Math.round(m/60)+'時間前':Math.round(m/1440)+'日前'};
  d.innerHTML=`<form onsubmit="return false" style="width:min(520px,92vw)"><h3>最近使ったファイル</h3>${L.length?`<div class="rclist">${L.map(r=>`<button type="button" class="rci${r.id===app.docId?' on':''}" data-id="${r.id}"><img alt="" src="${r.thumb||''}"><span><b>${esc(r.name||'無題')}</b><small>${r.n||0}パーツ・${ago(r.t)}</small></span></button>`).join('')}</div>`:'<p class="note">まだありません</p>'}<div class="btns" style="justify-content:flex-end"><button type="button" class="btn primary" data-x>閉じる</button></div></form>`;
  d.onclick=e=>{if(e.target.closest('[data-x]')){d.remove();return}const b=e.target.closest('[data-id]');if(b){d.remove();app.openRecent(b.dataset.id)}};d.addEventListener('keydown',e=>{if(e.key==='Escape')d.remove()});document.body.appendChild(d)};
app.queueRecent=()=>{clearTimeout(recentT);recentT=setTimeout(saveRecent,1500)};
const newDoc=name=>{app.docId='d'+Date.now().toString(36);app.docName=name;store.set('docId',app.docId);store.set('docName',name)};
app.newFrom=k=>{saveRecent();app.dirty=false;fromPreset(k);newDoc(k==='empty'?'無題の型紙':PS.presets[k].name.replace(/（.*?）/,''));saveRecent();location.hash='#work'};
app.openRecent=id=>{const r=recents().find(x=>x.id===id);if(!r)return;if(!r.st){if(!rcLoaded)rcReady.then(()=>app.openRecent(id));return}if(id!==app.docId){saveRecent();undo.push(JSON.stringify(app.st));redo.length=0;load(r.st);store.set('st',app.st);if(r.body){Object.assign(app.body,r.body);store.set('body',app.body);scheduleBody()}app.docId=r.id;app.docName=r.name;store.set('docId',r.id);store.set('docName',r.name)}location.hash='#work'};
/* ファイルのタブ（イラレと同じ）：開いている型紙をタブで切り替える。取り消し（⌘Z）の履歴はファイルごと */
{const DOCS={},UM={};let tabs=store.get('tabs',null);if(!Array.isArray(tabs))tabs=[];{const ok=new Set(recents().map(r=>r.id));tabs=tabs.filter(id=>ok.has(id)||id===app.docId)}
  const stash=()=>{if(!app.docId||!app.st)return;DOCS[app.docId]={st:app.st,body:JSON.parse(JSON.stringify(app.body||{})),name:app.docName};UM[app.docId]={u:undo.slice(),r:redo.slice()}};
  const addTab=id=>{if(!tabs.includes(id)){const i=tabs.indexOf(app._prevDoc);tabs.splice(i>=0?i+1:tabs.length,0,id)}store.set('tabs',tabs)};
  const restoreUM=id=>{const m=UM[id];undo.length=0;redo.length=0;if(m){undo.push(...m.u);redo.push(...m.r)}};
  const nameOf=id=>id===app.docId?app.docName:(DOCS[id]&&DOCS[id].name)||((recents().find(r=>r.id===id)||{}).name)||'無題の型紙';
  const nf=app.newFrom;app.newFrom=k=>{stash();app._prevDoc=app.docId;nf(k);undo.length=0;redo.length=0;addTab(app.docId);renderTabs()};
  const orc=app.openRecent;app.openRecent=id=>{if(id===app.docId){location.hash='#work';return}stash();app._prevDoc=app.docId;const had=UM[id];orc(id);restoreUM(id);addTab(app.docId);renderTabs()};
  app.switchTab=id=>{if(id===app.docId)return;const d=DOCS[id],r=recents().find(x=>x.id===id);if(!d&&r&&!r.st&&!rcLoaded){rcReady.then(()=>app.switchTab(id));return}if(!d&&!r){tabs=tabs.filter(x=>x!==id);store.set('tabs',tabs);renderTabs();toast('このファイルは見つかりません');return}
    stash();saveRecent();const src=d||r;load(src.st);store.set('st',app.st);if(src.body){Object.assign(app.body,src.body);store.set('body',app.body);scheduleBody()}app.docId=id;app.docName=src.name;store.set('docId',id);store.set('docName',src.name);restoreUM(id);renderTabs()};
  app.closeTab=id=>{const i=tabs.indexOf(id);if(i<0)return;if(id===app.docId)saveRecent();tabs.splice(i,1);store.set('tabs',tabs);delete UM[id];
    if(id===app.docId){const nx=tabs[Math.min(i,tabs.length-1)];if(nx){delete DOCS[id];app.switchTab(nx)}else{location.hash='#home'}}else delete DOCS[id];renderTabs()};
  /* 名前を変える：開いている型紙・タブだけ開いている型紙・一覧だけの型紙のどれでも。時刻を新しくして、ドライブにも上がるようにする */
  app.renameFile=async(id,n)=>{n=String(n||'').trim()||'無題の型紙';await rcReady;if(DOCS[id])DOCS[id].name=n;
    if(id===app.docId)app.renameDoc(n);else{const r=recents().find(x=>x.id===id);if(r){r.t=Date.now();app.rcRename(id,n)}}
    renderTabs();if(page==='home')app.homePanel();return n};
  /* 複製：中身をまるごと写した別の型紙を一覧に足す（今の画面は切り替えない） */
  app.dupFile=async id=>{await rcReady;if(id===app.docId)saveRecent();const r=recents().find(x=>x.id===id);if(!r||!r.st)return null;
    const c=JSON.parse(JSON.stringify(r));c.id='d'+Date.now().toString(36);c.name=nameOf(id)+' のコピー';c.t=Date.now();RC=[c,...recents()];rcPut(c);if(page==='home')app.homePanel();return c};
  app.fileName=nameOf;
  function renderTabs(){const cv=$('#cv');if(!cv)return;if(app.docId&&!tabs.includes(app.docId)){tabs.push(app.docId);store.set('tabs',tabs)}let el=$('#doctabs');if(!el){el=document.createElement('div');el.id='doctabs';el.className='doctabs';cv.appendChild(el);
      el.addEventListener('click',e=>{if(e.target.closest('[data-fmenu]'))return;const x=e.target.closest('[data-tx]');if(x){e.stopPropagation();app.closeTab(x.dataset.tx);return}const t=e.target.closest('[data-tab]');if(t){app.switchTab(t.dataset.tab);return}if(e.target.closest('[data-tnew]'))app.newFrom('empty')});
      el.addEventListener('auxclick',e=>{const t=e.target.closest('[data-tab]');if(t&&e.button===1)app.closeTab(t.dataset.tab)})}
    cv.classList.add('dt');const k=JSON.stringify([tabs,app.docId,tabs.map(nameOf)]);if(el.dataset.k===k)return;el.dataset.k=k;
    el.innerHTML=tabs.map(id=>`<div class="doctab${id===app.docId?' on':''}" data-tab="${id}" title="${esc(nameOf(id))}"><span class="dtn">${id===app.docId&&app.dirty?'● ':''}${esc(nameOf(id))}</span>${id===app.docId?'<button class="dtx dtm" data-fmenu="1" title="名前を変更・複製など" aria-label="このファイルのメニュー">▾</button>':''}<button class="dtx" data-tx="${id}" title="閉じる" aria-label="閉じる">×</button></div>`).join('')+`<button class="dtnew" data-tnew="1" title="新規ファイル" aria-label="新規ファイル">＋</button>`}
  app.renderTabs=renderTabs;setInterval(()=>{if(!document.hidden)renderTabs()},1000);setTimeout(renderTabs,300)}
const ago=t=>{const s=(Date.now()-t)/1000;return s<60?'たった今':s<3600?Math.floor(s/60)+'分前':s<86400?Math.floor(s/3600)+'時間前':s<86400*7?Math.floor(s/86400)+'日前':new Date(t).toLocaleDateString('ja-JP')};
const PTH={};
/* 今のバージョン（更新履歴のいちばん新しい版）。changes.js はこのファイルより後に読み込まれるので、そろってからもう一度入れる */
const verText=()=>{const c=PS.changes&&PS.changes.done&&PS.changes.done[0];return c?'v'+c.v:''};
addEventListener('DOMContentLoaded',()=>{const el=$('#home .hver');if(el)el.textContent=verText()});
app.homePanel=()=>{if(app.st&&!recents().some(r=>r.id===app.docId))saveRecent();const q=(($('#hq')||{}).value||'').trim();const L=recents().filter(r=>!q||r.name.includes(q));
  const tpl=Object.entries(PS.presets).map(([k,v])=>{if(!(k in PTH))try{PTH[k]=k==='empty'?'':thumbOf(v.make())}catch(e){PTH[k]=''}
    return `<button class="hcard" data-new="${k}"><div class="hth">${PTH[k]?`<img src="${PTH[k]}" alt="">`:'<span class="blank">＋</span>'}</div><div class="hnm">${esc(k==='empty'?'白紙から':v.name.replace(/（.*?）/,''))}</div><div class="hmt">${k==='empty'?'何もない型紙':v.tag||'テンプレート'}</div></button>`}).join('');
  const rc=L.map(r=>`<div class="hcard${r.id===app.docId?' cur':''}" role="button" tabindex="0" data-open="${r.id}">${r.id===app.docId?'<span class="tag">作業中</span>':''}<button class="hx" data-del="${r.id}" title="一覧から消す" aria-label="一覧から消す">✕</button><div class="hth">${r.thumb?`<img src="${r.thumb}" alt="">`:'<span class="blank">—</span>'}</div><button class="hmore" data-fmenu="1" title="名前を変更・複製など" aria-label="${esc(r.name)} のメニュー">⋯</button><div class="hnm" title="${esc(r.name)}">${esc(r.name)}</div><div class="hmt">${r.n}パーツ・${ago(r.t)}</div></div>`).join('');
  const had=document.activeElement&&document.activeElement.id==='hq';
  $('#home').innerHTML=`<aside class="hside"><div class="hlogo">Pattern <b>Studio</b><small class="hver">${esc(verText())}</small></div>
    <button class="btn primary" data-new="empty">＋ 新規作成</button><button class="btn" data-h="open">ファイルを開く…</button><button class="btn" data-h="cont">続きから編集</button>
    <button class="btn" data-h="lib">服のライブラリ</button><button class="btn" data-h="avatar">アバター編集</button><button class="btn" data-h="settings">設定</button>
    <p class="note">左上の「Pattern Studio」でこのホームに戻れます。型紙は自動で保存されます。</p></aside>
    <section class="hmain"><h2>ようこそ</h2><p class="note">最近の型紙を開くか、「テンプレートから新規作成」で始めてください。</p>
    <h3>最近使ったもの<input id="hq" class="hsearch" type="search" placeholder="名前で探す" value="${esc(q)}" aria-label="最近使ったものを名前で探す"></h3>${rc?`<div class="hgrid">${rc}</div>`:`<p class="hempty">${q?'見つかりません':'まだありません'}</p>`}
    <details class="hfold hnew" data-fold="tpl"${store.get('home.tpl',!rc&&!q)?' open':''}><summary>テンプレートから新規作成</summary><div class="hgrid">${tpl}</div></details></section>`;
  if(had){const i=$('#hq');i.focus();i.setSelectionRange(i.value.length,i.value.length)}};
/* ひな形・ドライブの一覧の開け閉めを覚えておく（toggle は上に伝わらないので capture で受ける） */
$('#home').addEventListener('toggle',e=>{const k=e.target.dataset&&e.target.dataset.fold;if(k&&e.target.isConnected&&store.get('home.'+k,null)!==e.target.open&&e.target._byUser)store.set('home.'+k,e.target.open)},true);
$('#home').addEventListener('click',e=>{const s=e.target.closest('summary');if(s&&s.parentNode.dataset.fold)s.parentNode._byUser=true},true);
$('#home').addEventListener('input',e=>{if(e.target.id==='hq')app.homePanel()});
$('#home').addEventListener('click',async e=>{const t=e.target;if(t.closest('[data-fmenu]'))return;const d=t.closest('[data-del]');if(d){e.stopPropagation();app.rcDel(d.dataset.del);app.homePanel();return}
  const n=t.closest('[data-new]');if(n){app.newFrom(n.dataset.new);return}const o=t.closest('[data-open]');if(o){app.openRecent(o.dataset.open);return}
  const h=t.closest('[data-h]');if(!h)return;const a=h.dataset.h;if(a==='cont')location.hash='#work';if(a==='avatar')location.hash='#avatar';if(a==='settings')location.hash='#settings';if(a==='open')app.openFile();if(a==='lib')app.openLibrary()});
$('#home').addEventListener('keydown',e=>{if(e.key==='Enter'){const o=e.target.closest('[data-open]');if(o&&e.target===o)app.openRecent(o.dataset.open)}});
/* ファイルを開く（デスクトップ版はOSのダイアログ、Web版はファイル選択） */
const validSt=d=>d&&Array.isArray(d.pieces)&&Array.isArray(d.seams)&&d.pieces.every(p=>Array.isArray(p.pts));
app.openText=(text,name)=>{try{if(/^%PDF/.test(text)){const j=PS.projectFrom&&PS.projectFrom(text);if(!j){toast('この .ai に型紙の情報はありません（「イラレから読み込む」で形だけ取り込めます）');return false}text=j}const d=JSON.parse(text);if(!validSt(d))throw 0;saveRecent();if(d.body){Object.assign(app.body,d.body);buildBody()}undo.push(JSON.stringify(app.st));load({pieces:d.pieces,seams:d.seams,guides:d.guides||[]});store.set('st',app.st);
  newDoc((name||'読み込んだ型紙').replace(/\.[^.]+$/,''));saveRecent();location.hash='#work';toast('読み込みました');return true}catch(e){toast('型紙ファイルとして読み込めません');return false}};
app.openFile=async()=>{if(window.desktop&&window.desktop.openPattern){const r=await window.desktop.openPattern();if(r&&app.openText(r.text,r.path.split(/[\\/]/).pop())&&app.onOpened)app.onOpened(r.path);return}
  const i=document.createElement('input');i.type='file';i.accept='.json,.psp,application/json';i.onchange=()=>{const f=i.files[0];if(!f)return;f.text().then(t=>app.openText(t,f.name))};i.click()};
addEventListener('beforeunload',saveRecent);
/* ---------- 柄合わせ：B 側パーツの柄の原点をずらして、縫い目の始まりで A 側とつなげる ---------- */
app.matchPattern=id=>{const m=app.st.seams.find(x=>x.id===id);if(!m)return;const qa=G.parts(m.a)[0],qb=G.parts(m.b)[0],A=piece(qa.p),B=piece(qb.p);if(!A||!B)return;
  const sa=G.sidePts(A,qa),sb=G.sidePts(B,qb);if(!sa||!sb)return;const rev=m.rev!=null?m.rev:!!m._rev,pa=sa[0],pb=rev?sb[sb.length-1]:sb[0];
  const O=P=>{if(P.texO)return P.texO;const b=G.bbox(G.flat(P.pts));return{x:b.x0,y:b.y0}},R=(v,deg)=>{const t=deg*Math.PI/180,c=Math.cos(t),s2=Math.sin(t);return{x:v.x*c-v.y*s2,y:v.x*s2+v.y*c}};
  const OA=O(A),u=R({x:pa.x-OA.x,y:pa.y-OA.y},G.grainDeg(A)),w=R(u,-G.grainDeg(B));
  app.apply(()=>{B.texO={x:+(pb.x-w.x).toFixed(3),y:+(pb.y-w.y).toFixed(3)};return true});setTimeout(refreshMats,50);
  if((A.print||'plain')!==(B.print||'plain')||(A.texCm||20)!==(B.texCm||20))toast('柄を合わせました（柄の種類や大きさがちがうので、少しずれます）');else toast(`「${B.name}」の柄を「${A.name}」に合わせました`)};
/* ---------- 名前から自動で配置 ---------- */
app.autoArrange=()=>{let n=0;app.apply(()=>{let side=0;for(const P of app.st.pieces){const nm=P.name||'',old=JSON.stringify([P.slot,P.top,P.leg]);
    if(/袖|そで|sleeve/i.test(nm)){P.slot=/右|right|\bR\b/i.test(nm)?'armR':/左|left|\bL\b/i.test(nm)?'armL':(side++%2?'armR':'armL')}
    else if(/後|うしろ|back/i.test(nm))P.slot='back';else if(/前|まえ|front/i.test(nm))P.slot='front';
    if(/スカート|パンツ|ズボン|skirt|pants|trouser/i.test(nm))P.top=1.045;
    /* パンツは左右の脚ごとに巻いて置く（名前に 左・右 があれば） */if(/パンツ|ズボン|スラックス|pants|trouser|slack|jean/i.test(nm)&&!/スカート|skirt/i.test(nm)){const lg=/右|right|\bR\b/i.test(nm)?'R':/左|left|\bL\b/i.test(nm)?'L':null;if(lg&&P.leg!==lg){P.leg=lg;delete P.t3}}else if(/身頃|シャツ|ブラウス|ジャケット|コート|ワンピース|body|bodice/i.test(nm)&&P.top==null)P.top=1.6;
    if(JSON.stringify([P.slot,P.top,P.leg])!==old){P.rf=(P.rf||0)+1;n++}}return n>0});toast(n?`${n} 個のパーツを置き直しました`:'置き場所が分かりません（名前に 前・後ろ・袖・左右 などを入れてください）')};
document.addEventListener('change',e=>{if(e.target.id!=='f-und')return;const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const mx=1600,k=Math.min(1,mx/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);
  const ratio=c.height/c.width,v=E.view,w=Math.round(Math.min(v.w*.6,100));app.apply(()=>{app.st.under={src:c.toDataURL('image/jpeg',.85),w,r:ratio,h:+(w*ratio).toFixed(2),x:+(v.x+v.w*.2).toFixed(1),y:+(v.y+v.h*.1).toFixed(1),op:.5};return true});toast('下絵を読み込みました（幅を実寸に合わせる）')};im.src=r.result};r.readAsDataURL(f)});
/* ---------- ファイルのドラッグ＆ドロップ（イラレと同じ：画面に落とすだけで読み込む） ----------
   画像 → 3D・2Dのパーツの上なら生地の画像、2Dの空いたところなら下絵。型紙ファイル（.pspattern / .json）→ 開く。複数でもまとめて */
const imgCanvas=(f,mx)=>new Promise((res,rej)=>{const fr=new FileReader();fr.onload=()=>{const im=new Image();im.onload=()=>{const k=Math.min(1,mx/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);res(c)};im.onerror=rej;im.src=fr.result};fr.onerror=rej;fr.readAsDataURL(f)});
const dropTarget=e=>{const t=document.elementFromPoint(e.clientX,e.clientY);if(!t)return null;if(t===canvas||t.closest&&t.closest('#v3')&&t.tagName==='CANVAS'){const h=S&&pick(e);return h?{k:'tex',P:piece(S.pieces[S.pid[h.i]].pc.id),where:'3D'}:{k:'none3'}}
  const sv=t.closest&&t.closest('#svg');if(sv){const q=E.toSvg?E.toSvg(e):null;if(q)for(const P of [...app.st.pieces].reverse()){if(P.hidden)continue;if(G.inside(G.flat(P.pts),q.x-P.ox,q.y-P.oy))return{k:'tex',P,where:'2D'}}return{k:'und',q}}return null};
let dropHL=null;const dropHint=(e,on)=>{if(!on){dropHL&&dropHL.remove();dropHL=null;return}if(!dropHL){dropHL=document.createElement('div');dropHL.className='dropHL';document.body.appendChild(dropHL)}const it=[...(e.dataTransfer.items||[])],img=it.some(x=>/^image\//.test(x.type)),T=img?dropTarget(e):null;
  dropHL.textContent=!img?'ここに落とすと開きます':T&&T.k==='tex'?`「${T.P.name}」の生地の画像にする`:T&&T.k==='und'?'下絵（トレース用）として置く':T&&T.k==='none3'?'布の上に落としてください':'2D の上（下絵）か、パーツの上（生地の画像）に落としてください';dropHL.style.left=(e.clientX+14)+'px';dropHL.style.top=(e.clientY+14)+'px'};
addEventListener('dragover',e=>{const dt=e.dataTransfer;if(!dt||![...dt.types].includes('Files'))return;e.preventDefault();dropHint(e,true)});
addEventListener('dragleave',e=>{if(!e.relatedTarget)dropHint(e,false)});
addEventListener('drop',async e=>{dropHint(e,false);const fs=[...(e.dataTransfer&&e.dataTransfer.files||[])];if(!fs.length)return;const imgs=fs.filter(f=>/^image\//.test(f.type)&&!/svg/.test(f.type)),pats=fs.filter(f=>/\.(pspattern|json)$/i.test(f.name));if(!imgs.length&&!pats.length)return;e.preventDefault();e.stopPropagation();
  for(const f of pats){const t=await f.text();app.openText(t,f.name)}
  if(imgs.length){const T=dropTarget(e);if(!T||T.k==='none3'){toast('画像は 2D の上（下絵）か、パーツの上（生地）に落としてください');return}const f=imgs[0];
    if(T.k==='tex'){const c=await imgCanvas(f,512),url=c.toDataURL('image/jpeg',.88),P=T.P;app.apply(()=>{P.texImg=url;P.texCm=P.texCm||20;return true});refreshMats();app.select({type:'piece',p:P.id});toast(`「${P.name}」の生地の画像にしました（${T.where}・柄の大きさは「画像1枚の大きさ」で変更）`)}
    else{const c=await imgCanvas(f,1600),ratio=c.height/c.width,v=E.view,w=Math.round(Math.min(v.w*.6,100));app.apply(()=>{app.st.under={src:c.toDataURL('image/jpeg',.85),w,r:ratio,h:+(w*ratio).toFixed(2),x:+T.q.x.toFixed(1),y:+T.q.y.toFixed(1),op:.5};return true});toast('下絵を置きました（幅を実寸に合わせる）')}}},true);
/* ---------- 平面モード（パーツを平らな板のまま体のまわりに置いて動かす） ---------- */
app.setFlat=(ids,on)=>{const L=ids?ids.map(piece).filter(Boolean):app.st.pieces;if(!L.length)return;app.apply(()=>{for(const P of L){if(on){/* 平面に戻す：最後に平面で並べ直していなければ、最後に体のまわりに配置した場所へ平らに置く */if(P.arrLast!=='t3f'&&F&&F.M&&!P.fresh3)try{P.t3f=C.arrT3f(P,F)}catch(e){}P.flat3=true}else{/* 平面での並びは t3f に残す：次に「平面に配置」したら最後の並びに戻る */delete P.flat3;delete P.fresh3;P.rf=(P.rf||0)+1}}return true});
  const any=app.st.pieces.some(P=>P.flat3);$('#tFlat').classList.toggle('on',any);toast(on?(ids?'平面にしました（V か G でドラッグ）':'全部を平面にしました。動かし終わったら「着せる」'):(ids?'体に着せ直します':'すべてのパーツを体に着せ直します'))};
/* ---------- 3Dペン ----------
   布・体・何もない所のどこにでも描ける。右上のバーで3つの描き方を切り替える（指・Apple Pencil だけで全部できる）。
   ・手描き：なぞった通りに線を引く　・点で描く：2Dのペンと同じ（タップで点・押したままドラッグでカーブ・点をドラッグで動かす）　・消す：3Dの線をなぞって消す
   できる物：1枚の布の上の線 → 型紙の線（2Dでもベジェのまま編集できる）／閉じた形 → 型紙／そのほか → 3Dの線（st.sk3）として残る
   指2本はいつでも視点の操作。Apple Pencil を使っている間は指1本でも視点を動かせる（手のひらで線が入らない） */
let pdrag=null,bz3=null,fh=null,penEr=null,penPencil=false;const penTouch=new Map();
const penMode=()=>app.opt.pen3m||(matchMedia('(pointer:coarse)').matches?'free':'pt');
const penR=e=>e.pointerType==='touch'?26:e.pointerType==='pen'?18:10;
const penMat=(c,top)=>new THREE.MeshBasicMaterial({color:new THREE.Color(c).convertSRGBToLinear(),depthTest:!top,toneMapped:false});
const penAdd=(o,ord)=>{o.renderOrder=ord;o.visible=false;o.frustumCulled=false;scene.add(o);return o};
const bzLine=penAdd(new THREE.Mesh(new THREE.BufferGeometry(),penMat(0xff7a1a,true)),12);
const bzHand=penAdd(new THREE.LineSegments(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0x2f7bff,depthTest:false})),12);
const penDot=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.fillStyle='#fff';g.beginPath();g.arc(32,32,30,0,7);g.fill();return new THREE.CanvasTexture(c)})();
const penPts=(c,size,ord)=>penAdd(new THREE.Points(new THREE.BufferGeometry(),new THREE.PointsMaterial({color:new THREE.Color(c).convertSRGBToLinear(),toneMapped:false,size:size*(matchMedia('(pointer:coarse)').matches?1.6:1),sizeAttenuation:false,depthTest:false,map:penDot,alphaTest:.5})),ord);
const bzEdge=penPts(0xff7a1a,11,13),bzPts=penPts(0xffffff,8,14),bzFirst=penPts(0xff7a1a,12,15);
/* 線は太さのある管で描く（1px の線は iPad では細すぎて見えない） */
const penTube=(W,r,closed)=>{const L=[];for(const w of W)if(!L.length||L[L.length-1].distanceTo(w)>1e-4)L.push(w);if(L.length<2)return new THREE.BufferGeometry();
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(L,!!closed&&L.length>2,'centripetal'),Math.min(700,Math.max(8,L.length*3)),r,6,!!closed&&L.length>2)};
const penPx=w=>camera.position.distanceTo(w)*Math.tan(camera.fov*Math.PI/360)*2/(canvas.clientHeight||600);
const penShow=(o,g,on)=>{o.geometry.dispose();o.geometry=g;o.visible=on;lastAct=performance.now()};
/* 残した3Dの線 */
const skGroup=new THREE.Group();scene.add(skGroup);let skRef;
function skDraw(){skRef=app.st.sk3;for(const o of skGroup.children.slice()){skGroup.remove(o);o.geometry.dispose();o.material.dispose()}
  for(const k of skRef||[]){const o=new THREE.Mesh(penTube(k.pts.map(p=>new THREE.Vector3(...p)),.003),penMat(k.c||'#ff7a1a',false));o.frustumCulled=false;skGroup.add(o)}lastAct=performance.now();penUI()}
const skSet=L=>{const snap=JSON.stringify(app.st);if(L.length)app.st.sk3=L;else delete app.st.sk3;app.commit(snap,false);skDraw()};
/* 画面の点 → 描く場所。布 → 体 → どちらもなければ ref（直前の点。なければ見ている中心）を通る、画面に平行な面の上 */
const penPlane=(e,ref)=>{ndcOf(e);const n=camera.getWorldDirection(new THREE.Vector3()),q=new THREE.Vector3();return ray.ray.intersectPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(n,ref||controls.target),q)?q:null};
const penHit=(e,ref)=>{const h=S&&pick(e);ndcOf(e);const b=bodyMesh&&bodyMesh.visible?ray.intersectObject(bodyMesh,false)[0]:null,o=ray.ray.origin;
  if(h&&!(b&&b.distance<o.distanceTo(h.point)-.03)){const p=S.pieces[S.pid[h.i]],q={w:h.point.clone(),on:'cloth',p};if(h.uv){const bb=bzPc(p);q.x=bb.x0+h.uv.x*(bb.w||1);q.y=bb.y0+(1-h.uv.y)*(bb.h||1)}else{q.x=S.PX[h.i];q.y=S.PY[h.i]}return q}
  if(b)return{w:b.point.clone(),on:'body'};const w=penPlane(e,ref);return w?{w,on:'air'}:null};
const bzPc=p=>G.bbox(G.flat(p.pc.pts));
const bzW=(p,x,y)=>{const k=S?S.pieces.indexOf(p):-1,b=k>=0&&C.bary(S,k,x,y);if(!b)return null;const [a,bb,c,u,v,w]=b;return new THREE.Vector3(S.x[a]*u+S.x[bb]*v+S.x[c]*w,S.y[a]*u+S.y[bb]*v+S.y[c]*w,S.z[a]*u+S.z[bb]*v+S.z[c]*w)};
const bzScr=v=>{const q=v.clone().project(camera),r=canvasRect();return{x:(q.x+1)/2*r.width+r.left,y:(1-q.y)/2*r.height+r.top}};
const penNear=(e,w)=>{const s=bzScr(w);return Math.hypot(s.x-e.clientX,s.y-e.clientY)};
/* ---- 線を整える ---- */
/* 間引き（tol より小さなふるえは捨てる）。2D でも 3D でも使う */
const penThin=(L,tol,dist)=>{if(L.length<3)return L.slice();const keep=new Set([0,L.length-1]),st=[[0,L.length-1]];while(st.length){const [i,j]=st.pop();let m=-1,md=tol;for(let k=i+1;k<j;k++){const d=dist(L[i],L[j],L[k]);if(d>md){md=d;m=k}}if(m>0){keep.add(m);st.push([i,m],[m,j])}}return[...keep].sort((a,b)=>a-b).map(k=>L[k])};
const penD2=(a,b,q)=>G.proj(a,b,q.x,q.y).d,penD3=(a,b,q)=>new THREE.Line3(a,b).closestPointToPoint(q,true,new THREE.Vector3()).distanceTo(q);
/* 点の列 → なめらかなアンカーとハンドル（はっきり曲がった角は角のまま） */
const penSmooth=(L,closed)=>{const n=L.length,f=v=>+v.toFixed(2);return L.map((p,i)=>{const q=G.P(f(p.x),f(p.y)),a=closed?L[(i-1+n)%n]:L[i-1],b=closed?L[(i+1)%n]:L[i+1];if(!a||!b||n<3)return q;
  const u=[p.x-a.x,p.y-a.y],v=[b.x-p.x,b.y-p.y],lu=Math.hypot(...u),lv=Math.hypot(...v);if(!lu||!lv||(u[0]*v[0]+u[1]*v[1])/(lu*lv)<.6)return q;
  const t=[u[0]/lu+v[0]/lv,u[1]/lu+v[1]/lv],lt=Math.hypot(...t);q.hi={x:f(-t[0]/lt*lu/3),y:f(-t[1]/lt*lu/3)};q.ho={x:f(t[0]/lt*lv/3),y:f(t[1]/lt*lv/3)};return q})};
/* ---- 描いた物を残す ---- */
/* 1枚の布の上の線 → 型紙の線 */
function penToLine(P,pts,closed){if(!closed){delete pts[0].hi;delete pts[pts.length-1].ho}
  app.apply(()=>{const O=PS.newPiece('3Dペンの線',[],{kind:'line',fabric:null,color:'none',ox:P.ox,oy:P.oy,lyr:P.lyr});if(P.grp)O.grp=P.grp;delete O.lines;O.pts=pts;if(!closed)O.open=true;app.st.pieces.push(O);app.select({type:'piece',p:O.id});return true});
  toast(`「${P.name}」の上に${closed?'閉じた':''}線を描きました。2Dでも編集できます`)}
/* 開いた線 → 3Dの線。表面にめり込んで切れないよう、描いた向きの手前へ少し浮かせる */
function penToSketch(W){const L=penThin(W,.0015,penD3).slice(0,600).map(w=>w.clone().addScaledVector(camera.position.clone().sub(w).normalize(),.003).toArray().map(v=>+v.toFixed(4)));if(L.length<2)return;
  skSet([...(app.st.sk3||[]),{id:G.uid('s3'),pts:L}]);toast('3Dの線を描きました')}
/* 何もない所に描いた閉じた形 → 描いた場所・向きのままの平らな型紙 */
function penToFlat(W){if(!F)return;const c=new THREE.Vector3(),n=new THREE.Vector3();for(const w of W)c.add(w);c.divideScalar(W.length);
  W.forEach((a,i)=>{const b=W[(i+1)%W.length];n.add(new THREE.Vector3().crossVectors(a.clone().sub(c),b.clone().sub(c)))});if(n.length()<2e-4){toast('小さすぎます。もう少し大きく描いてください');return}
  n.normalize();if(n.dot(camera.position.clone().sub(c))<0)n.negate();let up=new THREE.Vector3(0,1,0);if(Math.abs(n.y)>.95)up.set(0,1,0).applyQuaternion(camera.quaternion);
  const X=new THREE.Vector3().crossVectors(up,n).normalize(),Y=new THREE.Vector3().crossVectors(n,X),at=w=>{const d=w.clone().sub(c);return{x:d.dot(X)*100,y:-d.dot(Y)*100}};
  let pts=penThin(W.map(at),.35,penD2);if(pts.length>3&&Math.hypot(pts[0].x-pts[pts.length-1].x,pts[0].y-pts[pts.length-1].y)<1.5)pts.pop();if(pts.length<3){toast('小さすぎます。もう少し大きく描いてください');return}
  const x0=Math.min(...pts.map(p=>p.x)),y0=Math.min(...pts.map(p=>p.y));let ox=0,oy=0;{let mx=-1e9,my=1e9;for(const Q of app.st.pieces){if(Q.hidden)continue;const b=G.bbox(G.fl(Q));mx=Math.max(mx,(Q.ox||0)+b.x1);my=Math.min(my,(Q.oy||0)+b.y0)}if(mx>-1e9){ox=+(mx+8).toFixed(1);oy=+my.toFixed(1)}}
  app.apply(()=>{const P=PS.newPiece('3Dペン'+(app.st.pieces.length+1),[],{ox,oy,color:'#6a7f9a'});P.pts=penSmooth(pts.map(p=>({x:p.x-x0,y:p.y-y0})),true);P.slot='front';P.flat3=true;P.fresh3=1;
    const b=G.bbox(G.flat(P.pts)),m=c.clone().addScaledVector(X,(b.cx+x0)/100).addScaledVector(Y,-(b.cy+y0)/100),o=C.flatC(P,F),r=new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X,Y,n),'ZYX'),k=180/Math.PI;
    P.t3f={x:+((m.x-o[0])*100).toFixed(2),y:+((m.y-o[1])*100).toFixed(2),z:+((m.z-o[2])*100).toFixed(2),rx:+(r.x*k).toFixed(1),ry:+(r.y*k).toFixed(1),rz:+(r.z*k).toFixed(1)};P.arrLast='t3f';app.st.pieces.push(P);app.select({type:'piece',p:P.id});return true});
  toast('型紙を作りました（描いた場所に置きました）')}
/* ---- 点で描く ----
   bz3.p があれば1枚の布の上（アンカーは型紙の座標）、なければ自由（アンカーは3Dの座標）。布から外れた点を置くと、そこで自由に切り替わる */
const bzAnchorW=A=>bz3.p?bzW(bz3.p,A.x,A.y):A.w;
const bzEndW=(A,h)=>bz3.p?bzW(bz3.p,A.x+h.x,A.y+h.y):A.w.clone().add(h);
function bzFree(){if(!bz3.p)return;bz3.A=bz3.A.map(a=>{const w=bzAnchorW(a);if(!w)return null;const o={w,on:'cloth'};for(const k of ['hi','ho'])if(a[k]){const e=bzEndW(a,a[k]);if(e)o[k]=e.sub(w)}return o}).filter(Boolean);bz3.p=null}
/* 区間 A → B をなめらかに点へ */
function bzSeg(A,B,n){const out=[];if(!bz3.p){const a=A.w,b=B.w,c1=a.clone().add(A.ho||new THREE.Vector3()),c2=b.clone().add(B.hi||new THREE.Vector3());for(let k=1;k<=n;k++){const t=k/n,u=1-t;out.push(new THREE.Vector3().addScaledVector(a,u*u*u).addScaledVector(c1,3*u*u*t).addScaledVector(c2,3*u*t*t).addScaledVector(b,t*t*t))}return out}
  const c=[A,{x:A.x+(A.ho?A.ho.x:0),y:A.y+(A.ho?A.ho.y:0)},{x:B.x+(B.hi?B.hi.x:0),y:B.y+(B.hi?B.hi.y:0)},B];for(let k=1;k<=n;k++){const q=G.bez(c,k/n),w=bzW(bz3.p,q.x,q.y);if(w)out.push(w)}return out}
const bzPath=(A,closed,n)=>{const W=[],w0=A.length&&bzAnchorW(A[0]);if(w0)W.push(w0);for(let k=0;k+1<A.length;k++)W.push(...bzSeg(A[k],A[k+1],n));if(closed&&A.length>1)W.push(...bzSeg(A[A.length-1],A[0],n));return W};
function bzDraw(){penUI();if(!bz3){for(const o of [bzLine,bzHand,bzPts,bzEdge,bzFirst])o.visible=false;lastAct=performance.now();return}const A=bz3.A,W=bzPath(A,false,16),hv=bz3.hover;
  if(hv&&A.length&&!bz3.drag){if(!bz3.p)W.push(...bzSeg(A[A.length-1],{w:hv.w},16));else if(hv.p===bz3.p)W.push(...bzSeg(A[A.length-1],{x:hv.x,y:hv.y},16));else W.push(hv.w)}
  penShow(bzLine,W.length>1?penTube(W,penPx(W[0])*2):new THREE.BufferGeometry(),W.length>1);
  const set=(o,L)=>penShow(o,new THREE.BufferGeometry().setFromPoints(L),L.length>0),AW=A.map(bzAnchorW).filter(Boolean);set(bzPts,AW);set(bzEdge,AW);set(bzFirst,AW.slice(0,1));
  const H=[];A.forEach(a=>{const w=bzAnchorW(a);if(!w)return;for(const h of [a.hi,a.ho]){const e2=h&&bzEndW(a,h);if(e2)H.push(w,e2)}});set(bzHand,H)}
function bzCancel(){bz3=null;bzDraw();controls.enabled=true;$('#help3').textContent=HINTS3[app.tool3]||''}
function bzBack(){if(!bz3)return;bz3.A.pop();bz3.hover=null;if(!bz3.A.length)bzCancel();else{bzDraw();bzHint()}}
function bzHint(){$('#help3').textContent=bz3.A.length<2?'タップで点を置く（ドラッグでカーブ）':'続けて点を置く・最初の点で閉じる・最後の点をタップで終わり・ドラッグで点を移動'}
/* 点を q へ（布の上だけの線で q が布の外なら、自由に切り替えてから） */
const bzPut=(q,k)=>{if(bz3.p&&q.p!==bz3.p)bzFree();const o=bz3.p?{x:q.x,y:q.y}:{w:q.w,on:q.on};if(k==null)bz3.A.push(o);else Object.assign(bz3.A[k],o)};
function bzDown(e){const A=bz3?bz3.A:[];let k=-1,bd=penR(e);A.forEach((a,i)=>{const w=bzAnchorW(a),d=w?penNear(e,w):1e9;if(d<bd||(d===bd&&i===0)){bd=d;k=i}});
  if(k<0){const last=A.length&&bzAnchorW(A[A.length-1]),q=penHit(e,last||null);if(!q)return;if(!bz3)bz3={A:[],p:q.p||null};bzPut(q);k=bz3.A.length-1;bz3.drag={k,x:e.clientX,y:e.clientY,on:false,add:true}}
  else bz3.drag={k,x:e.clientX,y:e.clientY,on:false,add:false};bz3.hover=null;bzDraw();bzHint()}
function bzMove(e){const d=bz3.drag;if(!d.on&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<(e.pointerType==='touch'?10:4))return;d.on=true;const a=bz3.A[d.k];
  if(!d.add){const q=penHit(e,bzAnchorW(a));if(q)bzPut(q,d.k);bzDraw();return}
  if(bz3.p){const q=penHit(e);if(!q||q.p!==bz3.p)return;a.ho={x:q.x-a.x,y:q.y-a.y};a.hi={x:-a.ho.x,y:-a.ho.y}}else{const w=penPlane(e,a.w);if(!w)return;a.ho=w.sub(a.w);a.hi=a.ho.clone().negate()}bzDraw()}
function bzUp(){const d=bz3.drag;bz3.drag=null;const n=bz3.A.length;if(!d.on&&!d.add){if(d.k===0&&n>=2){bzFinish(true);return}if(d.k===n-1&&n>=2){bzFinish(false);return}}bzDraw()}
function bzFinish(closed){const d=bz3;if(!d)return;/* 同じ所に重なった点は1つに */const A=[];for(const a of d.A){const L=A[A.length-1];if(L&&(d.p?Math.hypot(L.x-a.x,L.y-a.y)<.3:L.w.distanceTo(a.w)<.003)){if(a.ho&&!L.ho){L.ho=a.ho;L.hi=a.hi}continue}A.push(a)}
  if(A.length<2){bzCancel();toast('点を2つ以上置いてください');return}
  const W=d.p?null:bzPath(A,closed,12);bzCancel();if(d.p){const P=piece(d.p.pc.id);if(!P)return;const f=v=>+v.toFixed(2),big=h=>h&&Math.hypot(h.x,h.y)>.05;
    penToLine(P,A.map(a=>{const q=G.P(f(a.x),f(a.y));for(const k of ['hi','ho'])if(big(a[k]))q[k]={x:f(a[k].x),y:f(a[k].y)};return q}),closed);return}
  if(!closed)penToSketch(W);else if(A.filter(a=>a.on!=='air').length>=A.length/2)pen3Avatar(W);else penToFlat(W)}
/* ---- 手描き ---- */
const fhDraw=()=>{if(fh._r)return;fh._r=requestAnimationFrame(()=>{if(!fh)return;fh._r=0;const W=fh.L.map(q=>q.w);penShow(bzLine,W.length>1?penTube(W,penPx(W[0])*2):new THREE.BufferGeometry(),W.length>1)})};
const fhAt=(e,x,y)=>{const L=fh.L,l=L[L.length-1],q=penHit({clientX:x,clientY:y},l&&l.w);if(q){q.sx=x;q.sy=y;L.push(q);fhDraw()}};
function fhMove(e){/* 指のふるえを少しならす */const k=e.pointerType==='mouse'?.75:.5;fh.x+=(e.clientX-fh.x)*k;fh.y+=(e.clientY-fh.y)*k;const l=fh.L[fh.L.length-1];if(!l||Math.hypot(fh.x-l.sx,fh.y-l.sy)>=3)fhAt(e,fh.x,fh.y)}
function fhUp(e){const l0=fh.L[fh.L.length-1];if(l0&&Math.hypot(e.clientX-l0.sx,e.clientY-l0.sy)>=2)fhAt(e,e.clientX,e.clientY);const L=fh.L;fhStop();let len=0;for(let i=1;i<L.length;i++)len+=Math.hypot(L[i].sx-L[i-1].sx,L[i].sy-L[i-1].sy);
  if(L.length<2||len<8){toast('なぞって描く（点なら右上の「点で描く」）');return}
  const a=L[0],b=L[L.length-1],closed=len>90&&Math.hypot(a.sx-b.sx,a.sy-b.sy)<Math.min(penR(e),len*.15),W=L.map(q=>q.w);
  /* ほとんどが同じ1枚の布の上なら、少しはみ出しても型紙の線にする */const cnt=new Map();for(const q of L)if(q.p)cnt.set(q.p,(cnt.get(q.p)||0)+1);const top=[...cnt].sort((x,y)=>y[1]-x[1])[0];
  if(top&&top[1]>=L.length*.8&&top[1]>1){const P=piece(top[0].pc.id);if(!P)return;const pts=penThin(L.filter(q=>q.p===top[0]).map(q=>({x:q.x,y:q.y})),.25,penD2);if(closed&&pts.length>3)pts.pop();penToLine(P,penSmooth(pts,closed),closed);return}
  if(!closed)penToSketch(W);else if(L.filter(q=>q.on!=='air').length>=L.length/2)pen3Avatar(W);else penToFlat(W)}
function fhStop(){if(fh&&fh._r)cancelAnimationFrame(fh._r);fh=null;bzDraw()}
/* ---- 消す ---- */
function penErase(e){const R=penR(e),hit=k=>{let a=null;for(const p of k.pts){const v=new THREE.Vector3(...p),b=bzScr(v);if(a&&G.proj(a,b,e.clientX,e.clientY).d<R*.6)return true;a=b}return false};
  (app.st.sk3||[]).forEach((k,i)=>{if(!penEr.has(k.id)&&hit(k)){penEr.add(k.id);if(skGroup.children[i])skGroup.children[i].visible=false;lastAct=performance.now()}})}
function penEraseEnd(){const D=penEr;penEr=null;if(D.size)skSet((app.st.sk3||[]).filter(k=>!D.has(k.id)));else if(!(app.st.sk3||[]).length)toast('消せる3Dの線がありません（布の線は2Dで消せます）')}
/* ---- 指・ペン・マウス ---- */
const penBusy=()=>!!(fh||penEr||bz3&&bz3.drag);let penId=null;
/* 2本目の指が来たら、描きかけを取り消して視点の操作に渡す */
function penAbort(){if(fh)fhStop();if(penEr){penEr=null;skDraw()}if(bz3&&bz3.drag){const d=bz3.drag;bz3.drag=null;if(d.add)bzBack();else bzDraw()}penId=null;controls.enabled=true}
function penDown(e){if(PS.penFeed)return false;if(e.pointerType==='pen')penPencil=true;
  if(e.pointerType==='touch'){if(e.isPrimary)penTouch.clear();penTouch.set(e.pointerId,e);
    if(penPencil){if(penBusy())return true;return false}
    if(penTouch.size>1){if(penBusy()&&penTouch.has(penId)){const f=penTouch.get(penId);penAbort();PS.penFeed=true;try{canvas.dispatchEvent(new PointerEvent('pointerdown',{pointerId:f.pointerId,pointerType:'touch',isPrimary:true,bubbles:true,cancelable:true,clientX:f.clientX,clientY:f.clientY,button:0,buttons:1}))}finally{PS.penFeed=false}}return false}}
  if(penBusy())return true;penId=e.pointerId;controls.enabled=false;try{canvas.setPointerCapture(e.pointerId)}catch(_){}
  const m=e.altKey&&!bz3?'free':penMode();if(m==='del'){penEr=new Set();penErase(e)}else if(m==='free'){fh={L:[],x:e.clientX,y:e.clientY};fhAt(e,e.clientX,e.clientY)}else bzDown(e);return true}
addEventListener('pointermove',e=>{if(penTouch.has(e.pointerId))penTouch.set(e.pointerId,e);if(app.tool3!=='pen3')return;
  if(penBusy()){if(e.pointerId!==penId)return;if(fh)fhMove(e);else if(penEr)penErase(e);else bzMove(e);return}
  if(bz3&&e.pointerType!=='touch'&&!e.buttons&&e.target===canvas){const A=bz3.A;bz3.hover=penHit(e,bzAnchorW(A[A.length-1]));bzDraw()}});
addEventListener('pointerup',e=>{penTouch.delete(e.pointerId);if(!penBusy()||e.pointerId!==penId)return;penId=null;controls.enabled=true;if(fh)fhUp(e);else if(penEr)penEraseEnd();else bzUp()});
/* 取り消しは本物だけ（長押しの判定などが作る合図では止めない） */addEventListener('pointercancel',e=>{if(!e.isTrusted)return;penTouch.delete(e.pointerId);if(penBusy()&&e.pointerId===penId)penAbort()});
/* ---- 右上のバー ---- */
const penBar=document.createElement('div');penBar.className='pen3bar';penBar.setAttribute('role','toolbar');penBar.setAttribute('aria-label','3Dペン');penBar.style.display='none';stage.appendChild(penBar);
function penUI(){const on=app.tool3==='pen3'&&page==='work';penBar.style.display=on?'':'none';if(!on)return;const m=penMode(),n=bz3?bz3.A.length:0,b=(k,t,c,dis)=>`<button type="button" data-pn="${k}"${c?` class="${c}"`:''}${dis?' disabled':''}>${t}</button>`;
  const h=b('free','手描き',m==='free'?'on':'')+b('pt','点で描く',m==='pt'?'on':'')+b('del','消す',m==='del'?'on':'')+'<i></i>'+b('undo','戻す')+(n?b('close','閉じる','',n<3)+b('ok','完了','pri',n<2)+b('x','やめる'):'');if(penBar._h!==h){penBar._h=h;penBar.innerHTML=h}}
penBar.addEventListener('pointerdown',e=>e.stopPropagation());
penBar.addEventListener('click',e=>{const b=e.target.closest('[data-pn]');if(!b)return;e.stopPropagation();b.blur();const k=b.dataset.pn;if(k==='undo'){if(bz3)bzBack();else doUndo()}else if(k==='close')bzFinish(true);else if(k==='ok')bzFinish(false);else if(k==='x')bzCancel();else{if(bz3)bzCancel();app.opt.pen3m=k;store.set('opt',app.opt);penUI()}});
canvas.addEventListener('dblclick',e=>{if(bz3&&app.tool3==='pen3'){e.preventDefault();e.stopPropagation();bzFinish(false)}});
/* マーベラスと同じ：3D のパーツをダブルクリック → 2D の同じパーツを選んで、2D の真ん中に見せる（ズームはそのまま） */
canvas.addEventListener('dblclick',e=>{if(app.tool3!=='grab'||bz3)return;setTimeout(()=>{const P=app.sel.type==='piece'&&piece(app.sel.p);if(!P||!E.view)return;const b=G.bbox(G.flat(P.pts)),v=E.view;v.x=b.cx+P.ox-v.w/2;v.y=b.cy+P.oy-v.h/2;E.render();const el=document.querySelector(`#svg .pc[data-p="${P.id}"]`);if(el){el.classList.add('flashP');setTimeout(()=>el.classList.remove('flashP'),800)}toast(`2D で「${P.name}」を選びました`)},60)});
addEventListener('keydown',e=>{if(!bz3||app.tool3!=='pen3'||e.target.closest&&e.target.closest('input,textarea,select,.dlg'))return;
  if(e.key==='Enter')bzFinish(false);else if(e.key==='Escape')bzCancel();else if(e.key==='Backspace'||e.key==='Delete')bzBack();else return;e.preventDefault();e.stopImmediatePropagation()},true);
/* 3Dペン（体の上）：体のまわりに描いた閉じた線を、体の軸まわりに開いて平らな型紙にする */
function pen3Avatar(W){if(W.length<6){toast('体の上を囲むようにドラッグしてください');return}
  const bb=new THREE.Box3().setFromObject(bodyMesh),cx=(bb.min.x+bb.max.x)/2,cz=(bb.min.z+bb.max.z)/2;
  let sx=0,sz=0,rs=0;for(const w of W){const dx=w.x-cx,dz=w.z-cz,r=Math.hypot(dx,dz)||1;sx+=dx/r;sz+=dz/r;rs+=r}const R=rs/W.length+.01,th=Math.atan2(sx,sz);
  const back=Math.abs(th)>Math.PI*2/3,c0=back?(th>0?th-Math.PI:th+Math.PI):th,wr=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a};
  /* 前：右へ行くほど +、後ろ：外から見て右が + になるよう角度の向きを変える */
  const ang=w=>{const t=Math.atan2(w.x-cx,w.z-cz);return back?wr(t-Math.PI):t};
  let pts=W.map(w=>({x:wr(ang(w)-c0)*R*100,y:-w.y*100}));
  {const keep=[pts[0]],rec=(i,j)=>{let m=-1,md=.35;for(let k=i+1;k<j;k++){const q=G.proj(pts[i],pts[j],pts[k].x,pts[k].y);if(q.d>md){md=q.d;m=k}}if(m>0){rec(i,m);keep.push(pts[m]);rec(m,j)}};rec(0,pts.length-1);keep.push(pts[pts.length-1]);const ord=new Map(pts.map((p,i)=>[p,i]));pts=keep.sort((a,b)=>ord.get(a)-ord.get(b))}
  if(Math.hypot(pts[0].x-pts[pts.length-1].x,pts[0].y-pts[pts.length-1].y)<3)pts.pop();if(pts.length<3){toast('形が小さすぎます');return}
  const x0=Math.min(...pts.map(p=>p.x)),y0=Math.min(...pts.map(p=>p.y)),x1=Math.max(...pts.map(p=>p.x)),yTop=-y0/100;
  /* 一番上の高さ（体の寸法に合わせる前の高さ）を逆算 */
  let lo=0,hi=2.4;for(let k=0;k<30;k++){const m=(lo+hi)/2;if(F.M.map(m)+(F.M.dy||0)<yTop)lo=m;else hi=m}
  let ox=0,oy=0;{let mx=-1e9,my=1e9;for(const Q of app.st.pieces){if(Q.hidden)continue;const b=G.bbox(G.fl(Q));mx=Math.max(mx,(Q.ox||0)+b.x1);my=Math.min(my,(Q.oy||0)+b.y0)}if(mx>-1e9){ox=+(mx+8).toFixed(1);oy=+my.toFixed(1)}}
  app.apply(()=>{const P=PS.newPiece('3Dペン'+(app.st.pieces.length+1),[],{ox,oy,color:'#6a7f9a',top:+lo.toFixed(3)});P.pts=penSmooth(pts.map(p=>({x:p.x-x0,y:p.y-y0})),true);P.slot=back?'back':'front';P.shift=+(c0*R*100).toFixed(1);P.ax=+(-x0).toFixed(2);app.st.pieces.push(P);app.select({type:'piece',p:P.id});return true});
  toast('型紙を作りました（2Dに追加）')}
/* ---------- 歩くアニメ（体の形と距離場を前もって作り、順にくり返す） ---------- */
let walking=null;
async function walkAnim(on,spec,period,label){if(on===undefined)on=!walking;if(!on){if(walking)walking.stop=true;return}
  if(walking||posing)return;if(app.body.model==='simple'){toast('この体型モデルでは歩くアニメは使えません');return}
  const keep={...app.body},K=spec?spec.length:20,frames=[];walking={stop:false,frames:null};const PER=period||1150;$('#tWalk').classList.add('on');
  for(let k=0;k<K;k++){if(walking.stop)break;const ph=k/K*2*Math.PI,s=Math.sin(ph),c=Math.cos(ph),o={...keep};PK.forEach(q=>o[q]=0);
    /* 自然な歩き方：脚は前後に振りながら、前へ出す途中（遊脚）でひざを深く曲げ、着地の前に伸ばす。腕は脚と逆に振り、前に来た腕のひじを少し曲げる */Object.assign(o,spec?spec[k]:{armAngle:13,legSpread:1,swingL:-17*s,swingR:17*s,elbowL:10+12*Math.max(0,-s),elbowR:10+12*Math.max(0,s),legFwdL:3+20*s,legFwdR:3-20*s,kneeL:4+32*Math.pow(Math.max(0,c),1.5)+5*Math.max(0,-s),kneeR:4+32*Math.pow(Math.max(0,-c),1.5)+5*Math.max(0,s)});
    const Fk=PS.body.bake(o),m=PS.body.mesh(Fk);frames.push({F:Fk,pos:m.pos,nrm:m.nrm,ey:Fk.M.eyes?Fk.M.eyes.map(E=>E.c[1]):null});$('#status').textContent=`${label||'歩くアニメ'}を準備中… ${k+1}/${K}`;await new Promise(r=>setTimeout(r,0))}
  if(walking.stop||!bodyMesh){walking=null;$('#tWalk').classList.remove('on');return}
  const g=bodyMesh.geometry;if(g.attributes.position.count*3!==frames[0].pos.length){walking=null;$('#tWalk').classList.remove('on');toast('この体型では歩くアニメを作れません');return}
  walking.frames=frames;const t0=performance.now(),base=hairMeshObj&&hairMeshObj.userData.base;if(!playing)togglePlay();toast('歩くアニメ：もう一度押すと停止');
  /* 録画は選べる（表示＞歩くアニメを録画する）。止めたときに動画（webm）で保存 */
  if(app.opt.walkRec&&canvas.captureStream&&window.MediaRecorder){const ty=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));if(ty){const rec=new MediaRecorder(canvas.captureStream(30),{mimeType:ty,videoBitsPerSecond:6e6}),ch=[];rec.ondataavailable=e=>{if(e.data.size)ch.push(e.data)};
    rec.onstop=()=>{const u=URL.createObjectURL(new Blob(ch,{type:'video/webm'})),a=document.createElement('a');a.href=u;a.download='walk.webm';document.body.appendChild(a);a.click();a.remove();toast('歩くアニメの動画を保存しました')};rec.start();walking.rec=rec;toast('録画中：もう一度押すと保存します')}}
  const tmp=new Float32Array(frames[0].pos.length),tn=new Float32Array(frames[0].nrm.length);
  /* アニメの進み方はシミュレーションの時間に合わせる（計算が重くて布が遅れても、体だけ先に行って服が置いていかれないように） */let phT=0,lastS=null,lastW=performance.now(),noAdv=0;
  (function lp(){if(walking.stop){if(walking.rec&&walking.rec.state!=='inactive')walking.rec.stop();walking=null;$('#tWalk').classList.remove('on');app.body=keep;buildBody();if(S){S.F=F;S.settled=false;S.wake=S.t}status();return}
    {const now=performance.now();let d=now-lastW;lastW=now;if(S&&playing&&typeof S.t==='number'){if(lastS==null)lastS=S.t;let ds=S.t-lastS;lastS=S.t;if(!(ds>=0)||ds>.25)ds=0;if(ds>0){noAdv=0;d=Math.min(d,ds*1000)}else{noAdv+=d;if(noAdv<300)d=0}}phT+=Math.min(d,60)}
    const f=(phT/PER%1)*K,k0=Math.floor(f)%K,k1=(k0+1)%K,km=(k0-1+K)%K,k2=(k1+1)%K,u=f-Math.floor(f),A=frames[k0],B=frames[k1],P0=frames[km].pos,P3=frames[k2].pos;
    /* なめらかにつなぐ（キャットマル・ロム曲線）：コマとコマの間がカクカクしない */const u2=u*u,u3=u2*u,w0=-.5*u3+u2-.5*u,w1=1.5*u3-2.5*u2+1,w2=-1.5*u3+2*u2+.5*u,w3=.5*u3-.5*u2;
    for(let i=0;i<tmp.length;i++){tmp[i]=P0[i]*w0+A.pos[i]*w1+B.pos[i]*w2+P3[i]*w3;tn[i]=A.nrm[i]+(B.nrm[i]-A.nrm[i])*u}
    g.attributes.position.array.set(tmp);g.attributes.normal.array.set(tn);g.attributes.position.needsUpdate=g.attributes.normal.needsUpdate=true;g.computeBoundingSphere();
    const nf=u<.5?A:B;F=nf.F;if(S){S.F=F;S.settled=false;S.wake=S.t}followUpd(g.attributes.position.array);
    requestAnimationFrame(lp)})()}
app.walkAnim=walkAnim;
/* 走るアニメ：腕を曲げて大きく振り、脚を大きく前後に・膝を深く（歩くより速い周期） */app.runAnim=()=>{if(walking){walking.stop=true;return}const K=12,spec=[];for(let k=0;k<K;k++){const ph=k/K*2*Math.PI,s2=Math.sin(ph),c=Math.cos(ph);spec.push({armAngle:14,elbow:0,elbowL:85,elbowR:85,swingL:-32*s2,swingR:32*s2,legFwdL:28*s2,legFwdR:-28*s2,kneeL:10+42*Math.max(0,c),kneeR:12+48*Math.max(0,-c)})}walkAnim(true,spec,720,'走るアニメ')};
/* ---------- モーション読み込み（BVH）：骨の動きから、腕・ひじ・脚・ひざの角度を取り出して動かす ---------- */
function parseBVH(txt){const T=txt.split(/\s+/).filter(Boolean);let i=0;const joints=[],stack=[];let cur=null;
  while(i<T.length&&T[i]!=='MOTION'){const t=T[i++];if(t==='ROOT'||t==='JOINT'){const j={name:T[i++],parent:cur,off:[0,0,0],ch:[],ci:0};joints.push(j);stack.push(cur);cur=j}else if(t==='End'){i++;const j={name:(cur?cur.name:'')+'_end',parent:cur,off:[0,0,0],ch:[],end:true};joints.push(j);stack.push(cur);cur=j}else if(t==='OFFSET'){cur.off=[+T[i],+T[i+1],+T[i+2]];i+=3}else if(t==='CHANNELS'){const n=+T[i++];cur.ch=T.slice(i,i+n);i+=n}else if(t==='}'){cur=stack.pop()}}
  i++;if(T[i]==='Frames:')i++;const nf=+T[i++];if(T[i]==='Frame')i+=2;const ft=+T[i++];let ci=0;for(const j of joints){j.ci=ci;ci+=j.ch.length}const frames=[];for(let f=0;f<nf&&i<T.length;f++){frames.push(T.slice(i,i+ci).map(Number));i+=ci}return{joints,frames,ft}}
function bvhPose(B,fr){const W=new Map(),M=THREE.Matrix4,E=new THREE.Euler();
  for(const j of B.joints){const m=new M(),p=j.off.slice();const R=new M();for(let c=0;c<j.ch.length;c++){const nm=j.ch[c],v=fr[j.ci+c];if(nm==='Xposition')p[0]+=v;else if(nm==='Yposition')p[1]+=v;else if(nm==='Zposition')p[2]+=v;else{const r=new M(),a=v*Math.PI/180;if(nm==='Xrotation')r.makeRotationX(a);else if(nm==='Yrotation')r.makeRotationY(a);else r.makeRotationZ(a);R.multiply(r)}}
    m.makeTranslation(p[0],p[1],p[2]).multiply(R);const w=j.parent?W.get(j.parent).clone().multiply(m):m;W.set(j,w)}
  const pos=re=>{const j=B.joints.find(q=>re.test(q.name.replace(/^.*:/,'')));return j?new THREE.Vector3().setFromMatrixPosition(W.get(j)):null};
  const J={hip:pos(/^(Hips|pelvis|root)$/i),neck:pos(/^(Neck|Neck1|neck)$/i)||pos(/^Head$/i),la:pos(/^(LeftArm|LeftUpperArm|l_?upperarm|LeftShoulder)$/i),lf:pos(/^(LeftForeArm|LeftLowerArm|l_?forearm)$/i),lh:pos(/^(LeftHand|l_?hand)$/i),ra:pos(/^(RightArm|RightUpperArm|r_?upperarm|RightShoulder)$/i),rf:pos(/^(RightForeArm|RightLowerArm|r_?forearm)$/i),rh:pos(/^(RightHand|r_?hand)$/i),
    lu:pos(/^(LeftUpLeg|LeftThigh|LeftUpperLeg|l_?thigh|LHipJoint)$/i),lk:pos(/^(LeftLeg|LeftShin|LeftLowerLeg|LeftKnee|l_?calf)$/i),lfo:pos(/^(LeftFoot|l_?foot)$/i),ru:pos(/^(RightUpLeg|RightThigh|RightUpperLeg|r_?thigh|RHipJoint)$/i),rk:pos(/^(RightLeg|RightShin|RightLowerLeg|RightKnee|r_?calf)$/i),rfo:pos(/^(RightFoot|r_?foot)$/i)};
  if(Object.values(J).some(v=>!v))return null;
  const up=J.neck.clone().sub(J.hip).normalize(),rt=J.ra.clone().sub(J.la).normalize();rt.sub(up.clone().multiplyScalar(rt.dot(up))).normalize();let fw=new THREE.Vector3().crossVectors(rt,up);
  const toe=J.lfo.clone().add(J.rfo).multiplyScalar(.5).sub(J.lk.clone().add(J.rk).multiplyScalar(.5));if(toe.dot(fw)<0&&Math.abs(toe.dot(fw))>.2*toe.length())fw.negate();
  const D=180/Math.PI,ang=(a,b)=>Math.acos(Math.max(-1,Math.min(1,a.clone().normalize().dot(b.clone().normalize()))))*D;
  const arm=(s,e,h,side)=>{const u=e.clone().sub(s).normalize();return{abd:Math.atan2(Math.max(0,u.dot(side)),-u.dot(up))*D,swing:Math.atan2(u.dot(fw),-u.dot(up))*D,elb:180-ang(s.clone().sub(e),h.clone().sub(e))}};
  const leg=(h,k,f,side)=>{const t=k.clone().sub(h).normalize();return{fwd:Math.atan2(t.dot(fw),-t.dot(up))*D,spr:Math.atan2(Math.max(0,t.dot(side)),-t.dot(up))*D,kn:180-ang(h.clone().sub(k),f.clone().sub(k))}};
  const L=arm(J.la,J.lf,J.lh,rt.clone().negate()),R=arm(J.ra,J.rf,J.rh,rt),LL=leg(J.lu,J.lk,J.lfo,rt.clone().negate()),RL=leg(J.ru,J.rk,J.rfo,rt);
  const cl=(v,a,b)=>Math.max(a,Math.min(b,v)),base=Math.min(L.abd,R.abd);
  return{armAngle:cl(base,0,90),abdL:cl(L.abd-base,-40,110),abdR:cl(R.abd-base,-40,110),swingL:cl(L.swing,-60,90),swingR:cl(R.swing,-60,90),elbow:0,elbowL:cl(L.elb,0,120),elbowR:cl(R.elb,0,120),armFwd:0,legSpread:cl((LL.spr+RL.spr)/2-2,0,25),legFwdL:cl(LL.fwd,-30,45),legFwdR:cl(RL.fwd,-30,45),kneeL:cl(LL.kn,0,60),kneeR:cl(RL.kn,0,60)}}
app._bvh={parseBVH,bvhPose};app.importMotion=()=>{const inp=document.createElement('input');inp.type='file';inp.accept='.bvh';inp.onchange=async()=>{const f=inp.files[0];if(!f)return;try{const B=parseBVH(await f.text());if(!B.frames.length)throw 0;
    const K=Math.min(16,Math.max(4,B.frames.length)),spec=[];for(let k=0;k<K;k++){const p=bvhPose(B,B.frames[Math.floor(k/K*B.frames.length)]);if(!p){toast('この BVH は読み込めません（Hips・LeftArm・LeftUpLeg などの骨の名前が必要です）');return}spec.push(p)}
    if(walking){walking.stop=true;await new Promise(r=>setTimeout(r,100))}const per=Math.max(600,Math.min(12000,B.frames.length*(B.ft||1/30)*1000));walkAnim(true,spec,per,'モーション');toast(`モーション「${f.name}」を読み込みました（${B.frames.length}コマ → ${K}コマにまとめて再生）`)}catch(e){toast('BVH ファイルを読み込めません')}};inp.click()};

/* ---------- 断面表示（体と服を切って内側を見る） ---------- */
const clipModes=[null,{n:[0,0,-1],l:'前半分を切る'},{n:[-1,0,0],l:'右半分を切る'}];let clipK=0;
function setClip(k){clipK=k%clipModes.length;const m=clipModes[clipK];renderer.clippingPlanes=m?[new THREE.Plane(new THREE.Vector3(...m.n),0)]:[];bodyMat.side=m?THREE.DoubleSide:THREE.FrontSide;bodyMat.needsUpdate=true;$('#tClip').classList.toggle('on',!!m);{const b=$('#tClip');if(b.dataset.ico)b.dataset.tip=m?'断面：'+m.l.replace('を切る',''):'断面';else b.textContent=m?'断面：'+m.l.replace('を切る',''):'断面'}toast(m?`断面表示：${m.l}`:'断面表示をやめました')}

/* ---------- 2Dにアバターのシルエット（実寸）：前・横・後ろ。型紙を体に重ねて描ける（CLOのように） ---------- */
/* 影は何体でも出せる：app.opt.sils=[{id,v:'front'|'side'|'back',dx,dy}]。それぞれ向きを選べて、別々に動かせる */
const SILN={front:'前',side:'横',back:'後ろ'};
function silList(){let L=app.opt.sils;if(!Array.isArray(L)){L=app.opt.av2d?[{id:'s'+Date.now().toString(36),v:app.opt.av2d,dx:0,dy:0}]:[];app.opt.sils=L}return L}
/* 向きごとの影の絵（体と髪を真横・真正面・真後ろから見た形） */
function silImg(v){const A=bodyMesh.geometry.attributes.position.array,I=bodyMesh.geometry.index.array,ppc=4;
  const px=i=>v==='side'?A[i*3+2]:v==='back'?-A[i*3]:A[i*3];let x0=1e9,x1=-1e9,y1=-1e9;for(let i=0;i<A.length/3;i++){const x=px(i);x0=Math.min(x0,x);x1=Math.max(x1,x);y1=Math.max(y1,A[i*3+1])}
  /* 髪も影に入れる（3Dと同じ今の髪。髪の上・横まで影の範囲に入れる） */const H=[];if(hairMeshObj){const ha=hairMeshObj.geometry.attributes.position.array,hi=hairMeshObj.geometry.index;if(hi){H.push([ha,hi.array]);for(let i=0;i<ha.length/3;i++){const x=v==='side'?ha[i*3+2]:v==='back'?-ha[i*3]:ha[i*3];x0=Math.min(x0,x);x1=Math.max(x1,x);y1=Math.max(y1,ha[i*3+1])}}}
  const W=Math.ceil((x1-x0)*100*ppc)+8,Hh=Math.ceil((y1+.02)*100*ppc)+8,c=document.createElement('canvas');c.width=W;c.height=Hh;const g=c.getContext('2d');g.fillStyle='#8d9096';
  /* 三角形の向きを全部そろえてから塗る（向きが逆の三角形が打ち消し合って網目に抜けるのを防ぐ） */const tri=(P,J,f)=>{g.beginPath();const X=[0,0,0],Y=[0,0,0];for(let t=0;t<J.length;t+=3){for(let k=0;k<3;k++){const i=J[t+k];X[k]=(f(P,i)-x0)*100*ppc+4;Y[k]=Hh-4-P[i*3+1]*100*ppc}const ar=(X[1]-X[0])*(Y[2]-Y[0])-(X[2]-X[0])*(Y[1]-Y[0]);if(Math.abs(ar)<1e-6)continue;const o=ar>0?[0,1,2]:[0,2,1];g.moveTo(X[o[0]],Y[o[0]]);g.lineTo(X[o[1]],Y[o[1]]);g.lineTo(X[o[2]],Y[o[2]]);g.closePath()}g.fill()};
  const f=(P,i)=>v==='side'?P[i*3+2]:v==='back'?-P[i*3]:P[i*3];tri(A,I,f);for(const [P,J] of H)tri(P,J,f);
  /* 中心線と、胸・ウエスト・ヒップの高さの細い線 */const cx=(0-x0)*100*ppc+4;g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=1;g.setLineDash([6,5]);g.beginPath();g.moveTo(cx,0);g.lineTo(cx,Hh);g.stroke();
  const Wd=(x1-x0)*100,top=-(y1+.02)*100-1;return {src:c.toDataURL('image/png'),x:x0*100-1,y:top,w:Wd+2,h:(y1+.02)*100+2}}
var silImgs={};
function silSync(){const L=silList();app.opt.av2d=L.length?L[0].v:'';if(!L.length||!bodyMesh){E.avSils=null;E.render&&E.render();return}
  for(const s of L)if(!silImgs[s.v])silImgs[s.v]=silImg(s.v);E.avSils={img:silImgs,list:L,op:app.opt.av2dOp??.45};E.render&&E.render();app.__silUp&&app.__silUp()}
function sil2d(){silImgs={};silSync()}
const silSave=()=>{app.opt.av2d=(silList()[0]||{}).v||'';store.set('opt',app.opt);app.__silUp&&app.__silUp()};app.silSave=silSave;
app.silNames=SILN;
/* 影を1体ふやす：今ある影の右どなりに並べる（重ならないように） */
app.silAdd=v=>{v=SILN[v]?v:'front';const L=silList();let dx=0;if(L.length){if(!bodyMesh)dx=L[L.length-1].dx+70;else{let r=-1e9;for(const s of L){const I=silImgs[s.v]||(silImgs[s.v]=silImg(s.v));r=Math.max(r,I.x+I.w+s.dx)}const I=silImgs[v]||(silImgs[v]=silImg(v));dx=Math.round(r+10-I.x)}}
  L.push({id:'s'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),v,dx,dy:0});silSave();silSync();toast(`2Dにアバターの影（${SILN[v]}）を追加しました（全部で ${L.length} 体）。頭の上のつまみをドラッグで動かせます`)};
app.silSet=(id,v)=>{const s=silList().find(x=>x.id===id);if(!s||!SILN[v])return;s.v=v;silSave();silSync()};
app.silDel=id=>{const L=silList(),i=L.findIndex(x=>x.id===id);if(i<0)return;L.splice(i,1);silSave();silSync();toast(L.length?`影を1体消しました（のこり ${L.length} 体）`:'2Dのアバターの影を全部隠しました')};
app.silClear=()=>{app.opt.sils=[];silSave();silSync();toast('2Dのアバターの影を全部隠しました')};
app.silReset=id=>{const s=silList().find(x=>x.id===id);if(!s)return;s.dx=0;s.dy=0;silSave();silSync()};
/* メニューの「アバターのシルエット：前／横／後ろ」：その向きの影が無ければ足す、あれば消す */
app.silToggle=v=>{const L=silList();if(L.some(s=>s.v===v)){app.opt.sils=L.filter(s=>s.v!==v);silSave();silSync();toast(`${SILN[v]}の影を隠しました`)}else app.silAdd(v)};
/* 昔の呼び方（1体だけ切り替え）も使える：'' なら全部消す */
app.sil2d=v=>{if(v===undefined){sil2d();return}if(!v){app.silClear();return}const L=silList();if(L.length)app.silSet(L[0].id,v);else app.silAdd(v)};

/* ---------- 靴：足の形をもとに少し膨らませた靴を作り、底・ヒールの分だけ床を下げる ---------- */
let shoeObj=null;app.floorY=0;
function buildShoes(m){if(shoeObj){scene.remove(shoeObj);shoeObj.traverse(o=>o.geometry&&o.geometry.dispose());shoeObj=null}const T=SHOES[app.body.shoes];app.floorY=T?-T.hb:0;floor.position.y=app.floorY;if(S)S.floorY=app.floorY;if(!T||!m||!m.pos)return;
  /* 靴は脚をそろえた立ち姿で作り、いまのポーズへ動かす（足を上げたポーズでも形がくずれない） */const NP=neutralPos(),P=NP&&NP.length===m.pos.length?NP:m.pos,n=P.length/3,c1=new THREE.Color(T.c).convertSRGBToLinear(),c2=new THREE.Color(T.sole).convertSRGBToLinear(),grp=new THREE.Group();
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:app.body.shoes==='sneaker'?.8:app.body.shoes==='boots'?.86:.38,metalness:0,side:THREE.DoubleSide});if(app.body.shoes==='boots'&&PS.avp&&PS.avp.shoeTex){mat.bumpMap=PS.avp.shoeTex('boots');mat.bumpScale=.012}
  const mk=(pos,col,idx)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();const o=new THREE.Mesh(g,mat);o.castShadow=true;cur.add(o)};let cur=grp;
  /* 輪をつないだ筒（rings: [[x,y,z]...] の配列） */const loft=(R,colF,capA,capB,inv)=>{const pos=[],col=[],idx=[],K=R[0].length;R.forEach((r,i)=>r.forEach((q,j)=>{pos.push(...q);const c=colF(q,i,j);col.push(c.r,c.g,c.b)}));
    for(let i=0;i<R.length-1;i++)for(let j=0;j<K;j++){const a=i*K+j,b=i*K+(j+1)%K,c=a+K,d=b+K;if(inv)idx.push(a,b,c,b,d,c);else idx.push(a,c,b,b,c,d)}
    for(const [ci,flip] of [[0,capA],[R.length-1,capB]]){if(flip==null)continue;let cx=0,cy=0,cz=0;for(const q of R[ci]){cx+=q[0];cy+=q[1];cz+=q[2]}const c0=pos.length/3;pos.push(cx/K,cy/K,cz/K);const cc=colF([cx/K,cy/K,cz/K],ci,0);col.push(cc.r,cc.g,cc.b);for(let j=0;j<K;j++){const a=ci*K+j,b=ci*K+(j+1)%K;if(!!flip!==!!inv)idx.push(c0,a,b);else idx.push(c0,b,a)}}
    mk(pos,col,idx)};
  for(const sd of [-1,1]){cur=new THREE.Group();cur.userData.sd=sd;cur.userData.dl=[];grp.add(cur);const V=[];for(let i=0;i<n;i++){const x=P[i*3],y=P[i*3+1],z=P[i*3+2];if(x*sd>.01&&y<.12)V.push([x,y,z])}if(V.length<20)continue;
    /* 足の裏の範囲（かかと→つま先） */let z0=1e9,z1=-1e9;for(const q of V)if(q[1]<.035){z0=Math.min(z0,q[2]);z1=Math.max(z1,q[2])}if(!(z1>z0))continue;
    /* 足の形を前後に細かく測り、測れない所は前後から補い、なめらかにならす（でっぱり・穴が出ないように） */
    const NZ=40,K=36,e=.008,ZA=z0-.008,ZB=z1+.014,dz=(ZB-ZA)/NZ,X0=[],X1=[],YT=[];
    for(let i=0;i<=NZ;i++){const t=i/NZ,z=ZA+(ZB-ZA)*t,cap=t<.4?.075:.11;let x0=1e9,x1=-1e9,yt=-1;for(const q of V){if(Math.abs(q[2]-z)>dz*1.3||q[1]>cap)continue;x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);yt=Math.max(yt,q[1])}X0.push(yt<0?NaN:x0);X1.push(yt<0?NaN:x1);YT.push(yt<0?NaN:yt)}
    const fill=A=>{for(let i=0;i<A.length;i++)if(isNaN(A[i])){let l=i-1,r=i+1;while(l>=0&&isNaN(A[l]))l--;while(r<A.length&&isNaN(A[r]))r++;A[i]=l<0?A[r]:r>=A.length?A[l]:A[l]+(A[r]-A[l])*(i-l)/(r-l)}};
    const sm=(A,k)=>{for(let it=0;it<k;it++){const B=A.slice();for(let i=1;i<A.length-1;i++)A[i]=(B[i-1]+2*B[i]+B[i+1])/4}};
    {fill(X0);fill(X1);fill(YT);const r0=X0.slice(),r1=X1.slice(),ry=YT.slice();[X0,X1,YT].forEach(A=>sm(A,4));for(let i=0;i<=NZ;i++){X0[i]=Math.min(X0[i],r0[i]);X1[i]=Math.max(X1[i],r1[i]);YT[i]=Math.max(YT[i],ry[i])}sm(X0,1);sm(X1,1);sm(YT,1)}const soleH=Math.max(.008,Math.min(T.h+.006,.03)),R=[],RS=[];
    for(let i=0;i<=NZ;i++){const t=i/NZ,z=ZA+(ZB-ZA)*t;
      /* つま先・かかとを丸く（幅と高さを端でしぼる） */const toe=t>.8?Math.sqrt(Math.max(0,1-((t-.8)/.2)**2)):1,heel=t<.14?Math.sqrt(Math.max(0,1-((.14-t)/.14)**2)):1,end=Math.max(.04,Math.min(toe,heel));
      const cx=(X0[i]+X1[i])/2,hw=Math.max(.012,(X1[i]-X0[i])/2+e)*(.4+.6*end),yb=-T.h;
      /* 甲の高さ：つま先は低く、かかと側は履き口の高さまで */let yt=YT[i]+e;{/* 履き口（かかと側）は一定の高さでなめらかに。甲へ向けてゆるやかにつなぐ */const col=Math.max(.05,Math.min(T.top,.075)),w=Math.min(1,Math.max(0,(t-.4)/.2));yt=col*(1-w)+Math.max(yt,col*.9)*w*(t<.6?1:0)+(t>=.6?yt:0)}yt=Math.max(yt,t>.75?.028:.04);const ytop=yb+(yt-yb)*(.5+.5*Math.min(toe,1));
      const ring=[],rs=[];for(let j=0;j<K;j++){const an=j/K*2*Math.PI,c=Math.cos(an),s2=Math.sin(an),sx=Math.sign(c)*Math.pow(Math.abs(c),s2<0?.35:.75),sy=s2<0?-Math.pow(-s2,.3):Math.pow(s2,.9),ym=yb,hh=s2<0?0:ytop-yb;
        ring.push([cx+sx*hw,ym+sy*(s2<0?.0001:hh),z]);rs.push([cx+sx*(hw+.0035*end+.001),yb+(s2<0?-.0005:soleH*Math.max(0,sy)),z])}R.push(ring);RS.push(rs)}
    /* 靴の中に入る足は少し細く低くして、靴から肌が突き抜けないようにする */{cur.userData.rest=P;const ar=P.slice();let ch=0;for(let v=0;v<n;v++){const x=ar[v*3],y=ar[v*3+1],z=ar[v*3+2];if(x*sd<=.01||y>.115||z<ZA||z>ZB)continue;const k=Math.max(0,Math.min(NZ,Math.round((z-ZA)/(ZB-ZA)*NZ))),top=R[k][Math.round(K/4)][1],cx=(X0[k]+X1[k])/2,hw=(R[k][0][0]-cx);if(y>top+.012)continue;/* 靴の上端の少し上から、なめらかに細くする（段ができて履き口のまわりがギザギザに見えないように） */const sw=Math.min(1,Math.max(0,(top+.012-y)/.02)),sw2=sw*sw*(3-2*sw);
        const nx=cx+(x-cx)*(1-.2*sw2),lim=Math.abs(hw)-.004;ar[v*3]=sw2>.99&&Math.abs(nx-cx)>lim?cx+Math.sign(nx-cx)*lim:nx;ar[v*3+1]=y<top-.004?Math.min(y,top-.006):y;cur.userData.dl.push([v,ar[v*3]-x,ar[v*3+1]-y,0]);ch=1}}
    /* 作り直した靴（ソール・アッパー・履き口・舌・靴ひも・ステッチ）。使えなければ前の簡単な形 */
    let pro=null;if(PS.avp&&PS.avp.shoe){try{const kind=app.body.shoes,colY=Math.max(.05,Math.min(T.top,.075))+.002,LP=[];for(let i=0;i<n;i++){const y=P[i*3+1];if(Math.abs(y-colY)<.006&&P[i*3]*sd>.01)LP.push([P[i*3],P[i*3+2]])}
      let leg=null;if(LP.length>8&&T.top<=.1&&!T.heel&&kind!=='pumps'){let mx=0,mz=0;for(const q of LP){mx+=q[0];mz+=q[1]}mx/=LP.length;mz/=LP.length;const NA=24,rad=new Float32Array(NA);for(const q of LP){const a=Math.atan2(q[1]-mz,q[0]-mx),k=Math.floor((a+Math.PI)/(2*Math.PI)*NA)%NA,r=Math.hypot(q[0]-mx,q[1]-mz);if(r>rad[k])rad[k]=r}
        for(let it=0;it<NA;it++){let z=0;for(let k=0;k<NA;k++)if(!rad[k]){const a=rad[(k+NA-1)%NA],b=rad[(k+1)%NA];rad[k]=a&&b?(a+b)/2:a||b;z=1}if(!z)break}const sm=Array.from(rad);for(let k=0;k<NA;k++)sm[k]=(rad[(k+NA-1)%NA]+2*rad[k]+rad[(k+1)%NA])/4;
        leg=[];for(let k=0;k<NA;k++){const a=-Math.PI+(k+.5)/NA*2*Math.PI,r=sm[k]+.0035;leg.push([mx+Math.cos(a)*r,colY,mz+Math.sin(a)*r])}}
      pro=PS.avp.shoe({ZA,ZB,X0,X1,YT,NZ,kind,T,leg})}catch(e){console.error(e);pro=null}}
    if(pro){const kind=app.body.shoes,tex=PS.avp.shoeTex(kind),rough={sneaker:.72,loafer:.32,pumps:.22,heel:.2,boots:.88}[kind]||.6,
        M={upper:new THREE.MeshStandardMaterial({color:c1,roughness:rough,bumpMap:tex,bumpScale:kind==='sneaker'?.016:.012,metalness:0,side:THREE.DoubleSide}),sole:new THREE.MeshStandardMaterial({color:c2,roughness:.82,bumpMap:PS.avp.shoeTex(kind+'_sole'),bumpScale:.02,side:THREE.DoubleSide}),out:new THREE.MeshStandardMaterial({color:c2.clone().multiplyScalar(kind==='sneaker'?.45:.8),roughness:.95,bumpMap:PS.avp.shoeTex(kind+'_sole'),bumpScale:.05,side:THREE.DoubleSide}),lace:new THREE.MeshStandardMaterial({color:new THREE.Color(kind==='sneaker'?0xf0f0ee:0x222222).convertSRGBToLinear(),roughness:.9}),rim:new THREE.MeshStandardMaterial({color:c1.clone().multiplyScalar(.92),roughness:Math.min(1,rough+.1),side:THREE.DoubleSide})};
      for(const q of pro){if(!q.idx.length)continue;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(q.pos,3));g.setAttribute('uv',new THREE.BufferAttribute(q.uv,2));g.setIndex(q.idx);g.computeVertexNormals();const o=new THREE.Mesh(g,M[q.mat]||M.upper);o.castShadow=true;o.receiveShadow=true;cur.add(o)}}
    else{loft(R,q=>q[1]<-T.h+soleH-.001?c2:c1,false,true,true);loft(RS,()=>c2,true,true,true)}
    if(!pro&&app.body.shoes==='sneaker'){/* 靴ひも：甲の上に細い横線 */const pos=[],col=[],idx=[],lc=new THREE.Color(0x9a9a9a).convertSRGBToLinear();for(let k=0;k<5;k++){const t=.52+k*.055,i=Math.round(t*NZ),z=ZA+(ZB-ZA)*t,cx=(X0[i]+X1[i])/2,w=(X1[i]-X0[i])*.22,y=R[i][Math.round(K/4)][1]+.0015,b0=pos.length/3;
        for(const [dx,dzz] of [[-w,-.003],[w,-.003],[w,.003],[-w,.003]]){pos.push(cx+dx,y,z+dzz);col.push(lc.r,lc.g,lc.b)}idx.push(b0,b0+2,b0+1,b0,b0+3,b0+2)}mk(pos,col,idx)}
    /* ヒール：かかとの下に細めのブロック */if(T.heel){const zc=z0+(z1-z0)*.1,cx=V.reduce((a,q)=>a+q[0],0)/V.length,hr=[],K2=16;for(const [y,r] of [[-T.h,.016],[-T.hb,.009]]){const ring=[];for(let j=0;j<K2;j++){const an=j/K2*2*Math.PI;ring.push([cx+Math.cos(an)*r,y,zc+Math.sin(an)*r*1.2])}hr.push(ring)}loft(hr,()=>c2,true,false)}
    /* ブーツ：足首から上の筒 */if(T.top>.1){const R2=[],K3=28;for(let y=.06;y<=T.top+1e-6;y+=.01){const L=[];for(let i=0;i<n;i++){const yy=P[i*3+1];if(Math.abs(yy-y)<.006&&P[i*3]*sd>.01)L.push([P[i*3],P[i*3+2]])}if(L.length<6)continue;let ax0=1e9,ax1=-1e9,az0=1e9,az1=-1e9;for(const q of L){ax0=Math.min(ax0,q[0]);ax1=Math.max(ax1,q[0]);az0=Math.min(az0,q[1]);az1=Math.max(az1,q[1])}const cx=(ax0+ax1)/2,cz=(az0+az1)/2,rx=(ax1-ax0)/2+.008,rz=(az1-az0)/2+.008,ring=[];
        for(let j=0;j<K3;j++){const an=j/K3*2*Math.PI;ring.push([cx+Math.cos(an)*rx,y,cz+Math.sin(an)*rz])}R2.push(ring)}if(R2.length>1)loft(R2,()=>c1,null,null)}}
  shoeObj=grp;scene.add(shoeObj);if(avHidden())shoeObj.visible=false}
/* ---------- ハンガーに掛ける（アバターを消して、ハンガーだけに布を当てる） ---------- */
let HF=null,hangerObj=null;app.hangerOn=false;
function makeHanger(){if(!F||!F.M)return null;const E=F.M.eyes,ey=(E[0].c[1]+E[1].c[1])/2,W=Math.max(.15,(+app.body.shoulder||40)/200*1.02),ys=ey-.14;
  let z0=1e9,z1=-1e9;for(let z=-.35;z<=.35;z+=.004)if(F.sample(0,ys-.06,z)<0){z0=Math.min(z0,z);z1=Math.max(z1,z)}const zc=z0<z1?(z0+z1)/2:0;
  const N=24,P=[];for(let k=0;k<=N;k++){const t=k/N*2-1,x=t*W;P.push([x,ys-.075*Math.pow(Math.abs(t),1.6)-.006*(1-t*t),zc])}
  const g=[0,0,0],TH=.022,R=.011;
  const dist=(x,y,z)=>{let best=1e9;for(let k=0;k<N;k++){const a=P[k],b=P[k+1],dx=b[0]-a[0],dy=b[1]-a[1],L=dx*dx+dy*dy;let t=((x-a[0])*dx+(y-a[1])*dy)/L;t=Math.max(0,Math.min(1,t));const qx=a[0]+dx*t,qy=a[1]+dy*t,dxy=Math.hypot(x-qx,y-qy),dz=Math.max(0,Math.abs(z-zc)-TH*(1-.5*Math.abs(qx/W))),d=Math.hypot(dxy,dz)-R;if(d<best)best=d}return best};
  const H={g,M:F.M,sample(x,y,z){const d=dist(x,y,z),h=.002;g[0]=(dist(x+h,y,z)-dist(x-h,y,z))/(2*h);g[1]=(dist(x,y+h,z)-dist(x,y-h,z))/(2*h);g[2]=(dist(x,y,z+h)-dist(x,y,z-h))/(2*h);const l=Math.hypot(g[0],g[1],g[2])||1;g[0]/=l;g[1]/=l;g[2]/=l;return d}};
  /* 見た目：木のハンガー（肩の板＋フック） */
  const grp=new THREE.Group(),wood=new THREE.MeshStandardMaterial({color:0xb08458,roughness:.6}),metal=new THREE.MeshStandardMaterial({color:0xc8c8cc,metalness:.8,roughness:.3});
  const curve=new THREE.CatmullRomCurve3(P.map(q=>new THREE.Vector3(q[0],q[1],q[2])));const tube=new THREE.Mesh(new THREE.TubeGeometry(curve,64,R,10,false),wood);tube.scale.set(1,1,1);grp.add(tube);
  const plank=new THREE.Mesh(new THREE.TubeGeometry(curve,64,R*.9,10,false),wood);plank.scale.z=1;plank.position.z=0;grp.add(plank);
  for(const s2 of [-1,1]){const t=new THREE.Mesh(new THREE.TubeGeometry(curve,64,R*.85,8,false),wood);t.position.z=s2*TH*.7;grp.add(t)}
  const hk=[];for(let k=0;k<=20;k++){const a=k/20;if(a<.35)hk.push(new THREE.Vector3(0,ys+R+a/.35*.06,zc));else{const th=(a-.35)/.65*Math.PI*1.25;hk.push(new THREE.Vector3(Math.sin(th)*.025,ys+R+.06+.025-Math.cos(th)*.025+.0,zc))}}
  grp.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hk),40,.0025,8,false),metal));grp.traverse(o=>{if(o.isMesh)o.castShadow=true});return{H,grp}}
/* パンツ・スカート用のハンガー（クリップ式）：ウエストの高さに金属の棒とクリップ。ウエストの布をクリップではさんで吊るす（体には当たらない） */
const isBot=P=>!P.flat3&&P.slot!=='armL'&&P.slot!=='armR'&&(P.leg||(P.top??1.6)<1.25);
const bottomsOnly=()=>{const L=(app.st.pieces||[]).filter(P=>!G.isLine(P)&&!P.hidden&&!P.hide3);return L.length>0&&L.every(isBot)};
function makePantsHanger(){if(!S)return null;let y1=-1e9,x0=1e9,x1=-1e9,zs=0,nz=0;const top=new Map();for(const p of S.pieces){let m=1e9;for(let i=p.start;i<p.end;i++)m=Math.min(m,S.PY[i]);top.set(p.pc.id,m);for(let i=p.start;i<p.end;i++)if(S.PY[i]<m+1.5){y1=Math.max(y1,S.y[i]);x0=Math.min(x0,S.x[i]);x1=Math.max(x1,S.x[i]);zs+=S.z[i];nz++}}if(!nz)return null;
  const zc=zs/nz,yb=y1+.02,W=Math.max(.18,(x1-x0)/2+.04),H={g:[0,1,0],M:F&&F.M,sample(){return 1e3}};
  const grp=new THREE.Group(),metal=new THREE.MeshStandardMaterial({color:0xc8c8cc,metalness:.85,roughness:.28}),blk=new THREE.MeshStandardMaterial({color:0x2a2a2a,roughness:.5});
  const bar=new THREE.Mesh(new THREE.CylinderGeometry(.004,.004,W*2,12),metal);bar.rotation.z=Math.PI/2;bar.position.set((x0+x1)/2,yb+.03,zc);grp.add(bar);
  for(const s2 of [-1,1]){const cx=(x0+x1)/2+s2*(W-.03);const arm=new THREE.Mesh(new THREE.CylinderGeometry(.0025,.0025,.03,8),metal);arm.position.set(cx,yb+.015,zc);grp.add(arm);const clip=new THREE.Mesh(new THREE.BoxGeometry(.03,.035,.012),blk);clip.position.set(cx,yb-.012,zc);grp.add(clip)}
  const hk=[];for(let k=0;k<=20;k++){const a=k/20;if(a<.35)hk.push(new THREE.Vector3((x0+x1)/2,yb+.03+a/.35*.07,zc));else{const th=(a-.35)/.65*Math.PI*1.25;hk.push(new THREE.Vector3((x0+x1)/2+Math.sin(th)*.025,yb+.1+.025-Math.cos(th)*.025,zc))}}
  grp.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hk),40,.0025,8,false),metal));grp.traverse(o=>{if(o.isMesh)o.castShadow=true});H.pants=true;H.top=top;return{H,grp}}
/* クリップではさむ：各パーツのウエスト（型紙のいちばん上から 1.5cm）の布を、今の位置で止める */
function hangPins(){if(!S||!HF||!HF.pants)return 0;let n=0;for(const p of S.pieces){let m=1e9;for(let i=p.start;i<p.end;i++)m=Math.min(m,S.PY[i]);for(let i=p.start;i<p.end;i++)if(S.PY[i]<m+1.5){S.pins.add(i);S.w[i]=0;n++}}return n}
app.toggleHanger=on=>{app.hangerOn=on??!app.hangerOn;if(hangerObj){scene.remove(hangerObj);hangerObj=null}HF=null;
  if(app.hangerOn&&bottomsOnly()){if(S)buildSim(false);const r=makePantsHanger();if(!r){app.hangerOn=false;toast('服の準備中です');return}HF=r.H;hangerObj=r.grp;scene.add(hangerObj);objVis();floor.visible=true;$('#tHang')&&$('#tHang').classList.toggle('on',true);hangPins();updateMeshes();if(!playing)togglePlay();toast('クリップハンガーに掛けました（もう一度押すとアバター）');return}
  if(app.hangerOn){const r=makeHanger();if(!r){app.hangerOn=false;toast('アバターの準備中です');return}HF=r.H;hangerObj=r.grp;scene.add(hangerObj)}
  objVis();floor.visible=true;$('#tHang')&&$('#tHang').classList.toggle('on',app.hangerOn);
  if(S){S.settled=false;S.wake=S.t;S.t=0}if(app.hangerOn){buildSim(false);if(!playing)togglePlay()}toast(app.hangerOn?'ハンガーに掛けました（もう一度押すとアバター）':'アバターに戻しました');if(!app.hangerOn){buildSim(false);if(!playing)togglePlay()}};
/* ---------- OBJ の読み込み（小物・自作アバター）：形から距離場を作って布が当たるようにする ---------- */
const OBJ={raw:null,mesh:null,sdf:null,o:Object.assign({mode:'prop',scale:1,x:0,y:0,z:0,ry:0,zup:false,color:'#c9c4bc'},store.get('objo',{}))};
const objIDB=(op,v)=>new Promise(res=>{try{const r=indexedDB.open('ps2obj',1);r.onupgradeneeded=()=>r.result.createObjectStore('f');r.onsuccess=()=>{const t=r.result.transaction('f',op==='get'?'readonly':'readwrite').objectStore('f');const q=op==='get'?t.get('obj'):op==='del'?t.delete('obj'):t.put(v,'obj');q.onsuccess=()=>res(q.result);q.onerror=()=>res(null)};r.onerror=()=>res(null)}catch(e){res(null)}});
function parseOBJ(txt){const V=[],T=[];for(const ln of txt.split('\n')){const s=ln.trim();if(s[0]==='v'&&s[1]===' '){const a=s.split(/\s+/);V.push(+a[1],+a[2],+a[3])}else if(s[0]==='f'&&s[1]===' '){const a=s.split(/\s+/).slice(1).map(t=>{const i=parseInt(t,10);return i<0?V.length/3+i:i-1});for(let k=1;k+1<a.length;k++)T.push(a[0],a[k],a[k+1])}}
  if(!V.length||!T.length)throw new Error('頂点か面がありません');return{V:Float32Array.from(V),T:Uint32Array.from(T)}}
/* 単位をそろえてメートルにし、置き方（向き・大きさ・位置）を反映した頂点を返す */
function objPlaced(){const {V,T}=OBJ.raw,o=OBJ.o,n=V.length/3,P=new Float32Array(V.length);let lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];
  for(let i=0;i<n;i++){let x=V[i*3],y=V[i*3+1],z=V[i*3+2];if(o.zup){const t=y;y=z;z=-t}P[i*3]=x;P[i*3+1]=y;P[i*3+2]=z;for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],P[i*3+k]);hi[k]=Math.max(hi[k],P[i*3+k])}}
  const ext=Math.max(hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2]),u=ext>300?.001:ext>4?.01:1,s=u*o.scale,cx=(lo[0]+hi[0])/2,cz=(lo[2]+hi[2])/2,c=Math.cos(o.ry*Math.PI/180),sn=Math.sin(o.ry*Math.PI/180);
  const y0=o.mode==='avatar'?app.floorY||0:0;
  for(let i=0;i<n;i++){const x=(P[i*3]-cx)*s,y=(P[i*3+1]-lo[1])*s,z=(P[i*3+2]-cz)*s;P[i*3]=x*c+z*sn+o.x/100;P[i*3+1]=y+y0+o.y/100;P[i*3+2]=-x*sn+z*c+o.z/100}
  return{P,T,unit:u}}
/* 距離場：表面近くは三角形までの正確な距離、遠くは面取りで広げ、内外は3方向の光線の多数決 */
function buildSDF(P,T){let lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(let i=0;i<P.length;i+=3)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],P[i+k]);hi[k]=Math.max(hi[k],P[i+k])}
  const ext=Math.max(hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2]),h=Math.max(.006,ext/120),pad=.04+2*h;for(let k=0;k<3;k++){lo[k]-=pad;hi[k]+=pad}
  const nx=Math.ceil((hi[0]-lo[0])/h)+1,ny=Math.ceil((hi[1]-lo[1])/h)+1,nz=Math.ceil((hi[2]-lo[2])/h)+1,N=nx*ny*nz,D=new Float32Array(N).fill(1e9),id=(i,j,k)=>(k*ny+j)*nx+i;
  const A=new THREE.Vector3(),B=new THREE.Vector3(),C=new THREE.Vector3(),Q=new THREE.Vector3(),R=new THREE.Vector3(),tri=new THREE.Triangle();
  for(let t=0;t<T.length;t+=3){const a=T[t]*3,b=T[t+1]*3,c=T[t+2]*3;A.set(P[a],P[a+1],P[a+2]);B.set(P[b],P[b+1],P[b+2]);C.set(P[c],P[c+1],P[c+2]);tri.set(A,B,C);
    const i0=Math.max(0,Math.floor((Math.min(A.x,B.x,C.x)-lo[0])/h)-1),i1=Math.min(nx-1,Math.ceil((Math.max(A.x,B.x,C.x)-lo[0])/h)+1),j0=Math.max(0,Math.floor((Math.min(A.y,B.y,C.y)-lo[1])/h)-1),j1=Math.min(ny-1,Math.ceil((Math.max(A.y,B.y,C.y)-lo[1])/h)+1),k0=Math.max(0,Math.floor((Math.min(A.z,B.z,C.z)-lo[2])/h)-1),k1=Math.min(nz-1,Math.ceil((Math.max(A.z,B.z,C.z)-lo[2])/h)+1);
    for(let k=k0;k<=k1;k++)for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){Q.set(lo[0]+i*h,lo[1]+j*h,lo[2]+k*h);tri.closestPointToPoint(Q,R);const d=R.distanceTo(Q),q=id(i,j,k);if(d<D[q])D[q]=d}}
  /* 面取り（前後2回の走査）で遠くまで広げる */
  const off=[];for(let dk=-1;dk<=1;dk++)for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj&&!dk)continue;off.push([di,dj,dk,h*Math.hypot(di,dj,dk)])}
  const fw=off.filter(o=>o[2]<0||(o[2]===0&&(o[1]<0||(o[1]===0&&o[0]<0)))),bw=off.filter(o=>!fw.includes(o));
  for(const [L,dir] of [[fw,1],[bw,-1]]){const ks=dir>0?0:nz-1,ke=dir>0?nz:-1;for(let k=ks;k!==ke;k+=dir)for(let j=dir>0?0:ny-1;j!==(dir>0?ny:-1);j+=dir)for(let i=dir>0?0:nx-1;i!==(dir>0?nx:-1);i+=dir){const q=id(i,j,k);let v=D[q];for(const [di,dj,dk,w] of L){const ii=i+di,jj=j+dj,kk=k+dk;if(ii<0||jj<0||kk<0||ii>=nx||jj>=ny||kk>=nz)continue;const u=D[id(ii,jj,kk)]+w;if(u<v)v=u}D[q]=v}}
  /* 内外：x・y・z 方向の光線で交差の偶奇、3本の多数決（穴のあるモデルでも崩れにくく） */
  const vote=new Uint8Array(N);const axes=[[0,1,2],[1,2,0],[2,0,1]],n3=[nx,ny,nz];
  for(const [ax,u,v] of axes){const nu=n3[u],nv=n3[v],nw=n3[ax],cols=new Array(nu*nv);
    for(let t=0;t<T.length;t+=3){const p=[T[t]*3,T[t+1]*3,T[t+2]*3],U=p.map(i=>P[i+u]),W=p.map(i=>P[i+v]);const a0=Math.max(0,Math.ceil((Math.min(...U)-lo[u])/h)),a1=Math.min(nu-1,Math.floor((Math.max(...U)-lo[u])/h)),b0=Math.max(0,Math.ceil((Math.min(...W)-lo[v])/h)),b1=Math.min(nv-1,Math.floor((Math.max(...W)-lo[v])/h));
      for(let b=b0;b<=b1;b++)for(let a=a0;a<=a1;a++){const pu=lo[u]+a*h+1e-7,pv=lo[v]+b*h+1.3e-7;const d=(U[1]-U[0])*(W[2]-W[0])-(U[2]-U[0])*(W[1]-W[0]);if(Math.abs(d)<1e-14)continue;const l1=((pu-U[0])*(W[2]-W[0])-(U[2]-U[0])*(pv-W[0]))/d,l2=((U[1]-U[0])*(pv-W[0])-(pu-U[0])*(W[1]-W[0]))/d;if(l1<0||l2<0||l1+l2>1)continue;
        const wv=P[p[0]+ax]*(1-l1-l2)+P[p[1]+ax]*l1+P[p[2]+ax]*l2,c=b*nu+a;(cols[c]||(cols[c]=[])).push(wv)}}
    const ijk=[0,0,0];for(let b=0;b<nv;b++)for(let a=0;a<nu;a++){const L=cols[b*nu+a];if(!L||L.length<2)continue;L.sort((p,q)=>p-q);ijk[u]=a;ijk[v]=b;let s=0;for(let w=0;w<nw;w++){const z=lo[ax]+w*h;while(s<L.length&&L[s]<z)s++;if(s%2===1){ijk[ax]=w;vote[id(ijk[0],ijk[1],ijk[2])]++}}}}
  for(let q=0;q<N;q++)if(vote[q]>=2)D[q]=-D[q];
  const g=[0,0,0],at=(x,y,z)=>{const fx=Math.min(nx-1.001,Math.max(0,(x-lo[0])/h)),fy=Math.min(ny-1.001,Math.max(0,(y-lo[1])/h)),fz=Math.min(nz-1.001,Math.max(0,(z-lo[2])/h)),i=fx|0,j=fy|0,k=fz|0,u=fx-i,v=fy-j,w=fz-k,q=id(i,j,k),sx=1,sy=nx,sz=nx*ny;
    const c00=D[q]*(1-u)+D[q+sx]*u,c10=D[q+sy]*(1-u)+D[q+sy+sx]*u,c01=D[q+sz]*(1-u)+D[q+sz+sx]*u,c11=D[q+sz+sy]*(1-u)+D[q+sz+sy+sx]*u;return(c00*(1-v)+c10*v)*(1-w)+(c01*(1-v)+c11*v)*w};
  return{g,lo,hi,h,sample(x,y,z){const ox=Math.max(lo[0]-x,0,x-hi[0]),oy=Math.max(lo[1]-y,0,y-hi[1]),oz=Math.max(lo[2]-z,0,z-hi[2]);if(ox+oy+oz>0){g[0]=0;g[1]=1;g[2]=0;return pad+Math.hypot(ox,oy,oz)}
    const e=h*.5;g[0]=at(x+e,y,z)-at(x-e,y,z);g[1]=at(x,y+e,z)-at(x,y-e,z);g[2]=at(x,y,z+e)-at(x,y,z-e);const l=Math.hypot(g[0],g[1],g[2])||1;g[0]/=l;g[1]/=l;g[2]/=l;return at(x,y,z)}}}
function objRebuild(){if(OBJ.mesh){scene.remove(OBJ.mesh);OBJ.mesh.geometry.dispose();OBJ.mesh=null}OBJ.sdf=null;if(!OBJ.raw){objVis();return}
  const {P,T}=objPlaced(),gm=new THREE.BufferGeometry();gm.setAttribute('position',new THREE.BufferAttribute(P,3));gm.setIndex(new THREE.BufferAttribute(T,1));gm.computeVertexNormals();
  OBJ.mesh=new THREE.Mesh(gm,new THREE.MeshStandardMaterial({color:new THREE.Color(OBJ.o.color).convertSRGBToLinear(),roughness:.7,side:THREE.DoubleSide}));OBJ.mesh.castShadow=OBJ.mesh.receiveShadow=true;scene.add(OBJ.mesh);
  OBJ.sdf=buildSDF(P,T);objVis();if(S){S.settled=false;S.wake=S.t}}
function objVis(){bodyView()}
const OBJW={g:[0,0,0],sample(x,y,z){const b=this.base,o=OBJ.sdf,g=this.g;let d=1e9;if(!(OBJ.o.mode==='avatar'&&!app.hangerOn)){d=b.sample(x,y,z);g[0]=b.g[0];g[1]=b.g[1];g[2]=b.g[2]}const e=o.sample(x,y,z);if(e<d){d=e;g[0]=o.g[0];g[1]=o.g[1];g[2]=o.g[2]}return d}};
const simF=()=>{if(S)S.floorY=app.floorY;const b=app.hangerOn&&HF?HF:F;if(!OBJ.sdf||!b)return b;OBJW.base=b;OBJW.M=b.M;OBJW.mh=b.mh;return OBJW};
app.objDlg=()=>{document.querySelector('.rdlg')?.remove();const d=document.createElement('div');d.id='objDlg';d.className='rdlg';const o=OBJ.o,U={scale:'倍',ry:'°',x:' cm',y:' cm',z:' cm'},R=(k,l,a,b,s,v)=>`<div class="row"><label>${l} <small data-v="${k}">${v}${U[k]}</small></label><input type="range" data-ok="${k}" min="${a}" max="${b}" step="${s}" value="${v}"></div>`;
  d.innerHTML=`<div class="rdh"><b>3Dモデル（OBJ）</b><button class="btn" data-oa="close">×</button></div><p class="note">ソファや帽子などの OBJ を置くと、布が当たります。単位は自動でそろえます。</p>
  <div class="btns"><button class="btn primary" data-oa="load">${OBJ.raw?'別のファイル…':'OBJ ファイルを選ぶ…'}</button>${OBJ.raw?'<button class="btn" data-oa="del">外す</button>':''}</div>
  ${OBJ.raw?`<div class="row"><label>使い方</label><select data-ok="mode"><option value="prop"${o.mode==='prop'?' selected':''}>小物として置く</option><option value="avatar"${o.mode==='avatar'?' selected':''}>アバターの代わり</option></select></div>
  <div class="row"><label>Z軸が上</label><input type="checkbox" data-ok="zup"${o.zup?' checked':''}></div>
  ${R('scale','大きさ',.1,3,.01,o.scale)+R('ry','向き',-180,180,5,o.ry)+R('x','左右',-150,150,1,o.x)+R('y','上下',-50,200,1,o.y)+R('z','前後',-150,150,1,o.z)}
  <div class="row"><label>色</label><input type="color" data-ok="color" value="${o.color}"></div><p class="note">${(OBJ.raw.T.length/3).toLocaleString()} 面</p>`:''}`;
  stage.appendChild(d);
  let tm=0;const later=()=>{clearTimeout(tm);tm=setTimeout(()=>{objRebuild();store.set('objo',OBJ.o)},250)};
  d.addEventListener('input',e=>{const k=e.target.dataset.ok;if(!k||e.target.tagName==='SELECT'||e.target.type==='checkbox')return;const v=e.target.type==='range'?+e.target.value:e.target.value;OBJ.o[k]=v;const sv=d.querySelector(`[data-v="${k}"]`);if(sv)sv.textContent=v+U[k];
    if(k==='color'){if(OBJ.mesh)OBJ.mesh.material.color.set(v).convertSRGBToLinear();store.set('objo',OBJ.o);return}later()});
  d.addEventListener('change',e=>{const k=e.target.dataset.ok;if(k!=='mode'&&k!=='zup')return;OBJ.o[k]=e.target.type==='checkbox'?e.target.checked:e.target.value;objRebuild();store.set('objo',OBJ.o);if(k==='mode'){buildSim(false);if(!playing)togglePlay()}});
  d.addEventListener('click',e=>{const a=e.target.dataset.oa;if(a==='close')d.remove();else if(a==='del'){OBJ.raw=null;objIDB('del');objRebuild();app.objDlg();toast('3Dモデルを外しました')}
    else if(a==='load'){const inp=document.createElement('input');inp.type='file';inp.accept='.obj';inp.onchange=async()=>{const f=inp.files[0];if(!f)return;try{const txt=await f.text();app.loadOBJ(txt);objIDB('put',txt);app.objDlg()}catch(err){toast('OBJ を読めません：'+err.message)}};inp.click()}})};
/* ---------- UV 編集と OBJ 書き出し：パーツを 0〜1 の正方形に並べ、テクスチャ1枚＋OBJ で他のソフトへ ---------- */
function uvPack(){const L=app.st.pieces.filter(P=>P.pts&&P.pts.length>2&&!P.hidden).map(P=>{const b=G.bbox(G.flat(simPiece(P).pts));return{P,w:b.w,h:b.h}});if(!L.length)return null;
  const fit=k=>{const pad=.012;let x=pad,y=pad,row=0;const at={};for(const r of [...L].sort((a,b)=>b.h-a.h)){const w=r.w*k,h=r.h*k;if(x+w+pad>1){x=pad;y+=row+pad;row=0}if(w+2*pad>1||y+h+pad>1)return null;at[r.P.id]=[x,1-y-h];x+=w+pad;row=Math.max(row,h)}return at};
  let lo=0,hi=1/Math.max(...L.map(r=>Math.max(r.w,r.h))),best=fit(hi*.99)?null:null;hi*=1.01;for(let i=0;i<30;i++){const m=(lo+hi)/2;if(fit(m))lo=m;else hi=m}
  return{k:lo,at:fit(lo)}}
function uvLayout(){let U=app.st.uvL;const ids=app.st.pieces.filter(P=>P.pts&&P.pts.length>2&&!P.hidden).map(P=>P.id);if(!U||!U.at||ids.some(id=>!U.at[id])){U=uvPack();if(U)app.st.uvL=U}return U}
function uvRect(P,U){const b=G.bbox(G.flat(simPiece(P).pts)),a=U.at[P.id];return{b,x:a[0],y:a[1],w:b.w*U.k,h:b.h*U.k}}
/* テクスチャ（色・柄・プリント）を1枚の画像にまとめる */
function uvAtlas(U,S2,outline){const c=document.createElement('canvas');c.width=c.height=S2;const g=c.getContext('2d');g.fillStyle='#808080';g.fillRect(0,0,S2,S2);
  for(const P of app.st.pieces){if(!U.at[P.id])continue;const r=uvRect(P,U),m=matFor(P),im=m.map&&m.map.image;g.save();
    const pts=simPiece(P).pts,path=new Path2D();G.flat(pts).forEach((q,i)=>{const X=(r.x+(q.x-r.b.x0)/r.b.w*r.w)*S2,Y=(1-r.y-r.h+(q.y-r.b.y0)/r.b.h*r.h)*S2;i?path.lineTo(X,Y):path.moveTo(X,Y)});path.closePath();
    if(im){g.save();g.clip(path);g.drawImage(im,r.x*S2,(1-r.y-r.h)*S2,r.w*S2,r.h*S2);g.restore()}else{g.fillStyle=P.color||'#ccc';g.fill(path)}
    if(outline){g.strokeStyle='rgba(0,0,0,.6)';g.lineWidth=Math.max(1,S2/1024);g.stroke(path)}g.restore()}return c}
const dl=(name,data,type)=>{const a=document.createElement('a');a.href=typeof data==='string'&&data.startsWith('data:')?data:URL.createObjectURL(new Blob([data],{type}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>a.remove(),100)};
app.exportOBJ=(size=2048)=>{if(!S||!S.pieces.length){toast('3Dに服がありません（先に縫い合わせてください）');return null}const U=uvLayout();if(!U)return null;const nm=(app.st.name||'garment').replace(/[\\/:*?"<>|\s]+/g,'_');
  const out=[`# Pattern Studio`,`mtllib ${nm}.mtl`];let vo=1;const V=new THREE.Vector3();
  for(const p of S.pieces){const P=piece(p.pc.id);if(!P||!U.at[P.id]||!p.mesh)continue;const r=uvRect(P,U),g=p.mesh.geometry,pos=g.attributes.position,uv=g.attributes.uv,ix=g.index.array;p.mesh.updateMatrixWorld();
    out.push(`o ${(P.name||P.id).replace(/\s+/g,'_')}`,'usemtl garment');for(let i=0;i<pos.count;i++){V.fromBufferAttribute(pos,i).applyMatrix4(p.mesh.matrixWorld);out.push(`v ${V.x.toFixed(5)} ${V.y.toFixed(5)} ${V.z.toFixed(5)}`)}
    for(let i=0;i<uv.count;i++)out.push(`vt ${(r.x+uv.getX(i)*r.w).toFixed(5)} ${(r.y+uv.getY(i)*r.h).toFixed(5)}`);
    for(let t=0;t<ix.length;t+=3){const a=ix[t]+vo,b=ix[t+1]+vo,c=ix[t+2]+vo;out.push(`f ${a}/${a} ${b}/${b} ${c}/${c}`)}vo+=pos.count}
  const obj=out.join('\n')+'\n',mtl=`newmtl garment\nKd 1 1 1\nKa 0 0 0\nNs 10\nmap_Kd ${nm}.png\n`;
  dl(nm+'.obj',obj,'text/plain');dl(nm+'.mtl',mtl,'text/plain');dl(nm+'.png',uvAtlas(U,size,false).toDataURL('image/png'));toast('OBJ・MTL・PNG を書き出しました');return{obj,mtl}};
app.uvDlg=()=>{document.querySelector('.uvdlg')?.remove();if(!uvLayout()){toast('パーツがありません');return}const d=document.createElement('div');d.className='uvdlg';
  d.innerHTML=`<div class="uv-in"><div class="rdh"><b>UV 編集</b><button class="btn" data-u="x">×</button></div><div class="uv-body"><canvas width="1040" height="1040"></canvas><div class="uv-side">
   <p class="note">パーツをドラッグで UV を動かせます。OBJ の画像はこの並びでまとまります。</p>
   <div class="row"><label>大きさ <small data-uk></small></label><input type="range" data-u="k" min="20" max="100" step="1" value="100"></div>
   <div class="row"><label>画像サイズ</label><select data-u="size"><option>1024</option><option selected>2048</option><option>4096</option></select></div>
   <div class="btns" style="flex-wrap:wrap;gap:6px"><button class="btn" data-u="auto">自動で並べ直す</button><button class="btn" data-u="png">UV画像（PNG）</button><button class="btn primary" data-u="obj">OBJ で書き出す</button></div></div></div></div>`;
  document.body.appendChild(d);const cv=d.querySelector('canvas'),g=cv.getContext('2d'),W=cv.width;let U=app.st.uvL,kMax=uvPack().k;const ks=d.querySelector('[data-u="k"]');ks.value=Math.round(U.k/kMax*100);
  let bg=null;const draw=(rebake)=>{if(rebake||!bg)bg=uvAtlas(U,W,true);g.clearRect(0,0,W,W);g.drawImage(bg,0,0);g.strokeStyle='rgba(255,255,255,.25)';for(let i=1;i<10;i++){g.beginPath();g.moveTo(i*W/10,0);g.lineTo(i*W/10,W);g.moveTo(0,i*W/10);g.lineTo(W,i*W/10);g.stroke()}
    g.strokeStyle='#1fb8ff';g.lineWidth=2;g.strokeRect(1,1,W-2,W-2);d.querySelector('[data-uk]').textContent=Math.round(U.k/kMax*100)+'%';
    for(const P of app.st.pieces){if(!U.at[P.id])continue;const r=uvRect(P,U),out=r.x<0||r.y<0||r.x+r.w>1||r.y+r.h>1;g.fillStyle=out?'#e5484d':'#fff';g.font='600 20px system-ui';g.fillText(P.name||'',r.x*W+6,(1-r.y-r.h)*W+22)}};
  const save=()=>{app.apply(()=>{app.st.uvL=JSON.parse(JSON.stringify(U));return true});U=app.st.uvL};draw(true);
  const hitP=(u,v)=>app.st.pieces.find(P=>{if(!U.at[P.id])return false;const r=uvRect(P,U);return u>=r.x&&u<=r.x+r.w&&v>=r.y&&v<=r.y+r.h});
  const uvOf=e=>{const R=cv.getBoundingClientRect();return[(e.clientX-R.left)/R.width,1-(e.clientY-R.top)/R.height]};let drag=null;
  cv.addEventListener('pointerdown',e=>{const [u,v]=uvOf(e),P=hitP(u,v);if(!P)return;drag={id:P.id,u,v,a:U.at[P.id].slice()};cv.setPointerCapture(e.pointerId)});
  cv.addEventListener('pointermove',e=>{if(!drag)return;const [u,v]=uvOf(e);U.at[drag.id]=[drag.a[0]+u-drag.u,drag.a[1]+v-drag.v];draw(true)});
  cv.addEventListener('pointerup',()=>{if(drag){drag=null;save()}});
  d.addEventListener('input',e=>{if(e.target.dataset.u==='k'){U.k=kMax*e.target.value/100;draw(true)}});d.addEventListener('change',e=>{if(e.target.dataset.u==='k')save()});
  d.addEventListener('click',e=>{const a=e.target.dataset.u,sz=+d.querySelector('[data-u="size"]').value;if(a==='x'||e.target===d)d.remove();else if(a==='auto'){U=uvPack();kMax=U.k;ks.value=100;save();draw(true)}
    else if(a==='png')dl((app.st.name||'uv')+'_uv.png',uvAtlas(U,sz,true).toDataURL('image/png'));else if(a==='obj')app.exportOBJ(sz)})};
app._uv={uvPack,uvLayout,uvAtlas};
app.multiSlash=P=>{const o=app.opt;app.dialog('スラッシュ展開（複数）',[['n','線の本数',o.msN||4],['amt','広げる合計（cm）',o.msAmt||12],['dir','広げ方',o.msDir||'hem',{hem:'縦の線・裾を広げる（フレア）',top:'縦の線・上を広げる',par:'縦の線・平行に広げる（ギャザー分）',hr:'横の線・左を広げる',hl:'横の線・右を広げる',hpar:'横の線・平行に広げる'}]],v=>{const n=Math.max(1,Math.min(30,Math.round(v.n)));o.msN=n;o.msAmt=v.amt;o.msDir=v.dir;store.set('opt',o);let k=0;
  app.apply(()=>{k=G.multiSlash(P,n,v.amt,v.dir);return k>0});toast(k?`「${P.name}」を ${k} 本の線で合計 ${app.fmtL(v.amt,1)} 展開しました`:'切れませんでした（線で外周を2回横切ってください）')})};
app.blendDlg=()=>{const s=app.sel,ids=s&&s.type==='piece'?[s.p,...(s.multi||[])]:[];if(ids.length!==2){toast('パーツを2つ選んでください（Shift＋クリック）');return}const A=piece(ids[0]),B=piece(ids[1]);
  app.dialog('ブレンド（あいだの形を作る）',[['n','あいだの数',app.opt.blN||1]],v=>{const n=Math.max(1,Math.min(20,Math.round(v.n)));app.opt.blN=n;store.set('opt',app.opt);const nw=[];
    app.apply(()=>{for(let i=1;i<=n;i++){const t=i/(n+1),Q=app.clonePiece(A,0,0);Q.pts=G.blendPts(A.pts,B.pts,t);Q.ox=+(A.ox+(B.ox-A.ox)*t).toFixed(2);Q.oy=+(A.oy+(B.oy-A.oy)*t).toFixed(2);Q.name=`${A.name}→${B.name} ${i}/${n+1}`;Q.lines=[];Q.notches=[];Q.prints=[];Q.buttons=[];
      if(A.sa!=null&&B.sa!=null)Q.sa=+(A.sa+(B.sa-A.sa)*t).toFixed(2);app.st.pieces.push(Q);nw.push(Q.id)}app.select({type:'piece',p:nw[0],multi:nw.slice(1)});return true});toast(`あいだの形を ${n} 枚作りました`)})};
/* ---------- パーツ別の保存：型紙だけ・アバターだけ・生地だけをファイルにして、別の服でも使えるように ---------- */
const FABK=['fabric','color','print','phys','texImg','texCm','nrmImg','nrmCm','nrmK','look','gloss','op3','prS','prA'];
const fabOf=P=>{const f={};for(const k of FABK)if(P[k]!=null)f[k]=JSON.parse(JSON.stringify(P[k]));return f};
const fabName=P=>((C.FAB[P.fabric]||{}).name||'生地')+(P.color?' '+P.color:'');
const fileSafe=s=>String(s||'').replace(/[\\/:*?"<>|\s#%]+/g,'_').slice(0,60)||'untitled';
app.exportPart=kind=>{const base={app:'pattern-studio',version:2,part:kind};let name,data;
  if(kind==='pattern'){const st=app.st;data={...base,name:app.docName,pieces:st.pieces,seams:st.seams||[],guides:st.guides||[]};name=fileSafe(app.docName)+'.pspattern'}
  else if(kind==='avatar'){data={...base,body:app.body};name=fileSafe('avatar_'+(app.body.height||''))+'.psavatar'}
  else{const P=app.sel&&app.sel.p&&piece(app.sel.p)||app.st.pieces[0];if(!P){toast('パーツがありません');return}data={...base,name:fabName(P),fab:fabOf(P)};name=fileSafe(data.name)+'.psfabric'}
  dl(name,JSON.stringify(data),'application/octet-stream');toast(`${name} を保存しました`)};
const myFabs={get:()=>store.get('myFabs',[]),set:L=>{try{localStorage.setItem('ps2.myFabs',JSON.stringify(L));return true}catch(e){return false}}};
app.saveMyFab=P=>app.askText('この生地の名前',fabName(P)).then(n=>{if(!n)return;const L=myFabs.get().filter(f=>f.name!==n);L.push({id:'mf'+Date.now().toString(36),name:n,fab:fabOf(P)});if(!myFabs.set(L)){toast('画像が大きくて保存できません。「ファイルに保存」を使ってください');return}app.panel();toast(`「${n}」をマイ生地に入れました`)});
app.applyFab=(fab,ids)=>{const L=(ids&&ids.length?ids:app.sel&&app.sel.type==='piece'?[app.sel.p,...(app.sel.multi||[])]:app.st.pieces.map(P=>P.id)).map(piece).filter(Boolean);if(!L.length)return 0;
  app.apply(()=>{for(const P of L){for(const k of FABK)delete P[k];Object.assign(P,JSON.parse(JSON.stringify(fab)))}return true});refreshMats();return L.length};
app.importPart=()=>{const inp=document.createElement('input');inp.type='file';inp.accept='.pspattern,.psavatar,.psfabric,.psshare,.json';inp.onchange=async()=>{const f=inp.files[0];if(!f)return;let d;try{d=JSON.parse(await f.text())}catch(e){toast('読めないファイルです');return}
  const kind=d.part||(d.body&&!d.pieces?'avatar':d.fab?'fabric':d.pieces?'pattern':'');if(kind==='share'){app.importShare(d);return}
  if(kind==='pattern'){app.combine([d],app.st&&app.st.pieces.length?'add':'open',[d.name||f.name.replace(/\.[^.]+$/,'')])}
  else if(kind==='avatar'&&d.body){Object.assign(app.body,d.body);store.set('body',app.body);scheduleBody();if(app.avPanel&&$('#panel h2')&&/アバター/.test($('#panel h2').textContent))app.avPanel();toast('アバターを読み込みました')}
  else if(kind==='fabric'&&d.fab){const n=app.applyFab(d.fab);const L=myFabs.get().filter(x=>x.name!==d.name);L.push({id:'mf'+Date.now().toString(36),name:d.name||f.name,fab:d.fab});myFabs.set(L);app.panel();toast(`生地「${d.name||''}」を ${n} 枚のパーツに使いました（マイ生地にも追加）`)}
  else toast('型紙・アバター・生地のファイルではありません')};inp.click()};
app._myFabs=myFabs;
/* ---------- パーツ一覧（CSV）と縫う順番の自動作成 ---------- */
const csvQ=v=>{v=String(v??'');return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
app.partsRows=()=>{const st=app.st,rows=[];for(const P of st.pieces){if(P.hidden||G.isLine(P))continue;const F=G.flat(P.pts),b=G.bbox(F);let a=0,per=0;for(let i=0,j=F.length-1;i<F.length;j=i++){a+=(F[j].x+F[i].x)*(F[j].y-F[i].y);per+=Math.hypot(F[i].x-F[j].x,F[i].y-F[j].y)}
    const fb=(C.FAB[P.fabric]||{}).name||P.fabric||'',pair=P.link||st.pieces.some(q=>q.link===P.id),seams=(st.seams||[]).filter(m=>[m.a,m.b].some(x=>G.parts(x).some(q=>q.p===P.id))).length;
    rows.push({name:P.name,role:P.role?((PS.roles&&PS.roles.RN&&PS.roles.RN[P.role])||P.role):'',fabric:fb,color:P.color||'',w:b.w.toFixed(1),h:b.h.toFixed(1),area:(Math.abs(a)/2).toFixed(0),per:per.toFixed(1),sa:(P.sa??1).toFixed(1),grain:G.grainDeg(P)+'°',cut:pair?'左右対称（ペア）':'1枚',notch:(P.notches||[]).length,btn:(P.buttons||[]).length,seams,fuse:P.fuse?'あり':'',note:P.note||''})}return rows};
app.partsCSV=()=>{const R=app.partsRows();if(!R.length){toast('パーツがありません');return}const H=[['name','パーツ名'],['role','役割'],['fabric','生地'],['color','色'],['w','幅 (cm)'],['h','丈 (cm)'],['area','面積 (cm²)'],['per','外周 (cm)'],['sa','縫い代 (cm)'],['grain','地の目'],['cut','裁ち方'],['notch','合印の数'],['btn','ボタン類の数'],['seams','縫い目の数'],['fuse','接着芯'],['note','メモ']];
  const csv='﻿'+[H.map(h=>csvQ(h[1])).join(','),...R.map(r=>H.map(h=>csvQ(r[h[0]])).join(','))].join('\r\n');dl(fileSafe(app.docName||'pattern')+'_パーツ一覧.csv',csv,'text/csv');toast(`パーツ一覧（${R.length}件）をCSVで保存しました`)};
/* PLM 連携：スタイル情報・パーツ・生地・付属品・縫い目・縫う順番を XML に。BOM（使う材料の一覧）は CSV に */
const xq=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
app.bomRows=()=>{const st=app.st,R=[],fab=new Map();for(const P of st.pieces){if(P.hidden||G.isLine(P))continue;const F=G.flat(P.pts);let a=0;for(let i=0,j=F.length-1;i<F.length;j=i++)a+=(F[j].x+F[i].x)*(F[j].y-F[i].y);const n=G.cuts(P).n;const k=P.fabric||'cotton',o=fab.get(k)||{area:0,parts:[]};o.area+=Math.abs(a)/2*Math.max(1,n);o.parts.push(P.name);fab.set(k,o)}
  for(const [k,o] of fab){const f=C.FAB[k]||{};R.push({type:'生地',name:f.name||k,code:k,qty:(o.area/1e4).toFixed(3),unit:'m²（型紙の面積・目安）',spec:f.weight?f.weight+' g/m²':'',where:o.parts.join('・')})}
  const tr=new Map();for(const P of st.pieces)for(const B of P.buttons||[]){const key=(B.kind||'button')+'|'+(B.d||'')+'|'+(B.mat||'');const o=tr.get(key)||{n:0,parts:new Set(),B};o.n++;o.parts.add(P.name);tr.set(key,o)}
  const KN={button:'ボタン',hole:'ボタンホール',snap:'スナップ',rivet:'リベット',eyelet:'ハトメ',hook:'カギホック'};for(const [,o] of tr)R.push({type:'付属品',name:KN[o.B.kind]||o.B.kind||'ボタン',code:o.B.kind||'button',qty:o.n,unit:'個',spec:o.B.d?(o.B.kind==='hole'?`長さ ${o.B.d} cm`:`φ${o.B.d} cm`):'',where:[...o.parts].join('・')});
  for(const m of st.seams||[])if(m.kind==='zipper'){const len=G.parts(m.a).reduce((t,q)=>{const P=st.pieces.find(x=>x.id===q.p),sp=P&&G.sidePts(P,q);return t+(sp?G.polyLen(sp):0)},0);R.push({type:'付属品',name:'ファスナー',code:'zipper',qty:1,unit:'本',spec:`${(m.zl||len).toFixed(1)} cm`,where:G.parts(m.a).map(q=>(st.pieces.find(x=>x.id===q.p)||{}).name).join('・')})}
  return R};
app.bomCSV=()=>{const R=app.bomRows();if(!R.length){toast('材料がありません');return}const H=[['type','区分'],['name','品名'],['code','コード'],['qty','数量'],['unit','単位'],['spec','仕様'],['where','使う場所']];const csv='﻿'+[H.map(h=>csvQ(h[1])).join(','),...R.map(r=>H.map(h=>csvQ(r[h[0]])).join(','))].join('\r\n');dl(fileSafe(app.docName||'pattern')+'_BOM.csv',csv,'text/csv');toast(`BOM（${R.length}行）をCSVで保存しました`)};
app.plmXML=()=>{const st=app.st,d=st.doc||{},P=app.partsRows(),B=app.bomRows(),so=(()=>{try{return (Array.isArray(st.sewOrder)&&st.sewOrder.length)?st.sewOrder:app.sewOrder()}catch(e){return[]}})(),pc=id=>st.pieces.find(q=>q.id===id);
  const len=x=>G.parts(x).reduce((t,q)=>{const Q=pc(q.p),sp=Q&&G.sidePts(Q,q);return t+(sp?G.polyLen(sp):0)},0),nm=x=>G.parts(x).map(q=>(pc(q.p)||{}).name||'').join('・');
  const x=['<?xml version="1.0" encoding="UTF-8"?>',`<Style app="Pattern Studio" exported="${new Date().toISOString()}">`,`  <Header><StyleNo>${xq(d.style)}</StyleNo><Name>${xq(app.docName||'')}</Name><Unit>cm</Unit><BaseSize>${xq((st.grade&&st.grade.base)||'')}</BaseSize><Sizes>${xq(((st.grade&&st.grade.sizes)||[]).map(z=>z.name||z).join(','))}</Sizes></Header>`,
    '  <Pieces>',...P.map(r=>`    <Piece name="${xq(r.name)}" role="${xq(r.role)}" fabric="${xq(r.fabric)}" color="${xq(r.color)}" width="${r.w}" length="${r.h}" area="${r.area}" perimeter="${r.per}" seamAllowance="${r.sa}" grain="${xq(r.grain)}" cut="${xq(r.cut)}" notches="${r.notch}" trims="${r.btn}" fusing="${xq(r.fuse)}">${xq(r.note)}</Piece>`),'  </Pieces>',
    '  <BOM>',...B.map(r=>`    <Item type="${xq(r.type)}" name="${xq(r.name)}" code="${xq(r.code)}" qty="${xq(r.qty)}" unit="${xq(r.unit)}" spec="${xq(r.spec)}" where="${xq(r.where)}"/>`),'  </BOM>',
    '  <Seams>',...(st.seams||[]).map(m=>`    <Seam kind="${xq(m.kind||'seam')}" a="${xq(nm(m.a))}" b="${xq(nm(m.b))}" lengthA="${len(m.a).toFixed(1)}" lengthB="${len(m.b).toFixed(1)}"${m.ease?` ease="${m.ease}"`:''}/>`),'  </Seams>',
    '  <SewOrder>',...(Array.isArray(so)?so:[]).map((s2,i)=>`    <Step no="${i+1}">${xq(typeof s2==='string'?s2:(s2.what||s2.wh||s2.t||s2.name||''))}${s2&&s2.detail?xq('（'+s2.detail+'）'):''}</Step>`),'  </SewOrder>','</Style>'];
  dl(fileSafe(app.docName||'pattern')+'_PLM.xml',x.join('\n'),'application/xml');toast('PLM 用 XML を保存しました（パーツ・BOM・縫い目・縫製順）')};
/* 縫う順番：ダーツ → ポケットなど表に付く物 → 肩 → 衿・見返し → 袖付け → 脇・袖下 → カフス・ウエスト → ファスナー → 裾・袖口の始末 → ボタン付け */
app.sewOrder=()=>{const st=app.st,pc=id=>st.pieces.find(q=>q.id===id),nm=x=>G.parts(x).map(q=>(pc(q.p)||{}).name||'').filter(Boolean).join('・');
  const edgeInfo=x=>{const q=G.parts(x)[0],P=q&&pc(q.p);if(!P)return{};const sp=G.sidePts(P,q);if(!sp||sp.length<2)return{P};const b=G.bbox(G.flat(P.pts)),m=sp[Math.floor(sp.length/2)],dx=sp[sp.length-1].x-sp[0].x,dy=sp[sp.length-1].y-sp[0].y;return{P,top:(m.y-b.y0)/(b.h||1),hor:Math.abs(dx)>Math.abs(dy)*1.2,len:G.polyLen(sp)}};
  const has=(s,re)=>re.test(s),steps=[];
  for(const m of st.seams||[]){const A=nm(m.a),B=nm(m.b),both=A+' '+B,ea=edgeInfo(m.a),ra=[...G.parts(m.a),...G.parts(m.b)].map(q=>(pc(q.p)||{}).role).filter(Boolean);let k,what;
    if(['dart','tuck','pleat'].includes(m.kind)){k=1;what=m.kind==='dart'?'ダーツを縫う':m.kind==='tuck'?'タックをたたんで止める':'プリーツをたたむ'}
    else if(m.kind==='zipper'){k=8;what='ファスナーを付ける'}
    else if(ra.includes('pocket')||has(both,/ポケット|フラップ|ワッペン/)){k=2;what='ポケット・フラップを付ける'}
    else if(ra.includes('collar')||ra.includes('stand')||ra.includes('facing')||ra.includes('hood')||has(both,/衿|襟|カラー|見返し|フード|ネック/)){k=5;what='衿・見返しを付ける'}
    else if(ra.includes('cuff')||ra.includes('waist')||has(both,/カフス|ベルト|ウエスト|リブ|裾布/)){k=7;what='カフス・ウエストを付ける'}
    else if(has(A,/袖/)!==has(B,/袖/)){k=6;what='袖を付ける'}
    else if(ea.top!=null&&ea.top<.2&&ea.hor){k=3;what='肩を縫う'}
    else if(has(A,/袖/)&&has(B,/袖/)){k=7.5;what='袖下を縫う'}
    else if(ea.top!=null&&!ea.hor){k=7.6;what='脇を縫う'}
    else{k=7.7;what='縫い合わせる'}
    steps.push({k,what,detail:A===B?A:`${A} × ${B}`,len:ea.len||0,id:m.id})}
  steps.sort((a,b)=>a.k-b.k||b.len-a.len);
  /* 同じ工程・同じパーツはまとめる（肩 2か所 など） */{const M=[];for(const x of steps){const y=M.find(z=>z.what===x.what&&z.detail===x.detail);if(y){y.n=(y.n||1)+1;continue}M.push(x)}steps.length=0;for(const x of M){if(x.n>1)x.what+=`（${x.n}か所）`;steps.push(x)}}
  const body=st.pieces.filter(P=>!P.hidden&&!G.isLine(P));if(body.length)steps.push({k:9,what:'裾・袖口の始末（三つ折り・まつり など）',detail:body.filter(P=>/身頃|袖|スカート|パンツ|ワンピ/.test(P.name)).map(P=>P.name).join('・')||'すべて'});
  const nb=body.reduce((t,P)=>t+(P.buttons||[]).filter(b=>b.kind!=='hole').length,0),nh=body.reduce((t,P)=>t+(P.buttons||[]).filter(b=>b.kind==='hole').length,0);if(nh)steps.push({k:10,what:`ボタンホールを作る（${nh}か所）`,detail:''});if(nb)steps.push({k:10.5,what:`ボタン・スナップを付ける（${nb}個）`,detail:''});
  steps.push({k:11,what:'仕上げアイロン・検品',detail:''});return steps};
app.sewOrderDlg=()=>{const L=app.sewOrder();document.querySelectorAll('.sodlg').forEach(x=>x.remove());const d=document.createElement('div');d.className='dlg sodlg';
  d.innerHTML=`<form onsubmit="return false" style="width:min(560px,92vw)"><h3>縫う順番（自動）</h3><p class="note">一般的な縫製順に並べました。ドラッグで並べ替え、仕様書でも使えます。</p><ol class="solist">${L.map((x,i)=>`<li draggable="true" data-i="${i}"><b>${esc(x.what)}</b>${x.detail?`<small>${esc(x.detail)}${x.len?`（${x.len.toFixed(1)} cm）`:''}</small>`:''}</li>`).join('')}</ol><div class="btns" style="justify-content:flex-end"><button type="button" class="btn" data-csv>CSVで保存</button><button type="button" class="btn" data-cp>コピー</button><button type="button" class="btn" data-sv>この順番を保存</button><button type="button" class="btn primary" data-x>閉じる</button></div></form>`;
  let ord=L.slice(),dragI=-1;const ol=d.querySelector('.solist');
  ol.addEventListener('dragstart',e=>{const li=e.target.closest('li');dragI=+li.dataset.i});ol.addEventListener('dragover',e=>e.preventDefault());ol.addEventListener('drop',e=>{e.preventDefault();const li=e.target.closest('li');if(!li||dragI<0)return;const to=+li.dataset.i,[x]=ord.splice(dragI,1);ord.splice(to,0,x);ol.innerHTML=ord.map((x,i)=>`<li draggable="true" data-i="${i}"><b>${esc(x.what)}</b>${x.detail?`<small>${esc(x.detail)}</small>`:''}</li>`).join('');dragI=-1});
  const txt=()=>ord.map((x,i)=>`${i+1}. ${x.what}${x.detail?'　'+x.detail:''}`).join('\n');
  d.onclick=e=>{const t=e.target;if(t.closest('[data-x]')){d.remove();return}if(t.closest('[data-cp]')){try{navigator.clipboard.writeText(txt())}catch(er){}toast('縫う順番をコピーしました');return}
    if(t.closest('[data-csv]')){dl(fileSafe(app.docName||'pattern')+'_縫製順.csv','﻿'+['順番,工程,内容',...ord.map((x,i)=>[i+1,x.what,x.detail].map(csvQ).join(','))].join('\r\n'),'text/csv');return}
    if(t.closest('[data-sv]')){app.apply(()=>{app.st.sewOrder=ord.map(x=>({what:x.what,detail:x.detail}));return true});toast('縫う順番を保存しました');d.remove()}};document.body.appendChild(d)};

/* ---------- グループ（入れ子）・グループ編集モード・親子・着せ替えセット ---------- */
/* st.grpPar = {子グループ: 親グループ}。P.grp はいちばん内側のグループ */
const gPar=()=>app.st.grpPar||(app.st.grpPar={});
const gChain=g=>{const L=[],P=app.st.grpPar||{};let k=0;while(g&&k++<50){L.push(g);g=P[g]}return L};
app.grpTop=g=>{const c=gChain(g);return c[c.length-1]};
/* クリックしたパーツと一緒に選ぶパーツ：ふだんは一番外側のグループ全部。グループ編集モード中はその1段内側 */
app.grpMembers=P=>{if(!P.grp)return[P.id];const iso=E.isoG,ch=gChain(P.grp);let key;if(iso){const i=ch.indexOf(iso);if(i<0)return[P.id];if(i===0)return[P.id];key=ch[i-1]}else key=ch[ch.length-1];return app.st.pieces.filter(Q=>Q.grp&&gChain(Q.grp).includes(key)).map(Q=>Q.id)};
app.grpMake=ids=>{const g=G.uid('gp');app.apply(()=>{const par=gPar(),iso=E.isoG;for(const Q of app.st.pieces){if(!ids.includes(Q.id))continue;if(!Q.grp){Q.grp=g;continue}const ch=gChain(Q.grp);let top=ch[ch.length-1];if(iso){const i=ch.indexOf(iso);top=i>0?ch[i-1]:null;if(!top){Q.grp=g;continue}}if(top!==g)par[top]=g}if(iso)par[g]=iso;return true});
  const nest=Object.values(app.st.grpPar||{}).filter(x=>x===g).length;toast(nest?`グループを入れ子にしました（中のグループ ${nest}つ）。ダブルクリックで中を編集`:`${ids.length}つをグループにしました（ダブルクリックで中を編集）`)};
app.grpUngroup=ids=>{const P=piece(ids[0]);if(!P||!P.grp){toast('グループではありません');return}const ch=gChain(P.grp),iso=E.isoG;let g=ch[ch.length-1];if(iso){const i=ch.indexOf(iso);g=i>0?ch[i-1]:null}if(!g){toast('グループではありません');return}
  app.apply(()=>{const par=gPar(),up=par[g];for(const k of Object.keys(par))if(par[k]===g){if(up)par[k]=up;else delete par[k]}for(const Q of app.st.pieces)if(Q.grp===g){if(up)Q.grp=up;else delete Q.grp}delete par[g];if(app.st.grpNames)delete app.st.grpNames[g];return true});toast('グループを1段解除しました')};
/* グループ編集モード（イラレと同じ：ダブルクリックで中に入る。ほかは薄く。Esc か何もない所をダブルクリックで出る） */
const isoSt=document.createElement('style');document.head.appendChild(isoSt);
function isoDraw(){if(!E.isoG){isoSt.textContent='';return}const ids=app.st.pieces.filter(Q=>Q.grp&&gChain(Q.grp).includes(E.isoG)).map(Q=>Q.id);isoSt.textContent=`#svg [data-p]${ids.map(i=>`:not([data-p="${i}"])`).join('')}{opacity:.22;pointer-events:none}`}
app.grpIsoEnter=P=>{const ch=gChain(P.grp),cur=E.isoG,i=cur?ch.indexOf(cur):ch.length;const next=i>0?ch[i-1]:null;if(!next)return false;E.isoG=next;isoDraw();app.select({type:'piece',p:P.id});app.hint('グループの中を編集中（Esc か何もない所をダブルクリックで戻る）');E.render();return true};
app.grpIsoExit=()=>{const g=E.isoG;if(!g)return;E.isoG=(app.st.grpPar||{})[g]||null;isoDraw();app.hint(E.isoG?'1つ外のグループに戻りました':'グループ編集モードを終わりました');E.render()};
/* 親子：子は親が動くと一緒に動く（ポケット・ワッペン・フラップなど） */
app.setParent=(childIds,parentId)=>{app.apply(()=>{const Par=piece(parentId);for(const id of childIds){const C=piece(id);if(!C||C===Par)continue;if(!Par){delete C.parent;delete C.pAt;continue}/* 輪にならないように */let q=Par,k=0;while(q&&k++<50){if(q.id===C.id)return false;q=q.parent&&piece(q.parent)}C.parent=Par.id;C.pAt={x:Par.ox,y:Par.oy}}return true});toast(parentId?`「${piece(parentId).name}」の子にしました（親と一緒に動きます）`:'親子をやめました')};
E.preRender=()=>{for(let pass=0;pass<4;pass++){let ch=false;for(const C of app.st.pieces){if(!C.parent)continue;const Par=app.st.pieces.find(q=>q.id===C.parent);if(!Par){continue}const a=C.pAt||(C.pAt={x:Par.ox,y:Par.oy});const dx=Par.ox-a.x,dy=Par.oy-a.y;if(dx||dy){C.ox=+(C.ox+dx).toFixed(4);C.oy=+(C.oy+dy).toFixed(4);a.x=Par.ox;a.y=Par.oy;ch=true}}if(!ch)break}};
/* ---------- 内部線はパーツについて行く ----------
   パーツの中に描いた内部線（布にならない線のオブジェクト）は O.host にそのパーツの id を持つ。パーツを動かす・回す・拡大縮小・反転すると、
   最後に確定した形（HFL）からどう変わったかを求めて、属している線にも同じ変形をかける（線そのものも一緒に選んで動かしている時は二重に動かさない）。
   パーツの点や辺だけを直した時は、線は動かさない */
const HFL={st:null,P:new Map(),L:new Map(),xf:new Set()};
const folKey=O=>JSON.stringify([O.ox,O.oy,O.pts.map(p=>[p.x,p.y,p.hi&&[p.hi.x,p.hi.y],p.ho&&[p.ho.x,p.ho.y]])]);
/* 線 O のうち、パーツ H の中（外周の上も含む）にある割合 */
const folIn=(O,H)=>{const F=G.fl(O),poly=G.flat(H.pts),dx=O.ox-H.ox,dy=O.oy-H.oy;let n=0,k=0;for(let i=0;i<F.length-1;i++){const a=F[i],b=F[i+1],m=Math.max(2,Math.min(40,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y))));for(let j=0;j<m;j++){const t=(j+.5)/m,x=a.x+(b.x-a.x)*t+dx,y=a.y+(b.y-a.y)*t+dy;n++;if(G.inside(poly,x,y)||G.nearestEdge(poly,x,y).d<.2)k++}}return n?k/n:0};
const folCan=H=>!!H&&!G.isLine(H)&&!!H.pts&&H.pts.length>2;
/* 線が属するパーツを決める：線より下にある一番上のパーツ（なければ一番上のパーツ）。一度決まったら、パーツから出るか、線を別のパーツへ動かすまで変えない（上に別のパーツが重なっても付け替えない） */
function folHosts(){const ps=app.st.pieces;ps.forEach((O,i)=>{if(!G.isLine(O)||!O.pts||O.pts.length<2)return;if(O.parent){delete O.host;return}
  const H0=O.host&&piece(O.host),b=HFL.L.get(O.id),in0=folCan(H0)?folIn(O,H0):0,moved=!!b&&(b.foreign||!b.host);if(in0>=.5&&!moved)return;
  let H=null;for(let k=ps.length-1;k>=0;k--){const Q=ps[k];if(!folCan(Q)||Q.hidden||folIn(O,Q)<.8)continue;if(k<i){H=Q;break}if(!H)H=Q}
  if(in0>=.5&&(!H||H===H0||folIn({...O,ox:b.ox,oy:b.oy,pts:b.pts},H)>=.8))return;
  if(H)O.host=H.id;else delete O.host})}
function folCap(){if(!app.st||!app.st.pieces)return;folHosts();HFL.st=app.st;HFL.P.clear();HFL.L.clear();HFL.xf.clear();
  for(const O of app.st.pieces){if(!G.isLine(O)||!O.pts)continue;HFL.L.set(O.id,{host:O.host,ox:O.ox,oy:O.oy,pts:O.pts.map(p=>({...p,...(p.hi&&{hi:{...p.hi}}),...(p.ho&&{ho:{...p.ho}})})),key:folKey(O),last:null});
    const H=O.host&&!HFL.P.has(O.host)&&piece(O.host);if(H)HFL.P.set(H.id,{ox:H.ox,oy:H.oy,pts:H.pts.map(p=>({id:p.id,x:p.x,y:p.y}))})}}
/* 確定した形 b からいまの形 P への変形（x'=a·x+c·y+e, y'=b·x+d·y+f）。点や辺だけを直した時は null */
function folXf(b,P){const same=b.pts.length===P.pts.length&&b.pts.every((p,i)=>p.id===P.pts[i].id&&p.x===P.pts[i].x&&p.y===P.pts[i].y);
  if(same){HFL.xf.delete(P.id);return{t:1,dx:P.ox-b.ox,dy:P.oy-b.oy}}
  if(!HFL.xf.has(P.id)||b.pts.length!==P.pts.length)return null;const M=new Map(P.pts.map(p=>[p.id,p])),A=[];
  for(const p of b.pts){const q=M.get(p.id);if(!q)return null;A.push([p.x+b.ox,p.y+b.oy,q.x+P.ox,q.y+P.oy])}
  const n=A.length,m=[0,1,2,3].map(k=>A.reduce((t,r)=>t+r[k],0)/n);let xx=0,xy=0,yy=0,xu=0,yu=0,xv=0,yv=0;for(const r of A){const x=r[0]-m[0],y=r[1]-m[1],u=r[2]-m[2],v=r[3]-m[3];xx+=x*x;xy+=x*y;yy+=y*y;xu+=x*u;yu+=y*u;xv+=x*v;yv+=y*v}
  const D=xx*yy-xy*xy;if(Math.abs(D)<1e-6)return null;const a=(xu*yy-yu*xy)/D,c=(yu*xx-xu*xy)/D,b2=(xv*yy-yv*xy)/D,d=(yv*xx-xv*xy)/D;
  for(const r of A){const x=r[0]-m[0],y=r[1]-m[1];if(Math.hypot(a*x+c*y+m[2]-r[2],b2*x+d*y+m[3]-r[3])>.05)return null}
  return{a,b:b2,c,d,e:m[2]-a*m[0]-c*m[1],f:m[3]-b2*m[0]-d*m[1]}}
function folSync(){if(!app.st||!app.st.pieces)return;if(HFL.st!==app.st){HFL.L.clear();folCap();return}if(!HFL.P.size)return;const T=new Map(),r4=v=>+v.toFixed(4);
  for(const O of app.st.pieces){const b=HFL.L.get(O.id);if(!b||!b.host||O.parent||!O.pts)continue;const B=HFL.P.get(b.host),H=B&&piece(b.host);if(!H)continue;
    if(!T.has(H))T.set(H,folXf(B,H));const X=T.get(H),key=folKey(O);b.foreign=key!==b.key&&key!==b.last;if(b.foreign||!X)continue;
    if(X.t){if(!X.dx&&!X.dy&&key===b.key)continue;O.ox=X.dx?r4(b.ox+X.dx):b.ox;O.oy=X.dy?r4(b.oy+X.dy):b.oy;if(b.xf){O.pts=b.pts.map(p=>({...p}));b.xf=false}}
    else{const V=v=>({x:X.a*v.x+X.c*v.y,y:X.b*v.x+X.d*v.y});O.ox=b.ox;O.oy=b.oy;b.xf=true;O.pts=b.pts.map(p=>{const w=V({x:p.x+b.ox,y:p.y+b.oy}),q={...p,x:r4(w.x+X.e-b.ox),y:r4(w.y+X.f-b.oy)};if(p.hi)q.hi=V(p.hi);if(p.ho)q.ho=V(p.ho);return q})}
    b.last=folKey(O)}}
/* Alt＋ドラッグの複製：パーツのコピー C に、中の内部線もいっしょにコピーする */
function folDup(Q,C){folSync();const sel=new Set(app.sel.type==='piece'?[app.sel.p,...(app.sel.multi||[])]:[]);for(const O of app.st.pieces.filter(O=>G.isLine(O)&&O.host===Q.id&&!sel.has(O.id)&&!(HFL.L.get(O.id)||{}).foreign)){const N=app.clonePiece(O,0,0);N.host=C.id;app.st.pieces.splice(app.st.pieces.indexOf(C)+1,0,N)}}
E.folSync=folSync;E.folDup=folDup;E.folMark=P=>{HFL.xf.add(P.id)};
for(const k of ['mirror','transform']){const f=G[k];G[k]=(P,...a)=>{const r=f(P,...a);HFL.xf.add(P.id);return r}}
{const pr=E.preRender;E.preRender=()=>{pr();folSync()}}
/* 着せ替えセット：今見えている服（パーツ・縫製・3Dの配置）をセットとして保存し、あとで丸ごと入れ替える */
app.outfitSave=()=>{app.askText('セットの名前',`セット ${((app.st.outfits||[]).length)+1}`).then(n=>{if(!n)return;app.apply(()=>{const L=app.st.outfits||(app.st.outfits=[]);const snap={pieces:JSON.parse(JSON.stringify(app.st.pieces)),seams:JSON.parse(JSON.stringify(app.st.seams||[])),grpPar:JSON.parse(JSON.stringify(app.st.grpPar||{})),grpNames:JSON.parse(JSON.stringify(app.st.grpNames||{}))};const i=L.findIndex(o=>o.name===n);if(i>=0)L[i]={name:n,...snap};else L.push({name:n,...snap});return true});toast(`着せ替えセット「${n}」を保存しました`)})};
app.outfitLoad=n=>{const o=(app.st.outfits||[]).find(x=>x.name===n);if(!o)return;app.apply(()=>{app.st.pieces=JSON.parse(JSON.stringify(o.pieces));app.st.seams=JSON.parse(JSON.stringify(o.seams));app.st.grpPar=JSON.parse(JSON.stringify(o.grpPar||{}));app.st.grpNames=JSON.parse(JSON.stringify(o.grpNames||{}));app.sel={type:null};return true});toast(`着せ替えセット「${n}」に入れ替えました（⌘Z で戻す）`)};
app.outfitDel=n=>{app.apply(()=>{app.st.outfits=(app.st.outfits||[]).filter(x=>x.name!==n);return true})};
app.outfitDlg=()=>{const L=app.st.outfits||[];document.querySelectorAll('.ofdlg').forEach(x=>x.remove());const d=document.createElement('div');d.className='dlg ofdlg';
  d.innerHTML=`<form onsubmit="return false"><h3>着せ替えセット</h3>${L.length?L.map(o=>`<div class="row"><label>${esc(o.name)}（${o.pieces.length}パーツ）</label><button type="button" class="btn sm" data-ld="${esc(o.name)}">入れ替える</button><button type="button" class="btn sm" data-rm="${esc(o.name)}">削除</button></div>`).join(''):'<p class="note">まだありません。服を保存すると、あとで入れ替えられます。</p>'}<div class="btns" style="justify-content:flex-end"><button type="button" class="btn" data-sv>今の服をセットに保存</button><button type="button" class="btn primary" data-x>閉じる</button></div></form>`;
  d.onclick=e=>{const t=e.target;if(t.closest('[data-x]')){d.remove();return}if(t.closest('[data-sv]')){d.remove();app.outfitSave();return}const l=t.closest('[data-ld]');if(l){d.remove();app.outfitLoad(l.dataset.ld);return}const r=t.closest('[data-rm]');if(r){app.outfitDel(r.dataset.rm);d.remove();app.outfitDlg()}};document.body.appendChild(d)};

/* ---------- 対称チェック：左右・上下・180°・90°。ずれている所を赤く表示 ---------- */
app.symCheck=(mode,tol)=>{mode=mode||'lr';tol=tol||.3;const L=app.sel&&app.sel.type==='piece'?[app.sel.p,...(app.sel.multi||[])].map(piece).filter(Boolean):[];if(!L.length){toast('パーツを選んでください');return}
  const marks=[];let worst=0,tot=0,bad=0;for(const P of L){const F=G.flat(P.pts,P.open),b=G.bbox(F),cx=b.cx,cy=b.cy;let ax=cx,ay=cy;if(mode==='r180'||mode==='r90'){let a=0,sx=0,sy=0;for(let i=0,j=F.length-1;i<F.length;j=i++){const k=F[j].x*F[i].y-F[i].x*F[j].y;a+=k;sx+=(F[j].x+F[i].x)*k;sy+=(F[j].y+F[i].y)*k}if(Math.abs(a)>1e-6){ax=sx/(3*a);ay=sy/(3*a)}}
    const map=p=>mode==='lr'?{x:2*ax-p.x,y:p.y}:mode==='tb'?{x:p.x,y:2*ay-p.y}:mode==='r180'?{x:2*ax-p.x,y:2*ay-p.y}:{x:ax-(p.y-ay),y:ay+(p.x-ax)};
    const segD=(p)=>{let m=1e9;for(let i=0;i<F.length;i++){const a=F[i],c=F[(i+1)%F.length],dx=c.x-a.x,dy=c.y-a.y,l2=dx*dx+dy*dy||1e-9,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/l2)),d=Math.hypot(a.x+dx*t-p.x,a.y+dy*t-p.y);if(d<m)m=d}return m};
    /* 外周を細かくたどって、写した点が外周からどれだけ離れているか */const smp=[];for(let i=0;i<F.length;i++){const a=F[i],c=F[(i+1)%F.length],n=Math.max(1,Math.ceil(Math.hypot(c.x-a.x,c.y-a.y)/.8));for(let k=0;k<n;k++)smp.push({x:a.x+(c.x-a.x)*k/n,y:a.y+(c.y-a.y)*k/n})}
    let prev=null;for(const p of smp){const d=segD(map(p));tot++;if(d>worst)worst=d;if(d>tol){bad++;const q={x:p.x+P.ox,y:p.y+P.oy};if(prev&&Math.hypot(prev.x-q.x,prev.y-q.y)<2)marks.push({l:1,x:prev.x,y:prev.y,x2:q.x,y2:q.y});prev=q}else prev=null}
    if(mode==='lr')marks.push({x:ax+P.ox,y:b.y0+P.oy-3,x2:ax+P.ox,y2:b.y1+P.oy+3});if(mode==='tb')marks.push({x:b.x0+P.ox-3,y:ay+P.oy,x2:b.x1+P.ox+3,y2:ay+P.oy})}
  E.symMarks=marks;E.render();const nm={lr:'左右',tb:'上下',r180:'180°回転',r90:'90°回転'}[mode];
  if(!bad)toast(`${nm}対称です（ずれは最大 ${worst.toFixed(2)} cm）`);else toast(`${nm}左右が違います：赤い所（最大 ${worst.toFixed(1)} cm）。Esc で消えます`);return{bad,worst}};
app.symClear=()=>{if(E.symMarks){E.symMarks=null;E.render()}};
document.addEventListener('keydown',e=>{if(e.key==='Escape')app.symClear()});
/* 回転対称コピー：中心のまわりに 180°（2枚）・90°（4枚）で並べる */
app.rotSymCopy=n0=>{const P=app.sel&&app.sel.p&&piece(app.sel.p);if(!P){toast('パーツを選んでください');return}
  app.dialog('回転対称に並べる',[['n','枚数','' +(n0||2),{'2':'2枚（180°）','4':'4枚（90°）','3':'3枚（120°）','6':'6枚（60°）','8':'8枚（45°）'}],['c','回す中心','bot',{bot:'パーツの下の端（フレアの要）',top:'パーツの上の端',ctr:'パーツの中心',org:'原点（0, 0）'}]],v=>{const n=+v.n;
    app.apply(()=>{const F=G.flat(P.pts),b=G.bbox(F),C0=v.c==='org'?{x:0,y:0}:{x:b.cx+P.ox,y:(v.c==='bot'?b.y1:v.c==='top'?b.y0:b.cy)+P.oy},ids=[P.id];
      for(let k=1;k<n;k++){const a=2*Math.PI/n*k,c=Math.cos(a),s=Math.sin(a),Q=app.clonePiece(P,0,0);delete Q.link;delete Q.lsame;
        G.transform(Q,(x,y)=>({x:x*c-y*s,y:x*s+y*c}),h=>({x:h.x*c-h.y*s,y:h.x*s+h.y*c}));const pc={x:b.cx+P.ox-C0.x,y:b.cy+P.oy-C0.y},np={x:C0.x+pc.x*c-pc.y*s,y:C0.y+pc.x*s+pc.y*c},b2=G.bbox(G.flat(Q.pts));Q.ox=np.x-b2.cx;Q.oy=np.y-b2.cy;app.st.pieces.push(Q);ids.push(Q.id)}
      app.sel={type:'piece',p:ids[0],multi:ids.slice(1)};return true});if(!window.__noToast)toast(`${n}枚を回転対称に並べました`)},{any:true})};

/* ---------- 素材ライブラリ（画面と見本は js/fabric.js） ---------- */
PS.fabric.init({app,store,toast,piece,esc,myFabs,fileSafe,dl,COLORS,PRINTS,FAB:C.FAB,FABK,mats,matFor,refreshMats});app.matLib=()=>PS.fabric.open();

/* ---------- 共同作業（ファイルで共有）：コメントと共有ファイル。相手の共有ファイルを読み込むと、変わったパーツを選んで取り込める ---------- */
app.myName=async()=>{let n=store.get('myName','');if(!n){n=await app.askText('あなたの名前（コメントに付きます）','');if(!n)return null;store.set('myName',n)}return n};
const cmtFmt=t=>{const d=new Date(t);return`${d.getMonth()+1}/${d.getDate()} ${d.getHours()}:${String(d.getMinutes()).padStart(2,'0')}`};
app.cmtHTML=pid=>{const L=(app.st.comments||[]).filter(c=>!pid||c.p===pid),open=L.filter(c=>!c.done).length;
  return`<h3>コメント${L.length?`（未解決 ${open}）`:''}</h3>${L.length?`<div class="cmts">${L.map(c=>{const P=c.p&&piece(c.p);return`<div class="cmt${c.done?' done':''}"><div class="cmh"><b>${esc(c.author||'')}</b><small>${cmtFmt(c.t)}${P&&!pid?` ・ <a href="#" data-a="cm-go" data-cm="${c.id}">${esc(P.name)}</a>`:''}</small></div><div class="cmb">${esc(c.text)}</div><div class="cmf"><button class="btn" data-a="cm-done" data-cm="${c.id}">${c.done?'未解決に戻す':'解決'}</button><button class="btn" data-a="cm-del" data-cm="${c.id}">削除</button></div></div>`}).join('')}</div>`:'<p class="note">コメントは共有ファイルで相手にも届きます。</p>'}<div class="btns"><button class="btn" data-a="cm-add" data-p="${pid||''}">＋ コメント</button>${pid?'':'<button class="btn" data-a="sh-exp" title="相手に渡すファイル（.psshare）">共有ファイルを書き出す</button><button class="btn" data-a="sh-imp">共有ファイルを取り込む</button>'}</div>`};
app.cmtAct=async(a,b)=>{const id=b.dataset.cm;
  if(a==='cm-add'){const name=await app.myName();if(!name)return;const t=await app.askText('コメント','');if(!t)return;app.apply(()=>{(app.st.comments=app.st.comments||[]).push({id:G.uid('cm'),p:b.dataset.p||null,text:t,author:name,t:Date.now(),done:false});return true});return}
  const c=(app.st.comments||[]).find(x=>x.id===id);if(!c)return;
  if(a==='cm-done')app.apply(()=>{c.done=!c.done;c.t2=Date.now();return true});
  else if(a==='cm-del')app.apply(()=>{app.st.comments=app.st.comments.filter(x=>x!==c);return true});
  else if(a==='cm-go'&&c.p){location.hash='#work';app.select({type:'piece',p:c.p})}};
app.exportShare=async()=>{const name=await app.myName();if(!name)return;app.st.shareSeen=app.st.pieces.map(P=>P.id);store.set('st',app.st);const d={app:'pattern-studio',version:2,part:'share',author:name,name:app.docName,t:Date.now(),st:app.st,body:app.body};
  dl(fileSafe(app.docName)+'_'+fileSafe(name)+'.psshare',JSON.stringify(d),'application/octet-stream');toast('共有ファイルを書き出しました。相手は「共有ファイルを取り込む」で開けます')};
/* 2つの状態をパーツごとに比べる */
function shareDiff(mine,theirs){const M=new Map((mine.pieces||[]).map(P=>[P.id,P])),T=new Map((theirs.pieces||[]).map(P=>[P.id,P])),rows=[];
  const sm=new Set(mine.shareSeen||[]),stt=new Set(theirs.shareSeen||[]);
  /* 前に共有したときにあったパーツ（shareSeen）を覚えておき、追加か削除かを見分ける */
  for(const [id,P] of T){const Q=M.get(id);if(!Q)rows.push(sm.has(id)?{k:'del',id,name:P.name,def:false}:{k:'add',id,name:P.name,def:true});else if(JSON.stringify(Q)!==JSON.stringify(P))rows.push({k:'mod',id,name:P.name,def:true})}
  for(const [id,Q] of M)if(!T.has(id))rows.push(stt.has(id)?{k:'tdel',id,name:Q.name,def:true}:{k:'mine',id,name:Q.name,def:false});
  const Mc=new Map((mine.comments||[]).map(c=>[c.id,c])),nc=(theirs.comments||[]).filter(c=>{const m=Mc.get(c.id);return!m||(c.t2||c.t)>(m.t2||m.t)}).length;
  const Ms=new Set((mine.seams||[]).map(s=>s.id)),ns=(theirs.seams||[]).filter(s=>!Ms.has(s.id)).length;return{rows,nc,ns}}
app.importShare=d=>{const th=d.st||{},D=shareDiff(app.st,th);if(!D.rows.length&&!D.nc&&!D.ns){toast(`「${d.author||'相手'}」の共有ファイルは今の型紙と同じでした`);return}
  const lab={add:'相手が追加',mod:'相手が変更',mine:'自分が追加',del:'自分が消した',tdel:'相手が消した'},act={add:'取り込む',mod:'相手のにする',mine:'消す',del:'戻す',tdel:'消す'};
  const w=document.createElement('div');w.className='uvdlg';w.innerHTML=`<div class="uv-in" style="width:420px"><div class="rdh"><b>共有ファイルを取り込む（${esc(d.author||'')}・${cmtFmt(d.t||Date.now())}）</b><button class="btn" data-s="x">×</button></div>
   <p class="note">取り込む変更を選んでください。選ばない所は今のままです。</p><div class="shr">${D.rows.map((r,i)=>`<label class="shrow"><input type="checkbox" data-i="${i}"${r.def?' checked':''}><span class="hk">${lab[r.k]}</span><b>${esc(r.name||'')}</b><small>${act[r.k]}</small></label>`).join('')}</div>
   ${D.nc?`<label class="shrow"><input type="checkbox" data-c checked><span class="hk">コメント</span><b>新しいコメント ${D.nc} 件</b></label>`:''}${D.ns?`<label class="shrow"><input type="checkbox" data-sm checked><span class="hk">縫製</span><b>新しい縫い目 ${D.ns} 本</b></label>`:''}
   <div class="btns" style="display:flex;justify-content:flex-end;gap:6px;margin-top:10px"><button class="btn" data-s="x">やめる</button><button class="btn primary" data-s="ok">取り込む</button></div></div>`;
  document.body.appendChild(w);w.addEventListener('click',e=>{const a=e.target.dataset.s;if(a==='x'){w.remove();return}if(a!=='ok')return;
    const pick=D.rows.filter((r,i)=>w.querySelector(`[data-i="${i}"]`).checked),wc=!!w.querySelector('[data-c]:checked'),ws=!!w.querySelector('[data-sm]:checked');w.remove();
    app.apply(()=>{const st=app.st,T=new Map((th.pieces||[]).map(P=>[P.id,P]));for(const r of pick){if(r.k==='add'||r.k==='del')st.pieces.push(JSON.parse(JSON.stringify(T.get(r.id))));else if(r.k==='mod'){const i=st.pieces.findIndex(P=>P.id===r.id);st.pieces[i]=JSON.parse(JSON.stringify(T.get(r.id)))}else if(r.k==='mine'||r.k==='tdel'){st.pieces=st.pieces.filter(P=>P.id!==r.id);st.seams=(st.seams||[]).filter(m=>![m.a,m.b].some(x=>G.parts(x).some(q=>q.p===r.id)))}}
      const ids=new Set(st.pieces.map(P=>P.id));
      if(ws){const Ms=new Set((st.seams||[]).map(s=>s.id));for(const m of th.seams||[])if(!Ms.has(m.id)&&[m.a,m.b].every(x=>G.parts(x).every(q=>ids.has(q.p))))(st.seams=st.seams||[]).push(JSON.parse(JSON.stringify(m)))}
      if(wc){const L=st.comments=st.comments||[];for(const c of th.comments||[]){const i=L.findIndex(x=>x.id===c.id);if(i<0)L.push({...c});else if((c.t2||c.t)>(L[i].t2||L[i].t))L[i]={...c}}}
      st.shareSeen=[...new Set([...st.pieces.map(P=>P.id)])];return true});toast(`${d.author||'相手'}の変更を取り込みました（⌘Z で戻す）`)})};
app._shareDiff=shareDiff;
app.loadOBJ=(txt,opt)=>{OBJ.raw=parseOBJ(txt);if(opt)Object.assign(OBJ.o,opt);const t0=performance.now();objRebuild();toast(`3Dモデルを置きました（${(OBJ.raw.T.length/3).toLocaleString()} 面）`);return performance.now()-t0};
app._obj=OBJ;objIDB('get').then(t=>{if(t&&!OBJ.raw)try{OBJ.raw=parseOBJ(t);setTimeout(objRebuild,1500)}catch(e){}});
/* ---------- 服の上で寸法を測る（3D） ---------- */
const M3={pts:[],closed:false};const m3Line=new THREE.Line(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0x1fb8ff,depthTest:false}));m3Line.renderOrder=13;m3Line.visible=false;scene.add(m3Line);
const m3Lab=document.createElement('div');m3Lab.className='m3lab';m3Lab.hidden=true;stage.appendChild(m3Lab);
const m3Pos=q=>q.i!=null&&S&&q.i<S.n?new THREE.Vector3(S.x[q.i],S.y[q.i],S.z[q.i]):q.p||null;
function m3Draw(){const P=M3.pts.map(m3Pos).filter(Boolean);if(!P.length||app.tool3!=='meas3'&&!M3.keep){m3Line.visible=false;m3Lab.hidden=true;return}
  const L=M3.closed&&P.length>2?[...P,P[0]]:P;const a=new Float32Array(L.length*3);L.forEach((v,i)=>a.set([v.x,v.y,v.z],i*3));m3Line.geometry.dispose();m3Line.geometry=new THREE.BufferGeometry();m3Line.geometry.setAttribute('position',new THREE.BufferAttribute(a,3));m3Line.visible=L.length>1;
  let d=0;for(let i=1;i<L.length;i++)d+=L[i].distanceTo(L[i-1]);const last=P[P.length-1].clone().project(camera),r=canvasRect(),sr=stage.getBoundingClientRect();
  m3Lab.style.left=((last.x+1)/2*r.width+r.left-sr.left+10)+'px';m3Lab.style.top=((1-last.y)/2*r.height+r.top-sr.top-10)+'px';m3Lab.hidden=false;
  m3Lab.innerHTML=P.length<2?'次の点をクリック':`${M3.closed?'周囲':'長さ'} <b>${app.fmtL?app.fmtL(d*100,1):(d*100).toFixed(1)+' cm'}</b><small>${P.length}点${M3.closed?'':'・C で輪にする'}</small>`}
setInterval(()=>{if(M3.pts.length)m3Draw()},150);
app.meas3Clear=()=>{M3.pts=[];M3.closed=false;m3Draw()};
/* ---------- 体の周囲を測る（メジャー） ---------- */
const tapeLine=new THREE.LineLoop(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0xffb84d,depthTest:false}));tapeLine.renderOrder=12;tapeLine.visible=false;scene.add(tapeLine);
function girthAt(hcm){if(!F)return null;const y=hcm/100,inside=(x,z)=>F.sample(x,y,z)<0;let cx=0,cz=0;
  /* 胴の中心：体の中なら (0, z中心)。脚の間なら左脚の中心を探す */
  if(!inside(0,0)){let x0=null;for(let x=0;x<.3;x+=.003)if(inside(x,0)){x0=x;break}if(x0==null){for(let z=-.2;z<.2;z+=.004)if(inside(0,z)){cz=z;break}if(!inside(0,cz))return null}else{let x1=x0;while(x1<.4&&inside(x1,0))x1+=.003;cx=(x0+x1)/2}}
  {let z0=cz,z1=cz;while(z0>-.4&&inside(cx,z0))z0-=.003;while(z1<.4&&inside(cx,z1))z1+=.003;cz=(z0+z1)/2}
  const N=180,P=[];for(let i=0;i<N;i++){const a=i/N*2*Math.PI,dx=Math.cos(a),dz=Math.sin(a);let r=0;while(r<.45&&inside(cx+dx*r,cz+dz*r))r+=.004;let lo=Math.max(0,r-.004),hi=r;for(let q=0;q<6;q++){const m=(lo+hi)/2;if(inside(cx+dx*m,cz+dz*m))lo=m;else hi=m}P.push([cx+dx*lo,cz+dz*lo])}
  /* 巻き尺は凹みをまたぐので凸包の周囲 */const pts=P.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]),cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),lo=[],up=[];
  for(const p of pts){while(lo.length>=2&&cr(lo[lo.length-2],lo[lo.length-1],p)<=0)lo.pop();lo.push(p)}for(let i=pts.length-1;i>=0;i--){const p=pts[i];while(up.length>=2&&cr(up[up.length-2],up[up.length-1],p)<=0)up.pop();up.push(p)}
  const H=lo.slice(0,-1).concat(up.slice(0,-1));let L=0;for(let i=0;i<H.length;i++){const a=H[i],b=H[(i+1)%H.length];L+=Math.hypot(b[0]-a[0],b[1]-a[1])}return{len:L*100,ring:H.map(p=>[p[0],y,p[1]])}}
app.girth=hcm=>{const r=girthAt(hcm);if(!r){tapeLine.visible=false;return null}const a=new Float32Array(r.ring.length*3);r.ring.forEach((p,i)=>a.set([p[0],p[1],p[2]+0],i*3));tapeLine.geometry.dispose();tapeLine.geometry=new THREE.BufferGeometry();tapeLine.geometry.setAttribute('position',new THREE.BufferAttribute(a,3));tapeLine.visible=true;return r.len};
app.girthOff=()=>{tapeLine.visible=false};
/* 服の周囲とゆとり：その高さで体のまわりにある一番内側の布（袖などの外側の布は除く）を一周して、巻き尺と同じく凸包の長さを測る */
app.easeAt=hcm=>{const B=girthAt(hcm);if(!B||!S)return B?{body:B.len}:null;const y=hcm/100,H=B.ring;let cx=0,cz=0;for(const p of H){cx+=p[0];cz+=p[2]}cx/=H.length;cz/=H.length;const N=72,rB=new Float32Array(N),best=new Float32Array(N).fill(9),bp=new Array(N);
  for(const p of H){const a=Math.atan2(p[2]-cz,p[0]-cx),k=((Math.round(a/(2*Math.PI)*N)%N)+N)%N,r=Math.hypot(p[0]-cx,p[2]-cz);if(r>rB[k])rB[k]=r}
  for(const pp of S.pieces){const P=piece(pp.pc.id);if(!P||P.hidden||P.hide3)continue;for(let i=pp.start;i<pp.end;i++){if(Math.abs(S.y[i]-y)>.012)continue;const dx=S.x[i]-cx,dz=S.z[i]-cz,r=Math.hypot(dx,dz),k=((Math.round(Math.atan2(dz,dx)/(2*Math.PI)*N)%N)+N)%N;if(r<(rB[k]||.05)-.015||r>(rB[k]||.05)+.12)continue;if(r<best[k]){best[k]=r;bp[k]=[S.x[i],S.z[i]]}}}
  const pts=bp.filter(Boolean);if(pts.length<N*.6)return{body:B.len,garment:null,cover:pts.length/N};const Q=pts.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]),cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),lo=[],up=[];
  for(const p of Q){while(lo.length>=2&&cr(lo[lo.length-2],lo[lo.length-1],p)<=0)lo.pop();lo.push(p)}for(let i=Q.length-1;i>=0;i--){const p=Q[i];while(up.length>=2&&cr(up[up.length-2],up[up.length-1],p)<=0)up.pop();up.push(p)}const R=lo.slice(0,-1).concat(up.slice(0,-1));let L=0;for(let i=0;i<R.length;i++){const a=R[i],b=R[(i+1)%R.length];L+=Math.hypot(b[0]-a[0],b[1]-a[1])}
  return{body:B.len,garment:L*100,ease:L*100-B.len,cover:pts.length/N}};
/* 布が体にめり込んでいる所（重なり）：体の内側にある布の点を数え、赤い点で見せる */
let penObj=null;app.penetration=show=>{if(penObj){scene.remove(penObj);penObj.geometry.dispose();penObj=null}if(!S||!F)return 0;const L=[];for(let i=0;i<S.x.length;i++)if(F.sample(S.x[i],S.y[i],S.z[i])<-.004)L.push(S.x[i],S.y[i],S.z[i]);
  if(show&&L.length){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(L),3));penObj=new THREE.Points(g,new THREE.PointsMaterial({color:0xff2030,size:.012,depthTest:false}));penObj.renderOrder=10;scene.add(penObj)}return L.length/3};
app.tightRatio=()=>{if(!S)return 0;const b=new Float32Array(S.n);C.strain(S,b);let n=0,t=0;for(const p of S.pieces){const th=fitThr(piece(p.pc.id));for(let i=p.start;i<p.end;i++){n++;if(b[i]>=th)t++}}return n?t/n:0};app.bodyH=()=>app.body.height||165;app.shot3D=()=>{try{renderer.render(scene,camera);return renderer.domElement.toDataURL('image/png')}catch(e){return''}};
app.fitMap=on=>{app.sim.fit=on;if(on){app.sim.press=false;app.sim.strain=false}store.set('sim',app.sim);mapUI();updateMeshes()};app.setPoseNow=k=>{if(POSES[k])animatePose(POSES[k])};app.POSES=POSES;
/* ---------- カラーウェイ（色・生地の組み合わせを保存して切り替え） ---------- */
app.cwSave=name=>{const st=app.st,L=st.colorways||(st.colorways=[]),snap=JSON.stringify(st);L.push({id:G.uid('cw'),name:name||`カラー ${L.length+1}`,map:Object.fromEntries(st.pieces.map(P=>[P.id,{color:P.color,fabric:P.fabric}]))});app.commit(snap,false);toast('今の色をカラーウェイに保存しました')};
app.cwApply=id=>{const cw=(app.st.colorways||[]).find(c=>c.id===id);if(!cw)return;app.apply(()=>{for(const P of app.st.pieces){const v=cw.map[P.id];if(v){P.color=v.color;if(v.fabric)P.fabric=v.fabric}}return true});setTimeout(refreshMats,50);toast(`カラーウェイ「${cw.name}」にしました`)};
app.cwDel=id=>{app.apply(()=>{app.st.colorways=(app.st.colorways||[]).filter(c=>c.id!==id);if(!app.st.colorways.length)delete app.st.colorways;return true})};
/* ---------- オフセット・角の丸め ---------- */
app.offsetPiece=(P,d)=>{const FL=G.flat(P.pts);let o=G.offset(FL,d);o=G.rdp(o,.03);if(o.length<3||Math.abs(G.area(o))<.5){toast('オフセットできません');return}
  app.apply(()=>{const Q=JSON.parse(JSON.stringify(P));Q.id=G.uid('pc');Q.pts=o.map(p=>G.P(+p.x.toFixed(2),+p.y.toFixed(2)));delete Q.notches;delete Q.stitches;delete Q.saE;delete Q.link;delete Q.lsame;delete Q.conn;
    app.st.pieces.splice(app.st.pieces.indexOf(P)+1,0,Q);app.sel={type:'piece',p:Q.id};return true});toast('オフセットしたパーツを作りました')};
app.filletPiece=(P,r)=>{let n0=0;app.apply(()=>{const pts=P.pts,n=pts.length,out=[];for(let i=0;i<n;i++){const p=pts[i],a=pts[(i-1+n)%n],b=pts[(i+1)%n];
      if(p.hi||p.ho||P.lock){out.push(p);continue}const v1={x:a.x-p.x,y:a.y-p.y},v2={x:b.x-p.x,y:b.y-p.y},l1=Math.hypot(v1.x,v1.y),l2=Math.hypot(v2.x,v2.y);if(l1<.01||l2<.01){out.push(p);continue}
      const cos=(v1.x*v2.x+v1.y*v2.y)/(l1*l2),ang=Math.acos(Math.max(-1,Math.min(1,cos)));if(ang>Math.PI*.95){out.push(p);continue}
      const t=Math.min(r/Math.tan(ang/2),l1*.45,l2*.45),u1={x:v1.x/l1,y:v1.y/l1},u2={x:v2.x/l2,y:v2.y/l2},k=4/3*Math.tan((Math.PI-ang)/4)*(t*Math.tan(ang/2));
      const A=G.P(+(p.x+u1.x*t).toFixed(3),+(p.y+u1.y*t).toFixed(3)),B=G.P(+(p.x+u2.x*t).toFixed(3),+(p.y+u2.y*t).toFixed(3));A.id=p.id;/* 縫い目の参照を残すため最初の点は元のIDのまま */
      A.ho={x:-u1.x*k,y:-u1.y*k};B.hi={x:-u2.x*k,y:-u2.y*k};out.push(A,B);n0++}P.pts=out;return n0>0});toast(n0?`角を ${n0} か所丸めました`:'丸められる角がありません')};
/* ---------- パスファインダー・連結・はさみ・3Dで折る ---------- */
const selPieces=()=>[app.sel.p,...(app.sel.multi||[])].map(piece).filter(Boolean);
const absPoly=Q=>G.flat(Q.pts).map(p=>({x:p.x+Q.ox,y:p.y+Q.oy}));
/* 位置を持つ付属物（ボタン・プリント・内部線）を形の中にあるものだけ残す */
const featIn=(Q,poly)=>{const at=o=>o&&typeof o.x==='number'?o:o&&o.a&&typeof o.a.x==='number'?{x:(o.a.x+o.b.x)/2,y:(o.a.y+o.b.y)/2}:null;
  for(const k of ['buttons','prints','lines','shapes']){if(!Q[k])continue;Q[k]=Q[k].filter(o=>{const p=at(o);return !p||G.inside(poly,p.x,p.y)})}};
const dropSeams=ids=>{const before=app.st.seams.length;app.st.seams=app.st.seams.filter(s=>!JSON.stringify(s).match(/"p":"([^"]+)"/g).some(m=>ids.has(m.slice(5,-1))));return before-app.st.seams.length};
/* パスファインダーの残り（イラレと同じ）：分割・刈り込み・合流・切り抜き・アウトライン・背面オブジェクトで型抜き */
app.pathfinder2=op=>{const L=selPieces().filter(P=>!G.isLine(P));if(op!=='outline'&&L.length<2){toast('Shift＋クリックで2つ以上のパーツを選んでください');return}if(!L.length)return;
  const order=L.slice().sort((a,b)=>app.st.pieces.indexOf(a)-app.st.pieces.indexOf(b)),area=P=>Math.abs(G.area(P));const res=[];/* {poly,src} */
  const minusAll=(poly,list)=>{let cur=[poly];for(const Q of list){const r=[];for(const R of cur){const u=G.bool(R,absPoly(Q),'minus');if(u==='hole')r.push(R);else r.push(...u)}cur=r}return cur};
  if(op==='outline'){app.apply(()=>{const out=[];for(const P of order){const O=PS.newPiece(P.name,[],{kind:'line',fabric:null,color:'none',ox:P.ox,oy:P.oy,lyr:P.lyr});delete O.lines;O.pts=P.pts.map(p=>{const q={...p,id:G.uid('p')};if(p.hi)q.hi={...p.hi};if(p.ho)q.ho={...p.ho};return q});app.st.pieces.splice(app.st.pieces.indexOf(P),1,O);out.push(O.id)}app.sel={type:'piece',p:out[0],multi:out.slice(1)};return true});toast('アウトライン（線）にしました');return}
  if(op==='divide'){/* 重なりで全部ばらばらに */let pieces=order.map(P=>({poly:absPoly(P),src:P}));for(let i=1;i<pieces.length;i++){}
    const parts=[];order.forEach((P,i)=>{let regs=[absPoly(P)];for(const Q of order){if(Q===P)continue;const nr=[];for(const R of regs){const inn=G.bool(R,absPoly(Q),'intersect'),out=G.bool(R,absPoly(Q),'minus');if(order.indexOf(Q)>i){if(inn!=='hole')nr.push(...inn.map(x=>({x,front:true})));}if(out!=='hole')nr.push(...out);else nr.push(R)}regs=nr.map(o=>o.x||o)}
      for(const r of regs)parts.push({poly:r,src:P})});
    /* 重複を除く（同じ場所の領域は前面のパーツを残す） */const seen=[];for(let k=parts.length-1;k>=0;k--){const c=G.bbox(parts[k].poly),key=[c.cx,c.cy,area(parts[k].poly)].map(v=>v.toFixed(1)).join(',');if(seen.includes(key))continue;seen.push(key);res.push(parts[k])}}
  else if(op==='trim'||op==='merge'){order.forEach((P,i)=>{for(const r of minusAll(absPoly(P),order.slice(i+1)))res.push({poly:r,src:P})});
    if(op==='merge'){/* 同じ色どうしはつなげる */const by={};for(const o of res)(by[o.src.color]||(by[o.src.color]=[])).push(o);res.length=0;for(const k in by){let acc=[by[k][0]];for(const o of by[k].slice(1)){let done=false;for(const a of acc){const u=G.bool(a.poly,o.poly,'union');if(u!=='hole'&&u.length===1){a.poly=u[0];done=true;break}}if(!done)acc.push(o)}res.push(...acc)}}}
  else if(op==='crop'){const F=order[order.length-1];for(const P of order.slice(0,-1)){const u=G.bool(absPoly(P),absPoly(F),'intersect');if(u!=='hole')for(const r of u)res.push({poly:r,src:P})}}
  else if(op==='minusBack'){const F=order[order.length-1];for(const r of minusAll(absPoly(F),order.slice(0,-1)))res.push({poly:r,src:F})}
  const R2=res.filter(o=>area(o.poly)>.5);if(!R2.length){toast('何も残りません');return}
  app.apply(()=>{const ids=new Set(order.map(q=>q.id)),pos=app.st.pieces.indexOf(order[0]),out=[],used=new Set();
    for(const o of R2){const simp=G.rdp(o.poly,.04),b=G.bbox(simp),Q=JSON.parse(JSON.stringify(o.src));Q.id=used.has(o.src.id)?G.uid('pc'):o.src.id;used.add(o.src.id);Q.ox=+b.x0.toFixed(2);Q.oy=+b.y0.toFixed(2);const dx=o.src.ox-Q.ox,dy=o.src.oy-Q.oy;
      Q.pts=simp.map(p=>G.P(+(p.x-Q.ox).toFixed(2),+(p.y-Q.oy).toFixed(2)));for(const kk of ['buttons','prints','shapes'])for(const ob of Q[kk]||[]){if(typeof ob.x==='number'){ob.x+=dx;ob.y+=dy}}for(const l of Q.lines||[]){l.a={x:l.a.x+dx,y:l.a.y+dy};l.b={x:l.b.x+dx,y:l.b.y+dy}}
      delete Q.notches;delete Q.stitches;delete Q.saE;delete Q.link;delete Q.lsame;featIn(Q,Q.pts);out.push(Q)}
    const lost=dropSeams(ids);app.st.pieces=app.st.pieces.filter(q=>!ids.has(q.id));app.st.pieces.splice(Math.min(pos,app.st.pieces.length),0,...out);
    app.sel={type:'piece',p:out[0].id,multi:out.slice(1).map(q=>q.id)};app.hint({divide:'分割',trim:'刈り込み',merge:'合流',crop:'切り抜き',minusBack:'背面オブジェクトで型抜き'}[op]+'しました'+(lost?`（縫い目 ${lost} 本を外しました）`:''));return true})};
app.pathfinder=op=>{if(['divide','trim','merge','crop','outline','minusBack'].includes(op))return app.pathfinder2(op);const L=selPieces();if(L.length<2){toast('Shift＋クリックで2つ以上のパーツを選んでください');return}
  const order=L.slice().sort((a,b)=>app.st.pieces.indexOf(a)-app.st.pieces.indexOf(b)),back=order[0];
  let res;const area=P=>Math.abs(G.area(P));
  if(op==='union'){res=[absPoly(back)];for(const Q of order.slice(1)){let next=[];const qp=absPoly(Q);let merged=false;for(const R of res){let u=G.bool(R,qp,'union');if(u==='hole'||u.length>1){const u2=G.bool(R,G.offset(qp,.03),'union');if(u2!=='hole'&&u2.length===1)u=u2}
        if(u!=='hole'&&u.length===1&&!merged){next.push(u[0]);merged=true}else next.push(R)}if(!merged)next.push(qp);res=next}
    if(res.length>1){toast('離れた形は合体できません（重ねてください）');return}}
  else if(op==='intersect'){res=[absPoly(back)];for(const Q of order.slice(1)){const r=[];for(const R of res){const u=G.bool(R,absPoly(Q),'intersect');if(u!=='hole')r.push(...u)}res=r}if(!res.length){toast('重なっている所がありません');return}}
  else if(op==='minus'){res=[absPoly(back)];for(const Q of order.slice(1)){const r=[];for(const R of res){const u=G.bool(R,absPoly(Q),'minus');if(u==='hole'){toast('内側はくり抜けません（穴は内部線で描いてください）');return}r.push(...u)}res=r}if(!res.length){toast('何も残りません');return}}
  else{if(order.length!==2){toast('中マドは2つのパーツで使ってください');return}const A=absPoly(order[0]),B=absPoly(order[1]),a=G.bool(A,B,'minus'),b=G.bool(B,A,'minus');if(a==='hole'||b==='hole'){toast('片方が中に入っていると中マドはできません');return}res=[...a,...b]}
  res=res.filter(P=>area(P)>.5);if(!res.length)return;
  app.apply(()=>{const ids=new Set(order.map(q=>q.id)),pos=app.st.pieces.indexOf(back);const out=[];
    res.forEach((poly,k)=>{const simp=G.rdp(poly,.04),b=G.bbox(simp),Q=JSON.parse(JSON.stringify(back));Q.id=k?G.uid('pc'):back.id;
      Q.ox=+b.x0.toFixed(2);Q.oy=+b.y0.toFixed(2);const dx=back.ox-Q.ox,dy=back.oy-Q.oy;Q.pts=simp.map(p=>G.P(+(p.x-Q.ox).toFixed(2),+(p.y-Q.oy).toFixed(2)));
      for(const kk of ['buttons','prints','shapes'])for(const o of Q[kk]||[]){if(typeof o.x==='number'){o.x+=dx;o.y+=dy}}for(const l of Q.lines||[]){l.a={x:l.a.x+dx,y:l.a.y+dy};l.b={x:l.b.x+dx,y:l.b.y+dy}}
      delete Q.notches;delete Q.stitches;delete Q.saE;delete Q.link;delete Q.lsame;featIn(Q,Q.pts);out.push(Q)});
    const lost=dropSeams(ids);app.st.pieces=app.st.pieces.filter(q=>!ids.has(q.id));app.st.pieces.splice(Math.min(pos,app.st.pieces.length),0,...out);
    app.sel={type:'piece',p:out[0].id};app.hint({union:'合体',minus:'前面で型抜き',intersect:'交差',exclude:'中マド'}[op]+'しました'+(lost?`（つながっていた縫い目 ${lost} 本を外しました）`:''));return true})};
/* 連結（Ctrl+J）：縫い合わせた2つのパーツを、縫い目でつないで1枚にする */
app.undoLast=()=>doUndo();
app.joinPieces=(o)=>{o=o||{};const L=selPieces();if(L.length!==2){app.joinStart();return}const [A0,B0]=L;
  let seam=null,sa,sb;for(const s of app.st.seams){if(s.a.list||s.b.list||s.a.line||s.b.line)continue;if(s.a.p===A0.id&&s.b.p===B0.id){seam=s;sa=s.a;sb=s.b;break}if(s.a.p===B0.id&&s.b.p===A0.id){seam=s;sa=s.b;sb=s.a;break}}
  if(!seam){const u=G.bool(absPoly(A0),G.offset(absPoly(B0),.03),'union');if(u!=='hole'&&u.length===1){app.pathfinder('union');return}app.joinStart();return}
  const A=A0,B=B0,ia0=G.idx(A,sa.from),ia1=G.idx(A,sa.to),ib0=G.idx(B,sb.from),ib1=G.idx(B,sb.to);if([ia0,ia1,ib0,ib1].some(i=>i<0))return;
  const fit=(p1,p2,q1,q2)=>{/* B の q1→q2 を A の p1→p2 に重ねる回転＋移動 */const a1=Math.atan2(p2.y-p1.y,p2.x-p1.x),a2=Math.atan2(q2.y-q1.y,q2.x-q1.x),r=a1-a2,c=Math.cos(r),s=Math.sin(r);
    const f=p=>({x:p1.x+(p.x-q1.x)*c-(p.y-q1.y)*s,y:p1.y+(p.x-q1.x)*s+(p.y-q1.y)*c}),v=h=>h&&{x:h.x*c-h.y*s,y:h.x*s+h.y*c};return{f,v,r}};
  const Ap=A.pts,Bp=B.pts,ca=G.bbox(G.flat(Ap)),cA={x:ca.cx,y:ca.cy},cbx=G.bbox(G.flat(Bp)),cB={x:cbx.cx,y:cbx.cy},side=(p1,p2,q)=>Math.sign((p2.x-p1.x)*(q.y-p1.y)-(p2.y-p1.y)*(q.x-p1.x));
  /* つなぎ方は2通り：B の from が A の to に来る（ふつう）か、A の from に来るか。体の反対側に来る方を選ぶ */
  const T1=fit(Ap[ia1],Ap[ia0],Bp[ib0],Bp[ib1]),T2=fit(Ap[ia0],Ap[ia1],Bp[ib0],Bp[ib1]);
  const ok1=side(Ap[ia0],Ap[ia1],T1.f(cB))!==side(Ap[ia0],Ap[ia1],cA);let T=ok1?T1:T2;const ln=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y),step=!!o.step&&Math.abs(ln(Ap[ia0],Ap[ia1])-ln(Bp[ib0],Bp[ib1]))>.2;
  /* 長さが違う時は、クリックした方の端をぴったり合わせ、反対の端は段として残す（形がゆがまない） */if(step&&o.end==='to')T=ok1?fit(Ap[ia0],Ap[ia1],Bp[ib1],Bp[ib0]):fit(Ap[ia1],Ap[ia0],Bp[ib1],Bp[ib0]);
  const at=o.end==='to'?ib1:ib0,far=step?Bp[at===ib0?ib1:ib0]:null;
  app.apply(()=>{const n=Ap.length,m=Bp.length,out=[];
    for(let i=ia1;;i=(i+1)%n){out.push(Ap[i]);if(i===ia0)break}
    /* A の from 点の次から、B の外周（縫い目以外）を A の to 点の手前まで */
    const seq=[];if(ok1){/* A.from = B.to 側…ok1 では B.from→A.to, B.to→A.from：B を to から先へ進むと from に戻る */for(let j=(ib1+1)%m;j!==ib0;j=(j+1)%m)seq.push({p:Bp[j],rev:false})}
    else{for(let j=(ib0-1+m)%m;j!==ib1;j=(j-1+m)%m)seq.push({p:Bp[j],rev:true})}
    const endA0=out[out.length-1],startA1=out[0],bEnd0=ok1?Bp[ib1]:Bp[ib0],bEnd1=ok1?Bp[ib0]:Bp[ib1];
    endA0.ho=ok1?T.v(bEnd0.ho):T.v(bEnd0.hi);startA1.hi=ok1?T.v(bEnd1.hi):T.v(bEnd1.ho);if(!endA0.ho)delete endA0.ho;if(!startA1.hi)delete startA1.hi;
    if(far){const F=far===bEnd0;seq[F?'unshift':'push']({p:far,rev:!ok1,cut:F?'hi':'ho'});if(F)delete endA0.ho;else delete startA1.hi}
    for(const {p,rev,cut} of seq){const q=T.f(p),np={...p,x:+q.x.toFixed(2),y:+q.y.toFixed(2)};const hi=T.v(rev?p.ho:p.hi),ho=T.v(rev?p.hi:p.ho);delete np.hi;delete np.ho;if(hi&&cut!=='hi')np.hi=hi;if(ho&&cut!=='ho')np.ho=ho;out.push(np)}
    {const b0=G.bbox(G.flat(Ap));if(A.ax==null)A.ax=+b0.cx.toFixed(2);if(A.yref==null)A.yref=+b0.y0.toFixed(2);if(A.slot!==B.slot&&['front','back'].includes(A.slot)&&['front','back'].includes(B.slot)){if(A.slot==='back')A.aroundBack=true;A.slot='around'}}
    A.pts=out;const tf=o=>{const q=T.f(o);o.x=+q.x.toFixed(2);o.y=+q.y.toFixed(2)};
    for(const k of ['buttons','prints','shapes'])for(const o of B[k]||[]){if(typeof o.x==='number'){tf(o);(A[k]||(A[k]=[])).push(o)}}
    for(const l of B.lines||[]){tf(l.a);tf(l.b);(A.lines||(A.lines=[])).push(l)}
    /* 2枚目の中の内部線もいっしょに動かして、合体したパーツの線にする */for(const O of app.st.pieces){if(!G.isLine(O)||O.host!==B.id)continue;O.pts=O.pts.map(p=>{const q=T.f({x:p.x+O.ox-B.ox,y:p.y+O.oy-B.oy}),n={...p,x:+(q.x+A.ox-O.ox).toFixed(4),y:+(q.y+A.oy-O.oy).toFixed(4)};if(p.hi)n.hi=T.v(p.hi);if(p.ho)n.ho=T.v(p.ho);return n});O.host=A.id}
    const idm={[sb.from]:ok1?sa.to:sa.from,[sb.to]:ok1?sa.from:sa.to};if(far)delete idm[far.id];
    app.st.seams=app.st.seams.filter(s=>s!==seam).map(s=>JSON.parse(JSON.stringify(s),(k,v)=>k==='p'&&v===B.id?A.id:(k==='from'||k==='to')&&idm[v]?idm[v]:v));
    app.st.seams=app.st.seams.filter(s=>!(s.a.p===A.id&&s.b.p===A.id&&s.a.from===s.b.from));
    app.st.pieces=app.st.pieces.filter(q=>q!==B);delete A.link;delete A.lsame;app.sel={type:'piece',p:A.id};app.hint(`「${A.name}」と「${B.name}」を縫い目でつないで1枚にしました`);return true})};
/* はさみ：選んだパーツを直線 a→b（パーツの座標）で2枚に切る。切り口は縫い合わせたままにする */
/* 切る線（ワールド座標のアンカーの列。カーブ可）でパーツ P を切る。横切っている所は全部切り、線の形をそのまま切り口にする。
   full＝パーツの中で止まっている端を外周まで伸ばす、near＝外周のそば何cmまでを「届いている」とみなすか、gap＝切ったあと離す幅。できた新しいパーツの配列を返す（切れなければ null）。app.apply の中で呼ぶ */
app.cutLocal=(P,W)=>W.map(q=>{const o={x:q.x-P.ox,y:q.y-P.oy};if(q.hi)o.hi={...q.hi};if(q.ho)o.ho={...q.ho};if(q.smooth)o.smooth=true;return o});
app.cutSpans=(P,W,o)=>{o=o||{};const L=G.pathReach(P,app.cutLocal(P,W),o.full||false,o.near??.05);return{L,S:G.cutSpans(P,L)}};
app.cutAlong=(P,W,o)=>{o=o||{};const {L,S:S0}=app.cutSpans(P,W,o),spans=o.pick?S0.filter((_,i)=>o.pick.has(i)):S0;if(!spans.length)return null;const cur=[P],sh=new Map([[P,{x:0,y:0}]]);
  for(const s of spans){let path=G.subPath(L,s.a.ord,s.b.ord);if(!path||path.length<2)continue;path=G.unloopPath(path);
    /* 前の区間で切れたパーツのうち、この区間が通っているもの */const at=(R,h)=>{const ne=G.nearestAnchorEdge(R,h.x,h.y);if(!ne||ne.d>.1)return null;let t=ne.t;/* カーブの上で一番近い所まで詰める */const c=G.curve(R.pts[ne.e],R.pts[(ne.e+1)%R.pts.length]);if(c)for(let i=0;i<8;i++){const q=G.bez(c,t),d=G.bezD(c,t),n=d.x*d.x+d.y*d.y;if(n<1e-12)break;t=Math.max(0,Math.min(1,t+((h.x-q.x)*d.x+(h.y-q.y)*d.y)/n))}return{e:ne.e,t,x:h.x,y:h.y}};
    const R=cur.find(Q=>G.inside(G.flat(Q.pts),s.m.x,s.m.y));if(!R)continue;const h1=at(R,s.a),h2=at(R,s.b);if(!h1||!h2)continue;
    const r=cutCore(R,h1,h2,{path,sew:o.sew});if(!r)continue;const b0=sh.get(R);cur.push(r.Q);sh.set(r.Q,{x:b0.x+r.nx,y:b0.y+r.ny})}
  if(cur.length<2)return null;const g=o.gap||0;if(g){const N=o.dir;if(N){/* 重なったパーツを一緒に切る時：離す向きを線に対してそろえ、どのパーツも線の同じ側だけを動かす */let m=0,mv0=null;for(const [Q,v] of sh){const d=v.x*N.x+v.y*N.y,k=Math.round(d)||Math.sign(d);if(Math.abs(d)>.5*Math.hypot(v.x,v.y))sh.set(Q,{x:N.x*k,y:N.y*k});if(k<m&&Math.abs(d)>.5*Math.hypot(v.x,v.y)){m=k;mv0=sh.get(Q)}}
      if(mv0)for(const [Q,v] of sh)sh.set(Q,{x:v.x-mv0.x,y:v.y-mv0.y})}
    /* 離すパーツの中にあるほかの内部線もいっしょに動かす（o.moved＝もう動かした線。重なったパーツで二重に動かさない） */const mv=[],dn=o.moved||new Set();for(const Q of cur){const v=sh.get(Q);if(!v.x&&!v.y)continue;const fl=G.flat(Q.pts);for(const O of app.st.pieces)if(G.isLine(O)&&O.pts.length&&!dn.has(O)){const F=G.fl(O);if(F.filter(q=>G.inside(fl,q.x+O.ox-Q.ox,q.y+O.oy-Q.oy)).length>F.length/2){dn.add(O);mv.push([O,v])}}mv.push([Q,v])}
    for(const [O,v] of mv){O.ox+=v.x*g;O.oy+=v.y*g}}return cur.slice(1)};
/* 切れるパーツ（線・隠れている物・ロック中の物・隠れた／ロックしたレイヤーの物は除く） */
app.cutTargets=()=>{const TL=new Set((app.st.layers||[]).filter(L=>L.hidden||L.locked).map(L=>L.id));return app.st.pieces.filter(P=>!G.isLine(P)&&!P.open&&!P.hidden&&!P.locked&&!TL.has(P.lyr)&&(P.pts||[]).length>=2)};
/* はさみ・ナイフで描いた線で切る。イラレと同じ：選んでいるパーツがあればそれだけ、なければ線が横切るパーツ全部。切ったパーツはその場に残す */
app.cutPick=(W,o)=>{const S=app.sel,sel=new Set([S.p,...(S.multi||[])]),hit=app.cutTargets().filter(P=>app.cutSpans(P,W,o).S.length),own=hit.filter(P=>sel.has(P.id));return own.length?own:hit};
app.cutDrawn=(W,o)=>{const L=app.cutPick(W,o);if(!L.length)return 0;if(!window.__noToast)app.autoSnap('線で切る');const made=[];let n=0;
  app.apply(()=>{for(const P of L){const r=app.cutAlong(P,W,{...o,sew:app.opt.cutSew!==false});if(r){n++;made.push(P.id,...r.map(Q=>Q.id))}}if(!n)return false;app._knifeLast=made;app.sel={type:'piece',p:made[0],multi:made.slice(1)};return true});
  if(n)app.hint(`${n}枚のパーツを切って${made.length}枚にしました`+(app.opt.cutSew!==false?'（切り口は縫ったまま）':''));return n};
/* 内部線 W（ワールド座標のアンカー列）で、線が重なっているパーツ L を全部切り離す。線の端がパーツの中で止まっていれば、そのパーツの外周まで伸ばす。keep＝動かさない線。app.apply の中で呼ぶ。切れたパーツごとの [もとのパーツ, ...新しいパーツ] を返す */
/* 切ったあとの地の目の線：向きはそのまま、場所はそれぞれのパーツの真ん中に出し直す */{const o=app.cutAlong;app.cutAlong=(P,W,q)=>{const r=o(P,W,q);if(r)for(const Q of [P,...r])if(Q.gl){delete Q.gl;Q.gs=1}return r}}
app.cutStack=(L,W,sew,keep,o)=>{o=o||{};const a=W[0],b=W[W.length-1],l=Math.hypot(b.x-a.x,b.y-a.y);let dir=null;if(l>1e-3){dir={x:-(b.y-a.y)/l,y:(b.x-a.x)/l};/* 下側か右側を動かす */if((Math.abs(dir.y)>=Math.abs(dir.x)?dir.y:dir.x)<0)dir={x:-dir.x,y:-dir.y}}
  const moved=new Set(keep||[]),out=[];for(const P of L){const nw=app.cutAlong(P,W,{full:o.full||true,pick:o.only&&o.only.get(P.id),sew:!!sew,gap:3,dir,moved});if(!nw)continue;
    /* 形の連動は外す（連動したままだと、切っていない相方まで片方だけの形になる） */if(P.link){const K=P.link;for(const Q of app.st.pieces)if(Q.link===K){delete Q.link;delete Q.lmap;delete Q.lsame}}out.push([P,...nw])}return out};
app.cutSay=(R,n,sew,gd)=>{const k=R.reduce((t,r)=>t+r.length,0);toast((R.length>1?`重なった${R.length}枚のパーツ`:`「${R[0][0].name}」`)+`を${gd?'ガイド':'内部線'}でカットしました`+(sew?'（切り口は縫ったまま）':`（${k}枚に切り離しました）`)+(R.length<n?`。${n-R.length}枚は切れませんでした`:''))};
/* マーベラスの「カット」と同じ：内部線（つながった線のパスごと）でパーツを切り離す。線が重なっているほかのパーツも一緒に切る。sew＝切り口を縫い合わせたままにする */
app.cutChain=(P,L0)=>{const ls=L0.path?(P.lines||[]).filter(l=>l.path===L0.path):[L0],eq=(a,b)=>Math.abs(a.x-b.x)<1e-4&&Math.abs(a.y-b.y)<1e-4;
  let pts=[L0.a,L0.b];const rest=ls.filter(l=>l!==L0);let grow=true;while(grow&&rest.length){grow=false;for(let k=0;k<rest.length;k++){const l=rest[k],f=pts[0],t=pts[pts.length-1];let hit=true;if(eq(l.a,t))pts.push(l.b);else if(eq(l.b,t))pts.push(l.a);else if(eq(l.a,f))pts.unshift(l.b);else if(eq(l.b,f))pts.unshift(l.a);else hit=false;if(hit){rest.splice(k,1);grow=true;break}}}return{ls,pts,W:pts.map(p=>({x:p.x+P.ox,y:p.y+P.oy}))}};
/* o.only＝切るパーツ（Map：パーツの id → 切る区間の番号の Set。なければ全部）、o.full＝端の伸ばし方（true：そのままの向き、'near'：いちばん近い辺へ） */
app.cutByLine=(P,L0,sew,o)=>{if(!P||!L0)return false;o=o||{};const {ls,pts,W}=app.cutChain(P,L0),
  ids=new Set(ls.map(l=>l.id)),T=[P,...app.cutTargets().filter(Q=>Q!==P&&app.cutSpans(Q,W,{full:true}).S.length)].filter(Q=>!o.only||o.only.has(Q.id));let R=[];if(!window.__noToast)app.autoSnap(`「${P.name}」を切る`);
  app.apply(()=>{/* 切る線をまたぐ製図線（WL など）は、交わる所で分けて両方に残す */const L1=P.lines;P.lines=(L1||[]).flatMap(l=>{if(!l.mk||ids.has(l.id)||l.mk==='div'||l.mk==='BP'||(PS.marks&&(K=>K&&(K.sh||K.pt))(PS.marks.LINES[l.mk])))return[l];const dx=l.b.x-l.a.x,dy=l.b.y-l.a.y;for(let i=0;i+1<pts.length;i++){const p=pts[i],ex=pts[i+1].x-p.x,ey=pts[i+1].y-p.y,d=dx*ey-dy*ex;if(Math.abs(d)<1e-9)continue;const t=((p.x-l.a.x)*ey-(p.y-l.a.y)*ex)/d,v=((p.x-l.a.x)*dy-(p.y-l.a.y)*dx)/d;if(t<.01||t>.99||v<-.01||v>1.01)continue;const m={x:+(l.a.x+dx*t).toFixed(3),y:+(l.a.y+dy*t).toFixed(3)};return[{...l,b:{...m}},{...l,id:G.uid('l'),a:{...m}}]}return[l]});
    R=app.cutStack(T,W,sew,null,o);if(!R.some(r=>r[0]===P))P.lines=L1;if(!R.length)return false;const A=R.flat();/* 使った内部線は必ず消す（線に付いていた縫い目も外す） */for(const Q of new Set([P,...A]))if(Q.lines)Q.lines=Q.lines.filter(l=>!ids.has(l.id));app.st.seams=app.st.seams.filter(m=>![m.a,m.b].some(x=>G.parts(x).some(q=>q.line&&ids.has(q.line))));app.sel={type:'piece',p:A[0].id,multi:A.slice(1).map(Q=>Q.id)};return true});
  if(R.length)app.cutSay(R,T.length,sew);else toast('切れませんでした（線をパーツの中に通してください）');return R.length>0};
/* 線オブジェクト（内部線）を右クリック →「カット」：線に重なっているパーツを全部、その線に沿って切り離す（重ね順は関係ない）。角度・カーブは自由で、線の端がパーツの中で止まっていれば外周まで伸ばして切る。使った線は消す */
app.cutObjW=Lp=>Lp.pts.map(q=>({...q,x:q.x+(Lp.ox||0),y:q.y+(Lp.oy||0)}));
app.cutByLineObj=(Lp,sew,o)=>{o=o||{};if(!Lp||!G.isLine(Lp)||!Lp.open||(Lp.pts||[]).length<2)return false;
  const W=app.cutObjW(Lp),all=app.cutTargets().filter(P=>app.cutSpans(P,W,{full:true}).S.length),cand=all.filter(P=>!o.only||o.only.has(P.id));
  if(!cand.length){toast('線の下に切れるパーツがありません（線をパーツの中に通してください）');return false}
  let R=[];if(!window.__noToast)app.autoSnap(cand.length>1?`${Lp.gd?'ガイド':'内部線'}で${cand.length}枚を切る`:`「${cand[0].name}」を切る`);
  app.apply(()=>{R=app.cutStack(cand,W,sew,[Lp],o);if(!R.length)return false;/* 使った内部線は必ず消す（線に付いていた縫い目も外す） */dropSeams(new Set([Lp.id]));app.st.pieces=app.st.pieces.filter(Q=>Q!==Lp);const A=R.flat();app.sel={type:'piece',p:A[0].id,multi:A.slice(1).map(Q=>Q.id)};return true});
  if(R.length)app.cutSay(R,cand.length,sew,Lp.gd);else toast('切れませんでした（線をパーツの中に通してください）');return R.length>0};
/* 線がどのパーツをどう横切っているか。区間ごとに1行：{P, k＝区間の番号, n＝そのパーツの区間の数, mid＝線がパーツの中で止まっている, path＝切り口（パーツの座標）}。重ね順で上のパーツから */
app.cutRows=(W,full)=>{const out=[];for(const P of app.cutTargets().reverse()){const {L,S}=app.cutSpans(P,W,{full:full||true});if(!S.length)continue;const fl=G.flat(P.pts),In=w=>{const x=w.x-P.ox,y=w.y-P.oy;return G.inside(fl,x,y)&&G.nearestAnchorEdge(P,x,y).d>.05},a=In(W[0]),b=In(W[W.length-1]);
  S.forEach((s,k)=>out.push({P,k,n:S.length,mid:k===0&&a||k===S.length-1&&b,path:G.subPath(L,s.a.ord,s.b.ord)}))}return out};
/* 右クリックの「カット」：ref＝{p, l}（パーツの中の線）か {p}（線オブジェクト） */
app.cutRef=ref=>{if(ref.g){const L=PS.lmenu.cutLine(ref.g);return L?{W:app.cutObjW(L),go:(sew,o)=>app.cutByLineObj(L,sew,o)}:null}const P=piece(ref.p);if(!P)return null;if(!ref.l){if(!G.isLine(P)||!P.open||(P.pts||[]).length<2)return null;return{W:app.cutObjW(P),go:(sew,o)=>app.cutByLineObj(P,sew,o)}}const L=(P.lines||[]).find(l=>l.id===ref.l);return L?{W:app.cutChain(P,L).W,go:(sew,o)=>app.cutByLine(P,L,sew,o)}:null};
/* 線が1枚のパーツを端から端まで1回だけ横切るふつうの時は「カット」だけ。重なり・途中で止まる線・何度も横切る線の時は、選べる項目を足す */
app.cutMenu=(ref,it)=>{let R=[];try{const j=app.cutRef(ref);R=j?app.cutRows(j.W):[]}catch(e){console.warn(e)}const Ps=[...new Set(R.map(r=>r.P))],mid=R.some(r=>r.mid),ok=Ps.filter(P=>!R.some(r=>r.P===P&&r.mid)),sew=l=>it('ctSew',l);app._cutRef=ref;
  if(R.length<2&&!mid)return it('ctAll','カット（線で切り離す）')+sew('カット＆縫製（切り口を縫い合わせる）');
  const why=[Ps.length>1?`${Ps.length}枚に重なっています`:'',mid?'線が途中で止まっています':'',R.length>Ps.length?'何度も横切っています':''].filter(Boolean).join('・');
  return`<div class="ch sub">${why}</div>`+it('ctAll',Ps.length>1?`${Ps.length}枚とも全部カット`:mid?'カット（外周まで伸ばして切り離す）':`${R.length}か所とも全部カット`)+sew(Ps.length>1?`${Ps.length}枚とも全部カット＆縫製`:'カット＆縫製（切り口を縫い合わせる）')
    +(Ps.length>1?it('ctTop',`一番上の「${esc(Ps[0].name)}」だけカット`):'')+(ok.length&&ok.length<Ps.length?it('ctX',`線が端まで通っているパーツだけカット（${ok.length}枚）`):'')+it('ctSel',Ps.length>1?'カットするパーツを選択…':R.length>1?'カットする所を選択…':'線の伸ばし方を選んでカット…')};
app.cutCmd=c=>{const ref=app._cutRef,j=ref&&app.cutRef(ref);if(!j)return;if(c==='ctAll'||c==='ctSew'){j.go(c==='ctSew');return}if(c==='ctSel'){app.cutDlg(ref);return}
  const R=app.cutRows(j.W),only=new Map();for(const r of R)if(c==='ctTop'?r.P===R[0].P:!R.some(q=>q.P===r.P&&q.mid))only.set(r.P.id,(only.get(r.P.id)||new Set()).add(r.k));if(only.size)j.go(false,{only})};
/* カットするパーツ（区間）を選ぶダイアログ。小さな絵の赤い線が切り口。プレビューで結果を見ながら選べる */
app.cutDlg=ref=>{const j=app.cutRef(ref);if(!j)return;const R=app.cutRows(j.W);if(!R.length){toast('線の下に切れるパーツがありません（線をパーツの中に通してください）');return}
  const Ps=[...new Set(R.map(r=>r.P))],mid=R.some(r=>r.mid),d=document.createElement('div');d.className='dlg cutdlg';
  const pic=(P,path)=>{const F=G.flat(P.pts),b=G.bbox(F),m=Math.max(b.w,b.h)*.06+.5,z=L=>L.map(q=>q.x.toFixed(2)+','+q.y.toFixed(2)).join(' ');return`<svg viewBox="${b.x0-m} ${b.y0-m} ${b.w+m*2} ${b.h+m*2}" aria-hidden="true"><polygon points="${z(F)}"/><polyline points="${path?z(G.flat(path,true)):''}"/></svg>`};
  d.innerHTML=`<form style="width:400px;max-width:94vw"><h3>${Ps.length>1?'カットするパーツを選択':'カットのしかた'}</h3><div class="cutls">${R.map((r,i)=>{const b=G.bbox(G.flat(r.P.pts));return`<label><input type="checkbox" data-cr="${i}" checked>${pic(r.P,r.path)}<span><b>${esc(r.P.name)}</b><small>${[r.n>1?`${r.k+1}か所目`:'',r.mid?'線が途中で止まる':'',`${app.fmtL(b.w,1)} × ${app.fmtL(b.h,1)}`].filter(Boolean).join('・')}</small></span></label>`}).join('')}</div>`
    +(mid?`<div class="row"><label for="ct-full">線の伸ばし方</label><select id="ct-full"><option value="1">まっすぐ外周まで</option><option value="near">近い辺まで</option></select></div>`:'')
    +`<div class="row"><label for="ct-sew">切り口</label><select id="ct-sew"><option value="">切り離す</option><option value="1">縫い合わせたまま</option></select></div><div class="btns" style="justify-content:flex-end"><button type="button" class="btn" data-x>キャンセル</button><button class="btn primary">カット</button></div></form>`;
  document.body.appendChild(d);const f=d.querySelector('form'),q=s=>f.querySelector(s),full=()=>(q('#ct-full')||{}).value==='near'?'near':true,ck=[...f.querySelectorAll('[data-cr]')];
  /* 「近い辺まで」にすると切れる区間の数が変わることがあるので、番号は選んだ伸ばし方で数え直す */const pick=()=>{const only=new Map(),N=full()==='near'?app.cutRows(j.W,'near'):R;ck.forEach((c,i)=>{const r=R[i];if(c.checked&&N.some(x=>x.P.id===r.P.id&&x.k===r.k))only.set(r.P.id,(only.get(r.P.id)||new Set()).add(r.k))});return only};
  const run=()=>{const only=pick(),J=only.size&&app.cutRef(ref);return J?J.go(!!q('#ct-sew').value,{only,full:full()}):false},PV=app.pvHook(d,f,run),close=()=>{PV.restore();d.remove();removeEventListener('keydown',key,true)},key=e=>{if(e.key==='Escape'&&d.isConnected){e.stopPropagation();close()}};addEventListener('keydown',key,true);
  f.addEventListener('input',()=>{q('.btn.primary').disabled=!ck.some(c=>c.checked)});const sf=q('#ct-full');if(sf)sf.addEventListener('change',()=>{PV.restore();const N=app.cutRows(j.W,full());ck.forEach((c,i)=>{const r=N.find(x=>x.P.id===R[i].P.id&&x.k===R[i].k);c.closest('label').querySelector('svg').outerHTML=pic(R[i].P,r&&r.path)});PV.pv()});
  d.querySelector('[data-x]').onclick=close;f.onsubmit=e=>{e.preventDefault();close();run()};ck[0].focus()};
/* 直線 a→b（パーツの座標）で2枚に切る */
app.cutPiece=(P,a,b)=>{if(!window.__noToast)app.autoSnap(`「${P.name}」を切る`);let h1=null,h2=null;const H=G.lineHits(P,a,b);if(H.length<2)return false;
  /* 引いた線の中ほどをはさむ2点 */for(const h of H){if(h.u<=.5)h1=h;else if(!h2)h2=h}if(!h1)h1=H[0],h2=H[1];if(!h2)h2=H[H.length-1],h1=H[H.length-2];let ok=false;
  app.apply(()=>{const r=cutCore(P,h1,h2,{sew:app.opt.cutSew!==false});if(!r)return false;ok=true;r.Q.ox+=r.nx*3;r.Q.oy+=r.ny*3;app.sel={type:'piece',p:P.id};app.hint(`「${P.name}」を2枚に切りました`+(app.opt.cutSew!==false?'（切り口は縫ったまま）':''));return true});return ok};
/* 外周の2点 h1→h2 で P を2枚に分ける（P 自身と新しい Q）。path＝切り口の形（h1→h2 のアンカー列・カーブ可）、なければ直線。app.apply の中で呼ぶ。{Q, nx, ny}（nx,ny＝Q を離す向き）を返す */
function cutCore(P,h1,h2,opt){{const a=h1,b=h2;const anchorAt=h=>{const n=P.pts.length,nr=p=>Math.hypot(p.x-h.x,p.y-h.y)<.02;if(h.t<.5&&nr(P.pts[h.e]))return P.pts[h.e];if(h.t>=.5&&nr(P.pts[(h.e+1)%n]))return P.pts[(h.e+1)%n];return null};
    const hs=[h1,h2].sort((p,q)=>q.e-p.e||q.t-p.t),flip=hs[0]!==h1;const got=[];let prevE=-1,prevT=1;
    for(const h of hs){let A=anchorAt(h);if(!A){let t=h.t;if(h.e===prevE)t=t/prevT;A=G.splitAt(P,h.e,t);prevE=h.e;prevT=h.t}got.push(A)}
    const [X,Y]=got;if(X===Y)return null;const n=P.pts.length,ix=P.pts.indexOf(X),iy=P.pts.indexOf(Y);
    const arc=(i0,i1)=>{const o=[];for(let i=i0;;i=(i+1)%n){o.push(P.pts[i]);if(i===i1)break}return o};
    const p1=arc(ix,iy),p2=arc(iy,ix);{/* 切り口もまっすぐ、残る辺も1本だけなら面積がない。カーブの切り口なら途中に点を足して3点以上の形にする */const m=opt.path?opt.path.length-2:0;if(Math.min(p1.length,p2.length)+m<3){if(!opt.path||!G.hasCurve(opt.path)&&!G.hasCurve(p1.length<3?p1:p2))return null;const o={pts:opt.path};G.splitAt(o,0,.5)}}
    const Q=JSON.parse(JSON.stringify(P));Q.id=G.uid('pc');
    const cp=p=>{const c=JSON.parse(JSON.stringify(p));return c};
    /* 切り口は直線にする（端の手前・後ろの曲線ハンドルは外す） */
    const P1=p1.map(cp),P2=p2.map(cp);delete P1[P1.length-1].ho;delete P1[0].hi;delete P2[P2.length-1].ho;delete P2[0].hi;
    /* 線のカーブ（ハンドル）をそのまま切り口にする。opt.path＝h1→h2 のアンカー列（両端は交点） */if(opt.path&&opt.path.length>=2){const rv=L=>L.slice().reverse().map(q=>{const c=JSON.parse(JSON.stringify(q)),hi=c.hi,ho=c.ho;delete c.hi;delete c.ho;if(ho)c.hi=ho;if(hi)c.ho=hi;return c}),xy=flip?rv(opt.path):opt.path,yx=rv(xy),cpy=L=>L.map(q=>{const c=JSON.parse(JSON.stringify(q));c.id=G.uid('p');return c}),hs=(A,k,h)=>{if(h)A[k]={...h};else delete A[k]};
      hs(P2[P2.length-1],'ho',xy[0].ho);hs(P2[0],'hi',xy[xy.length-1].hi);P2.push(...cpy(xy.slice(1,-1)));hs(P1[P1.length-1],'ho',yx[0].ho);hs(P1[0],'hi',yx[yx.length-1].hi);P1.push(...cpy(yx.slice(1,-1)));for(const A of [P1[0],P1[P1.length-1],P2[0],P2[P2.length-1]])A.smooth=false}
    /* Q 側の切り口の端点は別のIDにする */const ny=G.uid('p'),nx=G.uid('p');P2[0].id=ny;P2[p2.length-1].id=nx;/* p2.length-1＝切り口の途中の点を足す前の最後（交点） */
    {const b0=G.bbox(G.flat(P.pts));if(P.ax==null)P.ax=+b0.cx.toFixed(2);if(P.yref==null)P.yref=+b0.y0.toFixed(2);Q.ax=P.ax;Q.yref=P.yref}
    /* 縫い目：Q 側に入った辺の縫い目は Q へ付け替え。切った所をまたぐ縫い目（脇など）は、P の分と Q の分をつないだ1本の縫い目にする */
    {const R=P.pts,own=i=>(i-ix+n)%n<(iy-ix+n)%n,mp=id=>id===X.id?nx:id===Y.id?ny:id;
      const split=q=>{if(q.p!==P.id||q.line)return[q];const f=R.findIndex(p=>p.id===q.from),t=R.findIndex(p=>p.id===q.to);if(f<0||t<0||f===t)return[q];
        const runs=[];for(let i=f;i!==t;i=(i+1)%n){const o=own(i),l=runs[runs.length-1],e=R[(i+1)%n].id;if(l&&l.o===o)l.to=e;else runs.push({o,from:R[i].id,to:e})}
        const L=runs.map(r=>({...q,p:r.o?P.id:Q.id,from:r.o?r.from:mp(r.from),to:r.o?r.to:mp(r.to)}));return q.flip?L.reverse():L};
      for(const s of app.st.seams)for(const k of ['a','b']){const sd=s[k];if(!G.parts(sd).some(q=>q.p===P.id&&!q.line))continue;const L=G.parts(sd).flatMap(split);s[k]=sd.list?{...sd,list:L}:L.length>1?{list:L}:L[0]}}
    P.pts=P1;Q.pts=P2;const ids1=new Set(P1.map(p=>p.id));
    for(const k of ['notches','stitches']){if(P[k])P[k]=P[k].filter(o=>!o.a||ids1.has(o.a)||!o.side||ids1.has(o.side.from));if(Q[k])Q[k]=Q[k].filter(o=>!o.a||P2.some(p=>p.id===o.a))}
    featIn(P,G.flat(P.pts));featIn(Q,G.flat(Q.pts));delete Q.link;delete Q.lsame;delete Q.saE;
    /* 離して置くときの向き */const d={x:b.x-a.x,y:b.y-a.y},l=Math.hypot(d.x,d.y)||1,nv={x:-d.y/l,y:d.x/l},cq=G.bbox(G.flat(Q.pts)),cp1=G.bbox(G.flat(P.pts)),sg=Math.sign((cq.cx-cp1.cx)*nv.x+(cq.cy-cp1.cy)*nv.y)||1;
    app.st.pieces.splice(app.st.pieces.indexOf(P)+1,0,Q);
    if(opt.sew)app.st.seams.push({id:G.uid('s'),a:{p:P.id,from:Y.id,to:X.id},b:{p:Q.id,from:nx,to:ny},rev:true});
    return{Q,nx:nv.x*sg,ny:nv.y*sg}}}
/* 3Dで内部線を軸に折る（布の点を線のまわりに回す） */
app.fold3=(P,lid)=>{const L=(P.lines||[]).find(l=>l.id===lid),r=pcRange(P);if(!L||!r||!S){toast('3Dのシミュレーション中に使えます');return}
  const near=q=>{let bi=-1,bd=1e9;for(let i=r.start;i<r.end;i++){const d=(S.PX[i]-q.x)**2+(S.PY[i]-q.y)**2;if(d<bd){bd=d;bi=i}}return bi};
  const ia=near(L.a),ib=near(L.b);if(ia<0||ib<0||ia===ib)return;const A3=new THREE.Vector3(S.x[ia],S.y[ia],S.z[ia]),ax=new THREE.Vector3(S.x[ib],S.y[ib],S.z[ib]).sub(A3).normalize();
  const sd=i=>Math.sign((L.b.x-L.a.x)*(S.PY[i]-L.a.y)-(L.b.y-L.a.y)*(S.PX[i]-L.a.x));let c1=0,c2=0;for(let i=r.start;i<r.end;i++)sd(i)>0?c1++:c2++;const want=c1<=c2?1:-1;
  const v=new THREE.Vector3(),try_=ang=>{const q=new THREE.Quaternion().setFromAxisAngle(ax,ang),pts=[];let sum=0,k=0;for(let i=r.start;i<r.end;i++){if(sd(i)!==want)continue;v.set(S.x[i],S.y[i],S.z[i]).sub(A3).applyQuaternion(q).add(A3);pts.push([i,v.x,v.y,v.z]);sum+=F.sample(v.x,v.y,v.z);k++}return{pts,m:sum/(k||1)}};
  const a1=try_(Math.PI*.97),a2=try_(-Math.PI*.97),best=a1.m>a2.m?a1:a2;for(const [i,x,y,z] of best.pts){S.x[i]=S.ox[i]=x;S.y[i]=S.oy[i]=Math.max(.005,y);S.z[i]=S.oz[i]=z}
  S.settled=false;S.wake=S.t;updateMeshes();toast(`「${P.name}」を内部線で折りました`)};
$('#tWalk').onclick=()=>walkAnim();$('#tHang').onclick=()=>app.toggleHanger();$('#tFlat').onclick=()=>{const any=app.st.pieces.some(P=>P.flat3);app.setFlat(any?app.st.pieces.filter(q=>q.flat3).map(q=>q.id):null,!any)};setTimeout(()=>$('#tFlat').classList.toggle('on',(app.st&&app.st.pieces||[]).some(P=>P.flat3)),0);
{const run=()=>{const r=$('#f-girth');if(!r)return;const h=+r.value;app.opt.girthH=h;store.set('opt',app.opt);$('#o-girth').textContent=app.fmtL?app.fmtL(h,1):h+' cm';const L=app.girth(h);$('#girthV').textContent=L?(app.fmtL?app.fmtL(L,1):L.toFixed(1)+' cm'):'体がありません'};
  $('#avpanel').addEventListener('input',e=>{if(e.target.id==='f-girth')run()});$('#avpanel').addEventListener('click',e=>{if(e.target.id==='girthB')run();if(e.target.id==='girthX'){app.girthOff();$('#girthV').textContent='—'}})}$('#tClip').onclick=()=>setClip(clipK+1);
app.askText=(label,def)=>new Promise(res=>{const d=document.createElement('div');d.className='dlg';d.innerHTML=`<form><h3>${esc(label)}</h3><input class="nu2" style="width:100%" maxlength="40"><div class="btns" style="margin-top:12px;justify-content:flex-end"><button type="button" class="btn" data-x>キャンセル</button><button class="btn primary">保存</button></div></form>`;
  document.body.appendChild(d);const i=d.querySelector('input');i.value=def||'';i.focus();i.select();d.querySelector('[data-x]').onclick=()=>{d.remove();res(null)};d.querySelector('form').onsubmit=e=>{e.preventDefault();d.remove();res(i.value.trim()||null)}});
/* 数字を1つ聞く：どのダイアログもプレビュー付き（入力中から結果を見せて、やめるなら元に戻す）。.then(f) の f をプレビューにも使う */
app.askNum=(label,def,unit)=>{let F=null,res0;const pr=new Promise(r=>res0=r);const d=document.createElement('div');d.className='dlg';d.innerHTML=`<form><h3>${esc(label)}</h3><div class="row"><input class="nu2" type="number" step="any" style="width:120px" value="${def}">${unit==='°'||unit==='%'?'':`<span>${esc(unit||'')}</span>`}</div><div class="btns" style="margin-top:12px;justify-content:flex-end"><button type="button" class="btn" data-x>キャンセル</button><button class="btn primary">OK</button></div></form>`;
  document.body.appendChild(d);unitize(d);const f=d.querySelector('form'),i=d.querySelector('input'),rdv=()=>app.cmOf(i);if(unit==='°'||unit==='%')app.setSfx(i,unit);if(unit==='°')app.angDial(i);i.focus();i.select();
  const PV=app.pvHook(d,f,()=>{const v=rdv();if(!isNaN(v)&&F){try{F(v)}catch(e){console.warn(e)}}});
  const esc2=e=>{if(e.key==='Escape'&&d.isConnected){e.stopPropagation();cancel()}};const cancel=()=>{PV.restore();d.remove();removeEventListener('keydown',esc2,true);res0(null)};addEventListener('keydown',esc2,true);
  d.querySelector('[data-x]').onclick=cancel;f.onsubmit=e=>{e.preventDefault();PV.restore();d.remove();removeEventListener('keydown',esc2,true);const v=rdv();res0(isNaN(v)?null:v)};
  return{then(a,b){F=a;return pr.then(a,b)},catch(b){return pr.catch(b)}}};
document.addEventListener('change',e=>{if(e.target.id==='f-notes'){const snap=JSON.stringify(app.st);app.st.notes=e.target.value;app.commit(snap,false);return}if(e.target.id==='o-cutSew'){app.opt.cutSew=e.target.checked;store.set('opt',app.opt)}});
/* 服のライブラリ（js/library.js）とのつなぎ */
app.combine=(parts,mode,names,bodyOf)=>{const snap=JSON.stringify(app.st);let base=mode==='add'&&app.st?JSON.parse(snap):{pieces:[],seams:[],guides:[]};base.pieces=base.pieces||[];base.seams=base.seams||[];base.guides=base.guides||[];
  const right=st=>{let x1=-1e9;for(const P of st.pieces){if(!P.pts||!P.pts.length)continue;const b=G.bbox(G.flat(P.pts));x1=Math.max(x1,b.x0+b.w+P.ox)}return x1};
  const left=st=>{let x0=1e9;for(const P of st.pieces){if(!P.pts||!P.pts.length)continue;const b=G.bbox(G.flat(P.pts));x0=Math.min(x0,b.x0+P.ox)}return x0};
  for(const raw of parts){const st=PS.library.remapIds({pieces:raw.pieces||[],seams:raw.seams||[],guides:raw.guides||[]},G.uid);
    if(base.pieces.length&&st.pieces.length){const dx=right(base)+20-left(st);for(const P of st.pieces)P.ox+=dx}
    base.pieces.push(...st.pieces);base.seams.push(...st.seams);base.guides.push(...(st.guides||[]))}
  saveRecent();undo.push(snap);if(undo.length>80)undo.shift();redo.length=0;load(base);store.set('st',app.st);if(mode!=='add'&&bodyOf){Object.assign(app.body,bodyOf);store.set('body',app.body);scheduleBody()}
  if(mode!=='add')newDoc(names.join('＋').slice(0,60));saveRecent();location.hash='#work';
  toast(mode==='add'?`「${names.join('」「')}」を重ね着に追加しました`:`「${names.join('」「')}」を開きました`)};
PS.library.init({getState:()=>JSON.parse(JSON.stringify(app.st||{pieces:[],seams:[],guides:[]})),getBody:()=>({...app.body}),thumb:()=>thumbOf(app.st||{}),toast,defaultName:()=>app.docName&&app.docName!=='無題の型紙'?app.docName:'新しい服',combine:app.combine,
  exportFile:it=>{const d=JSON.parse(it.data);d.body=it.body;const b=new Blob([JSON.stringify(d)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=(it.name||'pattern').replace(/[\\/:*?"<>|]/g,'_')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}});
app.openLibrary=()=>PS.library.open();$('#libBtn').onclick=app.openLibrary;

/* ---------- 起動 ---------- */
E.init($('#svg'),app);setTool('select');setTool3('grab');
$('#svg').classList.toggle('outline',!!app.opt.outline);$('#svg').classList.toggle('noedge',!!app.opt.hideEdges);
const saved=store.get('st',null);
setTimeout(()=>{buildBody();load(saved&&saved.pieces?saved:PS.presets.tshirt.make());if(page==='home')app.homePanel();$('#status').textContent='縫い合わせ中…'},30);
if(app.opt.homeStart!==false&&!location.hash)location.hash='#home';
route();
/* なめらかさ優先：影は形が動いたときだけ計算し直す。重いときは3Dの解像度を自動で少し下げる（60fps を保つ） */
renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;app.shadowDirty=()=>{renderer.shadowMap.needsUpdate=true};
/* しわの影（へこんだ所を少し暗く）：止まっている時だけ計算。動かしている間は軽いまま */
let aoDirty=true,hqOn=false,lastCam=0;controls.addEventListener('change',()=>{lastCam=performance.now()});
function aoPiece(p,flat){const g=p.mesh&&p.mesh.geometry;if(!g||!g.attributes.color||p.mesh.material===strainMat)return;const ca=g.attributes.color.array;if(flat){ca.fill(1);g.attributes.color.needsUpdate=true;return}
  const P=g.attributes.position.array,N=g.attributes.normal&&g.attributes.normal.array,I=g.index&&g.index.array;if(!N||!I)return;const nv=P.length/3,sx=new Float32Array(nv*3),cn=new Float32Array(nv),el=new Float32Array(nv);
  for(let t=0;t<I.length;t+=3)for(let e=0;e<3;e++){const a=I[t+e],b=I[t+(e+1)%3];for(const [u,v] of [[a,b],[b,a]]){sx[u*3]+=P[v*3];sx[u*3+1]+=P[v*3+1];sx[u*3+2]+=P[v*3+2];cn[u]++;el[u]+=Math.hypot(P[v*3]-P[u*3],P[v*3+1]-P[u*3+1],P[v*3+2]-P[u*3+2])}}
  const sg=p.outer===THREE.BackSide?-1:1,ao=new Float32Array(nv);for(let i=0;i<nv;i++){if(!cn[i]){ao[i]=1;continue}const k=i*3,dx=sx[k]/cn[i]-P[k],dy=sx[k+1]/cn[i]-P[k+1],dz=sx[k+2]/cn[i]-P[k+2],L=el[i]/cn[i]||1,c=sg*(dx*N[k]+dy*N[k+1]+dz*N[k+2])/L;ao[i]=c}
  /* なめらかに6回ならしてから、へこみ具合を明るさに（少ないと網目ごとの小さな凹凸が濃いまだらになってポコポコに見える） */for(let it=0;it<6;it++){const a2=new Float32Array(nv),c2=new Float32Array(nv);for(let t=0;t<I.length;t+=3)for(let e=0;e<3;e++){const a=I[t+e],b=I[t+(e+1)%3];a2[a]+=ao[b];c2[a]++;a2[b]+=ao[a];c2[b]++}for(let i=0;i<nv;i++)ao[i]=(ao[i]+a2[i])/(1+c2[i])}
  const K=app.opt.aoK??1;for(let i=0;i<nv;i++){const v=Math.max(.8,Math.min(1.02,1-K*ao[i]));ca[i*3]=ca[i*3+1]=ca[i*3+2]=v}g.attributes.color.needsUpdate=true}
function aoAll(flat){if(!S)return;for(const p of S.pieces)aoPiece(p,flat)}
/* PCの性能を自動で調べて画質を決める（グラボの名前から）：high＝止まったら1.5倍の解像度・影4096、mid＝1.25倍・影3072、low＝そのまま・影2048 */
const GPU=(()=>{try{const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info'),n=String(ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER));
  const tier=/Apple M[1-9]|RTX|Radeon Pro|RX [5-9]\d{3}|Arc A/i.test(n)?'high':/Intel.*(Iris|Xe)|Apple GPU|Radeon/i.test(n)?'mid':/SwiftShader|llvmpipe|Software|Intel/i.test(n)?'low':'mid';return{name:n,tier}}catch(e){return{name:'?',tier:'mid'}}})();app.gpu=GPU;
function setHQ(on){hqOn=on;const T=GPU.tier,f=T==='high'?1.5:T==='mid'?1.25:1,pr=on?Math.max(PR_MIN,Math.min((devicePixelRatio||1)*f,3)):Math.max(PR_MIN,dprCur);renderer.setPixelRatio(pr);const c=renderer.domElement;renderer.setSize(c.clientWidth,c.clientHeight,false);
  const ms=on?(GPU.tier==='high'?4096:GPU.tier==='mid'?3072:2048):2048;if(key.shadow.mapSize.x!==ms){key.shadow.mapSize.set(ms,ms);if(key.shadow.map){key.shadow.map.dispose();key.shadow.map=null}}renderer.shadowMap.needsUpdate=true}
app.hq=()=>hqOn;
const DPRMAX=PR_MIN;let fEMA=16,fLast=performance.now(),fN=0,dprCur=DPRMAX,dprT=0;
/* ---- 3Dカメラ：追従・画角・4分割 ---- */
function camFollowStep(){let pt=null;const L=selPs3();if(L.length)pt=selCenter3();else if(bodyMesh){const b=new THREE.Box3().setFromObject(bodyMesh);pt=b.getCenter(new THREE.Vector3());pt.y=b.min.y+(b.max.y-b.min.y)*.6}if(!pt)return;const d=pt.sub(controls.target);if(d.lengthSq()<1e-8)return;d.multiplyScalar(.12);controls.target.add(d);camera.position.add(d)}
app.camFov=v=>{v=Math.max(10,Math.min(100,+v||30));const o=camera.fov,dist=camera.position.distanceTo(controls.target),nd=dist*Math.tan(o*Math.PI/360)/Math.tan(v*Math.PI/360),dir=camera.position.clone().sub(controls.target).normalize();camera.fov=v;camera.position.copy(controls.target).addScaledVector(dir,Math.min(40,nd));camera.updateProjectionMatrix();app.opt.camFov=v;store.set('opt',app.opt);lastAct=performance.now()};
const qCams=[0,1,2].map(()=>new THREE.PerspectiveCamera(30,1,.05,50)),qDirs=[[0,0,1],[1,0,0],[0,1,0.0001]];
const qLab=document.createElement('div');qLab.className='quad3';qLab.innerHTML='<span>メイン（操作できます）</span><span>正面</span><span>横（右）</span><span>上</span>';stage.appendChild(qLab);
function renderQuad(){const w=canvas.clientWidth,h=canvas.clientHeight,hw=w/2,hh=h/2,dist=camera.position.distanceTo(controls.target);renderer.setScissorTest(true);
  const V=[[camera,0,hh]];qCams.forEach((c,i)=>{c.fov=camera.fov;c.aspect=camera.aspect;c.position.copy(controls.target).addScaledVector(new THREE.Vector3(...qDirs[i]).normalize(),dist);c.up.set(0,1,0);if(i===2)c.up.set(0,0,-1);c.lookAt(controls.target);c.updateProjectionMatrix();V.push([c,i===0?hw:i===1?0:hw,i===0?hh:0])});
  /* 左上がメイン。右上＝正面、左下＝横、右下＝上 */for(const [c,x,y] of V){renderer.setViewport(x,y,hw,hh);renderer.setScissor(x,y,hw,hh);renderer.render(scene,c)}renderer.setScissorTest(false);renderer.setViewport(0,0,w,h)}

/* ツールバーを畳む矢印（3D の上・2D の上・3D の下の再生バー）。開け閉めは覚えておく */
setTimeout(()=>{const F=app.opt.fold||(app.opt.fold={}),save=()=>store.set('opt',app.opt);
  const mk=(el,key,openTxt,shutTxt,where)=>{if(!el)return;const b=document.createElement('button');b.className='foldb';b.type='button';const up=()=>{const f=!!F[key];el.classList.toggle('isfold',f);b.textContent=f?shutTxt:openTxt;b.title=f?'ツールバーを出す':'ツールバーを隠す'};b.onclick=e=>{e.stopPropagation();F[key]=!F[key];save();up()};if(where)where(b);else el.prepend(b);up();return b};
  mk(document.getElementById('ov3'),'ov3','›','‹');
  mk(document.getElementById('tb2'),'tb2','‹','›');
  const v=document.getElementById('vw3');if(v){mk(v,'vw3','▾','▴',b=>{b.id='vw3f';v.parentNode.appendChild(b)})}},0);
/* 脱いだ／着たの比較：画面を左右に分けて、左は服を消したアバター、右は着た状態（境目はドラッグで動かせる） */
const cmpEl=document.createElement('div');cmpEl.className='cmpd';cmpEl.style.display='none';cmpEl.innerHTML='<div class="cmpbar"><span class="cmpk">⇔</span></div><span class="cmpl">脱いだ</span><span class="cmpr">着た</span><button class="cmpx" title="比較をやめる（Esc）">×</button>';stage.appendChild(cmpEl);
const cmpPos=()=>{const x=(app._cmpX??.5)*100;cmpEl.querySelector('.cmpbar').style.left=x+'%';cmpEl.querySelector('.cmpl').style.right=(100-x)+'%';cmpEl.querySelector('.cmpr').style.left=x+'%'};
cmpEl.querySelector('.cmpbar').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();const r=canvas.getBoundingClientRect(),mv=ev=>{app._cmpX=Math.max(.05,Math.min(.95,(ev.clientX-r.left)/r.width));cmpPos();lastAct=performance.now()},up=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up)};addEventListener('pointermove',mv);addEventListener('pointerup',up)});
cmpEl.querySelector('.cmpx').onclick=()=>app.cmpDress(false);
function renderCmp(){const w=canvas.clientWidth,h=canvas.clientHeight,sx=Math.round(w*(app._cmpX??.5)),cv=clothGroup.visible;renderer.setScissorTest(true);
  clothGroup.visible=false;renderer.setScissor(0,0,sx,h);renderer.render(scene,camera);clothGroup.visible=cv;renderer.setScissor(sx,0,w-sx,h);renderer.render(scene,camera);renderer.setScissorTest(false)}
app.cmpDress=on=>{app._cmpD=on??!app._cmpD;if(app._cmpD&&app.opt.quad3)app.quad3(false);cmpEl.style.display=app._cmpD?'':'none';cmpPos();lastAct=performance.now();toast(app._cmpD?'左＝脱いだ・右＝着た。真ん中の線をドラッグ（Esc でやめる）':'比較をやめました')};
addEventListener('keydown',e=>{if(e.key==='Escape'&&app._cmpD&&!e.target.closest('input,textarea,select,.dlg'))app.cmpDress(false)});
app.quad3=on=>{app.opt.quad3=on??!app.opt.quad3;store.set('opt',app.opt);qLab.style.display=app.opt.quad3?'':'none';lastAct=performance.now();toast(app.opt.quad3?'4分割：左上＝操作・右上＝正面・左下＝横・右下＝上':'4分割表示をやめました')};
setTimeout(()=>{qLab.style.display=app.opt.quad3?'':'none';if(app.opt.camFov&&app.opt.camFov!==camera.fov){camera.fov=+app.opt.camFov;camera.updateProjectionMatrix()}},0);
app.camFollow=on=>{app.opt.camFollow=on??!app.opt.camFollow;store.set('opt',app.opt);toast(app.opt.camFollow?'追従：選んだパーツ（なければ体）をカメラが追います':'追従モードをやめました')};
/* oEMA：1コマのうち布の計算以外（描画・表示の更新）にかかる時間。これを見て計算に使う時間を決める（描画が軽ければ1コマ約28ms以内に収め、描画が重いPCでは計算が止まりすぎないよう多めに回す） */
let acc=0,lastAct=0,lastR=0,oEMA=8,simMs=0;(function loop(){requestAnimationFrame(loop);if(page==='work'&&off3()){fLast=performance.now();return}const now=performance.now(),fdt=Math.min(100,now-fLast);fLast=now;fEMA=fEMA*.92+fdt*.08;oEMA=oEMA*.9+Math.max(0,fdt-simMs)*.1;simMs=0;
  if(ironing){iron();renderer.shadowMap.needsUpdate=true}if(S&&S.settled!==S._ws){S._ws=S.settled;if(S.settled)setTimeout(()=>{if(S&&S.settled)saveDrape()},0)}if(S&&now-drLast>4000&&S._dsv!==S.t){drLast=now;setTimeout(saveDrape,0)}if(page==='work'&&S&&playing&&!S.settled){const sp=+app.opt.simSpd||1;S.ts=Math.min(1,sp);simAcc+=Math.max(1,sp);let k=Math.floor(simAcc);simAcc-=k;/* カクつき防止：1コマで使う計算時間を決めて、超えそうなら残りは次のコマへ（画面はいつもなめらか）。
    1コマ分の計算を小さな計算（C.sub1）に分けて回すので、重い服（パンツ＋トップスなど）でも1回の計算で画面が止まらない */const t0=performance.now(),bud=Math.max(fEMA>20?9:13,28-oEMA,Math.min(50,oEMA*.6)),sf=simF();let todo=Math.max(1,Math.min(2*C.SUB,k*C.SUB));while(todo>0){C.sub1(S,sf);todo--;if(S.settled||performance.now()-t0>bud)break}simAcc=Math.min(2,simAcc+todo/C.SUB);simMs=performance.now()-t0;updateMeshes();if(fN%3===0||fEMA<20)status();if(fEMA<22||fN%2===0)renderer.shadowMap.needsUpdate=true}if(page==='work')foldUpdate();else if(page==='work'&&S&&acc++%30===0)status();
  if(++fN%45===0)renderer.shadowMap.needsUpdate=true;
  /* 止まったら高画質（解像度を上げる・影をくっきり細かく・しわの影）、動かしたらすぐ軽い表示に戻す */{const busy=(playing&&S&&!S.settled)||ironing||now-lastCam<220||(app.dragging3d&&app.dragging3d());if(app.opt.hq!==false&&!busy&&!hqOn){setHQ(true);aoAll(false);aoDirty=false}else if(busy&&hqOn){setHQ(false);if(playing&&S&&!S.settled)aoAll(true)}else if(hqOn&&aoDirty){aoAll(false);aoDirty=false}}
  if(!hqOn&&now-dprT>1500&&!app.opt.fixDpr){dprT=now;let nd=dprCur;if(fEMA>21&&dprCur>PR_MIN)nd=Math.max(PR_MIN,+(dprCur-.25).toFixed(2));else if(fEMA<13&&dprCur<DPRMAX)nd=Math.min(DPRMAX,+(dprCur+.25).toFixed(2));if(nd!==dprCur){dprCur=nd;renderer.setPixelRatio(nd);const c=renderer.domElement;renderer.setSize(c.clientWidth,c.clientHeight,false)}}
  /* 軽さ：何も動いていない時は描き直さない（操作した直後1.2秒・計算中・カメラが動いている間だけ毎フレーム。止まっている時は4回/秒だけ）。3D画面が隠れている時は描かない */
  if(app.st&&skRef!==app.st.sk3)skDraw();
  if(app.opt.camFollow&&page==='work'&&S)camFollowStep();
  const camMv=controls.update(),act=camMv||ironing||(playing&&S&&!S.settled)||now-lastAct<1200||now-lastCam<400||walking||(S&&S.wind&&S.wind.s>0)||gdrag||fdrag||REC.on||(app.dragging3d&&app.dragging3d());
  if(!canvas.clientWidth||!canvas.clientHeight)return;if(!act&&now-lastR<250)return;lastR=now;
  gizUpdate();if(app.opt.quad3)renderQuad();else if(app._cmpD)renderCmp();else sharpRender();if(REC.on&&REC.gif)recGrab(now)})();
/* 操作したら描き直す（クリック・ドラッグ・キー・ホイール・元に戻すなど） */
for(const t of ['pointerdown','pointermove','pointerup','wheel','keydown','keyup','input','change','click'])window.addEventListener(t,()=>{lastAct=performance.now()},{capture:true,passive:true});
{const oc=app.commit;app.commit=function(...a){lastAct=performance.now();return oc.apply(this,a)};const os=app.select;app.select=function(...a){lastAct=performance.now();return os.apply(this,a)}}
app.wake3d=()=>{lastAct=performance.now()};
/* 3D画面の上の「女性｜男性」ボタン */
$('#ov3').addEventListener('click',e=>{const b=e.target.closest('[data-gender]');if(b)app.setGender(b.dataset.gender)});syncGender();
window.__ps={SHP,sharpRender,rebuildBody:()=>buildBody(),load:st=>load(st),faceU,app,camera,controls,giz,renderer,scene,undo,redo,doUndo,doRedo,store,toast,get bodyMesh(){return bodyMesh},get playing(){return playing},togglePlay:()=>togglePlay(),buildSim:k=>buildSim(k),updateMeshes:()=>updateMeshes(),get S(){return S},get F(){return F},step:()=>{C.step(S,F);updateMeshes()}};
if(PS.pro)PS.pro.init(window.__ps);
/* 3D右上のボタンをアイコンに（名前と説明はマウスを乗せると出る） */
(function(){const I={
 f:['女性','<circle cx="12" cy="9" r="5"/><path d="M12 14v7M9 18h6"/>'],
 m:['男性','<circle cx="10" cy="14" r="5"/><path d="M13.6 10.4L20 4M15 4h5v5"/>'],
 tStrain:['ストレイン','<rect x="8" y="6" width="8" height="12" rx="1"/><path d="M2.5 12h3.5M18 12h3.5M4.5 10l-2 2 2 2M19.5 10l2 2-2 2"/>'],
 tFit:['フィットマップ','<path d="M8 3l-4 3 2 3 2-1v13h8V8l2 1 2-3-4-3c-1 2-5 2-6 0z"/><path d="M9 13h6M9 17h6"/>'],
 tPress:['圧力','<path d="M7 3v6M5 7l2 2 2-2M12 3v7M10 8l2 2 2-2M17 3v6M15 7l2 2 2-2"/><path d="M3 18c3-4 15-4 18 0"/><path d="M3 21h18"/>'],
 tSelf:['布の衝突','<path d="M3 8c3-3 6 3 9 0s6 3 9 0"/><path d="M3 16c3-3 6 3 9 0s6 3 9 0"/><path d="M8 10.5v3M16 10.5v3"/>'],
 tSeam:['縫い線','<path d="M5 3c2 6 2 12 0 18M19 3c-2 6-2 12 0 18"/><path d="M8 7h8M8 12h8M8 17h8" stroke-dasharray="2 2.2"/>'],
 tPins:['ピンを全解除','<path d="M9 3h6l-1 5 3 3H7l3-3z"/><path d="M12 11v5"/><path d="M15.5 16.5l5 5M20.5 16.5l-5 5"/>'],
 tFlat:['平面で配置','<path d="M3 16l9-4 9 4-9 4z"/><path d="M12 3v6M9.2 6.4L12 9l2.8-2.6"/>'],
 tSpin:['回転（ターンテーブル）','<ellipse cx="12" cy="17" rx="8" ry="3"/><path d="M12 4v10"/><path d="M8 7.5a5 3 0 0 1 8 0"/><path d="M14.5 5.5L16 7.5l-2.3.6"/>'],
 tWalk:['歩く','<circle cx="13.5" cy="4.2" r="1.9"/><path d="M12.5 8.2L10.5 14l3 2.6V21M12.5 8.2l3 3.6 3 .8M12.5 8.2l-3.7 2-1.3 3.3M10.5 14l-3 6.8"/>'],
 tClip:['断面','<path d="M4 7l8-4 8 4v10l-8 4-8-4z"/><path d="M12 3v18" stroke-dasharray="2.4 2"/><path d="M4 7l8 4 8-4"/>'],
 tHang:['ハンガーに掛ける','<path d="M12 4.5a1.8 1.8 0 113 1.4c-.9.7-3 1.6-3 3.1"/><path d="M12 9L3 16.5c-.6.5-.3 1.5.5 1.5h17c.8 0 1.1-1 .5-1.5z"/>'],
 tResim:['着せ直す','<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4h4"/><path d="M9.5 9l1.5 1h2l1.5-1 1.5 1.5-1 1.2V16h-6v-4.3l-1-1.2z"/>'],
 tReArr:['配置し直す','<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>'],
 tAv:['アバターの表示','<circle cx="12" cy="5" r="2.3"/><path d="M8 21l1-7-3-1 2-5h8l2 5-3 1 1 7"/>'],
 tShd:['影','<circle cx="9" cy="8" r="4"/><ellipse cx="14" cy="19" rx="7" ry="2.2" fill="currentColor" opacity=".45" stroke="none"/>'],
 tFloor:['床','<path d="M2 17l5-6h10l5 6z"/><path d="M7 11l-1 6M12 11v6M17 11l1 6"/>'],
 tShot:['画像を保存','<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7l1.6-3h4.8L16 7"/><circle cx="12" cy="13.5" r="3.6"/>']};
 const go=()=>{const ov=$('#ov3');if(!ov)return;
  ov.querySelectorAll('button').forEach(b=>{const k=b.dataset.gender||b.id,d=I[k];if(!d||b.dataset.ico)return;b.dataset.ico=1;
   const desc=b.title||(b.closest('[title]')&&b.closest('[title]').title)||'';b.removeAttribute('title');b.setAttribute('aria-label',d[0]);b.dataset.tip=d[0];if(desc&&desc!==d[0])b.dataset.d=desc;
   b.classList.add('ib3');b.innerHTML=`<svg viewBox="0 0 24 24">${d[1]}</svg>`});
  const g=ov.querySelector('.gsw');if(g)g.removeAttribute('title')};
 go();setTimeout(go,0);setTimeout(go,900);setTimeout(go,3000)})();
})();
/* 右クリックメニューの「›」の項目：イラレと同じく、少しマウスを止めると右にサブメニューが出る（クリックならすぐ） */
(()=>{let tOpen=0,tClose=0;const place=g=>{const s=g.querySelector(':scope>summary'),b=g.querySelector(':scope>.cgb');if(!s||!b)return;const r=s.getBoundingClientRect();b.style.left=(r.right+2)+'px';b.style.top=(r.top-6)+'px';
    const br=b.getBoundingClientRect();if(br.right>innerWidth-4)b.style.left=Math.max(4,r.left-br.width-2)+'px';if(br.bottom>innerHeight-4)b.style.top=Math.max(4,innerHeight-4-br.height)+'px';if(r.top<0||r.top>innerHeight)b.style.top=Math.max(4,Math.min(innerHeight-4-br.height,r.top))+'px'};
  const sibs=g=>[...g.parentElement.children].filter(x=>x!==g&&x.classList&&x.classList.contains('cgrp'));
  const open=g=>{for(const x of sibs(g))closeG(x);if(!g.classList.contains('fo')){g.classList.add('fo');g.open=true;place(g)}};
  const closeG=g=>{g.classList.remove('fo');g.open=false;g.querySelectorAll('.cgrp.fo').forEach(x=>{x.classList.remove('fo');x.open=false})};
  document.addEventListener('pointerover',e=>{const m=e.target.closest&&e.target.closest('.ctx');if(!m)return;clearTimeout(tOpen);clearTimeout(tClose);
    const sum=e.target.closest('summary'),g=sum&&sum.parentElement.classList.contains('cgrp')?sum.parentElement:null;
    /* 今いる段（メニュー本体か、開いているサブメニュー）で開いているほかのグループは少し待って閉じる */const lvl=(g||e.target).closest('.cgb')||m,item=g||e.target.closest('button,summary');if(!item)return;
    const others=[...lvl.querySelectorAll(':scope>.cgrp.fo,:scope>*>.cgrp.fo')].filter(x=>x!==g&&!x.contains(e.target));if(others.length)tClose=setTimeout(()=>others.forEach(closeG),260);
    if(g&&!g.classList.contains('fo'))tOpen=setTimeout(()=>open(g),260)});
  document.addEventListener('click',e=>{const sum=e.target.closest&&e.target.closest('.ctx summary');if(!sum)return;const g=sum.parentElement;if(!g.classList.contains('cgrp'))return;e.preventDefault();clearTimeout(tOpen);if(g.classList.contains('fo'))closeG(g);else open(g)},true);
  document.addEventListener('scroll',e=>{const m=e.target.closest&&e.target.closest('.ctx');if(m)m.querySelectorAll('.cgrp.fo').forEach(place)},true)})();
/* ダイアログは上（タイトル）をつかんで動かせる：プレビューを見ながら邪魔にならない所へ寄せられる（イラレと同じ） */
document.addEventListener('pointerdown',e=>{const h=e.target.closest&&e.target.closest('.dlg form>h3:first-child,.dlg>form>h3,.dlg .dlgHead');if(!h||e.button!==0)return;const f=h.closest('form')||h.parentElement;if(!f)return;
  e.preventDefault();const m=/translate\((-?[\d.]+)px,\s*(-?[\d.]+)px\)/.exec(f.style.transform||''),x0=m?+m[1]:0,y0=m?+m[2]:0,sx=e.clientX,sy=e.clientY;
  const mv=ev=>{f.style.transform=`translate(${x0+ev.clientX-sx}px,${y0+ev.clientY-sy}px)`};const up=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up)};addEventListener('pointermove',mv);addEventListener('pointerup',up)});
