/* アシスト：書き出し前チェック、縫い目の長さ違いの直し方、文章で型紙を直す、パーツ名の自動ラベル、写真から輪郭をトレース */
(()=>{
const X=()=>window.__ps,A=()=>X()&&X().app,T=m=>X()&&X().toast(m),G=()=>PS.G,esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pc=id=>A().st.pieces.find(P=>P.id===id);
const sideLen=x=>G().parts(x).reduce((t,q)=>{const P=pc(q.p),sp=P&&G().sidePts(P,q);return t+(sp?G().polyLen(sp):0)},0);
const seamName=(s,i)=>s.name||`${[...new Set(G().parts(s.a).map(q=>(pc(q.p)||{}).name||'?'))].join('＋')} ⇔ ${[...new Set(G().parts(s.b).map(q=>(pc(q.p)||{}).name||'?'))].join('＋')}`;
/* 線分どうしが交わるか */
const segX=(a,b,c,d)=>{const o=(p,q,r)=>(q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x);const d1=o(a,b,c),d2=o(a,b,d),d3=o(c,d,a),d4=o(c,d,b);return d1*d2<-1e-9&&d3*d4<-1e-9};
const selfX=poly=>{const n=poly.length;if(n>400)return false;for(let i=0;i<n;i++)for(let j=i+2;j<n;j++){if(i===0&&j===n-1)continue;if(segX(poly[i],poly[(i+1)%n],poly[j],poly[(j+1)%n]))return true}return false};
const inPoly=(p,poly)=>{let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)c=!c}return c};

/* ---------- チェック ---------- */
function checks(){const a=A(),st=a.st,g=G(),out=[],tol=a.opt.seamTol??.3;const L=st.pieces.filter(P=>!P.hidden&&P.pts&&P.pts.length);
  for(const P of L){if(g.isLine(P))continue;if(P.open)out.push({lv:2,k:'開いたパス',p:P.id,t:`「${P.name}」の外周が閉じていません（パーツとして裁断・縫製できません）`,fix:'close'});
    const f=g.flat(P.pts);if(f.length<3||Math.abs(g.area(f))<.5){out.push({lv:2,k:'形',p:P.id,t:`「${P.name}」の面積がほぼ 0 です`});continue}
    if(selfX(f))out.push({lv:2,k:'形',p:P.id,t:`「${P.name}」の外周が自分自身と交差しています（ねじれ）`});
    try{const s0=g.saPoly0?g.saPoly0(P):null;if(s0&&s0.length>3&&selfX(s0))out.push({lv:1,k:'縫い代',p:P.id,t:`「${P.name}」の縫い代が重なっています（へこんだ角・急なカーブ）`})}catch(e){}
    const gr=((P.grain||0)%180+180)%180,off=Math.min(...[0,45,90,135,180].map(v=>Math.abs(gr-v)));if(off>1)out.push({lv:1,k:'地の目',p:P.id,t:`「${P.name}」の地の目が ${(P.grain||0).toFixed(0)}° です（0°・45°・90° 以外）`});
    if(P.sa==null&&!P.saE)out.push({lv:0,k:'縫い代',p:P.id,t:`「${P.name}」に縫い代が付いていません`})}
  /* 2D で重なっているパーツ（裁断の並べ方として） */const B=L.filter(P=>!g.isLine(P)).map(P=>{const f=g.flat(P.pts).map(p=>({x:p.x+P.ox,y:p.y+P.oy})),b=g.bbox(f);return{P,f,b}});
  for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++){const p=B[i],q=B[j];if(p.b.x0>q.b.x0+q.b.w||q.b.x0>p.b.x0+p.b.w||p.b.y0>q.b.y0+q.b.h||q.b.y0>p.b.y0+p.b.h)continue;let hit=p.f.some(v=>inPoly(v,q.f))||q.f.some(v=>inPoly(v,p.f));if(!hit)for(let s=0;s<p.f.length&&!hit;s++)for(let t=0;t<q.f.length&&!hit;t++)hit=segX(p.f[s],p.f[(s+1)%p.f.length],q.f[t],q.f[(t+1)%q.f.length]);if(hit)out.push({lv:0,k:'重なり',p:p.P.id,q:q.P.id,t:`「${p.P.name}」と「${q.P.name}」が 2D で重なっています（書き出すと線が重なります）`})}
  st.seams.forEach((s,i)=>{if(s.kind)return;const la=sideLen(s.a),lb=sideLen(s.b),d=Math.abs(la-lb)-Math.abs(s.ease||0);if(!(s.pucker>0)&&d>tol)out.push({lv:1,k:'縫い目の長さ',s:s.id,t:`${seamName(s,i)}：${la.toFixed(1)} と ${lb.toFixed(1)} cm で ${Math.abs(la-lb).toFixed(1)} cm 違います（許容 ${tol} cm）`,fix:'fit'})});
  try{for(const r of (PS.pro&&PS.pro.notchCheck?PS.pro.notchCheck():[]))out.push({lv:0,k:'合印',s:r.s&&r.s.id,t:r.msg||r.t||'合印の位置が合っていません'})}catch(e){}
  const sewn=new Set();for(const s of st.seams)for(const x of [s.a,s.b])for(const q of g.parts(x))sewn.add(q.p);for(const P of L)if(!g.isLine(P)&&!sewn.has(P.id)&&st.seams.length)out.push({lv:0,k:'縫製',p:P.id,t:`「${P.name}」はどこにも縫い合わされていません`});
  return out.sort((x,y)=>y.lv-x.lv)}
