/* iPad などのタッチ操作：
   ・2Dは2本指でつまんで拡大・縮小、2本指でずらして移動
   ・2D／3Dとも、長押しで右クリックメニュー
   ・画面の Shift・Option・⌘ ボタン（押している間ではなく、タップでオン／オフ。もう一度タップで解除）。ドラッグで好きな所へ動かせる
   ・数値の欄は、計算式（＋ − × ÷）が打てる専用の数字キーを出す
   ・3D画面の表示ボタンの列は左に置いて、再生バーと重ならないようにする */
(()=>{const isTouch=('ontouchstart' in window)||navigator.maxTouchPoints>0;if(!isTouch)return;
  /* 画面ごとの拡大を止める（つまんで拡大は型紙だけに効かせる） */{const m=document.querySelector('meta[name=viewport]');if(m)m.setAttribute('content','width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover')}
  const app=()=>window.PS&&PS.app;
  /* ---------- 修飾キー（Shift・Option・⌘）：オンの間はクリックやキーに付けて渡す ---------- */
  const MOD={shiftKey:false,altKey:false,metaKey:false};
  const patch=e=>{for(const k in MOD)if(MOD[k]&&!e[k])try{Object.defineProperty(e,k,{get:()=>true})}catch(_){}if(MOD.metaKey&&!e.ctrlKey)try{Object.defineProperty(e,'ctrlKey',{get:()=>true})}catch(_){}};
  for(const t of ['pointerdown','pointermove','pointerup','click','dblclick','keydown','keyup','wheel'])window.addEventListener(t,e=>{if(e.target&&e.target.closest&&e.target.closest('.tmod'))return;patch(e)},true);
  const bar=document.createElement('div');bar.className='tmod';bar.setAttribute('role','toolbar');bar.setAttribute('aria-label','修飾キー');
  bar.innerHTML=`<span class="tgrip" title="ドラッグで動かす・2回タップで元の場所へ"></span><button data-m="shiftKey" title="Shift（タップでオン／オフ）">⇧</button><button data-m="altKey" title="Option（複製など）">⌥</button><button data-m="metaKey" title="⌘（コマンド）">⌘</button><span class="tsep"></span><button data-k="Backspace" title="削除">⌫</button><button data-k="Escape" title="やめる（Esc）">esc</button><button data-k="Enter" title="決定（Enter）">⏎</button>`;
  const send=key=>{const t=document.activeElement&&document.activeElement!==document.body?document.activeElement:document.body;t.dispatchEvent(new KeyboardEvent('keydown',{key,code:key,bubbles:true,cancelable:true}));t.dispatchEvent(new KeyboardEvent('keyup',{key,code:key,bubbles:true}))};
  /* 数字キーを出している欄では、⌫ と ⏎ をその欄に効かせる */const sendKey=k=>{if(kpIn()&&(k==='Backspace'||k==='Enter')){k==='Enter'?kpDone():kpType('del');return}send(k)};
  /* 浮いたパネルをドラッグで動かす（ボタンの上からでも、少し動かせば移動になる）。場所は覚えておき、画面の外へは出さない */
  const SAFE=8,ST={get:k=>{try{return JSON.parse(localStorage.getItem('ps2.'+k))}catch(_){return null}},set:(k,v)=>{try{v?localStorage.setItem('ps2.'+k,JSON.stringify(v)):localStorage.removeItem('ps2.'+k)}catch(_){}}};
  const inset=()=>{const c=getComputedStyle(document.body),n=v=>parseFloat(v)||0;return{t:n(c.paddingTop),r:n(c.paddingRight),b:n(c.paddingBottom),l:n(c.paddingLeft)}};
  const putAt=(el,x,y)=>{const i=inset();el.style.left=Math.max(i.l+SAFE,Math.min(innerWidth-i.r-SAFE-el.offsetWidth,x))+'px';el.style.top=Math.max(i.t+SAFE,Math.min(innerHeight-i.b-SAFE-el.offsetHeight,y))+'px';el.style.right=el.style.bottom='auto'};
  const dragger=(el,key,onMoved)=>{let d=null;el.addEventListener('pointerdown',e=>{if(d)return;el._moved=0;const r=el.getBoundingClientRect();d={id:e.pointerId,x:e.clientX,y:e.clientY,dx:e.clientX-r.left,dy:e.clientY-r.top,on:false}});
    addEventListener('pointermove',e=>{if(!d||e.pointerId!==d.id)return;if(!d.on&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<8)return;d.on=true;el.classList.add('drag');putAt(el,e.clientX-d.dx,e.clientY-d.dy)},true);
    const end=e=>{if(!d||e.pointerId!==d.id)return;const on=d.on;d=null;el.classList.remove('drag');if(on){el._moved=performance.now();const r=el.getBoundingClientRect();ST.set(key,{x:Math.round(r.left),y:Math.round(r.top)});onMoved&&onMoved()}};addEventListener('pointerup',end,true);addEventListener('pointercancel',end,true)};
  const justMoved=el=>!!el._moved&&performance.now()-el._moved<350;
  bar.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation()});dragger(bar,'tmodPos');
  const barHome=()=>{const p=ST.get('tmodPos');if(p)putAt(bar,p.x,p.y)};let gripT=0;
  bar.addEventListener('click',e=>{if(!e.target.closest('.tgrip')||justMoved(bar))return;const n=e.timeStamp;if(n-gripT<450){ST.set('tmodPos',null);bar.style.cssText=''}gripT=n});
  bar.addEventListener('click',e=>{if(justMoved(bar)){e.stopPropagation();return}const b=e.target.closest('button');if(!b)return;e.stopPropagation();if(b.dataset.m){MOD[b.dataset.m]=!MOD[b.dataset.m];b.classList.toggle('on',MOD[b.dataset.m])}else if(b.dataset.k){sendKey(b.dataset.k);/* 一回使ったら修飾キーは外す */}});
  const css=document.createElement('style');css.textContent=`.tmod{position:fixed;left:calc(54px + env(safe-area-inset-left,0px));bottom:calc(8px + env(safe-area-inset-bottom,0px));z-index:60;display:flex;gap:6px;align-items:center;padding:6px 8px;border-radius:14px;background:rgba(28,30,34,.82);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);box-shadow:0 4px 16px rgba(0,0,0,.25);touch-action:none;user-select:none;-webkit-user-select:none}
.tmod.drag,.nkp.drag{opacity:.85}.tgrip{align-self:stretch;width:22px;margin:0 -2px 0 -4px;cursor:grab;touch-action:none;background:radial-gradient(circle,rgba(255,255,255,.6) 1.6px,transparent 2px) center/7px 7px;background-clip:content-box;padding:9px 4px}
.tmod button{min-width:44px;height:40px;border-radius:10px;border:0;background:rgba(255,255,255,.12);color:#fff;font:600 17px system-ui;padding:0 8px}.tmod button.on{background:#ff8fc6;color:#1c1c1c}.tmod .tsep{width:1px;height:26px;background:rgba(255,255,255,.25);margin:0 2px}
@media (pointer:coarse){button,.btn,select,input{min-height:32px}.pal button,.tb button{min-width:36px;min-height:36px}}
html,body{overscroll-behavior:none;-webkit-touch-callout:none}
/* 3D画面：右にあった表示ボタンの列は、道具の列のとなり（左）に2列で置く。再生バーの上までに収めて、入らないときは列の中でスクロール */
html:is(.light,:not(.light)) #tools3{max-height:var(--h3t,calc(100% - 16px))!important;overscroll-behavior:contain;scrollbar-width:none}
html:is(.light,:not(.light)) #ov3{left:50px!important;right:auto!important;top:40px!important;display:grid!important;grid-template-columns:36px 36px!important;gap:2px!important;padding:4px!important;max-height:var(--h3o,calc(100% - 110px))!important;overflow:hidden auto!important;overscroll-behavior:contain;scrollbar-width:none;touch-action:pan-y}
html:is(.light,:not(.light)) .v3.tbwide>#ov3{left:calc(var(--tw) + 12px)!important}
html:is(.light,:not(.light)) #ov3>.btn,html:is(.light,:not(.light)) #ov3 .seg>.btn{width:36px!important;height:36px!important}
html:is(.light,:not(.light)) #ov3 .gsw{grid-column:1/-1;display:grid!important;grid-template-columns:36px 36px;flex-direction:row!important}
html:is(.light,:not(.light)) #ov3 #v3mode{grid-column:1/-1;width:100%!important;height:30px!important;min-height:0!important;font-size:11px!important;color:inherit}
html:is(.light,:not(.light)) #ov3>.foldb{grid-column:1/-1;width:100%!important;height:24px!important;min-height:0!important;transform:none!important}
html:is(.light,:not(.light)) #ov3.isfold{display:block!important;width:36px!important;overflow:hidden!important}html:is(.light,:not(.light)) #ov3.isfold>*:not(.foldb){display:none!important}html:is(.light,:not(.light)) #ov3.isfold>.foldb{height:32px!important}
.pen3bar button{min-height:40px;padding:0 9px;font-size:13.5px}
.nkp{position:fixed;z-index:9000;display:none;width:300px;padding:8px;border-radius:16px;background:rgba(28,30,34,.94);color:#fff;box-shadow:0 8px 28px rgba(0,0,0,.35);touch-action:none;user-select:none;-webkit-user-select:none;font-family:system-ui}.nkp.on{display:block}
.nkp .nkv{display:flex;align-items:center;gap:8px;height:30px;padding:0 4px 6px;font-size:15px}.nkp .nkv .tgrip{padding:5px 4px;margin:0}.nkp .nkv b{flex:1;min-width:0;font-weight:500;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.nkp .nkv output{color:#ff9fd0;font-weight:700;white-space:nowrap}.nkp.bad .nkv output{color:#ffb4a8}
.nkp .kg{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}.nkp button{height:46px;min-width:0;border:0;border-radius:10px;background:rgba(255,255,255,.14);color:#fff;font:500 21px system-ui;padding:0}.nkp button.o{background:rgba(255,159,208,.28);font-weight:700}.nkp button.s{background:rgba(255,255,255,.07);font-size:16px}.nkp button.w2{grid-column:span 2}.nkp button.g{background:#ff8fc6;color:#1c1c1c;font-size:17px;font-weight:700}.nkp button.dn{filter:brightness(1.6)}`;
  /* 再生バー（幅で高さが変わる・畳める）の上端に合わせて、左の2つの列の高さを決める */
  const fit3=()=>{const v=document.getElementById('v3');if(!v)return;const up=()=>{const R=v.getBoundingClientRect();if(!R.height)return;let y=R.bottom-8;for(const s of ['#vw3 .vwb','#vw3f']){const e=v.querySelector(s),r=e&&e.getBoundingClientRect();if(r&&r.height&&(s==='#vw3f'?r.left<R.left+44:1))y=Math.min(y,r.top-6)}
      const h=t=>Math.max(80,Math.round(y-R.top-t))+'px';v.style.setProperty('--h3t',h(8));v.style.setProperty('--h3o',h(40))};
    const ro=new ResizeObserver(up),vw=document.getElementById('vw3');ro.observe(v);if(vw){ro.observe(vw);new MutationObserver(up).observe(vw,{childList:true,attributes:true,attributeFilter:['class']})}new MutationObserver(up).observe(v,{childList:true});up()};

  /* ---------- 数値の欄の数字キー（iPad の数字キーボードには ＋ − × ÷ がないので、専用のキーを出す） ----------
     欄に入った直後に数字を打つと置きかえ、＋ − × ÷ を打つと今の値に続けて計算（50 → 50+5）。決定・⏎・ほかの所をタップで確定。
     「あ」でふつうのキーボードに切り替え（単位 mm・cm などを打つとき）。外付けキーボードはそのまま使える */
  const kp=document.createElement('div');kp.className='nkp';kp.setAttribute('role','group');kp.setAttribute('aria-label','数字キー');let kpEl=null,kpFresh=false,kpKey='',kpV0='',kpAbc=false;
  kp.innerHTML='<div class="nkv"><span class="tgrip"></span><b></b><output></output></div><div class="kg">'+[['7'],['8'],['9'],['÷','o'],['del','s','⌫'],['4'],['5'],['6'],['×','o'],['clr','s','C'],['1'],['2'],['3'],['-','o','−'],['(','s'],['0'],['.'],['neg','s','＋/−'],['+','o'],[')','s'],['abc','s','あ'],['next','s w2','次の欄へ'],['ok','g w2','決定']].map(([k,c,t])=>`<button type="button" data-n="${k}" class="${c||''}">${t||k}</button>`).join('')+'</div>';
  const kpOK=t=>{if(!t||t.tagName!=='INPUT'||t.readOnly||t.disabled||!/^(text|number)$/.test(t.type)||!matchMedia('(pointer:coarse)').matches)return false;return!!(t.type==='number'||t.dataset.num||t.dataset.u||t.dataset.kp||/^(decimal|numeric)$/.test(t.inputMode))};
  const kpIn=()=>kpEl&&kpEl.isConnected&&document.activeElement===kpEl?kpEl:null;
  const kpMute=t=>{if(kpOK(t)&&!kpAbc){t.dataset.kp='1';t.inputMode='none'}};
  const kpShow=()=>{const t=kpEl;if(!t)return;kp.querySelector('b').textContent=t.value;let r='';kp.classList.remove('bad');if(/[\d.)a-z"]\s*[-+*/×÷]|[(×÷]|^\s*[+*/]/i.test(t.value)){const v=PS.exprPeek&&PS.exprPeek(t);if(v!=null)r='= '+v}kp.querySelector('output').textContent=r};
  /* 場所：動かしてあればそこ。欄が隠れてしまうときは、欄の左 → 右 → 下 → 上の空いている所 */
  const kpPlace=()=>{const r=kpEl.getBoundingClientRect(),w=kp.offsetWidth,h=kp.offsetHeight,p=ST.get('nkpPos'),hid=()=>{const k=kp.getBoundingClientRect();return k.left<r.right+4&&k.right>r.left-4&&k.top<r.bottom+4&&k.bottom>r.top-4};
    for(const [x,y] of [p&&[p.x,p.y],[r.left-w-14,r.top-60],[r.right+14,r.top-60],[r.left,r.bottom+10],[r.left,r.top-h-10]].filter(Boolean)){putAt(kp,x,y);if(!hid())return}};
  const kpClose=()=>{kpEl=null;kp.classList.remove('on')};
  const kpOpen=t=>{const key=t.dataset.k||t.id||t.name||'',same=kpEl&&kpEl!==t&&key&&key===kpKey&&!kpEl.isConnected;kpEl=t;kpKey=key;if(!same){kpFresh=true;kpV0=t.value}kp.classList.add('on');if(!same){kpPlace();/* 置きかえになることが見て分かるように、数字を選んだ状態にする */setTimeout(()=>{if(kpEl===t&&kpFresh&&document.activeElement===t)try{t.select()}catch(_){}},60)}kpShow()};
  const kpType=k=>{const t=kpIn();if(!t)return;const sel=(a,b)=>{try{t.setSelectionRange(a,b)}catch(_){}},ins=s=>{/* 打った字として入れる（元に戻す・確定の合図がふつうの入力と同じになる） */let ok=false;try{ok=s?document.execCommand('insertText',false,s):document.execCommand('delete')}catch(_){}if(!ok){t.setRangeText(s,t.selectionStart,t.selectionEnd,'end');t.dataset.typed='1';t.dispatchEvent(new Event('input',{bubbles:true}))}};
    const n=t.value.length;if(k==='clr'){sel(0,n);if(n)ins('')}
    else if(k==='neg'){const v=t.value.trim();sel(0,n);ins(/^-[\d.]+\s*[a-z"°%]*$/i.test(v)?v.slice(1):/^-\((.*)\)$/.test(v)?v.slice(2,-1):/^[\d.]*\s*[a-z"°%]*$/i.test(v)?'-'+v:'-('+v+')')}
    else if(k==='del'){if(kpFresh)sel(0,n);else if(t.selectionStart===t.selectionEnd)sel(Math.max(0,t.selectionStart-1),t.selectionEnd);if(t.selectionStart!==t.selectionEnd)ins('')}
    else{if(kpFresh){if(/[-+×÷]/.test(k)&&t.value.trim())sel(n,n);else sel(0,n)}ins(k)}
    kpFresh=false;kpShow()};
  /* 確定。式が途中（50+）なら最後の記号を取ってから。計算できない式はそのまま残して知らせる */
  const kpCommit=()=>{const t=kpIn();if(!t)return true;const v=t.value.replace(/[-+*/×÷(\s]+$/,'');if(v!==t.value&&v){t.value=v;t.dataset.typed='1'}
    if(/[-+*/×÷()]/.test(v.replace(/^\s*-/,''))&&PS.exprPeek&&PS.exprPeek(t)==null){kp.classList.add('bad');kp.querySelector('output').textContent='式を確かめてください';return false}
    const v0=kpV0;let ch=false;const on=()=>{ch=true};t.addEventListener('change',on);kpClose();t.blur();t.removeEventListener('change',on);if(!ch&&t.value!==v0)t.dispatchEvent(new Event('change',{bubbles:true}));return true};
  const kpDone=()=>{const t=kpIn();if(!t)return;const f=t.closest('.dlg form');if(!kpCommit())return;/* ダイアログではパソコンの Enter と同じく、そのまま OK する */if(f&&f.isConnected){const b=f.querySelector('button:not([type=button]):not([disabled]),input[type=submit]');if(b)b.click()}};
  const kpNext=()=>{const t=kpIn();if(!t)return;const box=()=>t.isConnected&&t.closest('.dlg,.ctx,.cpk')||['panel','avpanel','setpanel','pn-msize'].map(i=>document.getElementById(i)).find(p=>p&&p.contains(document.activeElement))||t.closest('.cbar')||document.body,R=box(),list=()=>[...R.querySelectorAll('input')].filter(x=>kpOK(x)&&x.offsetParent&&x.tabIndex>=0),i=list().indexOf(t);if(!kpCommit())return;
    setTimeout(()=>{const x=list()[i+1];if(x){kpMute(x);x.focus();x.select&&x.select();x.scrollIntoView({block:'nearest'})}},60)};
  /* キーのタップは欄のフォーカスを取らず、ほかの部品（外を押すと閉じるメニューなど）にも渡さない */
  let kpB=null;window.addEventListener('pointerdown',e=>{const t=e.target;if(!t||!t.closest)return;if(!t.closest('.nkp')){kpMute(t);if(t===kpEl)kpFresh=false;return}e.preventDefault();kpB=t.closest('[data-n]');if(kpB)kpB.classList.add('dn')},true);
  dragger(kp,'nkpPos');for(const n of ['pointerdown','click','mousedown'])kp.addEventListener(n,e=>{e.preventDefault();e.stopPropagation()});kp.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});
  window.addEventListener('pointerup',e=>{const b=kpB;if(!b)return;kpB=null;b.classList.remove('dn');if(kp.classList.contains('drag')||justMoved(kp))return;const k=b.dataset.n;
    if(k==='ok')kpDone();else if(k==='next')kpNext();else if(k==='abc'){const t=kpIn();if(t){kpAbc=true;t.inputMode='text';kpClose();t.blur();t.focus();kpAbc=false}}else kpType(k)});
  document.addEventListener('focusin',e=>{const t=e.target;if(kpAbc||!kpOK(t)){if(t&&!kp.contains(t))kpClose();return}kpMute(t);kpOpen(t)});
  document.addEventListener('focusout',e=>{const t=e.target;if(t&&t.inputMode==='text'&&t.dataset&&t.dataset.kp&&!kpAbc)t.inputMode='none';if(t===kpEl)setTimeout(()=>{if(kpEl===t&&document.activeElement!==t)kpClose()},0)});
  document.addEventListener('input',e=>{if(e.target===kpEl){kpFresh=false;kpShow()}});document.addEventListener('keydown',e=>{if(e.isTrusted&&e.key==='Enter'&&e.target===kpEl)setTimeout(kpClose,0)});
  /* パネルが描き直されて欄ごと消えたときも片付ける */setInterval(()=>{if(kpEl&&(!kpEl.isConnected||!kpEl.offsetParent&&getComputedStyle(kpEl).position!=='fixed'))kpClose()},500);
  const add=()=>{document.head.appendChild(css);document.body.appendChild(bar);document.body.appendChild(kp);barHome();fit3()};addEventListener('resize',()=>{barHome();if(kpEl)kpPlace()});if(document.body)add();else addEventListener('DOMContentLoaded',add);

  /* ---------- 長押し → 右クリック（2D・3D 共通） ---------- */
  const LP_MS=520,LP_MOVE=10;let lp=null;const tp=new Map();
  const fireRight=(el,x,y,id)=>{try{el.dispatchEvent(new PointerEvent('pointercancel',{pointerId:id,pointerType:'touch',bubbles:true,clientX:x,clientY:y}))}catch(_){}
    const o={pointerId:1,pointerType:'mouse',isPrimary:true,bubbles:true,cancelable:true,clientX:x,clientY:y,button:2,buttons:2};el.dispatchEvent(new PointerEvent('pointerdown',o));el.dispatchEvent(new PointerEvent('pointerup',{...o,buttons:0}));
    if(navigator.vibrate)try{navigator.vibrate(10)}catch(_){}};
  /* ---------- 2Dの2本指：つまんで拡大・ずらして移動（その間は2Dのツールに指を渡さない） ---------- */
  let pinch=null,lastTap=null;
  const svgPt=(svg,x,y)=>{const E=PS.editor,r=svg.getBoundingClientRect(),v=E.view;return{x:v.x+(x-r.left)/r.width*v.w,y:v.y+(y-r.top)/r.height*v.h}};
  const onDown=(e,el)=>{if(e.pointerType!=='touch'||PS.penFeed)return;if(e.isPrimary){tp.clear();pinch=null}tp.set(e.pointerId,{x:e.clientX,y:e.clientY});
    /* 3Dペンで描いている間は、指を止めても右クリックにしない */if(el.id==='gl'&&el.dataset.tool3==='pen3')return;
    if(tp.size===1){clearTimeout(lp&&lp.t);lp={id:e.pointerId,x:e.clientX,y:e.clientY,el,t:setTimeout(()=>{if(lp&&tp.size===1){const L=lp;lp=null;fireRight(L.el,L.x,L.y,L.id)}},LP_MS)};return}
    clearTimeout(lp&&lp.t);lp=null;
    if(el.id==='svg'&&tp.size===2){/* 1本目の指で始まった操作は取り消す */const [a,b]=[...tp.entries()];try{el.dispatchEvent(new PointerEvent('pointercancel',{pointerId:a[0],pointerType:'touch',bubbles:true,clientX:a[1].x,clientY:a[1].y}))}catch(_){}
      const d0=Math.hypot(a[1].x-b[1].x,a[1].y-b[1].y)||1;pinch={ids:[a[0],b[0]],d:d0,d0,zoomOn:false,mx:(a[1].x+b[1].x)/2,my:(a[1].y+b[1].y)/2,t0:performance.now(),mv:0,n:2};e.stopImmediatePropagation();e.preventDefault()}
    else if(pinch&&tp.size===3){pinch.n=3;e.stopImmediatePropagation();e.preventDefault()}};
  /* 指の動きは1コマに1回だけ描き直す（重くならない・ガタつかない） */let raf=0;const flush=()=>{raf=0;PS.editor.render()};
  const onMove=(e,el)=>{if(e.pointerType!=='touch'||!tp.has(e.pointerId))return;tp.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(lp&&lp.id===e.pointerId&&Math.hypot(e.clientX-lp.x,e.clientY-lp.y)>LP_MOVE){clearTimeout(lp.t);lp=null}
    if(pinch&&el.id==='svg'&&tp.size>=2){e.stopImmediatePropagation();e.preventDefault();const a=tp.get(pinch.ids[0]),b=tp.get(pinch.ids[1]);if(!a||!b)return;const d=Math.hypot(a.x-b.x,a.y-b.y)||1,mx=(a.x+b.x)/2,my=(a.y+b.y)/2,svg=el,E=PS.editor;pinch.mv+=Math.abs(mx-pinch.mx)+Math.abs(my-pinch.my)+Math.abs(d-pinch.d);
      /* 2本指でずらすだけのときは倍率を変えない（指の間隔が 4% 以上変わったら拡大縮小を始める）＝スクロールがぶれない */if(!pinch.zoomOn&&Math.abs(d/pinch.d0-1)>.04){pinch.zoomOn=true}
      /* ずらした分だけ動かしてから、指の真ん中を中心に拡大 */const r=svg.getBoundingClientRect(),v=E.view;E.view={...v,x:v.x-(mx-pinch.mx)/r.width*v.w,y:v.y-(my-pinch.my)/r.height*v.h};
      if(pinch.zoomOn){const k=pinch.d/d,c=svgPt(svg,mx,my),v2=E.view,w=Math.max(5,Math.min(3000,v2.w*k)),rr=w/v2.w;E.view={x:c.x-(c.x-v2.x)*rr,y:c.y-(c.y-v2.y)*rr,w,h:v2.h*rr}}
      pinch.d=d;pinch.mx=mx;pinch.my=my;if(!raf)raf=requestAnimationFrame(flush)}};
  const onUp=e=>{if(e.pointerType!=='touch')return;tp.delete(e.pointerId);if(lp&&lp.id===e.pointerId){clearTimeout(lp.t);lp=null}if(pinch){e.stopImmediatePropagation();
    /* 2本指で2回トントン＝取り消し、3本指で2回トントン＝やり直し（ほとんど動かさず、0.3 秒以内に離して 0.4 秒以内にもう一度） */if(!tp.size&&performance.now()-pinch.t0<300&&pinch.mv<14){const now=performance.now(),dbl=lastTap&&lastTap.n===pinch.n&&now-lastTap.t<400;lastTap=dbl?null:{n:pinch.n,t:now};if(dbl)try{document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'z',code:'KeyZ',metaKey:/Mac|iP/.test(navigator.platform),ctrlKey:!/Mac|iP/.test(navigator.platform),shiftKey:pinch.n>=3,bubbles:true}))}catch(_){}}
    if(!tp.size)pinch=null}};
  /* 3Dは親の要素が先に指を受け取って止めるので、文書全体の一番最初（キャプチャ）で見張る */
  const elOf=e=>{const t=e.target;return t&&t.closest?t.closest('#svg,#gl'):null};
  document.addEventListener('pointerdown',e=>{const el=elOf(e);if(el)onDown(e,el)},true);document.addEventListener('pointermove',e=>{const el=elOf(e)||(pinch&&document.getElementById('svg'));if(el)onMove(e,el)},true);
  document.addEventListener('pointerup',e=>onUp(e),true);document.addEventListener('pointercancel',e=>{if(e.isTrusted)onUp(e)},true);
  document.addEventListener('touchstart',e=>{if(e.touches.length>1&&elOf(e))e.preventDefault()},{passive:false,capture:true});
  /* iOS の Safari：ダブルタップで画面ごと拡大されないように */document.addEventListener('dblclick',e=>{if(e.target.closest&&e.target.closest('#svg,#gl'))e.preventDefault()},{passive:false});
  document.addEventListener('gesturestart',e=>e.preventDefault());
})();
