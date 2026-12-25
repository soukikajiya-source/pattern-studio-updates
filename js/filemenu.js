/* 型紙ファイルのメニュー：ホームのカード・Google ドライブの一覧・上のタブで、右クリック／長押し／「⋯」「▾」を押すと出る */
(()=>{const A=()=>window.__ps.app,toast=m=>window.__ps.toast?window.__ps.toast(m):0;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* 名前を変える窓（Enter で決定、Esc で取り消し） */
function askName(cur,cb){document.querySelector('.rndlg')?.remove();const d=document.createElement('div');d.className='dlg rndlg';
  d.innerHTML=`<form style="width:min(400px,92vw)"><h3>名前を変更</h3><div class="row"><input id="rn-n" type="text" value="${esc(cur)}" aria-label="名前" maxlength="80" autocomplete="off" style="flex:1"></div><div class="btns" style="justify-content:flex-end"><button type="button" class="btn" data-x>キャンセル</button><button class="btn primary">変更</button></div></form>`;
  document.body.appendChild(d);const i=d.querySelector('input');i.focus();i.select();
  d.addEventListener('click',e=>{if(e.target.closest('[data-x]'))d.remove()});d.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')d.remove()});
  d.querySelector('form').onsubmit=e=>{e.preventDefault();const v=i.value.trim();d.remove();if(v&&v!==cur)cb(v)}}
/* 押した所がどの型紙か */
function targetOf(el){if(!el||!el.closest)return null;const c=el.closest('#home .hcard[data-open]');if(c)return{k:'home',id:c.dataset.open,el:c};
  const t=el.closest('#doctabs [data-tab]');if(t)return{k:'tab',id:t.dataset.tab,el:t};
  const g=el.closest('#gdlist tr[data-gdrow]');if(g){const f=PS.gdrive._GD.files.find(x=>x.id===g.dataset.gdrow);if(f)return{k:'drive',f,id:(f.appProperties||{}).psId,el:g}}return null}
const nameOf=T=>T.k==='drive'?T.f.name.replace(/\.pspattern$/,''):A().fileName(T.id);
/* ドライブの一覧だけにある型紙は、先にこの端末へ取り込む */
const localId=async T=>T.k==='drive'?PS.gdrive.ensureLocal(T.f):T.id;
const run=async f=>{try{await f()}catch(e){if(e.message!=='auth')toast('できませんでした：'+e.message)}};
const push=()=>{const g=PS.gdrive;if(g&&g.active())g.pushOne()};
const rename=T=>askName(nameOf(T),v=>run(async()=>{const id=await localId(T);if(!id)return;const n=await A().renameFile(id,v);toast(`名前を「${n}」にしました`);push()}));
const dup=T=>run(async()=>{const id=await localId(T);if(!id)return;const c=await A().dupFile(id);toast(c?`「${c.name}」を作りました（ホームの一覧にあります）`:'パーツがまだないので複製できません');if(c)push()});
function open(T,x,y){const cur=T.id===A().docId;
  const items=T.k==='tab'?[['ren','名前を変更…'],['dup','複製'],0,['close','タブを閉じる']]
    :T.k==='drive'?[['open','開く'],['ren','名前を変更…'],['dup','複製'],0,['share','共有…']]
    :[['open','開く'],['ren','名前を変更…'],['dup','複製'],...(cur?[]:[0,['del','一覧から消す']])];
  PS.layers.popMenu(items,x,y,false,c=>{if(c==='ren')rename(T);else if(c==='dup')dup(T);else if(c==='close')A().closeTab(T.id);else if(c==='share')PS.gdrive.shareDlg(T.f);
    else if(c==='open')T.k==='drive'?PS.gdrive.openFromDrive(T.f):A().openRecent(T.id);else if(c==='del'){A().rcDel(T.id);A().homePanel()}})}
document.addEventListener('contextmenu',e=>{const T=targetOf(e.target);if(!T)return;e.preventDefault();e.stopPropagation();open(T,e.clientX,e.clientY)},true);
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-fmenu]');if(!b)return;const T=targetOf(b);if(!T)return;e.preventDefault();e.stopPropagation();const r=b.getBoundingClientRect();open(T,r.left,r.bottom+4)},true);
document.addEventListener('dblclick',e=>{if(e.target.closest&&e.target.closest('#doctabs .dtn')){const T=targetOf(e.target);if(T)rename(T)}});
/* 長押し（iPad の Safari は contextmenu が出ないので自分で数える）。離したときのクリックで型紙が開かないように止める */
let lp=null,eat=false;const stop=()=>{if(lp){clearTimeout(lp.t);lp=null}};
window.addEventListener('pointerdown',e=>{eat=false;stop();if(e.pointerType==='mouse'||!e.isPrimary||e.target.closest&&e.target.closest('[data-fmenu],[data-del],[data-tx]'))return;const T=targetOf(e.target);if(!T)return;
  const x=e.clientX,y=e.clientY;lp={x,y,t:setTimeout(()=>{lp=null;eat=true;open(T,x,y)},520)}},true);
window.addEventListener('pointermove',e=>{if(lp&&Math.hypot(e.clientX-lp.x,e.clientY-lp.y)>10)stop()},true);
for(const k of['pointerup','pointercancel'])window.addEventListener(k,stop,true);
window.addEventListener('click',e=>{if(eat){eat=false;e.preventDefault();e.stopImmediatePropagation()}},true);
})();
