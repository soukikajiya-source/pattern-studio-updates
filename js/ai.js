/* イラストレーター連携：
   書き出し … PDF互換の .ai／PDF（実寸・ベクター）と、レイヤー分けした SVG
   読み込み … イラストレーターの SVG・.ai（PDF互換で保存したもの）・PDF の閉じたパスをパーツにする */
(()=>{
const G=()=>PS.G;
const K=72/2.54;/* 1cm = 28.35pt */
const X=()=>window.__ps;
const toast=m=>X().toast(m);
const fname=ext=>((X().app.docName||'pattern').replace(/[\\/:*?"<>|]/g,'_'))+'.'+ext;
function download(data,name,type){const b=data instanceof Blob?data:new Blob([data],{type}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast(`「${name}」を書き出しました`)}
const pieces=()=>{const st=X().app.st,GR=st.grading;return(st.pieces||[]).filter(P=>!P.hidden).map(P=>GR?G().graded(P,GR.active):P)};

/* ---------- 書き出しに使う図形（cm、y は下向き） ---------- */
/* 用紙に合わせて自動で並べる：パーツ（縫い代込み）の外枠を棚詰めして、紙の枚数がいちばん少ない幅を選ぶ */
function packShift(ps,o){const g=G(),gap=1.2,B=ps.map(P=>{const F=((P.sa>0||Object.keys(P.saE||{}).length)?g.saPoly(P):g.flat(P.pts));const b=g.bbox(F);return{P,x:b.x0,y:b.y0,w:b.w,h:b.h}}).sort((a,b)=>b.h-a.h);
  const pg=PAPER[o.paper||'A4'],land=!!o.land,PW=(land?pg[1]:pg[0])-2-(o.ov??1),PH=(land?pg[0]:pg[1])-2-(o.ov??1);let best=null;
  for(let k=1;k<=6;k++){const lim=Math.max(PW*k,...B.map(b=>b.w))+.01;let x=0,y=0,rh=0,mx=0;const pos=new Map();for(const b of B){if(x>0&&x+b.w>lim){x=0;y+=rh+gap;rh=0}pos.set(b.P.id,{dx:x-b.x,dy:y-b.y});x+=b.w+gap;rh=Math.max(rh,b.h);mx=Math.max(mx,x)}const H=y+rh,nc=Math.ceil(mx/PW),nr=Math.ceil(H/PH);let n=0;for(let r=0;r<nr;r++)for(let c=0;c<nc;c++){const X0=c*PW,Y0=r*PH;if(B.some(b=>{const q=pos.get(b.P.id),bx=b.x+q.dx,by=b.y+q.dy;return bx<X0+PW&&bx+b.w>X0&&by<Y0+PH&&by+b.h>Y0}))n++}if(!best||n<best.n)best={n,pos}}
  return best.pos}
const PAPER={A4:[21,29.7],A3:[29.7,42],B4:[25.7,36.4],B5:[18.2,25.7],Letter:[21.59,27.94]};
/* パーツのラベル（イラレ・CAD の型紙と同じ）：品番・サイズ・裁断枚数と生地・寸法 */
function labelOf(P,b){const st=X().app.st,gr=st.grading,cn=P.cutN??(P.link?'2':'1'),CN={'1':'×1','2':'×2（左右対称）','2s':'×2','4':'×4','0':'裁断しない'}[cn]||'×'+cn,CM={lining:'裏地',fuse:'芯',contrast:'別布'}[P.cutM]||'表地';return[(st.doc||{}).style,gr&&gr.active?`サイズ ${gr.active}`:'',`${CM} ${CN}`,`${b.w.toFixed(1)} × ${b.h.toFixed(1)} cm`].filter(Boolean).join('　')}
function shapes(o){o=o||{};const g=G(),ps=pieces();if(!ps.length)return null;const out=[];let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;const SH=o.pack?packShift(ps,o):null;
  const ext=p=>{x0=Math.min(x0,p.x);y0=Math.min(y0,p.y);x1=Math.max(x1,p.x);y1=Math.max(y1,p.y)};
  for(const P of ps){const sh=SH?SH.get(P.id):null,T=sh?p=>({x:p.x+sh.dx,y:p.y+sh.dy}):p=>({x:p.x+P.ox,y:p.y+P.oy}),n=P.pts.length;
    /* 出来上がり線：直線と3次ベジェの列 */const segs=[];for(let i=0;i<n;i++){const a=P.pts[i],b=P.pts[(i+1)%n],c=g.curve(a,b);segs.push(c?{c:[T(c[1]),T(c[2]),T(b)]}:{l:T(b)})}
    const FL=g.flat(P.pts).map(T),SP=(o.sa!==false&&(P.sa>0||Object.keys(P.saE||{}).length))?g.saPoly(P).map(T):[];
    /* わ（折り山）の辺 */const folds=[];for(let i=0;i<n;i++){const a=P.pts[i];if(!(P.foldE||{})[a.id])continue;folds.push([...g.segPts(P.pts,i),P.pts[(i+1)%n]].map(T))}FL.forEach(ext);SP.forEach(ext);
    const b=g.bbox(FL),GS=g.grainSeg(P).map(T);
    const notches=[];for(const N of P.notches||[]){const q=g.atDist(P,N.a,N.d);if(q){const L=Math.max(.7,P.sa||0);notches.push([T(q),T({x:q.x+q.nx*L,y:q.y+q.ny*L})])}}
    out.push({P,folds,start:T(P.pts[0]),segs,cut:SP,lines:(P.lines||[]).filter(L=>!L.mk).map(L=>[T(L.a),T(L.b)]),marks:PS.marks.exp(P,X().app.st,T),notches,grain:g.grainOn(P)?GS:null,name:{x:b.cx,y:b.cy-b.h*.08,s:P.name||'',h:Math.max(.8,Math.min(1.6,b.w/Math.max(4,(P.name||'').length)*1.2))},
      sub:{x:b.cx,y:b.cy-b.h*.08+2,s:labelOf(P,b)}})}
  const m=2;return{list:out,x0:x0-m,y0:y0-m,w:x1-x0+2*m,h:y1-y0+2*m}}

/* ---------- PDF（.ai としても開ける） ---------- */
function pdfBytes(opt){opt=opt||{};const D=shapes(opt);if(!D)return null;const W=D.w*K,H=D.h*K,f=v=>v.toFixed(2),X_=p=>f((p.x-D.x0)*K),Y_=p=>f((D.y0+D.h-p.y)*K),P_=p=>X_(p)+' '+Y_(p);
  const hex=s=>{let h='';for(const ch of String(s)){const c=ch.codePointAt(0);if(c>0xffff){const v=c-0x10000;h+=(0xd800+(v>>10)).toString(16).padStart(4,'0')+(0xdc00+(v&1023)).toString(16).padStart(4,'0')}else h+=c.toString(16).padStart(4,'0')}return'<'+h+'>'};
  const textW=s=>{let w=0;for(const ch of String(s))w+=ch.charCodeAt(0)>255?1:.55;return w};
  /* レイヤー（オプショナルコンテンツ）ごとに描く */
  const inc=opt.inc||{},L0={cut:'裁ち線',sew:'出来上がり線',int:'内部線',notch:'合印',grain:'地の目',fold:'わ（折り山）',mark:'記号',text:'パーツ名'},L=Object.fromEntries(Object.entries(L0).filter(([k])=>inc[k]!==false)),keys=Object.keys(L),cs={};keys.forEach(k=>cs[k]=[]);
  for(const S of D.list){
    {let d=P_(S.start)+' m\n';for(const s of S.segs)d+=s.c?`${P_(s.c[0])} ${P_(s.c[1])} ${P_(s.c[2])} c\n`:`${P_(s.l)} l\n`;d+='h S\n';
      if(S.cut.length){cs.cut&&cs.cut.push(S.cut.map((p,i)=>P_(p)+(i?' l':' m')).join('\n')+'\nh S');cs.sew&&cs.sew.push(d)}else (cs.cut||cs.sew||[]).push(d)}
    if(cs.fold)for(const F of S.folds){cs.fold.push(F.map((p,i)=>P_(p)+(i?' l':' m')).join('\n')+'\nS');const m=F[Math.floor(F.length/2)],fs=1.1*K;cs.text&&cs.text.push(`BT /F1 ${f(fs)} Tf ${f((m.x-D.x0)*K-fs/2)} ${f((D.y0+D.h-m.y)*K-fs/2)} Td ${hex('わ')} Tj ET`)}
    if(cs.int)for(const [a,b] of S.lines)cs.int.push(`${P_(a)} m ${P_(b)} l S`);
    if(cs.notch)for(const [a,b] of S.notches)cs.notch.push(`${P_(a)} m ${P_(b)} l S`);
    if(cs.mark)for(const m of S.marks){if(m.s!=null){const fs=m.h*K,r=-(m.rot||0)*Math.PI/180,co=Math.cos(r),si=Math.sin(r),w=textW(m.s)*fs/2,x=(m.x-D.x0)*K-w*co+fs*.35*si,y=(D.y0+D.h-m.y)*K-w*si-fs*.35*co;cs.mark.push(`BT /F1 ${f(fs)} Tf ${co.toFixed(4)} ${si.toFixed(4)} ${(-si).toFixed(4)} ${co.toFixed(4)} ${f(x)} ${f(y)} Tm ${hex(m.s)} Tj ET`);continue}
      const q=m.c?Array.from({length:25},(_,i)=>({x:m.c.x+m.r*Math.cos(i*Math.PI/12),y:m.c.y+m.r*Math.sin(i*Math.PI/12)})):m.pts;cs.mark.push(`${m.w==='b'?'1.2':'0.5'} w [${m.d?PS.marks.DASH[m.d].map(v=>f(v*K)).join(' '):''}]0 d ${q.map((p,i)=>P_(p)+(i?' l':' m')).join(' ')} S`)}
    if(S.grain){const [a,b]=S.grain,dx=b.x-a.x,dy=b.y-a.y,L2=Math.hypot(dx,dy)||1,ux=dx/L2,uy=dy/L2,h=.8,w2=.35;const head=(t,s)=>`${P_({x:t.x-s*ux*h+uy*w2,y:t.y-s*uy*h-ux*w2})} m ${P_(t)} l ${P_({x:t.x-s*ux*h-uy*w2,y:t.y-s*uy*h+ux*w2})} l S`;
      cs.grain&&cs.grain.push(`${P_(a)} m ${P_(b)} l S${S.P.nap==='gyaku'?'':'\n'+head(b,1)}${S.P.nap==='nade'?'':'\n'+head(a,-1)}`)}
    if(cs.text)for(const t of [S.name,{...S.sub,h:S.name.h*.6}]){const fs=t.h*K,w=textW(t.s)*fs;cs.text.push(`BT /F1 ${f(fs)} Tf ${f((t.x-D.x0)*K-w/2)} ${f((D.y0+D.h-t.y)*K)} Td ${hex(t.s)} Tj ET`)}}
  const style={mark:'0 0 0 RG 0 0 0 rg 0.5 w []0 d',fold:'0 0 0 RG 1.2 w [10 5]0 d',cut:'0 0 0 RG 0.6 w []0 d',sew:'0.2 0.2 0.2 RG 0.4 w [3 2]0 d',int:'0 0.35 0.8 RG 0.4 w [4 2]0 d',notch:'0.85 0.1 0.1 RG 0.6 w []0 d',grain:'0.3 0.3 0.3 RG 0.4 w []0 d',text:'0 0 0 rg'};
  let content='1 J 1 j\n';keys.forEach((k,i)=>{content+=`/OC /oc${i} BDC\nq ${style[k]}\n${cs[k].join('\n')}\nQ\nEMC\n`});
  /* オブジェクトを並べて xref を作る */
  const objs=[],add=s=>{objs.push(s);return objs.length};
  const cat=add(''),pagesN=add(''),pageN=add(''),contN=add(''),fontN=add(''),cidN=add(''),fdN=add('');const ocN=keys.map(k=>add(''));
  const enc=new TextEncoder();
  /* 型紙アプリの情報（縫い合わせ・配置・生地など全部）を PDF の添付ファイルとして埋め込む。中身は16進の文字だけなので、ファイル全体が文字だけになる */
  const app0=X().app,proj=JSON.stringify({app:'pattern-studio',version:2,...app0.st,body:app0.body});let hx='';for(const b of enc.encode(proj))hx+=(b<16?'0':'')+b.toString(16);hx+='>';
  const embN=add({dict:`<< /Type /EmbeddedFile /Subtype /application#2Fjson /Filter /ASCIIHexDecode /Length ${hx.length} >>`,bytes:enc.encode(hx)}),fsN=add(`<< /Type /Filespec /F (pattern-studio.json) /UF (pattern-studio.json) /EF << /F ${embN} 0 R >> /Desc (Pattern Studio project) >>`);
  objs[cat-1]=`<< /Type /Catalog /Pages ${pagesN} 0 R /PSProject ${embN} 0 R /Names << /EmbeddedFiles << /Names [(pattern-studio.json) ${fsN} 0 R] >> >> /OCProperties << /OCGs [${ocN.map(n=>n+' 0 R').join(' ')}] /D << /Order [${ocN.map(n=>n+' 0 R').join(' ')}] /ON [${ocN.map(n=>n+' 0 R').join(' ')}] >> >> >>`;
  const RES=`/Font << /F1 ${fontN} 0 R >> /Properties << ${ocN.map((n,i)=>`/oc${i} ${n} 0 R`).join(' ')} >>`;
  if(opt.perPiece){/* パーツごとに1ページ（アートボード）：型紙全体を部品（XObject）にして、各ページはそのパーツの範囲（まわり 1.5cm）だけを実寸で見せる */
    const cb=enc.encode(content);objs[contN-1]={dict:`<< /Type /XObject /Subtype /Form /BBox [0 0 ${f(W)} ${f(H)}] /Resources << ${RES} >> /Length ${cb.length} >>`,bytes:cb};
    const BB=D.list.map(S=>{const pts=[...(S.cut||[]),S.start,...S.segs.map(q=>q.l||q.c[2])].filter(Boolean);let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const q of pts){const x=(q.x-D.x0)*K,y=(D.y0+D.h-q.y)*K;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}return[x0,y0,x1,y1]});
    const kids=[],M=1.5*K;BB.forEach((b,pi)=>{const x0=b[0]-M,y0=b[1]-M,pw=b[2]-b[0]+2*M,ph=b[3]-b[1]+2*M;const pc=`q 1 0 0 1 ${f(-x0)} ${f(-y0)} cm /Fm0 Do Q\n`;const pb=enc.encode(pc),cn=add({dict:`<< /Length ${pb.length} >>`,bytes:pb}),pn=add('');
      objs[pn-1]=`<< /Type /Page /Parent ${pagesN} 0 R /MediaBox [0 0 ${f(pw)} ${f(ph)}] /ArtBox [0 0 ${f(pw)} ${f(ph)}] /Resources << ${RES} /XObject << /Fm0 ${contN} 0 R >> >> /Contents ${cn} 0 R >>`;kids.push(pn)});
    objs[pagesN-1]=`<< /Type /Pages /Kids [${kids.map(k=>k+' 0 R').join(' ')}] /Count ${kids.length} >>`;objs[pageN-1]='<< >>';
  }else if(!opt.tile){
  objs[pagesN-1]=`<< /Type /Pages /Kids [${pageN} 0 R] /Count 1 >>`;
  objs[pageN-1]=`<< /Type /Page /Parent ${pagesN} 0 R /MediaBox [0 0 ${f(W)} ${f(H)}] /ArtBox [0 0 ${f(W)} ${f(H)}] /Resources << ${RES} >> /Contents ${contN} 0 R >>`;
  const cb=enc.encode(content);objs[contN-1]={dict:`<< /Length ${cb.length} >>`,bytes:cb};
  }else{/* A4 分割印刷：型紙全体を1つの部品（XObject）にして、のりしろ1cmを重ねながら A4 に並べる */
    const pg=PAPER[opt.paper||'A4'],land=opt.tile==='A4L'||!!opt.land,PW=(land?pg[1]:pg[0])*K,PH=(land?pg[0]:pg[1])*K,M=1*K,OV=(opt.ov??1)*K,IW=PW-2*M,IH=PH-2*M,SX=IW-OV,SY=IH-OV,nc=Math.max(1,Math.ceil((W-OV)/SX)),nr=Math.max(1,Math.ceil((H-OV)/SY));
    const cb=enc.encode(content);objs[contN-1]={dict:`<< /Type /XObject /Subtype /Form /BBox [0 0 ${f(W)} ${f(H)}] /Resources << ${RES} >> /Length ${cb.length} >>`,bytes:cb};
    const BB=D.list.map(S=>{const pts=[...(S.cut||[]),S.start,...S.segs.map(q=>q.l||q.c[2])].filter(Boolean);let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const q of pts){const x=(q.x-D.x0)*K,y=(D.y0+D.h-q.y)*K;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}return[x0,y0,x1,y1]});
    const used=(tx,ty)=>BB.some(b=>b[2]>tx&&b[0]<tx+IW&&b[3]>ty&&b[1]<ty+IH);const keep=[];for(let r=0;r<nr;r++)for(let c=0;c<nc;c++)if(used(c*SX,H-IH-r*SY))keep.push([r,c]);
    const kids=[];const col=c=>String.fromCharCode(65+c%26)+(c>=26?Math.floor(c/26):'');
    keep.forEach(([r,c],pi)=>{const tx=c*SX,ty=H-IH-r*SY,lab=`${col(c)}${r+1}`;let pc=`q ${f(M)} ${f(M)} ${f(IW)} ${f(IH)} re W n 1 0 0 1 ${f(M-tx)} ${f(M-ty)} cm /Fm0 Do Q\n`;
      pc+=`q 0.6 0.6 0.6 RG 0.3 w [2 2]0 d ${f(M)} ${f(M)} ${f(IW)} ${f(IH)} re S Q\n`;
      /* のりしろ（重なり）の帯：右と下 */if(c<nc-1)pc+=`q 0.85 0.9 1 rg ${f(M+IW-OV)} ${f(M)} ${f(OV)} ${f(IH)} re f Q\n`;if(r<nr-1)pc+=`q 0.85 0.9 1 rg ${f(M)} ${f(M)} ${f(IW)} ${f(OV)} re f Q\n`;
      /* 合わせの三角：上・左の辺に */const tri=(x,y,dx,dy)=>`${f(x)} ${f(y)} m ${f(x+dx+dy)} ${f(y+dy-dx)} l ${f(x+dx-dy)} ${f(y+dy+dx)} l h f`;
      pc+=`q 0.85 0.1 0.1 rg ${tri(M+IW/2,M+IH,0,-8)} ${tri(M,M+IH/2,8,0)} Q\n`;
      pc+=`q 0 0 0 rg BT /F1 9 Tf ${f(M)} ${f(PH-M*.65)} Td ${hex(`${X().app.docName||'型紙'}　${lab}（${pi+1}/${keep.length}枚）　列A〜${col(nc-1)}・行1〜${nr}・青い帯（${opt.ov??1}cm）を隣の紙に重ねて貼る`)} Tj ET Q\n`;
      pc+=`q 0.2 0.2 0.2 rg BT /F1 22 Tf ${f(PW-M-30)} ${f(M+8)} Td ${hex(lab)} Tj ET Q\n`;
      if(pi===0)pc+=`q 0 0 0 RG 0.6 w ${f(M+10)} ${f(M+10)} ${f(5*K)} ${f(5*K)} re S 0 0 0 rg BT /F1 8 Tf ${f(M+10)} ${f(M+14+5*K)} Td ${hex('5cm 角：この四角が 5cm になるよう「実際のサイズ（100%）」で印刷')} Tj ET Q\n`;
      const pb=enc.encode(pc),cn=add({dict:`<< /Length ${pb.length} >>`,bytes:pb}),pn=add('');objs[pn-1]=`<< /Type /Page /Parent ${pagesN} 0 R /MediaBox [0 0 ${f(PW)} ${f(PH)}] /Resources << ${RES} /XObject << /Fm0 ${contN} 0 R >> >> /Contents ${cn} 0 R >>`;kids.push(pn)})
    objs[pagesN-1]=`<< /Type /Pages /Kids [${kids.map(k=>k+' 0 R').join(' ')}] /Count ${kids.length} >>`;objs[pageN-1]='<< >>';}
  objs[fontN-1]=`<< /Type /Font /Subtype /Type0 /BaseFont /KozGoPr6N-Regular /Encoding /UniJIS-UTF16-H /DescendantFonts [${cidN} 0 R] >>`;
  objs[cidN-1]=`<< /Type /Font /Subtype /CIDFontType0 /BaseFont /KozGoPr6N-Regular /CIDSystemInfo << /Registry (Adobe) /Ordering (Japan1) /Supplement 6 >> /FontDescriptor ${fdN} 0 R /DW 1000 >>`;
  objs[fdN-1]=`<< /Type /FontDescriptor /FontName /KozGoPr6N-Regular /Flags 4 /FontBBox [-538 -374 1254 1418] /ItalicAngle 0 /Ascent 880 /Descent -120 /CapHeight 763 /StemV 116 >>`;
  keys.forEach((k,i)=>objs[ocN[i]-1]=`<< /Type /OCG /Name ${hex(L[k]).replace('<','<FEFF')} >>`);
  const parts=[enc.encode('%PDF-1.6\n%PSAI\n')];let off=parts[0].length;const xref=[];
  objs.forEach((o,i)=>{xref.push(off);const head=enc.encode(`${i+1} 0 obj\n`);let body;if(typeof o==='string')body=[enc.encode(o+'\nendobj\n')];else body=[enc.encode(o.dict+'\nstream\n'),o.bytes,enc.encode('\nendstream\nendobj\n')];
    parts.push(head,...body);off+=head.length+body.reduce((a,b)=>a+b.length,0)});
  let x=`xref\n0 ${objs.length+1}\n0000000000 65535 f \n`;for(const o of xref)x+=String(o).padStart(10,'0')+' 00000 n \n';
  x+=`trailer\n<< /Size ${objs.length+1} /Root ${cat} 0 R /Info << /Producer (Pattern Studio) /Title ${hex(X().app.docName||'pattern').replace('<','<FEFF')} >> >>\nstartxref\n${off}\n%%EOF\n`;parts.push(enc.encode(x));
  return new Blob(parts,{type:'application/pdf'})}
/* 印刷・PDF の書き出し（イラレの「プリント」と同じく、用紙・向き・タイル・入れるものを選んでから）。右側にページ割りのプレビュー */
function printDlg(){const app=X().app,o=app.opt.prt||{paper:'A4',land:false,mode:'tile',ov:1,pack:false,inc:{}};const d=document.createElement('div');d.className='dlg';
  const ck=(k,l)=>`<label style="display:block"><input type="checkbox" data-inc="${k}"${o.inc[k]===false?'':' checked'}> ${l}</label>`;
  d.innerHTML=`<form style="width:680px!important;max-width:94vw;display:grid;grid-template-columns:minmax(0,1fr) 230px;gap:14px"><div style="min-width:0"><h3>印刷・PDF で書き出し</h3>
    <div class="row"><label for="pr-mode">出し方</label><select id="pr-mode"><option value="tile"${o.mode==='tile'?' selected':''}>実寸を用紙に分けて印刷（タイル）</option><option value="one"${o.mode==='one'?' selected':''}>実寸の1枚（プロッター・大判）</option></select></div>
    <div class="row"><label for="pr-paper">用紙</label><select id="pr-paper">${Object.keys(PAPER).map(k=>`<option${k===o.paper?' selected':''}>${k}</option>`).join('')}</select></div>
    <div class="row"><label for="pr-land">向き</label><select id="pr-land"><option value="0">縦</option><option value="1"${o.land?' selected':''}>横</option></select></div>
    <div class="row"><label for="pr-ov">のりしろ (cm)</label><input type="number" step="0.5" min="0" max="3" id="pr-ov" value="${o.ov??1}"></div>
    <div class="row"><label for="pr-pack">並べ方</label><select id="pr-pack"><option value="0">今の配置のまま</option><option value="1"${o.pack?' selected':''}>用紙に合わせて自動で並べる（枚数が少なくなる）</option></select></div>
    <div style="margin:6px 0 2px;font-size:12px;opacity:.8">入れるもの</div>${ck('cut','縫い代（裁ち線）')}${ck('notch','合印')}${ck('grain','地の目（布目線）')}${ck('fold','わ（折り山）')}${ck('int','内部線')}${ck('mark','記号（タック・ダーツ・ボタンなど）')}${ck('text','パーツ名と寸法')}
    <div class="btns" style="justify-content:flex-end"><button type="button" class="btn" data-x>キャンセル</button><button class="btn primary">書き出す</button></div></div>
    <div><div id="pr-pv" style="background:#fff;border:1px solid #999;border-radius:4px;aspect-ratio:1;display:flex;align-items:center;justify-content:center;overflow:hidden"></div><p class="note" id="pr-n" style="margin-top:6px"></p></div></form>`;
  document.body.appendChild(d);const f=d.querySelector('form'),$$=k=>f.querySelector('#pr-'+k);
  const read=()=>{const inc={};f.querySelectorAll('[data-inc]').forEach(c=>{if(!c.checked)inc[c.dataset.inc]=false});return{mode:$$('mode').value,paper:$$('paper').value,land:$$('land').value==='1',ov:+$$('ov').value||0,pack:$$('pack').value==='1',inc}};
  const pv=()=>{const v=read(),D=shapes({...v,sa:v.inc.cut!==false});if(!D)return;const pg=PAPER[v.paper],PW=(v.land?pg[1]:pg[0])-2,PH=(v.land?pg[0]:pg[1])-2,SX=PW-v.ov,SY=PH-v.ov,nc=Math.max(1,Math.ceil((D.w-v.ov)/SX)),nr=Math.max(1,Math.ceil((D.h-v.ov)/SY));
    let sv=`<svg viewBox="${D.x0-1} ${D.y0-1} ${Math.max(D.w,nc*SX+v.ov)+2} ${Math.max(D.h,nr*SY+v.ov)+2}" style="width:100%;height:100%">`;let used=0;
    if(v.mode==='tile')for(let r=0;r<nr;r++)for(let c=0;c<nc;c++){const x=D.x0+c*SX,y=D.y0+r*SY,u=D.list.some(S=>{const pts=[...(S.cut.length?S.cut:[]),S.start,...S.segs.map(q=>q.l||q.c[2])];return pts.some(p=>p.x>=x&&p.x<=x+PW&&p.y>=y&&p.y<=y+PH)});if(u)used++;sv+=`<rect x="${x}" y="${y}" width="${PW}" height="${PH}" fill="${u?'rgba(61,139,253,.06)':'none'}" stroke="${u?'#3d8bfd':'#ccc'}" stroke-width="${D.w/300}" stroke-dasharray="${D.w/80}"/>`}
    for(const S of D.list){const pts=S.cut.length?S.cut:[S.start,...S.segs.map(q=>q.l||q.c[2])];sv+=`<polygon points="${pts.map(p=>p.x+','+p.y).join(' ')}" fill="#eee" stroke="#222" stroke-width="${D.w/400}"/>`;for(const F of S.folds||[])sv+=`<polyline points="${F.map(p=>p.x+','+p.y).join(' ')}" fill="none" stroke="#c00" stroke-width="${D.w/250}" stroke-dasharray="${D.w/60} ${D.w/150}"/>`}
    $$('pv').innerHTML=sv+'</svg>';$$('n').textContent=v.mode==='tile'?`${v.paper}${v.land?'横':'縦'}で ${used} 枚（${nc}列×${nr}行のうち型紙がある紙だけ）。5cm の確認用の四角とページ番号・貼り合わせの三角が入ります。`:`実寸 ${D.w.toFixed(0)} × ${D.h.toFixed(0)} cm の1枚`};
  f.addEventListener('input',pv);f.addEventListener('change',pv);pv();
  d.querySelector('[data-x]').onclick=()=>d.remove();d.addEventListener('keydown',e=>{if(e.key==='Escape')d.remove()});
  f.onsubmit=e=>{e.preventDefault();const v=read();app.opt.prt=v;X().store.set('opt',app.opt);d.remove();const b=pdfBytes({...v,sa:v.inc.cut!==false,tile:v.mode==='tile'?(v.land?'A4L':'A4'):null});if(!b){toast('パーツがありません');return}download(b,fname('pdf').replace(/\.pdf$/,v.mode==='tile'?`_${v.paper}分割.pdf`:'.pdf'),'application/pdf');toast(v.mode==='tile'?`${v.paper} 分割の PDF を書き出しました（実際のサイズ・100% で印刷してください）`:'実寸の PDF を書き出しました')}}
function exportTile(land){const b=pdfBytes({tile:land?'A4L':'A4'});if(!b){toast('パーツがありません');return}download(b,fname('pdf').replace(/\.pdf$/,'_A4分割.pdf'),'application/pdf');toast('A4 分割の PDF を書き出しました（実際のサイズ・100% で印刷してください）')}
function exportPerPiece(){const b=pdfBytes({perPiece:true});if(!b){toast('パーツがありません');return}download(b,fname('pdf').replace(/\.pdf$/,'_parts.pdf'),'application/pdf')}
function exportAI(ext){const b=pdfBytes();if(!b){toast('パーツがありません');return}download(b,fname(ext||'ai'),ext==='pdf'?'application/pdf':'application/postscript')}

/* ---------- レイヤー付き SVG（実寸。イラストレーターで開くとグループ名がレイヤーになる） ---------- */
function svgLayered(){const D=shapes();if(!D){toast('パーツがありません');return}const f=v=>(+v).toFixed(3),P_=p=>f(p.x)+' '+f(p.y),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const L={CUT:'裁ち線',SEW:'出来上がり線',INTERNAL:'内部線',NOTCH:'合印',GRAIN:'地の目',FOLD:'わ（折り山）',MARK:'記号',TEXT:'パーツ名'},o={};for(const k in L)o[k]=[];
  for(const S of D.list){const id=esc(S.P.name||'');let d='M'+P_(S.start);for(const s of S.segs)d+=s.c?`C${P_(s.c[0])} ${P_(s.c[1])} ${P_(s.c[2])}`:`L${P_(s.l)}`;d+='Z';
    if(S.cut.length){o.CUT.push(`<path data-name="${id}" d="M${S.cut.map(P_).join('L')}Z"/>`);o.SEW.push(`<path data-name="${id}" d="${d}"/>`)}else o.CUT.push(`<path data-name="${id}" d="${d}"/>`);
    for(const [a,b] of S.lines)o.INTERNAL.push(`<line x1="${f(a.x)}" y1="${f(a.y)}" x2="${f(b.x)}" y2="${f(b.y)}"/>`);
    for(const [a,b] of S.notches)o.NOTCH.push(`<line x1="${f(a.x)}" y1="${f(a.y)}" x2="${f(b.x)}" y2="${f(b.y)}"/>`);
    if(S.grain){const [a,b]=S.grain;o.GRAIN.push(`<line x1="${f(a.x)}" y1="${f(a.y)}" x2="${f(b.x)}" y2="${f(b.y)}" ${S.P.nap==='nade'?'':'marker-start="url(#ar)"'} ${S.P.nap==='gyaku'?'':'marker-end="url(#ar)"'}/>`)}
    for(const F of S.folds){const m=F[Math.floor(F.length/2)];o.FOLD.push(`<polyline points="${F.map(p=>f(p.x)+','+f(p.y)).join(' ')}"/><text x="${f(m.x)}" y="${f(m.y)}" font-size="1.1" stroke="none" fill="#000">わ</text>`)}
    o.MARK.push(PS.marks.svgOut(S.marks));
    o.TEXT.push(`<text x="${f(S.name.x)}" y="${f(S.name.y)}" font-size="${f(S.name.h)}">${esc(S.name.s)}</text><text x="${f(S.sub.x)}" y="${f(S.sub.y)}" font-size="${f(S.name.h*.6)}">${esc(S.sub.s)}</text>`)}
  const st={CUT:'fill="none" stroke="#000" stroke-width="0.03"',SEW:'fill="none" stroke="#333" stroke-width="0.02" stroke-dasharray="0.3 0.2"',INTERNAL:'fill="none" stroke="#0a5ad0" stroke-width="0.02" stroke-dasharray="0.4 0.2"',NOTCH:'stroke="#d01a1a" stroke-width="0.03"',GRAIN:'stroke="#555" stroke-width="0.02"',FOLD:'fill="none" stroke="#000" stroke-width="0.06" stroke-dasharray="1 0.45"',MARK:'fill="none"',TEXT:'fill="#000" text-anchor="middle" font-family="Hiragino Sans, Kozuka Gothic Pr6N, sans-serif"'};
  const svg=`<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${f(D.w*10)}mm" height="${f(D.h*10)}mm" viewBox="${f(D.x0)} ${f(D.y0)} ${f(D.w)} ${f(D.h)}">\n<defs><marker id="ar" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10" fill="none" stroke="#555"/></marker></defs>\n`+
    Object.keys(L).map(k=>`<g id="${k}" data-name="${L[k]}" ${st[k]}>\n${o[k].join('\n')}\n</g>`).join('\n')+'\n</svg>\n';
  download(svg,fname('svg'),'image/svg+xml')}

/* ================= 読み込み ================= */
/* 1本のパス（サブパス）＝ {pts:[{x,y,hi,ho}], closed} を cm で返す */
const unitCm={mm:.1,cm:1,in:2.54,pt:2.54/72,pc:2.54/6,px:2.54/72};
function parseD(d,M){/* M: 点を変換する関数 */const out=[];let cur=null,x=0,y=0,sx=0,sy=0,lc=null,lq=null,cmd='';
  const tk=d.match(/[a-zA-Z]|-?(?:\d*\.\d+|\d+\.?)(?:e[-+]?\d+)?/g)||[];let i=0;const num=()=>+tk[i++];const isN=()=>i<tk.length&&!/[a-zA-Z]/.test(tk[i]);
  const start=(px,py)=>{cur={pts:[{x:px,y:py}],closed:false};out.push(cur)};
  const lineTo=(px,py)=>{if(!cur)start(x,y);cur.pts.push({x:px,y:py})};
  const cubic=(x1,y1,x2,y2,px,py)=>{if(!cur)start(x,y);const L=cur.pts[cur.pts.length-1];L.ho={x:x1,y:y1};cur.pts.push({x:px,y:py,hi:{x:x2,y:y2}})};
  while(i<tk.length){if(/[a-zA-Z]/.test(tk[i]))cmd=tk[i++];const rel=cmd===cmd.toLowerCase(),C=cmd.toUpperCase(),ox=rel?x:0,oy=rel?y:0;
    if(C==='M'){x=num()+ox;y=num()+oy;start(x,y);sx=x;sy=y;cmd=rel?'l':'L';lc=lq=null;continue}
    if(C==='Z'){if(cur){cur.closed=true;x=sx;y=sy;cur=null}lc=lq=null;if(!isN())continue;else continue}
    if(C==='L'){x=num()+ox;y=num()+oy;lineTo(x,y);lc=lq=null;continue}
    if(C==='H'){x=num()+(rel?x:0);lineTo(x,y);lc=lq=null;continue}
    if(C==='V'){y=num()+(rel?y:0);lineTo(x,y);lc=lq=null;continue}
    if(C==='C'){const a=num()+ox,b=num()+oy,c=num()+ox,e=num()+oy;x=num()+ox;y=num()+oy;cubic(a,b,c,e,x,y);lc={x:c,y:e};lq=null;continue}
    if(C==='S'){const a=lc?2*x-lc.x:x,b=lc?2*y-lc.y:y,c=num()+ox,e=num()+oy;x=num()+ox;y=num()+oy;cubic(a,b,c,e,x,y);lc={x:c,y:e};lq=null;continue}
    if(C==='Q'||C==='T'){let qx,qy;if(C==='Q'){qx=num()+ox;qy=num()+oy}else{qx=lq?2*x-lq.x:x;qy=lq?2*y-lq.y:y}const px=num()+ox,py=num()+oy;cubic(x+2/3*(qx-x),y+2/3*(qy-y),px+2/3*(qx-px),py+2/3*(qy-py),px,py);x=px;y=py;lq={x:qx,y:qy};lc=null;continue}
    if(C==='A'){/* 円弧は細かい直線に */const rx0=Math.abs(num()),ry0=Math.abs(num()),rot=num()*Math.PI/180,fa=num(),fs=num(),px=num()+ox,py=num()+oy;
      const pts=arcPts(x,y,rx0,ry0,rot,fa,fs,px,py);for(const q of pts)lineTo(q.x,q.y);x=px;y=py;lc=lq=null;continue}
    i++}
  /* 変換（行列）をかけて、ハンドルを相対に直す */
  for(const s of out){for(const p of s.pts){for(const k of ['hi','ho'])if(p[k]){const q=M(p[k]);p[k]=q}const q=M(p);p.x=q.x;p.y=q.y}
    for(const p of s.pts)for(const k of ['hi','ho'])if(p[k])p[k]={x:p[k].x-p.x,y:p[k].y-p.y};
    /* 最後の点が最初の点と同じなら1つにまとめる */const a=s.pts[0],b=s.pts[s.pts.length-1];if(s.pts.length>2&&Math.hypot(a.x-b.x,a.y-b.y)<1e-3){if(b.hi)a.hi=b.hi;s.pts.pop();s.closed=true}}
  return out}
function arcPts(x1,y1,rx,ry,phi,fa,fs,x2,y2){if(!rx||!ry)return[{x:x2,y:y2}];const c=Math.cos(phi),s=Math.sin(phi),dx=(x1-x2)/2,dy=(y1-y2)/2,x1p=c*dx+s*dy,y1p=-s*dx+c*dy;let L=x1p*x1p/(rx*rx)+y1p*y1p/(ry*ry);if(L>1){rx*=Math.sqrt(L);ry*=Math.sqrt(L)}
  const sg=fa===fs?-1:1,num=rx*rx*ry*ry-rx*rx*y1p*y1p-ry*ry*x1p*x1p,co=sg*Math.sqrt(Math.max(0,num/(rx*rx*y1p*y1p+ry*ry*x1p*x1p))),cxp=co*rx*y1p/ry,cyp=-co*ry*x1p/rx,cx=c*cxp-s*cyp+(x1+x2)/2,cy=s*cxp+c*cyp+(y1+y2)/2;
  const ang=(ux,uy,vx,vy)=>Math.atan2(ux*vy-uy*vx,ux*vx+uy*vy);let t1=ang(1,0,(x1p-cxp)/rx,(y1p-cyp)/ry),dt=ang((x1p-cxp)/rx,(y1p-cyp)/ry,(-x1p-cxp)/rx,(-y1p-cyp)/ry);if(!fs&&dt>0)dt-=2*Math.PI;if(fs&&dt<0)dt+=2*Math.PI;
  const n=Math.max(4,Math.ceil(Math.abs(dt)/(Math.PI/16))),out=[];for(let k=1;k<=n;k++){const t=t1+dt*k/n;out.push({x:cx+rx*Math.cos(t)*c-ry*Math.sin(t)*s,y:cy+rx*Math.cos(t)*s+ry*Math.sin(t)*c})}return out}

function fromSVG(text){const doc=new DOMParser().parseFromString(text,'image/svg+xml'),root=doc.documentElement;if(!root||root.nodeName.toLowerCase()!=='svg')throw'SVGとして読めませんでした';
  /* 画面に置いて、変形（transform）をブラウザに計算させる */
  const host=document.createElement('div');host.style.cssText='position:fixed;left:-99999px;top:0;width:10px;height:10px;overflow:hidden;visibility:hidden';const svg=document.importNode(root,true);host.appendChild(svg);document.body.appendChild(host);
  try{const vb=(svg.getAttribute('viewBox')||'').split(/[\s,]+/).map(Number),wA=svg.getAttribute('width')||'',um=/([a-z%]+)\s*$/.exec(wA),unit=um?um[1]:'px';
    let k=unitCm[unit]||2.54/72;if(vb.length===4&&parseFloat(wA)&&unit!=='%')k=parseFloat(wA)*(unitCm[unit]||2.54/72)/vb[2];
    const rootInv=(svg.getScreenCTM()||svg.createSVGMatrix()).inverse();const paths=[],texts=[];
    const nameOf=el=>{for(let e=el;e&&e!==svg;e=e.parentNode){const n=e.getAttribute&&(e.getAttribute('data-name')||e.getAttribute('inkscape:label')||e.getAttribute('id'));if(n&&!/^(path|_x|g\d|Layer|レイヤー|svg_|rect|polygon|circle|ellipse)/i.test(n)&&n.length<40)return n.replace(/_x([0-9A-F]{4})_/g,(m,h)=>String.fromCharCode(parseInt(h,16))).replace(/_\d+_?$/,'')}return''};
    for(const el of svg.querySelectorAll('path,rect,polygon,polyline,circle,ellipse,line,text')){if(el.closest('defs,clipPath,mask,symbol,marker,pattern'))continue;
      const m=(el.getScreenCTM()?rootInv.multiply(el.getScreenCTM()):svg.createSVGMatrix()),M=p=>({x:(m.a*p.x+m.c*p.y+m.e)*k,y:(m.b*p.x+m.d*p.y+m.f)*k}),tag=el.nodeName.toLowerCase(),A=n=>+(el.getAttribute(n)||0);
      if(tag==='text'){const t=(el.textContent||'').trim();if(t&&!/^[\d.]+ × [\d.]+ cm$/.test(t)){const p=M({x:A('x'),y:A('y')});texts.push({x:p.x,y:p.y,s:t})}continue}
      let d='';if(tag==='path')d=el.getAttribute('d')||'';
      else if(tag==='rect'){const x=A('x'),y=A('y'),w=A('width'),h=A('height');d=`M${x} ${y}h${w}v${h}h${-w}z`}
      else if(tag==='polygon'||tag==='polyline'){const n=(el.getAttribute('points')||'').trim().split(/[\s,]+/).map(Number);d='M'+n.join(' ')+(tag==='polygon'?'z':'')}
      else if(tag==='line')d=`M${A('x1')} ${A('y1')}L${A('x2')} ${A('y2')}`;
      else{const cx=A('cx'),cy=A('cy'),rx=tag==='circle'?A('r'):A('rx'),ry=tag==='circle'?A('r'):A('ry'),c=.5523;d=`M${cx+rx} ${cy}C${cx+rx} ${cy+ry*c} ${cx+rx*c} ${cy+ry} ${cx} ${cy+ry}C${cx-rx*c} ${cy+ry} ${cx-rx} ${cy+ry*c} ${cx-rx} ${cy}C${cx-rx} ${cy-ry*c} ${cx-rx*c} ${cy-ry} ${cx} ${cy-ry}C${cx+rx*c} ${cy-ry} ${cx+rx} ${cy-ry*c} ${cx+rx} ${cy}z`}
      const grp=(()=>{for(let e=el.parentNode;e&&e!==svg;e=e.parentNode){const n=(e.getAttribute&&(e.getAttribute('id')||'')).replace(/_\d+_?$/,'');if(/^(PATTERN|INTERNAL|SA|NOTCH|GRAIN|TEXT|CUT|SEW)$/.test(n))return n}return''})();
      let rid='';for(let e=el;e&&e!==svg&&!rid;e=e.parentNode){const n=e.getAttribute&&e.getAttribute('id')||'';const m=/PS_([A-Za-z0-9]+)/.exec(n);if(m)rid=m[1]}
      for(const s of parseD(d,M)){s.name=nameOf(el);s.grp=grp;s.rid=rid;paths.push(s)}}
    return{paths,texts}}finally{host.remove()}}

/* PDF・.ai（PDF互換）：ページの描画命令からパスを拾う */
async function fromPDF(buf){const u8=new Uint8Array(buf),str=new TextDecoder('latin1').decode(u8);if(!/^%PDF/.test(str.slice(0,1024).replace(/^[^%]*/,''))&&!str.includes('%PDF'))throw'この .ai は PDF互換ではありません（イラストレーターで「PDF互換ファイルを作成」にチェックして保存するか、SVGで書き出してください）';
  const off={};for(const m of str.matchAll(/(\d+)\s+0\s+obj\b/g))off[m[1]]=m.index+m[0].length;
  const objStr=n=>{const o=off[n];if(o==null)return'';const e=str.indexOf('endobj',o);return str.slice(o,e<0?undefined:e)};
  const streamOf=async n=>{const o=off[n];if(o==null)return'';const s=str.indexOf('stream',o);const dict=str.slice(o,s);let a=s+6;if(str[a]==='\r')a++;if(str[a]==='\n')a++;
    let len=null;const lm=/\/Length\s+(\d+)(\s+0\s+R)?/.exec(dict);if(lm){if(lm[2]){const v=/^\s*(\d+)/.exec(objStr(lm[1]));if(v)len=+v[1]}else len=+lm[1]}
    let e=len!=null?a+len:str.indexOf('endstream',a);let bytes=u8.slice(a,e);
    if(/FlateDecode/.test(dict)){const ds=new DecompressionStream('deflate');const out=await new Response(new Blob([bytes]).stream().pipeThrough(ds)).arrayBuffer().catch(()=>null);if(!out)return'';bytes=new Uint8Array(out)}
    else if(/\/Filter/.test(dict))return'';return new TextDecoder('latin1').decode(bytes)};
  const pages=Object.keys(off).filter(n=>/\/Type\s*\/Page(?!s)/.test(objStr(n)));if(!pages.length)throw'ページが見つかりませんでした';
  const pg=objStr(pages[0]),mb=(/\/MediaBox\s*\[([^\]]+)\]/.exec(pg)||/\/MediaBox\s*\[([^\]]+)\]/.exec(str)||[0,'0 0 595 842'])[1].trim().split(/\s+/).map(Number);
  let cn=[];const cm=/\/Contents\s*(\[([^\]]*)\]|(\d+)\s+0\s+R)/.exec(pg);if(cm){if(cm[3])cn=[cm[3]];else cn=[...cm[2].matchAll(/(\d+)\s+0\s+R/g)].map(x=>x[1])}
  let content='';for(const n of cn)content+=(await streamOf(n))+'\n';
  /* 描画命令を読む（q Q cm m l c v y h re と塗り／線の命令） */
  const k=2.54/72,H=mb[3];const paths=[];let ctm=[1,0,0,1,0,0];const stack=[];let cur=[],sub=null,ops=[];
  const T=(x,y)=>({x:(ctm[0]*x+ctm[2]*y+ctm[4]-mb[0])*k,y:(H-(ctm[1]*x+ctm[3]*y+ctm[5]))*k});
  const mul=(a,b)=>[a[0]*b[0]+a[1]*b[2],a[0]*b[1]+a[1]*b[3],a[2]*b[0]+a[3]*b[2],a[2]*b[1]+a[3]*b[3],a[4]*b[0]+a[5]*b[2]+b[4],a[4]*b[1]+a[5]*b[3]+b[5]];
  const tk=content.replace(/\((?:\\.|[^\\)])*\)/g,' ').replace(/%[^\n\r]*/g,' ').match(/[-+]?(?:\d*\.\d+|\d+\.?)|[A-Za-z*'"]+|\[|\]|<<|>>|\/[^\s\/\[\]<>()]+/g)||[];
  let last=null;
  for(const t of tk){if(/^[-+]?(\d|\.)/.test(t)){ops.push(+t);continue}
    const o=ops;ops=[];
    switch(t){case'q':stack.push(ctm.slice());break;case'Q':ctm=stack.pop()||[1,0,0,1,0,0];break;case'cm':if(o.length>=6)ctm=mul(o.slice(-6),ctm);break;
      case'm':sub={pts:[T(o[0],o[1])],closed:false};cur.push(sub);last=[o[0],o[1]];break;
      case'l':if(sub){sub.pts.push(T(o[0],o[1]));last=[o[0],o[1]]}break;
      case'c':if(sub){const L=sub.pts[sub.pts.length-1];L.ho=T(o[0],o[1]);sub.pts.push({...T(o[4],o[5]),hi:T(o[2],o[3])});last=[o[4],o[5]]}break;
      case'v':if(sub&&last){const L=sub.pts[sub.pts.length-1];L.ho=T(last[0],last[1]);sub.pts.push({...T(o[2],o[3]),hi:T(o[0],o[1])});last=[o[2],o[3]]}break;
      case'y':if(sub){const L=sub.pts[sub.pts.length-1];L.ho=T(o[0],o[1]);sub.pts.push({...T(o[2],o[3]),hi:T(o[2],o[3])});last=[o[2],o[3]]}break;
      case'h':if(sub)sub.closed=true;break;
      case're':{const [x,y,w,h]=o;sub={pts:[T(x,y),T(x+w,y),T(x+w,y+h),T(x,y+h)],closed:true};cur.push(sub);break}
      case'S':case's':case'f':case'F':case'f*':case'B':case'B*':case'b':case'b*':if('sbb*'.includes(t)&&sub)sub.closed=true;paths.push(...cur);cur=[];sub=null;break;
      case'n':cur=[];sub=null;break;
      case'BT':case'ET':case'Do':break}}
  for(const s of paths){for(const p of s.pts)for(const kk of ['hi','ho'])if(p[kk])p[kk]={x:p[kk].x-p.x,y:p[kk].y-p.y};const a=s.pts[0],b=s.pts[s.pts.length-1];if(s.pts.length>2&&Math.hypot(a.x-b.x,a.y-b.y)<1e-3){if(b.hi)a.hi=b.hi;s.pts.pop();s.closed=true}}
  return{paths,texts:[]}}

/* 拾ったパスをパーツにする：閉じたパス＝パーツ、その中の開いたパス＝内部線、中の文字＝パーツ名 */
function build({paths,texts}){const g=G();if(paths.some(p=>p.grp==='PATTERN')){paths=paths.filter(p=>p.grp==='PATTERN'||p.grp==='INTERNAL')}const flatOf=s=>{const P={pts:s.pts};return g.flat(P.pts)};
  const area=F=>{let a=0;for(let i=0;i<F.length;i++){const p=F[i],q=F[(i+1)%F.length];a+=p.x*q.y-q.x*p.y}return a/2};
  const inside=(F,x,y)=>{let c=false;for(let i=0,j=F.length-1;i<F.length;j=i++){const a=F[i],b=F[j];if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)c=!c}return c};
  /* 同じ形が重なっている（塗りと線を別々に描いたもの）ときは1つに */
  const closed=[],seen=new Set();for(const s of paths){if(!s.closed||s.pts.length<3)continue;const F=flatOf(s),A=Math.abs(area(F));if(A<1)continue;const bb=g.bbox(F),key=[bb.x0,bb.y0,bb.w,bb.h].map(v=>v.toFixed(1)).join(',');if(seen.has(key))continue;seen.add(key);closed.push({s,F,A,bb})}
  closed.sort((a,b)=>b.A-a.A);
  /* ほかのパーツの中にすっぽり入っている閉じたパス（ポケット位置など）は内部線にする */
  const top=[],inner=[];for(const c of closed){const host=top.find(t=>t.bb.x0<=c.bb.x0&&t.bb.y0<=c.bb.y0&&t.bb.x0+t.bb.w>=c.bb.x0+c.bb.w&&t.bb.y0+t.bb.h>=c.bb.y0+c.bb.h&&c.F.every((p,i)=>i%4||inside(t.F,p.x,p.y)));if(host)inner.push({c,host});else top.push(c)}
  if(!top.length)throw'閉じたパス（パーツの輪郭）が見つかりませんでした';
  const out=[];
  for(const t of top){const b=t.bb;
    const pts=t.s.pts.map(p=>{const q=G().P(p.x-b.x0,p.y-b.y0);if(p.hi&&Math.hypot(p.hi.x,p.hi.y)>1e-4)q.hi={x:p.hi.x,y:p.hi.y};if(p.ho&&Math.hypot(p.ho.x,p.ho.y)>1e-4)q.ho={x:p.ho.x,y:p.ho.y};
      if(q.hi&&q.ho){const c=q.hi.x*q.ho.y-q.hi.y*q.ho.x,L=Math.hypot(q.hi.x,q.hi.y)*Math.hypot(q.ho.x,q.ho.y);if(Math.abs(c)<.02*L&&q.hi.x*q.ho.x+q.hi.y*q.ho.y<0)q.smooth=true}return q});
    /* 時計回りにそろえる（パーツの向きを統一） */
    if(area(t.F)<0){pts.reverse();for(const p of pts){const h=p.hi;p.hi=p.ho;p.ho=h;if(!p.hi)delete p.hi;if(!p.ho)delete p.ho}}
    const tx=texts.filter(x=>inside(t.F,x.x,x.y)).sort((a,b)=>(b.named?1:0)-(a.named?1:0)||a.y-b.y);const name=(tx[0]&&tx[0].s)||t.s.name||'';
    const lines=[];for(const s of paths){if(s.closed||s.pts.length<2)continue;const F=flatOf(s);if(!F.every(p=>inside(t.F,p.x,p.y)))continue;for(let i=0;i+1<F.length;i++)if(Math.hypot(F[i+1].x-F[i].x,F[i+1].y-F[i].y)>.2)lines.push({id:G().uid('l'),a:{x:F[i].x-b.x0,y:F[i].y-b.y0},b:{x:F[i+1].x-b.x0,y:F[i+1].y-b.y0}})}
    for(const {c,host} of inner)if(host===t){const F=c.F;for(let i=0;i<F.length;i++){const p=F[i],q=F[(i+1)%F.length];if(Math.hypot(q.x-p.x,q.y-p.y)>.2)lines.push({id:G().uid('l'),a:{x:p.x-b.x0,y:p.y-b.y0},b:{x:q.x-b.x0,y:q.y-b.y0}})}}
    out.push({name:t.s.rid?(t.s.name||name):name,rid:t.s.rid,pts,lines,ox:b.x0,oy:b.y0,sa:t.s.sa})}
  return out}

/* 埋め込んだ型紙アプリの情報を取り出す（見つからなければ null） */
function projectFrom(text){const m=/\/PSProject (\d+) 0 R/.exec(text);if(!m)return null;const i=text.indexOf('\n'+m[1]+' 0 obj');if(i<0)return null;const a=text.indexOf('stream\n',i),b=text.indexOf('endstream',a);if(a<0||b<0)return null;
  const hx=text.slice(a+7,b).replace(/[^0-9a-fA-F]/g,'');const by=new Uint8Array(hx.length>>1);for(let k=0;k<by.length;k++)by[k]=parseInt(hx.substr(k*2,2),16);try{return new TextDecoder().decode(by)}catch(e){return null}}
PS.projectFrom=projectFrom;
/* ---------- DXF の読み込み（CAD・AAMA/ASTM の型紙） ---------- */
function parseDXF(text){const L=text.split(/\r?\n/),pr=[];for(let i=0;i+1<L.length;i+=2){const c=parseInt(L[i].trim(),10);if(isNaN(c)){i--;continue}pr.push([c,L[i+1].trim()])}
  let ins=0,sec='',poly=null,tgt=null,blk=null,list=null,bhead=false;const blocks={},ents=[];
  for(let i=0;i<pr.length;i++){const [c,v]=pr[i];
    if(c===9&&v==='$INSUNITS'){const n=pr[i+1];if(n&&n[0]===70)ins=+n[1]}
    if(c!==0){if(bhead){if(c===2&&!blk.name)blk.name=v;else if(c===10)blk.bx=+v;else if(c===20)blk.by=+v}else if(tgt)tgt.g.push([c,v]);continue}
    bhead=false;
    if(v==='SECTION'){sec=(pr[i+1]||[])[1]||'';tgt=poly=null;list=sec==='ENTITIES'?ents:null;continue}if(v==='ENDSEC'){sec='';tgt=poly=null;list=null;continue}
    if(sec==='BLOCKS'&&v==='BLOCK'){blk={name:'',bx:0,by:0,ents:[]};list=blk.ents;tgt=poly=null;bhead=true;continue}
    if(sec==='BLOCKS'&&v==='ENDBLK'){if(blk&&blk.name)blocks[blk.name]=blk;blk=null;list=null;tgt=poly=null;continue}
    if(!list){tgt=poly=null;continue}
    if(v==='VERTEX'&&poly){const vx={t:'VERTEX',g:[]};poly.v.push(vx);tgt=vx;continue}
    if(v==='SEQEND'){tgt=poly=null;continue}
    const e={t:v,g:[],v:[]};list.push(e);tgt=e;poly=v==='POLYLINE'?e:null}
  return{ins,blocks,ents}}
const gv=(e,c,d)=>{const q=e.g.find(p=>p[0]===c);return q?q[1]:d},gn=(e,c,d=0)=>{const q=e.g.find(p=>p[0]===c);return q?+q[1]:d};
/* 図形を「点の列（ベジェの取っ手つき）」にする。座標はファイルの単位のまま、変換 M をかける */
function dxfShapes(D){const out=[],texts=[];
  const arcSeg=(pts,cx,cy,r,a0,a1)=>{/* a0→a1（ラジアン）を90°以下に分けてベジェに */const n=Math.max(1,Math.ceil(Math.abs(a1-a0)/(Math.PI/2)-1e-9)),da=(a1-a0)/n,k=4/3*Math.tan(da/4)*r;
    for(let s=0;s<n;s++){const t0=a0+da*s,t1=t0+da,P0=pts[pts.length-1];P0.ho={x:cx+r*Math.cos(t0)-k*Math.sin(t0),y:cy+r*Math.sin(t0)+k*Math.cos(t0)};const x1=cx+r*Math.cos(t1),y1=cy+r*Math.sin(t1);pts.push({x:x1,y:y1,hi:{x:x1+k*Math.sin(t1),y:y1-k*Math.cos(t1)}})}};
  const bulgeTo=(pts,x1,y1,b)=>{const P0=pts[pts.length-1];if(!b||Math.abs(b)<1e-9){pts.push({x:x1,y:y1});return}const th=4*Math.atan(b),dx=x1-P0.x,dy=y1-P0.y,ch=Math.hypot(dx,dy);if(ch<1e-12)return;const r=ch/(2*Math.sin(Math.abs(th)/2)),mx=(P0.x+x1)/2,my=(P0.y+y1)/2,h=r*Math.cos(Math.abs(th)/2)*(b>0?1:-1)*(Math.abs(th)>Math.PI?-1:1);
    const cx=mx-dy/ch*h,cy=my+dx/ch*h,a0=Math.atan2(P0.y-cy,P0.x-cx);arcSeg(pts,cx,cy,r,a0,a0+th);const L=pts[pts.length-1];L.x=x1;L.y=y1};
  const vtx=(e)=>{/* LWPOLYLINE の 10/20/42 の並び */const V=[];let c=null;for(const [k,v] of e.g){if(k===10){c={x:+v,y:0,b:0};V.push(c)}else if(k===20&&c)c.y=+v;else if(k===42&&c)c.b=+v}return V};
  const bspline=(e)=>{const deg=gn(e,71,3),K=e.g.filter(p=>p[0]===40).map(p=>+p[1]),C=[];let c=null;for(const [k,v] of e.g){if(k===10){c={x:+v,y:0};C.push(c)}else if(k===20&&c)c.y=+v}
    const F=[];c=null;for(const [k,v] of e.g){if(k===11){c={x:+v,y:0};F.push(c)}else if(k===21&&c)c.y=+v}
    if(C.length<deg+1||K.length!==C.length+deg+1)return F.length>1?F:C;const lo=K[deg],hi=K[C.length],N=Math.max(16,C.length*6),P=[];
    for(let s=0;s<=N;s++){const t=Math.min(hi-1e-9,lo+(hi-lo)*s/N);let k=deg;while(k<C.length-1&&K[k+1]<=t)k++;const d=[];for(let j=0;j<=deg;j++)d.push({...C[k-deg+j]});
      for(let r=1;r<=deg;r++)for(let j=deg;j>=r;j--){const i=k-deg+j,a=(t-K[i])/((K[i+deg-r+1]-K[i])||1);d[j]={x:(1-a)*d[j-1].x+a*d[j].x,y:(1-a)*d[j-1].y+a*d[j].y}}P.push(d[deg])}return P};
  const tf=(M,p)=>({x:M[0]*p.x+M[1]*p.y+M[4],y:M[2]*p.x+M[3]*p.y+M[5]}),mul=(A,B)=>[A[0]*B[0]+A[1]*B[2],A[0]*B[1]+A[1]*B[3],A[2]*B[0]+A[3]*B[2],A[2]*B[1]+A[3]*B[3],A[0]*B[4]+A[1]*B[5]+A[4],A[2]*B[4]+A[3]*B[5]+A[5]];
  const walk=(list,M,grpName,depth,blkLayer)=>{for(const e of list){const lay=String(gv(e,8,blkLayer||'0'));let pts=null,closed=false;
    const push=(P,cl)=>{for(const p of P){const q=tf(M,p);for(const k of ['hi','ho'])if(p[k])p[k]=tf(M,p[k]);p.x=q.x;p.y=q.y}out.push({pts:P,closed:cl,layer:lay,grpName})};
    if(e.t==='LINE')push([{x:gn(e,10),y:gn(e,20)},{x:gn(e,11),y:gn(e,21)}],false);
    else if(e.t==='LWPOLYLINE'||e.t==='POLYLINE'){const V=e.t==='LWPOLYLINE'?vtx(e):e.v.map(v=>({x:gn(v,10),y:gn(v,20),b:gn(v,42)}));if(V.length<2)continue;closed=!!(gn(e,70)&1);const P=[{x:V[0].x,y:V[0].y}];
      for(let i=1;i<V.length;i++)bulgeTo(P,V[i].x,V[i].y,V[i-1].b);if(closed&&V[V.length-1].b){bulgeTo(P,V[0].x,V[0].y,V[V.length-1].b)}else if(closed){const a=P[0],b=P[P.length-1];if(Math.hypot(a.x-b.x,a.y-b.y)>1e-9)P.push({x:a.x,y:a.y})}push(P,closed)}
    else if(e.t==='ARC'||e.t==='CIRCLE'){const cx=gn(e,10),cy=gn(e,20),r=gn(e,40);let a0=e.t==='ARC'?gn(e,50)*Math.PI/180:0,a1=e.t==='ARC'?gn(e,51)*Math.PI/180:2*Math.PI;if(a1<=a0)a1+=2*Math.PI;const P=[{x:cx+r*Math.cos(a0),y:cy+r*Math.sin(a0)}];arcSeg(P,cx,cy,r,a0,a1);push(P,e.t==='CIRCLE')}
    else if(e.t==='ELLIPSE'){const cx=gn(e,10),cy=gn(e,20),mx=gn(e,11),my=gn(e,21),ra=gn(e,40,1),t0=gn(e,41,0);let t1=gn(e,42,2*Math.PI);if(t1<=t0)t1+=2*Math.PI;const n=Math.max(12,Math.ceil((t1-t0)/(Math.PI/16))),P=[];for(let s=0;s<=n;s++){const t=t0+(t1-t0)*s/n;P.push({x:cx+mx*Math.cos(t)-my*ra*Math.sin(t),y:cy+my*Math.cos(t)+mx*ra*Math.sin(t)})}push(P,Math.abs(t1-t0-2*Math.PI)<1e-6)}
    else if(e.t==='SPLINE'){const P=bspline(e);if(P.length>1)push(P.map(p=>({x:p.x,y:p.y})),!!(gn(e,70)&1))}
    else if(e.t==='TEXT'||e.t==='MTEXT'){let s=String(gv(e,1,'')).replace(/\\P/g,' ').replace(/\\[A-Za-z][^;]*;/g,'').replace(/[{}]/g,'').trim();const m=/piece\s*name\s*:\s*(.+)/i.exec(s);if(m)s=m[1].trim();if(s){const q=tf(M,{x:gn(e,10),y:gn(e,20)});texts.push({x:q.x,y:q.y,s,named:!!m,layer:lay,grpName})}}
    else if(e.t==='INSERT'&&depth<6){const B=D.blocks[gv(e,2,'')];if(!B)continue;const sx=gn(e,41,1),sy=gn(e,42,1),a=gn(e,50,0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
      const T=mul(M,[c*sx,-s*sy,s*sx,c*sy,gn(e,10),gn(e,20)]),T2=mul(T,[1,0,0,1,-B.bx,-B.by]);walk(B.ents,T2,grpName||B.name,depth+1,lay)}}};
  walk(D.ents,[1,0,0,1,0,0],'',0,'');
  /* INSERT が1つもない（ブロックに型紙だけ入っている）ファイルはブロックを並べる */
  if(!out.length&&Object.keys(D.blocks).length){let x=0;for(const B of Object.values(D.blocks)){if(/^\*/.test(B.name))continue;const n0=out.length;walk(B.ents,[1,0,0,1,x-B.bx,-B.by],B.name,1,'');if(out.length>n0){let mx=-1e9;for(let k=n0;k<out.length;k++)for(const p of out[k].pts)mx=Math.max(mx,p.x);x=mx+10}}}
  return{shapes:out,texts}}
/* 開いた線（LINE・ARC のつながり）を端点でつないで閉じた輪郭にする */
function chainShapes(S,tol){const open=S.filter(s=>!s.closed),res=S.filter(s=>s.closed),used=new Set(),d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const rev=P=>P.slice().reverse().map(p=>({x:p.x,y:p.y,hi:p.ho,ho:p.hi}));
  for(let i=0;i<open.length;i++){if(used.has(i))continue;used.add(i);let P=open[i].pts.map(p=>({...p})),grow=true;
    while(grow){grow=false;const end=P[P.length-1];for(let j=0;j<open.length;j++){if(used.has(j)||open[j].layer!==open[i].layer||open[j].grpName!==open[i].grpName)continue;const Q=open[j].pts;let R=null;if(d(Q[0],end)<tol)R=Q.map(p=>({...p}));else if(d(Q[Q.length-1],end)<tol)R=rev(Q);if(!R)continue;used.add(j);if(R[0].hi===undefined)delete R[0].hi;end.ho=R[0].ho;R.shift();P.push(...R);grow=true;break}}
    const cl=P.length>2&&d(P[0],P[P.length-1])<tol;res.push({pts:P,closed:cl,layer:open[i].layer,grpName:open[i].grpName})}
  for(const s of res){for(const p of s.pts){for(const k of ['hi','ho'])if(!p[k])delete p[k]}if(s.closed){const a=s.pts[0],b=s.pts[s.pts.length-1];if(s.pts.length>2&&d(a,b)<tol){if(b.hi)a.hi=b.hi;s.pts.pop()}}}
  return res}
const DXFU={1:['インチ',2.54],2:['フィート',30.48],4:['mm',.1],5:['cm',1],6:['m',100]};
/* 単位（cm に何倍するか）を決めて、取り込み用の {paths,texts} にする */
function dxfData(text){const D=parseDXF(text),{shapes,texts}=dxfShapes(D);if(!shapes.length)throw'DXF の中に線が見つかりませんでした';
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const s of shapes)for(const p of s.pts){x0=Math.min(x0,p.x);y0=Math.min(y0,p.y);x1=Math.max(x1,p.x);y1=Math.max(y1,p.y)}const ext=Math.max(x1-x0,y1-y0,1e-9);
  const S=chainShapes(shapes,ext*4e-4),lays=new Set(S.map(s=>s.layer.toUpperCase()));
  const aama=lays.has('1')&&[...D.ents].some(e=>e.t==='INSERT')||lays.has('1')&&lays.has('14');
  /* 輪郭：仕上がり線（14・SEW）があればそれ、なければ裁ち線（1・CUT）、どちらもなければ全部 */
  const has=n=>lays.has(n),netL=has('14')?'14':has('SEW')?'SEW':null,cutL=has('1')?'1':has('CUT')?'CUT':null,intL=new Set(['8','11','INTERNAL','DRILL','13']),skip=new Set(['4','NOTCH','7','GRAIN','2','TEXT','15']);
  const guess=D.ins&&DXFU[D.ins]?D.ins:aama?1:ext>300?4:5;
  const conv=k=>{const M=p=>({x:p.x*k,y:-p.y*k});const paths=[];for(const s of S){const U=s.layer.toUpperCase();let grp=null;if(netL||cutL){if(U===(netL||cutL))grp='PATTERN';else if(intL.has(U))grp='INTERNAL';else if(U===cutL&&netL)continue;else if(skip.has(U))continue;else grp='INTERNAL'}else if(skip.has(U))continue;
      const P=s.pts.map(p=>{const q=M(p);if(p.hi){const h=M(p.hi);q.hi={x:h.x-q.x,y:h.y-q.y}}if(p.ho){const h=M(p.ho);q.ho={x:h.x-q.x,y:h.y-q.y}}return q});const o={pts:P,closed:s.closed,grp,name:s.grpName||''};
      /* 縫い代：裁ち線と仕上がり線の面積の差 ÷ 周の長さ */
      if(grp==='PATTERN'&&netL&&cutL&&s.closed){const fl=Q=>{const F=[];for(let i=0;i<Q.length;i++){const p=Q[i],q=Q[(i+1)%Q.length],h1=p.ho||p,h2=q.hi||q;for(let t=0;t<8;t++){const u=t/8,v=1-u;F.push({x:v*v*v*p.x+3*v*v*u*h1.x+3*v*u*u*h2.x+u*u*u*q.x,y:v*v*v*p.y+3*v*v*u*h1.y+3*v*u*u*h2.y+u*u*u*q.y})}}return F};
        const N=fl(s.pts),ins=(F,x,y)=>{let c=false;for(let i=0,j=F.length-1;i<F.length;j=i++){const a=F[i],b=F[j];if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)c=!c}return c};
        const host=S.filter(c=>c.closed&&c.layer.toUpperCase()===cutL&&c.grpName===s.grpName).map(c=>fl(c.pts)).find(F=>ins(F,N[0].x,N[0].y));
        if(host){const sd=(p,a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,L=dx*dx+dy*dy||1,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/L));return Math.hypot(p.x-a.x-dx*t,p.y-a.y-dy*t)};
          const D=N.filter((_,i)=>i%2).map(p=>{let m=1e9;for(let i=0;i<host.length;i++)m=Math.min(m,sd(p,host[i],host[(i+1)%host.length]));return m}).sort((a,b)=>a-b),sa=D[D.length>>1]*k;if(sa>.05&&sa<6)o.sa=Math.round(sa*10)/10}}
      paths.push(o)}
    const tx=texts.filter(t=>!/^(\d+|annotation.*|size.*|quantity.*|category.*|style.*)$/i.test(t.s)||t.named).map(t=>({x:t.x*k,y:-t.y*k,s:t.s,named:t.named}));
    /* 名前のついたテキスト（Piece Name:）を前に */tx.sort((a,b)=>(b.named?1:0)-(a.named?1:0));return{paths,texts:tx}};
  return{conv,guess,ext,aama,count:S.filter(s=>s.closed).length}}
