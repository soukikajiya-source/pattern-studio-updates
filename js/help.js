/* ヘルプ（なんでも聞いて）：やりたいことを日本語で打つと、使う機能・ツール・メニューを探して、その場で使えるようにする。
   通信はしない（この中の説明・ツール・メニュー・更新内容から探す） */
(()=>{
const X=()=>window.__ps,A=()=>X()&&X().app;
/* 自分で書いた「やりたいこと → 手順」 */
const TOPICS=[
 ['型紙の相談をする（パターン相談所・AI に聞く）','上の「相談」ボタンで開きます。衿・袖・パンツなどの型紙の疑問を文章で聞けます。パーツを選んでおくと、その寸法に合わせて答えます。','menu:パターン相談所'],
 ['服を着せる・3Dで見る','縫製ツール（N）で2本の辺をクリックすると縫い、3Dで自動で着せます。うまく着ないときは「着せ直す」。','tool:sew'],
 ['縫い合わせる・縫い目を作る','縫製ツール（N）で2本の辺を順にクリック。まとめて縫うときは複数縫製（⇧N）。','tool:sew'],
 ['ダーツを入れる','ダーツツール（D）で辺をクリック。幅と長さは右のパネルで。','tool:dart'],
 ['ベルト・衿・カフス・見返しを辺から作る','A で辺を選んで（Shift で何本でも）Enter。作るものと幅・高さを入れると、選んだ辺の合計の長さで作って縫い付ける。ベルトは「まっすぐ・カーブ」、衿は「辛い・標準・甘い」と台衿の傾斜も選べる。辺を右クリック →「この辺からパーツを作る」で種類を決めてから、使う辺をクリックで選んで Enter でもよい。',''],
 ['タック・プリーツを入れる','タック（⇧T）やプリーツ（⇧P）で辺をクリック。本数・幅は右のパネルで。','tool:tuck'],
 ['フレア・ギャザー分を足す（切り開き）','展開ツール（K）でパーツをクリックし、右か左と量を決めると全体が広がる。起点から線を引いて広げる側をクリックし、展開量を入れると切り開き。何本も開くなら「スラッシュ展開（複数）」。','act:mslash'],
 ['パーツを切る・切り分ける','はさみ（C）でパーツの外から外まで線を引く。手描きの形ならナイフ、内部線なら右クリック →「カット」。','tool:scissors'],
 ['縫い代を付ける・変える','右のパネルの縫い代か、縫い代ツール（E）で辺ごとに変更。角の形もパネルで。','tool:satool'],
 ['地の目の向きを変える','パーツを選んで線の端の丸をドラッグ。線かパーツを右クリック →「地の目」で縦地・横地・バイアス。右のパネルなら角度と位置を数字で。','none'],
 ['サイズ展開（グレーディング）','パーツを選んで、右のパネルの「グレーディングを始める」。サイズごとの差を入れます。','none'],
 ['合印（ノッチ）を入れる・合わせる','合印ツール（U）で辺をクリック。両側をそろえるには、縫い目を選んで「合印を合わせる」。','tool:notch'],
 ['寸法を測る','2Dは計測ツール（I）、3Dは「服の寸法を測る」（M）。縫い目は「縫い目の長さチェック」。','tool:measure'],
 ['アバターの体型・髪型・顔・ポーズを変える','上の「アバター編集」で寸法・髪型・顔・ポーズを変えられます。','hash:#avatar'],
 ['ポケット・ヨークの位置を描く','内部の長方形（⇧G）か内部線（G）で描きます。別のパーツにするならトレース（⇧I）。','tool:irect'],
 ['生地・色を変える','パーツを選んで、右のパネルの「外観」で変更。よく使う生地は「マイ生地」に保存。','none'],
 ['柄・画像・ロゴを入れる（プリント・刺繍）','プリントツール（Y）でパーツをクリック。刺繍にすると3Dで盛り上がります。','tool:print'],
 ['ボタン・ボタンホールを等間隔に並べる','ボタン（⇧O）かボタンホールのツールでパーツをクリック。端からの距離・上から・下から・個数を入れて OK。','tool:button'],
 ['縫い代の角を直角処理する','角の近くを右クリック →「縫い代を直角処理」。先に縫う辺の入れ替えや縫い代の幅は、もう一度右クリックするか右のパネルで直せます。','tool:satool'],
 ['ボタンホールの長さを決める','長さはボタンの直径＋厚み＋ゆとり（はじめは 2mm）。ボタンホールをクリックして、右のパネルで直せます。','tool:bhole'],
 ['ボタン・ボタンホールを好きな所に置く','ボタンかボタンホールのツールを長押し →「自由配置」。クリックで置き、ドラッグで動かします。','tool:btnF'],
 ['ファスナーを付ける','ファスナー（⇧X）ツール。形は「ファスナー集」から。','tool:zip'],
 ['ステッチ（飾り縫い）を入れる','ステッチツール（J）で辺をクリック。針目・幅・糸の太さはパネルで。','tool:stitch'],
 ['実寸で印刷する・PDFにする','ファイル →「PDF で書き出し（実寸）」。家のプリンターなら「A4 に分割して印刷用」。','menu:PDF で書き出し（A4'],
 ['イラストレーターで開く・やり取りする','ファイル →「イラレ連携…」か、書き出しで Illustrator（.ai）。.ai はこのアプリでも開けます。','menu:イラレ連携'],
 ['CADに渡す・DXF','書き出し → DXF（CAD・カッティング用）。読み込みは ファイル →「読み込む（SVG・AI・PDF・DXF）」。','menu:読み込む（SVG'],
 ['用尺を計算する・マーキング','上の「用尺」タブ。生地幅を入れると、いちばん短くなるように並べます。ドラッグでも動かせます。','hash:#marker'],
 ['いろんな配置の案を見くらべる','「用尺」タブの「配置案を生成」。向きや並べ方を変えた案が並びます。押すと大きく見え、「この案を使う」で決まります。','hash:#marker'],
 ['仕様書（テックパック）を作る','上の「仕様書」タブ。イラスト・寸法表・縫製仕様を自動で作ります。','hash:#spec'],
 ['画像で保存する・レンダリング','ファイル →「レンダリング（3D の画像）…」で照明・背景を選んで保存。','menu:レンダリング'],
 ['他の3Dソフトに持っていく','ファイル →「OBJ で書き出す」。画像の並びは「UV 編集…」で。','menu:OBJ で書き出す'],
 ['小物・家具・マネキンを置く','ファイル →「3Dモデル（OBJ）を読み込む…」。布がその形に当たります。','menu:3Dモデル（OBJ）'],
 ['歩かせる・動きを見る','3Dの「歩く」ボタン。BVH はアバター編集から読み込めます。','none'],
 ['きつい所を見る（フィット）','3Dの「フィットマップ」「ストレイン」「圧力」で色分け。','none'],
 ['元に戻す・やり直す','⌘Z で戻す、⇧⌘Z でやり直す。履歴パネルからも戻れます。','none'],
 ['保存する・開く','⌘S で保存。型紙・アバター・生地だけの保存は ファイル メニューから。','none'],
 ['あいだの形・中間サイズを作る（ブレンド）','2つのパーツを選んで ⌥⌘B。あいだの形を作れます。','act:blend'],
 ['左右対称のパーツを作る','パーツを選んで「左右反転コピー」。「左右対称に縫う」をオンにすると反対側も縫います。','none'],
 ['アンカーや辺を左右反転・同じ動きで連動させる','A で2つ以上選び、右クリック →「左右反転で連動」か「同じ動きで連動」。片方を動かすともう片方も動きます。','none'],
 ['画面の色・ダークモード','表示 →「画面の色」でライト／ダークを切り替え。','none'],
];
/* 言い方のゆれ（打った言葉 → 中で使っている言葉） */
const SYN=[['ぬう','縫'],['縫う','縫製 縫い合わせ'],['くっつけ','縫製 連結'],['つなげ','縫製 連結'],['きせ','着せ 3D'],['着せ','3D 縫製'],['広げ','展開 フレア'],['ひろげ','展開'],['フレア','展開'],['ギャザー','展開 シャーリング'],['布','生地'],['きじ','生地'],['いろ','色'],['カラー','色'],['印刷','PDF 実寸'],['プリンタ','PDF A4'],['はかる','計測 測る 寸法'],['測る','計測 寸法'],['サイズ','寸法 グレーディング'],['体型','アバター 寸法'],['体','アバター'],['マネキン','アバター OBJ'],['ロゴ','プリント 刺繍'],['文字','プリント 文字'],['刺繍','プリント 刺繍'],['保存','保存 書き出し'],['書き出','書き出し 保存'],['エクスポート','書き出し'],['インポート','読み込む'],['読み込','読み込む'],['ひらく','開く'],['もどす','元に戻す'],['戻','元に戻す'],['取り消','元に戻す'],['消す','削除 消しゴム'],['削除','削除'],['切る','はさみ ナイフ 切り開き'],['きる','はさみ ナイフ'],['回す','回転'],['反転','反転 リフレクト'],['左右','左右 反転 対称'],['大きく','拡大'],['小さく','縮小'],['ボタン','ボタン'],['チャック','ファスナー'],['ジッパー','ファスナー'],['ポケット','ポケット 内部 長方形'],['髪','髪型 アバター'],['顔','顔 アバター'],['線','内部線 ペン'],['曲線','曲線 ペン'],['ペン','ペン'],['点','アンカーポイント'],['角','角 アンカー'],['ズーム','ズーム'],['動かす','移動 選択'],['並べ','整列 配置'],['揃え','整列'],['画像','画像 レンダリング PNG'],['写真','レンダリング 画像'],['動画','ターンテーブル 動画'],['歩','歩く'],['きつ','フィット ストレイン 圧力'],['しわ','アイロン ストレイン'],['アイロン','アイロン'],['仕様書','仕様書 テックパック'],['イラレ','Illustrator イラレ'],['ai','Illustrator'],['cad','DXF'],['3d','3D'],['ダーツ','ダーツ'],['タック','タック'],['プリーツ','プリーツ'],['ひだ','プリーツ タック'],['縫い代','縫い代'],['ぬいしろ','縫い代'],['合印','合印 ノッチ'],['ノッチ','合印 ノッチ'],['用尺','用尺 マーカー'],['生地幅','用尺']];
const STOP=/(したい|したらいい|したら|できる|できます|ですか|ますか|ません|どうやって|どうすれば|どうする|やり方|方法|には|って|かな|ください|教えて|ほしい|欲しい|たい|の|を|が|に|で|は|と|へ|も|か|？|\?|。|、|！|!|\s)+/g;
const norm=s=>String(s||'').toLowerCase().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60)).replace(/[（）()「」『』・…:：\/\[\]【】,，.．]/g,' ');
const grams=s=>{const t=norm(s).replace(/\s+/g,' '),g=new Set();for(const w of t.split(' ')){if(!w)continue;if(w.length===1)g.add(w);for(let i=0;i+1<w.length;i++)g.add(w.slice(i,i+2))}return g};
let IDX=null;
function build(){const a=A(),L=[];if(!a)return[];const H=a._helpSrc||{};
  for(const [t,d,act] of TOPICS)L.push({kind:'やり方',title:t,desc:d,act});
  for(const [id,n,k] of H.TL||[])L.push({kind:'ツール',title:n,desc:(H.HINTS||{})[id]||'',key:k,act:'tool:'+id});
  for(const x of H.TOOLS3||[])if(x)L.push({kind:'3Dツール',title:x[1],desc:'3D の画面で使うツール',key:x[2],act:'tool3:'+x[0]});
  const M=PS.menuAll?PS.menuAll():[];for(const [mn,items] of M)for(const it of items||[]){if(!it)continue;const f=typeof it[1]==='function'?it[1]:it[2];if(typeof f!=='function')continue;L.push({kind:'メニュー',title:it[0],desc:mn+' メニュー',key:typeof it[1]==='string'?it[1]:'',act:f})}
  const C=PS.changes&&PS.changes.done||[];for(const v of C)for(const s of v.items||[]){const m=/^([^：:]{2,30})[：:](.+)$/.exec(s);L.push({kind:'できること',title:m?m[1]:s.slice(0,28),desc:m?m[2]:s,act:null,ver:v.v})}
  for(const r of L){r.g=grams(r.title+' '+r.title+' '+r.desc);r.gt=grams(r.title)}return L}
