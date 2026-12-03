/* 2D画面をイラストレーター＋パターンCAD風に：
   ・上のコントロールバー（選んだものに合わせて X/Y/W/H・整列・パスファインダー・点の角/なめらか）
   ・右の「レイヤー」パネル（パーツの表示/ロック/色/名前・縫い合わせ一覧・クリックで選択） */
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
Object.assign(I,{menu:'<path d="M5 7h14M5 12h14M5 17h14"/>',find:'<circle cx="10.5" cy="10.5" r="5.5"/><path d="M15 15l5 5"/>',lnew:'<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M12 8v8M8 12h8"/>',grp:'<rect x="3.5" y="3.5" width="10" height="10" rx="1"/><rect x="10.5" y="10.5" width="10" height="10" rx="1"/>',kline:'<path d="M4 18L20 6"/>'});
const svg=k=>`<svg viewBox="0 0 24 24">${I[k]}</svg>`;
const piece=id=>A().st.pieces.find(P=>P.id===id);

/* ---------- コントロールバー ---------- */
function cbar(){const el=$('#cbar');if(!el)return;const app=A(),s=app.sel;let h='';const ib=(a,k,t)=>`<button class="cb" data-a="${a}" title="${t}" aria-label="${t}">${svg(k)}</button>`;const f=v=>app.fmtN?app.fmtN(v):(+v).toFixed(1);
  const num=(k,l,v)=>`<label class="cn"><span>${l}</span><input data-k="${k}" data-u="1" value="${f(v)}"></label>`;
  if(s.type==='piece'&&piece(s.p)){const P=piece(s.p),b=G().bbox(G().flat(P.pts)),multi=(s.multi||[]).length;
    h+=`<span class="cnm">${multi?`${multi+1} パーツ`:esc(P.name)}</span>`+num('tf.x','X',b.x0+P.ox)+num('tf.y','Y',b.y0+P.oy)+num('tf.w','W',b.w)+num('tf.h','H',b.h)+'<i class="sep"></i>'+`<button class="cbt" data-a="ra-piece" title="縫い合わせる辺の角（60〜120°）を全部まとめて直角処理">角を直角処理</button><i class="sep"></i>`+ib('mirror','mirror','左右反転')+ib('flipv','flipv','上下反転')+ib('dup','dup','複製')+ib('del','del','削除');
    if(multi)h+='<i class="sep"></i>'+ib('pal-l','al','左揃え')+ib('pal-c','ac','左右中央')+ib('pal-r','ar','右揃え')+ib('pal-t','at','上揃え')+ib('pal-m','am','上下中央')+ib('pal-b','ab','下揃え')+'<i class="sep"></i>'+ib('pf-union','union','合体')+ib('pf-minus','minus','前面で型抜き')+ib('pf-intersect','inter','交差')+ib('pf-exclude','excl','中マド')+ib('join','join','連結（⌘J）')}
  else if(s.type==='point'&&piece(s.p)){const P=piece(s.p),p=P.pts[s.i];if(p){const n=1+(s.more||[]).length;h+=`<span class="cnm">アンカー${n>1?` ${n}点`:''}</span>`+(n===1?num('pt.x','X',p.x)+num('pt.y','Y',p.y):'')+'<i class="sep"></i>'+(n===1?`<button class="cbt" data-a="ra-auto" title="この角で、曲線側の辺をもう片方の辺に直角に入るように整える">直角処理</button><button class="cbt" data-a="ra-in" title="前の辺（入ってくる辺）を直角に">前を直角</button><button class="cbt" data-a="ra-out" title="次の辺（出ていく辺）を直角に">次を直角</button><i class="sep"></i>`:'')+ib('corner','corner','角にする')+ib('smooth','smooth','なめらかにする')+ib('del','del','削除')}}
  else if(s.type==='edge'&&piece(s.p)){const P=piece(s.p),Gg=G(),L=Gg.segLen(P,s.i),pv=app.opt.segPivot||'a',more=(s.more||[]).length;
    if(more){let tot=L;for(const m of s.more){const Q=piece(m.p);if(Q)tot+=Gg.segLen(Q,m.i)}h+=`<span class="cnm">辺 ${more+1}本</span><span class="hintc">合計 ${f(tot)} ${app.uLabel?app.uLabel():'cm'}</span>`}
    else{const pvb=(k,l,t)=>`<button class="cbt sg${pv===k?' on':''}" data-a="seg-pv-${k}" title="${t}">${l}</button>`;
    h+=`<span class="cnm">セグメント</span>`+num('edge.len','長さ',L)+`<label class="cn"><span>角度</span><input data-k="edge.ang" value="${Gg.segAng(P,s.i).toFixed(1)}"><i class="u">°</i></label>`+num('edge.bulge','カーブ',Gg.segBulge(P,s.i))+num('edge.off','平行移動',0)
      +`<span class="cseg" title="長さ・角度を変える時の基準点">${pvb('a','始','始点を固定')}${pvb('m','中','中央を固定')}${pvb('b','終','終点を固定')}</span><i class="sep"></i>`
      +ib('straight','sgStr','直線にする')+ib('seg-smooth','sgSm','となりとなめらかにつなぐ')+ib('seg-flip','sgFlip','カーブの向きを反転')+ib('seg-h','sgH','水平にする')+ib('seg-v','sgV','垂直にする')
      +`<i class="sep"></i><label class="cn sm"><span>分割</span><input data-k="edge.div" value="${app.opt.segDiv||2}"></label>`+ib('seg-div','sgDiv','同じ長さに分割（アンカーを均等に置く）')}}
  else if(s.type==='text'){const T=(app.st.texts||[]).find(x=>x.id===s.t);if(T)h+=`<span class="cnm">文字</span><label class="cn"><span>内容</span><input data-k="memo.t" value="${esc(T.t).replace(/\n/g,' / ')}" style="width:180px"></label><label class="cn"><span>大きさ</span><input data-k="memo.s" value="${T.s||2}"></label><label class="cn"><span>色</span><input type="color" data-k="memo.c" value="${esc(T.c||'#ffd84d')}" style="width:30px;padding:0"></label><i class="sep"></i><button class="cbt" data-a="del">削除</button>`}
  else if(s.type==='seam'){h+=`<span class="cnm">縫い合わせ</span><button class="cbt" data-a="del">削除</button>`}
  else h+=`<span class="cnm dim">何も選んでいません</span><span class="hintc">V で選択・A で点や線・P ペン・⇧C カーブ</span>`;
  if(el.dataset.h!==h){el.dataset.h=h;el.innerHTML=h}}