function dxfDlg(text){return new Promise(res=>{let R;try{R=dxfData(text)}catch(e){X().toast('DXF を読めませんでした：'+(e.message||e));res(null);return}
  const d=document.createElement('div');d.className='uvdlg';const opts=Object.entries(DXFU).map(([k,[n,f]])=>`<option value="${k}"${+k===R.guess?' selected':''}>${n}（全体 ${(R.ext*f).toFixed(1)} cm）</option>`).join('');
  d.innerHTML=`<div class="uv-in" style="width:360px"><div class="rdh"><b>DXF を読み込む</b><button class="btn" data-d="x">×</button></div><p class="note">${R.aama?'AAMA / ASTM 形式の型紙です。':''}閉じた輪郭 ${R.count} 個。ファイルの単位を確かめてください（全体の大きさが合っていれば正解です）。</p>
    <div class="row" style="display:grid;grid-template-columns:70px 1fr;gap:6px;align-items:center;margin:8px 0"><label>単位</label><select data-d="u">${opts}</select></div><div class="btns" style="display:flex;justify-content:flex-end;gap:6px"><button class="btn" data-d="x">やめる</button><button class="btn primary" data-d="ok">読み込む</button></div></div>`;
  document.body.appendChild(d);d.addEventListener('click',e=>{const a=e.target.dataset.d;if(a==='x'){d.remove();res(null)}else if(a==='ok'){const u=+d.querySelector('select').value;d.remove();res(R.conv(DXFU[u][1]))}})})}
