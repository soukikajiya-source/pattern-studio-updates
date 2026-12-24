/* プロ向けの機能：書き出し（DXF・OBJ・GLB）、用尺（マーカー）、テックパック、履歴、ターンテーブル動画、風、縫い目の長さチェック */
(()=>{
let X=null;/* app 側（window.__ps） */
const $=s=>document.querySelector(s),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const G=()=>PS.G,C=()=>PS.cloth;
const toast=m=>X.toast(m);
const fname=ext=>((X.app.docName||'pattern').replace(/[\\/:*?"<>|]/g,'_'))+'.'+ext;
function download(data,name,type){const b=data instanceof Blob?data:new Blob([data],{type}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast(`「${name}」を書き出しました`)}
const pieces=()=>{const st=X.app.st,GR=st.grading;return(st.pieces||[]).filter(P=>!P.hidden).map(P=>GR?G().graded(P,GR.active):P)};

/* ---------- DXF（CAD用・R12 ASCII、mm） ---------- */
/* DXF：縫い代あり（裁ち線＋出来上がり線）／なし（出来上がり線だけ）、わ（折り山）は線で入れる／開いた形にする を選んでから */
function dxfDlg(){X.app.dialog('DXF で書き出し',[['fmt','形式',X.app.opt.dxfFmt||'cad',{cad:'ふつうの CAD 用（レイヤー名つき）',aama:'AAMA / ASTM（アパレル CAD・グレーディング用）'}],['sa','縫い代',X.app.opt.dxfSA||'with',{with:'あり（裁ち線 CUT ＋ 出来上がり線 SEW）',none:'なし（出来上がり線だけ）'}],['fold','わ（折り山）',X.app.opt.dxfFold||'mark',{mark:'FOLD レイヤーに線を入れる',open:'わで開いた形（左右対称に広げる）'}]],v=>{if(window.__noToast)return;X.app.opt.dxfSA=v.sa;X.app.opt.dxfFold=v.fold;X.app.opt.dxfFmt=v.fmt;X.store.set('opt',X.app.opt);if(v.fmt==='aama')dxfAAMA(v);else dxf(v)},{any:true})}
function dxf(o){o=o||{};const ps=pieces();if(!ps.length){toast('パーツがありません');return}const g=G(),out=[],w=(c,v)=>out.push(String(c),String(v));
  const mm=v=>(v*10).toFixed(3);/* 型紙は y が下向き → CAD は上向き */
  const poly=(pts,layer,closed)=>{w(0,'POLYLINE');w(8,layer);w(66,1);w(70,closed?1:0);for(const p of pts){w(0,'VERTEX');w(8,layer);w(10,mm(p.x));w(20,mm(-p.y));w(30,0)}w(0,'SEQEND');w(8,layer)};
  const line=(a,b,layer)=>{w(0,'LINE');w(8,layer);w(10,mm(a.x));w(20,mm(-a.y));w(30,0);w(11,mm(b.x));w(21,mm(-b.y));w(31,0)};
  const text=(p,h,s,layer)=>{w(0,'TEXT');w(8,layer);w(10,mm(p.x));w(20,mm(-p.y));w(30,0);w(40,(h*10).toFixed(2));w(1,s.replace(/[\r\n]/g,' '));w(72,1);w(11,mm(p.x));w(21,mm(-p.y));w(31,0)};
  const LAY=[['CUT',7],['SEW',3],['FOLD',1],['GRAIN',5],['NOTCH',1],['INTERNAL',4],['TEXT',2],['DRILL',6],['MARK',7]];
  w(0,'SECTION');w(2,'HEADER');w(9,'$ACADVER');w(1,'AC1009');w(9,'$INSUNITS');w(70,4);w(0,'ENDSEC');
  w(0,'SECTION');w(2,'TABLES');w(0,'TABLE');w(2,'LAYER');w(70,LAY.length);for(const [n,c] of LAY){w(0,'LAYER');w(2,n);w(70,0);w(62,c);w(6,'CONTINUOUS')}w(0,'ENDTAB');w(0,'ENDSEC');
  w(0,'SECTION');w(2,'ENTITIES');
  for(const P0 of ps){let P=P0;/* わで開く：わの辺を軸に左右対称に広げた1枚にする（カーブのハンドルも鏡に写す） */if(o.fold==='open'&&P0.foldE&&Object.keys(P0.foldE).length){const n=P0.pts.length,i=P0.pts.findIndex(p=>P0.foldE[p.id]);if(i>=0){const a=P0.pts[i],b2=P0.pts[(i+1)%n],dx=b2.x-a.x,dy=b2.y-a.y,Ln=Math.hypot(dx,dy)||1,ux=dx/Ln,uy=dy/Ln,RV=v=>{const d=v.x*ux+v.y*uy;return{x:2*d*ux-v.x,y:2*d*uy-v.y}},R=p=>{const r=RV({x:p.x-a.x,y:p.y-a.y});return{x:a.x+r.x,y:a.y+r.y}};
      const ord=[];for(let k=0;k<n;k++){const p=P0.pts[(i+1+k)%n];ord.push({id:p.id,x:p.x,y:p.y,hi:p.hi,ho:p.ho})}ord[0].hi=undefined;ord[n-1].ho=undefined;const mir=ord.slice(1,-1).reverse().map(p=>{const q=R(p);return{id:p.id+'m',x:q.x,y:q.y,hi:p.ho?RV(p.ho):undefined,ho:p.hi?RV(p.hi):undefined}});
      P={...P0,pts:[...ord,...mir].map(p=>{const o2={id:p.id,x:p.x,y:p.y};if(p.hi)o2.hi=p.hi;if(p.ho)o2.ho=p.ho;return o2}),saE:{},foldE:{}}}}
    const T=p=>({x:p.x+P.ox,y:p.y+P.oy}),FL=g.flat(P.pts).map(T),SP=o.sa==='none'?[]:g.saPoly(P).map(T),b=g.bbox(FL);
    poly(SP.length?SP:FL,SP.length?'CUT':'SEW',true);if(SP.length)poly(FL,'SEW',true);if(P.foldE){const n=P.pts.length;for(let i=0;i<n;i++)if(P.foldE[P.pts[i].id])poly([...g.segPts(P.pts,i),P.pts[(i+1)%n]].map(T),'FOLD',false)}
    for(const N of P.notches||[]){const q=g.atDist(P,N.a,N.d);if(q){const L=Math.max(.7,P.sa||0);line(T(q),T({x:q.x+q.nx*L,y:q.y+q.ny*L}),'NOTCH')}}
    for(const L of P.lines||[])if(!L.mk)line(T(L.a),T(L.b),'INTERNAL');
    for(const B of P.buttons||[]){const c=T(B);line({x:c.x-.3,y:c.y},{x:c.x+.3,y:c.y},'DRILL');line({x:c.x,y:c.y-.3},{x:c.x,y:c.y+.3},'DRILL')}
    {const [ga,gb]=g.grainSeg(P).map(T);line(ga,gb,'GRAIN')}PS.marks.dxfOut(PS.marks.exp(P,X.app.st,T),{line:(a,c)=>line(a,c,'MARK'),poly:(q,c)=>poly(q,'MARK',c),text:(p,h,s)=>text(p,h,s,'MARK')});
    text({x:b.cx,y:b.cy-b.h*.08},1.5,P.name,'TEXT');text({x:b.cx,y:b.cy-b.h*.08+2.2},1,`${(C().FAB[P.fabric]||{}).name||''}　${PS.ai&&PS.ai.labelOf?PS.ai.labelOf(P0,b):''}`,'TEXT')}
  w(0,'ENDSEC');w(0,'EOF');download(out.join('\r\n'),fname('dxf'),'application/dxf')}

/* ---------- AAMA / ASTM DXF（アパレル CAD の交換形式）：パーツごとに BLOCK、決まった番号のレイヤー
   1 外周（裁ち線）・2 角の点・4 ノッチ・7 地の目・8 内部線・13 穴（ボタン位置）・14 出来上がり線・6 わ（折り山）・文字は 1 に「Piece Name:」など */
function dxfAAMA(o){o=o||{};const ps=pieces();if(!ps.length){toast('パーツがありません');return}const g=G(),out=[],w=(c,v)=>out.push(String(c),String(v)),mm=v=>(v*10).toFixed(3),asc=s=>String(s).replace(/[\r\n]/g,' ');
  const poly=(pts,ly,closed)=>{w(0,'POLYLINE');w(8,ly);w(66,1);w(70,closed?1:0);w(10,0);w(20,0);w(30,0);for(const p of pts){w(0,'VERTEX');w(8,ly);w(10,mm(p.x));w(20,mm(-p.y));w(30,0)}w(0,'SEQEND');w(8,ly)};
  const line=(a,b,ly)=>{w(0,'LINE');w(8,ly);w(10,mm(a.x));w(20,mm(-a.y));w(30,0);w(11,mm(b.x));w(21,mm(-b.y));w(31,0)};
  const pt=(a,ly)=>{w(0,'POINT');w(8,ly);w(10,mm(a.x));w(20,mm(-a.y));w(30,0)};
  const text=(a,s,ly,h)=>{w(0,'TEXT');w(8,ly);w(10,mm(a.x));w(20,mm(-a.y));w(30,0);w(40,((h||1)*10).toFixed(2));w(1,asc(s))};
  const qty=P=>{const c=String(P.cutN??(P.link?'2':'1'));return c==='2s'?2:+c||0},size=(X.app.st.grade&&X.app.st.grade.base)||'M';
  w(0,'SECTION');w(2,'HEADER');w(9,'$ACADVER');w(1,'AC1009');w(9,'$INSUNITS');w(70,4);w(0,'ENDSEC');
  w(0,'SECTION');w(2,'BLOCKS');
  ps.forEach((P0,k)=>{const P=P0,T=p=>({x:p.x+P.ox,y:p.y+P.oy}),FL=g.flat(P.pts).map(T),SP=o.sa==='none'?[]:g.saPoly(P).map(T),b=g.bbox(FL);
    w(0,'BLOCK');w(8,0);w(2,'P'+(k+1));w(70,0);w(10,0);w(20,0);w(30,0);
    poly(SP.length?SP:FL,1,true);if(SP.length)poly(FL,14,true);
    for(const q of P.pts)pt(T(q),2);
    const n=P.pts.length;if(P.foldE)for(let i=0;i<n;i++)if(P.foldE[P.pts[i].id])line(T(P.pts[i]),T(P.pts[(i+1)%n]),6);
    for(const N of P.notches||[]){const q=g.atDist(P,N.a,N.d);if(q){const L=Math.max(.7,P.sa||0);line(T(q),T({x:q.x+q.nx*L,y:q.y+q.ny*L}),4)}}
    for(const L of P.lines||[])if(!L.mk)line(T(L.a),T(L.b),8);
    for(const B of P.buttons||[])pt(T(B),13);
    {const [ga,gb]=g.grainSeg(P).map(T);line(ga,gb,7)}PS.marks.dxfOut(PS.marks.exp(P,X.app.st,T),{line:(a,c)=>line(a,c,8),poly:(q,c)=>poly(q,8,c),text:(p,h,s)=>text(p,s,8,h)});
    const tl={x:b.cx-b.w*.3,y:b.cy-b.h*.2};[`Piece Name: ${P.name||'P'+(k+1)}`,`Size: ${size}`,`Quantity: ${qty(P)}`,`Material: ${(C().FAB[P.fabric]||{}).name||P.fabric||''}`,`Category: ${P.cutM||'main'}`].forEach((t,i)=>text({x:tl.x,y:tl.y+i*1.6},t,1));
    w(0,'ENDBLK');w(8,0)});
  w(0,'ENDSEC');w(0,'SECTION');w(2,'ENTITIES');
  text({x:0,y:-10},'Units: METRIC',1);text({x:0,y:-8},'Author: Pattern Studio',1);
  ps.forEach((P,k)=>{w(0,'INSERT');w(8,1);w(2,'P'+(k+1));w(10,0);w(20,0);w(30,0)});
  w(0,'ENDSEC');w(0,'EOF');download(out.join('\r\n'),fname('dxf').replace(/\.dxf$/,'_aama.dxf'),'application/dxf');toast(`AAMA / ASTM 形式の DXF を書き出しました（${ps.length} パーツ）`)}

/* ---------- 3D の書き出し（OBJ / GLB） ---------- */
function meshData(){const S=X.S;if(!S){toast('3Dの服がありません');return null}const L=[];
  for(const p of S.pieces){const P=X.app.st.pieces.find(q=>q.id===p.pc.id)||p.pc,n=p.end-p.start,pos=new Float32Array(n*3),uv=new Float32Array(n*2),nm=p.mesh.geometry.attributes.normal.array;
    for(let i=0;i<n;i++){const k=p.start+i;pos[i*3]=S.x[k];pos[i*3+1]=S.y[k];pos[i*3+2]=S.z[k];uv[i*2]=S.PX[k]/100;uv[i*2+1]=-S.PY[k]/100}
    L.push({name:P.name||'piece',color:P.color||'#888888',pos,nrm:new Float32Array(nm),uv,idx:Uint32Array.from(p.tris)})}return L}
function obj(){const L=meshData();if(!L)return;let o='# Pattern Studio\nmtllib '+fname('mtl')+'\n',m='',base=1;
  L.forEach((M,k)=>{const n=M.pos.length/3;o+=`o ${M.name.replace(/\s/g,'_')}_${k+1}\nusemtl m${k}\n`;for(let i=0;i<n;i++)o+=`v ${M.pos[i*3].toFixed(5)} ${M.pos[i*3+1].toFixed(5)} ${M.pos[i*3+2].toFixed(5)}\n`;
    for(let i=0;i<n;i++)o+=`vt ${M.uv[i*2].toFixed(5)} ${M.uv[i*2+1].toFixed(5)}\n`;for(let i=0;i<n;i++)o+=`vn ${M.nrm[i*3].toFixed(4)} ${M.nrm[i*3+1].toFixed(4)} ${M.nrm[i*3+2].toFixed(4)}\n`;
    for(let t=0;t<M.idx.length;t+=3){const a=M.idx[t]+base,b=M.idx[t+1]+base,c=M.idx[t+2]+base;o+=`f ${a}/${a}/${a} ${b}/${b}/${b} ${c}/${c}/${c}\n`}base+=n;
    const c=new THREE.Color(M.color);m+=`newmtl m${k}\nKd ${c.r.toFixed(4)} ${c.g.toFixed(4)} ${c.b.toFixed(4)}\nKa 0 0 0\nd 1\nillum 2\n\n`});
  download(o,fname('obj'),'text/plain');setTimeout(()=>download(m,fname('mtl'),'text/plain'),400)}
function glb(){const L=meshData();if(!L)return;const bufs=[],views=[],acc=[],meshes=[],nodes=[],mats=[];let off=0;
  const push=(arr,target)=>{const b=new Uint8Array(arr.buffer,arr.byteOffset,arr.byteLength);const pad=(4-b.length%4)%4;bufs.push(b);if(pad)bufs.push(new Uint8Array(pad));views.push({buffer:0,byteOffset:off,byteLength:b.length,...(target?{target}:{})});off+=b.length+pad;return views.length-1};
  L.forEach((M,k)=>{const n=M.pos.length/3;let mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];for(let i=0;i<n;i++)for(let j=0;j<3;j++){const v=M.pos[i*3+j];if(v<mn[j])mn[j]=v;if(v>mx[j])mx[j]=v}
    const vp=push(M.pos,34962),vn=push(M.nrm,34962),vt=push(M.uv,34962),vi=push(M.idx,34963);
    acc.push({bufferView:vp,componentType:5126,count:n,type:'VEC3',min:mn,max:mx},{bufferView:vn,componentType:5126,count:n,type:'VEC3'},{bufferView:vt,componentType:5126,count:n,type:'VEC2'},{bufferView:vi,componentType:5125,count:M.idx.length,type:'SCALAR'});
    const a0=k*4,c=new THREE.Color(M.color);mats.push({name:M.name,doubleSided:true,pbrMetallicRoughness:{baseColorFactor:[c.r,c.g,c.b,1],metallicFactor:0,roughnessFactor:.85}});
    meshes.push({name:M.name,primitives:[{attributes:{POSITION:a0,NORMAL:a0+1,TEXCOORD_0:a0+2},indices:a0+3,material:k}]});nodes.push({name:M.name,mesh:k})});
  const json={asset:{version:'2.0',generator:'Pattern Studio'},scene:0,scenes:[{nodes:nodes.map((_,i)=>i)}],nodes,meshes,materials:mats,accessors:acc,bufferViews:views,buffers:[{byteLength:off}]};
  let js=new TextEncoder().encode(JSON.stringify(json));const jp=(4-js.length%4)%4;if(jp){const t=new Uint8Array(js.length+jp);t.set(js);t.fill(32,js.length);js=t}
  const total=12+8+js.length+8+off,head=new DataView(new ArrayBuffer(20));head.setUint32(0,0x46546C67,true);head.setUint32(4,2,true);head.setUint32(8,total,true);head.setUint32(12,js.length,true);head.setUint32(16,0x4E4F534A,true);
  const bh=new DataView(new ArrayBuffer(8));bh.setUint32(0,off,true);bh.setUint32(4,0x004E4942,true);
  download(new Blob([head.buffer,js,bh.buffer,...bufs],{type:'model/gltf-binary'}),fname('glb'))}

/* ---------- 用尺（マーカー）：布幅に型紙を並べて必要な長さを出す ----------
   opt.ids：使うパーツ（なければ全部）／opt.sizes：並べるサイズ（グレーディング時・複数可）／opt.qty：着数／opt.rot90：90°回転も許す（地の目を横にしてよい布）
   opt.tries：並べ方を何通りためすか。大きい順・高い順・幅の広い順・少しずつ入れ替えた並びを全部ためして、いちばん短くなる取り方を選ぶ */
function marker(width,opt){opt=opt||{};const g=G(),st=X.app.st,GR=st.grading,cell=.5,Wc=Math.floor(width/cell),gap=opt.gap??.5;
  const base=(st.pieces||[]).filter(P=>!P.hidden&&!g.isLine(P)&&(!opt.ids||opt.ids.has(P.id)));if(!base.length)return null;
  const sizes=GR?(opt.sizes&&opt.sizes.length?opt.sizes:[GR.active]):[null],qty=Math.max(1,Math.round(+opt.qty||1));
  /* 生地ごとに分けて並べる（同じ生地のパーツは全サイズ・全着数まとめて） */const byFab={};
  for(const z of sizes)for(const P0 of base){const P=z&&GR?g.graded(P0,z):P0,k=P0.fabric||'cotton',n=Math.max(1,+P0.qty||1)*qty;for(let c=0;c<n;c++)(byFab[k]=byFab[k]||[]).push({P,z})}
  const rots=opt.rot90?[0,90,180,270]:[0,180];const res=[];
  for(const [fab,list] of Object.entries(byFab)){
    const items0=list.map(({P,z})=>{let poly=g.saPoly(P);if(!poly.length)poly=g.flat(P.pts);const b=g.bbox(poly);return{P,z,poly:poly.map(p=>({x:p.x-b.x0,y:p.y-b.y0})),w:b.w,h:b.h,area:Math.abs(g.area(poly))}});
    const orient=(it,r)=>{if(!r)return{pts:it.poly,w:it.w,h:it.h};if(r===180)return{pts:it.poly.map(p=>({x:it.w-p.x,y:it.h-p.y})),w:it.w,h:it.h};if(r===90)return{pts:it.poly.map(p=>({x:it.h-p.y,y:p.x})),w:it.h,h:it.w};return{pts:it.poly.map(p=>({x:p.y,y:it.w-p.x})),w:it.h,h:it.w}};
    const prof=(o)=>{const n=Math.ceil((o.w+gap)/cell),top=new Float32Array(n).fill(1e9),bot=new Float32Array(n).fill(-1e9),F=o.pts;
      for(let i=0;i<F.length;i++){const a=F[i],b=F[(i+1)%F.length],s0=Math.max(2,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/(cell*.5)));for(let s=0;s<=s0;s++){const x=a.x+(b.x-a.x)*s/s0,y=a.y+(b.y-a.y)*s/s0,c=Math.min(n-1,Math.max(0,Math.floor(x/cell)));if(y<top[c])top[c]=y;if(y>bot[c])bot[c]=y}}
      for(let c=0;c<n;c++)if(top[c]>1e8){const l=c>0?c-1:c+1;top[c]=top[l]<1e8?top[l]:0;bot[c]=bot[l]>-1e8?bot[l]:o.h}return{n,top,bot}};
    /* 向きごとの形を先に作っておく */const P_=items0.map(it=>rots.map(r=>{const o=orient(it,r);return{r,o,pr:o.w<=width?prof(o):null}}));
    const run=(order)=>{const sky=new Float32Array(Wc),placed=[];let used=0,err=null;
      for(const ix of order){const it=items0[ix];let best=null;for(const v of P_[ix]){if(!v.pr)continue;const pr=v.pr;for(let x=0;x+pr.n<=Wc||(x===0&&pr.n>Wc);x++){let y=0;for(let c=0;c<pr.n&&x+c<Wc;c++){const d=sky[x+c]-pr.top[c];if(d>y)y=d}const bottom=y+v.o.h;if(!best||bottom<best.bottom-1e-6||(Math.abs(bottom-best.bottom)<1e-6&&y<best.y))best={x,y,v,bottom}}}
        if(!best){err=`「${it.P.name}」が布幅より大きいです`;continue}const {x,y,v}=best;for(let c=0;c<v.pr.n&&x+c<Wc;c++)sky[x+c]=Math.max(sky[x+c],y+v.pr.bot[c]+gap);used+=it.area;placed.push({P:it.P,z:it.z,x:x*cell,y,pts:v.o.pts,rot:v.r===180,r:v.r})}
      const len=Math.max(0,...placed.map(q=>q.y+Math.max(...q.pts.map(p=>p.y))));return{len,used,placed,err,order}};
    const idx=items0.map((_,i)=>i),by=f=>idx.slice().sort((a,b)=>f(items0[b])-f(items0[a])),orders=[['大きい順',by(it=>it.area)],['高い順',by(it=>it.h)],['幅の広い順',by(it=>it.w)],['長い辺の順',by(it=>Math.max(it.w,it.h))]];
    let seed=12345;const rnd=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff};const T=Math.max(0,Math.min(60,opt.tries??10));
    for(let k=0;k<T;k++){/* 大きい順を少しずつ入れ替えた並び（大きいパーツを先に置く良さは残す） */const o=by(it=>it.area*(0.6+0.8*rnd()));orders.push(['組み合わせ '+(k+1),o])}
    let best=null;for(const [label,o] of orders){const r=run(o);if(!best||(!r.err&&r.len<best.len-1e-6)||(best.err&&!r.err))best={...r,label}}
    /* さらに詰める：いちばん良かった並びの順番を入れ替えて、短くなれば採用（山登り）。何回やっても短くならなくなるまで */
    if(best&&!best.err&&T>0&&items0.length>2){let ord=best.order.slice(),cur=best,fail=0;const lim=Math.min(400,T*12);for(let it=0;it<lim&&fail<T*4;it++){const o=ord.slice(),i=Math.floor(rnd()*o.length),j=Math.floor(rnd()*o.length);if(i===j)continue;if(rnd()<.5){[o[i],o[j]]=[o[j],o[i]]}else{const [x]=o.splice(i,1);o.splice(j,0,x)}const r=run(o);if(!r.err&&r.len<cur.len-1e-6){cur={...r,label:'入れ替えて詰めた並び',order:o};ord=o;fail=0}else fail++}best=cur}
    if(best.err&&!best.placed.length){res.push({fab,err:best.err});continue}
    res.push({fab,name:(C().FAB[fab]||{}).name||fab,len:best.len,eff:best.len?best.used/(best.len*width):0,placed:best.placed,width,how:best.label,tried:orders.length,count:items0.length,warn:best.err})}
  return res}
function markerSVG(m){const sc=3,W=m.width*sc,H=Math.max(10,m.len)*sc;return`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 ${W+4} ${H+4}" style="width:100%;max-height:420px;background:#fff;border-radius:6px"><rect x="0" y="0" width="${W}" height="${H}" fill="#f4f1ea" stroke="#999"/>${m.placed.map(q=>`<polygon points="${q.pts.map(p=>`${((p.x+q.x)*sc).toFixed(1)},${((p.y+q.y)*sc).toFixed(1)}`).join(' ')}" fill="${q.P.color||'#789'}" fill-opacity=".55" stroke="#333" stroke-width=".6"/><text x="${((q.x+Math.max(...q.pts.map(p=>p.x))/2)*sc).toFixed(1)}" y="${((q.y+Math.max(...q.pts.map(p=>p.y))/2)*sc).toFixed(1)}" font-size="9" text-anchor="middle" fill="#222">${esc(q.P.name)}${q.z?' '+esc(q.z):''}${q.r===180?' ↻':q.r===90||q.r===270?' ⟲90':''}</text>`).join('')}</svg>`}
function yardageDlg(){const app=X.app,opt=app.opt,st=app.st,g=G(),GR=st.grading;let width=opt.fabW||110;const PS0=(st.pieces||[]).filter(P=>!P.hidden&&!g.isLine(P));
  const S0=app.sel&&app.sel.type==='piece'?[app.sel.p,...(app.sel.multi||[])].filter(id=>PS0.some(P=>P.id===id)):[];/* 2D で選んでいるパターンがあれば、それだけで計算する */const selIds=new Set(S0.length?S0:(opt.ydIds||[]).filter(id=>PS0.some(P=>P.id===id)));if(!selIds.size)PS0.forEach(P=>selIds.add(P.id));const selSz=new Set((opt.ydSizes||[]).filter(z=>GR&&GR.sizes.includes(z)));if(GR&&!selSz.size)selSz.add(GR.active);
  const d=document.createElement('div');d.className='prowrap';
  d.innerHTML=`<div class="probox"><div class="prohead"><h2>用尺（マーカー）${S0.length?`<small style="font-size:12px;font-weight:400;margin-left:8px">選んだパターン ${S0.length} 枚</small>`:''}</h2><label>生地幅 <input id="ydW" type="number" min="30" max="400" step="1" value="${width}" list="ydWl" class="nu2" style="width:70px"> cm</label><datalist id="ydWl">${[90,110,112,120,140,145,148,150,160].map(v=>`<option value="${v}">`).join('')}</datalist><label>パーツの間 <input id="ydG" type="number" min="0" max="3" step=".1" value="${opt.fabGap??.5}" class="nu2" style="width:60px"> cm</label><label>着数 <input id="ydQ" type="number" min="1" max="50" step="1" value="${opt.ydQty||1}" class="nu2" style="width:56px"> 着</label><button class="btn" data-x>閉じる</button></div>
    <div class="probody"><div class="ydpick"><div><b>使うパターン</b> <button class="btn sm" data-ya="all">全部</button> <button class="btn sm" data-ya="none">なし</button><div class="ydl">${PS0.map(P=>`<label><input type="checkbox" data-yid="${P.id}"${selIds.has(P.id)?' checked':''}> ${esc(P.name)}${(+P.qty||1)>1?` ×${P.qty}`:''}</label>`).join('')}</div></div>
    ${GR?`<div><b>サイズ</b><div class="ydl">${GR.sizes.map(z=>`<label><input type="checkbox" data-ysz="${esc(z)}"${selSz.has(z)?' checked':''}> ${esc(z)}</label>`).join('')}</div></div>`:''}
    <div><b>取り方</b><div class="ydl"><label><input type="checkbox" id="ydR"${opt.ydRot90?' checked':''}> 90° 回転もしてよい（地の目を横にできる布）</label><label>ためす並べ方 <select id="ydT">${[[4,'ふつう'],[12,'しっかり'],[40,'とことん']].map(([v,l])=>`<option value="${v}"${(opt.ydTries??40)==v?' selected':''}>${l}</option>`).join('')}</select></label></div></div></div><div id="ydOut"></div></div></div>`;
  document.body.appendChild(d);const $$=s=>d.querySelector(s);
  const draw=()=>{width=Math.max(30,+$$('#ydW').value||110);const gap=+$$('#ydG').value,qty=Math.max(1,+$$('#ydQ').value||1);opt.fabW=width;opt.fabGap=gap;opt.ydQty=qty;opt.ydRot90=$$('#ydR').checked;opt.ydTries=+$$('#ydT').value||40;
    const ids=new Set([...d.querySelectorAll('[data-yid]:checked')].map(e=>e.dataset.yid)),szs=[...d.querySelectorAll('[data-ysz]:checked')].map(e=>e.dataset.ysz);opt.ydIds=[...ids];opt.ydSizes=szs;X.store.set('opt',opt);
    if(!ids.size){$$('#ydOut').innerHTML='<p>パターンを選んでください</p>';return}$$('#ydOut').innerHTML='<p class="note">計算しています…</p>';
    setTimeout(()=>{const R=marker(width,{gap,ids,sizes:szs,qty,rot90:opt.ydRot90,tries:opt.ydTries});if(!R){$$('#ydOut').innerHTML='<p>パーツがありません</p>';return}
      const tot=R.filter(m=>!m.err).reduce((s,m)=>s+m.len,0),nz=Math.max(1,szs.length);
      $$('#ydOut').innerHTML=`<p class="ydsum">合計 <b>${(tot/100).toFixed(2)} m</b>${qty>1||nz>1?`（${nz>1?szs.join('・')+' 各 ':''}${qty} 着分・1着あたり ${(tot/100/qty/nz).toFixed(2)} m）`:''}</p>`+R.map(m=>m.err?`<p class="prowarn">${esc(m.err)}</p>`:`<h3>${esc(m.name)}：<b>${(m.len/100).toFixed(2)} m</b>（余裕を見て ${(Math.ceil((m.len*1.05+10)/10)/10).toFixed(1)} m）・使用率 ${(m.eff*100).toFixed(0)}%・パーツ ${m.count} 枚</h3><p class="note">${m.tried} 通りの並べ方と、その入れ替えをためして、いちばん短い「${esc(m.how)}」の取り方にしました。${m.warn?' ⚠ '+esc(m.warn):''}</p>${markerSVG(m)}`).join('')+`<p class="note">地の目を保ったまま、上下の向き（180°回転 ↻）だけ入れ替えて並べています${opt.ydRot90?'（90°回転 ⟲90 も使っています）':''}。柄の向きや毛並みがある布は、回転したパーツの向きに注意してください。</p>`},20)};
  const close=()=>d.parentNode&&d.parentNode.removeChild(d);
  d.addEventListener('change',draw);d.addEventListener('click',e=>{const b=e.target.closest('[data-ya]');if(!b)return;d.querySelectorAll('[data-yid]').forEach(c=>c.checked=b.dataset.ya==='all');draw()});d.querySelector('[data-x]').onclick=close;d.addEventListener('pointerdown',e=>{if(e.target===d)close()});draw()}

/* ---------- テックパック（仕様書）：印刷・PDF 用 ---------- */
function shot3D(){const {renderer,scene,camera}=X;try{renderer.render(scene,camera);return renderer.domElement.toDataURL('image/png')}catch(e){return''}}
function techPack(){const app=X.app,st=app.st,g=G(),ps=pieces();if(!ps.length){toast('パーツがありません');return}
  const img=shot3D(),svg=app.svgString()||'',date=new Date().toLocaleDateString('ja-JP'),FAB=C().FAB;
  const rows=ps.map(P=>{const b=g.bbox(g.flat(P.pts));return`<tr><td>${esc(P.name)}</td><td>${esc((FAB[P.fabric]||{}).name||'')}</td><td>${b.w.toFixed(1)} × ${b.h.toFixed(1)}</td><td>${(Math.abs(g.area(g.flat(P.pts)))/100).toFixed(1)}</td><td>${P.sa??1}</td><td>${P.grain||0}°</td><td>${esc(P.note||'')}</td></tr>`}).join('');
  const fabs={};for(const P of ps){const k=P.fabric||'cotton';fabs[k]=fabs[k]||{n:0,color:new Set()};fabs[k].n++;fabs[k].color.add(P.color)}
  const mk=marker(app.opt.fabW||110,{gap:app.opt.fabGap??.5})||[],len=k=>{const m=mk.find(q=>q.fab===k);return m&&!m.err?(m.len/100).toFixed(2)+' m（布幅 '+(app.opt.fabW||110)+' cm）':'—'};
  const btn={};for(const P of ps)for(const B of P.buttons||[]){const k=`${B.kind||'button'}|${B.d||1.5}|${B.mat||''}|${B.color||''}`;btn[k]=(btn[k]||0)+1}
  const BK={button:'ボタン',shank:'足付きボタン',hole:'ボタンホール',snap:'スナップ',hook:'カギホック',toggle:'トグル',rivet:'リベット'};
  const zips=st.seams.filter(s=>s.kind==='zipper');
  const bom=Object.entries(fabs).map(([k,v])=>`<tr><td>表地</td><td>${esc((FAB[k]||{}).name||k)}</td><td>${[...v.color].map(c=>`<i class="sw" style="background:${c}"></i>`).join('')}</td><td>${len(k)}</td></tr>`).join('')
    +Object.entries(btn).map(([k,n])=>{const [kind,dm,mat,col]=k.split('|');return`<tr><td>${BK[kind]||kind}</td><td>直径 ${dm} cm ${esc(mat)}</td><td>${col?`<i class="sw" style="background:${col}"></i>`:''}</td><td>${n} 個</td></tr>`}).join('')
    +zips.map(s=>{const sp=g.parts(s.a).reduce((t,q)=>{const P=st.pieces.find(x=>x.id===q.p),pp=P&&g.sidePts(P,q);return t+(pp?g.polyLen(pp):0)},0);return`<tr><td>ファスナー</td><td>${s.zt||'coil'}・${s.zs||5}号</td><td><i class="sw" style="background:${s.zc||'#2a2c30'}"></i></td><td>${Math.ceil(sp)} cm 以上</td></tr>`}).join('');
  const seams=st.seams.map((s,i)=>{const L=x=>g.parts(x).reduce((t,q)=>{const P=st.pieces.find(y=>y.id===q.p),sp=P&&g.sidePts(P,q);return t+(sp?g.polyLen(sp):0)},0),nm=x=>[...new Set(g.parts(x).map(q=>(st.pieces.find(y=>y.id===q.p)||{}).name||'?'))].join('＋');const a=L(s.a),b=L(s.b);
    return`<tr><td>${i+1}</td><td>${esc(nm(s.a))}</td><td>${a.toFixed(1)}</td><td>${esc(nm(s.b))}</td><td>${b.toFixed(1)}</td><td class="${Math.abs(a-b)>.5&&!s.kind?'bad':''}">${(a-b).toFixed(1)}</td><td>${{dart:'ダーツ',tuck:'タック',pleat:'プリーツ',zipper:'ファスナー'}[s.kind]||({felled:'折り伏せ縫い',french:'袋縫い',overlock:'ロック始末',bind:'パイピング始末',flat:'フラットシーマ'}[s.stype]||'地縫い（割る）')}</td></tr>`}).join('');
  const body=app.body||{},meas=[['身長','height'],['バスト','B'],['ウエスト','W'],['ヒップ','H'],['股下','inseam'],['肩幅','shoulder']].filter(([,k])=>body[k]).map(([l,k])=>`<tr><td>${l}</td><td>${body[k]} cm</td></tr>`).join('');
  const html=`<!DOCTYPE html><html lang="ja"><head><meta charset="utf-8"><title>${esc(app.docName)} テックパック</title><style>body{font-family:system-ui,"Hiragino Sans","Yu Gothic",sans-serif;color:#222;margin:24px;font-size:12px}h1{font-size:20px;margin:0}h2{font-size:14px;border-bottom:2px solid #222;padding-bottom:3px;margin:22px 0 8px}
    table{border-collapse:collapse;width:100%}td,th{border:1px solid #bbb;padding:4px 6px;text-align:left}th{background:#eee}.sw{display:inline-block;width:14px;height:14px;border:1px solid #888;border-radius:3px;margin-right:3px;vertical-align:middle}.bad{color:#c22;font-weight:600}
    .top{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:3px solid #222;padding-bottom:8px}.grid{display:grid;grid-template-columns:1fr 1fr;gap:16px}.img{border:1px solid #ccc;border-radius:6px;background:#f6f6f6;text-align:center}.img img,.img svg{max-width:100%;max-height:420px}
    .pb{page-break-before:always}.note{white-space:pre-wrap;border:1px solid #ccc;min-height:60px;padding:8px;border-radius:6px}@media print{.noprint{display:none}body{margin:10mm}}</style></head><body>
    <div class="noprint" style="text-align:right;margin-bottom:10px"><button onclick="print()">印刷 / PDF に保存</button></div>
    <div class="top"><div><h1>${esc(app.docName)}</h1><div>テックパック（仕様書）</div></div><div>作成日 ${date}<br>パーツ ${ps.length}・縫製 ${st.seams.length}${st.grading?`<br>サイズ ${esc(st.grading.active)}（${st.grading.sizes.join('・')}）`:''}</div></div>
    <div class="grid"><div><h2>3D イメージ</h2><div class="img">${img?`<img src="${img}">`:'（3D なし）'}</div></div><div><h2>型紙（平面図）</h2><div class="img">${svg.replace(/width="[^"]*cm" height="[^"]*cm"/,'')}</div></div></div>
    <h2>資材表（BOM）</h2><table><tr><th>種類</th><th>内容</th><th>色</th><th>数量・用尺</th></tr>${bom}</table>
    <h2>パーツ一覧</h2><table><tr><th>パーツ</th><th>生地</th><th>大きさ (cm)</th><th>面積 (100cm²)</th><th>縫い代 (cm)</th><th>地の目</th><th>メモ</th></tr>${rows}</table>
    <h2 class="pb">縫製仕様</h2><table><tr><th>#</th><th>A 側</th><th>長さ</th><th>B 側</th><th>長さ</th><th>差 (cm)</th><th>種類</th></tr>${seams}</table>
    ${meas?`<h2>アバターの寸法</h2><table style="width:auto">${meas}</table>`:''}
    <h2>メモ</h2><div class="note">${esc(st.notes||'')}</div></body></html>`;
  const d=document.createElement('div');d.className='prowrap';d.innerHTML=`<div class="probox" style="width:min(1000px,96vw)"><div class="prohead"><h2>テックパック</h2><span class="note">プレビュー</span><span style="flex:1"></span><button class="btn primary" data-p>印刷 / PDF</button><button class="btn" data-h>HTMLで保存</button><button class="btn" data-x>閉じる</button></div><iframe id="tpF" style="flex:1;border:0;background:#fff"></iframe></div>`;
  document.body.appendChild(d);const fr=d.querySelector('iframe');fr.srcdoc=html;d.querySelector('[data-x]').onclick=()=>d.remove();d.querySelector('[data-p]').onclick=()=>fr.contentWindow.print();d.querySelector('[data-h]').onclick=()=>download(html,fname('html').replace(/\.html$/,'_techpack.html'),'text/html')}

/* ---------- 履歴パネル ---------- */
function histLabel(a,b){try{const A=JSON.parse(a),B=typeof b==='string'?JSON.parse(b):b,ia=new Map(A.pieces.map(p=>[p.id,p])),ib=new Map(B.pieces.map(p=>[p.id,p]));
  const add=B.pieces.filter(p=>!ia.has(p.id)),del=A.pieces.filter(p=>!ib.has(p.id));
  if(add.length&&del.length)return`形を作り直し（${add.map(p=>p.name).slice(0,2).join('・')}）`;if(add.length)return`追加：${add.map(p=>p.name).slice(0,2).join('・')}${add.length>2?' ほか':''}`;if(del.length)return`削除：${del.map(p=>p.name).slice(0,2).join('・')}`;
  if(A.seams.length!==B.seams.length)return B.seams.length>A.seams.length?'縫製を追加':'縫製を削除';
  for(const p of B.pieces){const q=ia.get(p.id);if(JSON.stringify(q)!==JSON.stringify(p)){const k=Object.keys({...p,...q}).filter(k=>JSON.stringify(p[k])!==JSON.stringify(q[k]));const KN={pts:'形',ox:'位置',oy:'位置',fabric:'生地',color:'色',buttons:'ボタン',lines:'内部線',t3:'3Dの配置',layer:'重ね順',sa:'縫い代',name:'名前',notches:'ノッチ',stitches:'ステッチ',prints:'プリント'};return`「${p.name}」の${[...new Set(k.map(x=>KN[x]||'設定'))].slice(0,2).join('・')}`}}
  return JSON.stringify(A.seams)!==JSON.stringify(B.seams)?'縫製を変更':'その他の変更'}catch(e){return'変更'}}
function history(){const tb=document.querySelector('#dtabs [data-t=hist]');if(tb){tb.click();return}let d=$('#histP');if(d){d.remove();return}d=document.createElement('div');d.id='histP';d.className='histp';document.body.appendChild(d);histInto(d)}
function histInto(d){
  const draw=()=>{const U=X.undo,R=X.redo,cur=JSON.stringify(X.app.st),L=[];for(let i=0;i<U.length;i++)L.push({k:'u',i,label:histLabel(U[i],i+1<U.length?U[i+1]:cur)});
    const RR=[];for(let i=R.length-1;i>=0;i--){const prev=i===R.length-1?cur:R[i+1];RR.push({k:'r',i,label:histLabel(prev,R[i])})}
    const SN=X.app.snaps||[];d.innerHTML=`<div class="hph"><b>編集の履歴</b><span title="マウスを乗せるとプレビュー・クリックでその時点へ">${U.length} 手</span><button class="btn sm" data-snap title="今の状態に名前を付けて残す（いつでもワンクリックで戻せる）">スナップショット</button>${d.id==='histP'?'<button class="btn" data-x>×</button>':''}</div>${SN.length?`<div class="hsn">${SN.map((q,i)=>`<div class="hsi"><button class="hpi" data-sn="${i}" title="この状態に戻す（元に戻すで取り消せます）">📷 ${esc(q.name)} <small>${q.at}</small></button><button class="lyb" data-snd="${i}" title="スナップショットを削除">×</button></div>`).join('')}</div>`:''}<div class="hpl">${U.length?'':'<p class="note" style="padding:8px">まだ編集していません</p>'}<button class="hpi" data-u="${U.length}">${U.length?'はじめの状態':'今'}</button>${L.map((e,k)=>`<button class="hpi" data-u="${U.length-1-k}">${k+1}. ${esc(e.label)}</button>`).join('')}<div class="hpcur">▶ 今ここ</div>${RR.map((e,k)=>`<button class="hpi redo" data-r="${k+1}">${esc(e.label)}（やり直す）</button>`).join('')}</div>`};
  d.addEventListener('click',e=>{if(e.target.closest('[data-x]')){d.remove();return}if(e.target.closest('[data-snap]')){const L=X.app.snaps||(X.app.snaps=[]);const t=new Date();X.app.snaps.push({name:'スナップショット '+(L.length+1),at:`${t.getHours()}:${String(t.getMinutes()).padStart(2,'0')}`,st:JSON.stringify(X.app.st)});draw();return}
    {const sd=e.target.closest('[data-snd]');if(sd){X.app.snaps.splice(+sd.dataset.snd,1);draw();return}const sn=e.target.closest('[data-sn]');if(sn){const q=X.app.snaps[+sn.dataset.sn];if(q){const T=JSON.parse(q.st);X.app.apply(()=>{for(const k of Object.keys(X.app.st))if(!(k in T))delete X.app.st[k];Object.assign(X.app.st,T);X.app.sel={type:null};return true});X.toast&&X.toast(`「${q.name}」に戻しました（⌘Z で取り消せます）`);draw()}return}}
const u=e.target.closest('[data-u]'),r=e.target.closest('[data-r]');if(u){const n=+u.dataset.u;for(let k=0;k<n;k++)X.doUndo()}if(r){const n=+r.dataset.r;for(let k=0;k<n;k++)X.doRedo()}if(u||r)draw()});
  /* 行にマウスを乗せると、その時点の型紙を2Dでプレビュー（離すと元に戻る） */let pvOrig=null,pvKey=null;const pvEnd=()=>{if(pvOrig){X.app.st=pvOrig;pvOrig=null;pvKey=null;PS.editor.render();d.classList.remove('hpv')}};
  d.addEventListener('pointerover',e=>{const u=e.target.closest('[data-u]'),r=e.target.closest('[data-r]');if(!u&&!r){pvEnd();return}const key=u?'u'+u.dataset.u:'r'+r.dataset.r;if(key===pvKey)return;const U=X.undo,R=X.redo,n=+(u?u.dataset.u:r.dataset.r);const snap=u?(n?U[U.length-n]:null):R[R.length-n];if(!snap){pvEnd();return}
    if(!pvOrig)pvOrig=X.app.st;pvKey=key;try{X.app.st=JSON.parse(snap)}catch(er){pvEnd();return}PS.editor.render();d.classList.add('hpv')});
  d.addEventListener('pointerleave',pvEnd);d.addEventListener('pointerdown',pvEnd,true);
  draw();d.__draw=draw}
/* 編集のたびに開いている履歴を更新 */
const watchHist=()=>{const c=X.app.commit;X.app.commit=(...a)=>{c(...a);for(const d of [$('#histP'),$('#histTab')])if(d&&d.__draw&&!d.hidden)setTimeout(d.__draw)}};PS.histInto=histInto;

/* ---------- ターンテーブル（自動で回す）と動画 ---------- */
let spin=false;function turntable(on){spin=on??!spin;const c=X.controls;c.autoRotate=spin;c.autoRotateSpeed=4;const b=$('#tSpin');if(b)b.classList.toggle('on',spin);}
async function video(){const cv=X.renderer.domElement;if(!cv.captureStream||!window.MediaRecorder){toast('この環境では動画を録画できません');return}
  const types=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'],type=types.find(t=>MediaRecorder.isTypeSupported(t));if(!type){toast('動画の形式に対応していません');return}
  const st=cv.captureStream(30),rec=new MediaRecorder(st,{mimeType:type,videoBitsPerSecond:6e6}),ch=[];rec.ondataavailable=e=>{if(e.data.size)ch.push(e.data)};
  const was=spin,c=X.controls,sp=c.autoRotateSpeed;turntable(true);c.autoRotateSpeed=10;/* 60fps で 6秒で1周 */toast('ターンテーブル動画を録画中…（6秒）');rec.start();
  await new Promise(r=>setTimeout(r,6000));rec.stop();await new Promise(r=>rec.onstop=r);c.autoRotateSpeed=sp;turntable(was);download(new Blob(ch,{type:'video/webm'}),fname('webm'))}

/* ---------- 風 ---------- */
function applyWind(){const o=X.app.opt,S=X.S;if(!S)return;const a=(o.windDir||0)*Math.PI/180;S.wind={s:o.wind||0,dir:o.windDir||0,x:Math.sin(a),z:Math.cos(a)};if(o.wind>0){S.settled=false;S.wake=S.t;if(!X.playing)X.togglePlay()}}

/* ---------- 縫い目の長さチェック（オブジェクト一覧の下に出す） ---------- */
function seamCheck(){const st=X.app.st,g=G();const L=x=>g.parts(x).reduce((t,q)=>{const P=st.pieces.find(y=>y.id===q.p),sp=P&&g.sidePts(P,q);return t+(sp?g.polyLen(sp):0)},0);
  return st.seams.map((s,i)=>({s,i,a:L(s.a),b:L(s.b)})).filter(r=>!r.s.kind&&!(r.s.pucker>0)&&Math.abs(Math.abs(r.a-r.b)-Math.abs(r.s.ease||0))>(X.app.opt.seamTol??.3))}
/* 合印（ノッチ）合わせ：縫い合わせる両側の合印が、同じ位置（長さの比率）に来ているか */
function sideNotches(x){const st=X.app.st,g=G();let off=0;const out=[];for(const q of g.parts(x)){if(q.line)continue;const P=st.pieces.find(y=>y.id===q.p),sp=P&&g.sidePts(P,q);if(!sp)continue;const cum=[0];for(let i=1;i<sp.length;i++)cum.push(cum[i-1]+Math.hypot(sp[i].x-sp[i-1].x,sp[i].y-sp[i-1].y));
    for(const n of P.notches||[]){const c=g.atDist(P,n.a,n.d);if(!c)continue;let bd=1e9,bt=0;for(let i=0;i<sp.length-1;i++){const r=g.proj(sp[i],sp[i+1],c.x,c.y);if(r.d<bd){bd=r.d;bt=cum[i]+r.t*(cum[i+1]-cum[i])}}if(bd<.15&&bt>.2&&bt<cum[cum.length-1]-.2)out.push({P,n,d:off+bt})}off+=cum[cum.length-1]}
  return{L:off,N:out.sort((a,b)=>a.d-b.d)}}
function notchCheck(){const st=X.app.st,tol=X.app.opt.seamTol??.3,res=[];st.seams.forEach((s,i)=>{if(s.kind)return;const A=sideNotches(s.a),B=sideNotches(s.b);if(!A.N.length&&!B.N.length)return;const RV=s.rev!=null?s.rev:!!s._rev;
    const bd=B.N.map(q=>({...q,d:(RV?B.L-q.d:q.d)*(A.L/(B.L||1))})).sort((a,b)=>a.d-b.d);let worst=0;const pairs=[];
    if(A.N.length!==bd.length)res.push({s,i,msg:`合印の数がちがいます（${A.N.length} 個 / ${bd.length} 個）`,a:A,b:B,fix:false});
    else{for(let k=0;k<bd.length;k++){const e=Math.abs(A.N[k].d-bd[k].d);worst=Math.max(worst,e);pairs.push([A.N[k],bd[k]])}if(worst>tol)res.push({s,i,msg:`合印が最大 ${worst.toFixed(1)} cm ずれています`,a:A,b:B,fix:true})}});return res}
/* B 側の合印を A 側と同じ位置（比率）に動かす */
function matchNotches(id){const app=X.app,st=app.st,g=G(),s=st.seams.find(x=>x.id===id);if(!s)return;app.apply(()=>{const A=sideNotches(s.a),B=sideNotches(s.b);if(A.N.length!==B.N.length||!A.N.length)return false;const RV=s.rev!=null?s.rev:!!s._rev;
    const Bs=B.N.map(q=>({...q,o:RV?B.L-q.d:q.d})).sort((a,b)=>a.o-b.o);
    for(let k=0;k<Bs.length;k++){const want=A.N[k].d*(B.L/(A.L||1)),dB=RV?B.L-want:want;let off=0;for(const q of g.parts(s.b)){if(q.line)continue;const P=st.pieces.find(y=>y.id===q.p),sp=P&&g.sidePts(P,q);if(!sp)continue;const L=g.polyLen(sp);if(dB<=off+L+1e-6){let r=dB-off;for(let i=0;i<sp.length-1;i++){const l=Math.hypot(sp[i+1].x-sp[i].x,sp[i+1].y-sp[i].y);if(r<=l||i===sp.length-2){const t=l?Math.min(1,r/l):0,x=sp[i].x+(sp[i+1].x-sp[i].x)*t,y=sp[i].y+(sp[i+1].y-sp[i].y)*t,nd=g.distOf(P,x,y);const N=(P.notches||[]).find(n=>n===Bs[k].n);if(nd&&N&&P===Bs[k].P){N.a=nd.a;N.d=nd.d}break}r-=l}break}off+=L}}return true});toast('合印の位置を合わせました')}
/* 長さを合わせる：B 側の最後の辺を伸び縮みさせて A 側と同じ長さにする */
function matchSeam(id){const app=X.app,st=app.st,g=G(),s=st.seams.find(x=>x.id===id);if(!s||s.b.list||s.b.line)return false;const P=st.pieces.find(q=>q.id===s.b.p);if(!P)return false;
  const L=x=>g.parts(x).reduce((t,q)=>{const Q=st.pieces.find(y=>y.id===q.p),sp=Q&&g.sidePts(Q,q);return t+(sp?g.polyLen(sp):0)},0),want=L(s.a);
  app.apply(()=>{for(let it=0;it<6;it++){const have=L(s.b),diff=want-have;if(Math.abs(diff)<.02)break;const i1=g.idx(P,s.b.to),n=P.pts.length,i0=(i1-1+n)%n,a=P.pts[i0],b=P.pts[i1],l=Math.hypot(b.x-a.x,b.y-a.y)||1;
      const k=diff/l;b.x=+(b.x+(b.x-a.x)*k).toFixed(3);b.y=+(b.y+(b.y-a.y)*k).toFixed(3)}return true});toast('縫い目の長さを合わせました');return true}


/* 縫い目の長さを合わせる（方法・基準を選べる）：o.side 変える側（a/b/long/short）・o.how（curve/end/start/mid）・o.edge（auto/first/last/longest）・o.ease 変える側をもう一方より何 cm 長くするか */
/* なめらかさの点数：変える側の線を細かくたどり、曲がり具合の変化（カクつき）の合計。小さいほどなめらか */
function smoothScore(side){const st=X.app.st,g=G();let pts=[];for(const q of g.parts(side)){if(q.line)continue;const P=st.pieces.find(y=>y.id===q.p),sp=P&&g.sidePts(P,q);if(sp)pts=pts.concat(sp)}
  if(pts.length<4)return 0;/* 等間隔に並べ直す */const L=g.polyLen(pts),N=Math.max(24,Math.min(160,Math.round(L*2))),R=[];let acc=0,j=0;for(let k=0;k<=N;k++){const t=L*k/N;while(j<pts.length-2&&acc+Math.hypot(pts[j+1].x-pts[j].x,pts[j+1].y-pts[j].y)<t){acc+=Math.hypot(pts[j+1].x-pts[j].x,pts[j+1].y-pts[j].y);j++}const l=Math.hypot(pts[j+1].x-pts[j].x,pts[j+1].y-pts[j].y)||1,u=Math.min(1,Math.max(0,(t-acc)/l));R.push({x:pts[j].x+(pts[j+1].x-pts[j].x)*u,y:pts[j].y+(pts[j+1].y-pts[j].y)*u})}
  const th=[];for(let k=1;k<R.length;k++)th.push(Math.atan2(R[k].y-R[k-1].y,R[k].x-R[k-1].x));const cu=[];for(let k=1;k<th.length;k++){let d=th[k]-th[k-1];while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;cu.push(d)}
  let e=0,m=0;for(let k=1;k<cu.length;k++){e+=(cu[k]-cu[k-1])**2;m=Math.max(m,Math.abs(cu[k]-cu[k-1]))}return e*N+m*4}
/* いちばんなめらかに合わせる：いろんなカーブの付け方を全部ためして、長さがぴったり合ったもののうち一番なめらかなものを使う */
const FIT_TRY=[['curve','sin','両端を止めて真ん中をふくらませる'],['curve','sin2','真ん中だけをやわらかくふくらませる'],['curve','wide','全体を広くふくらませる'],['curve','early','始まり寄りをふくらませる'],['curve','late','終わり寄りをふくらませる'],['seg','','カーブの辺の長さを合わせる（ハンドル）'],['spread','','カーブの辺すべてに少しずつ分ける'],['end','','終わりの点を動かす'],['start','','始まりの点を動かす'],['mid','','辺の真ん中を基準に伸び縮み']];
function fitBest(id,o){const st=X.app.st,s=st.seams.find(x=>x.id===id);if(!s)return{ok:false,msg:'縫い目が見つかりません'};const snap=JSON.stringify(st.pieces),seamSnap=JSON.stringify(s);
  const back=()=>{st.pieces.splice(0,st.pieces.length,...JSON.parse(snap));Object.assign(s,JSON.parse(seamSnap))};const res=[];
  for(const [how,prof,label] of FIT_TRY){back();let r;try{r=fitSeam0(id,{...o,how,prof})}catch(e){r={ok:false}}if(!r||!r.ok)continue;const s2=st.seams.find(x=>x.id===id),sc=smoothScore(s2[r.side])+(r.hit||0)*50;res.push({how,prof,label,sc,r})}
  back();if(!res.length)return{ok:false,msg:'どの方法でも合わせきれませんでした'};res.sort((a,b)=>a.sc-b.sc);const b=res[0],r=fitSeam0(id,{...o,how:b.how,prof:b.prof});r.used='best';r.label=b.label;r.tried=res.length;return r}
function fitSeam(id,o){if(o.how==='best')return fitBest(id,o);if(o.how==='auto'){const snap=JSON.stringify(X.app.st.pieces);const r=fitSeam(id,{...o,how:'curve'});if(r.ok){r.used='curve';return r}
    const back=()=>X.app.st.pieces.splice(0,X.app.st.pieces.length,...JSON.parse(snap));let best=null;
    for(const h of ['end','start']){back();const r2=fitSeam0(id,{...o,how:h});if(r2.ok&&(!best||r2.hit<best.hit))best={h,hit:r2.hit}}back();if(!best)return{ok:false,msg:'合わせられませんでした'};const r3=fitSeam0(id,{...o,how:best.h});r3.used=best.h;return r3}
  return fitSeam0(id,o)}
function fitSeam0(id,o){const app=X.app,st=app.st,g=G(),s=st.seams.find(x=>x.id===id);if(!s)return{ok:false,msg:'縫い目が見つかりません'};if(+o.ease)s.ease=+(+o.ease).toFixed(2);else delete s.ease;
  const L=x=>g.parts(x).reduce((t,q)=>{const Q=st.pieces.find(y=>y.id===q.p),sp=Q&&g.sidePts(Q,q);return t+(sp?g.polyLen(sp):0)},0);
  const la=L(s.a),lb=L(s.b);let sd=o.side||'b';if(sd==='long')sd=la>=lb?'a':'b';if(sd==='short')sd=la<lb?'a':'b';const side=s[sd],other=sd==='a'?lb:la,want=other+(+o.ease||0);
  /* 変える側の辺（縫う順） */const E=[];for(const q of g.parts(side)){if(q.line)continue;const P=st.pieces.find(y=>y.id===q.p);if(!P)continue;const i0=g.idx(P,q.from),i1=g.idx(P,q.to),n=P.pts.length;if(i0<0||i1<0)continue;const one=[];for(let i=i0,k=0;i!==i1&&k<n;i=(i+1)%n,k++)one.push({P,i,flip:!!q.flip});E.push(...(q.flip?one.reverse():one))}
  if(!E.length)return{ok:false,msg:'この縫い目は内部線なので合わせられません'};const how=o.how||'curve';let ed=o.edge||'auto';
  const len=e=>g.segLen(e.P,e.i),cv=e=>!!g.curve(...g.segEnds(e.P,e.i));
  if(ed==='auto')ed=how==='curve'?'longest':how==='start'?'first':'last';
  let e=ed==='first'?E[0]:ed==='last'?E[E.length-1]:E.reduce((b,x)=>{const sc=len(x)*(how==='curve'&&cv(x)?2:1);return !b||sc>b.sc?{...x,sc}:b},null);
  const before=st.seams.map(m=>m===s?0:L(m.a)-L(m.b));let ok=true;
  /* カーブで合わせる：間のアンカーがあれば、両端を止めたまま間の点をふくらませる／へこませる（ほかの縫い目に影響しない） */
  if(how==='spread'){const C=E.filter(cv);if(!C.length)return{ok:false,msg:'カーブの辺がありません'};for(let it=0;it<10;it++){const now=L(side),d=want-now;if(Math.abs(d)<.01)break;const tl=C.reduce((t,x)=>t+len(x),0)||1;for(const x of C){const tg=len(x)+d*len(x)/tl;if(!(tg>0)||!g.segFitLen(x.P,x.i,tg))return{ok:false,msg:''}}}
    const now=L(side),hit=st.seams.filter((m,k)=>m!==s&&!m.kind&&Math.abs((L(m.a)-L(m.b))-before[k])>.02).length;return{ok:Math.abs(want-now)<.05,side:sd,P:C[0].P,len:now,other,hit}}
  if(how==='seg'){e=E.filter(cv).reduce((b,x)=>!b||len(x)>len(b)?x:b,null);if(!e)return{ok:false,msg:''};for(let it=0;it<12;it++){const now=L(side),tgt=len(e)+(want-now);if(Math.abs(want-now)<.01)break;if(!(tgt>0)||!g.segFitLen(e.P,e.i,tgt))return{ok:false,msg:''}}
    const now=L(side),hit=st.seams.filter((m,k)=>m!==s&&!m.kind&&Math.abs((L(m.a)-L(m.b))-before[k])>.02).length;return{ok:Math.abs(want-now)<.05,side:sd,P:e.P,i:e.i,len:now,other,hit}}
  if(how==='curve'){const parts=g.parts(side).filter(q=>!q.line);let best=null;for(const q of parts){const P=st.pieces.find(y=>y.id===q.p);if(!P)continue;const i0=g.idx(P,q.from),i1=g.idx(P,q.to),n=P.pts.length,ids=[];for(let i=(i0+1)%n,k=0;i!==i1&&k<n;i=(i+1)%n,k++)ids.push(i);const sp=g.sidePts(P,q),l=sp?g.polyLen(sp):0;if(ids.length&&(!best||l>best.l))best={P,i0,i1,ids,l}}
    if(best){const {P,i0,i1,ids}=best,A=P.pts[i0],B=P.pts[i1],cx=B.x-A.x,cy=B.y-A.y,cl=Math.hypot(cx,cy)||1,nx=-cy/cl,ny=cx/cl,O=ids.map(i=>({x:P.pts[i].x,y:P.pts[i].y}));
      const cum=[0];let pr=A;for(const i of ids){const p=P.pts[i];cum.push(cum[cum.length-1]+Math.hypot(p.x-pr.x,p.y-pr.y));pr=p}const tot=cum[cum.length-1]+Math.hypot(B.x-pr.x,B.y-pr.y)||1;
      const pf=o.prof||'sin',W=t=>pf==='sin2'?Math.sin(Math.PI*t)**2:pf==='wide'?Math.sqrt(Math.sin(Math.PI*t)):pf==='early'?Math.sin(Math.PI*Math.pow(t,1.6)):pf==='late'?Math.sin(Math.PI*Math.pow(t,.6)):Math.sin(Math.PI*t);
      const set=k=>ids.forEach((i,j)=>{const w=W(cum[j+1]/tot);P.pts[i].x=O[j].x+nx*k*w;P.pts[i].y=O[j].y+ny*k*w});
      const f=k=>{set(k);return L(side)-want};const f0=f(0);if(Math.abs(f0)<.01){set(0);return{ok:true,side:sd,P,len:L(side),other,hit:0}}
      const e0=.01,dir=(f(e0)-f(-e0))*(f0<0?1:-1)>0?1:-1;let lo=0,hi=dir*.5,fh=f(hi),guard=0;while(Math.sign(fh)===Math.sign(f0)&&guard++<14){lo=hi;hi*=2;fh=f(hi)}
      if(Math.sign(fh)===Math.sign(f0)){set(0);return{ok:false,msg:'カーブでは合わせきれません。「端の点を動かす」を試してください'}}
      for(let it=0;it<50;it++){const m=(lo+hi)/2,fm=f(m);if(Math.sign(fm)===Math.sign(f0))lo=m;else hi=m}set((lo+hi)/2);ids.forEach(i=>{P.pts[i].x=+P.pts[i].x.toFixed(3);P.pts[i].y=+P.pts[i].y.toFixed(3)});
      const hit=st.seams.filter((m,k)=>m!==s&&!m.kind&&Math.abs((L(m.a)-L(m.b))-before[k])>.02).length;return{ok:Math.abs(L(side)-want)<.05,side:sd,P,len:L(side),other,hit,msg:''}}}
  for(let it=0;it<12;it++){const now=L(side),tgt=len(e)+(want-now);if(Math.abs(want-now)<.01)break;if(!(tgt>0)){ok=false;break}
    if(how==='curve'){ok=g.segFitLen(e.P,e.i,tgt);if(!ok)break}else{/* 向き：縫う順の始まり側を固定＝end。flip の時はパーツの向きと逆 */const pv=how==='mid'?'m':((how==='end')!==e.flip?'a':'b');ok=g.segScale(e.P,e.i,tgt,pv);if(!ok)break}}
  const now=L(side);if(Math.abs(want-now)>.05)ok=false;
  const hit=st.seams.filter((m,k)=>m!==s&&!m.kind&&Math.abs((L(m.a)-L(m.b))-before[k])>.02).length;
  return{ok,side:sd,P:e.P,i:e.i,len:now,other,hit,msg:ok?'':(how==='curve'?'カーブでは短くしきれません（直線の辺はカーブで縮められません）。「端の点を動かす」を試してください':'合わせられませんでした')}}
/* ---------- サイズ表（サイズごとの寸法） ---------- */
function sizeChart(){const app=X.app,st=app.st,g=G(),GR=st.grading,sizes=GR?GR.sizes:['いま'];if(!st.pieces.length){toast('パーツがありません');return}
  const pc=(P,z)=>GR?g.graded(P,z):P,rows=[];
  for(const P of st.pieces.filter(q=>!q.hidden)){const v=sizes.map(z=>{const Q=pc(P,z),b=g.bbox(g.flat(Q.pts));return[b.w,b.h,g.perim(g.flat(Q.pts))]});rows.push([`${P.name}：幅`,v.map(x=>x[0])],[`${P.name}：丈`,v.map(x=>x[1])],[`${P.name}：外周`,v.map(x=>x[2])])}
  st.seams.forEach((s,i)=>{if(s.kind)return;const v=sizes.map(z=>g.parts(s.a).reduce((t,q)=>{const P=st.pieces.find(y=>y.id===q.p);if(!P)return t;const sp=g.sidePts(pc(P,z),q);return t+(sp?g.polyLen(sp):0)},0));rows.push([`縫製 ${i+1}（${[...new Set(g.parts(s.a).map(q=>(st.pieces.find(y=>y.id===q.p)||{}).name))].join('＋')}）`,v])});
  const f=v=>app.fmtL?app.fmtL(v,1):v.toFixed(1),base=GR?sizes.indexOf(GR.base):0;
  const tbl=`<table class="sct"><tr><th>寸法</th>${sizes.map((z,i)=>`<th${i===base?' class="b"':''}>${esc(z)}</th>`).join('')}${GR?'<th>ピッチ</th>':''}</tr>${rows.map(([l,v])=>`<tr><td>${esc(l)}</td>${v.map((x,i)=>`<td${i===base?' class="b"':''}>${f(x)}</td>`).join('')}${GR?`<td>${sizes.length>1?f((v[v.length-1]-v[0])/(sizes.length-1)):''}</td>`:''}</tr>`).join('')}</table>`;
  const csv=[['寸法',...sizes].join(','),...rows.map(([l,v])=>[`"${l}"`,...v.map(x=>x.toFixed(2))].join(','))].join('\n');
  const d=document.createElement('div');d.className='prowrap';d.innerHTML=`<div class="probox"><div class="prohead"><h2>サイズ表</h2><span class="note">${GR?`基準 ${esc(GR.base)}・単位 ${app.opt.unit||'cm'}`:'グレーディングを始めると、サイズごとの列が出ます'}</span><button class="btn" data-c>CSVで保存</button><button class="btn" data-x>閉じる</button></div><div class="probody">${tbl}</div></div>`;
  document.body.appendChild(d);d.querySelector('[data-x]').onclick=()=>d.remove();d.querySelector('[data-c]').onclick=()=>download('﻿'+csv,fname('csv').replace(/\.csv$/,'_sizes.csv'),'text/csv');d.addEventListener('pointerdown',e=>{if(e.target===d)d.remove()})}
/* ---------- 書き出しメニュー ---------- */
function menu(btn){document.querySelectorAll('.ctx').forEach(m=>m.remove());const m=document.createElement('div');m.className='ctx';m.setAttribute('role','menu');
  const it=(k,l,sub)=>`<button data-x="${k}" role="menuitem">${l}${sub?`<kbd>${sub}</kbd>`:''}</button>`;
  m.innerHTML=`<div class="ch">型紙</div>`+it('svg','SVG（型紙）')+it('ai','Illustrator（.ai）で保存：型紙の情報入り・そのまま開き直せる','実寸')+it('svgL','SVG（レイヤー付き・Illustrator用）','実寸')+it('prt','プリント・PDF（用紙・タイル・自動で並べる）…','⌘P')+it('pdf','PDF（実寸・ベクター）')+it('pdfP','PDF（パーツごとに1ページ・実寸）')+it('pimg','画像（PNG・型紙）','150dpi')+it('pjpg','画像（JPG・型紙）','150dpi')+it('dxf','DXF（CAD・カッティング用・縫い代あり／なし）…','mm')+it('yd','用尺・マーカーを計算…')+it('tp','テックパック（仕様書・PDF）…')+it('sz','サイズ表（CSV）…')+it('bom','BOM・材料一覧（CSV）')+it('plm','PLM 連携（XML：パーツ・BOM・縫い目・縫う順番）')+it('hpgl','プロッター（HPGL .plt）…')+it('qr','QR コード（品番・サイズ・素材）…')+it('vp','見るだけのページ（HTML）…')+'<hr><div class="ch">3D</div>'+it('obj','OBJ（3Dの服・テクスチャ1枚）')+it('uv','UV 編集…')+it('glb','GLB / glTF（3Dの服）')+it('png','画像（PNG・3Dの見た目）')+it('lb','ルックブック（3D の向き＋型紙＋生地・PNG／PDF）…')+it('vid','ターンテーブル動画（WebM・6秒）');
  document.body.appendChild(m);const r=btn.getBoundingClientRect();m.style.left=Math.min(innerWidth-m.offsetWidth-6,r.left)+'px';m.style.top=r.bottom+4+'px';
  const off=e=>{if(!m.contains(e.target)&&e.target!==btn){m.remove();document.removeEventListener('pointerdown',off,true)}};setTimeout(()=>document.addEventListener('pointerdown',off,true));
  m.onclick=e=>{const b=e.target.closest('[data-x]');if(!b)return;m.remove();const k=b.dataset.x;({hpgl:()=>PS.fcollab.hpglDlg(),qr:()=>PS.fcollab.qrDlg(),vp:()=>PS.fcollab.viewPage(),lb:()=>X.app.lookbook(),pdfP:()=>PS.ai.exportPerPiece(),bom:()=>X.app.bomCSV(),plm:()=>X.app.plmXML(),prt:()=>PS.ai.printDlg(),ai:()=>PS.ai.exportAI('ai'),svgL:()=>PS.ai.svgLayered(),pdf:()=>PS.ai.exportAI('pdf'),svg:()=>$('#export').click(),sz:sizeChart,dxf:dxfDlg,yd:yardageDlg,tp:techPack,obj:()=>X.app.exportOBJ?X.app.exportOBJ():obj(),uv:()=>X.app.uvDlg(),glb,png:()=>$('#tShot').click(),pimg:()=>X.app.patternImage('png'),pjpg:()=>X.app.patternImage('jpg'),vid:video})[k]()}}

function init(x){X=x;const head=$('#export');if(head&&!$('#expBtn')){const b=document.createElement('button');b.className='btn';b.id='expBtn';b.textContent='書出 ▾';b.title='DXF・OBJ・GLB・用尺・テックパック・動画';head.after(b);b.onclick=()=>menu(b);
    const h=document.createElement('button');h.className='btn';h.id='histBtn';h.textContent='履歴';h.title='編集の履歴（クリックでその時点に戻る）';b.after(h);h.onclick=history}
  const ov=$('#tShot');if(ov&&!$('#tSpin')){const s=document.createElement('button');s.className='btn';s.id='tSpin';s.textContent='回転';s.title='ターンテーブル：服をゆっくり回して見る';ov.before(s);s.onclick=()=>turntable()}
  watchHist();setInterval(()=>{const S=X.S;const o=X.app.opt;if(S&&((S.wind?S.wind.s:0)!==(o.wind||0)||(S.wind&&S.wind.dir!==(o.windDir||0))))applyWind()},500)}
/* いせ量を指定して縫い目を合わせる（袖山とアームホールなど）：長い側のいちばん長い辺のふくらみで調整 */
function easeMatch(id,ease){const app=X.app,st=app.st,g=G(),s=st.seams.find(x=>x.id===id);if(!s)return false;const L=x=>g.parts(x).reduce((t,q)=>{const Q=st.pieces.find(y=>y.id===q.p),sp=Q&&g.sidePts(Q,q);return t+(sp?g.polyLen(sp):0)},0);
  const la=L(s.a),lb=L(s.b),capSide=la>=lb?s.a:s.b,other=la>=lb?lb:la;let best=null;
  for(const q of g.parts(capSide)){if(q.line)continue;const P=st.pieces.find(y=>y.id===q.p);if(!P)continue;const i0=g.idx(P,q.from),i1=g.idx(P,q.to),n=P.pts.length;if(i0<0||i1<0)continue;for(let i=i0,k=0;i!==i1&&k<n;i=(i+1)%n,k++){const l=g.segLen(P,i),cv=!!g.curve(...g.segEnds(P,i));const sc=l*(cv?2:1);if(!best||sc>best.sc)best={P,i,l,sc}}}
  if(!best)return false;let ok=false;app.apply(()=>{const want=other+ease;for(let it=0;it<4;it++){const now=L(capSide),tgt=g.segLen(best.P,best.i)+(want-now);if(Math.abs(want-now)<.02)break;ok=g.segFitLen(best.P,best.i,tgt);if(!ok)break}return ok});
  return ok?{name:best.P.name,len:L(capSide),other}:false}
/* ---------- サステナビリティ：布の使用量・ロス率（用尺の並べ方から）・重さ・CO2 の目安 ----------
   係数は一般によく使われるおおよその値（kg CO2e / 生地 1kg）。生地メーカーの資料があれば欄で置き換える */
const FIBER={cotton:['綿',8],linen:['麻',4.5],wool:['ウール',25],silk:['絹',30],syn:['化学繊維',10],leather:['革',17]};
const fiberOf=k=>/linen/.test(k)?'linen':/^(wool|gabardine|tweed|melton|cashmere|boucle|cableknit)$/.test(k)?'wool':/^(silk|cdc)$/.test(k)?'silk':/^leather$/.test(k)?'leather':/^(cotton|oxford|gauze|poplin|chambray|seersucker|voile|denim|sdenim|canvas|chino|corduroy|wcord|knit|rib|sweat|terry|waffle|flannel|moleskin)$/.test(k)?'cotton':'syn';
function ecoDlg(){const app=X.app,o=app.opt;document.querySelector('.ecodlg')?.remove();const d=document.createElement('div');d.className='dlg ecodlg';const FK=Object.assign({},...Object.entries(FIBER).map(([k,v])=>({[k]:v[1]})),o.ecoK||{});
  d.innerHTML=`<form style="width:560px;max-width:95vw"><h3>サステナビリティ（布のロス・CO2 の目安）</h3><div class="row"><label for="eco-w">布幅 (cm)</label><input id="eco-w" type="number" value="${o.fabW||140}" step="1"></div><div class="row"><label for="eco-n">作る枚数</label><input id="eco-n" type="number" value="${o.ecoN||1}" min="1" step="1"></div><div class="ecor"></div>
    <details><summary>CO2 の係数（kg CO2e ／ 生地 1kg）</summary>${Object.entries(FIBER).map(([k,v])=>`<div class="row"><label for="eco-${k}">${v[0]}</label><input id="eco-${k}" data-f="${k}" type="number" step=".1" value="${FK[k]}"></div>`).join('')}<p class="note">一般によく使われるおおよその値です。生地メーカーの資料があれば置き換えてください。</p></details>
    <div class="btns"><button type="button" class="btn" data-x>閉じる</button></div></form>`;document.body.appendChild(d);const R=d.querySelector('.ecor');
  const calc=()=>{const W=+d.querySelector('#eco-w').value||140,N=Math.max(1,Math.round(+d.querySelector('#eco-n').value||1));for(const el of d.querySelectorAll('[data-f]'))FK[el.dataset.f]=+el.value||0;o.fabW=W;o.ecoN=N;o.ecoK=FK;X.store.set('opt',o);
    const ps=pieces();if(!ps.length){R.innerHTML='<p class="note">パーツがありません</p>';return}const g=G();let area=0,mass=0,co2=0;const byF=new Map();
    for(const P of ps){const F=g.flat(P.pts),SP=g.saPoly?g.saPoly(P):F;let a=0;for(let i=0,j=SP.length-1;i<SP.length;j=i++)a+=(SP[j].x+SP[i].x)*(SP[j].y-SP[i].y);a=Math.abs(a)/2/1e4;const q=String(P.cutN??(P.link?'2':'1'))==='2s'?2:(+(P.cutN??(P.link?2:1))||0);const f=C().FAB[P.fabric]||{},wt=(f.weight||150)/1000,fb=fiberOf(P.fabric||'cotton');const A=a*q*N;area+=A;mass+=A*wt;co2+=A*wt*FK[fb];const e=byF.get(P.fabric)||{n:f.name||P.fabric,A:0};e.A+=A;byF.set(P.fabric,e)}
    const MK=(marker(W)||[]).filter(r=>!r.err),LEN=MK.reduce((t,r)=>t+r.len,0),m=MK.length?{len:LEN}:null,eff=LEN?MK.reduce((t,r)=>t+r.eff*r.len,0)/LEN:0,used=m?m.len*W/1e4*N:0,loss=used?Math.max(0,used-area):0,lossM=area?loss*(mass/area):0;
    R.innerHTML=`<table class="ecot"><tr><th>型紙の面積（縫い代込み）</th><td>${area.toFixed(2)} m²</td></tr><tr><th>用尺（布幅 ${W}cm で並べた長さ）</th><td>${m?(m.len*N/100).toFixed(2):'-'} m（${used.toFixed(2)} m²${MK.length>1?`・生地 ${MK.length} 種類の合計`:''}）</td></tr><tr><th>布の使用効率</th><td>${(eff*100).toFixed(0)}%</td></tr><tr><th>捨てる布（ロス）</th><td>${loss.toFixed(2)} m²・約 ${(lossM*1000).toFixed(0)} g</td></tr><tr><th>服の生地の重さ</th><td>約 ${(mass*1000).toFixed(0)} g</td></tr><tr><th>CO2 の目安（生地をつくるまで）</th><td>約 ${co2.toFixed(2)} kg CO2e${used?`（ロスも含めると 約 ${(co2*used/Math.max(area,1e-9)).toFixed(2)} kg）`:''}</td></tr></table>
      <p class="note">${[...byF.values()].map(e=>`${esc2(e.n)} ${e.A.toFixed(2)} m²`).join('・')}</p><p class="note">使用効率を上げるには：パーツの向き（地の目が許せば 180° 回転）や布幅を変えて、用尺（マーカー）で並べ直してください。</p>`};
  const esc2=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));let tm=0;d.addEventListener('input',()=>{clearTimeout(tm);tm=setTimeout(calc,200)});d.querySelector('[data-x]').onclick=()=>d.remove();d.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();d.remove()}});d.querySelector('form').onsubmit=e=>e.preventDefault();calc()}
PS.pro={ecoDlg,fitSeam,easeMatch,init,sizeChart,dxf,obj,glb,marker,markerSVG,yardageDlg,techPack,history,turntable,video,applyWind,seamCheck,matchSeam,notchCheck,matchNotches,histLabel};
})();