function wireCbar(){const el=$('#cbar');if(!el||el.dataset.w)return;el.dataset.w=1;
  el.addEventListener('change',e=>{const k=e.target.dataset.k;if(k&&k.startsWith('memo.')){const app=A(),T=(app.st.texts||[]).find(x=>x.id===app.sel.t);if(!T)return;const f=k.slice(5),v=e.target.value;app.apply(()=>{if(f==='s'){const n=+v;if(!(n>0))return false;T.s=n;app.opt.memoS=n}else if(f==='c'){T.c=v;app.opt.memoC=v}else T.t=v.replace(/ \/ /g,'\n');return true});return}A().onPanel(e,true)});el.addEventListener('keydown',e=>{if(!e.target.matches('input'))return;if(e.key==='Enter'){e.target.blur()}e.stopPropagation()});
  el.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,app=A(),s=app.sel;
    if(a==='del'){document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'Delete',code:'Delete',bubbles:true}));return}
    if(a==='mirror'||a==='flipv'){app.run&&app.run(a);return}
    if(a==='dup'){document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'d',code:'KeyD',metaKey:true,ctrlKey:true,bubbles:true}));return}
    if(a==='join'){app.joinPieces&&app.joinPieces();return}if(a.startsWith('pf-')){app.pathfinder&&app.pathfinder(a.slice(3));return}
    if(a.startsWith('ra-')){const Gg=G(),P=piece(s.p);if(!P)return;if(P.locked){X().toast('ロックされたパーツです');return}
      if(a==='ra-piece'){const ends=new Set();for(const m of app.st.seams)for(const sd of [m.a,m.b])for(const q of Gg.parts(sd))if(q.p===P.id&&q.from){ends.add(q.from);ends.add(q.to)}let k=0;app.apply(()=>{k=Gg.rightAngleAll(P,ends.size?ends:null);return k>0});X().toast(k?`${k} か所の角を直角処理しました`:'直角処理が必要な角はありませんでした');return}
      let w='';app.apply(()=>{w=Gg.rightAngle(P,s.i,a==='ra-auto'?null:a.slice(3));return true});X().toast(w==='in'?'前の辺がこの角に直角に入るように整えました':'次の辺がこの角から直角に出るように整えました');return}
    if(a.startsWith('seg-pv-')){app.opt.segPivot=a.slice(7);el.dataset.h='';cbar();return}
    if(a.startsWith('seg-')&&s.type==='edge'){const P=piece(s.p),Gg=G();if(!P)return;if(P.locked){X().toast('ロックされたパーツは編集できません');return}
      const ok=app.apply(()=>{const i=s.i;if(a==='seg-smooth')return Gg.segSmooth(P,i);if(a==='seg-flip')return Gg.segFlip(P,i);
        if(a==='seg-h'||a==='seg-v'){const g=Gg.segAng(P,i),t=a==='seg-h'?(Math.abs(g)>90?180:0):(g<0?-90:90);return Gg.segRotate(P,i,t,app.opt.segPivot||'a')}
        if(a==='seg-div'){const N=app.opt.segDiv||2;return Gg.segDivide(P,i,N)}return false});
      if(a==='seg-flip'&&!Gg.curve(...Gg.segEnds(P,s.i)))X().toast('直線の辺です（カーブにしてから反転できます）');return}
    app.panelAct(a)})}