async function importFile(file){const ext=(file.name.split('.').pop()||'').toLowerCase();let data;
  if(ext==='ai'||ext==='pdf'){const t=new TextDecoder('latin1').decode(new Uint8Array(await file.arrayBuffer()));const j=projectFrom(t);if(j&&X().app.openText){if(X().app.openText(j,file.name))X().toast('イラレ形式（.ai）の型紙を開きました（縫い合わせ・配置もそのまま）');return}}
  try{if(ext==='dxf'){data=await dxfDlg(await file.text());if(!data)return 0}else if(ext==='svg'||file.type==='image/svg+xml')data=fromSVG(await file.text());else if(ext==='ai'||ext==='pdf'){const buf=await file.arrayBuffer(),head=new TextDecoder('latin1').decode(new Uint8Array(buf).slice(0,2048));
      if(!head.includes('%PDF')&&head.includes('%!PS'))throw'古い形式の .ai です。イラストレーターで「PDF互換ファイルを作成」にチェックして保存し直すか、SVGで書き出してください';data=await fromPDF(buf)}
    else throw'SVG・.ai・PDF・DXF を選んでください';
    const ps=build(data),app=X().app;
    /* 今の型紙の右側に並べる */let ox=0;for(const P of app.st.pieces){const b=G().bbox(G().flat(P.pts));ox=Math.max(ox,b.x0+b.w+P.ox)}const minx=Math.min(...ps.map(p=>p.ox)),miny=Math.min(...ps.map(p=>p.oy)),shift=app.st.pieces.length?ox+8-minx:-minx;
    const colors=['#2f4a7a','#7a2f3c','#3f6b5a','#8a7b5a','#6f8fb0','#c9a3d4'];const ids=[];
    app.apply(()=>{ps.forEach((q,i)=>{const P=PS.newPiece(q.name||('パーツ'+(app.st.pieces.length+1)),[],{ox:+(q.ox+shift).toFixed(2),oy:+(q.oy-miny).toFixed(2),color:colors[i%colors.length],top:1.45});P.pts=q.pts;P.lines=q.lines;if(q.sa!=null)P.sa=q.sa;app.st.pieces.push(P);ids.push(P.id)});
      app.select({type:'piece',p:ids[0],multi:ids.slice(1)});return true});
    if(app.autoArrange)app.autoArrange();
    PS.E&&PS.E.fit&&(PS.E.fit(),PS.E.render());
    toast(`${ps.length} 枚のパーツを読み込みました。縫製ツール（N）で縫い合わせると3Dで着せられます`);return ps.length}
  catch(e){toast('読み込めませんでした：'+(e&&e.message||e));console.error(e);return 0}}
