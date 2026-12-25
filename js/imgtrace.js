/* 画像から型紙を読み取る：写真やスキャンした型紙の輪郭を自動で見つけて、実寸（cm）のパーツにする
   1) 画像を選ぶ（または敷いてある下絵を使う） 2) 2点をクリックして実際の長さを入れる（定規・方眼の1目盛りなど）
   3) 輪郭を自動で検出（紙・布の切り抜き＝塗りの形／線で描いた型紙＝線に囲まれた形） 4) 取り込む
   写真は真上から撮ると正確です（斜めから撮ると形がゆがみます） */
(()=>{
const ps=()=>window.__ps,A=()=>ps()&&ps().app;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ---------- 画像処理（すべて画素の配列で行う。外部ライブラリなし） ---------- */
/* 明るさ（0〜255） */
function grayOf(img,W,H){const g=new Uint8Array(W*H),d=img.data;for(let i=0,j=0;i<g.length;i++,j+=4){const a=d[j+3]/255;g[i]=Math.round((d[j]*.299+d[j+1]*.587+d[j+2]*.114)*a+255*(1-a))}return g}
/* 3×3 の平均で細かいノイズ（布目・紙のざらつき）をならす */
function blur(g,W,H){const o=new Uint8Array(g.length);for(let y=0;y<H;y++)for(let x=0;x<W;x++){let s=0,n=0;for(let dy=-1;dy<=1;dy++){const yy=y+dy;if(yy<0||yy>=H)continue;for(let dx=-1;dx<=1;dx++){const xx=x+dx;if(xx<0||xx>=W)continue;s+=g[yy*W+xx];n++}}o[y*W+x]=s/n}return o}
/* 大津の方法：明るい所と暗い所がいちばんよく分かれるしきい値 */
function otsu(g){const h=new Float64Array(256);for(const v of g)h[v]++;const N=g.length;let sum=0;for(let i=0;i<256;i++)sum+=i*h[i];let sB=0,wB=0,best=0,th=128;
  for(let t=0;t<256;t++){wB+=h[t];if(!wB)continue;const wF=N-wB;if(!wF)break;sB+=t*h[t];const mB=sB/wB,mF=(sum-sB)/wF,v=wB*wF*(mB-mF)*(mB-mF);if(v>best){best=v;th=t}}return th}
/* 背景（画像のふち）が明るいかどうか */
function borderMean(g,W,H){let s=0,n=0;for(let x=0;x<W;x++){s+=g[x]+g[(H-1)*W+x];n+=2}for(let y=0;y<H;y++){s+=g[y*W]+g[y*W+W-1];n+=2}return s/n}
/* 膨張・収縮（正方形の範囲 r） */
function morph(m,W,H,r,grow){if(r<=0)return m;const t=new Uint8Array(m.length),o=new Uint8Array(m.length),want=grow?1:0;
  for(let y=0;y<H;y++){let run=-1e9;for(let x=0;x<W;x++){if(m[y*W+x]===want)run=x;t[y*W+x]=x-run<=r?want:1-want}run=1e9;for(let x=W-1;x>=0;x--){if(m[y*W+x]===want)run=x;if(run-x<=r)t[y*W+x]=want}}
  for(let x=0;x<W;x++){let run=-1e9;for(let y=0;y<H;y++){if(t[y*W+x]===want)run=y;o[y*W+x]=y-run<=r?want:1-want}run=1e9;for(let y=H-1;y>=0;y--){if(t[y*W+x]===want)run=y;if(run-y<=r)o[y*W+x]=want}}return o}
/* 4近傍でつながった領域に番号をつける（val の画素だけ） */
function label(m,W,H,val){const L=new Int32Array(m.length).fill(-1),comps=[],st=new Int32Array(m.length);
  for(let s=0;s<m.length;s++){if(m[s]!==val||L[s]>=0)continue;const id=comps.length;let sp=0,n=0,x0=1e9,y0=1e9,x1=-1,y1=-1,edge=false;st[sp++]=s;L[s]=id;
    while(sp){const p=st[--sp],x=p%W,y=(p-x)/W;n++;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(x===0||y===0||x===W-1||y===H-1)edge=true;
      if(x>0&&m[p-1]===val&&L[p-1]<0){L[p-1]=id;st[sp++]=p-1}if(x<W-1&&m[p+1]===val&&L[p+1]<0){L[p+1]=id;st[sp++]=p+1}
      if(y>0&&m[p-W]===val&&L[p-W]<0){L[p-W]=id;st[sp++]=p-W}if(y<H-1&&m[p+W]===val&&L[p+W]<0){L[p+W]=id;st[sp++]=p+W}}
    comps.push({id,n,x0,y0,x1,y1,edge})}return{L,comps}}
/* 穴を埋める：外（画像のふち）からつながっていない背景は形の内側 */
function fillHoles(m,W,H){const {L,comps}=label(m,W,H,0),o=m.slice();for(let i=0;i<o.length;i++)if(L[i]>=0&&!comps[L[i]].edge)o[i]=1;return o}
/* 輪郭をなぞる（Moore 近傍）：領域 id のいちばん上・左の点から時計回りに一周 */
function trace(L,W,H,c){const id=c.id;let s=-1;for(let y=c.y0;y<=c.y1&&s<0;y++)for(let x=c.x0;x<=c.x1;x++)if(L[y*W+x]===id){s=y*W+x;break}if(s<0)return[];
  const ins=(x,y)=>x>=0&&y>=0&&x<W&&y<H&&L[y*W+x]===id,DX=[1,1,0,-1,-1,-1,0,1],DY=[0,1,1,1,0,-1,-1,-1];
  const out=[];let x=s%W,y=(s-x)/W,dir=7;const sx=x,sy=y;let guard=0;
  do{out.push([x,y]);let k=(dir+6)%8,f=false;for(let i=0;i<8;i++){const d=(k+i)%8,nx=x+DX[d],ny=y+DY[d];if(ins(nx,ny)){x=nx;y=ny;dir=d;f=true;break}}if(!f)break;if(++guard>W*H*2)break}while(!(x===sx&&y===sy));
  return out}
/* 画素の点列をなめらかにしてから間引く（ギザギザの階段を消す） */
function smoothPx(P,k){if(P.length<8)return P;let a=P.map(([x,y])=>({x,y}));for(let it=0;it<k;it++){const n=a.length;a=a.map((p,i)=>{const q=a[(i-1+n)%n],r=a[(i+1)%n];return{x:(q.x+2*p.x+r.x)/4,y:(q.y+2*p.y+r.y)/4}})}return a}

/* 検出の本体：opt = {mode:'auto'|'fill'|'line', th:しきい値（null＝自動）, minPx:最小の面積（画素）} */
function detect(g,W,H,opt){const thr=opt.th==null?otsu(g):opt.th,bgLight=borderMean(g,W,H)>=thr;
  let fg=new Uint8Array(g.length);for(let i=0;i<g.length;i++)fg[i]=(bgLight?g[i]<thr:g[i]>thr)?1:0;
  const r=Math.max(1,Math.round(Math.min(W,H)/400));
  let mode=opt.mode;if(mode==='auto'){/* 一番大きい形の「中の詰まり具合」で、塗りの形か線の絵かを見分ける */
    const {comps}=label(fg,W,H,1);let big=null;for(const c of comps)if(!big||c.n>big.n)big=c;const fill=big?big.n/((big.x1-big.x0+1)*(big.y1-big.y0+1)):1;mode=fill<.25?'line':'fill'}
  let reg;
  if(mode==='line'){/* 線を少し太らせて切れ目をふさぎ、線に囲まれた内側の領域を形とする */
    const line=morph(fg,W,H,r+1,true),bg=new Uint8Array(g.length);for(let i=0;i<bg.length;i++)bg[i]=line[i]?0:1;
    const {L,comps}=label(bg,W,H,1);reg=new Uint8Array(g.length);const keep=new Set(comps.filter(c=>!c.edge&&c.n>=opt.minPx).map(c=>c.id));
    for(let i=0;i<reg.length;i++)if(L[i]>=0&&keep.has(L[i]))reg[i]=1;
    /* 線の太さの半分だけ外へ広げて、線の真ん中を輪郭にする。くっついた形どうしは分かれたままにするため1回ずつ */
    /* 線の太さ：線の画素数 ÷ 形のふちの長さ でおおよそを出す */
    let nf=0,nb=0;for(let i=0;i<fg.length;i++)if(fg[i])nf++;for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;if(reg[i]&&(!reg[i-1]||!reg[i+1]||!reg[i-W]||!reg[i+W]))nb++}
    const lt=nb?Math.max(1,Math.min(12,nf/nb)):2;reg=morph(reg,W,H,r+1+Math.round(lt/2),true);
    /* 線の外側にはみ出した分を戻す（元の線の外の背景には広げない） */const outside=label(bg,W,H,1);for(let i=0;i<reg.length;i++)if(outside.L[i]>=0&&outside.comps[outside.L[i]].edge)reg[i]=0}
  else{fg=morph(morph(fg,W,H,r,true),W,H,r,false);/* 小さなすき間を閉じる */reg=fillHoles(fg,W,H)}
  const {L,comps}=label(reg,W,H,1),shapes=[];
  for(const c of comps){if(c.n<opt.minPx)continue;/* 画像いっぱいの形（背景をまちがえた時）は除く */if(c.x0===0&&c.y0===0&&c.x1===W-1&&c.y1===H-1)continue;
    const P=trace(L,W,H,c);if(P.length<8)continue;shapes.push({px:P,n:c.n,bb:c})}
  shapes.sort((a,b)=>a.bb.y0-b.bb.y0||a.bb.x0-b.bb.x0);return{shapes,thr,mode,bgLight}}

/* ---------- ダイアログ ---------- */
function open(fromUnder){const app=A();if(!app)return;document.querySelectorAll('.itdlg').forEach(x=>x.remove());
  const U=app.st&&app.st.under;
  const S={img:null,W:0,H:0,g:null,res:null,mode:'auto',th:null,tol:.25,minCm:15,pts:[],len:null,cmPerPx:null,src:null,fromUnder:false};
  const d=document.createElement('div');d.className='dlg itdlg';
  d.innerHTML=`<form style="width:min(980px,96vw);max-height:94vh;overflow:auto">
  <h3>画像トレース（実寸で型紙に）</h3>
  <p class="note" style="margin:0 0 8px">写真やスキャンした型紙の輪郭を自動で見つけて、実寸のパーツにします。<b>真上から</b>撮った画像を使い、定規や方眼が一緒に写っていると正確です。</p>
  <div class="btns" style="margin-bottom:8px"><label class="btn" style="cursor:pointer">画像を選ぶ…<input type="file" accept="image/*" data-it="file" hidden></label>${U&&U.src?'<button type="button" class="btn" data-it="under">敷いてある下絵を使う</button>':''}</div>
  <div style="display:grid;grid-template-columns:minmax(0,1fr) 260px;gap:12px;align-items:start">
    <div style="position:relative;background:#1c1c1c;border:1px solid var(--line);border-radius:6px;min-height:240px;display:grid;place-items:center;overflow:hidden">
      <canvas data-it="cv" style="max-width:100%;max-height:62vh;cursor:crosshair;display:block"></canvas>
      <div data-it="empty" class="note" style="position:absolute;inset:0;display:grid;place-items:center;pointer-events:none">画像を選んでください</div>
    </div>
    <div style="display:flex;flex-direction:column;gap:8px">
      <div><b style="font-size:12px">1. 実寸を合わせる</b><p class="note" style="margin:2px 0 4px">画像の上で長さの分かる2点（定規の 0 と 10 cm など）をクリックして、実際の長さを入れてください。</p>
        <div class="row"><label>2点の実際の長さ (cm)</label><input type="number" step="0.1" min="0" data-it="len" style="width:90px"></div>
        <div class="row"><label>または 画像の横幅 (cm)</label><input type="number" step="0.1" min="0" data-it="iw" style="width:90px"></div>
        <div class="note" data-it="scale" style="margin-top:2px"></div></div>
      <div><b style="font-size:12px">2. 輪郭の見つけ方</b>
        <div class="row"><label>種類</label><select data-it="mode"><option value="auto">自動</option><option value="fill">紙・布の切り抜き（塗りの形）</option><option value="line">線で描いた型紙</option></select></div>
        <div class="row"><label>しきい値 <small data-it="thv">自動</small></label><input type="range" min="0" max="255" step="1" data-it="th"></div>
        <label class="pvl" style="font-size:12px"><input type="checkbox" data-it="thAuto" checked> しきい値を自動で決める</label>
        <div class="row"><label>なめらかさ <small data-it="tolv"></small></label><input type="range" min="0.05" max="1.5" step="0.05" data-it="tol"></div>
        <div class="row"><label>小さすぎる形を除く <small data-it="minv"></small></label><input type="range" min="1" max="200" step="1" data-it="min"></div></div>
      <div class="note" data-it="info"></div>
      <label class="pvl" style="font-size:12px"><input type="checkbox" data-it="seam"> 縫い代も読み取る（輪郭を裁断線として、仕上がり線を内側に作る）</label>
      <div class="row" data-it="sarow" hidden><label>縫い代 (cm)</label><input type="number" step="0.1" min="0" value="1" data-it="sa" style="width:80px"></div>
    </div>
  </div>
  <div class="btns" style="justify-content:flex-end;margin-top:10px"><button type="button" class="btn" data-x>キャンセル</button><button type="button" class="btn primary" data-it="ok" disabled>パーツとして取り込む</button></div></form>`;
  document.body.appendChild(d);d.querySelector('form').addEventListener('submit',e=>e.preventDefault());
  const q=k=>d.querySelector(`[data-it="${k}"]`),cv=q('cv'),cx=cv.getContext('2d');
  q('tol').value=S.tol;q('min').value=S.minCm;q('tolv').textContent=A().fmtL(S.tol,2);q('minv').textContent=S.minCm+' cm²';
  A().unitize(d);const close=()=>d.remove();d.querySelector('[data-x]').onclick=close;d.addEventListener('keydown',e=>{if(e.key==='Escape')close()});

  const scaleNote=()=>{q('scale').textContent=S.cmPerPx?`1 cm = ${(1/S.cmPerPx).toFixed(1)} 画素（画像の横 ${A().fmtL(S.W*S.cmPerPx,1)} × 縦 ${A().fmtL(S.H*S.cmPerPx,1)}）`:(S.img?'まだ実寸が決まっていません':'')};
  const setScale=v=>{S.cmPerPx=v>0?v:null;scaleNote();if(S.cmPerPx)A().setCm(q('iw'),+(S.W*S.cmPerPx).toFixed(1));run()};
  /* 処理用に長い辺を 1400 画素までに縮める（大きな写真でも速く） */
  const load=(src,fromUnder)=>{const im=new Image();im.onload=()=>{const k=Math.min(1,1400/Math.max(im.width,im.height));S.W=Math.max(1,Math.round(im.width*k));S.H=Math.max(1,Math.round(im.height*k));
      const c=document.createElement('canvas');c.width=S.W;c.height=S.H;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,S.W,S.H);g.drawImage(im,0,0,S.W,S.H);
      S.img=c;S.src=src;S.g=blur(grayOf(g.getImageData(0,0,S.W,S.H),S.W,S.H),S.W,S.H);S.pts=[];S.fromUnder=!!fromUnder;cv.width=S.W;cv.height=S.H;q('empty').hidden=true;
      if(fromUnder&&U&&U.w>0)setScale(U.w/S.W);else{S.cmPerPx=null;scaleNote();run()}};im.src=src};
  q('file').onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>load(r.result,false);r.readAsDataURL(f)};
  if(q('under'))q('under').onclick=()=>load(U.src,true);
  q('len').oninput=()=>{const L=A().cmOf(q('len'));if(S.pts.length===2&&L>0){const p=S.pts,dpx=Math.hypot(p[1][0]-p[0][0],p[1][1]-p[0][1]);if(dpx>2)setScale(L/dpx)}};
  q('iw').onchange=()=>{const v=A().cmOf(q('iw'));if(v>0&&S.W){S.pts=[];setScale(v/S.W)}};
  q('mode').onchange=()=>{S.mode=q('mode').value;run()};
  q('thAuto').onchange=()=>{if(q('thAuto').checked)S.th=null;else S.th=+q('th').value;run()};
  q('th').oninput=()=>{q('thAuto').checked=false;S.th=+q('th').value;run()};
  q('tol').oninput=()=>{S.tol=+q('tol').value;q('tolv').textContent=A().fmtL(S.tol,2);draw()};
  q('min').oninput=()=>{S.minCm=+q('min').value;q('minv').textContent=S.minCm+' cm²';run()};
  q('seam').onchange=()=>{q('sarow').hidden=!q('seam').checked};
  /* キャンバスのクリック：実寸合わせの2点 */
  cv.addEventListener('click',e=>{if(!S.img)return;const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)*S.W/r.width,y=(e.clientY-r.top)*S.H/r.height;if(S.pts.length>=2)S.pts=[];S.pts.push([x,y]);
    if(S.pts.length===2){const L=A().cmOf(q('len'));if(L>0)q('len').oninput();else{q('len').focus();draw()}}else draw()});

  let rt=0;function run(){clearTimeout(rt);rt=setTimeout(()=>{if(!S.g)return;const minPx=S.cmPerPx?S.minCm/(S.cmPerPx*S.cmPerPx):Math.max(200,S.W*S.H*.002);
    S.res=detect(S.g,S.W,S.H,{mode:S.mode,th:S.th,minPx});q('th').value=S.res.thr;q('thv').textContent=(S.th==null?'自動 ':'')+S.res.thr;draw()},60)}
  /* 画素の輪郭 → cm の点列（なめらか → 間引き） */
  const toCm=sh=>{const k=S.cmPerPx||1,sm=smoothPx(sh.px,3).map(p=>({x:p.x*k,y:p.y*k}));const G=PS.G;let s=G&&G.rdp?G.rdp(sm,S.tol):sm;if(s.length<3)s=sm;return s};
  function draw(){if(!S.img)return;cx.clearRect(0,0,S.W,S.H);cx.drawImage(S.img,0,0);cx.fillStyle='rgba(0,0,0,.25)';cx.fillRect(0,0,S.W,S.H);
    const lw=Math.max(1.5,S.W/500);let n=0;
    if(S.res)for(const sh of S.res.shapes){const P=toCm(sh),k=S.cmPerPx||1;cx.beginPath();P.forEach((p,i)=>{const x=p.x/k,y=p.y/k;if(i)cx.lineTo(x,y);else cx.moveTo(x,y)});cx.closePath();cx.fillStyle='rgba(240,72,60,.18)';cx.fill();cx.strokeStyle='#f0483c';cx.lineWidth=lw;cx.stroke();
      cx.fillStyle='#ffb84d';for(const p of P){cx.fillRect(p.x/k-lw,p.y/k-lw,lw*2,lw*2)}n++;
      cx.font=`${Math.max(12,S.W/60)}px sans-serif`;cx.fillStyle='#fff';cx.fillText(String(n),sh.bb.x0+4,sh.bb.y0+Math.max(14,S.W/50))}
    if(S.pts.length){cx.strokeStyle='#3ad1ff';cx.fillStyle='#3ad1ff';cx.lineWidth=lw;cx.beginPath();S.pts.forEach((p,i)=>{if(i)cx.lineTo(p[0],p[1]);else cx.moveTo(p[0],p[1])});cx.stroke();for(const p of S.pts){cx.beginPath();cx.arc(p[0],p[1],lw*3,0,7);cx.fill()}}
    const N=S.res?S.res.shapes.length:0;q('info').innerHTML=N?`<b>${N} 個</b>の形が見つかりました（${S.res.mode==='line'?'線で描いた型紙':'塗りの形'}として読み取り）。${S.cmPerPx?'':'<br><span style="color:var(--acc)">実寸を合わせると取り込めます。</span>'}`:'形が見つかりません。しきい値や種類を変えてみてください。';
    q('ok').disabled=!(N&&S.cmPerPx)}
  q('ok').onclick=()=>{if(!S.res||!S.cmPerPx)return;const G=PS.G,app=A();const L=S.res.shapes.map(toCm).filter(P=>P.length>=3&&Math.abs(G.area(P))>1);if(!L.length)return;
    const sa=q('seam').checked?Math.max(0,A().cmOf(q('sa'))||0):0;
    /* 置き場所：下絵から読んだ時は下絵にぴったり重ねる。新しい画像は今ある型紙の右へ */
    let ox0,oy0;if(S.fromUnder&&U){ox0=U.x;oy0=U.y}else{let x1=-1e9,y0=1e9;for(const P of app.st.pieces){if(!P.pts||!P.pts.length)continue;const b=G.bbox(G.flat(P.pts));x1=Math.max(x1,b.x0+b.w+P.ox);y0=Math.min(y0,b.y0+P.oy)}
      let bx0=1e9,by0=1e9;for(const P of L)for(const p of P){bx0=Math.min(bx0,p.x);by0=Math.min(by0,p.y)}ox0=(x1>-1e9?x1+20:0)-bx0;oy0=(y0<1e9?y0:0)-by0}
    /* 型紙の向き（ひな形と同じ回り方）にそろえる */const ref=G.area([{x:0,y:0},{x:1,y:0},{x:1,y:1}]);
    const made=[];app.apply(()=>{L.forEach((P0,i)=>{let P=P0;if(Math.sign(G.area(P))!==Math.sign(ref))P=P.slice().reverse();
      if(sa>0&&G.offset){try{const o=G.offset(P,-sa);if(o&&o.length>=3)P=o}catch(e){}}
      const b=G.bbox(P),pts=P.map(p=>[+(p.x-b.x0).toFixed(2),+(p.y-b.y0).toFixed(2)]);
      const Q=PS.newPiece(`読み取ったパーツ ${i+1}`,pts,{ox:+(ox0+b.x0).toFixed(2),oy:+(oy0+b.y0).toFixed(2),sa:sa>0?sa:1,color:'#5b7fa6'});app.st.pieces.push(Q);made.push(Q.id)});
      if(made.length)app.sel={type:'piece',p:made[0],multi:made.slice(1)};return made.length>0});
    close();const t=ps()&&ps().toast;if(t)t(`${made.length} 個のパーツを実寸で取り込みました（名前・縫い合わせ・配置は今まで通り設定できます）`)};
  if(fromUnder&&U&&U.src)load(U.src,true)}
PS.imgTrace={open,detect,_t:{grayOf,blur,otsu,label,trace,morph}};
})();