const LV=['参考','注意','エラー'],LC=['#8a8f99','#e0a030','#e0505a'];
function checkDlg(onGo){const a=A();let R=checks();const d=document.createElement('div');d.className='dlg';document.body.appendChild(d);
  const draw=()=>{const n=[0,1,2].map(l=>R.filter(r=>r.lv===l).length);d.innerHTML=`<form style="width:620px;max-width:96vw"><h3>${onGo?'書き出す前のチェック':'型紙のチェック'}</h3><p class="note">エラー ${n[2]}・注意 ${n[1]}・参考 ${n[0]}。行をクリックするとそのパーツ・縫い目を選びます。</p>
    <div style="max-height:52vh;overflow:auto">${R.length?R.map((r,i)=>`<div class="ckr" data-ck="${i}"><span class="ckl" style="background:${LC[r.lv]}">${LV[r.lv]}</span><span class="ckk">${esc(r.k)}</span><span style="flex:1">${esc(r.t)}</span>${r.fix==='fit'?`<button type="button" class="btn sm" data-fit="${i}">カーブで合わせる</button><button type="button" class="btn sm" data-ease="${i}" title="差をいせ（縮め縫い）として扱う">いせにする</button>`:''}${r.fix==='close'?`<button type="button" class="btn sm" data-close="${i}">閉じる</button>`:''}</div>`).join(''):'<p>問題は見つかりませんでした。</p>'}</div>
    <div class="row"><label for="ck-tol">縫い目の長さの許容差 (cm)</label><input type="number" id="ck-tol" step="0.1" min="0" value="${a.opt.seamTol??.3}" style="width:80px"></div>
    <div class="row"><label for="ck-pre">書き出す前に自動でチェック</label><input type="checkbox" id="ck-pre"${a.opt.preCheck!==false?' checked':''}></div>
    <div class="btns" style="justify-content:flex-end"><button type="button" class="btn" data-x>${onGo?'やめる':'閉じる'}</button>${onGo?`<button type="button" class="btn primary" data-go>このまま書き出す</button>`:''}</div></form>`;a.unitize(d)};draw();
  d.addEventListener('change',e=>{if(e.target.id==='ck-tol'){a.opt.seamTol=Math.max(0,a.cmOf(e.target)||0);X().store.set('opt',a.opt);R=checks();draw()}if(e.target.id==='ck-pre'){a.opt.preCheck=e.target.checked;X().store.set('opt',a.opt)}});
  d.addEventListener('click',e=>{const t=e.target;if(t.closest('[data-x]')){d.remove();return}if(t.closest('[data-go]')){d.remove();onGo();return}
    const f=t.closest('[data-fit]');if(f){const r=R[+f.dataset.fit];const snap=JSON.stringify(a.st);const res=PS.pro.fitSeam(r.s,{how:'best'});if(res&&res.ok){a.commit(snap,true);T('カーブで長さを合わせました')}else T((res&&res.msg)||'合わせられませんでした');R=checks();draw();return}
    const ea=t.closest('[data-ease]');if(ea){const r=R[+ea.dataset.ease],s=a.st.seams.find(m=>m.id===r.s);if(s)a.apply(()=>{s.ease=+(sideLen(s.a)-sideLen(s.b)).toFixed(2);return true});R=checks();draw();return}
    const cl=t.closest('[data-close]');if(cl){const r=R[+cl.dataset.close];const P=pc(r.p);if(P)a.apply(()=>{delete P.open;return true});R=checks();draw();return}
    const row=t.closest('[data-ck]');if(row){const r=R[+row.dataset.ck];if(r.s){const s=a.st.seams.find(m=>m.id===r.s);if(s)a.select({type:'seam',s:s.id})}else if(r.p)a.select({type:'piece',p:r.p,multi:r.q?[r.q]:[]});PS.editor.render()}});
  d.addEventListener('keydown',e=>{if(e.key==='Escape')d.remove()})}