/* ---------- レイヤーパネル（イラレ式：レイヤー ▸ グループ ▸ パーツ ▸ 内部線） ---------- */
const LCN=[['#4f8bff','ライトブルー'],['#ff5b5b','レッド'],['#3ccf7a','グリーン'],['#2f5bff','ブルー'],['#ffd23f','イエロー'],['#ff4fd8','マゼンタ'],['#22d3e6','シアン'],['#9aa3b5','グレー'],['#3a3f4a','ブラック'],['#ff8a1f','オレンジ'],['#1f8a4c','ダークグリーン'],['#14a3a3','ティール'],['#d2b48c','タン'],['#8b5a2b','ブラウン'],['#8f5bff','バイオレット'],['#e0b000','ゴールド'],['#1e3a8a','ダークブルー'],['#ff9ec7','ピンク'],['#c3a6ff','ラベンダー'],['#b5482e','ブリックレッド'],['#7d8f2a','オリーブグリーン'],['#ffc8a0','ピーチ'],['#8a1f3d','バーガンディ'],['#7ed321','グラスグリーン'],['#c99a2e','オーカー'],['#7b2fbf','パープル'],['#d5d8de','ライトグレー'],['#00b894','ミント'],['#ff6f61','コーラル'],['#5f7fa0','スレート']];
const LC=LCN.map(x=>x[0]);
const lyOpen=new Set(['*']);let lyActive=null;
function ensureLayers(st){if(!st.layers||!st.layers.length)st.layers=[{id:'ly1',name:'レイヤー 1',color:LC[0]}];const ids=st.layers.map(L=>L.id);if(!lyActive||!ids.includes(lyActive))lyActive=ids[0];for(const P of st.pieces)if(!P.lyr||!ids.includes(P.lyr))P.lyr=lyActive;return st.layers}
/* 重ね順：上のレイヤーほど前面（st.pieces は後ろ→前の順） */
function sortByLayer(st){const ord=st.layers.map(L=>L.id);const ix=P=>ord.indexOf(P.lyr);const a=st.pieces.map((P,i)=>({P,i}));a.sort((p,q)=>ix(q.P)-ix(p.P)||p.i-q.i);st.pieces.splice(0,st.pieces.length,...a.map(x=>x.P))}
function layers(){const el=$('#layers');if(!el||el.hidden||el.dataset.ren)return;const app=A(),st=app.st;if(!st)return;const s=app.sel,sel=s.type==='piece'?[s.p,...(s.multi||[])]:s.p?[s.p]:[];
  const LYS=ensureLayers(st);const SC=['#ff6b5b','#ffb84d','#5bc0ff','#7ddc7a','#c58bff','#ff7ac8','#4de0c8','#f2e35b'];const nm=id=>{const P=piece(id);return P?P.name:'?'};
  const car=(k,open)=>`<button class="lyc lyar${open?' open':''}" data-tg="${k}" title="${open?'中身をたたむ':'中身をひらく'}（Alt+クリックで全部）"><svg viewBox="0 0 10 10" width="10" height="10"><path d="M3.2 1.8L6.6 5L3.2 8.2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
  const eye=(h,t)=>`<button class="lyb" data-v="hide" title="${h?'表示する':'隠す'}${t||''}">${h?'':svg('eye')}</button>`,lk=(l,t)=>`<button class="lyb${l?' act':''}" data-v="lock" title="${l?'ロック解除':'ロック'}${t||''}">${l?svg('lock'):''}</button>`;
  const tgt=(on,c,k)=>`<span class="lytg${on?' on':''}" data-tgt="${k}" title="クリックで${k[0]==='L'?'このレイヤーの中身を全部':'これを'}選択"></span><span class="lysq${on?' on':''}" ${on?'draggable="true" data-sq="1" title="ドラッグで別のレイヤーへ移動（Altでコピー）"':''} style="--lc:${c}"></span>`;
  const thumb=list=>{const pts=[];for(const P of list)for(const q of P.pts)pts.push([q.x+P.ox,q.y+P.oy]);if(!pts.length)return'<span class="lyth"></span>';const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),x0=Math.min(...xs),y0=Math.min(...ys),w=Math.max(...xs)-x0||1,hh=Math.max(...ys)-y0||1,k=16/Math.max(w,hh);
    return`<span class="lyth"><svg viewBox="-2 -2 20 20">${list.slice(0,12).map(P=>`<polygon points="${P.pts.map(q=>`${((q.x+P.ox-x0)*k+(16-w*k)/2).toFixed(1)},${((q.y+P.oy-y0)*k+(16-hh*k)/2).toFixed(1)}`).join(' ')}" fill="${esc(P.color||'#888')}" fill-opacity=".55" stroke="#ddd" stroke-width=".6"/>`).join('')}</svg></span>`};
  let h=`<div class="lyh"><span>レイヤー</span><span class="lyhb"><button class="lyb" data-lm="1" title="パネルメニュー">${svg('menu')}</button></span></div><ul class="lyl lyrs-${X().store.get('lyRow','m')}">`;
  for(const L of LYS){const ps=st.pieces.filter(P=>P.lyr===L.id).slice().reverse(),open=lyOpen.has(L.id)||lyOpen.has('*'),c=L.color||LC[0],anyS=ps.some(P=>sel.includes(P.id));
    h+=`<li class="lyr lyL${lyActive===L.id?' act':''}${L.hidden?' hid':''}" data-ly="${L.id}" draggable="true" style="--lc:${c}">${eye(L.hidden,'（レイヤー全体）')}${lk(L.locked,'（レイヤー全体）')}${car(L.id,open)}${thumb(ps)}<span class="lyn" title="ダブルクリックでレイヤーオプション（名前・カラー）">${esc(L.name)}</span>${tgt(anyS,c,'L'+L.id)}</li>`;
    if(!open)continue;const seen=new Set();
    for(const P of ps){if(P.grp){if(seen.has(P.grp))continue;seen.add(P.grp);const G2=ps.filter(Q=>Q.grp===P.grp),go=lyOpen.has(P.grp),gs=G2.some(Q=>sel.includes(Q.id));
        h+=`<li class="lyr lyG lybar" data-g="${P.grp}" style="--lc:${c}">${eye(G2.every(Q=>Q.hidden))}${lk(G2.every(Q=>Q.locked))}${car(P.grp,go)}<span class="lyic">${svg('grp')}</span><span class="lyn">${esc((st.grpNames||{})[P.grp]||'グループ')}</span>${tgt(gs,c,'G'+P.grp)}</li>`;
        if(go)for(const Q of G2)h+=prow(Q,2)}
      else h+=prow(P,1)}}
  function prow(P,d){const on=sel.includes(P.id),po=lyOpen.has(P.id),kids=[...(()=>{const seen=new Set(),out=[];for(const l of P.lines||[]){if(l.path){if(seen.has(l.path))continue;seen.add(l.path);const c=P.lines.filter(x=>x.path===l.path).length;out.push({t:'line',id:l.id,n:c>1?`内部線パス（${c}本）`:'内部線'})}else out.push({t:'line',id:l.id,n:'内部線'})}return out})(),...(P.shapes||[]).map(x=>({t:'ishape',id:x.id,n:{rect:'内部長方形',ell:'内部楕円'}[x.k]||'内部図形'}))];
    let r=`<li class="lyr lyP lybar d${d}${on?' on':''}${P.hidden?' hid':''}" data-p="${P.id}" draggable="true" style="--lc:${(LYS.find(L=>L.id===P.lyr)||{}).color||LC[0]}">${eye(P.hidden)}${lk(P.locked)}${kids.length?car(P.id,po):'<span class="lyc"></span>'}${thumb([P])}<span class="lyn" title="ダブルクリックで名前を変える">${esc(P.name)}</span>${P.stopE?'<span class="lytag" title="ストップ位置あり">止</span>':''}${P.flat3?'<span class="lytag">平</span>':''}${tgt(on,(LYS.find(L=>L.id===P.lyr)||{}).color||LC[0],'P'+P.id)}</li>`;
    if(po)for(const k of kids){const ko=(s.type==='line'&&s.l===k.id)||(s.type==='ishape'&&s.s===k.id);r+=`<li class="lyr lyK d${d+1}${ko?' on':''}" data-p="${P.id}" data-kt="${k.t}" data-kid="${k.id}"><span class="lyb"></span><span class="lyb"></span><span class="lyc"></span><span class="lyic">${svg('kline')}</span><span class="lyn">${k.n}</span></li>`}return r}
  const sf=X().store.get('lySeamFold',false);h+=`</ul><ul class="lyl"><li class="lyr lyL lyS${st.seamsHidden?' hid':''}" data-sall="1" style="--lc:#ff9f43">${eye(st.seamsHidden,'（縫い合わせ全部）')}${lk(st.seamsLocked,'（縫い合わせ全部）')}<button class="lyc lyar${sf?'':' open'}" data-fold="seam" title="${sf?'中身をひらく':'中身をたたむ'}"><svg viewBox="0 0 10 10" width="10" height="10"><path d="M3.2 1.8L6.6 5L3.2 8.2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button><span class="lyn">縫い合わせ</span><span class="cnt">${st.seams.length}</span></li></ul><ul class="lyl"${sf?' hidden':''}>`;
  st.seams.forEach((m,k)=>{const a=G().parts(m.a)[0],b=G().parts(m.b)[0],on=s.type==='seam'&&s.s===m.id;h+=`<li class="lyr${on?' on':''}${m.hidden?' hid':''}" data-s="${m.id}">${eye(m.hidden)}${lk(m.locked)}<span class="lyc"></span><span class="lysw sm" style="background:${SC[k%SC.length]}"></span><span class="lyn">${k+1}. ${esc(nm(a&&a.p))}${b&&b.p!==(a&&a.p)?' ⇄ '+esc(nm(b.p)):''}</span><span class="lyk">${m.kind&&m.kind!=='sew'?esc({dart:'ダーツ',tuck:'タック',pleat:'プリーツ',zipper:'ファスナー'}[m.kind]||m.kind):''}</span></li>`});
  h+=`</ul><div class="lyft"><span>${LYS.length} レイヤー</span><span class="lyhb"><button class="lyb" data-ly="find" title="選んでいるものをパネルで探す">${svg('find')}</button><button class="lyb" data-ly="new" title="新規レイヤー（Alt+クリックでオプション付き）">${svg('lnew')}</button><button class="lyb" data-ly="del" title="選んでいるレイヤーを削除（中身は下のレイヤーへ）">${svg('del')}</button></span></div>`;const sig=h;if(el.dataset.h!==sig){el.dataset.h=sig;el.innerHTML=h}}

