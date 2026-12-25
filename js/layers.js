/* 2D画面をイラストレーター＋パターンCAD風に：
   ・上のコントロールバー（選んだものに合わせて X/Y/W/H・整列・パスファインダー・点の角/なめらか）
   ・右の「レイヤー」パネル（パーツの表示/ロック/色/名前・縫い合わせ一覧・クリックで選択） */
var PL={q:'',k:'',d:1};
(()=>{
const $=s=>document.querySelector(s),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const X=()=>window.__ps,A=()=>X().app,G=()=>PS.G;
const I={eye:'<path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z"/><circle cx="12" cy="12" r="2.6"/>',eyeoff:'<path d="M3 3l18 18M10.6 6.1A9.8 9.8 0 0112 6c6 0 9.5 6 9.5 6a16 16 0 01-2.7 3.3M6.4 7.6C3.9 9.3 2.5 12 2.5 12s3.5 6 9.5 6c1.4 0 2.7-.3 3.8-.8"/>',
  lock:'<rect x="5.5" y="11" width="13" height="9" rx="1.5"/><path d="M8.5 11V8a3.5 3.5 0 017 0v3"/>',unlock:'<rect x="5.5" y="11" width="13" height="9" rx="1.5"/><path d="M8.5 11V8a3.5 3.5 0 016.8-1.2"/>',
  al:'<path d="M4 3v18M7 7h10v4H7zM7 14h6v4H7z"/>',ac:'<path d="M12 3v18M6 7h12v4H6zM8.5 14h7v4h-7z"/>',ar:'<path d="M20 3v18M7 7h10v4H7zM11 14h6v4h-6z"/>',at:'<path d="M3 4h18M7 7v10h4V7zM14 7v6h4V7z"/>',am:'<path d="M3 12h18M7 6v12h4V6zM14 8.5v7h4v-7z"/>',ab:'<path d="M3 20h18M7 7v10h4V7zM14 11v6h4v-6z"/>',
  union:'<path d="M4 4h10v6h6v10H10v-6H4z" fill="currentColor" stroke="none"/>',minus:'<path d="M4 4h10v6h-4v4H4z" fill="currentColor" stroke="none"/><path d="M10 10h10v10H10z"/>',inter:'<path d="M4 4h10v10H4zM10 10h10v10H10z"/><path d="M10 10h4v4h-4z" fill="currentColor" stroke="none"/>',excl:'<path d="M4 4h10v6h-4v4H4zM14 10h6v10H10v-6h4z" fill="currentColor" stroke="none"/>',
  corner:'<path d="M4 20L12 6l8 14"/><rect x="10.3" y="4.3" width="3.4" height="3.4" fill="currentColor" stroke="none"/>',smooth:'<path d="M3 18c3-12 15-12 18 0"/><path d="M5 9h14"/><rect x="10.3" y="7.3" width="3.4" height="3.4" fill="currentColor" stroke="none"/>',
  mirror:'<path d="M12 3v18" stroke-dasharray="2 1.8"/><path d="M9 7v10L3.5 17zM15 7v10l5.5 0z"/>',flipv:'<path d="M3 12h18" stroke-dasharray="2 1.8"/><path d="M7 9h10L7 3.5zM7 15h10L7 20.5z"/>',r90:'<path d="M19.5 12a7.5 7.5 0 11-2.2-5.3"/><path d="M19.8 3.8v3.6h-3.6"/>',
  join:'<path d="M3 12h6M15 12h6"/><circle cx="12" cy="12" r="3"/>',dup:'<rect x="4" y="8" width="11" height="12" rx="1.2"/><path d="M9 8V5a1 1 0 011-1h9a1 1 0 011 1v10a1 1 0 01-1 1h-4"/>',del:'<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>'};
Object.assign(I,{sgStr:'<path d="M4 18L20 6"/><rect x="2.5" y="16.5" width="3" height="3"/><rect x="18.5" y="4.5" width="3" height="3"/>',sgSm:'<path d="M3 17c4 0 5-10 9-10s5 10 9 10"/><circle cx="12" cy="7" r="1.6" fill="currentColor"/>',sgFlip:'<path d="M4 10c4-5 12-5 16 0"/><path d="M4 14c4 5 12 5 16 0" stroke-dasharray="2 1.8"/><path d="M12 8v8M10 14l2 2 2-2"/>',sgH:'<path d="M3 12h18"/><rect x="2" y="10.5" width="3" height="3"/><rect x="19" y="10.5" width="3" height="3"/><path d="M8 8l-2-2M16 8l2-2" opacity=".5"/>',sgV:'<path d="M12 3v18"/><rect x="10.5" y="2" width="3" height="3"/><rect x="10.5" y="19" width="3" height="3"/>',sgDiv:'<path d="M3 12h18"/><rect x="2" y="10.5" width="3" height="3"/><rect x="8" y="10.5" width="3" height="3"/><rect x="13" y="10.5" width="3" height="3"/><rect x="19" y="10.5" width="3" height="3"/>'});
Object.assign(I,{lsub:'<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M9 9v6h6M12 12h0"/><path d="M15 12v6M12 15h6"/>',menu:'<path d="M5 7h14M5 12h14M5 17h14"/>',find:'<circle cx="10.5" cy="10.5" r="5.5"/><path d="M15 15l5 5"/>',lnew:'<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M12 8v8M8 12h8"/>',grp:'<rect x="3.5" y="3.5" width="10" height="10" rx="1"/><rect x="10.5" y="10.5" width="10" height="10" rx="1"/>',kline:'<path d="M4 18L20 6"/>',gline:'<path d="M4 18L20 6" stroke-dasharray="3 2.4"/>',ltxt:'<path d="M5 6V4.5h14V6M12 4.5v15M9 19.5h6"/>'});
const svg=k=>`<svg viewBox="0 0 24 24">${I[k]}</svg>`;
const piece=id=>A().st.pieces.find(P=>P.id===id);

/* ---------- コントロールバー ---------- */
function cbar(){const el=$('#cbar');if(!el)return;const app=A(),s=app.sel;let h='';const ib=(a,k,t)=>`<button class="cb" data-a="${a}" title="${t}" aria-label="${t}">${svg(k)}</button>`;const f=v=>app.fmtN?app.fmtN(v,4):String(+(+v).toFixed(4));/* 入れた小数を勝手に丸めない */
  const num=(k,l,v)=>`<label class="cn"><span>${l}</span><input data-k="${k}" data-u="1" value="${f(v)}"></label>`;
  /* イラレのコントロールバーと同じ「線」の太さ欄（数値＋よく使う太さの候補） */const E=PS.editor,wu=app.opt.lineWu||'px',swF=(k,v)=>`<label class="cn sw" title="線の太さ（${wu}）"><span>線</span><input data-k="${k}" data-num="1" min=".25" list="cbSwL" value="${+(+v).toFixed(4)}"><i class="u">${wu}</i></label><datalist id="cbSwL">${[.25,.5,.75,1,1.5,2,3,4,6].map(x=>`<option value="${x}">`).join('')}</datalist>`;
  if(s.type==='piece'&&piece(s.p)){const P=piece(s.p),b=G().bbox(G().flat(P.pts)),multi=(s.multi||[]).length;
    h+=`<span class="cnm">${multi?`${multi+1} パーツ`:esc(P.name)}</span>`+num('tf.x','X',b.x0+P.ox-A().org().x)+num('tf.y','Y',b.y0+P.oy-A().org().y)+num('tf.w','W',b.w)+num('tf.h','H',b.h)+'<i class="sep"></i>'+swF('pc.ow',P.kind==='line'?(P.sw||1.2):(+P.ow>0?P.ow:E.lineWpx()/1.2/E.wUF()))+'<i class="sep"></i>'+`<button class="cbt" data-a="ra-piece" title="縫い合わせる辺の角（60〜120°）を全部直角に">角を直角処理</button><i class="sep"></i>`+ib('mirror','mirror','左右反転')+ib('flipv','flipv','上下反転')+ib('dup','dup','複製')+ib('del','del','削除');
    if(multi)h+='<i class="sep"></i>'+ib('pal-l','al','左揃え')+ib('pal-c','ac','左右中央')+ib('pal-r','ar','右揃え')+ib('pal-t','at','上揃え')+ib('pal-m','am','上下中央')+ib('pal-b','ab','下揃え')+'<i class="sep"></i>'+ib('pf-union','union','合体')+ib('pf-minus','minus','前面で型抜き')+ib('pf-intersect','inter','交差')+ib('pf-exclude','excl','中マド')+ib('join','join','連結（⌘J）')}
  else if(s.type==='point'&&piece(s.p)){const P=piece(s.p),p=P.pts[s.i];if(p){const n=1+(s.more||[]).length;h+=`<span class="cnm">アンカー${n>1?` ${n}点`:''}</span>`+(n===1?num('pt.x','X',p.x)+num('pt.y','Y',p.y):'')+'<i class="sep"></i>'+(n===1?`<button class="cbt" data-a="ra-auto" title="曲線側の辺を、この角で直角に入れる">直角処理</button><button class="cbt" data-a="ra-in" title="前の辺（入ってくる辺）を直角に">前を直角</button><button class="cbt" data-a="ra-out" title="次の辺（出ていく辺）を直角に">次を直角</button><i class="sep"></i>`:'')+ib('corner','corner','角にする')+ib('smooth','smooth','なめらかにする')+ib('del','del','削除')}}
  else if(s.type==='edge'&&piece(s.p)){const P=piece(s.p),Gg=G(),L=Gg.segLen(P,s.i),pv=app.opt.segPivot||'a',more=(s.more||[]).length;
    if(more){let tot=L;for(const m of s.more){const Q=piece(m.p);if(Q)tot+=Gg.segLen(Q,m.i)}h+=`<span class="cnm">辺 ${more+1}本</span><span class="hintc">合計 ${f(tot)} ${app.uLabel?app.uLabel():'cm'}</span>`}
    else{const pvb=(k,l,t)=>`<button class="cbt sg${pv===k?' on':''}" data-a="seg-pv-${k}" title="${t}">${l}</button>`;
    h+=`<span class="cnm">セグメント</span>`+num('edge.len','長さ',L)+`<label class="cn"><span>角度</span><input data-k="edge.ang" data-num="1" value="${+Gg.segAng(P,s.i).toFixed(4)}"><i class="u">°</i></label>`+num('edge.bulge','カーブ',Gg.segBulge(P,s.i))+num('edge.off','平行移動',0)
      +`<span class="cseg" title="長さ・角度を変える時の基準点">${pvb('a','始','始点を固定')}${pvb('m','中','中央を固定')}${pvb('b','終','終点を固定')}</span><i class="sep"></i>`
      +ib('straight','sgStr','直線にする')+ib('seg-smooth','sgSm','となりとなめらかにつなぐ')+ib('seg-flip','sgFlip','カーブの向きを反転')+ib('seg-h','sgH','水平にする')+ib('seg-v','sgV','垂直にする')
      +`<i class="sep"></i><label class="cn sm"><span>分割</span><input data-k="edge.div" data-num="1" min="2" max="50" value="${app.opt.segDiv||2}"></label>`+ib('seg-div','sgDiv','同じ長さに分割（アンカーを均等に置く）')}}
  else if(s.type==='text'){const T=(app.st.texts||[]).find(x=>x.id===s.t);if(T){const X=PS.text,FL=X.fonts()||{};/* イラレのコントロールバーと同じ：塗り・線・不透明度・フォント・サイズ・段落 */
    h+=`<span class="cnm">文字</span><label class="cn"><span>塗り</span><input type="color" data-k="memo.c" value="${/^#[0-9a-f]{6}$/i.test(T.c||'')?T.c:'#000000'}" style="width:30px;padding:0"></label><label class="cn"><span>線</span><input type="color" data-k="memo.sc" value="${/^#[0-9a-f]{6}$/i.test(T.sc||'')?T.sc:'#000000'}" style="width:30px;padding:0"></label><label class="cn"><span>不透明度</span><input data-k="memo.op" data-num="1" min="0" max="100" value="${T.op??100}" style="width:44px"></label><i class="sep"></i><label class="cn"><span>フォント</span><input data-k="memo.ff" list="cbFonts" value="${esc(T.ff||'')}" placeholder="ヒラギノ角ゴ" style="width:150px"><datalist id="cbFonts">${Object.keys(FL).sort().map(f=>`<option value="${esc(f)}">`).join('')}</datalist></label><label class="cn"><span>サイズ (pt)</span><input data-k="memo.pt" data-num="1" min="1" value="${+((T.s||.42)/X.PT).toFixed(4)}" style="width:48px"></label><i class="sep"></i>${[['start','左'],['middle','中'],['end','右']].map(([a,l])=>`<button class="cbt${(T.al||'start')===a?' on':''}" data-a="txal" data-v="${a}" title="${l}揃え">${l}</button>`).join('')}<i class="sep"></i><button class="cbt" data-a="txol" title="⇧⌘O">アウトライン</button><button class="cbt" data-a="del">削除</button>`}}
  else if(s.type==='guide'){const g=(app.st.guides||[]).find(x=>x.id===s.g);if(g){const n=1+(s.more||[]).length;h+=`<span class="cnm">ガイド${n>1?` ${n}本`:''}</span>`+swF('gd.w',+g.w>0?g.w:E.wpx('wGd',1)/E.wUF())+'<i class="sep"></i><button class="cbt" data-a="del">削除</button>'}}
  else if(s.type==='line'&&piece(s.p)){const P=piece(s.p),L=(P.lines||[]).find(l=>l.id===s.l);if(L)h+=`<span class="cnm">内部線</span>`+swF('line.w',+L.w>0?L.w:E.wpx('wIl',E.lineWpx()/1.2)/E.wUF())+'<i class="sep"></i><button class="cbt" data-a="del">削除</button>'}
  else if(s.type==='seam'){h+=`<span class="cnm">縫い合わせ</span><button class="cbt" data-a="del">削除</button>`}
  else h+=`<span class="cnm dim">未選択</span>`;
  if(el.dataset.h!==h){el.dataset.h=h;el.innerHTML=h}}
function wireCbar(){const el=$('#cbar');if(!el||el.dataset.w)return;el.dataset.w=1;
  el.addEventListener('change',e=>{const k=e.target.dataset.k;if(k&&k.startsWith('memo.')){const app=A(),T=(app.st.texts||[]).find(x=>x.id===app.sel.t);if(!T)return;const f=k.slice(5),v=e.target.value,PT=PS.text.PT;app.apply(()=>{if(f==='pt'){const n=+v;if(!(n>0))return false;T.s=n*PT}else if(f==='c')T.c=v;else if(f==='sc')T.sc=v;else if(f==='op'){const o=Math.max(0,Math.min(100,+v||0));if(o>=100)delete T.op;else T.op=o}else if(f==='ff'){if(v.trim())T.ff=v.trim();else delete T.ff;const L=(PS.text.fonts()||{})[T.ff];if(L&&L.length)T.fst=L.find(x=>/^(regular|roman|book|w3|medium)$/i.test(x))||L[0];else delete T.fst}return true});PS.text.remember(T);return}A().onPanel(e,true)});el.addEventListener('keydown',e=>{if(!e.target.matches('input'))return;if(e.key==='Enter'){e.target.blur()}e.stopPropagation()});
  el.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,app=A(),s=app.sel;
    if(a==='del'){document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'Delete',code:'Delete',bubbles:true}));return}
    if((a==='txal'||a==='txol')&&s.type==='text'){const T=(app.st.texts||[]).find(x=>x.id===s.t);if(T){if(a==='txal')PS.text.align(T,b.dataset.v);else PS.text.outline(T)}return}
    if(a==='mirror'||a==='flipv'){app.run&&app.run(a);return}
    if(a==='dup'){document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'d',code:'KeyD',metaKey:true,ctrlKey:true,bubbles:true}));return}
    if(a==='join'){app.joinPieces&&app.joinPieces();return}if(a.startsWith('pf-')){app.pathfinder&&app.pathfinder(a.slice(3));return}
    if(a.startsWith('ra-')){const Gg=G(),P=piece(s.p);if(!P)return;if(P.locked){X().toast('ロックされたパーツです');return}
      if(a==='ra-piece'){const ends=new Set();for(const m of app.st.seams)for(const sd of [m.a,m.b])for(const q of Gg.parts(sd))if(q.p===P.id&&q.from){ends.add(q.from);ends.add(q.to)}let k=0;app.apply(()=>{k=Gg.rightAngleAll(P,ends.size?ends:null);return k>0});X().toast(k?`${k} か所の角を直角処理しました`:'直角処理が必要な角はありません');return}
      let w='';app.apply(()=>{w=Gg.rightAngle(P,s.i,a==='ra-auto'?null:a.slice(3));return true});X().toast(w==='in'?'前の辺がこの角に直角に入るように整えました':'次の辺がこの角から直角に出ます');return}
    if(a.startsWith('seg-pv-')){app.opt.segPivot=a.slice(7);el.dataset.h='';cbar();return}
    if(a.startsWith('seg-')&&s.type==='edge'){const P=piece(s.p),Gg=G();if(!P)return;if(P.locked){X().toast('ロックされたパーツは編集できません');return}
      const ok=app.apply(()=>{const i=s.i;if(a==='seg-smooth')return Gg.segSmooth(P,i);if(a==='seg-flip')return Gg.segFlip(P,i);
        if(a==='seg-h'||a==='seg-v'){const g=Gg.segAng(P,i),t=a==='seg-h'?(Math.abs(g)>90?180:0):(g<0?-90:90);return Gg.segRotate(P,i,t,app.opt.segPivot||'a')}
        if(a==='seg-div'){const N=app.opt.segDiv||2;return Gg.segDivide(P,i,N)}return false});
      if(a==='seg-flip'&&!Gg.curve(...Gg.segEnds(P,s.i)))X().toast('直線の辺です（カーブだけ反転できます）');return}
    app.panelAct(a)})}