function expand(q){let s=q;for(const [k,v] of SYN)if(norm(q).includes(norm(k)))s+=' '+v;return s}
function search(q){if(!IDX)IDX=build();const raw=norm(q).replace(STOP,' ').trim();if(!raw)return[];const Q=grams(expand(raw)),Qr=grams(raw);
  const out=[];for(const r of IDX){let sc=0;for(const g of Q){if(r.gt.has(g))sc+=2.2;else if(r.g.has(g))sc+=1}for(const g of Qr)if(r.gt.has(g))sc+=1.2;sc=sc/Math.sqrt(4+r.g.size*.15);if(r.kind==='やり方')sc*=1.35;if(r.kind==='できること')sc*=.8;if(r.kind==='3Dツール')sc*=.85;if(norm(r.title).includes(raw))sc+=3;if(sc>.35)out.push({r,sc})}
  out.sort((a,b)=>b.sc-a.sc);const seen=new Set();return out.filter(({r})=>{const k=r.kind+r.title;if(seen.has(k))return false;seen.add(k);return true}).slice(0,8).map(x=>x.r)}
function run(r){const a=A();if(!r.act||!a)return;if(typeof r.act==='function'){close();setTimeout(r.act,0);return}const [k,v]=r.act.split(/:(.*)/s);
  if(k==='tool'){if(location.hash!=='#work')location.hash='#work';a.setTool&&a.setTool(v);X().toast(`「${r.title}」ツールにしました`)}else if(k==='tool3'){a._helpSrc.setTool3(v);X().toast(`3D の「${r.title}」にしました`)}
  else if(k==='hash')location.hash=v;else if(k==='menu'){const it=IDX.find(x=>x.kind==='メニュー'&&x.title.startsWith(v));if(it){close();setTimeout(it.act,0)}}
  else if(k==='act'){if(v==='mslash'){const P=a.sel&&a.sel.type==='piece'&&a.st.pieces.find(q=>q.id===a.sel.p);if(P)a.multiSlash(P);else X().toast('先にパーツを選んでください')}if(v==='blend')a.blendDlg()}}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
