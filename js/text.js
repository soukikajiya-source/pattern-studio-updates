/* 文字（イラレの文字ツールと同じ考え方）
   ・ポイント文字／エリア内文字（幅 w）／パス上文字（path:{p}）／縦書き（v）
   ・文字：フォント（Mac に入っている全フォント）とスタイル・サイズ・行送り・カーニング・トラッキング・垂直比率・水平比率・ベースラインシフト・文字回転・下線・打ち消し線
   ・段落：揃え7種類（左・中央・右・均等配置 最終行 左／中央／右・両端揃え）・左右／1行目インデント・段落前後のアキ
   ・アピアランス：塗り（c）・線（sc・sw）・不透明度（op）
   ・文字の一部だけ（runs:[{a,b,…}]）色・サイズ・フォントなどを変えられる
   ・アウトラインを作成（⇧⌘O）：文字の形を線のパスにする（⌘Z で戻せる）
   大きさの単位は cm（pt は ×0.03528）。 */
(()=>{
const PT=.03528;
const ps=()=>window.__ps,A=()=>ps()&&ps().app,G=()=>PS.G;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* ---- フォント ---- */
const LEGACY={serif:"'Hiragino Mincho ProN','Yu Mincho',serif",mono:'ui-monospace,Menlo,monospace',round:"'Hiragino Maru Gothic ProN','Arial Rounded MT Bold',sans-serif"};
const DEF_SANS="'Hiragino Sans','Hiragino Kaku Gothic ProN','Yu Gothic','Noto Sans JP',sans-serif";
const HW=n=>Array.from({length:10},(_,i)=>'W'+i).slice(n[0],n[1]+1);
/* Mac に標準で入っているおもなフォント（ブラウザがフォント一覧を読めない時に使う） */
const MACF={'Hiragino Sans':HW([0,9]),'Hiragino Kaku Gothic ProN':['W3','W6'],'Hiragino Kaku Gothic StdN':['W8'],'Hiragino Mincho ProN':['W3','W6'],'Hiragino Maru Gothic ProN':['W4'],'YuGothic':['Light','Regular','Medium','Bold'],'YuMincho':['Light','Regular','Medium','Demibold','Heavy'],'Osaka':['Regular'],'Klee':['Light','Medium'],'Tsukushi A Round Gothic':['Light','Regular','Bold'],'Toppan Bunkyu Gothic':['Regular','Demibold'],'Toppan Bunkyu Mincho':['Regular'],
  'Helvetica Neue':['UltraLight','Thin','Light','Regular','Medium','Bold','Condensed Bold','Condensed Black','Italic','Bold Italic'],'Helvetica':['Light','Regular','Bold','Oblique','Bold Oblique'],'Arial':['Regular','Italic','Bold','Bold Italic','Black'],'Avenir':['Light','Book','Roman','Medium','Heavy','Black'],'Avenir Next':['Ultra Light','Regular','Medium','Demi Bold','Bold','Heavy','Italic'],'Futura':['Medium','Medium Italic','Condensed Medium','Bold','Condensed ExtraBold'],'Gill Sans':['Light','Regular','SemiBold','Bold','UltraBold','Italic'],'Optima':['Regular','Italic','Bold','Bold Italic','ExtraBlack'],'Verdana':['Regular','Bold','Italic','Bold Italic'],'Trebuchet MS':['Regular','Bold','Italic'],'Tahoma':['Regular','Bold'],
  'Georgia':['Regular','Italic','Bold','Bold Italic'],'Times New Roman':['Regular','Italic','Bold','Bold Italic'],'Times':['Roman','Italic','Bold','Bold Italic'],'Baskerville':['Regular','Italic','SemiBold','Bold'],'Didot':['Regular','Italic','Bold'],'Bodoni 72':['Book','Book Italic','Bold'],'Palatino':['Regular','Italic','Bold','Bold Italic'],'Hoefler Text':['Regular','Italic','Black'],'Big Caslon':['Medium'],'Charter':['Roman','Italic','Bold','Black'],
  'Menlo':['Regular','Bold','Italic'],'Monaco':['Regular'],'Courier New':['Regular','Bold','Italic'],'SF Mono':['Light','Regular','Medium','Semibold','Bold'],'American Typewriter':['Light','Regular','Semibold','Bold','Condensed'],'Copperplate':['Light','Regular','Bold'],'Rockwell':['Regular','Italic','Bold'],'Impact':['Regular'],'Chalkboard SE':['Light','Regular','Bold'],'Marker Felt':['Thin','Wide'],'Noteworthy':['Light','Bold'],'Zapfino':['Regular'],'Snell Roundhand':['Regular','Bold','Black'],'Brush Script MT':['Italic'],'Phosphate':['Inline','Solid'],'Skia':['Regular'],'Papyrus':['Regular','Condensed'],'Herculanum':['Regular']};
let FONTS=null,fontsLoading=null;const BB=new WeakMap();
const cvs=document.createElement('canvas').getContext('2d');
const hasFont=f=>{try{const t='mmmmmmmmmmlliあ漢字WQ@';cvs.font='40px monospace';const a=cvs.measureText(t).width;cvs.font=`40px '${f}',monospace`;const b=cvs.measureText(t).width;if(a!==b)return true;cvs.font='40px serif';const c=cvs.measureText(t).width;cvs.font=`40px '${f}',serif`;return cvs.measureText(t).width!==c}catch(e){return false}};
/* Mac に入っている全部のフォント（Local Font Access が使えればそれ、だめなら標準のフォントから入っている物だけ） */
const loadFonts=()=>fontsLoading||(fontsLoading=(async()=>{const M={};
  try{if(window.queryLocalFonts){const L=await window.queryLocalFonts();for(const f of L){(M[f.family]||(M[f.family]=[])).includes(f.style)||M[f.family].push(f.style)}}}catch(e){}
  if(!Object.keys(M).length)for(const [f,st] of Object.entries(MACF))if(hasFont(f))M[f]=st.slice();
  if(!Object.keys(M).length)Object.assign(M,{'sans-serif':['Regular','Bold'],'serif':['Regular','Bold'],'monospace':['Regular']});
  FONTS=M;return M})());
const styleW=s=>{s=String(s||'').toLowerCase();const m=/^w(\d)$/.exec(s);if(m)return Math.min(900,Math.max(100,(+m[1]+1)*100-(+m[1]>=3?100:0)));
  if(/thin|hairline/.test(s))return 100;if(/ultra ?light|extra ?light/.test(s))return 200;if(/light/.test(s))return 300;if(/medium/.test(s))return 500;if(/demi|semi/.test(s))return 600;if(/extra ?bold|ultra ?bold|heavy/.test(s))return 800;if(/black/.test(s))return 900;if(/bold/.test(s))return 700;return 400};
const styleI=s=>/italic|oblique/i.test(String(s||''));
/* 1文字ずつのスタイル（全体 → 一部 runs の順に重ねる） */
const base=T=>({ff:T.ff||'',f:T.f||'',fst:T.fst||'',b:T.b||'',i:!!T.i,s:T.s||12*PT,c:T.c||'#000000',sc:T.sc||'',sw:T.sw||0,ul:!!T.ul,st:!!T.st,bs:T.bs||0});
const famCss=st=>st.ff?`'${st.ff.replace(/'/g,'')}',${DEF_SANS}`:(LEGACY[st.f]||DEF_SANS);
const weight=st=>st.fst?styleW(st.fst):(+st.b||400);
const italic=st=>st.fst?styleI(st.fst):!!st.i;
const cssFont=(st,px)=>`${italic(st)?'italic ':''}${weight(st)} ${px}px ${famCss(st)}`;
/* 文字の幅（cm）：キャンバスで実際のフォントの幅を測る */
const measure=(str,st,T)=>{if(!str)return 0;cvs.font=cssFont(st,100);const w=cvs.measureText(str).width/100*st.s;const tr=(T.tr||0)/1000*(T.s||12*PT)*[...str].length;return(w+tr)*(T.hs||100)/100};
/* 文字の一部のスタイル：runs を区切って [ {a,b,st} ] */
const segs=(T,a,b)=>{const B=base(T),R=(T.runs||[]).filter(r=>r.b>a&&r.a<b);const cut=new Set([a,b]);for(const r of R){if(r.a>a&&r.a<b)cut.add(r.a);if(r.b>a&&r.b<b)cut.add(r.b)}const C=[...cut].sort((x,y)=>x-y),o=[];
  for(let k=0;k<C.length-1;k++){const x=C[k],y=C[k+1];if(y<=x)continue;const st={...B};for(const r of R)if(r.a<=x&&r.b>=y)for(const [kk,v] of Object.entries(r))if(kk!=='a'&&kk!=='b')st[kk]=v;o.push({a:x,b:y,st})}return o};
const lineW=(T,ln)=>segs(T,ln.s,ln.s+ln.t.length).reduce((w,g)=>w+measure(T.t.slice(g.a,g.b),g.st,T),0);
/* 行に分ける（段落の改行 ＋ エリア内文字は幅で折り返す）：[{s,t,first,last}] */
const layout=T=>{const t=String(T.t||''),o=[];let pos=0;const fi=T.fi||0,li=T.li||0,ri=T.ri||0;
  for(const para of t.split('\n')){if(!T.w||T.v){o.push({s:pos,t:para,first:true,last:true});pos+=para.length+1;continue}
    let start=0,first=true;const avail=()=>Math.max(.5,T.w-li-ri-(first?fi:0));
    while(start<para.length||first){let end=start,cur='';for(;end<para.length;end++){const nx=cur+para[end];if(cur&&lineW(T,{s:pos+start,t:nx})>avail()){/* 英単語の途中では切らない */const sp=cur.lastIndexOf(' ');if(sp>0&&/[A-Za-z0-9]/.test(para[end])){end=start+sp+1;cur=para.slice(start,end)}break}cur=nx}
      o.push({s:pos+start,t:cur,first,last:end>=para.length});first=false;start=end;if(start>=para.length)break}
    pos+=para.length+1}return o};
/* パス上文字のためのパス（絶対座標） */
const pathAbs=P=>{const E=PS.editor,pd=E&&E._&&E._.pathD;if(!pd||!P)return'';const pts=P.pts.map(p=>({...p,x:p.x+P.ox,y:p.y+P.oy}));return pd(pts,!P.open&&!(PS.G.isLine(P)&&P.open))};
/* ---- 描く（2D の SVG） ---- */
function svg(T,on,o){const st=A().st,fs=T.s||12*PT,ld=T.ld||fs*1.25,lines=layout(T),al=T.al||'start',px=o.px,hs=(T.hs||100)/100,vs=(T.vs||100)/100,id=T.id;
  let out=`<g class="memo${on?' on':''}" data-t="${id}"${T.op!=null?` style="opacity:${T.op/100}"`:''}>`;
  const tsp=(g,txt)=>{const S=g.st,deco=[S.ul?'underline':'',S.st?'line-through':''].filter(Boolean).join(' ');const fill=S.c==='none'?'none':S.c;
    return`<tspan font-size="${S.s}" font-family="${esc(famCss(S))}" font-weight="${weight(S)}"${italic(S)?' font-style="italic"':''} fill="${esc(fill)}"${S.sc&&S.sc!=='none'?` stroke="${esc(S.sc)}" stroke-width="${(S.sw||1)*PT}" paint-order="stroke"`:''}${deco?` text-decoration="${deco}"`:''}${S.bs?` baseline-shift="${S.bs}"`:''}>${esc(txt)}</tspan>`};
  const attrs=`${T.tr?` letter-spacing="${(T.tr/1000*fs).toFixed(4)}"`:''}${T.cr?` rotate="${T.cr}"`:''}`;
  let bx0=1e9,by0=1e9,bx1=-1e9,by1=-1e9;const bb=(x0,y0,x1,y1)=>{bx0=Math.min(bx0,x0);by0=Math.min(by0,y0);bx1=Math.max(bx1,x1);by1=Math.max(by1,y1)};
  /* パス上文字 */const PP=T.path&&st.pieces.find(Q=>Q.id===T.path.p);
  if(PP){const d=pathAbs(PP),pid='tp_'+id;out+=`<path id="${pid}" d="${d}" fill="none" stroke="none"/><text font-size="${fs}"${attrs}><textPath href="#${pid}" startOffset="${al==='middle'?50:al==='end'?100:(T.path.o||0)}%" style="text-anchor:${al==='middle'?'middle':al==='end'?'end':'start'}">`+segs(T,0,String(T.t||'').length).map(g=>tsp(g,T.t.slice(g.a,g.b))).join('')+'</textPath></text>';
    const b=PS.G.bbox(PS.G.flat(PP.pts));bb(b.x0+PP.ox-fs*.3,b.y0+PP.oy-fs,b.x0+b.w+PP.ox+fs*.3,b.y0+b.h+PP.oy+fs*.3)}
  else if(T.v){/* 縦書き：右から左へ行が進む */lines.forEach((ln,k)=>{const x=T.x-ld*k;out+=`<text x="${x}" y="${T.y}" font-size="${fs}" style="text-anchor:start;writing-mode:vertical-rl;text-orientation:mixed"${attrs}>`+segs(T,ln.s,ln.s+ln.t.length).map(g=>tsp(g,T.t.slice(g.a,g.b))).join('')+'</text>';const h=lineW(T,ln);bb(x-fs*.6,T.y,x+fs*.6,T.y+Math.max(h,fs))})}
  else{const W=T.w||0,li=T.li||0,ri=T.ri||0,fi=T.fi||0,pb=T.pb||0,pa=T.pa||0;let y=T.y,maxW=0;
    lines.forEach((ln,k)=>{if(k>0)y+=ld+(lines[k-1].last?pa:0)+(ln.first?pb:0);const lw=lineW(T,ln),ind=li+(ln.first?fi:0);maxW=Math.max(maxW,lw+ind);
      const just=W&&/^j/.test(al)&&(al==='ja'||!ln.last)&&ln.t.length>1;const avail=W?W-li-ri-(ln.first?fi:0):0;
      let anchor='start',x=T.x+ind;const la=just?'start':al==='jl'?'start':al==='jc'?'middle':al==='jr'?'end':al;
      if(W){if(la==='middle'){anchor='middle';x=T.x+ind+avail/2}else if(la==='end'){anchor='end';x=T.x+W-ri}}else if(la==='middle'||la==='end')anchor=la;
      out+=`<text x="${x}" y="${y}" font-size="${fs}" style="text-anchor:${anchor}${T.kn==='0'?';font-kerning:none':''}"${just?` textLength="${(avail/hs).toFixed(3)}" lengthAdjust="spacing"`:''}${attrs}${hs!==1||vs!==1?` transform="translate(${x} ${y}) scale(${hs} ${vs}) translate(${-x} ${-y})"`:''}>`+(ln.t?segs(T,ln.s,ln.s+ln.t.length).map(g=>tsp(g,T.t.slice(g.a,g.b))).join(''):'<tspan> </tspan>')+'</text>';
      const w=just?avail:lw,lx=anchor==='middle'?x-w/2:anchor==='end'?x-w:x;bb(lx,y-fs*vs*.88,lx+Math.max(w,fs*.3),y+fs*vs*.25);
      /* ベースライン（選んでいる時。イラレと同じ） */if(on)out+=`<line class="txbl" x1="${lx}" y1="${y}" x2="${lx+Math.max(w,fs*.3)}" y2="${y}" stroke-width="${px(1)}"/>`});
    if(W)bb(T.x,T.y-fs,T.x+W,by1)}
  if(bx0>1e8)bb(T.x,T.y-fs,T.x+fs,T.y);
  const pad=fs*.15;out+=`<rect class="memoh" x="${bx0-pad}" y="${by0-pad}" width="${bx1-bx0+2*pad}" height="${by1-by0+2*pad}" stroke-width="${px(on?1.2:0)}"/>`;
  if(on){const r=px(3.5);out+=`<rect class="txan" x="${T.x-r}" y="${T.y-r}" width="${2*r}" height="${2*r}" stroke-width="${px(1)}"/>`;
    /* 角の四角をドラッグで拡大・縮小（イラレと同じ） */for(const [k,x,y] of [['nw',bx0-pad,by0-pad],['ne',bx1+pad,by0-pad],['sw',bx0-pad,by1+pad],['se',bx1+pad,by1+pad]])out+=`<rect class="txh" data-txh="${k}" data-t="${id}" x="${x-r}" y="${y-r}" width="${2*r}" height="${2*r}" stroke-width="${px(1)}"/>`}
  BB.set(T,{x0:bx0-pad,y0:by0-pad,x1:bx1+pad,y1:by1+pad});
  return out+'</g>'}
/* ---- 新しい文字の設定（イラレと同じ：最後に使った設定を次にも使う） ---- */
const KEEP=['s','c','sc','sw','ff','fst','f','b','i','ld','tr','kn','hs','vs','al','v','ul','st'];
function newStyle(){const o=A().opt||{},L=o.txKeep!==false?(o.txLast||{}):{};const st={s:o.memoPt?o.memoPt*PT:12*PT,c:o.memoC||'#000000'};for(const k of KEEP)if(L[k]!=null&&L[k]!=='')st[k]=L[k];return st}
function remember(T){const a=A();if(!a||!T)return;const o=a.opt;if(o.txKeep===false)return;const L={};for(const k of KEEP)if(T[k]!=null&&T[k]!=='')L[k]=T[k];if(JSON.stringify(L)===JSON.stringify(o.txLast||{}))return;o.txLast=L;ps().store.set('opt',o)}
/* 文字を書き換えた時、runs の位置もずらす（前と後ろの同じ部分から差を見る） */
function fixRuns(T,old,nw){if(!T.runs||!T.runs.length||old===nw)return;let p=0;while(p<old.length&&p<nw.length&&old[p]===nw[p])p++;let q=0;while(q<old.length-p&&q<nw.length-p&&old[old.length-1-q]===nw[nw.length-1-q])q++;
  const oe=old.length-q,ne=nw.length-q,d=ne-oe;T.runs=T.runs.map(r=>{let a=r.a,b=r.b;if(a>=oe)a+=d;else if(a>p)a=Math.min(a,ne);if(b>=oe)b+=d;else if(b>p)b=Math.max(p,Math.min(b,ne));return{...r,a,b}}).filter(r=>r.b>r.a)}
/* 一部の文字だけにスタイルを付ける */
function setRange(T,a,b,k,v){const R=T.runs||(T.runs=[]);const L=[];for(const r of R){if(r.b<=a||r.a>=b){L.push(r);continue}if(r.a<a)L.push({...r,b:a});const mid={...r,a:Math.max(a,r.a),b:Math.min(b,r.b)};L.push(mid);if(r.b>b)L.push({...r,a:b})}
  const covered=[];for(const r of L)if(r.a>=a&&r.b<=b)covered.push([r.a,r.b]);covered.sort((x,y)=>x[0]-y[0]);let c=a;const gaps=[];for(const [x,y] of covered){if(x>c)gaps.push([c,x]);c=Math.max(c,y)}if(c<b)gaps.push([c,b]);for(const [x,y] of gaps)L.push({a:x,b:y});
  for(const r of L)if(r.a>=a&&r.b<=b){if(v==null||v==='')delete r[k];else r[k]=v}
  T.runs=L.filter(r=>Object.keys(r).length>2).sort((x,y)=>x.a-y.a);if(!T.runs.length)delete T.runs}
/* ---- アウトラインを作成：文字の形を線のパス（塗り＝文字の色）にする ---- */
function outline(T){const a=A(),E=PS.editor,TR=PS.imgTrace&&PS.imgTrace._t;if(!a||!T||!TR){ps().toast('アウトラインを作れませんでした');return}
  const fs=T.s||12*PT,K=Math.max(30,Math.min(160,240/fs));/* 1cm あたりの画素 */const lines=layout(T),ld=T.ld||fs*1.25;
  let x0=1e9,x1=-1e9,y0=T.y-fs*1.3,y1=T.y+ld*(lines.length-1)+fs*.5;const Wl=lines.map(ln=>lineW(T,ln));
  lines.forEach((ln,k)=>{const lw=Wl[k],al=T.al||'start',x=al==='middle'?T.x-lw/2:al==='end'?T.x-lw:T.x;x0=Math.min(x0,x);x1=Math.max(x1,x+lw)});x0-=fs*.5;x1+=fs*.5;
  const W=Math.ceil((x1-x0)*K),H=Math.ceil((y1-y0)*K);if(W*H>2e7){ps().toast('文字が大きすぎてアウトラインにできません');return}
  const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,W,H);g.fillStyle='#000';g.textBaseline='alphabetic';
  lines.forEach((ln,k)=>{const lw=Wl[k],al=T.al||'start';let x=al==='middle'?T.x-lw/2:al==='end'?T.x-lw:T.x;const y=T.y+ld*k;for(const sg of segs(T,ln.s,ln.s+ln.t.length)){const txt=T.t.slice(sg.a,sg.b);g.font=cssFont(sg.st,sg.st.s*K);if(g.letterSpacing!==undefined)g.letterSpacing=((T.tr||0)/1000*fs*K)+'px';g.fillText(txt,(x-x0)*K,(y-(sg.st.bs||0)-y0)*K);x+=measure(txt,sg.st,T)}});
  const im=g.getImageData(0,0,W,H).data,m=new Uint8Array(W*H);for(let i=0;i<m.length;i++)m[i]=im[i*4]<128?1:0;
  const ink=TR.label(m,W,H,1),hol=TR.label(m,W,H,0);const toCm=P=>{const o=[];const step=Math.max(1,Math.round(P.length/400));for(let i=0;i<P.length;i+=step)o.push({x:+(x0+(P[i][0]+.5)/K).toFixed(3),y:+(y0+(P[i][1]+.5)/K).toFixed(3)});return rdp(o,.6/K)};
  const outs=ink.comps.filter(cc=>cc.n>=4).map(cc=>({cc,pts:toCm(TR.trace(ink.L,W,H,cc)),holes:[]}));
  for(const hc of hol.comps){if(hc.edge||hc.n<3)continue;const own=outs.find(o=>o.cc.x0<=hc.x0&&o.cc.x1>=hc.x1&&o.cc.y0<=hc.y0&&o.cc.y1>=hc.y1);if(own)own.holes.push(toCm(TR.trace(hol.L,W,H,hc)))}
  if(!outs.length){ps().toast('文字がありません');return}
  a.apply(()=>{const gid=PS.G.uid('g'),ids=[];for(const o of outs){if(o.pts.length<3)continue;const P=PS.newPiece(T.t.slice(0,8)||'文字',[],{kind:'line',fabric:null,color:'none',lyr:T.lyr});delete P.lines;const b=PS.G.bbox(o.pts);P.ox=+b.x0.toFixed(3);P.oy=+b.y0.toFixed(3);
      P.pts=o.pts.map(q=>PS.G.P(+(q.x-P.ox).toFixed(3),+(q.y-P.oy).toFixed(3)));P.sub=o.holes.filter(h=>h.length>=3).map(h=>h.map(q=>({x:+(q.x-P.ox).toFixed(3),y:+(q.y-P.oy).toFixed(3)})));if(!P.sub.length)delete P.sub;
      P.lfill=T.c&&T.c!=='none'?T.c:'#000000';P.stroke=T.sc&&T.sc!=='none'?T.sc:'none';if(T.sc)P.sw=(T.sw||1);P.grp=gid;P.no3d=true;a.st.pieces.push(P);ids.push(P.id)}
    a.st.texts=a.st.texts.filter(x=>x!==T);a.sel=ids.length?{type:'piece',p:ids[0],multi:ids.slice(1)}:{type:null};return true});
  ps().toast('アウトラインを作成しました（⌘Z で文字に戻せます）')}
function rdp(P,eps){if(P.length<4)return P;const keep=new Uint8Array(P.length);keep[0]=keep[P.length-1]=1;const st=[[0,P.length-1]];while(st.length){const [i,j]=st.pop();let md=0,mi=-1;const a=P[i],b=P[j],dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy)||1e-9;for(let k=i+1;k<j;k++){const d=Math.abs((P[k].x-a.x)*dy-(P[k].y-a.y)*dx)/L;if(d>md){md=d;mi=k}}if(md>eps&&mi>0){keep[mi]=1;st.push([i,mi],[mi,j])}}return P.filter((_,k)=>keep[k])}
/* ---- キー（イラレと同じ）：文字を選んでいる時 ⌥←→ トラッキング・⌥↑↓ 行送り・⇧⌘L/C/R/J/F 揃え・⇧⌘O アウトラインを作成 ---- */
function nudge(T,k,big){const a=A();if(!a||!T)return;a.apply(()=>{const n=big?5:1,fs=T.s||12*PT;if(k==='ArrowLeft'||k==='ArrowRight'){const v=(T.tr||0)+(k==='ArrowRight'?20:-20)*n;if(v)T.tr=v;else delete T.tr;a.hint&&a.hint(`トラッキング ${T.tr||0}`)}
  else{const ld=T.ld||fs*1.25,v=Math.max(PT,ld+(k==='ArrowDown'?2:-2)*n*PT);T.ld=+v.toFixed(4);a.hint&&a.hint(`行送り ${(T.ld/PT).toFixed(1)} pt`)}return true});remember(T)}
