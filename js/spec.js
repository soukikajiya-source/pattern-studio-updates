/* 仕様書（テックパック）：型紙と3Dから画像・寸法・資材・縫製を取り込んで、1枚ずつのシートに書けるページ。印刷でPDFにもできる */
(()=>{
const X=()=>window.__ps,A=()=>X().app,G=()=>PS.G,$=s=>document.querySelector(s);
const esc=t=>String(t??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const today=()=>{const d=new Date();return `${d.getFullYear()}/${String(d.getMonth()+1).padStart(2,'0')}/${String(d.getDate()).padStart(2,'0')}`};
const blank=()=>({info:{style:'',name:'',brand:'',season:'',date:today(),designer:'',sizes:'',base:'',fabric:'',status:'サンプル'},imgs:{},pom:[],bom:[],sew:[],notes:'',calls:[]});
const spec=()=>{const st=A().st;if(!st.spec)st.spec=blank();const s=st.spec;s.info=Object.assign(blank().info,s.info||{});s.imgs=s.imgs||{};for(const k of ['pom','bom','sew','calls'])s[k]=s[k]||[];return s};
const commit=fn=>{const app=A();app.apply(()=>{fn(spec());return true})};
const n1=v=>(Math.round(v*10)/10).toFixed(1);

/* ---------- 型紙から取り込む ---------- */
function sizesOf(){const gr=A().st.grading;return gr&&gr.sizes&&gr.sizes.length?gr.sizes:[null]}
function autoPOM(){const app=A(),st=app.st,sz=sizesOf(),rows=[];const fab=st.pieces.filter(P=>!G().isLine(P)&&P.pts&&P.pts.length>2&&!P.hidden);
  for(const P of fab){const v=k=>sz.map(s=>{const Q=s?G().graded(P,s):P,b=G().bbox(G().flat(Q.pts));return n1(k==='w'?b.w:b.h)});rows.push({name:`${P.name}：幅`,v:v('w'),tol:'0.5',note:'',auto:1});rows.push({name:`${P.name}：丈`,v:v('h'),tol:'0.5',note:'',auto:1})}
  st.seams.forEach((m,k)=>{if(m.kind)return;const len=x=>{let t=0;for(const q of G().parts(x)){const P=st.pieces.find(p=>p.id===q.p);if(!P)continue;const sp=G().sidePts(P,q);if(sp)t+=G().polyLen(sp)}return t};const nm=x=>{const q=G().parts(x)[0],P=q&&st.pieces.find(p=>p.id===q.p);return P?P.name:'?'};
    rows.push({name:`縫い目${k+1}：${nm(m.a)}／${nm(m.b)}`,v:sz.map(()=>`${n1(len(m.a))} / ${n1(len(m.b))}`),tol:'0.3',note:'',auto:1})});
  return rows}
function autoBOM(){const app=A(),st=app.st,C=PS.cloth,g=new Map();for(const P of st.pieces){if(G().isLine(P)||P.hidden||!P.pts||P.pts.length<3)continue;const f=(C.FAB[P.fabric]||{}).name||P.fabric||'生地',k=f+'|'+(P.color||'');if(!g.has(k))g.set(k,{item:'表地',material:f,color:P.color||'',qty:0,parts:[]});const o=g.get(k);o.parts.push(P.name);const b=G().bbox(G().flat(P.pts));o.qty+=b.w*b.h/10000}
  const rows=[...g.values()].map(o=>({item:o.item,material:o.material,color:o.color,qty:`約 ${n1(o.qty*1.15)} m²（${o.parts.length}パーツ）`,supplier:'',note:o.parts.join('、'),auto:1}));
  const fuse=st.pieces.filter(P=>P.fuse);if(fuse.length)rows.push({item:'接着芯',material:'',color:'',qty:`${fuse.length}パーツ`,supplier:'',note:fuse.map(P=>P.name).join('、'),auto:1});
  let btn=0,hole=0;for(const P of st.pieces)for(const B of P.buttons||[])B.kind==='hole'?hole++:btn++;if(btn)rows.push({item:'ボタン',material:'',color:'',qty:`${btn}個`,supplier:'',note:hole?`ボタンホール ${hole}`:'',auto:1});
  const zip=st.seams.filter(m=>m.kind==='zipper');if(zip.length)rows.push({item:'ファスナー',material:'',color:zip[0].zc||'',qty:`${zip.length}本`,supplier:'',note:'',auto:1});
  rows.push({item:'縫い糸',material:'ポリエステル #60',color:'生地に合わせる',qty:'',supplier:'',note:'',auto:1});return rows}
function autoSEW(){const app=A(),st=app.st,ST=app.STYPE||{},rows=[];st.seams.forEach((m,k)=>{const nm=x=>[...new Set(G().parts(x).map(q=>(st.pieces.find(p=>p.id===q.p)||{}).name).filter(Boolean))].join('・');
    const kind=m.kind==='dart'?'ダーツ':m.kind==='tuck'?'タック':m.kind==='pleat'?'プリーツ':m.kind==='zipper'?'ファスナー付け':(ST[m.stype||'plain']||'地縫い');rows.push({part:`${k+1}. ${nm(m.a)} ／ ${nm(m.b)}`,method:kind,note:m.pucker?`パッカリング ${m.pucker}%`:'',auto:1})});
  for(const P of st.pieces)for(const S of P.stitches||[])rows.push({part:`${P.name}`,method:`ステッチ（端から ${S.off??''}cm・針目 ${S.len??''}cm）`,note:'',auto:1});return rows}
function patternURL(){const s=A().svgString&&A().svgString();if(!s)return null;return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s.replace(/<svg /,'<svg style="background:#fff" '))}

/* ---------- 画面 ---------- */
const img=(k,label)=>{const s=spec(),u=s.imgs[k];return `<figure class="spimg" data-img="${k}">${u?`<img src="${u}" alt="${esc(label)}">`:`<div class="spph">${esc(label)}<br><small>上の「取り込む」か、ここに画像をドロップ</small></div>`}<figcaption>${esc(label)}${u?` <button class="spx" data-rm="${k}" title="外す">×</button>`:''}</figcaption></figure>`};
const fld=(k,l,w)=>`<label class="spf"${w?` style="grid-column:span ${w}"`:''}><span>${esc(l)}</span><input data-info="${k}" value="${esc(spec().info[k])}"></label>`;
function tbl(key,cols,rows){return `<table class="sptb" data-tb="${key}"><thead><tr>${cols.map(c=>`<th>${esc(c[1])}</th>`).join('')}<th class="spop"></th></tr></thead><tbody>${rows.map((r,i)=>`<tr>${cols.map(([k])=>{const v=k.startsWith('v')&&Array.isArray(r.v)?r.v[+k.slice(1)]:r[k];return `<td><input data-r="${i}" data-c="${k}" value="${esc(v)}"></td>`}).join('')}<td class="spop"><button class="spx" data-del="${key}:${i}" title="行を削除">×</button></td></tr>`).join('')}</tbody></table><button class="btn spadd" data-add="${key}">＋ 行を追加</button>`}
function draw(){const el=$('#spec');if(!el||!A()||!A().st)return;const s=spec(),I=s.info,sz=sizesOf();
  const head=(t,pg)=>`<header class="sphd"><div><b>${esc(I.brand||'BRAND')}</b> ${esc(I.season)}</div><div class="spt">${esc(t)}</div><div>品番 ${esc(I.style||'—')}　${esc(I.name)}　${pg}</div></header>`;
  el.innerHTML=`<div class="spbar"><b>仕様書</b><span class="spsp"></span>
    <button class="btn" data-act="cap3d">3Dから画像を取り込む</button><button class="btn" data-act="pat">型紙から取り込む（画像・寸法・資材・縫製）</button>
    <label class="btn" style="cursor:pointer">スケッチ・参考画像を追加<input type="file" accept="image/*" data-file="sketch" hidden></label>
    <button class="btn primary" data-act="print">印刷・PDF</button></div>
  <div class="sppages">
   <section class="sppage">${head('1. 基本情報・デザイン','1/4')}
    <div class="spgrid">${fld('style','品番')}${fld('name','品名',2)}${fld('brand','ブランド')}${fld('season','シーズン')}${fld('date','日付')}${fld('designer','デザイナー')}${fld('status','段階')}${fld('sizes','サイズ展開',2)}${fld('base','基準サイズ')}${fld('fabric','主な生地',2)}</div>
    <div class="spimgs">${img('front','正面（3D）')}${img('back','背面（3D）')}${img('side','横（3D）')}${img('sketch','スケッチ・参考')}</div></section>
   <section class="sppage">${head('2. 型紙・寸法表','2/4')}
    <div class="sp2">${img('pattern','型紙（全パーツ）')}<div class="sptbw"><h4>寸法表（cm）</h4>${tbl('pom',[['name','測る所'],...sz.map((z,i)=>['v'+i,z||'寸法']),['tol','許容差 ±'],['note','メモ']],s.pom)}</div></div></section>
   <section class="sppage">${head('3. 資材（BOM）','3/4')}${tbl('bom',[['item','資材'],['material','品名・素材'],['color','色'],['qty','用尺・数量'],['supplier','仕入れ先'],['note','使う所・メモ']],s.bom)}</section>
   <section class="sppage">${head('4. 縫製仕様・メモ','4/4')}${tbl('sew',[['part','縫う所'],['method','縫い方'],['note','メモ']],s.sew)}
    <h4>メモ・注意点</h4><textarea class="spnote" data-notes>${esc(s.notes)}</textarea></section>
  </div>`}

function capture(){const app=A();if(!app.shot3D){X().toast('3Dが準備できていません');return}const u={front:app.shot3D('front'),back:app.shot3D('back'),side:app.shot3D('side')};commit(s=>Object.assign(s.imgs,u));draw();X().toast('3Dの正面・背面・横を取り込みました')}
function fromPattern(){const u=patternURL();const keep=(arr,auto)=>[...auto,...arr.filter(r=>!r.auto)];commit(s=>{if(u)s.imgs.pattern=u;s.pom=keep(s.pom,autoPOM());s.bom=keep(s.bom,autoBOM());s.sew=keep(s.sew,autoSEW());const gr=A().st.grading;if(gr&&gr.sizes&&!s.info.sizes){s.info.sizes=gr.sizes.join('・');s.info.base=gr.base||''}if(!s.info.fabric){const f=s.bom.find(r=>r.item==='表地');if(f)s.info.fabric=f.material}});draw();X().toast('型紙から画像・寸法表・資材・縫製を取り込みました（自分で足した行はそのまま）')}
function readImg(file,k){if(!file||!/^image\//.test(file.type))return;const fr=new FileReader();fr.onload=()=>{const im=new Image();im.onload=()=>{const c=document.createElement('canvas'),sc=Math.min(1,1600/Math.max(im.width,im.height));c.width=im.width*sc;c.height=im.height*sc;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);const u=c.toDataURL('image/jpeg',.88);commit(s=>{s.imgs[k]=u});draw()};im.src=fr.result};fr.readAsDataURL(file)}

function bind(){const el=$('#spec');if(!el||el.__b)return;el.__b=1;
  el.addEventListener('click',e=>{const t=e.target,a=t.closest('[data-act]');if(a){const k=a.dataset.act;if(k==='cap3d')capture();if(k==='pat')fromPattern();if(k==='print'){document.body.classList.add('printSpec');setTimeout(()=>{window.print();setTimeout(()=>document.body.classList.remove('printSpec'),400)},50)}return}
    const ad=t.closest('[data-add]');if(ad){const k=ad.dataset.add,sz=sizesOf();commit(s=>{s[k].push(k==='pom'?{name:'',v:sz.map(()=>''),tol:'',note:''}:k==='bom'?{item:'',material:'',color:'',qty:'',supplier:'',note:''}:{part:'',method:'',note:''})});draw();return}
    const dl=t.closest('[data-del]');if(dl){const [k,i]=dl.dataset.del.split(':');commit(s=>{s[k].splice(+i,1)});draw();return}
    const rm=t.closest('[data-rm]');if(rm){commit(s=>{delete s.imgs[rm.dataset.rm]});draw();return}});
  el.addEventListener('change',e=>{const t=e.target;if(t.dataset.file){readImg(t.files[0],t.dataset.file);return}
    if(t.dataset.info){const k=t.dataset.info,v=t.value;commit(s=>{s.info[k]=v});if(['brand','season','style','name'].includes(k))draw();return}
    if(t.dataset.notes!=null){const v=t.value;commit(s=>{s.notes=v});return}
    if(t.dataset.r!=null){const tb=t.closest('[data-tb]').dataset.tb,i=+t.dataset.r,c=t.dataset.c,v=t.value;commit(s=>{const r=s[tb][i];if(!r)return;delete r.auto;if(c[0]==='v'&&/^v\d+$/.test(c)){r.v=r.v||[];r.v[+c.slice(1)]=v}else r[c]=v})}});
  el.addEventListener('dragover',e=>{if(e.target.closest('[data-img]'))e.preventDefault()});
  el.addEventListener('drop',e=>{const f=e.target.closest('[data-img]');if(!f)return;e.preventDefault();readImg(e.dataTransfer.files[0],f.dataset.img)})}

PS.spec={open(){bind();draw()},draw};
})();
