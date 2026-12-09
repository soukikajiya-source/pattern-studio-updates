/* 縫い代の始末（縫製ごと）と、縫わない辺（裾・袖口など）の始末。
   最初は「処理なし（普通に合わせる）」。あとから縫製タブ・縫製の右クリック・プロパティで変えられる。
   生地とパーツの組み合わせから「おすすめ」を出す */
(()=>{
const PRESS={none:'処理なし（普通に合わせる）',open:'割る',fhigh:'片倒し・前高（縫い代は後ろへ）',bhigh:'片倒し・後ろ高（縫い代は前へ）',up:'片倒し・上へ',down:'片倒し・下へ',a:'片倒し・A側（1組目）へ',b:'片倒し・B側（2組目）へ'};
const FIN={none:'なし',lock2:'ロック（2枚合わせ・3本糸）',lock:'割りロック（1枚ずつ）',ilock:'インターロック（4本・5本）',flatlock:'フラットロック（4本針・突き合わせ）',french:'袋縫い',felled:'折り伏せ縫い',mfell:'三つ巻き縫い（デニムの巻き伏せ）',warifuse:'割り伏せ縫い',double:'二重縫い',hashi:'端ミシン（縫い代端を折って縫う）',bind:'パイピング（バイアスでくるむ）',hong:'ハンブルグ始末（割ってバイアスでくるむ）',binder:'バインダー（ニット）',zig:'ジグザグ',pinking:'ピンキング',heat:'ヒートカット（ほつれ止め）',flat:'フラットシーマ',raw:'切りっぱなし'};
const STITCH={none:'なし',press:'押さえステッチ',koba:'コバステッチ',ditch:'落としミシン',wari:'割りステッチ（両側）',dn2:'二本針ステッチ',dn3:'三本針ステッチ',cover:'カバーステッチ',zz:'千鳥（ジグザグ）',hoshi:'星止め',hand:'手まつり'};
const REINF={none:'なし',tape:'伸び止めテープ',furashi:'ふらしテープ（伸び止め・ゆるみ入り）',bartack:'閂止め（両端）',chikara:'力布'};
const EDGE={none:'なし／縫製で始末',hem3m:'三つ折り＋まつり縫い（すくい縫い）',hem3s:'三つ折り＋ステッチ',hem2m:'ロック＋二つ折り＋まつり縫い',hem2s:'ロック＋二つ折り＋ステッチ',okum:'奥まつり',blind:'すくい縫い（ミシンのブラインド）',hand:'手まつり（千鳥がけ）',roll:'三つ巻き（細い折り返し）',rlock:'巻きロック',facing:'見返し',bias:'バイアス始末（裏に折る）',bindE:'パイピング（くるむ）',cover:'カバーステッチ（ニット）',binder:'バインダー（ニット）',rib:'リブ付け',lock:'ロックのみ',heat:'ヒートカット',raw:'切りっぱなし'};
/* 仕様書（spec.js）は m.stype で ISO の縫い目を引くので、始末から合わせて入れておく */
const toStype=f=>({french:'french',felled:'felled',warifuse:'felled',mfell:'mfell',bind:'bind',hong:'bind',flat:'flat',flatlock:'flat',lock2:'overlock',ilock:'overlock',binder:'overlock',zig:'overlock'})[f]||null;
const fromStype=s=>({french:'french',felled:'felled',mfell:'mfell',bind:'bind',flat:'flat',overlock:'lock2'})[s]||'none';
const app=()=>window.__ps&&window.__ps.app;
const piece=id=>app().st.pieces.find(P=>P.id===id);
const fabOf=P=>(P&&P.fabric)||'';
const GRP=k=>/denim|canvas|chino|wcord|corduroy/.test(k)?'heavy':/knit|rib|sweat|spandex|waffle|fleece|cableknit/.test(k)?'knit':/chiffon|georgette|organza|tulle|voile|silk|cdc|lace/.test(k)?'sheer':/wool|gabardine|tweed|velvet/.test(k)?'tailor':/leather|fauxlea|suede/.test(k)?'leather':/down|nylon|taffeta/.test(k)?'outer':'shirt';
/* 縫製の場所：パーツ名から（脇・股下・股上・肩・袖ぐり・ヨーク・衿・ポケット） */
function where(m){const ps=[...new Set([m.a,m.b].flatMap(x=>(x.list||[x]).map(q=>piece(q.p))).filter(Boolean))],N=ps.map(P=>P.name||'').join('|');
  const has=r=>r.test(N);if(has(/袖/)&&has(/身頃|前|後/)&&!ps.every(P=>/袖/.test(P.name)))return'armhole';if(has(/衿|襟|カラー/))return'collar';if(has(/ポケット|袋布/))return'pocket';if(has(/ヨーク/))return'yoke';if(has(/肩/))return'shoulder';
  if(has(/パンツ|ズボン|スラックス/)){const fr=ps.filter(P=>/前/.test(P.name)).length,bk=ps.filter(P=>/後/.test(P.name)).length;if(fr===2||bk===2)return'crotch';return'pants'}
  if(has(/スカート/))return'side';if(has(/袖/))return'sleeve';return'side'}
const fbSide=m=>{const a=(m.a.list||[m.a])[0],P=a&&piece(a.p);return P&&/後/.test(P.name)?'bhigh':'fhigh'};
function rec(m){const ps=[m.a,m.b].flatMap(x=>(x.list||[x]).map(q=>piece(q.p))).filter(Boolean),g=GRP(fabOf(ps[0])),w=where(m);let r,why;
  const pr=w==='armhole'?(ps[0]&&/袖/.test(ps[0].name)?'b':'a'):w==='crotch'?'a':w==='yoke'||w==='collar'||w==='pocket'?'down':fbSide(m);
  if(g==='heavy'){r=w==='armhole'||w==='pocket'?{press:pr,fin:'lock2',stitch:'dn2'}:w==='collar'?{press:'open',fin:'none',stitch:'koba'}:{press:pr,fin:'mfell',stitch:'dn2'};why='デニム・厚地は三つ巻き＋二本針が丈夫で定番'}
  else if(g==='knit'){r=w==='collar'?{press:'down',fin:'ilock',stitch:'cover'}:{press:pr,fin:'ilock',stitch:w==='shoulder'?'none':'none'};why='ニットは伸びに付いていくインターロック（肩は伸び止めテープ）';if(w==='shoulder')r.reinf='tape'}
  else if(g==='sheer'){r={press:pr,fin:'french',stitch:'none'};why='透ける薄地は袋縫いで縫い代を見せない'}
  else if(g==='tailor'){r=w==='armhole'?{press:'b',fin:'lock2',stitch:'none'}:{press:'open',fin:'lock',stitch:'none'};why='ウール・ジャケット地は割ってアイロンで落ち着かせる（裏なしならハンブルグ始末も）'}
  else if(g==='leather'){r={press:'open',fin:'raw',stitch:'wari'};why='革は切りっぱなしで割って、両側にステッチ'}
  else if(g==='outer'){r={press:pr,fin:'lock2',stitch:'press'};why='ナイロン・ダウンは片倒し＋押さえステッチ'}
  else{r=w==='armhole'||w==='side'||w==='sleeve'||w==='shoulder'?{press:pr,fin:'felled',stitch:'none'}:{press:pr,fin:'lock2',stitch:'press'};why='シャツ地は折り伏せ縫いが表も裏もきれい'}
  if(m.kind)return null;const lbl={armhole:'袖ぐり',collar:'衿',pocket:'ポケット',yoke:'ヨーク',shoulder:'肩',crotch:'股上',pants:'脇・股下',side:'脇',sleeve:'袖下'}[w];return{...r,why:`${lbl}・${GRP_N[g]}：${why}`}}
const GRP_N={heavy:'デニム・厚地',knit:'ニット',sheer:'薄地・透ける',tailor:'ウール・ジャケット地',leather:'革',outer:'アウター地',shirt:'シャツ・普通地'};
function recEdge(P){const g=GRP(fabOf(P));return{heavy:['hem3s','デニムは三つ折り＋ステッチ'],knit:['cover','ニットはカバーステッチ'],sheer:['roll','薄地は三つ巻き（巻きロックも）'],tailor:['okum','ウールは奥まつり（ロック＋まつり）'],leather:['raw','革は切りっぱなし（または折ってステッチ）'],outer:['hem3s','三つ折り＋ステッチ'],shirt:['hem3s','シャツの裾は細い三つ折り＋ステッチ']}[g]}
/* プロパティの HTML：おすすめは ★ を付けて、ボタン1つで入る */
function seamHTML(m,sel){const r=rec(m);if(!r)return'';const cur={press:m.press||'none',fin:m.fin||(m.stype?fromStype(m.stype):'none'),stitch:m.stitch||'none',reinf:m.reinf||'none'};
  const star=(o,k)=>{const x={};for(const [v,t] of Object.entries(o))x[v]=(r[k]===v?'★ ':'')+t;return x};
  const same=['press','fin','stitch'].every(k=>cur[k]===(r[k]||'none'));
  return`<h3>縫い代の始末</h3><p class="note">★おすすめ：${PRESS[r.press]}・${FIN[r.fin]}${r.stitch&&r.stitch!=='none'?'・'+STITCH[r.stitch]:''}${r.reinf?'・'+REINF[r.reinf]:''}<br>${r.why}</p>`+(same?'':`<div class="btns"><button class="btn" data-a="sfRec">おすすめにする</button>${cur.press!=='none'||cur.fin!=='none'||cur.stitch!=='none'?'<button class="btn" data-a="sfNone">処理なしに戻す</button>':''}</div>`)
    +sel('sm.press','倒し方',star(PRESS,'press'),cur.press)+sel('sm.fin','始末',star(FIN,'fin'),cur.fin)+sel('sm.stitch','ステッチ',star(STITCH,'stitch'),cur.stitch)+sel('sm.reinf','補強',REINF,cur.reinf)}
function edgeHTML(P,id,sel){const r=recEdge(P),cur=(P.finE||{})[id]||'none',o={};for(const [v,t] of Object.entries(EDGE))o[v]=(r[0]===v?'★ ':'')+t;return sel('edge.fin','端の始末（裾・袖口など）',o,cur)+`<p class="note">★おすすめ：${EDGE[r[0]]}（${r[1]}）</p>`}
function setSeam(m,k,v){if(v==='none'||v==null)delete m[k];else m[k]=v;if(k==='fin'){const s=toStype(m.fin);if(s)m.stype=s;else delete m.stype}/* 仕様書が読む倒す向き */if(['fhigh','bhigh','a','b'].includes(m.press))m.sdir=m.press;else delete m.sdir}
function applyRec(list){for(const m of list){const r=rec(m);if(!r)continue;for(const k of ['press','fin','stitch','reinf'])setSeam(m,k,r[k]||'none')}}
function clear(list){for(const m of list)for(const k of ['press','fin','stitch','reinf'])setSeam(m,k,'none')}
function label(m){const f=m.fin||(m.stype?fromStype(m.stype):'none'),p=m.press||'none';if(f==='none'&&p==='none'&&!m.stitch)return'';return[p!=='none'?PRESS[p].replace(/（.*）/,''):'',f!=='none'?FIN[f].replace(/（.*）/,''):'',m.stitch?STITCH[m.stitch]:''].filter(Boolean).join('・')}
PS.seamfin={PRESS,FIN,STITCH,REINF,EDGE,rec,recEdge,seamHTML,edgeHTML,setSeam,applyRec,clear,label,toStype,where};
})();