/* ---------- レイヤーパネル（イラレ式：レイヤー ▸ サブレイヤー ▸ グループ ▸ パス。パーツも線も同じ1行のパス） ---------- */
const LCN=[['#4f8bff','ライトブルー'],['#ff5b5b','レッド'],['#3ccf7a','グリーン'],['#2f5bff','ブルー'],['#ffd23f','イエロー'],['#ff4fd8','マゼンタ'],['#22d3e6','シアン'],['#a5a5a5','グレー'],['#3a3f4a','ブラック'],['#ff8a1f','オレンジ'],['#1f8a4c','ダークグリーン'],['#14a3a3','ティール'],['#d2b48c','タン'],['#8b5a2b','ブラウン'],['#8f5bff','バイオレット'],['#e0b000','ゴールド'],['#1e3a8a','ダークブルー'],['#ff9ec7','ピンク'],['#c3a6ff','ラベンダー'],['#b5482e','ブリックレッド'],['#7d8f2a','オリーブグリーン'],['#ffc8a0','ピーチ'],['#8a1f3d','バーガンディ'],['#7ed321','グラスグリーン'],['#c99a2e','オーカー'],['#7b2fbf','パープル'],['#d5d8de','ライトグレー'],['#00b894','ミント'],['#ff6f61','コーラル'],['#5f7fa0','スレート']];
const LC=LCN.map(x=>x[0]);
/* レイヤーの中身は閉じた状態が標準（イラレと同じ）。開け閉めは覚えておく */const lyOpen=new Set((()=>{try{const v=JSON.parse(localStorage.getItem('ps2.lyOpen2')||'[]');return Array.isArray(v)?v.filter(x=>x!=='*'):[]}catch(e){return[]}})());let lyOpenK='';const saveOpen=()=>{const k=JSON.stringify([...lyOpen]);if(k!==lyOpenK){lyOpenK=k;try{localStorage.setItem('ps2.lyOpen2',k)}catch(e){}}};let lyActive=null,altNow=false;addEventListener('keydown',e=>{if(e.key==='Alt')altNow=true},true);addEventListener('keyup',e=>{if(e.key==='Alt')altNow=false},true);addEventListener('blur',()=>{altNow=false});/* ガイドの入っているレイヤー（無ければ一番上のレイヤー）：イラレと同じくガイドもレイヤーの中のオブジェクト */const gLy=g=>{const L=A().st.layers||[];return L.find(x=>x.id===g.lyr)?g.lyr:(L.find(x=>x.id===lyActive)||L[0]||{}).id};PS.gLy=gLy;PS.lyActive=()=>lyActive;
/* 内部線・内部図形のレイヤー（無ければ親パーツのレイヤー） */const kLy=(P,it)=>{const st=A().st;return it&&it.lyr&&(st.layers||[]).some(L=>L.id===it.lyr)?it.lyr:P.lyr};PS.kLy=kLy;
/* イラレと同じ：行のハイライト（クリック・Shift・⌘）は選択とは別。選択は右の丸 */
/* 行の目印（data-k）：L レイヤー／G グループ／P パーツ／K 内部線・内部図形（パーツ|種類|id）／D ガイド／T 文字 */
const lyHi=new Set();let hiAnchor=null;/* 最後にクリックした行（Delete キーで消す物）。ほかの所を押すか、選んでいる物が変わったら無効 */let lyDel=null;const markDel=()=>{lyDel=lyHi.size?{keys:[...lyHi],sel:JSON.stringify(A().sel)}:null};
const delHi=()=>{const d=lyDel;lyDel=null;if(!d||d.sel!==JSON.stringify(A().sel))return false;const keys=d.keys.filter(k=>k[0]==='L'?lyOf(k.slice(1)):objsOf(k).length);if(!keys.length)return false;delKeys(keys);return true};
const rowK=r=>r.dataset.k||'';
function applyHi(el){el.querySelectorAll('.lyr').forEach(r=>r.classList.toggle('hi',lyHi.has(rowK(r))))}
/* 入れ子のグループ（グループの中のグループ）：Q がグループ g（とその中のグループ）に入っているか */
const inG=(Q,g)=>{const GP=A().st.grpPar||{};let x=Q.grp,k=0;while(x&&k++<30){if(x===g)return true;x=GP[x]}return false};
const lyOf=id=>(A().st.layers||[]).find(L=>L.id===id);
const gdOf=id=>(A().st.guides||[]).find(g=>g.id===id),txOf=id=>(A().st.texts||[]).find(T=>T.id===id);
/* 文字の入っているレイヤー（無ければ付いているパーツのレイヤー、それも無ければ今のレイヤー） */
const tLy=T=>{if(lyOf(T.lyr))return T.lyr;const P=T.p&&piece(T.p);return P&&lyOf(P.lyr)?P.lyr:lyOf(lyActive)?lyActive:((A().st.layers||[])[0]||{}).id};
/* レイヤーと、その中のサブレイヤー全部／その親全部 */
function lyTree(id){const S=new Set([id]);let grow=true;while(grow){grow=false;for(const L of A().st.layers)if(L.parent&&S.has(L.parent)&&!S.has(L.id)){S.add(L.id);grow=true}}return S}
function lyUp(id){const out=[];let L=lyOf(id),k=0;while(L&&L.parent&&k++<30){L=lyOf(L.parent);if(L)out.push(L)}return out}
/* 自分か親のレイヤーが k（hidden／locked）ならそのレイヤーを返す。テンプレートはロック扱い */
const lyOff=(id,k)=>[lyOf(id),...lyUp(id)].find(L=>L&&(L[k]||(k==='locked'&&L.template)))||null;
/* レイヤーの重なり（手前→奥）：パネルで上に見える順。サブレイヤーは親レイヤーの中身より上 */
function lyOrder(st){const out=[],rec=(L,d)=>{if(d<30)for(const S of st.layers)if(S.parent===L.id)rec(S,d+1);out.push(L.id)};for(const L of st.layers)if(!L.parent)rec(L,0);for(const L of st.layers)if(!out.includes(L.id))out.push(L.id);return out}

/* ---------- 重ね順：全部の物を奥→手前の1列に並べる ----------
   パーツは st.pieces の番号、ガイド・文字・独立させた内部線は z（番号のあいだの小数）。
   z の無い内部線は自分のパーツのすぐ上に付いている（ex に入れた id だけ、または ex===true で全部を1つずつの物として出す） */
function zList(st,ex){const a=[];
  st.pieces.forEach((P,i)=>{a.push({t:'P',o:P,z:i,ly:P.lyr});
    for(const S of P.shapes||[])if(ex===true)a.push({t:'K',sh:1,o:S,P,z:i+.4,ly:kLy(P,S)});
    for(const L of P.lines||[])if(L.z!=null||ex===true||(ex&&ex.has(L.id)))a.push({t:'K',o:L,P,z:L.z!=null?L.z:i+.5,ly:kLy(P,L)})});
  for(const g of st.guides||[])a.push({t:'D',o:g,z:PS.editor&&PS.editor.gZ?PS.editor.gZ(g):1e5,ly:gLy(g)});
  (st.texts||[]).forEach((T,i)=>a.push({t:'T',o:T,z:T.z??2e5+i,ly:tLy(T)}));
  a.forEach((x,i)=>x.i=i);return a.sort((p,q)=>p.z-q.z||p.i-q.i)}
/* 並べた1列を書き戻す：パーツの並びと、あいだの物の z */
function zWrite(st,a){const pcs=[];let gap=[];const flush=()=>{const n=gap.length,b=pcs.length-1;gap.forEach((x,k)=>{x.o.z=+(b+(k+1)/(n+1)).toFixed(6)});gap=[]};
  for(const x of a){if(x.sh)continue;if(x.t==='P'){flush();pcs.push(x.o)}else gap.push(x)}flush();st.pieces.splice(0,st.pieces.length,...pcs);A().__zw=1}
const byLayer=(st,a)=>{const o=lyOrder(st);return a.map((x,i)=>({x,i,l:o.indexOf(x.ly)})).sort((p,q)=>q.l-p.l||p.i-q.i).map(o2=>o2.x)};
/* 上のレイヤーほど手前になるように並べ直す（同じレイヤーの中の順番はそのまま） */
function sortByLayer(st){zWrite(st,byLayer(st,zList(st).filter(x=>x.t==='P'||x.o.z!=null)))}
/* パーツが増えたり消えたりして番号がずれたとき、あいだの物（z）を元の位置に合わせ直す。重ね順を自分で書いた操作のあとは何もしない */
function zFix(snap){const app=A(),st=app.st;if(app.__zw){app.__zw=0;return}const zs=[];for(const P of st.pieces)for(const L of P.lines||[])if(L.z!=null)zs.push(L);for(const o of [...(st.guides||[]),...(st.texts||[])])if(o.z!=null)zs.push(o);if(!zs.length||typeof snap!=='string')return;
  const b=JSON.parse(snap),i0=b.pieces.map(P=>P.id),i1=st.pieces.map(P=>P.id);if(i0.join()===i1.join())return;const z0=new Map();for(const P of b.pieces)for(const L of P.lines||[])if(L.z!=null)z0.set(L.id,L.z);for(const o of [...(b.guides||[]),...(b.texts||[])])if(o.z!=null)z0.set(o.id,o.z);
  const by=new Map();for(const o of zs.sort((p,q)=>p.z-q.z)){if(z0.get(o.id)!==o.z)continue;let k=Math.floor(o.z);while(k>=0&&!i1.includes(i0[k]))k--;const n=k<0?-1:i1.indexOf(i0[k]);if(!by.has(n))by.set(n,[]);by.get(n).push(o)}
  for(const [n,L] of by)L.forEach((o,k)=>{o.z=+(n+(k+1)/(L.length+1)).toFixed(6)})}

/* ---------- 行の中身 ---------- */
const kKey=(P,t,id)=>'K'+P.id+'|'+t+'|'+id;
const emptyM=()=>({P:[],K:[],D:[],T:[]});
function itemsOf(k){const st=A().st,M=emptyM(),t=k[0],id=k.slice(1);
  if(t==='P'){if(piece(id))M.P.push(id)}else if(t==='D'){if(gdOf(id))M.D.push(id)}else if(t==='T'){if(txOf(id))M.T.push(id)}
  else if(t==='K'){const[p,kt,kid]=id.split('|'),Q=piece(p);if(Q)for(const it of kidItems(Q,kt,kid))M.K.push({p,t:kt==='line'?'line':'shape',id:it.id})}
  else if(t==='G')M.P=st.pieces.filter(Q=>inG(Q,id)).map(Q=>Q.id);
  else if(t==='L'){const S=lyTree(id);for(const Q of st.pieces){if(S.has(Q.lyr))M.P.push(Q.id);for(const [t2,ar] of [['line',Q.lines],['shape',Q.shapes]])for(const it of ar||[])if(S.has(kLy(Q,it))&&!S.has(Q.lyr))M.K.push({p:Q.id,t:t2,id:it.id})}
    for(const g of st.guides||[])if(S.has(gLy(g)))M.D.push(g.id);for(const T of st.texts||[])if(S.has(tLy(T)))M.T.push(T.id)}
  return M}
const joinM=L=>{const M=emptyM();for(const m of L){for(const k of 'PDT')for(const x of m[k]||[])if(!M[k].includes(x))M[k].push(x);for(const x of m.K||[])if(!M.K.some(y=>y.id===x.id))M.K.push(x)}return M};
const cntM=M=>M.P.length+M.K.length+M.D.length+(M.T||[]).length;
const kidOf=k=>{const Q=piece(k.p);return Q&&((k.t==='line'?Q.lines:Q.shapes)||[]).find(x=>x.id===k.id)};
/* 選べる物だけ残す（隠した物・ロックした物は、イラレと同じく選べない） */
function okM(M,noG){const app=A(),ok=(o,ly)=>o&&!o.hidden&&!o.locked&&!lyOff(ly,'hidden')&&!lyOff(ly,'locked');
  return{P:M.P.filter(id=>{const P=piece(id);return ok(P,P&&P.lyr)}),K:M.K.filter(k=>{const Q=piece(k.p),it=kidOf(k),ly=it&&kLy(Q,it);return ok(it,ly)&&(ly!==Q.lyr||!Q.hidden&&!Q.locked)}),
    D:!noG&&app.opt.glock?[]:M.D.filter(id=>{const g=gdOf(id);return g&&ok(g,gLy(g))}),T:(M.T||[]).filter(id=>{const T=txOf(id);return T&&ok(T,tLy(T))})}}
const selM=()=>PS.editor&&PS.editor.mixGet?PS.editor.mixGet(A().sel):emptyM();
const setSel=M=>A().select(cntM(M)?PS.editor.mixMake(M):{type:null});
/* 隠した・ロックした・消した物は選択から外す（イラレと同じ） */
function prune(){const app=A(),s=app.sel;if(!s||!s.type)return;if(s.type==='point'||s.type==='edge'){const P=piece(s.p);if(!P||!cntM(okM({...emptyM(),P:[s.p]},1)))app.select({type:null});return}if(!['piece','line','ishape','guide','text'].includes(s.type))return;const M=selM(),N=okM(M,1);if(cntM(N)!==cntM(M))setSel(N)}
/* 名前 */
const kLabel=(Q,kt,kid)=>{const its=kidItems(Q,kt,kid),it=its[0]||{};return it.name||(kt==='line'?(its.length>1?`内部線（${its.length}本）`:'内部線'):({rect:'内部長方形',ell:'内部楕円'}[it.k]||'内部図形'))};
const gLabel=g=>g.name||'<ガイド>'+({h:'（水平）',v:'（垂直）',a:'（斜め）'}[g.k]||'');
const tLabel=T=>T.name||String(T.t||'').split('\n')[0].slice(0,40)||'<文字>';
const pLabel=P=>P.kind==='line'&&/^(線|内部線( ?\d+)?|パス ?\d+)$/.test(P.name)?'内部線':P.name;
function nameOf(k){const id=k.slice(1);switch(k[0]){case'L':return(lyOf(id)||{}).name||'';case'P':{const P=piece(id);return P?pLabel(P):''}case'G':return(A().st.grpNames||{})[id]||'<グループ>';case'D':{const g=gdOf(id);return g?gLabel(g):''}case'T':{const T=txOf(id);return T?tLabel(T):''}case'K':{const[p,t,kid]=id.split('|'),Q=piece(p);return Q?kLabel(Q,t,kid):''}}return''}
function setName(k,v){const st=A().st,id=k.slice(1),put=o=>{if(v)o.name=v;else delete o.name};switch(k[0]){case'L':if(v)lyOf(id).name=v;break;case'P':if(v)piece(id).name=v;break;case'G':st.grpNames=st.grpNames||{};if(v)st.grpNames[id]=v;else delete st.grpNames[id];break;case'D':put(gdOf(id));break;case'T':put(txOf(id));break;case'K':{const[p,t,kid]=id.split('|');for(const it of kidItems(piece(p),t,kid))put(it)}}}
/* 行の入っているレイヤー */
function lyOfKey(k){const id=k.slice(1);switch(k[0]){case'L':return id;case'P':return(piece(id)||{}).lyr;case'G':{const Q=A().st.pieces.find(P=>inG(P,id));return Q&&Q.lyr}case'D':{const g=gdOf(id);return g&&gLy(g)}case'T':{const T=txOf(id);return T&&tLy(T)}case'K':{const[p,t,kid]=id.split('|'),Q=piece(p);return Q&&kLy(Q,kidItems(Q,t,kid)[0])}}}
/* 行の実体（目・鍵を付ける相手） */
const objsOf=k=>{if(k[0]==='L')return[lyOf(k.slice(1))].filter(Boolean);const M=itemsOf(k);return[...M.P.map(piece),...M.K.map(kidOf),...M.D.map(gdOf),...M.T.map(txOf)].filter(Boolean)};
const isV=(k,v)=>{const L=objsOf(k);return k[0]==='D'&&v==='locked'&&A().opt.glock?true:L.length>0&&L.every(o=>o[v])};
/* 目・鍵：keys の行をまとめて on／off（1回の取り消しで戻る） */
function setV(keys,v,on){const app=A(),st=app.st,fl=v==='hidden'?'hidL':'lockL';let off=null;keys=keys.filter(k=>{const id=k[0]==='L'?(lyOf(k.slice(1))||{}).parent:lyOfKey(k),O=id&&lyOff(id,v);if(O&&!on){off=O;return false}return true});
  if(!keys.length){if(off)X().toast(`レイヤー「${off.name}」が${v==='hidden'?'非表示':'ロック中'}です。先にレイヤーの${v==='hidden'?'目':'鍵'}を押してください`);return}
  app.apply(()=>{if(v==='locked'&&!on&&app.opt.glock&&keys.some(k=>k[0]==='D')){/* 「ガイドをロック」中に1本だけ鍵を外す：ほかのガイドは1本ずつのロックに置き換える */app.opt.glock=false;X().store.set('opt',app.opt);for(const g of st.guides||[])g.locked=true}
    for(const k of keys){if(k[0]==='L'){const L=lyOf(k.slice(1));if(v==='locked'&&!on&&L.template)delete L.template;setLy(st,L,v,on);if(!on)delete L[fl]}else for(const o of objsOf(k)){if(on)o[v]=true;else delete o[v];delete o[fl]}}return true});
  app.syncIb&&app.syncIb();prune()}
/* 移した先のレイヤーが隠れて／ロックされていれば合わせる。元のレイヤーのせいで隠れて／ロックされていた物は戻す */
function syncMark(o,ly){for(const[v,fl]of[['hidden','hidL'],['locked','lockL']]){const L=lyOff(ly,v),off=L&&L[v];if(off&&!o[v]){o[v]=true;o[fl]=1}else if(!off&&o[fl]){delete o[v];delete o[fl]}}}

/* ---------- 並べ替え・移動・複製・削除 ---------- */
/* keys をレイヤー／グループ／物に分ける（移すグループの中の物、移すレイヤーの中の物は重ねて数えない） */
function splitK(keys){const st=A().st,L=keys.filter(k=>k[0]==='L'&&lyOf(k.slice(1))).map(k=>k.slice(1)).filter((id,i,a)=>!lyUp(id).some(U=>a.includes(U.id))),inL=new Set(L.flatMap(id=>[...lyTree(id)]));
  const rest=keys.filter(k=>k[0]!=='L'&&!inL.has(lyOfKey(k))),GP=st.grpPar||{},upG=g=>{const o=[];let k=0;while((g=GP[g])&&k++<30)o.push(g);return o};
  const Gs=rest.filter(k=>k[0]==='G').map(k=>k.slice(1)).filter((g,i,a)=>!upG(g).some(x=>a.includes(x)));
  const M=joinM(rest.filter(k=>k[0]!=='G').map(itemsOf));M.P=M.P.filter(id=>!Gs.some(g=>inG(piece(id),g)));return{L,G:Gs,...M}}
/* 物を複製する（置き場所はあとで決める）。名前は変えない（イラレと同じ） */
function dupObjs(st,M){const app=A(),uid=G().uid,N={L:[],G:[],...emptyM()},cl=Q=>{const C=app.clonePiece(Q,0,0);for(const l of C.lines||[])delete l.z;st.pieces.push(C);hm[Q.id]=C.id;cs.push(C);return C},hm={},cs=[];
  for(const g of M.G||[]){const map={},GP=st.grpPar||(st.grpPar={}),ng=x=>{if(map[x])return map[x];const n=map[x]=uid('gp');if(st.grpNames&&st.grpNames[x])st.grpNames[n]=st.grpNames[x];if(x!==g&&GP[x])GP[n]=ng(GP[x]);else if(GP[x])GP[n]=GP[x];return n};for(const Q of st.pieces.filter(P=>inG(P,g))){const C=cl(Q);C.grp=ng(Q.grp)}N.G.push(ng(g))}
  for(const id of M.P)N.P.push(cl(piece(id)).id);for(const C of cs)if(C.host&&hm[C.host])C.host=hm[C.host];/* パーツについて行く内部線は、コピーしたパーツのほうについて行く */
  const pm={};for(const k of M.K){const it=kidOf(k),Q=piece(k.p);if(!it)continue;const c=JSON.parse(JSON.stringify(it));c.id=uid(k.t==='line'?'l':'sh');if(c.path)c.path=pm[c.path]||(pm[c.path]=uid('pa'));(k.t==='line'?Q.lines:Q.shapes).push(c);N.K.push({...k,id:c.id})}
  for(const id of M.D){const c=JSON.parse(JSON.stringify(gdOf(id)));c.id=uid('gd');st.guides.push(c);N.D.push(c.id)}
  for(const id of M.T){const c=JSON.parse(JSON.stringify(txOf(id)));c.id=uid('tx');delete c.auto;st.texts.push(c);N.T.push(c.id)}return N}
/* 物を、レイヤー to・グループ grp の中の、ref の行のすぐ上（up）／すぐ下（dn）へ。ref が無ければレイヤーの一番上 */
function reposition(st,M,to,grp,ref,side){const ids=new Set([...M.P,...st.pieces.filter(P=>(M.G||[]).some(g=>inG(P,g))).map(P=>P.id)]),kids=new Set(M.K.map(k=>k.id)),ex=new Set(kids);let R=null,shRef=null;
  if(ref){const t=ref[0];R=new Set(objsOf(ref));if(t==='K'){const[p,kt,kid]=ref.slice(1).split('|'),Q=piece(p);if(kt!=='line'){shRef=kid;R=new Set([Q]);side='up'}else if((Q.lines||[]).some(l=>R.has(l)&&l.z==null))for(const l of Q.lines)ex.add(l.id)}else if(t==='P'&&side==='up'&&!R.has(null))for(const l of piece(ref.slice(1)).lines||[])if(l.z==null)ex.add(l.id)}
  const a=zList(st,ex),mine=x=>x.t==='P'?ids.has(x.o.id):x.t==='K'?kids.has(x.o.id):x.t==='D'?M.D.includes(x.o.id):M.T.includes(x.o.id),me=a.filter(mine),rest=a.filter(x=>!mine(x));
  /* 入れ物を変える */
  for(const g of M.G||[]){st.grpPar=st.grpPar||{};if(grp)st.grpPar[g]=grp;else delete st.grpPar[g]}
  for(const id of ids){const P=piece(id);P.lyr=to;if(M.P.includes(id)){if(grp)P.grp=grp;else delete P.grp}syncMark(P,to)}
  for(const k of M.K){const Q=piece(k.p),it=kidOf(k);if(!it)continue;if(to===Q.lyr)delete it.lyr;else it.lyr=to;syncMark(it,to);if(k.t==='shape'&&shRef&&(Q.shapes||[]).some(s=>s.id===shRef)&&shRef!==k.id){const ar=Q.shapes;ar.splice(ar.indexOf(it),1);ar.splice(ar.findIndex(s=>s.id===shRef)+1,0,it)}}
  for(const id of M.D){const g=gdOf(id);g.lyr=to;syncMark(g,to)}for(const id of M.T){const T=txOf(id);T.lyr=to;syncMark(T,to)}
  for(const x of a)x.ly=x.t==='P'?x.o.lyr:x.t==='K'?kLy(x.P,x.o):x.t==='D'?gLy(x.o):tLy(x.o);
  let at=-1;if(R){const ix=rest.map((x,i)=>R.has(x.o)?i:-1).filter(i=>i>=0);if(ix.length)at=side==='dn'?ix[0]:ix[ix.length-1]+1}
  if(at<0){at=rest.length;for(let i=rest.length-1;i>=0;i--)if(rest[i].ly===to){at=i+1;break}}
  rest.splice(at,0,...me);zWrite(st,byLayer(st,rest))}