function pickFile(){const i=document.createElement('input');i.type='file';i.accept='.svg,.ai,.pdf,.dxf,image/svg+xml,application/pdf';i.onchange=()=>{if(i.files[0])importFile(i.files[0])};i.click()}
/* 2Dの画面にファイルを落としても読み込む */
addEventListener('dragover',e=>{if(e.dataTransfer&&[...e.dataTransfer.items||[]].some(x=>x.kind==='file'))e.preventDefault()});
addEventListener('drop',e=>{const f=e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files[0];if(!f||!/\.(svg|ai|pdf|dxf)$/i.test(f.name))return;e.preventDefault();importFile(f)});

/* ================= 連携ファイル（イラストレーターと双方向） =================
   アプリ → 連携ファイル（SVG）に自動で書き込む。イラストレーターで編集して保存 → アプリが気づいて読み込み直す */
function linkSVG(){const st=X().app.st,g=G(),ps=(st.pieces||[]).filter(P=>!P.hidden);if(!ps.length)return null;const f=v=>(+v).toFixed(3),P_=p=>f(p.x)+' '+f(p.y),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;const L={PATTERN:[],INTERNAL:[],SA:[],NOTCH:[],GRAIN:[],TEXT:[]};
  for(const P of ps){const T=p=>({x:p.x+P.ox,y:p.y+P.oy}),n=P.pts.length;let d='M'+P_(T(P.pts[0]));for(let i=0;i<n;i++){const a=P.pts[i],b=P.pts[(i+1)%n],c=g.curve(a,b);d+=c?`C${P_(T(c[1]))} ${P_(T(c[2]))} ${P_(T(b))}`:`L${P_(T(b))}`}d+='Z';
    const FL=g.flat(P.pts).map(T);for(const p of FL){x0=Math.min(x0,p.x);y0=Math.min(y0,p.y);x1=Math.max(x1,p.x);y1=Math.max(y1,p.y)}const b=g.bbox(FL);
    L.PATTERN.push(`<path id="PS_${P.id}" data-name="${esc(P.name)}" d="${d}"/>`);
    for(const l of P.lines||[]){const a=T(l.a),c=T(l.b);L.INTERNAL.push(`<line x1="${f(a.x)}" y1="${f(a.y)}" x2="${f(c.x)}" y2="${f(c.y)}"/>`)}
    const SP=(P.sa>0||Object.keys(P.saE||{}).length)?g.saPoly(P).map(T):[];if(SP.length)L.SA.push(`<path d="M${SP.map(P_).join('L')}Z"/>`);
    for(const N of P.notches||[]){const q=g.atDist(P,N.a,N.d);if(q){const Lq=Math.max(.7,P.sa||0),a=T(q),c=T({x:q.x+q.nx*Lq,y:q.y+q.ny*Lq});L.NOTCH.push(`<line x1="${f(a.x)}" y1="${f(a.y)}" x2="${f(c.x)}" y2="${f(c.y)}"/>`)}}
    const [ga,gb]=g.grainSeg(P).map(T);if(g.grainOn(P))L.GRAIN.push(`<line x1="${f(ga.x)}" y1="${f(ga.y)}" x2="${f(gb.x)}" y2="${f(gb.y)}"/>`);
    L.TEXT.push(`<text x="${f(b.cx)}" y="${f(b.cy-b.h*.08)}" font-size="1.4">${esc(P.name)}</text>`)}
  const m=3;x0-=m;y0-=m;x1+=m;y1+=m;const W=x1-x0,H=y1-y0;
  const st2={PATTERN:'fill="none" stroke="#000" stroke-width="0.03"',INTERNAL:'fill="none" stroke="#0a5ad0" stroke-width="0.02" stroke-dasharray="0.4 0.2"',SA:'fill="none" stroke="#999" stroke-width="0.02" stroke-dasharray="0.3 0.2"',NOTCH:'stroke="#d01a1a" stroke-width="0.03"',GRAIN:'stroke="#555" stroke-width="0.02"',TEXT:'fill="#000" text-anchor="middle" font-family="Hiragino Sans, Kozuka Gothic Pr6N, sans-serif"'};
  const nm={PATTERN:'出来上がり線（編集すると反映）',INTERNAL:'内部線（編集すると反映）',SA:'縫い代（参考・自動）',NOTCH:'合印（参考）',GRAIN:'地の目（参考）',TEXT:'パーツ名（参考）'};
  return `<?xml version="1.0" encoding="UTF-8"?>\n<!-- Pattern Studio 連携ファイル：「出来上がり線」と「内部線」レイヤーを編集して保存すると、アプリに反映されます -->\n<svg xmlns="http://www.w3.org/2000/svg" width="${f(W*10)}mm" height="${f(H*10)}mm" viewBox="${f(x0)} ${f(y0)} ${f(W)} ${f(H)}">\n`+
    Object.keys(L).map(k=>`<g id="${k}" data-name="${nm[k]}" ${st2[k]}>\n${L[k].join('\n')}\n</g>`).join('\n')+'\n</svg>\n'}