function align(T,k){const a=A();if(!a||!T)return;const v={l:'start',c:'middle',r:'end',j:'jl',f:'ja'}[k]||k;a.apply(()=>{if(v==='start')delete T.al;else T.al=v;return true});remember(T)}
document.addEventListener('keydown',e=>{const a=A();if(!a||!a.sel||a.sel.type!=='text'||e.defaultPrevented)return;const t=e.target;if(t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.tagName==='SELECT'||t.isContentEditable))return;const T=(a.st.texts||[]).find(x=>x.id===a.sel.t);if(!T)return;const M=e.metaKey||e.ctrlKey;
  if(e.altKey&&!M&&/^Arrow/.test(e.key)){e.preventDefault();e.stopImmediatePropagation();nudge(T,e.key,e.shiftKey);return}
  if(M&&e.shiftKey&&!e.altKey){const c=(e.code||'').replace('Key','').toLowerCase();if('lcrjf'.includes(c)&&c.length===1){e.preventDefault();e.stopImmediatePropagation();align(T,c);return}if(c==='o'){e.preventDefault();e.stopImmediatePropagation();outline(T)}}},true);
PS.text={bb:T=>BB.get(T),bbSet:(T,b)=>BB.set(T,b),nudge,align,svg,layout,measure,lineW,newStyle,remember,fixRuns,setRange,outline,loadFonts,fonts:()=>FONTS,famCss,cssFont,base,PT,styleW};
loadFonts();
})();
