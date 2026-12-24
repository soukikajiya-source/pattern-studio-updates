/* テンプレートとパーツライブラリ
   ・ひな形をサイズ（S・M・L・XL か、アバターの寸法）を選んで作る
   ・自分の型紙をテンプレートとして保存（グレーディングのサイズ展開も入る）。開くときにサイズを選べる
   ・衿・袖・ポケットなどをパーツ単位で保存して、ほかの型紙に足せる
   ・テンプレートはファイル（.pstemplate）で配ったり読み込んだりできる
   保存先はこのパソコンの中（IndexedDB）。型紙のライブラリとは別の場所 */
(()=>{
const A=()=>window.__ps&&window.__ps.app,T=m=>window.__ps&&window.__ps.toast(m),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const DB='ps-tpl';let dbp=null;
const db=()=>dbp||(dbp=new Promise((res,rej)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>{const d=r.result;for(const s of ['tpl','part'])if(!d.objectStoreNames.contains(s))d.createObjectStore(s,{keyPath:'id'})};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}));
const tx=async(st,mode,fn)=>{const d=await db();return new Promise((res,rej)=>{const t=d.transaction(st,mode),s=t.objectStore(st);let out;const r=fn(s);if(r)r.onsuccess=()=>out=r.result;t.oncomplete=()=>res(out);t.onerror=()=>rej(t.error)})};
const store=st=>({all:()=>tx(st,'readonly',s=>s.getAll()).then(a=>(a||[]).sort((x,y)=>y.date-x.date)),get:id=>tx(st,'readonly',s=>s.get(id)),put:it=>tx(st,'readwrite',s=>s.put(it)),del:id=>tx(st,'readwrite',s=>s.delete(id))});
const TPL=store('tpl'),PART=store('part');
const uid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,6);

