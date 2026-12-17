/* iPad（タッチの画面）向けのレイアウト：
   ・上のメニューバーを左の縦バーへ（指で押しやすい大きさ）。右上はiPadのコントロールセンターと重なるのでボタンを置かない
   ・「2Dだけ／2D＋3D／3Dだけ」を左のバーのボタンで切り替え（パソコンと同じ。下へスクロールして3Dを見る並びはやめる）
   head で読み込み、<html> に .tab を付けてから画面を作る（最初の表示からiPadの並びにするため） */
(()=>{
const H=document.documentElement;
const q=new URLSearchParams(location.search).get('tab');
const ipad=/iPad/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const coarse=window.matchMedia&&matchMedia('(pointer:coarse)').matches;
let on=q==='1'||(q!=='0'&&(ipad||coarse));
try{const s=localStorage.getItem('ps.tabUI');if(q==null&&s!=null)on=s==='1'}catch(e){}
if(!on)return;
H.classList.add('tab');

const css=document.createElement('style');css.id='tabcss';css.textContent=`
html.tab{--rail:84px;--tabtop:calc(env(safe-area-inset-top,0px) + 6px)}
html.tab body{overflow:hidden!important}
/* 左の縦バー */
html.tab header.top{position:fixed;left:0;top:0;bottom:0;width:var(--rail);height:auto!important;flex-direction:column;align-items:stretch;justify-content:flex-start;gap:6px!important;padding:calc(var(--tabtop) + 4px) 6px calc(env(safe-area-inset-bottom,0px) + 10px)!important;overflow-x:hidden;overflow-y:auto;-webkit-overflow-scrolling:touch;border-bottom:0!important;border-right:1px solid var(--line);z-index:40}
html.tab header.top>*{flex:none;margin:0!important}
html.tab header.top .sp{flex:1 1 0;min-height:4px}
html.tab header.top .brand{justify-content:center;font-size:0!important;padding:2px 0 4px}
html.tab header.top .brand b{display:none}
html.tab header.top .brand .bmark{width:34px;height:34px;margin:0}
html.tab #mbar{display:none!important}
html.tab header.top .tabs{flex-direction:column;gap:3px;padding:3px}
html.tab header.top .tabs a{padding:0 2px!important;min-height:44px;display:flex;align-items:center;justify-content:center;text-align:center;font-size:13px!important;border-radius:6px!important}
html.tab header.top .btn{width:100%;height:auto!important;min-height:44px;padding:4px 2px!important;white-space:normal;line-height:1.15;font-size:12px!important;border-radius:8px!important;text-align:center}
html.tab header.top #undo,html.tab header.top #redo{font-size:18px!important}
html.tab .rrow{display:flex;gap:4px}html.tab .rrow>.btn{flex:1 1 0;min-width:0}
html.tab .rlab{font-size:10px;color:var(--mute);text-align:center;margin:4px 0 -2px!important}
html.tab .rmode{display:flex;flex-direction:column;gap:3px;padding:3px;border:1px solid var(--line);border-radius:10px;background:var(--pane2)}
html.tab .rmode .btn{border:0;background:none;min-height:42px}
html.tab .rmode .btn.on{background:var(--sel)!important;color:#111!important;font-weight:700}
html.tab .rmode svg{width:26px;height:18px;display:block;margin:0 auto 2px;fill:none;stroke:currentColor;stroke-width:1.6}
html.tab body:not(.wkpg) .rmode,html.tab body:not(.wkpg) .rlab.m{display:none}
html.tab body.isHome .rmode,html.tab body.isHome .rlab,html.tab body.isHome #tabMenu{display:none!important}
html.tab body.isHome header.top>#tabMenu{display:none!important}
/* 右側の作業場所：上は少しあけて（ステータスバー・コントロールセンターの所）、縦スクロールはしない */
html.tab .page{margin-left:var(--rail);margin-top:var(--tabtop);height:calc(100% - var(--tabtop))!important}
html.tab #pg-work{grid-template-columns:minmax(0,var(--l,50%)) 9px minmax(0,1fr)!important}
html.tab #pg-work.only3{grid-template-columns:minmax(0,1fr) 0 0!important}
html.tab #pg-work.only2{grid-template-columns:0 0 minmax(0,1fr)!important}
html.tab #pg-work.only2:not(.mini3)>.v3{display:none}
html.tab #pg-work .v3,html.tab #pg-work .v2,html.tab #avstage{height:auto!important}
html.tab #max2,html.tab #max3{display:none!important}
html.tab .tmod{left:calc(var(--rail) + 54px)!important}
/* メニュー（ファイル・編集…）は左のバーから右へ開く */
html.tab .mdrop{max-height:calc(100vh - 24px);overflow-y:auto;-webkit-overflow-scrolling:touch}
html.tab .mdrop button{min-height:40px}
`;
(document.head||H).appendChild(css);

const $=s=>document.querySelector(s);
const MODES=[['2d','2Dだけ','<svg viewBox="0 0 26 18"><rect x="1" y="1" width="24" height="16" rx="2"/><path d="M5 13l4-7 4 5 3-3 5 5"/></svg>'],
 ['both','並べる','<svg viewBox="0 0 26 18"><rect x="1" y="1" width="24" height="16" rx="2"/><path d="M13 1v16"/></svg>'],
 ['3d','3Dだけ','<svg viewBox="0 0 26 18"><rect x="1" y="1" width="24" height="16" rx="2"/><circle cx="13" cy="6" r="2.2"/><path d="M13 8.5v5M10 10.5h6"/></svg>']];
const app=()=>window.__ps&&window.__ps.app;

function build(){const top=$('header.top');if(!top||$('#tabMenu'))return;
  /* メニュー：ファイル・編集…を1つのボタンにまとめる */
  const mb=document.createElement('button');mb.className='btn';mb.id='tabMenu';mb.type='button';mb.innerHTML='☰<br>メニュー';mb.title='ファイル・編集・表示などのメニュー';
  const brand=$('#brand');(brand||top.firstChild)?(brand?brand.after(mb):top.prepend(mb)):top.appendChild(mb);
  let list=null;const closeList=()=>{list&&list.remove();list=null};
  const place=(el,r)=>{const h=el.offsetHeight;el.style.left=(r.right+6)+'px';el.style.top=Math.max(8,Math.min(innerHeight-h-8,r.top))+'px'};
  mb.addEventListener('click',e=>{e.stopPropagation();if(list){closeList();return}document.querySelector('.mdrop')?.remove();
    const bs=[...document.querySelectorAll('#mbar .mb')];if(!bs.length)return;
    list=document.createElement('div');list.className='mdrop tabml';list.innerHTML=bs.map((b,i)=>`<button data-i="${i}"><span>${b.textContent}</span><kbd>›</kbd></button>`).join('');document.body.appendChild(list);place(list,mb.getBoundingClientRect());
    list.addEventListener('click',ev=>{const t=ev.target.closest('[data-i]');if(!t)return;const r=t.getBoundingClientRect();closeList();const b=bs[+t.dataset.i];b.click();const d=[...document.querySelectorAll('.mdrop')].pop();if(d)place(d,{right:r.left-6,top:r.top})})});
  document.addEventListener('pointerdown',e=>{if(list&&!e.target.closest('.tabml')&&e.target!==mb&&!mb.contains(e.target))closeList()},true);
  /* 型紙・アバター・仕様書・設定の下に、2D／並べる／3D */
  const tabs=top.querySelector('.tabs');
  const lab=document.createElement('div');lab.className='rlab m';lab.textContent='表示';
  const seg=document.createElement('div');seg.className='rmode';seg.id='tabMode';seg.setAttribute('role','group');seg.setAttribute('aria-label','2Dと3Dの表示');
  seg.innerHTML=MODES.map(([m,l,i])=>`<button class="btn" type="button" data-lm="${m}" title="${l}">${i}${l}</button>`).join('');
  (tabs?tabs:mb).after(lab);lab.after(seg);
  seg.addEventListener('click',e=>{const b=e.target.closest('[data-lm]');if(!b)return;const a=app();if(!a||!a.setLayout)return;if(!$('#pg-work').classList.contains('on'))location.hash='#work';a.setLayout(b.dataset.lm)});
  /* 元に戻す・やり直すは横に2つ */
  const u=$('#undo'),r=$('#redo');if(u&&r){const row=document.createElement('div');row.className='rrow';u.before(row);row.append(u,r)}
  sync();syncPage()}
function sync(m){const a=app();m=m||(a&&a.layoutMode&&a.layoutMode())||'both';document.querySelectorAll('#tabMode [data-lm]').forEach(b=>{const o=b.dataset.lm===m;b.classList.toggle('on',o);b.setAttribute('aria-pressed',o)})}
function syncPage(){const w=$('#pg-work');document.body.classList.toggle('wkpg',!!(w&&w.classList.contains('on')))}
document.addEventListener('pslayout',e=>sync(e.detail));
addEventListener('hashchange',()=>setTimeout(syncPage,0));
const start=()=>{build();const w=$('#pg-work');if(w)new MutationObserver(syncPage).observe(w,{attributes:true,attributeFilter:['class']});
  /* 画面の向きを変えた時も描き直す */addEventListener('orientationchange',()=>setTimeout(()=>{const a=app();a&&a.relayout&&a.relayout()},300))};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(start,0));else setTimeout(start,0);
})();
