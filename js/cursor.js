/* ===== カーソル（イラレと同じ考え方）：ツールと、マウスの下にある物・押しているキー・ドラッグ中の動きで形を変える。
   どの背景でも見えるよう、黒い線に白いふちを付けて描く（形はこのアプリで描いたオリジナル） ===== */
(()=>{const svg=document.getElementById('svg');if(!svg)return;
const W='#fff',K='#111';
const url=(body,hx,hy,fb)=>`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">${body}</svg>`)}") ${hx} ${hy}, ${fb||'default'}`;
const o=(d,fill,sw)=>`<path d="${d}" fill="${fill||'none'}" stroke="${W}" stroke-width="${(sw||1.3)+2.2}" stroke-linejoin="round" stroke-linecap="round"/><path d="${d}" fill="${fill||'none'}" stroke="${K}" stroke-width="${sw||1.3}" stroke-linejoin="round" stroke-linecap="round"/>`;
const ARROW='M4 3L4 21L8.6 16.6L11.6 23.4L14.4 22.2L11.4 15.6L17.6 15.6Z';
const arrowB=`<path d="${ARROW}" fill="${K}" stroke="${W}" stroke-width="1.4" stroke-linejoin="round"/>`,arrowW=`<path d="${ARROW}" fill="${W}" stroke="${K}" stroke-width="1.4" stroke-linejoin="round"/>`;
const sqB=`<rect x="18.5" y="18.5" width="6" height="6" fill="${K}" stroke="${W}" stroke-width="1.2"/>`,sqW=`<rect x="18.5" y="18.5" width="6" height="6" fill="${W}" stroke="${K}" stroke-width="1.2"/>`;
/* イラレと同じ考え方の小さい矢印：先が細くて、まわりがよく見える。右下のしるしで、いま何をさわっているかがわかる（□ アンカー・／ 辺や線・○ ハンドル・■ 塗り／物全体） */
const sm=(w,mark)=>`<path d="${ARROW}" transform="translate(-1 -.4) scale(.74)" fill="${w?W:K}" stroke="${w?K:W}" stroke-width="1.7" stroke-linejoin="round"/>${mark||''}`,mkPt=`<rect x="14" y="13.5" width="5.5" height="5.5" fill="${W}" stroke="${W}" stroke-width="3.2"/><rect x="14" y="13.5" width="5.5" height="5.5" fill="${W}" stroke="${K}" stroke-width="1.3"/>`,mkOb=`<rect x="14" y="13.5" width="5" height="5" fill="${K}" stroke="${W}" stroke-width="1.2"/>`,mkEd=o('M13.5 19.5L20 13','none',1.8),mkHd=`<circle cx="16.5" cy="16.5" r="2.7" fill="${W}" stroke="${W}" stroke-width="3.2"/><circle cx="16.5" cy="16.5" r="2.7" fill="${W}" stroke="${K}" stroke-width="1.3"/>`;
const plus=`${o('M22 18v8M18 22h8','none',1.4)}`,minus=`${o('M18 22h8','none',1.4)}`,dup=`${o('M17 21l3-3M17 21l3 3M27 21l-3-3M27 21l-3 3M17 21h10','none',1.1)}`;
/* 細い十字（描く系）：真ん中は空けて、点を置く場所がよく見えるように */
const cross=`${o('M16 3v9M16 20v9M3 16h9M20 16h9','none',1.1)}<circle cx="16" cy="16" r="1.1" fill="${K}" stroke="${W}" stroke-width=".8"/>`;
const tag=g=>`<g transform="translate(19 19)">${g}</g>`;
const G={rect:o('M1 1h9v7H1z','rgba(255,255,255,.9)',1.1),ell:o('M5.5 1a4.5 3.6 0 1 0 .01 0z','rgba(255,255,255,.9)',1.1),poly:o('M5.5 0.5L10.5 4.2 8.6 9.8H2.4L.5 4.2z','rgba(255,255,255,.9)',1.1),star:o('M5.5 0.5l1.5 3.4 3.6.3-2.8 2.3.9 3.5-3.2-1.9-3.2 1.9.9-3.5L.4 4.2 4 3.9z','rgba(255,255,255,.9)',1),
  line:o('M1 9L10 1','none',1.3),sew:o('M1 3h10M1 8h10M3 3v5M6 3v5M9 3v5','none',1),dart:o('M1 1L5.5 10L10 1','none',1.2),notch:o('M5.5 0v10M2 3l3.5-3 3.5 3','none',1.2),btn:`<circle cx="5.5" cy="5.5" r="4.6" fill="#fff" stroke="${K}" stroke-width="1.1"/><circle cx="4" cy="5.5" r=".9" fill="${K}"/><circle cx="7" cy="5.5" r=".9" fill="${K}"/>`,
  stitch:o('M0 5h2.5M4 5h2.5M8 5h2.5','none',1.4),sa:o('M1 1h9v9H1z','none',1)+o('M3 3h5v5H3z','none',.8),knife:o('M1 10L9 2l1.5 1.5L3 11z','#fff',1),cut:o('M2 2l7 7M9 2L2 9','none',1.2),measure:o('M0.5 7.5L7.5 .5l3 3-7 7zM3 5l1.2 1.2M5 3l1.2 1.2','#fff',.9),
  print:o('M1 1h9v9H1zM1 7l3-3 3 3 2-2 1 1','#fff',.9),pleat:o('M1 1v9M4 1l2 9M7 1v9M10 1l-2 9','none',1),tuck:o('M1 10L5.5 1 10 10','none',1.2),zip:o('M5.5 0v11M3.5 2h4M3.5 5h4M3.5 8h4','none',1),fsew:o('M1 9C3 1 8 10 10 2','none',1.2),guide:o('M5.5 0v11M0 5.5h11','none',1)+`<path d="M5.5 0v11M0 5.5h11" stroke="#3fd0ff" stroke-width="1"/>`};