/* 読み込んだパーツで、今のパーツを置き換える（縫い合わせの端点はいちばん近い点へ付け替え） */
function applyLinked(ps){const app=X().app,g=G();const byId=new Map(app.st.pieces.map(P=>[P.id,P]));
  /* イラストレーターで保存し直すと全体の原点がずれるので、対応するパーツの位置の差の中央値を引く */
  const ds=[];for(const q of ps){const P=q.rid&&byId.get(q.rid);if(!P)continue;const b=g.bbox(g.flat(P.pts));ds.push([q.ox-(b.x0+P.ox),q.oy-(b.y0+P.oy)])}
  const med=a=>{const s=a.slice().sort((x,y)=>x-y);return s.length?s[s.length>>1]:0},dx=med(ds.map(d=>d[0])),dy=med(ds.map(d=>d[1]));let upd=0,add=0;
  app.apply(()=>{for(const q of ps){const P=q.rid&&byId.get(q.rid);const ox=q.ox-dx,oy=q.oy-dy;
      if(!P){const N=PS.newPiece(q.name||('パーツ'+(app.st.pieces.length+1)),[],{ox,oy,color:'#5a7b8a',top:1.45});N.pts=q.pts;N.lines=q.lines;app.st.pieces.push(N);add++;continue}
      const nb=g.bbox(g.flat(q.pts));/* q.pts は q.ox 基準 */const old=P.pts.map(p=>({id:p.id,x:p.x+P.ox,y:p.y+P.oy}));
      if(q.pts.length===P.pts.length)q.pts.forEach((p,i)=>p.id=P.pts[i].id);
      else{for(const m of app.st.seams)for(const side of [m.a,m.b])for(const part of g.parts(side)){if(part.p!==P.id||part.line)continue;for(const k of ['from','to']){const o=old.find(a=>a.id===part[k]);if(!o)continue;let bi=0,bd=1e9;q.pts.forEach((p,i)=>{const d=(p.x+ox-o.x)**2+(p.y+oy-o.y)**2;if(d<bd){bd=d;bi=i}});part[k]=q.pts[bi].id}}}
      P.pts=q.pts;P.lines=q.lines;P.ox=+ox.toFixed(3);P.oy=+oy.toFixed(3);upd++}
    return true});
  return{upd,add}}