/* イラレ式レイヤーオプション：名前・カラー・表示・ロック */
function layerOpts(id){const app=A(),st=app.st,L=st.layers.find(x=>x.id===id);if(!L)return;document.querySelector('.dlg.lyo')?.remove();const d=document.createElement('div');d.className='dlg lyo';let col=L.color||LC[0];
  d.innerHTML=`<form><h3>レイヤーオプション</h3><div class="row"><label for="lyo-n">名前</label><input type="text" id="lyo-n" value="${esc(L.name)}" style="width:190px"></div>
   <div class="row"><label for="lyo-cs">カラー</label><select id="lyo-cs">${LCN.map(([c,n])=>`<option value="${c}"${c===col?' selected':''}>${n}</option>`).join('')}${LC.includes(col)?'':'<option value="'+col+'" selected>カスタム</option>'}</select></div><div class="row"><label></label><span class="lyosw">${LC.map(c=>`<button type="button" data-c="${c}" style="background:${c}"${c===col?' class="on"':''}></button>`).join('')}<input type="color" id="lyo-c" value="${col}" title="その他の色"></span></div>
   <div class="row"><label for="lyo-v">表示</label><input type="checkbox" id="lyo-v"${L.hidden?'':' checked'}></div><div class="row"><label for="lyo-l">ロック</label><input type="checkbox" id="lyo-l"${L.locked?' checked':''}></div>
   <div class="btns" style="justify-content:flex-end"><button type="button" class="btn" data-x>キャンセル</button><button class="btn primary">OK</button></div></form>`;
  document.body.appendChild(d);const f=d.querySelector('form'),close=()=>d.remove(),ni=f.querySelector('#lyo-n'),ci=f.querySelector('#lyo-c');ni.focus();ni.select();
  const cs=f.querySelector('#lyo-cs');cs.onchange=()=>pick(cs.value);const pick=c=>{col=c;ci.value=c;if(LC.includes(c))cs.value=c;f.querySelectorAll('[data-c]').forEach(b=>b.classList.toggle('on',b.dataset.c===c))};
  f.addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(b)pick(b.dataset.c)});ci.oninput=()=>pick(ci.value);
  d.querySelector('[data-x]').onclick=close;d.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')close()});
  f.onsubmit=e=>{e.preventDefault();const nm=ni.value.trim()||L.name,hid=!f.querySelector('#lyo-v').checked,lok=f.querySelector('#lyo-l').checked;close();
    app.apply(()=>{L.name=nm;L.color=col;for(const[k,on,fl]of[['hidden',hid,'hidL'],['locked',lok,'lockL']]){if(!!L[k]===on)continue;if(on)L[k]=true;else delete L[k];for(const P of st.pieces){if(P.lyr!==L.id)continue;if(on){if(!P[k]){P[k]=true;P[fl]=1}}else if(P[fl]){delete P[k];delete P[fl]}}}return true});const el=$('#layers');if(el){el.dataset.h='';layers()}}}
