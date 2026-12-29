/* 2D 型紙エディタ（SVG）：イラストレーター式の操作
   V 選択 / A ダイレクト選択 / P ペン / M 長方形 / L 楕円 / N 縫製 / D ダーツ / T タック / K 切り開き / I 計測 / H 手のひら / Z ズーム */
(()=>{
const G=PS.G;
const GRC=['#5bc0ff','#ff7ac8','#7ddc7a','#ffb84d','#c58bff','#4de0c8'];
const SEAMC=['#ff6b5b','#ffb84d','#5bc0ff','#7ddc7a','#c58bff','#ff7ac8','#4de0c8','#f2e35b'];
const E={view:{x:-110,y:-20,w:220,h:150}};
let svg,app,drag=null,pre=null,pen=null,space=false,hover=null,cdraft=null,cutp=null;
const pc=id=>app.st.pieces.find(p=>p.id===id);
/* ---------- ⌘ を押している間だけ選択ツール（イラレと同じ） ----------
   どのツールでも ⌘ の間は、最後に使った選択ツール（V か A）になり、離すと元のツールに戻る。V のときは A に、A のときは V になる。
   描きかけのペンのパスはそのまま残り、⌘ でその点やハンドルを直せる。 */
const MACK=/Mac|iP(hone|ad|od)/.test(navigator.platform||navigator.userAgent||'');
const cmdOn=e=>!!(e.metaKey||(!MACK&&e.ctrlKey));
let tmp=null;
function tmpOn(){if(tmp||drag||space||pre||cdraft||cutp||app.connecting)return;const a=document.activeElement;if(a&&a.matches&&a.matches('input,textarea,[contenteditable]'))return;
  const t=app.tool;tmp={raw:app.toolRaw||t,used:false};app.tool=t==='select'?'direct':t==='direct'?'select':E.lastSelT||'select';hovA=null;hovKey='';if(pen)pen.cur=null;delete svg.dataset.pc;render()}
function tmpOff(){if(!tmp)return;const o=tmp;tmp=null;app.tool=o.raw;hovA=null;hovKey='';render();if(o.used&&app.panel)app.panel()}
E.tmpEnd=()=>{if(tmp){app.tool=tmp.raw;tmp=null}};E.isTmp=()=>!!tmp;
/* ⌘ で同じ所をもう一度クリック：重なっている下のパーツ・線を順に選ぶ（イラレと同じ） */
function cmdCycle(e,moved){const c=E._cc,q=toSvg(e);if(moved||e.shiftKey||e.altKey){E._cc=null;return}
  const L=[];for(let k=app.st.pieces.length-1;k>=0;k--){const P=app.st.pieces[k];if(P.hidden||P.locked)continue;const x=q.x-P.ox,y=q.y-P.oy;if(P.kind==='line'){const d=G.nearestAnchorEdge(P,x,y);if(d&&Math.hypot(d.x-x,d.y-y)<5*px())L.push(P.id)}else if(G.inside(G.flat(P.pts),x,y))L.push(P.id)}
  if(c&&L.length>1&&Math.hypot(c.x-e.clientX,c.y-e.clientY)<6){const id=L[(L.indexOf(c.id)+1)%L.length];E._cc={x:e.clientX,y:e.clientY,id};app.select({type:'piece',p:id});app.hint(`下に重なっている「${pc(id).name}」を選びました（⌘クリックで順に切り替え）`);render();return}
  E._cc={x:e.clientX,y:e.clientY,id:app.sel.p||L[0]}}
/* ⌥（複製）はドラッグの途中で押しても離しても効く（イラレと同じ：離した時に ⌥ を押していれば複製）。内部線・図形・ボタン・プリント・文字・ガイド用 */
function liveDup(d,on){if(!!d.dup===!!on)return;const J=x=>JSON.parse(JSON.stringify(x));d.dup=!!on;d.jn=null;
  if(d.k==='lmove'){const ar=d.P.lines;if(on){const np=G.uid('lp'),i=Math.max(0,d.grp.indexOf(d.L)),C=d.grp.map(x=>{const c=J(x);c.id=G.uid('l');if(x.path)c.path=np;return c});d.grp.forEach((x,j)=>{x.a={...d.O[j].a};x.b={...d.O[j].b}});ar.push(...C);d.org=d.grp;d.orgI=i;d.grp=C;d.L=C[i]}
    else{d.org.forEach((x,j)=>{x.a={...d.grp[j].a};x.b={...d.grp[j].b}});for(const c of d.grp)ar.splice(ar.indexOf(c),1);d.grp=d.org;d.L=d.grp[d.orgI]}if(d.skip)d.skip=d.L;app.sel={type:'line',p:d.P.id,l:d.L.id};return}
  if(d.k==='guide'){const ar=app.st.guides;if(on){const c=J(d.g);c.id=G.uid('gd');for(const k in d.g)delete d.g[k];Object.assign(d.g,J(d.o));ar.push(c);d.org=d.g;d.g=c}else{const id=d.org.id;ar.splice(ar.indexOf(d.g),1);Object.assign(d.org,J(d.g),{id});d.g=d.org}app.sel={type:'guide',g:d.g.id};return}
  if(d.k==='btn'){const B0=on?d.B:d.org,P=d.P,T=[[app.st.texts,'tx',b=>({type:'text',t:b.id})],...(P?[[P.prints,'r',b=>({type:'prt',p:P.id,r:b.id})],[P.buttons,'b',b=>({type:'btn',p:P.id,b:b.id})],[P.shapes,'sh',b=>({type:'ishape',p:P.id,s:b.id})]]:[])].find(x=>(x[0]||[]).includes(B0));if(!T)return;const ar=T[0];
    if(on){const c=J(d.B);c.id=G.uid(T[1]);delete c.auto;d.B.x=d.o.x;d.B.y=d.o.y;ar.push(c);d.org=d.B;d.B=c}else{d.org.x=d.B.x;d.org.y=d.B.y;ar.splice(ar.indexOf(d.B),1);d.B=d.org}if(d.skip)d.skip=d.B;app.sel=T[2](d.B)}}
const LDUP=['lmove','guide','btn'];
/* 動かした量（⌘D の繰り返し用） */
function dragDelta(d){if(d.k==='lmove')return[d.grp[0].a.x-d.O[0].a.x,d.grp[0].a.y-d.O[0].a.y];if(d.k==='btn')return[d.B.x-d.o.x,d.B.y-d.o.y];if(d.k==='guide'){const g=d.g,o=d.o;return g.k==='h'?[0,g.pos-o.pos]:g.k==='v'?[g.pos-o.pos,0]:g.k==='a'?[g.x-o.x,g.y-o.y]:[g.pts[0].x-o.pts[0].x,g.pts[0].y-o.pts[0].y]}return null}
/* 拡大・縮小ツールの ⇧：斜めにドラッグ＝縦横比を保つ、横（縦）にドラッグ＝横（縦）だけ（イラレと同じ） */
function sclShift(d,q){const dx=Math.abs(q.x-d.q0.x),dy=Math.abs(q.y-d.q0.y),v=d.v0,c=d.c;if(dy<dx*.414&&Math.abs(v.x)>.3)return[(q.x-c.x)/v.x,1];if(dx<dy*.414&&Math.abs(v.y)>.3)return[1,(q.y-c.y)/v.y];const k=Math.hypot(q.x-c.x,q.y-c.y)/d.d0;return[k,k]}

const pieceAt=(q,lines)=>{for(let k=app.st.pieces.length-1;k>=0;k--){const P=app.st.pieces[k];if(P.hidden)continue;if(P.kind==='line'){if(!lines)continue;const d=G.nearestAnchorEdge(P,q.x-P.ox,q.y-P.oy);if(d&&Math.hypot(d.x-(q.x-P.ox),d.y-(q.y-P.oy))<5*px())return P;continue}if(G.inside(G.flat(P.pts),q.x-P.ox,q.y-P.oy))return P}return null};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const px=()=>E.view.w/Math.max(1,svg.clientWidth);
const toSvg=e=>{const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(svg.getScreenCTM().inverse())};E.toSvg=toSvg;
const st0=()=>app.st;const esc2=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));let hovA=null,hovKey='';const HOVT=['direct','curve','aadd','adel','aconv','pen','seg','notch','sew','msew','stitch','iline','dart','tuck','pleat','select'],HOVE=['direct','curve','aadd','seg','notch','sew','msew','stitch','dart','tuck','pleat'];const local=(P,q)=>({x:q.x-P.ox,y:q.y-P.oy});
/* カーブツール：なめらかな点（auto）のハンドルを、となりの2点から自動で決める（イラストレーターの曲線ツールと同じ考え方） */
const autoH=(pts,i,closed)=>{const n=pts.length,p=pts[i];if(!p||!p.auto)return;const a=closed||i>0?pts[(i-1+n)%n]:null,b=closed||i<n-1?pts[(i+1)%n]:null;
  if(!a||!b||n<3&&!closed){if(b){p.ho={x:(b.x-p.x)/3,y:(b.y-p.y)/3};delete p.hi}else if(a){p.hi={x:(a.x-p.x)/3,y:(a.y-p.y)/3};delete p.ho}return}
  let dx=b.x-a.x,dy=b.y-a.y;const L=Math.hypot(dx,dy)||1;dx/=L;dy/=L;const la=Math.hypot(p.x-a.x,p.y-a.y)/3,lb=Math.hypot(b.x-p.x,b.y-p.y)/3;p.hi={x:-dx*la,y:-dy*la};p.ho={x:dx*lb,y:dy*lb};p.smooth=true};
const autoAround=(P,i)=>{const n=P.pts.length;for(const j of [i-1,i,i+1])autoH(P.pts,(j+n)%n,true)};
/* 描いている途中の ⌘Z：1つ前の点に戻る（イラレと同じ。描いたパスはそのまま） */E.drawUndo=()=>{if(cutp){cutBack();return true}if(pen&&pen.pts.length){pen.pts.pop();if(!pen.pts.length)pen=null;app.hint&&app.hint(pen?`点を1つ戻しました（残り ${pen.pts.length}）`:'描き始めに戻りました');render();return true}if(cdraft&&cdraft.pts.length){cdraft.pts.pop();if(!cdraft.pts.length)cdraft=null;render();return true}if(pre&&pre.k==='line'&&pre.click){pre=null;render();return true}return false};
/* 曲率ツール（イラレと同じ）：最初の点をクリックで閉じたパーツ、Enter・Esc・ほかのツールでは開いたパス（線）のまま終わる */
E.curveDone=(closed)=>{if(!cdraft)return false;const d=cdraft;cdraft=null;closed=closed===true;if(d.pts.length<(closed?3:2)){render();app.hint(closed?'点が3つ以上必要です':'点が2つ以上必要です');return true}
  const pts=d.pts.map(p=>({x:p.x,y:p.y,auto:!p.corner}));pts.forEach((p,i)=>autoH(pts,i,closed));const b=G.bbox(G.flat(pts));
  app.apply(()=>{const P=PS.newPiece((closed?'パーツ':'内部線 ')+(app.st.pieces.length+1),[],closed?{ox:b.x0,oy:b.y0,color:'#5a7b8a',top:1.45}:{ox:b.x0,oy:b.y0,kind:'line',fabric:null,color:'none'});if(!closed){delete P.lines;P.open=true;P.no3d=true}P.pts=pts.map(p=>{const q=G.P(p.x-b.x0,p.y-b.y0);if(p.hi)q.hi=p.hi;if(p.ho)q.ho=p.ho;if(p.auto){q.smooth=true;q.auto=true}return q});app.st.pieces.push(P);const M=closed?null:app.healLoop(P);app.select({type:'piece',p:(M||P).id});return true});
  app.hint(closed?'曲率ツールで閉じたパーツを作りました':'線を作りました。最初の点をクリックするとパーツになります');return true};
/* 辺をドラッグして曲げる（イラストレーターのセグメントのドラッグと同じ）：つかんだ位置 t の点がカーソルに来るよう両端のハンドルを動かす */
const bendStart=(P,i,q,e)=>{const n=P.pts.length,a=P.pts[i],b=P.pts[(i+1)%n],l=local(P,q),c=G.curve(a,b)||[a,{x:a.x+(b.x-a.x)/3,y:a.y+(b.y-a.y)/3},{x:b.x+(a.x-b.x)/3,y:b.y+(a.y-b.y)/3},b];
  let bt=.5,bd=1e9;for(let k=1;k<40;k++){const t=k/40,u=1-t,x=u*u*u*c[0].x+3*u*u*t*c[1].x+3*u*t*t*c[2].x+t*t*t*c[3].x,y=u*u*u*c[0].y+3*u*u*t*c[1].y+3*u*t*t*c[2].y+t*t*t*c[3].y,d=(x-l.x)**2+(y-l.y)**2;if(d<bd){bd=d;bt=t}}
  return{k:'bend',P,i,t:Math.max(.12,Math.min(.88,bt)),q0:l,h1:{x:c[1].x-a.x,y:c[1].y-a.y},h2:{x:c[2].x-b.x,y:c[2].y-b.y},snap:JSON.stringify(app.st)}};
const bendTo=(d,q)=>{const P=d.P,n=P.pts.length,a=P.pts[d.i],b=P.pts[(d.i+1)%n],l=local(P,q),dx=l.x-d.q0.x,dy=l.y-d.q0.y;if(!d.moved&&Math.hypot(dx,dy)<3*px())return;d.moved=true;if(!d.sm)d.sm=[a,b].filter((p,k)=>p[k?'ho':'hi']&&linkedH(P,P.pts.indexOf(p)));
  const t=d.t,u=1-t,al=1/(3*t*u*(u*u+t*t)),k1=al*u,k2=al*t;a.ho={x:d.h1.x+dx*k1,y:d.h1.y+dy*k1};b.hi={x:d.h2.x+dx*k2,y:d.h2.y+dy*k2};
  /* なめらかな点は反対側のハンドルも一直線に保つ */for(const [p,hk,ok] of [[a,'ho','hi'],[b,'hi','ho']]){delete p.auto;if(d.sm?d.sm.includes(p):p.smooth&&p[ok]){const L=Math.hypot(p[ok].x,p[ok].y),D=Math.hypot(p[hk].x,p[hk].y)||1;p[ok]={x:-p[hk].x/D*L,y:-p[hk].y/D*L}}}
  render();app.panel()};
/* 文字列のおおよその幅（全角=1, 半角=0.6 文字分） */
/* 線の先端（矢印の種類と倍率）：使っている組み合わせだけマーカーを作る。色は線の色に合わせる（イラレの線パネルと同じ） */
const AHD={arrow:['M0 0L10 5L0 10z',5],tri:['M0 1.5L10 5L0 8.5z',6],circle:['M5 1.5a3.5 3.5 0 1 0 .01 0z',5],square:['M1.5 1.5h7v7h-7z',5],bar:['M4 0h2v10h-2z',5]};
const arKey=(P,v)=>{const t=v===true?'arrow':v;if(!AHD[t])return null;return 'ah-'+t+'-'+(P.arSc||100)+'-'+String(P.stroke||'#e4e4e4').replace(/[^0-9a-z]/gi,'')};
function arDefs(st){const seen=new Set();let d='';for(const P of st.pieces||[]){if(P.kind!=='line')continue;for(const v of [P.arS,P.arE]){if(!v)continue;const k=arKey(P,v);if(!k||seen.has(k))continue;seen.add(k);const t=v===true?'arrow':v,[pd,rx]=AHD[t],m=6*(P.arSc||100)/100;d+=`<marker id="${k}" viewBox="0 0 10 10" refX="${rx}" refY="5" markerWidth="${m}" markerHeight="${m}" orient="auto-start-reverse"><path d="${pd}" fill="${P.stroke||'#e4e4e4'}"/></marker>`}}return d}
const LBOX={},txtW=t=>{let w=0;for(const ch of String(t))w+=ch.charCodeAt(0)>255?1:.6;return w};
const txEdgeAt=q=>{const u=px();let bd=5*u,best=null;for(const P of app.st.pieces){if(P.hidden||P.locked)continue;const ne=G.nearestAnchorEdge(P,q.x-P.ox,q.y-P.oy);if(ne&&ne.d!=null&&ne.d<bd){bd=ne.d;best={P,ne}}}return best};E.txEdgeAt=txEdgeAt;
const txAbs=T=>{const P=T.p&&app.st.pieces.find(Q=>Q.id===T.p);return P?{x:T.x+P.ox-(T.ox0||0),y:T.y+P.oy-(T.oy0||0)}:{x:T.x,y:T.y}};E.txAbs=txAbs;
const wrapT=T=>{const L=String(T.t||'').split('\n');if(!T.w)return L;const fs=T.s||2,o=[];for(const ln of L){let cur='';for(const ch of ln){if(cur&&txtW(cur+ch)*fs>T.w){o.push(cur);cur=ch}else cur+=ch}o.push(cur)}return o};
/* 多角形 F を高さ y で横に切ったとき、x=cx を含む区間の幅（なければ外形の幅） */
const spanAt=(F,y,cx)=>{const xs=[];for(let i=0;i<F.length;i++){const a=F[i],b=F[(i+1)%F.length];if((a.y<=y)!==(b.y<=y))xs.push(a.x+(y-a.y)/(b.y-a.y)*(b.x-a.x))}xs.sort((a,b)=>a-b);
  for(let i=0;i+1<xs.length;i+=2)if(xs[i]<=cx&&cx<=xs[i+1])return xs[i+1]-xs[i];if(xs.length>=2)return xs[xs.length-1]-xs[0];const bb=G.bbox(F);return bb.w};
/* クリック位置のいちばん近いアンカー（画面上 tol px 以内）。選んでいる・編集できるパーツを優先 */
E.delAnchor=(P,i,noApply)=>{const n=P.pts.length,op=P.open||P.kind==='line';if(n<=(op?2:3)){app.hint(op?'2点より少なくはできません':'3点より少なくはできません');return false}const id=P.pts[i].id,pv=P.pts[(i-1+n)%n],nx=P.pts[(i+1)%n],me=P.pts[i];
  const pick=q=>{const o=q.from===id?q.to:q.from;let A=Math.hypot(pv.x-me.x,pv.y-me.y)<=Math.hypot(nx.x-me.x,nx.y-me.y)?pv:nx;if(A.id===o)A=A===pv?nx:pv;return A.id===o?null:A.id};
  const fix=()=>{let bad=0;const sides=[];for(const m of app.st.seams||[])for(const x of [m.a,m.b])if(x)sides.push(...G.parts(x));for(const t of P.stitches||[])if(t.side)sides.push(t.side);for(const q of sides){if(q.line||(q.p&&q.p!==P.id))continue;if(q.from!==id&&q.to!==id)continue;const r=pick(q);if(!r){bad=1;continue}if(q.from===id)q.from=r;else q.to=r}
    if(bad)app.st.seams=app.st.seams.filter(m=>![m.a,m.b].some(x=>x&&G.parts(x).some(q=>q.p===P.id&&(q.from===id||q.to===id))));P.pts.splice(i,1);if(P.saE)delete P.saE[id];return true};
  if(noApply)return fix();app.apply(()=>{fix();app.select({type:'piece',p:P.id});return true});return true};
/* 内部線の端・パスのガイドの点のうち、パーツのアンカーより近いものを探す（同じ距離ならパーツの点を優先） */
const nearOtherAnchor=(q,tol)=>{const u=px(),lim=(tol*u)**2,LY=id=>id&&(app.st.layers||[]).find(x=>x.id===id),hid=it=>it.hidden||(LY(it.lyr)||{}).hidden,lk=it=>it.locked||(LY(it.lyr)||{}).locked;let bd=lim,best=null;
  for(const P of app.st.pieces){if(P.hidden||(LY(P.lyr)||{}).hidden)continue;P.pts.forEach(p=>{const d=(p.x+P.ox-q.x)**2+(p.y+P.oy-q.y)**2;if(d<=bd){bd=d;best=null}})}
  for(const P of app.st.pieces){if(P.hidden||P.locked||(LY(P.lyr)||{}).hidden||(LY(P.lyr)||{}).locked)continue;for(const L of P.lines||[]){if(hid(L)||lk(L)||!L.a||!L.b)continue;for(const k of ['a','b']){const d=(L[k].x+P.ox-q.x)**2+(L[k].y+P.oy-q.y)**2;if(d<bd){bd=d;best={k:'lend',P,L,e:k}}}}}
  if(app.opt.guides!==false&&!app.opt.glock)for(const g of app.st.guides||[]){if(g.k!=='path'||g.hidden||g.locked||(LY(g.lyr)||{}).hidden||(LY(g.lyr)||{}).locked)continue;(g.pts||[]).forEach((p,i)=>{const d=(p.x-q.x)**2+(p.y-q.y)**2;if(d<bd){bd=d;best={k:'gpt',g,i}}})}
  return best};
const nearAnchor=(q,tol)=>{const u=px(),lim=(tol*u)**2;let best=null,bd=lim;for(const P of app.st.pieces){if(P.hidden)continue;const pri=canEdit(P)?0:1;P.pts.forEach((p,i)=>{const d=(p.x+P.ox-q.x)**2+(p.y+P.oy-q.y)**2+pri*lim*.5;if(d<bd){bd=d;best={P,i}}})}return best};
/* さわれる範囲（画面の px）：イラレと同じく、マウスでは小さく正確に（アンカー 半径5・線 片側3）。指（タッチ）では今までどおり広め */
const hitTouch=()=>E.tch??(E.tch=!!(window.matchMedia&&matchMedia('(pointer:coarse)').matches)),HITT=['select','direct','ptrans','curve','aadd','adel','aconv'];
const hitA=()=>app.tool==='pen'||hitTouch()?8:5,hitE=(old)=>hitTouch()||!HITT.includes(app.tool)?old:6;
/* いまの場所を押したら何をつかむか（カーソルの形に使う。down と同じ順番）：hd ハンドル・pt アンカー・eh 辺や線・pc 塗り */
E.hitKind=(t,q)=>{const c=x=>t&&t.closest&&t.closest(x);if(c('.hd'))return'hd';if(q&&(nearOtherAnchor(q,hitA())||nearAnchor(q,hitA()))||c('.gpt,.lep'))return'pt';if(c('.eh,.ilh,.ish,.glh,.cpm'))return'eh';return c('.pc')?'pc':null};
/* 編集できるのは「Vで選んでいるパーツ」と、それに接続／連動しているパーツだけ */
/* 線の太さ：画面上の px（設定で px・pt・mm を選べる）。旧設定（倍率）は px に置き換え */
E.lineWv=()=>app.opt.lineWv??+(((app.opt.lineW??.6)*1.2)).toFixed(2);
E.wUF=()=>({px:1,pt:96/72,mm:96/25.4}[app.opt.lineWu||'px']||1);
/* 線の種類ごとの太さ（環境設定）。空なら元の太さ。単位は型紙の線と同じ */E.wpx=(k,def)=>{const v=+app.opt[k];return v>0?v*E.wUF():def};E.wDef={wIl:()=>E.lineWpx()/1.2,wSa:()=>1,wSm:()=>E.lineWpx()/1.2*1.4,wGd:()=>1,wGr:()=>1};
E.lineWpx=()=>Math.max(.05,E.lineWv()*({px:1,pt:96/72,mm:96/25.4}[app.opt.lineWu||'px']||1));
const selP=()=>app.sel&&app.sel.p?pc(app.sel.p):null;
const mates=P=>P?app.st.pieces.filter(Q=>Q===P||(P.conn&&Q.conn===P.conn)||(P.link&&Q.link===P.link)):[];
const canEdit=Q=>{const S=selP();return !S||mates(S).includes(Q)};
E.mates=mates;E.canEdit=canEdit;
const CONC=['#2f9e8f','#d9822b','#8f5bd6','#d64f7a','#3c8dde','#7a9a2a'];
const connColor=id=>{const ids=[...new Set(app.st.pieces.map(P=>P.conn).filter(Boolean))];return CONC[Math.max(0,ids.indexOf(id))%CONC.length]};
const connLabel=id=>{const ids=[...new Set(app.st.pieces.map(P=>P.conn).filter(Boolean))];return String.fromCharCode(65+Math.max(0,ids.indexOf(id))%26)};
E.connColor=connColor;E.connLabel=connLabel;
const nearestPiece=q=>{let best=null,bd=1e9;for(const P of app.st.pieces){if(P.hidden)continue;const F=G.flat(P.pts),r=G.nearestEdge(F,q.x-P.ox,q.y-P.oy);if(r.d<bd){bd=r.d;best=P}}return best};
/* スナップ：既存のアンカー（6px以内）→ 方眼 0.5cm（Altで無効） */
/* スナップ（イラレと同じ：ポイント・パス・スマートガイド・グリッド）。E.snapHit に吸い付いた場所と種類（アンカー・パス・中心・中点）を入れる */
const SN=k=>app.opt['snap_'+k]!==false&&!(k==='grid'&&!app.opt.snap);
/* 内部の図形（長方形・楕円・多角形）の目印になる点：角・辺の真ん中・中心（イラレと同じ） */
const shPts=(Sh,P)=>{const cx=Sh.x+Sh.w/2+P.ox,cy=Sh.y+Sh.h/2+P.oy,rx=Sh.w/2,ry=Sh.h/2,o=[];if(Sh.k==='rect'){for(const [sx,sy] of [[-1,-1],[1,-1],[1,1],[-1,1]])o.push({x:cx+sx*rx,y:cy+sy*ry,l:'アンカー',k:'a'});for(const [sx,sy] of [[0,-1],[1,0],[0,1],[-1,0]])o.push({x:cx+sx*rx,y:cy+sy*ry,l:'中点',k:'m'})}
  else if(Sh.k==='ell'){for(const [sx,sy] of [[0,-1],[1,0],[0,1],[-1,0]])o.push({x:cx+sx*rx,y:cy+sy*ry,l:'アンカー',k:'m'})}else{const n=Sh.n||6,V=[];for(let k=0;k<n;k++){const a=-Math.PI/2+k*2*Math.PI/n;V.push({x:cx+rx*Math.cos(a),y:cy+ry*Math.sin(a)})}V.forEach((v,k)=>{o.push({...v,l:'アンカー',k:'a'});const w=V[(k+1)%n];o.push({x:(v.x+w.x)/2,y:(v.y+w.y)/2,l:'中点',k:'m'})})}
  o.push({x:cx,y:cy,l:'中心',k:'c'});return o};E.shPts=shPts;
/* 内部の図形の輪郭（閉じた折れ線）。(ox,oy)＝パーツの位置 */
const shPoly=(Sh,ox,oy)=>{const cx=Sh.x+Sh.w/2+ox,cy=Sh.y+Sh.h/2+oy,rx=Sh.w/2,ry=Sh.h/2;if(Sh.k==='rect')return[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>({x:cx+a*rx,y:cy+b*ry}));const n=Sh.k==='ell'?48:Sh.n||6,V=[];for(let k=0;k<n;k++){const a=-Math.PI/2+k*2*Math.PI/n;V.push({x:cx+rx*Math.cos(a),y:cy+ry*Math.sin(a)})}return V};
/* 吸い付く範囲（図面の単位）：設定の px（前の既定 7 は新しい既定 12 として扱う）。縮小表示では最大 1.6 倍まで広げ、離れて見ていてもスナップする（広げすぎると遠くから吸い付いて止まって見えるので控えめに） */
const snapTolPx=()=>{const t=+app.opt.snapTol;return !t||t===7?12:t};
/* 置いてある物を動かすドラッグ（パーツ・ガイド・内部線・点・辺など）：近づいても引き寄せず、線や点が重なった瞬間だけ少し止まる。もう少し引っぱると抜ける（join.js の detent）。
   CN＝このコマで近くにある「重なる相手」の一覧（snapPt が magCollect で集める）。描く道具（ペン・長方形・カットなど）も同じ考え方（toolSnap） */
const MAGK=new Set(['guide','newguide','gpt','gseg','seg','move','btn','cpt','mix','pts','pt','lmove','lend','hd','pull']);
const magOn=()=>!!drag&&MAGK.has(drag.k);let CN=[],cnRef=0,cnGrid=false,magQ=null,noMag=false,spdV=0,spdE=null;
/* コマのはじめ：カーソルとのずれ（抜けた時の残り）を引いた位置にする。動かし始めの 3px 分も、いきなり飛ばずにそこから動く */
function magBegin(e,q){CN=[];cnRef=0;cnGrid=false;if(!magOn()){magQ=q;return q}noMag=!!(e.metaKey||e.ctrlKey);const d=drag,D=d.mg||(d.mg=PS.join.newD()),l=D.lag;
  /* 中心の印を持って動かす時（hp＝中心）：イラレと同じで、中心がいつもカーソルの真下に来る。引っかかったあとも、持った所からずれない */if(d.hp){if(!D.init&&Math.hypot(q.x-d.q0.x,q.y-d.q0.y)>=3*px()){D.init=1;d.moved=true;d.q0={...d.q0,x:d.hp.x,y:d.hp.y}}return magQ=D.init?q:{...q,x:d.q0.x,y:d.q0.y}}
  if(!D.init&&d.q0&&!d.moved&&!d.dup){const x=q.x-d.q0.x,y=q.y-d.q0.y,h=Math.hypot(x,y),th=(d.k==='move'||d.k==='btn'?(+app.opt.dragTh||3):3)*px();if(h>=th&&h>0){D.init=1;d.moved=true;l.x=x/h*th;l.y=y/h*th;
      /* 点・ハンドルは、つかんだ所と点のずれも引く（つかんだ瞬間に点が動かない） */const P=d.P,p=P&&P.pts&&P.pts[d.i],a=d.k==='pt'?p:d.k==='hd'&&p&&p[d.hk]?{x:p.x+p[d.hk].x,y:p.y+p[d.hk].y}:null;if(a){l.x+=d.q0.x-a.x-P.ox;l.y+=d.q0.y-a.y-P.oy}}}
  /* 大きく速く動かしている間に、ずれを少しずつカーソルへ戻す */if(D.lq&&spdV>.6&&!D.H.length){const v=Math.hypot(l.x,l.y),m=Math.hypot(q.x-D.lq.x,q.y-D.lq.y)*.3,k=v>m?1-m/v:0;l.x*=k;l.y*=k}D.lq={x:q.x,y:q.y};
  return magQ={...q,x:q.x-l.x,y:q.y-l.y}}
/* 重なる相手を集める。q＝動かしている点（どれも同じだけ動くので、複数の点の分をまとめて使える） */
const magR=()=>(PS.join.hold(app.opt)+14)*px();
/* パスのガイドの辺の真ん中 */
const gMid=g=>{const o=[],n=g.pts.length;for(let i=0;i<(g.closed?n:n-1);i++){const a=g.pts[i],b=g.pts[(i+1)%n];if(!G.curve(a,b))o.push({x:(a.x+b.x)/2,y:(a.y+b.y)/2});else{const m=G.sample([...G.segPts(g.pts,i),b],3)[1];if(m)o.push({x:m.x,y:m.y})}}return o};
function magCollect(q,skip,skipP,SP,SK){const r=magR(),o=app.opt,n0=cnRef++,al=o.smart!==false&&n0<3?new Map():null;
  const ax=(x,y,l)=>{if(!al)return;if(Math.abs(x-q.x)<r){const k='x'+x.toFixed(3);if(!al.has(k))al.set(k,{nx:1,ny:0,g:x-q.x,rk:6,w:.5,hit:{x,y:q.y,label:l==='中心'?'中心に整列':'整列'},ag:{x,o:{x,y}}})}if(Math.abs(y-q.y)<r){const k='y'+y.toFixed(3);if(!al.has(k))al.set(k,{nx:0,ny:1,g:y-q.y,rk:6,w:.5,hit:{x:q.x,y,label:l==='中心'?'中心に整列':'整列'},ag:{y,o:{x,y}}})}};
  const pt=(x,y,l)=>{if(o.snap_pt!==false&&Math.abs(x-q.x)<r&&Math.abs(y-q.y)<r)CN.push({p:1,x:x-q.x,y:y-q.y,rk:l==='アンカー'?0:1,w:1,hit:{x,y,label:l}})};
  const sg=(ax0,ay0,bx,by,l,cv)=>{const ux=bx-ax0,uy=by-ay0,L=Math.hypot(ux,uy);if(L<1e-9)return;const t=((q.x-ax0)*ux+(q.y-ay0)*uy)/L;if(t<-.02*r||t>L+.02*r)return;const nx=-uy/L,ny=ux/L,g=(ax0-q.x)*nx+(ay0-q.y)*ny;if(Math.abs(g)<r)CN.push({nx,ny,g,rk:3,w:1,cv,hit:{x:q.x+nx*g,y:q.y+ny*g,label:l}})};
  const path=o.snap_path!==false,poly=(F,cl,X,Y,l)=>{for(let i=0;i<(cl?F.length:F.length-1);i++){const a=F[i],b=F[(i+1)%F.length];sg(a.x+X,a.y+Y,b.x+X,b.y+Y,l,F.length>24)}};
  for(const P of app.st.pieces){if(P.hidden||SP(P)||!P.pts.length)continue;const X=P.ox,Y=P.oy,n=P.pts.length,op=P.open||G.isLine(P),ex=adjE(P,skip);
    for(const p of P.pts)if(!SK(p)){pt(p.x+X,p.y+Y,'アンカー');ax(p.x+X,p.y+Y,'アンカー')}
    for(const L of P.lines||[]){if(SK(L)||L.hidden)continue;for(const p of [L.a,L.b]){pt(p.x+X,p.y+Y,'アンカー');ax(p.x+X,p.y+Y,'アンカー')}pt((L.a.x+L.b.x)/2+X,(L.a.y+L.b.y)/2+Y,'中点');if(path)sg(L.a.x+X,L.a.y+Y,L.b.x+X,L.b.y+Y,'パス')}
    for(let i=0;i<(op?n-1:n);i++){if(ex&&ex.has(i))continue;const a=P.pts[i],b=P.pts[(i+1)%n];if(!G.curve(a,b))pt((a.x+b.x)/2+X,(a.y+b.y)/2+Y,'中点');else{const m=G.sample([...G.segPts(P.pts,i),b],3)[1];if(m)pt(m.x+X,m.y+Y,'中点')}}
    if(!ex&&!P._fk){const bb=G.bbox(G.flat(P.pts));pt(bb.cx+X,bb.cy+Y,'中心');ax(bb.cx+X,bb.cy+Y,'中心')}
    for(const Sh of P.shapes||[])if(!Sh.hidden&&!SK(Sh)){for(const t of shPts(Sh,P))pt(t.x,t.y,t.l);if(path)poly(shPoly(Sh,X,Y),true,0,0,'パス')}
    if(path){if(ex)for(const[a,b]of edgeSegs(P,ex))sg(a.x+X,a.y+Y,b.x+X,b.y+Y,'パス',true);else poly(G.flat(P.pts,op),!op,X,Y,'パス')}}
  if(o.guides!==false)for(const g of app.st.guides||[]){if(g.hidden||g===skipP||SK(g))continue;
    if(g.k==='h'){const y=g.pos-q.y;if(Math.abs(y)<r)CN.push({nx:0,ny:1,g:y,rk:4,w:1,hit:{x:q.x,y:g.pos,label:'ガイド'}})}
    else if(g.k==='v'){const x=g.pos-q.x;if(Math.abs(x)<r)CN.push({nx:1,ny:0,g:x,rk:4,w:1,hit:{x:g.pos,y:q.y,label:'ガイド'}})}
    else if(g.k==='a'){const L=gLine(g),k=(q.x-L.x)*L.dx+(q.y-L.y)*L.dy,l=60*r;sg(L.x+L.dx*(k-l),L.y+L.dy*(k-l),L.x+L.dx*(k+l),L.y+L.dy*(k+l),'ガイド')}
    else if(g.k==='path'&&g.pts){for(const p of g.pts)if(!SK(p)){pt(p.x,p.y,'アンカー');ax(p.x,p.y,'アンカー')}if(g.pts.length>1&&!g.pts.some(SK)){for(const m of gMid(g))pt(m.x,m.y,'中点');if(g.closed){const b=G.bbox(G.flat(g.pts));pt(b.cx,b.cy,'中心');ax(b.cx,b.cy,'中心')}}if(path&&!g.pts.some(SK))poly(G.flat(g.pts,!g.closed),g.closed,0,0,'パス')}}
  if(al)CN.push(...al.values());if(!cnGrid){cnGrid=true;magGrid(q)}}
/* 方眼（0.5cm）：線の間が画面で 16px より狭い時は、いつもどこかで止まってしまうので使わない */
function magGrid(q){if(!app.opt.snap||.5/px()<16)return;const r=magR(),X=Math.round(q.x*2)/2,Y=Math.round(q.y*2)/2;if(Math.abs(X-q.x)<r)CN.push({nx:1,ny:0,g:X-q.x,rk:8,w:.5});if(Math.abs(Y-q.y)<r)CN.push({nx:0,ny:1,g:Y-q.y,rk:8,w:.5})}
/* 描く道具（ペン・曲線・長方形・カット・計測・縫い線など）：近づいても引き寄せず、カーソルの先が点の印や線に触れたら止まる。もう少し動かすと抜けてカーソルの所へ戻る。
   指で押す時は先に動かして触れることができないので、触れたとみなす範囲を広くする */
let TS={k:null,D:null},ptrT='mouse';
const fing=()=>ptrT==='touch',tchR=()=>(fing()?12:4)*px();
function toolSnap(q,e,skip,skipP,SP,SK){/* 描き始めの点に触れたら閉じる */for(const D of [pen,cutp])if(D&&D.pts.length>2&&(!drag||drag.k!=='penmv')){const f=D.pts[0];if(Math.hypot(f.x-q.x,f.y-q.y)<tchR())return{x:f.x,y:f.y,snapped:true,first:true}}
  const key=drag||app.tool,u=px(),o=app.opt;if(TS.k!==key)TS={k:key,D:PS.join.newD()};CN=[];cnRef=0;cnGrid=false;magCollect(q,skip,skipP,SP,SK);
  /* 描いている最後の点から：縦・横・45°・近くの線と平行／垂直になる向き */if(o.smart!==false&&!(e&&e.shiftKey)){const src=pen&&pen.pts.length?pen.pts[pen.pts.length-1]:cdraft&&cdraft.pts.length?cdraft.pts[cdraft.pts.length-(drag&&drag.k==='cnew'?2:1)]:null,R=magR();
    if(src&&(!drag||drag.k!=='penmv')&&Math.hypot(q.x-src.x,q.y-src.y)>12*u){const ln=(ux,uy,label,ref)=>{const nx=-uy,ny=ux,g=(src.x-q.x)*nx+(src.y-q.y)*ny;if(Math.abs(g)<R){const to={x:q.x+nx*g,y:q.y+ny*g};CN.push({nx,ny,g,rk:ref?7:5,w:.5,hit:{...to,label},ag:[{a:1,o:{x:src.x,y:src.y},to},...(ref?[{a:1,o:ref.A,to:ref.B,ref:1}]:[])]})}},H=Math.SQRT1_2;
      ln(1,0,'整列');ln(0,1,'整列');ln(H,H,'角度');ln(H,-H,'角度');
      if(o.smartPar!==false){const R2=(260*u)**2,seg=(a,b,X,Y)=>{const A={x:a.x+X,y:a.y+Y},B={x:b.x+X,y:b.y+Y},L=Math.hypot(B.x-A.x,B.y-A.y);if(L<4*u)return;const mx=(A.x+B.x)/2,my=(A.y+B.y)/2;if((mx-q.x)**2+(my-q.y)**2>R2&&(mx-src.x)**2+(my-src.y)**2>R2)return;const x=(B.x-A.x)/L,y=(B.y-A.y)/L;for(const[ux,uy,l]of[[x,y,'平行'],[-y,x,'垂直']]){if(Math.abs(ux)<.02||Math.abs(uy)<.02||Math.abs(Math.abs(ux)-Math.abs(uy))<.02)continue;ln(ux,uy,l,{A,B})}};
        for(const P of app.st.pieces){if(P.hidden)continue;const n=P.pts.length,m=P.open||P.kind==='line'?n-1:n;for(let i=0;i<m;i++){const a=P.pts[i],b=P.pts[(i+1)%n];if(!a.ho&&!b.hi)seg(a,b,P.ox,P.oy)}for(const L of P.lines||[])if(!L.hidden)seg(L.a,L.b,P.ox,P.oy)}
        for(const g of o.guides!==false&&app.st.guides||[])if(g.k==='path'&&!g.hidden)for(let i=0;i+1<g.pts.length;i++)seg(g.pts[i],g.pts[i+1],0,0)}}}
  const D=TS.D,tp=fing()?{p:12,l:7}:{p:3,l:1.5},S=Math.max(PS.join.hold(o),fing()?22:0),dn=!e||e.type!=='pointermove',z=PS.join.detent(D,q,CN,{u,S:S*u,fresh:dn||spdV<.6,touch:{p:tp.p*u,l:tp.l*u}}),x=q.x+z.x,y=q.y+z.y,V=D.H.filter(h=>h.hit);
  if(V.length){E.snapHit={x,y,label:V.length>1?'交点':V[0].hit.label};const ag=V.flatMap(h=>h.ag?h.ag:[]);E.alignG=ag.length?ag:null}
  return{x,y,snapped:V.length>0}}
/* 集めた相手から、このコマで止まる位置（カーソルからのずらし量）を決め、止まっている間だけ目印を出す */
function magRun(cons){const D=drag.mg||(drag.mg=PS.join.newD());E.snapHit=null;E.alignG=null;if(noMag){D.H=[];D.prev=[];D.po=null;return{x:0,y:0}}
  const u=px(),hp=drag.hp;if(hp)cons=cons.filter(c=>!c.p||Math.hypot(magQ.x+c.x-hp.x,magQ.y+c.y-hp.y)>1e-3);
  /* 中心を持っている時は、カーソルがアンカーに近づいたら中心がぴったり合い、離すとカーソルの下へ戻る */const z=PS.join.detent(D,magQ,cons,hp?{u,S:Math.max(fing()?22:10,PS.join.hold(app.opt))*u,fresh:spdV<1.5,touch:{p:(fing()?12:6)*u,l:2*u}}:{u,S:PS.join.hold(app.opt)*u,fresh:spdV<.6});
  for(const h of D.H)if(h.hit&&!E.snapHit)E.snapHit=h.hit;const ag=D.H.flatMap(h=>h.ag?h.ag:[]);if(ag.length&&E.snapHit)E.alignG=ag;return z}
function soft(x,y,rad){if(!magOn()||!E.snapHit)return{x,y};const D=drag.mg||(drag.mg=PS.join.newD());
  if(rad){/* 向きを決めて動かしている時：その向きの上だけで止まる */const h=E.snapHit,g=E.alignG,L=Math.hypot(x,y);if(L>1e-9)D.ln={x:x/L,y:y/L};if(!D.ln)return{x:0,y:0};const z=magRun([{nx:D.ln.x,ny:D.ln.y,g:L,rk:1,w:1,hit:h}]);if(E.snapHit)E.alignG=g;return z}
  /* 縦・横のガイドは、動く向きの分だけ */const gk=drag.k==='guide'?drag.g.k:drag.k==='newguide'&&pre?pre.dir:null;if(gk==='h'||gk==='v'){const v=gk==='v';return magRun(CN.filter(c=>c.p||Math.abs(v?c.nx:c.ny)>.999).map(c=>c.p?{nx:v?1:0,ny:v?0:1,g:v?c.x:c.y,rk:c.rk,w:c.w,hit:c.hit}:c))}
  return magRun(CN)}
/* ---------- 形どうしの重なり：パーツ・内部線・内部の図形・ガイドのどれを動かしても、ほかの全部の辺・アンカーに重なったら止まる（計算は join.js） ---------- */
const jSh=(Sh,x,y)=>{const S=PS.join.shape({pts:shPoly(Sh,0,0),id:Sh.id},x,y);if(Sh.k==='ell'){S.A=S.A.filter((_,i)=>i%12===0);for(const g of S.S)g.c=true}return S};
const jLn=(L,x,y)=>PS.join.shape({pts:[L.a,L.b],open:true,id:L.id},x,y);
const jGd=g=>{if(g.k==='path')return g.pts&&g.pts.length?PS.join.shape({pts:g.pts,open:!g.closed,id:g.id},0,0):null;const L=gLine(g);return PS.join.ray(L.x,L.y,L.dx,L.dy)};
/* パーツ1枚（中の内部線・図形も） */
const jPc=(P,x,y)=>[PS.join.shape(P,x,y),...(P.lines||[]).filter(L=>!L.hidden).map(L=>jLn(L,x,y)),...(P.shapes||[]).filter(S=>!S.hidden).map(S=>jSh(S,x,y))];
/* 止まる相手：動いている物（sk）と、輪郭の一部だけ動いているパーツ・ガイドの輪郭（ol）は外す */
function jTg(sk,ol){const T=[],o=app.opt,hs=new Set([...sk].filter(x=>x.pts&&x.id).map(x=>x.id));
  for(const P of app.st.pieces){if(P.hidden||sk.has(P)||(P.host&&hs.has(P.host))||!P.pts.length)continue;if(!ol.has(P))T.push(PS.join.shape(P,P.ox,P.oy));
    for(const L of P.lines||[])if(!L.hidden&&!sk.has(L))T.push(jLn(L,P.ox,P.oy));for(const S of P.shapes||[])if(!S.hidden&&!sk.has(S))T.push(jSh(S,P.ox,P.oy))}
  if(o.guides!==false)for(const g of app.st.guides||[]){if(g.hidden||sk.has(g)||ol.has(g))continue;const s=jGd(g);if(s)T.push(s)}return T}
/* 今のコマ（動かし始めから (dx,dy)）の重なる相手を CN に足す。mk＝{M:動かしている形, sk, ol} を作る関数（はじめの1回だけ呼ぶ）。止まっている物はドラッグ中に変わらないので相手は覚えておく。
   sh＝Shift で向きを決めている時、dp＝複製中（元の物も相手にする） */
function jnGo(dx,dy,mk,sh,dp){const d=drag,o=app.opt;d.jt=null;d.jd=null;if(!magOn()||o.snap_join===false)return;if(!d.jn){d.jn=mk();const h=d.hp,c=h?null:PS.join.mid(d.jn.M);if(h)d.jn.M=[{A:[],S:[],C:[{x:h.x,y:h.y}],x0:h.x,y0:h.y,x1:h.x,y1:h.y}];if(c&&d.k!=='gseg'&&d.k!=='seg')d.jn.M=[...d.jn.M,c]}const J=d.jn,k=app.st.pieces.length+'/'+(dp?1:0);if(J.tk!==k){J.tk=k;J.T=jTg(dp?new Set():J.sk,dp?new Set():J.ol||new Set())}
  const l=Math.hypot(dx,dy);if(sh)d.jd=l<1e-9?{x:0,y:0}:{x:dx/l,y:dy/l};CN.push(...PS.join.list(J,J.T,dx,dy,magR(),o.joinPt!==false,o.joinEg!==false))}
/* 向きを決めて動かしている時：その向きの上で重なる条件に直す */
const jnProj=(C,u,R)=>u.x||u.y?C.map(c=>{const v=c.p?1:c.nx*u.x+c.ny*u.y;if(c.p?Math.abs(c.x*u.y-c.y*u.x)>.02:Math.abs(v)<.05)return null;const g=c.p?c.x*u.x+c.y*u.y:c.g/v;return Math.abs(g)<R?{...c,p:0,nx:u.x,ny:u.y,g}:null}).filter(Boolean):[];
/* 動かし終わった位置（(dx,dy)）で、くっついている所の印を用意する */
function jnEnd(dx,dy){const d=drag,H=d.mg&&d.mg.H||[];if(!d.jn||!d.jn.T||!H.length||app.opt.snap_join===false)return;const j=H.find(h=>h.jn),T=PS.join.touch(d.jn,d.jn.T,dx,dy);if(j||T.P.length||T.L.length){d.jt=T;T.k=d.hp&&T.P.some(p=>p.a)?'ct':j?j.jn:null;E.snapHit=null}}
/* 動かしている1点の吸い付き */
function snapS(q,e,skip,skipP){const s=snapPt(q,e,skip,skipP);if(!magOn()||!s.snapped)return s;const lb=E.snapHit&&E.snapHit.label,d=soft(s.x-q.x,s.y-q.y);return{...s,x:q.x+d.x,y:q.y+d.y,lb}}
/* マウスの速さ（画面の px/ミリ秒）。毎秒 600px より速く動かしている間は、新しく止まらない */
function spdUpd(e){if(e===spdE)return;const n=e.timeStamp;if(spdE){const dt=Math.max(1,n-spdE.t),v=Math.hypot(e.clientX-spdE.x,e.clientY-spdE.y)/dt,k=1-Math.exp(-dt/40);spdV+=(v-spdV)*k}spdE={x:e.clientX,y:e.clientY,t:n}}
/* ドラッグ中の右パネルは 0.12 秒に1回だけ作り直す（毎回作り直すと重くてカクつく） */
let pnT=0,pnL=0;function panelD(){const n=performance.now();if(n-pnL>120){pnL=n;app.panel();return}if(!pnT)pnT=setTimeout(()=>{pnT=0;if(drag){pnL=performance.now();app.panel()}},120)}
const snapR=()=>{if(magOn())return magR();/* 重なる相手を探す範囲（引き寄せる範囲ではない） */const ppc=1/Math.max(1e-6,px()),zb=ppc<10?Math.min(1.6,1+(10-ppc)/10):1;return snapTolPx()*zb*px()};E.snapR=snapR;
/* 吸い付いていない間の位置：0.01 きざみで細かく動かし、スナップの手前でカクカク止まらないように。
   方眼スナップ（0.5cm）は方眼の線の近く（画面で 2.5px 以内）だけで吸い付き、それ以外はなめらかに動く。
   近くにポイントがある（もうすぐ吸い付く）間は方眼に吸い付かず、まっすぐポイントへ寄っていく */
/* 拡大している時は画面の 1/4px より細かいきざみにする（拡大するほどカクカクしないように） */
const fineQ=v=>{const m=px()>.04?100:px()>.004?1000:10000;return Math.round(v*m)/m};
const gridQ=v=>fineQ(v);E.gridQ=gridQ;
/* 動かしている点（skip）のとなりの辺は、点といっしょに動くので吸い付く相手にしない（自分の辺の中点や線に吸い付いて、カーソルの手前で止まらないように） */
const adjE=(P,skip)=>{const n=P.pts.length,i=skip?P.pts.indexOf(skip):-1;if(i<0)return null;return new Set([i,(i-1+n)%n])};
const nearEdge=(P,x,y,ex)=>{if(!ex)return G.nearestAnchorEdge(P,x,y);const n=P.pts.length;let best=null;for(let e=0;e<(P.open?n-1:n);e++){if(ex.has(e))continue;const sp=G.segPts(P.pts,e),b=P.pts[(e+1)%n],all=[...sp,b];for(let k=0;k<all.length-1;k++){const pr=G.proj(all[k],all[k+1],x,y);if(!best||pr.d<best.d)best={e,d:pr.d,x:pr.x,y:pr.y}}}return best};
const edgeSegs=(P,ex)=>{if(!ex)return G.fl(P);const n=P.pts.length,o=[];for(let e=0;e<(P.open?n-1:n);e++){if(ex.has(e))continue;const sp=G.segPts(P.pts,e),b=P.pts[(e+1)%n],all=[...sp,b];for(let k=0;k<all.length-1;k++)o.push([all[k],all[k+1]])}return o};
function snapPt(q,e,skip,skipP){/* 動かしているパーツについて行く内部線も、吸い付く相手にしない */const SP=P=>P===skipP||SK(P)||!!(skipP&&skipP.id&&P.host===skipP.id);E.snapHit=null;E.alignG=null;/* skip は1つの物か Set（動かしている物はまとめて相手から外す） */const SK=x=>skip!=null&&(skip===x||(skip instanceof Set&&skip.has(x)));/* イラレと同じ：Alt（複製）でも吸い付きは外さない */
  if(magOn()){magCollect(q,skip,skipP,SP,SK);if(CN.length)E.snapHit={x:q.x,y:q.y,label:''};return{x:q.x,y:q.y,snapped:!!CN.length}}
  return toolSnap(q,e,skip,skipP,SP,SK)}
/* 辺をドラッグしたとき：両端・中点・つかんだ所のうち、いちばん近くでほかの点・辺・ガイドに吸い付くものに合わせる。動いている2点とそれにつながる辺は相手にしない */
function segSnap(d,dx,dy,e){const P=d.P,n=P.pts.length,[A,B]=d.o,st=app.st,P0=st.pieces,idx=P0.indexOf(P);if(idx<0)return null;
  const cl=!(P.open||G.isLine(P)),ch=[];let cur=[];for(let k=0;k<n;k++){const id=cl?(d.j+1+k)%n:k;if(id===d.i||id===d.j){if(cur.length)ch.push(cur);cur=[];if(cl)break;continue}cur.push(P.pts[id])}if(cur.length)ch.push(cur);
  const fakes=ch.map((pts,k)=>({...P,pts,open:true,lines:k?[]:P.lines,shapes:k?[]:P.shapes}));if(!fakes.length)fakes.push({...P,pts:[],open:true});
  const L=[...P0.slice(0,idx),...fakes,...P0.slice(idx+1)],l0=local(P,d.q0),cand=[A,B,{x:(A.x+B.x)/2,y:(A.y+B.y)/2},l0];let bc=null;
  st.pieces=L;try{bc=pickSegSnap(cand.map(o=>({x:o.x+P.ox+dx,y:o.y+P.oy+dy})),e,null)}finally{st.pieces=P0}
  E.snapHit=null;E.alignG=null;return bc}
/* 辺の吸い付き先を選ぶ：縦と横を別々に決める。辺の端がもう縦の辺の上にあっても（ほぼ動かない吸い付き）、それに負けずに横のガイドや辺へ吸い付けるように。
   ガイド（定規・パス）はスマートガイドの整列より後回しにされるので、ここで直接も調べる */
function pickSegSnap(C,e,skipG,skip){for(const c of C)snapPt(c,e,skip||null,skipG);return CN.length?{d:0,x:0,y:0,h:{x:C[0].x,y:C[0].y,label:''},g:null}:null}
/* イラレと同じ：つかんで動かしている点（複数・左右対称でいっしょに動く点も）とそれにつながる辺・パーツの中心は、吸い付く相手から外す。
   外さないと、動いている自分の辺がいつもカーソルの真下にあって「パス」に吸い付いたことになり、ほかの点・整列・ガイドに吸い付けない。
   mv: Map(パーツ → 動かしている点の番号の Set)。fn の中だけパーツを「動かない点のつながり」に置き換える */
function snapEx(mv,fn){const st=app.st,P0=st.pieces;if(!mv||!mv.size)return fn();const L=[];
  for(const P of P0){const S=mv.get(P);if(!S||!S.size){L.push(P);continue}const n=P.pts.length,cl=!(P.open||G.isLine(P)),ch=[];let cur=[],s0=0;
    if(cl)for(let k=0;k<n;k++)if(S.has(k)){s0=k+1;break}
    for(let k=0;k<n;k++){const id=cl?(s0+k)%n:k;if(S.has(id)){if(cur.length)ch.push(cur);cur=[];continue}cur.push(P.pts[id])}if(cur.length)ch.push(cur);
    if(!ch.length)ch.push([]);ch.forEach((pts,k)=>L.push({...P,pts,open:true,_fk:1,lines:k?[]:P.lines,shapes:k?[]:P.shapes}))}
  st.pieces=L;try{return fn()}finally{st.pieces=P0}}
/* 点のオブジェクトの一覧から snapEx 用の Map を作る */
function mvOf(pts){const M=new Map(),W=new Set(lkReach(pts));if(!W.size)return M;for(const P of app.st.pieces)P.pts.forEach((p,i)=>{if(W.has(p)){if(!M.has(P))M.set(P,new Set());M.get(P).add(i)}});return M}
/* ハンドルの先：Shift でアンカーから45°きざみ、そうでなければほかの点・パス・整列・ガイドに吸い付く（イラレと同じ） */
function hdSnap(d,P,p,q,e){const A={x:p.x+P.ox,y:p.y+P.oy};if(e.shiftKey){E.snapHit=null;E.alignG=null;return con45(A,q)}const t=snapEx(d.mv||(d.mv=mvOf([p])),()=>snapS(q,e,p));if(t.snapped)return t;E.snapHit=null;E.alignG=null;return app.opt.snap?t:q}
/* イラレと同じ：Shift で向きを決めて動かしている間も、その向きの線の上で吸い付く。
   C＝動かす前の点、(dx,dy)＝向きを決めたあとの移動量。ほかの点の真上 → 線・ガイドとの交点 → 縦横の整列 の順に、線の上のいちばん近い所へ。ex＝相手にしない物、dup＝複製中（元の場所には戻さない） */
function axSnap(C,dx,dy,ex,dup){const len=Math.hypot(dx,dy);if(len<1e-9||!C.length)return null;const ux=dx/len,uy=dy/len,r=snapR(),rp=r*1.25,th=Math.min(r*.85,7*px()),o=app.opt,pt=o.snap_pt!==false,path=o.snap_path!==false,sm=o.smart!==false,st=app.st,no=x=>!!ex&&ex.has(x),T=[],SG=[],GD=[],EH=new Set([...(ex||[])].map(x=>x&&x.pts&&x.id).filter(Boolean));/* 動かしているパーツについて行く内部線も相手にしない */
  const poly=(F,closed,ox,oy,l)=>{for(let i=0;i<(closed?F.length:F.length-1);i++){const a=F[i],b=F[(i+1)%F.length];SG.push([a.x+ox,a.y+oy,b.x+ox,b.y+oy,l])}};
  for(const P of st.pieces){if(P.hidden||no(P)||(P.host&&EH.has(P.host)))continue;const X=P.ox,Y=P.oy,n=P.pts.length,op=P.open||G.isLine(P);P.pts.forEach((p,i)=>{T.push({x:p.x+X,y:p.y+Y,l:'アンカー'});const b=P.pts[(i+1)%n];if((!op||i<n-1)&&!G.curve(p,b))T.push({x:(p.x+b.x)/2+X,y:(p.y+b.y)/2+Y,l:'中点'})});
    if(n>1&&path)poly(G.flat(P.pts,op),!op,X,Y,'パス');if(n&&!P._fk){const b=G.bbox(G.flat(P.pts,op));T.push({x:b.cx+X,y:b.cy+Y,l:'中心'})}
    for(const L of P.lines||[]){if(L.hidden||no(L))continue;T.push({x:L.a.x+X,y:L.a.y+Y,l:'アンカー'},{x:L.b.x+X,y:L.b.y+Y,l:'アンカー'},{x:(L.a.x+L.b.x)/2+X,y:(L.a.y+L.b.y)/2+Y,l:'中点'});if(path)SG.push([L.a.x+X,L.a.y+Y,L.b.x+X,L.b.y+Y,'パス'])}
    for(const S of P.shapes||[])if(!S.hidden&&!no(S)){T.push(...shPts(S,P));if(path)poly(shPoly(S,X,Y),true,0,0,'パス')}}
  if(o.guides!==false)for(const g of st.guides||[]){if(g.hidden||no(g))continue;if(g.k==='path'){for(const p of g.pts)T.push({x:p.x,y:p.y,l:'アンカー'});if(g.pts.length>1)for(const m of gMid(g))T.push({...m,l:'中点'});if(path)poly(G.flat(g.pts,!g.closed),g.closed,0,0,'ガイド')}else GD.push(gLine(g))}
  let best=null;const put=(rk,t,c,l,g)=>{if(dup&&Math.abs(len+t)<r)return;if(!best||rk<best.rk||(rk===best.rk&&Math.abs(t)<Math.abs(best.t)))best={rk,t,c,l,g}};
  for(const c0 of C){const c={x:c0.x+dx,y:c0.y+dy};
    for(const q of T){const vx=q.x-c.x,vy=q.y-c.y,t=vx*ux+vy*uy,d=Math.abs(vx*uy-vy*ux);if(pt&&d<.02&&Math.abs(t)<rp)put(0,t,c,q.l);if(sm){if(Math.abs(ux)>1e-6&&Math.abs(vx/ux)<th)put(2,vx/ux,c,'整列',[{x:q.x,o:q}]);if(Math.abs(uy)>1e-6&&Math.abs(vy/uy)<th)put(2,vy/uy,c,'整列',[{y:q.y,o:q}])}}
    for(const [ax,ay,bx,by,l] of SG){const ex2=bx-ax,ey=by-ay,den=ux*ey-uy*ex2;if(Math.abs(den)<1e-6*Math.hypot(ex2,ey)||!den)continue;const t=((ax-c.x)*ey-(ay-c.y)*ex2)/den,k=((ax-c.x)*uy-(ay-c.y)*ux)/den;if(k>-1e-6&&k<1+1e-6&&Math.abs(t)<r)put(1,t,c,l)}
    for(const g of GD){const den=ux*g.dy-uy*g.dx;if(Math.abs(den)<1e-6)continue;const t=((g.x-c.x)*g.dy-(g.y-c.y)*g.dx)/den;if(Math.abs(t)<r)put(1,t,c,'ガイド')}}
  if(!best)return null;const x=best.t*ux,y=best.t*uy;return{x,y,h:{x:best.c.x+x,y:best.c.y+y,label:best.l},g:best.g||null}}
const axPut=a=>{const jd=drag&&drag.jd;if(jd){/* 形どうしの重なりも、向きの線の上で見る */const C=jnProj(CN.filter(c=>c.jn),jd,magR());if(a)C.push({nx:jd.x,ny:jd.y,g:a.x*jd.x+a.y*jd.y,rk:1,w:1,hit:a.h});if(!jd.x&&!jd.y)return{x:0,y:0};const z=magRun(C);if(a&&E.snapHit===a.h)E.alignG=a.g;return z}E.snapHit=a?a.h:null;E.alignG=a?a.g:null;return a?soft(a.x,a.y,true):{x:0,y:0}};
/* ⌥ で複製中：元の形もその場に残るので吸い付く相手に入れる（少し離れるまでは入れない）。いっしょに動いている物は相手から外す。戻り値を呼ぶと元に戻る */
function moveGhost(d,dx,dy,dup){const st=app.st,P0=st.pieces,mt=new Set((d.mt||[]).map(m=>m.Q)),mi=new Set([...mt].map(Q=>Q.id)),L=P0.filter(Q=>!mt.has(Q)&&!(Q.host&&mi.has(Q.host)));if(dup&&Math.hypot(dx,dy)>2*snapR())for(const m of [{Q:d.P,x:d.o.x,y:d.o.y},...(d.mt||[])])L.push({...m.Q,ox:m.x,oy:m.y});st.pieces=L;return()=>{st.pieces=P0}}
/* くっついた所の表示：辺は太い線、アンカーは丸 */
function joinMark(T,u){const sw=k=>(k*u).toFixed(3);let s='';for(const l of T.L)s+=`<line class="jnl" x1="${l.x1}" y1="${l.y1}" x2="${l.x2}" y2="${l.y2}" stroke-width="${sw(5)}"/>`;
  for(const p of T.P)s+=`<circle class="jnp" cx="${p.x}" cy="${p.y}" r="${(p.a?5.5:3.5)*u}" stroke-width="${sw(1.6)}"/>`;
  if(app.opt.sgLabel!==false&&(T.P.length||T.L.length)){const v=E.view,q=T.P.find(p=>p.a)||T.P[0],l=T.L[0],c=T.k==='pt'&&q?q:l?{x:(l.x1+l.x2)/2,y:(l.y1+l.y2)/2}:q,x=Math.max(v.x+110*u,Math.min(v.x+v.w-10*u,c.x-11*u)),y=Math.max(v.y+40*u,Math.min(v.y+v.h-30*u,c.y-8*u));
    s+=`<text class="sgT jnt" x="${x}" y="${y}" font-size="${(11*u).toFixed(3)}" stroke-width="${sw(3)}">${T.k==='ct'?'センターがぴったり':T.k==='pt'?'アンカーがぴったり':T.L.length?'辺がぴったり':'線の上'}</text>`}return s}
/* なめらかな点か：両側のハンドルが一直線（反対向き）に並んでいる時だけ。角になっている点は片方ずつ動かす（イラレと同じ） */
const isSmooth=p=>{if(!p.smooth)return false;if(!p.hi||!p.ho)return true;const a=Math.hypot(p.hi.x,p.hi.y),b=Math.hypot(p.ho.x,p.ho.y);if(a<1e-6||b<1e-6)return false;return p.hi.x*p.ho.x+p.hi.y*p.ho.y<0&&Math.abs(p.hi.x*p.ho.y-p.hi.y*p.ho.x)/(a*b)<.035};
/* 見た目が角か：ハンドルが一直線でも、点のすぐ手前と先（辺の長さの2%）で線の向きが45°以上変わっていれば角とみなす */
const looksCorner=(P,i)=>{const n=P.pts.length,p=P.pts[i],op=P.open||G.isLine(P);if(op&&(i===0||i===n-1))return false;
  const dir=(b,rev)=>{const c=rev?G.curve(b,p):G.curve(p,b);if(!c)return{x:b.x-p.x,y:b.y-p.y};const B=rev?c.slice().reverse():c,at=t=>{const u=1-t,w=[u*u*u,3*u*u*t,3*u*t*t,t*t*t];return{x:w.reduce((s,k,j)=>s+k*B[j].x,0),y:w.reduce((s,k,j)=>s+k*B[j].y,0)}};
    let len=0,q=at(0);const S=[0];for(let k=1;k<=200;k++){const r=at(k/200);len+=Math.hypot(r.x-q.x,r.y-q.y);S.push(len);q=r}const k=Math.min(199,Math.max(1,S.findIndex(v=>v>=len*.02))),a=at((k-1)/200),b2=at((k+1)/200);return{x:b2.x-a.x,y:b2.y-a.y}};
  const a=dir(P.pts[(i-1+n)%n],true),b=dir(P.pts[(i+1)%n],false),la=Math.hypot(a.x,a.y),lb=Math.hypot(b.x,b.y);if(la<1e-9||lb<1e-9)return false;return -(a.x*b.x+a.y*b.y)/(la*lb)<Math.SQRT1_2};
/* 角から角までをひとつながりにした線（折れ線の配列）。向きが30°以上変わる点を角とみなす（少しだけ折れた点・なめらかな点はつなぐ）。角が無い輪は1周で1本 */
const cornerRuns=(pts,open)=>{const n=pts.length,m=open?n-1:n,sg=[];for(let i=0;i<m;i++){const sp=[...G.segPts(pts,i),pts[(i+1)%n]];sg.push({sp,L:G.arcLen(pts[i],pts[(i+1)%n])})}
  const at=(sp,d)=>{for(let k=0;k<sp.length-1;k++){const l=Math.hypot(sp[k+1].x-sp[k].x,sp[k+1].y-sp[k].y);if(l>0&&d<=l)return{x:sp[k].x+(sp[k+1].x-sp[k].x)*d/l,y:sp[k].y+(sp[k+1].y-sp[k].y)*d/l};d-=l}return sp[sp.length-1]};
  /* 端から長さの1〜3%の所の向き（点のきわの小さな乱れは見ない） */const dir=(s,end)=>{const a=at(s.sp,s.L*(end?.97:.01)),b=at(s.sp,s.L*(end?.99:.03));return Math.atan2(b.y-a.y,b.x-a.x)};
  const S=sg.filter(s=>s.L>1e-6),q=S.length;if(!q)return[];const cut=k=>{if(open&&k===0)return true;const d=dir(S[k],false)-dir(S[(k-1+q)%q],true);return Math.cos(d)<=Math.cos(Math.PI/6)};
  let k0=0;while(k0<q&&!cut(k0))k0++;if(k0===q)k0=0;const out=[];for(let j=0;j<q;j++){const k=(k0+j)%q;if(!j||cut(k)){const r=[...S[k].sp];r.len=S[k].L;out.push(r)}else{const r=out[out.length-1];r.push(...S[k].sp.slice(1));r.len+=S[k].L}}return out};
/* 反対側のハンドルもいっしょに動かす点か（角の点・角に見える点は片方ずつ） */
const linkedH=(P,i)=>isSmooth(P.pts[i])&&(!!P.pts[i].sym||!looksCorner(P,i));
/* 片方のハンドルだけ消す（反対側はそのまま。点は角になる） */
/* 辺 i といっしょに動かす点の番号。衿ぐり・袖ぐりのように、なめらかな点でつながった曲線は角から角までをひとまとめにする（一部だけ動くと曲線の形が崩れるため）。直線の辺は両端だけ */
const edgeRun=(P,i)=>{const n=P.pts.length,cv=k=>!!G.curve(P.pts[k],P.pts[(k+1)%n]),seg=k=>!(P.open&&k===n-1),out=[i,(i+1)%n];if(!cv(i))return out;
  for(let k=(i+1)%n;out.length<n&&isSmooth(P.pts[k])&&seg(k)&&cv(k);){k=(k+1)%n;out.push(k)}
  for(let k=i;out.length<n&&isSmooth(P.pts[k]);){const j=(k-1+n)%n;if(!seg(j)||!cv(j))break;out.unshift(j);k=j}
  return [...new Set(out)]};
/* A で選んだ辺（Shift で複数も）といっしょに動かす点の一覧。ロック中のパーツは除く */
const selEdges=()=>{const S=app.sel;return S.type==='edge'?[{p:S.p,i:S.i},...(S.more||[])].filter(m=>{const Q=pc(m.p);return Q&&!Q.locked&&Q.pts[m.i]}):[]};
const edgeMoveList=()=>{const seen=new Set(),L=[];for(const m of selEdges()){const Q=pc(m.p);for(const k of edgeRun(Q,m.i)){const pp=Q.pts[k];if(!seen.has(pp)){seen.add(pp);L.push({pp,x:pp.x,y:pp.y})}}}return L};E.edgeMoveList=edgeMoveList;
/* 選んでいる辺のうち、q のすぐ近くにあるもの */
const selEdgeAt=(q,r)=>selEdges().find(m=>{const Q=pc(m.p),l=local(Q,q),F=[...G.segPts(Q.pts,m.i),Q.pts[(m.i+1)%Q.pts.length]];return F.some((a,k)=>k+1<F.length&&G.proj(a,F[k+1],l.x,l.y).d<r)});
E.delHandle=(P,i,hk)=>{const p=P&&P.pts[i];if(!p||!p[hk]||P.locked)return false;app.apply(()=>{delete p[hk];delete p.auto;delete p.sym;p.smooth=false;return true});app.hint('ハンドルを片方だけ消しました');return true};
/* まとめて動かす物（mixMoveList の形）の重なりの元。AP＝パーツの一覧（ついて行く内部線を探す） */
function jMix(M,AP){const PZ=M.PZ||[],sk=new Set(),F=[],ids=new Set(PZ.map(z=>z.Q.id)),W=new Set((M.L||[]).map(o=>o.pp));for(const z of PZ){sk.add(z.Q);F.push(...jPc(z.Q,z.x,z.y))}
  for(const Q of AP){if(sk.has(Q))continue;if(Q.host&&ids.has(Q.host)){sk.add(Q);if(!Q.hidden)F.push(...jPc(Q,Q.ox,Q.oy));continue}
    for(const L of Q.lines||[])if(W.has(L.a)&&W.has(L.b)){sk.add(L);F.push(jLn(L,Q.ox,Q.oy))}for(const S of Q.shapes||[])if(W.has(S)){sk.add(S);F.push(jSh(S,Q.ox,Q.oy))}}
  for(const{g,o}of M.GG||[]){sk.add(g);const s=jGd(o);if(s)F.push(s)}return{M:F,sk}}
/* 選んだ点・辺をまとめて動かす時の重なりの元：動く点と、両端とも動く辺 */
function jPts(pts,mv){const W=new Set(pts),sk=new Set(),ol=new Set(mv.keys()),F=[],run=(O,op,X,Y)=>{const n=O.pts.length,hit=O.pts.filter(p=>W.has(p)).length;if(!hit)return;ol.add(O);if(hit===n){F.push(PS.join.shape({pts:O.pts,open:op,id:O.id},X,Y));return}
    O.pts.forEach((p,i)=>{if(!W.has(p))return;const b=O.pts[(i+1)%n];if((!op||i<n-1)&&W.has(b))F.push(PS.join.shape({pts:[p,b],open:true,id:O.id},X,Y));else if(!W.has(O.pts[(i-1+n)%n])||(op&&i===0))F.push(PS.join.shape({pts:[p],open:true,id:O.id},X,Y))})};
  for(const P of app.st.pieces){run(P,P.open||G.isLine(P),P.ox,P.oy);for(const L of P.lines||[]){const a=W.has(L.a),b=W.has(L.b);if(a||b)sk.add(L);if(a&&b)F.push(jLn(L,P.ox,P.oy));else if(a||b)F.push(PS.join.shape({pts:[a?L.a:L.b],open:true,id:L.id},P.ox,P.oy))}for(const S of P.shapes||[])if(W.has(S)){sk.add(S);F.push(jSh(S,P.ox,P.oy))}}
  for(const g of app.st.guides||[])if(g.k==='path'&&g.pts){run(g,!g.closed,0,0);if(ol.has(g))sk.add(g)}
  /* いっしょに選んでいる定規のガイド */if(!app.opt.glock)for(const id of app.sel.gx||[]){const g=(app.st.guides||[]).find(x=>x.id===id);if(g&&!g.locked&&gInf(g)){sk.add(g);F.push(jGd(g))}}return{M:F,sk,ol}}
/* 複数の点を動かすとき：つかんだ点に近い点（最大12個）のうち、いちばん近くで吸い付くものに合わせる。吸い付かなければ方眼（オンのとき） */
function multiSnap(C,mv,e,skip){if(!C.length)return null;const bc=snapEx(mv,()=>pickSegSnap(C,e,null,skip));if(bc)return bc;
  if(app.opt.snap){const c=C[0];return{x:gridQ(c.x)-c.x,y:gridQ(c.y)-c.y,h:null,g:null,grid:1}}return null}
E.snapPt=snapPt;E.fing=fing;E._={pc,local,px,nearAnchor,memoEdit,render,snapPt,pickSegSnap,pieceAt,mkLineObj};E.dragK=()=>drag&&drag.k;E.dragHk=()=>drag&&(drag.hk||null);E.isPen=()=>!!(pen&&pen.pts&&pen.pts.length);E.isSpace=()=>space;
/* Shift の角度（45°・30°・15°） */
/* イラレと同じ：環境設定の「角度の制限」を基準にして 45°（または設定の角度）きざみ */const cBase=()=>-(+app.opt.cAng||0)*Math.PI/180;
const con45=(a,q)=>{const st=Math.PI/180*(+app.opt.snapAng||45),b0=cBase(),dx=q.x-a.x,dy=q.y-a.y,ang=b0+Math.round((Math.atan2(dy,dx)-b0)/st)*st,L=Math.hypot(dx,dy);return{x:a.x+Math.cos(ang)*L,y:a.y+Math.sin(ang)*L}};
E.seamColor=i=>SEAMC[i%SEAMC.length];
E.center=()=>({x:E.view.x+E.view.w/2,y:E.view.y+E.view.h/2});
E.zoom=(k,c)=>{c=c||E.center();const v=E.view,w=Math.max(5,Math.min(3000,v.w*k)),r=w/v.w;E.view={x:c.x-(c.x-v.x)*r,y:c.y-(c.y-v.y)*r,w,h:v.h*r};E.render()};
/* イラレの ⌘0：アートボード（用紙）を全体表示。用紙がない時は全体 */E.fitBoard=()=>{const D=app.st.doc;if(!(D&&D.w>0&&D.h>0)||!svg.clientWidth){E.fit();return}const r=svg.clientWidth/Math.max(1,svg.clientHeight),pad=Math.max(D.w,D.h)*.04;let w=D.w+2*pad,h=D.h+2*pad;if(w/h<r)w=h*r;else h=w/r;E.view={x:D.w/2-w/2,y:D.h/2-h/2,w,h}};
E.boardBox=()=>{const D=app.st.doc;return D&&D.w>0&&D.h>0?{x0:0,y0:0,x1:D.w,y1:D.h,w:D.w,h:D.h}:null};
E.fit=()=>{const ps=app.st.pieces;if(!ps.length||!svg.clientWidth){E.view={x:-110,y:-20,w:220,h:150};return}
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const P of ps){const b=G.bbox(G.flat(P.pts));x0=Math.min(x0,b.x0+P.ox);y0=Math.min(y0,b.y0+P.oy);x1=Math.max(x1,b.x1+P.ox);y1=Math.max(y1,b.y1+P.oy)}
  const r=svg.clientWidth/Math.max(1,svg.clientHeight),pad=12;let w=x1-x0+2*pad,h=y1-y0+2*pad;if(w/h<r)w=h*r;else h=w/r;E.view={x:(x0+x1)/2-w/2,y:(y0+y1)/2-h/2,w,h}};
const segD=(a,b,ox,oy)=>{const c=G.curve(a,b),f=v=>v.toFixed(4);return c?`M${f(a.x+ox)} ${f(a.y+oy)}C${f(c[1].x+ox)} ${f(c[1].y+oy)} ${f(c[2].x+ox)} ${f(c[2].y+oy)} ${f(b.x+ox)} ${f(b.y+oy)}`:`M${f(a.x+ox)} ${f(a.y+oy)}L${f(b.x+ox)} ${f(b.y+oy)}`};
const pathD=(pts,closed)=>{if(!pts.length)return'';let d=`M${pts[0].x.toFixed(4)} ${pts[0].y.toFixed(4)}`;const n=pts.length,m=closed?n:n-1;
  for(let i=0;i<m;i++){const a=pts[i],b=pts[(i+1)%n],c=G.curve(a,b);d+=c?`C${c[1].x.toFixed(4)} ${c[1].y.toFixed(4)} ${c[2].x.toFixed(4)} ${c[2].y.toFixed(4)} ${b.x.toFixed(4)} ${b.y.toFixed(4)}`:`L${b.x.toFixed(4)} ${b.y.toFixed(4)}`}return d+(closed?'Z':'')};
E._.pathD=pathD;
/* 選択の色：レイヤーの色（イラレと同じ）か、設定で決めた色 */
/* 選択色が背景や白い型紙と同じ明るさだと線が見えなくなる（例：ライトグレー・ピーチ等のレイヤー色）。背景との差が足りない時は同じ色味のまま濃く／明るくして必ず見えるようにする */
const _hex=c=>{c=String(c||'').trim();if(/^#[0-9a-f]{3}$/i.test(c))c='#'+[...c.slice(1)].map(x=>x+x).join('');let m=/^#([0-9a-f]{6})$/i.exec(c);if(m){const n=parseInt(m[1],16);return[n>>16,n>>8&255,n&255]}m=/rgba?\(([^)]+)\)/.exec(c);if(m){const a=m[1].split(',').map(Number);if(a.length>3&&a[3]===0)return null;return a.slice(0,3)}return null};
const _lum=a=>{const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4};return .2126*f(a[0])+.7152*f(a[1])+.0722*f(a[2])},_cr=(a,b)=>{const x=_lum(a),y=_lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
let _bgK='',_bgs=[];const _bgList=()=>{const sv=document.getElementById('svg');if(!sv)return[];const k=(document.documentElement.className||'')+'|'+sv.getAttribute('class');if(k===_bgK)return _bgs;_bgK=k;let b=_hex(getComputedStyle(sv).backgroundColor);if(!b){let el=sv.parentElement;while(el&&!b){b=_hex(getComputedStyle(el).backgroundColor);el=el.parentElement}}b=b||(document.documentElement.classList.contains('light')?[200,200,200]:[38,38,38]);_bgs=[b];if(sv.classList.contains('pcw'))_bgs.push([255,255,255]);return _bgs};
const _selMemo=new Map();E.readable=c=>{const bg=_bgList(),a=_hex(c);if(!a||!bg.length)return c;const key=c+'|'+_bgK;if(_selMemo.has(key))return _selMemo.get(key);const need=2.6,worst=x=>Math.min(...bg.map(b=>_cr(x,b)));let r=a;if(worst(a)<need){const dark=bg.some(b=>_lum(b)>.3);const to=dark?[0,0,0]:[255,255,255];let best=a;for(let t=.08;t<=.9;t+=.06){const m=a.map((v,i)=>Math.round(v+(to[i]-v)*t));best=m;if(worst(m)>=need)break}r=best}const out=r===a?c:'#'+r.map(v=>v.toString(16).padStart(2,'0')).join('');_selMemo.set(key,out);return out};
const selCol=P=>E.readable(app.opt.selMode==='custom'?(app.opt.selColor||'#ffb84d'):((((app.st&&app.st.layers)||[]).find(L=>L.id===(P&&P.lyr))||{}).color||'#4f8bff'));E.selCol=selCol;
/* 展開した所の色：画面に出ているパーツの塗りと同じ色味で、少しだけ濃く。黒に近い色はこれ以上濃くできないので、少し明るくする。[塗り, 塗りの濃さ, 線] */
const exCol=P=>{const o=app.opt,fl=o.pcFill||(o.pcWhite===false?'trans':'white'),c=(fl!=='white'&&_hex(P.color))||[255,255,255],dk=fl!=='white'&&_lum(c)<.02,mix=(to,k)=>'#'+c.map(v=>Math.round(v+(to-v)*k).toString(16).padStart(2,'0')).join('');
  if(fl==='white')return['#000000',.13,'#6a6a6a'];if(fl==='fabric')return[dk?mix(255,.22):mix(0,.28),.85,dk?mix(255,.55):mix(0,.6)];return[mix(0,.15),.3,E.readable(mix(0,.3))]};
const gZ=g=>g.z??(1e5+(app.st.guides||[]).indexOf(g));E.gZ=gZ;
/* ドラッグ中は1フレームに1回だけ描き直す（マウスの細かいイベントごとに描くとカクつく） */let inMove=false,rq=0;function render(){if(inMove){if(!rq)rq=requestAnimationFrame(()=>{rq=0;render0()});return}if(rq){cancelAnimationFrame(rq);rq=0}render0()}
function render0(){/* 描く間だけ曲線を画面の細かさ（1/4ピクセル以下のズレ）で折れ線にする：縫い代・内部線・ステッチもどれだけ拡大してもなめらか */G.fineTol=Math.max(1e-5,px()*.25/Math.max(1,window.devicePixelRatio||1));try{render0a();if(E.memoSync)E.memoSync();if(E.postRender)try{E.postRender()}catch(e){}}finally{G.fineTol=0}}
function render0a(){
  lkPost();
  if(E.preRender)E.preRender();
  {const u2=document.getElementById('u2d');if(u2&&u2.textContent!==app.uLabel())u2.textContent=app.uLabel()}
  E.view.h=E.view.w*svg.clientHeight/Math.max(1,svg.clientWidth);const v=E.view,S=app.sel,st=app.st,u=px(),_sc=svg.style.getPropertyValue('--sel'),_nc=selCol(S&&S.p&&st.pieces.find(P=>P.id===S.p));if(_sc!==_nc)svg.style.setProperty('--sel',_nc);const _u=0,sw=k=>(k*u).toFixed(3),LW=E.lineWpx()/1.2,lw=k=>(k*u*LW).toFixed(3),fs=k=>(k*u).toFixed(2);
  svg.setAttribute('viewBox',`${v.x} ${v.y} ${v.w} ${v.h}`);
  let s='';const gs=+app.opt.gridStep||0,gd=Math.max(1,+app.opt.gridDiv||10);let step=v.w>600?10:v.w>180?5:1,maj=step===1?10:step===5?10:50;if(gs>0){maj=gs;step=gs/gd;while(step<v.w/400)step*=gd}else if(app.opt.gridDiv){/* 自動の間隔でも分割数は効かせる（太い線の間を何本に分けるか） */step=maj/gd;if(step<v.w/400)step=maj}{const o=app.opt,fl=o.pcFill||(o.pcWhite===false?'trans':'white');svg.classList.toggle('pcw',fl==='white');svg.classList.toggle('pcfab',fl==='fabric');svg.classList.toggle('pcnone',fl==='none');svg.classList.toggle('noil',o.ilShow===false);svg.classList.toggle('nogr',o.grShow===false);svg.classList.toggle('nosm',o.smShow===false);svg.classList.toggle('nont',o.ntShow===false)}svg.style.setProperty('--grw',E.wpx('wGr',1)+'px');svg.style.setProperty('--gridc',app.opt.gridColor||(document.documentElement.classList.contains('light')?'#c4c4c4':'#383838'));{const lt=document.documentElement.classList.contains('light');svg.style.setProperty('--ilc',app.opt.ilc||(lt?'#0a58c2':'#35c8f0'));if(app.opt.sac)svg.style.setProperty('--sac',app.opt.sac);else svg.style.removeProperty('--sac')}app.colVars(svg);svg.style.setProperty('--guidec',app.opt.guideColor||'#3fd0ff');svg.style.setProperty('--guideop',String(Math.max(.05,Math.min(1,(+(app.opt.guideOp??85))/100))));svg.style.setProperty('--sgc',app.opt.sgColor||'#ff4fd8');
  if(app.opt.grid!==false)for(let x=Math.floor(v.x/step)*step;x<v.x+v.w;x+=step)s+=`<line class="${((((x%maj)+maj)%maj)<step*.01||maj-(((x%maj)+maj)%maj)<step*.01)?'g2':'g1'}" x1="${x}" y1="${v.y}" x2="${x}" y2="${v.y+v.h}"/>`;
  if(app.opt.grid!==false)for(let y=Math.floor(v.y/step)*step;y<v.y+v.h;y+=step)s+=`<line class="${((((y%maj)+maj)%maj)<step*.01||maj-(((y%maj)+maj)%maj)<step*.01)?'g2':'g1'}" x1="${v.x}" y1="${y}" x2="${v.x+v.w}" y2="${y}"/>`;
  svg.classList.toggle('gdot',app.opt.guideStyle==='dot');svg.classList.toggle('grdot',app.opt.gridStyle==='dot');let GRID='';if(app.opt.gridBack===false){GRID=s;s=''}
  /* ドキュメント設定の用紙（イラレのアートボード） */
  {const D=st.doc;if(D&&D.show!==false&&D.w>0&&D.h>0)s+=`<rect class="paper" x="0" y="0" width="${D.w}" height="${D.h}" stroke-width="${sw(1)}"/>`}
  /* アバターの影（何体でも）。頭の上のつまみでそれぞれ動かせる（タップで 前→横→後ろ） */
  let SILH='';if(E.avSils&&E.avSils.list){const NM={front:'前',side:'横',back:'後ろ'};E.avSils.list.forEach((a,i)=>{const I=E.avSils.img[a.v];if(!I||!I.src)return;const x=I.x+(+a.dx||0),y=I.y+(+a.dy||0);s+=`<image class="avsil" href="${I.src}" x="${x}" y="${y}" width="${I.w}" height="${I.h}" opacity="${E.avSils.op}" preserveAspectRatio="none" pointer-events="none"/>`;
    const lab=`✥ ${E.avSils.list.length>1?'影'+(i+1)+' ':''}${NM[a.v]}`,fs=11*u,hw=(lab.length*11+12)*u,hh=18*u,cx=x+I.w/2,ty=y-hh-3*u,on=E.silDrag&&E.silDrag.s===a;SILH+=`<g class="silh${on?' on':''}" data-si="${a.id}" style="cursor:move"><rect x="${cx-hw/2}" y="${ty}" width="${hw}" height="${hh}" rx="${4*u}" fill="${on?'#5bc0ff':'#5d6068'}" fill-opacity=".9" stroke="#fff" stroke-opacity=".6" stroke-width="${u}"/><text x="${cx}" y="${ty+hh/2}" font-size="${fs}" fill="#fff" text-anchor="middle" dominant-baseline="central" style="user-select:none">${lab}</text></g>`})}
  if(st.under&&st.under.src&&!st.under.hide)s+=`<image href="${st.under.src}" x="${st.under.x}" y="${st.under.y}" width="${st.under.w}" height="${st.under.h}" opacity="${st.under.op??.5}" preserveAspectRatio="none" pointer-events="none"/>`;
  /* 重ね順（イラレと同じ）：パーツと自由な線（ガイドのパス）は1つの重なりに並べる。パーツは配列の順、パスは z（その順番の間に入る小数） */
  /* 辺の長さの数字：線の真ん中に、線の角度に合わせて線のすぐ上へ置く（縦の線は下から上へ読む向き）。ぴったり重なった辺の同じ数字は1つにまとめ、ほかの数字と重なる時は線の反対側へ */
  let LBS='';const LBP=[],ELZ=app.elenPx();const lenLbl=(sp,ox,oy,txt,cls,fz)=>{const L=G.polyLen(sp),w=txt.length*fz*.62,at=d=>{for(let k=0;k<sp.length-1;k++){const l=Math.hypot(sp[k+1].x-sp[k].x,sp[k+1].y-sp[k].y);if(d<=l||k===sp.length-2){const t=l?Math.min(1,d/l):0;return{x:sp[k].x+(sp[k+1].x-sp[k].x)*t,y:sp[k].y+(sp[k+1].y-sp[k].y)*t}}d-=l}return sp[0]};
    const h=Math.min(w,L)/2,m=at(L/2),p0=at(L/2-h),p1=at(L/2+h);let a=Math.atan2(p1.y-p0.y,p1.x-p0.x)*180/Math.PI;if(a>80)a-=180;else if(a<=-100)a+=180;
    /* カーブでは、文字の幅の中で線がふくらむ分だけ離す（線が数字にかからないように） */const r=a*Math.PI/180,c=Math.cos(r),n=Math.sin(r);let up=0,dn=0;for(let k=0;k<=8;k++){const q=at(L/2-h+h*k/4),v=(q.y-m.y)*c-(q.x-m.x)*n;up=Math.min(up,v);dn=Math.max(dn,v)}
    const X=m.x+ox,Y=m.y+oy,gap=fz*.3,cap=fz*.74,mk=y=>({x:X-(y-cap/2)*n,y:Y+(y-cap/2)*c,w,r,txt,X,Y}),hit=b=>LBP.some(o=>{const dx=b.x-o.x,dy=b.y-o.y,s=Math.abs(Math.cos(o.r-r));return Math.abs(dx*c+dy*n)<(s>.7?(w+o.w)/2:(w+cap)/2)&&Math.abs(dy*c-dx*n)<(s>.7?cap:(o.w+cap)/2)});
    if(LBP.some(o=>o.txt===txt&&Math.hypot(o.X-X,o.Y-Y)<fz*.2&&Math.abs(Math.sin(o.r-r))<.05))return;
    let y=up-gap,b=mk(y);if(hit(b)){const y2=dn+gap+cap,b2=mk(y2);if(!hit(b2)){y=y2;b=b2}}LBP.push(b);
    LBS+=`<text class="${cls}" transform="translate(${X.toFixed(3)} ${Y.toFixed(3)}) rotate(${a.toFixed(2)})" x="0" y="${y.toFixed(3)}" font-size="${fz.toFixed(3)}">${txt}</text>`};
  const ZI=[];let GT='';/* 定規のガイド（水平・垂直・角度）はイラレと同じくいつも一番手前。パスのガイドと前後に出した内部線は重ね順（z）の位置 */
  const LYH=new Set();{const LL=st.layers||[];const hid=L=>!!L&&(L.hidden||hid(LL.find(x=>x.id===L.parent)));for(const L of LL)if(hid(L))LYH.add(L.id)}const LYK=new Set((st.layers||[]).filter(L=>L.locked||L.template).map(L=>L.id));
  const gSt=(g,on,gl)=>{const c=on?selCol({lyr:gl}):g.col;return (c?` style="stroke:${c}"`:'')+(g.dash?` stroke-dasharray="${g.dash==='dot'?'1 3':'6 4'}" vector-effect="non-scaling-stroke"`:'')};const GSEL=new Set(mixGet(S).D),KSEL=new Set(mixGet(S).K.map(k=>k.id));if(app.opt.guides!==false)for(const g of st.guides||[]){const gl=PS.gLy?PS.gLy(g):g.lyr;if(g.hidden||LYH.has(gl))continue;const on=GSEL.has(g.id),cls='gdl'+(on?' on':''),hw=g.locked||LYK.has(gl)?0:sw(hitE(8));
    if(g.k==='h')GT+=`<line class="${cls}"${gSt(g,on,gl)} x1="${v.x}" y1="${g.pos}" x2="${v.x+v.w}" y2="${g.pos}" stroke-width="${((on?1.6:1)*(+g.w>0?g.w*E.wUF():E.wpx('wGd',1))).toFixed(2)}"/><line class="glh" data-g="${g.id}" x1="${v.x}" y1="${g.pos}" x2="${v.x+v.w}" y2="${g.pos}" stroke-width="${hw}"/>`;
    else if(g.k==='v')GT+=`<line class="${cls}"${gSt(g,on,gl)} x1="${g.pos}" y1="${v.y}" x2="${g.pos}" y2="${v.y+v.h}" stroke-width="${((on?1.6:1)*(+g.w>0?g.w*E.wUF():E.wpx('wGd',1))).toFixed(2)}"/><line class="glh" data-g="${g.id}" x1="${g.pos}" y1="${v.y}" x2="${g.pos}" y2="${v.y+v.h}" stroke-width="${hw}"/>`;
    else if(g.k==='a'){/* 画面の枠で切る（長すぎる線は一部の環境で描けないので） */const L=gLine(g),m=v.w*.02,X0=v.x-m,X1=v.x+v.w+m,Y0=v.y-m,Y1=v.y+v.h+m;let t0=-Infinity,t1=Infinity;for(const[p0,d,lo,hi]of[[L.x,L.dx,X0,X1],[L.y,L.dy,Y0,Y1]]){if(Math.abs(d)<1e-12){if(p0<lo||p0>hi){t0=1;t1=0}}else{let a1=(lo-p0)/d,a2=(hi-p0)/d;if(a1>a2)[a1,a2]=[a2,a1];t0=Math.max(t0,a1);t1=Math.min(t1,a2)}}if(t1<=t0)continue;const x1=L.x+L.dx*t0,y1=L.y+L.dy*t0,x2=L.x+L.dx*t1,y2=L.y+L.dy*t1;GT+=`<line class="${cls}"${gSt(g,on,gl)} x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke-width="${((on?1.6:1)*(+g.w>0?g.w*E.wUF():E.wpx('wGd',1))).toFixed(2)}"/><line class="glh" data-g="${g.id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke-width="${hw}"/>`}
    else{/* パスのガイドはパーツ・内部線と同じ重ね順に並べる（z が無ければ今までどおり一番手前） */const g0=GT.length;const d=pathD(g.pts,g.closed);GT+=(`<path class="${cls}"${gSt(g,on,gl)} d="${d}" stroke-width="${((on?1.6:1)*(+g.w>0?g.w*E.wUF():E.wpx('wGd',1))).toFixed(2)}"/><path class="glh" data-g="${g.id}" d="${d}" stroke-width="${hw}"/>`);
      /* イラレと同じ：選んだガイドのパスにはアンカーを出す。A でドラッグして自由に動かせる */if(on&&hw){const sq=(+app.opt.ancSize||4)*u,GQ=app.tool!=='select'&&S.gq||{},ga=new Set((GQ.a||[]).filter(m=>m.g===g.id).map(m=>m.i));/* A で選んだ辺だけを太く光らせる */for(const m of GQ.e||[])if(m.g===g.id&&m.i<(g.closed?g.pts.length:g.pts.length-1)){const a=g.pts[m.i],b=g.pts[(m.i+1)%g.pts.length];GT+=`<path class="gdl on gse"${gSt({},on,gl)} d="${pathD([a,b],false)}" stroke-width="${(3.4*Math.max(1,+g.w>0?g.w*E.wUF():E.wpx('wGd',1))).toFixed(2)}"/>`}g.pts.forEach((p,i)=>{const gp=ga.has(i)?i:-1,z=i===gp?sq*1.6:sq;GT+=`<rect class="gpt${i===gp?' on':''}" data-g="${g.id}" data-i="${i}" x="${p.x-z/2}" y="${p.y-z/2}" width="${z}" height="${z}" stroke-width="${sw(i===gp?1.2:1)}"/>`})}
      /* 辺の長さ（「辺の長さを表示」がオンの時はガイドも） */if(app.opt.edgeLen&&app.opt.edgeLenBy==='run'&&g.pts.length>1){for(const sp of cornerRuns(g.pts,!g.closed)){const L=sp.len;if(L>.05)lenLbl(sp,0,0,app.fmtEL(L),'glen',ELZ*.8*u)}}else if(app.opt.edgeLen&&g.pts.length>1){const n=g.pts.length,m=g.closed?n:n-1;for(let i=0;i<m;i++){const a=g.pts[i],b=g.pts[(i+1)%n],L=G.segLen({pts:g.pts,open:!g.closed},i);if(!(L>.05))continue;lenLbl([...G.segPts(g.pts,i),b],0,0,app.fmtEL(L),'glen',ELZ*.8*u)}}ZI.push({z:gZ(g),s:GT.slice(g0)});GT=GT.slice(0,g0)}}
  const direct=app.tool==='direct'||app.tool==='pen'||app.tool==='curve';
  /* 内部線・内部図形は自分のレイヤーで表示・ロックが決まる（イラレと同じく独立したオブジェクト） */
  const kL=it=>it.lyr&&(st.layers||[]).find(x=>x.id===it.lyr),kHid=it=>it.hidden||(kL(it)||{}).hidden,kLk=it=>it.locked||(kL(it)||{}).locked;
  st.pieces.forEach((P,zi)=>{if(P.hidden){/* パーツが隠れていても、ほかの表示中レイヤーへ移した内部線は見せる */const fl=(P.lines||[]).filter(L=>L.lyr&&L.lyr!==P.lyr&&!kHid(L)&&kL(L));if(fl.length){let q=`<g transform="translate(${P.ox} ${P.oy})">`;for(const L of fl){const on=S.type==='line'&&S.l===L.id;q+=`<line class="il${on?' on':''}" x1="${L.a.x}" y1="${L.a.y}" x2="${L.b.x}" y2="${L.b.y}" stroke-width="${lw(on?1.5:1)}"/>`+(kLk(L)?'':`<line class="ilh" data-p="${P.id}" data-l="${L.id}" x1="${L.a.x}" y1="${L.a.y}" x2="${L.b.x}" y2="${L.b.y}" stroke-width="${sw(9)}"/>`)}ZI.push({z:zi,s:q+'</g>'})}return}const s00=s.length;const sel=S.p===P.id&&S.type!=='line'&&S.type!=='ishape',pts=P.pts,F=G.flat(pts),b=G.bbox(F);
    const TPL=((st.layers||[]).find(L=>L.id===P.lyr)||{}).template;s+=`<g transform="translate(${P.ox} ${P.oy})" style="--sel:${selCol(P)}${P.op2d!=null?';opacity:'+P.op2d/100:''}${P.blend?';mix-blend-mode:'+P.blend:''}"${E.iso&&E.iso!==P.id?' class="isoff"':TPL?' class="tmplP"':''}>`;
    const OP=P.kind==='line',CL=!P.open;if(OP){const PD=pathD(pts,CL)+(CL&&P.sub?P.sub.map(h=>pathD(h,true)).join(''):'');const on=sel||(S.type==='piece'&&(S.multi||[]).includes(P.id));s+=`<path class="pl${on?' on':''}" d="${PD}" style="stroke:${P.stroke||'#e4e4e4'};${CL&&P.lfill?'fill:'+P.lfill+';fill-rule:evenodd;':''}stroke-linecap:${P.cap==='butt'?'butt':P.cap==='square'?'square':'round'};stroke-linejoin:${P.join||'round'}" stroke-width="${lw(P.sw||1.2)}"${P.dash?` stroke-dasharray="${lw(P.dashA||6)} ${lw(P.dashG||4)}"`:''}${P.arS?` marker-start="url(#${arKey(P,P.arS)})"`:''}${P.arE?` marker-end="url(#${arKey(P,P.arE)})"`:''}${P.join==='miter'&&P.mit?` stroke-miterlimit="${P.mit}"`:''}/><path class="pc plh" data-p="${P.id}" d="${PD}" stroke-width="${sw(10)}"/>`}
    if(!OP&&app.opt.saShow!==false){const SP=F.length>2?G.saPoly(P):[];if(SP.length)s+=`<polygon class="sa" points="${SP.map(p=>`${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ')}" stroke-width="${sw(E.wpx('wSa',1))}" stroke-dasharray="${sw(5)} ${sw(4)}"/>`}
    const mate=!sel&&((S.p&&pc(S.p)&&mates(pc(S.p)).includes(P))||(S.multi||[]).includes(P.id));
    const inM=S.type==='piece'&&(S.multi||[]).includes(P.id);if(!OP){s+=`<path class="pc${sel||inM?' on':''}${mate&&!inM?' mate':''}${P.lc&&!P.conn?' lc':''}" data-p="${P.id}" d="${pathD(pts,true)}" style="fill:${P.color}${P.conn?';stroke:'+connColor(P.conn):P.lc?';--lc:'+P.lc:''}" stroke-width="${((sel||mate?1.4:1)*u*(+P.ow>0?P.ow*E.wUF():LW)).toFixed(3)}"/>`;if(P.fuse)s+=`<path d="${pathD(pts,true)}" fill="url(#fuseH)" pointer-events="none"/>`;
    /* 展開線：もとの線と開いた先の線を破線で、開いた所はパーツの色より少し濃く塗る（画面だけの印。書き出しには出さない） */if(!OP&&app.opt.exShow!==false)for(const q of G.exLines(P)){const[xf,xo,xs]=exCol(P);const c=p=>p.x.toFixed(3)+','+p.y.toFixed(3);s+=`<g class="exl"><polygon points="${[q.a0,q.b0,q.b1,q.a1].map(c).join(' ')}" fill="${xf}" fill-opacity="${xo}"/><path stroke="${xs}" d="M${c(q.a0)}L${c(q.b0)}M${c(q.a1)}L${c(q.b1)}" stroke-width="${sw(1.2)}" stroke-dasharray="${sw(6)} ${sw(3)}"/></g>`}
    const cx=b.cx;
    for(const L of G.grainMark(P,{b,min:9*u}))s+=`<polyline class="gl" points="${L.map(p=>p.x.toFixed(3)+','+p.y.toFixed(3)).join(' ')}" stroke-width="${sw(.7)}"/>`;
    /* わ（折り山）の辺：太い破線と「わ」 */if(P.foldE&&!OP){const n=pts.length;for(let i=0;i<n;i++){if(!P.foldE[pts[i].id])continue;const sp=[...G.segPts(pts,i),pts[(i+1)%n]],m=sp[Math.floor(sp.length/2)];s+=`<polyline class="foldE" points="${sp.map(q=>q.x+','+q.y).join(' ')}" fill="none" stroke-width="${sw(2.2)}" stroke-dasharray="${sw(10)} ${sw(5)}" pointer-events="none"/><text class="foldT" x="${m.x}" y="${m.y}" font-size="${fs(13)}" text-anchor="middle" dominant-baseline="middle" pointer-events="none">わ</text>`}}
    /* 辺の長さをいつも表示（表示 ▾ →「辺の長さ」）：各辺の真ん中に、線の角度に合わせて */if(app.opt.edgeLen&&!G.isLine(P)&&!OP){/* 区間ごと（アンカーからアンカー）か、角から角までの合計 */const RS=app.opt.edgeLenBy==='run'?cornerRuns(pts,false):pts.map((p,i)=>{const q=pts[(i+1)%pts.length],r=[...G.segPts(pts,i),q];r.len=G.arcLen(p,q);return r});for(const sp of RS){const L=sp.len;if(L>=1)lenLbl(sp,P.ox,P.oy,app.fmtEN(L),'elen'+(E.iso&&E.iso!==P.id?' isoff':''),ELZ*u)}}
    if(app.opt.names!==false||app.opt.sizeShow!==false){const shN=app.opt.names!==false,shD=app.opt.sizeShow!==false&&!P.lblNS,LB=shN?G.lblLines(P):[],ly0=G.nameY(P,8*u,(26+LB.length*14)*u,b),span=spanAt(F,Math.min(ly0,b.y1-b.h*.02),cx)*.86,dmT=`${P.locked?'🔒 ':''}${P.frozen?'❄ ':''}${app.fmtN(b.w)} × ${app.fmtN(b.h)} ${app.uLabel()}`;
      /* 名前とサイズは、その高さでのパーツの幅に収まるよう文字を小さくする（長すぎるときは省略） */
      const fitT=(t,max)=>{let f=Math.min(max,span/Math.max(1,txtW(t)));if(f<6*u){f=6*u;const mx=Math.max(1,span/f);let w=0,k=0;for(;k<t.length;k++){w+=t.charCodeAt(k)>255?1:.6;if(w>mx-1)break}if(k<t.length)t=t.slice(0,k)+'…'}return[t,f]};
      const [nm,f1]=fitT(P.name,13*u);let ex='',yb=ly0;/* 縮小表示でパーツの下にはみ出す時は、追加情報を小さくし、それでも入らない行は出さない */const exM=Math.max(6*u,Math.min(11*u,(b.y1-ly0-(shD?f1*2:f1*.4))/Math.max(1,LB.length*1.3)));for(const t of LB){const [t2,f3]=fitT(t,exM);if(yb+f3*1.4>b.y1)break;yb+=f3*1.3;ex+=`<text class="nm lx" x="${cx}" y="${yb.toFixed(3)}" font-size="${f3.toFixed(3)}">${esc(t2)}</text>`}
      const f2=Math.min(11*u,f1*.85,span/Math.max(1,txtW(dmT)));
      const ly=ly0;if(shN||shD)LBOX[P.id]={cx,y0:ly-f1*1.2,y1:yb+f1*.6+(shD?f2*1.3:0),hw:Math.max(span/2/.86*.9,f1*2),fs:f1};s+=(shN?`<text class="nm" x="${cx}" y="${ly}" font-size="${f1.toFixed(3)}">${esc(nm)}</text>`+ex:'')+(shD&&f2>=4.5*u?`<text class="dm" x="${cx}" y="${yb+f1*.6+f2}" font-size="${f2.toFixed(3)}">${dmT}</text>`:'')}}
    for(const T of P.stitches||[]){const sp=G.stitchPts(P,T);if(!sp)continue;const on=S.type==='stitch'&&S.t===T.id;
      s+=`<polyline class="st${on?' on':''}" points="${sp.map(p=>`${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ')}" style="stroke:${on?'':T.color}" stroke-width="${sw(on?2.4:1.4)}" stroke-dasharray="${T.len} ${T.len*.6}"/><polyline class="sth" data-p="${P.id}" data-t="${T.id}" points="${sp.map(p=>`${p.x},${p.y}`).join(' ')}" stroke-width="${sw(10)}"/>`}
    for(const R of P.prints||[]){const on=S.type==='prt'&&S.r===R.id,tr=`translate(${R.x} ${R.y}) rotate(${R.rot||0})`;
      s+=R.img?`<image class="pr" href="${R.img}" x="${-R.w/2}" y="${-R.h/2}" width="${R.w}" height="${R.h}" transform="${tr}" preserveAspectRatio="none"/>`:`<text class="pr" transform="${tr}" font-size="${R.h}" dy="${R.h*.35}" style="fill:${R.color}">${esc(R.text)}</text>`;
      s+=`<rect class="prh${on?' on':''}" data-p="${P.id}" data-r="${R.id}" x="${-R.w/2}" y="${-R.h/2}" width="${R.w}" height="${R.h}" transform="${tr}" stroke-width="${sw(1.2)}"/>`}
    for(const B of P.buttons||[]){const on=S.type==='btn'&&S.b===B.id,r=B.d/2;
      const k=B.kind||'button',sh=B.shape||'round',fc=B.color?` style="fill:${B.color}"`:'',cl=`class="bt${on?' on':''}"${fc} stroke-width="${sw(on?2:1.2)}"`;
      if(k==='hole'){const hc=B.color?` style="stroke:${B.color}"`:'';for(const m of G.holeMarks(B))s+=`<polyline class="bh${on?' on':''}"${on?'':hc} points="${m.pts.map(p=>p.x.toFixed(3)+','+p.y.toFixed(3)).join(' ')}" stroke-width="${sw(m.w==='b'?2.4:1.1)}"${m.d?` stroke-dasharray="${sw(4)} ${sw(3)}"`:''}/>`}
      else if(k==='snap')s+=`<circle ${cl} cx="${B.x}" cy="${B.y}" r="${r*.8}"/><circle class="bt2" cx="${B.x}" cy="${B.y}" r="${r*.35}" style="fill:none;stroke:#555" stroke-width="${sw(1)}"/>`;
      else if(k==='rivet')s+=`<circle ${cl} cx="${B.x}" cy="${B.y}" r="${r*.8}"/><circle class="bt2" cx="${B.x-r*.2}" cy="${B.y-r*.2}" r="${r*.2}" style="fill:#fff;opacity:.6"/>`;
      else if(k==='hook')s+=`<path ${cl} style="fill:none" d="M${B.x-r*.6} ${B.y+r*.4}V${B.y-r*.2}a${r*.5} ${r*.5} 0 0 1 ${r} 0V${B.y+r*.1}"/>`;
      else if(k==='toggle')s+=`<rect ${cl} x="${B.x-r*1.1}" y="${B.y-r*.35}" width="${r*2.2}" height="${r*.7}" rx="${r*.35}"/>`;
      else{s+=sh==='square'?`<rect ${cl} x="${B.x-r*.9}" y="${B.y-r*.9}" width="${r*1.8}" height="${r*1.8}" rx="${r*.25}"/>`:sh==='oval'?`<ellipse ${cl} cx="${B.x}" cy="${B.y}" rx="${r}" ry="${r*.7}"/>`:`<circle ${cl} cx="${B.x}" cy="${B.y}" r="${r}"/>`;
        const nh=k==='button'&&sh!=='dome'?(B.holes??4):0;s+=(nh===2?[[-1,0],[1,0]]:nh===4?[[-1,-1],[1,-1],[-1,1],[1,1]]:[]).map(([u,v])=>`<circle class="bt2" cx="${B.x+u*r*.3}" cy="${B.y+v*r*.3*(sh==='oval'?.7:1)}" r="${r*.1}"/>`).join('');if(k==='shank'||sh==='dome')s+=`<circle class="bt2" cx="${B.x-r*.25}" cy="${B.y-r*.25}" r="${r*.18}" style="fill:#fff;opacity:.5"/>`}
      s+=`<circle class="bth" data-p="${P.id}" data-b="${B.id}" cx="${B.x}" cy="${B.y}" r="${Math.max(r,4*u)}"/>`}
    for(const N of P.notches||[]){const q=G.atDist(P,N.a,N.d);if(!q)continue;const L=N.dep>0?N.dep:Math.max(.7,P.sa||0),on=S.type==='notch'&&(S.n===N.id||(E.ntHi&&E.ntHi.includes(N.id)));
      s+=((N.k||N.wid>0)&&PS.draft?PS.draft.notchSvg(q,L,N.k||'',on,lw(on?2:1.4),null,N.wid):`<line class="nt${on?' on':''}" x1="${(q.x-q.nx*.35).toFixed(2)}" y1="${(q.y-q.ny*.35).toFixed(2)}" x2="${(q.x+q.nx*L).toFixed(2)}" y2="${(q.y+q.ny*L).toFixed(2)}" stroke-width="${lw(on?2:1.4)}"/>`)+`<line class="nth" data-p="${P.id}" data-n="${N.id}" x1="${q.x}" y1="${q.y}" x2="${q.x+q.nx*L}" y2="${q.y+q.ny*L}" stroke-width="${sw(12)}"/>`}
    const gr0=app.st.grading;if(gr0&&gr0.sizes&&(app.opt.nest||gr0.active!==gr0.base))gr0.sizes.forEach((sz,k)=>{if(sz===gr0.base)return;const Q=G.graded(P,sz);if(Q===P)return;const act=sz===gr0.active;if(!app.opt.nest&&!act)return;if(!act&&(gr0.hide||[]).includes(sz))return;
      s+=`<path class="gd${act?' on':''}" d="${pathD(Q.pts,true)}" style="stroke:${GRC[k%GRC.length]}" stroke-width="${sw(act?1.8:1)}"/>`});
    if(P.link)s+=`<text class="lk" x="${b.cx}" y="${b.y0+b.h*.92}" font-size="${fs(11)}">${P.lsame?'⇉ 形を連動':'⇋ 対称連動'}</text>`;
    if(P.conn){const cc=connColor(P.conn),hh=16*u,ww=46*u,bx=b.cx-ww/2,by=b.y0-hh-6*u;s+=`<g class="cnb"><rect x="${bx}" y="${by}" width="${ww}" height="${hh}" rx="${hh/2}" style="fill:${cc}"/><text x="${b.cx}" y="${by+hh*.72}" font-size="${fs(11)}" text-anchor="middle" fill="#fff">接続 ${connLabel(P.conn)}</text></g>`}
    for(const Sh of P.shapes||[]){if(kHid(Sh))continue;const on=S.type==='ishape'&&S.s===Sh.id,st=`stroke-width="${lw(on?1.8:1)}" stroke-dasharray="${sw(6)} ${sw(3)}"`,cx=Sh.x+Sh.w/2,cy=Sh.y+Sh.h/2;let d;
      if(Sh.k==='rect')d=`M${Sh.x} ${Sh.y}h${Sh.w}v${Sh.h}h${-Sh.w}z`;else if(Sh.k==='ell'){const rx=Sh.w/2,ry=Sh.h/2;d=`M${cx-rx} ${cy}a${rx} ${ry} 0 1 0 ${2*rx} 0a${rx} ${ry} 0 1 0 ${-2*rx} 0z`}else{const n=Sh.n||6;d='';for(let k=0;k<n;k++){const a=-Math.PI/2+k*2*Math.PI/n;d+=(k?'L':'M')+(cx+Sh.w/2*Math.cos(a)).toFixed(2)+' '+(cy+Sh.h/2*Math.sin(a)).toFixed(2)}d+='z'}
      s+=`<path class="il${on?' on':''}" d="${d}" fill="${Sh.cut?'rgba(38,38,38,.85)':'none'}" ${st}/><path class="ish"${kLk(Sh)?' style="pointer-events:none"':''} data-p="${P.id}" data-s="${Sh.id}" d="${d}" fill="none" stroke-width="${sw(hitE(12))}"/>`}
    const selPath=app.tool!=='direct'&&S.type==='line'&&S.p===P.id&&((P.lines||[]).find(x=>x.id===S.l)||{}).path;for(const L of P.lines||[]){if(kHid(L))continue;const fz=L.z!=null,l0=s.length;const on=(S.type==='line'&&(S.l===L.id||(selPath&&L.path===selPath)))||KSEL.has(L.id);s+=(L.mk&&!on&&PS.marks&&app.opt.mkShow!==false?'':`<line class="il${on?' on':''}"${on?` style="stroke:${selCol({lyr:kL(L)?L.lyr:P.lyr})}"`:L.col?` style="stroke:${L.col}"`:''}${L.dash?` stroke-dasharray="${L.dash==='dot'?`${sw(1)} ${sw(3)}`:`${sw(6)} ${sw(4)}`}"`:''} x1="${L.a.x}" y1="${L.a.y}" x2="${L.b.x}" y2="${L.b.y}" stroke-width="${((on?1.5:1)*u*(+L.w>0?L.w*E.wUF():E.wpx('wIl',E.lineWpx()/1.2))).toFixed(3)}"/>`)+`<line class="ilh"${kLk(L)?' style="pointer-events:none"':''} data-p="${P.id}" data-l="${L.id}" x1="${L.a.x}" y1="${L.a.y}" x2="${L.b.x}" y2="${L.b.y}" stroke-width="${sw(hitE(12))}"/>`;
      if(on&&!P.locked&&['select','direct'].includes(app.tool))for(const k of ['a','b']){const sq=6*u;s+=`<rect class="lep" data-p="${P.id}" data-l="${L.id}" data-e="${k}" x="${L[k].x-sq/2}" y="${L[k].y-sq/2}" width="${sq}" height="${sq}" stroke-width="${sw(1)}"/>`}
      /* 重ね順で前後に出した内部線は、パーツとは別に z の位置で描く */if(fz){ZI.push({z:L.z,s:`<g transform="translate(${P.ox} ${P.oy})" style="--sel:${selCol(P)}">`+s.slice(l0)+'</g>'});s=s.slice(0,l0)}}
    if((!OP||P.fold)&&PS.marks)s+=PS.marks.svg(P,st,{u,sw,hid:kHid});
    pts.forEach((p,i)=>{if(!CL&&i===pts.length-1)return;const q=pts[(i+1)%pts.length],on=S.type==='edge'&&((S.p===P.id&&S.i===i)||(S.more||[]).some(m=>m.p===P.id&&m.i===i)),d=segD(p,q,0,0);if((P.stopE||{})[p.id])s+=`<path class="stp" d="${d}" stroke-width="${lw(3.2)}" stroke-dasharray="${sw(2)} ${sw(3)}"/>`;s+=`<g class="eg"><path class="eh${on?' on':''}" data-p="${P.id}" data-e="${i}" d="${d}" stroke-width="${sw(hitE(10))}"/><path class="ev${on?' on':''}" d="${d}" stroke-width="${lw(on?2:1.6)}"/></g>`;
      /* 辺の真ん中をつかんでも形が変わらないように、曲げる印（◇）は「ドラッグで曲げる」設定の時だけ出す（曲げるのは曲率ツール・ハンドル） */if(on&&direct&&app.opt.segBend===true&&!P.locked&&!(S.more||[]).length){const c=G.curve(p,q),m0=c?G.bez(c,.5):{x:(p.x+q.x)/2,y:(p.y+q.y)/2},r=2.6*u;s+=`<path class="cpm" data-p="${P.id}" data-e="${i}" d="M${m0.x} ${m0.y-r}l${r} ${r}l${-r} ${r}l${-r} ${-r}z" stroke-width="${sw(1.1)}"><title>ドラッグで辺をカーブにする</title></path>`}
      if(on){const m=G.segPts(pts,i),mm=m[Math.floor(m.length/2)]||p,L=G.arcLen(p,q);s+=`<text class="len" x="${(mm.x+q.x)/2}" y="${(mm.y+q.y)/2-8*u}" font-size="${fs(12)}">${app.fmtEL(L)}</text>`}});
    /* アンカーポイントツールでも、選んだ点のハンドルを出す（先をクリックで片方だけ消せる） */const dh=direct||(app.tool==='aconv'&&S.p===P.id);
    if(dh||sel||inM)pts.forEach((p,i)=>{const on=S.type==='point'&&S.p===P.id&&S.i===i;
      if(dh&&S.p===P.id&&(on||(S.type==='edge'&&(i===S.i||i===(S.i+1)%pts.length))||(S.type==='point'&&Math.abs(S.i-i)<=1)||(S.type==='point'&&((S.i===0&&i===pts.length-1)||(i===0&&S.i===pts.length-1))))){
        for(const hk of ['hi','ho'])if(p[hk]){const hx=p.x+p[hk].x,hy=p.y+p[hk].y;s+=`<line class="hl" x1="${p.x}" y1="${p.y}" x2="${hx}" y2="${hy}" stroke-width="${sw(1)}"/><g class="hd" data-p="${P.id}" data-i="${i}" data-h="${hk}" stroke-width="${sw(1)}"><circle cx="${hx}" cy="${hy}" r="${Math.min(sw(hitTouch()?10:6),Math.hypot(p[hk].x,p[hk].y)*.45)}" style="fill:transparent;stroke:none"/>${app.opt.hdShape==='square'?`<rect x="${hx-2.4*u}" y="${hy-2.4*u}" width="${4.8*u}" height="${4.8*u}"/>`:`<circle cx="${hx}" cy="${hy}" r="${sw(2.4)}"/>`}</g>`}}
      if(direct&&on&&!(S.more||[]).length&&!P.locked&&!p.hi&&!p.ho){const w=cornerW(P,i,u);if(w)s+=`<circle class="lcw" data-p="${P.id}" data-i="${i}" cx="${w.x}" cy="${w.y}" r="${sw(3.6)}" stroke-width="${sw(1.2)}"><title>ドラッグで角を丸める</title></circle>`}
      /* イラレと同じ：選んでいるアンカーはひと回り大きく、塗りつぶして色をつける */const ison=on||(S.type==='point'&&(S.more||[]).some(m=>m.p===P.id&&m.i===i)),sq=(+app.opt.ancSize||4)*u*(ison?1.6:1);s+=`<rect class="pt${ison?' on':''}${p.hi||p.ho?' sm':''}" data-p="${P.id}" data-i="${i}" x="${p.x-sq/2}" y="${p.y-sq/2}" width="${sq}" height="${sq}" stroke-width="${sw(ison?1.2:1)}"/>`});
    if((sel||inM)&&S.type==='piece')s+=`<path class="pcsel" d="${pathD(pts,CL)}" stroke-width="${sw(sel&&app.opt.alignTo==='key'&&(S.multi||[]).length?3.2:1.3)}"/>`;
    s+='</g>';ZI.push({z:zi,s:s.slice(s00)});s=s.slice(0,s00)});
  /* 文字もレイヤーの重ね順に入れられる（z があればその位置、無ければ今までどおり一番手前） */let TXS='';const TSEL=new Set(mixGet(S).T);for(const T0 of st.texts||[]){const _P=T0.p&&st.pieces.find(Q=>Q.id===T0.p);if(_P&&_P.hidden)continue;const T=_P?{...T0,x:T0.x+_P.ox-(T0.ox0||0),y:T0.y+_P.oy-(T0.oy0||0)}:T0;if(app.opt.txtHide&&!TSEL.has(T0.id))continue;const L=T.lyr&&(st.layers||[]).find(x=>x.id===T.lyr);if(T.hidden||(L&&L.hidden))continue;const on=TSEL.has(T.id)&&E.editTx!==T.id,_x=E.editTx===T.id?'':PS.text.svg(T,on,{px:sw});if(T.z!=null)ZI.push({z:T.z,s:_x});else TXS+=_x;if(T!==T0)PS.text.bbSet(T0,PS.text.bb(T))}
  ZI.sort((a,b)=>a.z-b.z);for(const o of ZI)s+=o.s;s+=GT+LBS;
  /* イラストレーターと同じく、線はパーツの塗りより優先してつかめるように：線の当たり判定だけ一番上にもう一度置く */
  if(['select','direct','ptrans','curve','aadd','adel','aconv','scissors'].includes(app.tool)){let T='';const hw=sw(hitE(9));
    st.pieces.forEach(P=>{if(P.hidden||P.locked||(E.iso&&E.iso!==P.id))return;let q='';
      for(const L of P.lines||[])if(!kHid(L)&&!kLk(L))q+=`<line class="ilh" data-p="${P.id}" data-l="${L.id}" x1="${L.a.x}" y1="${L.a.y}" x2="${L.b.x}" y2="${L.b.y}" stroke-width="${hw}"/>`;
      for(const Sh of P.shapes||[]){if(Sh.hidden||Sh.locked)continue;const d=(s.match(new RegExp('class="ish" data-p="'+P.id+'" data-s="'+Sh.id+'" d="([^"]*)"'))||[])[1];if(d)q+=`<path class="ish" data-p="${P.id}" data-s="${Sh.id}" d="${d}" fill="none" stroke-width="${hw}"/>`}
      if(q)T+=`<g transform="translate(${P.ox} ${P.oy})">${q}</g>`});
    if(app.opt.guides!==false&&!E.iso)for(const g of st.guides||[])if(g.k==='path'&&!g.locked&&!g.hidden)T+=`<path class="glh" data-g="${g.id}" d="${pathD(g.pts,g.closed)}" stroke-width="${hw}"/>`;
    s+=T}
  st.seams.forEach((m,k)=>{if(m.hidden||st.seamsHidden)return;/* 非表示のパーツ（パーツ・レイヤーとも）につながる縫い合わせ線は一緒に隠す */if([m.a,m.b].some(x=>x&&G.parts(x).some(q=>{const P=pc(q.p);return !P||P.hidden||LYH.has(P.lyr)})))return;const c=SEAMC[k%SEAMC.length],on=S.type==='seam'&&S.s===m.id,mids=[];
    for(const side of [m.a,m.b])for(const part of G.parts(side)){const P=pc(part.p);if(!P)continue;const sp=G.sidePts(P,part);if(!sp)continue;
      s+=`<polyline class="sm${on?' on':''}" data-s="${m.id}" points="${sp.map(p=>`${(p.x+P.ox).toFixed(2)},${(p.y+P.oy).toFixed(2)}`).join(' ')}" style="stroke:${c}" stroke-width="${((on?2.2:1.4)/1.4*u*E.wpx('wSm',E.lineWpx()/1.2*1.4)).toFixed(3)}"/><polyline class="smh" data-s="${m.id}" points="${sp.map(p=>`${(p.x+P.ox).toFixed(2)},${(p.y+P.oy).toFixed(2)}`).join(' ')}" stroke-width="${sw(9)}"/>`;
      const mp=G.sample(sp,3)[1];mids.push({x:mp.x+P.ox,y:mp.y+P.oy})}
    if(mids.length>=2){/* マーベラスと同じ：始まりどうし・終わりどうしを点線で結び、縫う向きを矢印で出す（真ん中どうしを斜めに結ばない） */
      if(on||['sew','msew'].includes(app.tool)){const ends=x=>{const L=G.parts(x),f=L[0],l=L[L.length-1],P0=pc(f.p),P1=pc(l.p),s0=P0&&G.sidePts(P0,f),s1=P1&&G.sidePts(P1,l);return s0&&s1?[{x:s0[0].x+P0.ox,y:s0[0].y+P0.oy},{x:s1[s1.length-1].x+P1.ox,y:s1[s1.length-1].y+P1.oy}]:null},ea=ends(m.a),eb0=ends(m.b),RV=m.rev!=null?m.rev:!!m._rev,eb=eb0&&RV?[eb0[1],eb0[0]]:eb0;
        if(ea&&eb&&on)for(let k=0;k<2;k++)s+=`<line class="cn" x1="${ea[k].x}" y1="${ea[k].y}" x2="${eb[k].x}" y2="${eb[k].y}" style="stroke:${c}" stroke-width="${sw(k?1:1.5)}" stroke-dasharray="${sw(k?2:5)} ${sw(4)}"/>`;
        if(ea&&eb)for(const e2 of [ea,eb])s+=`<circle cx="${e2[0].x}" cy="${e2[0].y}" r="${2.6*u}" style="fill:${c}" stroke="#111" stroke-width="${sw(.8)}"/>`;
        for(const side of [m.a,m.b])for(const part of G.parts(side)){const P=pc(part.p),sp=P&&G.sidePts(P,part);if(sp)s+=seamArrow(side===m.b&&RV?sp.slice().reverse():sp,P,c,u)}}
      if((on||app.opt.seamLen)&&!['dart','tuck','pleat'].includes(m.kind)){/* 縫い目の長さ：両側の長さと差（マーベラスの縫い目長さ表示） */
        const SL=[m.a,m.b].map(side=>{const L=G.parts(side);let t=0;for(const q of L){const P=pc(q.p),sp=P&&G.sidePts(P,q);if(sp)t+=G.polyLen(sp)}const q=L[Math.floor(L.length/2)],P=q&&pc(q.p),sp=P&&G.sidePts(P,q);if(!sp)return null;const mp=G.sample(sp,3)[1],a=sp[0],b=sp[sp.length-1];let nx=-(b.y-a.y),ny=b.x-a.x;const nl=Math.hypot(nx,ny)||1;nx/=nl;ny/=nl;const cx=P.pts.reduce((t,p)=>t+p.x,0)/P.pts.length,cy=P.pts.reduce((t,p)=>t+p.y,0)/P.pts.length;if((mp.x-cx)*nx+(mp.y-cy)*ny<0){nx=-nx;ny=-ny}return{t,x:mp.x+P.ox+nx*14*u,y:mp.y+P.oy+ny*14*u}});
        if(SL[0]&&SL[1]){const d=SL[1].t-SL[0].t,bad=!(m.pucker>0)&&Math.abs(d)>(app.opt.seamTol??.3);SL.forEach((q,j)=>{const txt=app.fmtL?app.fmtL(q.t,1):q.t.toFixed(1)+' cm',dd=j&&Math.abs(d)>=.05?`（${d>0?'+':'−'}${app.fmtL?app.fmtL(Math.abs(d),1):Math.abs(d).toFixed(1)}）`:'';s+=`<text class="slen${bad&&j?' bad':''}" x="${q.x}" y="${q.y}" font-size="${fs(10.5)}" text-anchor="middle" dominant-baseline="middle" style="fill:${bad&&j?'#e5483b':c}">${txt}${dd}</text>`})}}
      if(!['dart','tuck','pleat'].includes(m.kind)&&(['sew','msew'].includes(app.tool)||['sew','msew'].includes(app.tool3)))for(const q of mids)s+=`<text class="tg" x="${q.x}" y="${q.y}" font-size="${fs(11)}" style="fill:${c}" dy="${-7*u}">${k+1}</text>`}});
  const drawSide=(side,cls)=>{for(const part of G.parts(side)){const P=pc(part.p),sp=P&&G.sidePts(P,part);if(sp){const pts=sp.map(p=>`${p.x+P.ox},${p.y+P.oy}`).join(' ');/* 光る線：太い半透明の光＋芯（黒い太線はやめる） */s+=`<polyline class="${cls} g" points="${pts}" stroke-width="${sw(9)}"/><polyline class="${cls}" points="${pts}" stroke-width="${sw(3)}"/>`}if(sp)s+=''+seamArrow(sp,P,'#fff',u)}};
  (st.tacks||[]).forEach(T=>{const A=pc(T.a.p),B=pc(T.b.p);if(!A||!B)return;const a={x:T.a.x+A.ox,y:T.a.y+A.oy},b={x:T.b.x+B.ox,y:T.b.y+B.oy},on=S.type==='tack'&&S.k===T.id,r=1.2*u*3;
    s+=`<line class="tk${on?' on':''}" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke-width="${sw(on?2:1)}" stroke-dasharray="${sw(4)} ${sw(3)}"/>`;
    for(const q of [a,b])s+=`<path class="tk${on?' on':''}" d="M${q.x-r} ${q.y-r}L${q.x+r} ${q.y+r}M${q.x-r} ${q.y+r}L${q.x+r} ${q.y-r}" stroke-width="${sw(on?2.4:1.8)}"/><circle class="tkh" data-k="${T.id}" cx="${q.x}" cy="${q.y}" r="${r*1.6}"/>`});
  if(app.pending)drawSide(app.pending,'pend');
  /* 縫製の候補（マーベラスの自動縫製の手助け）：1つ目の辺を選んだら、長さがほぼ同じ辺を緑の点線で示す */
  if(app.pending&&['sew','zip'].includes(app.tool)&&app.opt.sewSug!==false){try{let L=0;const pp=G.parts(app.pending),own=new Set(pp.map(x=>x.p));for(const part of pp){const P=pc(part.p),sp=P&&G.sidePts(P,part);if(sp)L+=G.polyLen(sp)}
    if(L>1){const used=new Set();for(const m of st.seams||[])for(const x of [m.a,m.b])for(const q of G.parts(x))used.add(q.p+'|'+q.from+'|'+q.to);const cand=[];
      for(const P of st.pieces){if(P.hidden||P.kind==='line'||own.has(P.id))continue;const n=P.pts.length;for(let i=0;i<n;i++){const sd=G.edgeSide(P,i);if(used.has(P.id+'|'+sd.from+'|'+sd.to))continue;const sp=G.sidePts(P,sd);if(!sp)continue;const l=G.polyLen(sp),d=Math.abs(l-L);if(d<=Math.max(.4,L*.03))cand.push({P,sp,d})}}
      cand.sort((a,b)=>a.d-b.d);for(const c of cand.slice(0,6))s+=`<polyline class="sug" points="${c.sp.map(p=>`${p.x+c.P.ox},${p.y+c.P.oy}`).join(' ')}" stroke-width="${sw(4)}" stroke-dasharray="${sw(5)} ${sw(4)}"/>`}}catch(e){}}
  if(app.multi){for(const x of app.multi.a)drawSide(x,'pend');for(const x of app.multi.b)drawSide(x,'pend b');
    /* 順番の番号と縫う向きの矢印 */for(const [L,cl] of [[app.multi.a,'#ffb84d'],[app.multi.b,'#5bc0ff']])L.forEach((x,k)=>{const P=pc(x.p),sp=P&&G.sidePts(P,x);if(!sp||sp.length<2)return;const a0=sp[0],a1=sp[1],ang=Math.atan2(a1.y-a0.y,a1.x-a0.x),X0=a0.x+P.ox,Y0=a0.y+P.oy,r=5*u;s+=`<circle cx="${X0}" cy="${Y0}" r="${r}" fill="${cl}" pointer-events="none"/><text x="${X0}" y="${Y0+r*.42}" font-size="${fs(7)}" text-anchor="middle" fill="#111" font-weight="700" pointer-events="none">${k+1}</text>`;const m=sp[Math.floor(sp.length/2)],mn=sp[Math.min(sp.length-1,Math.floor(sp.length/2)+1)],mp=sp[Math.max(0,Math.floor(sp.length/2)-1)],an=Math.atan2(mn.y-mp.y,mn.x-mp.x),MX=m.x+P.ox,MY=m.y+P.oy,A=6*u;s+=`<path d="M${MX+Math.cos(an)*A},${MY+Math.sin(an)*A} L${MX+Math.cos(an+2.5)*A},${MY+Math.sin(an+2.5)*A} L${MX+Math.cos(an-2.5)*A},${MY+Math.sin(an-2.5)*A}Z" fill="${cl}" pointer-events="none"/>`})}
  if(cdraft&&cdraft.pts.length){const tp=cdraft.pts.map(p=>({x:p.x,y:p.y,auto:!p.corner}));if(cdraft.cur&&!drag)tp.push({x:cdraft.cur.x,y:cdraft.cur.y,auto:true});tp.forEach((p,i)=>autoH(tp,i,false));
    s+=`<path class="prev" d="${pathD(tp,false)}" fill="none" stroke-width="${sw(1.5)}"/>`;cdraft.pts.forEach((p,i)=>{const sq=(+app.opt.ancSize||4)*u;s+=`<rect class="pt${i===0&&cdraft.pts.length>=3?' on':''}" x="${p.x-sq/2}" y="${p.y-sq/2}" width="${sq}" height="${sq}" stroke-width="${sw(1)}"/>`})}
  if(cutp&&cutp.pts.length)s+=cutSVG(u);
  if(pen&&pen.pts.length){const all=pen.pts.slice();let d=pathD(all,false);const last=all[all.length-1];
    if(pen.cur&&!drag){const tmp=[last,{x:pen.cur.x,y:pen.cur.y}];d+=segD(last,tmp[1],0,0).replace(/^M[^LC]*/,'')}if(pen.cur&&!drag&&app.opt.penInfo!==false){const dx=pen.cur.x-last.x,dy=pen.cur.y-last.y,L=Math.hypot(dx,dy);if(L>.05){const ang=(-Math.atan2(dy,dx)*180/Math.PI+360)%360;s+=`<text class="len" x="${pen.cur.x+9*u}" y="${pen.cur.y-9*u}" font-size="${fs(11)}">${pen.typed?pen.typed+' cm ⏎':app.fmtL?app.fmtL(L):L.toFixed(1)}　${ang.toFixed(0)}°</text>`}}
    s+=`<path class="penp" d="${d}" stroke-width="${sw(1.5)}"/>`;
    all.forEach((p,i)=>{const sq=6*u;s+=`<rect class="pt${i===0&&pen.cur&&pen.cur.first?' on':''}" x="${p.x-sq/2}" y="${p.y-sq/2}" width="${sq}" height="${sq}" stroke-width="${sw(1.2)}"/>`;
      for(const hk of ['hi','ho'])if(p[hk]&&i>=all.length-1)s+=`<line class="hl" x1="${p.x}" y1="${p.y}" x2="${p.x+p[hk].x}" y2="${p.y+p[hk].y}" stroke-width="${sw(1)}"/><circle class="hd" cx="${p.x+p[hk].x}" cy="${p.y+p[hk].y}" r="${sw(3.5)}" stroke-width="${sw(1.2)}"/>`})}
  s+=TXS;
  s+=linkSVG(u);if(hovA&&!drag&&!(pre&&(pre.k==='dartp'||pre.k==='slash'||pre.k==='pleatp'))&&HOVT.includes(app.tool)&&app.st.pieces.includes(hovA.P)){const P=hovA.P;if(hovA.k==='a'){const p=P.pts[hovA.i];if(p){const x=p.x+P.ox,y=p.y+P.oy,sq=(+app.opt.ancSize||4)*u;/* イラレと同じ：さわっている点は同じ大きさのまま色だけ変える（大きな枠は出さない） */s+=`<rect class="hvA" x="${x-sq/2}" y="${y-sq/2}" width="${sq}" height="${sq}" stroke-width="${sw(1)}"/><text class="hvT" x="${x+5*u}" y="${y+9*u}" font-size="${fs(5)}">アンカー</text>`}}
    else if(app.tool!=='select'){s+=`<circle class="hvE" cx="${hovA.x}" cy="${hovA.y}" r="${sw(1.7)}"/><text class="hvT" x="${hovA.x+7*u}" y="${hovA.y+12*u}" font-size="${fs(6.5)}">パス</text>`}}
  if(pre&&pre.k==='dartp')s+=dartSVG(u);
  if(pre&&pre.k==='pleatp')s+=pleatSVG(u);
  s+=extraSVG(u);
    if((app.sel.xtra||[]).length){const u2=sw(1),z=(+app.opt.ancSize||4)*u2*1.6;for(const m of app.sel.xtra){const Q=pc(m.p);if(!Q)continue;if(m.l){const l=(Q.lines||[]).find(x=>x.id===m.l);if(l){const p=l[m.e];s+=`<rect class="xsel" x="${p.x+Q.ox-z/2}" y="${p.y+Q.oy-z/2}" width="${z}" height="${z}" fill="var(--acc,#2b7cff)" stroke="#fff" stroke-width="${u2}" pointer-events="none"/>`}}else if(m.s){const S2=(Q.shapes||[]).find(x=>x.id===m.s);if(S2)s+=`<rect class="xsel" x="${S2.x+Q.ox}" y="${S2.y+Q.oy}" width="${S2.w}" height="${S2.h}" fill="none" stroke="var(--acc,#2b7cff)" stroke-width="${u2*1.5}" stroke-dasharray="${u2*4} ${u2*2}" pointer-events="none"/>`}}}
  if(pre&&pre.k==='spread'){const v=E.view;s+=`<line class="cut" x1="${pre.x}" y1="${v.y}" x2="${pre.x}" y2="${v.y+v.h}" stroke-width="${sw(1.5)}" stroke-dasharray="${sw(5)} ${sw(3)}" style="pointer-events:none"/><circle cx="${pre.x}" cy="${pre.y}" r="${sw(4)}" fill="var(--acc)" stroke="none" style="pointer-events:none"/>`}
  slashBar();if(pre&&pre.k==='slash'){if(!pre.geo)pre.geo=slashGeo(pre.P,pre.a,pre.b);if(pre.geo)s+=slashSVG(u)}
  if(pre){if(pre.k==='rect'||pre.k==='ell'){const r=pre.r;s+=pre.k==='rect'?`<rect class="prev" x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" stroke-width="${sw(1.5)}"/>`:`<ellipse class="prev" cx="${r.x+r.w/2}" cy="${r.y+r.h/2}" rx="${r.w/2}" ry="${r.h/2}" stroke-width="${sw(1.5)}"/>`;
      s+=`<text class="len" x="${r.x+r.w}" y="${r.y-6*u}" font-size="${fs(12)}">${app.fmtN(r.w)} × ${app.fmtN(r.h)} ${app.uLabel()}</text>`}
    if(pre.k==='line'){const L=Math.hypot(pre.b.x-pre.a.x,pre.b.y-pre.a.y),ang=Math.atan2(-(pre.b.y-pre.a.y),pre.b.x-pre.a.x)*180/Math.PI;s+=`<line class="${pre.tool==='knife'?'cut':'prev'}" x1="${pre.a.x}" y1="${pre.a.y}" x2="${pre.b.x}" y2="${pre.b.y}" stroke-width="${sw(2)}"/><text class="len" x="${pre.b.x}" y="${pre.b.y-8*u}" font-size="${fs(12)}">${app.fmtL(L)}  ${ang.toFixed(0)}°</text>`}
    if(pre.k==='marq'&&pre.r){const r=pre.r;s+=`<rect class="marq" x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" stroke-width="${sw(1)}" stroke-dasharray="${sw(4)} ${sw(3)}"/>`}
    if(pre.k==='zoom'){const r=pre.r;s+=`<rect class="prev" x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" stroke-width="${sw(1)}"/>`}}
  s+=PS.sacorner?PS.sacorner.guides(u):'';
  if(app.tool==='satool'){/* 縫い代編集：全部の辺に幅を出し、角に◇（クリックで角の処理） */for(const P of st.pieces){if(P.hidden||P.kind==='line'||!P.pts||P.pts.length<3)continue;const n=P.pts.length,sg=Math.sign(G.area(G.flat(P.pts)))||1;
      for(let i=0;i<n;i++){const a=P.pts[i],b=P.pts[(i+1)%n],w=(P.saE||{})[a.id]??(P.sa??1),nn=G.nrm(a,b,sg),L=Math.hypot(b.x-a.x,b.y-a.y);if(L<2*u*10)continue;const o=w+7*u,x=(a.x+b.x)/2+P.ox+nn.x*o,y=(a.y+b.y)/2+P.oy+nn.y*o;s+=`<text class="salb${(P.saE||{})[a.id]!=null?' own':''}" x="${x.toFixed(2)}" y="${y.toFixed(2)}" font-size="${fs(10)}" text-anchor="middle" dominant-baseline="middle">${+w.toFixed(2)}</text>`}
      for(let i=0;i<n;i++){const p=P.pts[i],x=p.x+P.ox,y=p.y+P.oy,r=4*u,on=!!(P.saC||{})[p.id];s+=`<path class="sac${on?' on':''}" data-p="${P.id}" data-i="${i}" d="M${x} ${y-r}L${x+r} ${y}L${x} ${y+r}L${x-r} ${y}Z" stroke-width="${sw(1)}"/>`}}}
  {const MX=mixGet(S),xt=['rotate','scale','reflect'].includes(app.tool)&&(mixMany(S)||MX.D.length);if(xt||((MX.D.length||MX.K.length)&&!MX.P.length&&['select','direct'].includes(app.tool))){const b=mixBox(S);if(b){const c=xt&&E.pivot||{x:b.cx,y:b.cy},r=xt?7*u:6*u;if(b.x0!=null&&MX.D.length&&!xt)s+=`<rect class="gdbb" x="${b.x0}" y="${b.y0}" width="${Math.max(0,b.x1-b.x0)}" height="${Math.max(0,b.y1-b.y0)}" fill="none" stroke-width="${sw(1)}" stroke-dasharray="${sw(3)} ${sw(3)}"/>`;
      s+=`<g class="pivot${xt?'':' ctr'}"${xt?'':' data-mxc="1"'}>${xt?'':`<circle class="mxch" cx="${c.x}" cy="${c.y}" r="${14*u}" fill="transparent" stroke="none"><title>つかんでまとめて動かす</title></circle>`}<circle cx="${c.x}" cy="${c.y}" r="${r}" stroke-width="${sw(1.5)}"/><path d="M${c.x-r*1.8} ${c.y}H${c.x+r*1.8}M${c.x} ${c.y-r*1.8}V${c.y+r*1.8}" stroke-width="${sw(1.2)}"/></g>`;if(drag&&drag.k==='xrot')s+=`<text class="len" x="${c.x+r*2}" y="${c.y-r*2}" font-size="${fs(12)}">${(-drag.deg||0).toFixed(1)}°</text>`}}}
  if(app.tool==='rotate'&&S.type==='piece'&&pc(S.p)&&!mixMany(S)){const P=pc(S.p),b=G.bbox(G.flat(P.pts)),c=E.pivot||{x:b.cx+P.ox,y:b.cy+P.oy},r=7*u;s+=`<g class="pivot"><circle cx="${c.x}" cy="${c.y}" r="${r}" stroke-width="${sw(1.5)}"/><path d="M${c.x-r*1.8} ${c.y}H${c.x+r*1.8}M${c.x} ${c.y-r*1.8}V${c.y+r*1.8}" stroke-width="${sw(1.2)}"/></g>`;
    if(drag&&drag.k==='rot')s+=`<text class="len" x="${c.x+r*2}" y="${c.y-r*2}" font-size="${fs(12)}">${(-drag.deg||0).toFixed(1)}°</text>`}
  /* バウンディングボックス（選択ツール）：四隅・辺の□で拡大縮小、角の少し外側をドラッグで回転 */
  if((app.tool==='select'||app.tool==='ptrans')&&!(S.multi||[]).length&&S.type==='piece'&&pc(S.p)&&!pc(S.p).locked&&!pc(S.p).hidden&&app.opt.bbox!==false){const P=pc(S.p),b=G.bbox(G.flat(P.pts)),x0=b.x0+P.ox,y0=b.y0+P.oy,x1=x0+b.w,y1=y0+b.h,xm=(x0+x1)/2,ym=(y0+y1)/2,hs=5*u;
    const H8={nw:[x0,y0],n:[xm,y0],ne:[x1,y0],e:[x1,ym],se:[x1,y1],s:[xm,y1],sw:[x0,y1],w:[x0,ym]};
    s+=`<rect class="bbx" x="${x0}" y="${y0}" width="${b.w}" height="${b.h}" stroke-width="${sw(1)}"/>`;
    for(const k of ['nw','ne','se','sw'])s+=`<circle class="bbr" data-h="${k}" cx="${H8[k][0]+(k.includes('w')?-1:1)*hs*2.2}" cy="${H8[k][1]+(k.includes('n')?-1:1)*hs*2.2}" r="${hs*2.6}"/>`;
    for(const k in H8)s+=`<rect class="bbh" data-h="${k}" x="${H8[k][0]-hs}" y="${H8[k][1]-hs}" width="${hs*2}" height="${hs*2}" stroke-width="${sw(1)}"/>`;if(drag&&drag.k==='bbs'&&drag.wh)s+=`<text class="len" x="${xm}" y="${y1+hs*5}" text-anchor="middle" font-size="${fs(12)}">${drag.wh[0].toFixed(1)} × ${drag.wh[1].toFixed(1)} cm</text>`}
  s+=GRID;
  if(E.alignG&&(drag||pen||hover||cdraft))for(const g of E.alignG)s+=g.a?(()=>{const dx=g.to.x-g.o.x,dy=g.to.y-g.o.y,l=Math.hypot(dx,dy)||1,ex=dx/l*30*u,ey=dy/l*30*u;return `<line class="sgd" x1="${g.o.x-ex}" y1="${g.o.y-ey}" x2="${g.to.x+ex}" y2="${g.to.y+ey}" stroke-width="${sw(g.ref?2.2:1)}"/>`})():g.x!=null?`<line class="sgd" x1="${g.x}" y1="${Math.min(g.o.y,(E.snapHit||g.o).y)-20*u}" x2="${g.x}" y2="${Math.max(g.o.y,(E.snapHit||g.o).y)+20*u}" stroke-width="${sw(1)}"/>`:`<line class="sgd" x1="${Math.min(g.o.x,(E.snapHit||g.o).x)-20*u}" y1="${g.y}" x2="${Math.max(g.o.x,(E.snapHit||g.o).x)+20*u}" y2="${g.y}" stroke-width="${sw(1)}"/>`;
  /* Option(Alt)＋ドラッグで複製中：イラレと同じく元の形をその場に残して見せる（動いているのがコピー） */
  if(drag&&drag.snap&&drag.moved!==false&&(E.altNow||drag.dup)&&!['marq','pan','cnew'].includes(drag.k)){try{if(!drag._g)drag._g=JSON.parse(drag.snap);const S0=drag._g;let g='';
    for(const P0 of S0.pieces||[]){const P=st.pieces.find(x=>x.id===P0.id);const moved=!P||P.ox!==P0.ox||P.oy!==P0.oy||JSON.stringify(P.pts)!==JSON.stringify(P0.pts);
      if(moved||(drag.dup&&false))g+=`<path d="${pathD(P0.pts,!(P0.open||P0.kind==='line'))}" transform="translate(${P0.ox} ${P0.oy})" style="fill:${P0.kind==='line'?'none':(P0.color||'#888')}"/>`;
      for(const L0 of P0.lines||[]){const L=P&&(P.lines||[]).find(x=>x.id===L0.id);if(!L||L.a.x!==L0.a.x||L.a.y!==L0.a.y||L.b.x!==L0.b.x||L.b.y!==L0.b.y||(moved&&P))g+=`<line x1="${L0.a.x+P0.ox}" y1="${L0.a.y+P0.oy}" x2="${L0.b.x+P0.ox}" y2="${L0.b.y+P0.oy}"/>`}}
    for(const g0 of S0.guides||[]){if(g0.k!=='path')continue;const G1=(st.guides||[]).find(x=>x.id===g0.id);if(G1&&JSON.stringify(G1.pts)===JSON.stringify(g0.pts))continue;g+=`<path d="${pathD(g0.pts,!!g0.closed)}" style="fill:none"/>`}
    if(g)s+=`<g class="dupGhost" stroke-width="${sw(1)}">${g}</g>`}catch(_){}}
  /* スマートガイド */
  if(drag&&drag.eq&&drag.k==='move')for(const g of drag.eq){const a=4*u;if(g.y!=null)s+=`<path class="sgeq" d="M${g.x0} ${g.y}H${g.x1}M${g.x0} ${g.y-a}v${2*a}M${g.x1} ${g.y-a}v${2*a}" stroke-width="${sw(1)}"/><text class="sgT" x="${(g.x0+g.x1)/2}" y="${g.y-a*1.5}" font-size="${(9*u).toFixed(3)}">${app.fmtN(g.x1-g.x0)}</text>`;else s+=`<path class="sgeq" d="M${g.x} ${g.y0}V${g.y1}M${g.x-a} ${g.y0}h${2*a}M${g.x-a} ${g.y1}h${2*a}" stroke-width="${sw(1)}"/><text class="sgT" x="${g.x+a*1.5}" y="${(g.y0+g.y1)/2}" font-size="${(9*u).toFixed(3)}">${app.fmtN(g.y1-g.y0)}</text>`}
  if(drag&&drag.sg)for(const g of drag.sg)s+=g.x!=null?`<line class="sgd" x1="${g.x}" y1="${v.y}" x2="${g.x}" y2="${v.y+v.h}" stroke-width="${sw(1)}"/>`:`<line class="sgd" x1="${v.x}" y1="${g.y}" x2="${v.x+v.w}" y2="${g.y}" stroke-width="${sw(1)}"/>`;
  if(pre&&pre.k==='org')s+=`<line class="gdl on" x1="${v.x}" y1="${pre.y}" x2="${v.x+v.w}" y2="${pre.y}" stroke-width="${sw(1)}" stroke-dasharray="${sw(4)}"/><line class="gdl on" x1="${pre.x}" y1="${v.y}" x2="${pre.x}" y2="${v.y+v.h}" stroke-width="${sw(1)}" stroke-dasharray="${sw(4)}"/>`;
  if(pre&&pre.k==='guide')s+=pre.dir==='h'?`<line class="gdl on" x1="${v.x}" y1="${pre.pos}" x2="${v.x+v.w}" y2="${pre.pos}" stroke-width="${sw(1.2)}"/>`:`<line class="gdl on" x1="${pre.pos}" y1="${v.y}" x2="${pre.pos}" y2="${v.y+v.h}" stroke-width="${sw(1.2)}"/>`;
  svg.classList.toggle('rulOn',!!app.opt.rulers);svg.classList.toggle('glk',!!app.opt.glock);
  if(app.opt.rulers){const R=18*u;s+=`<rect class="rul" data-r="h" x="${v.x}" y="${v.y}" width="${v.w}" height="${R}"/><rect class="rul" data-r="v" x="${v.x}" y="${v.y}" width="${R}" height="${v.h}"/>`;
    const uf=+app.fmtN(1,4)||1,raw=v.w*uf/12,p10=Math.pow(10,Math.floor(Math.log10(raw))),stU=[1,2,5,10].map(k=>k*p10).find(k=>k>=raw)||10*p10,st2=stU/uf,lb=x=>+(x*uf).toFixed(4),OG=app.org();for(let x=OG.x+Math.ceil((v.x-OG.x)/st2)*st2;x<v.x+v.w;x+=st2){s+=`<line class="rt" x1="${x}" y1="${v.y+R*.55}" x2="${x}" y2="${v.y+R}" stroke-width="${sw(1)}"/><text class="rtx" x="${x+2*u}" y="${v.y+R*.5}" font-size="${fs(9)}">${lb(x-OG.x)}</text>`}
    for(let y=OG.y+Math.ceil((v.y-OG.y)/st2)*st2;y<v.y+v.h;y+=st2){s+=`<line class="rt" x1="${v.x+R*.55}" y1="${y}" x2="${v.x+R}" y2="${y}" stroke-width="${sw(1)}"/><text class="rtx" x="${v.x+2*u}" y="${y-2*u}" font-size="${fs(9)}">${lb(y-OG.y)}</text>`}
    s+=`<rect class="rulc" x="${v.x}" y="${v.y}" width="${R}" height="${R}"/>`}
  /* 動かしている時：近くのほかの物のアンカー（□）と中心（×）を出す。どこに合わせられるかが見える（イラレのスマートガイドと同じ） */
  if(drag&&E.lastQ&&app.opt.smart!==false&&['move','mix','btn','lmove','guide','pts','pt','cpt','xbb','bbs','rot','xrot','ctr','ctr2'].includes(drag.k)){const Q0=E.lastQ,R=90*u,MS=mixGet(S),skP=new Set([...MS.P,...(drag.P?[drag.P.id]:[])]),skG=new Set([...MS.D,...(drag.g?[drag.g.id]:[])]),tg=[];const add=(x,y,c)=>{if(Math.abs(x-Q0.x)<R&&Math.abs(y-Q0.y)<R)tg.push([x,y,c])};
    for(const P of st.pieces){if(P.hidden||skP.has(P.id))continue;for(const p of P.pts)add(p.x+P.ox,p.y+P.oy,0);const bb=G.bbox(G.flat(P.pts));add(bb.cx+P.ox,bb.cy+P.oy,1);for(const L of P.lines||[]){if(L.hidden||(drag.grp||[]).includes(L))continue;add(L.a.x+P.ox,L.a.y+P.oy,0);add(L.b.x+P.ox,L.b.y+P.oy,0);add((L.a.x+L.b.x)/2+P.ox,(L.a.y+L.b.y)/2+P.oy,1)}for(const Sh of P.shapes||[]){if(Sh.hidden||Sh===drag.B)continue;for(const t of shPts(Sh,P))add(t.x,t.y,t.k==='c'?1:0)}}
    for(const g of st.guides||[]){if(g.hidden||skG.has(g.id)||g.k!=='path'||!g.pts)continue;for(const p of g.pts)add(p.x,p.y,0);const bb=G.bbox(g.pts);add(bb.cx,bb.cy,1)}
    const a=3*u;for(const [x,y,c] of tg.slice(0,400))s+=c?`<path class="nearc" d="M${x-a} ${y-a}L${x+a} ${y+a}M${x+a} ${y-a}L${x-a} ${y+a}" stroke-width="${sw(1.2)}"/>`:`<rect class="neara" x="${x-a*.8}" y="${y-a*.8}" width="${a*1.6}" height="${a*1.6}" stroke-width="${sw(1)}"/>`}
  s+=SILH;
  if(PS.draft)try{s+=PS.draft.svg({u,sw,fs,lw,v,S})}catch(er){console.warn(er)}
  if(hover&&hover.snapped)s+=`<circle class="snap" cx="${hover.x}" cy="${hover.y}" r="${sw(3.5)}" stroke-width="${sw(1.5)}"/>`;
  /* 吸着の印は、選択の四角より上に出す */if(drag&&drag.jt)s+=joinMark(drag.jt,u);
  svg.innerHTML=`<defs><pattern id="fuseH" width="1.2" height="1.2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="1.2" stroke="#ffffff" stroke-opacity=".35" stroke-width=".25"/></pattern><marker id="ar" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#a5a5a5"/></marker>${arDefs(st)}</defs>`+s;
  svg.dataset.tool=app.tool+(space?(E.cmd?' zoom':' pan'):'');
}
E.pathD=pathD;
E.render=()=>{if(svg&&app.st&&svg.clientWidth){render();miniUpd()}if(app&&app.onSel)app.onSel();if(app&&app.syncIb)app.syncIb()};
/* ミニマップ：2D の右下に全体の縮図。赤い枠が今見えている範囲。クリック・ドラッグでそこへ移動（表示 → ミニマップ） */
let miniEl=null,miniKey='',miniT=0;
function miniUpd(){const on=app.opt.mini!==false;if(!on){if(miniEl)miniEl.hidden=true;return}const cv=document.getElementById('cv');if(!cv)return;
  if(!miniEl){miniEl=document.createElement('div');miniEl.className='mini2';miniEl.innerHTML='<svg xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet"><g class="mp"></g><rect class="mv" vector-effect="non-scaling-stroke"/></svg><button class="minix" title="全体図を隠す（表示 → ミニマップ で戻す）">×</button>';cv.appendChild(miniEl);miniEl.querySelector('.minix').addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();app.opt.mini=false;window.__ps&&window.__ps.store.set('opt',app.opt);miniEl.hidden=true;app.toast&&app.toast('全体図を隠しました（表示 → ミニマップ で戻す）')});
    let dn=false;const go=e=>{const s=miniEl.firstChild,m=s.getScreenCTM();if(!m)return;const p=s.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const q=p.matrixTransform(m.inverse()),v=E.view;E.view={...v,x:q.x-v.w/2,y:q.y-v.h/2};E.render()};
    miniEl.addEventListener('pointerdown',e=>{e.stopPropagation();dn=true;miniEl.setPointerCapture(e.pointerId);go(e)});miniEl.addEventListener('pointermove',e=>{if(dn)go(e)});miniEl.addEventListener('pointerup',()=>dn=false);miniEl.addEventListener('wheel',e=>e.stopPropagation(),{passive:true})}
  miniEl.hidden=false;const L=app.st.pieces.filter(P=>!P.hidden&&P.pts&&P.pts.length>1),v=E.view;
  /* パーツの形は 0.3 秒に1回だけ作り直す（ドラッグ中も軽い） */const now=performance.now(),k=L.length+'|'+L.map(P=>P.ox.toFixed(0)+','+P.oy.toFixed(0)+','+P.pts.length).join(';');let b=miniEl._b;
  if(!b||(k!==miniKey&&now-miniT>300)){miniKey=k;miniT=now;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;const ds=L.map(P=>{const f=G.flat(P.pts);for(const p of f){x0=Math.min(x0,p.x+P.ox);y0=Math.min(y0,p.y+P.oy);x1=Math.max(x1,p.x+P.ox);y1=Math.max(y1,p.y+P.oy)}return'M'+f.map(p=>(p.x+P.ox).toFixed(1)+' '+(p.y+P.oy).toFixed(1)).join('L')+'Z'});if(!L.length){x0=-50;y0=-50;x1=50;y1=50}
    b=miniEl._b={x0,y0,x1,y1};miniEl.querySelector('.mp').innerHTML=ds.map((d,i)=>`<path d="${d}" fill="${L[i].color||'#cfd3da'}"/>`).join('')}
  const X0=Math.min(b.x0,v.x),Y0=Math.min(b.y0,v.y),X1=Math.max(b.x1,v.x+v.w),Y1=Math.max(b.y1,v.y+v.h),m=(X1-X0)*.04;miniEl.firstChild.setAttribute('viewBox',[X0-m,Y0-m,X1-X0+2*m,Y1-Y0+2*m].map(n=>n.toFixed(1)).join(' '));const r=miniEl.querySelector('.mv');r.setAttribute('x',v.x);r.setAttribute('y',v.y);r.setAttribute('width',v.w);r.setAttribute('height',v.h)}
/* 選択範囲にズーム（⇧⌘0）：選んだパーツ（なければ全体）がちょうど入る倍率に */
E.fitSel=()=>{const ids=new Set([app.sel.p,...(app.sel.multi||[])].filter(Boolean)),L=app.st.pieces.filter(P=>ids.has(P.id));if(!L.length){E.fit();E.render();return false}let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const P of L){const b=G.bbox(G.flat(P.pts));x0=Math.min(x0,b.x0+P.ox);y0=Math.min(y0,b.y0+P.oy);x1=Math.max(x1,b.x1+P.ox);y1=Math.max(y1,b.y1+P.oy)}
  const r=svg.clientWidth/Math.max(1,svg.clientHeight),pad=Math.max(3,(x1-x0+y1-y0)*.06);let w=x1-x0+2*pad,h=y1-y0+2*pad;if(w/h<r)w=h*r;else h=w/r;E.view={x:(x0+x1)/2-w/2,y:(y0+y1)/2-h/2,w,h};E.render();return true};
const H=e=>{const t=e.target;return{mxc:t.closest&&t.closest('[data-mxc]'),sac:t.closest&&t.closest('.sac'),bbh:t.closest&&t.closest('.bbh'),bbr:t.closest&&t.closest('.bbr'),ish:t.closest&&t.closest('.ish'),gl:t.closest&&t.closest('.glh'),rul:t.closest&&t.closest('.rul'),rulc:t.closest&&t.closest('.rulc'),st:t.closest&&t.closest('.sth'),pr:t.closest&&t.closest('.prh'),tk:t.closest&&t.closest('.tkh'),bt:t.closest&&t.closest('.bth'),nt:t.closest&&t.closest('.nth'),pt:t.closest&&t.closest('.pt[data-p]'),hd:t.closest&&t.closest('.hd[data-p]'),eh:t.closest&&t.closest('.eh'),pc:t.closest&&t.closest('.pc'),sm:t.closest&&t.closest('.sm,.smh'),il:t.closest&&t.closest('.ilh'),lep:t.closest&&t.closest('.lep'),lcw:t.closest&&t.closest('.lcw'),cpm:t.closest&&t.closest('.cpm'),ctr:t.closest&&t.closest('.ctr'),ctr2:t.closest&&t.closest('.ctr2'),smend:t.closest&&t.closest('.smend'),tx:t.closest&&t.closest('.memo')}};
function rectFrom(a,b,e){let w=b.x-a.x,h=b.y-a.y;if(e.shiftKey){const m=Math.max(Math.abs(w),Math.abs(h));w=Math.sign(w||1)*m;h=Math.sign(h||1)*m}
  if(e.altKey)return{x:a.x-Math.abs(w),y:a.y-Math.abs(h),w:2*Math.abs(w),h:2*Math.abs(h)};return{x:Math.min(a.x,a.x+w),y:Math.min(a.y,a.y+h),w:Math.abs(w),h:Math.abs(h)}}
E.makeShape=(kind,x,y,w,h,name)=>{const k=.5523;let P;
  if(kind==='rect')P=PS.newPiece(name||'パーツ'+(app.st.pieces.length+1),[[0,0],[w,0],[w,h],[0,h]],{ox:x,oy:y,color:'#8a7b5a',top:1.45});
  else{P=PS.newPiece(name||'パーツ'+(app.st.pieces.length+1),[[w/2,0],[w,h/2],[w/2,h],[0,h/2]],{ox:x,oy:y,color:'#6f7f9a',top:1.45});const [t,r,b,l]=P.pts;
    t.hi={x:-w/2*k,y:0};t.ho={x:w/2*k,y:0};r.hi={x:0,y:-h/2*k};r.ho={x:0,y:h/2*k};b.hi={x:w/2*k,y:0};b.ho={x:-w/2*k,y:0};l.hi={x:0,y:h/2*k};l.ho={x:0,y:-h/2*k};P.pts.forEach(p=>p.smooth=true)}
  app.apply(()=>{app.st.pieces.push(P);app.select({type:'piece',p:P.id});return true});return P};
/* ---------- 文字（メモ）：その場で入力 ---------- */
function memoEdit(T,isNew){const old=document.getElementById('memoEd');if(old&&old._fin)old._fin(true);else if(old)old.remove();const TX=PS.text,B=TX.base(T);let fsz=12;
  const ta=document.createElement('textarea');ta.id='memoEd';ta.className='memoEd';ta.value=T.t||'';ta.spellcheck=false;ta.rows=Math.max(1,(T.t||'').split('\n').length);
  /* 入力中も文字の見た目（フォント・大きさ・色・行送り・揃え）のまま。イラレと同じ */
  const lum=c=>{const m=/^#?([0-9a-f]{6})$/i.exec(c||'');if(!m)return .5;const n=parseInt(m[1],16);return(.299*(n>>16)+.587*(n>>8&255)+.114*(n&255))/255},light=document.documentElement.classList.contains('light'),col=B.c==='none'?'':B.c,L0=lum(col);
  const al=T.al||'start',ta0=/middle|jc/.test(al)?'center':/end|jr/.test(al)?'right':/^j/.test(al)?'justify':'left';
  Object.assign(ta.style,{textAlign:ta0,color:(!col||(!light&&L0<.3)||(light&&L0>.85))?'':col});
  if(T.v)ta.style.writingMode='vertical-rl';if(T.w){ta.classList.add('area');ta.style.setProperty('--mc',selCol(T));ta.style.whiteSpace='pre-wrap'}if(al==='middle'&&!T.w)ta.style.transform='translateX(-50%)';if(al==='end'&&!T.w)ta.style.transform='translateX(-100%)';
  /* 枠は出さず、決めた後の文字とぴったり同じ場所・大きさに置く（ベースラインを合わせる）。拡大・移動した時も付いて行く */
  const cur=document.createElement('i');cur.className='memoCur';const mc=document.createElement('canvas').getContext('2d');
  const place=()=>{const r=svg.getBoundingClientRect(),v=E.view,sc=r.width/v.w,_a=txAbs(T),lh=(T.ld||(T.s||.42)*1.25)*sc,X=r.left+(_a.x-v.x)*sc,Y=r.top+(_a.y-v.y)*sc;fsz=(T.s||.42)*sc;
    mc.font=TX.cssFont(B,100);/* 1行目の上からベースラインまでを、同じ文字の設定の見えない行で測る */const pb=document.createElement('div');pb.style.cssText='position:fixed;left:0;top:0;visibility:hidden;white-space:pre';pb.style.font=TX.cssFont(B,fsz);pb.style.lineHeight=lh+'px';pb.innerHTML='A<i style="display:inline-block;width:0;height:0"></i>';document.body.appendChild(pb);const bl=pb.lastChild.getBoundingClientRect().bottom-pb.getBoundingClientRect().top;pb.remove();
    ta.style.font=TX.cssFont(B,fsz);ta.style.lineHeight=lh+'px';ta.style.letterSpacing=((T.tr||0)/1000*fsz)+'px';ta.style.left=(T.v?X-lh/2:X)+'px';ta.style.top=(T.v?Y:Y-bl)+'px';if(T.w&&!T.v)ta.style.width=T.w*sc+'px';
    /* 小さく表示している時は、どこに打っているか分かる大きさのカーソルを出す */const ch=Math.max(14,fsz*1.1),bf=ta.value.slice(0,ta.selectionStart).split('\n');cur.hidden=fsz>=12||!!T.v||ta.selectionStart!==ta.selectionEnd||(!!ta.value&&(!!T.w||ta0!=='left'));let cx=X+(T.w?(ta0==='center'?T.w*sc/2:ta0==='right'?T.w*sc:0):0);if(ta.value)cx+=mc.measureText(bf[bf.length-1]).width/100*fsz+(T.tr||0)/1000*fsz*bf[bf.length-1].length;cur.style.cssText=`left:${cx}px;top:${Y+(bf.length-1)*lh-ch*.85}px;height:${ch}px`;ta.style.caretColor=cur.hidden?'':'transparent'};
  document.body.append(ta,cur);E.editTx=T.id;render();place();ta.focus();if(isNew)ta.select();else ta.setSelectionRange(ta.value.length,ta.value.length);
  setTimeout(()=>{if(document.activeElement!==ta){ta.focus();ta.setSelectionRange(ta.value.length,ta.value.length)}},0);addEventListener('pointerup',()=>setTimeout(()=>{if(document.body.contains(ta)&&document.activeElement!==ta&&!done)ta.focus()}),{once:true});
  const fit=()=>{ta.rows=Math.max(1,ta.value.split('\n').length);if(!T.w&&!T.v){ta.style.width='0px';ta.style.width=Math.max(4,ta.scrollWidth+fsz*.3+2)+'px'}else if(T.w&&!T.v){ta.style.height='0px';ta.style.height=ta.scrollHeight+'px'}};const sync=()=>{place();fit()};sync();E.memoSync=sync;
  /* 選んだ文字の範囲（あとでプロパティで一部だけ色・大きさを変えるため） */const keepSel=()=>{if(ta.selectionEnd>ta.selectionStart)app.txSel={t:T.id,a:ta.selectionStart,b:ta.selectionEnd,v:ta.value};else if(app.txSel&&app.txSel.t===T.id&&!done)app.txSel=null};
  let done=false;const fin=ok=>{if(done)return;done=true;keepSel();const val=ta.value.replace(/\s+$/,'');ta.remove();cur.remove();E.editTx=null;E.memoSync=null;if(!ok||(!val&&isNew)){render();return}
    app.apply(()=>{const L=app.st.texts||(app.st.texts=[]);if(!val){app.st.texts=L.filter(x=>x.id!==T.id);return true}if(isNew)L.push(T);TX.fixRuns(T,T.t||'',val);T.t=val;return true});
    if(app.txSel&&app.txSel.t===T.id&&app.txSel.v!==val)app.txSel=null;TX.remember(T);app._txKeep=true;try{app.select(val?{type:'text',t:T.id}:{type:null})}finally{app._txKeep=false}};ta._fin=fin;
  ta.addEventListener('keydown',e=>{e.stopPropagation();const k=e.key,M=e.metaKey||e.ctrlKey;
    /* イラレと同じ：Enter は改行。Esc で入力を終わって選択ツールで文字を選んだ状態に。⌘Enter でも終わる */
    if(k==='Escape'||(k==='Enter'&&M)){e.preventDefault();fin(true);if(k==='Escape'&&app.setTool&&app.tool==='text')app.setTool('select');return}
    if(k==='Tab'&&!M){e.preventDefault();const a=ta.selectionStart;ta.setRangeText('\t',a,ta.selectionEnd,'end');sync();return}
    /* ⌥←→ トラッキング・⌥↑↓ 行送り（入力中も） */if(e.altKey&&!M&&/^Arrow/.test(k)){e.preventDefault();app.txNudge&&app.txNudge(T,k,e.shiftKey);sync();return}
    if(M&&e.shiftKey&&/^[lcrLCR]$/.test(k)){e.preventDefault();app.txAlign&&app.txAlign(T,k.toLowerCase());return}});
  ta.addEventListener('input',sync);for(const ev of ['select','keyup','mouseup'])ta.addEventListener(ev,()=>{keepSel();if(!done)place()});
  const t0e=performance.now();/* ダブルクリックの2回目のマウス操作で入力欄のフォーカスが外れても閉じない */ta.addEventListener('blur',()=>{if(performance.now()-t0e<600){setTimeout(()=>{if(document.body.contains(ta)&&!done){ta.focus();ta.setSelectionRange(ta.value.length,ta.value.length)}});return}fin(true)})}
E.memoEdit=memoEdit;
const txEndHint=()=>app.hint('文字の編集を終わりました。もう一度クリックで新しい文字を打てます');
/* ---------- パーツのラベル（名前＋追加情報）の編集 ---------- */
/* ラベルの文字の上か（名前・追加情報・サイズの範囲。指でも押しやすいよう少し広め） */
function lblHit(q,h){if(svg.classList.contains('outline'))return null;const m=5*px();
  for(let k=app.st.pieces.length-1;k>=0;k--){const P=app.st.pieces[k],B=LBOX[P.id];if(!B||P.hidden||P.locked)continue;if(h&&h.pc&&h.pc.dataset.p!==P.id)continue;
    const hw=Math.min(B.hw,Math.max(txtW(P.name),...G.lblLines(P).map(txtW),8)*B.fs/2)+m,x=q.x-P.ox,y=q.y-P.oy;if(Math.abs(x-B.cx)<=hw&&y>=B.y0-m&&y<=B.y1+m)return P}return null}
function labelEdit(P){const old=document.getElementById('lblEd');if(old&&old._fin)old._fin(true);const id=P.id,st=app.st,r=svg.getBoundingClientRect(),v=E.view,sc=r.width/v.w,B=LBOX[id],bb=G.bbox(G.flat(P.pts));app.select({type:'piece',p:id});
  const ly=(st.layers||[]).find(l=>l.id===P.lyr),fab=PS.cloth.FAB[P.fabric],cut=PS.G.cuts(P).label;
  const ins=[['レイヤー名',ly&&ly.name],['品番',(st.doc||{}).style],['生地',fab&&fab.name],['裁断枚数',cut],['縫い代',`縫い代 ${app.fmtL(P.sa??1,1)}`]].filter(x=>x[1]);
  const d=document.createElement('div');d.id='lblEd';d.innerHTML=`<label for="lblN">パーツ名</label><input type="text" id="lblN" value="${esc(P.name)}" autocomplete="off"><label for="lblT">追加情報（品番・備考など）</label><textarea id="lblT" rows="3" spellcheck="false">${esc(P.lbl||'')}</textarea><div class="lbi">${ins.map((x,i)=>`<button type="button" class="btn" data-i="${i}" title="${esc(x[1])}">＋${x[0]}</button>`).join('')}</div><label class="lbs"><input type="checkbox" id="lblS"${P.lblNS?'':' checked'}>サイズも出す</label><div class="lbb"><button type="button" class="btn" data-x>キャンセル</button><button type="button" class="btn primary" data-ok>OK</button></div>`;
  document.body.appendChild(d);const N=d.querySelector('#lblN'),T=d.querySelector('#lblT'),S=d.querySelector('#lblS'),w=d.offsetWidth,hh=d.offsetHeight,cx=r.left+((B?B.cx:bb.cx)+P.ox-v.x)*sc,y=r.top+((B?B.y1:bb.cy)+P.oy-v.y)*sc+8;
  d.style.left=Math.max(8,Math.min(innerWidth-w-8,cx-w/2))+'px';d.style.top=Math.max(8,Math.min(innerHeight-hh-8,y))+'px';
  /* iPad：キーボードが出ても隠れない位置へ */const vv=window.visualViewport,kb=()=>{const lim=vv.offsetTop+vv.height-d.offsetHeight-8;if(d.offsetTop>lim)d.style.top=Math.max(vv.offsetTop+8,lim)+'px'};if(vv)vv.addEventListener('resize',kb);
  let done=false;const out=e=>{if(!d.contains(e.target))fin(true)};
  const fin=ok=>{if(done)return;done=true;document.removeEventListener('pointerdown',out,true);if(vv)vv.removeEventListener('resize',kb);const nm=N.value.trim(),tx=T.value.replace(/\s+$/,''),ns=!S.checked;d.remove();const Q=pc(id);if(!ok||!Q)return;
    if((!nm||nm===Q.name)&&tx===(Q.lbl||'')&&ns===!!Q.lblNS)return;app.apply(()=>{if(nm)Q.name=nm;if(tx)Q.lbl=tx;else delete Q.lbl;if(ns)Q.lblNS=true;else delete Q.lblNS;return true})};d._fin=fin;
  d.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.i!=null){const t=ins[+b.dataset.i][1];T.value=T.value.replace(/\s+$/,'')+(T.value.trim()?'\n':'')+t;T.focus();return}fin(b.dataset.ok!=null)};
  d.addEventListener('keydown',e=>{e.stopPropagation();if(e.isComposing||e.keyCode===229)return;if(e.key==='Escape'){e.preventDefault();fin(false)}else if(e.key==='Enter'&&(e.target===N||e.metaKey||e.ctrlKey)){e.preventDefault();fin(true)}});
  /* ダブルクリックの2回目を離した時にフォーカスが外れないよう、離したあとに入れる */const foc=()=>{if(!done&&!d.contains(document.activeElement)){N.focus();N.select()}};foc();setTimeout(foc,0);addEventListener('pointerup',()=>setTimeout(foc),{once:true});
  setTimeout(()=>{if(!done)document.addEventListener('pointerdown',out,true)},0)}
E.labelEdit=labelEdit;
/* ---------- ダーツ・タック（① 口の位置 → ② 先の位置、幅は数字かホイール） ---------- */
const dartW=pr=>pr.typed!==''&&+pr.typed>0?+pr.typed:(pr.tool==='dart'?app.opt.dartW:app.opt.tuckW);
function dartHint(){const pr=pre,nm=pr.tool==='dart'?'ダーツ':'タック',d=Math.hypot(pr.ap.x-pr.M.x,pr.ap.y-pr.M.y);app.hint(`${nm} ②：先（止まり）の位置をクリック・長さ ${app.fmtL(d,1)}・幅 ${app.fmtL(dartW(pr),1)}${pr.typed?'（入力中）':''}（ホイールか数字＋Enterで幅・Shiftで直角・Escでやめる）`)}
function dartApply(){const pr=pre;pre=null;const P=pr.P,dx=pr.ap.x-pr.M.x,dy=pr.ap.y-pr.M.y,d=Math.hypot(dx,dy),w=dartW(pr);if(d<.5){app.hint('短すぎます');render();return}
  if(pr.tool==='dart')app.opt.dartW=w,app.opt.dartD=+d.toFixed(1);else app.opt.tuckW=w,app.opt.tuckD=+d.toFixed(1);
  app.apply(()=>{const s=pr.tool==='dart'?G.dart(P,pr.i,pr.t,w,d,{x:dx/d,y:dy/d}):G.tuck(P,pr.i,pr.t,w,d,{x:dx/d,y:dy/d});if(!s){app.hint('辺が短すぎます');return false}if(pr.tool==='tuck'){const dir=+(app.opt.tuckDir??1);s.fd=dir?PS.marks.fdOf(pr.T,dir):0}app.st.seams.push(s);app.select({type:'seam',s:s.id});return true});
  app.hint(`${pr.tool==='dart'?'ダーツ':'タック'}を入れました（幅 ${app.fmtL(w,1)}・長さ ${app.fmtL(d,1)}）・続けて次の辺をクリック`)}
E.dartKey=e=>{if(!pre||pre.k!=='dartp')return false;if(e.key==='Escape'){pre=null;app.hint('やめました');render();return true}
  if(/^[0-9.]$/.test(e.key)){pre.typed+=e.key;dartHint();render();return true}if(e.key==='Backspace'){pre.typed=pre.typed.slice(0,-1);dartHint();render();return true}
  if(e.key==='Enter'){if(pre.typed&&+pre.typed>0){if(pre.tool==='dart')app.opt.dartW=+pre.typed;else app.opt.tuckW=+pre.typed;pre.typed='';dartHint();render()}else dartApply();return true}return false};
function dartSVG(u){const pr=pre,P=pr.P,o=q=>({x:q.x+P.ox,y:q.y+P.oy}),w=dartW(pr),dx=pr.ap.x-pr.M.x,dy=pr.ap.y-pr.M.y,d=Math.hypot(dx,dy)||1,T=pr.T,M=pr.M;
  const l1=o({x:M.x-T.x*w/2,y:M.y-T.y*w/2}),l2=o({x:M.x+T.x*w/2,y:M.y+T.y*w/2}),A=o(pr.ap),sw=k=>(k*u).toFixed(3);
  if(pr.tool==='dart')return`<polygon points="${l1.x},${l1.y} ${A.x},${A.y} ${l2.x},${l2.y}" fill="rgba(77,155,255,.15)" stroke="var(--sel)" stroke-width="${sw(1.5)}" stroke-dasharray="${sw(4)} ${sw(3)}" style="pointer-events:none"/><circle cx="${A.x}" cy="${A.y}" r="${sw(3)}" fill="var(--sel)" style="pointer-events:none"/>`;
  const n={x:dx/d,y:dy/d},b1=o({x:M.x-T.x*w/2+n.x*d,y:M.y-T.y*w/2+n.y*d}),b2=o({x:M.x+T.x*w/2+n.x*d,y:M.y+T.y*w/2+n.y*d});
  return`<path d="M${l1.x} ${l1.y}L${b1.x} ${b1.y}M${l2.x} ${l2.y}L${b2.x} ${b2.y}" stroke="var(--sel)" stroke-width="${sw(1.5)}" stroke-dasharray="${sw(4)} ${sw(3)}" fill="none" style="pointer-events:none"/><path d="M${b1.x} ${b1.y}L${b2.x} ${b2.y}" stroke="var(--sel)" stroke-width="${sw(1)}" style="pointer-events:none"/>`}
/* ---------- プリーツ（マーベラス式：範囲 → 長さ・向き → 種類と本数はTab/ホイール） ---------- */
function edgeT(P,i,l){const sp=G.segPts(P.pts,i),b=P.pts[(i+1)%P.pts.length],all=[...sp,{x:b.x,y:b.y,t:1}];let best=null;
  for(let k=0;k<all.length-1;k++){const pr=G.proj(all[k],all[k+1],l.x,l.y);if(!best||pr.d<best.d)best={d:pr.d,t:all[k].t+((all[k+1].t??1)-all[k].t)*pr.t}}return Math.max(.02,Math.min(.98,best?best.t:.5))}
const PLT={knife:'ナイフ（片返し）',box:'ボックス',inv:'インバーテッド（逆ボックス）'};
const pleatN=()=>Math.max(1,Math.round(app.opt.pleatN||5));
function pleatGeo(pr){const P=pr.P,n=pleatN(),w=app.opt.pleatW||2,t0=Math.min(pr.t0,pr.t1),t1=Math.max(pr.t0,pr.t1),f0=G.frameAt(P,pr.i,(t0+t1)/2);
  let N=f0.N,d=app.opt.pleatD||10;if(pr.ap){const dx=pr.ap.x-f0.M.x,dy=pr.ap.y-f0.M.y,L=Math.hypot(dx,dy);if(L>.5){N={x:dx/L,y:dy/L};d=L}}
  const ts=[];for(let k=0;k<n;k++)ts.push(n===1?(t0+t1)/2:t0+(t1-t0)*(k+.5)/n);return{n,w,d,N,ts,t0,t1}}
function pleatHint(){const pr=pre,g=pleatGeo(pr),ty=PLT[app.opt.pleatType||'knife'];
  if(pr.stage===1)app.hint(`プリーツ ②：同じ辺で終わりをクリック（${g.n}本・${ty}）・Escでやめる`);
  else app.hint(`プリーツ ③：長さと向きを決めてクリック・長さ ${app.fmtL(g.d,1)}・${g.n}本${pr.typed?'（入力中 '+pr.typed+'）':''}・幅 ${app.fmtL(g.w,1)}・${ty}（ホイール＝本数・Shift+ホイール＝幅・数字＋Enter＝本数・Tab＝種類・F＝倒す向き・Escでやめる）`)}
function pleatApply(){const pr=pre;pre=null;const P=pr.P,g=pleatGeo(pr),ty=app.opt.pleatType||'knife',flip=!!app.opt.pleatFlip;
  if(Math.abs(g.t1-g.t0)<.01&&g.n>1){app.hint('範囲が短すぎます');render();return}app.opt.pleatD=+g.d.toFixed(1);
  app.apply(()=>{const out=[];for(const t of g.ts){if(ty==='knife'){const s=G.tuck(P,pr.i,t,g.w,g.d,g.N);s.kind='pleat';s.ptype='knife';s.fd=PS.marks.fdOf(G.frameAt(P,pr.i,t).T,flip?-1:1);out.push(s)}
      else{const f=G.frameAt(P,pr.i,t),L=G.segLen(P,pr.i),dt=L>0?g.w/2/L:.01;for(const sg of[-1,1]){const s=G.tuck(P,pr.i,Math.max(.02,Math.min(.98,t+sg*dt)),g.w/2,g.d,g.N);s.kind='pleat';s.ptype=ty;/* インバーテッド：外側が上にのる・ボックス：真ん中が上にのる */s.fd=ty==='box'?-sg:sg;out.push(s)}}}
    for(const s of out)P.lines.forEach(l=>{if(l.id===s.a.line||l.id===s.b.line)l.kind='pleat'});app.st.seams.push(...out);app.select({type:'piece',p:P.id});return true});
  app.hint(`プリーツを${g.n}本入れました（${PLT[ty]}・幅 ${app.fmtL(g.w,1)}・長さ ${app.fmtL(g.d,1)}）・続けて次の辺をクリック`)}
E.pleatKey=e=>{if(!pre||pre.k!=='pleatp')return false;if(e.key==='Escape'){pre=null;app.hint('やめました');render();return true}
  if(e.key==='Tab'){const ks=Object.keys(PLT);app.opt.pleatType=ks[(ks.indexOf(app.opt.pleatType||'knife')+1)%ks.length];app.panel&&app.panel();pleatHint();render();return true}
  if(e.key==='f'||e.key==='F'){app.opt.pleatFlip=!app.opt.pleatFlip;app.panel&&app.panel();pleatHint();render();return true}
  if(/^[0-9]$/.test(e.key)){pre.typed+=e.key;pleatHint();return true}if(e.key==='Backspace'){pre.typed=pre.typed.slice(0,-1);pleatHint();return true}
  if(e.key==='Enter'){if(pre.typed&&+pre.typed>0){app.opt.pleatN=Math.min(60,+pre.typed);pre.typed='';pleatHint();render()}else if(pre.stage===1){pre.stage=2;pleatHint();render()}else pleatApply();return true}return false};
function pleatSVG(u){const pr=pre,P=pr.P,o=q=>({x:q.x+P.ox,y:q.y+P.oy}),g=pleatGeo(pr),sw=k=>(k*u).toFixed(3),ty=app.opt.pleatType||'knife',flip=!!app.opt.pleatFlip;let s='';
  const A=o(G.frameAt(P,pr.i,g.t0).M),B=o(G.frameAt(P,pr.i,g.t1).M);s+=`<path d="M${A.x} ${A.y}L${B.x} ${B.y}" stroke="var(--sel)" stroke-width="${sw(4)}" stroke-opacity=".35" style="pointer-events:none"/><circle cx="${A.x}" cy="${A.y}" r="${sw(3.5)}" fill="var(--sel)" style="pointer-events:none"/><circle cx="${B.x}" cy="${B.y}" r="${sw(3.5)}" fill="var(--sel)" style="pointer-events:none"/>`;
  for(const t of g.ts){const f=G.frameAt(P,pr.i,t),T=f.T,M=f.M,parts=ty==='knife'?[[0,g.w,flip?-1:1]]:[[-g.w/2,g.w/2,ty==='box'?-1:1],[g.w/2,g.w/2,ty==='box'?1:-1]];
    for(const[c,w,dr]of parts){const m={x:M.x+T.x*c,y:M.y+T.y*c},a1=o({x:m.x-T.x*w/2,y:m.y-T.y*w/2}),a2=o({x:m.x+T.x*w/2,y:m.y+T.y*w/2}),b1=o({x:m.x-T.x*w/2+g.N.x*g.d,y:m.y-T.y*w/2+g.N.y*g.d}),b2=o({x:m.x+T.x*w/2+g.N.x*g.d,y:m.y+T.y*w/2+g.N.y*g.d});
      const h1=o({x:m.x+g.N.x*g.d*.35-T.x*w*.3*dr,y:m.y+g.N.y*g.d*.35-T.y*w*.3*dr}),h2=o({x:m.x+g.N.x*g.d*.35+T.x*w*.3*dr,y:m.y+g.N.y*g.d*.35+T.y*w*.3*dr});
      s+=`<polygon points="${a1.x},${a1.y} ${b1.x},${b1.y} ${b2.x},${b2.y} ${a2.x},${a2.y}" fill="rgba(77,155,255,.13)" stroke="var(--sel)" stroke-width="${sw(1.2)}" stroke-dasharray="${sw(4)} ${sw(3)}" style="pointer-events:none"/><path d="M${h1.x} ${h1.y}L${h2.x} ${h2.y}" stroke="var(--sel)" stroke-width="${sw(1.4)}" style="pointer-events:none"/><circle cx="${h2.x}" cy="${h2.y}" r="${sw(2.2)}" fill="var(--sel)" style="pointer-events:none"/>`}}
  return s}
/* ---------- ライブコーナー（イラレ式：角のアンカーの内側の丸をドラッグで角丸） ---------- */
const cornerGeo=(P,i)=>{const n=P.pts.length,p=P.pts[i],a=P.pts[(i-1+n)%n],b=P.pts[(i+1)%n];if(n<3)return null;const la=Math.hypot(a.x-p.x,a.y-p.y),lb=Math.hypot(b.x-p.x,b.y-p.y);if(la<.2||lb<.2)return null;
  const u1={x:(a.x-p.x)/la,y:(a.y-p.y)/la},u2={x:(b.x-p.x)/lb,y:(b.y-p.y)/lb},c=u1.x*u2.x+u1.y*u2.y;if(c>.985||c<-.985)return null;let bx=u1.x+u2.x,by=u1.y+u2.y;const bl=Math.hypot(bx,by);bx/=bl;by/=bl;
  /* 外向きの角（へこみ）でもパーツの内側に出す */if(!G.inPoly||G.inPoly(P.pts,p.x+bx*.3,p.y+by*.3)===false){}
  return{p,u1,u2,bis:{x:bx,y:by},th:Math.acos(c),max:Math.min(la,lb)*.48}};
const cornerW=(P,i,u)=>{const g=cornerGeo(P,i);if(!g)return null;const d=14*u;return{x:g.p.x+g.bis.x*d,y:g.p.y+g.bis.y*d}};
const roundCorner=(P,i,t)=>{const g=cornerGeo(P,i);if(!g)return false;t=Math.min(t,g.max);if(t<.05)return false;const {p,u1,u2,th}=g,r=t*Math.tan(th/2),h=4/3*Math.tan((Math.PI-th)/4)*r;
  const p1={id:p.id,x:p.x+u1.x*t,y:p.y+u1.y*t,ho:{x:-u1.x*h,y:-u1.y*h}},p2={id:G.uid('p'),x:p.x+u2.x*t,y:p.y+u2.y*t,hi:{x:-u2.x*h,y:-u2.y*h}};P.pts.splice(i,1,p1,p2);return true};
/* ---------- 展開（① 軸の線 → ② 広げる側 → ③ 幅） ---------- */
const slashGeo=(P,A,B)=>{const c={pts:P.pts.map(p=>({...p}))};G.flatten(c);const sp=G.slashSplit(c.pts,A,B);if(!sp)return null;
  const S1=sp.C1,S2=[sp.E2,...sp.C2,sp.E1],cen=L=>L.reduce((a,p)=>({x:a.x+p.x/L.length,y:a.y+p.y/L.length}),{x:0,y:0});return{...sp,S1,S2,s1:G.sideOf(A,B,cen(S1)),s2:G.sideOf(A,B,cen(S2))}};
/* クリックだけ：その場所を通る縦の線から、パーツ全体を右か左へ同じ幅で広げる（向きと量はダイアログで） */
function spreadDlg(P,q){pre=null;if(P.locked){app.hint('ロックされたパーツは展開できません');render();return}
  app.select({type:'piece',p:P.id});const id=P.id,x=q.x-P.ox;pre={k:'spread',x:q.x,y:q.y};render();
  app.dialog(`「${P.name}」を展開`,[['dir','広げる向き','right',{right:'右に展開',left:'左に展開'}],['amt','展開量 (cm)',app.opt.slashAmt||4]],v=>{const Q=pc(id);if(!Q)return;let ok=false;
    app.apply(()=>{const s=v.dir==='left'?-1:1,L=app.st.pieces.filter(O=>G.isLine(O)&&O.host===id&&O.pts);ok=G.spread(Q,x,v.amt,v.dir);if(!ok)return false;
      /* 中の内部線と、子にしたパーツ（ポケットなど）も一緒に */for(const O of L){const lx=q.x-O.ox;if(!G.spread(O,lx,v.amt,v.dir)){const b=G.bbox(G.fl(O));if((b.cx-lx)*s>0)O.ox+=v.amt*s}}
      for(const C of app.st.pieces)if(C.parent===id&&C.pts&&C.pts.length){const b=G.bbox(G.fl(C));if((C.ox+b.cx-q.x)*s>0)C.ox+=v.amt*s}
      return true});
    if(!window.__noToast)app.hint(ok?`「${Q.name}」を${v.dir==='left'?'左':'右'}に ${app.fmtL(v.amt,1)} 展開しました・続けてクリックできます`:'パーツの端では展開できません。もう少し内側をクリックしてください')},{mem:'spread'});
  /* 閉じたら、クリックした所の線を消す */const d=[...document.querySelectorAll('.dlg')].pop();if(d){/* パーツに重ならないよう、横の空いている側に出す（タイトルの帯をドラッグで動かせる） */const f=d.querySelector('form'),m=svg.getScreenCTM();if(f&&m){const b=G.bbox(G.flat(P.pts)),r=f.getBoundingClientRect(),X=v=>m.a*(v+P.ox)+m.e,l=X(b.x0)-r.width-24,rt=X(b.x1+(app.opt.slashAmt||4))+24,W=innerWidth;if(r.right>X(b.x0)-12&&r.left<X(b.x1)+12){const to=l>=8?l:rt+r.width<=W-8?rt:X(b.x0)>W-X(b.x1)?8:W-r.width-8;f.style.transform=`translate(${Math.round(to-r.left)}px,0px)`}}
    const rm=d.remove.bind(d);d.remove=()=>{rm();if(pre&&pre.k==='spread')pre=null;render()}}}
const slashAmtAt=(pr,qa)=>{const {a,b}=pr,dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy);return Math.max(0,G.sideOf(a,b,qa)===pr.side?Math.abs(dx*(qa.y-a.y)-dy*(qa.x-a.x))/l:0)};
/* 起点（回転の支点）：最初に押した側の端。あとでマウスをどこへ動かしても変えない */
const slashStart=(A,B,g)=>{const dx=B.x-A.x,dy=B.y-A.y,t=e=>(e.x-A.x)*dx+(e.y-A.y)*dy,a=t(g.E1),b=t(g.E2);return a*b<0?(a<b?'a':'b'):Math.abs(a)<=Math.abs(b)?'a':'b'};
/* 入力欄の単位（はじめは cm。欄の横で変えられる）。数字だけならこの単位、「5mm」のように単位を付けてもよい */
const SLU={cm:1,mm:10,in:1/2.54},slU=()=>SLU[app.opt.slashU]?app.opt.slashU:'cm',slN=cm=>(+(cm*SLU[slU()]).toFixed(slU()==='mm'?1:2)).toString();
const slashTyped=t=>{t=String(t).trim();if(!t)return null;const v=app.parseL(t);if(v==null||isNaN(v))return null;return/[a-zａ-ｚ"]/i.test(t)?v:v/app.parseL('1')/SLU[slU()]};
const slashAmt=pr=>{const v=slashTyped(pr.typed);return v==null?pr.amt:v};
const slashMax=pr=>app.opt.slashMode==='parallel'?Infinity:G.dist(pr.geo.E1,pr.geo.E2)*1.9;
function slashApply(){const pr=pre;if(!pr||pr.k!=='slash'||pr.stage!=='amt')return;const amt=slashAmt(pr);if(pr.typed.trim()&&slashTyped(pr.typed)==null){app.hint('展開量を数字で入れてください');return}if(amt>slashMax(pr)){app.hint(`広げすぎです。この線では ${slN(slashMax(pr))} ${slU()} までにしてください`);return}pre=null;if(!(amt>0.05)){app.hint('展開をやめました（幅が 0）');render();return}
  const P=pr.P,mode=app.opt.slashMode;app.apply(()=>{G.slash(P,pr.a,pr.b,amt,mode,pr.sidePt,pr.hinge);app.select({type:'piece',p:P.id});return true});
  app.opt.slashAmt=+amt.toFixed(2);window.__ps.store.set('opt',app.opt);app.hint(`「${P.name}」を ${slN(amt)} ${slU()} 展開しました（${mode==='parallel'?'平行':'回転'}）・続けて次の軸を引けます`);render()}
E.slashKey=e=>{if(!pre||pre.k!=='slash')return false;
  if(e.key==='Escape'){pre=null;app.hint('展開をやめました');render();return true}
  if(pre.stage!=='amt')return e.key==='Enter';
  if(/^[0-9.]$/.test(e.key)){pre.typed+=e.key;slashHint();render();return true}
  if(e.key==='Backspace'){pre.typed=pre.typed.slice(0,-1);slashHint();render();return true}
  if(e.key==='Enter'){slashApply();return true}
  if(e.key==='Tab'){e.preventDefault();slashSetMode(app.opt.slashMode==='parallel'?'rotate':'parallel');return true}
  return false};
const slashSetMode=m=>{app.opt.slashMode=m;window.__ps.store.set('opt',app.opt);app.panel&&app.panel();slashHint();render()};
/* 展開量の入力欄：広げる側を決めたら、線のそばに出す。数字を打つとマウスでは変わらなくなり、空にするとまたマウスで決められる */
let slBar=null;
function slashBar(){const on=pre&&pre.k==='slash'&&pre.stage==='amt';if(!on||slBar&&slBar._pr!==pre){if(slBar){const b=slBar;slBar=null;b.remove()}if(!on)return}
  if(!slBar){const pr=pre,d=document.createElement('div');d.id='slBar';d._pr=pr;d.setAttribute('role','group');d.setAttribute('aria-label','展開量');
    d.innerHTML=`<div class="slr"><label for="slN">展開量</label><input type="text" id="slN" inputmode="decimal" autocomplete="off"><select id="slU" aria-label="単位">${Object.keys(SLU).map(u=>`<option${u===slU()?' selected':''}>${u}</option>`).join('')}</select></div><div class="slr"><button type="button" class="btn" data-m="rotate">回転</button><button type="button" class="btn" data-m="parallel">平行</button><span></span><button type="button" class="btn" data-x>やめる</button><button type="button" class="btn primary" data-ok>展開</button></div>`;
    document.body.appendChild(d);slBar=d;const N=d.querySelector('#slN'),me=()=>pre===pr;
    N.addEventListener('input',()=>{if(!me())return;pr.typed=N.value;pr.clr=N.value==='';slashHint();render()});
    d.querySelector('#slU').addEventListener('change',e=>{if(!me())return;const v=slashAmt(pr);app.opt.slashU=e.target.value;window.__ps.store.set('opt',app.opt);if(pr.typed.trim())pr.typed=slN(v);slashHint();render();N.focus();N.select()});
    d.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!me())return;if(b.dataset.m){slashSetMode(b.dataset.m);return}if(b.dataset.x!=null){pre=null;app.hint('展開をやめました');render();return}slashApply()});
    d.addEventListener('keydown',e=>{e.stopPropagation();if(e.isComposing||e.keyCode===229||!me())return;if(e.key==='Escape'){e.preventDefault();pre=null;app.hint('展開をやめました');render()}else if(e.key==='Enter'&&e.target===N){e.preventDefault();slashApply()}else if(e.key==='Tab'&&e.target===N&&!e.shiftKey){e.preventDefault();slashSetMode(app.opt.slashMode==='parallel'?'rotate':'parallel')}});
    /* 場所：パーツに重ならない所（動かない側の横 → 下 → 上 → 反対の横）。どこも空いていなければ画面の下のすみ */const r=svg.getBoundingClientRect(),v=E.view,bb=G.bbox(G.flat(pr.P.pts)),X=x=>r.left+(x+pr.P.ox-v.x)*r.width/v.w,Y=y=>r.top+(y+pr.P.oy-v.y)*r.height/v.h,w=d.offsetWidth,h=d.offsetHeight,
      x0=X(bb.x0),x1=X(bb.x1),y0=Y(bb.y0),y1=Y(bb.y1),cy=Math.max(r.top+60,Math.min(r.bottom-h-60,(y0+y1-h)/2)),cx=Math.max(r.left+8,Math.min(r.right-w-8,(x0+x1-w)/2)),A=pr.a,B=pr.b,lf=G.sideOf(A,B,{x:Math.min(A.x,B.x)-1e4,y:(A.y+B.y)/2})!==pr.side,Lt=[x0-w-28,cy],Rt=[x1+28,cy];
    const at=[...(lf?[Lt]:[Rt]),[cx,y1+36],[cx,y0-h-36],lf?Rt:Lt].find(([x,y])=>x>=r.left+8&&x+w<=r.right-8&&y>=r.top+44&&y+h<=r.bottom-50)||[r.left+8,r.bottom-h-56];d.style.left=at[0]+'px';d.style.top=at[1]+'px';
    /* 押したままドラッグもできるよう、離してから欄に入る（指の時は、欄を押すまで数字キーを出さない） */if(ptrT!=='touch')addEventListener('pointerup',()=>setTimeout(()=>{if(slBar===d&&me()){N.focus();N.select()}}),{once:true})}
  const N=slBar.querySelector('#slN'),pr=pre;if(pr.typed===''){if(!pr.clr){const t=slN(pr.amt);if(N.value!==t){N.value=t;if(document.activeElement===N)N.select()}}}else if(N.value!==pr.typed)N.value=pr.typed;
  for(const b of slBar.querySelectorAll('[data-m]')){const o=b.dataset.m===(app.opt.slashMode==='parallel'?'parallel':'rotate');b.classList.toggle('on',o);b.setAttribute('aria-pressed',o)}}
function slashHint(){const pr=pre;app.hint(`展開 ③：クリックで決定。数字を打って Enter でも決まります・展開量 ${slN(slashAmt(pr))} ${slU()}${pr.typed?'（入力中）':''}・方式 ${app.opt.slashMode==='parallel'?'平行':'回転'}（Tabで切替）・Escでやめる`)}
function slashSVG(u){const pr=pre,P=pr.P,o=x=>({x:x.x+P.ox,y:x.y+P.oy}),poly=L=>L.map(p=>{const q=o(p);return q.x.toFixed(2)+','+q.y.toFixed(2)}).join(' '),sw=k=>k*u;let s='';
  const A=o(pr.a),B=o(pr.b);
  if(pr.stage==='side'){const g=pr.geo;for(const [L,sg] of [[g.S1,g.s1],[g.S2,g.s2]]){const on=pr.hov===sg;s+=`<polygon points="${poly(L)}" fill="${on?'rgba(77,155,255,.28)':'rgba(77,155,255,.05)'}" stroke="${on?'var(--sel)':'none'}" stroke-width="${sw(1.5)}" style="pointer-events:none"/>`}}
  else{const amt=slashAmt(pr),c={pts:P.pts.map(p=>({...p}))};if(amt>0.01&&G.slash(c,pr.a,pr.b,amt,app.opt.slashMode,pr.sidePt,pr.hinge))s+=`<polygon points="${poly(c.pts)}" fill="rgba(77,155,255,.12)" stroke="var(--sel)" stroke-width="${sw(1.5)}" stroke-dasharray="${sw(5)} ${sw(3)}" style="pointer-events:none"/>`;
        const m=pr.cur||B;s+=`<text class="len" x="${m.x+10*u}" y="${m.y-10*u}" font-size="${12*u}">${slN(amt)} ${slU()}</text>`}
  s+=`<line class="cut" x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}" stroke-width="${sw(2)}" style="pointer-events:none"/>`;
  /* 起点 */if(app.opt.slashMode!=='parallel'){const h=o(pr.hinge==='a'?pr.geo.E1:pr.geo.E2);s+=`<circle class="slp" cx="${h.x}" cy="${h.y}" r="${sw(4.5)}" fill="var(--acc)" stroke="#fff" stroke-width="${sw(1.2)}" style="pointer-events:none"/>`}return s}
function down(e){
  const q=toSvg(e),h=H(e);let tool=app.tool;
  /* Mac の control＋クリックは右クリックと同じ */
  if(MACK&&e.ctrlKey&&!e.metaKey&&e.button===0&&e.pointerType!=='touch'){svg.setPointerCapture(e.pointerId);drag={k:'pan',sx:e.clientX,sy:e.clientY,v:{...E.view},right:true,ctx:h};return}
  /* イラレと同じ：⌘Space＋クリック（ドラッグ）で拡大・⌥⌘Space＋クリックで縮小。どのツールの途中でも使える */
  if(space&&cmdOn(e)&&e.button===0){E.spaceUsed=true;svg.setPointerCapture(e.pointerId);if(e.altKey){E.zoom(1.6,q);return}drag={k:'zoom',pre0:pre,sp0:1};pre={k:'zoom',a:q,r:{x:q.x,y:q.y,w:0,h:0}};return}
  /* 描きかけのペンのパス：⌘ でアンカー・ハンドルを直す。何もない所を ⌘クリックしたら、そこで線を終える（イラレと同じ） */
  if(tmp){tmp.used=true;if(pen&&pen.pts.length&&e.button===0){const near=(x,y)=>Math.hypot(q.x-x,q.y-y)<8*px(),A=pen.pts.find(p=>near(p.x,p.y));let H1=null;if(!A)for(const p of pen.pts)for(const k of ['ho','hi'])if(!H1&&p[k]&&near(p.x+p[k].x,p.y+p[k].y))H1={A:p,hk:k};
      if(A||H1){svg.setPointerCapture(e.pointerId);drag=A?{k:'penmv',A,q0:q,o:{x:A.x,y:A.y}}:{k:'penhd',...H1,cor:!isSmooth(H1.A)};return}
      if(!(h.pt||h.hd||h.eh||h.il||h.pc)){E.tmpEnd();closePen(true);return}}}
  /* アンカーを優先：点の近く（9px 以内）をクリックしたら、辺や縫い目より先にその点を選ぶ */
  /* イラレと同じ：A なら内部線の端・パスのガイドの点も、選んでいなくてもクリックでその点だけつかんで動かせる（パーツの点と同じ） */
  if(tool==='direct'&&!h.hd&&e.button===0&&!e.altKey&&e.shiftKey&&!space&&!pre){const ox=nearOtherAnchor(q,hitA());if(ox&&ox.k==='gpt'){svg.setPointerCapture(e.pointerId);gGrab(ox.g,'a',ox.i,q,e);render();return}}
  if(tool==='direct'&&!h.hd&&e.button===0&&!e.altKey&&!e.shiftKey&&!space&&!pre){const ox=nearOtherAnchor(q,hitA());if(ox){svg.setPointerCapture(e.pointerId);const snap=JSON.stringify(app.st);
      if(ox.k==='lend'){app.select({type:'line',p:ox.P.id,l:ox.L.id,le:ox.e});drag={k:'lend',P:ox.P,L:ox.L,e:ox.e,snap};app.hint('内部線の点をドラッグで動かせます');render();return}
      if(ox.k==='gpt'){gGrab(ox.g,'a',ox.i,q,e);render();return}}}
  /* 浅いカーブではハンドルの先が辺のすぐ横に来る。辺を選んでいる時は、印そのもの（4px）を外れて辺の上を押したら、ハンドルではなく辺をつかむ（曲がらずに動く） */
  if(tool==='direct'&&h.hd&&app.sel.type==='edge'&&e.button===0&&e.pointerType!=='touch'&&!e.altKey&&!space&&!pre){const P=pc(h.hd.dataset.p),p=P&&P.pts[+h.hd.dataset.i],v=p&&p[h.hd.dataset.h];
    if(v&&Math.hypot(q.x-P.ox-p.x-v.x,q.y-P.oy-p.y-v.y)>4*px()){const el=document.elementsFromPoint(e.clientX,e.clientY).find(x=>x.classList&&x.classList.contains('eh')&&x.dataset.p===P.id);if(el){h.hd=null;h.eh=el}}}
  if(['direct','aconv','adel','curve','pen'].includes(tool)&&!h.hd&&e.button===0){const na=nearAnchor(q,hitA());if(na&&!na.P.locked&&!na.P.hidden){/* イラレと同じ：選んでいないパスのアンカーも A でそのままつかめる（点が描かれていなくても） */const el=svg.querySelector(`.pt[data-p="${na.P.id}"][data-i="${na.i}"]`)||{dataset:{p:na.P.id,i:String(na.i)},classList:{contains:k=>k==='pt'},closest:()=>null,getAttribute:()=>null};h.pt=el;h.eh=null;h.sm=null;h.pc=null}}svg.setPointerCapture(e.pointerId);
  if(space)E.spaceUsed=true;
  if(pre&&pre.k==='dartp'&&e.button===0&&!space){dartApply();return}
  if(pre&&pre.k==='pleatp'&&e.button===0&&!space){if(pre.stage===1){pre.stage=2;pleatHint();render()}else pleatApply();return}
  /* ダブルクリック（自前で判定：1回目のクリックで画面が描き直されると、ブラウザの dblclick が来ないため） */
  if(e.button===0&&!tmp&&(tool==='select'||(tool==='direct'&&(E.iso||h.tx||(!h.pt&&!h.hd&&(lblHit(q,h)||!h.eh&&saHit(q))))))){const now=performance.now(),ld=E._ld;E._ld={t:now,x:e.clientX,y:e.clientY};if(ld&&now-ld.t<420&&Math.hypot(e.clientX-ld.x,e.clientY-ld.y)<6){E._ld=null;
      /* イラレと同じ：V でも A でも文字をダブルクリックで編集 */if(h.tx){const T=(app.st.texts||[]).find(x=>x.id===h.tx.dataset.t);if(T){app.select({type:'text',t:T.id});memoEdit(T,false);return}}
      /* パーツ名のラベルをダブルクリック：その場で編集 */{const LP=!h.pt&&!h.hd&&!h.il&&lblHit(q,h);if(LP){labelEdit(LP);return}}
      /* 縫い代の線をダブルクリック：その辺の縫い代を編集 */if(!h.pt&&!h.hd&&!h.eh){const sh=saHit(q);if(sh){app.select({type:'edge',p:sh.P.id,i:sh.i});E.saEdge(sh.P,sh.i);return}}
      const P=!h.il&&!h.gl&&!h.tx?((h.pc||h.eh)?pc((h.pc||h.eh).dataset.p):pieceAt(q)):null;if(P&&P.grp&&app.grpIsoEnter&&app.grpIsoEnter(P))return;if(P&&E.iso!==P.id){const pt0=app.tool;if(pt0!=='direct'&&app.opt.dblAnchor===true){app.setTool('direct');E.isoTool=pt0}E.iso=P.id;app.select({type:'piece',p:P.id});app.hint(`アンカー編集モード：「${P.name}」の中を編集中（Esc か何もない所をダブルクリックで戻る）`);render();return}
      if(!P&&E.iso&&!h.il){E.isoEnd();app.hint('編集モードを終わりました');render();return}if(!P&&E.isoG){app.grpIsoExit();return}}}
  if(app.opt.selPathOnly&&tool==='select'&&h.pc&&!h.pc.classList.contains('plh')&&!h.eh&&!h.ctr)h.pc=null;/* 環境設定：選択範囲をパスに制限 */
  if(down2(e,q,h))return;if(tool==='ptrans')tool='select';
  if(pre&&pre.k==='slash'&&e.button===0&&!space){const qa=local(pre.P,q);
    if(pre.stage==='side'){pre.side=G.sideOf(pre.a,pre.b,qa);pre.sidePt=qa;pre.stage='amt';pre.amt=0;pre.cur=q;pre.down=q;drag={k:'slashamt'};slashHint();render();return}
    slashApply();return}
  {const th=e.target.closest&&e.target.closest('.txh');if(e.button===0&&!space&&th&&['select','direct','scale'].includes(tool)){const T=(app.st.texts||[]).find(x=>x.id===th.dataset.t);if(T&&PS.text.bb(T)){const B=PS.text.bb(T),k=th.dataset.txh,ax=k.includes('w')?B.x1:B.x0,ay=k.includes('n')?B.y1:B.y0;const A0=txAbs(T);drag={k:'txscl',T,snap:JSON.stringify(app.st),a:{x:ax,y:ay},off:{x:A0.x-T.x,y:A0.y-T.y},d0:Math.hypot(q.x-ax,q.y-ay)||1,o:JSON.parse(JSON.stringify(T))};return}}}
  if(e.button===0&&!space&&h.tx&&tool!=='text'&&['select','direct'].includes(tool)){const T=(app.st.texts||[]).find(x=>x.id===h.tx.dataset.t);if(T&&!T.locked&&!((app.st.layers||[]).find(x=>x.id===T.lyr)||{}).locked){/* イラレと同じ：Shift＋クリックで選択に足す／外す。選んでいる物の1つをつかんだら全部いっしょに動く */const M0=mixGet();if(e.shiftKey&&!e.altKey&&app.sel.type!=='point'&&app.sel.type!=='edge'){const has=M0.T.includes(T.id);app.select(mixMake({...M0,T:has?M0.T.filter(x=>x!==T.id):[...M0.T,T.id]}));if(!has)drag={k:'mix',M:mixMoveList(),q0:q,snap:JSON.stringify(app.st)};return}if(M0.T.includes(T.id)&&mixMany()){drag={k:'mix',M:mixMoveList(),q0:q,snap:JSON.stringify(app.st),alt0:e.altKey};return}const snap=JSON.stringify(app.st),TT=T;app.select({type:'text',t:TT.id});drag={k:'btn',B:TT,q0:q,o:{x:TT.x,y:TT.y},snap,dup:false};return}}
  if(e.button===0&&!space&&tool==='text'){e.preventDefault();
    /* イラレと同じ：入力中に文字以外の所をクリックしたら、入力を終わるだけ（ここでほかのツールに持ち替えられる）。もう一度クリックで新しい文字。指の時は、2本指の拡大で終わらないよう離した時に終わる */
    const ed=document.getElementById('memoEd'),hit=()=>h.tx&&(app.st.texts||[]).find(x=>x.id===h.tx.dataset.t);if(ed&&ed._fin){if(!hit()&&e.pointerType==='touch'){drag={k:'txend'};return}ed._fin(true);if(!hit()){txEndHint();return}}
    const T=hit();if(T){app.select({type:'text',t:T.id});memoEdit(T,false);return}
    const NT={id:G.uid('tx'),x:+q.x.toFixed(2),y:+q.y.toFixed(2),t:'',...PS.text.newStyle()};const L=app.st.layers&&(app.st.layers.find(x=>x.id===(PS.lyActive&&PS.lyActive()))||app.st.layers[0]);if(L)NT.lyr=L.id;
    /* イラレと同じ：開いたパスの上をクリック → パス上文字、閉じた形のふちをクリック → エリア内文字 */const ep=txEdgeAt(q);
    if(ep&&!e.altKey){if(ep.P.kind==='line'&&ep.P.open){NT.path={p:ep.P.id,o:0};NT.x=+q.x.toFixed(2);NT.y=+q.y.toFixed(2);app.hint('パス上文字：入力して Esc で終わり');memoEdit(NT,true);return}
      const b=G.bbox(G.flat(ep.P.pts)),m=Math.min(b.w,b.h)*.06;NT.x=+(b.x0+ep.P.ox+m).toFixed(2);NT.y=+(b.y0+ep.P.oy+m+(NT.s||.42)).toFixed(2);NT.w=+Math.max(1,b.w-2*m).toFixed(2);NT.area=ep.P.id;app.hint('エリア内文字：入力して Esc で終わり');memoEdit(NT,true);return}
    drag={k:'txnew',NT,q0:q};pre={k:'txbox',a:q,b:q};app.hint('クリックで文字・ドラッグでエリア内文字・線の上でパス上文字');return}
  if(e.button===0&&!space&&(h.lep||h.lcw||h.cpm)&&!(pre&&pre.click)){
    if(h.lep){const P=pc(h.lep.dataset.p),L=(P.lines||[]).find(x=>x.id===h.lep.dataset.l);if(L){drag={k:'lend',P,L,e:h.lep.dataset.e,snap:JSON.stringify(app.st)};return}}
    if(h.lcw){const P=pc(h.lcw.dataset.p),i=+h.lcw.dataset.i,g=cornerGeo(P,i);if(g){drag={k:'lcw',P,i,g,orig:JSON.stringify(P.pts),snap:JSON.stringify(app.st),q0:local(P,q)};app.hint('ドラッグで角を丸める');return}}
    if(h.cpm){const P=pc(h.cpm.dataset.p),i=+h.cpm.dataset.e;drag=bendStart(P,i,q,e);return}}
  if(e.button===1||e.button===2||space||tool==='hand'){drag={k:'pan',sx:e.clientX,sy:e.clientY,v:{...E.view},right:e.button===2,ctx:H(e)};return}
  /* 定規からドラッグしてガイドを作る */
  /* イラレと同じ：定規の左上の角からドラッグで原点（0, 0）を動かす／ダブルクリックで元に戻す */if(h.rulc){const now=performance.now();if(E._rulcT&&now-E._rulcT<400){E._rulcT=0;app.apply(()=>{if(app.st.doc)delete app.st.doc.org;return true});app.hint('原点を元に戻しました');render();return}E._rulcT=now;pre={k:'org',x:q.x,y:q.y};drag={k:'org'};return}
  if(h.rul){pre={k:'guide',dir:h.rul.dataset.r,pos:h.rul.dataset.r==='h'?q.y:q.x};drag={k:'newguide'};return}
  /* ガイドのパスのアンカー（A でドラッグ）・A で辺をドラッグすると辺ごと移動（イラレと同じ） */
  {const gp=e.target.closest&&e.target.closest('.gpt');if(e.button===0&&!space&&gp&&['direct','select','curve'].includes(tool)&&!app.opt.glock){const g=(app.st.guides||[]).find(x=>x.id===gp.dataset.g);if(g&&!g.locked){const i=+gp.dataset.i;if(tool!=='select'){gGrab(g,'a',i,q,e);render();return}}}
   if(e.button===0&&!space&&tool==='direct'&&h.gl&&!app.opt.glock){const g=(app.st.guides||[]).find(x=>x.id===h.gl.dataset.g);if(g&&g.k==='path'&&!g.locked&&g.pts.length>1){gGrab(g,'e',gEdge(g,q),q,e);render();return}}}
  /* ガイドを選んで動かす（ロック中は触れない） */
  /* ガイド・内部線の中心の印をつかむと、選んでいる物をまとめて動かす（中心がほかの点に吸い付く） */if((tool==='select'||tool==='direct')&&h.mxc&&e.button===0){const b=mixBox();if(b){drag={k:'mix',M:mixMoveList(),q0:q,snap:JSON.stringify(app.st),refs:[{x:b.cx,y:b.cy}],...(b.inf?{}:{hp:{x:b.cx,y:b.cy}})};for(const o of drag.M.GG)o.W=null;return}}
  if((tool==='select'||tool==='direct')&&h.gl&&!app.opt.glock){let g=app.st.guides.find(x=>x.id===h.gl.dataset.g);const sn=JSON.stringify(app.st);{const M0=mixGet();/* Shift＋クリック：ガイドを選択に足す／外す（パーツ・内部線と混ぜてよい） */if(e.shiftKey&&!e.altKey&&!M0.D.includes(g.id)){app.select(mixMake({...M0,D:[...M0.D,g.id]}));render();drag={k:'mix',M:mixMoveList(),q0:q,snap:JSON.stringify(app.st)};return}/* 選んでいるガイドをつかんだら、選んでいる物を全部いっしょに動かす（Shift で45°きざみ、Alt で複製。Shift でクリックだけなら外す） */if(M0.D.includes(g.id)&&(mixMany()||e.shiftKey)){drag={k:'mix',M:mixMoveList(),q0:q,snap:sn,alt0:e.altKey,shOff:e.shiftKey?{D:g.id}:null};return}}app.select({type:'guide',g:g.id});drag={k:'guide',g,q0:q,o:JSON.parse(JSON.stringify(g)),snap:sn,dup:false};return}
  /* 接続先を選ぶモード（右クリック→接続…） */
  /* イラレと同じ：図形・内部線の中心（×／◇）をつまんでドラッグ。中心がほかの点・中心・中点に吸い付く */
  if(h.ctr2&&['select','direct'].includes(tool)&&e.button===0){const P=pc(h.ctr2.dataset.p);if(P&&!P.locked){const snap=JSON.stringify(app.st);
    if(h.ctr2.dataset.s){const Sh=(P.shapes||[]).find(x=>x.id===h.ctr2.dataset.s);if(Sh){app.select({type:'ishape',p:P.id,s:Sh.id});drag={k:'btn',P,B:Sh,q0:q,o:{x:Sh.x,y:Sh.y},snap,cs:{x:Sh.x+Sh.w/2+P.ox,y:Sh.y+Sh.h/2+P.oy},skip:Sh};drag.hp=drag.cs;render();return}}
    else{const L=(P.lines||[]).find(x=>x.id===h.ctr2.dataset.l);if(L){const grp=L.path?P.lines.filter(x=>x.path===L.path):[L];app.select({type:'line',p:P.id,l:L.id});drag={k:'lmove',P,L,grp,O:grp.map(x=>({a:{...x.a},b:{...x.b}})),q0:q,snap,cs:{x:(L.a.x+L.b.x)/2+P.ox,y:(L.a.y+L.b.y)/2+P.oy},skip:L,moved:true};drag.hp=drag.cs;render();return}}}}
  if(app.connecting){const el=h.pt||h.hd||h.eh||h.il||h.pc,T=el?pc(el.dataset.p):pieceAt(q),c=app.connecting;app.connecting=null;
    if(T&&T.id!==c.from)app.connectPieces(c.from,T.id,c.mode);else app.hint('接続をやめました');render();return}
  /* イラレと同じ：回転・拡大縮小・リフレクトツールで Alt＋クリック＝そこを基準点にして数値のダイアログを開く */
  if(['rotate','scale','reflect'].includes(tool)&&e.altKey&&e.button===0&&!(tool==='reflect'&&(pieceAt(q)||app.sel.type==='piece'))){const hasSel=app.sel.type&&app.sel.type!=='seam';if(!hasSel){const T=pieceAt(q);if(!T){app.hint('先に変形したいものを選んでください');return}app.select({type:'piece',p:T.id})}E.pivot={x:q.x,y:q.y};render();app.tfDlg(tool);return}
  /* 選んでいないパーツには触れない：別のパーツをクリックしたら、まず選ぶだけ（編集はしない） */
  if([...(app.sel.type&&app.sel.type!=='seam'?[]:['rotate','reflect','scale']),'dart','tuck','pleat','notch','print','satool','seg','direct','stitch','pen','iline','irect','iell','ipoly','aadd','adel','aconv','curve'].includes(tool)&&!(pre&&pre.click)&&!cdraft){
    const el=h.pt||h.hd||h.eh||h.il||h.bt||h.pr||h.nt||h.st||h.ish||h.pc;let T=el?pc(el.dataset.p):pieceAt(q);if(tool==='pen'&&(pen||!h.eh))T=null;
    if(T&&!canEdit(T)&&['direct','curve','aconv','aadd','adel'].includes(tool)&&!T.locked&&!(e.shiftKey&&['point','edge'].includes(app.sel.type))){/* 点・線の道具は、別のパーツでもそのまま編集できる（イラストレーターと同じ） */app.select({type:'piece',p:T.id})}
    else if(T&&!canEdit(T)&&!(e.shiftKey&&['direct','curve','aconv','aadd','adel'].includes(tool)&&['point','edge'].includes(app.sel.type))){E.pivot=null;app.select({type:'piece',p:T.id});app.hint(`「${T.name}」を選びました。もう一度クリックで編集します`);render();return}}
  /* 回転ツール：クリックで回転の中心、ドラッグで回転（Shiftで45°ずつ） */
  if(['rotate','scale','reflect'].includes(tool)&&(mixMany()||mixGet().D.length)){/* 選んでいる物（パーツ・内部線・ガイド）をまとめて変形。クリックだけなら基準点を置く（リフレクトはクリックで反転、Shift で上下） */const b=mixBox();if(b){const c=E.pivot||{x:b.cx,y:b.cy};
      if(tool==='reflect'){if(e.altKey){E.pivot=q;render();app.hint('リフレクトの基準点を決めました');return}xRefl(e.shiftKey,E.pivot);app.hint(e.shiftKey?'上下に反転しました（Shiftなしで左右）':'左右に反転しました（Shift＋クリックで上下）');return}
      drag={k:tool==='rotate'?'xrot':'xscl',c,O:xOrig(),a0:Math.atan2(q.y-c.y,q.x-c.x),d0:Math.max(.5,Math.hypot(q.x-c.x,q.y-c.y)),v0:{x:q.x-c.x,y:q.y-c.y},snap:JSON.stringify(app.st),q0:q,deg:0,alt0:e.altKey};return}}
  if(tool==='rotate'){let P=app.sel.type==='piece'?pc(app.sel.p):null;const hit=pieceAt(q);/* イラレと同じ：選んでいる物があれば、どこをクリックしてもそこが回転の中心（別のパーツの上でも選び直さない） */if(!P){if(!hit){app.hint('先に回転したいパーツをクリック');return}P=hit;E.pivot=null;app.select({type:'piece',p:P.id})}
    if(P.locked){app.hint('このパーツはロックされています');return}
    const b=G.bbox(G.flat(P.pts)),c=E.pivot||{x:b.cx+P.ox,y:b.cy+P.oy};drag={k:'rot',P,c,a0:Math.atan2(q.y-c.y,q.x-c.x),orig:JSON.parse(JSON.stringify(P)),snap:JSON.stringify(app.st),q0:q,deg:0,alt0:e.altKey};return}
  /* 何もない所を左ドラッグしたら画面を動かす（線やパーツの上では各ツールの操作） */
  if(['sew','msew','zip','dart','tuck','pleat','notch','button','btnF','bhole','bholeF','stitch','print','satool'].includes(tool)&&!h.eh&&!h.sac&&!h.pt&&!h.bt&&!h.pr&&!h.nt&&!h.st&&!pieceAt(q)){drag={k:'marq',a:q,add:e.shiftKey};return}
  if(tool==='zoom'){if(e.altKey){E.zoom(1.6,q);return}pre={k:'zoom',a:q,r:{x:q.x,y:q.y,w:0,h:0}};drag={k:'zoom'};return}
  if(tool==='select'&&((h.bbh&&h.bbh.dataset.mx)||(h.bbr&&h.bbr.dataset.mx))){const b=mixBox();if(b){const hk=(h.bbh||h.bbr).dataset.h,c={x:(b.x0+b.x1)/2,y:(b.y0+b.y1)/2};
      if(h.bbr){drag={k:'xrot',bb:1,c,O:xOrig(),a0:Math.atan2(q.y-c.y,q.x-c.x),snap:JSON.stringify(app.st),q0:q,deg:0};return}
      const ax=hk.includes('w')?b.x1:hk.includes('e')?b.x0:c.x,ay=hk.includes('n')?b.y1:hk.includes('s')?b.y0:c.y,hx=hk.includes('w')?b.x0:hk.includes('e')?b.x1:c.x,hy=hk.includes('n')?b.y0:hk.includes('s')?b.y1:c.y;
      drag={k:'xbb',hk,a:{x:ax,y:ay},h0:{x:hx,y:hy},c,O:xOrig(),snap:JSON.stringify(app.st),q0:q};return}}
  if(tool==='select'&&(h.bbh||h.bbr)){const P=pc(app.sel.p);if(P){const b=G.bbox(G.flat(P.pts)),snap=JSON.stringify(app.st),orig=JSON.parse(JSON.stringify(P));
      if(h.bbh){drag={k:'bbs',P,orig,hk:h.bbh.dataset.h,b,snap,q0:q};return}
      const c={x:b.cx+P.ox,y:b.cy+P.oy};drag={k:'rot',P,c,a0:Math.atan2(q.y-c.y,q.x-c.x),orig,snap,q0:q,deg:0};return}}
  if(tool==='select'){
    if(h.nt){app.select({type:'notch',p:h.nt.dataset.p,n:h.nt.dataset.n});return}
    if(h.pr){const P=pc(h.pr.dataset.p);let R=P.prints.find(x=>x.id===h.pr.dataset.r);const sn=JSON.stringify(app.st);app.select({type:'prt',p:P.id,r:R.id});drag={k:'btn',P,B:R,q0:q,o:{x:R.x,y:R.y},snap:sn,dup:false};return}
    if(h.st){app.select({type:'stitch',p:h.st.dataset.p,t:h.st.dataset.t});return}
    if(h.tk){app.select({type:'tack',k:h.tk.dataset.k});return}
    if(h.bt){const P=pc(h.bt.dataset.p);let B=P.buttons.find(x=>x.id===h.bt.dataset.b);const sn=JSON.stringify(app.st);app.select({type:'btn',p:P.id,b:B.id});drag={k:'btn',P,B,q0:q,o:{x:B.x,y:B.y},snap:sn,dup:false};return}
    /* A で辺を選んだまま V に持ち替えてドラッグしたら、選んだ辺だけを動かす（パーツ全体は動かさない）。
       ドラッグせずにクリックだけなら、辺の上は選択をそのまま、パーツの中はいつもどおりパーツ全体を選ぶ */
    if(!e.shiftKey&&!e.altKey&&app.sel.type==='edge'){const on=selEdgeAt(q,hitE(9)*px()),T=on||h.il||h.ish?null:(h.pc||h.eh||h.pt||h.ctr||null),P=T?pc(T.dataset.p):!on&&h.sm?pieceAt(q):null;
      if(on||(P&&selEdges().some(m=>m.p===P.id))){drag={k:'pts',L:edgeMoveList(),q0:q,snap:JSON.stringify(app.st),vEdge:1,lk1:on,pick:on?null:P.id};return}}
    if(h.sm){/* V で縫い線の上をクリック：イラレと同じく、その下のパーツを選んで動かす（縫い合わせは B か縫製ツール・レイヤーパネルで選ぶ） */const P2=pieceAt(q)||(()=>{const m=st0().seams.find(x=>x.id===h.sm.dataset.s);const sd=m&&G.parts(m.a)[0];return sd&&pc(sd.p)})();if(P2){h.pc=svg.querySelector(`.pc[data-p="${P2.id}"]`);h.sm=null}else{app.select({type:'seam',s:h.sm.dataset.s});return}}
    if(!e.shiftKey&&(!e.altKey||mixMany())&&(app.sel.xtra||[]).length&&((h.il&&app.sel.xtra.some(m=>m.l===h.il.dataset.l))||(h.ish&&app.sel.xtra.some(m=>m.s===h.ish.dataset.s)))){drag=mixMany()?{k:'mix',M:mixMoveList(),q0:q,snap:JSON.stringify(app.st),alt0:e.altKey}:{k:'pts',L:selMoveList(),q0:q,snap:JSON.stringify(app.st)};return}
    if(h.il&&e.shiftKey&&!e.altKey){shiftLine(h);return}
    if(h.il){const P=pc(h.il.dataset.p),L=(P.lines||[]).find(x=>x.id===h.il.dataset.l);app.select({type:'line',p:P.id,l:L.id});if(!P.locked){const snap=JSON.stringify(app.st);let grp=L.path?P.lines.filter(x=>x.path===L.path):[L];drag={k:'lmove',P,L:grp[0],grp,O:grp.map(x=>({a:{...x.a},b:{...x.b}})),q0:q,snap,dup:false}}return}
    if(h.ish){const P=pc(h.ish.dataset.p);let Sh=P.shapes.find(x=>x.id===h.ish.dataset.s);const sn=JSON.stringify(app.st);app.select({type:'ishape',p:P.id,s:Sh.id});drag={k:'btn',P,B:Sh,q0:q,o:{x:Sh.x,y:Sh.y},snap:sn,dup:false};return}
    if(h.ctr&&!h.pc)h.pc=svg.querySelector(`.pc[data-p="${h.ctr.dataset.p}"]`);
    if(!e.shiftKey&&(!e.altKey||mixMany())&&(app.sel.xtra||[]).length&&((h.il&&app.sel.xtra.some(m=>m.l===h.il.dataset.l))||(h.ish&&app.sel.xtra.some(m=>m.s===h.ish.dataset.s)))){drag=mixMany()?{k:'mix',M:mixMoveList(),q0:q,snap:JSON.stringify(app.st),alt0:e.altKey}:{k:'pts',L:selMoveList(),q0:q,snap:JSON.stringify(app.st)};return}
    const el=h.pc||h.eh||h.pt;if(el&&e.shiftKey&&!e.altKey&&mixGet().P.includes(el.dataset.p)&&!(pc(el.dataset.p)||{}).locked){/* 選んでいるパーツを Shift で押した：ドラッグなら45°きざみで動かす、クリックだけなら選択から外す（イラレと同じ） */drag={k:'mix',M:mixMoveList(),q0:q,snap:JSON.stringify(app.st),shOff:{P:el.dataset.p}};return}
    if(el&&e.shiftKey&&!e.altKey){/* Shift＋クリック：選択に追加／外す（選んでいる内部線・ガイドはそのまま） */const id=el.dataset.p,M0=mixGet(),cur=M0.P;const L=cur.includes(id)?cur.filter(x=>x!==id):[...cur,id];
      app.select(mixMake({...M0,P:L}));/* イラレと同じ：Shift で押して足した物は、そのままドラッグすると水平・垂直・45° に動く */if(!cur.includes(id)&&!(pc(id)||{}).locked)drag={k:'mix',M:mixMoveList(),q0:q,snap:JSON.stringify(app.st)};return}
    if(el){let P=pc(el.dataset.p);const snap0=JSON.stringify(app.st);
      /* Alt（Option）＋ドラッグで複製：イラレと同じく、離したときに Alt を押していれば複製（途中で押してもよい） */
      {const keep=app.sel.type==='piece'&&[app.sel.p,...(app.sel.multi||[])].includes(P.id)&&((app.sel.multi||[]).length||(app.sel.gx||[]).length||(app.sel.xtra||[]).length);const grp=P.grp&&app.grpMembers?app.grpMembers(P).filter(id=>id!==P.id):[];
        if(!keep)app.select({type:'piece',p:P.id,multi:grp})}if(P.locked){app.hint('パーツがロック中です（右クリック→ロック解除）');return}drag={k:'move',P,q0:q,gp:grabPt(P,q,h),o:{x:P.ox,y:P.oy},snap:snap0,dup:false,alt0:e.altKey,mt:app.st.pieces.filter(Q=>Q!==P&&!Q.locked&&((P.conn&&Q.conn===P.conn)||[app.sel.p,...(app.sel.multi||[])].includes(Q.id))).map(Q=>({Q,x:Q.ox,y:Q.oy}))};{const M=mixMoveList();M.PZ=[];if(M.GG.length||M.L.length)drag.ex=M;if(h.ctr)drag.hp={x:drag.gp.x+P.ox,y:drag.gp.y+P.oy}}return}
    /* Shift＋ドラッグは今の選択に足す・外す（イラレと同じ） */if(!e.shiftKey)app.select({type:null});drag={k:'marq',a:q,add:e.shiftKey};return}
  if(tool==='direct'){
    if(h.ish&&!h.pt&&!h.hd&&(!e.altKey||mixMany())&&(app.sel.xtra||[]).some(m=>m.s===h.ish.dataset.s)){drag=mixMany()?{k:'mix',M:mixMoveList(),q0:q,snap:JSON.stringify(app.st),alt0:e.altKey}:{k:'pts',L:selMoveList(),q0:q,snap:JSON.stringify(app.st)};return}
    if(h.ish&&!h.pt&&!h.hd){/* 内部の図形も A でつかんで動かせる（Altで複製） */const P=pc(h.ish.dataset.p);let Sh=P.shapes.find(x=>x.id===h.ish.dataset.s);const sn=JSON.stringify(app.st);app.select({type:'ishape',p:P.id,s:Sh.id});if(!P.locked)drag={k:'btn',P,B:Sh,q0:q,o:{x:Sh.x,y:Sh.y},snap:sn,dup:false};return}
    if(h.il&&!h.pt&&!h.hd&&e.shiftKey&&!e.altKey){shiftLine(h);return}
    if(h.il&&!h.pt&&!h.hd&&(!e.altKey||mixMany())&&(app.sel.xtra||[]).some(m=>m.l===h.il.dataset.l)){drag=mixMany()?{k:'mix',M:mixMoveList(),q0:q,snap:JSON.stringify(app.st),alt0:e.altKey}:{k:'pts',L:selMoveList(),q0:q,snap:JSON.stringify(app.st)};return}
    if(h.il&&!h.pt&&!h.hd){const P=pc(h.il.dataset.p),L=(P.lines||[]).find(x=>x.id===h.il.dataset.l);app.select({type:'line',p:P.id,l:L.id});if(!P.locked){const snap=JSON.stringify(app.st);let grp=L.path?P.lines.filter(x=>x.path===L.path):[L];drag={k:'lmove',P,L:grp[0],grp,O:grp.map(x=>({a:{...x.a},b:{...x.b}})),q0:q,snap,dup:false}}return}
    if(h.hd){const P=pc(h.hd.dataset.p),i=+h.hd.dataset.i;drag={k:'hd',P,i,hk:h.hd.dataset.h,del:e.altKey,q0:q,snap:JSON.stringify(app.st)};return}
    if(h.pt&&pc(h.pt.dataset.p).locked){app.select({type:'piece',p:h.pt.dataset.p});app.hint('このパーツはロックされています');return}
    if(h.pt){const P=pc(h.pt.dataset.p),i=+h.pt.dataset.i,p=P.pts[i];
      if(e.altKey){/* Alt＋ドラッグ：アンカーからハンドルを引き出してカーブに／Alt＋クリック：角⇔なめらか */app.select({type:'point',p:P.id,i});drag={k:'pull',P,i,snap:JSON.stringify(app.st),onClick:()=>app.apply(()=>{/* イラレと同じ：クリックはなめらかな点を角にするだけ（角の点はドラッグでハンドルを引き出す） */if(p.hi||p.ho){delete p.hi;delete p.ho;delete p.auto;p.smooth=false;return true}app.hint('角の点はドラッグで曲線になります');return false})};return}
      if(e.shiftKey){/* イラレと同じ：Shift＋クリックは点を選択に追加／外す。そのままドラッグすると水平・垂直・45° に動く（外すのは動かさずに離した時だけ） */const cur=app.sel.type==='point'?[{p:app.sel.p,i:app.sel.i},...(app.sel.more||[])]:[],has=cur.some(m=>m.p===P.id&&m.i===i);
        if(!has){const L=[...cur,{p:P.id,i}];app.select({type:'point',p:L[0].p,i:L[0].i,more:L.slice(1),xtra:app.sel.xtra,...((app.sel.gx||[]).length?{gx:app.sel.gx}:{})})}
        drag={k:'pts',L:selMoveList(),q0:q,snap:JSON.stringify(app.st),shPt:has?{p:P.id,i}:null};render();return}
      const grp=app.sel.type==='point'&&[{p:app.sel.p,i:app.sel.i},...(app.sel.more||[])].some(m=>m.p===P.id&&m.i===i)?[{p:app.sel.p,i:app.sel.i},...(app.sel.more||[])]:null;
      if(grp){drag=mixMany()?{k:'mix',M:mixMoveList(),q0:q,snap:JSON.stringify(app.st),alt0:e.altKey}:{k:'pts',L:selMoveList(),q0:q,snap:JSON.stringify(app.st)};return}
      app.select({type:'point',p:P.id,i});drag={k:'pt',P,i,q0:q,snap:JSON.stringify(app.st)};return}
    if(h.sm){const m=st0().seams.find(x=>x.id===h.sm.dataset.s);if(m&&(m.locked||st0().seamsLocked)){app.hint('縫い合わせがロック中です（レイヤーの鍵で解除）');return}app.select({type:'seam',s:h.sm.dataset.s});return}
    if(h.eh){const p=h.eh.dataset.p,i=+h.eh.dataset.e;if(e.shiftKey){/* Shift＋クリック：辺を選択に追加／外す */const cur=app.sel.type==='edge'?[{p:app.sel.p,i:app.sel.i},...(app.sel.more||[])]:[];const has=cur.findIndex(m=>m.p===p&&m.i===i);const L=has>=0?cur.filter((_,k)=>k!==has):[...cur,{p,i}];
        app.select(L.length?{type:'edge',p:L[0].p,i:L[0].i,more:L.slice(1)}:{type:null});render();return}
      /* イラレと同じ：選んでいる複数の辺のどれかをつかんだら、選んだ辺を全部いっしょに動かす（クリックだけなら、その辺だけの選択に） */{const S=app.sel,E0=S.type==='edge'&&(S.more||[]).length?[{p:S.p,i:S.i},...S.more]:[];if(!e.altKey&&E0.some(m=>m.p===p&&m.i===i)){const seen=new Set(),L=[];for(const m of E0){const Q=pc(m.p);if(!Q||Q.locked)continue;for(const pp of edgeRun(Q,m.i).map(k=>Q.pts[k]))if(pp&&!seen.has(pp)){seen.add(pp);L.push({pp,x:pp.x,y:pp.y})}}
        if(L.length){drag={k:'pts',L,q0:q,snap:JSON.stringify(app.st),one:{p,i}};return}}}
      app.select({type:'edge',p,i});{const P=pc(p);if(!P.locked){const n=P.pts.length;/* イラレと同じ：曲線の辺をドラッグすると曲がり方が変わる／直線の辺はアンカーごと平行移動（Shiftで直角方向だけ・Alt+ドラッグで直線もカーブに） *//* ご希望どおり：A で辺をドラッグすると、曲線の辺も形を変えずに辺ごと移動。Alt＋ドラッグで曲げる */if(e.altKey&&app.opt.segBend!==true||(app.opt.segBend===true&&G.curve(P.pts[i],P.pts[(i+1)%n])&&!e.altKey)){drag=bendStart(P,i,q,e)}else if(!e.altKey&&edgeRun(P,i).length>2)drag={k:'pts',L:edgeRun(P,i).map(k=>({pp:P.pts[k],x:P.pts[k].x,y:P.pts[k].y})),q0:q,snap:JSON.stringify(app.st),one:{p,i}};
        else drag={k:'seg',P,i,j:(i+1)%n,o:JSON.parse(JSON.stringify([P.pts[i],P.pts[(i+1)%n]])),q0:q,alt:e.altKey,snap:JSON.stringify(app.st)}}}return}
    if(h.pc){/* イラレと同じ：A で塗りをドラッグすると形ごと動く（クリックだけなら全部の点を選ぶ） */const P=pc(h.pc.dataset.p);app.select({type:'piece',p:P.id});if(!P.locked)drag={k:'move',P,q0:q,gp:grabPt(P,q,h),o:{x:P.ox,y:P.oy},snap:JSON.stringify(app.st),dup:false,alt0:e.altKey,mt:[]};return}
    if(!e.shiftKey)app.select({type:null});drag={k:'marq',a:q,add:e.shiftKey};return}
  if(tool==='aadd'){if(!h.eh){drag={k:'marq',a:q,add:e.shiftKey};return}const P=pc(h.eh.dataset.p),i=+h.eh.dataset.e,l=local(P,q),sp=G.segPts(P.pts,i),b=P.pts[(i+1)%P.pts.length];
    let best=null;const all=[...sp,{x:b.x,y:b.y,t:1}];for(let k=0;k<all.length-1;k++){const pr=G.proj(all[k],all[k+1],l.x,l.y);if(!best||pr.d<best.d)best={d:pr.d,t:all[k].t+((all[k+1].t??1)-all[k].t)*pr.t}}
    app.apply(()=>{G.splitAt(P,i,best.t);app.select({type:'point',p:P.id,i:i+1});return true});return}
  if(tool==='adel'){if(!h.pt){drag={k:'marq',a:q,add:e.shiftKey};return}const P=pc(h.pt.dataset.p),i=+h.pt.dataset.i,id=P.pts[i].id;if(P.pts.length<=3){app.hint('3点より少なくはできません');return}
    /* イラレと同じ：縫い合わせ・ステッチの端になってる点でも消せる。端は近い隣の点へ付け替える */E.delAnchor(P,i);return}
  if(tool==='curve'){
    if(cdraft){const f=cdraft.pts[0];if(cdraft.pts.length>=3&&Math.hypot(q.x-f.x,q.y-f.y)<9*px()){E.curveDone(true);return}
      const p=snapPt(q,e);cdraft.pts.push({x:p.x,y:p.y,corner:e.altKey});drag={k:'cnew',i:cdraft.pts.length-1};render();return}
    if(h.hd){const P=pc(h.hd.dataset.p),i=+h.hd.dataset.i;drag={k:'hd',P,i,hk:h.hd.dataset.h,del:e.altKey,q0:q,snap:JSON.stringify(app.st)};return}
    if(h.pt){const P=pc(h.pt.dataset.p),i=+h.pt.dataset.i,p=P.pts[i];if(P.locked){app.hint('このパーツはロックされています');return}
      if(e.altKey){app.select({type:'point',p:P.id,i});drag={k:'pull',P,i,snap:JSON.stringify(app.st),onClick:()=>app.apply(()=>{if(p.hi||p.ho){delete p.hi;delete p.ho;delete p.auto;p.smooth=false}else{p.auto=true;autoH(P.pts,i,true)}return true})};return}
      app.select({type:'point',p:P.id,i});drag={k:'cpt',P,i,snap:JSON.stringify(app.st)};return}
    if(h.eh){const P=pc(h.eh.dataset.p);if(P.locked){app.hint('このパーツはロックされています');return}const i=+h.eh.dataset.e,l=local(P,q),sp=G.segPts(P.pts,i),b=P.pts[(i+1)%P.pts.length];
      let best=null;const all=[...sp,{x:b.x,y:b.y,t:1}];for(let k=0;k<all.length-1;k++){const pr=G.proj(all[k],all[k+1],l.x,l.y);if(!best||pr.d<best.d)best={d:pr.d,t:all[k].t+((all[k+1].t??1)-all[k].t)*pr.t}}
      /* ドラッグ：辺を曲げる／クリック：なめらかな点を足す */drag=bendStart(P,i,q,e);drag.onClick=()=>app.apply(()=>{G.splitAt(P,i,best.t);const np=P.pts[i+1];np.auto=true;np.smooth=true;autoAround(P,i+1);app.select({type:'point',p:P.id,i:i+1});return true});app.select({type:'edge',p:P.id,i});render();return}
    if(!pieceAt(q)){const p=snapPt(q,e);cdraft={pts:[{x:p.x,y:p.y,corner:e.altKey}]};drag={k:'cnew',i:0};app.hint('クリックでなめらかな曲線（Alt＋クリックで角）。最初の点か Enter で閉じる・Escで中止');render();return}
    drag={k:'marq',a:q,add:e.shiftKey};return}
  if(tool==='aconv'){if(h.hd){const P=pc(h.hd.dataset.p),i=+h.hd.dataset.i;drag={k:'hd',P,i,hk:h.hd.dataset.h,del:true,cor:true,q0:q,snap:JSON.stringify(app.st)};return}
    if(!h.pt){if(h.eh){const P=pc(h.eh.dataset.p);if(!P.locked){drag=bendStart(P,+h.eh.dataset.e,q,e);return}}drag={k:'marq',a:q,add:e.shiftKey};return}const P=pc(h.pt.dataset.p),i=+h.pt.dataset.i,p=P.pts[i];
    /* イラストレーターのアンカーポイントツール：ドラッグでハンドルを引き出す／クリックで角⇔なめらか */
    app.select({type:'point',p:P.id,i});drag={k:'pull',P,i,snap:JSON.stringify(app.st),onClick:()=>app.apply(()=>{/* イラレと同じ：クリックはなめらかな点を角にするだけ（角の点はドラッグでハンドルを引き出す） */if(p.hi||p.ho){delete p.hi;delete p.ho;delete p.auto;p.smooth=false;return true}app.hint('角の点はドラッグで曲線になります');return false})};return}
  if(tool==='reflect'){const T0=app.sel.type==='piece'?pc(app.sel.p):null,T=pieceAt(q)||T0;if(!T){drag={k:'marq',a:q,add:e.shiftKey};return}if(T.locked){app.hint('このパーツはロックされています');return}drag={k:'refl',T,a:q,sh:e.shiftKey,onP:!!pieceAt(q),alt0:e.altKey,copy:e.altKey};pre={k:'refl',a:q,b:q};return}
  if(tool==='scale'){const T=selP()||pieceAt(q);if(!T){drag={k:'marq',a:q,add:e.shiftKey};return}if(T.locked){app.hint('このパーツはロックされています');return}if(app.sel.p!==T.id)app.select({type:'piece',p:T.id});
    const b=G.bbox(G.flat(T.pts)),c={x:b.cx+T.ox,y:b.cy+T.oy};drag={k:'scl',P:T,orig:JSON.parse(JSON.stringify(T)),c,o:{x:b.cx,y:b.cy},d0:Math.max(.5,Math.hypot(q.x-c.x,q.y-c.y)),v0:{x:q.x-c.x,y:q.y-c.y},snap:JSON.stringify(app.st),q0:q};return}
  if(tool==='pen'){
    /* ペンでも ⌥＋ハンドルの先：クリックで片方だけ消す・ドラッグで片方だけ動かす（イラレと同じ） */if(!pen&&e.altKey&&h.hd){const P=pc(h.hd.dataset.p),i=+h.hd.dataset.i;drag={k:'hd',P,i,hk:h.hd.dataset.h,del:true,cor:true,q0:q,snap:JSON.stringify(app.st)};return}
    /* 開いた線の端（いちばん近い物）。同じ所にほかのパーツの点が重なっていても、線の端を優先する。ガイドのペンは元の線につながない */
    const oEnd=()=>{if(penG())return null;const lim=hitA()*px();let best=null;for(const P of app.st.pieces){if(P.hidden||P.locked||P.pts.length<2||!(P.open||(P.kind==='line'&&P.pts.length<3)))continue;if(pen&&P.id===pen.cont)continue;for(const i of [0,P.pts.length-1]){const p=P.pts[i],d=Math.hypot(p.x+P.ox-q.x,p.y+P.oy-q.y)-(isSelP(P)?lim*.3:0);if(d<lim&&Math.hypot(p.x+P.ox-q.x,p.y+P.oy-q.y)<lim&&(!best||d<best.d))best={P,i,d}}}return best};
    /* 選んでいるパスの、端ではない点をねらっている時（アンカーの削除） */const delPt=()=>{if(!h.pt)return false;const P=pc(h.pt.dataset.p),i=+h.pt.dataset.i;return !!P&&isSelP(P)&&!(P.open&&(i===0||i===P.pts.length-1))};
    /* 線の続きを描いていて、同じ線の反対の端をクリック：そこで閉じる */if(pen&&pen.cont&&pen.pts.length>2&&Math.hypot(pen.pts[0].x-q.x,pen.pts[0].y-q.y)<hitA()*px()){drag={k:'penclose',a:{...pen.pts[0]}};return}
    if(!pen&&!delPt()){const oe=oEnd();
      if(oe){const P=oe.P,E0=P.pts[oe.i],ex=P.ox+E0.x,ey=P.oy+E0.y,near=O=>O.open&&!O.hidden&&!O.locked&&[0,O.pts.length-1].some(i=>!(O===P&&i===oe.i)&&Math.hypot(O.pts[i].x+O.ox-ex,O.pts[i].y+O.oy-ey)<.3);
        /* 端どうしがもう重なっていて、全体がひと回りしている：クリックだけでつないでパーツにする */if(app.st.pieces.some(near)){const ch=app.findLoop(P,.3);if(ch){let M;app.apply(()=>{M=app.weldLoop(ch);return true});app.select({type:'piece',p:M.id});app.hint(`つながって閉じたので、パーツにしました（${M.name}）`);return}}
        /* オープンパスの端点をクリック：その線の続きを描く（イラレと同じ） */const W=P.pts.map(p=>{const o={x:p.x+P.ox,y:p.y+P.oy};if(p.hi)o.hi={...p.hi};if(p.ho)o.ho={...p.ho};if(p.smooth)o.smooth=true;return o});
        if(oe.i===0){W.reverse();for(const o of W){const a=o.hi,b=o.ho;delete o.hi;delete o.ho;if(b)o.hi=b;if(a)o.ho=a}}
        pen={pts:W,cont:P.id};app.hint('線の続きを描きます（反対の端やほかの線の端をクリックでつながる・Enter で終了）');render();return}}
    if(!pen&&h.pt){
      /* Alt＋アンカーをクリック：アンカーポイントの切り替え（角⇔なめらか。イラレのペンで Alt と同じ） */if(e.altKey){const P=pc(h.pt.dataset.p),i=+h.pt.dataset.i,p=P&&P.pts[i];if(P&&p&&!P.locked){app.apply(()=>{if(p.hi||p.ho){delete p.hi;delete p.ho;delete p.auto;p.smooth=false}else{p.auto=true;autoH(P.pts,i,true)}return true});app.hint(p.hi||p.ho?'なめらかなアンカーにしました':'角のアンカーにしました');return}}
      /* アンカーの上をクリック：そのアンカーを消す（イラレの「−」と同じ） */const P=pc(h.pt.dataset.p),i=+h.pt.dataset.i;if(P&&!P.locked&&isSelP(P)){const op=P.open||P.kind==='line',id=P.pts[i].id;if(P.pts.length<=(op?2:3)){app.hint(op?'2点より少なくはできません':'3点より少なくはできません');return}
        if(E.delAnchor(P,i))app.hint('アンカーを削除しました');return}}
    if(pen&&pen.pts.length){const oe=oEnd();if(oe){/* 描いている途中でほかのオープンパスの端点をクリック：つないで1本の線にする */const P=oe.P,W=P.pts.map(p=>{const o={x:p.x+P.ox,y:p.y+P.oy};if(p.hi)o.hi={...p.hi};if(p.ho)o.ho={...p.ho};if(p.smooth)o.smooth=true;return o});
        if(oe.i!==0){W.reverse();for(const o of W){const a=o.hi,b=o.ho;delete o.hi;delete o.ho;if(b)o.hi=b;if(a)o.ho=a}}pen.pts.push(...W);pen.join=P.id;closePen(true);return}}
    /* イラレと同じ：ペンで ⌥ を押して辺をドラッグすると、その辺を曲げる */if(!pen&&e.altKey&&h.eh){const P=pc(h.eh.dataset.p);if(P&&!P.locked&&isSelP(P)){drag=bendStart(P,+h.eh.dataset.e,q,e);return}}
    if(!pen&&h.eh&&isSelP(pc(h.eh.dataset.p))){/* 選択中のパスの辺をクリック：アンカー追加（イラレと同じく選んでいるパスだけ） */const P=pc(h.eh.dataset.p),i=+h.eh.dataset.e,l=local(P,q),sp=G.segPts(P.pts,i),b=P.pts[(i+1)%P.pts.length];
      let best=null;const all=[...sp,{x:b.x,y:b.y,t:1}];for(let k=0;k<all.length-1;k++){const pr=G.proj(all[k],all[k+1],l.x,l.y);if(!best||pr.d<best.d)best={d:pr.d,t:all[k].t+((all[k+1].t??1)-all[k].t)*pr.t}}
      app.apply(()=>{G.splitAt(P,i,best.t);app.select({type:'point',p:P.id,i:i+1});return true});return}
    let p=snapPt(q,e);if(pen&&pen.pts.length&&e.shiftKey&&!p.snapped)p=con45(pen.pts[pen.pts.length-1],p);
    if(pen&&p.first){drag={k:'penclose',a:p};return}
    if(pen&&pen.pts.length){const L=pen.pts[pen.pts.length-1];if(Math.hypot(q.x-L.x,q.y-L.y)<tchR()){/* 最後の点をクリック：出ていくハンドルを消して角に／⌥ドラッグで出ていくハンドルだけ引き直す（イラレと同じ） */delete L.ho;L.smooth=false;drag={k:'penho',A:L};render();return}}
    if(!pen)pen={pts:[]};const A={x:p.x,y:p.y};pen.pts.push(A);drag={k:'pen',A};render();return}
  if(tool==='rect'||tool==='ellipse'){const a=snapPt(q,e);pre={k:tool==='rect'?'rect':'ell',a,r:{x:a.x,y:a.y,w:0,h:0}};drag={k:'shape'};return}
  if(tool==='zip'){const tgt=h.eh||h.il;if(!tgt){app.pending=null;render();app.hint('辺または内部線をクリック');return}const P=pc(tgt.dataset.p);
    const side=h.il?{p:P.id,line:h.il.dataset.l}:G.edgeSide(P,+h.eh.dataset.e);app.sewClick(side,e.shiftKey,'zipper');return}
  if(tool==='stitch'){if(h.st){app.select({type:'stitch',p:h.st.dataset.p,t:h.st.dataset.t});return}let tgt=h.eh||h.il,fe=null;/* 縫い合わせた辺は縫製の線が上にかぶるので、近くの辺を探してステッチを入れる（トップステッチ） */if(!tgt&&PS.draft&&PS.draft.findSeg){const s0=PS.draft.findSeg(q,{noLine:true});if(s0&&s0.P&&s0.i!=null)fe=s0}if(!tgt&&!fe){app.hint('ステッチを入れる線をクリック');return}const P=fe?fe.P:pc(tgt.dataset.p);
    const side=h.il?{p:P.id,line:h.il.dataset.l}:G.edgeSide(P,fe?fe.i:+h.eh.dataset.e);
    /* 同じ所（ステッチの入った辺・内部線）をもう一度クリックしたら、新しく足さずにそのステッチを選んで編集 */{const same=(P.stitches||[]).find(T=>T.side&&(h.il?T.side.line===side.line:(!T.side.line&&T.side.from===side.from&&T.side.to===side.to)));if(same){app.select({type:'stitch',p:P.id,t:same.id});app.hint('ステッチを選びました。設定はプロパティ（追加は Alt+クリック）');if(!e.altKey)return}}
    app.apply(()=>{const T={id:G.uid('t'),side,off:h.il?0:app.opt.stOff,len:app.opt.stLen,color:app.opt.stColor,rows:app.opt.stRows};(P.stitches||(P.stitches=[])).push(T);app.select({type:'stitch',p:P.id,t:T.id});return true});return}
  if(tool==='print'){if(h.pr){app.select({type:'prt',p:h.pr.dataset.p,r:h.pr.dataset.r});return}const P=pieceAt(q);if(!P){app.hint('パーツの中をクリック');return}const l=local(P,q),img=app.printImg;
    app.apply(()=>{const R={id:G.uid('r'),x:+l.x.toFixed(1),y:+l.y.toFixed(1),rot:0};if(img){R.img=img.src;R.w=app.opt.prW;R.h=+(app.opt.prW*img.h/img.w).toFixed(2)}else{R.text=app.opt.prText||'LOGO';R.h=app.opt.prH;R.w=+(R.h*.62*R.text.length).toFixed(2);R.color=app.opt.prColor}
      (P.prints||(P.prints=[])).push(R);app.select({type:'prt',p:P.id,r:R.id});return true});return}
  if(PS.buttons.isTool(tool)){drag=PS.buttons.down(q,h,tool,{pieceAt,snap:()=>snapPt(q,e)});return}
  if(tool==='pleat'){/* マーベラス式：① 範囲の始点（辺の上）→ ② 範囲の終点（同じ辺）→ ③ ひだの長さと向きを決めてクリック */
    if(pre&&pre.k==='pleatp'){if(pre.stage===1){pre.stage=2;pleatHint();render();return}pleatApply();return}
    let P=h.eh?pc(h.eh.dataset.p):null,i=h.eh?+h.eh.dataset.e:-1;if(!P){const u=px();let bd=10*u;for(const Q of app.st.pieces){if(Q.hidden||Q.locked)continue;const l=local(Q,q),ne=G.nearestAnchorEdge(Q,l.x,l.y);if(ne&&ne.d<bd){bd=ne.d;P=Q;i=ne.e}}}
    if(!P){app.hint('プリーツを入れる辺をクリック');return}if(P.locked){app.hint('ロックされたパーツです');return}
    const t=edgeT(P,i,local(P,q));pre={k:'pleatp',P,i,t0:t,t1:t,stage:1,ap:null,typed:''};pleatHint();render();return}
  if(tool==='satool'){/* 縫い代編集：辺をドラッグで幅を変える（Shiftで0.5cmきざみ）、クリックで数字・範囲・角の処理、Shift＋クリックで辺を複数、角の◇で角の処理 */
    if(h.sac){const P=pc(h.sac.dataset.p),i=+h.sac.dataset.i;if(P){if(PS.sacorner.isSq(P,i))PS.sacorner.sqDlg(P,i);else E.saCornerDlg(P,i)}return}
    if(!h.eh){if(!pieceAt(q))drag={k:'marq',a:q,add:e.shiftKey};else app.hint('辺をドラッグで縫い代を変更（クリックで数字）・角の◇で角の処理・右クリックで直角処理');return}
    const P=pc(h.eh.dataset.p),i=+h.eh.dataset.e;if(!P||P.locked)return;
    if(e.shiftKey){const S0=app.sel,cur=S0.type==='edge'?[{p:S0.p,i:S0.i},...(S0.more||[])]:[],k=cur.findIndex(m=>m.p===P.id&&m.i===i);if(k>=0)cur.splice(k,1);else cur.push({p:P.id,i});app.select(cur.length?{type:'edge',p:cur[0].p,i:cur[0].i,more:cur.slice(1)}:{type:null});render();return}
    const n=P.pts.length,a=P.pts[i],b=P.pts[(i+1)%n],sg=Math.sign(G.area(G.flat(P.pts)))||1,nn=G.nrm(a,b,sg),id=a.id,w0=(P.saE||{})[id]??(P.sa??1);
    const inSel=app.sel.type==='edge'&&[{p:app.sel.p,i:app.sel.i},...(app.sel.more||[])].some(m=>m.p===P.id&&m.i===i);if(!inSel)app.select({type:'edge',p:P.id,i});
    drag={k:'sadrag',P,i,nn,q0:q,snap:JSON.stringify(app.st),list:(inSel?[{p:app.sel.p,i:app.sel.i},...(app.sel.more||[])]:[{p:P.id,i}]).map(m=>{const Q=pc(m.p),A=Q&&Q.pts[m.i];return A?{Q,id:A.id,w0:(Q.saE||{})[A.id]??(Q.sa??1)}:null}).filter(Boolean),w0};return}
  if(tool==='iline'&&pre&&pre.click){let b=snapPt(q,e);if(e.shiftKey)b=con45(pre.a,b);pre.b=b;pre.click=false;pre.viaClick=true;drag={k:'line'};up(e);return}
  if(tool==='iline'){const a=snapPt(q,e),ha=pieceAt(a);pre={k:'line',tool,a,b:a,P:(ha&&canEdit(ha)?ha:null)||selP()};drag={k:'line'};return}
  /* 内部の長方形・楕円・多角形（ポケット位置・穴など） */
  if(tool==='irect'||tool==='iell'||tool==='ipoly'){const a=snapPt(q,e);pre={k:tool==='iell'?'ell':'rect',a,r:{x:a.x,y:a.y,w:0,h:0},ish:tool};drag={k:'shape'};return}
  /* セグメント（2点の間の辺）：ドラッグで平行移動（Shiftで直角方向だけ）・Alt+ドラッグでカーブ */
  if(tool==='seg'){if(!h.eh&&h.il){const P=pc(h.il.dataset.p);app.select({type:'line',p:P.id,l:h.il.dataset.l});return}if(!h.eh){drag={k:'marq',a:q,add:e.shiftKey};return}const P=pc(h.eh.dataset.p),i=+h.eh.dataset.e;app.select({type:'edge',p:P.id,i});if(P.locked){app.hint('このパーツはロックされています');return}
    const n=P.pts.length;drag={k:'seg',P,i,j:(i+1)%n,o:JSON.parse(JSON.stringify([P.pts[i],P.pts[(i+1)%n]])),q0:q,alt:e.altKey,snap:JSON.stringify(app.st)};return}
  if(tool==='knife'&&pre&&pre.click){let b=snapPt(q,e);if(e.shiftKey)b=con45(pre.a,b);pre.b=b;pre.click=false;drag={k:'line'};up(e);return}
  if(tool==='knife'||tool==='measure'){const a=snapPt(q,e);pre={k:'line',tool,a,b:a,P:tool!=='measure'?(app.sel.p&&pc(app.sel.p))||pieceAt(a):null};if(tool!=='measure'&&pre.P&&app.sel.p!==pre.P.id)app.select({type:'piece',p:pre.P.id});drag={k:'line'};return}
  if(tool==='sew'){let tgt=h.eh||h.il,eI=null,eP=null;if(!tgt){const u=px();let bd=8*u;for(const Q of app.st.pieces){if(Q.hidden||Q.locked||G.isLine(Q))continue;const l=local(Q,q),ne=G.nearestAnchorEdge(Q,l.x,l.y);if(ne&&ne.d<bd){bd=ne.d;eP=Q;eI=ne.e}}}if(!tgt&&!eP){app.pending=null;render();app.hint('辺または内部線をクリック');return}
    const P=eP||pc(tgt.dataset.p);let side;if(h.il&&!eP)side={p:P.id,line:h.il.dataset.l};else{const i=eP?eI:+h.eh.dataset.e,n=P.pts.length;side={p:P.id,from:P.pts[i].id,to:P.pts[(i+1)%n].id}}
    if((!h.il||eP)&&!P.locked){const l=local(P,q),r0=G.nearestAnchorEdge(P,l.x,l.y);drag={k:'sewdrag',P,side,shift:e.shiftKey,q0:q,r0};pre={k:'sewdrag',P,a:q,b:q};return}
    app.sewClick(side,e.shiftKey);return}
  if(tool==='notch'&&!h.nt){const best=E.nearNotch(q);if(best)h.nt={dataset:{p:best.Q.id,n:best.N.id}}}
  if(tool==='notch'){if(h.nt){const P=pc(h.nt.dataset.p),N=P&&(P.notches||[]).find(n=>n.id===h.nt.dataset.n);app.select({type:'notch',p:h.nt.dataset.p,n:h.nt.dataset.n});if(P&&N&&!P.locked)drag={k:'ntdrag',P,N,snap:JSON.stringify(app.st)};return}
    let P=h.eh?pc(h.eh.dataset.p):null;if(!P){/* 縫い合わせの線の上や辺のすぐ近くでも打てるように、近い辺を探す */const u=px();let bd=(10*u)**2;for(const Q of app.st.pieces){if(Q.hidden||Q.locked)continue;const l=local(Q,q),ne=G.nearestAnchorEdge(Q,l.x,l.y);if(ne&&ne.d!=null&&ne.d*ne.d<bd){bd=ne.d*ne.d;P=Q}}}
    if(!P){app.hint('合印を入れる辺の上をクリック');return}const l=local(P,q),r=G.distOf(P,l.x,l.y);if(!r){app.hint('辺の上をクリック');return}
    app.apply(()=>{const N={id:G.uid('n'),a:r.a,d:+r.d.toFixed(2)};(P.notches||(P.notches=[])).push(N);app.select({type:'notch',p:P.id,n:N.id});return true});app.hint('合印を入れました（続けてクリックで追加・位置はプロパティ）');return}
  if(tool==='msew'){let tgt=h.eh||h.il;/* 縫い目の線が上に乗っている辺でも、下の辺を拾う */let bp=null;if(!tgt){bp=bndPt(q);if(!bp){app.hint('辺または内部線をクリック');return}}const P=tgt?pc(tgt.dataset.p):bp.P;
    const side=h.il?{p:P.id,line:h.il.dataset.l}:G.edgeSide(P,tgt?+h.eh.dataset.e:bp.e);/* マーベラスと同じ：クリックした所に近い端から縫う */{const sp=G._sidePts(P,side);if(sp&&sp.length>1){const l=local(P,q),a0=sp[0],a1=sp[sp.length-1];let s0=0,best=1e9,bt=0;const tot=G.polyLen(sp);for(let k=0;k<sp.length-1;k++){const pr=G.proj(sp[k],sp[k+1],l.x,l.y),seg=Math.hypot(sp[k+1].x-sp[k].x,sp[k+1].y-sp[k].y);if(pr.d<best){best=pr.d;bt=s0+pr.t*seg}s0+=seg}side.flip=bt>tot/2}}app.multiAdd(side);return}
  if(tool==='dart'||tool==='tuck'){let P=h.eh?pc(h.eh.dataset.p):null,i=h.eh?+h.eh.dataset.e:-1;if(!P){const u=px();let bd=10*u;for(const Q of app.st.pieces){if(Q.hidden||Q.locked)continue;const l=local(Q,q),ne=G.nearestAnchorEdge(Q,l.x,l.y);if(ne&&ne.d<bd){bd=ne.d;P=Q;i=ne.e}}}
    if(!P){app.hint('ダーツ／タックを入れる辺をクリック');return}
    const l=local(P,q),sp=G.segPts(P.pts,i),b=P.pts[(i+1)%P.pts.length],all=[...sp,{x:b.x,y:b.y,t:1}];let best=null;
    for(let k=0;k<all.length-1;k++){const pr=G.proj(all[k],all[k+1],l.x,l.y);if(!best||pr.d<best.d)best={d:pr.d,t:all[k].t+((all[k+1].t??1)-all[k].t)*pr.t}}
    /* マーベラス式：① 辺の上をクリック（ダーツの口の中心）→ ② マウスで先（止まり）の位置を決めてクリック。幅は数字＋Enter かホイール */
    if(P.locked){app.hint('ロックされたパーツです');return}const f=G.frameAt(P,i,best.t);pre={k:'dartp',tool,P,i,t:best.t,M:{x:f.M.x,y:f.M.y},T:f.T,N:f.N,ap:{x:f.M.x+f.N.x*(tool==='dart'?app.opt.dartD:app.opt.tuckD),y:f.M.y+f.N.y*(tool==='dart'?app.opt.dartD:app.opt.tuckD)},typed:''};dartHint();render();return}
}
/* ===== ②で足したツール：自由縫製・縫製の編集・型紙の変形（複数）・多角形・トレース ===== */
/* 外周上の一番近い点（アンカーの近くならアンカーに吸着）。onlyP を渡すとそのパーツだけ */
function bndPt(q,onlyP){const u=px();let best=null;for(const Q of app.st.pieces){if(Q.hidden||(onlyP&&Q!==onlyP))continue;const l=local(Q,q),ne=G.nearestAnchorEdge(Q,l.x,l.y);if(!ne)continue;if(!best||ne.d<best.d)best={P:Q,e:ne.e,t:ne.t,d:ne.d,x:ne.x,y:ne.y}}
  if(!best||(!onlyP&&best.d>10*u))return null;const P=best.P,n=P.pts.length,a=P.pts[best.e],b=P.pts[(best.e+1)%n];
  for(const [p,t] of [[a,0],[b,1]])if(Math.hypot(p.x-best.x,p.y-best.y)<(fing()?8:3)*u){best.x=p.x;best.y=p.y;best.t=t}return best}
/* 外周の位置 (e,t) を正規化：t=1 は次の辺の t=0 */
const bpos=(P,A)=>{const n=P.pts.length;return A.t>=.998?{e:(A.e+1)%n,t:0}:{e:A.e,t:A.t<=.002?0:A.t}};
/* A から B へ外周を前向きにたどる点列（ローカル座標） */
function arcPts(P,A,B){const n=P.pts.length,a=bpos(P,A),b=bpos(P,B),out=[{x:A.x,y:A.y}];let e=a.e,t0=a.t,guard=0;
  while(guard++<=n+1){const sp=G.segPts(P.pts,e),q=P.pts[(e+1)%n],all=[...sp,{x:q.x,y:q.y,t:1}],last=e===b.e&&(b.t>t0||(b.t===t0&&guard>1&&false));
    if(e===b.e&&b.t>t0){for(const p of all)if(p.t>t0&&p.t<b.t)out.push({x:p.x,y:p.y});out.push({x:B.x,y:B.y});return out}
    for(const p of all)if(p.t>t0)out.push({x:p.x,y:p.y});e=(e+1)%n;t0=0;if(e===b.e&&b.t===0){out.pop();out.push({x:B.x,y:B.y});return out}}
  return out}
/* 2点の範囲：短い方の向き（alt で長い方）。{P,A,B,fwd,pts} fwd=false なら B→A が前向き */
function fsRange(A,B,alt){const P=A.P,f=arcPts(P,A,B),r=arcPts(P,B,A),lf=G.polyLen(f),lr=G.polyLen(r);let fwd=lf<=lr;if(alt)fwd=!fwd;return{P,A,B,fwd,pts:fwd?f:r}}
/* (e,t) の位置にアンカーを作って id を返す（同じパーツの複数点は後ろから順に割る） */
function anchorsFor(P,list){const n0=P.pts.length;const items=list.map((A,k)=>({k,...bpos(P,A)})).sort((p,q)=>q.e-p.e||q.t-p.t);const ids=[];let prevE=-1,prevT=1;
  for(const it of items){let id;if(it.t===0)id=P.pts[it.e].id;else{let t=it.t;if(it.e===prevE)t=t/prevT;else prevT=1;const M=G.splitAt(P,it.e,t);id=M.id;prevE=it.e;prevT=it.t}ids[it.k]=id}return ids}
function fsCommit(){const pr=pre,R1=pr.r1,R2=pr.r2;pre=null;
  app.apply(()=>{const by=new Map();for(const R of [R1,R2])for(const X of [R.A,R.B]){if(!by.has(R.P))by.set(R.P,[]);by.get(R.P).push(X)}
    const idm=new Map();for(const [P,L] of by){const ids=anchorsFor(P,L);L.forEach((X,k)=>idm.set(X,ids[k]))}
    const side=R=>{const a=idm.get(R.A),b=idm.get(R.B);return R.fwd?{p:R.P.id,from:a,to:b}:{p:R.P.id,from:b,to:a}};const s1=side(R1),s2=side(R2);
    if(s1.from===s1.to||s2.from===s2.to){app.hint('範囲が短すぎます');return false}
    const m={id:G.uid('s'),a:s1,b:s2,rev:null};app.st.seams.push(m);app.sel={type:'seam',s:m.id};return true});
  app.hint('縫い合わせました（続けて次の範囲をクリック）');render()}
function fsHint(){const n=pre?pre.pts.length:0;app.hint(['自由縫製：外周の始まりをクリック','終わりをクリック（Altで反対回り）','相手側の始まりの点をクリック','相手側の終わりをクリック（Altで反対回り・Escでやめる）'][n]||'')}
/* 多角形 */
function polyPts(c,r,n,a0){const o=[];for(let k=0;k<n;k++){const a=a0+k*2*Math.PI/n;o.push([c.x+r*Math.cos(a),c.y+r*Math.sin(a)])}return o}
function makePoly(c,r,n,a0){const P0=polyPts({x:0,y:0},r,n,a0),xs=P0.map(p=>p[0]),ys=P0.map(p=>p[1]),mx=Math.min(...xs),my=Math.min(...ys);
  const P=PS.newPiece('多角形'+(app.st.pieces.length+1),P0.map(p=>[+(p[0]-mx).toFixed(2),+(p[1]-my).toFixed(2)]),{ox:c.x+mx,oy:c.y+my,color:'#7a8a6a',top:1.45});
  app.apply(()=>{app.st.pieces.push(P);app.select({type:'piece',p:P.id});return true});return P}
/* トレース：内部の図形・閉じた内部線・外周から外周への内部線から、新しいパーツを作る */
function shapePts(Sh){const {x,y,w,h}=Sh;if(Sh.k==='rect')return[[x,y],[x+w,y],[x+w,y+h],[x,y+h]].map(p=>({x:p[0],y:p[1]}));
  if(Sh.k==='poly'){const n=Sh.n||6,o=[];for(let k=0;k<n;k++){const a=-Math.PI/2+k*2*Math.PI/n;o.push({x:x+w/2+w/2*Math.cos(a),y:y+h/2+h/2*Math.sin(a)})}return o}
  const k=.5523,cx=x+w/2,cy=y+h/2;return[{x:cx,y,hi:{x:-w/2*k,y:0},ho:{x:w/2*k,y:0}},{x:x+w,y:cy,hi:{x:0,y:-h/2*k},ho:{x:0,y:h/2*k}},{x:cx,y:y+h,hi:{x:w/2*k,y:0},ho:{x:-w/2*k,y:0}},{x,y:cy,hi:{x:0,y:h/2*k},ho:{x:0,y:-h/2*k}}].map(p=>({...p,smooth:true}))}
function traceNew(P,pts,name){const b=G.bbox(G.flat(P.pts)),pb=G.bbox(G.flat(pts));const Q=PS.newPiece(name,pts.map(p=>[+(p.x-pb.x0).toFixed(2),+(p.y-pb.y0).toFixed(2)]),{ox:P.ox+b.x0+b.w+6,oy:P.oy+pb.y0,color:P.color,top:P.top});
  Q.pts.forEach((q,k)=>{const s=pts[k];if(s.hi)q.hi={...s.hi};if(s.ho)q.ho={...s.ho};if(s.smooth)q.smooth=true});if(P.fab)Q.fab=P.fab;if(P.fabric)Q.fabric=JSON.parse(JSON.stringify(P.fabric));
  app.apply(()=>{app.st.pieces.push(Q);app.select({type:'piece',p:Q.id});return true});app.hint(`「${Q.name}」をトレースしました（元のパーツの右）`);return Q}
function traceClick(q,h){
  if(h.ish){const P=pc(h.ish.dataset.p),Sh=(P.shapes||[]).find(s=>s.id===h.ish.dataset.s);if(Sh){traceNew(P,shapePts(Sh),P.name);return true}}
  const P=h.il?pc(h.il.dataset.p):pieceAt(q);if(!P){app.hint('トレース：内部の図形か、線で区切った所をクリック');return true}
  const l0=local(P,q),L=P.lines||[];
  /* 閉じた内部線のパス */
  if(h.il){const L0=L.find(x=>x.id===h.il.dataset.l);if(L0&&L0.path){const seg=L.filter(x=>x.path===L0.path);const close=(p,r)=>Math.hypot(p.x-r.x,p.y-r.y)<.05;
      if(seg.length>=3&&close(seg[0].a,seg[seg.length-1].b)){traceNew(P,seg.map(x=>({x:x.a.x,y:x.a.y})),P.name);return true}}}
  /* 外周から外周まで届く内部線で区切った側 */
  const cands=h.il?L.filter(x=>x.id===h.il.dataset.l):L;let best=null;
  for(const Ln of cands){const dx=Ln.b.x-Ln.a.x,dy=Ln.b.y-Ln.a.y,len=Math.hypot(dx,dy);if(len<.5)continue;const ex=dx/len*1.5,ey=dy/len*1.5,a={x:Ln.a.x-ex,y:Ln.a.y-ey},b={x:Ln.b.x+ex,y:Ln.b.y+ey};
    const H2=G.lineHits(P,a,b);if(H2.length<2)continue;const pr=G.proj(Ln.a,Ln.b,l0.x,l0.y);if(!best||pr.d<best.d)best={Ln,a,b,d:pr.d}}
  if(!best){app.hint('トレース：外周まで届く線か、閉じた図形をクリック');return true}
  const C=JSON.parse(JSON.stringify(P)),H2=G.lineHits(C,best.a,best.b),h1=H2[0],h2=H2[H2.length-1];const ids=anchorsFor(C,[{e:h1.e,t:h1.t,x:0,y:0},{e:h2.e,t:h2.t,x:0,y:0}]);
  const n=C.pts.length,ix=C.pts.findIndex(p=>p.id===ids[0]),iy=C.pts.findIndex(p=>p.id===ids[1]);if(ix<0||iy<0||ix===iy){app.hint('この線では区切れません');return true}
  const arc=(i0,i1)=>{const o=[];for(let i=i0;;i=(i+1)%n){o.push(JSON.parse(JSON.stringify(C.pts[i])));if(i===i1)break}return o};let A1=arc(ix,iy),A2=arc(iy,ix);
  for(const A of [A1,A2]){delete A[A.length-1].ho;delete A[0].hi}
  const side=G.inside(G.flat(A1),l0.x,l0.y)?A1:A2;if(side.length<3){app.hint('この線では区切れません');return true}
  traceNew(P,side,P.name);return true}
/* 型紙の変形（⇧A）：複数パーツをまとめて囲む枠 */
const selList=()=>{const S=app.sel;if(S.type!=='piece')return[];return[S.p,...(S.multi||[])].map(pc).filter(P=>P&&!P.locked&&!P.hidden)};
function wbox(list){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const P of list){const b=G.bbox(G.flat(P.pts));x0=Math.min(x0,b.x0+P.ox);y0=Math.min(y0,b.y0+P.oy);x1=Math.max(x1,b.x0+b.w+P.ox);y1=Math.max(y1,b.y0+b.h+P.oy)}return{x0,y0,w:x1-x0,h:y1-y0,cx:(x0+x1)/2,cy:(y0+y1)/2}}
/* 縫う向きの矢印（線の6割の所に「>」） */
function seamArrow(sp,P,c,u){const L=G.polyLen(sp);if(L<1e-6)return'';let acc=0,t=L*.6;for(let k=0;k<sp.length-1;k++){const a=sp[k],b=sp[k+1],l=Math.hypot(b.x-a.x,b.y-a.y);if(acc+l>=t){const f=(t-acc)/(l||1),x=a.x+(b.x-a.x)*f+P.ox,y=a.y+(b.y-a.y)*f+P.oy,dx=(b.x-a.x)/(l||1),dy=(b.y-a.y)/(l||1),r=4.5*u;
  return `<path class="smar" d="M${x-dx*r-dy*r*.7} ${y-dy*r+dx*r*.7}L${x} ${y}L${x-dx*r+dy*r*.7} ${y-dy*r-dx*r*.7}" fill="none" style="stroke:${c}" stroke-width="${(1.4*u).toFixed(3)}" stroke-linecap="round" stroke-linejoin="round" pointer-events="none"/>`}acc+=l}return''}
function extraSVG(u){let s='';const sw=k=>(k*u).toFixed(3),S=app.sel;/* 曲率コーム（カーブのなめらかさを見る）：選んだパーツのカーブに沿って、曲がりの強さを外向きの線の長さで表示。線の先をつないだ形がガタガタなら、カーブに段差がある */
  if(app.opt.comb&&S&&S.p){const P=app.st.pieces.find(q=>q.id===S.p);if(P&&!P.hidden){const n=P.pts.length,sc=(+app.opt.combK||1)*50;let d='',env='';
    for(let i=0;i<n;i++){if(P.open&&i===n-1)break;const a=P.pts[i],b=P.pts[(i+1)%n];if(!a.ho&&!b.hi)continue;const L=[a,...G.segPts(P.pts,i),b].map(p=>({x:p.x+P.ox,y:p.y+P.oy}));if(L.length<3)continue;let e='';
      for(let k=1;k<L.length-1;k++){const p0=L[k-1],p1=L[k],p2=L[k+1],ax=p1.x-p0.x,ay=p1.y-p0.y,bx=p2.x-p1.x,by=p2.y-p1.y,cx=p2.x-p0.x,cy=p2.y-p0.y,cr=ax*by-ay*bx,den=Math.hypot(ax,ay)*Math.hypot(bx,by)*Math.hypot(cx,cy)||1,kk=2*cr/den,l=Math.hypot(cx,cy)||1,nx=cy/l,ny=-cx/l,q={x:p1.x+nx*kk*sc,y:p1.y+ny*kk*sc};
        d+=`M${p1.x.toFixed(2)} ${p1.y.toFixed(2)}L${q.x.toFixed(2)} ${q.y.toFixed(2)}`;e+=(e?'L':'M')+q.x.toFixed(2)+' '+q.y.toFixed(2)}env+=e}
    if(d)s+=`<path d="${d}" stroke="#ff6a00" stroke-width="${sw(.8)}" opacity=".7" fill="none" pointer-events="none"/><path d="${env}" stroke="#ff6a00" stroke-width="${sw(1.4)}" fill="none" pointer-events="none"/>`}}if(E.symMarks&&E.symMarks.length){for(const m of E.symMarks)s+=m.l?`<line x1="${m.x}" y1="${m.y}" x2="${m.x2}" y2="${m.y2}" stroke="#ff2d55" stroke-width="${sw(3)}" stroke-linecap="round" opacity=".85" pointer-events="none"/>`:`<line x1="${m.x}" y1="${m.y}" x2="${m.x2}" y2="${m.y2}" stroke="#ff2d55" stroke-dasharray="${sw(4)} ${sw(3)}" stroke-width="${sw(1)}" pointer-events="none"/>`}
  /* マウスが乗っている物：線の色で縁取り＋中心（×）と辺の真ん中（◇）の印。選択中の物にも印を出す */
  if(app.opt.hoverHi!==false&&!drag){const list=[];if(E.hovO&&app.st.pieces.includes(E.hovO.P))list.push(E.hovO);if(S.type==='piece')for(const P of selList())if(!list.some(o=>o.P===P&&!o.L))list.push({P,sel:1});
    if(S.type==='ishape'){const P=pc(S.p),Sh=P&&(P.shapes||[]).find(x=>x.id===S.s);if(Sh&&!list.some(o=>o.Sh===Sh))list.push({P,Sh,sel:1})}
    if(S.type==='line'){const P=pc(S.p),L=P&&(P.lines||[]).find(x=>x.id===S.l);if(L&&!list.some(o=>o.L===L))list.push({P,L,sel:1})}
    const grab=['select','direct'].includes(app.tool);
    for(const o of list){const P=o.P,c=selCol(P),r=4.2*u;if(o.Sh){const Sh=o.Sh,cx=Sh.x+Sh.w/2+P.ox,cy=Sh.y+Sh.h/2+P.oy;let d;if(Sh.k==='rect')d=`M${cx-Sh.w/2} ${cy-Sh.h/2}h${Sh.w}v${Sh.h}h${-Sh.w}z`;else if(Sh.k==='ell'){const rx=Sh.w/2,ry=Sh.h/2;d=`M${cx-rx} ${cy}a${rx} ${ry} 0 1 0 ${2*rx} 0a${rx} ${ry} 0 1 0 ${-2*rx} 0z`}else d=shPts(Sh,P).filter(t=>t.k==='a').map((t,k)=>`${k?'L':'M'}${t.x} ${t.y}`).join('')+'z';
        if(!o.sel)s+=`<path class="hovhi" d="${d}" fill="none" stroke="${c}" stroke-width="${sw(2.2)}"/>`;for(const t of shPts(Sh,P)){if(t.k==='m')s+=`<path class="hovmk" d="M${t.x} ${t.y-r}L${t.x+r} ${t.y}L${t.x} ${t.y+r}L${t.x-r} ${t.y}Z" fill="#1e1e1e" stroke="${c}" stroke-width="${sw(1)}"/>`;else if(t.k==='c'){const k=r*1.3;s+=`<path class="hovmk" d="M${t.x-k} ${t.y-k}L${t.x+k} ${t.y+k}M${t.x+k} ${t.y-k}L${t.x-k} ${t.y+k}" stroke="${c}" stroke-width="${sw(1.4)}"/>`}else s+=`<rect class="hovmk" x="${t.x-r*.75}" y="${t.y-r*.75}" width="${r*1.5}" height="${r*1.5}" fill="#1e1e1e" stroke="${c}" stroke-width="${sw(1)}"/>`}if(grab)s+=`<rect class="ctr2" data-p="${P.id}" data-s="${Sh.id}" x="${cx-r*2.2}" y="${cy-r*2.2}" width="${r*4.4}" height="${r*4.4}" fill="transparent"><title>つまんで中心を基準に動かす</title></rect>`;continue}
      if(o.L){const L=o.L,a={x:L.a.x+P.ox,y:L.a.y+P.oy},b={x:L.b.x+P.ox,y:L.b.y+P.oy},m={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
        s+=`<line class="hovhi" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${c}" stroke-width="${sw(2.4)}"/><path class="hovmk" d="M${m.x} ${m.y-r}L${m.x+r} ${m.y}L${m.x} ${m.y+r}L${m.x-r} ${m.y}Z" fill="#1e1e1e" stroke="${c}" stroke-width="${sw(1)}"/>`;if(grab)s+=`<rect class="ctr2" data-p="${P.id}" data-l="${L.id}" x="${m.x-r*2.2}" y="${m.y-r*2.2}" width="${r*4.4}" height="${r*4.4}" fill="transparent"><title>つまんで中心を基準に動かす</title></rect>`;continue}
      const F=G.flat(P.pts),n=P.pts.length;if(!o.sel){const d=F.map((p,k)=>`${k?'L':'M'}${(p.x+P.ox).toFixed(2)} ${(p.y+P.oy).toFixed(2)}`).join('')+(P.open?'':'Z');s+=`<path class="hovhi" d="${d}" fill="none" stroke="${c}" stroke-width="${sw(2.2)}"/>`}
      for(let i=0;i<(P.open?n-1:n);i++){const sp=[...G.segPts(P.pts,i),P.pts[(i+1)%n]];const L=G.polyLen(sp);let acc=0,m=sp[0];for(let k=0;k<sp.length-1;k++){const l=Math.hypot(sp[k+1].x-sp[k].x,sp[k+1].y-sp[k].y);if(acc+l>=L/2){const t=(L/2-acc)/(l||1);m={x:sp[k].x+(sp[k+1].x-sp[k].x)*t,y:sp[k].y+(sp[k+1].y-sp[k].y)*t};break}acc+=l}
        const x=m.x+P.ox,y=m.y+P.oy;s+=`<path class="hovmk" d="M${x} ${y-r}L${x+r} ${y}L${x} ${y+r}L${x-r} ${y}Z" fill="#1e1e1e" stroke="${c}" stroke-width="${sw(1)}"/>`}
      if(!o.sel||!['select','ptrans','rotate','scale','reflect'].includes(app.tool)){const bb=G.bbox(F),x=bb.cx+P.ox,y=bb.cy+P.oy,k=r*1.3;s+=`<path class="hovmk" d="M${x-k} ${y-k}L${x+k} ${y+k}M${x+k} ${y-k}L${x-k} ${y+k}" stroke="${c}" stroke-width="${sw(1.4)}"/>`}}}
  /* 中心点の印（イラレと同じ）：選んだパーツの中心に小さな印。つかんで動かすと中心がほかの点に吸い付く */
  if(['select','ptrans','rotate','scale','reflect'].includes(app.tool)&&S.type==='piece'&&app.opt.showCtr!==false)for(const P of selList()){const bb=G.bbox(G.flat(P.pts)),x=bb.cx+P.ox,y=bb.cy+P.oy,r=3.2*u;
    s+=`<g class="ctr" data-p="${P.id}" style="--sel:${selCol(P)}"><rect x="${x-r}" y="${y-r}" width="${2*r}" height="${2*r}" fill="#262626" stroke="var(--sel)" stroke-width="${sw(1)}"/><path d="M${x-r*.55} ${y}H${x+r*.55}M${x} ${y-r*.55}V${y+r*.55}" stroke="var(--sel)" stroke-width="${sw(1)}"/><rect x="${x-r*2.2}" y="${y-r*2.2}" width="${r*4.4}" height="${r*4.4}" fill="transparent" style="cursor:move"/></g>`}
  /* スマートガイドの文字：吸い付いた場所に小さく */
  if(E.snapHit&&(drag||pre||pen||cdraft)&&app.opt.sgLabel!==false){const H2=E.snapHit;s+=`<circle cx="${H2.x}" cy="${H2.y}" r="${2.4*u}" fill="none" stroke="var(--sgc)" stroke-width="${sw(1.2)}" pointer-events="none"/><text class="sgT" x="${H2.x+6*u}" y="${H2.y+11*u}" font-size="${(6.5*u).toFixed(3)}">${H2.label}</text>`}
  if(drag&&drag.k==='move'&&drag.moved!==false&&app.opt.sgMeasure!==false&&drag.P){const P=drag.P,dx=P.ox-drag.o.x,dy=P.oy-drag.o.y;if(Math.abs(dx)+Math.abs(dy)>.01){const bb=G.bbox(G.fl(P)),x=bb.x0+bb.w+P.ox+6*u,y=bb.y0+P.oy-6*u;s+=`<text class="sgT" x="${x}" y="${y}" font-size="${(9*u).toFixed(3)}">X: ${app.fmtN(dx)}  Y: ${app.fmtN(dy)}  D: ${app.fmtN(Math.hypot(dx,dy))}</text>`}}
  if(app.tool==='fsew'&&pre&&pre.k==='fsew'){const dot=(A,c)=>`<circle cx="${A.x+A.P.ox}" cy="${A.y+A.P.oy}" r="${4*u}" fill="${c}" stroke="#000" stroke-width="${sw(1)}"/>`,line=(R,c)=>`<polyline class="pend${c}" points="${R.pts.map(p=>`${p.x+R.P.ox},${p.y+R.P.oy}`).join(' ')}" stroke-width="${sw(6)}"/>`;
    if(pre.r1)s+=line(pre.r1,'');if(pre.r2)s+=line(pre.r2,' b');const last=pre.pts.length%2===1?pre.pts[pre.pts.length-1]:null,hv=pre.hov;
    if(last&&hv&&hv.P===last.P){const R=fsRange(last,hv,pre.alt);s+=line(R,pre.pts.length>2?' b':'');s+=`<text class="len" x="${hv.x+hv.P.ox+8*u}" y="${hv.y+hv.P.oy-8*u}" font-size="${(11*u).toFixed(3)}">${app.fmtN(G.polyLen(R.pts))} ${app.uLabel()}</text>`}
    for(const A of pre.pts)s+=dot(A,'#fff');if(hv)s+=dot(hv,'#ffb84d')}
  if(app.tool==='esew'&&S.type==='seam'){const m=app.st.seams.find(x=>x.id===S.s);if(m)for(const sd of ['a','b']){const L=G.parts(m[sd]),lst=!!m[sd].list;
      /* 端の●：白＝縫い始め・橙＝縫い終わり。複数縫製は一続きの両端だけ */L.forEach((part,i)=>{if(part.line)return;const P=pc(part.p);if(!P)return;const ks=[];const st0=part.flip?'to':'from',en0=part.flip?'from':'to';if(!lst||i===0)ks.push([st0,'#fff']);if(!lst||i===L.length-1)ks.push([en0,'#ffb84d']);
        for(const [k,col] of ks){const p=P.pts.find(x=>x.id===part[k]);if(!p)continue;const x=p.x+P.ox,y=p.y+P.oy;s+=`<circle class="smend" data-sd="${sd}" data-k="${k}" data-i="${i}" cx="${x}" cy="${y}" r="${5*u}" fill="${col}" stroke="#000" stroke-width="${sw(1.2)}" style="cursor:move"><title>${sd==='a'?'A側':'B側'}の${col==='#fff'?'縫い始め':'縫い終わり'}（ドラッグで範囲を変える）</title></circle>`}});
      const f=L[0],P0=f&&pc(f.p),sp0=P0&&G.sidePts(P0,f);if(sp0){const q=G.sample(sp0,5)[1];s+=`<text class="sgT" x="${q.x+P0.ox+6*u}" y="${q.y+P0.oy-6*u}" font-size="${(10*u).toFixed(3)}" font-weight="700">${sd.toUpperCase()}</text>`}}
    if(drag&&drag.k==='smend'&&drag.hov){const A=drag.hov;s+=`<circle cx="${A.x+A.P.ox}" cy="${A.y+A.P.oy}" r="${4.5*u}" fill="#6a8cff" stroke="#000" stroke-width="${sw(1)}"/>`}}
  if(pre&&pre.k==='txbox'&&Math.abs(pre.b.x-pre.a.x)>0){const x=Math.min(pre.a.x,pre.b.x),y=Math.min(pre.a.y,pre.b.y);s+=`<rect x="${x}" y="${y}" width="${Math.abs(pre.b.x-pre.a.x)}" height="${Math.max(Math.abs(pre.b.y-pre.a.y),.5)}" fill="none" stroke="var(--acc,#2b7cff)" stroke-dasharray="${sw(3)} ${sw(2)}" stroke-width="${sw(1)}" pointer-events="none"/>`}
  if(pre&&pre.k==='refl'&&pre.b&&Math.hypot(pre.b.x-pre.a.x,pre.b.y-pre.a.y)>0){const dx=pre.b.x-pre.a.x,dy=pre.b.y-pre.a.y,l=Math.hypot(dx,dy)||1,ex=dx/l*2000,ey=dy/l*2000;s+=`<line x1="${pre.a.x-ex}" y1="${pre.a.y-ey}" x2="${pre.a.x+ex}" y2="${pre.a.y+ey}" stroke="#4f8bff" stroke-width="${sw(1.2)}" stroke-dasharray="${sw(6)} ${sw(4)}"/><circle cx="${pre.a.x}" cy="${pre.a.y}" r="${sw(4)}" fill="#4f8bff"/>`}if(pre&&pre.k==='sewdrag'&&pre.b){s+=`<line class="cut" x1="${pre.a.x}" y1="${pre.a.y}" x2="${pre.b.x}" y2="${pre.b.y}" stroke-width="${sw(3)}" stroke="#ff2d78" stroke-dasharray="${sw(4)} ${sw(3)}"/>`}if(pre&&(pre.k==='lasso'||pre.k==='free')&&pre.pts.length>1){const pp=pre.pts;const d='M'+pp.map(p=>`${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join('L')+(pre.k==='lasso'?'Z':'');const er=pre.tool==='eraser'||pre.tool==='peras';s+=`<path d="${d}" fill="${pre.k==='lasso'?'rgba(79,139,255,.08)':'none'}" stroke="${er?'rgba(255,90,90,.55)':'#4f8bff'}" stroke-width="${sw(er?(pre.tool==='eraser'?(app.opt.eraserW||12)*2:10):1.2)}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${pre.k==='lasso'?sw(4)+' '+sw(3):'none'}" pointer-events="none"/>`}
  if(pre&&pre.k==='rrect'){const r=pre.r,c=Math.min(app.opt.rrR??1,r.w/2,r.h/2);s+=`<rect class="prev" x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx="${c}" fill="none" stroke-width="${sw(1.5)}"/><text class="len" x="${r.x+r.w+6*u}" y="${r.y+r.h}" font-size="${(12*u).toFixed(3)}">${app.fmtN(r.w)} × ${app.fmtN(r.h)}</text>`}
  if(pre&&pre.k==='star'){const pts=starPts(pre.c,pre.r,pre.n,pre.a0);s+=`<polygon class="prev" points="${pts.map(p=>p.join(',')).join(' ')}" fill="none" stroke-width="${sw(1.5)}"/>`}
  if(pre&&pre.k==='poly'){const pts=polyPts(pre.c,pre.r,pre.n,pre.a0);s+=`<polygon class="prev" points="${pts.map(p=>p.join(',')).join(' ')}" fill="none" stroke-width="${sw(1.5)}"/><text class="len" x="${pre.c.x+pre.r+6*u}" y="${pre.c.y}" font-size="${(12*u).toFixed(3)}">${pre.n}角形・半径 ${app.fmtN(pre.r)} ${app.uLabel()}（↑↓で角の数）</text>`}
  {const MX=mixGet(S);const onlyInf=!MX.P.length&&!MX.K.length&&MX.D.length&&MX.D.every(id=>{const g=(app.st.guides||[]).find(x=>x.id===id);return g&&gInf(g)});if(app.tool==='select'&&app.opt.bbox!==false&&(MX.K.length||MX.D.length||MX.T.length&&mixMany(S))&&!onlyInf&&(mixMany(S)||!MX.P.length)){const b=mixBox(S);if(b&&b.x0!=null&&b.x1-b.x0+b.y1-b.y0>1e-6){/* パーツ・内部線・ガイドが混ざった選択も全体を囲むバウンディングボックス（イラレと同じ） */const x0=b.x0,y0=b.y0,x1=b.x1,y1=b.y1,xm=(x0+x1)/2,ym=(y0+y1)/2,hs=5*u,H8={nw:[x0,y0],n:[xm,y0],ne:[x1,y0],e:[x1,ym],se:[x1,y1],s:[xm,y1],sw:[x0,y1],w:[x0,ym]};
      s+=`<rect class="bbx" x="${x0}" y="${y0}" width="${x1-x0}" height="${y1-y0}" stroke-width="${sw(1)}"/>`;for(const k of ['nw','ne','se','sw'])s+=`<circle class="bbr" data-mx="1" data-h="${k}" cx="${H8[k][0]+(k.includes('w')?-1:1)*hs*2.2}" cy="${H8[k][1]+(k.includes('n')?-1:1)*hs*2.2}" r="${hs*2.6}"/>`;
      for(const k in H8)s+=`<rect class="bbh" data-mx="1" data-h="${k}" x="${H8[k][0]-hs}" y="${H8[k][1]-hs}" width="${hs*2}" height="${hs*2}" stroke-width="${sw(1)}"/>`}}}
  if((app.tool==='ptrans'||app.tool==='select')&&app.opt.bbox!==false&&!(()=>{const MX=mixGet(S);return MX.K.length||MX.D.length||MX.T.length&&mixMany(S)})()){const L=selList();if(L.length>1){const b=wbox(L),x0=b.x0,y0=b.y0,x1=x0+b.w,y1=y0+b.h,xm=(x0+x1)/2,ym=(y0+y1)/2,hs=5*u;const H8={nw:[x0,y0],n:[xm,y0],ne:[x1,y0],e:[x1,ym],se:[x1,y1],s:[xm,y1],sw:[x0,y1],w:[x0,ym]};
      s+=`<rect class="bbx" x="${x0}" y="${y0}" width="${b.w}" height="${b.h}" stroke-width="${sw(1)}"/>`;for(const k of ['nw','ne','se','sw'])s+=`<circle class="bbr" data-h="${k}" cx="${H8[k][0]+(k.includes('w')?-1:1)*hs*2.2}" cy="${H8[k][1]+(k.includes('n')?-1:1)*hs*2.2}" r="${hs*2.6}"/>`;
      for(const k in H8)s+=`<rect class="bbh" data-h="${k}" x="${H8[k][0]-hs}" y="${H8[k][1]-hs}" width="${hs*2}" height="${hs*2}" stroke-width="${sw(1)}"/>`}}
  return s}
/* 移動でつかんだ点：中心の印か、近くのアンカー（8px 以内）。なければカーソルの位置そのもの */
function grabPt(P,q,h){const l={x:q.x-P.ox,y:q.y-P.oy},bb=G.bbox(G.flat(P.pts));if(h&&h.ctr)return{x:bb.cx,y:bb.cy};const r=8*px();let best=null;for(const p of P.pts){const d=Math.hypot(p.x-l.x,p.y-l.y);if(d<r&&(!best||d<best.d))best={x:p.x,y:p.y,d}}
  /* 中心・辺の真ん中の近くをつかんだら、その点を基準に動かす（線の真ん中をつかめば、真ん中がほかの線や点に吸い付く） */if(!best){const r2=11*px(),tr=(x,y)=>{const d=Math.hypot(x-l.x,y-l.y);if(d<r2&&(!best||d<best.d))best={x,y,d}};tr(bb.cx,bb.cy);const n=P.pts.length;for(let i=0;i<(P.open?n-1:n);i++){const a=P.pts[i],c=P.pts[(i+1)%n];if(!G.curve(a,c))tr((a.x+c.x)/2,(a.y+c.y)/2);else{const sp=[...G.segPts(P.pts,i),c],m=G.sample(sp,3)[1];tr(m.x,m.y)}}}return best?{x:best.x,y:best.y}:{x:l.x,y:l.y}}
/* 囲み（r：画面の座標）にパーツの形が一部でもかかるか（イラレと同じ：外枠ではなく実際の形で判定） */
function shiftLine(h){/* Shift＋クリック：内部線を選択に追加／外す（イラレと同じ） */const P=pc(h.il.dataset.p),L=(P.lines||[]).find(x=>x.id===h.il.dataset.l);if(!L)return;const s0=app.sel;let X2=[...(s0.xtra||[])];if(s0.type==='line'&&!X2.some(m=>m.l===s0.l))for(const k of['a','b'])X2.push({p:s0.p,l:s0.l,e:k});const ext=s0.type==='point'?{more:s0.more}:{};const grp=L.path?P.lines.filter(x=>x.path===L.path):[L];
      if(X2.some(m=>m.l===L.id)){const ids=new Set(grp.map(x=>x.id));X2=X2.filter(m=>!ids.has(m.l))}else for(const M of grp)for(const k of['a','b'])X2.push({p:P.id,l:M.id,e:k});
      if(s0.type==='point')app.select({...s0,xtra:X2});else{const M0=mixGet(s0),K=mixGet({type:null,xtra:X2}).K;app.select(mixMake({P:M0.P,K,D:M0.D,T:M0.T}))}render()}
/* ---------- ガイドの一部だけの選択（A）：sel.gq＝{a:[{g,i}] アンカー, e:[{g,i}] 辺}。パーツの点・辺と同じように、選んだ所だけ動かす・消す ---------- */
const gqGet=()=>{const q=app.sel.gq||{};return{a:[...(q.a||[])],e:[...(q.e||[])]}},gqHas=(Q,id)=>[...Q.a,...Q.e].some(m=>m.g===id);
/* 選んだ所に入る点の番号（ガイド全体を選んでいるなら null） */
function gqPts(s,g){const Q=s.gq;if(!Q||g.k!=='path'||!g.pts)return null;const W=new Set(),n=g.pts.length;for(const m of Q.a||[])if(m.g===g.id&&m.i<n)W.add(m.i);for(const m of Q.e||[])if(m.g===g.id&&m.i<n){W.add(m.i);W.add((m.i+1)%n)}return W.size?W:null}
/* 一番近い辺の番号（カーブも） */
function gEdge(g,q){const r=G.nearestAnchorEdge({pts:g.pts,open:!g.closed},q.x,q.y);return r?r.e:0}
/* ガイドの点・辺を選ぶ。sh＝Shift：足す・外す。足した（選ばれている）なら true */
function gPick(g,t,i,sh){const S=app.sel;if(!sh||!['guide','point','line','ishape','piece'].includes(S.type)){app.select({type:'guide',g:g.id,gq:{a:[],e:[],[t]:[{g:g.id,i}]}});return true}
  const Q=gqGet(),had=gqHas(Q,g.id),k=Q[t].findIndex(m=>m.g===g.id&&m.i===i);if(k<0)Q[t].push({g:g.id,i});else Q[t].splice(k,1);
  let ids=S.type==='guide'?[S.g,...(S.more||[])]:[...(S.gx||[])];if(!ids.includes(g.id))ids.push(g.id);else if(had&&!gqHas(Q,g.id))ids=ids.filter(x=>x!==g.id);
  const gq=Q.a.length||Q.e.length?{gq:Q}:{gq:undefined};if(S.type==='guide')app.select(ids.length?{type:'guide',g:ids[0],more:ids.slice(1),...gq}:{type:null});else app.select({...S,gx:ids,...gq});return k<0}
/* A でガイドの点・辺をつかむ */
function gGrab(g,t,i,q,e){const snap=JSON.stringify(app.st),Q=gqGet(),on=Q[t].some(m=>m.g===g.id&&m.i===i),many=Q.a.length+Q.e.length>1||app.sel.type!=='guide';
  if(e.shiftKey){if(gPick(g,t,i,true))drag={k:'pts',L:selMoveList(),q0:q,snap};return}
  if(on&&many){drag={k:'pts',L:selMoveList(),q0:q,snap,gOne:{g,t,i}};return}
  gPick(g,t,i,false);if(t==='a')drag={k:'gpt',g,i,snap,q0:q,o:{x:g.pts[i].x,y:g.pts[i].y}};else{const j=(i+1)%g.pts.length;drag={k:'gseg',g,i,j,o:JSON.parse(JSON.stringify([g.pts[i],g.pts[j]])),q0:q,snap}}}
/* 選んだ点・辺を消す。ガイドは閉じずに、消した所が開いたまま残る（点を消すと、つながる辺も消える）。全体を選んでいるガイドもいっしょに消す。残りは選ばれたまま */
E.gqDel=()=>{const s=app.sel,part=s.type==='point'||s.type==='edge',ids=s.type==='guide'?[s.g,...(s.more||[])]:[...(s.gx||[])];const Q=gqGet();if(!(Q.a.length+Q.e.length)&&!(part&&ids.length))return false;
  const left=[];app.apply(()=>{const st=app.st;for(const id of ids){const g=(st.guides||[]).find(x=>x.id===id);if(!g||g.locked)continue;const k=st.guides.indexOf(g);if(!gqPts(s,g)){st.guides.splice(k,1);continue}
      const n=g.pts.length,m=g.closed?n:n-1,D=new Set(Q.e.filter(x=>x.g===id&&x.i<m).map(x=>x.i));for(const x of Q.a)if(x.g===id&&x.i<n){if(g.closed||x.i>0)D.add((x.i-1+n)%n);if(g.closed||x.i<n-1)D.add(x.i)}
      let st0=0;if(g.closed)for(let c=0;c<m;c++)if(D.has(c)){st0=(c+1)%m;break}
      const R=[];let cur=null;for(let c=0;c<m;c++){const i=(st0+c)%m;if(D.has(i)){cur=null;continue}if(!cur)R.push(cur=[i]);else cur.push(i)}
      const N=R.map((ch,j)=>{const pts=[...ch,(ch[ch.length-1]+1)%n].map(i=>JSON.parse(JSON.stringify(g.pts[i]))),c=JSON.parse(JSON.stringify({...g,pts:[]}));if(j)c.id=G.uid('gd');c.closed=false;delete pts[0].hi;delete pts[pts.length-1].ho;c.pts=pts;/* 図形から作ったガイドは、開いたら元の図形には戻せないので、ただの線にする */if(c.from&&c.from.t==='shape')delete c.from;return c});
      st.guides.splice(k,1,...N);left.push(...N.map(c=>c.id))}
    app.sel=s.type==='guide'?(left.length?{type:'guide',g:left[0],more:left.slice(1)}:{type:null}):{...s,gx:[],gq:undefined};return true});return s.type==='guide'?'done':'more'};
E.selMoveList=()=>selMoveList();/* 内部線を別のパーツの上へ動かしたら、そのパーツの内部線になる（独立したオブジェクトとして扱う。レイヤーはそのまま） */
function rehostLines(P,grp){const st=app.st;if(!grp.length||!(P.lines||[]).includes(grp[0]))return;let mx=0,my=0;for(const L of grp){mx+=(L.a.x+L.b.x)/2;my+=(L.a.y+L.b.y)/2}mx=mx/grp.length+P.ox;my=my/grp.length+P.oy;
  if(P.kind!=='line'&&G.inside(G.flat(P.pts),mx-P.ox,my-P.oy))return;
  let Q=null;for(let k=st.pieces.length-1;k>=0;k--){const R=st.pieces[k];if(R===P||R.hidden||R.locked||R.kind==='line'||!R.pts||R.pts.length<3)continue;if(G.inside(G.flat(R.pts),mx-R.ox,my-R.oy)){Q=R;break}}if(!Q)return;
  const ids=new Set(grp.map(x=>x.id));if((st.seams||[]).some(sm=>JSON.stringify(sm).split('"').some(t=>ids.has(t))))return;
  const dx=P.ox-Q.ox,dy=P.oy-Q.oy;P.lines=P.lines.filter(x=>!ids.has(x.id));Q.lines=Q.lines||[];
  for(const L of grp){for(const k of ['a','b']){L[k].x+=dx;L[k].y+=dy}if(!L.lyr&&P.lyr!==Q.lyr)L.lyr=P.lyr;else if(L.lyr===Q.lyr)delete L.lyr;Q.lines.push(L)}
  app.sel={type:'line',p:Q.id,l:grp[0].id}}
function selMoveList(s0){const s=s0||app.sel,out=[];for(const m of s.type==='point'?[{p:s.p,i:s.i},...(s.more||[])]:[]){const Q=pc(m.p),pp=Q&&Q.pts[m.i];if(pp)out.push({pp,x:pp.x,y:pp.y})}
  for(const m of s.xtra||[]){const Q=pc(m.p);if(!Q)continue;if(m.l){const l=(Q.lines||[]).find(x=>x.id===m.l);if(l){const pp=l[m.e];out.push({pp,x:pp.x,y:pp.y,Q});/* つながったパスの同じ点もいっしょに */if(l.path)for(const M of Q.lines)if(M!==l&&M.path===l.path)for(const k of ['a','b'])if(Math.abs(M[k].x-pp.x)<1e-6&&Math.abs(M[k].y-pp.y)<1e-6&&!out.some(o=>o.pp===M[k]))out.push({pp:M[k],x:M[k].x,y:M[k].y,Q})}}else if(m.s){const S=(Q.shapes||[]).find(x=>x.id===m.s);if(S)out.push({pp:S,x:S.x,y:S.y})}}
  /* A の範囲選択に入ったガイドもいっしょに動かす */if(!app.opt.glock)for(const id of [...(s.type==='guide'&&s.gq?[s.g,...(s.more||[])]:[]),...(s.gx||[])]){const g=(app.st.guides||[]).find(x=>x.id===id);if(!g||g.locked)continue;const W=gqPts(s,g);if(g.k==='h')out.push({pp:{set x(v){},set y(v){g.pos=+v.toFixed(3)}},x:0,y:g.pos});else if(g.k==='v')out.push({pp:{set x(v){g.pos=+v.toFixed(3)},set y(v){}},x:g.pos,y:0});else if(g.k==='a')out.push({pp:g,x:g.x,y:g.y});else (g.pts||[]).forEach((p,i)=>{if(!W||W.has(i))out.push({pp:p,x:p.x,y:p.y})})}
  return out}
function hitsRect(P,r){const F=G.fl(P).map(p=>({x:p.x+P.ox,y:p.y+P.oy})),x1=r.x+r.w,y1=r.y+r.h,inR=p=>p.x>=r.x&&p.x<=x1&&p.y>=r.y&&p.y<=y1;
  if(F.some(inR))return true;/* ガイド・内部線の囲みは中が空洞。中に描いた範囲には、線そのものがかかった時だけ入る（塗りのある線は中も入る） */if(!P.open&&!P.hollow&&!(G.isLine(P)&&(!P.lfill||P.lfill==='none'))&&[[r.x,r.y],[x1,r.y],[x1,y1],[r.x,y1]].some(([x,y])=>G.inside(F,x,y)))return true;
  const R=[[r.x,r.y,x1,r.y],[x1,r.y,x1,y1],[x1,y1,r.x,y1],[r.x,y1,r.x,r.y]],cr=(a,b,c,d)=>{const o=(p,q,s)=>(q.x-p.x)*(s.y-p.y)-(q.y-p.y)*(s.x-p.x);return o(a,b,c)*o(a,b,d)<0&&o(c,d,a)*o(c,d,b)<0};
  for(let i=0;i<(P.open?F.length-1:F.length);i++){const a=F[i],b=F[(i+1)%F.length];for(const e of R)if(cr(a,b,{x:e[0],y:e[1]},{x:e[2],y:e[3]}))return true}
  for(const T of [P]){for(const l of P.lines||[])if(inR({x:l.a.x+P.ox,y:l.a.y+P.oy})||inR({x:l.b.x+P.ox,y:l.b.y+P.oy}))return true}return false}

/* ---------- イラレのツール追加分：なげなわ・鉛筆・スムーズ・パス消しゴム・消しゴム・角丸長方形・スター・スポイト・ナイフ ---------- */
const rdp=(P,eps)=>{if(P.length<3)return P.slice();let mi=0,md=0;const a=P[0],b=P[P.length-1],L=Math.hypot(b.x-a.x,b.y-a.y)||1e-9;for(let i=1;i<P.length-1;i++){const d=Math.abs((b.x-a.x)*(a.y-P[i].y)-(a.x-P[i].x)*(b.y-a.y))/L;if(d>md){md=d;mi=i}}if(md<=eps)return[a,b];return[...rdp(P.slice(0,mi+1),eps).slice(0,-1),...rdp(P.slice(mi),eps)]};
function smoothPts(raw,closed){/* 間引いて、なめらかなハンドルを付ける（曲線ペンと同じ考え方） */const k=rdp(raw,Math.max(.15,1.6*px()));const pts=k.map(p=>({...G.P(+p.x.toFixed(2),+p.y.toFixed(2)),auto:true}));pts.forEach((p,i)=>autoH(pts,i,closed));pts.forEach(p=>{delete p.auto});if(!closed){delete pts[0].hi;delete pts[pts.length-1].ho}return pts}
function mkLineObj(pts,closed,name){const host=pieceAt(pts[0]);const O=PS.newPiece(name||'線',[],{kind:'line',fabric:null,color:'none',lyr:host?host.lyr:undefined});delete O.lines;O.pts=pts;if(!closed)O.open=true;return O}
function lassoSel(poly,e){const out=[];for(const P of app.st.pieces){if(P.hidden||P.locked)continue;P.pts.forEach((p,i)=>{if(G.inside(poly,p.x+P.ox,p.y+P.oy))out.push({p:P.id,i})})}
  const S=app.sel;let cur=S.type==='point'?[{p:S.p,i:S.i},...(S.more||[])]:[];const key=m=>m.p+':'+m.i;
  if(e.altKey){const rm=new Set(out.map(key));cur=cur.filter(m=>!rm.has(key(m)))}else if(e.shiftKey){const have=new Set(cur.map(key));for(const m of out)if(!have.has(key(m)))cur.push(m)}else cur=out;
  if(!cur.length){app.select({type:null});return}app.select({type:'point',p:cur[0].p,i:cur[0].i,more:cur.slice(1)})}
/* 消しゴム：線オブジェクトのなぞった所（半径 r）を消して、残りを別々の線にする */
function eraseLines(path,r,only){let n=0;const near=q=>path.some((a,i)=>{const b=path[i+1]||a,dx=b.x-a.x,dy=b.y-a.y,L=dx*dx+dy*dy||1e-9,t=Math.max(0,Math.min(1,((q.x-a.x)*dx+(q.y-a.y)*dy)/L));return Math.hypot(a.x+dx*t-q.x,a.y+dy*t-q.y)<r});
  const arr=app.st.pieces,res=[];for(const P of arr.slice()){if(!G.isLine(P)||P.hidden||P.locked||(only&&only!==P.id))continue;const F=[];const raw=G.fl(P);for(let i=0;i<raw.length;i++){const a=raw[i],b=raw[i+1];F.push({x:a.x+P.ox,y:a.y+P.oy});if(b){const L=Math.hypot(b.x-a.x,b.y-a.y),m=Math.ceil(L/(r*.5));for(let k=1;k<m;k++)F.push({x:a.x+(b.x-a.x)*k/m+P.ox,y:a.y+(b.y-a.y)*k/m+P.oy})}}
    if(!P.open&&raw.length)F.push({x:raw[0].x+P.ox,y:raw[0].y+P.oy});const keep=F.map(q=>!near(q));if(keep.every(Boolean))continue;n++;
    const runs=[];let cur=[];F.forEach((q,i)=>{if(keep[i])cur.push(q);else{if(cur.length>1)runs.push(cur);cur=[]}});if(cur.length>1)runs.push(cur);
    const at=arr.indexOf(P);arr.splice(at,1);runs.forEach((R,j)=>{const k=rdp(R,.05);const O=mkLineObj(k.map(q=>G.P(+q.x.toFixed(2),+q.y.toFixed(2))),false,P.name);O.stroke=P.stroke;O.sw=P.sw;O.dash=P.dash;O.lyr=P.lyr;O.grp=P.grp;O.fold=P.fold;arr.splice(at+j,0,O)})}return n}
function rrectPts(r,rad){const x=0,y=0,w=r.w,h=r.h,c=Math.max(0,Math.min(rad,w/2,h/2)),k=c*.5523;if(c<.01)return[G.P(0,0),G.P(w,0),G.P(w,h),G.P(0,h)];
  const P=(px,py,hi,ho)=>{const q=G.P(+px.toFixed(2),+py.toFixed(2));if(hi)q.hi=hi;if(ho)q.ho=ho;q.smooth=true;return q};
  return[P(c,0,{x:-k,y:0},null),P(w-c,0,null,{x:k,y:0}),P(w,c,{x:0,y:-k},null),P(w,h-c,null,{x:0,y:k}),P(w-c,h,{x:k,y:0},null),P(c,h,null,{x:-k,y:0}),P(0,h-c,{x:0,y:k},null),P(0,c,null,{x:0,y:-k})]}
function starPts(c,r,n,a0){const o=[],ri=r*(app.opt.starIn||.5);for(let k=0;k<n*2;k++){const a=a0+k*Math.PI/n,rr=k%2?ri:r;o.push([c.x+rr*Math.cos(a),c.y+rr*Math.sin(a)])}return o}
function addPieceAt(name,pts,ox,oy){const P=PS.newPiece(name+(app.st.pieces.length+1),[],{ox,oy,color:'#7a8a6a',top:1.45});P.pts=pts;app.apply(()=>{app.st.pieces.push(P);app.select({type:'piece',p:P.id});return true});return P}
/* down の追加分。処理したら true */
/* ---------- 切る線（はさみ・ナイフ）：ペンと同じ描き方。クリックで直線、ドラッグでカーブ。パーツを横切って外へ出た所で切れる ---------- */
const cutHint=()=>app.hint(cutp&&cutp.pts.length>1?'切る線：クリックで直線・ドラッグでカーブ。パーツの外まで描くと切れます・Enterで切る・Backspaceで戻る・Escでやめる':'切る線：次の点をクリックかドラッグ・Shiftで45°・Escでやめる');
const cutBack=()=>{cutp.pts.pop();if(!cutp.pts.length)cutp=null;else delete cutp.pts[cutp.pts.length-1].ho;app.hint(cutp?`点を1つ戻しました（残り ${cutp.pts.length}）`:'切る線をやめました');render()};
/* 閉じた切る線：外側にある点から始まる1周の線にする */
const cutRing=pts=>{const T=app.cutTargets(),i=Math.max(0,pts.findIndex(p=>!T.some(P=>G.inside(G.flat(P.pts),p.x-P.ox,p.y-P.oy)))),R=[...pts.slice(i),...pts.slice(0,i)].map(p=>({...p}));R.push({...R[0]});delete R[0].hi;delete R[R.length-1].ho;return R};
const cutGo=(full,closed)=>{const pts=cutp.pts.map(p=>({...p}));let n=0;
  if(closed){n=app.cutDrawn(cutRing(pts),{});if(!n){n=app.knifeLoop(G.flat(pts),pts);if(n)app.hint('くり抜きました（切り抜いた形は新しいパーツ）')}}
  else{delete pts[0].hi;delete pts[pts.length-1].ho;n=app.cutDrawn(pts,{full})}
  if(n)cutp=null;else app.hint('まだ切れていません。パーツを横切るまで続けて描けます（Escでやめる）');render();return n};
/* 点を置くたびに：線がパーツを横切り終わって、最後の点が外側か外周の上にあれば切る */
const cutTry=()=>{const pts=cutp.pts;if(pts.length>1){const L=app.cutPick(pts,{}),l=pts[pts.length-1];if(L.length){const S=app.sel,own=new Set([S.p,...(S.multi||[])]),T=L.some(P=>own.has(P.id))?L:app.cutTargets();
      if(!T.some(P=>{const x=l.x-P.ox,y=l.y-P.oy;return G.inside(G.flat(P.pts),x,y)&&G.nearestAnchorEdge(P,x,y).d>.05})){cutGo(false);return}}}cutHint();render()};
const cutDown=(e,q)=>{const now=performance.now();let p=snapPt(q,e);
  if(cutp){const pts=cutp.pts,L=pts[pts.length-1];if(p.first){drag={k:'cutclose'};return}
    if(Math.hypot(q.x-L.x,q.y-L.y)<tchR()){/* 最後の点をもう一度：すばやくなら（ダブルクリック）切る、そうでなければ角にする／引っぱって出ていくハンドルを引き直す */if(now-cutp.at<420&&pts.length>1){cutGo(true);return}delete L.ho;L.smooth=false;cutp.at=now;drag={k:'penho',A:L,cut:1};render();return}
    if(e.shiftKey&&!p.snapped)p=con45(L,p)}else cutp={pts:[]};
  const A={x:p.x,y:p.y};cutp.pts.push(A);cutp.at=now;cutp.cur=null;drag={k:'pen',A,cut:1};render()};
/* 描いている切る線：細い線＝引いた線、赤い線＝実際に切れる所（まだ横切り終わっていない時は、Enter で切れる所を点線で） */
const cutSVG=u=>{const sw=k=>(k*u).toFixed(3),all=cutp.pts.map(p=>({...p})),last=cutp.pts[cutp.pts.length-1],c=!drag&&cutp.cur;let s='';if(c)all.push({x:c.x,y:c.y});
  s+=`<path class="penp" d="${pathD(all,false)}" fill="none" stroke-width="${sw(1.2)}"/>`;
  if(all.length>1){const W=all.map(p=>({...p}));delete W[W.length-1].ho;let full=false,L=app.cutPick(W,{});if(!L.length){full=true;L=app.cutPick(W,{full})}
    for(const P of L){const {L:R,S}=app.cutSpans(P,W,{full});for(const x of S){const D=G.subPath(R,x.a.ord,x.b.ord);if(!D)continue;s+=`<g transform="translate(${P.ox} ${P.oy})" pointer-events="none"><path class="cut" d="${pathD(D,false)}" fill="none" stroke-width="${sw(2)}"${full?` stroke-dasharray="${sw(5)} ${sw(4)}"`:''}/>${[x.a,x.b].map(h=>`<circle cx="${h.x}" cy="${h.y}" r="${sw(3)}" fill="#fff" stroke="var(--acc)" stroke-width="${sw(1.5)}"/>`).join('')}</g>`}}}
  if(c){const dx=c.x-last.x,dy=c.y-last.y,l=Math.hypot(dx,dy);if(l>.05)s+=`<text class="len" x="${c.x+9*u}" y="${c.y-9*u}" font-size="${sw(11)}">${app.fmtL?app.fmtL(l):l.toFixed(1)}　${((-Math.atan2(dy,dx)*180/Math.PI+360)%360).toFixed(0)}°</text>`}
  cutp.pts.forEach((p,i)=>{const sq=6*u;s+=`<rect class="pt${i===0&&c&&c.first?' on':''}" x="${p.x-sq/2}" y="${p.y-sq/2}" width="${sq}" height="${sq}" stroke-width="${sw(1.2)}"/>`;if(p===last)for(const k of ['hi','ho'])if(p[k])s+=`<line class="hl" x1="${p.x}" y1="${p.y}" x2="${p.x+p[k].x}" y2="${p.y+p[k].y}" stroke-width="${sw(1)}"/><circle class="hd" cx="${p.x+p[k].x}" cy="${p.y+p[k].y}" r="${sw(3.5)}" stroke-width="${sw(1.2)}"/>`});return s};
E.cutKey=e=>{if(!cutp||e.metaKey||e.ctrlKey||e.altKey)return false;if(e.key==='Escape'){cutp=null;drag=null;app.hint('切る線をやめました');render();return true}if(e.key==='Enter'){if(cutp.pts.length>1)cutGo(true);else{cutp=null;render()}return true}if(e.key==='Backspace'||e.key==='Delete'){cutBack();return true}return false};
E.cutting=()=>!!cutp;
function down2(e,q,h){const tool=app.tool;if(e.button!==0||space)return false;
  if(cutp){cutDown(e,q);return true}
  if(tool==='scissors'){/* イラレのはさみと同じ：パスの上をクリック → そこで切る。何もない所から（またはパスの上からドラッグ）→ 切る線を描き始める */const u=px();let bd=8*u,bP=null,bq=null;for(const Q of app.st.pieces){if(Q.hidden||Q.locked||Q.pts.length<2)continue;const l=local(Q,q),ne=G.nearestAnchorEdge(Q,l.x,l.y);if(ne&&ne.d<bd){bd=ne.d;bP=Q;bq=ne}}
    if(bP){drag={k:'cutedge',P:bP,i:bq.e,t:bq.t,alt:e.altKey,q0:q,A:{x:bq.x+bP.ox,y:bq.y+bP.oy}};return true}cutDown(e,q);return true}
if(PS.draft&&PS.draft.down(e,q,h,tool))return true;
  if(tool==='fsew'){const A=bndPt(q);if(!A){if(!pre||pre.k!=='fsew'||!pre.pts.length){app.hint('自由縫製：パーツの外周をクリック')}return true}
    if(!pre||pre.k!=='fsew')pre={k:'fsew',pts:[]};const n=pre.pts.length;
    /* 最後に置いた点をもう一度クリック：その点を取り消す */if(n&&(()=>{const L=pre.pts[n-1];return L.P===A.P&&Math.hypot(A.x-L.x,A.y-L.y)<8*px()})()){pre.pts.pop();if(n===2)pre.r1=null;if(n===4||n===3)pre.r2=null;app.hint('最後の点を取り消しました');fsHint();render();return true}
    if(n%2===1){const S0=pre.pts[n-1];if(A.P!==S0.P){app.hint('同じパーツの外周で終わりをクリック');return true}if(Math.hypot(A.x-S0.x,A.y-S0.y)<.3){app.hint('始まりと同じ点です');return true}
      const R=fsRange(S0,A,e.altKey);if(n===1)pre.r1=R;else pre.r2=R}
    pre.pts.push(A);if(pre.pts.length===4){fsCommit();return true}fsHint();render();return true}
  if(tool==='esew'){if(h.smend){const S=app.sel,m=app.st.seams.find(x=>x.id===S.s);if(!m)return true;const side=m[h.smend.dataset.sd],part=side.list?side.list[+h.smend.dataset.i||0]:side,P=pc(part.p);drag={k:'smend',m,sd:h.smend.dataset.sd,part,kk:h.smend.dataset.k,P,hov:null};return true}
    if(h.sm){app.select({type:'seam',s:h.sm.dataset.s});app.hint('縫製の編集：端の●で範囲・F（Ctrl+B）で向き反転・Deleteで削除');return true}
    drag={k:'marq',a:q,add:e.shiftKey};app.select({type:null});return true}
  if(tool==='poly'){const c=snapPt(q,e);pre={k:'poly',c,r:0,n:app.opt.polyN||6,a0:-Math.PI/2};drag={k:'poly'};return true}
  if(tool==='trace'){traceClick(q,h);return true}
  if(tool==='lasso'){drag={k:'lasso',pts:[q]};pre={k:'lasso',pts:drag.pts};return true}
  if(tool==='pencil'||tool==='smooth'||tool==='peras'||tool==='eraser'||tool==='knifef'||tool==='joinT'){drag={k:'free',tool,pts:[q],p0:tool==='knifef'?snapPt(q,e):null,e:{shiftKey:e.shiftKey,altKey:e.altKey}};pre={k:'free',tool,pts:drag.pts};return true}
  if(tool==='rrect'){const a=snapPt(q,e);pre={k:'rrect',a,r:{x:a.x,y:a.y,w:0,h:0}};drag={k:'rrect'};return true}
  if(tool==='star'){const c=snapPt(q,e);pre={k:'star',c,r:0,n:app.opt.starN||5,a0:-Math.PI/2};drag={k:'star'};return true}
  if(tool==='eyedrop'){const t=e.target.closest&&e.target.closest('[data-p]');let src=t&&pc(t.dataset.p);if(!src){app.hint('写したい物をクリック');return true}
    const S=app.sel,ids=S.type==='piece'?[S.p,...(S.multi||[])]:[];if(!ids.length||ids.includes(src.id)){app.select({type:'piece',p:src.id});app.hint('スポイト：先に V で写す先を選んでから、写したい物をクリック（⌥クリックで逆向き）');return true}
    /* イラレと同じ：⌥クリックは逆向き（選んでいる物の見た目を、クリックした物へ写す） */if(e.altKey){const to=src;src=pc(ids[0]);if(!src||to.locked)return true;ids.splice(0,ids.length,to.id)}
    app.apply(()=>{for(const id of ids){const D=pc(id);if(!D)continue;if(G.isLine(src)&&G.isLine(D)){for(const k of ['stroke','sw','dash'])if(src[k]!=null)D[k]=src[k];else delete D[k]}else if(!G.isLine(src)&&!G.isLine(D)){for(const k of ['color','fabric','print','texImg','phys','backColor'])if(src[k]!=null)D[k]=JSON.parse(JSON.stringify(src[k]));else delete D[k]}}return true});app.hint('見た目を写しました');return true}
  if(tool==='direct'&&e.altKey&&!h.pt&&!h.hd&&!h.il&&!h.ish){/* グループ選択（A＋Alt）：クリックしたオブジェクト全体を選ぶ */const t=e.target.closest&&e.target.closest('[data-p]');const P=t&&pc(t.dataset.p);if(P&&!P.locked){app.select({type:'piece',p:P.id});drag={k:'move',P,q0:q,gp:grabPt(P,q,h),o:{x:P.ox,y:P.oy},snap:JSON.stringify(app.st),dup:false,mt:[]};return true}}
  if((tool==='ptrans'||tool==='select')&&(h.bbh||h.bbr)){const L=selList();if(L.length>1){const b=wbox(L),snap=JSON.stringify(app.st),O=L.map(P=>JSON.parse(JSON.stringify(P)));
      if(h.bbh){drag={k:'mbbs',L,O,b,hk:h.bbh.dataset.h,snap};return true}drag={k:'mrot',L,O,c:{x:b.cx,y:b.cy},a0:Math.atan2(q.y-b.cy,q.x-b.cx),snap,deg:0};return true}}
  return false}
function move2(e,q){const tool=app.tool;E.altNow=!!e.altKey;
  if(drag&&drag.k==='cutedge'){if(Math.hypot(q.x-drag.q0.x,q.y-drag.q0.y)<=4*px())return true;const A=drag.A;cutp={pts:[A],at:performance.now()};drag={k:'pen',A,cut:1};return false}
  if(cutp&&!drag&&!space){const L=cutp.pts[cutp.pts.length-1];cutp.cur=snapPt(q,e);if(e.shiftKey&&!cutp.cur.snapped)cutp.cur=con45(L,cutp.cur);render();return true}
  if(drag&&drag.k==='cutclose')return true;
  if(drag&&drag.k==='free'&&drag.tool==='knifef'&&(e.altKey||e.shiftKey)){/* Alt＝まっすぐ（Shift も押すと45°きざみ）。Shift だけでもまっすぐ */const a=drag.pts[0];drag.pts.length=1;drag.pts.push(e.altKey&&e.shiftKey?con45(a,q):{x:q.x,y:q.y});render();return true}
if(!drag&&!space&&PS.draft&&PS.draft.move(e,q))return true;
  if(drag&&drag.k==='smend'){drag.hov=bndPt(q,drag.P);render();return true}
  if(drag&&drag.k==='poly'){const p=pre;p.r=Math.hypot(q.x-p.c.x,q.y-p.c.y);let a=Math.atan2(q.y-p.c.y,q.x-p.c.x);if(e.shiftKey)a=-Math.PI/2;p.a0=a;render();return true}
  if(drag&&drag.k==='mbbs'){const {L,O,b,hk}=drag;let sx=1,sy=1;if(hk.includes('e'))sx=(q.x-b.x0)/(b.w||1);if(hk.includes('w'))sx=(b.x0+b.w-q.x)/(b.w||1);if(hk.includes('s'))sy=(q.y-b.y0)/(b.h||1);if(hk.includes('n'))sy=(b.y0+b.h-q.y)/(b.h||1);
    if(e.shiftKey){const m=hk.length===2?(Math.abs(sx)>Math.abs(sy)?sx:sy):(hk==='n'||hk==='s'?sy:sx);sx=sy=m}if(Math.abs(sx)<.02)sx=.02;if(Math.abs(sy)<.02)sy=.02;
    const o=e.altKey?{x:b.cx,y:b.cy}:{x:hk.includes('w')?b.x0+b.w:hk.includes('e')?b.x0:b.cx,y:hk.includes('n')?b.y0+b.h:hk.includes('s')?b.y0:b.cy};
    drag.sc=[sx,sy];drag.fx=o;L.forEach((P,k)=>{const Or=O[k];P.ox=Or.ox;P.oy=Or.oy;scalePiece(P,Or,{x:o.x-Or.ox,y:o.y-Or.oy},sx,sy)});drag.moved=true;app.hint(`まとめて 横 ${(sx*100).toFixed(1)}%・縦 ${(sy*100).toFixed(1)}%（Shiftで縦横同じ・Altで中心から）`);render();return true}
  if(drag&&drag.k==='mrot'){let deg=(Math.atan2(q.y-drag.c.y,q.x-drag.c.x)-drag.a0)*180/Math.PI;deg=((deg+540)%360)-180;deg=e.shiftKey?Math.round(deg/45)*45:Math.round(deg*10)/10;drag.deg=deg;drag.L.forEach((P,k)=>rotPiece(P,drag.O[k],drag.c,deg));drag.moved=true;app.hint(`まとめて ${(-deg).toFixed(1)}° 回転（Shiftで45°ずつ）`);render();return true}
  if(drag&&drag.k==='refl'){let b=q;if(e.shiftKey){const dx=q.x-drag.a.x,dy=q.y-drag.a.y,an=Math.round(Math.atan2(dy,dx)/(Math.PI/4))*(Math.PI/4),L=Math.hypot(dx,dy);b={x:drag.a.x+Math.cos(an)*L,y:drag.a.y+Math.sin(an)*L}}pre.b=b;drag.copy=e.altKey;if(Math.hypot(b.x-drag.a.x,b.y-drag.a.y)>4*px())app.hint(`反転の軸を引いています（離すと反転${e.altKey?'してコピー':''}・Alt でコピー・Shift で45°）`);render();return true}if(drag&&drag.k==='txnew'){pre.b=q;const W=Math.abs(q.x-drag.q0.x);if(W>4*px())app.hint(`エリア内文字：幅 ${W.toFixed(1)} cm（離すと入力）`);render();return true}if(drag&&drag.k==='ntdrag'){const P=drag.P,l=local(P,q),r=G.distOf(P,l.x,l.y);if(r){drag.N.a=r.a;drag.N.d=+(e.shiftKey?Math.round(r.d):r.d).toFixed(2);drag.moved=true;app.hint(`合印：辺の始まりから ${r.d.toFixed(1)} cm（Shiftで1cmきざみ）`);render()}return true}if(drag&&drag.k==='sewdrag'){const P=drag.P,l=local(P,q),r=G.nearestAnchorEdge(P,l.x,l.y);if(r){drag.r1=r;pre.b={x:r.x+P.ox,y:r.y+P.oy};const L=Math.hypot(pre.b.x-drag.q0.x,pre.b.y-drag.q0.y);if(L>6*px())app.hint('部分縫い：離した所までを縫います');render()}return true}if(drag&&drag.k==='free'&&drag.tool==='knifef'){drag.e.shiftKey=e.shiftKey;drag.e.altKey=e.altKey;pre.sh=e.shiftKey;pre.alt=e.altKey;app.hint(e.altKey?'ナイフ（Alt）：ぐるっと囲んでくり抜く':e.shiftKey?'ナイフ（Shift）：まっすぐ切る':'ナイフ：なぞって切る（Shiftで直線・Altで囲んでくり抜き）')}if(drag&&(drag.k==='lasso'||drag.k==='free')){const L=drag.pts[drag.pts.length-1];if(Math.hypot(q.x-L.x,q.y-L.y)>1.5*px()){drag.pts.push(q);render()}return true}
  if(drag&&drag.k==='rrect'){const b=snapPt(q,e);pre.r=rectFrom(pre.a,b,e);render();return true}
  if(drag&&drag.k==='star'){const p=pre;p.r=Math.hypot(q.x-p.c.x,q.y-p.c.y);let a=Math.atan2(q.y-p.c.y,q.x-p.c.x);if(e.shiftKey)a=-Math.PI/2;p.a0=a;render();return true}
  if(!drag&&tool==='fsew'){if(!pre||pre.k!=='fsew'){pre={k:'fsew',pts:[]};fsHint()}pre.hov=bndPt(q);pre.alt=e.altKey;render();return true}
  return false}
function up2(e,d){
  if(d.k==='cutedge'){if(e.type!=='pointercancel')app.scissorsAt(d.P,d.i,d.t,d.alt);render();return true}
  if(d.k==='cutclose'){if(e.type!=='pointercancel'&&cutp)cutGo(false,true);return true}
  if(d.cut){if(!cutp)return true;if(e.type==='pointercancel'){if(d.k==='pen')cutBack();return true}if(d.k==='pen')cutTry();else render();return true}
  if(d.k==='smend'){const A=d.hov;if(!A){render();return true}const m=d.m,part=d.part||m[d.sd],P=d.P;
    app.apply(()=>{const [id]=anchorsFor(P,[A]);const other=part[d.kk==='from'?'to':'from'];if(id===other){app.hint('範囲が短すぎます');return false}part[d.kk]=id;delete m._rev;return true});app.hint('縫製の範囲を変えました');render();return true}
  if(d.k==='poly'){const p=pre;pre=null;if(p.r<1){app.dialog('多角形',[['r','半径 (cm)',15],['n','角の数',p.n]],v=>{const n=Math.max(3,Math.min(40,Math.round(v.n)));app.opt.polyN=n;makePoly(p.c,v.r,n,-Math.PI/2)},{mem:'poly',memSkip:['n']});render();return true}makePoly(p.c,p.r,p.n,p.a0);return true}
  if(d.k==='mbbs'||d.k==='mrot'){if(d.moved){app.commit(d.snap);app.lastTf=d.k==='mrot'?{k:'rotate',v:{a:-d.deg},dup:false,piv:{x:d.c.x,y:d.c.y}}:{k:'scale',v:{sx:d.sc[0]*100,sy:d.sc[1]*100},dup:false,piv:{x:d.fx.x,y:d.fx.y}}}return true}
  if(d.k==='lasso'){pre=null;if(d.pts.length>2)lassoSel(d.pts,e);render();return true}
  if(d.k==='rrect'){const r=pre.r,cen=e.altKey;pre=null;const rad=app.opt.rrR??1;if(r.w<.5||r.h<.5){app.dialog('角丸長方形',[['w','幅 (cm)',30],['h','高さ (cm)',20],['c','角の丸さ (cm)',rad]],v=>{app.opt.rrR=v.c;addPieceAt('角丸長方形',rrectPts({w:v.w,h:v.h},v.c),r.x-(cen?v.w/2:0),r.y-(cen?v.h/2:0))},{mem:'rrect',memSkip:['c']});render();return true}addPieceAt('角丸長方形',rrectPts(r,rad),r.x,r.y);return true}
  if(d.k==='star'){const p=pre;pre=null;const mk=(c,r,n,a0)=>{const P0=starPts({x:0,y:0},r,n,a0),xs=P0.map(q=>q[0]),ys=P0.map(q=>q[1]),mx=Math.min(...xs),my=Math.min(...ys);addPieceAt('スター',P0.map(q=>G.P(+(q[0]-mx).toFixed(2),+(q[1]-my).toFixed(2))),c.x+mx,c.y+my)};
    if(p.r<1){app.dialog('スター',[['r','外側の半径 (cm)',15],['ri','内側の半径 (cm)',7.5],['n','角の数',p.n]],v=>{const n=Math.max(3,Math.min(40,Math.round(v.n)));app.opt.starN=n;app.opt.starIn=Math.max(.05,Math.min(1,v.ri/v.r));mk(p.c,v.r,n,-Math.PI/2)},{mem:'star',memSkip:['n']});render();return true}mk(p.c,p.r,p.n,p.a0);return true}
  if(d.k==='free'){const P=d.pts,t=d.tool;pre=null;/* 連結ツール：動かさずに離したらクリック（1本目→2本目を順に選ぶ） */if(t==='joinT'&&PS.draft&&P.every(q=>Math.hypot(q.x-P[0].x,q.y-P[0].y)<4*px())){PS.draft.jnClick(P[0]);render();return true}if(P.length<2&&t!=='knifef'){render();return true}
    if(t==='pencil'){const first=P[0],last=P[P.length-1],closed=P.length>6&&Math.hypot(first.x-last.x,first.y-last.y)<10*px();const pts=smoothPts(closed?P.slice(0,-1):P,closed);if(pts.length<2){render();return true}
      app.apply(()=>{const O=mkLineObj(pts,closed);app.st.pieces.push(O);const M=closed?null:app.healLoop(O);app.select({type:'piece',p:(M||O).id});return true});return true}
    if(t==='joinT'){/* 連結ツール：2本の線の端どうしをなぞってつなぐ（1本の両端なら閉じる） */const r=14*px(),ends=[];for(const O of app.st.pieces){if(O.hidden||O.locked||!G.isLine(O)||!O.open)continue;for(const i of [0,O.pts.length-1]){const w={x:O.pts[i].x+O.ox,y:O.pts[i].y+O.oy};let dm=1e9;for(const q of P)dm=Math.min(dm,Math.hypot(q.x-w.x,q.y-w.y));if(dm<r)ends.push({O,i,dm,d0:Math.hypot(P[0].x-w.x,P[0].y-w.y)})}}
      if(ends.length<2){app.hint('連結：2本の線の端をなぞるか、1本ずつクリック');render();return true}ends.sort((a,b)=>a.d0-b.d0);const A=ends[0],B=ends.slice(1).sort((a,b)=>b.d0-a.d0).find(x=>!(x.O===A.O&&x.i===A.i));if(!B){render();return true}
      app.sel=A.O===B.O?{type:'piece',p:A.O.id}:{type:'point',p:A.O.id,i:A.i,more:[{p:B.O.id,i:B.i}]};app.joinPaths();render();return true}
    if(t==='peras'||t==='eraser'){const r=(t==='eraser'?(app.opt.eraserW||12):5)*px();const S0=app.sel;let n=0;app.apply(()=>{n=eraseLines(P,r,t==='peras'&&S0.type==='piece'?null:null);return n>0});app.hint(n?`${n}本の線を消しました`:'消せる線がありません');render();return true}
    if(t==='smooth'){const S=app.sel,O=S.type==='piece'&&pc(S.p);if(!O||!G.isLine(O)){app.hint('スムーズ：先に V で線を選んでください');render();return true}const r=10*px(),hit=p=>P.some(q=>Math.hypot(q.x-(p.x+O.ox),q.y-(p.y+O.oy))<r);
      app.apply(()=>{const n0=O.pts.length;const keep=O.pts.filter((p,i)=>i===0||i===O.pts.length-1||!hit(p)||i%2===0);const pts=keep.map(p=>({...p,auto:true}));pts.forEach((p,i)=>autoH(pts,i,!O.open));pts.forEach(p=>delete p.auto);if(O.open){delete pts[0].hi;delete pts[pts.length-1].ho}O.pts=pts;return n0!==pts.length||true});app.hint('なめらかにしました');render();return true}
    if(t==='knifef'){/* クリックだけ：そこからペンのように描き始める */if(Math.hypot(...['x','y'].map(k=>Math.max(...P.map(p=>p[k]))-Math.min(...P.map(p=>p[k]))))<4*px()){if(e.type!=='pointercancel'){cutp={pts:[{x:d.p0.x,y:d.p0.y}],at:performance.now()};cutHint()}render();return true}
      /* イラレのナイフと同じ：なぞった線の形のまま切る（Alt＝まっすぐ、Alt＋Shift＝45°きざみ）。パーツの中でぐるっと囲んだらくり抜く */if(e.type==='pointercancel'){render();return true}
      const W=P.length>2?smoothPts(P,false):P.map(p=>({x:p.x,y:p.y}));let n=app.cutDrawn(W,{near:snapR()});if(!n&&P.length>6){const a=P[0],b=P[P.length-1];if(Math.hypot(a.x-b.x,a.y-b.y)<Math.max(12*px(),G.polyLen(P)*.12)){n=app.knifeLoop(P,smoothPts(P.slice(0,-1),true));if(n)app.hint('くり抜きました（切り抜いた形は新しいパーツ）')}}
      if(!n)app.hint('外周を2か所横切るようにドラッグ（囲むとくり抜き）');render();return true}}
  return false}
E.tools2Key=e=>{const tool=app.tool;if(PS.draft&&PS.draft.key(e))return true;
  if(pre&&pre.k==='fsew'&&e.key==='Escape'&&pre.pts.length){pre=null;app.hint('自由縫製をやめました');render();return true}
  if(pre&&pre.k==='fsew'&&e.key==='Backspace'&&pre.pts.length){pre.pts.pop();if(pre.pts.length<4)pre.r2=pre.pts.length>=4?pre.r2:null;if(pre.pts.length<2)pre.r1=null;fsHint();render();return true}
  if(pre&&pre.k==='star'&&(e.key==='ArrowUp'||e.key==='ArrowDown')){pre.n=Math.max(3,Math.min(40,pre.n+(e.key==='ArrowUp'?1:-1)));app.opt.starN=pre.n;render();return true}
  if(pre&&pre.k==='rrect'&&(e.key==='ArrowUp'||e.key==='ArrowDown')){app.opt.rrR=Math.max(0,(app.opt.rrR??1)+(e.key==='ArrowUp'?.25:-.25));render();return true}
  if(tool==='eraser'&&(e.key==='['||e.key===']')){app.opt.eraserW=Math.max(2,Math.min(80,(app.opt.eraserW||12)+(e.key===']'?2:-2)));app.hint(`消しゴムの太さ ${app.opt.eraserW}`);return true}
  if(pre&&pre.k==='poly'&&(e.key==='ArrowUp'||e.key==='ArrowDown')){pre.n=Math.max(3,Math.min(40,pre.n+(e.key==='ArrowUp'?1:-1)));app.opt.polyN=pre.n;render();return true}
  const S=app.sel;if(S.type==='seam'&&tool==='esew'&&(e.key==='s'||e.key==='S')&&!e.ctrlKey&&!e.metaKey&&!e.altKey){const m=app.st.seams.find(x=>x.id===S.s);if(m){app.apply(()=>{const t=m.a;m.a=m.b;m.b=t;return true});app.hint('A側とB側を入れ替えました')}return true}
  if(S.type==='seam'&&((tool==='esew'&&(e.key==='f'||e.key==='F')&&!e.ctrlKey&&!e.metaKey)||((e.ctrlKey||e.metaKey)&&(e.key==='b'||e.key==='B')))){const m=app.st.seams.find(x=>x.id===S.s);if(m){app.apply(()=>{m.rev=!(m.rev??m._rev??false);return true});app.hint('縫製の向きを反転しました')}return true}
  return false};
/* 情報パネル（イラレの情報と同じ）：カーソルの X/Y と、選んでいる物の幅・高さ */
function infoUpd(q){const el=E.infoEl;if(!el||app.opt.info===false)return;const S=app.sel,P=S.p&&pc(S.p);let t=`X ${app.fmtN(q.x)}　Y ${app.fmtN(q.y)}`;if(P&&S.type==='piece'){const L=selList(),b=L.length>1?wbox(L):(()=>{const bb=G.bbox(G.fl(P));return{w:bb.w,h:bb.h}})();t+=`　W ${app.fmtN(b.w)}　H ${app.fmtN(b.h)}`}
  if(drag&&drag.k==='move'){t+=`　ΔX ${app.fmtN(drag.P.ox-drag.o.x)}　ΔY ${app.fmtN(drag.P.oy-drag.o.y)}`}el.textContent=t+' '+app.uLabel()}
function move(e){lkPre();try{move1(e)}finally{lkPost()}}
function move1(e){
  const q0_=toSvg(e);infoUpd(q0_);E.lastQ=q0_;const q=magBegin(e,q0_);
  /* イラレと同じ：図形や範囲選択をドラッグで描いている途中に Space を押すと、大きさはそのままで位置を動かせる */
  if(drag){if(space&&!drag.sp0&&drag.sq&&['shape','rrect','poly','star','marq','zoom'].includes(drag.k)){const dx=q.x-drag.sq.x,dy=q.y-drag.sq.y;for(const o of new Set([pre&&pre.a,pre&&pre.c,drag.a]))if(o){o.x+=dx;o.y+=dy}E.spaceUsed=true}drag.sq={x:q.x,y:q.y}}
  if(drag&&drag.k==='penmv'){const A=drag.A;let t={x:drag.o.x+q.x-drag.q0.x,y:drag.o.y+q.y-drag.q0.y};if(e.shiftKey){const[x,y]=c45(q.x-drag.q0.x,q.y-drag.q0.y);t={x:drag.o.x+x,y:drag.o.y+y}}else{const p=snapPt(t,e);if(p.snapped&&!p.first)t=p}A.x=t.x;A.y=t.y;render();return}
  if(drag&&drag.k==='penhd'){const A=drag.A,k=drag.hk,o=k==='hi'?'ho':'hi';let t=q;if(e.shiftKey)t=con45(A,q);A[k]={x:t.x-A.x,y:t.y-A.y};if(!drag.cor&&!e.altKey&&A[o]){const L=Math.hypot(A[o].x,A[o].y),d=Math.hypot(A[k].x,A[k].y)||1;A[o]={x:-A[k].x/d*L,y:-A[k].y/d*L}}else if(e.altKey){drag.cor=true;A.smooth=false}render();return}
  if(drag&&LDUP.includes(drag.k))liveDup(drag,e.altKey&&(drag.dup||Math.hypot(q.x-drag.q0.x,q.y-drag.q0.y)>=3*px()));
  if(move2(e,q))return;
  if(pre&&pre.k==='pleatp'&&!drag){const l=local(pre.P,q);if(pre.stage===1)pre.t1=edgeT(pre.P,pre.i,l);else pre.ap=l;pleatHint();render();return}
  if(pre&&pre.k==='dartp'&&!drag){let l=local(pre.P,q);if(e.shiftKey){const d=(l.x-pre.M.x)*pre.N.x+(l.y-pre.M.y)*pre.N.y;l={x:pre.M.x+pre.N.x*d,y:pre.M.y+pre.N.y*d}}pre.ap=l;dartHint();render();return}
  if(pre&&pre.k==='slash'&&(!drag||drag.k==='slashamt')){const qa=local(pre.P,q);if(pre.stage==='side'){const h=G.sideOf(pre.a,pre.b,qa);if(h!==pre.hov){pre.hov=h;render()}return}
    pre.cur=q;pre.clr=false;pre.amt=slashAmtAt(pre,qa);if(app.opt.slashMode!=='parallel'){/* 回転：開いた線がマウスの位置を通る角度にして、口の幅に直す（起点は動かさない） */const g=pre.geo,Hh=pre.hinge==='a'?g.E1:g.E2,Oo=pre.hinge==='a'?g.E2:g.E1,R=Math.hypot(Oo.x-Hh.x,Oo.y-Hh.y),t=((qa.x-Hh.x)*(Oo.x-Hh.x)+(qa.y-Hh.y)*(Oo.y-Hh.y))/R;pre.amt=2*R*Math.sin(Math.min(Math.PI*.8,Math.atan2(pre.amt,t))/2)}if(drag&&Math.hypot(q.x-pre.down.x,q.y-pre.down.y)>E.view.w/300)drag.moved=true;slashHint();render();return}
  if(!drag&&pre&&pre.click){let b=snapPt(q,e);if(e.shiftKey)b=con45(pre.a,b);pre.b=b;render();return}
  if(!drag&&cdraft){cdraft.cur=snapPt(q,e);render();return}
  if(!drag){if(pen&&!tmp){pen.cur=snapPt(q,e);if(e.shiftKey&&!pen.cur.snapped&&pen.pts.length)pen.cur=con45(pen.pts[pen.pts.length-1],pen.cur);render();return}
    /* いまマウスが乗っているパーツ・線（内部線）を光らせる（イラレと同じ）。中心と辺の真ん中にも印を出す */
    if(!space){let hp=null;{const u=px();for(let k=app.st.pieces.length-1;k>=0&&!hp;k--){const P=app.st.pieces[k];if(P.hidden)continue;for(const Sh of P.shapes||[]){if(Sh.hidden)continue;const cx=Sh.x+Sh.w/2+P.ox,cy=Sh.y+Sh.h/2+P.oy,dx=(q.x-cx)/(Sh.w/2+6*u),dy=(q.y-cy)/(Sh.h/2+6*u);const ins=Sh.k==='rect'?Math.max(Math.abs(dx),Math.abs(dy))<=1:dx*dx+dy*dy<=1;if(ins){hp={P,Sh};break}}}}
      if(!hp){hp=pieceAt(q,true);if(!hp){const u=px();for(const P of app.st.pieces){if(P.hidden||!P.lines)continue;for(const L of P.lines){if(L.hidden)continue;const pr=G.proj({x:L.a.x+P.ox,y:L.a.y+P.oy},{x:L.b.x+P.ox,y:L.b.y+P.oy},q.x,q.y);if(pr.d<5*u){hp={P,L};break}}if(hp)break}}else hp={P:hp}}
      const hk=hp?(hp.P.id+(hp.L?':'+hp.L.id:'')+(hp.Sh?':'+hp.Sh.id:'')):'';if(hk!==E.hovK){E.hovK=hk;E.hovO=hp;render()}}
    /* イラレのスマートガイド風：近くのアンカー／パスを強調して「アンカー」「パス」と表示 */
    if(HOVT.includes(app.tool)&&!space){const na=nearAnchor(q,HITT.includes(app.tool)?hitA():9);let nh=null;if(na)nh={k:'a',P:na.P,i:na.i};else if(HOVE.includes(app.tool)){const u=px();let bd=(HITT.includes(app.tool)?hitE(14)/2:7)*u;for(const Q of app.st.pieces){if(Q.hidden)continue;const l=local(Q,q),ne=G.nearestAnchorEdge(Q,l.x,l.y);if(ne&&ne.d<bd){bd=ne.d;nh={k:'e',P:Q,x:ne.x+Q.ox,y:ne.y+Q.oy}}}}
      const key=nh?nh.k+nh.P.id+(nh.i??Math.round(nh.x*4)+','+Math.round(nh.y*4)):'';if(key!==hovKey){hovKey=key;hovA=nh;svg.classList.toggle('onA',!!(nh&&nh.k==='a'));svg.classList.toggle('onE',!!(nh&&nh.k==='e'));if(!['pen','iline'].includes(app.tool))render()}}
    if(['pen','rect','ellipse','knife','measure','iline','btnF','bholeF','scissors','knifef'].includes(app.tool)){const s=snapPt(q,e);const was=hover&&hover.snapped;hover=s;svg.classList.toggle('snap',!!s.snapped);if(s.snapped||was||hovA)render()}return}
  if(drag.k==='org'){const s2=snapPt(q,e);pre={k:'org',x:s2.x,y:s2.y};render();return}
  if(drag.k==='newguide'){const h=pre.dir==='h';jnGo(h?0:q.x,h?q.y:0,()=>({M:[h?PS.join.ray(0,0,1,0):PS.join.ray(0,0,0,1)],sk:new Set()}));const s=snapS(q,e);pre.pos=h?s.y:s.x;jnEnd(h?0:pre.pos,h?pre.pos:0);render();return}
  if(drag.k==='guide'){const g=drag.g,o=drag.o;let dx=q.x-drag.q0.x,dy=q.y-drag.q0.y;const r=gridQ;if(e.shiftKey)[dx,dy]=c45(dx,dy);/* ガイドもアンカー・中心・線にぴたっと吸い付く（イラレのポイントにスナップ）。⇧（向きを決めて動かす）・⌥（複製）の間も吸い付く。複製中は元の場所には吸い付かない */let sp=null;const SN=true,sh=e.shiftKey&&(g.k==='a'||g.k==='path'),bk=(x,y)=>drag.dup&&Math.hypot(x,y)<1e-3;E.alignG=null;jnGo(g.k==='h'?0:dx,g.k==='v'?0:dy,()=>({M:[jGd(o)].filter(Boolean),sk:new Set([g])}),sh);
    if(g.k==='h'){if(SN){sp=snapS({x:q.x,y:o.pos+dy},null,null,g);if(sp.snapped&&!bk(0,sp.y-o.pos))g.pos=+sp.y.toFixed(3);else{E.snapHit=null;g.pos=r(o.pos+dy)}}else g.pos=r(o.pos+dy)}
    else if(g.k==='v'){if(SN){sp=snapS({x:o.pos+dx,y:q.y},null,null,g);if(sp.snapped&&!bk(sp.x-o.pos,0))g.pos=+sp.x.toFixed(3);else{E.snapHit=null;g.pos=r(o.pos+dx)}}else g.pos=r(o.pos+dx)}
    else if(sh){const C=g.k==='a'?[{x:o.x,y:o.y}]:(()=>{const b=G.bbox(o.pts);return[...o.pts.slice(0,24),{x:b.cx,y:b.cy}]})(),a=axPut(axSnap(C,dx,dy,new Set([g]),drag.dup));dx+=a.x;dy+=a.y;if(g.k==='a'){g.x=+(o.x+dx).toFixed(3);g.y=+(o.y+dy).toFixed(3)}else g.pts=o.pts.map(p=>({...p,x:p.x+dx,y:p.y+dy}))}
    else if(g.k==='a'){if(SN){sp=snapS({x:o.x+dx,y:o.y+dy},null,null,g);if(sp.snapped&&!bk(sp.x-o.x,sp.y-o.y)){dx=sp.x-o.x;dy=sp.y-o.y}else E.snapHit=null}g.x=+(o.x+dx).toFixed(3);g.y=+(o.y+dy).toFixed(3)}
    else{let sn=false;if(SN&&o.pts&&o.pts.length){/* つかんだ所にいちばん近いアンカー（か中心）を吸い付かせる */const F=o.pts;let gp=F[0],bd=1e9;for(const p of F){const d=Math.hypot(p.x-drag.q0.x,p.y-drag.q0.y);if(d<bd){bd=d;gp=p}}const b=G.bbox(F),c={x:b.cx,y:b.cy};if(Math.hypot(c.x-drag.q0.x,c.y-drag.q0.y)<bd)gp=c;
        sp=snapS({x:gp.x+dx,y:gp.y+dy},null,null,g);if(sp.snapped&&!bk(sp.x-gp.x,sp.y-gp.y)){dx=sp.x-gp.x;dy=sp.y-gp.y;sn=true}else E.snapHit=null}if(!sn){dx=r(dx);dy=r(dy)}g.pts=o.pts.map(p=>({...p,x:p.x+dx,y:p.y+dy}))}jnEnd(...dragDelta(drag));drag.moved=true;render();return}
  if(drag.k==='gpt'){const g=drag.g,p=g.pts[drag.i];let dx=q.x-drag.q0.x,dy=q.y-drag.q0.y;if(!drag.moved&&Math.hypot(dx,dy)<3*px())return;let t={x:drag.o.x+dx,y:drag.o.y+dy};if(e.shiftKey){const [cx,cy]=c45(dx,dy);const a=axPut(axSnap([drag.o],cx,cy,new Set([g])));t={x:drag.o.x+cx+a.x,y:drag.o.y+cy+a.y}}else t=snapS(t,e,p,g);p.x=+t.x.toFixed(3);p.y=+t.y.toFixed(3);drag.moved=true;render();return}
  if(drag.k==='gseg'){const g=drag.g,[A,B]=drag.o;let dx=q.x-drag.q0.x,dy=q.y-drag.q0.y;if(!drag.moved&&Math.hypot(dx,dy)<3*px())return;const mkJ=()=>({M:[PS.join.shape({pts:[A,B],open:true,id:g.id},0,0)],sk:new Set([g])});if(e.shiftKey){[dx,dy]=c45(dx,dy);jnGo(dx,dy,mkJ,true);const a=axPut(axSnap([A,B],dx,dy,new Set([g])));dx+=a.x;dy+=a.y}else{jnGo(dx,dy,mkJ);/* ガイドの辺も両端・中点・つかんだ所がほかの点や辺に吸い付く */const bc=pickSegSnap([A,B,{x:(A.x+B.x)/2,y:(A.y+B.y)/2},drag.q0].map(o=>({x:o.x+dx,y:o.y+dy})),e,g);E.snapHit=bc?bc.h:null;E.alignG=bc?bc.g:null;if(bc){const z=soft(bc.x,bc.y);dx+=z.x;dy+=z.y}}g.pts[drag.i].x=+(A.x+dx).toFixed(3);g.pts[drag.i].y=+(A.y+dy).toFixed(3);g.pts[drag.j].x=+(B.x+dx).toFixed(3);g.pts[drag.j].y=+(B.y+dy).toFixed(3);jnEnd(dx,dy);drag.moved=true;render();return}
  if(drag.k==='seg'){const P=drag.P,[A,B]=drag.o;let dx=q.x-drag.q0.x,dy=q.y-drag.q0.y;if(!drag.moved&&Math.hypot(dx,dy)<3*px())return;
    if(drag.alt){P.pts[drag.i].ho={x:(B.x-A.x)/3+dx*.75,y:(B.y-A.y)/3+dy*.75};P.pts[drag.j].hi={x:(A.x-B.x)/3+dx*.75,y:(A.y-B.y)/3+dy*.75}}
    else{E.snapHit=null;E.alignG=null;let sn=null;const mkJ=()=>({M:[PS.join.shape({pts:[A,B],open:true,id:P.id},P.ox,P.oy)],sk:new Set(),ol:new Set([P,...mvOf([P.pts[drag.i],P.pts[drag.j]]).keys()])});if(e.shiftKey){const ex=B.x-A.x,ey=B.y-A.y,L=Math.hypot(ex,ey)||1,nx=-ey/L,ny=ex/L,d=dx*nx+dy*ny;dx=nx*d;dy=ny*d;jnGo(dx,dy,mkJ,true);sn=snapEx(mvOf([P.pts[drag.i],P.pts[drag.j]]),()=>axSnap([A,B].map(o=>({x:o.x+P.ox,y:o.y+P.oy})),dx,dy))}else{jnGo(dx,dy,mkJ);sn=segSnap(drag,dx,dy,e)}if(e.shiftKey){const z=axPut(sn);dx+=z.x;dy+=z.y;if(z.x||z.y)sn=sn||z}else if(sn){E.snapHit=sn.h;E.alignG=sn.g;const z=soft(sn.x,sn.y);dx+=z.x;dy+=z.y}jnEnd(dx,dy);const r=sn?(v=>+v.toFixed(3)):fineQ;P.pts[drag.i].x=r(A.x+dx);P.pts[drag.i].y=r(A.y+dy);P.pts[drag.j].x=r(B.x+dx);P.pts[drag.j].y=r(B.y+dy)}
    drag.moved=true;render();return}
  if(drag.k==='xrot'){if(!drag.moved&&Math.hypot(q.x-drag.q0.x,q.y-drag.q0.y)<3*px())return;let deg=(Math.atan2(q.y-drag.c.y,q.x-drag.c.x)-drag.a0)*180/Math.PI;deg=((deg+540)%360)-180;deg=e.shiftKey?Math.round(deg/45)*45:Math.round(deg*10)/10;drag.deg=deg;const a=deg*Math.PI/180,co=Math.cos(a),si=Math.sin(a),c=drag.c,V=v=>({x:v.x*co-v.y*si,y:v.x*si+v.y*co}),T=p=>{const r=V({x:p.x-c.x,y:p.y-c.y});return{x:c.x+r.x,y:c.y+r.y}};xApply(drag.O,'rot',c,T,V,deg);drag.moved=true;render();return}
  if(drag.k==='sadrag'){const d=(q.x-drag.q0.x)*drag.nn.x+(q.y-drag.q0.y)*drag.nn.y;if(!drag.moved&&Math.abs(d)<3*px())return;const st=e.shiftKey?.5:.1;for(const o of drag.list){const w=Math.max(0,Math.round((o.w0+d)/st)*st);o.Q.saE=o.Q.saE||{};o.Q.saE[o.id]=+w.toFixed(2)}drag.moved=true;app.hint(`縫い代 ${app.fmtL?app.fmtL(Math.max(0,drag.w0+d),1):(drag.w0+d).toFixed(1)+' cm'}（Shiftで0.5cmきざみ）`);render();return}
  if(drag.k==='xbb'){if(!drag.moved&&Math.hypot(q.x-drag.q0.x,q.y-drag.q0.y)<2*px())return;const hk=drag.hk,ctr=e.altKey,A=ctr?drag.c:drag.a,H0=drag.h0;let sx=1,sy=1;const dxh=H0.x-A.x,dyh=H0.y-A.y;if(/[ew]/.test(hk)&&Math.abs(dxh)>1e-6)sx=(q.x-A.x)/dxh;if(/[ns]/.test(hk)&&Math.abs(dyh)>1e-6)sy=(q.y-A.y)/dyh;
    if(e.shiftKey){if(hk.length===2){const k=Math.abs(sx)>Math.abs(sy)?sx:sy;sx=sy=k}else if(/[ew]/.test(hk))sy=Math.abs(sx);else sx=Math.abs(sy)}sx=Math.round(sx*1000)/1000||.001;sy=Math.round(sy*1000)/1000||.001;const V=v=>({x:v.x*sx,y:v.y*sy}),T=p=>({x:A.x+(p.x-A.x)*sx,y:A.y+(p.y-A.y)*sy});xApply(drag.O,'scl',A,T,V,[sx,sy]);drag.sc=[sx,sy];drag.fx=A;drag.moved=true;app.hint(`横 ${(sx*100).toFixed(1)}%・縦 ${(sy*100).toFixed(1)}%（Shiftで縦横比を保つ・Altで中心から）`);render();return}
  if(drag.k==='xscl'){if(!drag.moved&&Math.hypot(q.x-drag.q0.x,q.y-drag.q0.y)<3*px())return;const c=drag.c,v0=drag.v0;let sx,sy;if(e.shiftKey)[sx,sy]=sclShift(drag,q);else if(app.opt.sclFree===false)sx=sy=Math.hypot(q.x-c.x,q.y-c.y)/drag.d0;else{sx=Math.abs(v0.x)>.3?(q.x-c.x)/v0.x:1;sy=Math.abs(v0.y)>.3?(q.y-c.y)/v0.y:1}sx=Math.round(sx*1000)/1000||.001;sy=Math.round(sy*1000)/1000||.001;drag.sc=[sx,sy];const V=v=>({x:v.x*sx,y:v.y*sy}),T=p=>({x:c.x+(p.x-c.x)*sx,y:c.y+(p.y-c.y)*sy});xApply(drag.O,'scl',c,T,V,[sx,sy]);drag.moved=true;app.hint(`横 ${(sx*100).toFixed(1)}%・縦 ${(sy*100).toFixed(1)}%`);render();return}
  if(drag.k==='rot'){let a=Math.atan2(q.y-drag.c.y,q.x-drag.c.x)-drag.a0;let deg=a*180/Math.PI;deg=((deg+540)%360)-180;if(e.shiftKey)deg=Math.round(deg/(+app.opt.snapAng||45))*(+app.opt.snapAng||45);else deg=Math.round(deg*10)/10;drag.deg=deg;rotPiece(drag.P,drag.orig,drag.c,deg);drag.moved=true;render();return}
  if(drag.k==='marq'){const a=drag.a;if(Math.hypot(q.x-a.x,q.y-a.y)<4*px()&&!drag.moved)return;drag.moved=true;pre={k:'marq',r:{x:Math.min(a.x,q.x),y:Math.min(a.y,q.y),w:Math.abs(q.x-a.x),h:Math.abs(q.y-a.y)}};render();return}
  if(drag.k==='bend'){bendTo(drag,q);return}
  if(drag.k==='lmove'){const r=fineQ;let dx=q.x-drag.q0.x,dy=q.y-drag.q0.y;if(e.shiftKey)[dx,dy]=c45(dx,dy);jnGo(dx,dy,()=>({M:drag.O.map((o,j)=>jLn({...o,id:drag.grp[j].id},drag.P.ox,drag.P.oy)),sk:new Set(drag.grp)}),e.shiftKey);if(e.shiftKey){const P=drag.P,C=drag.cs?[drag.cs]:drag.O.flatMap(o=>[o.a,o.b]).slice(0,24).map(c=>({x:c.x+P.ox,y:c.y+P.oy})),a=axPut(axSnap(C,dx,dy,new Set(drag.grp),drag.dup));dx+=a.x;dy+=a.y;drag.sn=true}else if(drag.cs){const c=snapS({x:drag.cs.x+dx,y:drag.cs.y+dy},e,drag.skip);dx=c.x-drag.cs.x;dy=c.y-drag.cs.y}else{E.alignG=null;/* 内部線を動かすときも端点がほかの線や点に吸い付く */const P=drag.P,hid=drag.grp.map(L=>L.hidden);drag.grp.forEach(L=>L.hidden=true);let bc=null,bh=null,bg=null;try{const cand=[];{const j=Math.max(0,drag.grp.indexOf(drag.L)),o=drag.O[j];cand.push(o.a,o.b);if(drag.O.length>1){const f=drag.O[0],l=drag.O[drag.O.length-1];if(f!==o)cand.push(f.a);if(l!==o)cand.push(l.b)}}for(const o of cand){const c={x:o.x+P.ox+dx,y:o.y+P.oy+dy},sp=snapPt(c,e);if(sp&&sp.snapped){const d=Math.hypot(sp.x-c.x,sp.y-c.y);if(drag.dup&&Math.hypot(sp.x-o.x-P.ox,sp.y-o.y-P.oy)<1e-3)continue;/* 複製中は元の場所に吸い付いて戻らないように */if(!bc||d<bc.d){bc={d,x:sp.x-c.x,y:sp.y-c.y};bh=E.snapHit;bg=E.alignG}}}}finally{drag.grp.forEach((L,j)=>{if(hid[j])L.hidden=true;else delete L.hidden})}E.snapHit=bh;E.alignG=bg;if(bc){const z=soft(bc.x,bc.y);dx+=z.x;dy+=z.y}drag.sn=!!bc}jnEnd(dx,dy);if(!drag.moved&&Math.hypot(dx,dy)<3*px())return;drag.moved=true;const rr=drag.sn?(v=>+v.toFixed(3)):r;drag.grp.forEach((L,j)=>{for(const k of ['a','b'])L[k]={...drag.O[j][k],x:rr(drag.O[j][k].x+dx),y:rr(drag.O[j][k].y+dy)}});render();return}
  if(drag.k==='lend'){if(!drag.sk){/* 動かしている端と、そこにつながっていっしょに動く内部線は吸い付く相手から外す */const w=drag.L[drag.e];drag.sk=new Set([drag.L,...(drag.L.path?drag.P.lines.filter(M=>M.path===drag.L.path&&['a','b'].some(k=>Math.abs(M[k].x-w.x)<1e-6&&Math.abs(M[k].y-w.y)<1e-6)):[])])}let l=local(drag.P,snapS(q,e,drag.sk));const o=drag.L[drag.e==='a'?'b':'a'];if(e.shiftKey)l=con45(o,l);const was={...drag.L[drag.e]};drag.L[drag.e]={x:+l.x.toFixed(4),y:+l.y.toFixed(4)};if(drag.L.path)for(const M of drag.P.lines)if(M!==drag.L&&M.path===drag.L.path)for(const k of ['a','b'])if(Math.abs(M[k].x-was.x)<1e-6&&Math.abs(M[k].y-was.y)<1e-6)M[k]={...drag.L[drag.e]};drag.moved=true;const Lz=Math.hypot(drag.L.b.x-drag.L.a.x,drag.L.b.y-drag.L.a.y);app.hint(`内部線 ${app.fmtL(Lz,1)}（Shiftで45°）`);render();return}
  if(drag.k==='lcw'){const l=local(drag.P,q),g=drag.g,D=(l.x-g.p.x)*g.bis.x+(l.y-g.p.y)*g.bis.y,t=Math.max(0,D-14*px())*1.6;drag.P.pts=JSON.parse(drag.orig);drag.moved=true;if(roundCorner(drag.P,drag.i,t)){drag.t=Math.min(t,g.max);app.hint(`角の丸み ${app.fmtL(drag.t,1)}`)}render();return}
  if(drag.k==='pull'){const P=drag.P,p=P.pts[drag.i];if(Math.hypot(q.x-p.x-P.ox,q.y-p.y-P.oy)<3*px()&&!drag.moved)return;const l=local(P,hdSnap(drag,P,p,q,e)),dx=l.x-p.x,dy=l.y-p.y;drag.moved=true;p.ho={x:dx,y:dy};p.hi={x:-dx,y:-dy};p.smooth=true;delete p.auto;render();return}
  if(drag.k==='pan'){if(Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)>4)drag.moved=true;const k=px();E.view.x=drag.v.x-(e.clientX-drag.sx)*k;E.view.y=drag.v.y-(e.clientY-drag.sy)*k;render();return}
  if(drag.k==='bbs'){const {P,orig,b,hk}=drag,ow=b.w||1,oh=b.h||1;let x0=b.x0,y0=b.y0,x1=b.x0+b.w,y1=b.y0+b.h;const l=local(orig,q);
    if(hk.includes('w'))x0=l.x;if(hk.includes('e'))x1=l.x;if(hk.includes('n'))y0=l.y;if(hk.includes('s'))y1=l.y;
    let sx=(hk==='n'||hk==='s')?1:(x1-x0)/ow*(hk.includes('w')?1:1),sy=(hk==='e'||hk==='w')?1:(y1-y0)/oh;if(hk.includes('w'))sx=(b.x0+b.w-l.x)/ow;if(hk.includes('n'))sy=(b.y0+b.h-l.y)/oh;
    if(e.altKey){sx=hk.includes('w')?(b.cx-l.x)/(ow/2):hk.includes('e')?(l.x-b.cx)/(ow/2):1;sy=hk.includes('n')?(b.cy-l.y)/(oh/2):hk.includes('s')?(l.y-b.cy)/(oh/2):1}
    if(e.shiftKey){const m=(hk.length===2)?(Math.abs(sx)>Math.abs(sy)?sx:sy):(hk==='n'||hk==='s'?sy:sx);sx=Math.sign(sx||1)*Math.abs(m);sy=Math.sign(sy||1)*Math.abs(m)}
    if(Math.abs(sx)<.02)sx=.02*Math.sign(sx||1);if(Math.abs(sy)<.02)sy=.02*Math.sign(sy||1);
    const o=e.altKey?{x:b.cx,y:b.cy}:{x:hk.includes('w')?b.x0+b.w:hk.includes('e')?b.x0:b.cx,y:hk.includes('n')?b.y0+b.h:hk.includes('s')?b.y0:b.cy};
    scalePiece(P,orig,o,sx,sy);drag.sc=[sx,sy];drag.fx=o;drag.moved=true;drag.wh=[Math.abs(ow*sx),Math.abs(oh*sy)];app.hint(`幅 ${app.fmtL?app.fmtL(drag.wh[0]):drag.wh[0].toFixed(1)}・高さ ${app.fmtL?app.fmtL(drag.wh[1]):drag.wh[1].toFixed(1)}（横 ${(sx*100).toFixed(1)}%・縦 ${(sy*100).toFixed(1)}%）Shiftで縦横比を保つ・Altで中心から`);render();return}
  if(drag.k==='scl'){const {P,orig,c,o,d0,v0}=drag;let sx,sy;/* イラレと同じ：ふつうは縦横べつべつ、Shiftで縦横比を保つ */if(e.shiftKey)[sx,sy]=sclShift(drag,q);else if(app.opt.sclFree!==false){sx=Math.abs(v0.x)>.3?(q.x-c.x)/v0.x:1;sy=Math.abs(v0.y)>.3?(q.y-c.y)/v0.y:1}else{sx=sy=Math.hypot(q.x-c.x,q.y-c.y)/d0}
    sx=Math.max(.05,Math.min(20,sx));sy=Math.max(.05,Math.min(20,sy));scalePiece(P,orig,o,sx,sy);drag.sx=sx;drag.sy=sy;drag.moved=true;app.hint(`拡大縮小 横 ${(sx*100).toFixed(1)}%・縦 ${(sy*100).toFixed(1)}%（Shiftで縦横比を保つ・Altで離すとコピー・Alt＋クリックで基点${app.opt.scaleSA?'・縫い代も一緒に変える':''}）`);render();return}
  if(drag.k==='move'){let dx=q.x-drag.q0.x,dy=q.y-drag.q0.y;/* イラレと同じ：3px 動くまではドラッグにしない（クリックで少しずれない） */if(!drag.moved&&Math.hypot(dx,dy)<(+app.opt.dragTh||3)*px())return;if(e.shiftKey)[dx,dy]=c45(dx,dy);const dupN=!!e.altKey,AP=app.st.pieces,unG=moveGhost(drag,dx,dy,dupN);try{
    const X0=drag.o.x+dx,Y0=drag.o.y+dy,P=drag.P,R=snapR(),o=app.opt;P.ox=X0;P.oy=Y0;drag.sg=null;drag.eq=null;const exG=new Set(drag.ex?drag.ex.GG.map(z=>z.g):[]);
    /* 近くの「重なる相手」を集める：①つかんだ点とほかのアンカー・中心・線・ガイド ②パーツの角・方眼 */cnGrid=true;if(drag.gp)snapPt({x:drag.gp.x+X0,y:drag.gp.y+Y0},null,exG.size?exG:null,P);if(!drag.hp)magGrid({x:X0,y:Y0});
    /* ③形どうし：パーツ（中の内部線・図形も）といっしょに動く物の辺・アンカーと、ほかのパーツ・内部線・ガイド */jnGo(dx,dy,()=>jMix({PZ:[{Q:P,x:drag.o.x,y:drag.o.y},...(drag.mt||[])],GG:drag.ex?drag.ex.GG:[],L:drag.ex?drag.ex.L:[]},AP));
    /* ④スマートガイド：ほかのパーツの端・中心、等間隔 */if(o.smart!==false&&!drag.hp){const b=G.bbox(G.flat(P.pts)),mv=new Set([P,...(drag.mt||[]).map(m=>m.Q)]);for(const Q of app.st.pieces)if(Q.host&&[...mv].some(M=>M.id===Q.host))mv.add(Q);const th=R,xs=[b.x0,b.cx,b.x0+b.w].map(v=>v+X0),ys=[b.y0,b.cy,b.y0+b.h].map(v=>v+Y0);
      const ex=t=>{for(const a of xs)if(Math.abs(t-a)<R)CN.push({nx:1,ny:0,g:t-a,rk:5,w:.5,sg:{x:t}})},ey=t=>{for(const a of ys)if(Math.abs(t-a)<R)CN.push({nx:0,ny:1,g:t-a,rk:5,w:.5,sg:{y:t}})};
      for(const Q of app.st.pieces){if(mv.has(Q)||Q.hidden||!Q.pts.length)continue;const c=G.bbox(G.flat(Q.pts));for(const v of [c.x0,c.cx,c.x0+c.w])ex(v+Q.ox);for(const v of [c.y0,c.cy,c.y0+c.h])ey(v+Q.oy)}
      if(o.guides!==false)for(const g of app.st.guides||[]){if(g.hidden||exG.has(g))continue;if(g.k==='v')ex(g.pos);if(g.k==='h')ey(g.pos)}
      if(o.smartEq!==false){const OB=app.st.pieces.filter(Q=>!mv.has(Q)&&!Q.hidden).map(Q=>{const c=G.bbox(G.flat(Q.pts));return{x0:c.x0+Q.ox,y0:c.y0+Q.oy,x1:c.x0+c.w+Q.ox,y1:c.y0+c.h+Q.oy}});
        const eq=(hz)=>{const B={x0:b.x0+P.ox,y0:b.y0+P.oy,x1:b.x0+b.w+P.ox,y1:b.y0+b.h+P.oy},a0=hz?'x0':'y0',a1=hz?'x1':'y1',c0=hz?'y0':'x0',c1=hz?'y1':'x1',ov=(A,C)=>A[c0]<C[c1]&&C[c0]<A[c1];
          const row=OB.filter(o=>ov(o,B)).sort((x,y)=>x[a0]-y[a0]);if(!row.length)return null;const L=row.filter(o=>o[a1]<=B[a0]+th).pop(),R=row.find(o=>o[a0]>=B[a1]-th);const gaps=[];
          for(let i=0;i+1<row.length;i++){const g=row[i+1][a0]-row[i][a1];if(g>0)gaps.push({g,A:row[i],C:row[i+1]})}let best=null;const tr=(d,mk)=>{if(Math.abs(d)<th&&(!best||Math.abs(d)<Math.abs(best.d)))best={d,mk}};
          if(L&&R){const g=((R[a0]-L[a1])-(B[a1]-B[a0]))/2;if(g>0)tr(L[a1]+g-B[a0],d=>[[L[a1],B[a0]+d],[B[a1]+d,R[a0]]])}
          for(const G2 of gaps){if(L)tr(L[a1]+G2.g-B[a0],d=>[[G2.A[a1],G2.C[a0]],[L[a1],B[a0]+d]]);if(R)tr(R[a0]-G2.g-B[a1],d=>[[G2.A[a1],G2.C[a0]],[B[a1]+d,R[a0]]])}
          if(!best)return null;const mid=(B[c0]+B[c1])/2;return{d:best.d,seg:best.mk(best.d).map(([u0,u1])=>hz?{x0:u0,x1:u1,y:mid}:{y0:u0,y1:u1,x:mid})}};
        const qx=eq(true),qy=eq(false);if(qx)CN.push({nx:1,ny:0,g:qx.d,rk:7,w:.5,eq:qx.seg});if(qy)CN.push({nx:0,ny:1,g:qy.d,rk:7,w:.5,eq:qy.seg})}}
    /* Shift で向きを決めている時は、その向きの上だけで止まる */let C=CN;if(e.shiftKey){const L=Math.hypot(dx,dy),ux=dx/L,uy=dy/L;C=L<1e-9?[]:jnProj(CN,{x:ux,y:uy},R)}
    const z=magRun(C),H=drag.mg.H;P.ox=X0+z.x;P.oy=Y0+z.y;if(!H.length&&!e.shiftKey){P.ox=fineQ(P.ox);P.oy=fineQ(P.oy)}
    if(H.length){const sg=H.filter(h=>h.sg).map(h=>h.sg),eq2=H.filter(h=>h.eq).flatMap(h=>h.eq);drag.sg=sg.length?sg:null;drag.eq=eq2.length?eq2:null;jnEnd(P.ox-drag.o.x,P.oy-drag.o.y)}
    }finally{unG()}for(const m of drag.mt||[]){m.Q.ox=m.x+(drag.P.ox-drag.o.x);m.Q.oy=m.y+(drag.P.oy-drag.o.y)}if(drag.ex)mixApply(drag.ex,drag.P.ox-drag.o.x,drag.P.oy-drag.o.y);drag.moved=true;render();return}
  if(drag.k==='txscl'){const d=drag,o=d.o,T=d.T;let f=Math.max(.05,Math.hypot(q.x-d.a.x,q.y-d.a.y)/d.d0);f=Math.round(f*1000)/1000;const sc=v=>v==null?v:+(v*f).toFixed(4);
    T.s=sc(o.s||.42);if(o.ld)T.ld=sc(o.ld);if(o.w)T.w=sc(o.w);for(const k of ['li','ri','fi','pb','pa','bs'])if(o[k])T[k]=sc(o[k]);if(o.runs)T.runs=o.runs.map(r=>r.s?{...r,s:sc(r.s)}:r);
    T.x=+(d.a.x-d.off.x+(o.x+d.off.x-d.a.x)*f).toFixed(3);T.y=+(d.a.y-d.off.y+(o.y+d.off.y-d.a.y)*f).toFixed(3);d.moved=true;app.hint(`拡大・縮小 ${(f*100).toFixed(0)}%　${(T.s/PS.text.PT).toFixed(1)} pt`);render();return}
  if(drag.k==='btn'){const r=fineQ;let dx=q.x-drag.q0.x,dy=q.y-drag.q0.y;if(!drag.moved&&Math.hypot(dx,dy)<(+app.opt.dragTh||3)*px())return;let sn=!!drag.cs;E.snapHit=null;E.alignG=null;if(e.shiftKey)[dx,dy]=c45(dx,dy);const B0=drag.B,isS=!!(drag.P&&(drag.P.shapes||[]).includes(B0));if(isS)jnGo(dx,dy,()=>({M:[jSh({...B0,x:drag.o.x,y:drag.o.y},drag.P.ox,drag.P.oy)],sk:new Set([B0])}),e.shiftKey);if(e.shiftKey){const C=drag.cs?[drag.cs]:[...(drag.P?[{x:drag.o.x+drag.P.ox,y:drag.o.y+drag.P.oy}]:[]),drag.q0],a=axPut(axSnap(C,dx,dy,new Set([drag.B]),drag.dup));dx+=a.x;dy+=a.y;sn=true}else if(drag.cs){const c=snapS({x:drag.cs.x+dx,y:drag.cs.y+dy},e,drag.skip);dx=c.x-drag.cs.x;dy=c.y-drag.cs.y}else{/* ボタン・プリント・文字も、中心かつかんだ所がほかの点・パス・整列・ガイドに吸い付く */const C=[drag.q0];if(drag.P)C.unshift({x:drag.o.x+drag.P.ox,y:drag.o.y+drag.P.oy});const bc=pickSegSnap(C.map(c=>({x:c.x+dx,y:c.y+dy})),e,null,isS?B0:null);E.snapHit=bc&&bc.h||null;E.alignG=bc&&bc.g||null;if(bc){const z=soft(bc.x,bc.y);dx+=z.x;dy+=z.y;sn=true}}if(isS)jnEnd(dx,dy);drag.B.x=(sn?v=>Math.round(v*1000)/1000:r)(drag.o.x+dx);drag.B.y=(sn?v=>Math.round(v*1000)/1000:r)(drag.o.y+dy);drag.moved=true;render();return}
  if(drag.k==='cpt'){const P=drag.P,p=P.pts[drag.i];if(!drag.p0)drag.p0={x:p.x+P.ox,y:p.y+P.oy};let s2;if(e.shiftKey){const o=drag.p0,[dx,dy]=c45(q.x-o.x,q.y-o.y),a=axPut(snapEx(drag.mv||(drag.mv=mvOf([p])),()=>axSnap([o],dx,dy)));s2={x:o.x+dx+a.x,y:o.y+dy+a.y}}else s2=snapEx(drag.mv||(drag.mv=mvOf([p])),()=>snapS(q,e,p));s2=local(P,s2);p.x=s2.x;p.y=s2.y;autoAround(P,drag.i);drag.moved=true;render();panelD();return}
  if(drag.k==='cnew'){const p=cdraft&&cdraft.pts[drag.i];if(p){const s2=snapPt(q,e);p.x=s2.x;p.y=s2.y;render()}return}
  if(drag.k==='mix'){let dx=q.x-drag.q0.x,dy=q.y-drag.q0.y;if(!drag.moved&&Math.hypot(dx,dy)<3*px())return;E.snapHit=null;E.alignG=null;if(e.shiftKey)[dx,dy]=c45(dx,dy);
    /* ポイントに吸い付く（イラレのスマートガイドと同じ）：中心の印をつかんだら中心、そうでなければつかんだ所に近い点・中心 */let sn=null;const mixRefs=()=>{if(!drag.refs){const R=[],M=drag.M,b=mixBox();if(b&&b.cx!=null)R.push({x:b.cx,y:b.cy});for(const o of M.L||[])if(o.Q)R.push({x:o.x+o.Q.ox,y:o.y+o.Q.oy});for(const{o}of M.GG||[])if(o.pts)for(const p of o.pts)R.push({x:p.x,y:p.y});for(const z of M.PZ||[])for(const p of z.Q.pts)R.push({x:p.x+z.x,y:p.y+z.y});R.sort((a,b)=>Math.hypot(a.x-drag.q0.x,a.y-drag.q0.y)-Math.hypot(b.x-drag.q0.x,b.y-drag.q0.y));drag.refs=R.slice(0,24)}};const jmk=()=>jMix(drag.M,app.st.pieces);drag.nf=0;/* イラレと同じ：Alt（複製）でも吸い付く。ポイント・パス・スマートガイドのどれかがオンなら吸い付く */if(!e.shiftKey&&(app.opt.snap_pt!==false||app.opt.snap_path!==false||app.opt.smart!==false||app.opt.snap_join!==false)){mixRefs();
      mixApply(drag.M,0,0);if(E.folSync)E.folSync();jnGo(dx,dy,jmk,false,e.altKey);const mvS=e.altKey?null:drag.jn?drag.jn.sk:drag.mvS||(drag.mvS=jmk().sk);for(const c0 of drag.refs){const c={x:c0.x+dx,y:c0.y+dy},sp=snapPt(c,e,mvS);if(sp&&sp.nearPt)drag.nf=1;if(sp&&sp.snapped){const d=Math.hypot(sp.x-c.x,sp.y-c.y);if(!sn||d<sn.d)sn={d,x:sp.x-c.x,y:sp.y-c.y,h:E.snapHit}}}E.snapHit=null;E.alignG=null}
    if(e.shiftKey){mixRefs();const dp=!!e.altKey,M=drag.M;mixApply(M,0,0);if(E.folSync)E.folSync();jnGo(dx,dy,jmk,true,dp);let ex=null;if(!dp){const W=new Set((M.L||[]).map(o=>o.pp));ex=new Set([...(M.PZ||[]).map(z=>z.Q),...(M.GG||[]).map(z=>z.g),...W]);for(const Q of app.st.pieces)for(const L of Q.lines||[])if(W.has(L.a)||W.has(L.b))ex.add(L)}const a=axPut(axSnap(drag.refs,dx,dy,ex,dp));dx=+(dx+a.x).toFixed(4);dy=+(dy+a.y).toFixed(4)}
    const r=e.shiftKey?(v=>v):gridQ;if(sn){E.snapHit=sn.h;const z=soft(sn.x,sn.y);dx+=z.x;dy+=z.y}else{dx=r(dx,drag.nf);dy=r(dy,drag.nf)}jnEnd(dx,dy);mixApply(drag.M,dx,dy);drag.dx=dx;drag.dy=dy;drag.moved=true;render();panelD();return}
  if(drag.k==='pts'){let dx=q.x-drag.q0.x,dy=q.y-drag.q0.y;if(!drag.moved&&Math.hypot(dx,dy)<3*px())return;E.snapHit=null;E.alignG=null;{/* 選んでいる点をつかんで動かすときも吸い付く（イラレと同じ）：つかんだ点に近い点から順に、ほかの点・パス・整列・ガイド・方眼へ */if(!drag.cand){const own=new Map();for(const Q of app.st.pieces){for(const pp of Q.pts)own.set(pp,Q);for(const L of Q.lines||[]){own.set(L.a,Q);own.set(L.b,Q)}for(const S of Q.shapes||[])own.set(S,Q)}for(const g of app.st.guides||[])for(const pp of g.pts||[])own.set(pp,{ox:0,oy:0});drag.cand=drag.L.map(o=>{const Q=own.get(o.pp);return Q?{x:o.x+Q.ox,y:o.y+Q.oy}:null}).filter(Boolean).sort((a,b)=>Math.hypot(a.x-drag.q0.x,a.y-drag.q0.y)-Math.hypot(b.x-drag.q0.x,b.y-drag.q0.y)).slice(0,12);drag.mv=mvOf(drag.L.map(o=>o.pp));drag.jm=jPts(drag.L.map(o=>o.pp),drag.mv)}const jmk=()=>drag.jm;if(e.shiftKey){/* イラレと同じ：Shift で水平・垂直・45° に動かし、その向きの上で吸い付く */[dx,dy]=c45(dx,dy);jnGo(dx,dy,jmk,true);const W=new Set(drag.L.map(o=>o.pp)),ex=new Set(W);for(const Q of app.st.pieces)for(const L of Q.lines||[])if(W.has(L.a)||W.has(L.b))ex.add(L);for(const g of app.st.guides||[])if(g.k==='path'&&(g.pts||[]).some(p=>W.has(p)))ex.add(g);const a=axPut(snapEx(drag.mv,()=>axSnap(drag.cand,dx,dy,ex)));dx+=a.x;dy+=a.y}else{jnGo(dx,dy,jmk);const bc=multiSnap(drag.cand.map(c=>({x:c.x+dx,y:c.y+dy})),drag.mv,e,drag.jm.sk);E.snapHit=bc&&bc.h||null;E.alignG=bc&&bc.g||null;if(bc){const z=soft(bc.x,bc.y);dx+=z.x;dy+=z.y}}jnEnd(dx,dy)}for(const o of drag.L){o.pp.x=o.x+dx;o.pp.y=o.y+dy}drag.moved=true;render();panelD();return}
  if(drag.k==='pt'){const P=drag.P,p=P.pts[drag.i];if(!drag.moved&&Math.hypot(q.x-(drag.q0||q).x,q.y-(drag.q0||q).y)<2*px())return;if(!drag.path0){drag.path0=G.flat(P.pts,P.open).map(o=>({x:o.x,y:o.y}));drag.p0={x:p.x,y:p.y}}
    /* イラレと同じ：Shift で元の位置から45°きざみ。そうでなければ、動いている自分の辺（左右対称でいっしょに動く点の辺も）は外して、ほかの点・パス・整列・ガイドに吸い付く */const shPt=()=>{const o={x:drag.p0.x+P.ox,y:drag.p0.y+P.oy},[dx,dy]=c45(q.x-o.x,q.y-o.y),a=axPut(snapEx(drag.mv||(drag.mv=mvOf([p])),()=>axSnap([o],dx,dy)));return{x:o.x+dx+a.x,y:o.y+dy+a.y}};/* 元のパスの上をなぞる間は線の上にとどまり、横に少し引っぱると離れる */const sl=app.opt.aSlide!==false&&!e.altKey&&!e.shiftKey?slideAt(drag.path0,local(P,q),P.open||G.isLine(P)):null;if(sl&&sl.d>1e-9&&sl.d<snapR()){const l=local(P,q),c={nx:(sl.x-l.x)/sl.d,ny:(sl.y-l.y)/sl.d,g:sl.d,rk:2,w:1,cv:true,hit:{x:sl.x+P.ox,y:sl.y+P.oy,label:'パス上'}};CN.push(c);const D=drag.mg;if(D&&!D.sl){D.sl=1;D.H=[{...c,c:c.nx*q.x+c.ny*q.y+c.g}]}}
    let s=e.shiftKey?shPt():snapEx(drag.mv||(drag.mv=mvOf([p])),()=>snapS(q,e,p));s=local(P,s);p.x=s.x;p.y=s.y;drag.moved=true;render();panelD();return}
  if(drag.k==='hd'){if(!drag.moved&&drag.q0&&Math.hypot(q.x-drag.q0.x,q.y-drag.q0.y)<3*px())return;const P=drag.P,p=P.pts[drag.i],l=local(P,hdSnap(drag,P,p,q,e)),o=drag.hk==='hi'?'ho':'hi';if(drag.cor==null){drag.cor=!linkedH(P,drag.i);drag.o0=p[o]?{...p[o]}:null}delete p.auto;p[drag.hk]={x:l.x-p.x,y:l.y-p.y};
    /* イラレと同じ：なめらかな点は反対側も一直線のまま動く。角の点は動かした側だけ。なめらかな点も ⌥ を押すと角になり、反対側は元のまま */if(e.altKey&&!drag.cor){drag.cor=true;if(drag.o0)p[o]={...drag.o0}}if(drag.cor){p.smooth=false;delete p.sym}else if(p.smooth&&p[o]){/* 曲線ペン・「等長ハンドル」：反対側も同じ長さで一緒に動く（左右対称） */const L=(app.tool==='curve'||app.opt.hdSym||p.sym)?Math.hypot(p[drag.hk].x,p[drag.hk].y):Math.hypot(p[o].x,p[o].y),d=Math.hypot(p[drag.hk].x,p[drag.hk].y)||1;p[o]={x:-p[drag.hk].x/d*L,y:-p[drag.hk].y/d*L}}drag.moved=true;render();return}
  if(drag.k==='penho'){const A=drag.A,dx=q.x-A.x,dy=q.y-A.y;if(Math.hypot(dx,dy)>3*px()){A.ho={x:dx,y:dy};A.smooth=false}render();return}
  /* イラレと同じ：ペンでドラッグ中に Space を押している間は、置いているアンカーごと動かす（離すとまたハンドルを引ける） */
  if(drag.k==='pen'&&space){E.spaceUsed=true;const A=drag.A;if(drag.lq){A.x+=q.x-drag.lq.x;A.y+=q.y-drag.lq.y}drag.lq={x:q.x,y:q.y};drag.sp=1;app.hint('Space：アンカーの位置を動かしています');render();return}
  if(drag.k==='pen'){if(drag.sp&&drag.A.ho){/* Space を離した瞬間：今のハンドルの先を基準にし直す */drag.sp=0;const A=drag.A;A.x=q.x-A.ho.x;A.y=q.y-A.ho.y}drag.lq={x:q.x,y:q.y}}
  if(drag.k==='pen'||drag.k==='penclose'){const A=drag.k==='pen'?drag.A:pen.pts[0];const dx=q.x-(drag.k==='pen'?A.x:drag.a.x),dy=q.y-(drag.k==='pen'?A.y:drag.a.y);
    if(Math.hypot(dx,dy)>3*px()){if(drag.k==='pen'&&e.altKey){/* イラレと同じ：⌥を押すとハンドルが折れて、次に向かう側だけ動く */if(!drag.brk){drag.brk=1;drag.hi0=A.hi?{...A.hi}:null}A.ho={x:dx,y:dy};if(drag.hi0)A.hi=drag.hi0;else delete A.hi;A.smooth=false;app.hint('⌥：ハンドルを折る（次の線の向きだけ変わる）')}else if(drag.k==='pen'){A.ho={x:dx,y:dy};A.hi={x:-dx,y:-dy};A.smooth=true}else{A.hi={x:-dx,y:-dy};if(A.ho)A.ho={x:dx,y:dy};else A.ho={x:dx,y:dy};A.smooth=true}drag.curved=true}render();return}
  if(drag.k==='shape'){const b=snapPt(q,e);pre.r=rectFrom(pre.a,b,e);render();return}
  if(drag.k==='zoom'){pre.r={x:Math.min(pre.a.x,q.x),y:Math.min(pre.a.y,q.y),w:Math.abs(q.x-pre.a.x),h:Math.abs(q.y-pre.a.y)};render();return}
  if(drag.k==='line'){let b=snapPt(q,e);if(e.shiftKey)b=con45(pre.a,b);pre.b=b;render()}
}
function up(e){
  const d=drag;drag=null;E.snapHit=null;if(!d){if(PS.draft&&PS.draft.up(e,toSvg(e)))return;return}
  if(d.k==='penmv'||d.k==='penhd'){render();return}
  if(d.moved&&LDUP.includes(d.k)&&e.type!=='pointercancel'){const q=toSvg(e);liveDup(d,e.altKey&&(d.dup||Math.hypot(q.x-d.q0.x,q.y-d.q0.y)>=3*px()))}
  if(up2(e,d))return;
  if(d.k==='refl'){const a=pre.a,b=pre.b;pre=null;const T=d.T;if(Math.hypot(b.x-a.x,b.y-a.y)<4*px()){if(d.alt0){if(app.sel.p!==T.id)app.select({type:'piece',p:T.id});E.pivot={x:a.x,y:a.y};render();app.tfDlg('reflect');return}if(!d.onP){render();return}if(app.sel.p!==T.id)app.select({type:'piece',p:T.id});app.run(d.sh?'flipv':'mirror');app.lastTf={k:'reflect',v:{ax:d.sh?90:0},dup:false,piv:null};app.hint(d.sh?'上下に反転しました（Shiftなしで左右・ドラッグで軸を指定）':'左右に反転しました（Shift＋クリックで上下・ドラッグで軸を指定）');return}
    d.copy=e.altKey;app.reflectAxis(T,a,b,!!d.copy);app.lastTf={k:'reflect',v:{ax:Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI-90},dup:!!d.copy,piv:{x:a.x,y:a.y}};app.hint(d.copy?'軸で反転してコピーしました':'引いた軸で反転しました');render();return}
  if(d.k==='txend'){if(e.type==='pointercancel')return;const ed=document.getElementById('memoEd');if(ed&&ed._fin)ed._fin(true);txEndHint();return}
  if(d.k==='txnew'){const NT=d.NT,b=pre&&pre.b||d.q0;pre=null;const W=Math.abs(b.x-d.q0.x);if(W>4*px()){NT.x=+Math.min(b.x,d.q0.x).toFixed(2);NT.y=+(Math.min(b.y,d.q0.y)+(NT.s||.42)).toFixed(2);NT.w=+W.toFixed(2)}memoEdit(NT,true);return}
  if(d.k==='ntdrag'){if(d.moved)app.commit(d.snap,true);render();return}
  if(d.k==='sewdrag'){pre=null;const P=d.P,r0=d.r0,r1=d.r1;const far=r1&&Math.hypot(r1.x-r0.x,r1.y-r0.y)>6*px();if(!far){app.sewClick(d.side,d.shift);render();return}
    /* ドラッグした範囲：始まりと終わりにアンカーを足して、その間を縫う辺にする（同じ辺の中でも、辺をまたいでも OK） */let side=null;app.apply(()=>{const pos=r=>{const n=P.pts.length;let e=r.e,t=r.t;if(t<.02)return P.pts[e].id;if(t>.98)return P.pts[(e+1)%n].id;return G.splitAt(P,e,t).id};
      const k0=r0.e+r0.t,k1=r1.e+r1.t;let A,B;if(r0.e===r1.e){const [ta,tb]=r0.t<r1.t?[r0,r1]:[r1,r0];const idB=pos(tb);const idA=pos(tb.t<=.98&&tb.t>=.02?{e:ta.e,t:ta.t/tb.t}:ta);A=idA;B=idB}else{const [fa,fb]=k0<k1?[r0,r1]:[r1,r0];const idB=pos(fb);const idA=pos(fa);A=idA;B=idB}
      if(A===B)return false;side={p:P.id,from:A,to:B};return true});if(side){app.sewClick(side,d.shift);app.hint('部分縫い：相手の辺もドラッグかクリック')}render();return}
  /* イラレと同じ：動かしただけでは持ち主（パーツ）は変わらない。変えたい時はレイヤーパネルで行をパーツへドラッグ */if(app.opt.lineRehost&&d.k==='lmove'&&(d.moved||d.dup)&&d.P&&d.grp)rehostLines(d.P,d.grp);
  if(d.k==='gpt'||d.k==='gseg'){if(d.moved)app.commit(d.snap,false);else render();return}
  if(d.k==='lmove'||d.k==='lend'){if(d.moved||d.dup){app.commit(d.snap,true);const D=dragDelta(d);if(D)app.lastTf={k:'move',dx:D[0],dy:D[1],dup:!!d.dup}}return}
  if(d.k==='lcw'){if(d.moved&&d.t>.05){app.commit(d.snap,true);app.select({type:'point',p:d.P.id,i:d.i})}else{d.P.pts=JSON.parse(d.orig);render()}return}
  if(d.k==='slashamt'){if(d.moved&&pre&&pre.k==='slash'&&pre.amt>0.05)slashApply();return}
  if(d.k==='marq'){const r=pre&&pre.r;pre=null;if(!d.moved||!r){render();return}const tool=app.tool,inR=(x,y)=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h;
    if(['direct','curve','aconv','adel'].includes(tool)){/* 範囲内のアンカーをまとめて選ぶ */const L=d.add&&app.sel.type==='point'?[{p:app.sel.p,i:app.sel.i},...(app.sel.more||[])]:[];/* イラレと同じ：Shift＋ドラッグは範囲内の点の選択を反転（選んでいた点は外れる） */for(const P of app.st.pieces){if(P.hidden||P.locked)continue;P.pts.forEach((p,i)=>{if(!inR(p.x+P.ox,p.y+P.oy))return;const k=L.findIndex(m=>m.p===P.id&&m.i===i);if(k<0)L.push({p:P.id,i});else if(d.add)L.splice(k,1)})}
      /* 内部線の端点と内部の図形も範囲に入ったものをいっしょに選ぶ（まとめて動かせる） */const X=d.add?[...(app.sel.xtra||[])]:[];for(const P of app.st.pieces){if(P.hidden||P.locked)continue;for(const l of P.lines||[]){if(l.hidden||l.locked)continue;for(const k of ['a','b'])if(inR(l[k].x+P.ox,l[k].y+P.oy)&&!X.some(m=>m.l===l.id&&m.e===k))X.push({p:P.id,l:l.id,e:k})}for(const S of P.shapes||[]){if(S.hidden||S.locked)continue;if(inR(S.x+P.ox,S.y+P.oy)&&inR(S.x+S.w+P.ox,S.y+S.h+P.oy)&&!X.some(m=>m.s===S.id))X.push({p:P.id,s:S.id})}}
      /* ガイドも種類に関係なく範囲で選ぶ（イラレと同じ。つかむと点といっしょに動く）。パスのガイドは、パーツと同じく範囲に入ったアンカーだけ（アンカーが無ければ、かかった辺だけ）を選ぶ */const GQ=d.add?gqGet():{a:[],e:[]},GX=d.add?[...(app.sel.gx||[]),...(app.sel.type==='guide'?[app.sel.g,...(app.sel.more||[])]:[])]:[];if(!app.opt.glock&&app.opt.guides!==false)for(const g of app.st.guides||[]){if(g.hidden||g.locked)continue;if(!guideInRect(g,r))continue;const k=GX.indexOf(g.id);if(g.k==='path'&&g.pts&&g.pts.length>1){const I=g.pts.map((p,i)=>inR(p.x,p.y)?i:-1).filter(i=>i>=0),t=I.length?'a':'e',J=I.length?I:[...Array(g.closed?g.pts.length:g.pts.length-1).keys()].filter(i=>hitsRect({pts:[g.pts[i],g.pts[(i+1)%g.pts.length]],ox:0,oy:0,open:true},r)),had=gqHas(GQ,g.id);if(k>=0&&!had)continue;for(const i of J){const j=GQ[t].findIndex(m=>m.g===g.id&&m.i===i);if(j<0)GQ[t].push({g:g.id,i});else GQ[t].splice(j,1)}const now=gqHas(GQ,g.id);if(now&&k<0)GX.push(g.id);else if(!now&&k>=0)GX.splice(k,1);continue}if(k<0)GX.push(g.id);else if(d.add)GX.splice(k,1)}const gqo=GQ.a.length||GQ.e.length?{gq:GQ}:{},gxo=GX.length?{gx:GX,...gqo}:{};
      if(L.length)app.select({type:'point',p:L[0].p,i:L[0].i,more:L.slice(1),xtra:X,...gxo});else if(X.length){const f=X.find(m=>m.l)||X[0];app.select(f.l?{type:'line',p:f.p,l:f.l,xtra:X,...gxo}:{type:'ishape',p:f.p,s:f.s,xtra:X,...gxo})}else if(GX.length)app.select({type:'guide',g:GX[0],more:GX.slice(1),...gqo});else app.select({type:null});if(X.length)app.hint(`点 ${L.length}・内部線の端 ${X.filter(m=>m.l).length}・図形 ${X.filter(m=>m.s).length} を選択（つかんでまとめて移動）`)}
    else if(tool==='select'){/* イラレと同じ：範囲にかかったものを種類に関係なく全部選ぶ（パーツ・内部線・内部図形・ガイド） */const M0=d.add?mixGet():{P:[],K:[],D:[],T:[]},L=[...M0.P],K=[...M0.K],D=[...M0.D],TT=[...M0.T],st=app.st;
      const OFF=new Set(),LYS=st.layers||[],lyOff=id=>{const Ly=LYS.find(x=>x.id===id);return !!Ly&&(Ly.hidden||Ly.locked||Ly.template)};
      for(const P of st.pieces){if(P.hidden||P.locked||lyOff(P.lyr))continue;if(hitsRect({...P,lines:[]},r)){const k=L.indexOf(P.id);if(k<0)L.push(P.id);else if(d.add){L.splice(k,1);OFF.add(P.id)}}}
      for(const P of st.pieces){if(P.hidden&&!(P.lines||[]).length||OFF.has(P.id))continue;const pin=L.includes(P.id);for(const l of P.lines||[]){if(l.hidden||l.locked)continue;const ly=l.lyr&&LYS.some(x=>x.id===l.lyr)?l.lyr:P.lyr;if(lyOff(ly))continue;if(pin&&ly===P.lyr)continue;if(P.hidden&&ly===P.lyr)continue;if(P.locked&&ly===P.lyr)continue;const a={x:l.a.x+P.ox,y:l.a.y+P.oy},b={x:l.b.x+P.ox,y:l.b.y+P.oy};if(hitsRect({pts:[G.P(a.x,a.y),G.P(b.x,b.y)],ox:0,oy:0,open:true,lines:[]},r)){const k=K.findIndex(k=>k.t==='line'&&k.id===l.id);if(k<0)K.push({p:P.id,t:'line',id:l.id});else if(d.add)K.splice(k,1)}}
        for(const S2 of P.shapes||[]){if(S2.hidden||S2.locked||pin||P.hidden||P.locked)continue;if(hitsRect({pts:shPoly(S2,P.ox,P.oy),ox:0,oy:0,hollow:true},r)&&!K.some(k=>k.id===S2.id))K.push({p:P.id,t:'shape',id:S2.id})}}
      if(!app.opt.glock&&app.opt.guides!==false)for(const g of st.guides||[]){if(g.hidden||g.locked)continue;const gl=PS.gLy?PS.gLy(g):g.lyr;if(lyOff(gl))continue;if(guideInRect(g,r)){const k=D.indexOf(g.id);if(k<0)D.push(g.id);else if(d.add)D.splice(k,1)}}
      if(!app.opt.txtHide)for(const T of st.texts||[]){if(T.hidden||T.locked||lyOff(T.lyr)||T.p&&(pc(T.p)||{}).hidden)continue;const b=PS.text.bb(T);if(!b||b.x1<r.x||b.x0>r.x+r.w||b.y1<r.y||b.y0>r.y+r.h)continue;const k=TT.indexOf(T.id);if(k<0)TT.push(T.id);else if(d.add)TT.splice(k,1)}
      app.select(mixMake({P:L,K,D,T:TT}));if(K.length||D.length)app.hint(`パーツ ${L.length}・内部線 ${K.length}・ガイド ${D.length}${TT.length?`・文字 ${TT.length}`:''} を選択（一緒に動きます）`)}
    render();return}
  if(d.k==='bend'){if(d.moved)app.commit(d.snap,true);else if(d.onClick)d.onClick();return}
  if(d.k==='pull'){if(d.moved)app.commit(d.snap,true);else if(d.onClick)d.onClick();return}
  /* ハンドルの先：⌥クリック（アンカーポイントツールはクリック）で片方だけ消す。点の上まで戻して離しても消える */
  if(d.k==='hd'&&!d.moved){if(d.del&&e.type!=='pointercancel')E.delHandle(d.P,d.i,d.hk);return}
  if(d.k==='hd'){const p=d.P.pts[d.i],z=k=>p[k]&&Math.hypot(p[k].x,p[k].y)<4*px();if(z(d.hk)){const o=d.hk==='hi'?'ho':'hi';if(z(o))delete p[o];delete p[d.hk];delete p.sym;p.smooth=false;app.hint('ハンドルを消しました')}}
  if(d.k==='pan'&&d.right&&!d.moved&&E.onContext){const h=d.ctx||{},el=h.il||h.pc||h.eh||h.pt,q=toSvg(e);let ex=null;
    if(h.tx){app.select({type:'text',t:h.tx.dataset.t});E.onContext(e,null,null,null,{tx:h.tx.dataset.t});return}
    /* 地の目の線の上の右クリック：地の目のメニュー */if(!h.il&&!h.pt&&!h.hd&&!(h.sm&&['esew','sew','msew'].includes(app.tool))){const GP=PS.marks&&PS.marks.grainHit(q);if(GP){E.onContext(e,GP.id,null,null,{gn:1});return}}
    /* 縫い合わせ編集（と縫製ツール）：縫い線の上の右クリックは縫製のメニュー */if(h.sm&&['esew','sew','msew'].includes(app.tool)&&PS.seamMenu){app.select({type:'seam',s:h.sm.dataset.s});PS.seamMenu(h.sm.dataset.s,e.clientX,e.clientY);return}
    /* イラレと同じ：A（ダイレクト選択）でアンカーを右クリック → そのアンカーだけのメニュー（パーツ全体ではない） */if(h.hd){/* ハンドルの先を右クリック：片方だけ消すメニュー */const P=pc(h.hd.dataset.p),i=+h.hd.dataset.i,S=app.sel;if(P&&P.pts[i]){if(!(S.type==='point'&&S.p===P.id&&S.i===i))app.select({type:'point',p:P.id,i});render();E.onContext(e,P.id,null,null,{pt:i,hd:h.hd.dataset.h});return}}
    if(!h.il&&['direct','curve','aadd','adel','aconv','pen'].includes(app.tool)){const na=h.pt&&h.pt.dataset.p?{P:pc(h.pt.dataset.p),i:+h.pt.dataset.i}:nearAnchor(q,8);if(na&&na.P&&!na.P.hidden){const S=app.sel,inS=S.type==='point'&&((S.p===na.P.id&&S.i===na.i)||(S.more||[]).some(m=>m.p===na.P.id&&m.i===na.i));if(!inS)app.select({type:'point',p:na.P.id,i:na.i});render();E.onContext(e,na.P.id,null,null,{pt:na.i});return}}
    /* ガイドのアンカー・辺を A で右クリック：そのアンカー・辺だけを選んでメニュー */if(!app.opt.glock&&['direct','select'].includes(app.tool)){const na=app.tool==='direct'?nearOtherAnchor(q,8):null,gA=na&&na.k==='gpt'?na.g:null,g=gA||(h.gl&&(app.st.guides||[]).find(x=>x.id===h.gl.dataset.g));if(g){const px0={q};if(g.k==='path'&&g.pts&&g.pts.length>1){if(gA)px0.ga=na.i;else px0.ge=gEdge(g,q);if(app.tool==='direct'){const t=gA?'a':'e',i=gA?na.i:px0.ge;if(!gqGet()[t].some(m=>m.g===g.id&&m.i===i))gPick(g,t,i,false);render()}}E.onContext(e,null,g.id,null,px0);return}}
    /* 縫い代の線の上の右クリック：その辺の縫い代のメニュー */if(!h.il&&!h.gl&&!h.pt){const sh=saHit(q);if(sh){E.onContext(e,sh.P.id,null,sh.i,{sa:1,t:.5,q});return}}
    if(h.il){const P=pc(h.il.dataset.p),L=P&&(P.lines||[]).find(x=>x.id===h.il.dataset.l);if(L){const l=local(P,q),dx=L.b.x-L.a.x,dy=L.b.y-L.a.y,t=Math.max(.02,Math.min(.98,((l.x-L.a.x)*dx+(l.y-L.a.y)*dy)/((dx*dx+dy*dy)||1)));ex={il:L.id,t}}}
    else if(h.eh){const P=pc(h.eh.dataset.p);if(P)ex={t:edgeT(P,+h.eh.dataset.e,local(P,q)),q}}
    let ei=h.eh&&!h.il?+h.eh.dataset.e:null,pid=el?el.dataset.p:null;
    /* 縫い合わせ済みの辺（縫い目の線が上にある）でも、近くの辺を探して辺のメニューを出す */
    if(ei==null&&!h.il&&!h.gl){const u=px();let bd=8*u,bP=null,bi=-1;for(const Q of app.st.pieces){if(Q.hidden)continue;const l=local(Q,q),ne=G.nearestAnchorEdge(Q,l.x,l.y);if(ne&&ne.d<bd){bd=ne.d;bP=Q;bi=ne.e}}if(bP){pid=bP.id;ei=bi;ex={t:edgeT(bP,bi,local(bP,q)),q}}}
    E.onContext(e,pid,h.gl?h.gl.dataset.g:null,ei,ex);return}
  if(d.k==='org'){const g=pre;pre=null;const v=E.view,R=18*px();if(g&&(g.x>v.x+R||g.y>v.y+R))app.apply(()=>{(app.st.doc||(app.st.doc={})).org={x:+g.x.toFixed(2),y:+g.y.toFixed(2)};return true});render();return}
  if(d.k==='newguide'){const g=pre;pre=null;const q=toSvg(e),v=E.view,R=18*px();const inside=g.dir==='h'?q.y>v.y+R:q.x>v.x+R;if(inside)app.apply(()=>{const G2={id:G.uid('gd'),k:g.dir,pos:+g.pos.toFixed(1),lyr:PS.lyActive&&PS.lyActive()||undefined};(app.st.guides||(app.st.guides=[])).push(G2);app.select({type:'guide',g:G2.id});return true});render();return}
  if(d.k==='guide'||d.k==='seg'){if(d.moved||d.dup){app.commit(d.snap,true);const D=dragDelta(d);if(D)app.lastTf={k:'move',dx:D[0],dy:D[1],dup:!!d.dup}}return}
  if(d.k==='mix'&&!d.moved&&d.shOff){const M0=mixGet();app.select(mixMake({P:M0.P.filter(x=>x!==d.shOff.P),K:M0.K,D:M0.D.filter(x=>x!==d.shOff.D),T:M0.T}));render();return}
  if(d.k==='mix'){if(d.moved){if(e.altKey){const n=mixDup(d.M,app.sel);app.sel=mixMake({P:n.nP,K:n.nK,D:n.nD,T:n.nT})}app.commit(d.snap,true);app.lastTf={k:'move',dx:d.dx||0,dy:d.dy||0,dup:!!e.altKey}}return}
  if(d.k==='sadrag'){if(d.moved)app.commit(d.snap,true);else E.saEdge(d.P,d.i);return}
  if(d.k==='xrot'||d.k==='xscl'||d.k==='xbb'){if(d.k==='xbb'&&!d.moved)return;if(d.moved){if(e.altKey&&d.k!=='xbb'&&!d.bb){/* Alt：変形したコピーを作り、元はそのまま */const snapNow=JSON.stringify(app.st);const s0=app.sel;const nP=[],nK=[],nD=[];for(const{Q,orig}of d.O.P){const C=app.clonePiece(Q,0,0);app.st.pieces.splice(app.st.pieces.indexOf(Q)+1,0,C);if(E.folDup)E.folDup(Q,C);nP.push(C.id);Object.assign(Q,JSON.parse(JSON.stringify(orig)))}for(const{Q,it,o,t}of d.O.K){const c2=JSON.parse(JSON.stringify(it));c2.id=G.uid(t==='line'?'l':'sh');(t==='line'?Q.lines:Q.shapes).push(c2);nK.push({p:Q.id,t,id:c2.id});for(const k in it)delete it[k];Object.assign(it,o)}for(const{g,o}of d.O.D){const c2=JSON.parse(JSON.stringify(g));c2.id=G.uid('gd');app.st.guides.push(c2);nD.push(c2.id);for(const k in g)delete g[k];Object.assign(g,o)}const nT=[];for(const{T,o}of d.O.T||[]){const c2=JSON.parse(JSON.stringify(T));c2.id=G.uid('tx');delete c2.auto;app.st.texts.push(c2);nT.push(c2.id);for(const k in T)delete T[k];Object.assign(T,o)}app.sel=mixMake({P:nP,K:nK,D:nD,T:nT})}app.commit(d.snap,true);{const cp=!!(e.altKey&&d.k!=='xbb'&&!d.bb);app.lastTf=d.k==='xrot'?{k:'rotate',v:{a:-d.deg},dup:cp,piv:{x:d.c.x,y:d.c.y}}:{k:'scale',v:{sx:d.sc[0]*100,sy:d.sc[1]*100},dup:cp,piv:{x:(d.fx||d.c).x,y:(d.fx||d.c).y}}}}else if(!d.bb){E.pivot=toSvg(e);app.hint('基準点を決めました。ドラッグで変形（Shiftで45°／縦横比を保つ・Altでコピー）');render()}return}
  if(d.k==='rot'){if(d.moved){const cp=e.altKey;if(cp){/* イラレと同じ：Option を押して離すと回転したコピー（元はそのまま） */const Q=app.clonePiece(d.P,0,0);app.st.pieces.splice(app.st.pieces.indexOf(d.P)+1,0,Q);if(E.folDup)E.folDup(d.P,Q);Object.assign(d.P,JSON.parse(JSON.stringify(d.orig)));app.sel={type:'piece',p:Q.id}}app.commit(d.snap,true);app.lastTf={k:'rotate',v:{a:-d.deg},dup:!!cp,piv:E.pivot?{x:E.pivot.x,y:E.pivot.y}:{x:d.c.x,y:d.c.y}};app.hint(`${(-d.deg).toFixed(1)}° 回転しました`)}else{E.pivot=toSvg(e);if(e.altKey||d.alt0){/* イラレと同じ：Option＋クリックで基準点を決めて数値で回転 */render();app.tfDlg&&app.tfDlg('rotate');return}app.hint('中心を決めました。ドラッグで回転（Shiftで45°・Optionでコピー・Option＋クリックで数値）');render()}return}
  let exN=null;if(d.k==='move'&&d.moved&&e.altKey&&d.ex){exN=mixDup(d.ex,app.sel)}
  if(d.k==='move'&&d.moved&&e.altKey){/* 複製：動かした物はコピーとして残し、元は元の位置へ */const movers=[{Q:d.P,x:d.o.x,y:d.o.y},...(d.mt||[])],nw=[],gmap={};
    for(const m of movers){const C=app.clonePiece(m.Q,0,0);if(m.Q.grp){C.grp=gmap[m.Q.grp]||(gmap[m.Q.grp]=G.uid('gp'));const gn=app.st.grpNames;if(gn&&gn[m.Q.grp])gn[C.grp]=gn[m.Q.grp]}app.st.pieces.splice(app.st.pieces.indexOf(m.Q)+1,0,C);if(E.folDup)E.folDup(m.Q,C);nw.push(C);m.Q.ox=m.x;m.Q.oy=m.y}
    app.sel=exN?mixMake({P:nw.map(c=>c.id),K:exN.nK,D:exN.nD}):{type:'piece',p:nw[0].id,multi:nw.slice(1).map(c=>c.id)};app.commit(d.snap,true);app.lastTf={k:'move',dx:nw[0].ox-d.o.x,dy:nw[0].oy-d.o.y,dup:true};return}
  if(d.k==='move'&&(d.moved||d.dup)){app.commit(d.snap,d.dup);const NP=app.sel.type==='piece'&&pc(app.sel.p);const M=d.dup?NP:d.P;if(M)app.lastTf={k:'move',dx:M.ox-d.o.x,dy:M.oy-d.o.y,dup:!!d.dup}}
  if((d.k==='bbs'||d.k==='scl')&&d.moved){const P=d.P,O=d.orig;let cp=false,f,piv;
    if(d.k==='scl'){f=[d.sx,d.sy];piv={x:d.c.x,y:d.c.y};if(e.altKey){/* イラレと同じ：⌥ を押して離すと、大きさを変えたコピー（元はそのまま） */cp=true;const Q=app.clonePiece(P,0,0);app.st.pieces.splice(app.st.pieces.indexOf(P)+1,0,Q);if(E.folDup)E.folDup(P,Q);for(const k in P)delete P[k];Object.assign(P,JSON.parse(JSON.stringify(O)));app.sel={type:'piece',p:Q.id}}}
    else{f=d.sc;piv={x:d.fx.x+O.ox,y:d.fx.y+O.oy}}
    app.commit(d.snap,cp);app.lastTf={k:'scale',v:{sx:f[0]*100,sy:f[1]*100},dup:cp,piv};app.hint()}
  if(d.k==='scl'&&!d.moved){const P=d.P;app.dialog('拡大縮小',[['sx','横 (%)',100],['sy','縦 (%)',100]],v=>{const b=G.bbox(G.flat(P.pts));app.apply(()=>{scalePiece(P,JSON.parse(JSON.stringify(P)),{x:b.cx,y:b.cy},v.sx/100,v.sy/100);return true})},{mem:'sclTool'})}
  if(d.k==='pts'&&d.vEdge&&!d.moved){const P=d.pick&&pc(d.pick);if(P)app.select({type:'piece',p:P.id,multi:P.grp&&app.grpMembers?app.grpMembers(P).filter(id=>id!==P.id):[]});render();return}
  if(d.k==='pts'&&!d.moved&&d.one){app.select({type:'edge',...d.one});render();return}
  if(d.k==='pts'&&!d.moved&&d.gOne){gPick(d.gOne.g,d.gOne.t,d.gOne.i,false);render();return}
  if(d.k==='pts'&&!d.moved&&d.shPt){const S=app.sel,L=[{p:S.p,i:S.i},...(S.more||[])].filter(m=>!(m.p===d.shPt.p&&m.i===d.shPt.i));app.select(L.length?{type:'point',p:L[0].p,i:L[0].i,more:L.slice(1),xtra:S.xtra}:{type:null});render();return}
  if((d.k==='pt'||d.k==='pts'||d.k==='hd'||d.k==='cpt')&&d.moved)app.commit(d.snap,true);
  if(d.k==='penclose'){closePen();return}
  if(d.k==='shape'&&pre.ish){const r=pre.r,tool=pre.ish;pre=null;const add=(x,y,w,h)=>{const c={x:x+w/2,y:y+h/2},hc=pieceAt(c),P0=hc,P=P0&&!G.isLine(P0)?P0:null;/* パーツの中なら、そのパーツの内部の形。外なら布にならない線のオブジェクト */if(!P){/* パーツがなくても内部線（布にならない線のオブジェクト）として描ける */const k=tool==='irect'?'rect':tool==='iell'?'ell':'poly';let pts;if(k==='rect')pts=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]].map(([a,b])=>G.P(a,b));else{const n=k==='ell'?8:(app.opt.polyN||6);pts=[];for(let i=0;i<n;i++){const an=-Math.PI/2+i*2*Math.PI/n;const q=G.P(c.x+w/2*Math.cos(an),c.y+h/2*Math.sin(an));if(k==='ell')q.auto=true;pts.push(q)}if(k==='ell')pts.forEach((q,i)=>autoH(pts,i,true))}app.apply(()=>{const O=PS.newPiece(k==='rect'?'内部の長方形':k==='ell'?'内部の楕円':'内部の多角形',[],{kind:'line',open:false,fabric:null,color:'none'});delete O.lines;O.pts=pts;O.open=false;app.st.pieces.push(O);app.select({type:'piece',p:O.id});return true});return}
      app.apply(()=>{const Sh={id:G.uid('is'),k:tool==='irect'?'rect':tool==='iell'?'ell':'poly',x:+(x-P.ox).toFixed(2),y:+(y-P.oy).toFixed(2),w:+w.toFixed(2),h:+h.toFixed(2)};if(Sh.k==='poly')Sh.n=app.opt.polyN||6;(P.shapes||(P.shapes=[])).push(Sh);app.select({type:'ishape',p:P.id,s:Sh.id});return true})};
    if(r.w<1&&r.h<1){app.dialog(tool==='irect'?'内部の長方形':tool==='iell'?'内部の楕円':'内部の多角形',[['w','幅 (cm)',10],['h','高さ (cm)',tool==='irect'?12:10]],v=>add(r.x-v.w/2,r.y-v.h/2,+v.w,+v.h),{mem:'ishape.'+tool});render();return}
    add(r.x,r.y,r.w,r.h);render();return}
  if(d.k==='shape'){const r=pre.r,kind=pre.k,cen=e.altKey;/* ⌥クリック：クリックした所が中心（イラレと同じ） */pre=null;if(r.w<1&&r.h<1){app.dialog(kind==='rect'?'長方形':'楕円',[['w','幅 (cm)',40],['h','高さ (cm)',60]],v=>E.makeShape(kind==='rect'?'rect':'ellipse',r.x-(cen?v.w/2:0),r.y-(cen?v.h/2:0),v.w,v.h),{mem:'shape.'+kind});render();return}
    if(r.w>=1&&r.h>=1)E.makeShape(kind==='rect'?'rect':'ellipse',r.x,r.y,r.w,r.h);render()}
  if(d.k==='zoom'){const r=pre.r;pre=d.pre0||null;if(r.w<2){E.zoom(1/1.6,{x:r.x,y:r.y});return}const k=r.w/E.view.w;E.view={x:r.x,y:r.y,w:r.w,h:r.h};render()}
  if(d.k==='line'&&pre.tool==='iline'){
    /* 内部線＝イラレの普通のパス。パーツ（布）にはならない線として、それ自体がひとつのオブジェクトになる */
    if(Math.hypot(pre.b.x-pre.a.x,pre.b.y-pre.a.y)<.5&&!pre.obj){pre.click=true;app.hint('線：終わりをクリック（Shiftで45°・Escでやめる）');render();return}
    const r2=v=>+v.toFixed(2),A0={x:r2(pre.a.x),y:r2(pre.a.y)},B0={x:r2(pre.b.x),y:r2(pre.b.y)},objId=pre.obj,viaClick=pre.viaClick;let start=pre.start||A0;pre=null;
    const O0=objId&&pc(objId),closeIt=O0&&O0.pts.length>=2&&Math.hypot(B0.x-start.x-0,B0.y-start.y)<8*px();let oid=objId,healed=null;
    app.apply(()=>{let O=objId&&pc(objId);if(!O){const host=pieceAt(A0)||pieceAt(B0);O=PS.newPiece('線',[],{kind:'line',open:true,fabric:null,color:'none',lyr:host?host.lyr:undefined});delete O.lines;O.pts=[G.P(A0.x,A0.y)];
        const arr=app.st.pieces,hi=host?arr.indexOf(host):-1;if(hi>=0)arr.splice(hi+1,0,O);else arr.push(O);oid=O.id}
      if(closeIt)O.open=false;else O.pts.push(G.P(B0.x-O.ox,B0.y-O.oy));healed=closeIt?null:app.healLoop(O);app.select({type:'piece',p:(healed||O).id});return true});if(healed){app.hint(`つながって閉じたので、パーツにしました（${healed.name}）`);render();return}
    if(closeIt){app.hint('パスを閉じました');render();return}
    /* 続けてクリックすると同じパスに点を足していく（Esc・Enter・別のツールで終了、始点をクリックで閉じる） */
    if(!viaClick){render();return}/* イラレの直線ツールと同じく、ドラッグなら1本で終わり */
    pre={k:'line',tool:'iline',a:B0,b:B0,click:true,chain:true,obj:oid,start};app.hint('線：クリックで点を足す（Shiftで45°）・始点で閉じる・Esc／Enterで終わり');render();return}
  if(d.k==='btn'&&d.moved&&!d.dup&&e.altKey&&d.B){/* 途中で Alt：元の位置にもう1つ残す */const arrs=d.P?[d.P.buttons,d.P.prints,d.P.shapes]:[app.st.texts];for(const A of arrs){if(A&&A.includes(d.B)){const C={...JSON.parse(JSON.stringify(d.B)),id:G.uid('c'),x:d.o.x,y:d.o.y};A.splice(A.indexOf(d.B),0,C);break}}app.commit(d.snap,true);return}
  if(d.k==='guide'&&d.moved&&!d.dup&&e.altKey){const C={...JSON.parse(JSON.stringify(d.o)),id:G.uid('gd')};app.st.guides.push(C);app.commit(d.snap,true);return}
  if(d.k==='txscl'){if(d.moved){app.commit(d.snap,true);PS.text.remember(d.T)}return}
  if(d.k==='btn'){if(d.moved||d.dup)app.commit(d.snap,true);return}
  if(d.k==='line'&&pre.tool==='knife'&&Math.hypot(pre.b.x-pre.a.x,pre.b.y-pre.a.y)<.5){{const a=pre.a,S=app.sel.p&&pc(app.sel.p),on=P=>P&&!P.hidden&&!P.open&&!G.isLine(P)&&(G.inside(G.flat(P.pts),a.x-P.ox,a.y-P.oy)||G.nearestAnchorEdge(P,a.x-P.ox,a.y-P.oy).d<6*px()),P=on(S)?S:pieceAt(a)||[...app.st.pieces].reverse().find(on);if(P){spreadDlg(P,a);return}}
    pre.click=true;app.hint('展開：線の終わりをクリック（Shiftで45°・Escでやめる）');render();return}
  if(d.k==='line'){const a=pre.a,b=pre.b,tool=pre.tool,P0=pre.P;pre=null;d.P=P0;
    if(tool==='measure'&&Math.hypot(b.x-a.x,b.y-a.y)<.5*px()*4){/* クリックだけ：近くの辺の長さ（曲線は沿った長さ）。Shift＋クリックを2本で長さくらべ */const u=px();let bd=8*u,bP=null,be=null;for(const Q of app.st.pieces){if(Q.hidden||Q.pts.length<2)continue;const l=local(Q,a),ne=G.nearestAnchorEdge(Q,l.x,l.y);if(ne&&ne.d<bd){bd=ne.d;bP=Q;be=ne.e}}
      if(!bP){app.hint('辺をクリックで長さ・ドラッグで距離・Shift＋クリックで2本をくらべる');render();return}const n=bP.pts.length,A0=bP.pts[be],B0=bP.pts[(be+1)%n],arc=G.segLen(bP,be),ch=Math.hypot(B0.x-A0.x,B0.y-A0.y);
      app._lastMeas=`${arc.toFixed(2)} cm`;
      if(e.shiftKey){const f=E._cmpA;if(f&&!(f.p===bP.id&&f.e===A0.id)){app.apply(()=>{(app.st.labels||(app.st.labels=[])).push({id:G.uid('lb'),k:'cmp',p:f.p,e:f.e,p2:bP.id,e2:A0.id});return true});E._cmpA=null;const Q=pc(f.p),i=Q.pts.findIndex(p=>p.id===f.e),L1=G.segLen(Q,i);app._lastMeas=`${L1.toFixed(2)} / ${arc.toFixed(2)}（差 ${(L1-arc).toFixed(2)} cm）`;app.hint(`長さくらべ：${app._lastMeas}（キャンバスに残しました）`);render();return}E._cmpA={p:bP.id,e:A0.id};app.hint(`1本目 ${app.fmtL(arc,2)}。Shift＋クリックで2本目との差を表示`);render();return}
      app.hint(`辺の長さ ${app.fmtL(arc,2)}${Math.abs(arc-ch)>.05?`（曲線に沿った長さ・直線距離は ${app.fmtL(ch,2)}）`:''}　右クリックで値をコピー`);render();return}
    if(tool==='measure'){const L=Math.hypot(b.x-a.x,b.y-a.y),ang=Math.atan2(-(b.y-a.y),b.x-a.x)*180/Math.PI;app._lastMeas=`${L.toFixed(2)} cm`;app.hint(`距離 ${app.fmtL(L,1)} ／ 角度 ${ang.toFixed(1)}° ／ 横 ${app.fmtL(Math.abs(b.x-a.x),1)} ／ 縦 ${app.fmtL(Math.abs(b.y-a.y),1)}`);render();return}
    /* 展開するのは「選んでいるパーツ」だけ（ほかのパーツには絶対に触れない） */
    const P=d.P||(app.sel.p&&pc(app.sel.p))||pieceAt(a)||pieceAt({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
    if(!P){app.hint('先に V でパーツを選んでください');render();return}
    const A=local(P,a),B=local(P,b);
    if(P.locked){app.hint('ロックされたパーツは展開できません');render();return}
    if(!slashGeo(P,A,B)){app.hint(`「${P.name}」の外周を2か所横切る線を引いてください`);render();return}
    /* ② どちら側を広げるか選ぶ */pre={k:'slash',stage:'side',P,a:A,b:B,geo:slashGeo(P,A,B),hov:null,typed:''};pre.hinge=slashStart(A,B,pre.geo);app.hint('展開 ②：広げる側をクリック（丸が起点・Escでやめる）');render()}
}
/* パーツを点 c（画面座標）を中心に deg 度回す。orig は回す前の状態 */
function rotPiece(P,orig,c,deg){if(E.folMark)E.folMark(P);const a=deg*Math.PI/180,co=Math.cos(a),si=Math.sin(a),lc={x:c.x-orig.ox,y:c.y-orig.oy};
  const R=p=>({x:lc.x+(p.x-lc.x)*co-(p.y-lc.y)*si,y:lc.y+(p.x-lc.x)*si+(p.y-lc.y)*co}),V=v=>({x:v.x*co-v.y*si,y:v.x*si+v.y*co});
  P.pts=orig.pts.map(p=>{const q={...p,...R(p)};if(p.hi)q.hi=V(p.hi);if(p.ho)q.ho=V(p.ho);return q});
  if(orig.lines)P.lines=orig.lines.map(l=>({...l,a:R(l.a),b:R(l.b)}));
  /* 内部の図形は中心がついて行く（傾きは持てないので、90°のときは幅と高さを入れ替える） */if(orig.shapes)P.shapes=orig.shapes.map(h=>{const q=R({x:h.x+h.w/2,y:h.y+h.h/2}),sw=Math.abs(co)<.01,w=sw?h.h:h.w,H=sw?h.w:h.h;return{...h,x:q.x-w/2,y:q.y-H/2,w,h:H}});
  if(orig.buttons)P.buttons=orig.buttons.map(b=>({...b,...R(b),...(b.kind==='hole'?{rot:+((((+b.rot||0)-deg)%360+360)%360).toFixed(1)}:{})}));if(orig.prints)P.prints=orig.prints.map(r=>({...r,...R(r),rot:(r.rot||0)+deg}));
  P.grain=+(((orig.grain||0)-deg+540)%360-180).toFixed(1)}
E.rotPiece=rotPiece;
/* 拡大縮小：o（ローカル座標の基準点）を中心に横 sx・縦 sy 倍（負なら反転） */
function scalePiece(P,orig,o,sx,sy){if(E.folMark)E.folMark(P);if(app.opt.scaleSA){const k=Math.sqrt(Math.abs(sx*sy));if(orig.sa!=null||P.sa!=null)P.sa=+(((orig.sa??1))*k).toFixed(2);if(orig.saE){P.saE={};for(const id in orig.saE)P.saE[id]=+(orig.saE[id]*k).toFixed(2)}}const S2=p=>({x:o.x+(p.x-o.x)*sx,y:o.y+(p.y-o.y)*sy}),V=v=>({x:v.x*sx,y:v.y*sy});if(G.isLine(P)&&app.opt.scaleStrokes)P.sw=+((orig.sw||1.2)*Math.sqrt(Math.abs(sx*sy))).toFixed(3);
  P.pts=orig.pts.map(p=>{const q={...p,...S2(p)};if(p.hi)q.hi=V(p.hi);if(p.ho)q.ho=V(p.ho);return q});
  if(orig.lines)P.lines=orig.lines.map(l=>({...l,a:S2(l.a),b:S2(l.b)}));if(orig.buttons)P.buttons=orig.buttons.map(b=>({...b,...S2(b)}));if(orig.prints)P.prints=orig.prints.map(r=>({...r,...S2(r)}));
  if(orig.shapes)P.shapes=orig.shapes.map(h=>{const a=S2({x:h.x,y:h.y}),b=S2({x:h.x+h.w,y:h.y+h.h});return{...h,x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),w:Math.abs(b.x-a.x),h:Math.abs(b.y-a.y)}})}
E.scalePiece=scalePiece;
/* 辺ごとの縫い代を数字で入れる */
/* 縫い代の線の近くか：{P,i}（i＝いちばん近い辺）。型紙の線のほうが近ければ null */
const saHit=q=>{const u=px(),lim=6*u;let best=null;for(const P of app.st.pieces){if(P.hidden||P.locked||G.isLine(P)||P.open)continue;if(!((P.sa||0)>0||Object.values(P.saE||{}).some(w=>w>0)))continue;let SP;try{SP=G.saPoly(P)}catch(er){continue}if(!SP||SP.length<3)continue;const l=local(P,q);let d=1e9;for(let k=0;k<SP.length;k++){const a=SP[k],b=SP[(k+1)%SP.length];d=Math.min(d,G.proj(a,b,l.x,l.y).d)}if(d>=lim||(best&&d>=best.d))continue;const ne=G.nearestAnchorEdge(P,l.x,l.y);if(!ne||ne.d<=d)continue;best={P,i:ne.e,d}}return best};E.saHit=saHit;
/* ドラッグ前のパスの上（いちばん近い点）：A でアンカーを線に沿って動かす */
/* 接続・連動の見える化（マーベラスと同じ）：選んだパーツと一緒に動くパーツを点線でつなぐ。連動したアンカーは鎖の線 */
function linkSVG(u){let o='';const sw1=(1.1*u).toFixed(3),dsh=`${(3*u).toFixed(2)} ${(2.4*u).toFixed(2)}`;
  for(const L of plinkPts()){if(L.A.hidden||L.B.hidden)continue;const a={x:L.pa.x+L.A.ox,y:L.pa.y+L.A.oy},b={x:L.pb.x+L.B.ox,y:L.pb.y+L.B.oy},r=(+app.opt.ancSize||4)*u*.95,mir=L.k.m==='mir',c=mir?'#c58bff':'#ff9f1a',self=L.pa===L.pb,mx=(a.x+b.x)/2,my=(a.y+b.y)/2;
    o+=`<g class="plk" pointer-events="none"><line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${c}" stroke-width="${sw1}" stroke-dasharray="${dsh}"/><circle cx="${a.x}" cy="${a.y}" r="${r}" fill="none" stroke="${c}" stroke-width="${sw1}"/><circle cx="${b.x}" cy="${b.y}" r="${r}" fill="none" stroke="${c}" stroke-width="${sw1}"/>${Math.hypot(a.x-b.x,a.y-b.y)>30*u?`<circle cx="${mx}" cy="${my}" r="${7*u}" fill="${c}"/><path d="${mir?`M${mx-1.2*u} ${my-3*u}L${mx-4.6*u} ${my}L${mx-1.2*u} ${my+3*u}ZM${mx+1.2*u} ${my-3*u}L${mx+4.6*u} ${my}L${mx+1.2*u} ${my+3*u}Z`:`M${mx-3.4*u} ${my-2.6*u}h${6.8*u}v${1.7*u}h${-6.8*u}ZM${mx-3.4*u} ${my+.9*u}h${6.8*u}v${1.7*u}h${-6.8*u}Z`}" fill="#fff"/>`:''}</g>`}
  const S=app.sel;if(S.type!=='piece'||app.opt.linkShow===false)return o;const seen=new Set();
  for(const id of [S.p,...(S.multi||[])]){const P=pc(id);if(!P||P.hidden)continue;const bp=G.bbox(G.flat(P.pts)),cp={x:bp.cx+P.ox,y:bp.cy+P.oy};
    for(const Q of app.st.pieces){if(Q===P||Q.hidden)continue;const kd=P.conn&&Q.conn===P.conn?'conn':P.link&&Q.link===P.link?(P.lsame?'same':'mir'):'';if(!kd)continue;const key=[P.id,Q.id].sort().join('|');if(seen.has(key))continue;seen.add(key);
      const bq=G.bbox(G.flat(Q.pts)),cq={x:bq.cx+Q.ox,y:bq.cy+Q.oy},col=kd==='conn'?connColor(P.conn):'#c58bff',lb=kd==='conn'?`接続 ${connLabel(P.conn)}（一緒に動く）`:kd==='same'?'形を連動（同じ向き）':'左右対称に連動',mx=(cp.x+cq.x)/2,my=(cp.y+cq.y)/2;
      o+=`<g class="lkv" pointer-events="none"><line x1="${cp.x}" y1="${cp.y}" x2="${cq.x}" y2="${cq.y}" stroke="${col}" stroke-width="${sw1}" stroke-dasharray="${dsh}" opacity=".9"/><circle cx="${cq.x}" cy="${cq.y}" r="${(2.6*u).toFixed(2)}" fill="${col}"/><rect x="${mx-lb.length*4.6*u-5*u}" y="${my-14*u}" width="${lb.length*9.2*u+10*u}" height="${13*u}" rx="${6.5*u}" fill="${col}"/><text x="${mx}" y="${my-4.2*u}" font-size="${(9*u).toFixed(2)}" text-anchor="middle" fill="#fff">${lb}</text></g>`}}
  return o}
const slideAt=(F,l,open)=>{let best=null;const n=F.length;for(let k=0;k<(open?n-1:n);k++){const a=F[k],b=F[(k+1)%n],pr=G.proj(a,b,l.x,l.y);if(!best||pr.d<best.d)best={x:a.x+(b.x-a.x)*pr.t,y:a.y+(b.y-a.y)*pr.t,d:pr.d}}return best};
/* 動きの連動（A で複数選んで右クリック →「同じ動きで連動」「左右反転で連動」）：アンカー・辺・カーブ・内部線の端。
   st.plinks = [{id,a,b,m,h,f}]  a・b は {p,id}（アンカー）か {p,l,e}（内部線の端）。m:'mir' は左右反転。
   h は a のどちらのハンドルを写すか（'o'／'i'、無ければ両方）、f は hi・ho の対応が標準と逆。
   どのツールで動かしても、動かす前からの変化量を相手に写すだけなので、ドラッグ・矢印キー・数値入力の全部に効く */
const lkKey=r=>r.l?r.p+'|'+r.l+'|'+r.e:r.p+'|'+r.id;
const lkGet=(r,ps)=>{const P=(ps||app.st.pieces).find(x=>x.id===r.p);if(!P)return null;if(r.l){const L=(P.lines||[]).find(x=>x.id===r.l);return L?{P,L,o:L[r.e]}:null}const i=P.pts.findIndex(x=>x.id===r.id);return i<0?null:{P,i,o:P.pts[i]}};
const plinkPts=()=>{const out=[];for(const k of app.st.plinks||[]){const A=lkGet(k.a),B=lkGet(k.b);if(A&&B)out.push({k,A:A.P,B:B.P,pa:A.o,pb:B.o})}return out};E.plinkPts=plinkPts;
/* いっしょに動く点も、吸い付く相手から外す */
const lkReach=pts=>{const W=new Set(pts);if(!(app.st.plinks||[]).length)return W;const L=plinkPts();for(let g=true;g;){g=false;for(const o of L)if(W.has(o.pa)!==W.has(o.pb)){W.add(o.pa);W.add(o.pb);g=true}}return W};
const lkVal=o=>({x:o.x,y:o.y,hi:o.hi?{...o.hi}:null,ho:o.ho?{...o.ho}:null,smooth:o.smooth,auto:o.auto,sym:o.sym});
const lkBase=ps=>{const M=new Map();for(const k of app.st.plinks||[])for(const r of [k.a,k.b]){const q=lkKey(r);if(M.has(q))continue;const g=lkGet(r,ps);if(g)M.set(q,{r,v:lkVal(g.o)})}return M};
const lkSet=(g,v)=>{const o=g.o;if(g.L){/* つながったパスの同じ点もいっしょに */const x=o.x,y=o.y,T=[o];if(g.L.path)for(const M of g.P.lines)if(M!==g.L&&M.path===g.L.path)for(const e of ['a','b'])if(Math.abs(M[e].x-x)<1e-6&&Math.abs(M[e].y-y)<1e-6)T.push(M[e]);for(const t of T){t.x=v.x;t.y=v.y}return}
  o.x=v.x;o.y=v.y;for(const h of ['hi','ho'])if(v[h])o[h]={...v[h]};else delete o[h];for(const k of ['smooth','auto','sym'])if(v[k]===undefined)delete o[k];else o[k]=v[k]};
/* a と b で hi・ho が入れ替わるか：閉じた形は回る向き、開いた線は始点→終点の向きで決める */
const lkArea=P=>{let s=0;const L=P.pts;for(let i=0;i<L.length;i++){const a=L[i],b=L[(i+1)%L.length];s+=a.x*b.y-b.x*a.y}return s};
const lkSw=(A,B,mir)=>{if(A===B)return mir?1:0;const op=P=>P.open||G.isLine(P);if(op(A)||op(B)){const c=P=>{const a=P.pts[0],b=P.pts[P.pts.length-1];return{x:b.x-a.x,y:b.y-a.y}},a=c(A),b=c(B);return(mir?-a.x:a.x)*b.x+a.y*b.y<0?1:0}return(mir?1:0)^((lkArea(A)>0)!==(lkArea(B)>0)?1:0)};
const lkV0={x:0,y:0},lkDif=(a,b)=>{a=a||lkV0;b=b||lkV0;return{x:a.x-b.x,y:a.y-b.y}},lkNZ=d=>Math.abs(d.x)>1e-6||Math.abs(d.y)>1e-6;
/* base＝動かす前、first(変わったキーの一覧)＝つかんだ物のキー。返り値は連動で動かした物のキー */
function lkRun(base,first,skip){const D=new Map();for(const [q,b] of base){const g=lkGet(b.r);if(!g||skip&&skip(g.P))continue;const v=lkVal(g.o),d={g,b:b.v,v,p:lkDif(v,b.v),hi:lkDif(v.hi,b.v.hi),ho:lkDif(v.ho,b.v.ho)};if(lkNZ(d.p)||lkNZ(d.hi)||lkNZ(d.ho)||v.smooth!==b.v.smooth)D.set(q,d)}
  const fol=new Set();if(!D.size)return fol;const N=new Map(),side=new Map(),add=(q,x)=>{if(!N.has(q))N.set(q,[]);N.get(q).push(x)};
  const mid=new Set();for(const k of app.st.plinks||[]){const A=lkGet(k.a),B=lkGet(k.b),a=lkKey(k.a),b=lkKey(k.b);if(!A||!B||!base.has(a)||!base.has(b))continue;if(a===b){mid.add(a);continue}const mir=k.m==='mir',sw=A.L||B.L?0:lkSw(A.P,B.P,mir)^(k.f||0),ha=k.h==='o'?'ho':k.h==='i'?'hi':null,ot=h=>h&&(h==='hi'?'ho':'hi');
    add(a,{to:b,G:B,mir,sw,h:ha});add(b,{to:a,G:A,mir,sw,h:sw?ot(ha):ha});if(mir){if(!side.has(a))side.set(a,'a');if(!side.has(b))side.set(b,'b')}}
  /* 選んだ物をまとめて平行移動した時は、つかんだ側が親。対の相手もいっしょに選ばれていたら、相手は連動の動き（左右逆）にする */
  const V=[...D.entries()],d0=V[0][1].p,rigid=V.length>1&&V.every(([,d])=>!lkNZ(d.hi)&&!lkNZ(d.ho)&&!lkNZ(lkDif(d.p,d0)));const F=first([...D.keys()]).filter(q=>D.has(q)),sd=F.length&&side.get(F[0]),rk=q=>F.includes(q)?0:side.get(q)===sd?1:2;
  const ord=[...D.keys()].sort((a,b)=>rk(a)-rk(b)),seen=new Set(rigid?[]:ord),out=[];
  for(const q0 of ord){if(rigid&&seen.has(q0))continue;seen.add(q0);const d=D.get(q0),Q=[{q:q0,sx:1,m:{hi:'hi',ho:'ho'}}];
    while(Q.length){const c=Q.shift();for(const n of N.get(c.q)||[]){if(seen.has(n.to)||n.G.P.locked)continue;seen.add(n.to);const m={};for(const h of ['hi','ho']){const at=c.m[h];if(!at)continue;const free=!n.h||n.h===at||(d.b.smooth&&d.v.hi&&d.v.ho&&base.get(n.to).v.hi&&base.get(n.to).v.ho);if(free)m[h]=n.sw?(at==='hi'?'ho':'hi'):at}
      const t={q:n.to,sx:n.mir?-c.sx:c.sx,m};out.push({t,d,G:n.G});Q.push(t)}}}
  /* 左右反転の真ん中の点（対の相手が自分）：横には動かさず、ハンドルも左右で同じにする */for(const [q,d] of D)if(mid.has(q)){const b=d.b,v={...d.v,x:b.x};d.p={x:0,y:d.p.y};if(!d.g.L){const h=Math.hypot(d.hi.x,d.hi.y)>Math.hypot(d.ho.x,d.ho.y)?'hi':'ho',o=h==='hi'?'ho':'hi';if(lkNZ(d[h])){const y=d.v.smooth&&b.hi&&b.ho?0:d[h].y,x=d[h].x,ad=(z,x)=>{const w={x:(z||lkV0).x+x,y:(z||lkV0).y+y};return Math.hypot(w.x,w.y)<1e-4?null:w};v[h]=ad(b[h],x);v[o]=ad(b[o],-x)}}lkSet(d.g,v);fol.add(q)}
  for(const {t,d,G:g} of out){const b=base.get(t.q).v,v={...b,x:b.x+t.sx*d.p.x,y:b.y+d.p.y};if(!g.L&&!d.g.L){for(const h of ['hi','ho']){const at=t.m[h],dh=d[h];if(!at||!lkNZ(dh))continue;const o=b[at]||lkV0,w={x:o.x+t.sx*dh.x,y:o.y+dh.y};v[at]=Math.hypot(w.x,w.y)<1e-4?null:w}if(d.v.smooth!==d.b.smooth)v.smooth=d.v.smooth;if(d.b.auto&&!d.v.auto)v.auto=undefined}
    lkSet(g,v);fol.add(t.q)}
  if(drag&&drag.k==='cpt')for(const {G:g} of out)if(g.i!=null&&g.o.auto)autoAround(g.P,g.i);
  return fol}
const LKD=['pt','pts','hd','pull','seg','bend','cpt','mix','lmove','lend'];let LK=null;
/* ドラッグで最初につかんだ物（親にする側） */
const lkFirst=(d,base)=>C=>{const near=()=>{let k=null,bd=1e9;for(const q of C){const b=base.get(q),P=pc(b.r.p);if(!P)continue;const e=Math.hypot(b.v.x+P.ox-d.q0.x,b.v.y+P.oy-d.q0.y);if(e<bd){bd=e;k=q}}return k?[k]:[]},pk=(P,I)=>I.map(i=>P&&P.pts[i]?P.id+'|'+P.pts[i].id:'');
  const o1=d.one||d.lk1;if(o1){const P=pc(o1.p);return P?pk(P,edgeRun(P,o1.i)).filter(q=>C.includes(q)):near()}if(d.k==='pts'||d.k==='mix')return near();if(d.k==='lend')return[d.P.id+'|'+d.L.id+'|'+d.e];if(d.k==='lmove')return d.L?[d.P.id+'|'+d.L.id+'|a',d.P.id+'|'+d.L.id+'|b']:[];
  return pk(d.P,d.k==='bend'||d.k==='seg'?[d.i,(d.i+1)%d.P.pts.length]:[d.i])};
/* keep＝決定の時：真ん中の点は、動かした結果そのものなので戻さない */const lkUndo=keep=>{if(!LK||!LK.on)return;const M=keep?new Set((app.st.plinks||[]).filter(k=>lkKey(k.a)===lkKey(k.b)).map(k=>lkKey(k.a))):null;for(const q of LK.fol){if(M&&M.has(q))continue;const b=LK.base.get(q),g=lkGet(b.r);if(g)lkSet(g,b.v)}LK.fol=new Set();LK.on=false};
function lkPre(){if(!drag||!(app.st.plinks||[]).length||!LKD.includes(drag.k)){if(drag)LK=null;return}if(!LK||LK.drag!==drag){const base=lkBase();LK={drag,snap:drag.snap,base,first:lkFirst(drag,base),fol:new Set(),on:false}}else lkUndo()}
function lkPost(){if(!LK||LK.on||LK.drag!==drag)return;LK.fol=lkRun(LK.base,LK.first);LK.on=true}
/* 決定の時：ドラッグはもう一度そろえ直す（離した時の仕上げも写す）。矢印キー・数値・メニューの操作は、直前の状態との差を写す。動かしたパーツの id を返す */
E.lkCommit=snap=>{const K=LK;LK=null;if(!(app.st.plinks||[]).length)return null;/* 消した点の連動は片付ける */{const L=app.st.plinks.filter(k=>lkGet(k.a)&&lkGet(k.b));if(L.length!==app.st.plinks.length){if(!L.length){delete app.st.plinks;return null}app.st.plinks=L}}const ids=f=>[...new Set([...f].map(q=>q.split('|')[0]))];
  if(K&&K.snap===snap){LK=K;lkUndo(true);LK=null;return ids(lkRun(K.base,K.first))}
  let st0;try{st0=JSON.parse(snap)}catch(e){return null}if(!st0||!st0.pieces)return null;const base=lkBase(st0.pieces),S=app.sel||{};
  const first=()=>{const P=pc(S.p);if(!P)return[];if(S.type==='line')return[P.id+'|'+S.l+'|a',P.id+'|'+S.l+'|b'];const I=S.type==='edge'?edgeRun(P,S.i):S.type==='point'?[S.i]:[];return I.map(i=>P.pts[i]?P.id+'|'+P.pts[i].id:'')};
  /* パーツごと反転・回転・拡大した時は、点の動きを相手に写さない（相手の形が崩れるため） */const memo=new Map(),whole=P=>{if(S.type==='point'||S.type==='edge')return false;if(memo.has(P))return memo.get(P);const O=st0.pieces.find(x=>x.id===P.id);let n=0;if(O){const by=new Map(O.pts.map(p=>[p.id,p]));for(const p of P.pts){const o=by.get(p.id);if(o&&lkNZ(lkDif(p,o)))n++}}const r=n>P.pts.length/2;memo.set(P,r);return r};
  return ids(lkRun(base,first,whole))};
/* 選択 → 連動の単位（アンカー1つ・辺1本・内部線1本）。R は始点から順の点、edge は端のハンドルを内側だけ写す */
function lkItems(s){s=s||app.sel||{};const out=[],W=(P,o)=>({x:o.x+P.ox,y:o.y+P.oy}),put=(P,R,edge,u)=>{const L=R.map(r=>W(P,lkGet(r).o)),b=G.bbox(L);out.push({P,R,L,edge,u,c:{x:b.cx,y:b.cy}})};
  if(s.type==='point')for(const m of [{p:s.p,i:s.i},...(s.more||[])]){const P=pc(m.p);if(P&&P.pts[m.i])put(P,[{p:P.id,id:P.pts[m.i].id}],false,'点')}
  if(s.type==='edge'){const E0=[{p:s.p,i:s.i},...(s.more||[])].map(m=>({P:pc(m.p),i:m.i})).filter(m=>m.P&&m.P.pts[m.i]).map(m=>({...m,I:edgeRun(m.P,m.i)}));
    /* ひとつながりのカーブの中の辺を2本以上選んだ時は、選んだ辺だけで組にする */const dup=E0.some((a,i)=>E0.some((b,j)=>j>i&&a.P===b.P&&a.I.join()===b.I.join()));for(const m of E0){const I=dup?[m.i,(m.i+1)%m.P.pts.length]:m.I;put(m.P,I.map(i=>({p:m.P.id,id:m.P.pts[i].id})),true,'本')}}
  const X=[...(s.xtra||[])].filter(m=>m.l);if(s.type==='line'&&!X.some(m=>m.l===s.l))X.unshift({p:s.p,l:s.l,e:'a'},{p:s.p,l:s.l,e:'b'});
  const by=new Map();for(const m of X){const k=m.p+'|'+m.l;if(!by.has(k))by.set(k,[]);by.get(k).push(m)}
  for(const L of by.values()){const P=pc(L[0].p);if(!P||!lkGet(L[0]))continue;const R=L.map(m=>({p:m.p,l:m.l,e:m.e})).sort((a,b)=>a.e<b.e?-1:1);if(R.length===2)put(P,R,true,'本');else for(const r of R)put(P,[r],false,'点')}
  return out}
E.lkInfo=s=>{const L=lkItems(s),K=new Set(L.flatMap(o=>o.R.map(lkKey)));return{n:L.length,u:L.every(o=>o.u===L[0].u)&&L[0]?L[0].u:'個',on:(app.st.plinks||[]).some(k=>K.has(lkKey(k.a))||K.has(lkKey(k.b)))}};
E.lkOff=s=>{const K=new Set(lkItems(s).flatMap(o=>o.R.map(lkKey))),L=app.st.plinks||[],R=L.filter(k=>!K.has(lkKey(k.a))&&!K.has(lkKey(k.b)));if(R.length)app.st.plinks=R;else delete app.st.plinks;return{n:L.length-R.length}};
/* 左右で対になる物どうしを組にする */
function lkPairs(L){if(L.length===2)return{Z:[[0,1]],rest:0};
  const run=(cost,self)=>{const C=[];for(let i=0;i<L.length;i++)for(let j=i+(self?0:1);j<L.length;j++){const c=cost(i,j);if(c!=null)C.push([c,i,j])}C.sort((a,b)=>a[0]-b[0]);const u=new Set(),Z=[],mids=[];let sum=0,mid=0;for(const [c,i,j] of C){if(u.has(i)||u.has(j))continue;u.add(i);u.add(j);if(i===j){mid++;mids.push(i)}else{Z.push([i,j]);sum+=c}}return{Z,mids,rest:L.length-Z.length*2-mid,sum:sum+(L.length-Z.length*2-mid)*1e4}};
  const Ps=[...new Set(L.map(o=>o.P))],cen=A=>{const b=G.bbox(A.map(o=>o.c));return{x:b.cx,y:b.cy}};
  /* 2枚のパーツに同じ数ずつ：それぞれの中での位置を左右反転して比べる（離して置いてあってもよい） */
  if(Ps.length===2&&L.filter(o=>o.P===Ps[0]).length*2===L.length){const c=Ps.map(P=>cen(L.filter(o=>o.P===P)));return run((i,j)=>{const a=L[i],b=L[j];if(a.P===b.P)return null;const p=c[Ps.indexOf(a.P)],q=c[Ps.indexOf(b.P)];return Math.hypot(-(a.c.x-p.x)-(b.c.x-q.x),a.c.y-p.y-(b.c.y-q.y))},false)}
  const w=G.bbox(L.map(o=>o.c)).w,tol=.3+w*.02,ax=[cen(L).x];if(Ps.length===1)ax.push(G.bbox(G.flat(Ps[0].pts)).cx+Ps[0].ox);
  return ax.map(x=>run((i,j)=>{const a=L[i].c,b=L[j].c;if(i===j)return Math.abs(a.x-x)<tol?Math.abs(a.x-x):null;if((a.x-x)*(b.x-x)>=0)return null;return Math.hypot(2*x-a.x-b.x,a.y-b.y)},true)).sort((a,b)=>a.sum-b.sum)[0]}
E.lkOn=(s,mir)=>{const L=lkItems(s),u=E.lkInfo(s).u;if(L.length<2)return{n:0,rest:0,u};const pr=mir?lkPairs(L):{Z:L.slice(1).map((_,k)=>[0,k+1]),rest:0};if(!pr.Z.length)return{n:0,rest:0,u};
  /* 前に付けた、選んだ物どうしの連動は付け直す */const K=new Set(L.flatMap(o=>o.R.map(lkKey)));const PL=(app.st.plinks||[]).filter(k=>!(K.has(lkKey(k.a))&&K.has(lkKey(k.b)))),now=new Map();
  const put=(a,b,A,B,h,f)=>{const ka=lkKey(a),kb=lkKey(b);if(ka===kb&&!mir)return;const q=ka+'>'+kb;if(now.has(q)){if(now.get(q).h!==h)delete now.get(q).h;return}if(now.has(kb+'>'+ka))return;const k={id:G.uid('pk'),a,b};if(mir)k.m='mir';if(h)k.h=h;if(f)k.f=1;now.set(q,k);PL.push(k)};
  for(const [i,j] of pr.Z){let A=L[i],B=L[j];if(mir&&A.c.x>B.c.x)[A,B]=[B,A];if(!A.edge||!B.edge||A.R.length<2||B.R.length<2){put(A.R[0],B.R[0],A,B);continue}
    const n=A.R.length,m=B.R.length,da=lkDif(A.L[n-1],A.L[0]),db=lkDif(B.L[m-1],B.L[0]),dot=(mir?-da.x:da.x)*db.x+da.y*db.y,ln=!!(A.R[0].l||B.R[0].l),w=ln?0:lkSw(A.P,B.P,mir),sw=Math.abs(dot)<.05*Math.hypot(da.x,da.y)*Math.hypot(db.x,db.y)?w:dot<0?1:0;
    /* 点の数が違うカーブは、始点からの長さの割合が近い点どうしを組にする */const fr=(X,rev)=>{const l=[0];for(let k=1;k<X.length;k++)l.push(l[k-1]+Math.hypot(X[k].x-X[k-1].x,X[k].y-X[k-1].y));const t=l[l.length-1]||1;return l.map(v=>rev?1-v/t:v/t)},fa=fr(A.L,false),fb=fr(B.L,!!sw),big=n>=m;
    for(let k=0;k<(big?n:m);k++){let t;if(n===m)t=sw?n-1-k:k;else{const f=(big?fa:fb)[k],T=big?fb:fa;t=0;T.forEach((v,x)=>{if(Math.abs(v-f)<Math.abs(T[t]-f))t=x})}const ia=big?k:t,ib=big?t:k;put(A.R[ia],B.R[ib],A,B,ia===0?'o':ia===n-1?'i':undefined,sw^w)}}
  for(const i of pr.mids||[])for(const r of L[i].R.length===1?L[i].R:[])put(r,r);
  const mid=mir&&[...now.values()].some(k=>lkKey(k.a)===lkKey(k.b));if(PL.length)app.st.plinks=PL;return{n:mir?pr.Z.length:L.length,rest:pr.rest,mid,u}};
E.saEdge=(P,i)=>{const P0=P,a=P.pts[i],n=P.pts.length,b=P.pts[(i+1)%n],cur=((P.saE||{})[a.id]??(P.sa??1)),CN={'':'三角（交点で尖らせる）',round:'丸み',bevel:'斜めにカット（ミタ端）',sq:'直角に切る（自動：幅の広い方）',mir:'折り返し（裾など）'};/* 直角・折り返しを「どの辺に対して」か選べる（始点の角：前の辺＝となり・次の辺＝この辺） */const CN1={...CN,sq2:'直角（この辺に直角）',sq1:'直角（となりの辺に直角）',mir2:'折り返し（この辺で折る）',mir1:'折り返し（となりの辺で折る）',like2:'縫い合わせる相手と同じ形（この辺）',like1:'縫い合わせる相手と同じ形（となりの辺）'},CN2={...CN,sq1:'直角（この辺に直角）',sq2:'直角（となりの辺に直角）',mir1:'折り返し（この辺で折る）',mir2:'折り返し（となりの辺で折る）',like1:'縫い合わせる相手と同じ形（この辺）',like2:'縫い合わせる相手と同じ形（となりの辺）'};const S0=app.sel,many=S0.type==='edge'&&(S0.more||[]).length;
  app.dialog('縫い代（辺）',[['v','縫い代の幅 (cm)',cur],['sc','どこに',many?'sel':'one',{one:'この辺だけ',...(many?{sel:`選んだ辺（${1+S0.more.length}本）`}:{}),piece:'このパーツの全部の辺',all:'全部のパーツの全部の辺'}],['c1','始点の角',(P.saC||{})[a.id]||'',CN1],['c2','終点の角',(P.saC||{})[b.id]||'',CN2]],v=>{const w=Math.max(0,+v.v||0);
    app.apply(()=>{const P=pc(P0.id);if(!P)return false;const set=(Q,id)=>{(Q.saE||(Q.saE={}))[id]=w};if(v.sc==='one')set(P,a.id);else if(v.sc==='sel'){for(const m of [{p:S0.p,i:S0.i},...(S0.more||[])]){const Q=pc(m.p);if(Q&&Q.pts[m.i])set(Q,Q.pts[m.i].id)}}else{for(const Q of v.sc==='all'?app.st.pieces.filter(Q=>Q.kind!=='line'&&!Q.locked):[P]){Q.sa=w;delete Q.saE}}
      const cc=(id,t)=>{P.saC=P.saC||{};if(t)P.saC[id]=t;else delete P.saC[id];if(!Object.keys(P.saC).length)delete P.saC};cc(a.id,v.c1);cc(b.id,v.c2);return true});app.hint(`縫い代を ${app.fmtL?app.fmtL(w,1):w+' cm'} にしました`)},{any:1})};
E.saCornerDlg=(P,i)=>{const P0=P,p=P.pts[i];if(!p)return;app.dialog('縫い代の角',[['t','角の処理',(P.saC||{})[p.id]||'',{'':'三角（交点で尖らせる・ミター／標準）',round:'丸み',sq:'直角に切る（自動：広い縫い代に合わせる）',sq1:'直角（前の辺に直角）',sq2:'直角（次の辺に直角）',bevel:'斜めにカット（ミタ端）',mir:'折り返し（自動：広い縫い代で折る・裾など）',mir1:'折り返し（前の辺で折る）',mir2:'折り返し（次の辺で折る）',like1:'縫い合わせる相手と同じ形（前の辺）',like2:'縫い合わせる相手と同じ形（次の辺）'}]],v=>{app.apply(()=>{const P=pc(P0.id);if(!P)return false;PS.sacorner.setC(P,G.idx(P,p.id),v.t);return true})},{any:1})};
E.penPath=()=>pen&&pen.pts.length>=2?pen.pts.map(p=>({...p})):null;
const isSelP=P=>{const S=app.sel;return !!P&&(S.p===P.id&&['piece','point','edge'].includes(S.type)||(S.type==='piece'&&(S.multi||[]).includes(P.id)))};
const penG=()=>app.toolRaw==='gpen';
function closePen(open){const pen0=pen,pts=pen.pts;pen=null;
  /* イラレと同じ：Enter・Esc・ダブルクリックで終えたらオープンパス（線）。始点をクリックで閉じたらパーツ */
  const cont=pen0.cont&&pc(pen0.cont),join=pen0.join&&pc(pen0.join);
  if(cont||join){/* 元からある線につないだ：新しい線は作らず、元の線を描き直す（名前・縫い代・点の id は残る）。ひと回りして閉じたらパーツになる */if(pts.length<2){render();return}let made=null;
    const L=[cont,join].filter((P,k,A)=>P&&A.indexOf(P)===k),rk=P=>!G.isLine(P)?3:P.was?2:Array.isArray(P.lines)?1:0,P=L.reduce((a,b)=>rk(b)>rk(a)?b:a);
    app.apply(()=>{const old=L.flatMap(Q=>Q.pts.map(o=>({id:o.id,x:o.x+Q.ox,y:o.y+Q.oy,own:Q===P}))),used=new Set(),ord=P.pts.map(o=>o.id);
      let N=pts.map(p=>{const q=G.P(p.x-P.ox,p.y-P.oy),m=old.find(o=>!used.has(o.id)&&Math.abs(o.x-p.x)<1e-6&&Math.abs(o.y-p.y)<1e-6);if(m){q.id=m.id;used.add(m.id)}if(p.hi)q.hi=p.hi;if(p.ho)q.ho=p.ho;if(p.smooth)q.smooth=true;return q});
      /* 逆の端から描き足しても、元の線の向きは変えない */const ks=N.map(q=>ord.indexOf(q.id)).filter(k=>k>=0);if(ks.length>1&&ks[0]>ks[1]){N.reverse();for(const q of N){const a=q.hi,b=q.ho;delete q.hi;delete q.ho;if(b)q.hi=b;if(a)q.ho=a}}
      P.pts=N;const gone=L.filter(Q=>Q!==P).map(Q=>Q.id);if(gone.length){app.st.pieces=app.st.pieces.filter(Q=>!gone.includes(Q.id));app.st.seams=app.st.seams.filter(m=>![m.a,m.b].some(x=>G.parts(x).some(q=>gone.includes(q.p))))}
      P.open=true;if(!open)made=app.lineToPiece(P)&&P;else{const ch=app.findLoop(P,.05);if(ch)made=app.weldLoop(ch)}app.select({type:'piece',p:(made||P).id});return true});
    app.hint(made?`つながって閉じたので、パーツにしました（${made.name}）`:join?'線をつなぎました':'線の続きを描きました');return}
  if(open){if(pts.length<2){render();return}let made=false;app.apply(()=>{const host=pieceAt(pts[0]);const O=PS.newPiece('線',[],{kind:'line',open:true,fabric:null,color:'none',lyr:host?host.lyr:undefined});delete O.lines;O.pts=pts.map(p=>{const q=G.P(p.x,p.y);if(p.hi)q.hi=p.hi;if(p.ho)q.ho=p.ho;if(p.smooth)q.smooth=true;return q});app.st.pieces.push(O);const M=penG()?null:app.healLoop(O);made=!!M;app.select({type:'piece',p:(M||O).id});return true});app.hint(made?'つながって閉じたので、パーツにしました':'線（オープンパス）を作成しました');return}
  if(pts.length<3){render();return}const b=G.bbox(G.flat(pts));
  app.apply(()=>{const P=PS.newPiece('パーツ'+(app.st.pieces.length+1),[],{ox:b.x0,oy:b.y0,color:'#5a7b8a',top:1.45});P.pts=pts.map(p=>{const q=G.P(p.x-b.x0,p.y-b.y0);if(p.hi)q.hi=p.hi;if(p.ho)q.ho=p.ho;if(p.smooth)q.smooth=true;return q});app.st.pieces.push(P);app.select({type:'piece',p:P.id});return true});app.hint('パーツを作成しました')}
E.chaining=()=>!!(pre&&pre.chain);E.isoEnd=()=>{const t=E.isoTool;E.isoTool=null;E.iso=null;if(t&&app.tool==='direct')app.setTool(t)};E.cancel=()=>{if(E.iso){E.isoEnd();app.hint('編集モードを終わりました')}else if(E.isoG&&app.grpIsoExit)app.grpIsoExit();app.connecting=null;pre=null;cutp=null;if(pen&&pen.pts.length>=2){closePen(true)}pen=null;if(cdraft&&cdraft.pts.length>=2)E.curveDone(false);cdraft=null;E.pivot=null;app.pending=null;app.multi=null;E.render()};
E.nearNotch=q=>{const u=px();let bd=7*u,best=null;for(const Q of app.st.pieces){if(Q.hidden)continue;for(const N of Q.notches||[]){const g=G.atDist(Q,N.a,N.d);if(!g)continue;const d=Math.hypot(g.x+Q.ox-q.x,g.y+Q.oy-q.y);if(d<bd){bd=d;best={Q,N}}}}return best};E.zoomPct=(p,c)=>{const sv=document.getElementById('svg');if(!sv||!sv.clientWidth)return;const w=sv.clientWidth/(96/2.54)*100/p;E.zoom(w/E.view.w,c);render()};E.wrapT=wrapT;E.finishPen=()=>{if(pen)closePen(true)};E.penKey=e=>{if(!pen||!pen.pts.length||e.metaKey||e.ctrlKey||e.altKey)return false;const k=e.key;
  if(/^[0-9.]$/.test(k)){pen.typed=(pen.typed||'')+k;app.hint(`長さ ${pen.typed} cm（Enter で点を置く・Backspace で消す）`);render();return true}
  if(k==='Backspace'&&pen.typed){pen.typed=pen.typed.slice(0,-1);render();return true}
  if(k==='Enter'&&pen.typed){const L=+pen.typed,last=pen.pts[pen.pts.length-1],c=pen.cur||{x:last.x+1,y:last.y};pen.typed='';let dx=c.x-last.x,dy=c.y-last.y;const l=Math.hypot(dx,dy)||1;if(!(L>0))return true;const A={x:+(last.x+dx/l*L).toFixed(3),y:+(last.y+dy/l*L).toFixed(3)};pen.pts.push(A);app.hint(`${L} cm に点を置きました（続けて数字で長さ・Enter で終了）`);render();return true}
  if(k==='Escape'){if(pen.typed){pen.typed='';render();return true}if(pen.pts.length<2){pen=null;app.hint('やめました');render();return true}closePen(true);app.hint('オープンパスのまま終えました');return true}
  if(k==='Enter'){if(pen.pts.length<2){pen=null;app.hint('点が1つだけなので線は作りません');render();return true}closePen(true);app.hint('線のまま終えました（続きは端の点をペンでクリック）');return true}
  return false};
E.drawing=()=>!!pen;
E.setSpace=v=>{if(v&&!space&&tmp&&!drag)tmpOff();space=v;if(v&&drag)E.spaceUsed=true;if(svg)svg.dataset.tool=app.tool+(space?(E.cmd?' zoom':' pan'):'')};
E.init=(el,a)=>{svg=el;app=a;{const d=document.createElement('div');d.id='info2d';d.className='info2d';(svg.parentElement||document.body).appendChild(d);E.infoEl=d}
  /* 縫い合わせ編集ツール：縫い線の上で右クリック → 縫製のメニュー（縫製タブの「…」と同じ） */
  svg.addEventListener('contextmenu',e=>{if(app.tool!=='esew'&&app.tool!=='sew'&&app.tool!=='msew')return;const t=e.target.closest&&e.target.closest('.sm,.smh');if(!t||!PS.seamMenu)return;e.preventDefault();e.stopPropagation();app.select({type:'seam',s:t.dataset.s});PS.seamMenu(t.dataset.s,e.clientX,e.clientY)},true);
  /* ペンのカーソル：辺の上は＋、アンカーの上は−、線の端は／、始点は○、⌘で選択（イラレと同じ合図） */
  const penCur=e=>{if(app.tool!=='pen'||space){if(svg.dataset.pc)delete svg.dataset.pc;return}let c='';const t=e.target;
    const na=!cmdOn(e)&&nearAnchor(toSvg(e),8);
    if(cmdOn(e))c='sel';else if(na||(t&&t.classList)){const P=na?na.P:t.dataset&&t.dataset.p&&pc(t.dataset.p);
      if((na||t.classList.contains('pt'))&&P){const i=na?na.i:+t.dataset.i,oe=(P.open||P.kind==='line')&&(i===0||i===P.pts.length-1);c=pen?(oe&&P.id!==pen.cont?'join':''):oe?'cont':isSelP(P)?'del':''}
      else if(t.classList.contains('eh')&&!pen&&P&&isSelP(P))c='add'}
    if(!c&&pen&&pen.pts.length>2){const q=toSvg(e),f=pen.pts[0];if(Math.hypot(q.x-f.x,q.y-f.y)<tchR())c='close'}
    if((svg.dataset.pc||'')!==c){if(c)svg.dataset.pc=c;else delete svg.dataset.pc}};
  svg.addEventListener('pointermove',penCur);addEventListener('keydown',e=>{if((e.key==='Meta'||(!MACK&&e.key==='Control'))&&app.tool==='pen')svg.dataset.pc='sel'});addEventListener('keyup',e=>{if((e.key==='Meta'||e.key==='Control')&&svg.dataset.pc==='sel')delete svg.dataset.pc});
  /* アバターの影のつまみ：ほかの道具より先につかむ（ドラッグで移動・動かさずに離すと 前→横→後ろ） */
  svg.addEventListener('pointerdown',e=>{const t=e.target.closest&&e.target.closest('.silh');if(!t||e.button!==0||!E.avSils)return;const a=E.avSils.list.find(x=>x.id===t.dataset.si);if(!a)return;e.stopPropagation();e.preventDefault();svg.setPointerCapture(e.pointerId);E.silDrag={s:a,q0:toSvg(e),o:{x:+a.dx||0,y:+a.dy||0},moved:false,pid:e.pointerId};render()},true);
  svg.addEventListener('pointermove',e=>{const d=E.silDrag;if(!d||e.pointerId!==d.pid)return;e.stopPropagation();const q=toSvg(e);let nx=d.o.x+q.x-d.q0.x,ny=d.o.y+q.y-d.q0.y;if(!d.moved&&Math.hypot(q.x-d.q0.x,q.y-d.q0.y)<3*px())return;d.moved=true;
    /* Shift：縦か横の一方だけ動かす。ふつうは 0.5cm きざみ */if(e.shiftKey){if(Math.abs(nx-d.o.x)>Math.abs(ny-d.o.y))ny=d.o.y;else nx=d.o.x}d.s.dx=Math.round(nx*2)/2;d.s.dy=Math.round(ny*2)/2;render()},true);
  const silUp=e=>{const d=E.silDrag;if(!d||e.pointerId!==d.pid)return;e.stopPropagation();E.silDrag=null;if(!d.moved){const SEQ=['front','side','back'];app.silSet&&app.silSet(d.s.id,SEQ[(SEQ.indexOf(d.s.v)+1)%3])}else app.silSave&&app.silSave();render()};
  svg.addEventListener('pointerup',silUp,true);svg.addEventListener('pointercancel',silUp,true);
  for(const ty of ['pointerdown','pointermove'])svg.addEventListener(ty,e=>{const t=e.pointerType==='touch';if(e.isTrusted&&E.tch!==t){E.tch=t;if(!drag)render()}},true);
  /* 修飾キー（⌘・⇧・⌥）の見張り。マウスを止めたまま押したり離したりしても、すぐ形に出る（イラレと同じ） */
  {let pm=null,pd=null,tm=0;const isCmd=e=>e.key==='Meta'||(!MACK&&e.key==='Control'),over=()=>pm&&svg.matches(':hover');
    const re=e=>{if(!pm||!(drag||pen||cdraft||cutp||pre||tmp))return;if(drag&&(['free','lasso','pan'].includes(drag.k)&&drag.tool!=='knifef'||pd&&Math.hypot(pm.x-pd.x,pm.y-pd.y)<3))return;if(!drag&&!over())return;
      const t=!drag&&document.elementFromPoint(pm.x,pm.y);(t&&svg.contains(t)?t:svg).dispatchEvent(new PointerEvent('pointermove',{bubbles:true,cancelable:true,clientX:pm.x,clientY:pm.y,pointerId:pm.id,pointerType:pm.ty,buttons:drag?1:0,shiftKey:e.shiftKey,altKey:e.altKey,metaKey:e.metaKey,ctrlKey:e.ctrlKey}))};
    svg.addEventListener('pointermove',e=>{pm={x:e.clientX,y:e.clientY,id:e.pointerId,ty:e.pointerType};E.cmd=cmdOn(e);if(!drag&&!e.buttons){if(E.cmd)tmpOn();else if(tmp)tmpOff()}},true);
    svg.addEventListener('pointerdown',e=>{pm=pd={x:e.clientX,y:e.clientY,id:e.pointerId,ty:e.pointerType};E.cmd=cmdOn(e);clearTimeout(tm);if(E.cmd&&e.button===0)tmpOn();else if(tmp&&!E.cmd)tmpOff()},true);
    /* 前のドラッグの後始末（up）が終わってから、⌘ を離していれば元のツールへ */
    svg.addEventListener('pointerup',e=>{const was=tmp&&e.button===0&&pd,mv=pd&&Math.hypot(e.clientX-pd.x,e.clientY-pd.y)>4;setTimeout(()=>{if(was&&tmp&&!drag)cmdCycle(e,mv);if(tmp&&!drag&&!E.cmd)tmpOff()},0)});
    addEventListener('keydown',e=>{if(isCmd(e)){E.cmd=true;if(space){E.spaceT=0;E.setSpace(true)}else if(!e.repeat&&!drag){clearTimeout(tm);tm=setTimeout(()=>{if(E.cmd&&over()&&!drag){tmpOn();re(e)}},120)}}
      else if(!['Shift','Alt','Control'].includes(e.key)){clearTimeout(tm);if(tmp&&!drag)tmpOff()}
      if(!e.repeat&&['Shift','Alt','Meta','Control'].includes(e.key))re(e)},true);
    addEventListener('keyup',e=>{if(isCmd(e)){E.cmd=false;clearTimeout(tm);/* Mac は ⌘ を押している間、ほかのキーを離した合図が来ない */if(space&&MACK)E.setSpace(false);if(tmp&&!drag)tmpOff()}if(['Shift','Alt','Meta','Control'].includes(e.key))re(e)},true);
    addEventListener('blur',()=>{E.cmd=false;clearTimeout(tm);if(tmp&&!drag)tmpOff()})}
  svg.addEventListener('pointerdown',e=>{ptrT=e.pointerType||'mouse';spdV=0;spdE=null;down(e)});svg.addEventListener('pointermove',e=>{ptrT=e.pointerType||'mouse';spdUpd(e);inMove=true;try{move(e)}finally{inMove=false}});const upS=e=>{clearTimeout(pnT);pnT=0;up(e)};svg.addEventListener('pointerup',upS);svg.addEventListener('pointercancel',upS);
  svg.addEventListener('contextmenu',e=>e.preventDefault());
  svg.addEventListener('dblclick',e=>{const h=H(e);if(['rotate','scale'].includes(app.tool)&&app.sel.type){app.tfDlg(app.tool);return}if(app.tool==='curve'){if(cdraft){cdraft.pts.pop();E.curveDone();return}
      if(h.pt){const P=pc(h.pt.dataset.p),i=+h.pt.dataset.i,p=P.pts[i];app.apply(()=>{if(p.hi||p.ho){delete p.hi;delete p.ho;delete p.auto;p.smooth=false}else{p.auto=true;autoH(P.pts,i,true)}return true});return}}if(app.tool==='iline'&&pre&&pre.chain){pre=null;app.hint('内部線を引き終わりました');render();return}if(app.tool==='pen'&&pen){pen.pts.pop();closePen(true);return}
    /* A のダブルクリックではアンカーを増やさない（イラレと同じ。アンカーの追加は X／＋ のツールだけ） */
    if(h.tx){const T=(app.st.texts||[]).find(x=>x.id===h.tx.dataset.t);if(T){memoEdit(T,false);return}}
    const isoP=app.tool==='select'&&!h.il&&!h.gl?((h.pc||h.eh)?pc((h.pc||h.eh).dataset.p):pieceAt(toSvg(e))):null;
    if(isoP){const P=isoP;E.iso=P.id;app.hint(`編集モード：「${P.name}」の中を編集中（Esc か何もない所をダブルクリックで戻る）`);render();return}
    if(E.iso&&!isoP&&!h.pc&&!h.eh&&!h.il&&!h.pt){E.isoEnd();app.hint('編集モードを終わりました');render()}});
  svg.addEventListener('wheel',e=>{e.preventDefault();if(pre&&pre.k==='pleatp'&&!e.ctrlKey&&!e.metaKey){if(e.shiftKey)app.opt.pleatW=Math.max(.2,+((app.opt.pleatW||2)+((e.deltaY||e.deltaX)<0?.25:-.25)).toFixed(2));else app.opt.pleatN=Math.max(1,Math.min(60,pleatN()+(e.deltaY<0?1:-1)));pleatHint();render();return}if(pre&&pre.k==='dartp'&&!e.ctrlKey&&!e.metaKey){const w=Math.max(.2,+(dartW(pre)+(e.deltaY<0?.25:-.25)).toFixed(2));pre.typed='';if(pre.tool==='dart')app.opt.dartW=w;else app.opt.tuckW=w;dartHint();render();return}const q=toSvg(e),wk=PS.wheelKind(e);/* ホイールの上下＝拡大縮小（上で拡大・下で縮小。マウスの種類に関係なくいつも）・トラックパッドのピンチ＝広げると拡大／つまむと縮小・Shift＋ホイール＝左右に移動。環境設定「ホイールで画面を上下に動かす」をオンにすると前の動き（マウス＝拡大縮小・2本指スクロール＝移動） */if(wk==='pinch'){E.zoom(Math.exp(e.deltaY*.01),q);return}if(e.altKey||e.metaKey||((wk==='mouse'||!app.opt.wheelPan)&&!e.shiftKey)){E.zoom(Math.exp(-(e.deltaY||e.deltaX)*(e.deltaMode===1?.05:.0015)),q);return}const k=E.view.w/Math.max(1,svg.clientWidth),lm=e.deltaMode===1?16:e.deltaMode===2?svg.clientHeight:1;let dx=e.deltaX*lm,dy=e.deltaY*lm;if(e.shiftKey&&!dx){dx=dy;dy=0}E.view={...E.view,x:E.view.x+dx*k,y:E.view.y+dy*k};E.render()},{passive:false});
  /* Mac の Safari はピンチを gesture イベントで送る：広げる＝拡大・つまむ＝縮小（iPad は touch.js の2本指で扱う） */
if(!navigator.maxTouchPoints){let gs=1;svg.addEventListener('gesturestart',e=>{e.preventDefault();gs=1});svg.addEventListener('gesturechange',e=>{e.preventDefault();if(!e.scale)return;E.zoom(gs/e.scale,toSvg(e));gs=e.scale},{passive:false});svg.addEventListener('gestureend',e=>e.preventDefault())}
  /* イラレと同じ：ドラッグ中、カーソルの横に灰色の小さな札で 移動量（dX・dY）／大きさ（W・H）／角度／距離 を出す */
  {const tag=document.createElement('div');tag.className='dragTag';document.body.appendChild(tag);const f=v=>app.fmtL?app.fmtL(v,2):v.toFixed(2)+' cm',an=(a,b)=>(Math.atan2(-(b.y-a.y),b.x-a.x)*180/Math.PI).toFixed(1)+'°';
    svg.addEventListener('pointermove',e=>{if(app.opt.dragTag===false)return;const d=drag;let t='';if(d&&e.buttons&1){const q=toSvg(e);
      if(d.deg!=null&&/rot/.test(d.k))t=`${(+(d.k==='rot'?-d.deg:-d.deg)).toFixed(1)}°`;
      else if(pre&&pre.k==='line'&&pre.a&&pre.b){const L=Math.hypot(pre.b.x-pre.a.x,pre.b.y-pre.a.y);t=`D: ${f(L)}<br>${an(pre.a,pre.b)}`}
      else if(pre&&pre.r&&typeof pre.r==='object'&&pre.k!=='marq'&&pre.k!=='zoom')t=`W: ${f(Math.abs(pre.r.w))}<br>H: ${f(Math.abs(pre.r.h))}`;
      else if(pre&&(pre.k==='poly'||pre.k==='star')&&pre.r)t=`R: ${f(pre.r)}`;
      else if(d.q0&&/^(move|mix|pts|btn|guide|lmove|seg|lend|pt|hd)$/.test(d.k)){const dx=d.dx!=null?d.dx:q.x-d.q0.x,dy=d.dy!=null?d.dy:q.y-d.q0.y;t=`dX: ${f(dx)}<br>dY: ${f(dy)}`}}
      if(t){tag.innerHTML=t;tag.style.left=(e.clientX+16)+'px';tag.style.top=(e.clientY+16)+'px';tag.classList.add('on')}else tag.classList.remove('on')});
    addEventListener('pointerup',()=>tag.classList.remove('on'),true)}
  new ResizeObserver(()=>E.render()).observe(svg)};
/* ---------- 混ざった選択（イラレと同じ：パーツ・内部線・ガイドをいっしょに選んで、いっしょに動かす・消す） ---------- */
function mixGet(s){s=s||app.sel||{};const P=s.type==='piece'?[s.p,...(s.multi||[])].filter(Boolean):[];const K=[];const addK=(p,t,id)=>{if(id&&!K.some(k=>k.t===t&&k.id===id))K.push({p,t,id})};
  if(s.type==='line')addK(s.p,'line',s.l);if(s.type==='ishape')addK(s.p,'shape',s.s);for(const m of s.xtra||[]){if(m.l)addK(m.p,'line',m.l);else if(m.s)addK(m.p,'shape',m.s)}
  const D=[...(s.type==='guide'?[s.g,...(s.more||[])]:[]),...(s.gx||[])].filter((x,i,a)=>x&&a.indexOf(x)===i),T=[...(s.type==='text'?[s.t]:[]),...(s.tx||[])].filter((x,i,a)=>x&&a.indexOf(x)===i);return{P,K,D,T}}
/* 文字（T）も選択に混ぜられる：先頭が文字だけなら type:'text'、ほかの物といっしょなら tx に入る */
function mixMake(o){const T=(o.T||[]).filter((x,i,a)=>x&&a.indexOf(x)===i),s=mixMake0(o);if(!T.length)return s;if(!s.type)return T.length>1?{type:'text',t:T[0],tx:T.slice(1)}:{type:'text',t:T[0]};s.tx=T;return s}
function mixMake0(o){const X=[],P=(o.P||[]).filter((x,i,a)=>a.indexOf(x)===i),D=(o.D||[]).filter((x,i,a)=>a.indexOf(x)===i),K=o.K||[];
  for(const k of K){if(k.t==='line'){const Q=pc(k.p),L=Q&&(Q.lines||[]).find(x=>x.id===k.id);if(!L)continue;for(const e of['a','b'])if(!X.some(m=>m.l===L.id&&m.e===e))X.push({p:k.p,l:L.id,e})}else if(!X.some(m=>m.s===k.id))X.push({p:k.p,s:k.id})}
  if(P.length){const s={type:'piece',p:P[0],multi:P.slice(1)};if(X.length)s.xtra=X;if(D.length)s.gx=D;return s}
  if(X.length){if(!D.length&&K.length===1)return K[0].t==='line'?{type:'line',p:K[0].p,l:K[0].id}:{type:'ishape',p:K[0].p,s:K[0].id};const f=X.find(m=>m.l)||X[0];const s=f.l?{type:'line',p:f.p,l:f.l,xtra:X}:{type:'ishape',p:f.p,s:f.s,xtra:X};if(D.length)s.gx=D;return s}
  if(D.length)return{type:'guide',g:D[0],more:D.slice(1)};return{type:null}}
/* 選択に入っている種類が2つ以上か、同じ種類が複数あるか */
function mixMany(s){const m=mixGet(s);return m.P.length+m.K.length+m.D.length+m.T.length>1}
const txOf=id=>(app.st.texts||[]).find(x=>x.id===id);
function mixMoveList(s){s=s||app.sel;const m=mixGet(s),PZ=[];for(const id of m.P){const Q=pc(id);if(!Q||Q.locked)continue;PZ.push({Q,x:Q.ox,y:Q.oy});if(Q.conn)for(const R of app.st.pieces)if(R!==Q&&R.conn===Q.conn&&!R.locked&&!PZ.some(z=>z.Q===R))PZ.push({Q:R,x:R.ox,y:R.oy})}
  const pids=new Set(PZ.map(z=>z.Q.id));let xs=(s.xtra||[]).filter(x=>!pids.has(x.p));if(s.type==='line'&&!pids.has(s.p)&&!xs.some(x=>x.l===s.l))xs=[...xs,{p:s.p,l:s.l,e:'a'},{p:s.p,l:s.l,e:'b'}];if(s.type==='ishape'&&!pids.has(s.p)&&!xs.some(x=>x.s===s.s))xs=[...xs,{p:s.p,s:s.s}];
  const L=selMoveList({...s,xtra:xs,gx:[]});/* 文字も動かす（付いているパーツが動くなら、文字はパーツについていくので足さない） */for(const id of m.T){const T=txOf(id);if(T&&!T.locked&&!(T.p&&pids.has(T.p)))L.push({pp:T,x:T.x,y:T.y})}const GG=app.opt.glock?[]:m.D.map(id=>(app.st.guides||[]).find(g=>g.id===id)).filter(g=>g&&!g.locked).map(g=>({g,o:JSON.parse(JSON.stringify(g)),W:app.tool==='direct'?gqPts(s,g):null}));return{PZ,GG,L}}
function mixApply(M,dx,dy){for(const z of M.PZ||[]){z.Q.ox=z.x+dx;z.Q.oy=z.y+dy}for(const o of M.L||[]){o.pp.x=o.x+dx;o.pp.y=o.y+dy}for(const{g,o,W}of M.GG||[]){if(g.k==='h')g.pos=+(o.pos+dy).toFixed(3);else if(g.k==='v')g.pos=+(o.pos+dx).toFixed(3);else if(g.k==='a'){g.x=+(o.x+dx).toFixed(3);g.y=+(o.y+dy).toFixed(3)}else if(o.pts)g.pts=o.pts.map((p,i)=>W&&!W.has(i)?{...p}:{...p,x:p.x+dx,y:p.y+dy})}}
/* イラレと同じ：Shift で 45°きざみ（水平・垂直・斜め）に制限して動かす */
function c45(dx,dy){const L=Math.hypot(dx,dy);if(L<1e-9)return[dx,dy];const st=Math.PI/180*(+app.opt.snapAng||45),b0=cBase(),a=b0+Math.round((Math.atan2(dy,dx)-b0)/st)*st,c=Math.cos(a),sn=Math.sin(a),l=dx*c+dy*sn;return[Math.abs(c)<1e-9?0:l*c,Math.abs(sn)<1e-9?0:l*sn]}
/* Alt（Option）で離したら複製：動かした物はコピーとして残し、元は元の位置へ（パーツ・内部線・内部図形・ガイド） */
function mixDup(M,sel0){const pm={},st=app.st,nP=[],nK=[],nD=[],nT=[],pids=new Set((M.PZ||[]).map(z=>z.Q.id));
  for(const id of mixGet(sel0).T){const T=txOf(id);if(!T||T.p&&pids.has(T.p))continue;const c=JSON.parse(JSON.stringify(T));c.id=G.uid('tx');delete c.auto;st.texts.push(c);nT.push(c.id)}
  for(const z of M.PZ||[]){const C=app.clonePiece(z.Q,0,0);st.pieces.splice(st.pieces.indexOf(z.Q)+1,0,C);if(E.folDup)E.folDup(z.Q,C);nP.push(C.id);z.Q.ox=z.x;z.Q.oy=z.y}
  for(const k of mixGet(sel0).K){if(pids.has(k.p))continue;const Q=pc(k.p);if(!Q)continue;const ar=k.t==='line'?(Q.lines||[]):(Q.shapes||[]),it=ar.find(x=>x.id===k.id);if(!it)continue;const c=JSON.parse(JSON.stringify(it));c.id=G.uid(k.t==='line'?'l':'sh');if(c.path)c.path=pm[c.path]||(pm[c.path]=G.uid('lp'));ar.push(c);nK.push({p:Q.id,t:k.t,id:c.id})}
  for(const o of M.L||[]){o.pp.x=o.x;o.pp.y=o.y}
  for(const{g,o}of M.GG||[]){const c=JSON.parse(JSON.stringify(g));c.id=G.uid('gd');st.guides.push(c);nD.push(c.id);Object.assign(g,JSON.parse(JSON.stringify(o)))}
  return{nP,nK,nD,nT}}
/* ---------- 選択全体の変形（回転・拡大縮小・リフレクト）：パーツ・内部線・ガイドをいっしょに。ガイドもロックするまでは普通の線と同じに変形できる（イラレと同じ） ---------- */
function gLine(g){const v=E.view,vc={x:v.x+v.w/2,y:v.y+v.h/2};if(g.k==='h')return{x:vc.x,y:g.pos,dx:1,dy:0};if(g.k==='v')return{x:g.pos,y:vc.y,dx:0,dy:1};const a=(g.ang||0)*Math.PI/180;return{x:g.x,y:g.y,dx:Math.cos(a),dy:Math.sin(a)}}
const gInf=g=>g.k==='h'||g.k==='v'||g.k==='a';
function mixBox(s){const m=mixGet(s),pts=[];const fl=a=>{try{return G.flat(a)}catch(e){return a}};
  for(const id of m.P){const Q=pc(id);if(!Q)continue;for(const p of fl(Q.pts))pts.push({x:p.x+Q.ox,y:p.y+Q.oy})}
  for(const k of m.K){const Q=pc(k.p);if(!Q||m.P.includes(Q.id))continue;if(k.t==='line'){const L=(Q.lines||[]).find(x=>x.id===k.id);if(L)pts.push({x:L.a.x+Q.ox,y:L.a.y+Q.oy},{x:L.b.x+Q.ox,y:L.b.y+Q.oy})}else{const S2=(Q.shapes||[]).find(x=>x.id===k.id);if(S2)pts.push({x:S2.x+Q.ox,y:S2.y+Q.oy},{x:S2.x+S2.w+Q.ox,y:S2.y+S2.h+Q.oy})}}
  for(const id of m.T){const T=txOf(id),b=T&&PS.text.bb(T);if(b)pts.push({x:b.x0,y:b.y0},{x:b.x1,y:b.y1})}
  const inf=[];for(const id of m.D){const g=(app.st.guides||[]).find(x=>x.id===id);if(!g)continue;if(gInf(g))inf.push(g);else if(g.pts)for(const p of fl(g.pts))pts.push(p)}
  if(pts.length){const xs=pts.map(p=>p.x),ys=pts.map(p=>p.y),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);return{x0,y0,x1,y1,w:x1-x0,h:y1-y0,cx:(x0+x1)/2,cy:(y0+y1)/2}}
  if(!inf.length)return null;const v=E.view,vc={x:v.x+v.w/2,y:v.y+v.h/2};
  if(inf.length===1){const L=gLine(inf[0]),t=(vc.x-L.x)*L.dx+(vc.y-L.y)*L.dy;return{cx:L.x+L.dx*t,cy:L.y+L.dy*t,inf:true}}
  const H=inf.filter(g=>g.k==='h'),V2=inf.filter(g=>g.k==='v');const cy=H.length?(Math.min(...H.map(g=>g.pos))+Math.max(...H.map(g=>g.pos)))/2:vc.y,cx=V2.length?(Math.min(...V2.map(g=>g.pos))+Math.max(...V2.map(g=>g.pos)))/2:vc.x;return{cx,cy,inf:true}}
function gXf(g,o,T,V){if(gInf(o)){const L=gLine(o),p=T({x:L.x,y:L.y}),d=V({x:L.dx,y:L.dy});let ang=Math.atan2(d.y,d.x)*180/Math.PI;ang=((ang%180)+180)%180;for(const k of['pos','x','y','ang'])delete g[k];
    if(ang<1e-4||180-ang<1e-4){g.k='h';g.pos=+p.y.toFixed(3)}else if(Math.abs(ang-90)<1e-4){g.k='v';g.pos=+p.x.toFixed(3)}else{g.k='a';g.x=+p.x.toFixed(3);g.y=+p.y.toFixed(3);g.ang=+ang.toFixed(4)}}
  else if(o.pts)g.pts=o.pts.map(p=>{const q={...p,...T(p)};if(p.hi)q.hi=V(p.hi);if(p.ho)q.ho=V(p.ho);return q})}
function xOrig(s){const m=mixGet(s),O={P:[],K:[],D:[],T:[]};for(const id of m.T){const T=txOf(id);if(T&&!T.locked&&!(T.p&&m.P.includes(T.p))){const Q=T.p&&pc(T.p);O.T.push({T,o:JSON.parse(JSON.stringify(T)),dx:Q?Q.ox-(T.ox0||0):0,dy:Q?Q.oy-(T.oy0||0):0})}}for(const id of m.P){const Q=pc(id);if(Q&&!Q.locked)O.P.push({Q,orig:JSON.parse(JSON.stringify(Q))})}
  for(const k of m.K){const Q=pc(k.p);if(!Q||m.P.includes(Q.id)||Q.locked)continue;const ar=k.t==='line'?(Q.lines||[]):(Q.shapes||[]),it=ar.find(x=>x.id===k.id);if(it&&!it.locked)O.K.push({Q,it,o:JSON.parse(JSON.stringify(it)),t:k.t})}
  if(!app.opt.glock)for(const id of m.D){const g=(app.st.guides||[]).find(x=>x.id===id);if(g&&!g.locked)O.D.push({g,o:JSON.parse(JSON.stringify(g))})}return O}
function xApply(O,mode,c,T,V,arg){for(const{Q,orig}of O.P){if(mode==='rot')rotPiece(Q,orig,c,arg);else if(mode==='scl')scalePiece(Q,orig,{x:c.x-orig.ox,y:c.y-orig.oy},arg[0],arg[1])}
  for(const{Q,it,o,t}of O.K){const W=p=>({x:p.x+Q.ox,y:p.y+Q.oy}),Lc=p=>({x:p.x-Q.ox,y:p.y-Q.oy});if(t==='line'){it.a={...o.a,...Lc(T(W(o.a)))};it.b={...o.b,...Lc(T(W(o.b)))}}else{const cc=Lc(T(W({x:o.x+o.w/2,y:o.y+o.h/2}))),k=mode==='scl'?arg:[1,1];it.w=Math.abs(o.w*k[0]);it.h=Math.abs(o.h*k[1]);it.x=cc.x-it.w/2;it.y=cc.y-it.h/2}}
  /* 文字：位置を合わせて動かし、拡大・縮小なら文字の大きさも変える */for(const{T:X,o,dx,dy}of O.T||[]){const q=T({x:o.x+dx,y:o.y+dy});X.x=+(q.x-dx).toFixed(3);X.y=+(q.y-dy).toFixed(3);if(mode==='scl'){const f=Math.sqrt(Math.abs(arg[0]*arg[1]))||1,sc=v=>+(v*f).toFixed(4);X.s=sc(o.s||.42);for(const k of['ld','w','li','ri','fi','pb','pa','bs'])if(o[k])X[k]=sc(o[k]);if(o.runs)X.runs=o.runs.map(r=>r.s?{...r,s:sc(r.s)}:r)}}
  for(const{g,o}of O.D)gXf(g,o,T,V)}
function xRefl(horiz,piv){const s0=app.sel,b=mixBox(s0);if(!b)return false;const c=piv||{x:b.cx,y:b.cy},O=xOrig(s0);if(!O.P.length&&!O.K.length&&!O.D.length&&!O.T.length)return false;
  const T=horiz?(p=>({x:p.x,y:2*c.y-p.y})):(p=>({x:2*c.x-p.x,y:p.y})),V=horiz?(v=>({x:v.x,y:-v.y})):(v=>({x:-v.x,y:v.y}));
  app.apply(()=>{for(const{Q,orig}of O.P){if(horiz)rotPiece(Q,orig,c,180);G.mirror(Q);Q.ox=2*c.x-Q.ox;for(const m of app.st.seams)for(const x of[m.a,m.b])for(const q of G.parts(x))if(q.p===Q.id&&!q.line){const f=q.from;q.from=q.to;q.to=f}}
    xApply({P:[],K:O.K,D:O.D,T:O.T},'ref',c,T,V);return true});return true}
E.mixBox=mixBox;E.xRefl=xRefl;E.gXf=gXf;E.gLine=gLine;E.rehostLines=rehostLines;
/* 数字で回す・拡大縮小・移動（選んでいる物をまとめて。ガイドも） */
E.xRot=(deg,piv)=>{const b=mixBox();if(!b)return false;const c=piv||{x:b.cx,y:b.cy},O=xOrig(),a=deg*Math.PI/180,co=Math.cos(a),si=Math.sin(a),V=v=>({x:v.x*co-v.y*si,y:v.x*si+v.y*co}),T=p=>{const r=V({x:p.x-c.x,y:p.y-c.y});return{x:c.x+r.x,y:c.y+r.y}};app.apply(()=>{xApply(O,'rot',c,T,V,deg);return true});return true};
E.xScale=(sx,sy,piv)=>{const b=mixBox();if(!b)return false;const c=piv||{x:b.cx,y:b.cy},O=xOrig(),V=v=>({x:v.x*sx,y:v.y*sy}),T=p=>({x:c.x+(p.x-c.x)*sx,y:c.y+(p.y-c.y)*sy});app.apply(()=>{xApply(O,'scl',c,T,V,[sx,sy]);return true});return true};
/* シアー（a＝角度・ax＝方向）と、1つずつの中心で変形（個別に変形）。内部線・ガイド・文字用 */
E.xShear=(deg,axd,piv)=>{const b=mixBox();if(!b)return false;const c=piv||{x:b.cx,y:b.cy},O=xOrig(),k=Math.tan(deg*Math.PI/180),t=axd*Math.PI/180,co=Math.cos(t),si=Math.sin(t),V=v=>({x:v.x*(1-k*co*si)+v.y*k*co*co,y:-v.x*k*si*si+v.y*(1+k*co*si)}),T=p=>{const r=V({x:p.x-c.x,y:p.y-c.y});return{x:c.x+r.x,y:c.y+r.y}};app.apply(()=>{xApply(O,'shr',c,T,V);return true});return true};
E.xIndiv=v=>{const M=mixGet(),S=[...M.D.map(g=>({type:'guide',g})),...M.T.map(t=>({type:'text',t}))],pth=new Map();for(const k of M.K){const L=k.t==='line'&&((pc(k.p)||{}).lines||[]).find(x=>x.id===k.id),key=L&&L.path?k.p+L.path:k.id;if(!pth.has(key))pth.set(key,[]);pth.get(key).push(k)}for(const K of pth.values())S.push(mixMake({P:[],K,D:[]}));
  const sx=v.sx/100,sy=v.sy/100,a=-v.a*Math.PI/180,co=Math.cos(a),si=Math.sin(a),V=h=>({x:co*sx*h.x-si*sy*h.y,y:si*sx*h.x+co*sy*h.y});app.apply(()=>{for(const s of S){const b=mixBox(s);if(!b)continue;const c={x:b.cx,y:b.cy},T=p=>{const r=V({x:p.x-c.x,y:p.y-c.y});return{x:c.x+r.x+v.dx,y:c.y+r.y+v.dy}};xApply(xOrig(s),'scl',c,T,V,[sx,sy])}return S.length>0});return true};
E.gEdge=gEdge;E.gqGet=gqGet;E.gPick=gPick;
E.xMove=(dx,dy,copy)=>{const M=mixMoveList();app.apply(()=>{mixApply(M,dx,dy);if(copy){const n=mixDup(M,app.sel);app.sel=mixMake({P:n.nP,K:n.nK,D:n.nD,T:n.nT});mixApply({PZ:[],L:[],GG:[]},0,0)}return true});return true};
/* ガイドが範囲にかかっているか */
function guideInRect(g,r){const x1=r.x+r.w,y1=r.y+r.h;if(g.k==='a'){const L=gLine(g),sd=[[r.x,r.y],[x1,r.y],[x1,y1],[r.x,y1]].map(([x,y])=>(x-L.x)*L.dy-(y-L.y)*L.dx);return Math.min(...sd)<=0&&Math.max(...sd)>=0}if(g.k==='h')return g.pos>=r.y&&g.pos<=y1;if(g.k==='v')return g.pos>=r.x&&g.pos<=x1;const F=g.pts||[];if(!F.length)return false;const ob={pts:F,ox:0,oy:0,open:!g.closed,hollow:true};try{return hitsRect(ob,r)}catch(e){return F.some(p=>p.x>=r.x&&p.x<=x1&&p.y>=r.y&&p.y<=y1)}}
E.mixDup=mixDup;E.mixGet=mixGet;E.mixMake=mixMake;E.mixMany=mixMany;E.mixMoveList=mixMoveList;E.mixApply=mixApply;
PS.editor=E;for(const ty of ['keydown','keyup'])window.addEventListener(ty,e=>{if(e.key!=='Alt')return;const a=ty==='keydown';if(E.altNow===a)return;E.altNow=a;if(drag)render()});
})();