const LK={h:null,last:0,sig:'',busy:false,timer:null};
const geomSig=()=>{const st=X().app.st;return JSON.stringify((st.pieces||[]).map(P=>[P.id,P.name,P.ox,P.oy,P.pts.map(p=>[p.x,p.y,p.hi,p.ho]),P.lines,P.sa,P.saE,P.notches,P.grain,P.hidden]))};
async function writeLink(){if(!LK.h)return;const svg=linkSVG();if(!svg)return;LK.busy=true;try{const w=await LK.h.createWritable();await w.write(svg);await w.close();const f=await LK.h.getFile();LK.last=f.lastModified;LK.sig=geomSig();LK.text=svg}catch(e){toast('連携ファイルに書き込めませんでした：'+(e.message||e));stopLink()}finally{LK.busy=false}}
async function pollLink(){if(!LK.h||LK.busy)return;try{const f=await LK.h.getFile();
    if(f.lastModified>LK.last+1){/* イラストレーターで保存された */LK.busy=true;const text=await f.text();LK.last=f.lastModified;if(text!==LK.text){const data=/\.svg$/i.test(f.name)?fromSVG(text):await fromPDF(await f.arrayBuffer());const r=applyLinked(build(data));LK.sig=geomSig();LK.text=text;toast(`イラストレーターの変更を反映しました（更新 ${r.upd}・追加 ${r.add}）`)}LK.busy=false;return}
    if(geomSig()!==LK.sig)await writeLink();/* アプリ側で編集した → 連携ファイルを更新 */}
  catch(e){LK.busy=false;console.error(e)}}