/* 書き出しの前に：問題（エラー・注意）があれば一覧を出して、そのまま書き出すか選んでもらう */
function guard(fn){return(...x)=>{const a=A();if(!a||a.opt.preCheck===false||window.__noToast)return fn(...x);const R=checks().filter(r=>r.lv>=1);if(!R.length)return fn(...x);checkDlg(()=>fn(...x))}}
function hook(){if(!PS.ai||!PS.pro){setTimeout(hook,300);return}for(const [o,k] of [[PS.ai,'printDlg'],[PS.ai,'exportTile'],[PS.ai,'exportAI'],[PS.pro,'dxfDlg']])if(o[k]&&!o[k].__g){const f=guard(o[k]);f.__g=1;o[k]=f}}
hook();

/* ---------- パーツ名の自動ラベル（形から服の部分を推測） ---------- */
function guess(P){const g=G(),f=g.flat(P.pts),b=g.bbox(f),w=b.w,h=b.h,ar=w/Math.max(h,.01),area=Math.abs(g.area(f));
  /* 縦の線で外周を切って、その x での一番上の y（形の上の縁の高さ） */const topAt=r=>{const x=b.x0+w*r;let m=1e9;for(let i=0;i<f.length;i++){const a=f[i],c=f[(i+1)%f.length];if((a.x-x)*(c.x-x)>0||a.x===c.x&&a.x!==x)continue;const t=c.x===a.x?0:(x-a.x)/(c.x-a.x),y=a.y+(c.y-a.y)*t;if(y<m)m=y}return m-b.y0};
  const span=r=>{const y=b.y0+h*r;let L=[];for(let i=0;i<f.length;i++){const a=f[i],c=f[(i+1)%f.length];if((a.y-y)*(c.y-y)>0||a.y===c.y)continue;L.push(a.x+(c.x-a.x)*(y-a.y)/(c.y-a.y))}return L.length>1?Math.max(...L)-Math.min(...L):0};
  if(ar>3.2)return w>55?'ウエストベルト':(w>25?'衿':'持ち出し・見返し');if(w<12&&h>30)return'前立て・見返し';
  if(area<350)return ar>2?'カフス':'ポケット';
  const ends=Math.min(topAt(.02),topAt(.98));
  if(ends>h*.28){/* 上の両端が下がっている＝袖ぐりがある。真ん中が一番高く、そこから両側へずっと下がっていく山なら袖 */if(topAt(.5)<h*.06&&topAt(.25)>h*.08&&topAt(.75)>h*.08&&h<90)return'袖';return h>95?'ワンピース身頃':'身頃'}
  if(h>70&&w<h*.45)return'パンツ';if(span(.95)>span(.05)*1.12)return h>95?'ワンピース':'スカート';return h>35?'身頃':'パーツ'}