let el=null;
function close(){if(el){el.remove();el=null}}
function open(q){if(el){el.querySelector('input').focus();return}IDX=null;el=document.createElement('div');el.className='helpP';
  el.innerHTML=`<div class="hh"><b>ヘルプ</b><button class="btn" data-hx>×</button></div><input type="search" placeholder="やりたいことを入力（例：裾を広げたい、実寸で印刷）"><div class="hr"></div>`;
  document.body.appendChild(el);const inp=el.querySelector('input'),res=el.querySelector('.hr');let cur=[];
  const show=()=>{const q2=inp.value.trim();cur=q2?search(q2):[];res.innerHTML=!q2?`<p class="note">例：「服を着せたい」「ダーツを入れる」「CAD に渡したい」</p><div class="hex">${['服を着せたい','フレアを足したい','実寸で印刷','寸法を測りたい','他の3Dソフトに持っていく'].map(s=>`<button class="btn" data-hq="${esc(s)}">${esc(s)}</button>`).join('')}</div>`:cur.length?cur.map((r,i)=>`<div class="hi" data-hi="${i}"><div class="ht"><span class="hk">${r.kind}</span>${esc(r.title)}${r.key?`<kbd>${esc(r.key)}</kbd>`:''}</div>${r.desc&&r.desc!==r.title?`<div class="hd">${esc(r.desc)}</div>`:''}${r.act?`<button class="btn primary" data-hgo="${i}">使う</button>`:''}</div>`).join(''):'<p class="note">見つかりません。別の言葉で試してください（例：「縫う」「広げる」「保存」）。</p>'};
  inp.addEventListener('input',show);inp.addEventListener('keydown',e=>{if(e.key==='Escape')close();if(e.key==='Enter'&&cur[0]&&cur[0].act)run(cur[0])});
  el.addEventListener('click',e=>{if(e.target.closest('[data-hx]'))close();const g=e.target.closest('[data-hgo]');if(g)run(cur[+g.dataset.hgo]);const h=e.target.closest('[data-hq]');if(h){inp.value=h.dataset.hq;show()}});
  if(q){inp.value=q}show();inp.focus()}