/* 内部線・内部図形を別のパーツの中へ（位置は見た目のまま） */
function rehost(st,K,Q){const used=new Set((st.seams||[]).flatMap(m=>JSON.stringify(m).split('"')));let no=0;const out=[];
  for(const k of K){const P=piece(k.p),it=kidOf(k);if(!it)continue;if(P!==Q){if(used.has(it.id)){no++;out.push(k);continue}const key=k.t==='line'?'lines':'shapes',dx=P.ox-Q.ox,dy=P.oy-Q.oy;P[key]=P[key].filter(x=>x!==it);
      if(k.t==='line'){for(const e of['a','b'])if(it[e]){it[e].x+=dx;it[e].y+=dy}for(const q of it.pts||[]){q.x+=dx;q.y+=dy}}else{it.x+=dx;it.y+=dy}(Q[key]||(Q[key]=[])).push(it)}
    delete it.lyr;delete it.z;syncMark(it,Q.lyr);out.push({...k,p:Q.id})}
  if(no)X().toast(`縫い目に使われている内部線 ${no}本は移せません（Alt でコピーできます）`);return out}
/* 落とした所へ移す。tg＝{k:行, side:'up'|'dn'|'in'}、cp＝コピー（Alt） */
function dropKeys(keys,tg,cp,selMove){const app=A(),st=app.st;let M=Array.isArray(keys)?splitK(keys):{L:[],G:[],...keys};const t=tg.k[0],tid=tg.k.slice(1);if(!cp&&!selMove&&tg.side!=='in'&&keys.includes&&keys.includes(tg.k))return false;
  let to=lyOfKey(tg.k),grp=null,ref=null,into=null;const row=tg.row||{};
  if(t==='G'){if(tg.side==='in'){grp=tid;ref=tg.k;tg.side='up'}else{grp=row.gi||null;ref=tg.k}}else if(t==='P'&&tg.side==='in')into=piece(tid);else if(t!=='L'){grp=row.gi||null;ref=tg.k}
  const no=lyOff(M.L.length&&t==='L'&&tg.side!=='in'?(lyOf(tid)||{}).parent:to,'locked');if(no){X().toast(`レイヤー「${no.name}」はロック中なので入れられません`);return false}
  if(!cp&&M.G.some(g=>grp&&(grp===g||(()=>{let x=grp,k=0;while((x=(st.grpPar||{})[x])&&k++<30)if(x===g)return true})())))return false;
  if(!cp&&M.L.some(id=>lyTree(id).has(tid)||lyTree(id).has(to))){if(t==='L'&&M.L.includes(tid))return false;X().toast('自分の中には入れられません');return false}
  if(into&&into.locked){X().toast('移す先のパーツはロックされています');return false}
  const sm=selM(),remap=new Map();let nk=null;
  app.apply(()=>{
    if(M.L.length){let Ls=M.L;if(cp)Ls=Ls.map(id=>dupLayer(id));const mv=Ls.map(lyOf),R=t==='L'?lyOf(tid):null,par=t==='L'?(tg.side==='in'?tid:R.parent||null):to;st.layers=st.layers.filter(L=>!mv.includes(L));for(const L of mv){if(par)L.parent=par;else delete L.parent}
      let at=st.layers.length;if(R&&tg.side!=='in')at=st.layers.indexOf(R)+(tg.side==='dn'?1:0);else if(R){const f=st.layers.findIndex(L=>L.parent===tid);at=f>=0?f:st.layers.indexOf(R)+1}st.layers.splice(at,0,...mv);
      for(const L of mv)for(const[v,fl]of[['hidden','hidL'],['locked','lockL']]){const O=par&&lyOff(par,v),off=O&&O[v];if(off&&!L[v]){setLy(st,L,v,true);L[fl]=1}else if(!off&&L[fl]){delete L[fl];setLy(st,L,v,false)}}
      lyActive=Ls[0];nk=Ls.map(id=>'L'+id)}
    if(cp&&(M.G.length||cntM(M)))M=dupObjs(st,M);else if(!cp){/* グループから外へ出した物・入れた物 */}
    if(M.G.length||cntM(M)){if(into){const K2=rehost(st,M.K,into);M.K.forEach((k,i)=>{if(K2[i])remap.set(k.id,K2[i].p)});M.K=K2;sortByLayer(st)}else reposition(st,M,to,grp,ref,tg.side);if(!M.L.length||cp)lyActive=to}
    else sortByLayer(st);
    if(remap.size&&sm.K.length)app.sel=PS.editor.mixMake({...sm,K:sm.K.map(k=>remap.has(k.id)?{...k,p:remap.get(k.id)}:k)});
    if(cp&&selMove)app.sel=PS.editor.mixMake(M);return true});
  if(!selMove){lyHi.clear();for(const k of nk||[])lyHi.add(k);for(const g of M.G)lyHi.add('G'+g);for(const id of M.P)lyHi.add('P'+id);for(const id of M.D)lyHi.add('D'+id);for(const id of M.T)lyHi.add('T'+id);for(const k of M.K){const Q=piece(k.p),it=kidOf(k);if(Q&&it){const f=it.path&&k.t==='line'?Q.lines.find(l=>l.path===it.path):it;lyHi.add(kKey(Q,k.t==='line'?'line':'ishape',f.id))}}}
  prune();return true}
function dupLayer(id){const app=A(),st=app.st,src=lyOf(id),nid=dupLy(app,st,src,st.layers.indexOf(src),src.parent||null),N=lyOf(nid);N.name=src.name+' のコピー';return nid}
/* 行を複製（パネルメニュー・新規レイヤーのボタンへドラッグ） */
function dupKeys(keys){const app=A(),st=app.st,M=splitK(keys);if(!M.L.length&&!M.G.length&&!cntM(M))return;let last=null;const hi=[];
  app.apply(()=>{for(const id of M.L){last=dupLayer(id);hi.push('L'+last)}
    const one=(m,ref,ly,grp)=>{const N=dupObjs(st,{L:[],G:[],...emptyM(),...m});reposition(st,N,ly,grp,ref,'up');return N};
    for(const g of M.G)hi.push('G'+one({G:[g]},'G'+g,lyOfKey('G'+g),(st.grpPar||{})[g]||null).G[0]);for(const id of M.P)hi.push('P'+one({P:[id]},'P'+id,piece(id).lyr,piece(id).grp||null).P[0]);
    for(const id of M.D)hi.push('D'+one({D:[id]},'D'+id,gLy(gdOf(id)),null).D[0]);for(const id of M.T)hi.push('T'+one({T:[id]},'T'+id,tLy(txOf(id)),null).T[0]);
    if(M.K.length)for(const k of dupObjs(st,{G:[],...emptyM(),K:M.K}).K){const it=kidOf(k);if(it.z!=null)it.z+=1e-6}sortByLayer(st);return true});
  if(last)lyActive=last;lyHi.clear();for(const k of hi)lyHi.add(k)}
/* 行を削除（レイヤーは中身とサブレイヤーごと）。sure＝確認しない（ゴミ箱へドラッグしたとき。イラレと同じ） */
async function delKeys(keys,sure){const app=A(),st=app.st,M=splitK(keys),gone=new Set(M.L.flatMap(id=>[...lyTree(id)]));if(!gone.size&&!M.G.length&&!cntM(M))return;
  if(st.layers.length-gone.size<1){X().toast('最後のレイヤーは削除できません');return}const all=joinM([M,...M.L.map(id=>itemsOf('L'+id)),...M.G.map(g=>itemsOf('G'+g))]);
  if(!sure&&gone.size&&cntM(all)&&!await ask(M.L.length>1?'選んだレイヤーには中身があります。削除しますか？':`「${nameOf('L'+M.L[0])}」には中身があります。削除しますか？`))return;
  const pi=new Set(all.P),ki=new Set(all.K.map(k=>k.id)),gi=new Set(all.D),ti=new Set(all.T),ix=st.layers.findIndex(L=>gone.has(L.id));
  app.apply(()=>{st.layers=st.layers.filter(L=>!gone.has(L.id));st.pieces=st.pieces.filter(P=>!pi.has(P.id));for(const P of st.pieces){if(P.lines)P.lines=P.lines.filter(x=>!ki.has(x.id));if(P.shapes)P.shapes=P.shapes.filter(x=>!ki.has(x.id))}
    st.seams=st.seams.filter(m=>![m.a,m.b].some(x=>G().parts(x).some(q=>pi.has(q.p)||q.line&&ki.has(q.line))));st.guides=(st.guides||[]).filter(g=>!gi.has(g.id));if(st.texts)st.texts=st.texts.filter(T=>!ti.has(T.id));const s=app.sel;if(s&&s.type&&(['point','edge','seam'].includes(s.type)?pi.has(s.p)||s.type==='seam':cntM(okM(selM(),1))!==cntM(selM())))app.sel=cntM(okM(selM(),1))&&s.type!=='seam'?PS.editor.mixMake(okM(selM(),1)):{type:null};return true});
  if(gone.has(lyActive))lyActive=(st.layers[Math.min(Math.max(0,ix),st.layers.length-1)]||{}).id;lyHi.clear();relayer();X().toast(gone.size?`レイヤーを削除しました${cntM(all)?`（中身 ${cntM(all)}個も）`:''}。⌘Zで戻す`:`${cntM(all)}個を削除しました。⌘Zで戻す`)}
