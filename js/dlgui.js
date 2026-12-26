/* ダイアログの見た目と並びをイラレと同じにする：
   - タイトルは上の帯のまん中、項目名は右ぞろえ「水平方向 : 」、単位は欄の中（45°・100%・10 mm）
   - 移動・回転・拡大・縮小・リフレクト・シアー・個別に変形は、イラレと同じ枠と選択肢で並べる
   色や形は index.html の「ダイアログ（イラレ）」の CSS */
(()=>{const app=window.__ps.app;
const el=(tag,cls,html)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e};
const row=inp=>inp.closest('.row'),name=(inp,t)=>{const l=row(inp).querySelector('label');if(l)l.textContent=t};
const isField=x=>x.tagName==='INPUT'&&!['hidden','radio','checkbox','range'].includes(x.type);
/* 枠（イラレの「位置」「オプション」など）。rows をまとめて入れる */
const group=(title,rows)=>{const g=el('fieldset','aig');g.append(el('legend','',title));rows[0].before(g);g.append(...rows);return g};
/* 数字の欄を1つ作る（ダイアログの答えには入らない、見せるための欄） */
const field=(label,val,unit)=>{const r=el('div','row',`<label>${label}</label><input type="text" inputmode="decimal" data-num="1">`),i=r.querySelector('input');i.setAttribute('aria-label',label);i.value=String(val);app.setSfx(i,unit);return i};
let seq=0;
/* 選択肢（◉）を1つ作る。欄を渡すと「◯ 角度 : [90°]」のように横に並ぶ */
const radio=(grp,label,ico)=>{const r=el('label','air',`<input type="radio" name="${grp}">${ico||''}<span>${label}</span>`);return{r,i:r.querySelector('input')}};
const FLIP=v=>`<svg class="aifl" viewBox="0 0 16 16" aria-hidden="true"${v?' style="transform:rotate(90deg)"':''}><path d="M2 6.5 14 6.5 8 1.5Z" fill="none"/><path class="f" d="M2 9.5 14 9.5 8 14.5Z"/></svg>`;
/* 軸（リフレクト）・方向（シアー）：水平 ／ 垂直 ／ 角度。ax＝中で使う値、toA・toX＝見せる角度との変換 */
const axis=(f,title,o)=>{const X=f.elements.ax,R=row(X),grp='_ai'+(++seq),onlyHV=X.tagName==='SELECT',
    H=radio(grp,'水平',o.ico?FLIP(0):''),V=radio(grp,'垂直',o.ico?FLIP(1):''),g=group(title,[R]);R.hidden=true;R.before(H.r,V.r);
  const same=(a,b)=>Math.abs((((a-b)%180)+180)%180)<1e-6,put=v=>{X.value=String(v)};
  const cur=onlyHV?+X.value:app.numOf(X)||0;let A=null,F=null;
  if(!onlyHV){X.type='hidden';A=radio(grp,'角度');F=field('角度',+o.toA(cur).toFixed(4),'°');const r=row(F);r.classList.add('airr');r.querySelector('label').replaceWith(A.r);R.before(r);app.angDial(F);
    F.addEventListener('focus',()=>{if(!A.i.checked){A.i.checked=true;A.i.dispatchEvent(new Event('input',{bubbles:true}))}});
    F.addEventListener('input',()=>{A.i.checked=true;const v=app.numOf(F);if(!isNaN(v))put(o.toX(v))});F.addEventListener('change',()=>{const v=app.numOf(F);if(!isNaN(v))put(o.toX(v))});
    A.i.addEventListener('input',()=>{const v=app.numOf(F);put(o.toX(isNaN(v)?0:v))})}
  const show=v=>{if(F){F.value=String(o.toA(v));app.setSfx(F);F.__dial()}};
  H.i.addEventListener('input',()=>{put(o.h);show(o.h)});V.i.addEventListener('input',()=>{put(o.v);show(o.v)});
  (same(cur,o.h)?H:same(cur,o.v)?V:A||H).i.checked=true;return g};
/* 横のつまみ（個別に変形） */
const slide=(inp,min,max,step,get,set)=>{const w=el('div','aisl'),r=el('input');r.type='range';r.min=min;r.max=max;r.step=step;r.tabIndex=-1;r.setAttribute('aria-label',(row(inp).querySelector('label')||{}).textContent||'');inp.before(w);w.append(r,inp);
  const sync=()=>{const v=get();if(!isNaN(v))r.value=v};sync();inp.addEventListener('input',sync);inp.addEventListener('change',sync);r.addEventListener('input',()=>set(+r.value))};
/* 変形のダイアログをイラレと同じ並びにする。戻り値＝最初に選んでおく欄 */
app.aiTf=(f,kind)=>{const E=f.elements;
  if(kind==='move'){if(!E.dx||!E.dy)return null;const D=f.querySelector('[data-mv=dist]'),A=f.querySelector('[data-mv=ang]');name(E.dx,'水平方向');name(E.dy,'垂直方向');if(D)name(D,'移動距離');group('位置',[E.dx,E.dy,D,A].filter(Boolean).map(row));return E.dx}
  if(kind==='rotate'){name(E.a,'角度');group('回転',[row(E.a)]);return E.a}
  if(kind==='reflect'){axis(f,'リフレクトの軸',{ico:1,h:90,v:0,toA:x=>{const a=90-x;return a>180?a-360:a},toX:a=>90-a});return f.querySelector('.air input:checked')}
  if(kind==='spread'){const D=E.dir,grp='_ai'+(++seq),R=row(D),L=radio(grp,'左に展開'),Rt=radio(grp,'右に展開');group('広げる向き',[R]);R.hidden=true;R.before(L.r,Rt.r);(D.value==='left'?L:Rt).i.checked=true;L.i.addEventListener('input',()=>{D.value='left'});Rt.i.addEventListener('input',()=>{D.value='right'});return E.amt}
  if(kind==='shear'){name(E.a,'シアーの角度');axis(f,'方向',{h:0,v:90,toA:x=>x===90?90:-x,toX:a=>-a});return E.a}
  if(kind==='scale'){const X=E.sx,Y=E.sy,grp='_ai'+(++seq),U=radio(grp,'縦横比を固定'),N=radio(grp,'縦横比を変更'),F=field('縦横比を固定',app.numOf(X),'%'),r=row(F);r.classList.add('airr');r.querySelector('label').replaceWith(U.r);
    name(X,'水平方向');name(Y,'垂直方向');const g=group('拡大・縮小',[row(X),row(Y)]);g.querySelector('legend').after(r,N.r);const put=(i,v)=>{i.value=String(v);app.setSfx(i)},uni=()=>{const v=app.numOf(F);if(!isNaN(v)){put(X,v);put(Y,v)}};
    F.addEventListener('focus',()=>{if(!U.i.checked){U.i.checked=true;U.i.dispatchEvent(new Event('input',{bubbles:true}))}});F.addEventListener('input',uni);F.addEventListener('change',uni);U.i.addEventListener('input',uni);
    for(const i of [X,Y]){row(i).classList.add('aiin');i.addEventListener('focus',()=>{N.i.checked=true})}
    const eq=app.numOf(X)===app.numOf(Y);(eq?U:N).i.checked=true;return eq?F:X}
  if(kind==='indiv'){name(E.sx,'水平');name(E.sy,'垂直');name(E.dx,'水平方向');name(E.dy,'垂直方向');name(E.a,'角度');
    for(const k of ['sx','sy'])slide(E[k],0,200,1,()=>app.numOf(E[k]),v=>{E[k].value=String(v);app.setSfx(E[k])});for(const k of ['dx','dy'])slide(E[k],-10,10,.1,()=>app.cmOf(E[k]),v=>app.setCm(E[k],v));
    group('拡大・縮小',[row(E.sx),row(E.sy)]);group('移動',[row(E.dx),row(E.dy)]);group('回転',[row(E.a)]);return E.sx}
  return null};
/* 幅・高さの鎖（イラレの長方形・楕円）：入れると縦横比を保つ */
app.aiChain=f=>{const W=f.elements.w,H=f.elements.h;if(!W||!H)return;const g=el('div','aiwh');row(W).before(g);g.append(row(W),row(H));
  const b=el('button','aich','<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 7V4.5a3 3 0 0 1 6 0V7M5 9v2.5a3 3 0 0 0 6 0V9"/><path class="m" d="M8 5.5v5"/></svg>');b.type='button';b.title='幅と高さの比率を保つ';b.setAttribute('aria-pressed','false');g.append(b);let k=0;
  b.onclick=()=>{const w=app.cmOf(W),h=app.cmOf(H);k=k?0:(w>0&&h>0?h/w:0);b.setAttribute('aria-pressed',String(!!k))};
  const on=()=>{const w=app.cmOf(W);if(k&&w>0)app.setCm(H,+(w*k).toFixed(4))},oh=()=>{const h=app.cmOf(H);if(k&&h>0)app.setCm(W,+(h/k).toFixed(4))};for(const t of ['input','change']){W.addEventListener(t,on);H.addEventListener(t,oh)}};
/* タイトルが中の段に入っているダイアログ（印刷など）は、タイトルを上の帯へ出す。描き直されても同じにする */
const tidy=d=>{const f=d.querySelector(':scope>form');if(!f)return;const a=f.firstElementChild;if(a&&a.tagName==='DIV'){const h=a.firstElementChild;if(h&&h.tagName==='H3')f.prepend(h)}};
new MutationObserver(ms=>{const S=new Set();for(const m of ms){const t=m.target;if(t===document.body){for(const n of m.addedNodes)if(n.nodeType===1&&n.classList.contains('dlg'))S.add(n)}else if(t.classList&&t.classList.contains('dlg'))S.add(t)}S.forEach(d=>{tidy(d);if(!d.__ai){d.__ai=1;DO.observe(d,{childList:true})}})}).observe(document.body,{childList:true});
const DO=new MutationObserver(ms=>{for(const m of ms)tidy(m.target)});
})();
