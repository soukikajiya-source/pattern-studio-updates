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
const svg=k=>`<svg viewBox="0 0 24 24">${I[k]}</svg>`;
const piece=id=>A().st.pieces.find(P=>P.id===id);

/* ---------- コントロールバー ---------- */
function cbar(){const el=$('#cbar');if(!el)return;const app=A(),s=app.sel;let h='';const ib=(a,k,t)=>`<button class="cb" data-a="${a}" title="${t}" aria-label="${t}">${svg(k)}</button>`;const f=v=>app.fmtN?app.fmtN(v):(+v).toFixed(1);
  const num=(k,l,v)=>`<label class="cn"><span>${l}</span><input data-k="${k}" data-u="1" value="${f(v)}"></label>`;
  if(s.type==='piece'&&piece(s.p)){const P=piece(s.p),b=G().bbox(G().flat(P.pts)),multi=(s.multi||[]).length;
    h+=`<span class="cnm">${multi?`${multi+1} パーツ`:esc(P.name)}</span>`+num('tf.x','X',b.x0+P.ox)+num('tf.y','Y',b.y0+P.oy)+num('tf.w','W',b.w)+num('tf.h','H',b.h)+'<i class="sep"></i>'+ib('mirror','mirror','左右反転')+ib('flipv','flipv','上下反転')+ib('dup','dup','複製')+ib('del','del','削除');
    if(multi)h+='<i class="sep"></i>'+ib('pal-l','al','左揃え')+ib('pal-c','ac','左右中央')+ib('pal-r','ar','右揃え')+ib('pal-t','at','上揃え')+ib('pal-m','am','上下中央')+ib('pal-b','ab','下揃え')+'<i class="sep"></i>'+ib('pf-union','union','合体')+ib('pf-minus','minus','前面で型抜き')+ib('pf-intersect','inter','交差')+ib('pf-exclude','excl','中マド')+ib('join','join','連結（⌘J）')}
  else if(s.type==='point'&&piece(s.p)){const P=piece(s.p),p=P.pts[s.i];if(p){const n=1+(s.more||[]).length;h+=`<span class="cnm">アンカー${n>1?` ${n}点`:''}</span>`+(n===1?num('pt.x','X',p.x)+num('pt.y','Y',p.y):'')+'<i class="sep"></i>'+ib('corner','corner','角にする')+ib('smooth','smooth','なめらかにする')+ib('del','del','削除')}}
  else if(s.type==='edge'&&piece(s.p)){const P=piece(s.p),n=P.pts.length,a=P.pts[s.i],c=P.pts[(s.i+1)%n],L=G().polyLen([...G().segPts(P.pts,s.i),c]);h+=`<span class="cnm">辺</span>`+num('edge.len','長さ',L)+'<i class="sep"></i>'+ib('straight','corner','直線にする')+`<button class="cbt" data-a="split">中点にアンカー</button>`}
  else if(s.type==='seam'){h+=`<span class="cnm">縫い合わせ</span><button class="cbt" data-a="del">削除</button>`}
  else h+=`<span class="cnm dim">何も選んでいません</span><span class="hintc">V で選択・A で点や線・P ペン・⇧C カーブ</span>`;
  if(el.dataset.h!==h){el.dataset.h=h;el.innerHTML=h}}
function wireCbar(){const el=$('#cbar');if(!el||el.dataset.w)return;el.dataset.w=1;
  el.addEventListener('change',e=>A().onPanel(e,true));el.addEventListener('keydown',e=>{if(e.key==='Enter'){e.target.blur()}e.stopPropagation()});
  el.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,app=A(),s=app.sel;
    if(a==='del'){document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'Delete',code:'Delete',bubbles:true}));return}
    if(a==='mirror'||a==='flipv'){app.run&&app.run(a);return}
    if(a==='dup'){document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'d',code:'KeyD',metaKey:true,ctrlKey:true,bubbles:true}));return}
    if(a==='join'){app.joinPieces&&app.joinPieces();return}if(a.startsWith('pf-')){app.pathfinder&&app.pathfinder(a.slice(3));return}
    app.panelAct(a)})}

/* ---------- レイヤーパネル ---------- */
function layers(){const el=$('#layers');if(!el||el.hidden)return;const app=A(),st=app.st;if(!st)return;const s=app.sel,sel=s.type==='piece'?[s.p,...(s.multi||[])]:s.p?[s.p]:[];
  const SC=['#ff6b5b','#ffb84d','#5bc0ff','#7ddc7a','#c58bff','#ff7ac8','#4de0c8','#f2e35b'];const nm=id=>{const P=piece(id);return P?P.name:'?'};
  let h=`<div class="lyh"><span>パーツ</span><span class="cnt">${st.pieces.length}</span></div><ul class="lyl">`;
  for(const P of st.pieces.slice().reverse()){const on=sel.includes(P.id);h+=`<li class="lyr${on?' on':''}${P.hidden?' hid':''}" data-p="${P.id}" draggable="true"><button class="lyb" data-v="hide" title="${P.hidden?'表示する':'隠す'}">${svg(P.hidden?'eyeoff':'eye')}</button><button class="lyb${P.locked?' act':''}" data-v="lock" title="${P.locked?'ロック解除':'ロック'}">${svg(P.locked?'lock':'unlock')}</button><span class="lysw" style="background:${esc(P.color||'#888')}"></span><span class="lyn" title="ダブルクリックで名前を変える">${esc(P.name)}</span>${P.stopE?'<span class="lytag" title="ストップ位置あり">止</span>':''}${P.flat3?'<span class="lytag">平</span>':''}</li>`}
  h+=`</ul><div class="lyh"><span>縫い合わせ</span><span class="cnt">${st.seams.length}</span></div><ul class="lyl">`;
  st.seams.forEach((m,k)=>{const a=G().parts(m.a)[0],b=G().parts(m.b)[0],on=s.type==='seam'&&s.s===m.id;h+=`<li class="lyr${on?' on':''}" data-s="${m.id}"><span class="lysw sm" style="background:${SC[k%SC.length]}"></span><span class="lyn">${k+1}. ${esc(nm(a&&a.p))}${b&&b.p!==(a&&a.p)?' ⇄ '+esc(nm(b.p)):''}</span><span class="lyk">${m.kind&&m.kind!=='sew'?esc({dart:'ダーツ',tuck:'タック',pleat:'プリーツ',zipper:'ファスナー'}[m.kind]||m.kind):''}</span></li>`});
  h+='</ul>';const sig=h;if(el.dataset.h!==sig){el.dataset.h=sig;el.innerHTML=h}}