function setLy(st,L,k,on){const fl=k==='hidden'?'hidL':'lockL';if(!!L[k]===on)return;if(on)L[k]=true;else delete L[k];for(const P of st.pieces){if(P.lyr!==L.id)continue;if(on){if(!P[k]){P[k]=true;P[fl]=1}}else if(P[fl]){delete P[k];delete P[fl]}}}
/* パネルメニュー（≡） */
function lyMenu(btn){document.querySelector('.lymenu')?.remove();const app=A(),st=app.st,L=st.layers.find(x=>x.id===lyActive)||st.layers[0],row=X().store.get('lyRow','m');
  const items=[['new','新規レイヤー…'],['dup',`「${L.name}」を複製`],['del',`「${L.name}」を削除`],0,['opt',`「${L.name}」のオプション…`],0,['showall','すべてのレイヤーを表示'],['hideoth','ほかのレイヤーを隠す'],['lockoth','ほかのレイヤーをロック'],['unlockall','すべてのレイヤーのロックを解除'],0,['collect','選んだパーツを新規レイヤーに集める'],['merge','選んだパーツを「'+L.name+'」に移動'],0,['row-s','行の大きさ：小'+(row==='s'?' ✓':'')],['row-m','行の大きさ：中'+(row==='m'?' ✓':'')],['row-l','行の大きさ：大'+(row==='l'?' ✓':'')]];
  const m=document.createElement('div');m.className='lymenu';m.innerHTML=items.map(x=>x?`<button data-m="${x[0]}">${esc(x[1])}</button>`:'<hr>').join('');document.body.appendChild(m);const r=btn.getBoundingClientRect();m.style.top=(r.bottom+4)+'px';m.style.left=Math.max(8,r.right-m.offsetWidth)+'px';
  const close=()=>{m.remove();document.removeEventListener('pointerdown',out,true)},out=e=>{if(!m.contains(e.target))close()};setTimeout(()=>document.addEventListener('pointerdown',out,true),0);
  m.onclick=e=>{const b=e.target.closest('[data-m]');if(!b)return;const k=b.dataset.m;close();const el=$('#layers'),redraw=()=>{el.dataset.h='';layers()},sel=app.sel.type==='piece'?[app.sel.p,...(app.sel.multi||[])]:[];
    if(k==='new'){const n=st.layers.length+1,id=G().uid('ly');app.apply(()=>{st.layers.unshift({id,name:'レイヤー '+n,color:LC[(n-1)%LC.length]});return true});lyActive=id;redraw();layerOpts(id);return}
    if(k==='dup'){const id=G().uid('ly');app.apply(()=>{const i=st.layers.indexOf(L);st.layers.splice(i,0,{...L,id,name:L.name+' のコピー'});for(const P of st.pieces.filter(P=>P.lyr===L.id)){const C=app.clonePiece(P,0,0);C.lyr=id;st.pieces.push(C)}sortByLayer(st);return true});lyActive=id;redraw();return}
    if(k==='del'){el.querySelector('.lyhb [data-ly=del]')?.click();return}
    if(k==='opt'){layerOpts(L.id);return}
    if(k==='showall')app.apply(()=>{for(const O of st.layers)setLy(st,O,'hidden',false);return true});
    if(k==='hideoth')app.apply(()=>{for(const O of st.layers)setLy(st,O,'hidden',O!==L);return true});
    if(k==='lockoth')app.apply(()=>{for(const O of st.layers)setLy(st,O,'locked',O!==L);return true});
    if(k==='unlockall')app.apply(()=>{for(const O of st.layers)setLy(st,O,'locked',false);return true});
    if(k==='collect'){if(!sel.length){X().toast('先にパーツを選んでください');return}const id=G().uid('ly'),n=st.layers.length+1;app.apply(()=>{st.layers.unshift({id,name:'レイヤー '+n,color:LC[(n-1)%LC.length]});for(const i of sel){const P=piece(i);if(P)P.lyr=id}sortByLayer(st);return true});lyActive=id}
    if(k==='merge'){if(!sel.length){X().toast('先にパーツを選んでください');return}app.apply(()=>{for(const i of sel){const P=piece(i);if(P)P.lyr=L.id}sortByLayer(st);return true})}
    if(k.startsWith('row-'))X().store.set('lyRow',k.slice(4));
    redraw()}}
