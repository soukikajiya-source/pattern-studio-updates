/* 安全まわり：エラーが起きたら自動で直前の状態に戻す、前回うまく終われなかったら知らせて復元、エラーの記録（書き出し）、
   処理の完了通知（ほかのアプリを見ているときはシステム通知）、型紙のエラーを赤いバッジで、ファイルに保存していない変更があればタブとタイトルに ● */
(()=>{
const X=()=>window.__ps,A=()=>X()&&X().app,T=m=>X()&&X().toast(m),store=()=>X()&&X().store;
/* ---------- エラーの記録（最新 200 件） ---------- */
const LOGK='ps2.errlog';const log=(kind,msg,stack)=>{try{const L=JSON.parse(localStorage.getItem(LOGK)||'[]');L.push({t:new Date().toISOString(),kind,msg:String(msg).slice(0,500),stack:String(stack||'').slice(0,1500),v:(document.querySelector('meta[name=app-version]')||{}).content||''});while(L.length>200)L.shift();localStorage.setItem(LOGK,JSON.stringify(L))}catch(e){}};
function exportLog(){let L=[];try{L=JSON.parse(localStorage.getItem(LOGK)||'[]')}catch(e){}const env=`Pattern Studio エラーの記録\n書き出した日時: ${new Date().toLocaleString('ja-JP')}\n環境: ${navigator.userAgent}\n件数: ${L.length}\n\n`;
  const txt=env+(L.length?L.map(e=>`[${e.t}] ${e.kind}: ${e.msg}\n${e.stack}`).join('\n\n'):'記録はありません');const b=new Blob([txt],{type:'text/plain'}),u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=`pattern-studio-errors_${new Date().toISOString().slice(0,10)}.txt`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);T(`エラーの記録（${L.length}件）を書き出しました。型紙の中身は入っていません。サポートに送るときはこのファイルを添付してください`)}
function clearLog(){localStorage.removeItem(LOGK);T('エラーの記録を消しました')}
/* ---------- 型紙が壊れていないか ---------- */
const sane=st=>{try{if(!st||!Array.isArray(st.pieces)||!Array.isArray(st.seams))return false;for(const P of st.pieces){if(!Array.isArray(P.pts)||!isFinite(P.ox||0)||!isFinite(P.oy||0))return false;for(const p of P.pts)if(!isFinite(p.x)||!isFinite(p.y))return false}return true}catch(e){return false}};
/* ---------- 操作の途中でエラー → 何も聞かずに操作の前に戻す ---------- */
let lastGood=null;
function wrap(){const a=A();if(!a||!a.apply||a.apply.__safe){setTimeout(wrap,300);return}
  const ap=a.apply;a.apply=fn=>{const snap=JSON.stringify(a.st);try{return ap(fn)}catch(e){log('操作',e.message,e.stack);try{X().load(JSON.parse(snap));store().set('st',a.st);PS.editor.render();a.panel&&a.panel()}catch(_){}T('エラーが起きたので、この操作の前の状態に戻しました');return false}};a.apply.__safe=1;
  const cm=a.commit;a.commit=(...x)=>{const r=cm(...x);a.dirty=true;mark();a.renderTabs&&a.renderTabs();badgeSoon();if(sane(a.st))lastGood=JSON.stringify(a.st);return r};
  lastGood=JSON.stringify(a.st);mark();badgeSoon()}
/* それ以外の思いがけないエラー：型紙が壊れていたら最後に正しかった状態（なければ最後に保存した状態）へ黙って戻す */
const onErr=(msg,stack)=>{log('エラー',msg,stack);const a=A();if(!a||!a.st)return;if(!sane(a.st)){let good=lastGood;if(!good||!sane(JSON.parse(good))){const s=localStorage.getItem('ps2.st');good=s}try{const st=JSON.parse(good);if(sane(st)){X().load(st);store().set('st',a.st);PS.editor.render();T('エラーが起きたので、最後に正しかった状態に戻しました')}}catch(e){}}};
addEventListener('error',e=>onErr(e.message,e.error&&e.error.stack));addEventListener('unhandledrejection',e=>onErr(e.reason&&e.reason.message||String(e.reason),e.reason&&e.reason.stack));
{const ce=console.error;console.error=(...x)=>{try{log('console',x.map(v=>v&&v.message||String(v)).join(' '),x.find(v=>v&&v.stack)?.stack)}catch(e){}ce.apply(console,x)}}
/* ---------- 前回うまく終われなかった（落ちた・強制終了した） ---------- */
const AK='ps2.alive';{const was=localStorage.getItem(AK);localStorage.setItem(AK,String(Date.now()));addEventListener('beforeunload',()=>localStorage.removeItem(AK));
  if(was)setTimeout(()=>{log('復元','前回は正常に終了しませんでした');const a=A();if(a&&a.st&&a.st.pieces&&a.st.pieces.length)T('前回はうまく終了できなかったので、最後の作業の状態を復元しました（自動バックアップは ファイル →「バックアップから復元…」）')},2500)}
/* ---------- 完了の通知：このアプリを見ていないときはシステムの通知も ---------- */
function notify(msg){T(msg);if(document.hasFocus()||!('Notification' in window))return;const go=()=>{try{new Notification('Pattern Studio',{body:msg,silent:false})}catch(e){}};if(Notification.permission==='granted')go();else if(Notification.permission!=='denied')Notification.requestPermission().then(p=>{if(p==='granted')go()})}
/* 着せ付け（シミュレーション）が落ち着いたら */{let was=true,since=0;setInterval(()=>{const S=X()&&X().S;if(!S)return;const now=!!S.settled;if(now&&!was&&performance.now()-since>4000&&!document.hasFocus())notify('着せ付けが終わりました');if(!now&&was)since=performance.now();was=now},700)}
/* ---------- 型紙のエラーを赤いバッジで（2D の左上。押すとチェックの一覧） ---------- */
let bt=0;function badgeSoon(){clearTimeout(bt);bt=setTimeout(badge,1200)}
/* 取り消し・やり直し・タブ切り替え・ファイルを開いた時など、どんな直し方でもバッジが追いつくように、形が変わったかを軽く見張る */
let bsig='';setInterval(()=>{const a=A();if(!a||!a.st||document.hidden)return;let h=a.st.pieces.length*7919+a.st.seams.length*31;for(const P of a.st.pieces){h+=(P.ox||0)*3+(P.oy||0)*5+(+P.sa||0)*11+(+P.grain||0)*13+(P.hidden?17:0)+(P.open?19:0);for(const q of P.pts)h+=q.x*1.3+q.y*1.7+(q.hi?q.hi.x+q.hi.y:0)+(q.ho?q.ho.x*.7+q.ho.y*.9:0);if(P.saE)h+=JSON.stringify(P.saE).length}for(const m of a.st.seams)h+=(+m.ease||0)*23+(+m.pucker||0)*29+JSON.stringify(m.a).length+JSON.stringify(m.b).length;const sg=h.toFixed(3)+'|'+(a.opt.seamTol??.3);if(sg!==bsig){bsig=sg;badge()}},1500);
function badge(){const a=A();if(!a||!PS.assist||!a.st)return;const cv=document.getElementById('cv');if(!cv)return;let el=document.getElementById('errBadge');if(!el){el=document.createElement('button');el.id='errBadge';el.className='errb';el.onclick=()=>PS.assist.checkDlg();cv.appendChild(el)}
  if(a.st.pieces.length>150){el.hidden=true;return}let R=[];try{R=PS.assist.checks()}catch(e){}const e2=R.filter(r=>r.lv===2).length,e1=R.filter(r=>r.lv===1).length;el.hidden=!(e2||e1);el.classList.toggle('warn',!e2);el.textContent=`⚠ ${e2||e1}`;el.title=`型紙のチェック：エラー ${e2}・注意 ${e1}（押すと一覧）`}
/* ---------- ファイルに保存していない変更：タブとウィンドウのタイトルに ● ---------- */
function mark(){const a=A();if(!a)return;const t=document.title.replace(/^● /,'');document.title=(a.dirty?'● ':'')+t;}
setInterval(mark,1000);
const saved=()=>{const a=A();if(a){a.dirty=false;mark()}};
wrap();
PS.safety={log,exportLog,clearLog,notify,badge,saved,sane};
})();