function relayer(){for(const s of['#layers','#seamsTab']){const el=$(s);if(el)el.dataset.h=''}layers()}
/* はい／いいえ の確認 */
function ask(msg){return new Promise(res=>{const d=document.createElement('div');d.className='dlg';d.innerHTML=`<form><p style="margin:0 0 14px;line-height:1.6;max-width:360px">${esc(msg)}</p><div class="btns" style="justify-content:flex-end"><button type="button" class="btn" data-x>いいえ</button><button class="btn primary">はい</button></div></form>`;document.body.appendChild(d);const f=v=>{d.remove();res(v)};d.querySelector('[data-x]').onclick=()=>f(false);d.querySelector('form').onsubmit=e=>{e.preventDefault();f(true)};d.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')f(false)});d.querySelector('.primary').focus()})}
/* 新規レイヤー：いまのレイヤーのすぐ上に（イラレと同じ）。sub＝いまのレイヤーの中に、top＝一番上に、opt＝先にオプションを出す（キャンセルなら作らない） */
function newLayer(o){o=o||{};const app=A(),st=app.st,cur=lyOf(lyActive)||st.layers[0],id=G().uid('ly'),n=st.layers.length+1;const used=st.layers.map(L=>L.color),L={id,name:o.sub?'サブレイヤー '+(st.layers.filter(x=>x.parent===cur.id).length+1):'レイヤー '+n,color:o.sub?cur.color:(LC.find(c=>!used.includes(c))||LC[(n-1)%LC.length])};
  if(o.sub)L.parent=cur.id;else if(!o.top&&cur.parent)L.parent=cur.parent;
  const put=()=>{const f=st.layers.findIndex(x=>x.parent===cur.id),i=st.layers.indexOf(cur);st.layers.splice(o.top?0:o.sub?(f>=0?f:i+1):i,0,L);if(o.fill)o.fill(L);return true},done=()=>{lyActive=id;if(o.sub)lyOpen.add(cur.id);lyHi.clear();lyHi.add('L'+id);relayer()};
  if(o.opt)layerOpts(L,()=>{put();done()});else{app.apply(put);done()}}
/* 選んでいる物の行を開いて見せる（イラレの「オブジェクトの位置」） */
function locate(){const st=A().st,s=A().sel,M=selM(),el=$('#layers');if(['point','edge'].includes(s.type)&&s.p)M.P=[s.p];const keys=[...M.P.map(i=>'P'+i),...M.K.map(k=>{const Q=piece(k.p),it=kidOf(k),f=it.path?Q.lines.find(l=>l.path===it.path):it;return kKey(Q,k.t==='line'?'line':'ishape',f.id)}),...M.D.map(i=>'D'+i),...M.T.map(i=>'T'+i)];if(!keys.length){X().toast('何も選んでいません');return}
  for(const k of keys){const ly=lyOfKey(k);lyOpen.add(ly);for(const U of lyUp(ly))lyOpen.add(U.id);const Q=k[0]==='P'?piece(k.slice(1)):k[0]==='K'?piece(k.slice(1).split('|')[0]):null;let g=Q&&Q.grp,n=0;while(g&&n++<30){lyOpen.add(g);g=(st.grpPar||{})[g]}}
  lyActive=lyOfKey(keys[0]);lyHi.clear();for(const k of keys)lyHi.add(k);hiAnchor=keys[0];relayer();const r=[...el.querySelectorAll('.lyr')].find(x=>rowK(x)===keys[0]);if(r)r.scrollIntoView({block:'center'})}
function ensureLayers(st){if(!st.layers||!st.layers.length)st.layers=[{id:'ly1',name:'レイヤー 1',color:LC[0]}];const ids=st.layers.map(L=>L.id);for(const L of st.layers)if(L.parent&&!ids.includes(L.parent))delete L.parent;if(!lyActive||!ids.includes(lyActive))lyActive=ids[0];let nw=false;for(const P of st.pieces)if(!P.lyr||!ids.includes(P.lyr)){P.lyr=lyActive;nw=true}/* 新しく描いた物は、いまのレイヤーの一番手前（上のレイヤーより奥）に入る */if(nw&&st.layers.length>1){const a=st.pieces.map(P=>P.id).join();sortByLayer(st);A().__zw=0;if(a!==st.pieces.map(P=>P.id).join())setTimeout(()=>PS.editor&&PS.editor.render(),0)}/* ガイドも入っているレイヤーを決めて書き込む（決めずにおくと、新しいレイヤーを作ったときにそちらへ勝手に移って見える） */for(const g of st.guides||[])if(!g.lyr||!ids.includes(g.lyr))g.lyr=lyActive;for(const T of st.texts||[])if(!T.lyr||!ids.includes(T.lyr))T.lyr=tLy(T);return st.layers}
/* レイヤーの入っていないパーツ・ガイドを、いまのレイヤーに固定する。新規レイヤーを作ったり選び替えたりする前に呼ぶ（パネルを閉じていた間に作った物が、新しいレイヤーへ勝手に移らないように） */function pinLy(){const st=A()&&A().st;if(st&&st.pieces)try{ensureLayers(st)}catch(e){}}
/* 重ね順：上のレイヤーほど前面（st.pieces は後ろ→前の順） */
/* 内部線（同じパスの線はまとめて）・内部図形の実体 */
function kidItems(P,t,id){if(t==='line'){const L=P.lines||[],o=L.find(x=>x.id===id);return o&&o.path?L.filter(x=>x.path===o.path):o?[o]:[]}return(P.shapes||[]).filter(x=>x.id===id)}
/* 同じ辺を2回縫っている縫製の警告（服が落ちたり、ねじれたりする原因） */
let dupKey='',dupL=[];function dupWarn(st){const app=A();if(!app.dupSeams)return'';const k=JSON.stringify(st.seams)+st.pieces.length;if(k!==dupKey){dupKey=k;try{dupL=app.dupSeams()}catch(e){dupL=[]}}if(!dupL.length)return'';
  const nums=dupL.map(([a,b])=>`${st.seams.indexOf(a)+1}と${st.seams.indexOf(b)+1}`).join('、');return `<div class="lydup">⚠ 同じ辺を2回縫っています（${nums}）。服が落ちたり、ねじれたりします。<button class="btn sm" data-dupfix="1">古い方を消して直す</button></div>`}
function sLen(st,x){try{return G().parts(x).reduce((t,q)=>{const P=st.pieces.find(p=>p.id===q.p),sp=P&&G().sidePts(P,q);return t+(sp?G().polyLen(sp):0)},0)}catch(e){return 0}}
/* 2Dで選び直したら、行のハイライトを消して、選んだ物のレイヤーを今のレイヤーにする（イラレと同じ） */
function trackSel(){const app=A(),s=app&&app.sel;if(!app||!app.st||!s)return;const sk=JSON.stringify([s.type,s.p,s.l,s.s,s.multi,s.more,s.xtra,s.gx,s.g,s.t,s.tx]);if(layers.__sk!==undefined&&sk!==layers.__sk&&!window.__lyPress){lyHi.clear();const M=selM(),k=M.K[0],Q=k?piece(k.p):null,it=k&&kidOf(k),ly=M.P.length?(piece(M.P[0])||{}).lyr:it?kLy(Q,it):M.D.length?(gdOf(M.D[0])||{}).lyr:M.T.length?(txOf(M.T[0])||{}).lyr:s.p?(piece(s.p)||{}).lyr:null;if(ly&&lyOf(ly)){lyActive=ly;lyHi.add('L'+ly);hiAnchor='L'+ly}}layers.__sk=sk}
function layers(){saveOpen();trackSel();if(PS.dockDraw&&!layers.__in){layers.__in=1;try{PS.dockDraw()}finally{layers.__in=0}}const el=$('#layers'),sT=$('#seamsTab');if(!el||el.dataset.ren||(sT&&sT.dataset.ren)||(el.hidden&&(!sT||sT.hidden)))return;const app=A(),st=app.st;if(!st)return;const s=app.sel,sel=s.type==='piece'?[s.p,...(s.multi||[])]:['point','edge'].includes(s.type)&&s.p?[s.p,...(s.more||[]).map(m=>m.p)]:[],/* 内部線・内部図形を選んでいるときはパーツは選ばない（イラレと同じ）。レイヤーの印だけ付ける */inSel=[...sel,...(s.p&&!sel.includes(s.p)?[s.p]:[]),...(s.xtra||[]).map(m=>m.p)];
  const LYS=ensureLayers(st);const SC=['#ff6b5b','#ffb84d','#5bc0ff','#7ddc7a','#c58bff','#ff7ac8','#4de0c8','#f2e35b'];const nm=id=>{const P=piece(id);return P?P.name:'?'};
  const car=(k,open)=>`<button class="lyc lyar${open?' open':''}" data-tg="${k}" title="${open?'中身をたたむ':'中身をひらく'}（Alt+クリックで全部）"><svg viewBox="0 0 10 10" width="10" height="10"><path d="M3.2 1.8L6.6 5L3.2 8.2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
  const eye=(h,t)=>`<button class="lyb" data-v="hide" title="${h?'表示する':'隠す'}${t||''}">${h?'':svg('eye')}</button>`,lk=(l,t)=>`<button class="lyb${l?' act':''}" data-v="lock" title="${l?'ロック解除':'ロック'}${t||''}">${l?svg('lock'):''}</button>`;
  const tgt=(m,c,k)=>`<span class="lytg${m==='all'?' on':''}" data-tgt="1" title="クリックで${k[0]==='L'?'このレイヤーの中身を全部':'これを'}選択（Shiftで追加・解除）"></span><span class="lysq${m?' on':''}${m==='part'?' pt':''}" data-sq="1" title="ドラッグで別のレイヤーへ移動（Altでコピー）" style="--lc:${c}"></span>`;
  const thumb=list=>{const pts=[];for(const P of list)for(const q of P.pts)pts.push([q.x+P.ox,q.y+P.oy]);if(!pts.length)return'<span class="lyth"></span>';const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),x0=Math.min(...xs),y0=Math.min(...ys),w=Math.max(...xs)-x0||1,hh=Math.max(...ys)-y0||1,k=16/Math.max(w,hh);
    return`<span class="lyth"><svg viewBox="-2 -2 20 20">${list.slice(0,12).map(P=>`<${P.kind==='line'&&P.open?'polyline':'polygon'} points="${P.pts.map(q=>`${((q.x+P.ox-x0)*k+(16-w*k)/2).toFixed(1)},${((q.y+P.oy-y0)*k+(16-hh*k)/2).toFixed(1)}`).join(' ')}" fill="${P.kind==='line'?'none':esc(P.color||'#888')}" fill-opacity=".55" stroke="${P.kind==='line'?esc(P.stroke||'#ddd'):'#ddd'}" stroke-width="${P.kind==='line'?1:.6}"/>`).join('')}</svg></span>`};
  let h=`<div class="lyh"><span>レイヤー</span><span class="lyhb"><button class="lyb" data-lm="1" title="パネルメニュー">${svg('menu')}</button></span></div><ul class="lyl lyrs-${X().store.get('lyRow','m')}">`;
  /* サブレイヤー（イラレと同じ入れ子）：L.parent が親レイヤー */
  const kidsOf=id=>LYS.filter(L=>(L.parent||null)===id);
  /* マウスを乗せると名前と中身の情報を出す（レイヤー：数・状態／パーツ：大きさ・面積・縫い代・縫製の数） */
  const lyTip=(L,ps,subs)=>{const nf=ps.filter(P=>P.kind!=='line').length,nl=ps.length-nf;return [`レイヤー「${L.name}」`,`パーツ ${nf} 枚・線 ${nl} 本${subs.length?`・サブレイヤー ${subs.length}`:''}`,[L.hidden?'非表示':'表示中',L.locked||L.template?'ロック中':'',L.template?'テンプレート':''].filter(Boolean).join('・'),'ダブルクリックでレイヤーオプション'].join('\n')};
  const pTip=P=>{try{const G=PS.G,b=G.bbox(G.flat(P.pts)),isL=P.kind==='line',ar=!isL&&!P.open?Math.abs(G.area(G.fl?G.fl(P):P.pts)):0,ns=(st.seams||[]).filter(m=>[m.a,m.b].some(x=>G.parts(x).some(q=>q.p===P.id))).length,L=LYS.find(x=>x.id===P.lyr);
    return [`${isL?'内部線':'パーツ'}「${P.name}」`,`幅 ${b.w.toFixed(1)} × 高さ ${b.h.toFixed(1)} cm${ar?`・面積 ${(ar/1e4).toFixed(3)} ㎡`:''}`,isL?`点 ${P.pts.length} 個${P.open?'（開いたパス）':'（閉じたパス）'}`:`縫い代 ${(+(P.sa??1)).toFixed(1)} cm・縫製 ${ns} 本${P.qty>1?`・${P.qty} 枚`:''}`,`レイヤー：${L?L.name:'-'}${P.hidden?'・非表示':''}${P.locked?'・ロック中':''}`,'ダブルクリックで名前を変える'].join('\n')}catch(e){return P.name}};
  const cur=['point','edge'].includes(s.type)?{P:inSel,K:[],D:[],T:[]}:selM(),CP=new Set(['point','edge'].includes(s.type)?inSel:cur.P),CK=new Set(cur.K.map(k=>k.id)),CD=new Set(cur.D),CT=new Set(cur.T||[]);{const F=s.type==='line'&&s.p&&piece(s.p);if(F)for(const it of kidItems(F,'line',s.l))CK.add(it.id)}
  const hitN=M=>M.P.filter(i=>CP.has(i)).length+M.K.filter(k=>CK.has(k.id)||(CP.has(k.p)&&(it=>it&&kLy(piece(k.p),it)===piece(k.p).lyr)(kidOf(k)))).length+M.D.filter(i=>CD.has(i)).length+M.T.filter(i=>CT.has(i)).length;
  /* 選択の印：丸の二重線＝中身が全部選ばれている、四角＝選ばれた物がある（一部だけなら小さい四角。イラレと同じ） */
  const mark=k=>{const M=itemsOf(k),n=hitN(M);if(!n)return'';return n>=cntM(okM(M,1))?'all':'part'};
  const ZA=new Map();for(const x of zList(st,true)){if(!ZA.has(x.ly))ZA.set(x.ly,[]);ZA.get(x.ly).unshift(x)}
  const GP=st.grpPar||{},topOf=g=>{let k=0;while(GP[g]&&k++<30)g=GP[g];return g};
  const row=(o)=>{const m=mark(o.k),hid=o.off||isV(o.k,'hidden');h+=`<li class="lyr ${o.cls}${m==='all'&&o.k[0]!=='L'?' on':''}${hid?' hid':''}" data-k="${o.k}" data-in="${o.in||''}"${o.gi?` data-gi="${o.gi}"`:''} ${o.data||''} title="${esc(o.tip||'')}" style="--lc:${o.c}">${eye(isV(o.k,'hidden'),o.et)}${o.lock||lk(isV(o.k,'locked'),o.et)}${o.car||'<span class="lyc"></span>'}${o.ic}<span class="lyn">${o.nm}</span>${o.ex||''}${tgt(m,o.c,o.k)}</li>`};
  const lrow=(L,dep)=>{const items=ZA.get(L.id)||[],open=lyOpen.has(L.id)||lyOpen.has('*'),c=L.color||LC[0],subs=kidsOf(L.id),ps=items.filter(x=>x.t==='P').map(x=>x.o),off=!!lyUp(L.id).find(U=>U.hidden);
    row({k:'L'+L.id,in:L.parent,cls:`lyL${dep?' lySub d'+dep:''}${lyActive===L.id?' act':''}${L.template?' tmpl':''}`,data:`data-ly="${L.id}"`,c,off,et:'（レイヤー全体）',tip:lyTip(L,ps,subs),lock:L.template?'<button class="lyb act" data-v="lock" title="テンプレートレイヤー（ロック中）">'+svg('lock')+'</button>':'',car:items.length||subs.length?car(L.id,open):'',ic:thumb(ps),nm:(L.template?'▦ ':'')+esc(L.name)});
    if(!open)return;for(const S2 of subs)lrow(S2,dep+1);const gone=off||L.hidden,seenG=new Set(),seenK=new Set();
    const krow=(x,d,gi)=>{const t=x.sh?'ishape':'line',f=x.o.path&&!x.sh?x.P.lines.find(l=>l.path===x.o.path):x.o,k=kKey(x.P,t,f.id);if(seenK.has(k))return;seenK.add(k);row({k,in:L.id,gi,cls:`lyK lybar d${d}`,data:`data-p="${x.P.id}" data-kt="${t}" data-kid="${f.id}"`,c,off:gone,ic:`<span class="lyic">${svg('kline')}</span>`,nm:esc(kLabel(x.P,t,f.id)),tip:`「${x.P.name}」の${kLabel(x.P,t,f.id)}`})};
    const prow=(P,d,gi)=>row({k:'P'+P.id,in:L.id,gi,cls:`lyP lybar d${d}`,data:`data-p="${P.id}"`,c,off:gone,ic:thumb([P]),nm:esc(pLabel(P)),tip:pTip(P),ex:`${P.ctag?`<span class="lyct" style="background:${esc(P.ctag)}" title="カラーラベル"></span>`:''}${P.stopE?'<span class="lytag" title="ストップ位置あり">止</span>':''}${P.flat3?'<span class="lytag">平</span>':''}`});
    const att=x=>x.t==='K'&&(x.sh||x.o.z==null)&&x.P.lyr===L.id&&x.P.grp;/* グループの中のパーツに付いている内部線はグループの中に出す */
    const grow=(g,d,gi)=>{const go=lyOpen.has(g);row({k:'G'+g,in:L.id,gi,cls:`lyG lybar d${d}`,data:`data-g="${g}"`,c,off:gone,car:car(g,go),ic:`<span class="lyic">${svg('grp')}</span>`,nm:esc((st.grpNames||{})[g]||'<グループ>'),tip:'グループ'});if(!go)return;const done=new Set();
      for(const x of items){const P=x.t==='P'?x.o:att(x)?x.P:null;if(!P||!inG(P,g))continue;if(P.grp===g){if(x.t==='P')prow(P,d+1,g);else krow(x,d+1,g);continue}let y=P.grp,n=0;while(y&&GP[y]!==g&&n++<30)y=GP[y];if(y&&!done.has(y)){done.add(y);grow(y,d+1,g)}}};
    for(const x of items){const d=dep+1;if(x.t==='P'||att(x)){const P=x.t==='P'?x.o:x.P;if(P.grp){const t=topOf(P.grp);if(!seenG.has(t)){seenG.add(t);grow(t,d,null)}}else prow(P,d)}
      else if(x.t==='K')krow(x,d);
      else if(x.t==='D')row({k:'D'+x.o.id,in:L.id,cls:`lyGd lybar d${d}`,data:`data-gid="${x.o.id}"`,c,off:gone,ic:`<span class="lyic">${svg('gline')}</span>`,nm:esc(gLabel(x.o)),tip:'ガイド'});
      else row({k:'T'+x.o.id,in:L.id,cls:`lyTx lybar d${d}`,data:`data-tx="${x.o.id}"`,c,off:gone,ic:`<span class="lyic">${svg('ltxt')}</span>`,nm:esc(tLabel(x.o)),tip:'文字'})}};
  for(const L of kidsOf(null))lrow(L,0);
  const sf=false;h+=`</ul>`;const hL=h;h=`<div class="lyh"><span>縫製</span></div><ul class="lyl"><li class="lyr lyL lyS${st.seamsHidden?' hid':''}" data-sall="1" style="--lc:#ff9f43">${eye(st.seamsHidden,'（縫い合わせ全部）')}${lk(st.seamsLocked,'（縫い合わせ全部）')}<button class="lyc lyar${sf?'':' open'}" data-fold="seam" title="${sf?'中身をひらく':'中身をたたむ'}"><svg viewBox="0 0 10 10" width="10" height="10"><path d="M3.2 1.8L6.6 5L3.2 8.2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button><span class="lyn">縫い合わせ</span><span class="cnt">${st.seams.length}</span></li></ul>${dupWarn(st)}<div class="smbar">${[['sew','縫製','N'],['msew','複数縫製','⇧N'],['fsew','自由縫製','⇧M'],['esew','縫製の編集','B']].map(([t,l,k])=>`<button class="btn${A().tool===t?' on':''}" data-smt="${t}" title="${l}（${k}）">${l}</button>`).join('')}<label class="smchk" title="長さの差が大きい縫製だけを出す"><input type="checkbox" data-smf${A().opt.smOnlyBad?' checked':''}> 差のある縫製だけ</label></div><ul class="lyl"${sf?' hidden':''}>`;
  st.seams.forEach((m,k)=>{if(A().opt.smOnlyBad){if(m.kind&&m.kind!=='sew'||m.a.line||m.b.line)return;if(Math.abs(sLen(st,m.a)-sLen(st,m.b))<=(+A().opt.smTol||.5))return}const a=G().parts(m.a)[0],b=G().parts(m.b)[0],on=s.type==='seam'&&(s.s===m.id||(s.more||[]).includes(m.id));h+=`<li class="lyr${on?' on':''}${m.hidden?' hid':''}" data-s="${m.id}">${eye(m.hidden)}${lk(m.locked)}<span class="lyc"></span><span class="lysw sm" style="background:${SC[k%SC.length]}"></span><span class="lyn" data-snm="${m.id}">${m.name?esc(m.name):`${k+1}. ${esc(nm(a&&a.p))}${b&&b.p!==(a&&a.p)?' ⇄ '+esc(nm(b.p)):''}`}</span>${(()=>{if(m.kind&&m.kind!=='sew'||m.a.line||m.b.line)return'';const d=sLen(st,m.a)-sLen(st,m.b),bad=Math.abs(d)>(+A().opt.smTol||.5);return `<span class="smd${bad?' bad':''}" title="A側−B側の長さの差${bad?'（大きめ：いせ込みになります）':''}">${d>=0?'+':''}${d.toFixed(1)}</span>`})()}<span class="lyk"${!m.kind&&PS.seamfin&&PS.seamfin.label(m)?` title="${esc(PS.seamfin.label(m))}"`:''}>${m.kind&&m.kind!=='sew'?esc({dart:'ダーツ',tuck:'タック',pleat:'プリーツ',zipper:'ファスナー'}[m.kind]||m.kind):(PS.seamfin&&PS.seamfin.label(m)?esc(PS.seamfin.label(m).split('・').slice(-2).join('・')):'')}</span><button class="lymore" data-smm="${m.id}" title="この縫製のメニュー">…</button></li>`});
  h+=`</ul>`;const hS=h;h=hL;
  h+=`<div class="lyft"><span>${LYS.length} レイヤー</span><span class="lyhb"><button class="lyb" data-ly="find" title="選んでいるものをパネルで探す">${svg('find')}</button><button class="lyb" data-ly="newsub" title="新規サブレイヤー（Alt+クリックでオプション）">${svg('lsub')}</button><button class="lyb" data-ly="new" title="新規レイヤー（Alt+クリックでオプション・⌘+クリックで一番上・行をドラッグで複製）">${svg('lnew')}</button><button class="lyb" data-ly="del" title="選んだ行を削除（ドラッグでも可）">${svg('del')}</button></span></div>`;if(!el.hidden&&el.dataset.h!==h){el.dataset.h=h;el.innerHTML=h}if(!el.hidden)applyHi(el);if(sT&&!sT.hidden&&sT.dataset.h!==hS){sT.dataset.h=hS;sT.innerHTML=hS}}

/* イラレ式レイヤーオプション：名前・カラー・テンプレート・ロック・表示。onNew があれば新規（OK で作る・キャンセルなら作らない） */
function layerOpts(id,onNew){const app=A(),st=app.st,L=onNew?id:st.layers.find(x=>x.id===id);if(!L)return;document.querySelector('.dlg.lyo')?.remove();const d=document.createElement('div');d.className='dlg lyo';let col=L.color||LC[0];
  d.innerHTML=`<form><h3>${onNew?(L.parent?'新規サブレイヤー':'新規レイヤー'):'レイヤーオプション'}</h3><div class="row"><label for="lyo-n">名前</label><input type="text" id="lyo-n" value="${esc(L.name)}" style="width:190px"></div>
   <div class="row"><label for="lyo-cs">カラー</label><select id="lyo-cs">${LCN.map(([c,n])=>`<option value="${c}"${c===col?' selected':''}>${n}</option>`).join('')}<option value="?"${LC.includes(col)?'':' selected'}>カスタム</option></select></div><div class="row"><label></label><span class="lyosw">${LC.map(c=>`<button type="button" data-c="${c}" style="background:${c}"${c===col?' class="on"':''}></button>`).join('')}<input type="color" id="lyo-c" value="${col}" title="その他の色"></span></div>
   <div class="row"><label for="lyo-t">テンプレート</label><input type="checkbox" id="lyo-t"${L.template?' checked':''}></div><div class="row"><label for="lyo-l">ロック</label><input type="checkbox" id="lyo-l"${L.locked||L.template?' checked':''}${L.template?' disabled':''}></div><div class="row"><label for="lyo-v">表示</label><input type="checkbox" id="lyo-v"${L.hidden?'':' checked'}></div>
   <div class="btns" style="justify-content:flex-end"><button type="button" class="btn" data-x>キャンセル</button><button class="btn primary">OK</button></div></form>`;
  document.body.appendChild(d);const f=d.querySelector('form'),ni=f.querySelector('#lyo-n'),ci=f.querySelector('#lyo-c'),cs=f.querySelector('#lyo-cs'),tp=f.querySelector('#lyo-t'),lo=f.querySelector('#lyo-l');ni.focus();ni.select();
  const o0={name:L.name,color:L.color},show=()=>{relayer();PS.editor&&PS.editor.render()},back=()=>{L.name=o0.name;L.color=o0.color};
  /* 名前と色は入力中から見せる（キャンセルで元に戻す） */const pv=()=>{if(onNew)return;L.name=ni.value||o0.name;L.color=col;show()};
  const pick=c=>{col=c;ci.value=c;cs.value=LC.includes(c)?c:'?';f.querySelectorAll('[data-c]').forEach(b=>b.classList.toggle('on',b.dataset.c===c));pv()};
  cs.onchange=()=>{if(cs.value!=='?')pick(cs.value)};f.addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(b)pick(b.dataset.c)});ci.oninput=()=>pick(ci.value);ni.oninput=pv;tp.onchange=()=>{lo.disabled=tp.checked;if(tp.checked)lo.checked=true;else lo.checked=!!L.locked};
  const cancel=()=>{back();d.remove();if(!onNew)show()};d.querySelector('[data-x]').onclick=cancel;d.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')cancel()});
  f.onsubmit=e=>{e.preventDefault();back();const nm=ni.value.trim()||o0.name,hid=!f.querySelector('#lyo-v').checked,tm=tp.checked,lok=lo.checked&&!tm;d.remove();
    app.apply(()=>{if(onNew)onNew();L.name=nm;L.color=col;if(tm)L.template=true;else delete L.template;setLy(st,L,'hidden',hid);setLy(st,L,'locked',lok);return true});prune();relayer()}}
/* 物の行のオプション：名前・ロック・表示（イラレのレイヤーパネルで行をダブルクリックしたときと同じ） */
function objOpts(k){document.querySelector('.dlg.lyo')?.remove();const d=document.createElement('div');d.className='dlg lyo';d.innerHTML=`<form><h3>オプション</h3><div class="row"><label for="lyo-n">名前</label><input type="text" id="lyo-n" value="${esc(nameOf(k))}" style="width:190px"></div><div class="row"><label for="lyo-l">ロック</label><input type="checkbox" id="lyo-l"${isV(k,'locked')?' checked':''}></div><div class="row"><label for="lyo-v">表示</label><input type="checkbox" id="lyo-v"${isV(k,'hidden')?'':' checked'}></div><div class="btns" style="justify-content:flex-end"><button type="button" class="btn" data-x>キャンセル</button><button class="btn primary">OK</button></div></form>`;
  document.body.appendChild(d);const n=d.querySelector('#lyo-n'),n0=n.value;n.focus();n.select();d.querySelector('[data-x]').onclick=()=>d.remove();d.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')d.remove()});
  d.querySelector('form').onsubmit=e=>{e.preventDefault();const v=n.value.trim(),l=d.querySelector('#lyo-l').checked,h=!d.querySelector('#lyo-v').checked;d.remove();if(v!==n0)A().apply(()=>{setName(k,v);return true});if(l!==isV(k,'locked'))setV([k],'locked',l);if(h!==isV(k,'hidden'))setV([k],'hidden',h);relayer()}}
/* イラレと同じ：レイヤーを隠す／ロックすると中身（パーツ・内部線・ガイド・文字・サブレイヤー）も全部いっしょに。元から隠して／ロックしていた物はそのまま */
function setLy(st,L,k,on){const fl=k==='hidden'?'hidL':'lockL';if(!!L[k]===on)return;if(on)L[k]=true;else delete L[k];const mark=o=>{if(on){if(!o[k]){o[k]=true;o[fl]=1}}else if(o[fl]){delete o[k];delete o[fl]}};
  for(const P of st.pieces){if(P.lyr===L.id)mark(P);else{for(const l of P.lines||[])if(l.lyr===L.id)mark(l);for(const S of P.shapes||[])if(S.lyr===L.id)mark(S)}}
  for(const g of st.guides||[])if(gLy(g)===L.id)mark(g);for(const T of st.texts||[])if(tLy(T)===L.id)mark(T);
  for(const S of st.layers)if(S.parent===L.id&&S!==L){if(on){if(!S[k]){setLy(st,S,k,true);S[fl]=1}}else if(S[fl]){delete S[fl];setLy(st,S,k,false)}}}
/* レイヤーを中身ごと複製（パーツ・ガイド・文字・サブレイヤーも）。新しいレイヤーの id を返す */
function dupLy(app,st,src,at,parent){const nid=G().uid('ly'),NL={...src,id:nid,name:parent?src.name:src.name+' のコピー'};if(parent)NL.parent=parent;st.layers.splice(Math.max(0,at),0,NL);const gmap={},hm={},cs=[];
  for(const P of st.pieces.filter(P=>P.lyr===src.id)){const C=app.clonePiece(P,0,0);C.lyr=nid;hm[P.id]=C.id;cs.push(C);for(const l of C.lines||[])if(l.lyr===src.id)delete l.lyr;if(P.grp){C.grp=gmap[P.grp]||(gmap[P.grp]=G().uid('gp'));if(st.grpNames&&st.grpNames[P.grp])st.grpNames[C.grp]=st.grpNames[P.grp]}st.pieces.push(C)}for(const C of cs)if(C.host&&hm[C.host])C.host=hm[C.host];
  for(const g of (st.guides||[]).filter(g=>g.lyr===src.id)){const c=JSON.parse(JSON.stringify(g));c.id=G().uid('gd');c.lyr=nid;st.guides.push(c)}
  for(const T of (st.texts||[]).filter(T=>T.lyr===src.id&&!T.p)){st.texts.push({...JSON.parse(JSON.stringify(T)),id:G().uid('tx'),lyr:nid})}
  for(const S of st.layers.filter(x=>x.parent===src.id&&x.id!==nid).reverse())dupLy(app,st,S,st.layers.indexOf(NL)+1,nid);return nid}
/* 小さなメニュー：items＝[id,ラベル,使えるか]、0 は区切り線 */
function popMenu(items,x,y,right,run){document.querySelector('.lymenu')?.remove();const m=document.createElement('div');m.className='lymenu';m.innerHTML=items.map(q=>q?`<button data-m="${q[0]}"${q[2]===false?' disabled':''}>${esc(q[1])}</button>`:'<hr>').join('');document.body.appendChild(m);
  m.style.top=Math.max(6,Math.min(innerHeight-m.offsetHeight-6,y))+'px';m.style.left=Math.max(6,Math.min(innerWidth-m.offsetWidth-6,right?x-m.offsetWidth:x))+'px';
  const close=()=>{m.remove();document.removeEventListener('pointerdown',out,true);document.removeEventListener('keydown',esc2,true)},out=e=>{if(!m.contains(e.target))close()},esc2=e=>{if(e.key==='Escape'){e.stopPropagation();close()}};setTimeout(()=>document.addEventListener('pointerdown',out,true),0);document.addEventListener('keydown',esc2,true);
  m.onclick=e=>{const b=e.target.closest('[data-m]');if(!b||b.disabled)return;close();run(b.dataset.m)}}
/* レイヤーの中身を全部ほかのレイヤーへ移す（結合用） */
function pourLy(st,from,to){for(const P of st.pieces){if(P.lyr===from)P.lyr=to;for(const it of [...(P.lines||[]),...(P.shapes||[])])if(it.lyr===from){if(to===P.lyr)delete it.lyr;else it.lyr=to}else if(it.lyr&&it.lyr===P.lyr)delete it.lyr}for(const g of st.guides||[])if(g.lyr===from)g.lyr=to;for(const T of st.texts||[])if(T.lyr===from)T.lyr=to}
function mergeLy(ids,to){const app=A(),st=app.st,all=new Set();for(const id of ids)for(const x of lyTree(id))all.add(x);all.delete(to);for(const U of lyUp(to))if(all.has(U.id)){to=U.id;all.delete(to);for(const x of lyTree(to))if(x!==to)all.add(x)}
  app.apply(()=>{const T=lyOf(to);for(const L of st.layers)if(all.has(L.id)){/* レイヤーごと隠れて／ロックされていた物は、物ごとの状態として残す */for(const o of objsOfLayer(L.id)){delete o.hidL;delete o.lockL}}
    /* 今の重ね順のまま1つのレイヤーに */for(const id of all)pourLy(st,id,to);st.layers=st.layers.filter(L=>!all.has(L.id));sortByLayer(st);for(const o of objsOfLayer(to))if(!o.hidL||!o.lockL)syncMark(o,to);return !!T});lyActive=to;lyHi.clear();lyHi.add('L'+to);prune();relayer()}
const objsOfLayer=id=>zList(A().st,true).filter(x=>x.ly===id).map(x=>x.o);
/* パネルメニュー（≡）：イラレのレイヤーパネルと同じ並び */
function lyMenu(btn,pos){const app=A(),st=app.st,L=lyOf(lyActive)||st.layers[0],row=X().store.get('lyRow','m'),hi=[...lyHi].filter(k=>objsOf(k).length),keys=hi.length?hi:['L'+L.id],one=keys.length===1,nm=one?`「${nameOf(keys[0])}」`:'選択範囲',hL=keys.filter(k=>k[0]==='L').map(k=>k.slice(1)),onlyL=hL.length===keys.length;
  const fam=new Set((onlyL?hL:[L.id]).flatMap(id=>[...lyTree(id),...lyUp(id).map(U=>U.id)])),oth=st.layers.filter(O=>!fam.has(O.id)),hidA=oth.length>0&&oth.every(O=>O.hidden),lkA=oth.length>0&&oth.every(O=>O.locked),sm=selM(),anySel=cntM(sm)>0||!!app.sel.p;
  const items=[['new','新規レイヤー…'],['newsub','新規サブレイヤー…'],['dup',`${nm}を複製`],['del',`${nm}を削除`,!(onlyL&&st.layers.length-new Set(hL.flatMap(i=>[...lyTree(i)])).size<1)],0,['opt',`${nm}のオプション…`,one],0,['find','オブジェクトの位置',anySel],0,['merge','選択レイヤーを結合',onlyL&&hL.length>1],['flat','すべてのレイヤーを結合',st.layers.length>1],['collect','新規レイヤーに集める',hi.length>0||cntM(sm)>0],0,['rev','順序を反転',keys.length>1],0,['tmpl',L.template?'テンプレートを解除':'テンプレート'],hidA||st.layers.some(O=>O.hidden)&&!oth.length?['showall','すべてのレイヤーを表示']:['hideoth','その他のレイヤーを隠す',oth.length>0],lkA?['unlockall','すべてのレイヤーのロックを解除']:['lockoth','その他のレイヤーをロック',oth.length>0],...(!hidA&&oth.length&&st.layers.some(O=>O.hidden)?[['showall','すべてのレイヤーを表示']]:[]),...(!lkA&&st.layers.some(O=>O.locked)?[['unlockall','すべてのレイヤーのロックを解除']]:[]),0,['mvsel',`選んでいる物を「${L.name}」に移動`,cntM(sm)>0],0,...[['s','小'],['m','中'],['l','大']].map(([k,l])=>['row-'+k,'行の大きさ：'+l+(row===k?' ✓':'')])];
  const r=btn&&btn.getBoundingClientRect();popMenu(items,pos?pos.x:r.right,pos?pos.y:r.bottom+4,!pos,k=>{
    if(k==='new'){newLayer({opt:1});return}if(k==='newsub'){newLayer({sub:1,opt:1});return}
    if(k==='dup'){dupKeys(keys);relayer();return}if(k==='del'){delKeys(keys);return}
    if(k==='opt'){keys[0][0]==='L'?layerOpts(keys[0].slice(1)):objOpts(keys[0]);return}if(k==='find'){locate();return}
    if(k==='merge'){mergeLy(hL,hL.includes(lyActive)?lyActive:hL[hL.length-1]);return}if(k==='flat'){mergeLy(st.layers.map(x=>x.id),lyUp(L.id).pop()?.id||L.id);return}
    if(k==='collect'){const pick=hi.length?splitK(hi):{L:[],G:[],...sm};if(pick.L.length)lyActive=lyOf(pick.L[0]).id;newLayer({fill:N=>{for(const id of pick.L)lyOf(id).parent=N.id;if(pick.G.length||cntM(pick))reposition(st,pick,N.id,null,null,'up');sortByLayer(st)}});lyOpen.add(lyActive);relayer();return}
    if(k==='rev'){app.apply(()=>{const M=splitK(keys),by=new Map();for(const id of M.L){const p=lyOf(id).parent||'';by.set(p,[...(by.get(p)||[]),id])}for(const ids of by.values()){const ix=ids.map(id=>st.layers.indexOf(lyOf(id))).sort((a,b)=>a-b),Ls=ix.map(i=>st.layers[i]).reverse();ix.forEach((i,j)=>st.layers[i]=Ls[j])}
        const a=zList(st,new Set(M.K.map(q=>q.id))),me=x=>x.t==='P'?M.P.includes(x.o.id):x.t==='K'?M.K.some(q=>q.id===x.o.id):M[x.t].includes(x.o.id);for(const ly of new Set(a.filter(me).map(x=>x.ly))){const ix=a.map((x,i)=>me(x)&&x.ly===ly?i:-1).filter(i=>i>=0),R=ix.map(i=>a[i]).reverse();ix.forEach((i,j)=>a[i]=R[j])}zWrite(st,byLayer(st,a));return true});relayer();return}
    if(k==='tmpl')app.apply(()=>{if(L.template)delete L.template;else L.template=true;return true});
    if(k==='showall')app.apply(()=>{for(const O of st.layers)setLy(st,O,'hidden',false);return true});if(k==='unlockall')app.apply(()=>{for(const O of st.layers)setLy(st,O,'locked',false);return true});
    if(k==='hideoth')app.apply(()=>{for(const O of oth)setLy(st,O,'hidden',true);return true});if(k==='lockoth')app.apply(()=>{for(const O of oth)setLy(st,O,'locked',true);return true});
    if(k==='mvsel')dropKeys(sm,{k:'L'+L.id,side:'in'},false,true);if(k.startsWith('row-'))X().store.set('lyRow',k.slice(4));prune();relayer()})}
function wireLayers(){const el=$('#layers');if(!el||el.dataset.w)return;el.dataset.w=1;const redraw=relayer;let noClk=0;
  const rows=()=>[...el.querySelectorAll('.lyr[data-k]')];
  /* 右の丸：その行の物（レイヤーなら、ガイド・内部線・文字・サブレイヤーも含めて中身を全部）を選ぶ。Shift／⌘ で足す・外す */
  function target(k,add){const all=itemsOf(k),M=okM(all);lyActive=lyOfKey(k)||lyActive;if(!cntM(M)){const app=A();X().toast(!cntM(all)?'このレイヤーには何も入っていません':app.opt.glock&&cntM(okM(all,1))?'ガイドがロック中です（鍵か ⌥⌘; で解除）':all.D.length+all.P.length+all.K.length+all.T.length===1?(isV(k,'hidden')||lyOff(lyOfKey(k),'hidden')?'非表示の物は選べません（目を押すと表示）':'ロック中です（鍵で解除）'):'中身が全部、非表示かロック中です');if(!add&&!cntM(all))app.select({type:null});redraw();return}
    if(add){const C=selM(),N=joinM([C,M]);if(cntM(N)===cntM(C)){const ks=new Set(M.K.map(q=>q.id));setSel({P:C.P.filter(x=>!M.P.includes(x)),K:C.K.filter(q=>!ks.has(q.id)),D:C.D.filter(x=>!M.D.includes(x)),T:C.T.filter(x=>!M.T.includes(x))})}else setSel(N)}else setSel(M);redraw()}
  /* 縫製タブの行 */
  const onSeam=e=>{const app=A(),st=app.st,row=e.target.closest('.lyr');if(e.target.closest('[data-fold=seam]')){X().store.set('lySeamFold',!X().store.get('lySeamFold',false));redraw();return}if(!row)return;const v=e.target.closest('[data-v]');
    if(row.dataset.sall){if(v){app.apply(()=>{const k=v.dataset.v==='hide'?'seamsHidden':'seamsLocked';st[k]=!st[k];if(!st[k])delete st[k];return true});return}/* 「縫い合わせ」の行：ロックしていない縫製を全部選ぶ（そのまま Delete で消せる） */if(st.seamsLocked){X().toast('ロック中の縫い合わせです');return}const ids=st.seams.filter(m=>!m.locked).map(m=>m.id);app.select(ids.length?{type:'seam',s:ids[0],more:ids.slice(1)}:{type:null});redraw();return}
    if(row.dataset.s){const m=st.seams.find(x=>x.id===row.dataset.s);if(!m)return;if(v){app.apply(()=>{const k=v.dataset.v==='hide'?'hidden':'locked';m[k]=!m[k];if(!m[k])delete m[k];return true});return}if(m.locked||st.seamsLocked){X().toast('ロック中の縫い合わせです');return}if((e.shiftKey||e.metaKey||e.ctrlKey)&&app.sel.type==='seam'){/* Shift／⌘＋クリック：複数の縫い合わせを選ぶ */let cur=[app.sel.s,...(app.sel.more||[])];if(e.shiftKey&&!e.metaKey&&!e.ctrlKey){const rows=[...(row.closest('aside')||el).querySelectorAll('.lyr[data-s]')].map(r=>r.dataset.s),a=rows.indexOf(app.sel.s),b=rows.indexOf(row.dataset.s);if(a>=0&&b>=0){const rg=rows.slice(Math.min(a,b),Math.max(a,b)+1);cur=[...new Set([...cur,...rg])]}else if(!cur.includes(row.dataset.s))cur.push(row.dataset.s)}else cur=cur.includes(row.dataset.s)?cur.filter(x=>x!==row.dataset.s):[...cur,row.dataset.s];app.select(cur.length?{type:'seam',s:cur[0],more:cur.slice(1)}:{type:null});redraw();return}app.select({type:'seam',s:row.dataset.s});return}
  };
  const onClk=e=>{const app=A(),st=app.st;if(noClk){noClk=0;return}ensureLayers(st);
    if(e.target.closest('[data-lm]')){lyMenu(e.target.closest('[data-lm]'));return}
    const hb=e.target.closest('.lyhb [data-ly]');if(hb){const a=hb.dataset.ly;if(a==='find')locate();else if(a==='newsub')newLayer({sub:1,opt:e.altKey});else if(a==='new')newLayer({top:e.metaKey||e.ctrlKey,opt:e.altKey});else delKeys(lyHi.size?[...lyHi]:['L'+lyActive]);return}
    const row=e.target.closest('.lyr[data-k]');if(!row)return;const k=rowK(row);
    if(e.target.closest('[data-tgt],[data-sq]')){target(k,e.shiftKey||e.metaKey||e.ctrlKey);return}
    const tg=e.target.closest('[data-tg]');if(tg){const id=tg.dataset.tg;if(lyOpen.has('*')){lyOpen.delete('*');st.layers.forEach(L=>lyOpen.add(L.id))}const op=!lyOpen.has(id);if(e.altKey){/* Alt：その中身も全部ひらく／たたむ */const S=k[0]==='L'?lyTree(id):new Set(),gs=new Set([id]);for(const P of st.pieces)if(P.grp&&(S.has(P.lyr)||inG(P,id))){let g=P.grp,n=0;while(g&&n++<30){if(k[0]==='G'&&!inG({grp:g},id))break;gs.add(g);g=(st.grpPar||{})[g]}}for(const x of [...S,...gs])op?lyOpen.add(x):lyOpen.delete(x)}else op?lyOpen.add(id):lyOpen.delete(id);redraw();return}
    const v=e.target.closest('[data-v]');if(v){const p=v.dataset.v==='hide'?'hidden':'locked';
      if(e.altKey&&k[0]==='L'){/* Alt＋クリック：このレイヤー以外を全部 隠す／ロック（もう一度で元に戻す） */const L=lyOf(k.slice(1)),fam=new Set([...lyTree(L.id),...lyUp(L.id).map(U=>U.id)]),oth=st.layers.filter(O=>!fam.has(O.id)),on=!oth.every(O=>O[p]);app.apply(()=>{for(const O of oth)setLy(st,O,p,on);if(on)for(const O of [...lyUp(L.id).reverse(),L])setLy(st,O,p,false);return true});prune();redraw();return}
      setV([k],p,!isV(k,p));redraw();return}
    /* 行のクリックはハイライトだけ（Shift で間の行を全部、⌘ で1つずつ）。Alt＋クリックで中身を選ぶ */
    if(e.altKey){target(k,e.shiftKey);return}
    if(e.shiftKey&&hiAnchor){const R=rows().map(rowK),a=R.indexOf(hiAnchor),b=R.indexOf(k);if(a>=0&&b>=0){if(!e.metaKey&&!e.ctrlKey)lyHi.clear();for(const x of R.slice(Math.min(a,b),Math.max(a,b)+1))lyHi.add(x)}else lyHi.add(k)}
    else if(e.metaKey||e.ctrlKey){if(lyHi.has(k))lyHi.delete(k);else lyHi.add(k);hiAnchor=k}else{lyHi.clear();lyHi.add(k);hiAnchor=k}
    lyActive=lyOfKey(k)||lyActive;markDel();redraw()};
  el.addEventListener('click',onClk);{const sT=$('#seamsTab');if(sT)sT.addEventListener('click',onSeam)}
  /* ダブルクリック：名前の上ならその場で名前を変える、それ以外ならオプション */
  let lastN=null;el.addEventListener('pointerdown',e=>{const row=e.target.closest('.lyr[data-k]');if(!row||e.button!==0||e.shiftKey||e.metaKey||e.ctrlKey||e.altKey||e.target.closest('button,input,[data-tgt],[data-sq]')){lastN=null;return}const k=rowK(row),now=performance.now();
    if(lastN&&lastN.k===k&&now-lastN.t<450){lastN=null;e.preventDefault();e.stopPropagation();noClk=1;setTimeout(()=>{noClk=0},400);const inl=!!e.target.closest('.lyn');addEventListener('pointerup',()=>setTimeout(()=>{noClk=0;inl?renameRow(k):k[0]==='L'?layerOpts(k.slice(1)):objOpts(k)},0),{once:true,capture:true});return}lastN={k,t:now}},true);
  el.addEventListener('dblclick',e=>{e.preventDefault()});
  /* 縫製の行：右クリックか「…」で 編集・向きの反転・縫い直し・隠す・ロック・削除（マーベラスの縫製リストと同じ使い方） */
  {const sT=$('#seamsTab');if(sT){const open=(id,x,y)=>{const app=A(),st=app.st,m=st.seams.find(q=>q.id===id);if(!m)return;app.select({type:'seam',s:m.id});document.querySelector('.lymenu')?.remove();const k=st.seams.indexOf(m)+1;
      const items=[['edit','プロパティで編集'],['fin','縫い代の始末を編集…'],['frec','おすすめの始末にする'],['fnone','始末を処理なしに戻す'],0,['hl','このペアを2Dでハイライト（ズーム）'],['sa','縫い代の設定を開く…'],['cp','この縫い目の設定をコピー'],...(PS._seamClip?[['ps','コピーした設定を貼り付け']]:[]),0,['flip','縫う向きを反転'],['swap','A側とB側を入れ替え'],['redo','選び直す（消してもう一度縫う）'],0,['hide',m.hidden?'表示':'隠す'],['lock',m.locked?'ロックを解除':'ロック'],0,['del',`縫製 ${k} を削除`]];
      const M=document.createElement('div');M.className='lymenu';M.innerHTML=items.map(x=>x?`<button data-m="${x[0]}"${x[0]==='del'?' class="danger"':''}>${esc(x[1])}</button>`:'<hr>').join('');document.body.appendChild(M);M.style.top=Math.min(innerHeight-M.offsetHeight-6,y)+'px';M.style.left=Math.min(innerWidth-M.offsetWidth-6,x)+'px';
      const close=()=>{M.remove();document.removeEventListener('pointerdown',out,true)},out=q=>{if(!M.contains(q.target))close()};setTimeout(()=>document.addEventListener('pointerdown',out,true),0);
      M.onclick=q=>{const b=q.target.closest('[data-m]');if(!b)return;const c=b.dataset.m;close();
        if(c==='fin'){app.select({type:'seam',s:m.id});document.querySelector('#dtabs [data-t=panel]')?.click();setTimeout(()=>{const f=document.getElementById('f-sm.press');if(f){f.scrollIntoView({block:'center'});f.focus()}},80);return}
        if(c==='frec'||c==='fnone'){app.apply(()=>{if(c==='frec')PS.seamfin.applyRec([m]);else PS.seamfin.clear([m]);return true});X().toast(c==='frec'?`縫製 ${k} をおすすめの始末にしました：${PS.seamfin.label(m)||'—'}`:`縫製 ${k} を処理なしに戻しました`)}
        if(c==='hl'){const ids=[...new Set([m.a,m.b].flatMap(x=>x?G().parts(x).map(q=>q.p):[]))];app.select({type:'seam',s:m.id});try{const E=PS.editor,sv=app.sel;app.sel={type:'piece',p:ids[0],multi:ids.slice(1)};E.fitSel();app.sel=sv;E.render()}catch(e){}const svg=document.getElementById('svg');let k2=0;const tm=setInterval(()=>{svg.classList.toggle('seamPulse');if(++k2>5){clearInterval(tm);svg.classList.remove('seamPulse')}},260);X().toast(`縫製 ${k} のペアを表示しています`);return}
        if(c==='sa'){const ids=[...new Set([m.a,m.b].flatMap(x=>x?G().parts(x).map(q=>q.p):[]))];app.select({type:'piece',p:ids[0],multi:ids.slice(1)});app.saDlg&&app.saDlg(ids[0]);return}
        if(c==='cp'){const o=JSON.parse(JSON.stringify(m));for(const k3 of ['id','a','b','hidden','locked'])delete o[k3];PS._seamClip=o;X().toast(`縫製 ${k} の設定をコピーしました（ほかの縫い目を右クリック→貼り付け）`);return}
        if(c==='ps'&&PS._seamClip){app.apply(()=>{Object.assign(m,JSON.parse(JSON.stringify(PS._seamClip)));return true});X().toast(`縫製 ${k} に設定を貼り付けました`)}
        if(c==='edit'){app.select({type:'seam',s:m.id});document.querySelector('#dtabs [data-t=panel]')?.click();return}
        if(c==='flip'){app.apply(()=>{const r=m.rev!=null?m.rev:!!m._rev;m.rev=!r;return true});X().toast(`縫製 ${k} の向きを反転しました`)}
        if(c==='swap')app.apply(()=>{const t=m.a;m.a=m.b;m.b=t;return true});
        if(c==='redo'){const multi=!!(m.a.list||m.b.list);app.apply(()=>{st.seams=st.seams.filter(q=>q!==m);app.select({type:null});return true});if(app.setTool)app.setTool(multi?'msew':'sew');app.hint&&app.hint(multi?'複数縫製：A側を順にクリック → Enter → B側を同じ向きでクリック → Enter':'縫いたい線を2本クリック')}
        if(c==='hide')app.apply(()=>{m.hidden=!m.hidden;if(!m.hidden)delete m.hidden;return true});
        if(c==='lock')app.apply(()=>{m.locked=!m.locked;if(!m.locked)delete m.locked;return true});
        if(c==='del'){app.apply(()=>{st.seams=st.seams.filter(q=>q!==m);app.select({type:null});return true});X().toast(`縫製 ${k} を削除しました。⌘Zで戻す`)}
        sT.dataset.h='';layers()}};
    PS.seamMenu=open;
    sT.addEventListener('click',e=>{if(!e.target.closest('[data-dupfix]'))return;e.stopPropagation();const app=A(),st=app.st;const L=app.dupSeams();if(!L.length)return;const drop=new Set(L.map(([a,b])=>st.seams.indexOf(a)<st.seams.indexOf(b)?a:b));app.apply(()=>{st.seams=st.seams.filter(m=>!drop.has(m));app.select({type:null});return true});X().toast(`重なっていた古い縫製 ${drop.size} 本を消しました。⌘Zで戻す`);sT.dataset.h='';layers()},true);
    sT.addEventListener('click',e=>{const t=e.target.closest('[data-smt]');if(t){e.stopPropagation();A().setTool(t.dataset.smt);sT.dataset.h='';layers()}},true);
    sT.addEventListener('change',e=>{if(e.target.matches('[data-smf]')){const app=A();app.opt.smOnlyBad=e.target.checked;X().store.set('opt',app.opt);sT.dataset.h='';layers()}});
    /* 行にマウスを乗せると、その縫製を2Dで光らせる（マーベラスと同じ） */
    sT.addEventListener('pointerover',e=>{const r=e.target.closest('.lyr[data-s]');const id=r?r.dataset.s:null;if(sT.__hov===id)return;sT.__hov=id;document.querySelectorAll('#svg .sm.smhov').forEach(x=>x.classList.remove('smhov'));if(id)document.querySelectorAll(`#svg .sm[data-s="${id}"]`).forEach(x=>x.classList.add('smhov'))});
    sT.addEventListener('pointerleave',()=>{sT.__hov=null;document.querySelectorAll('#svg .sm.smhov').forEach(x=>x.classList.remove('smhov'))});
    /* 名前をダブルクリックでその場で名前を変える（イラレのレイヤー名と同じ） */
    sT.addEventListener('dblclick',e=>{const n=e.target.closest('[data-snm]');if(!n)return;e.preventDefault();e.stopPropagation();const app=A(),m=app.st.seams.find(q=>q.id===n.dataset.snm);if(!m)return;const inp=document.createElement('input');inp.className='lyrn';inp.value=m.name||n.textContent.replace(/^\d+\.\s*/,'');n.replaceWith(inp);inp.focus();inp.select();sT.dataset.ren=1;
      let done=false;const fin=ok=>{if(done)return;done=true;delete sT.dataset.ren;const v=inp.value.trim();if(ok&&v!==(m.name||''))app.apply(()=>{if(v)m.name=v;else delete m.name;return true});sT.dataset.h='';layers()};
      inp.addEventListener('keydown',q=>{q.stopPropagation();if(q.key==='Enter')fin(true);if(q.key==='Escape')fin(false)});inp.addEventListener('blur',()=>fin(true));inp.addEventListener('pointerdown',q=>q.stopPropagation())});
    sT.addEventListener('contextmenu',e=>{const r=e.target.closest('.lyr[data-s]');if(!r)return;e.preventDefault();e.stopPropagation();open(r.dataset.s,e.clientX,e.clientY)});
    sT.addEventListener('click',e=>{const b=e.target.closest('[data-smm]');if(!b)return;e.preventDefault();e.stopPropagation();const R=b.getBoundingClientRect();open(b.dataset.smm,R.left,R.bottom+2)},true)}}
  /* 右クリック：レイヤーはパネルメニュー、物は名前・複製・削除・隠す・ロック・移動 */
  el.addEventListener('contextmenu',e=>{const row=e.target.closest('.lyr[data-k]');if(!row)return;e.preventDefault();e.stopPropagation();const app=A(),st=app.st,k=rowK(row);if(!lyHi.has(k)){lyHi.clear();lyHi.add(k);hiAnchor=k}lyActive=lyOfKey(k)||lyActive;markDel();redraw();
    if(k[0]==='L'){lyMenu(null,{x:e.clientX,y:e.clientY});return}
    const keys=[...lyHi],n=keys.length>1?'選択範囲':`「${nameOf(k)}」`,h=isV(k,'hidden'),l=isV(k,'locked');
    popMenu([['ren','名前を変更',keys.length===1],['dup',n+'を複製'],['del',n+'を削除'],0,['hide',h?'表示':'隠す'],['lock',l?'ロックを解除':'ロック'],0,['opt','オプション…',keys.length===1],...(st.layers.length>1?[0]:[]),...st.layers.filter(L=>L.id!==lyOfKey(k)).slice(0,12).map(L=>['mv:'+L.id,`「${L.name}」に移動`])],e.clientX,e.clientY,false,c=>{
      if(c==='ren'){renameRow(k);return}if(c==='opt'){objOpts(k);return}if(c==='dup')dupKeys(keys);if(c==='del'){delKeys(keys);return}if(c==='hide')setV(keys,'hidden',!h);if(c==='lock')setV(keys,'locked',!l);if(c.startsWith('mv:'))dropKeys(keys,{k:'L'+c.slice(3),side:'in'},false);redraw()})});
  /* その場で名前を変える：Enter で決定、Esc で取り消し、Tab で次の行 */
  function renameRow(k){const row=rows().find(r=>rowK(r)===k),n=row&&row.querySelector('.lyn');if(!n)return;const orig=nameOf(k);el.dataset.ren=1;const inp=document.createElement('input');inp.value=orig;inp.className='lyin';n.replaceWith(inp);inp.focus();inp.select();
    for(const ev of['pointerdown','click','dblclick'])inp.addEventListener(ev,q=>q.stopPropagation());let fin=false;const done=(ok,next)=>{if(fin)return;fin=true;delete el.dataset.ren;const nv=inp.value.trim();if(ok&&nv!==orig)A().apply(()=>{setName(k,nv);return true});redraw();if(next)renameRow(next)};
    inp.onkeydown=q=>{q.stopPropagation();if(q.isComposing||q.keyCode===229)return;if(q.key==='Enter')done(true);if(q.key==='Escape')done(false);if(q.key==='Tab'){q.preventDefault();const R=rows().map(rowK);done(true,R[R.indexOf(k)+(q.shiftKey?-1:1)])}};inp.onblur=()=>done(true)}
  /* ---------- ドラッグ ----------
     目・鍵の列を縦になぞる：通った行をまとめて切り替え
     行：並べ替え・別のレイヤーやグループへ（ハイライトした行は全部いっしょ）。右の四角：選んでいる物を移す。Alt でコピー */
  const clr=()=>{for(const r of el.querySelectorAll('.dzu,.dzd,.dzi'))r.classList.remove('dzu','dzd','dzi');el.querySelectorAll('.dzt').forEach(b=>b.classList.remove('dzt'))};
  const at=e=>{const t=document.elementFromPoint(e.clientX,e.clientY);return t&&t.closest&&el.contains(t)?t:null};
  el.addEventListener('pointerdown',e=>{if(e.button!==0||e.target.closest('input'))return;const vb=e.target.closest('.lyr[data-k] [data-v]');
    if(vb){if(e.altKey)return;const v=vb.dataset.v,p=v==='hide'?'hidden':'locked',k0=rowK(vb.closest('.lyr')),on=!isV(k0,p),S=new Set([k0]);vb.releasePointerCapture&&vb.hasPointerCapture&&vb.hasPointerCapture(e.pointerId)&&vb.releasePointerCapture(e.pointerId);
      const mv=q=>{const t=at(q),r=t&&t.closest('.lyr[data-k]');if(!r)return;const k=rowK(r);if(k!==k0||S.size>1){S.add(k);const b=r.querySelector(`[data-v="${v}"]`),f=rows().find(x=>rowK(x)===k0).querySelector(`[data-v="${v}"]`);for(const y of[b,f])if(y)y.innerHTML=(p==='hidden')!==on?svg(p==='hidden'?'eye':'lock'):''}},up=q=>{removeEventListener('pointermove',mv,true);removeEventListener('pointerup',up,true);removeEventListener('pointercancel',up,true);if(S.size<2)return;noClk=1;setTimeout(()=>{noClk=0},0);if(q.type==='pointerup'){const L=[...S];setV(L.filter(k=>isV(k,p)!==on),p,on)}redraw()};
      addEventListener('pointermove',mv,true);addEventListener('pointerup',up,true);addEventListener('pointercancel',up,true);return}
    const r0=e.target.closest('.lyr[data-k]');if(!r0||e.target.closest('button,[data-tgt]'))return;const sq=!!e.target.closest('[data-sq]'),k0=rowK(r0),x0=e.clientX,y0=e.clientY,touch=e.pointerType==='touch';let on=false,ready=!touch||sq,ghost=null,tg=null,keys=null,M=null,hov=null,hovT=0,last=e;
    /* 指：長押しで持ち上げる（すぐ動かしたらスクロール） */const lp=ready?0:setTimeout(()=>{ready=true;r0.classList.add('lift')},350),stop=q=>{if(ready)q.preventDefault()};if(touch)el.addEventListener('touchmove',stop,{passive:false});
    const begin=()=>{on=true;if(sq){M=selM();const mine=itemsOf(k0),n=joinM([M,mine]),has=k0[0]==='L'?cntM(M)>0&&M.P.concat(M.D,M.T).some(i=>mine.P.concat(mine.D,mine.T).includes(i))||M.K.some(q=>mine.K.some(z=>z.id===q.id)):cntM(mine)>0&&cntM(n)===cntM(M);if(!has){target(k0);M=selM()}if(!cntM(M))return false}
      else{if(!lyHi.has(k0)){lyHi.clear();lyHi.add(k0);hiAnchor=k0;applyHi(el)}keys=[...lyHi]}
      ghost=document.createElement('div');ghost.className='lyGhost'+(sq?'':' nm');if(!sq)ghost.textContent=keys.length>1?`${keys.length}個`:nameOf(k0);ghost.style.setProperty('--lc',getComputedStyle(r0).getPropertyValue('--lc'));document.body.appendChild(ghost);return true};
    const zone=q=>{clr();tg=null;const t=at(q);if(!t)return;const b=t.closest('.lyb[data-ly=del],.lyb[data-ly=new]');if(b){b.classList.add('dzt');tg={btn:b.dataset.ly};return}const r=t.closest('.lyr[data-k]');if(!r)return;const k=rowK(r),B=r.getBoundingClientRect(),f=(q.clientY-B.top)/B.height,S=sq?{L:[],G:[],...M}:splitK(keys),hasL=S.L.length>0,pcs=S.G.length+S.P.length>0,obj=pcs||S.K.length+S.D.length+S.T.length>0,onlyK=S.K.length>0&&!pcs&&!hasL&&!S.D.length&&!S.T.length;let side;
      if(k[0]==='L')side=sq||obj?'in':f<.25?'up':f>.75?(lyOpen.has(k.slice(1))&&r.querySelector('.lyar')?'in':'dn'):'in';else if(hasL){const lr=rows().find(x=>rowK(x)==='L'+r.dataset.in);if(!lr)return;lr.classList.add('dzi');tg={k:'L'+r.dataset.in,side:'in',row:{}};return}
      else if(k[0]==='G')side=sq&&pcs?'in':pcs?(f<.25?'up':f>.75?(lyOpen.has(k.slice(1))?'in':'dn'):'in'):f<.5?'up':'dn';
      else if(k[0]==='P'&&onlyK&&(piece(k.slice(1))||{}).kind!=='line'&&(sq||f>.3&&f<.7))side='in';else if(sq){const lr=rows().find(x=>rowK(x)==='L'+r.dataset.in);side='in';if(lr)lr.classList.add('dzi');tg={k:'L'+r.dataset.in,side,row:{}};return}else side=f<.5?'up':'dn';
      if(!sq&&keys.includes(k)&&side!=='in'&&!q.altKey)return;if(side==='in'&&!sq&&keys.includes(k))return;r.classList.add({up:'dzu',dn:'dzd',in:'dzi'}[side]);tg={k,side,row:{gi:r.dataset.gi}};
      /* 閉じたレイヤー・グループの上で少し待つと開く */const id=k.slice(1),op=(k[0]==='L'||k[0]==='G')&&!lyOpen.has(id)&&r.querySelector('.lyar')?k:null;if(op!==hov){clearTimeout(hovT);hov=op;if(op)hovT=setTimeout(()=>{lyOpen.add(id);redraw();zone(last)},700)}};
    let sc=0;const box=()=>{let p=el;while(p&&p!==document.body){if(p.scrollHeight>p.clientHeight+2&&/auto|scroll/.test(getComputedStyle(p).overflowY))return p;p=p.parentElement}return null};
    const mv=q=>{last=q;const d=Math.hypot(q.clientX-x0,q.clientY-y0);if(!on){if(!ready){if(d>8)end();return}if(d<4)return;if(!begin()){end();return}sc=setInterval(()=>{const s=box();if(!s)return;const b=s.getBoundingClientRect(),v=last.clientY<b.top+18?-8:last.clientY>b.bottom-44?8:0;if(v){s.scrollTop+=v;zone(last)}},30)}
      ghost.style.left=(q.clientX+8)+'px';ghost.style.top=(q.clientY+8)+'px';ghost.classList.toggle('cp',q.altKey);zone(q)};
    const end=()=>{clearTimeout(lp);clearTimeout(hovT);clearInterval(sc);r0.classList.remove('lift');ghost&&ghost.remove();clr();el.removeEventListener('touchmove',stop);removeEventListener('pointermove',mv,true);removeEventListener('pointerup',up,true);removeEventListener('pointercancel',end,true);removeEventListener('keydown',key,true)};
    const key=q=>{if(q.key==='Escape'&&on){q.preventDefault();q.stopPropagation();end();noClk=1;addEventListener('pointerup',()=>setTimeout(()=>{noClk=0},0),{once:true})}};
    const up=q=>{const T=tg;end();if(!on)return;noClk=1;setTimeout(()=>{noClk=0},0);if(!T)return;
      if(T.btn==='del'){if(sq)A().delSel?A().delSel():document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'Delete',code:'Delete',bubbles:true}));else delKeys(keys,true)}else if(T.btn==='new'){if(!sq)dupKeys(keys)}else dropKeys(sq?M:keys,T,q.altKey,sq);redraw()};
    addEventListener('pointermove',mv,true);addEventListener('pointerup',up,true);addEventListener('pointercancel',end,true);addEventListener('keydown',key,true)})}