function wireLayers(){const el=$('#layers');if(!el||el.dataset.w)return;el.dataset.w=1;const redraw=()=>{el.dataset.h='';layers()};
  el.addEventListener('click',e=>{const app=A(),st=app.st;ensureLayers(st);
    if(e.target.closest('[data-fold=seam]')){X().store.set('lySeamFold',!X().store.get('lySeamFold',false));redraw();return}
    if(e.target.closest('[data-lm]')){lyMenu(e.target.closest('[data-lm]'));return}
    const tg0=e.target.closest('[data-tgt]');if(tg0){const k=tg0.dataset.tgt,id=k.slice(1);let ids=[];if(k[0]==='L'){lyActive=id;ids=st.pieces.filter(P=>P.lyr===id&&!P.hidden&&!P.locked).map(P=>P.id)}else if(k[0]==='G')ids=st.pieces.filter(P=>P.grp===id).map(P=>P.id);else ids=[id];
      if(e.shiftKey&&app.sel.type==='piece'){const cur=[app.sel.p,...(app.sel.multi||[])];ids=[...new Set([...cur,...ids])]}app.select(ids.length?{type:'piece',p:ids[0],multi:ids.slice(1)}:{type:null});redraw();return}
    const hb=e.target.closest('.lyhb [data-ly]');if(hb&&hb.dataset.ly==='find'){const s2=app.sel;const P=s2.p&&piece(s2.p);if(!P){X().toast('何も選んでいません');return}if(lyOpen.has('*')){lyOpen.delete('*');st.layers.forEach(L=>lyOpen.add(L.id))}lyOpen.add(P.lyr);if(P.grp)lyOpen.add(P.grp);redraw();setTimeout(()=>{const r=el.querySelector(`.lyr[data-p="${P.id}"]`);if(r){r.scrollIntoView({block:'center'});r.classList.add('flash');setTimeout(()=>r.classList.remove('flash'),900)}},30);return}
    if(hb){if(hb.dataset.ly==='new'){const n=st.layers.length+1,id=G().uid('ly');app.apply(()=>{st.layers.unshift({id,name:'レイヤー '+n,color:LC[(n-1)%LC.length]});return true});lyActive=id;lyOpen.add(id)}
      else{if(st.layers.length<2){X().toast('最後のレイヤーは削除できません');return}const i=st.layers.findIndex(L=>L.id===lyActive),to=st.layers[i+1]||st.layers[i-1];app.apply(()=>{for(const P of st.pieces)if(P.lyr===lyActive)P.lyr=to.id;st.layers.splice(i,1);return true});lyActive=to.id}redraw();return}
    const tg=e.target.closest('[data-tg]');if(tg){const k=tg.dataset.tg;if(lyOpen.has('*')){lyOpen.delete('*');st.layers.forEach(L=>lyOpen.add(L.id))}const op=!lyOpen.has(k);if(e.altKey){const all=[...st.layers.map(L=>L.id),...st.pieces.map(P=>P.id),...st.pieces.filter(P=>P.grp).map(P=>P.grp)];all.forEach(x=>op?lyOpen.add(x):lyOpen.delete(x))}else op?lyOpen.add(k):lyOpen.delete(k);redraw();return}
    const row=e.target.closest('.lyr');if(!row)return;const v=e.target.closest('[data-v]');
    if(row.dataset.sall){if(v){app.apply(()=>{const k=v.dataset.v==='hide'?'seamsHidden':'seamsLocked';st[k]=!st[k];if(!st[k])delete st[k];return true})}return}
    if(row.dataset.s){const m=st.seams.find(x=>x.id===row.dataset.s);if(!m)return;if(v){app.apply(()=>{const k=v.dataset.v==='hide'?'hidden':'locked';m[k]=!m[k];if(!m[k])delete m[k];return true});return}if(m.locked||st.seamsLocked){X().toast('ロック中の縫い合わせです');return}app.select({type:'seam',s:row.dataset.s});return}
    if(row.dataset.ly){const L=st.layers.find(x=>x.id===row.dataset.ly);if(!L)return;
      if(v&&e.altKey){/* Alt+クリック：ほかのレイヤーを全部 隠す／ロック（もう一度で元に戻す） */const k=v.dataset.v==='hide'?'hidden':'locked',others=st.layers.filter(x=>x!==L),on=!others.every(x=>x[k]);app.apply(()=>{for(const O of others)setLy(st,O,k,on);if(L[k])setLy(st,L,k,false);return true});return}
      if(v){app.apply(()=>{const k=v.dataset.v==='hide'?'hidden':'locked',fl=k==='hidden'?'hidL':'lockL',on=!L[k];L[k]=on;if(!on)delete L[k];for(const P of st.pieces){if(P.lyr!==L.id)continue;if(on){if(!P[k]){P[k]=true;P[fl]=1}}else if(P[fl]){delete P[k];delete P[fl]}}return true});return}
      lyActive=L.id;const ids=st.pieces.filter(P=>P.lyr===L.id&&!P.hidden).map(P=>P.id);if(e.altKey||e.metaKey||e.ctrlKey){if(ids.length)app.select({type:'piece',p:ids[0],multi:ids.slice(1)})}redraw();return}
    if(row.dataset.g){const L2=st.pieces.filter(P=>P.grp===row.dataset.g);if(v){app.apply(()=>{const k=v.dataset.v==='hide'?'hidden':'locked',on=!L2.every(P=>P[k]);for(const P of L2){if(on)P[k]=true;else delete P[k]}return true});return}
      app.select({type:'piece',p:L2[0].id,multi:L2.slice(1).map(P=>P.id)});return}
    const P=piece(row.dataset.p);if(!P)return;lyActive=P.lyr||lyActive;
    if(row.dataset.kt){app.select(row.dataset.kt==='line'?{type:'line',p:P.id,l:row.dataset.kid}:{type:'ishape',p:P.id,s:row.dataset.kid});return}
    if(v){app.apply(()=>{if(v.dataset.v==='hide'){P.hidden=!P.hidden;if(!P.hidden)delete P.hidden;delete P.hidL}else{P.locked=!P.locked;if(!P.locked)delete P.locked;delete P.lockL}return true});return}
    if(e.shiftKey&&app.sel.type==='piece'){const cur=[app.sel.p,...(app.sel.multi||[])];const L=cur.includes(P.id)?cur.filter(x=>x!==P.id):[...cur,P.id];app.select(L.length?{type:'piece',p:L[0],multi:L.slice(1)}:{type:null})}
    else app.select({type:'piece',p:P.id})});
  let lastN=null;el.addEventListener('pointerdown',e=>{const row=e.target.closest('.lyr[data-p],.lyr[data-ly]'),n=e.target.closest('.lyn')||(row&&row.dataset.ly&&!e.target.closest('button')?row:null);if(!n||!row||row.dataset.kt||e.button!==0){lastN=null;return}const key=row.dataset.ly?'L'+row.dataset.ly:'P'+row.dataset.p,now=performance.now();
    if(lastN&&lastN.k===key&&now-lastN.t<450){lastN=null;e.preventDefault();e.stopPropagation();setTimeout(()=>renameRow(key),0);return}lastN={k:key,t:now}},true);
  el.addEventListener('dblclick',e=>{e.preventDefault()});
  el.addEventListener('contextmenu',e=>{const row=e.target.closest('.lyr[data-p]:not([data-kt]),.lyr[data-ly]');if(!row)return;e.preventDefault();e.stopPropagation();renameRow(row.dataset.ly?'L'+row.dataset.ly:'P'+row.dataset.p)});
  function renameRow(key){if(key[0]==='L'){layerOpts(key.slice(1));return}const row=el.querySelector(key[0]==='L'?`.lyr[data-ly="${key.slice(1)}"]`:`.lyr[data-p="${key.slice(1)}"]:not([data-kt])`),n=row&&row.querySelector('.lyn');if(!n)return;const st=A().st,O=key[0]==='L'?st.layers.find(L=>L.id===key.slice(1)):piece(key.slice(1));if(!O)return;el.dataset.ren=1;const inp=document.createElement('input');inp.value=O.name;inp.className='lyin';n.replaceWith(inp);inp.focus();inp.select();
    inp.onpointerdown=k=>k.stopPropagation();inp.onclick=k=>k.stopPropagation();const done=ok=>{delete el.dataset.ren;if(ok&&inp.value.trim()&&inp.value!==O.name)A().apply(()=>{O.name=inp.value.trim();return true});redraw()};inp.onkeydown=k=>{k.stopPropagation();if(k.key==='Enter')inp.blur();if(k.key==='Escape'){inp.value=O.name;inp.blur()}};inp.onblur=()=>done(true)}
  /* ドラッグ：パーツ→別のパーツの位置（重ね順）やレイヤーの行（レイヤー移動）・レイヤー→レイヤー（レイヤーの順番） */
  let drag=null;el.addEventListener('dragstart',e=>{const sq=e.target.closest('[data-sq]');if(sq){const app=A(),st=app.st,r0=sq.closest('.lyr');let p=r0.dataset.p;if(!p&&app.sel.type==='piece'){p=app.sel.p}if(!p){e.preventDefault();return}drag={p,sq:1};e.dataTransfer.effectAllowed='copyMove';e.dataTransfer.setData('text/plain','');return}const r=e.target.closest('.lyr[data-p]:not([data-kt]),.lyr[data-ly]');if(r){drag=r.dataset.ly?{ly:r.dataset.ly}:{p:r.dataset.p};e.dataTransfer.effectAllowed='copyMove';e.dataTransfer.setData('text/plain','')}});
  const clr=()=>el.querySelectorAll('.lyr.dz,.lyr.dzi').forEach(x=>x.classList.remove('dz','dzi'));
  el.addEventListener('dragover',e=>{if(!drag)return;e.preventDefault();clr();const r=e.target.closest(drag.ly?'.lyr[data-ly]':'.lyr[data-p]:not([data-kt]),.lyr[data-ly]');if(r)r.classList.add(r.dataset.ly&&drag.p?'dzi':'dz')});
  el.addEventListener('drop',e=>{clr();if(!drag)return;e.preventDefault();const app=A(),st=app.st,d=drag;drag=null;
    if(d.ly){const r=e.target.closest('.lyr[data-ly]');if(!r||r.dataset.ly===d.ly)return;app.apply(()=>{const a=st.layers,f=a.findIndex(L=>L.id===d.ly),t=a.findIndex(L=>L.id===r.dataset.ly);const [L]=a.splice(f,1);a.splice(t,0,L);sortByLayer(st);return true});redraw();return}
    const rl=e.target.closest('.lyr[data-ly]');if(rl){const P=piece(d.p);const ids=app.sel.type==='piece'&&[app.sel.p,...(app.sel.multi||[])].includes(d.p)?[app.sel.p,...(app.sel.multi||[])]:[d.p];if(e.altKey&&app.clonePiece){const nw=[];app.apply(()=>{for(const id of ids){const Q=piece(id);if(!Q)continue;const C=app.clonePiece(Q,3,3);if(C){C.name=Q.name+' のコピー';C.lyr=rl.dataset.ly;st.pieces.push(C);nw.push(C.id)}}sortByLayer(st);if(nw.length)app.select({type:'piece',p:nw[0],multi:nw.slice(1)});return nw.length>0});X().toast(`${nw.length}つのパーツを複製して「${st.layers.find(L=>L.id===rl.dataset.ly).name}」に入れました`);redraw();return}app.apply(()=>{for(const id of ids){const Q=piece(id);if(Q)Q.lyr=rl.dataset.ly}sortByLayer(st);return true});lyActive=rl.dataset.ly;X().toast(`${ids.length}つのパーツを「${st.layers.find(L=>L.id===rl.dataset.ly).name}」へ移しました`);redraw();return}
    const r=e.target.closest('.lyr[data-p]');if(!r||r.dataset.p===d.p)return;const a=st.pieces,from=a.findIndex(P=>P.id===d.p),to=a.findIndex(P=>P.id===r.dataset.p);
    app.apply(()=>{const [P]=a.splice(from,1);P.lyr=a[to>from?to-1:to]?.lyr||P.lyr;a.splice(to,0,P);sortByLayer(st);return true});redraw()})}