document.addEventListener('keydown',e=>{if(e.key==='F1'){e.preventDefault();e.stopPropagation();el?close():open()}},true);
PS.help={open,close,search,_build:()=>{IDX=build();return IDX.length}};
})();

/* ---------- はじめてガイド（画面の場所を光らせながら、型紙 → 縫う → 3D で着せる → 生地 → 書き出し の順に案内） ---------- */
(()=>{const $=s=>document.querySelector(s);
const STEPS=[
  {go:'#work',sel:'#tools [data-tool="direct"]',t:'1. 型紙の点を動かす',d:'ダイレクト選択（A）で点をドラッグすると、形が変わります。'},
  {sel:'#svg',t:'2. 2D の型紙',d:'型紙の画面です。ホイールで拡大・縮小、スペース＋ドラッグで移動。数字は右のプロパティで直せます。'},
  {sel:'#tools [data-tool="sew"]',t:'3. 縫い合わせる',d:'縫製ツール（N）で、縫う辺を順にクリックします。T シャツは縫い合わせ済みです。'},
  {sel:'#play',t:'4. 3D で着せる',d:'再生（スペース）で、アバターに着せます。もう一度押すと止まります。'},
  {sel:'#gl',t:'5. 3D の画面',d:'左ドラッグで布を引っぱる、右ドラッグで回転、ホイールで拡大。布の右クリックでメニューが出ます。'},
  {sel:'#panel',t:'6. 生地と色',d:'パーツを選んで、ここで生地や色・柄を変えます。3D にすぐ反映されます。'},
  {sel:'#export',t:'7. 書き出す',d:'SVG・PDF・DXF、3D の画像・動画などを書き出せます。困ったら ⇧⌘/ で検索。'}];
let i=0,box=null,tip=null;const end=done=>{box&&box.remove();tip&&tip.remove();box=tip=null;removeEventListener('resize',place,true);const X2=window.__ps,a=X2&&X2.app;if(a&&done){a.opt.tourDone=1;X2.store.set('opt',a.opt)}};
function place(){const S=STEPS[i];if(!S||!tip)return;const el=$(S.sel);const r=el&&el.offsetParent!==null?el.getBoundingClientRect():null;
  if(r){box.style.display='';Object.assign(box.style,{left:r.left-6+'px',top:r.top-6+'px',width:r.width+12+'px',height:r.height+12+'px'})}else box.style.display='none';
  const tw=320,th=tip.offsetHeight||160;let x=r?r.right+14:innerWidth/2-tw/2,y=r?r.top:innerHeight/2-th/2;if(r&&x+tw>innerWidth-8){x=Math.max(8,r.left-tw-14)}if(r&&r.width>innerWidth*.5){x=Math.min(innerWidth-tw-8,Math.max(8,r.left+r.width/2-tw/2));y=Math.min(innerHeight-th-8,r.top+40)}y=Math.max(8,Math.min(innerHeight-th-8,y));tip.style.left=x+'px';tip.style.top=y+'px'}
function show(){const S=STEPS[i];if(S.go&&location.hash!==S.go){location.hash=S.go;setTimeout(show,500);return}
  tip.innerHTML=`<b>${S.t}</b><p>${S.d}</p><div class="tourb"><span class="note">${i+1} / ${STEPS.length}</span><button class="btn" data-tq>やめる</button>${i?'<button class="btn" data-tb>戻る</button>':''}<button class="btn primary" data-tn>${i<STEPS.length-1?'次へ':'おわり'}</button></div>`;place()}
function start(){end();const a=window.__ps&&window.__ps.app;if(a&&!a.st.pieces.length)a.newFrom('tshirt');i=0;box=document.createElement('div');box.className='tourbox';tip=document.createElement('div');tip.className='tourtip';document.body.append(box,tip);
  tip.addEventListener('click',e=>{if(e.target.closest('[data-tq]'))return end(true);if(e.target.closest('[data-tb]')){i--;show();return}if(e.target.closest('[data-tn]')){if(i>=STEPS.length-1)return end(true);i++;show()}});addEventListener('resize',place,true);
  document.addEventListener('keydown',function k(e){if(!tip){document.removeEventListener('keydown',k,true);return}if(e.key==='Escape'){e.stopPropagation();end(true);document.removeEventListener('keydown',k,true)}},true);setTimeout(show,location.hash==='#work'?0:400)}
PS.tour=start;
/* はじめて開いたとき：ホームに「はじめてガイド」を出す（一度終えたら出さない） */
setTimeout(()=>{const X2=window.__ps,a=X2&&X2.app;if(!a||a.opt.tourDone)return;const h=$('#home .hmain');if(h&&!$('.tourask')){const d=document.createElement('div');d.className='tourask';d.innerHTML='<b>はじめての方へ</b><span>型紙を作って 3D で着せるまでを 1 分で案内します。</span><button class="btn primary" data-ts>はじめてガイドを見る</button><button class="btn" data-tx>あとで</button>';h.prepend(d);d.addEventListener('click',e=>{if(e.target.closest('[data-ts]')){d.remove();start()}if(e.target.closest('[data-tx]')){d.remove();a.opt.tourDone=1;X2.store.set('opt',a.opt)}})}},1500);
})();