function wireLayers(){const el=$('#layers');if(!el||el.dataset.w)return;el.dataset.w=1;
  el.addEventListener('click',e=>{const app=A(),row=e.target.closest('.lyr');if(!row)return;const v=e.target.closest('[data-v]');
    if(row.dataset.s){app.select({type:'seam',s:row.dataset.s});return}
    const P=piece(row.dataset.p);if(!P)return;
    if(v){app.apply(()=>{if(v.dataset.v==='hide'){P.hidden=!P.hidden;if(!P.hidden)delete P.hidden}else{P.locked=!P.locked;if(!P.locked)delete P.locked}return true});return}
    if(e.shiftKey&&app.sel.type==='piece'){const cur=[app.sel.p,...(app.sel.multi||[])];const L=cur.includes(P.id)?cur.filter(x=>x!==P.id):[...cur,P.id];app.select(L.length?{type:'piece',p:L[0],multi:L.slice(1)}:{type:null})}
    else app.select({type:'piece',p:P.id})});
  el.addEventListener('dblclick',e=>{const n=e.target.closest('.lyn'),row=e.target.closest('.lyr[data-p]');if(!n||!row)return;const P=piece(row.dataset.p);const inp=document.createElement('input');inp.value=P.name;inp.className='lyin';n.replaceWith(inp);inp.focus();inp.select();
    const done=ok=>{if(ok&&inp.value.trim()&&inp.value!==P.name)A().apply(()=>{P.name=inp.value.trim();return true});el.dataset.h=''};inp.onkeydown=k=>{k.stopPropagation();if(k.key==='Enter')inp.blur();if(k.key==='Escape'){inp.value=P.name;inp.blur()}};inp.onblur=()=>done(true)});
  /* ドラッグで重ね順を変える（上ほど前面） */
  let dragId=null;el.addEventListener('dragstart',e=>{const r=e.target.closest('.lyr[data-p]');if(r){dragId=r.dataset.p;e.dataTransfer.effectAllowed='move'}});
  el.addEventListener('dragover',e=>{if(dragId){e.preventDefault();el.querySelectorAll('.lyr.dz').forEach(x=>x.classList.remove('dz'));const r=e.target.closest('.lyr[data-p]');if(r)r.classList.add('dz')}});
  el.addEventListener('drop',e=>{const r=e.target.closest('.lyr[data-p]');el.querySelectorAll('.lyr.dz').forEach(x=>x.classList.remove('dz'));if(!dragId||!r||r.dataset.p===dragId){dragId=null;return}e.preventDefault();const app=A(),a=app.st.pieces,from=a.findIndex(P=>P.id===dragId),to=a.findIndex(P=>P.id===r.dataset.p);
    app.apply(()=>{const [P]=a.splice(from,1);a.splice(to,0,P);return true});dragId=null})}

function tabs(){const dock=$('#dock');if(!dock||$('#dtabs'))return;const t=document.createElement('div');t.id='dtabs';t.className='dtabs';t.innerHTML='<button data-t="panel" class="on">プロパティ</button><button data-t="layers">レイヤー</button>';
  const ly=document.createElement('aside');ly.id='layers';ly.className='panel layers';ly.hidden=true;ly.setAttribute('aria-label','レイヤー');
  const panel=$('#panel');panel.before(t);panel.after(ly);
  t.onclick=e=>{const b=e.target.closest('[data-t]');if(!b)return;t.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));panel.hidden=b.dataset.t!=='panel';ly.hidden=b.dataset.t!=='layers';X().store.set('dtab',b.dataset.t);layers()};
  if(X().store.get('dtab')==='layers')t.querySelector('[data-t=layers]').click()}
function bar(){const cv=$('#cv');if(!cv||$('#cbar'))return;const b=document.createElement('div');b.id='cbar';b.className='cbar';cv.appendChild(b)}
function init(){if(!window.__ps||!A().st){setTimeout(init,200);return}tabs();bar();wireCbar();wireLayers();
  let last='';setInterval(()=>{if(document.hidden)return;const app=A();if(!app.st)return;const k=JSON.stringify([app.sel,app.st.pieces.length,app.st.seams.length])+app.st.pieces.map(P=>P.name+P.hidden+P.locked+P.color+P.ox+P.oy+P.pts.length).join('|');if(k!==last||document.activeElement&&!document.activeElement.closest('#cbar')){if(!(document.activeElement&&document.activeElement.closest('#cbar,#layers input'))){cbar();layers()}last=k}},250)}
init();
PS.layers={cbar,layers};
})();