function tabs(){const dock=$('#dock');if(!dock||$('#dtabs'))return;const t=document.createElement('div');t.id='dtabs';t.className='dtabs';t.innerHTML='<button data-t="panel" class="on">プロパティ</button><button data-t="layers">レイヤー</button><button data-t="hist">履歴</button><button data-t="changes">更新<i class="ndot" hidden></i></button>';
  const ly=document.createElement('aside');ly.id='layers';ly.className='panel layers';ly.hidden=true;ly.setAttribute('aria-label','レイヤー');
  const panel=$('#panel');panel.before(t);panel.after(ly);
  const ch=document.createElement('aside');ch.id='changes';ch.className='panel changes';ch.hidden=true;ly.after(ch);const hs=document.createElement('aside');hs.id='histTab';hs.className='panel histtab';hs.hidden=true;ch.after(hs);
  t.onclick=e=>{const b=e.target.closest('[data-t]');if(!b)return;t.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));panel.hidden=b.dataset.t!=='panel';ly.hidden=b.dataset.t!=='layers';ch.hidden=b.dataset.t!=='changes';hs.hidden=b.dataset.t!=='hist';if(b.dataset.t==='hist'&&PS.histInto){if(hs.__draw)hs.__draw();else PS.histInto(hs)}X().store.set('dtab',b.dataset.t);if(b.dataset.t==='changes'){changes();const d=t.querySelector('.ndot');if(d)d.hidden=true;if(PS.changes)X().store.set('seenVer',PS.changes.done[0].v)}layers()};
  if(X().store.get('dtab')==='layers')t.querySelector('[data-t=layers]').click()}

