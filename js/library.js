/* 服のライブラリ：作った服をサムネイル付きで保存し、フォルダで整理して、開き直したり
   別々の服（シャツとパンツなど）を1つの画面にまとめて重ね着したりする。
   保存先はこのパソコンの中（ブラウザ／アプリのデータ領域の IndexedDB）なので、更新しても消えない */
(()=>{
const DB='ps-library',ST='items';let dbp=null;
const db=()=>dbp||(dbp=new Promise((res,rej)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains(ST))d.createObjectStore(ST,{keyPath:'id'})};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}));
const tx=async(mode,fn)=>{const d=await db();return new Promise((res,rej)=>{const t=d.transaction(ST,mode),s=t.objectStore(ST);let out;const r=fn(s);if(r)r.onsuccess=()=>out=r.result;t.oncomplete=()=>res(out);t.onerror=()=>rej(t.error)})};
const lib={
  all:()=>tx('readonly',s=>s.getAll()).then(a=>(a||[]).sort((x,y)=>y.date-x.date)),
  get:id=>tx('readonly',s=>s.get(id)),
  put:it=>tx('readwrite',s=>s.put(it)),
  del:id=>tx('readwrite',s=>s.delete(id))
};
/* フォルダ名の一覧（空のフォルダも残せるよう別に覚えておく） */
const FK='ps2.libFolders';
const folders={get(){try{return JSON.parse(localStorage.getItem(FK))||['未分類']}catch(e){return['未分類']}},set(a){localStorage.setItem(FK,JSON.stringify([...new Set(a)]))}};

/* 取り込む服の ID をすべて新しくする（今の服と重ならないように）。id・link の値と、それを参照する文字列・キーを置き換える */
function remapIds(st,uid){const map=new Map();
  const collect=o=>{if(Array.isArray(o))o.forEach(collect);else if(o&&typeof o==='object')for(const [k,v] of Object.entries(o)){if((k==='id'||k==='link')&&typeof v==='string'&&!map.has(v))map.set(v,uid(k==='link'?'lk':v.replace(/[0-9].*$/,'')||'i'));collect(v)}};
  collect(st);
  const walk=o=>{if(Array.isArray(o))return o.map(walk);if(o&&typeof o==='object'){const r={};for(const [k,v] of Object.entries(o))r[map.has(k)?map.get(k):k]=walk(v);return r}if(typeof o==='string'&&map.has(o))return map.get(o);return o};
  return walk(st)}

let A=null;/* app 側の関数（init で受け取る） */
let view={folder:'*',sel:new Set(),q:''};
const $=s=>document.querySelector(s),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=t=>{const d=new Date(t);return `${d.getMonth()+1}/${d.getDate()} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`};

async function render(){const box=$('#libdlg');if(!box)return;const items=await lib.all();const fs=folders.get();for(const it of items)if(!fs.includes(it.folder))fs.push(it.folder);folders.set(fs);
  const cnt=f=>items.filter(it=>f==='*'||it.folder===f).length;
  const shown=items.filter(it=>(view.folder==='*'||it.folder===view.folder)&&(!view.q||view.q.split(/[\s　]+/).filter(Boolean).every(q=>it.name.includes(q)||(it.tags||[]).some(t=>t.includes(q))||(it.ver&&('v'+it.ver).includes(q)))));
  for(const id of [...view.sel])if(!items.some(it=>it.id===id))view.sel.delete(id);
  box.querySelector('.lib-side').innerHTML=`<button class="lf${view.folder==='*'?' on':''}" data-f="*">すべて<span>${cnt('*')}</span></button>`+fs.map(f=>`<button class="lf${view.folder===f?' on':''}" data-f="${esc(f)}">${esc(f)}<span>${cnt(f)}</span></button>`).join('')+`<button class="lf add" data-act="newfolder">＋ 新しいフォルダ</button>`+(view.folder!=='*'&&view.folder!=='未分類'?`<button class="lf add" data-act="renfolder">フォルダ名を変える</button><button class="lf add danger" data-act="delfolder">フォルダを削除</button>`:'');
  const fsel=$('#libFolder');if(!fsel)return;const cur=fsel.value||(view.folder!=='*'?view.folder:'未分類');fsel.innerHTML=fs.map(f=>`<option${f===cur?' selected':''}>${esc(f)}</option>`).join('');
  box.querySelector('.lib-grid').innerHTML=shown.length?shown.map(it=>`<div class="lc${view.sel.has(it.id)?' on':''}" data-id="${it.id}">
      <label class="lck" title="まとめて開く服として選ぶ"><input type="checkbox"${view.sel.has(it.id)?' checked':''} data-act="pick"></label>
      <div class="lth">${it.thumb?`<img src="${it.thumb}" alt="">`:'<span>画像なし</span>'}</div>
      <div class="lnm" title="${esc(it.name)}">${esc(it.name)}</div><div class="lmeta">${esc(it.folder)}・${fmt(it.date)}・パーツ${it.n||'?'}${it.ver?`・v${it.ver}${it.parentName?`（元：${esc(it.parentName)}）`:''}`:''}</div>${(it.tags||[]).length?`<div class="ltags">${it.tags.map(t=>`<button type="button" class="ltag" data-tag="${esc(t)}">${esc(t)}</button>`).join('')}</div>`:''}
      <div class="lbt"><button class="btn" data-act="open" title="今の服と入れ替えて開く">開く</button><button class="btn" data-act="add" title="今の服はそのままで、この服を追加して重ね着">重ね着に追加</button><button class="btn" data-act="more" title="名前・フォルダ・上書き・削除">…</button></div></div>`).join(''):`<p class="lempty">${view.folder==='*'?'まだ保存した服はありません。上の「今の服を保存」で保存できます。':'このフォルダにはまだ服がありません。'}</p>`;
  const n=view.sel.size;$('#libMulti').hidden=!n;$('#libMulti').querySelector('b').textContent=n}