/* 小さなサムネイル（SVG の data URL） */
function thumb(pieces){const ps=(pieces||[]).filter(P=>!P.hidden&&P.pts&&P.pts.length>2);if(!ps.length)return'';const g=PS.G;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;const ds=ps.map(P=>{const f=g.flat(P.pts);for(const p of f){x0=Math.min(x0,p.x+P.ox);y0=Math.min(y0,p.y+P.oy);x1=Math.max(x1,p.x+P.ox);y1=Math.max(y1,p.y+P.oy)}return{d:'M'+f.map(p=>(p.x+P.ox).toFixed(1)+' '+(p.y+P.oy).toFixed(1)).join('L')+'Z',c:P.color||'#e9e4dc'}});
  const m=Math.max(x1-x0,y1-y0)*.06;return'data:image/svg+xml;utf8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0-m} ${y0-m} ${x1-x0+2*m} ${y1-y0+2*m}">${ds.map(o=>`<path d="${o.d}" fill="${o.c}" stroke="#555" stroke-width="${(x1-x0)/180}"/>`).join('')}</svg>`)}

/* ---------- 標準サイズ（cm）：ひな形をこのサイズで作る ---------- */
const SIZES={f:{S:{height:155,B:79,W:61,H:87,shoulder:36,neck:33,arm:51,inseam:68,thigh:49,upperArm:24},M:{height:160,B:83,W:65,H:91,shoulder:38,neck:34,arm:53,inseam:70,thigh:52,upperArm:26},L:{height:163,B:88,W:70,H:95,shoulder:39,neck:35,arm:54,inseam:71,thigh:55,upperArm:28},XL:{height:165,B:94,W:76,H:100,shoulder:40,neck:36,arm:55,inseam:72,thigh:58,upperArm:30}},
  m:{S:{height:165,B:84,W:70,H:87,shoulder:42,neck:36,arm:57,inseam:74,thigh:51,upperArm:27},M:{height:170,B:88,W:74,H:91,shoulder:44,neck:37,arm:59,inseam:77,thigh:54,upperArm:29},L:{height:175,B:94,W:80,H:95,shoulder:46,neck:39,arm:61,inseam:80,thigh:57,upperArm:31},XL:{height:180,B:100,W:86,H:100,shoulder:48,neck:41,arm:63,inseam:82,thigh:60,upperArm:33}}};
const withSize=(sz,fn)=>{const a=A();if(!sz||!a)return fn();const keep=a.body,g=keep.form==='m'?'m':'f',o=SIZES[g][sz];if(!o)return fn();a.body={...keep,...o};try{return fn()}finally{a.body=keep}};

/* ---------- 型紙を開く：グレーディングのサイズがあれば選んでもらう ---------- */
function pickSize(st,done){const gr=st.grading,L=gr&&(gr.sizes||[]).map(s=>typeof s==='string'?s:s.name).filter(Boolean);if(!L||L.length<2){done(st);return}
  const d=document.createElement('div');d.className='dlg';d.innerHTML=`<form style="width:340px"><h3>サイズを選ぶ</h3><p class="note">このテンプレートにはサイズ展開が入っています。開くサイズを選んでください（あとから 2D 左上のサイズで切り替えられます）。</p><div class="seg" style="flex-wrap:wrap">${L.map(n=>`<button type="button" class="btn${n===gr.active?' on':''}" data-sz="${esc(n)}">${esc(n)}</button>`).join('')}</div><div class="btns" style="justify-content:flex-end"><button type="button" class="btn" data-x>キャンセル</button></div></form>`;document.body.appendChild(d);
  d.addEventListener('click',e=>{if(e.target.closest('[data-x]')){d.remove();return}const b=e.target.closest('[data-sz]');if(!b)return;st.grading.active=b.dataset.sz;d.remove();done(st)});d.addEventListener('keydown',e=>{if(e.key==='Escape')d.remove()})}
function openState(st,name){const a=A();if(!a)return;pickSize(st,s=>{a.newFrom('empty');window.__ps.load(PS.library.remapIds(s,PS.G.uid));a.apply(()=>true);a.docName=name;window.__ps.store.set('docName',name);PS.editor.fit();PS.editor.render();T(`テンプレート「${name}」から作りました`)})}

/* ---------- テンプレートとして保存 ---------- */
async function saveTpl(){const a=A();if(!a||!a.st||!a.st.pieces.length){T('型紙が空です');return}
  a.dialog('テンプレートとして保存',[['name','名前',a.docName&&a.docName!=='無題の型紙'?a.docName:'マイテンプレート'],['cat','種類','トップス',{'トップス':'トップス','ボトムス':'ボトムス','ワンピース':'ワンピース','アウター':'アウター','小物':'小物','その他':'その他'}]],async v=>{if(window.__noToast)return;const st=JSON.parse(JSON.stringify(a.st));
    await TPL.put({id:uid('t'),name:String(v.name).trim()||'テンプレート',cat:v.cat,date:Date.now(),n:st.pieces.length,sizes:st.grading&&(st.grading.sizes||[]).length||0,thumb:thumb(st.pieces),data:JSON.stringify(st)});T(`「${v.name}」をテンプレートに保存しました（ホームの「マイテンプレート」に出ます）`);if(location.hash==='#home'||!location.hash)a.homePanel&&a.homePanel()},{any:true})}
/* ---------- ファイル（.pstemplate）で配る・読み込む ---------- */
function dl(name,text){const b=new Blob([text],{type:'application/json'}),u=URL.createObjectURL(b),l=document.createElement('a');l.href=u;l.download=name;document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),2000)}
async function exportTpl(id){const t=await TPL.get(id);if(!t)return;dl((t.name||'template').replace(/[\\/:*?"<>|]/g,'_')+'.pstemplate',JSON.stringify({kind:'pstemplate',v:1,name:t.name,cat:t.cat,data:JSON.parse(t.data)}))}
function importTpl(){const i=document.createElement('input');i.type='file';i.accept='.pstemplate,.json';i.multiple=true;i.onchange=async()=>{let n=0,bad=0;for(const f of i.files){try{const o=JSON.parse(await f.text());if(o.kind!=='pstemplate'||!o.data||!Array.isArray(o.data.pieces))throw 0;
      /* 読み込むのは型紙の形だけ（ほかの物は入れない） */const st={pieces:o.data.pieces,seams:o.data.seams||[],guides:o.data.guides||[],grading:o.data.grading,doc:o.data.doc};await TPL.put({id:uid('t'),name:String(o.name||f.name).slice(0,60),cat:o.cat||'その他',date:Date.now(),n:st.pieces.length,sizes:st.grading&&(st.grading.sizes||[]).length||0,thumb:thumb(st.pieces),data:JSON.stringify(st),shared:1});n++}catch(e){bad++}}
    T(n?`${n}件のテンプレートを読み込みました${bad?`（${bad}件は読めませんでした）`:''}`:'テンプレートのファイル（.pstemplate）ではありませんでした');const a=A();a&&a.homePanel&&a.homePanel()};i.click()}

/* ---------- ホーム：サイズの選択とマイテンプレート ---------- */
function homeExtra(){const a=A(),home=document.getElementById('home');if(!a||!home)return;const g=home.querySelector('.hmain .hgrid');if(!g||home.querySelector('.tplsz'))return;const cur=a.opt.tplSize||'';
  const bar=document.createElement('div');bar.className='tplsz';bar.innerHTML=`<span>サイズ</span><div class="seg">${[['','ひな形のまま'],['av','アバターに合わせる'],['S','S'],['M','M'],['L','L'],['XL','XL']].map(([k,l])=>`<button type="button" class="btn${cur===k?' on':''}" data-tsz="${k}">${l}</button>`).join('')}</div><span class="note">S〜XL は${(a.body.form==='m')?'男性':'女性'}の標準寸法です（原型は寸法から引き直し、ほかのひな形は幅と丈を合わせます）</span>`;g.before(bar);
  const sec=document.createElement('div');sec.className='mytpl';sec.innerHTML=`<h3>マイテンプレート<span class="hbtns"><button class="btn sm" data-tp="import">ファイルから読み込む…</button><button class="btn sm" data-tp="save">今の型紙を保存</button></span></h3><div class="hgrid" data-tpl-list><p class="hempty">読み込み中…</p></div>`;g.after(sec);
  TPL.all().then(L=>{const box=sec.querySelector('[data-tpl-list]');if(!L.length){box.outerHTML='<p class="hempty" data-tpl-list>まだありません。型紙を開いて ファイル →「テンプレートとして保存…」で増やせます。配られた .pstemplate も読み込めます。</p>';return}
    box.innerHTML=L.map(t=>`<div class="hcard" role="button" tabindex="0" data-tpl="${t.id}"><button class="hx" data-tpx="${t.id}" title="削除" aria-label="削除">✕</button><button class="hx" style="right:30px" data-tpe="${t.id}" title="ファイルに書き出す（人に配る）" aria-label="書き出す">⇩</button><div class="hth">${t.thumb?`<img src="${t.thumb}" alt="">`:'<span class="blank">—</span>'}</div><div class="hnm">${esc(t.name)}</div><div class="hmt">${esc(t.cat||'')}・${t.n}パーツ${t.sizes>1?`・${t.sizes}サイズ`:''}${t.shared?'・読み込み':''}</div></div>`).join('')})}
document.addEventListener('click',async e=>{const t=e.target;if(!t.closest||!t.closest('#home'))return;const a=A();
  const sz=t.closest('[data-tsz]');if(sz){a.opt.tplSize=sz.dataset.tsz;window.__ps.store.set('opt',a.opt);a.homePanel();return}
  const tp=t.closest('[data-tp]');if(tp){tp.dataset.tp==='import'?importTpl():saveTpl();return}
  const x=t.closest('[data-tpx]');if(x){e.stopPropagation();const it=await TPL.get(x.dataset.tpx);if(it&&await new Promise(r=>{const d=document.createElement('div');d.className='dlg';d.innerHTML=`<form style="width:320px"><h3>テンプレートを削除</h3><p>「${esc(it.name)}」を削除しますか？（元に戻せません）</p><div class="btns" style="justify-content:flex-end"><button type="button" class="btn" data-n>やめる</button><button class="btn primary">削除</button></div></form>`;document.body.appendChild(d);d.querySelector('[data-n]').onclick=()=>{d.remove();r(false)};d.querySelector('form').onsubmit=ev=>{ev.preventDefault();d.remove();r(true)}})){await TPL.del(it.id);a.homePanel()}return}
  const ex=t.closest('[data-tpe]');if(ex){e.stopPropagation();exportTpl(ex.dataset.tpe);return}
  const c=t.closest('[data-tpl]');if(c){const it=await TPL.get(c.dataset.tpl);if(it)openState(JSON.parse(it.data),it.name)}},true);

/* ---------- パーツライブラリ ---------- */
const PCATS=['衿','袖','カフス','ポケット','身頃','スカート','パンツ','見返し・裏','その他'];
function guessCat(n){n=n||'';return /衿|襟|カラー/.test(n)?'衿':/カフ/.test(n)?'カフス':/袖/.test(n)?'袖':/ポケ/.test(n)?'ポケット':/身頃|前|後/.test(n)?'身頃':/スカート/.test(n)?'スカート':/パンツ/.test(n)?'パンツ':/見返し|裏/.test(n)?'見返し・裏':'その他'}
function addParts(){const a=A();const s=a.sel,ids=new Set([s.p,...(s.multi||[])].filter(Boolean)),L=a.st.pieces.filter(P=>ids.has(P.id));if(!L.length){T('先にパーツを選んでください（複数選ぶとまとめて1つの部品として保存）');return}
  const opt=Object.fromEntries(PCATS.map(c=>[c,c]));a.dialog(`パーツライブラリに追加（${L.length}枚）`,[['name','名前',L.map(P=>P.name).join('＋').slice(0,40)],['cat','分類',guessCat(L[0].name),opt]],async v=>{if(window.__noToast)return;const P=JSON.parse(JSON.stringify(L)),ids2=new Set(P.map(q=>q.id));
    /* このパーツどうしの縫い目だけ一緒に残す */const S=JSON.parse(JSON.stringify(a.st.seams.filter(m=>[m.a,m.b].every(x=>PS.G.parts(x).every(q=>ids2.has(q.p))))));
    await PART.put({id:uid('pp'),name:String(v.name).trim()||'パーツ',cat:v.cat,date:Date.now(),n:P.length,thumb:thumb(P),data:JSON.stringify({pieces:P,seams:S})});T(`「${v.name}」をパーツライブラリ（${v.cat}）に追加しました`)},{any:true})}
function insertPart(it){const a=A(),o=PS.library.remapIds(JSON.parse(it.data),PS.G.uid);const g=PS.G;let x1=-1e9,y0=0;for(const P of a.st.pieces){const b=g.bbox(g.flat(P.pts));x1=Math.max(x1,b.x0+b.w+P.ox)}let b0=1e9,t0=1e9;for(const P of o.pieces){const b=g.bbox(g.flat(P.pts));b0=Math.min(b0,b.x0+P.ox);t0=Math.min(t0,b.y0+P.oy)}
  const dx=a.st.pieces.length?x1+10-b0:-b0;for(const P of o.pieces){P.ox+=dx;delete P.link;delete P.conn}a.apply(()=>{a.st.pieces.push(...o.pieces);a.st.seams.push(...(o.seams||[]));a.select({type:'piece',p:o.pieces[0].id,multi:o.pieces.slice(1).map(P=>P.id)});return true});PS.editor.render();T(`「${it.name}」を足しました`)}
async function partDlg(){const all=await PART.all();let cat='*';const d=document.createElement('div');d.className='dlg';document.body.appendChild(d);
  const draw=()=>{const L=all.filter(t=>cat==='*'||t.cat===cat);d.innerHTML=`<form style="width:640px;max-width:96vw"><h3>パーツライブラリ</h3><div class="seg" style="flex-wrap:wrap;margin-bottom:8px">${['*',...PCATS].map(c=>`<button type="button" class="btn sm${cat===c?' on':''}" data-pc="${c}">${c==='*'?'すべて':c}<small> ${all.filter(t=>c==='*'||t.cat===c).length}</small></button>`).join('')}</div>
    ${L.length?`<div class="plgrid">${L.map(t=>`<div class="plc"><button type="button" class="plth" data-pi="${t.id}" title="今の型紙に足す">${t.thumb?`<img src="${t.thumb}" alt="">`:'—'}</button><div class="plnm">${esc(t.name)}</div><div class="plmt">${esc(t.cat)}・${t.n}枚<button type="button" class="lyb" data-px="${t.id}" title="削除">×</button></div></div>`).join('')}</div>`:'<p class="note">まだありません。2D でパーツを選んで「オブジェクト → パーツライブラリに追加…」（右クリックにもあります）で保存できます。</p>'}
    <div class="btns" style="justify-content:space-between"><button type="button" class="btn" data-padd>選んだパーツを追加…</button><button type="button" class="btn primary" data-x>閉じる</button></div></form>`};draw();
  d.addEventListener('click',async e=>{const t=e.target;if(t.closest('[data-x]')){d.remove();return}const c=t.closest('[data-pc]');if(c){cat=c.dataset.pc;draw();return}if(t.closest('[data-padd]')){d.remove();addParts();return}
    const x=t.closest('[data-px]');if(x){await PART.del(x.dataset.px);all.splice(all.findIndex(q=>q.id===x.dataset.px),1);draw();return}const i=t.closest('[data-pi]');if(i){const it=all.find(q=>q.id===i.dataset.pi);d.remove();insertPart(it)}});d.addEventListener('keydown',e=>{if(e.key==='Escape')d.remove()})}

/* ひな形を選んだサイズで作る */
/* 原型（block）以外のひな形は決まった寸法（女性 M 相当：B84・W66・H90・身長160）で作られるので、できた型紙を幅はバスト（下衣はヒップ）、丈は身長の比で伸び縮みさせる */
const BASE={B:84,H:90,height:160},LOWER={skirt:1,pants:1};
function scaleTo(k,o){const a=A(),E=PS.editor,g=PS.G;const sx=LOWER[k]?(o.H||90)/BASE.H:(o.B||84)/BASE.B,sy=(o.height||160)/BASE.height;if(Math.abs(sx-1)<.002&&Math.abs(sy-1)<.002)return;
  a.apply(()=>{for(const P of a.st.pieces){const b=g.bbox(g.flat(P.pts)),ref={x:b.x0,y:b.y0};E.scalePiece(P,JSON.parse(JSON.stringify(P)),ref,sx,sy);P.ox=+(P.ox*sx+b.x0*(sx-1)).toFixed(2);P.oy=+(P.oy*sy+b.y0*(sy-1)).toFixed(2)}return true});E.fit();E.render()}
function hook(){const a=A();if(!a||!a.newFrom||a.newFrom.__tpl){setTimeout(hook,300);return}const nf=a.newFrom;a.newFrom=k=>{/* 原型：先にサイズを入力してもらい、その寸法で引く（ひな形のサイズの設定は使わない） */const pr=PS.presets[k];if(pr&&pr.ask){pr.ask(()=>{nf(k);T(`${pr.name}を作図しました`)});return}const sz=k!=='empty'&&a.opt.tplSize;if(!sz)return nf(k);const g=a.body.form==='m'?'m':'f',o=sz==='av'?a.body:SIZES[g][sz];const r=withSize(sz==='av'?'':sz,()=>nf(k));if(k!=='block'&&o)scaleTo(k,o);T(sz==='av'?'アバターの寸法に合わせて作りました':`サイズ ${sz} で作りました`);return r};a.newFrom.__tpl=1;
  const hp=a.homePanel;a.homePanel=(...x)=>{const r=hp(...x);try{homeExtra()}catch(e){console.error(e)}return r};if(document.getElementById('home')&&document.getElementById('home').innerHTML)try{homeExtra()}catch(e){}
  if(a.autoGen){const ag=a.autoGen;a.autoGen=(...x)=>{ag(...x);const f=document.querySelector('.dlg:last-of-type form');if(!f||f.querySelector('.tplsz2'))return;const g=a.body.form==='m'?'m':'f',row=document.createElement('div');row.className='row tplsz2';row.innerHTML=`<label>標準サイズを入れる</label><div class="seg">${Object.keys(SIZES[g]).map(k=>`<button type="button" class="btn sm" data-gs="${k}">${k}</button>`).join('')}</div>`;f.querySelector('h3').after(row);
    row.addEventListener('click',e=>{const b=e.target.closest('[data-gs]');if(!b)return;const o=SIZES[g][b.dataset.gs];for(const [k,v] of Object.entries({height:o.height,B:o.B,W:o.W,H:o.H})){const el=f.elements[k];if(el){el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))}}row.querySelectorAll('[data-gs]').forEach(x=>x.classList.toggle('on',x===b))})}}}
hook();
PS.tpl={saveTpl,importTpl,exportTpl,addParts,partDlg,insertPart,SIZES,TPL,PART,withSize};
})();