function labelDlg(){const a=A(),ids=new Set([a.sel.p,...(a.sel.multi||[])].filter(Boolean));let L=a.st.pieces.filter(P=>!G().isLine(P)&&!P.hidden&&(ids.size?ids.has(P.id):true));if(!L.length){T('パーツがありません');return}
  const generic=/^(パーツ|長方形|楕円|多角形|無題|形|piece)\s*\d*/i;const rows=L.map(P=>{const gName=guess(P);return{P,g:gName,on:generic.test(P.name||'')||!P.name}});
  const d=document.createElement('div');d.className='dlg';d.innerHTML=`<form style="width:460px"><h3>パーツ名を自動で付ける</h3><p class="note">形から服のどの部分かを推測しました（袖山・股ぐり・裾の広がり・細長さなどから）。付け直したい物にチェックしてください。名前はあとから自由に変えられます。</p><div style="max-height:46vh;overflow:auto">${rows.map((r,i)=>`<label class="ckr"><input type="checkbox" data-lb="${i}"${r.on?' checked':''}><span style="flex:1">${esc(r.P.name||'（名前なし）')}</span><span>→</span><input type="text" data-lt="${i}" value="${esc(r.g)}" style="width:150px"></label>`).join('')}</div><div class="btns" style="justify-content:flex-end"><button type="button" class="btn" data-x>キャンセル</button><button class="btn primary">名前を付ける</button></div></form>`;document.body.appendChild(d);
  d.querySelector('[data-x]').onclick=()=>d.remove();d.addEventListener('keydown',e=>{if(e.key==='Escape')d.remove()});
  d.querySelector('form').onsubmit=e=>{e.preventDefault();const cnt={};let n=0;a.apply(()=>{rows.forEach((r,i)=>{if(!d.querySelector(`[data-lb="${i}"]`).checked)return;let v=d.querySelector(`[data-lt="${i}"]`).value.trim();if(!v)return;cnt[v]=(cnt[v]||0)+1;r.P.name=cnt[v]>1?`${v} ${cnt[v]}`:v;n++});return n>0});d.remove();T(n?`${n}枚に名前を付けました`:'変更はありません')}}

/* ---------- 文章で直す：「袖を1cm広げて」「前身頃の丈を2cm短く」「スカートを5mm大きく」 ---------- */
function nl(line){const a=A(),g=G();const s=line.replace(/[０-９．]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xFEE0)).replace(/\s+/g,'');
  const m=s.match(/(-?\d+(?:\.\d+)?)\s*(mm|ミリ|cm|センチ|㎝|㎜)?/);const verb=/広げ|広く|太く|大きく|長く|伸ば|足し/.test(s)?1:/狭め|狭く|細く|小さく|短く|縮め|詰め|削/.test(s)?-1:0;if(!m||!verb)return null;
  let v=+m[1]*(/mm|ミリ|㎜/.test(m[2]||'')?.1:1)*verb;const dir=/丈|長く|短く|高さ|縦|伸ば|詰め/.test(s)&&!/幅|横|広|狭|太|細/.test(s)?'h':/大きく|小さく/.test(s)?'both':'w';
  /* 対象：文の中に名前が入っているパーツ。なければ選んでいるパーツ */const L0=a.st.pieces.filter(P=>!P.hidden&&!g.isLine(P));let L=L0.filter(P=>{const n=(P.name||'').replace(/[（(].*?[)）]/g,'');return n&&s.includes(n)});
  if(!L.length){const key=['袖','身頃','前身頃','後ろ身頃','衿','襟','カフス','ポケット','スカート','パンツ','ベルト','見返し','ヨーク'].filter(k=>s.includes(k)).sort((x,y)=>y.length-x.length)[0];if(key)L=L0.filter(P=>(P.name||'').includes(key))}
  if(!L.length){const ids=new Set([a.sel.p,...(a.sel.multi||[])].filter(Boolean));L=L0.filter(P=>ids.has(P.id))}if(!L.length)throw 'どのパーツか分かりませんでした（パーツ名を入れるか、先に選んでください）';
  a.apply(()=>{for(const P of L){const b=g.bbox(g.flat(P.pts)),sx=dir==='h'?1:(b.w+v)/b.w,sy=dir==='w'?1:(b.h+v)/b.h;if(sx<=0||sy<=0)continue;/* 幅は中心から左右に、丈は上（肩・ウエスト）を動かさず裾側へ */PS.editor.scalePiece(P,JSON.parse(JSON.stringify(P)),{x:b.x0+b.w/2,y:b.y0},sx,sy)}return true});
  return`${L.map(P=>P.name).join('・')} の${dir==='h'?'丈':dir==='w'?'幅':'幅と丈'}を ${v>0?'+':''}${v.toFixed(1)} cm にしました（⌘Z で戻せます）`}