async function startLink(){if(!window.showSaveFilePicker){toast('この環境ではファイル連携が使えません（Chrome系のブラウザかデスクトップ版で使えます）');return}
  try{LK.h=await showSaveFilePicker({suggestedName:fname('svg').replace(/\.svg$/,'_illustrator.svg'),types:[{description:'SVG（イラストレーター連携）',accept:{'image/svg+xml':['.svg']}}]})}catch(e){return}
  await writeLink();clearInterval(LK.timer);LK.timer=setInterval(pollLink,1500);linkUI();toast('連携を始めました。このファイルをイラストレーターで開いて編集・保存すると、自動で反映されます')}
async function openLink(){if(!window.showOpenFilePicker){toast('この環境ではファイル連携が使えません');return}
  try{[LK.h]=await showOpenFilePicker({types:[{description:'SVG・.ai',accept:{'image/svg+xml':['.svg'],'application/postscript':['.ai'],'application/pdf':['.pdf']}}]})}catch(e){return}
  const f=await LK.h.getFile();LK.last=f.lastModified;const data=/\.svg$/i.test(f.name)?fromSVG(await f.text()):await fromPDF(await f.arrayBuffer());LK.text=/\.svg$/i.test(f.name)?await f.text():'';
  const ps=build(data);if(ps.some(q=>q.rid))applyLinked(ps);else await importFile(f);LK.sig=geomSig();
  if(!/\.svg$/i.test(f.name)){toast('.ai は読み込みのみ連携します（アプリ側の変更は書き込みません）');LK.ro=true}else LK.ro=false;
  clearInterval(LK.timer);LK.timer=setInterval(()=>LK.ro?pollRO():pollLink(),1500);linkUI();toast('連携を始めました。イラストレーターで保存するたびに反映されます')}