function tabs(){const dock=$('#dock');if(!dock||$('#dtabs'))return;
  /* ===== イラレ式のパネルドック：上の段・下の段に分かれ、タブをドラッグで入れ替え。上のバーの « » でたたむ ===== */
  const NM={panel:'プロパティ',layers:'レイヤー',seams:'縫製',hist:'履歴',changes:'更新',info:'情報',xform:'変形',align:'整列',nav:'ナビゲーター',dims:'寸法',plist:'パーツ一覧',msize:'モデルのサイズ'};
  const IC={panel:'≡',layers:'◧',seams:'⌇',hist:'↺',changes:'★',info:'ⓘ',xform:'⤢',align:'⫴',nav:'⌖',dims:'↔',plist:'☰',msize:'♙'};
  const panel=$('#panel');
  const mk=(id,cls,lab)=>{const a=document.createElement('aside');a.id=id;a.className='panel '+cls;a.hidden=true;if(lab)a.setAttribute('aria-label',lab);return a};
  const EL={panel,layers:mk('layers','layers','レイヤー'),seams:mk('seamsTab','layers seamstab','縫製'),hist:mk('histTab','histtab'),changes:mk('changes','changes')};
  for(const k of ['info','xform','align','nav','dims','plist','msize'])EL[k]=mk('pn-'+k,'xpn','');
  /* 隠しの元タブ（ほかの所から #dtabs [data-t=..] を押すと、そのパネルを出す） */
  const t=document.createElement('div');t.id='dtabs';t.className='dtabs';t.hidden=true;t.innerHTML=Object.keys(NM).map(k=>`<button data-t="${k}">${NM[k]}${k==='changes'?'<i class="ndot" hidden></i>':''}</button>`).join('');
  const bar=document.createElement('div');bar.className='dkbar';bar.innerHTML='<span class="dkic"></span>';
  const G0=document.createElement('div');G0.className='dgrp';G0.dataset.g=0;const G1=document.createElement('div');G1.className='dgrp';G1.dataset.g=1;const SP=document.createElement('div');SP.className='dsplit';SP.title='ドラッグで上と下の大きさを変える';
  const GR=[G0,G1];for(const g of GR){const tb=document.createElement('div');tb.className='dtabs gtabs';const bd=document.createElement('div');bd.className='gbody';g.append(tb,bd)}
  panel.before(t);t.after(bar);bar.after(G0);G0.after(SP);SP.after(G1);
  const dt=$('#dockT');if(dt){bar.appendChild(dt);dt.classList.add('dkt')}
  const DEF={g:[['panel','seams','hist','changes'],['layers']],act:['panel','layers'],sp:.56};
  let C=(()=>{const c=X().store.get('dock2',null);if(!c||!Array.isArray(c.g)||c.g.length!==2)return JSON.parse(JSON.stringify(DEF));c.g=c.g.map(a=>a.filter(k=>NM[k]));return c})();
  /* タブは1段に固定。入りきらない時は、全部入るまで文字と余白を小さくする */
  const fitTabs=tb=>{if(!tb.clientWidth)return;for(let f=12;;f-=.5){tb.style.setProperty('--tf',f+'px');tb.style.setProperty('--tp',Math.max(2,8-(12-f)*3)+'px');if(f<=6||tb.scrollWidth<=tb.clientWidth)break}};
  for(const g of GR){const tb=g.querySelector('.gtabs'),fit=()=>fitTabs(tb);new ResizeObserver(fit).observe(tb);new MutationObserver(fit).observe(tb,{childList:true,subtree:true,characterData:true});document.fonts?.ready.then(fit)}
  const save=()=>X().store.set('dock2',C);
  const where=k=>C.g[0].includes(k)?0:C.g[1].includes(k)?1:-1;
  const DRAW={};PS.dockDraw=()=>{for(const k in DRAW)if(!EL[k].hidden)try{DRAW[k](EL[k])}catch(e){console.warn(e)}};
  const render=()=>{for(let gi=0;gi<2;gi++){const g=GR[gi],tb=g.querySelector('.gtabs'),bd=g.querySelector('.gbody'),L=C.g[gi];if(L.length&&!L.includes(C.act[gi]))C.act[gi]=L[0];
      const nd=!t.querySelector('.ndot').hidden;tb.innerHTML=L.map(k=>`<button data-t="${k}" draggable="true" class="${C.act[gi]===k?'on':''}" title="${NM[k]}（ドラッグで段を移動・右クリックでメニュー）">${NM[k]}${k==='changes'&&nd?'<i class="ndot"></i>':''}</button>`).join('');
      for(const k of L){if(EL[k].parentNode!==bd)bd.appendChild(EL[k]);EL[k].hidden=C.act[gi]!==k}g.hidden=!L.length}
    floats();for(const k in EL)if(where(k)<0&&!FL(k)){EL[k].hidden=true;if(EL[k].parentNode!==GR[0].querySelector('.gbody'))GR[0].querySelector('.gbody').appendChild(EL[k])}
    const both=C.g[0].length&&C.g[1].length;SP.hidden=!both;G0.style.flex=both?`${C.sp} 1 0`:'1 1 0';G1.style.flex=both?`${1-C.sp} 1 0`:'1 1 0';
    bar.querySelector('.dkic').innerHTML=[...C.g[0],...C.g[1]].map(k=>`<button data-t="${k}" title="${NM[k]}">${IC[k]}</button>`).join('');
    for(const k of [C.act[0],C.act[1]]){if(!k||EL[k].hidden)continue;if(k==='hist'&&PS.histInto){if(EL.hist.__draw)EL.hist.__draw();else PS.histInto(EL.hist)}if(k==='changes'){changes();t.querySelector('.ndot').hidden=true;if(PS.changes)X().store.set('seenVer',PS.changes.done[0].v)}}
    PS.dockDraw();layers()};
  /* イラレと同じ：パネルを切り離して（フローティング）好きな所に置ける。見出しをドラッグで移動、⇲ でドックに戻す */
  const FL=k=>C.fl&&C.fl[k];const FW={};
  function floats(){C.fl=C.fl||{};for(const k in FW)if(!FL(k)){FW[k].remove();delete FW[k]}
    for(const k in C.fl){if(!NM[k]){delete C.fl[k];continue}let w=FW[k];const P=C.fl[k];if(!w){w=FW[k]=document.createElement('div');w.className='pfloat';w.dataset.k=k;w.innerHTML=`<div class="pfh"><span>${NM[k]}</span><button class="pfb" data-pf="dock" title="ドックに戻す">⇲</button><button class="pfb" data-pf="x" title="閉じる">×</button></div><div class="pfbody"></div>`;document.body.appendChild(w);
        const hd=w.querySelector('.pfh');let dn=null;hd.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;const r=w.getBoundingClientRect();dn={x:e.clientX-r.left,y:e.clientY-r.top};hd.setPointerCapture(e.pointerId);front(w);e.preventDefault()});
        hd.addEventListener('pointermove',e=>{if(!dn)return;P.x=Math.max(0,Math.min(innerWidth-60,e.clientX-dn.x));P.y=Math.max(0,Math.min(innerHeight-30,e.clientY-dn.y));w.style.left=P.x+'px';w.style.top=P.y+'px'});hd.addEventListener('pointerup',()=>{if(dn){dn=null;save()}});
        hd.addEventListener('dblclick',e=>{if(!e.target.closest('button'))dockBack(k)});
        w.addEventListener('pointerdown',()=>front(w));w.querySelector('[data-pf=dock]').onclick=()=>dockBack(k);w.querySelector('[data-pf=x]').onclick=()=>PS.closePanel(k);
        new ResizeObserver(()=>{if(!w.isConnected)return;const r=w.getBoundingClientRect();if(r.width&&(Math.abs(r.width-P.w)>1||Math.abs(r.height-P.h)>1)){P.w=r.width;P.h=r.height;save()}}).observe(w)}
      Object.assign(w.style,{left:P.x+'px',top:P.y+'px',width:(P.w||260)+'px',height:(P.h||340)+'px'});const bd=w.querySelector('.pfbody');if(EL[k].parentNode!==bd)bd.appendChild(EL[k]);EL[k].hidden=false;if(k==='hist'&&PS.histInto){if(EL.hist.__draw)EL.hist.__draw();else PS.histInto(EL.hist)}}}
  let ZF=60;const front=w=>{w.style.zIndex=++ZF};
  const dockBack=k=>{delete C.fl[k];const gi=k==='layers'?1:0;if(where(k)<0)C.g[gi].push(k);C.act[where(k)]=k;save();render()};
  const floatOut=(k,x,y)=>{const gi=where(k);if(gi>=0)C.g[gi]=C.g[gi].filter(q=>q!==k);C.fl=C.fl||{};const r=EL[k].getBoundingClientRect();C.fl[k]={x:Math.max(0,Math.min(innerWidth-280,x??(innerWidth/2-140))),y:Math.max(0,Math.min(innerHeight-200,y??120)),w:Math.max(220,r.width||260),h:Math.min(innerHeight-80,Math.max(240,r.height||360))};save();render();FW[k]&&front(FW[k])};
  PS.floatPanel=floatOut;PS.dockPanel=dockBack;
  /* タブをドックの外へドラッグして放すと切り離す（イラレと同じ） */
  document.addEventListener('dragover',e=>{if([...(e.dataTransfer?.types||[])].includes('text/x-ptab')&&!e.target.closest?.('#dock,.dgrp'))e.preventDefault()});
  document.addEventListener('drop',e=>{const k=e.dataTransfer&&e.dataTransfer.getData('text/x-ptab');if(!k||e.target.closest?.('#dock,.dgrp'))return;e.preventDefault();floatOut(k,e.clientX-40,e.clientY-12)});
  const show=k=>{if(!NM[k])return;if(FL(k)){render();FW[k]&&front(FW[k]);return}let gi=where(k);if(gi<0&&k==='msize'){floatMsize();return}if(gi<0){const at=C.at&&C.at[k];gi=at?at[0]:k==='layers'?1:0;C.g[gi].splice(at?at[1]:C.g[gi].length,0,k)}C.act[gi]=k;if(dock.classList.contains('off')&&dt)dt.click();save();X().store.set('dtab',k);render()};
  /* モデルのサイズは、はじめから浮いた小窓で出す（プロパティのすぐ左） */
  const floatMsize=()=>{const P=(C.lp||{}).msize||{},w=P.w||250,h=Math.min(innerHeight-20,P.h||530),d=dock.getBoundingClientRect(),x=P.x??((d.width?d.left:innerWidth)-w-16),y=P.y??90;C.fl=C.fl||{};C.fl.msize={x:Math.max(0,Math.min(innerWidth-w,x)),y:Math.max(0,Math.min(innerHeight-h-6,y)),w,h};save();render();FW.msize&&front(FW.msize)};
  PS.togglePanel=k=>PS.panelOpen(k)?PS.closePanel(k):show(k);
  PS.showPanel=show;PS.closePanel=k=>{if(FL(k)){(C.lp=C.lp||{})[k]=C.fl[k];/* 次に出す時も同じ場所・大きさ */delete C.fl[k];save();render();return}const gi=where(k);if(gi<0)return;(C.at=C.at||{})[k]=[gi,C.g[gi].indexOf(k)];/* 次に出す時に元の位置へ戻す */C.g[gi]=C.g[gi].filter(x=>x!==k);save();render()};PS.panelOpen=k=>!!FL(k)||(where(k)>=0&&!dock.classList.contains('off'));/* タブが出ていれば true（後ろのタブでも） */
  PS.dockReset=()=>{C=JSON.parse(JSON.stringify(DEF));save();render()};
  t.onclick=e=>{const b=e.target.closest('[data-t]');if(b)show(b.dataset.t)};
  bar.addEventListener('click',e=>{const b=e.target.closest('.dkic [data-t]');if(b)show(b.dataset.t)});
  for(const g of GR){const tb=g.querySelector('.gtabs');
    tb.addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(b)show(b.dataset.t)});
    tb.addEventListener('dragstart',e=>{const b=e.target.closest('[data-t]');if(!b)return;e.dataTransfer.setData('text/x-ptab',b.dataset.t);e.dataTransfer.effectAllowed='move'});
    g.addEventListener('dragover',e=>{if([...e.dataTransfer.types].includes('text/x-ptab')){e.preventDefault();g.classList.add('dtov')}});g.addEventListener('dragleave',e=>{if(!g.contains(e.relatedTarget))g.classList.remove('dtov')});
    g.addEventListener('drop',e=>{const k=e.dataTransfer.getData('text/x-ptab');g.classList.remove('dtov');if(!k)return;e.preventDefault();const gi=+g.dataset.g,from=where(k);C.g[from]=C.g[from].filter(x=>x!==k);const ob=e.target.closest('.gtabs [data-t]');const L=C.g[gi];const at=ob?L.indexOf(ob.dataset.t):L.length;L.splice(at<0?L.length:at,0,k);C.act[gi]=k;save();render()});
    tb.addEventListener('contextmenu',e=>{const b=e.target.closest('[data-t]');if(!b)return;e.preventDefault();const k=b.dataset.t,gi=where(k);document.querySelector('.lymenu')?.remove();const M=document.createElement('div');M.className='lymenu';M.innerHTML=`<button data-m="mv">${gi?'上の段へ移動':'下の段へ移動'}</button><button data-m="fl">「${NM[k]}」を切り離す（別ウィンドウ）</button><button data-m="close">「${NM[k]}」を閉じる</button>${k==='panel'?'<button data-m="sec">表示項目を選ぶ…</button>':''}<hr><button data-m="reset">パネルの配置を元に戻す</button>`;document.body.appendChild(M);M.style.left=Math.min(innerWidth-M.offsetWidth-6,e.clientX)+'px';M.style.top=Math.min(innerHeight-M.offsetHeight-6,e.clientY)+'px';
      const close=()=>{M.remove();document.removeEventListener('pointerdown',out,true)},out=q=>{if(!M.contains(q.target))close()};setTimeout(()=>document.addEventListener('pointerdown',out,true));
      M.onclick=q=>{const c=q.target.closest('[data-m]');if(!c)return;close();if(c.dataset.m==='mv'){C.g[gi]=C.g[gi].filter(x=>x!==k);C.g[1-gi].push(k);C.act[1-gi]=k;save();render()}if(c.dataset.m==='close')PS.closePanel(k);if(c.dataset.m==='sec')secDlg();if(c.dataset.m==='fl')floatOut(k,e.clientX-60,e.clientY+10);if(c.dataset.m==='reset')PS.dockReset()}})}
  /* 上下の境目をドラッグで大きさを変える */
  {let dn=null;SP.addEventListener('pointerdown',e=>{dn={y:e.clientY,sp:C.sp};SP.setPointerCapture(e.pointerId)});SP.addEventListener('pointermove',e=>{if(!dn)return;const H=G0.offsetHeight+G1.offsetHeight||1;C.sp=Math.max(.12,Math.min(.88,dn.sp+(e.clientY-dn.y)/H));G0.style.flex=`${C.sp} 1 0`;G1.style.flex=`${1-C.sp} 1 0`});SP.addEventListener('pointerup',()=>{if(dn){dn=null;save()}})}
  wirePanels(DRAW,EL);
  render()}

