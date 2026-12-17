/* プラグイン（イラレの「ファイル → スクリプト」と同じ）と、ヘルプの「更新を確認する」「ライセンス表示」
   ・プラグインは自分で選んだ .js ファイル。アプリの中に保存して、起動のたびに読み込む（オン／オフ・削除は「プラグインの管理…」）
   ・書き方：先頭に // @name 名前 を書き、ps.addMenu('メニューの名前', () => { ... }) でメニューに出す */
(()=>{const X=()=>window.__ps||{},A=()=>X().app,toast=m=>X().toast&&X().toast(m),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KEY='ps2.plugins';
const all=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'[]')}catch(e){return[]}};
const put=L=>{try{localStorage.setItem(KEY,JSON.stringify(L));return true}catch(e){toast('プラグインを保存できませんでした（大きすぎます）');return false}};
const meta=(code,fname)=>{const g=k=>{const m=code.match(new RegExp('@'+k+'\\s+(.+)'));return m?m[1].trim():''};return{name:g('name')||String(fname||'プラグイン').replace(/\.js$/i,''),ver:g('version'),desc:g('description')}};
/* メニュー（ファイル → スクリプト ▶）の中身。menu.js が同じ配列を見ている */
const SCR=PS.menuScripts||(PS.menuScripts=[]);const ITEMS=[];const HOOK={select:[],change:[]};
const refreshMenu=()=>{SCR.length=0;for(const it of ITEMS)SCR.push([it.label,it.run]);if(ITEMS.length)SCR.push(0);SCR.push(['その他のスクリプト…（1回だけ実行）',runOnce],['プラグインの管理…',dlg])};
const api=p=>({app:A(),PS,toast,
  addMenu:(label,fn)=>{ITEMS.push({pid:p.id,label:String(label),run:()=>{try{fn()}catch(e){console.error(e);toast(`「${p.name}」でエラー：${e.message}`)}}});refreshMenu()},
  on:(ev,fn)=>{if(HOOK[ev])HOOK[ev].push({pid:p.id,fn})},
  apply:fn=>A().apply(fn),pieces:()=>A().st.pieces,selection:()=>A().sel});
/* 文字列からの実行（eval）は安全のため使えないので、プラグインのコードを Blob の script として読み込む */
const run=p=>{const R=window.__psPlug||(window.__psPlug={});const key='k'+Math.random().toString(36).slice(2);R[key]=api(p);
  const src=`(function(ps){try{\n${p.code}\n}catch(e){console.error(e);ps.toast('プラグイン「'+${JSON.stringify(p.name)}+'」でエラー：'+e.message)}})(window.__psPlug[${JSON.stringify(key)}]);`;
  const u=URL.createObjectURL(new Blob([src],{type:'text/javascript'})),sc=document.createElement('script');sc.src=u;sc.onload=()=>{URL.revokeObjectURL(u);sc.remove()};sc.onerror=()=>{URL.revokeObjectURL(u);sc.remove();toast(`プラグイン「${p.name}」を読み込めませんでした`)};document.head.appendChild(sc);return true};
const unload=id=>{for(let i=ITEMS.length-1;i>=0;i--)if(ITEMS[i].pid===id)ITEMS.splice(i,1);for(const k in HOOK)HOOK[k]=HOOK[k].filter(h=>h.pid!==id);refreshMenu()};
const pickJS=()=>new Promise(res=>{const i=document.createElement('input');i.type='file';i.accept='.js,.jsx,text/javascript';i.onchange=async()=>{const f=i.files[0];if(!f)return res(null);res({name:f.name,code:await f.text()})};i.click()});
async function runOnce(){const f=await pickJS();if(!f)return;run({id:'once',name:meta(f.code,f.name).name,code:f.code})}
async function add(){const f=await pickJS();if(!f)return;const m=meta(f.code,f.name),L=all().filter(p=>p.name!==m.name);const p={id:'pl'+Date.now().toString(36),...m,code:f.code,on:true};L.push(p);if(!put(L))return;run(p);toast(`プラグイン「${p.name}」を入れました`);return p}
function dlg(){document.querySelectorAll('.pldlg').forEach(x=>x.remove());const d=document.createElement('div');d.className='dlg pldlg';
  const draw=()=>{const L=all();d.innerHTML=`<form style="width:min(520px,94vw)"><h3>プラグインの管理</h3>
    <p class="note">イラレのスクリプトと同じように、自分で用意した .js ファイルで機能を足せます。入れたプラグインは「ファイル → スクリプト」に出ます。<b>信頼できる人が作ったファイルだけ入れてください</b>（型紙を書き換えられます）。</p>
    <div style="max-height:40vh;overflow:auto;margin:6px 0">${L.length?L.map(p=>`<div class="hsi"><label style="flex:1;display:flex;gap:8px;align-items:center"><input type="checkbox" data-pon="${p.id}"${p.on!==false?' checked':''}><span><b>${esc(p.name)}</b>${p.ver?` <small>v${esc(p.ver)}</small>`:''}${p.desc?`<br><small>${esc(p.desc)}</small>`:''}</span></label><button type="button" class="lyb" data-pdel="${p.id}" title="削除">×</button></div>`).join(''):'<p class="note">まだ入っていません。</p>'}</div>
    <div class="btns" style="justify-content:space-between"><span><button type="button" class="btn" data-padd>プラグインを追加（.js）…</button> <button type="button" class="btn" data-psmp>見本を書き出す</button></span><button type="button" class="btn primary" data-x>閉じる</button></div></form>`};
  draw();document.body.appendChild(d);d.addEventListener('submit',e=>e.preventDefault());
  d.addEventListener('change',e=>{const c=e.target.closest('[data-pon]');if(!c)return;const L=all(),p=L.find(q=>q.id===c.dataset.pon);if(!p)return;p.on=c.checked;put(L);if(p.on)run(p);else unload(p.id);toast(p.on?`「${p.name}」をオンにしました`:`「${p.name}」をオフにしました`)});
  d.addEventListener('click',async e=>{const t=e.target;if(t.closest('[data-x]')){d.remove();return}
    if(t.closest('[data-padd]')){await add();draw();return}
    const x=t.closest('[data-pdel]');if(x){unload(x.dataset.pdel);put(all().filter(p=>p.id!==x.dataset.pdel));draw();return}
    if(t.closest('[data-psmp]')){const code=`// @name パーツの数を数える\n// @version 1.0\n// @description 見本のプラグイン。ファイル → スクリプト に「パーツの数を数える」が出ます\nps.addMenu('パーツの数を数える', () => {\n  const n = ps.pieces().filter(p => p.kind !== 'line').length;\n  ps.toast('パーツは ' + n + ' 枚です');\n});\n// 選ぶたびに呼ばれる： ps.on('select', sel => { ... });\n// 型紙を変える（取り消しできる）： ps.apply(() => { ps.pieces()[0].name = '前身頃'; return true; });\n`;const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));a.download='sample-plugin.js';document.body.appendChild(a);a.click();a.remove()}});
  d.addEventListener('keydown',e=>{if(e.key==='Escape')d.remove()})}
