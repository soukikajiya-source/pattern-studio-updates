/* サーバーを使わずにファイルの中で済ませる協業まわり
   ・版の履歴（ファイルに保存・見比べ・戻す）
   ・見るだけのページ（HTML 1枚）の書き出し
   ・自動バックアップ（選んだフォルダへ。iCloud Drive や Google ドライブのフォルダを選べばそのまま同期される）
   ・QR コード（品番・名前・サイズ・素材）
   ・プロッター用 HPGL（.plt）の書き出し */
(()=>{
const X=()=>window.__ps,A=()=>X().app,G=()=>PS.G,toast=m=>X().toast(m);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fsafe=s=>String(s||'').replace(/[\\/:*?"<>|\s#%]+/g,'_').slice(0,60)||'untitled';
const dl=(name,data,type)=>{const a=document.createElement('a');a.href=typeof data==='string'&&data.startsWith('data:')?data:URL.createObjectURL(data instanceof Blob?data:new Blob([data],{type}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{a.remove()},100)};
const fmtD=t=>{const d=new Date(t),p=n=>String(n).padStart(2,'0');return`${d.getFullYear()}/${p(d.getMonth()+1)}/${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`};
const docText=()=>JSON.stringify({app:'pattern-studio',version:2,...A().st,body:A().body},null,1);

/* ================= 版の履歴 ================= */
/* 画像（生地の画像・下絵）は重いので版には入れず「@」の印だけ残す。戻すときは今の同じパーツの画像を使う */
function snapOf(st){const o=JSON.parse(JSON.stringify({...st,versions:undefined}));for(const P of o.pieces||[]){if(P.texImg)P.texImg='@';if(P.nrmImg)P.nrmImg='@'}if(o.under&&o.under.src)o.under.src='@';return JSON.stringify(o)}
function unsnap(txt,cur){const o=JSON.parse(txt),byId=new Map((cur.pieces||[]).map(P=>[P.id,P]));for(const P of o.pieces||[]){for(const k of ['texImg','nrmImg'])if(P[k]==='@'){const Q=byId.get(P.id);if(Q&&Q[k])P[k]=Q[k];else delete P[k]}}if(o.under&&o.under.src==='@'){if(cur.under&&cur.under.src)o.under.src=cur.under.src;else delete o.under}o.versions=cur.versions;return o}
function thumb(txt,w,h){try{const o=JSON.parse(txt),g=G();let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;const L=[];for(const P of o.pieces||[]){if(P.hidden)continue;const F=g.flat(P.pts).map(p=>({x:p.x+(P.ox||0),y:p.y+(P.oy||0)}));for(const p of F){x0=Math.min(x0,p.x);y0=Math.min(y0,p.y);x1=Math.max(x1,p.x);y1=Math.max(y1,p.y)}L.push(F)}
  if(!L.length)return`<svg width="${w}" height="${h}"></svg>`;const k=Math.min((w-6)/(x1-x0||1),(h-6)/(y1-y0||1)),ox=(w-(x1-x0)*k)/2,oy=(h-(y1-y0)*k)/2;
  return`<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${L.map(F=>`<polygon points="${F.map(p=>((p.x-x0)*k+ox).toFixed(1)+','+((p.y-y0)*k+oy).toFixed(1)).join(' ')}" fill="#e9e9ee" stroke="#555" stroke-width=".8"/>`).join('')}</svg>`}catch(e){return''}}
function verSave(name,memo){const a=A(),st=a.st;const v={id:G().uid('v'),name:name||`版 ${(st.versions||[]).length+1}`,memo:memo||'',at:Date.now(),author:(a.opt.userName||''),snap:snapOf(st)};a.apply(()=>{(st.versions||(st.versions=[])).push(v);if(st.versions.length>30)st.versions.shift();return true});return v}
function verCompare(v){const E=PS.editor,o=JSON.parse(v.snap),g=G(),M=[];for(const P of o.pieces||[]){if(P.hidden)continue;const F=g.flat(P.pts).map(p=>({x:p.x+(P.ox||0),y:p.y+(P.oy||0)}));for(let i=0;i<F.length;i++){const a=F[i],b=F[(i+1)%F.length];M.push({l:1,x:a.x,y:a.y,x2:b.x,y2:b.y})}}E.symMarks=M;E.render();toast(`赤い線が「${v.name}」の形です（Esc で消えます）`)}
function verRestore(v){const a=A();const o=unsnap(v.snap,a.st);a.apply(()=>{const keep=a.st.versions;for(const k of Object.keys(a.st))delete a.st[k];Object.assign(a.st,o);a.st.versions=keep;return true});a.sel={type:null};a.panel&&a.panel();X().scheduleRebuild?X().scheduleRebuild():0;toast(`「${v.name}」に戻しました（⌘Z で元に戻せます）`)}
function verDlg(){document.querySelector('.verdlg')?.remove();const d=document.createElement('div');d.className='dlg verdlg';
  const draw=()=>{const L=(A().st.versions||[]).slice().reverse();d.innerHTML=`<form style="width:620px;max-width:96vw"><h3>版の履歴（ファイルの中に保存）</h3>
    <div class="vernew"><input id="vn" placeholder="版の名前（例：サンプル1回目）"><input id="vm" placeholder="メモ（何を変えたか）"><button class="btn primary" data-vs type="button">今の状態を版として保存</button></div>
    <div class="verlist">${L.length?L.map(v=>`<div class="veri" data-v="${v.id}"><div class="vth">${thumb(v.snap,84,64)}</div><div class="vtx"><b>${esc(v.name)}</b><small>${fmtD(v.at)}${v.author?'・'+esc(v.author):''}</small>${v.memo?`<span>${esc(v.memo)}</span>`:''}</div><div class="vbt"><button class="btn" type="button" data-vc="${v.id}" title="2D に赤い線で重ねて見比べる">見比べる</button><button class="btn" type="button" data-vr="${v.id}">この版に戻す</button><button class="btn" type="button" data-vx="${v.id}" title="削除">×</button></div></div>`).join(''):'<p class="note" style="padding:14px">まだ版がありません。名前を付けて保存しておくと、あとで見比べたり戻したりできます。版はこのファイルの中に入るので、ファイルを渡せば相手も見られます。</p>'}</div>
    <div class="btns"><button class="btn" type="button" data-x>閉じる</button></div></form>`};draw();document.body.appendChild(d);
  d.addEventListener('click',e=>{const t=e.target,id=k=>t.closest(`[data-${k}]`)?.dataset[k],find=i=>(A().st.versions||[]).find(v=>v.id===i);
    if(t.closest('[data-x]')){d.remove();return}
    if(t.closest('[data-vs]')){const v=verSave(d.querySelector('#vn').value.trim(),d.querySelector('#vm').value.trim());toast(`版「${v.name}」を保存しました（ファイルを保存すると一緒に残ります）`);draw();return}
    let i=id('vc');if(i){verCompare(find(i));return}i=id('vr');if(i){verRestore(find(i));d.remove();return}
    i=id('vx');if(i){const a=A();a.apply(()=>{a.st.versions=(a.st.versions||[]).filter(v=>v.id!==i);return true});draw()}});
  d.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();d.remove()}})}

/* ================= 見るだけのページ（HTML 1枚） ================= */
async function viewPage(){const a=A(),st=a.st;toast('見るだけのページを作っています…');await new Promise(r=>setTimeout(r,30));
  let look='';try{const c=await a._lookSheet({title:a.docName||'',sub:(st.doc||{}).style||'',views:'fqsb',pat:false,theme:'light'},.9);look=c.toDataURL('image/jpeg',.85)}catch(e){}
  let svg='';try{svg=(a.svgString()||'').replace(/<\?xml[^>]*>/,'').replace(/width="[\d.]+cm" height="[\d.]+cm"/,'width="100%"')}catch(e){}
  const P=a.partsRows?a.partsRows():[],B=a.bomRows?a.bomRows():[];let so=[];try{so=(Array.isArray(st.sewOrder)&&st.sewOrder.length)?st.sewOrder:a.sewOrder()}catch(e){}
  const C=(st.comments||[]),V=(st.versions||[]),pn=id=>(st.pieces.find(q=>q.id===id)||{}).name||'';
  const qr=qrSVG(qrText(qrOpt()),4);
  const html=`<!DOCTYPE html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(a.docName||'型紙')} — 見るだけのページ</title>
<style>body{font-family:system-ui,-apple-system,"Hiragino Sans","Yu Gothic",sans-serif;margin:0;background:#f5f5f7;color:#1d1d1f}main{max-width:1100px;margin:0 auto;padding:28px 20px 60px}h1{margin:0 0 4px;font-size:28px}h2{font-size:17px;margin:30px 0 10px;border-bottom:1px solid #ddd;padding-bottom:6px}.sub{color:#6e6e73;font-size:14px}.card{background:#fff;border-radius:12px;padding:14px;box-shadow:0 1px 3px rgba(0,0,0,.08)}img{max-width:100%;display:block;border-radius:8px}table{width:100%;border-collapse:collapse;font-size:13px}th,td{text-align:left;padding:6px 8px;border-bottom:1px solid #eee}th{color:#6e6e73;font-weight:500}.hd{display:flex;gap:20px;align-items:flex-start;justify-content:space-between}ol{padding-left:22px;line-height:1.8}.cm{border-left:3px solid #2f7bff;padding:4px 10px;margin:8px 0}.cm small{color:#6e6e73}.note{color:#6e6e73;font-size:12px}</style></head><body><main>
<div class="hd"><div><h1>${esc(a.docName||'型紙')}</h1><div class="sub">${esc([(st.doc||{}).style&&'品番 '+st.doc.style,'書き出し '+fmtD(Date.now())].filter(Boolean).join('　'))}</div><p class="note">このページは見るだけです。編集するには Pattern Studio で型紙ファイルを開いてください。</p></div><div>${qr}</div></div>
${look?`<h2>3D</h2><div class="card"><img src="${look}" alt="3D の見た目"></div>`:''}
${svg?`<h2>型紙</h2><div class="card">${svg}</div>`:''}
${P.length?`<h2>パーツ一覧（${P.length}）</h2><div class="card"><table><tr><th>パーツ</th><th>生地</th><th>幅×丈 (cm)</th><th>外周 (cm)</th><th>縫い代</th><th>裁ち方</th></tr>${P.map(r=>`<tr><td>${esc(r.name)}</td><td>${esc(r.fabric)}</td><td>${r.w} × ${r.h}</td><td>${r.per}</td><td>${r.sa}</td><td>${esc(r.cut)}</td></tr>`).join('')}</table></div>`:''}
${B.length?`<h2>材料（BOM）</h2><div class="card"><table><tr><th>区分</th><th>品名</th><th>数量</th><th>仕様</th><th>使う場所</th></tr>${B.map(r=>`<tr><td>${esc(r.type)}</td><td>${esc(r.name)}</td><td>${esc(r.qty)} ${esc(r.unit)}</td><td>${esc(r.spec)}</td><td>${esc(r.where)}</td></tr>`).join('')}</table></div>`:''}
${so.length?`<h2>縫う順番</h2><div class="card"><ol>${so.map(s=>`<li>${esc(typeof s==='string'?s:(s.what||s.wh||''))}${s&&s.detail?`（${esc(s.detail)}）`:''}</li>`).join('')}</ol></div>`:''}
${C.length?`<h2>コメント（${C.length}）</h2><div class="card">${C.map(c=>`<div class="cm"><small>${esc(c.author||'')}　${c.t?fmtD(c.t):''}${c.p?'　'+esc(pn(c.p)):''}${c.done?'　✓ 済み':''}</small><div>${esc(c.text)}</div></div>`).join('')}</div>`:''}
${V.length?`<h2>版の履歴（${V.length}）</h2><div class="card"><table><tr><th>版</th><th>日時</th><th>メモ</th></tr>${V.slice().reverse().map(v=>`<tr><td>${esc(v.name)}</td><td>${fmtD(v.at)}</td><td>${esc(v.memo)}</td></tr>`).join('')}</table></div>`:''}
</main></body></html>`;
  dl(fsafe(a.docName||'pattern')+'_見るだけ.html',html,'text/html');toast('見るだけのページ（HTML）を保存しました。メールやチャットでそのまま渡せます')}

/* ================= 自動バックアップ（選んだフォルダへ） ================= */
const IDB=(()=>{const open=()=>new Promise((ok,ng)=>{const r=indexedDB.open('ps-backup',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>ng(r.error)});
  return{get:async k=>{const db=await open();return new Promise(ok=>{const q=db.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>ok(q.result);q.onerror=()=>ok(null)})},set:async(k,v)=>{const db=await open();return new Promise(ok=>{const t=db.transaction('kv','readwrite');t.objectStore('kv').put(v,k);t.oncomplete=()=>ok(true);t.onerror=()=>ok(false)})}}})();
const BK={dir:null,last:0,lastTxt:'',status:'',warned:false};
const bkOpt=()=>Object.assign({on:false,min:10,keep:20},A().opt.backup||{});
async function bkPerm(ask){const d=BK.dir;if(!d)return false;try{const q=await d.queryPermission({mode:'readwrite'});if(q==='granted')return true;if(ask)return(await d.requestPermission({mode:'readwrite'}))==='granted'}catch(e){}return false}
async function bkNow(force){const o=bkOpt(),a=A();if(!BK.dir){BK.status='フォルダが選ばれていません';return false}if(!a.st||!a.st.pieces||!a.st.pieces.length)return false;
  if(!(await bkPerm(force))){BK.status='フォルダに書き込む許可が切れています（「再開」を押してください）';if(!BK.warned&&o.on){BK.warned=true;toast('自動バックアップ：フォルダの許可が切れています。ファイル＞自動バックアップ… で「再開」を押してください')}return false}
  const txt=docText();if(!force&&txt===BK.lastTxt)return false;
  try{const sub=await BK.dir.getDirectoryHandle('PatternStudio バックアップ',{create:true}),base=fsafe(a.docName||'無題'),d=new Date(),p=n=>String(n).padStart(2,'0'),nm=`${base}_${d.getFullYear()}${p(d.getMonth()+1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}.pspattern`;
    const fh=await sub.getFileHandle(nm,{create:true}),w=await fh.createWritable();await w.write(txt);await w.close();
    /* 古いものを消して、同じ型紙のバックアップは keep 個まで */const L=[];for await(const [n,h] of sub.entries())if(h.kind==='file'&&n.startsWith(base+'_')&&n.endsWith('.pspattern'))L.push(n);L.sort();while(L.length>o.keep){const n=L.shift();try{await sub.removeEntry(n)}catch(e){}}
    BK.last=Date.now();BK.lastTxt=txt;BK.status=`最後のバックアップ：${fmtD(BK.last)}（${nm}）`;return nm}catch(e){BK.status='書き込めませんでした：'+(e.message||e);return false}}
setInterval(()=>{const o=bkOpt();if(!o.on||!BK.dir||document.hidden)return;if(Date.now()-BK.last<o.min*60000)return;bkNow(false)},30000);
IDB.get('dir').then(h=>{if(h)BK.dir=h}).catch(()=>{});
function bkDlg(){document.querySelector('.bkdlg')?.remove();const o=bkOpt(),d=document.createElement('div');d.className='dlg bkdlg';
  const draw=async()=>{const ok=await bkPerm(false);d.innerHTML=`<form style="width:520px;max-width:95vw"><h3>自動バックアップ</h3><p class="note">選んだフォルダの中の「PatternStudio バックアップ」に、決まった間隔で型紙を保存します。おすすめは iCloud Drive：「フォルダを選ぶ」で Finder の「iCloud Drive」を選ぶと、ほかの Mac や iPad にも自動で同期されます。</p>
    <div class="row"><label>保存先</label><span class="bkdir">${BK.dir?esc(BK.dir.name)+(ok?'':'（許可が必要）'):'まだ選んでいません'}</span><button class="btn" type="button" data-pick>フォルダを選ぶ…</button>${BK.dir&&!ok?'<button class="btn primary" type="button" data-resume>再開</button>':''}</div>
    <div class="row"><label for="bk-on">自動でバックアップ</label><input type="checkbox" id="bk-on"${o.on?' checked':''}></div>
    <div class="row"><label for="bk-min">間隔</label><select id="bk-min">${[5,10,15,30,60].map(m=>`<option value="${m}"${m===o.min?' selected':''}>${m} 分ごと</option>`).join('')}</select></div>
    <div class="row"><label for="bk-keep">残す数（型紙ごと）</label><select id="bk-keep">${[5,10,20,50,100].map(m=>`<option value="${m}"${m===o.keep?' selected':''}>${m} 個</option>`).join('')}</select></div>
    <p class="note bkst">${esc(BK.status||'変更があったときだけ保存します。同じ内容なら保存しません。')}</p>
    <div class="btns"><button class="btn" type="button" data-x>閉じる</button><button class="btn primary" type="button" data-now${BK.dir?'':' disabled'}>今すぐバックアップ</button></div></form>`};
  draw();document.body.appendChild(d);const save=()=>{const a=A();a.opt.backup={on:d.querySelector('#bk-on').checked,min:+d.querySelector('#bk-min').value,keep:+d.querySelector('#bk-keep').value};X().store.set('opt',a.opt)};
  d.addEventListener('change',()=>{save();if(bkOpt().on&&!BK.dir)toast('先に「フォルダを選ぶ…」で保存先を選んでください')});
  d.addEventListener('click',async e=>{const t=e.target;if(t.closest('[data-x]')){d.remove();return}
    if(t.closest('[data-pick]')){if(!window.showDirectoryPicker){toast('この環境ではフォルダを選べません');return}try{const h=await window.showDirectoryPicker({id:'ps-backup',mode:'readwrite'});BK.dir=h;BK.warned=false;await IDB.set('dir',h);const a=A();a.opt.backup={...bkOpt(),on:true};X().store.set('opt',a.opt);toast(`バックアップ先を「${h.name}」にしました`);await bkNow(true);draw()}catch(err){}return}
    if(t.closest('[data-resume]')){if(await bkPerm(true)){BK.warned=false;await bkNow(true);toast('自動バックアップを再開しました')}draw();return}
    if(t.closest('[data-now]')){const r=await bkNow(true);toast(r?`バックアップしました：${r}`:BK.status);draw()}});
  d.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();d.remove()}})}