/* ---------- 写真から輪郭をトレース ---------- */
function traceDlg(){const i=document.createElement('input');i.type='file';i.accept='image/*';i.onchange=()=>{const f=i.files[0];if(!f)return;const url=URL.createObjectURL(f),img=new Image();img.onload=()=>open(img,f.name);img.src=url};i.click()
  function open(img,fname){const MAXS=420,sc=Math.min(1,MAXS/Math.max(img.width,img.height)),W=Math.round(img.width*sc),H=Math.round(img.height*sc);const cv=document.createElement('canvas');cv.width=W;cv.height=H;const cx=cv.getContext('2d');cx.drawImage(img,0,0,W,H);const D=cx.getImageData(0,0,W,H).data;
    const st={thr:40,simp:1.5,width:50,inv:false};let poly=null;
    const run=()=>{/* 背景＝四辺の平均色。それと違う色の一番大きなかたまりの輪郭を取る */let r=0,g=0,b=0,n=0;const add=(x,y)=>{const k=(y*W+x)*4;r+=D[k];g+=D[k+1];b+=D[k+2];n++};for(let x=0;x<W;x++){add(x,0);add(x,H-1)}for(let y=0;y<H;y++){add(0,y);add(W-1,y)}r/=n;g/=n;b/=n;
      const M=new Uint8Array(W*H);for(let k=0;k<W*H;k++){const d=Math.hypot(D[k*4]-r,D[k*4+1]-g,D[k*4+2]-b);M[k]=(d>st.thr)!==st.inv?1:0}
      const lab=new Int32Array(W*H),stack=[];let best=0,bestN=0,id=0;for(let k=0;k<W*H;k++){if(!M[k]||lab[k])continue;id++;let c=0;stack.push(k);lab[k]=id;while(stack.length){const q=stack.pop();c++;const x=q%W,y=(q/W)|0;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const X2=x+dx,Y2=y+dy;if(X2<0||Y2<0||X2>=W||Y2>=H)continue;const q2=Y2*W+X2;if(M[q2]&&!lab[q2]){lab[q2]=id;stack.push(q2)}}}if(c>bestN){bestN=c;best=id}}
      if(!best||bestN<50){poly=null;return}const In=(x,y)=>x>=0&&y>=0&&x<W&&y<H&&lab[y*W+x]===best;
      /* ふちを時計回りにたどる（ムーア近傍） */let s0=-1;for(let k=0;k<W*H&&s0<0;k++)if(lab[k]===best)s0=k;const sx=s0%W,sy=(s0/W)|0,N8=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];const out=[[sx,sy]];let x=sx,y=sy,dir=7,guard=0;
      do{let found=false;for(let j=0;j<8;j++){const dd=(dir+6+j)%8,nx=x+N8[dd][0],ny=y+N8[dd][1];if(In(nx,ny)){x=nx;y=ny;dir=dd;found=true;break}}if(!found)break;out.push([x,y])}while((x!==sx||y!==sy)&&guard++<W*H*2);
      /* 線を単純化（ダグラス・ポイカー） */const rdp=(P,e)=>{if(P.length<3)return P;let i0=0,dm=0;const [a1,a2]=[P[0],P[P.length-1]];for(let k=1;k<P.length-1;k++){const p=P[k],L=Math.hypot(a2[0]-a1[0],a2[1]-a1[1])||1,dd=Math.abs((a2[0]-a1[0])*(a1[1]-p[1])-(a1[0]-p[0])*(a2[1]-a1[1]))/L;if(dd>dm){dm=dd;i0=k}}return dm>e?[...rdp(P.slice(0,i0+1),e).slice(0,-1),...rdp(P.slice(i0),e)]:[a1,a2]};
      const half=Math.floor(out.length/2);poly=[...rdp(out.slice(0,half+1),st.simp).slice(0,-1),...rdp(out.slice(half),st.simp).slice(0,-1)]};
    const d=document.createElement('div');d.className='dlg';document.body.appendChild(d);
    const draw=()=>{run();const bb=poly?poly.reduce((o,p)=>({x0:Math.min(o.x0,p[0]),x1:Math.max(o.x1,p[0]),y0:Math.min(o.y0,p[1]),y1:Math.max(o.y1,p[1])}),{x0:1e9,x1:-1e9,y0:1e9,y1:-1e9}):null,hcm=bb?(bb.y1-bb.y0)/(bb.x1-bb.x0)*st.width:0;
      d.innerHTML=`<form style="width:600px;max-width:96vw"><h3>写真から輪郭をトレース</h3><p class="note">平らに置いた服や型紙の写真から、背景と違う色の一番大きなかたまりの輪郭を取ってパーツにします。無地の背景で真上から撮ると、きれいに取れます。</p>
        <div style="display:flex;gap:12px"><svg viewBox="0 0 ${W} ${H}" style="width:300px;height:${Math.round(300*H/W)}px;background:#222;border-radius:6px;flex:none"><image href="${cv.toDataURL('image/jpeg',.8)}" width="${W}" height="${H}"/>${poly?`<polygon points="${poly.map(p=>p.join(',')).join(' ')}" fill="rgba(255,105,180,.25)" stroke="#ff4fa8" stroke-width="${Math.max(1,W/200)}"/>`:''}</svg>
        <div style="flex:1"><div class="row"><label for="tr-t">背景との色の差</label><input type="range" id="tr-t" min="5" max="150" value="${st.thr}"></div><div class="row"><label for="tr-s">線の単純化</label><input type="range" id="tr-s" min="0.5" max="6" step="0.5" value="${st.simp}"></div><div class="row"><label for="tr-i">背景と物を入れ替える</label><input type="checkbox" id="tr-i"${st.inv?' checked':''}></div><div class="row"><label for="tr-w">実際の幅 (cm)</label><input type="number" id="tr-w" min="1" step="0.5" value="${st.width}" style="width:80px"></div>
        <p class="note">${poly?`点 ${poly.length} 個・できるパーツは ${A().fmtL(st.width,1)} × ${A().fmtL(hcm,1)}`:'輪郭が見つかりません。色の差を変えるか、入れ替えてみてください。'}</p></div></div>
        <div class="btns" style="justify-content:flex-end"><button type="button" class="btn" data-x>キャンセル</button><button class="btn primary"${poly?'':' disabled'}>パーツにする</button></div></form>`;A().unitize(d)};draw();
    d.addEventListener('change',e=>{const t=e.target;if(t.id==='tr-t')st.thr=+t.value;if(t.id==='tr-s')st.simp=+t.value;if(t.id==='tr-i')st.inv=t.checked;if(t.id==='tr-w')st.width=A().cmOf(t)||st.width;draw()});
    d.addEventListener('click',e=>{if(e.target.closest('[data-x]'))d.remove()});d.addEventListener('keydown',e=>{if(e.key==='Escape')d.remove()});
    d.addEventListener('submit',e=>{e.preventDefault();if(!poly)return;const a=A();const xs=poly.map(p=>p[0]),ys=poly.map(p=>p[1]),x0=Math.min(...xs),y0=Math.min(...ys),k=st.width/(Math.max(...xs)-x0);const pts=poly.map(p=>[+((p[0]-x0)*k).toFixed(2),+((p[1]-y0)*k).toFixed(2)]);
      const c=PS.editor.center();const P=PS.newPiece((fname||'トレース').replace(/\.[^.]+$/,'')+'（トレース）',pts,{ox:c.x-st.width/2,oy:c.y-(Math.max(...ys)-y0)*k/2,color:'#8a9a7a',top:1.45});a.apply(()=>{a.st.pieces.push(P);a.select({type:'piece',p:P.id});return true});d.remove();T('写真の輪郭からパーツを作りました（直線の点だけなので、カーブはペンやスムーズで整えてください）')})}}

PS.assist={checks,checkDlg,labelDlg,nl,traceDlg,guess};
})();