const penBody=(extra)=>`<g transform="translate(1 1)">${o('M3 3L13 7.5L10.5 10L13.5 13L13 13.5L10 10.5L7.5 13Z','#fff',1.2)}${o('M3 3L7.6 7.6','none',1)}<circle cx="8" cy="8" r="1.1" fill="${K}"/></g>${extra||''}`;
const C={
  arrowB:url(sm(0),2,2),arrowBobj:url(sm(0,mkOb),2,2),arrowBpt:url(sm(0,mkPt),2,2),arrowBed:url(sm(0,mkEd),2,2),arrowBdup:url(sm(0,`<g transform="translate(-3 -4)">${dup}</g>`),2,2),
  arrowW:url(sm(1),2,2),arrowWpt:url(sm(1,mkPt),2,2),arrowWpath:url(sm(1,mkEd),2,2),arrowWobj:url(sm(1,mkOb),2,2),arrowWhd:url(sm(1,mkHd),2,2),arrowWdup:url(sm(1,`<g transform="translate(-3 -4)">${dup}</g>`),2,2),
  cross:url(cross,16,16,'crosshair'),
  pen:url(penBody(o('M18 18l7 7M25 18l-7 7','none',1.3)),2,2,'crosshair'),penDraw:url(penBody(),2,2,'crosshair'),
  text:url(o('M11 5h3.5M17.5 5H21M16 5v22M11 27h3.5M17.5 27H21','none',1.4),16,16,'text'),
  /* 手のひら（イラレと同じく自分で描いた手の形） */hand:url(o('M10 17V8.5a1.5 1.5 0 0 1 3 0V15M13 14V6.5a1.5 1.5 0 0 1 3 0V14M16 14V7.5a1.5 1.5 0 0 1 3 0V15M19 15v-4.5a1.5 1.5 0 0 1 3 0V19c0 4.5-3 8-7.5 8-3.2 0-4.8-1.6-6.6-4.3L5 17.6a1.6 1.6 0 0 1 2.6-1.8L10 18','#fff',1.2),15,15,'grab'),handDown:url(o('M9 16.5V13a1.5 1.5 0 0 1 3 0M12 13v-1a1.5 1.5 0 0 1 3 0v1M15 12.5a1.5 1.5 0 0 1 3 0v1M18 13.5a1.5 1.5 0 0 1 3 0V19c0 4.5-3 8-7.5 8-3.2 0-4.8-1.6-6.6-4.3L6 19.5c-.6-1.2.4-2.6 1.7-2.3L9 17.5','#fff',1.2),15,15,'grabbing'),
  /* 文字ツール：閉じた形のふち＝エリア内文字（かっこ付き）、線の上＝パス上文字（波線付き）、何もない所＝点線の四角付き */
  textArea:url(o('M11 5h3.5M17.5 5H21M16 5v22M11 27h3.5M17.5 27H21','none',1.4)+o('M8 10c-3 3-3 9 0 12M24 10c3 3 3 9 0 12','none',1.1),16,16,'text'),
  textPath:url(o('M11 5h3.5M17.5 5H21M16 5v22M11 27h3.5M17.5 27H21','none',1.4)+o('M3 30c3-3 5 3 8 0s5-3 8 0','none',1.1),16,16,'text'),
  textNew:url(o('M11 5h3.5M17.5 5H21M16 5v22M11 27h3.5M17.5 27H21','none',1.4)+`<rect x="6" y="11" width="20" height="11" fill="none" stroke="${K}" stroke-width="1" stroke-dasharray="2 2"/>`,16,16,'text'),
  zoomIn:url(`<circle cx="12" cy="12" r="7.5" fill="rgba(255,255,255,.75)" stroke="${W}" stroke-width="3.6"/><circle cx="12" cy="12" r="7.5" fill="none" stroke="${K}" stroke-width="1.5"/>${o('M17.6 17.6L26 26','none',2.4)}${o('M12 8.5v7M8.5 12h7','none',1.4)}`,12,12,'zoom-in'),
  zoomOut:url(`<circle cx="12" cy="12" r="7.5" fill="rgba(255,255,255,.75)" stroke="${W}" stroke-width="3.6"/><circle cx="12" cy="12" r="7.5" fill="none" stroke="${K}" stroke-width="1.5"/>${o('M17.6 17.6L26 26','none',2.4)}${o('M8.5 12h7','none',1.4)}`,12,12,'zoom-out'),
  eyedrop:url(o('M4 28l2-5L18 11l3 3L9 26zM18 11l3-3a2.1 2.1 0 0 1 3 3l-3 3','#fff',1.2),4,28,'crosshair'),
  rot:url(o('M8 20A9 9 0 1 1 22 23','none',1.5)+o('M22 23l-4.6 .6M22 23l.4-4.6','none',1.5)+`<circle cx="16" cy="16" r="1" fill="${K}"/>`,16,16,'crosshair'),
  scaleT:url(cross+tag(o('M1 10L10 1M5 1h5v5M1 5v5h5','none',1.1)),16,16,'crosshair'),reflT:url(cross+tag(o('M5.5 0v11M4 2L1 5.5 4 9M7 2l3 3.5L7 9','none',1)),16,16,'crosshair'),
  move:url(arrowB+dup.replace(/./g,c=>c),4,3)
};
for(const k in G)C['x_'+k]=url(cross+tag(G[k]),16,16,'crosshair');
/* 大きさを変える両矢印（向きは 0°・45°・90°・135°） */
const RS={};for(const a of [0,45,90,135])RS[a]=url(`<g transform="rotate(${a} 16 16)">${o('M5 16h22M5 16l4-4M5 16l4 4M27 16l-4-4M27 16l-4 4','none',1.5)}</g>`,16,16,'move');
const resize=h=>({n:90,s:90,e:0,w:0,ne:135,sw:135,nw:45,se:45}[h]??0);
/* ツール → 描く系のしるし */
const TT={mkl:'x_line',grainT:'x_line',mke:'x_line',lentool:'x_measure',lenlab:'x_measure',arealab:'x_measure',dim:'x_measure',notchN:'x_notch',slant:'rot',hline:'x_line',cmt:'x_line',pnum:'arrowBobj',rect:'x_rect',rrect:'x_rect',ellipse:'x_ell',poly:'x_poly',star:'x_star',iline:'x_line',irect:'x_rect',iell:'x_ell',ipoly:'x_poly',sew:'x_sew',msew:'x_sew',esew:'arrowB',fsew:'x_fsew',zip:'x_zip',dart:'x_dart',tuck:'x_tuck',pleat:'x_pleat',notch:'x_notch',button:'x_btn',btnF:'x_btn',bhole:'x_btn',bholeF:'x_btn',stitch:'x_stitch',print:'x_print',satool:'x_sa',knife:'x_knife',knifef:'x_knife',scissors:'x_cut',eraser:'x_knife',peras:'x_knife',measure:'x_measure',seg:'arrowW',lasso:'arrowW',curve:'penDraw',pencil:'x_line',smooth:'x_line',trace:'x_line',ptrans:'arrowB',scale:'scaleT',reflect:'reflT',rotate:'rot',aadd:'pen',adel:'pen',aconv:'pen',text:'text',eyedrop:'eyedrop',hand:'hand',zoom:'zoomIn',guide:'x_guide',grect:'x_guide',gell:'x_guide'};
const GT2={grect:'grect',gell:'gell'};let alt=false,down=false,last=null;
const pick=(t)=>{const app=window.__ps&&window.__ps.app,E=PS.editor;if(!app||!E)return null;const tool=GT2[app.toolRaw]||app.tool,dk=E.dragK&&E.dragK();
  if(E.isSpace&&E.isSpace())return E.cmd||dk==='zoom'?(alt?C.zoomOut:C.zoomIn):down?C.handDown:C.hand;
  if(dk){if(dk==='xbb'||dk==='bbs')return RS[resize(E.dragHk()||'e')];if(dk==='rot'||dk==='xrot'||dk==='mrot'||dk==='rotate')return C.rot;if(dk==='scl'||dk==='txscl')return C.scaleT;if(dk==='refl')return C.reflT;if(dk==='marq')return tool==='direct'?C.arrowW:tool==='select'?C.arrowB:null;if(tool!=='select'){/* 動かしている間も、点・辺・ハンドルのどれを持っているかを出したままに */if(dk==='hd'||dk==='pull')return C.arrowWhd;if(!alt&&['pt','pts','cpt','lend','gpt'].includes(dk))return C.arrowWpt;if(['seg','gseg','bend'].includes(dk))return C.arrowWpath}if(['move','mix','pts','pt','guide','btn','lmove','sadrag'].includes(dk))return tool==='direct'?(alt?C.arrowWdup:C.arrowW):(alt?C.arrowBdup:C.arrowB)}
  const c=x=>t&&t.closest&&t.closest(x);
  if(tool==='select'||tool==='direct'||tool==='ptrans'){const bh=c('.bbh');if(bh)return RS[resize(bh.dataset.h)];if(c('.bbr'))return C.rot;
    if(c('.glH'))return C.rot;if(c('.glE'))return tool==='direct'?C.arrowW:C.arrowBobj;const hk=E.hitKind?E.hitKind(t,lastQ):null;if(tool==='select'){if(hk==='pt'||c('.pt,.hd,.ctr,.ctr2'))return alt?C.arrowBdup:C.arrowBpt;if(hk==='eh')return alt?C.arrowBdup:C.arrowBed;if(c('.pc,.eh,.ilh,.ish,.glh,.gl,.memo,.bth,.prh,.sth,.nth,.smh,.sm'))return alt?C.arrowBdup:C.arrowBobj;return C.arrowB}
    if(hk==='hd')return C.arrowWhd;if(hk==='pt'||c('.ctr,.ctr2'))return alt?C.arrowWhd:C.arrowWpt;if(hk==='eh')return alt?C.arrowWdup:C.arrowWpath;if(c('.pc'))return alt?C.arrowWdup:C.arrowWobj;return C.arrowW}
  if(tool==='pen')return E.isPen&&E.isPen()?C.penDraw:C.pen;
  if(E.cutting&&E.cutting())return C.penDraw;
  if(tool==='text'){/* 入力中は、クリックしても新しい文字にならないので点線の枠を出さない */if(E.editTx||c('.memo'))return C.text;const ep=lastQ&&E.txEdgeAt?E.txEdgeAt(lastQ):null;if(ep)return ep.P.kind==='line'&&ep.P.open?C.textPath:C.textArea;return C.textNew}
  /* イラレと同じ：回転・拡大縮小・リフレクトはふだん細い十字、ドラッグ中だけ形が変わる */if(['rotate','scale','reflect','slant'].includes(tool))return C.cross;
  if(tool==='zoom')return alt?C.zoomOut:C.zoomIn;if(tool==='hand')return down?C.handDown:C.hand;
  /* 置いたボタン・ボタンホールの上では、つかんで動かせる矢印 */if(PS.buttons.isTool(tool)&&c('.bth'))return alt?C.arrowBdup:C.arrowBobj;
  const k=TT[tool];return k?C[k]:C.cross};