/* ================= QR コード（自前のエンコーダー：バイトモード・誤り訂正 M・バージョン 1〜20） ================= */
const QV=[null,[10,1,16,0,0],[16,1,28,0,0],[26,1,44,0,0],[18,2,32,0,0],[24,2,43,0,0],[16,4,27,0,0],[18,4,31,0,0],[22,2,38,2,39],[22,3,36,2,37],[26,4,43,1,44],[30,1,50,4,51],[22,6,36,2,37],[22,8,37,1,38],[24,4,40,5,41],[24,5,41,5,42],[28,7,45,3,46],[28,10,46,1,47],[26,9,43,4,44],[26,3,44,11,45],[26,3,41,13,42]];
const QA=[null,[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50],[6,30,54],[6,32,58],[6,34,62],[6,26,46,66],[6,26,48,70],[6,26,50,74],[6,30,54,78],[6,30,56,82],[6,30,58,86],[6,34,62,90]];
const GF=(()=>{const e=new Array(512),l=new Array(256);let x=1;for(let i=0;i<255;i++){e[i]=x;l[x]=i;x<<=1;if(x&256)x^=0x11d}for(let i=255;i<512;i++)e[i]=e[i-255];return{e,l,mul:(a,b)=>a&&b?e[l[a]+l[b]]:0}})();
function rs(data,n){let g=[1];for(let i=0;i<n;i++){const ng=new Array(g.length+1).fill(0);for(let j=0;j<g.length;j++){ng[j]^=g[j];ng[j+1]^=GF.mul(g[j],GF.e[i])}g=ng}const r=new Array(n).fill(0);for(const d of data){const f=d^r[0];r.shift();r.push(0);for(let j=0;j<n;j++)r[j]^=GF.mul(g[j+1],f)}return r}
function qrMatrix(text){const bytes=[...new TextEncoder().encode(text)];let v=1;for(;v<=20;v++){const q=QV[v],cap=q[1]*q[2]+q[3]*q[4],cc=v<10?8:16;if(4+cc+bytes.length*8<=cap*8)break}if(v>20)return null;
  const q=QV[v],cap=q[1]*q[2]+q[3]*q[4],cc=v<10?8:16,bits=[];const put=(val,n)=>{for(let i=n-1;i>=0;i--)bits.push((val>>i)&1)};put(4,4);put(bytes.length,cc);for(const b of bytes)put(b,8);put(0,Math.min(4,cap*8-bits.length));while(bits.length%8)bits.push(0);
  const data=[];for(let i=0;i<bits.length;i+=8)data.push(parseInt(bits.slice(i,i+8).join(''),2));for(let p=0;data.length<cap;p++)data.push(p%2?0x11:0xec);
  const blocks=[];let k=0;for(let i=0;i<q[1];i++){blocks.push(data.slice(k,k+q[2]));k+=q[2]}for(let i=0;i<q[3];i++){blocks.push(data.slice(k,k+q[4]));k+=q[4]}const ecs=blocks.map(b=>rs(b,q[0]));
  const out=[];const mx=Math.max(q[2],q[4]);for(let i=0;i<mx;i++)for(const b of blocks)if(i<b.length)out.push(b[i]);for(let i=0;i<q[0];i++)for(const e of ecs)out.push(e[i]);
  const N=17+4*v,M=Array.from({length:N},()=>new Array(N).fill(null)),fn=Array.from({length:N},()=>new Array(N).fill(false));const set=(r,c,val)=>{M[r][c]=val;fn[r][c]=true};
  const finder=(r,c)=>{for(let i=-1;i<=7;i++)for(let j=-1;j<=7;j++){const rr=r+i,cc2=c+j;if(rr<0||cc2<0||rr>=N||cc2>=N)continue;const on=i>=0&&i<=6&&j>=0&&j<=6&&(i===0||i===6||j===0||j===6||(i>=2&&i<=4&&j>=2&&j<=4));set(rr,cc2,on)}};finder(0,0);finder(0,N-7);finder(N-7,0);
  for(let i=8;i<N-8;i++){set(6,i,i%2===0);set(i,6,i%2===0)}
  const al=QA[v],aL=al[al.length-1];for(const r of al)for(const c of al){if((r===6&&c===6)||(r===6&&c===aL)||(r===aL&&c===6))continue;for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)set(r+i,c+j,Math.max(Math.abs(i),Math.abs(j))!==1)}
  set(N-8,8,true);for(let i=0;i<9;i++){if(!fn[8][i])set(8,i,false);if(!fn[i][8])set(i,8,false)}for(let i=0;i<8;i++){set(8,N-1-i,false);set(N-1-i,8,false)}
  if(v>=7){let r=v<<12,g=0x1f25;for(let i=17;i>=12;i--)if(r>>i&1)r^=g<<(i-12);const vi=(v<<12)|r;for(let i=0;i<18;i++){const b=(vi>>i)&1,a=Math.floor(i/3),c=i%3;set(a,N-11+c,!!b);set(N-11+c,a,!!b)}}
  const cw=[];for(const b of out)for(let i=7;i>=0;i--)cw.push((b>>i)&1);let bi=0;
  for(let c=N-1;c>0;c-=2){if(c===6)c--;for(let t=0;t<N;t++){const up=((N-1-c)>>1)%2===0,r=up?N-1-t:t;for(let d=0;d<2;d++){const cc2=c-d;if(fn[r][cc2])continue;M[r][cc2]=bi<cw.length?!!cw[bi]:false;bi++}}}
  const MK=[(r,c)=>(r+c)%2===0,(r,c)=>r%2===0,(r,c)=>c%3===0,(r,c)=>(r+c)%3===0,(r,c)=>(Math.floor(r/2)+Math.floor(c/3))%2===0,(r,c)=>r*c%2+r*c%3===0,(r,c)=>(r*c%2+r*c%3)%2===0,(r,c)=>((r+c)%2+r*c%3)%2===0];
  const fmt=m=>{let d=(0<<3)|m,r=d<<10;for(let i=14;i>=10;i--)if(r>>i&1)r^=0x537<<(i-10);return((d<<10)|r)^0x5412};
  const apply=m=>{const R=M.map((row,r)=>row.map((x,c)=>fn[r][c]?x:(x!==MK[m](r,c))));const f=fmt(m);const B=i=>!!((f>>i)&1);for(let i=0;i<6;i++)R[i][8]=B(i);R[7][8]=B(6);R[8][8]=B(7);R[8][7]=B(8);for(let i=9;i<15;i++)R[8][14-i]=B(i);for(let i=0;i<8;i++)R[8][N-1-i]=B(i);for(let i=8;i<15;i++)R[N-15+i][8]=B(i);R[N-8][8]=true;return R};
  const pen=R=>{let p=0;for(let pass=0;pass<2;pass++)for(let i=0;i<N;i++){let run=1;for(let j=1;j<N;j++){const a=pass?R[j][i]:R[i][j],b=pass?R[j-1][i]:R[i][j-1];if(a===b){run++;if(run===5)p+=3;else if(run>5)p++}else run=1}}
    for(let i=0;i<N-1;i++)for(let j=0;j<N-1;j++){const a=R[i][j];if(a===R[i+1][j]&&a===R[i][j+1]&&a===R[i+1][j+1])p+=3}let dk=0;for(const row of R)for(const x of row)if(x)dk++;p+=Math.floor(Math.abs(dk*100/(N*N)-50)/5)*10;return p};
  let best=null,bp=1e9;for(let m=0;m<8;m++){const R=apply(m),s=pen(R);if(s<bp){bp=s;best=R}}return best}
