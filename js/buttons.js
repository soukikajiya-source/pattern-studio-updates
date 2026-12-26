/* ===== ボタン・ボタンホールのツール =====
   - ボタン／ボタンホール（button・bhole）：パーツをクリック → ダイアログで端からの距離・上から・下から・個数・間隔を決めて一列に並べる
   - 自由配置（btnF・bholeF）：クリックした所に1つ置く。置いた物はどのツールでもドラッグで動かせる
   距離はどれも、できあがり線からボタンの中心まで（cm） */
(()=>{const G=PS.G,app=()=>window.__ps.app,store=()=>window.__ps.store;
const TOOLS=['button','btnF','bhole','bholeF'],isHole=t=>t==='bhole'||t==='bholeF',isTool=t=>TOOLS.includes(t),isRow=t=>t==='button'||t==='bhole';
const r2=v=>Math.round(v*100)/100,MAX=60;
/* 今のツール設定で1つ作る */
function make(hole,x,y,ov){const o=app().opt,B={id:G.uid('b'),x:r2(x),y:r2(y)};
  if(hole){const {bd=o.bhB||o.btnD||1.5,th=o.bhT??.3,ez=o.bhEz??.2,...rest}=ov||{};B.kind='hole';B.holes=0;B.rot=+(o.bhRot??90);G.holeSet(Object.assign(B,rest),{bd,th,ez});if(!B.rot)delete B.rot;if(!B.fl)delete B.fl;return B}
  else{B.d=o.btnD||1.5;B.kind=!o.btnKind||o.btnKind==='hole'?'button':o.btnKind;B.shape=o.btnShape||'round';B.holes=+(o.btnHoles??4);if(o.btnMat)B.mat=o.btnMat}
  return Object.assign(B,ov)}
/* 横向きの穴：ボタン位置の線は、近い方の端（前端）の側に付ける */
const flAt=(P,x,y)=>{const w=span(G.flat(P.pts),'y',y);return w&&x-w[0]<w[1]-x?1:0},lenOf=o=>r2((o.bhB||o.btnD||1.5)+(o.bhT??.3)+(o.bhEz??.2));
function put(P,hole,l){const A=app();A.apply(()=>{const B=make(hole,l.x,l.y);if(hole&&!((+B.rot||0)%180)&&flAt(P,B.x,B.y))B.fl=1;(P.buttons||(P.buttons=[])).push(B);A.select({type:'btn',p:P.id,b:B.id});return true})}

/* できあがり線を、縦（x=v）か横（y=v）の線で切った時の両端 */
function span(F,ax,v){const o=ax==='x'?'y':'x';let a=1/0,b=-1/0;for(let i=0;i<F.length;i++){const p=F[i],q=F[(i+1)%F.length];if((p[ax]<v)===(q[ax]<v))continue;const t=(v-p[ax])/(q[ax]-p[ax]),w=p[o]+(q[o]-p[o])*t;a=Math.min(a,w);b=Math.max(b,w)}return a<b?[a,b]:null}
/* 並べる位置を決める。v：dir（v 縦・h 横）side（a 左／上・b 右／下）off・mode（both・s・e）s・e・n・gap
   横の位置は、最初のボタンの高さでの端から測る（ななめの端やカーブの裾に引っぱられないように） */
function rowOf(P,v){const F=G.flat(P.pts),bb=G.bbox(F),vert=v.dir!=='h',cr=vert?'x':'y',al=vert?'y':'x',lo=v.side!=='b',sg=lo?1:-1;
  const n=Math.max(1,Math.min(MAX,Math.round(v.n)||1));if(!(v.off>=0)||!(v.s>=0)||!(v.e>=0))return{err:'距離は 0 以上で入力してください'};
  let c=(lo?bb[cr+'0']:bb[cr+'1'])+sg*v.off,sp=null;
  for(let k=0;k<6;k++){sp=span(F,cr,c);if(!sp)break;const h=v.mode==='e'?sp[1]-v.e:sp[0]+v.s,w=span(F,al,h);if(!w)break;const c2=(lo?w[0]:w[1])+sg*v.off;if(Math.abs(c2-c)<.001)break;c=c2}
  sp=span(F,cr,c);if(!sp)return{err:'パーツの外になります'};
  const [t,b]=sp,L=b-t;let at=[],gap=v.gap;
  if(v.mode==='both'){if(n===1)at=[t+v.s];else{gap=(L-v.s-v.e)/(n-1);if(!(gap>.01))return{err:`長さ ${L.toFixed(1)} cm に入りません`};at=Array.from({length:n},(_,i)=>t+v.s+gap*i)}}
  else{if(n>1&&!(gap>.01))return{err:'間隔を入力してください'};at=Array.from({length:n},(_,i)=>v.mode==='e'?b-v.e-gap*(n-1-i):t+v.s+gap*i)}
  const inn=at.filter(y=>y>=t-1e-6&&y<=b+1e-6);if(!inn.length)return{err:'パーツの外になります'};
  return{pts:inn.map(y=>vert?{x:c,y}:{x:y,y:c}),gap,L,out:at.length-inn.length,s:inn[0]-t,e:b-inn[inn.length-1]}}

function dialog(P0,hole,l){const A=app(),o=A.opt,id=P0.id,nm=hole?'ボタンホール':'ボタン',M=store().get('btnRow',{})||{};
  const F=G.flat(P0.pts),near=dir=>{const w=dir==='h'?span(F,'x',l.x):span(F,'y',l.y),q=dir==='h'?l.y:l.x;return w&&q-w[0]>w[1]-q?'b':'a'};
  const has=(P0.buttons||[]).filter(b=>(b.kind==='hole')===hole).length,num=(k,d)=>typeof M[k]==='number'?M[k]:d,dir0=M.dir==='h'?'h':'v';
  const rot=((+(o.bhRot??90)||0)%180+180)%180,ROT={'90':'縦','0':'横'};if(rot%90)ROT[String(rot)]=`${rot}°（今の設定）`;
  A.dialog(`${nm}を並べる（${P0.name}）`,[['dir','並べる向き',dir0,{v:'縦',h:'横'}],['side','そろえる端',near(dir0),{a:'左端',b:'右端'}],['off','端からの距離 (cm)',num('off',1.5)],
    ['mode','並べ方',['both','s','e'].includes(M.mode)?M.mode:'both',{both:'上と下の距離で均等に',s:'上から同じ間隔で',e:'下から同じ間隔で'}],['s','上から (cm)',num('s',1.5)],['e','下から (cm)',num('e',10)],['n','個数',num('n',6)],['gap','間隔 (cm)',num('gap',8)],
    ['size',hole?'ボタン直径 (mm)':'直径 (mm)',+((hole?o.bhB||o.btnD||1.5:o.btnD||1.5)*10).toFixed(2)],...(hole?[['th','ボタン厚み (mm)',+((o.bhT??.3)*10).toFixed(2)],['ez','足すゆとり (mm)',+((o.bhEz??.2)*10).toFixed(2)],['rot','穴の向き',String(rot),ROT]]:[]),...(has?[['old',`今ある${nm}（${has}個）`,'keep',{keep:'残す',del:'消して置き直す'}]]:[])],
  v=>{const P=A.st.pieces.find(p=>p.id===id);if(!P)return;const R=rowOf(P,v);if(!(v.size>0))R.err='大きさを入力してください';if(R.err){if(!A.__pvLock)A.hint(`並べられませんでした：${R.err}`);return}
    const d=+(v.size/10).toFixed(3);
    if(!A.__pvLock){store().set('btnRow',{dir:v.dir,mode:v.mode,off:v.off,s:v.s,e:v.e,n:Math.max(1,Math.min(MAX,Math.round(v.n)||1)),gap:v.gap});if(hole){o.bhB=d;o.bhT=r2(Math.max(0,v.th)/10);o.bhEz=r2(v.ez/10);o.bhRot=+v.rot}else o.btnD=d;store().set('opt',o)}
    A.apply(()=>{if(v.old==='del')P.buttons=(P.buttons||[]).filter(b=>(b.kind==='hole')!==hole);const ov=hole?{bd:d,th:Math.max(0,v.th)/10,ez:v.ez/10,rot:+v.rot}:{d};const L=R.pts.map(p=>make(hole,p.x,p.y,hole&&!(ov.rot%180)?{...ov,fl:flAt(P,p.x,p.y)}:ov));(P.buttons||(P.buttons=[])).push(...L);A.select({type:'btn',p:P.id,b:L[0].id});return true});
    if(!A.__pvLock)A.hint(`${nm}を${R.pts.length}個並べました${R.pts.length>1?`（間隔 ${A.fmtL(R.gap,2)}）`:''}・ドラッグで1つずつ動かせます`)},{any:true});
  /* 並べ方と向きに合わせて、使う欄だけ見せる。下に間隔と残りの長さを出す */
  const d=[...document.querySelectorAll('.dlg')].pop(),f=d.querySelector('form'),E=f.elements,row=k=>E[k].closest('.row'),lab=(k,t)=>{row(k).querySelector('label').textContent=t},opts=(k,L)=>[...E[k].options].forEach((x,i)=>x.textContent=L[i]);
  const info=document.createElement('p');info.className='note btninf';info.setAttribute('role','status');(f.querySelector('.pvrow')||f.querySelector('.btns')).before(info);
  const val=k=>E[k].dataset.u?A.parseL(E[k].value):A.numOf(E[k]);let side=0;
  const sync=e=>{const t=e&&e.target;if(t===E.side)side=1;if(t===E.dir&&!side)E.side.value=near(E.dir.value);
    const h=E.dir.value==='h',a=h?'左':'上',b=h?'右':'下',m=E.mode.value;opts('side',h?['上端','下端']:['左端','右端']);opts('mode',[`${a}と${b}の距離で均等に`,`${a}から同じ間隔で`,`${b}から同じ間隔で`]);
    lab('off',`${E.side.selectedOptions[0].textContent}からの距離`);lab('s',`${a}から`);lab('e',`${b}から`);row('s').hidden=m==='e';row('e').hidden=m==='s';row('gap').hidden=m==='both';
    const v={dir:E.dir.value,side:E.side.value,mode:m};for(const k of ['off','s','e','n','gap'])v[k]=val(k)||0;const P=A.st.pieces.find(p=>p.id===id),R=P?rowOf(P,v):{err:''},L=x=>A.fmtL(x,2);
    info.classList.toggle('bad',!!(R.err||R.out));info.textContent=(hole?`穴の長さ ${r2((val('size')||0)+Math.max(0,val('th')||0)+(val('ez')||0))} mm（直径＋厚み${val('ez')?'＋ゆとり':''}）・`:'')+(R.err||(R.out?`${R.out}個はパーツの外になるので置きません`:m==='both'?(R.pts.length>1?`間隔 ${L(R.gap)}`:`${b}まで ${L(R.e)}`):m==='s'?`一番${b}のボタンから${b}端まで ${L(R.e)}`:`一番${a}のボタンから${a}端まで ${L(R.s)}`).replace('ボタン',nm))};
  /* pvHook より先に項目を直す（プレビューは直した値で描く） */f.addEventListener('input',sync,true);f.addEventListener('change',sync,true);sync()}

/* 2Dで押した時。戻り値：ドラッグを始めるならその中身 */
function down(q,h,tool,o){const A=app(),pc=id=>A.st.pieces.find(p=>p.id===id);
  if(h.bt){const P=pc(h.bt.dataset.p),B=P&&(P.buttons||[]).find(b=>b.id===h.bt.dataset.b);if(!B)return null;const snap=JSON.stringify(A.st);A.select({type:'btn',p:P.id,b:B.id});if(P.locked){A.hint('このパーツはロックされています');return null}return{k:'btn',P,B,q0:q,o:{x:B.x,y:B.y},snap,dup:false}}
  const P=o.pieceAt(q);if(!P){A.hint('パーツの中をクリック');return null}if(P.locked){A.hint('このパーツはロックされています');return null}
  const loc=p=>({x:p.x-P.ox,y:p.y-P.oy});if(isRow(tool)){A.select({type:'piece',p:P.id});dialog(P,isHole(tool),loc(q))}else put(P,isHole(tool),loc(o.snap()));return null}
/* ボタンホール → 同じ直径のボタン（位置はそのまま） */
function toButton(B){const o=app().opt;B.d=G.holeOf(B).bd;for(const f of ['bd','th','ez','off','fl','rot','color'])delete B[f];B.kind='button';B.shape=o.btnShape||'round';B.holes=+(o.btnHoles||4);if(o.btnMat)B.mat=o.btnMat;return B}
/* 左右反転・反転コピーで裏返したパーツにボタンホールがあったら、そのままかボタンに変えるかを聞く。
   反転と変更は ⌘Z 1回でまとめて戻る */
let askT=0;const askIds=new Set();
function flipAsk(){const A=app();if(!G.flipped.size)return;const L=[...G.flipped];G.flipped.clear();if(window.__noToast||A.__pvLock)return;L.forEach(id=>askIds.add(id));clearTimeout(askT);askT=setTimeout(flipDlg,0)}
function flipDlg(){const A=app(),L=A.st.pieces.filter(P=>askIds.has(P.id)&&(P.buttons||[]).some(b=>b.kind==='hole')),ids=L.map(P=>P.id);askIds.clear();if(!L.length)return;
  const n=L.reduce((t,P)=>t+P.buttons.filter(b=>b.kind==='hole').length,0),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const d=document.createElement('div');d.className='dlg bhflip';d.innerHTML=`<form role="dialog" aria-label="ボタンホールの確認"><h3>反転したパーツのボタンホール</h3><p class="note">${L.length===1?`「${esc(L[0].name)}」`:`${L.length}枚のパーツ`}にボタンホールが ${n}個あります。どうしますか？</p><div class="btns" style="justify-content:flex-end"><button type="button" class="btn" data-keep>ボタンホールのまま</button><button class="btn primary">ボタンに変更する</button></div></form>`;
  document.body.appendChild(d);const close=()=>d.remove(),f=d.querySelector('form');f.querySelector('.primary').focus();d.querySelector('[data-keep]').onclick=close;
  d.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')close()});
  f.onsubmit=e=>{e.preventDefault();close();const U=window.__ps.undo,k=U.length,last=U[k-1];A.apply(()=>{let m=0;for(const P of A.st.pieces)if(ids.includes(P.id))for(const b of P.buttons||[])if(b.kind==='hole'){toButton(b);m++}return m>0});if(U.length>1&&U[U.length-2]===last)U.pop();window.__ps.toast(`${n}個をボタンに変更しました（⌘Zで反転ごと戻ります）`)}}
PS.buttons={toButton,flipAsk,TOOLS,isTool,isHole,isRow,down,rowOf,make,lenOf}})();