/* タグ：ドキュメント情報のタグ・シーズン・カテゴリ・素材・ブランド（検索とフィルタに使う） */
const tagsOf=st=>{const M=(st.doc&&st.doc.meta)||{};return[...new Set([...(M.tags||[]),M.season,M.cat,M.fabric,M.brand].filter(Boolean))]};
async function saveCurrent(){const name=$('#libName').value.trim()||A.defaultName();const folder=$('#libFolder').value||'未分類';
  const st=A.getState();if(!st.pieces.length){A.toast('保存する型紙がありません');return}
  const it={id:'g'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),name,folder,date:Date.now(),n:st.pieces.length,thumb:A.thumb(),data:JSON.stringify(st),body:A.getBody(),tags:tagsOf(st)};
  await lib.put(it);$('#libName').value='';A.toast(`「${name}」を「${folder}」に保存しました`);render()}

async function openItems(ids,mode){const its=[];for(const id of ids){const it=await lib.get(id);if(it)its.push(it)}if(!its.length)return;
  const parts=its.map(it=>JSON.parse(it.data));A.combine(parts,mode,its.map(i=>i.name),its[0].body);close()}

function more(it,anchor){const m=document.createElement('div');m.className='lmenu';const fs=folders.get();
  m.innerHTML=`<button data-m="rename">名前を変える</button><button data-m="over" title="今の服でこの保存を上書き">今の服で上書き保存</button><button data-m="ver" title="この服は残したまま、今の服を次の版として保存（版の枝）">今の服を新しい版として保存</button><div class="lmh">フォルダを移動</div>${fs.filter(f=>f!==it.folder).map(f=>`<button data-m="mv" data-f="${esc(f)}">→ ${esc(f)}</button>`).join('')||'<div class="lmh">（ほかのフォルダがありません）</div>'}<button data-m="file">ファイルに書き出す</button><button data-m="del" class="danger">削除</button>`;
  document.body.appendChild(m);const r=anchor.getBoundingClientRect();m.style.left=Math.min(innerWidth-200,r.left)+'px';m.style.top=Math.min(innerHeight-m.offsetHeight-8,r.bottom+4)+'px';
  const off=e=>{if(!m.contains(e.target)){m.remove();document.removeEventListener('pointerdown',off,true)}};setTimeout(()=>document.addEventListener('pointerdown',off,true));
  m.onclick=async e=>{const b=e.target.closest('[data-m]');if(!b)return;m.remove();document.removeEventListener('pointerdown',off,true);const k=b.dataset.m;
    if(k==='rename'){const v=await ask('新しい名前',it.name);if(v){it.name=v;await lib.put(it)}}
    if(k==='over'){if(await confirmBox(`「${it.name}」を今の服で上書きしますか？`)){const st=A.getState();Object.assign(it,{data:JSON.stringify(st),thumb:A.thumb(),date:Date.now(),n:st.pieces.length,body:A.getBody()});await lib.put(it);A.toast('上書き保存しました')}}
    if(k==='ver'){const st=A.getState();const all=await lib.all();const root=it.root||it.id,vs=all.filter(q=>(q.root||q.id)===root).map(q=>q.ver||1);const v=Math.max(1,...vs)+1;await lib.put({id:'g'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),name:it.name.replace(/\s*v\d+$/,'')+' v'+v,folder:it.folder,date:Date.now(),n:st.pieces.length,thumb:A.thumb(),data:JSON.stringify(st),body:A.getBody(),tags:tagsOf(st),root,parent:it.id,parentName:it.name,ver:v});if(!it.ver){it.ver=1;it.root=root;await lib.put(it)}A.toast(`v${v} として保存しました（「${it.name}」はそのまま）`)}
    if(k==='mv'){it.folder=b.dataset.f;await lib.put(it)}
    if(k==='file')A.exportFile(it);
    if(k==='del'){if(await confirmBox(`「${it.name}」を削除しますか？（元に戻せません）`)){await lib.del(it.id);view.sel.delete(it.id)}}
    render()}}