const qrOpt=()=>Object.assign({mode:'link',style:true,name:true,size:true,fab:true,parts:false,date:false},A().opt.qr||{});
let QT=null;const qrUrl=()=>String(QT!=null?QT:(((A().st||{}).doc||{}).specUrl||'')).trim();
function qrText(o){o=o||qrOpt();if(o.mode==='link'&&qrUrl())return qrUrl();const a=A(),st=a.st,L=['Pattern Studio'];const fabs=[...new Set(st.pieces.filter(P=>!P.hidden).map(P=>(PS.cloth.FAB[P.fabric]||{}).name||P.fabric))].filter(Boolean);
  if(o.style&&(st.doc||{}).style)L.push('品番: '+st.doc.style);if(o.name)L.push('名前: '+(a.docName||''));if(o.size){const gr=st.grading;L.push('サイズ: '+(gr&&gr.sizes?gr.sizes.join('/')+'（基準 '+gr.base+'）':(a.body&&a.body.mySizeName)||'—'))}
  if(o.fab&&fabs.length)L.push('素材: '+fabs.join('・'));if(o.parts)L.push('パーツ: '+st.pieces.filter(P=>!P.hidden).length+' 枚');if(o.date)L.push('日付: '+fmtD(Date.now()).slice(0,10));return L.join('\n')}