async function pollRO(){if(!LK.h||LK.busy)return;const f=await LK.h.getFile();if(f.lastModified>LK.last+1){LK.busy=true;LK.last=f.lastModified;try{const r=applyLinked(build(await fromPDF(await f.arrayBuffer())));toast(`イラストレーターの変更を反映しました（更新 ${r.upd}・追加 ${r.add}）`)}catch(e){toast(String(e))}LK.busy=false}}
function stopLink(){clearInterval(LK.timer);LK.h=null;linkUI();toast('連携を止めました')}
function linkUI(){const b=document.getElementById('aiLink');if(b){b.classList.toggle('on',!!LK.h);b.textContent=LK.h?'イラレ ●':'イラレ';b.title=LK.h?`連携中：${LK.h.name}（クリックで止める）`:'イラストレーターと自動で連携する'}}
function linkMenu(btn){if(LK.h){stopLink();return}document.querySelectorAll('.ctx').forEach(m=>m.remove());const m=document.createElement('div');m.className='ctx';
  m.innerHTML=`<div class="ch">イラストレーターと連携</div><button data-k="new">今の型紙から連携ファイルを作る…</button><button data-k="open">イラレのファイルと連携する…（SVG・.ai）</button><hr><button data-k="imp">イラレのファイルを読み込む…</button><button data-k="ai">.ai で保存（PDF互換）</button><button data-k="svg">SVG で保存（レイヤー付き）</button>`;
  document.body.appendChild(m);const r=btn.getBoundingClientRect();m.style.left=Math.min(innerWidth-m.offsetWidth-6,r.left)+'px';m.style.top=r.bottom+4+'px';
  const off=e=>{if(!m.contains(e.target)&&e.target!==btn){m.remove();document.removeEventListener('pointerdown',off,true)}};setTimeout(()=>document.addEventListener('pointerdown',off,true));
  m.onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;m.remove();({new:startLink,open:openLink,imp:pickFile,ai:()=>exportAI('ai'),svg:svgLayered})[b.dataset.k]()}}
function initLink(){const head=document.getElementById('expBtn')||document.getElementById('export');if(!head||document.getElementById('aiLink'))return;const b=document.createElement('button');b.className='btn';b.id='aiLink';head.after(b);b.onclick=()=>linkMenu(b);linkUI()}
setTimeout(initLink,0);addEventListener('load',initLink);

PS.ai={exportPerPiece,labelOf,printDlg,dxfData,exportTile,aiText:async()=>{const b=pdfBytes();return b?await b.text():null},startLink,openLink,stopLink,linkSVG,applyLinked,initLink,exportAI,svgLayered,importFile,pickFile,pdfBytes,_fromSVG:fromSVG,_fromPDF:fromPDF,_build:build};
})();