/* 小さな入力・確認ダイアログ（ブラウザの prompt は使わない） */
function ask(label,val){return new Promise(res=>{const d=document.createElement('div');d.className='dlg';d.style.zIndex=40;d.innerHTML=`<form><h3>${esc(label)}</h3><input class="nu2" style="width:100%" maxlength="60"><div class="btns" style="margin-top:12px;justify-content:flex-end"><button type="button" class="btn" data-x>キャンセル</button><button class="btn primary">OK</button></div></form>`;
  document.body.appendChild(d);const i=d.querySelector('input');i.value=val||'';i.focus();i.select();d.querySelector('[data-x]').onclick=()=>{d.remove();res(null)};d.querySelector('form').onsubmit=e=>{e.preventDefault();d.remove();res(i.value.trim()||null)}})}
function confirmBox(msg){return new Promise(res=>{const d=document.createElement('div');d.className='dlg';d.style.zIndex=40;d.innerHTML=`<form><h3>${esc(msg)}</h3><div class="btns" style="margin-top:12px;justify-content:flex-end"><button type="button" class="btn" data-x>キャンセル</button><button class="btn primary">はい</button></div></form>`;
  document.body.appendChild(d);d.querySelector('[data-x]').onclick=()=>{d.remove();res(false)};d.querySelector('form').onsubmit=e=>{e.preventDefault();d.remove();res(true)}})}

function open(){if($('#libdlg'))return;const d=document.createElement('div');d.id='libdlg';d.className='libwrap';d.setAttribute('role','dialog');d.setAttribute('aria-label','服のライブラリ');
  d.innerHTML=`<div class="libbox"><div class="lib-head"><h2>服のライブラリ</h2>
    <form class="lib-save" id="libSaveF"><input id="libName" class="nu2" placeholder="名前（例：白シャツ）" maxlength="60"><select id="libFolder" aria-label="保存するフォルダ"></select><button class="btn primary">今の服を保存</button></form>
    <input id="libQ" class="nu2" placeholder="名前で探す" aria-label="名前で探す"><button class="btn" id="libClose" title="閉じる（Esc）">閉じる</button></div>
    <div class="lib-body"><nav class="lib-side" aria-label="フォルダ"></nav><div class="lib-main"><div class="lib-multi" id="libMulti" hidden><b>0</b> 着を選択中：<button class="btn primary" data-act="openSel" title="選んだ服を1つの画面にまとめて開く（今の服と入れ替え）">まとめて開く</button><button class="btn" data-act="addSel" title="今の服に選んだ服を追加">今の服に追加</button><button class="btn" data-act="zipSel" title="選んだ服を ZIP にまとめて書き出す（.pspattern・サムネイル・一覧 CSV）">まとめて書き出し（ZIP）</button><button class="btn" data-act="clearSel">選択をやめる</button></div>
    <p class="lib-tip">「重ね着に追加」は今の服を残したまま追加します。チェックを入れると、別々のフォルダの服を何着でもまとめて開けます（シャツ＋パンツなど）。</p><div class="lib-grid"></div></div></div></div>`;
  document.body.appendChild(d);$('#libName').placeholder=`名前（例：${A.defaultName()}）`;
  $('#libClose').onclick=close;d.addEventListener('pointerdown',e=>{if(e.target===d&&!d.classList.contains('libwin'))close()});
  $('#libSaveF').onsubmit=e=>{e.preventDefault();saveCurrent()};
  $('#libQ').oninput=e=>{view.q=e.target.value.trim();render()};
  d.addEventListener('click',async e=>{const tg=e.target.closest('[data-tag]');if(tg){view.q=tg.dataset.tag;$('#libQ').value=view.q;render();return}const f=e.target.closest('[data-f]');if(f&&f.classList.contains('lf')){view.folder=f.dataset.f;render();return}
    const b=e.target.closest('[data-act]');if(!b)return;const act=b.dataset.act,card=b.closest('.lc'),id=card&&card.dataset.id;
    if(act==='pick'){b.checked?view.sel.add(id):view.sel.delete(id);render();return}
    if(act==='open')openItems([id],'replace');if(act==='add')openItems([id],'add');
    if(act==='more'){const it=await lib.get(id);more(it,b)}
    if(act==='openSel')openItems([...view.sel],'replace');if(act==='addSel')openItems([...view.sel],'add');if(act==='clearSel'){view.sel.clear();render()}if(act==='zipSel'&&PS.biz)PS.biz.zipLibrary([...view.sel]);
    if(act==='newfolder'){const v=await ask('新しいフォルダの名前','');if(v){folders.set([...folders.get(),v]);view.folder=v;render()}}
    if(act==='renfolder'){const old=view.folder,v=await ask('フォルダの新しい名前',old);if(v&&v!==old){for(const it of await lib.all())if(it.folder===old){it.folder=v;await lib.put(it)}folders.set(folders.get().map(f=>f===old?v:f));view.folder=v;render()}}
    if(act==='delfolder'){const old=view.folder,items=(await lib.all()).filter(it=>it.folder===old);if(await confirmBox(items.length?`フォルダ「${old}」を削除しますか？中の${items.length}着は「未分類」に移します。`:`フォルダ「${old}」を削除しますか？`)){for(const it of items){it.folder='未分類';await lib.put(it)}folders.set(folders.get().filter(f=>f!==old));view.folder='*';render()}}});
  /* マーベラスと同じ：ライブラリは別ウィンドウ（作業しながら開いたまま使える。見出しをドラッグで移動・右下で大きさ変更・左にドッキング） */
  winMode(d);
  render();setTimeout(()=>$('#libName').focus(),50)}