function qrSVG(text,mod){const R=qrMatrix(text);if(!R)return'';const N=R.length,q=4,W=(N+2*q)*mod;let d='';for(let r=0;r<N;r++)for(let c=0;c<N;c++)if(R[r][c])d+=`M${(c+q)*mod} ${(r+q)*mod}h${mod}v${mod}h-${mod}z`;return`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${W}" viewBox="0 0 ${W} ${W}"><rect width="${W}" height="${W}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`}
function qrCanvas(text,mod){const R=qrMatrix(text);if(!R)return null;const N=R.length,q=4,c=document.createElement('canvas');c.width=c.height=(N+2*q)*mod;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.fillStyle='#000';for(let r=0;r<N;r++)for(let k=0;k<N;k++)if(R[r][k])g.fillRect((k+q)*mod,(r+q)*mod,mod,mod);return c}
function qrDlg(){document.querySelector('.qrdlg')?.remove();const o=qrOpt(),d=document.createElement('div');d.className='dlg qrdlg';
  const F=[['style','品番'],['name','名前'],['size','サイズ'],['fab','素材'],['parts','パーツの数'],['date','日付']];
  d.innerHTML=`<form style="width:560px;max-width:95vw"><h3>QR コード（下げ札・仕様書・型紙に）</h3><div class="qrg"><div><div class="row qrm1"><label><input type="radio" name="qrm" value="link"${o.mode==='link'?' checked':''}> 仕様書ページへのリンク</label></div><div class="row qrm1 qrurl"><input id="qr-url" type="url" placeholder="https://（見るだけのページを置いた場所の共有リンク）" value="${esc(qrUrl())}" style="flex:1;width:100%"></div><div class="row qrm1"><label><input type="radio" name="qrm" value="text"${o.mode!=='link'?' checked':''}> 文字を入れる</label></div><div class="qrf">${F.map(([k,l])=>`<div class="row"><label for="qr-${k}">${l}</label><input type="checkbox" id="qr-${k}" data-q="${k}"${o[k]?' checked':''}></div>`).join('')}</div><pre class="qrtx"></pre></div><div class="qrpv"></div></div><p class="note">リンクの作り方：「見るだけのページを書き出し」で保存した HTML を iCloud Drive に入れて「共有」→「リンクをコピー」し、上の欄に貼ります。リンクは型紙ファイルに保存されます。</p>
    <p class="note">スマホのカメラで読むと、文字がそのまま出ます（ネットにはつながりません）。</p><div class="btns"><button class="btn" type="button" data-x>閉じる</button><button class="btn" type="button" data-svg>SVG で保存</button><button class="btn primary" type="button" data-png>PNG で保存</button></div></form>`;document.body.appendChild(d);
  const upd=()=>{for(const el of d.querySelectorAll('[data-q]'))o[el.dataset.q]=el.checked;o.mode=(d.querySelector('[name=qrm]:checked')||{}).value||'link';const a=A();{const u=d.querySelector('#qr-url').value.trim();QT=null;if(u!==qrUrl())a.apply(()=>{a.st.doc=a.st.doc||{};if(u)a.st.doc.specUrl=u;else delete a.st.doc.specUrl;return true})}d.querySelector('.qrf').style.opacity=o.mode==='link'?.45:1;d.querySelector('.qrurl').style.opacity=o.mode==='link'?1:.45;if(o.mode==='link'&&!qrUrl()){d.querySelector('.qrtx').textContent='リンクを貼ると、そのリンクの QR になります（今は文字の QR を表示中）'}a.opt.qr={...o};X().store.set('opt',a.opt);const t=qrText(o);d.querySelector('.qrtx').textContent=(o.mode==='link'&&!qrUrl()?'リンクを貼ると、そのリンクの QR になります（今は下の文字で表示中）\n':'')+t;d.querySelector('.qrpv').innerHTML=qrSVG(t,5)||'<p class="note">長すぎて QR にできません。項目を減らしてください。</p>'};upd();
  d.addEventListener('change',upd);d.querySelector('#qr-url').addEventListener('input',e=>{const o2={...o,mode:'link'};QT=e.target.value;const t=qrText(o2);d.querySelector('.qrtx').textContent=t;d.querySelector('.qrpv').innerHTML=qrSVG(t,5)||'';QT=e.target.value});d.addEventListener('click',e=>{const t=e.target,nm=fsafe(A().docName||'pattern')+'_QR';if(t.closest('[data-x]'))d.remove();if(t.closest('[data-svg]'))dl(nm+'.svg',qrSVG(qrText(o),10),'image/svg+xml');if(t.closest('[data-png]')){const c=qrCanvas(qrText(o),12);if(c)dl(nm+'.png',c.toDataURL('image/png'))}});
  d.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();d.remove()}})}