/* ---------- ウィンドウメニューから開くパネル：情報・変形・整列・ナビゲーター・寸法・パーツ一覧 ---------- */
function wirePanels(DRAW,EL){const app=()=>A(),Gg=()=>PS.G,E=()=>PS.editor,f1=v=>app().fmtN?app().fmtN(v):(+v).toFixed(1),U=()=>app().uLabel?app().uLabel():'cm';
  const selPieces=()=>{const s=app().sel;if(!s||!s.p)return[];const ids=[s.p,...(s.multi||[])];return ids.map(id=>app().st.pieces.find(P=>P.id===id)).filter(Boolean)};
  const box=L=>{let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const P of L){const b=Gg().bbox(Gg().flat(P.pts));x0=Math.min(x0,b.x0+P.ox);y0=Math.min(y0,b.y0+P.oy);x1=Math.max(x1,b.x0+b.w+P.ox);y1=Math.max(y1,b.y0+b.h+P.oy)}return L.length?{x0,y0,w:x1-x0,h:y1-y0}:null};
  const area=P=>Math.abs(Gg().area(Gg().flat(P.pts)));const perim=P=>{let t=0;const n=P.pts.length;for(let i=0;i<(P.open?n-1:n);i++)t+=Gg().segLen(P,i);return t};
  /* 情報：カーソル位置・選択の大きさ・周囲・面積 */
  let cur={x:0,y:0};const svg=$('#svg');if(svg)svg.addEventListener('pointermove',e=>{if(EL.info.hidden)return;const m=svg.getScreenCTM();if(!m)return;const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const q=p.matrixTransform(m.inverse());cur=q;const a=EL.info.querySelector('[data-i=xy]');if(a)a.textContent=`X ${f1(q.x)}　Y ${f1(q.y)} ${U()}`});
  DRAW.info=el=>{const L=selPieces(),b=box(L),s=app().sel;let h=`<div class="lyh"><span>情報</span></div><div class="ipn"><div data-i="xy">X ${f1(cur.x)}　Y ${f1(cur.y)} ${U()}</div>`;
    if(b)h+=`<div>W ${f1(b.w)}　H ${f1(b.h)} ${U()}</div><div>選択 ${L.length} パーツ</div>`;
    if(L.length===1){const P=L[0];h+=`<div>周囲 ${f1(perim(P))} ${U()}</div><div>面積 ${f1(area(P))} ${U()}²</div>`;if(s.type==='edge')h+=`<div>この辺 ${f1(Gg().segLen(P,s.i))} ${U()}</div>`}
    h+='</div>';if(el.dataset.h!==h){el.dataset.h=h;el.innerHTML=h}};
  /* 変形：X・Y・W・H・回転（選んだ物まとめて） */
  DRAW.xform=el=>{const L=selPieces(),b=box(L);if(!b){el.innerHTML='<div class="lyh"><span>変形</span></div><p class="note">パーツを選ぶと、位置・大きさ・回転を変えられます。</p>';el.dataset.h='';return}
    const rp=+app().opt.refPt||0,rx=(rp%3)/2,ry=Math.floor(rp/3)/2;const k=JSON.stringify([b.x0,b.y0,b.w,b.h,L.length,rp].map(v=>+(+v).toFixed(2)));if(el.dataset.h===k||el.querySelector('input:focus'))return;el.dataset.h=k;
    el.innerHTML=`<div class="lyh"><span>変形</span><span class="cnt">${L.length} パーツ</span></div><div class="row"><label>基準点</label><div class="refpt" title="基準点（X・Y・拡大縮小・回転の基準）">${[0,1,2,3,4,5,6,7,8].map(i=>`<button data-xrp="${i}" class="${i===rp?'on':''}" aria-label="基準点 ${i+1}"></button>`).join('')}</div></div><div class="xpg">${[['x','X',b.x0+b.w*rx-app().org().x],['y','Y',b.y0+b.h*ry-app().org().y],['w','W',b.w],['h','H',b.h],['a','回転 °',0]].map(([k2,l,v])=>`<label><span>${l}</span><input data-xf="${k2}" type="number" step="0.1" value="${+(+v).toFixed(4)}"></label>`).join('')}</div><label class="xpk"><input type="checkbox" data-xf="keep" ${app().opt.xfKeep!==false?'checked':''}> 縦横比を保つ</label><div class="btns"><button class="btn sm" data-xb="fh">⇋ 水平反転</button><button class="btn sm" data-xb="fv">⇵ 垂直反転</button></div>`};
  EL.xform.addEventListener('change',e=>{const i=e.target.closest('[data-xf]');if(!i)return;const a=app(),L=selPieces(),b=box(L);if(!b)return;const k=i.dataset.xf;if(k==='keep'){a.opt.xfKeep=i.checked;X().store.set('opt',a.opt);return}let v=+i.value;if(!isFinite(v))return;const Ed=E();if(k==='x'||k==='y')v+=a.org()[k];const rp=+a.opt.refPt||0,ref={x:b.x0+b.w*(rp%3)/2,y:b.y0+b.h*Math.floor(rp/3)/2};
    if(k==='x'||k==='y'){if(Ed.xMove)Ed.xMove(k==='x'?v-ref.x:0,k==='y'?v-ref.y:0,false);else a.apply(()=>{for(const P of L){if(k==='x')P.ox+=v-ref.x;else P.oy+=v-ref.y}return true})}
    else if(k==='w'||k==='h'){if(v<=0)return;let sx=k==='w'?v/b.w:1,sy=k==='h'?v/b.h:1;if(a.opt.xfKeep!==false){if(k==='w')sy=sx;else sx=sy}if(Ed.xScale)Ed.xScale(sx,sy,ref)}
    else if(k==='a'){if(v&&Ed.xRot)Ed.xRot(v,ref)}EL.xform.dataset.h='';DRAW.xform(EL.xform)});
  EL.xform.addEventListener('click',e=>{const r=e.target.closest('[data-xrp]');if(r){const a=app();a.opt.refPt=+r.dataset.xrp;X().store.set('opt',a.opt);EL.xform.dataset.h='';DRAW.xform(EL.xform);if(a.panel)a.panel();return}const b=e.target.closest('[data-xb]');if(!b)return;const pb=document.querySelector(`#panel [data-a="${b.dataset.xb==='fh'?'flipH':'flipV'}"]`);if(pb)pb.click();else X().toast('パーツを選んでください')});
  A().mszWire(EL.msize);DRAW.msize=()=>A().mszDraw();
  /* 整列：プロパティの整列ボタンと同じ処理を呼ぶ */
  DRAW.align=el=>{const n=selPieces().length;const h=`<div class="lyh"><span>整列</span><span class="cnt">${n} パーツ</span></div>`+(n>1?`<div class="btns al">${[['l','左'],['c','左右中央'],['r','右'],['t','上'],['m','上下中央'],['b','下']].map(([k,l])=>`<button class="btn sm" data-al="${k}">${l}</button>`).join('')}</div><div class="btns">${[['dh','左右に等間隔'],['dv','上下に等間隔']].map(([k,l])=>`<button class="btn sm" data-al="${k}">${l}</button>`).join('')}</div>`:'<p class="note">2つ以上選ぶと整列できます（Shift＋クリックで複数選択）。</p>');if(el.dataset.h!==h){el.dataset.h=h;el.innerHTML=h}};
  EL.align.addEventListener('click',e=>{const b=e.target.closest('[data-al]');if(!b)return;const k=b.dataset.al;const pb=document.querySelector(`#panel .al [data-al="${k}"],#panel [data-a="al${k}"],#panel [data-a="align-${k}"],#panel [data-align="${k}"]`);if(pb){pb.click();return}const a=app();if(a.alignSel){a.alignSel(k);return}alignHere(k)});
  const alignHere=k=>{const a=app(),L=selPieces();if(L.length<2)return;const B=box(L);a.apply(()=>{if(k==='dh'||k==='dv'){const S=L.map(P=>({P,b:Gg().bbox(Gg().flat(P.pts))})).sort((p,q)=>k==='dh'?(p.b.x0+p.P.ox)-(q.b.x0+q.P.ox):(p.b.y0+p.P.oy)-(q.b.y0+q.P.oy));const tot=S.reduce((t,o)=>t+(k==='dh'?o.b.w:o.b.h),0),gap=((k==='dh'?B.w:B.h)-tot)/(S.length-1);let c=k==='dh'?B.x0:B.y0;for(const o of S){if(k==='dh'){o.P.ox+=c-(o.b.x0+o.P.ox);c+=o.b.w+gap}else{o.P.oy+=c-(o.b.y0+o.P.oy);c+=o.b.h+gap}}return true}
      for(const P of L){const b=Gg().bbox(Gg().flat(P.pts)),x=b.x0+P.ox,y=b.y0+P.oy;if(k==='l')P.ox+=B.x0-x;if(k==='r')P.ox+=B.x0+B.w-(x+b.w);if(k==='c')P.ox+=B.x0+B.w/2-(x+b.w/2);if(k==='t')P.oy+=B.y0-y;if(k==='b')P.oy+=B.y0+B.h-(y+b.h);if(k==='m')P.oy+=B.y0+B.h/2-(y+b.h/2)}return true})};
  /* ナビゲーター：全体の縮図。赤い枠が今見えている範囲。クリック・ドラッグでそこへ移動 */
  DRAW.nav=el=>{const a=app(),st=a.st,Ed=E();if(!Ed||!Ed.view)return;const L=st.pieces.filter(P=>!P.hidden&&P.pts&&P.pts.length);const b=box(L)||{x0:0,y0:0,w:100,h:100},v=Ed.view;const x0=Math.min(b.x0,v.x),y0=Math.min(b.y0,v.y),x1=Math.max(b.x0+b.w,v.x+v.w),y1=Math.max(b.y0+b.h,v.y+v.h),m=(x1-x0)*.04;
    const vb=[x0-m,y0-m,x1-x0+2*m,y1-y0+2*m];const h=`<div class="lyh"><span>ナビゲーター</span></div><svg class="navs" viewBox="${vb.map(n=>n.toFixed(1)).join(' ')}" preserveAspectRatio="xMidYMid meet">${L.map(P=>`<path d="${'M'+Gg().flat(P.pts).map(p=>`${(p.x+P.ox).toFixed(1)} ${(p.y+P.oy).toFixed(1)}`).join('L')}Z" class="navp"/>`).join('')}<rect class="navv" x="${v.x}" y="${v.y}" width="${v.w}" height="${v.h}" vector-effect="non-scaling-stroke"/></svg><div class="navz"><button class="btn sm" data-nz="out">−</button><span>${Math.round((a.zoomPct&&a.zoomPct())||0)||''}</span><button class="btn sm" data-nz="in">＋</button><button class="btn sm" data-nz="fit">全体</button></div>`;if(el.dataset.h!==h){el.dataset.h=h;el.innerHTML=h}};
  {let dn=false;const go=e=>{const s=EL.nav.querySelector('svg.navs'),Ed=E();if(!s||!Ed||!Ed.view)return;const m=s.getScreenCTM();const p=s.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const q=p.matrixTransform(m.inverse());const v=Ed.view;v.x=q.x-v.w/2;v.y=q.y-v.h/2;Ed.render()};
    EL.nav.addEventListener('pointerdown',e=>{if(!e.target.closest('svg.navs'))return;dn=true;EL.nav.setPointerCapture(e.pointerId);go(e)});EL.nav.addEventListener('pointermove',e=>{if(dn)go(e)});EL.nav.addEventListener('pointerup',()=>dn=false);
    EL.nav.addEventListener('click',e=>{const b=e.target.closest('[data-nz]');if(!b)return;const Ed=E(),v=Ed.view;if(b.dataset.nz==='fit'){Ed.fit();Ed.render();return}const k=b.dataset.nz==='in'?.8:1.25,cx=v.x+v.w/2,cy=v.y+v.h/2;v.w*=k;v.h*=k;v.x=cx-v.w/2;v.y=cy-v.h/2;Ed.render()})}
  /* 寸法：選んだパーツの辺の長さの一覧（数字を変えると長さが変わる）・周囲・面積 */
  DRAW.dims=el=>{const L=selPieces(),P=L[0];if(!P||!P.pts||P.pts.length<2){const h='<div class="lyh"><span>寸法</span></div><p class="note">パーツを選ぶと辺の長さが出ます。数字で変えられます。</p>';if(el.dataset.h!==h){el.dataset.h=h;el.innerHTML=h}return}
    const n=P.pts.length,m=P.open?n-1:n,rows=[];for(let i=0;i<m;i++)rows.push([i,Gg().segLen(P,i),Gg().curve?Gg().curve(P.pts[i],P.pts[(i+1)%n]):false]);
    const h=`<div class="lyh"><span>寸法：${esc(P.name||'')}</span><span class="cnt">${m} 辺</span></div><table class="dmt"><tr><th>辺</th><th>長さ (${U()})</th><th></th></tr>${rows.map(([i,l,c])=>`<tr data-e="${i}"><td>${i+1}</td><td><input type="number" step="0.1" data-de="${i}" value="${+l.toFixed(4)}"></td><td>${c?'曲線':''}</td></tr>`).join('')}</table><div class="ipn"><div>周囲 ${f1(perim(P))} ${U()}</div><div>面積 ${f1(area(P))} ${U()}²</div></div>`;
    if(el.dataset.h!==h&&!el.querySelector('input:focus')){el.dataset.h=h;el.innerHTML=h}};
  EL.dims.addEventListener('change',e=>{const i=e.target.closest('[data-de]');if(!i)return;const a=app(),P=selPieces()[0];if(!P)return;const k=+i.dataset.de,v=+i.value;if(!(v>0))return;if(a.setEdgeLen){a.setEdgeLen(P,k,v);return}if(Gg().setSegLen){a.apply(()=>{Gg().setSegLen(P,k,v);return true});return}a.select({type:'edge',p:P.id,i:k});const inp=document.querySelector('#panel [data-k="edge.len"]');if(inp){inp.value=v;inp.dispatchEvent(new Event('change',{bubbles:true}))}});
  EL.dims.addEventListener('pointerover',e=>{const r=e.target.closest('tr[data-e]');if(!r)return;const P=selPieces()[0];if(P&&PS.editor.flashEdge)PS.editor.flashEdge(P,+r.dataset.e)});
  /* パーツ一覧：名前・番号・枚数・大きさ・面積。クリックで選ぶ */
  DRAW.plist=el=>{const a=app(),st=a.st,s=a.sel,sel=new Set([s.p,...(s.multi||[])].filter(Boolean));const all=st.pieces.filter(P=>P.kind!=='line'&&P.pts&&P.pts.length>2);
    const q=(PL.q||'').trim().toLowerCase(),fn=P=>(PS.cloth.FAB[P.fabric]||{}).name||P.fabric||'';let L=all.filter(P=>!q||(P.name||'').toLowerCase().includes(q)||fn(P).toLowerCase().includes(q));
    const bb=new Map(L.map(P=>[P.id,Gg().bbox(Gg().flat(P.pts))])),key={name:P=>P.name||'',cut:P=>+P.cut||1,w:P=>bb.get(P.id).w,h:P=>bb.get(P.id).h,area:P=>area(P),fab:fn}[PL.k];
    if(key){L=L.slice().sort((x,y)=>{const A=key(x),B=key(y);return(typeof A==='string'?A.localeCompare(B,'ja'):A-B)*PL.d})}
    const th=(k,l)=>`<th data-ps="${k}" class="pls${PL.k===k?' on':''}" title="クリックで並べ替え">${l}${PL.k===k?(PL.d>0?' ▲':' ▼'):''}</th>`;
    const h=`<div class="lyh"><span>パーツ一覧</span><span class="cnt">${q?L.length+'／':''}${all.length}</span></div><div class="plq"><input type="search" placeholder="名前・生地で探す" value="${esc(PL.q||'')}" data-plq></div><table class="dmt pl"><tr><th></th>${th('name','名前')}${th('fab','生地')}${th('cut','枚数')}${th('w','W')}${th('h','H')}${th('area','面積')}</tr>${L.map(P=>{const b=bb.get(P.id);return `<tr data-pp="${P.id}" data-prow="${P.id}" class="${sel.has(P.id)?'on':''}${P.hidden?' hid':''}" title="ダブルクリックで名前を変える"><td class="plb"><button data-pv="${P.id}" title="${P.hidden?'表示する':'隠す'}">${P.hidden?'○':'●'}</button><button data-pk="${P.id}" title="${P.locked?'ロックを外す':'ロック'}">${P.locked?'🔒':'·'}</button></td><td>${esc(P.name||'')}</td><td>${esc(fn(P))}</td><td>${P.cut??1}</td><td>${f1(b.w)}</td><td>${f1(b.h)}</td><td>${f1(area(P))}</td></tr>`}).join('')}</table><div class="ipn"><div>合計面積 ${f1(all.reduce((t,P)=>t+area(P)*(+P.cut||1),0))} ${U()}²</div></div>`;
    if(el.dataset.h!==h){const f=document.activeElement&&document.activeElement.matches('[data-plq]'),cp=f?document.activeElement.selectionStart:0;el.dataset.h=h;el.innerHTML=h;if(f){const i=el.querySelector('[data-plq]');i.focus();i.setSelectionRange(cp,cp)}}};
  EL.plist.addEventListener('input',e=>{if(e.target.matches('[data-plq]')){PL.q=e.target.value;DRAW.plist(EL.plist)}});
  EL.plist.addEventListener('dblclick',e=>{const r=e.target.closest('tr[data-pp]');if(!r||e.target.closest('button'))return;const a=app(),P=a.st.pieces.find(x=>x.id===r.dataset.pp);if(!P)return;const td=r.children[1],inp=document.createElement('input');inp.value=P.name||'';inp.className='plren';td.textContent='';td.appendChild(inp);inp.focus();inp.select();
    const done=ok=>{const v=inp.value.trim();if(ok&&v&&v!==P.name)a.apply(()=>{P.name=v;return true});el2();},el2=()=>{EL.plist.dataset.h='';DRAW.plist(EL.plist)};inp.addEventListener('keydown',ev=>{ev.stopPropagation();if(ev.key==='Enter')done(true);if(ev.key==='Escape')done(false)});inp.addEventListener('blur',()=>done(true))});
  EL.plist.addEventListener('click',e=>{const a=app();const sh=e.target.closest('[data-ps]');if(sh){const k=sh.dataset.ps;if(PL.k===k)PL.d=-PL.d;else{PL.k=k;PL.d=1}DRAW.plist(EL.plist);return}
    const pv=e.target.closest('[data-pv]'),pk=e.target.closest('[data-pk]');if(pv||pk){const P=a.st.pieces.find(x=>x.id===(pv||pk).dataset[pv?'pv':'pk']);if(P)a.apply(()=>{if(pv)P.hidden=!P.hidden;else P.locked=!P.locked;return true});X().scheduleRebuild&&pv&&X().scheduleRebuild();DRAW.plist(EL.plist);return}
    const r=e.target.closest('tr[data-pp]');if(!r||e.target.closest('input'))return;if((e.shiftKey||e.metaKey||e.ctrlKey)&&a.sel.type==='piece'){const cur=[a.sel.p,...(a.sel.multi||[])];const L2=cur.includes(r.dataset.pp)?cur.filter(x=>x!==r.dataset.pp):[...cur,r.dataset.pp];a.select(L2.length?{type:'piece',p:L2[0],multi:L2.slice(1)}:{type:null})}else a.select({type:'piece',p:r.dataset.pp})})}
