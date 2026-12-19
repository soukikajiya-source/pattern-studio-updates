/* iPad などのタッチ操作：
   ・2Dは2本指でつまんで拡大・縮小、2本指でずらして移動
   ・2D／3Dとも、長押しで右クリックメニュー
   ・画面の Shift・Option・⌘ ボタン（押している間ではなく、タップでオン／オフ。もう一度タップで解除） */
(()=>{const isTouch=('ontouchstart' in window)||navigator.maxTouchPoints>0;if(!isTouch)return;
  /* 画面ごとの拡大を止める（つまんで拡大は型紙だけに効かせる） */{const m=document.querySelector('meta[name=viewport]');if(m)m.setAttribute('content','width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover')}
  const app=()=>window.PS&&PS.app;
  /* ---------- 修飾キー（Shift・Option・⌘）：オンの間はクリックやキーに付けて渡す ---------- */
  const MOD={shiftKey:false,altKey:false,metaKey:false};
  const patch=e=>{for(const k in MOD)if(MOD[k]&&!e[k])try{Object.defineProperty(e,k,{get:()=>true})}catch(_){}if(MOD.metaKey&&!e.ctrlKey)try{Object.defineProperty(e,'ctrlKey',{get:()=>true})}catch(_){}};
  for(const t of ['pointerdown','pointermove','pointerup','click','dblclick','keydown','keyup','wheel'])window.addEventListener(t,e=>{if(e.target&&e.target.closest&&e.target.closest('.tmod'))return;patch(e)},true);
  const bar=document.createElement('div');bar.className='tmod';bar.setAttribute('role','toolbar');bar.setAttribute('aria-label','修飾キー');
  bar.innerHTML=`<button data-m="shiftKey" title="Shift（タップでオン／オフ）">⇧</button><button data-m="altKey" title="Option（複製など）">⌥</button><button data-m="metaKey" title="⌘（コマンド）">⌘</button><span class="tsep"></span><button data-k="Backspace" title="削除">⌫</button><button data-k="Escape" title="やめる（Esc）">esc</button><button data-k="Enter" title="決定（Enter）">⏎</button>`;
  const send=key=>{const t=document.activeElement&&document.activeElement!==document.body?document.activeElement:document.body;t.dispatchEvent(new KeyboardEvent('keydown',{key,code:key,bubbles:true,cancelable:true}));t.dispatchEvent(new KeyboardEvent('keyup',{key,code:key,bubbles:true}))};
  bar.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation()});
  bar.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;e.stopPropagation();if(b.dataset.m){MOD[b.dataset.m]=!MOD[b.dataset.m];b.classList.toggle('on',MOD[b.dataset.m])}else if(b.dataset.k){send(b.dataset.k);/* 一回使ったら修飾キーは外す */}});
  const css=document.createElement('style');css.textContent=`.tmod{position:fixed;left:calc(54px + env(safe-area-inset-left,0px));bottom:calc(8px + env(safe-area-inset-bottom,0px));z-index:60;display:flex;gap:6px;align-items:center;padding:6px 8px;border-radius:14px;background:rgba(28,30,34,.82);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);box-shadow:0 4px 16px rgba(0,0,0,.25);touch-action:none;user-select:none;-webkit-user-select:none}
.tmod button{min-width:44px;height:40px;border-radius:10px;border:0;background:rgba(255,255,255,.12);color:#fff;font:600 17px system-ui;padding:0 8px}.tmod button.on{background:#ff8fc6;color:#1c1c1c}.tmod .tsep{width:1px;height:26px;background:rgba(255,255,255,.25);margin:0 2px}
@media (pointer:coarse){button,.btn,select,input{min-height:32px}.pal button,.tb button{min-width:36px;min-height:36px}}
html,body{overscroll-behavior:none;-webkit-touch-callout:none}`;
  const add=()=>{document.head.appendChild(css);document.body.appendChild(bar)};if(document.body)add();else addEventListener('DOMContentLoaded',add);

  /* ---------- 長押し → 右クリック（2D・3D 共通） ---------- */
  const LP_MS=520,LP_MOVE=10;let lp=null;const tp=new Map();
  const fireRight=(el,x,y,id)=>{try{el.dispatchEvent(new PointerEvent('pointercancel',{pointerId:id,pointerType:'touch',bubbles:true,clientX:x,clientY:y}))}catch(_){}
    const o={pointerId:1,pointerType:'mouse',isPrimary:true,bubbles:true,cancelable:true,clientX:x,clientY:y,button:2,buttons:2};el.dispatchEvent(new PointerEvent('pointerdown',o));el.dispatchEvent(new PointerEvent('pointerup',{...o,buttons:0}));
    if(navigator.vibrate)try{navigator.vibrate(10)}catch(_){}};
  /* ---------- 2Dの2本指：つまんで拡大・ずらして移動（その間は2Dのツールに指を渡さない） ---------- */
  let pinch=null,lastTap=null;
  const svgPt=(svg,x,y)=>{const E=PS.editor,r=svg.getBoundingClientRect(),v=E.view;return{x:v.x+(x-r.left)/r.width*v.w,y:v.y+(y-r.top)/r.height*v.h}};
  const onDown=(e,el)=>{if(e.pointerType!=='touch')return;if(e.isPrimary){tp.clear();pinch=null}tp.set(e.pointerId,{x:e.clientX,y:e.clientY});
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