/* ================= プロッター用 HPGL（.plt）：どのメーカーでも読めるふつうの命令だけ ================= */
function hpglDlg(){A().dialog('プロッター用（HPGL .plt）で書き出し',[['sa','縫い代',A().opt.hpSA||'with',{with:'あり（ペン1：裁ち線／ペン2：出来上がり線）',none:'なし（出来上がり線だけ）'}],['txt','パーツ名・地の目',A().opt.hpTxt||'yes',{yes:'描く',no:'描かない'}],['rot','向き',A().opt.hpRot||'0',{'0':'そのまま','90':'90° 回す（ロール紙の幅に合わせる）'}]],v=>{if(window.__noToast)return;const a=A();a.opt.hpSA=v.sa;a.opt.hpTxt=v.txt;a.opt.hpRot=v.rot;X().store.set('opt',a.opt);hpgl(v)},{any:true})}
function hpgl(o){const a=A(),g=G(),ps=a.st.pieces.filter(P=>!P.hidden&&!(g.isLine&&g.isLine(P)));if(!ps.length){toast('パーツがありません');return}
  const U=400;/* 1cm = 400 プロッター単位（0.025mm） */let x0=1e9,y0=1e9;const T=(P,p)=>({x:p.x+P.ox,y:p.y+P.oy});for(const P of ps)for(const p of (o.sa==='none'?g.flat(P.pts):g.saPoly(P)))x0=Math.min(x0,p.x+P.ox),y0=Math.min(y0,p.y+P.oy);
  let maxY=-1e9;for(const P of ps)for(const p of (o.sa==='none'?g.flat(P.pts):g.saPoly(P)))maxY=Math.max(maxY,p.y+P.oy);
  const C=q=>{let x=q.x-x0+1,y=maxY-q.y+1;if(o.rot==='90'){const t=x;x=y;y=t}return Math.round(x*U)+','+Math.round(y*U)};
  const out=['IN;','IP;','SC;','PA;'],poly=(L,closed,pen)=>{if(L.length<2)return;out.push(`SP${pen};`,`PU${C(L[0])};`,`PD${L.slice(1).map(C).join(',')}${closed?','+C(L[0]):''};`,'PU;')};
  const asc=s=>String(s||'').replace(/[^\x20-\x7e]/g,'').replace(/;/g,',').trim();
  ps.forEach((P,i)=>{const F=g.flat(P.pts).map(p=>T(P,p));if(o.sa!=='none'){poly(g.saPoly(P).map(p=>T(P,p)),true,1);poly(F,true,2)}else poly(F,true,1);
    for(const N of P.notches||[]){const q=g.atDist(P,N.a,N.d);if(q){const L=Math.max(.7,P.sa||0);poly([T(P,q),T(P,{x:q.x+q.nx*L,y:q.y+q.ny*L})],false,1)}}
    for(const L of P.lines||[])poly([T(P,L.a),T(P,L.b)],false,2);
    if(o.txt!=='no'){const b=g.bbox(F),gr=(P.grain||0)*Math.PI/180,gl=Math.min(b.h*.5,30),gx=Math.sin(gr)*gl/2,gy=Math.cos(gr)*gl/2;if(g.grainOn(P))poly([{x:b.cx-gx,y:b.cy-gy},{x:b.cx+gx,y:b.cy+gy}],false,2);
      out.push('SP2;',`PU${C({x:b.cx-b.w*.25,y:b.cy-b.h*.15})};`,'SI0.4,0.6;',`LB${'P'+(i+1)+(asc(P.name)?' '+asc(P.name):'')}${String.fromCharCode(3)}`,'PU;')}});
  out.push('SP0;');const txt=out.join('\n');if(o.noSave)return txt;dl(fsafe(a.docName||'pattern')+'.plt',txt,'application/vnd.hp-HPGL');toast(`HPGL（.plt）を書き出しました（${ps.length} パーツ・1cm＝400 単位）。パーツ名は P1・P2… の番号で描きます`);return txt}