/* ---------- プロパティ・レイヤーの見出しを押して開閉（閉じた見出しは覚えておく） ---------- */
function folds(){const box=$('#panel');if(!box||box.dataset.fw)return;box.dataset.fw=1;const KEY='folds',get=()=>new Set(X().store.get(KEY,[])),put=S=>X().store.set(KEY,[...S]);
  const key=h=>h.textContent.replace(/[0-9０-９]+/g,'#').replace(/[▾▸]/g,'').trim().slice(0,24);
  const apply=()=>{const S=get();box.querySelectorAll('h3').forEach(h=>{h.classList.add('fh');const c=S.has(key(h));h.classList.toggle('cl',c);let n=h.nextElementSibling;while(n&&!/^H[23]$/.test(n.tagName)){n.classList.toggle('fold-hid',c);n=n.nextElementSibling}})};
  new MutationObserver(apply).observe(box,{childList:true});
  apply();
  box.addEventListener('click',e=>{const h=e.target.closest('h3.fh');if(!h||e.target.closest('button,input,select,a'))return;const S=get(),k=key(h);S.has(k)?S.delete(k):S.add(k);put(S);apply()})}

/* ---------- 更新タブ：今やっている作業／できた作業 ---------- */
function changes(){const el=$('#changes');if(!el||!PS.changes)return;const C=PS.changes;
  el.innerHTML=`<div class="lyh"><span>今やっている作業</span><span class="cnt">${C.doing.length}</span></div><ul class="chl doing">${C.doing.map(x=>`<li><i class="cdot"></i>${esc(x)}</li>`).join('')}</ul>`
    +C.done.map((d,k)=>`<div class="lyh"><span>v${esc(d.v)}${k===0?' <b class="cnew">いまの版</b>':''}</span><span class="cnt">できた作業</span></div><ul class="chl">${d.items.map(x=>`<li><i class="cok">✓</i>${esc(x)}</li>`).join('')}</ul>`).join('')}
function newsCheck(){if(!PS.changes)return;const v=PS.changes.done[0].v,seen=X().store.get('seenVer',null);if(seen===v)return;const d=document.querySelector('#dtabs .ndot');if(d)d.hidden=false;
  if(seen){X().toast(`v${v} に更新しました：${PS.changes.done[0].items.slice(0,2).join('・')}…（右の「更新」タブで一覧）`)}else X().store.set('seenVer',v)}
function bar(){const cv=$('#cv');if(!cv||$('#cbar'))return;const b=document.createElement('div');b.id='cbar';b.className='cbar';cv.appendChild(b)}
function init(){if(!window.__ps||!A().st){setTimeout(init,200);return}tabs();bar();wireCbar();wireLayers();folds();setTimeout(newsCheck,1500);
  let last='';setInterval(()=>{if(document.hidden)return;const app=A();if(!app.st)return;const k=JSON.stringify([app.sel,app.st.pieces.length,app.st.seams.length])+app.st.pieces.map(P=>P.name+P.hidden+P.locked+P.color+P.ox+P.oy+P.pts.length+P.lyr+P.grp+(P.lines||[]).length).join('|')+JSON.stringify(app.st.layers||0)+JSON.stringify(app.st.texts||0)+app.st.seams.map(m=>(m.hidden?1:0)+''+(m.locked?1:0)).join('')+app.st.seamsHidden+app.st.seamsLocked;if(k!==last||document.activeElement&&!document.activeElement.closest('#cbar')){if(!(document.activeElement&&document.activeElement.closest('#cbar,#layers input'))){cbar();layers()}last=k}},250)}
init();
PS.layers={cbar,layers};
})();