/* ---------- プロパティ・レイヤーの見出しを押して開閉（閉じた見出しは覚えておく） ---------- */
function folds(){const box=$('#panel');if(!box||box.dataset.fw)return;box.dataset.fw=1;const KEY='folds',get=()=>new Set(X().store.get(KEY,[])),put=S=>X().store.set(KEY,[...S]);
  const key=h=>h.textContent.replace(/[0-9０-９]+/g,'#').replace(/[▾▸]/g,'').trim().slice(0,24);
  const apply=()=>{const S=get();box.querySelectorAll('h3').forEach(h=>{h.classList.add('fh');const c=S.has(key(h));h.classList.toggle('cl',c);let n=h.nextElementSibling;while(n&&!/^H[23]$/.test(n.tagName)&&!n.classList.contains('secft')){n.classList.toggle('fold-hid',c);n=n.nextElementSibling}})};
  new MutationObserver(apply).observe(box,{childList:true});
  apply();
  box.addEventListener('click',e=>{const h=e.target.closest('h3.fh');if(!h||e.target.closest('button,input,select,a'))return;const S=get(),k=key(h);S.has(k)?S.delete(k):S.add(k);put(S);apply()})}

/* ---------- プロパティの表示項目：いる見出しだけを出す（隠した物は store の pnHide に覚える） ----------
   ここに載せていない見出し（選んだ縫製・ボタン・内部線そのものの設定など）はいつも出す */