/* ================= ほかのファイルからパーツだけ選んで読み込む ================= */
function partsFromDlg(d,fname){const ps=(d.pieces||[]).filter(P=>P&&P.pts&&P.pts.length);if(!ps.length){toast('このファイルにはパーツがありません');return}
  const on=new Set(ps.map(P=>P.id));document.querySelector('.pfdlg')?.remove();const w=document.createElement('div');w.className='dlg pfdlg';
  const one=P=>thumb(JSON.stringify({pieces:[{...P,ox:0,oy:0,hidden:false}]}),72,60);
  const draw=()=>{const sm=(d.seams||[]).filter(sm=>{const L=[...G().parts(sm.a),...G().parts(sm.b)];return L.length&&L.every(q=>on.has(q.p))}).length;
    w.innerHTML=`<form style="width:600px;max-width:96vw"><h3>パーツだけ読み込む（${esc(fname)}）</h3><p class="note">読み込むパーツを選んでください。選んだパーツどうしの縫い目も一緒に入ります（${sm} 本）。</p>
    <div class="pfg">${ps.map(P=>`<label class="pfi${on.has(P.id)?' on':''}"><input type="checkbox" data-pid="${esc(P.id)}"${on.has(P.id)?' checked':''}><span class="pfth">${one(P)}</span><span>${esc(P.name||'パーツ')}</span></label>`).join('')}</div>
    <div class="btns"><button class="btn" type="button" data-all>全部</button><button class="btn" type="button" data-none>なし</button><span style="flex:1"></span><button class="btn" type="button" data-x>キャンセル</button><button class="btn primary" type="button" data-go${on.size?'':' disabled'}>${on.size} 枚を読み込む</button></div></form>`};
  draw();document.body.appendChild(w);
  w.addEventListener('change',e=>{const id=e.target.dataset.pid;if(id==null)return;e.target.checked?on.add(id):on.delete(id);draw()});
  w.addEventListener('click',e=>{const t=e.target;if(t.closest('[data-x]')){w.remove();return}if(t.closest('[data-all]')){ps.forEach(P=>on.add(P.id));draw();return}if(t.closest('[data-none]')){on.clear();draw();return}
    if(t.closest('[data-go]')&&on.size){const g=G(),d2=JSON.parse(JSON.stringify(d));d2.pieces=d2.pieces.filter(P=>on.has(P.id));d2.seams=(d2.seams||[]).filter(sm=>{const L=[...g.parts(sm.a),...g.parts(sm.b)];return L.length&&L.every(q=>on.has(q.p))});
      if(d2.texts)d2.texts=d2.texts.filter(T=>!T.p||on.has(T.p));delete d2.versions;delete d2.comments;const a=A();a.combine([d2],a.st&&a.st.pieces.length?'add':'open',[fname]);w.remove();toast(`${on.size} 枚のパーツを読み込みました`)}});
  w.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();w.remove()}})}
function partsFrom(){const inp=document.createElement('input');inp.type='file';inp.accept='.pspattern,.json,.psshare';inp.onchange=async()=>{const f=inp.files[0];if(!f)return;let d;try{d=JSON.parse(await f.text())}catch(e){toast('読めないファイルです');return}if(d.doc&&d.doc.pieces&&!d.pieces)d=d.doc;partsFromDlg(d,f.name.replace(/\.[^.]+$/,''))};inp.click()}
PS.fcollab={partsFrom,partsFromDlg,verDlg,verSave,verRestore,viewPage,bkDlg,bkNow,qrDlg,qrText,qrSVG,qrMatrix,qrCanvas,hpglDlg,hpgl,_bk:BK,_snapOf:snapOf,_unsnap:unsnap};
})();