/* 起動時：オンのプラグインを読み込む。選択が変わったら select フックを呼ぶ */
const boot=()=>{const ap=A();if(!ap||!ap.select){setTimeout(boot,300);return}refreshMenu();for(const p of all())if(p.on!==false)run(p);
  const sel=ap.select;ap.select=s=>{sel(s);for(const h of HOOK.select)try{h.fn(s)}catch(e){console.warn(e)}}};
setTimeout(boot,500);

/* ---------- ヘルプ：更新を確認する ---------- */
const URL_M='https://raw.githubusercontent.com/soukikajiya-source/pattern-studio-updates/main/manifest.json';
const cur=()=>(PS.changes&&PS.changes.done&&PS.changes.done[0]&&PS.changes.done[0].v)||'0';
const newer=(a,b)=>{const x=String(a).split('.').map(Number),y=String(b).split('.').map(Number);for(let i=0;i<Math.max(x.length,y.length);i++){if((x[i]||0)!==(y[i]||0))return(x[i]||0)>(y[i]||0)}return false};
async function checkUpdate(){toast('更新を確認しています…');let m=null;try{const r=await fetch(URL_M+'?t='+Date.now(),{cache:'no-store'});if(r.ok)m=await r.json()}catch(e){}
  if(!m){toast('更新を確認できませんでした（インターネットにつながっているか確かめてください）');return}
  if(!newer(m.version,cur())){toast(`最新の版です（${cur()}）`);return}
  const d=document.createElement('div');d.className='dlg';d.innerHTML=`<form style="width:min(420px,92vw)"><h3>新しい版があります</h3><p>今の版：${esc(cur())}　→　新しい版：<b>${esc(m.version)}</b></p>${m.notes?`<p class="note">${esc(m.notes)}</p>`:''}<div class="btns" style="justify-content:flex-end"><button type="button" class="btn" data-x>あとで</button><button type="button" class="btn primary" data-go>今すぐ更新</button></div></form>`;document.body.appendChild(d);d.addEventListener('submit',e=>e.preventDefault());
  d.onclick=e=>{if(e.target.closest('[data-x]'))d.remove();if(e.target.closest('[data-go]')){d.remove();try{X().store.set('st',A().st)}catch(er){}if(window.desktop&&window.desktop.applyUpdate)window.desktop.applyUpdate();else location.reload()}}}

/* ---------- ヘルプ：ライセンス表示 ---------- */
function licenses(){const L=[['three.js（3D の表示）','MIT License','Copyright 2010-2022 Three.js Authors'],['OrbitControls（3D のカメラ操作）','MIT License','Copyright 2010-2022 Three.js Authors'],['MakeHuman（人体のメッシュ・形・UV・肌の画像）','CC0 1.0（パブリックドメイン）','makehuman.org / makehumancommunity']];
  const d=document.createElement('div');d.className='dlg';d.innerHTML=`<form style="width:min(560px,94vw)"><h3>ライセンス表示</h3><p>Pattern Studio ${esc(cur())}</p><p class="note">このアプリは次のソフトウェア・素材を使っています。</p>
    ${L.map(([n,l,c])=>`<div style="margin:8px 0"><b>${esc(n)}</b><br><small>${esc(l)}　${esc(c)}</small></div>`).join('')}
    <details><summary>MIT License の全文</summary><pre style="white-space:pre-wrap;font-size:11px;max-height:30vh;overflow:auto">Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.</pre></details>
    <div class="btns" style="justify-content:flex-end"><button type="button" class="btn primary" data-x>閉じる</button></div></form>`;document.body.appendChild(d);d.addEventListener('submit',e=>e.preventDefault());d.onclick=e=>{if(e.target.closest('[data-x]'))d.remove()};d.addEventListener('keydown',e=>{if(e.key==='Escape')d.remove()})}

/* onsubmit="return false" は CSP で動かない（Enter でページが読み直されてしまう）ので、ここでまとめて止める */
document.addEventListener('submit',e=>{if(e.target&&e.target.getAttribute&&e.target.getAttribute('onsubmit'))e.preventDefault()},true);
PS.plugins={all,add,dlg,runOnce,checkUpdate,licenses,_items:ITEMS};
refreshMenu();
})();