const SECS=[
 ['何も選んでいない時',[['ドキュメント'],['定規とグリッド'],['ガイド'],['スナップオプション']]],
 ['ツール',[['アンカーとハンドル'],['ツール設定',/^(ツール設定|回転$|アイロン$|はさみ$|ボタンの種類集)/]]],
 ['パーツ・線・文字を選んだ時',[['変形'],['アピアランス'],['アンカーポイント'],['辺',/^(辺|選んだ辺|セグメント)/],['パーツ',/^(パーツ|パス)$/],['布の物性'],['凹凸の質感（ノーマルマップ）'],['マイ生地'],['配置（3D）',/^(配置（3D）|3Dの配置)/],['地の目'],['外観'],['情報'],['クイック操作'],['整列'],['パスファインダー'],['文字'],['段落']]],
 ['いつも出ている項目',[['オブジェクト'],['グレーディング',/^(グレーディング|この点のグレーディング)/],['合印（ノッチ）合わせチェック'],['縫い目の長さチェック'],['カラーウェイ'],['コメント'],['メモ'],['風'],['下絵（トレース用）'],['配置（自動）',/^配置$/],['シミュレーション']]]];
const SECL=SECS.flatMap(g=>g[1]);
/* 見出しの文字 → 項目の名前。数や名前が付く見出し（整列（3つ選択中）など）は（ の前で見分ける */
const secOf=h=>{const t=(h.firstChild&&h.firstChild.__ja||h.textContent).trim(),b=t.replace(/[（ 　].*$/,'');if(b==='ガイド'&&A().sel&&A().sel.type)return null;const x=SECL.find(([n,re])=>re?re.test(t):n===t)||SECL.find(([n,re])=>!re&&n===b);return x?x[0]:null};
const secGet=()=>new Set(X().store.get('pnHide',[]).filter(k=>SECL.some(x=>x[0]===k)));
const secPut=S=>{X().store.set('pnHide',[...S]);secApply()};
function secApply(){const box=$('#panel');if(!box)return;const S=secGet();box.querySelectorAll(':scope>h3').forEach(h=>{if(!h.dataset.sec)h.dataset.sec=secOf(h)||'-';const c=S.has(h.dataset.sec);h.classList.toggle('sec-hid',c);let n=h.nextElementSibling;while(n&&!/^H[23]$/.test(n.tagName)&&!n.classList.contains('secft')){n.classList.toggle('sec-hid',c);n=n.nextElementSibling}});
  let f=box.querySelector(':scope>.secft');if(!f){f=document.createElement('div');f.className='secft btns';f.innerHTML='<button type="button" class="btn sm"></button>';f.firstChild.onclick=secDlg;box.appendChild(f)}f.firstChild.textContent=S.size?`表示項目を選ぶ…（${S.size} 個を非表示）`:'表示項目を選ぶ…'}
/* メニューなどから隠した項目へ飛んだ時は、その項目を出し直す */
function secReveal(h){const k=h&&h.dataset.sec,S=secGet();if(!S.has(k))return;S.delete(k);secPut(S);X().toast(`隠していた「${k}」を表示に戻しました`)}
function secDlg(){if(document.querySelector('.dlg.secd'))return;const old=secGet(),S=new Set(old),d=document.createElement('div');d.className='dlg secd';
  d.innerHTML=`<form><h3>プロパティの表示項目</h3><p class="note">オフの項目はプロパティに出ません（設定は消えません）。</p><div class="secl">${SECS.map(([g,L])=>`<fieldset><legend>${g}</legend>${L.map(([n])=>`<label><input type="checkbox" data-sk="${n}"> <span>${n}</span></label>`).join('')}</fieldset>`).join('')}</div><div class="btns" style="justify-content:space-between"><span><button type="button" class="btn" data-all="1">すべて表示</button> <button type="button" class="btn" data-all="0">すべて外す</button></span><span><button type="button" class="btn" data-x>キャンセル</button> <button class="btn primary">OK</button></span></div></form>`;
  const sync=()=>d.querySelectorAll('[data-sk]').forEach(c=>{c.checked=!S.has(c.dataset.sk)}),cancel=()=>{secPut(old);d.remove()};sync();document.body.appendChild(d);
  d.addEventListener('change',e=>{const c=e.target.closest('[data-sk]');if(!c)return;c.checked?S.delete(c.dataset.sk):S.add(c.dataset.sk);secPut(S)});
  d.addEventListener('click',e=>{const a=e.target.closest('[data-all]');if(a){S.clear();if(a.dataset.all==='0')for(const x of SECL)S.add(x[0]);sync();secPut(S)}else if(e.target.closest('[data-x]'))cancel()});
  d.addEventListener('submit',e=>{e.preventDefault();d.remove()});d.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')cancel()});d.querySelector('[data-sk]').focus()}
/* 見出しを右クリック → その項目を隠す */
function secMenu(){$('#panel').addEventListener('contextmenu',e=>{const h=e.target.closest('h3');if(!h||!h.dataset.sec)return;e.preventDefault();document.querySelector('.lymenu')?.remove();const k=h.dataset.sec,M=document.createElement('div');M.className='lymenu';M.innerHTML=(k!=='-'?`<button data-m="hide">「${k}」を隠す</button>`:'')+'<button data-m="sec">表示項目を選ぶ…</button>';document.body.appendChild(M);M.style.left=Math.min(innerWidth-M.offsetWidth-6,e.clientX)+'px';M.style.top=Math.min(innerHeight-M.offsetHeight-6,e.clientY)+'px';
  const close=()=>{M.remove();document.removeEventListener('pointerdown',out,true)},out=q=>{if(!M.contains(q.target))close()};setTimeout(()=>document.addEventListener('pointerdown',out,true));
  M.onclick=q=>{const c=q.target.closest('[data-m]');if(!c)return;close();if(c.dataset.m==='sec')secDlg();else{const S=secGet();S.add(k);secPut(S);X().toast(`「${k}」を隠しました（パネルの下の「表示項目を選ぶ…」で戻せます）`)}}})}
PS.panelSec={apply:secApply,reveal:secReveal,dlg:secDlg};

/* ---------- 更新タブ：今やっている作業／できた作業 ---------- */
function changes(){const el=$('#changes');if(!el||!PS.changes)return;const C=PS.changes;
  el.innerHTML=`<div class="lyh"><span>今やっている作業</span><span class="cnt">${C.doing.length}</span></div><ul class="chl doing">${C.doing.map(x=>`<li><i class="cdot"></i>${esc(x)}</li>`).join('')}</ul>`
    +C.done.map((d,k)=>`<div class="lyh"><span>v${esc(d.v)}${k===0?' <b class="cnew">いまの版</b>':''}</span><span class="cnt">できた作業</span></div><ul class="chl">${d.items.map(x=>`<li><i class="cok">✓</i>${esc(x)}</li>`).join('')}</ul>`).join('')}
function newsCheck(){if(!PS.changes)return;const v=PS.changes.done[0].v,seen=X().store.get('seenVer',null);if(seen===v)return;const d=document.querySelector('#dtabs .ndot');if(d)d.hidden=false;
  if(seen){X().toast(`v${v} に更新しました：${PS.changes.done[0].items.slice(0,2).join('・')}…（${PS.panelOpen&&PS.panelOpen('changes')?'右の「更新」タブ':'ウィンドウ → 更新'}で一覧）`)}else X().store.set('seenVer',v)}
function bar(){const cv=$('#cv');if(!cv||$('#cbar'))return;const b=document.createElement('div');b.id='cbar';b.className='cbar';cv.appendChild(b)}
function init(){if(!window.__ps||!A().st){setTimeout(init,200);return}for(const ev of ['pointerdown','keydown','contextmenu','dragstart'])document.addEventListener(ev,pinLy,true);{const app=A(),oc=app.commit;app.commit=function(snap,...r){try{zFix(snap)}catch(e){console.warn(e)}return oc.call(this,snap,...r)};app.sortByLayer=()=>sortByLayer(app.st)}tabs();bar();wireCbar();wireLayers();folds();secApply();secMenu();setTimeout(newsCheck,1500);
  document.addEventListener('pointerdown',e=>{if(!(e.target.closest&&e.target.closest('#mbar,.mdrop,.lymenu')))lyDel=null},true);
  let last='';document.addEventListener('pointerdown',e=>{if(e.target.closest&&e.target.closest('#layers,#seamsTab'))window.__lyPress=1},true);document.addEventListener('pointerup',()=>{setTimeout(()=>{window.__lyPress=0},0)},true);/* ドラッグで移したあとは pointerup が来ないことがあるので、ここでも押しっぱなし扱いを解く（パネルが固まらないように） */for(const ev of ['pointercancel','dragend','drop'])document.addEventListener(ev,()=>{setTimeout(()=>{window.__lyPress=0},0)},true);document.addEventListener('pointermove',e=>{if(window.__lyPress&&!e.buttons)window.__lyPress=0},true);document.addEventListener('dragstart',e=>{if(e.target.closest&&e.target.closest('#layers,#seamsTab'))window.__lyDrag=1},true);document.addEventListener('dragend',()=>{window.__lyDrag=0;window.__lyPress=0},true);document.addEventListener('drop',()=>{setTimeout(()=>{window.__lyDrag=0},0)},true);
setInterval(()=>{if(document.hidden||window.__lyDrag||window.__lyPress)return;const app=A();if(!app.st)return;const k=JSON.stringify([app.sel,app.st.pieces.length,app.st.seams.length])+app.st.pieces.map(P=>P.name+P.hidden+P.locked+P.color+P.ox+P.oy+P.pts.length+P.lyr+P.grp+(P.lines||[]).length).join('|')+JSON.stringify(app.st.layers||0)+JSON.stringify(app.st.texts||0)+JSON.stringify((app.st.guides||[]).map(g=>[g.id,g.hidden,g.locked,g.lyr,g.z,g.name]))+JSON.stringify(app.st.grpNames||0)+JSON.stringify(app.st.grpPar||0)+!!app.opt.glock+app.st.pieces.map(P=>[...(P.lines||[]),...(P.shapes||[])].map(l=>[l.id,l.hidden,l.locked,l.lyr,l.z,l.name]).join()).join('|')+app.st.seams.map(m=>(m.hidden?1:0)+''+(m.locked?1:0)).join('')+app.st.seamsHidden+app.st.seamsLocked+(()=>{const P=app.sel&&app.sel.p&&app.st.pieces.find(q=>q.id===app.sel.p);if(!P)return'';let h=0;for(const q of P.pts)h=(h*31+q.x*7+q.y*13)%1e9;return'#'+h.toFixed(2)})();/* 何か変わったときだけ描き直す（毎回描き直すとカクつく） */if(k!==last){if(!(document.activeElement&&document.activeElement.closest('#cbar,#layers input'))){cbar();layers()}last=k}},250)}
init();
PS.layers={popMenu,delHi,cbar,layers,locate,itemsOf,okM,newLayer:o=>{pinLy();newLayer(o)}};
/* すべてを選択（2D）：表示中でロックしていない物を、種類に関係なく全部 */PS.selAll=()=>{const st=A().st;ensureLayers(st);const M=okM(joinM(st.layers.map(L=>itemsOf('L'+L.id))));if(A().opt.guides===false)M.D=[];if(A().opt.txtHide)M.T=[];setSel(M)};
})();