function winMode(d){const ap=window.__ps&&window.__ps.app,st=window.__ps&&window.__ps.store;const on=!(ap&&ap.opt&&ap.opt.libModal);const box=d.querySelector('.libbox'),hd=d.querySelector('.lib-head');
  const tb=document.createElement('span');tb.className='libwbtn';tb.innerHTML=`<button class="btn" type="button" data-lw="dock" title="画面の左にドッキング（マーベラスのライブラリと同じ位置）">左にドッキング</button><button class="btn" type="button" data-lw="mode" title="別ウィンドウ（作業しながら使う）／画面いっぱいの表示を切り替え">${on?'大きく表示':'別ウィンドウで表示'}</button>`;hd.insertBefore(tb,$('#libClose'));
  tb.onclick=e=>{const b=e.target.closest('[data-lw]');if(!b)return;if(b.dataset.lw==='mode'){ap.opt.libModal=on;st.set('opt',ap.opt);close();open();return}const P={x:0,y:Math.max(40,(document.querySelector('#topbar,header')||{offsetHeight:40}).offsetHeight||40),w:Math.min(420,innerWidth*.4),h:innerHeight-60};if(!on){ap.opt.libModal=false;st.set('opt',ap.opt);st.set('libPos',P);close();open();return}st.set('libPos',P);place(P)};
  if(!on)return;d.classList.add('libwin');const P0=st.get('libPos',null)||{x:Math.max(10,innerWidth-760),y:70,w:Math.min(720,innerWidth-20),h:Math.min(620,innerHeight-90)};
  const place=P=>{P.w=Math.max(320,Math.min(innerWidth,P.w));P.h=Math.max(260,Math.min(innerHeight,P.h));P.x=Math.max(0,Math.min(innerWidth-80,P.x));P.y=Math.max(0,Math.min(innerHeight-40,P.y));Object.assign(box.style,{left:P.x+'px',top:P.y+'px',width:P.w+'px',height:P.h+'px'})};place(P0);
  let dn=null;hd.addEventListener('pointerdown',e=>{if(e.target.closest('input,select,button,form'))return;const r=box.getBoundingClientRect();dn={x:e.clientX-r.left,y:e.clientY-r.top};hd.setPointerCapture(e.pointerId);e.preventDefault()});
  hd.addEventListener('pointermove',e=>{if(!dn)return;const r=box.getBoundingClientRect();place({x:e.clientX-dn.x,y:e.clientY-dn.y,w:r.width,h:r.height})});
  hd.addEventListener('pointerup',()=>{if(!dn)return;dn=null;const r=box.getBoundingClientRect();st.set('libPos',{x:r.left,y:r.top,w:r.width,h:r.height})});
  new ResizeObserver(()=>{if(dn||!box.isConnected)return;const r=box.getBoundingClientRect();if(r.width)st.set('libPos',{x:r.left,y:r.top,w:r.width,h:r.height})}).observe(box)}
function close(){const d=$('#libdlg');if(d)d.remove();document.querySelectorAll('.lmenu').forEach(m=>m.remove())}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#libdlg')&&!document.querySelector('.dlg')&&(!$('#libdlg').classList.contains('libwin')||$('#libdlg').contains(document.activeElement))){close()}});
PS.library={init(api){A=api},open,close,lib,remapIds,render,_folders:folders};
})();