const apply=t=>{if(svg.dataset.pc&&!(PS.editor&&PS.editor.isSpace&&PS.editor.isSpace())){svg.classList.remove('cz');return}const cur=pick(t);if(!cur){svg.classList.remove('cz');return}if(cur!==last){last=cur;svg.style.setProperty('--cur',cur)}svg.classList.add('cz')};
let lt=null,lastQ=null;svg.addEventListener('pointermove',e=>{alt=e.altKey;lt=e.target;const E=PS.editor,v=E&&E.view,r=svg.getBoundingClientRect();if(v&&r.width)lastQ={x:v.x+(e.clientX-r.left)/r.width*v.w,y:v.y+(e.clientY-r.top)/r.height*v.h};apply(e.target)});svg.addEventListener('pointerdown',e=>{down=true;alt=e.altKey;setTimeout(()=>apply(lt||e.target))});addEventListener('pointerup',()=>{down=false;setTimeout(()=>apply(lt))});
addEventListener('keydown',e=>{if(e.key==='Alt'){alt=true;apply(lt)}if(e.key===' ')setTimeout(()=>apply(lt))});addEventListener('keyup',e=>{if(e.key==='Alt'){alt=false;apply(lt)}if(e.key===' ')setTimeout(()=>apply(lt))});
svg.addEventListener('pointerleave',()=>{lt=null});
PS.cursorFor=()=>pick(lt);PS.cursorCatalog=C;
/* ツールを変えた時もすぐ形を変える */new MutationObserver(()=>apply(lt)).observe(svg,{attributes:true,attributeFilter:['data-tool','data-pc']});
})();
