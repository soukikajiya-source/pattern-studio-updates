/* Google ドライブ連携
   ・Google アカウントでログイン（Google Identity Services。パスワードはこのアプリに入りません）
   ・右上の角の丸いアイコンでアカウントを切り替え。ホームにドライブの型紙一覧（番号・名前）
   ・型紙はドライブの「Pattern Studio」フォルダへ自動で保存。iPad でもパソコンでも同じファイルを開ける
   ・公開（リンクを知っている人が見られる）／非公開の切り替え、メールで共有
   ・型紙ごとのコメント（ドライブのコメント機能を使うので、ドライブの画面からもコメントが見える）
   権限は drive.file（このアプリが作ったファイルだけ触れる）。ほかのドライブのファイルは見えません */
(()=>{
const X=()=>window.__ps,A=()=>X()&&X().app,toast=m=>X().toast(m),S=()=>X().store;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmtD=t=>{const d=new Date(t),p=n=>String(n).padStart(2,'0');return`${d.getFullYear()}/${p(d.getMonth()+1)}/${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`};
/* OAuth クライアント ID：ここに書くと全員の初期値になる（設定画面で入れた値が優先） */
const DEFAULT_CLIENT_ID='';
const SCOPE='https://www.googleapis.com/auth/drive.file openid email profile';
const API='https://www.googleapis.com/drive/v3',UP='https://www.googleapis.com/upload/drive/v3';
const FOLDER='Pattern Studio',EXT='.pspattern';

/* Mac アプリ・コード入力式ログイン用（種類「テレビと入力が限られたデバイス」）。
   インストールするアプリのクライアントシークレットは Google の決まりでも秘密扱いにならない（アプリに入れて配るもの） */
const DEFAULT_DEVICE_ID='871294613284-en4ig6egtqt3g9fc5l2qs6d6np48asmk.apps.googleusercontent.com',DEFAULT_DEVICE_SECRET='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';
const cfg=()=>{const o=Object.assign({auto:true},S().get('gd.cfg',{}));
  /* 設定で空のまま保存されていても、組み込みの ID を使う */
  /* テレビ用の ID がウェブ用の欄に入っていると「アクセスをブロック」になるので外す */
  if(o.clientId&&(o.clientId===DEFAULT_DEVICE_ID||o.clientId===o.dClientId))o.clientId='';
  if(!o.clientId)o.clientId=DEFAULT_CLIENT_ID;if(!o.dClientId||!o.dSecret){o.dClientId=DEFAULT_DEVICE_ID;o.dSecret=DEFAULT_DEVICE_SECRET}return o};
const setCfg=o=>S().set('gd.cfg',Object.assign(cfg(),o));
const accounts=()=>{const L=S().get('gd.accounts',[]);return Array.isArray(L)?L:[]};
const active=()=>S().get('gd.active','')||'';
const acct=()=>accounts().find(a=>a.email===active())||null;
const linksKey=()=>'gd.links.'+active();
const links=()=>S().get(linksKey(),{})||{};
const setLink=(id,o)=>{const L=links();L[id]=Object.assign(L[id]||{},o);S().set(linksKey(),L)};
/* トークンはそのタブの中だけ（1時間で切れる）。閉じたら消える */
const TK={get(e){try{const o=JSON.parse(sessionStorage.getItem('ps2.gd.tok.'+e)||'null');return o&&o.exp>Date.now()+60000?o.t:null}catch(x){return null}},
  set(e,t,sec){try{sessionStorage.setItem('ps2.gd.tok.'+e,JSON.stringify({t,exp:Date.now()+(sec||3600)*1000}))}catch(x){}},
  del(e){try{sessionStorage.removeItem('ps2.gd.tok.'+e)}catch(x){}}};
const token=()=>active()?TK.get(active()):null;
/* Mac アプリ（file://）では Google のポップアップが使えないので「デバイスのコード」方式でログインする。
   こちらはリフレッシュトークンをこの端末に残すので、1時間ごとのログインし直しは要らない */
/* ブラウザ版でもウェブ用のクライアント ID が無ければ、同じコード入力式でログインする（設定なしで使える） */
/* コード入力式の ID があれば、ブラウザ版（iPad）でもいつもこちらを使う。
   ウェブ用の欄に古い値や違う種類の ID が残っていても「アクセスをブロック」にならないように */
const devMode=()=>!originOk()||!!(cfg().dClientId&&cfg().dSecret);
const RT={get:e=>S().get('gd.rt.'+e,'')||'',set:(e,v)=>S().set('gd.rt.'+e,v),del:e=>{try{localStorage.removeItem('ps2.gd.rt.'+e)}catch(x){}}};
const hasAuth=()=>!!(active()&&(TK.get(active())||(devMode()&&RT.get(active()))));
const OA='https://oauth2.googleapis.com';
const form=o=>Object.entries(o).map(([k,v])=>encodeURIComponent(k)+'='+encodeURIComponent(v)).join('&');
const postForm=async(url,o)=>{const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:form(o)});let j={};try{j=await r.json()}catch(e){}return{ok:r.ok,j}};
let rtP=null;
function getTok(){const e=active();if(!e)return Promise.resolve(null);const t=TK.get(e);if(t)return Promise.resolve(t);
  const rt=devMode()&&RT.get(e);if(!rt)return Promise.resolve(null);if(rtP)return rtP;const c=cfg();
  rtP=postForm(OA+'/token',{client_id:c.dClientId,client_secret:c.dSecret,refresh_token:rt,grant_type:'refresh_token'}).then(({ok,j})=>{
    if(!ok||!j.access_token){if(j.error==='invalid_grant')RT.del(e);return null}TK.set(e,j.access_token,+j.expires_in||3600);return j.access_token}).catch(()=>null).finally(()=>{rtP=null});return rtP}
const GD={files:[],listed:0,listing:false,status:'',busy:false,conflict:{},err:'',needAuth:false,folder:{}};

/* ---------- 使える場所か ---------- */
const originOk=()=>location.protocol==='https:'||/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const whyNot=()=>devMode()?(!(cfg().dClientId&&cfg().dSecret)?'Mac アプリ用のクライアント ID とシークレットがまだ入っていません。「設定」から入れてください。':''):!cfg().clientId?'OAuth クライアント ID がまだ入っていません。「設定」から入れてください。':'';

/* ---------- Google Identity Services ---------- */
let gsiP=null;
function loadGSI(){if(window.google&&google.accounts&&google.accounts.oauth2)return Promise.resolve();if(gsiP)return gsiP;
  gsiP=new Promise((ok,ng)=>{const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.async=true;s.onload=()=>ok();s.onerror=()=>{gsiP=null;ng(new Error('Google のログイン部品を読み込めませんでした（ネットにつながっているか確認してください）'))};document.head.appendChild(s)});return gsiP}
/* ポップアップはタップ・クリックの中で開かないと止められるので、GSI を先に読んでおく */
if(cfg().clientId&&originOk())setTimeout(()=>loadGSI().catch(()=>{}),1500);
function askToken({email,select}={}){return new Promise((ok,ng)=>{
  if(!(window.google&&google.accounts&&google.accounts.oauth2)){loadGSI().then(()=>toast('準備ができました。もう一度押してください')).catch(e=>toast(e.message));ng(new Error('wait'));return}
  const tc=google.accounts.oauth2.initTokenClient({client_id:cfg().clientId,scope:SCOPE,prompt:select?'select_account':'',hint:email||undefined,login_hint:email||undefined,
    callback:r=>{if(r&&r.access_token)ok(r);else ng(new Error((r&&(r.error_description||r.error))||'ログインできませんでした'))},
    error_callback:e=>ng(new Error(e&&e.type==='popup_closed'?'ログインの画面が閉じられました':e&&e.type==='popup_failed_to_open'?'ログインの画面を開けませんでした（ポップアップを許可してください）':'ログインできませんでした'))});
  tc.requestAccessToken()})}
async function signIn(email){const w=whyNot();if(w){toast(w);setupDlg();return null}
  if(devMode()){if(email&&RT.get(email)){S().set('gd.active',email);if(await getTok()){refresh(true);rerender();return acct()}}return deviceSignIn(email)}
  let r;try{r=await askToken({email,select:!email})}catch(e){if(e.message!=='wait')toast(e.message);return null}
  if(window.google&&google.accounts.oauth2.hasGrantedAllScopes&&!google.accounts.oauth2.hasGrantedAllScopes(r,'https://www.googleapis.com/auth/drive.file')){toast('Google ドライブへの保存を許可してください（チェックを入れてください）');return null}
  return finishLogin(r,email)}
async function finishLogin(r,email){
  if(r.scope&&!/drive\.file/.test(r.scope)){toast('Google ドライブへの保存を許可してください（チェックを入れてください）');return null}
  let u;try{u=await (await fetch('https://www.googleapis.com/oauth2/v3/userinfo',{headers:{Authorization:'Bearer '+r.access_token}})).json()}catch(e){toast('アカウントの情報を読めませんでした');return null}
  if(!u||!u.email){toast('アカウントの情報を読めませんでした');return null}
  if(email&&u.email!==email)toast(`${u.email} でログインしました`);
  TK.set(u.email,r.access_token,+r.expires_in||3600);if(r.refresh_token)RT.set(u.email,r.refresh_token);
  const L=accounts().filter(a=>a.email!==u.email);L.unshift({email:u.email,name:u.name||u.email,picture:u.picture||''});S().set('gd.accounts',L);
  S().set('gd.active',u.email);makeBase();GD.files=[];GD.listed=0;GD.needAuth=false;GD.err='';GD.conflict={};
  toast(`${u.name||u.email} で Google ドライブにつなぎました`);refresh(true);return u}
/* デバイスのコード方式：画面に出たコードを、スマホやブラウザの google.com/device に入れてもらう */
let devDlgOpen=false;
async function deviceSignIn(email){if(devDlgOpen)return null;const c=cfg();
  const {ok,j}=await postForm(OA+'/device/code',{client_id:c.dClientId,scope:SCOPE}).catch(()=>({ok:false,j:{}}));
  if(!ok||!j.device_code){toast('ログインを始められませんでした：'+(j.error_description||j.error||'ネットにつながっているか確認してください'));return null}
  const url=j.verification_url||j.verification_uri||'https://www.google.com/device';let qr='';try{qr=PS.fcollab&&PS.fcollab.qrSVG?PS.fcollab.qrSVG(url,4):''}catch(e){}
  const d=dlg('gddevdlg',`<h3>Google でログイン</h3>
    <ol class="gddev"><li>スマホか Safari・Chrome で <b>${esc(url)}</b> を開きます${qr?'（右の QR コードを iPhone のカメラで読んでも開けます）':''}</li>
    <li>下のコードを入れます</li><li>アカウントを選んで「許可」を押すと、ここが自動でログインします</li></ol>
    <div class="gddevrow"><div class="gdcode">${esc(j.user_code)}</div>${qr?`<div class="gdqr">${qr}</div>`:''}</div>
    <p class="note gddevst">許可されるのを待っています…（${Math.round((+j.expires_in||1800)/60)} 分以内に）</p>
    <div class="btns"><button type="button" class="btn" data-x>やめる</button><button type="button" class="btn" data-cpc>コードをコピー</button><button type="button" class="btn primary" data-ob>ブラウザで開く</button></div>`,520);
  devDlgOpen=true;let stop=false;const done=()=>{stop=true;devDlgOpen=false};
  new MutationObserver((_,o)=>{if(!d.isConnected){done();o.disconnect()}}).observe(document.body,{childList:true});
  d.querySelector('[data-cpc]').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(j.user_code);toast('コードをコピーしました')}catch(e){}});
  d.querySelector('[data-ob]').addEventListener('click',()=>{try{navigator.clipboard.writeText(j.user_code)}catch(e){}
    if(window.desktop&&window.desktop.openExternal)window.desktop.openExternal(url);else{const w=window.open(url,'_blank');if(!w)toast('ブラウザで '+url+' を開いてください（コードはコピーしました）')}});
  let iv=Math.max(5,+j.interval||5)*1000;const until=Date.now()+(+j.expires_in||1800)*1000;
  while(!stop&&Date.now()<until){await new Promise(r=>setTimeout(r,iv));if(stop)break;
    const t=await postForm(OA+'/token',{client_id:c.dClientId,client_secret:c.dSecret,device_code:j.device_code,grant_type:'urn:ietf:params:oauth:grant-type:device_code'}).catch(()=>({ok:false,j:{error:'net'}}));
    if(t.ok&&t.j.access_token){done();d.remove();return finishLogin(t.j,email)}
    const er=t.j.error;if(er==='authorization_pending'||er==='net')continue;if(er==='slow_down'){iv+=5000;continue}
    done();const st=d.querySelector('.gddevst');if(st)st.textContent=er==='access_denied'?'許可されませんでした。もう一度やり直してください。':er==='expired_token'?'時間切れです。もう一度やり直してください。':'ログインできませんでした：'+(t.j.error_description||er);return null}
  if(!stop){done();const st=d.querySelector('.gddevst');if(st)st.textContent='時間切れです。もう一度やり直してください。'}return null}
function switchTo(email){if(email===active()&&hasAuth()){refresh(true);return}
  S().set('gd.active',email);GD.files=[];GD.listed=0;GD.conflict={};GD.err='';
  if(hasAuth()){GD.needAuth=false;toast(`${(acct()||{}).name||email} に切り替えました`);refresh(true);rerender()}else signIn(email)}
function signOut(email){const t=TK.get(email);if(t&&window.google&&google.accounts.oauth2.revoke)try{google.accounts.oauth2.revoke(t,()=>{})}catch(e){}
  const rt=RT.get(email);if(rt)postForm(OA+'/revoke',{token:rt}).catch(()=>{});RT.del(email);
  TK.del(email);S().set('gd.accounts',accounts().filter(a=>a.email!==email));if(active()===email){S().set('gd.active',(accounts()[0]||{}).email||'');GD.files=[];GD.listed=0}rerender()}

/* ---------- Drive API ---------- */
async function api(url,o={}){const t=await getTok();if(!t){GD.needAuth=!!active();throw new Error('auth')}
  const r=await fetch(url.startsWith('http')?url:API+url,{...o,headers:{Authorization:'Bearer '+t,...(o.headers||{})}});
  if(r.status===401){TK.del(active());if(devMode()&&RT.get(active())&&!o._re)return api(url,{...o,_re:1});GD.needAuth=true;rerender();throw new Error('auth')}
  if(!r.ok){let m='';try{m=(await r.json()).error.message}catch(e){}
    if(/has not been used in project|is disabled/i.test(m)){const pj=(m.match(/project[= ](\d+)/)||[])[1]||'';throw new Error('Google Cloud で「Google Drive API」がまだ有効になっていません。Google Cloud のプロジェクトで有効にしてから、数分待ってもう一度開いてください'+(pj?'（https://console.cloud.google.com/apis/library/drive.googleapis.com?project='+pj+'）':''))}
    throw new Error(m||('HTTP '+r.status))}
  return r.status===204?null:(o.raw?r:r.json())}
const qs=o=>Object.entries(o).map(([k,v])=>k+'='+encodeURIComponent(v)).join('&');
async function folderId(){const e=active();if(GD.folder[e])return GD.folder[e];
  const q=`name='${FOLDER}' and mimeType='application/vnd.google-apps.folder' and trashed=false`;
  const r=await api('/files?'+qs({q,fields:'files(id)',spaces:'drive'}));
  let id=r.files&&r.files[0]&&r.files[0].id;
  if(!id)id=(await api('/files?fields=id',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:FOLDER,mimeType:'application/vnd.google-apps.folder'})})).id;
  return GD.folder[e]=id}
const FF='id,name,modifiedTime,appProperties,shared,webViewLink,permissions(id,type,role),lastModifyingUser(displayName,me)';
async function listFiles(){const f=await folderId(),out=[];let pt='';
  do{const r=await api('/files?'+qs({q:`'${f}' in parents and trashed=false`,fields:'nextPageToken,files('+FF+')',orderBy:'modifiedTime desc',pageSize:200,...(pt?{pageToken:pt}:{})}));out.push(...(r.files||[]));pt=r.nextPageToken||''}while(pt);
  return out}
function multipart(meta,text){const b='ps'+Math.random().toString(36).slice(2);
  return{type:'multipart/related; boundary='+b,body:`--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${b}\r\nContent-Type: application/json\r\n\r\n${text}\r\n--${b}--`}}
const fname=n=>String(n||'無題の型紙').replace(/[\\/:*?"<>|]+/g,'_').slice(0,80)+EXT;
async function createFile(r,text){const f=await folderId(),no=nextNo();const m=multipart({name:fname(r.name),parents:[f],mimeType:'application/json',appProperties:{psId:r.id,psNo:String(no)},description:'Pattern Studio の型紙ファイル'},text);
  return api(UP+'/files?uploadType=multipart&fields='+encodeURIComponent(FF),{method:'POST',headers:{'Content-Type':m.type},body:m.body})}
async function updateFile(fid,r,text){const m=multipart({name:fname(r.name)},text);
  return api(UP+'/files/'+fid+'?uploadType=multipart&fields='+encodeURIComponent(FF),{method:'PATCH',headers:{'Content-Type':m.type},body:m.body})}
const nextNo=()=>GD.files.reduce((m,f)=>Math.max(m,+((f.appProperties||{}).psNo)||0),0)+1;
const isPublic=f=>(f.permissions||[]).some(p=>p.type==='anyone');

/* ---------- 中身 ---------- */
const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return(h>>>0).toString(36)+'.'+s.length};
const textOf=r=>JSON.stringify({app:'pattern-studio',version:2,psId:r.id,name:r.name,thumb:r.thumb||'',...r.st,body:r.body||{}});
const fileOfId=id=>GD.files.find(f=>(f.appProperties||{}).psId===id)||null;
const recent=id=>A().recents().find(r=>r.id===id);
const curSnap=()=>{const a=A();return a&&a.st?{id:a.docId,name:a.docName,st:a.st,body:a.body||{}}:null};
const SK=()=>S().get('gd.skip',{})||{};
const candOf=r0=>r0.id===A().docId?Object.assign({},r0,curSnap()||{},{thumb:r0.thumb}):r0;
/* ログインした時点でこの端末にあった「無題の型紙」（最初から入っているお試し）は、変えたときだけ上げる。名前を付けた型紙は全部上げる */
const baseKey=()=>'gd.base.'+active();
function makeBase(){if(S().get(baseKey(),null))return;const b={},L=links();for(const r of A().recents())if(r&&r.st&&!L[r.id])b[r.id]=hash(textOf(candOf(r)));S().set(baseKey(),b)}
/* この端末の一覧（最近使ったもの）に入れて保存する */
function putRecent(o){const a=A(),L=a.recents(),i=L.findIndex(r=>r.id===o.id);
  const r={id:o.id,name:o.name||'無題の型紙',t:o.t||Date.now(),n:(o.st.pieces||[]).length,thumb:o.thumb||'',st:o.st,body:o.body||{}};
  if(i>=0)L.splice(i,1);let k=L.findIndex(x=>(x.t||0)<r.t);if(k<0)k=L.length;L.splice(k,0,r);a.rcRename(r.id,r.name);return r}
async function download(f){const r=await api('/files/'+f.id+'?alt=media',{raw:true}),txt=await r.text();const d=JSON.parse(txt);
  if(!d||!Array.isArray(d.pieces))throw new Error('型紙ファイルではありません');
  const {app:_a,version:_v,psId,name,thumb,body,...st}=d;return{id:psId||(f.appProperties||{}).psId||('d'+Date.now().toString(36)),name:name||f.name.replace(/\.[^.]+$/,''),thumb,body,st}}
/* 今開いている型紙を、ドライブの中身で置きかえる */
function reloadCurrent(o){const x=X(),a=A();x.load(o.st);x.store.set('st',a.st);if(o.body){Object.assign(a.body,o.body);x.store.set('body',a.body);x.rebuildBody&&x.rebuildBody()}
  a.docName=o.name;x.store.set('docName',o.name);a.renderTabs&&a.renderTabs()}
async function openFromDrive(f){try{GD.status=`「${f.name}」を読み込んでいます…`;rerender();const o=await download(f);o.t=Date.now();
    const loc=recent(o.id),lk=links()[o.id];
    if(loc&&lk&&lk.lt&&(loc.t||0)>lk.lt+2000&&hash(textOf(loc))!==lk.h){GD.conflict[o.id]=f;GD.status='';rerender();toast('この端末にも保存していない変更があります。一覧の「⚠」から、どちらを使うか選んでください');return}
    const r=putRecent(o);setLink(o.id,{f:f.id,mod:f.modifiedTime,lt:r.t,h:hash(textOf(r))});delete GD.conflict[o.id];
    if(A().docId===o.id){reloadCurrent(o);location.hash='#work'}else A().openRecent(o.id);GD.status='';toast(`「${o.name}」をドライブから開きました`)}
  catch(e){GD.status='';rerender();if(e.message!=='auth')toast('開けませんでした：'+e.message)}}

/* ---------- 同期（自動保存と取り込み） ---------- */
async function refresh(render){if(!active()||!hasAuth()||GD.listing)return;GD.listing=true;
  try{GD.files=await listFiles();GD.listed=Date.now();GD.err='';await pullChanged()}catch(e){if(e.message!=='auth')GD.err=e.message}
  GD.listing=false;if(render!==false)rerender()}
/* ほかの端末で更新されたものを取り込む（この端末で変えていなければ） */
async function pullChanged(){const L=links();let added=0;
  for(const f of GD.files){const id=(f.appProperties||{}).psId,lk=id&&L[id];if(!id)continue;
  /* ほかの端末で作った型紙：この端末の「最近使ったもの」にも入れる */
  if(!lk){if(recent(id)||added>=30)continue;
    try{const o=await download(f);o.t=Date.parse(f.modifiedTime)||Date.now();const r=putRecent(o);setLink(id,{f:f.id,mod:f.modifiedTime,lt:r.t,h:hash(textOf(r))});added++}catch(e){if(e.message==='auth')return}continue}
  if(lk.mod===f.modifiedTime)continue;
  const loc=recent(id);if(!loc){continue}
  const localChanged=(loc.t||0)>(lk.lt||0)+2000&&loc.st&&hash(textOf(loc))!==lk.h;
  if(localChanged){GD.conflict[id]=f;continue}
  try{const o=await download(f);o.t=Date.now();const r=putRecent(o);setLink(id,{f:f.id,mod:f.modifiedTime,lt:r.t,h:hash(textOf(r))});
    if(A().docId===id){reloadCurrent(o);toast(`「${o.name}」：ほかの端末の変更を取り込みました`)}added++}catch(e){if(e.message==='auth')return}}
  if(added&&(location.hash==='#home'||!location.hash)&&A().homePanel)A().homePanel()}
/* この端末で変えたものをドライブへ */
async function pushOne(){const a=A();if(!cfg().auto||!active()||!hasAuth()||GD.busy)return;
  /* 今の型紙は「最近使ったもの」への保存（1.5 秒後）を待たずに、今の中身を使う */
  const cands=a.recents().filter(r=>r&&r.st&&r.st.pieces&&r.st.pieces.length);
  const L=links();let pick=null,txt='';
    for(const r0 of cands){const r=candOf(r0);if(GD.conflict[r.id])continue;
    const lk=L[r.id];if(lk&&(r0.t||0)<=(lk.lt||0)&&r0.id!==a.docId)continue;
    const sk=SK()[active()+'|'+r.id];if(sk&&(r0.t||0)<=sk)continue;
    const t=textOf(r),h=hash(t);if(lk&&lk.h===h)continue;pick=r;txt=t;break}
  if(!pick)return;GD.busy=true;GD.status=`「${pick.name}」を保存しています…`;pill();
  try{const lk=L[pick.id];let f=lk&&lk.f?GD.files.find(x=>x.id===lk.f):fileOfId(pick.id);
    if(!f&&lk&&lk.f){try{f=await api('/files/'+lk.f+'?fields='+encodeURIComponent(FF+',trashed'));if(f.trashed)f=null}catch(e){if(e.message==='auth')throw e;f=null}}
    if(!f&&!GD.listed)await refresh(false),f=fileOfId(pick.id);
    if(f){const cur=await api('/files/'+f.id+'?fields=modifiedTime');
      if(lk&&lk.mod&&cur.modifiedTime!==lk.mod){GD.conflict[pick.id]=Object.assign({},f,cur);GD.busy=false;GD.status='';pill();rerender();toast(`「${pick.name}」はほかの端末でも変更されています。ホームの一覧で、どちらを使うか選んでください`);return}
      if(!lk){GD.conflict[pick.id]=Object.assign({},f,cur);GD.busy=false;GD.status='';pill();rerender();return}
      f=await updateFile(f.id,pick,txt)}
    else f=await createFile(pick,txt);
    const i=GD.files.findIndex(x=>x.id===f.id);if(i>=0)GD.files[i]=f;else GD.files.unshift(f);
    setLink(pick.id,{f:f.id,mod:f.modifiedTime,lt:Date.now(),h:hash(txt)});GD.status='';GD.err='';GD.last=Date.now()}
  catch(e){GD.status='';if(e.message!=='auth'){GD.err='保存できませんでした：'+e.message}}
  const ok=!GD.err;GD.busy=false;pill();if(location.hash==='#home'||!location.hash)rerender();
  /* まだ上げるものがあれば続けて（1件ずつ待たない） */
  if(ok)setTimeout(pushOne,400)}
setInterval(()=>{if(document.hidden)return;pushOne()},5000);
/* ほかの端末の変更を取り込む：30 秒ごと */
setInterval(()=>{if(!document.hidden&&hasAuth())refresh(location.hash==='#home'||!location.hash)},30000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&hasAuth())refresh(true)});
/* ぶつかったとき：どちらを使うか */
async function resolve(id,useDrive){const f=GD.conflict[id];if(!f)return;
  try{if(useDrive){const o=await download(f);o.t=Date.now();const r=putRecent(o);delete GD.conflict[id];setLink(id,{f:f.id,mod:f.modifiedTime,lt:r.t,h:hash(textOf(r))});if(A().docId===id)reloadCurrent(o);toast(`「${o.name}」をドライブの版にしました`)}
    else{const r=recent(id);if(!r)return;const t=textOf(r.id===A().docId?Object.assign({},r,curSnap()):r);const g=await updateFile(f.id,r,t);delete GD.conflict[id];setLink(id,{f:g.id,mod:g.modifiedTime,lt:Date.now(),h:hash(t)});toast(`「${r.name}」をこの端末の版でドライブに上書きしました`)}
    refresh(true)}catch(e){if(e.message!=='auth')toast('できませんでした：'+e.message)}}

/* ---------- 下の小さな表示（作業中） ---------- */
function pill(){acctBtn();let p=document.getElementById('gdpill');if(!active()||location.hash==='#home'||!location.hash){p&&p.remove();return}
  if(!p){p=document.createElement('button');p.id='gdpill';p.type='button';p.className='gdpill';p.addEventListener('click',()=>{if(!hasAuth())signIn(active());else{location.hash='#home'}});document.body.appendChild(p)}
  const nc=Object.keys(GD.conflict).length;
  const warn=!hasAuth()||nc||GD.err;p.className='gdpill'+(warn?' warn':'');
  p.textContent=!hasAuth()?'☁ ドライブ：再接続が必要':GD.busy?'☁ 保存中…':nc?`☁ ⚠ ${nc} 件 どちらか選んでください`:GD.err?'☁ ⚠ 保存できませんでした':'☁';
  p.title=GD.err||('Google ドライブ'+(GD.last?'：最後の保存 '+fmtD(GD.last):'')+'\n'+((acct()||{}).email||''))}
window.addEventListener('hashchange',()=>setTimeout(pill,50));
setInterval(pill,3000);setTimeout(pill,800);

/* ---------- ホーム ---------- */
const av=(a,sz)=>a&&a.picture?`<img class="gdav" style="width:${sz}px;height:${sz}px" src="${esc(a.picture)}" alt="" referrerpolicy="no-referrer">`:`<span class="gdav gdav0" style="width:${sz}px;height:${sz}px;font-size:${sz*.45}px">${esc(((a&&(a.name||a.email))||'?').slice(0,1).toUpperCase())}</span>`;
function section(){const L=accounts(),cur=acct(),w=whyNot();
  let body='';
  if(w&&!L.length)body=`<p class="note">${esc(w)}</p>`;
  else if(!cur)body='<p class="note">ログインすると、型紙が自動で自分の Google ドライブ「Pattern Studio」フォルダに保存され、iPad でもパソコンでも同じものを開けます。</p><button type="button" class="btn" data-gdadd="1">Google でログイン</button>';
  else if(!hasAuth())body=`<div class="gdwarn">Google との接続が切れています${devMode()?'':'（安全のため1時間ごとに切れます）'}。<button type="button" class="btn primary" data-gdre="1">再接続</button></div>`;
  else{const C=Object.keys(GD.conflict);
    body=`${C.length?`<div class="gdwarn">⚠ ${C.map(id=>{const r=recent(id);return`<span class="gdcf">「${esc((r&&r.name)||id)}」はこの端末とほかの端末の両方で変わっています。<button type="button" class="btn" data-gdcd="${esc(id)}">ドライブの版を使う</button><button type="button" class="btn" data-gdcl="${esc(id)}">この端末の版で上書き</button></span>`}).join('')}</div>`:''}
    ${GD.err?`<div class="gdwarn">${esc(GD.err)}</div>`:''}`}
  const st=cur&&hasAuth()?`<span class="note gdst">${esc(GD.status||(GD.listing?'更新しています…':GD.last?'最後の保存 '+fmtD(GD.last):''))}</span>`:'';
  return`<h3>Google ドライブ<span class="gdh">${cur&&hasAuth()?`<button type="button" class="btn" data-gdsave="1">今の型紙を保存</button><button type="button" class="btn" data-gdall="1" title="ログインする前からこの端末にあった型紙も、ぜんぶドライブへ保存します">この端末の型紙をぜんぶ保存</button><button type="button" class="btn" data-gdrf="1">更新</button>`:''}<button type="button" class="btn" data-gdset="1">設定</button></span></h3>
    ${cur?`<p class="note">型紙は ${esc(cur.email)} の Google ドライブ「${FOLDER}」フォルダに自動で保存されます。${st}</p>`:''}${body}`}
/* 右上の角の丸いアイコン：今のアカウント。押すと、ほかのアカウントへの切り替えと追加が出る */
const PERSON='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20c1-4 4-5.8 7.5-5.8s6.5 1.8 7.5 5.8"/></svg>';
function acctBtn(){const top=document.querySelector('header.top');if(!top)return;let b=document.getElementById('gdacct');
  if(!b){b=document.createElement('button');b.id='gdacct';b.type='button';b.setAttribute('aria-haspopup','menu');b.setAttribute('aria-expanded','false');b.addEventListener('click',()=>document.querySelector('.gdmenu')?closeMenu():openMenu());top.appendChild(b)}
  const c=acct(),off=!!c&&!hasAuth(),key=JSON.stringify([c&&c.email,c&&c.name,c&&c.picture,off]);if(b._k===key)return;b._k=key;
  b.innerHTML=(c?av(c,26):`<span class="gdav gdav0" style="width:26px;height:26px">${PERSON}</span>`)+(off?'<i></i>':'');
  b.title=c?`${c.name}（${c.email}）${off?'：再接続が必要':''}\n押すと、ほかのアカウントに切り替えられます`:'Google でログイン';b.setAttribute('aria-label',c?`アカウント：${c.name}`:'Google でログイン')}
function closeMenu(focus){const m=document.querySelector('.gdmenu');if(!m)return;m.remove();const b=document.getElementById('gdacct');if(b){b.setAttribute('aria-expanded','false');if(focus)b.focus()}}
function openMenu(){closeMenu();const b=document.getElementById('gdacct'),m=document.createElement('div'),L=accounts(),e=active();m.className='gdmenu';m.setAttribute('role','menu');m.setAttribute('aria-label','アカウント');
  m.innerHTML=L.slice().sort((x,y)=>(y.email===e)-(x.email===e)).map(a=>{const on=a.email===e;return`<button type="button" role="menuitemradio" aria-checked="${on}" class="gdmi" data-gdsw="${esc(a.email)}">${av(a,28)}<span><b>${esc(a.name)}</b><small>${esc(a.email)}</small></span>${on?`<i>${hasAuth()?'✓':'再接続'}</i>`:''}</button>`}).join('')+(L.length?'<hr>':'')+
    `<button type="button" role="menuitem" class="gdmi" data-gdadd="1"><span class="gdav gdav0" style="width:28px;height:28px;font-size:16px">＋</span><span><b>${L.length?'別のアカウントを追加…':'Google でログイン…'}</b></span></button>`;
  document.body.appendChild(m);const r=b.getBoundingClientRect();m.style.top=r.bottom+6+'px';m.style.right=Math.max(8,innerWidth-r.right)+'px';b.setAttribute('aria-expanded','true');m.querySelector('button').focus({preventScroll:true})}
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.gdmenu,#gdacct'))closeMenu()},true);
document.addEventListener('keydown',e=>{const m=document.querySelector('.gdmenu');if(!m)return;
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeMenu(true)}
  else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();e.stopPropagation();const B=[...m.querySelectorAll('button')],i=B.indexOf(document.activeElement);B[(i+(e.key==='ArrowDown'?1:B.length-1)+B.length)%B.length].focus()}},true);
window.addEventListener('resize',()=>closeMenu());window.addEventListener('hashchange',()=>closeMenu());
/* ドライブの中身の一覧（番号つき）：ホームの一番下にたたんで置く */
function listHtml(){if(!acct()||!hasAuth())return'';const F=GD.files.slice().sort((a,b)=>(+((b.appProperties||{}).psNo)||0)-(+((a.appProperties||{}).psNo)||0));
  return`<details class="hfold" data-fold="gd"${S().get('home.gd',false)?' open':''}><summary>ドライブに保存した型紙の一覧${GD.listed?`（${F.length}）`:''}</summary>
${F.length?`<table class="gdtab"><thead><tr><th>No.</th><th>名前</th><th>更新</th><th>公開</th><th></th></tr></thead><tbody>${F.map(f=>{const p=f.appProperties||{},on=p.psId&&p.psId===A().docId;
      return`<tr class="${on?'cur':''}" data-gdrow="${f.id}"><td class="gdno">${esc(p.psNo||'—')}</td><td><button type="button" class="gdnm" data-gdop="${f.id}" title="開く">${esc(f.name.replace(/\.pspattern$/,''))}</button>${on?' <span class="tag">作業中</span>':''}</td>
        <td class="gdmt">${fmtD(f.modifiedTime)}${f.lastModifyingUser&&!f.lastModifyingUser.me?'<br>'+esc(f.lastModifyingUser.displayName):''}</td>
        <td><button type="button" class="gdpub${isPublic(f)?' on':''}" data-gdpub="${f.id}" title="押すと切り替わります">${isPublic(f)?'公開':'非公開'}</button>${f.shared&&!isPublic(f)?'<small class="gdsh">共有中</small>':''}</td>
        <td class="gdbt"><button type="button" class="btn" data-fmenu="1" title="名前を変更・複製など" aria-label="メニュー">⋯</button><button type="button" class="btn" data-gdop="${f.id}">開く</button><button type="button" class="btn" data-gdsh="${f.id}">共有…</button><button type="button" class="btn" data-gdcm="${f.id}">コメント</button><button type="button" class="btn" data-gdtr="${f.id}" title="ドライブのゴミ箱へ">🗑</button></td></tr>`}).join('')}</tbody></table>`
      :`<p class="note">${GD.listed?'まだドライブに型紙がありません。型紙を作ると自動でここに保存されます。':'読み込んでいます…'}</p>`}</details>`}
function rerender(){acctBtn();const h=document.getElementById('home');if(!h)return;const m=h.querySelector('.hmain');if(!m)return;
  let s=document.getElementById('gdsec');if(!s){s=document.createElement('div');s.id='gdsec';s.className='gdsec';/* 「最近使ったもの」の下、「新規作成」の上 */m.insertBefore(s,m.querySelector('.hnew'))}
  let l=document.getElementById('gdlist');if(!l){l=document.createElement('div');l.id='gdlist';l.className='gdsec'}if(m.lastElementChild!==l)m.appendChild(l);l.innerHTML=listHtml();
  s.innerHTML=section();pill()}
function hook(){const a=A();if(!a||!a.homePanel){setTimeout(hook,200);return}if(a.__gdHooked)return;a.__gdHooked=true;const o=a.homePanel;a.homePanel=(...z)=>{const r=o(...z);if(hasAuth()&&Date.now()-(GD.listed||0)>15000)setTimeout(()=>refresh(true),50);try{rerender()}catch(e){console.warn('gdrive',e)}return r};
  rerender();if(hasAuth()&&!GD.listed)refresh(true)}
hook();

document.addEventListener('click',e=>{const t=e.target,g=k=>{const el=t.closest(`[data-${k}]`);return el?el.dataset[k.replace(/-([a-z])/g,(_,c)=>c.toUpperCase())]:null};
  let v;
  if(t.closest('[data-gd]')||t.closest('[data-gdset]')){e.preventDefault();setupDlg();return}
  if(!t.closest('#gdsec,#gdlist,.gdmenu'))return;
  if(t.closest('.gdmenu button'))setTimeout(closeMenu,0);
  if(t.closest('[data-gdadd]')){signIn('');return}
  if(t.closest('[data-gdre]')){signIn(active());return}
  if(t.closest('[data-gdrf]')){refresh(true);return}
  if(t.closest('[data-gdall]')){S().set(baseKey(),{});toast('この端末の型紙を順番にドライブへ保存します');pushOne();return}
  if(t.closest('[data-gdsave]')){const a=A();if(!a.st.pieces.length){toast('パーツがまだありません');return}const L=links();if(L[a.docId])L[a.docId].h='';S().set(linksKey(),L);const B=S().get(baseKey(),{})||{};delete B[a.docId];S().set(baseKey(),B);a.queueRecent&&a.queueRecent();setTimeout(pushOne,1700);toast('保存します…');return}
  if((v=g('gdsw'))){switchTo(v);return}
  if((v=g('gdop'))){const f=GD.files.find(x=>x.id===v);f&&openFromDrive(f);return}
  if((v=g('gdpub'))){const f=GD.files.find(x=>x.id===v);f&&togglePublic(f);return}
  if((v=g('gdsh'))){const f=GD.files.find(x=>x.id===v);f&&shareDlg(f);return}
  if((v=g('gdcm'))){const f=GD.files.find(x=>x.id===v);f&&commentDlg(f);return}
  if((v=g('gdtr'))){const f=GD.files.find(x=>x.id===v);f&&trashDlg(f);return}
  if((v=g('gdcd'))){resolve(v,true);return}
  if((v=g('gdcl'))){resolve(v,false);return}},true);

/* ---------- 公開・共有 ---------- */
async function togglePublic(f){try{if(isPublic(f)){for(const p of f.permissions.filter(p=>p.type==='anyone'))await api(`/files/${f.id}/permissions/${p.id}`,{method:'DELETE'});toast(`「${f.name}」を非公開にしました`)}
    else{await api(`/files/${f.id}/permissions?fields=id`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({role:'reader',type:'anyone'})});toast(`「${f.name}」を公開にしました（リンクを知っている人が見られます）`)}
    const g=await api('/files/'+f.id+'?fields='+encodeURIComponent(FF));Object.assign(f,g);rerender();return f}catch(e){if(e.message!=='auth')toast('切り替えられませんでした：'+e.message)}}
function dlg(cls,html,w){document.querySelector('.'+cls)?.remove();const d=document.createElement('div');d.className='dlg '+cls;d.innerHTML=`<form style="width:${w||520}px;max-width:95vw">${html}</form>`;d.querySelector('form').addEventListener('submit',e=>e.preventDefault());document.body.appendChild(d);
  d.addEventListener('focusin',e=>{if(e.target.dataset&&e.target.dataset.sel)e.target.select()});
  d.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();d.remove()}});d.addEventListener('click',e=>{if(e.target.closest('[data-x]'))d.remove()});return d}
async function shareDlg(f){const d=dlg('gdshdlg','<h3>共有</h3><p class="note">読み込んでいます…</p>');
  const draw=async()=>{let P=[];try{P=(await api(`/files/${f.id}/permissions?fields=${encodeURIComponent('permissions(id,type,role,emailAddress,displayName)')}`)).permissions||[]}catch(e){if(e.message==='auth'){d.remove();return}}
    const pub=P.some(p=>p.type==='anyone'),role={owner:'オーナー',writer:'編集できる',commenter:'コメントできる',reader:'見るだけ'};
    d.querySelector('form').innerHTML=`<h3>共有：${esc(f.name.replace(/\.pspattern$/,''))}</h3>
      <div class="gdrow"><label>公開</label><span style="flex:1">${pub?'<b>公開</b>：リンクを知っている人はだれでも見られます':'<b>非公開</b>：共有した人だけが見られます'}</span><button type="button" class="btn${pub?'':' primary'}" data-pt>${pub?'非公開にする':'公開にする'}</button></div>
      <div class="gdrow"><label>リンク</label><input readonly value="${esc(f.webViewLink||'')}" style="flex:1" data-sel="1"><button type="button" class="btn" data-cp>コピー</button></div>
      <h3 style="margin-top:14px">人を追加</h3>
      <div class="gdrow"><input type="email" id="gd-em" placeholder="メールアドレス" style="flex:1"><select id="gd-rl"><option value="reader">見るだけ</option><option value="commenter">コメントできる</option><option value="writer">編集できる</option></select><button type="button" class="btn primary" data-add>共有</button></div>
      <label class="note" style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="gd-nt" checked>相手に Google からお知らせのメールを送る</label>
      <div class="gdpl">${P.filter(p=>p.type!=='anyone').map(p=>`<div class="gdpi"><span><b>${esc(p.displayName||p.emailAddress||p.type)}</b><small>${esc(p.emailAddress||'')}</small></span><span class="note">${role[p.role]||p.role}</span>${p.role!=='owner'?`<button type="button" class="btn" data-rm="${p.id}" title="共有をやめる">×</button>`:''}</div>`).join('')}</div>
      <p class="note">共有された人は、リンクからドライブで型紙ファイルを開いてダウンロードし、Pattern Studio の「ファイルを開く」で読み込めます。コメントは「コメント」からいっしょに書けます。</p>
      <div class="btns"><button type="button" class="btn" data-x>閉じる</button></div>`};
  d.addEventListener('click',async e=>{const t=e.target;
    if(t.closest('[data-pt]')){await togglePublic(f);draw();return}
    if(t.closest('[data-cp]')){try{await navigator.clipboard.writeText(f.webViewLink||'');toast('リンクをコピーしました')}catch(x){d.querySelector('input[readonly]').select()}return}
    if(t.closest('[data-add]')){const em=d.querySelector('#gd-em').value.trim();if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)){toast('メールアドレスを入れてください');return}
      try{await api(`/files/${f.id}/permissions?${qs({sendNotificationEmail:d.querySelector('#gd-nt').checked,fields:'id'})}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({role:d.querySelector('#gd-rl').value,type:'user',emailAddress:em})});toast(`${em} と共有しました`);draw();refresh(true)}catch(x){if(x.message!=='auth')toast('共有できませんでした：'+x.message)}return}
    const rm=t.closest('[data-rm]');if(rm){try{await api(`/files/${f.id}/permissions/${rm.dataset.rm}`,{method:'DELETE'});draw();refresh(true)}catch(x){if(x.message!=='auth')toast('できませんでした：'+x.message)}}});
  draw()}
function trashDlg(f){const d=dlg('gdtrdlg',`<h3>ドライブのゴミ箱へ</h3><p>「${esc(f.name.replace(/\.pspattern$/,''))}」を Google ドライブのゴミ箱に入れます。30 日以内ならドライブのゴミ箱から戻せます。この端末の「最近使ったもの」は残ります。</p><div class="btns"><button type="button" class="btn" data-x>やめる</button><button type="button" class="btn primary" data-ok>ゴミ箱へ</button></div>`,440);
  d.querySelector('[data-ok]').addEventListener('click',async()=>{try{await api('/files/'+f.id,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({trashed:true})});
    const id=(f.appProperties||{}).psId;if(id){const L=links();delete L[id];S().set(linksKey(),L);
      /* 消したものがまた自動で上がらないように、この端末の一覧からはドライブへ送らない印 */const x=SK();x[active()+'|'+id]=Date.now();S().set('gd.skip',x)}
    GD.files=GD.files.filter(x=>x.id!==f.id);d.remove();rerender();toast('ゴミ箱に入れました')}catch(e){if(e.message!=='auth')toast('できませんでした：'+e.message)}})}

/* ---------- コメント（ドライブのコメント） ---------- */
async function commentDlg(f){const d=dlg('gdcmdlg','<h3>コメント</h3><p class="note">読み込んでいます…</p>',560);
  const CF='comments(id,content,createdTime,resolved,author(displayName,photoLink,me),replies(id,content,createdTime,action,author(displayName,me)))';
  const draw=async()=>{let C=[];try{C=(await api(`/files/${f.id}/comments?${qs({fields:CF,pageSize:100,includeDeleted:false})}`)).comments||[]}catch(e){if(e.message==='auth'){d.remove();return}toast('コメントを読めませんでした：'+e.message)}
    d.querySelector('form').innerHTML=`<h3>コメント：${esc(f.name.replace(/\.pspattern$/,''))}</h3>
      <div class="gdcl">${C.length?C.map(c=>`<div class="gdc${c.resolved?' done':''}"><div class="gdch">${c.author&&c.author.photoLink?`<img class="gdav" style="width:24px;height:24px" src="${esc(c.author.photoLink)}" alt="" referrerpolicy="no-referrer">`:''}<b>${esc((c.author||{}).displayName||'')}</b><small>${fmtD(c.createdTime)}${c.resolved?'・✓ 済み':''}</small>
          <span class="gdca">${c.resolved?'':`<button type="button" class="btn" data-rs="${c.id}">済みにする</button>`}${c.author&&c.author.me?`<button type="button" class="btn" data-dc="${c.id}" title="消す">×</button>`:''}</span></div>
        <div class="gdct">${esc(c.content)}</div>${(c.replies||[]).filter(r=>r.content).map(r=>`<div class="gdcr"><b>${esc((r.author||{}).displayName||'')}</b> <small>${fmtD(r.createdTime)}</small><div>${esc(r.content)}</div></div>`).join('')}
        <div class="gdrp"><input placeholder="返信" data-ri="${c.id}"><button type="button" class="btn" data-rp="${c.id}">返信</button></div></div>`).join(''):'<p class="note">まだコメントはありません。</p>'}</div>
      <textarea id="gd-cm" rows="3" placeholder="コメントを書く（共有した人にも見えます）" style="width:100%;box-sizing:border-box"></textarea>
      <div class="btns"><button type="button" class="btn" data-x>閉じる</button><button type="button" class="btn primary" data-post>コメントする</button></div>`};
  const run=async(p,ok)=>{try{await p;ok&&toast(ok);draw()}catch(e){if(e.message!=='auth')toast('できませんでした：'+e.message)}};
  d.addEventListener('click',e=>{const t=e.target,J={'Content-Type':'application/json'};
    if(t.closest('[data-post]')){const v=d.querySelector('#gd-cm').value.trim();if(!v)return;run(api(`/files/${f.id}/comments?fields=id`,{method:'POST',headers:J,body:JSON.stringify({content:v})}),'コメントしました');return}
    let b=t.closest('[data-rp]');if(b){const i=d.querySelector(`[data-ri="${b.dataset.rp}"]`),v=i.value.trim();if(!v)return;run(api(`/files/${f.id}/comments/${b.dataset.rp}/replies?fields=id`,{method:'POST',headers:J,body:JSON.stringify({content:v})}));return}
    b=t.closest('[data-rs]');if(b){run(api(`/files/${f.id}/comments/${b.dataset.rs}/replies?fields=id`,{method:'POST',headers:J,body:JSON.stringify({action:'resolve',content:'済み'})}));return}
    b=t.closest('[data-dc]');if(b){run(api(`/files/${f.id}/comments/${b.dataset.dc}`,{method:'DELETE'}));return}});
  draw()}

/* ---------- 設定 ---------- */
function setupDlg(){const c=cfg(),ok=originOk();
  const web=ok?`<h4 class="gdh4">ブラウザ版（ポップアップでログイン）</h4>
    <div class="gdrow"><label for="gd-cid">ウェブ用 ID</label><input id="gd-cid" style="flex:1" placeholder="空なら下のコード入力式を使います" value="${esc(c.clientId)}"></div>
    <div class="gdrow"><label>この画面のアドレス</label><input readonly style="flex:1" value="${esc(location.origin)}" data-sel="1"></div>
    <p class="note">種類「ウェブ アプリケーション」のクライアント ID を使うときだけ入れます。「承認済みの JavaScript 生成元」に上のアドレスを入れてください。<b>テレビ用の ID をここに入れると「アクセスをブロック」になります。</b></p>`:'';
  const dev=`<h4 class="gdh4">コード入力式（Mac アプリ・iPad で使えます）</h4>
    <p class="note">種類「テレビと入力が限られたデバイス」のクライアントの ID とシークレットを入れます。ログインのときはコードが出るので、スマホかブラウザの google.com/device に入れます。</p>
    <div class="gdrow"><label for="gd-did">クライアント ID</label><input id="gd-did" style="flex:1" placeholder="（最後が .apps.googleusercontent.com）" value="${esc(c.dClientId)}"></div>
    <div class="gdrow"><label for="gd-dsc">シークレット</label><input id="gd-dsc" style="flex:1" placeholder="GOCSPX-…" value="${esc(c.dSecret)}"></div>`;
  const d=dlg('gdsetdlg',`<h3>Google ドライブ連携の設定 <small class="note">v${esc((PS.changes&&PS.changes.done&&PS.changes.done[0]&&PS.changes.done[0].v)||'')}</small></h3>${web}${dev}
  <label class="gdrow" style="cursor:pointer"><input type="checkbox" id="gd-au"${c.auto?' checked':''}><span>自動で保存（型紙を変えると数秒後にドライブへ保存します）</span></label>
  <p class="note">このアプリが触れるのは、このアプリで作ったファイルだけです（drive.file）。ドライブのほかのファイルは見えません。</p>
  <div class="btns"><button type="button" class="btn" data-x>閉じる</button><button type="button" class="btn primary" data-sv>保存してログイン</button></div>`,600);
  const okId=v=>!v||/\.apps\.googleusercontent\.com$/.test(v);
  d.querySelector('[data-sv]').addEventListener('click',()=>{const auto=d.querySelector('#gd-au').checked,w=d.querySelector('#gd-cid'),cid=w?w.value.trim():c.clientId,
      did=d.querySelector('#gd-did').value.trim(),sc=d.querySelector('#gd-dsc').value.trim();
    if(!okId(cid)||!okId(did)){toast('クライアント ID は「….apps.googleusercontent.com」で終わる文字です');return}
    if(cid&&did&&cid===did){toast('ウェブ用 ID の欄にテレビ用の ID が入っています。ウェブ用の欄は空にしてください');return}
    setCfg({clientId:cid,dClientId:did,dSecret:sc,auto});d.remove();rerender();
    if(devMode()){if(did&&sc)signIn(active()&&!hasAuth()?active():'');return}
    if(!cid)return;
    if(window.google&&google.accounts&&google.accounts.oauth2)signIn(active()&&!hasAuth()?active():'');else loadGSI().then(()=>{toast('準備ができました。ホームの「Google でログイン」を押してください');rerender()}).catch(e=>toast(e.message))})}

/* ---------- 見た目 ---------- */
const css=document.createElement('style');css.textContent=`
.gdsec{margin:0 0 22px}.gdsec h3{display:flex;align-items:center;gap:8px}.gdh{margin-left:auto;display:flex;gap:6px}.gdh .btn{font-size:12px;padding:4px 10px}
#gdacct{position:sticky;right:0;z-index:2;flex:none;margin-left:auto;width:30px;height:30px;padding:0;border:0;border-radius:50%;background:inherit;color:inherit;cursor:pointer;display:flex;align-items:center;justify-content:center}
/* 上のバーが横に長いとき、下を通るボタンが丸の横からのぞかないように敷く */#gdacct::before{content:'';position:absolute;inset:-6px -8px -6px -6px;background:inherit;z-index:-1}
#gdacct:hover .gdav,#gdacct[aria-expanded=true] .gdav{box-shadow:0 0 0 2px var(--acc,#2f7bff)}#gdacct i{position:absolute;right:0;bottom:0;width:9px;height:9px;border-radius:50%;background:#e0a000;border:1.5px solid var(--pane)}
.gdmenu{position:fixed;z-index:300;width:270px;max-width:calc(100vw - 16px);max-height:70vh;overflow:auto;padding:5px;border:1px solid var(--line);border-radius:8px;background:var(--pane);color:var(--ink);box-shadow:0 8px 28px rgba(0,0,0,.28)}
.gdmenu hr{border:0;border-top:1px solid var(--line);margin:5px 4px}.gdmi{display:flex;align-items:center;gap:10px;width:100%;min-height:42px;padding:6px 8px;border:0;border-radius:6px;background:none;color:inherit;font:inherit;font-size:13px;text-align:left;cursor:pointer}.gdmi:hover,.gdmi:focus-visible{background:var(--pane2);outline:none}
.gdmi>span:not(.gdav){display:flex;flex-direction:column;min-width:0;flex:1}.gdmi b{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.gdmi small{opacity:.65;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.gdmi i{font-style:normal;font-size:12px;flex:none}
.gdav{border-radius:50%;object-fit:cover;flex:none}.gdav0{display:inline-flex;align-items:center;justify-content:center;background:var(--line);color:inherit;font-weight:600}
.gdtab{width:100%;border-collapse:collapse;font-size:13px}.gdtab th{text-align:left;font-weight:500;opacity:.6;padding:6px 8px;border-bottom:1px solid var(--line)}
.gdtab td{padding:7px 8px;border-bottom:1px solid var(--line);vertical-align:middle}.gdtab tr.cur td{background:rgba(47,123,255,.07)}
.gdno{font-variant-numeric:tabular-nums;width:42px;opacity:.75}.gdmt{font-size:12px;opacity:.7;white-space:nowrap}
.gdnm{background:none;border:0;color:inherit;font:inherit;font-weight:600;cursor:pointer;padding:0;text-align:left}.gdnm:hover{text-decoration:underline}
.gdpub{font:inherit;font-size:12px;border:1px solid var(--line);border-radius:999px;padding:2px 10px;background:none;color:inherit;cursor:pointer}.gdpub.on{background:#1f9d55;border-color:#1f9d55;color:#fff}
.gdsh{display:block;font-size:11px;opacity:.6;margin-top:2px}
.gdbt{white-space:nowrap;text-align:right}.gdbt .btn{font-size:12px;padding:3px 8px;margin-left:4px}
.gdwarn{background:rgba(255,170,0,.12);border:1px solid rgba(255,170,0,.45);border-radius:8px;padding:8px 12px;margin:8px 0;display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:13px}
.gdcf{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.gdst{margin-left:6px}
.gdpill{position:fixed;left:calc(10px + env(safe-area-inset-left));bottom:calc(8px + env(safe-area-inset-bottom));z-index:40;font:12px system-ui,sans-serif;padding:4px 10px;border-radius:999px;border:1px solid var(--line,#ccc);background:var(--pane,#fff);color:inherit;opacity:.85;cursor:pointer}
.gdpill.warn{border-color:#e0a000;color:#b07800}
.gdrow{display:flex;align-items:center;gap:8px;margin:6px 0}.gdrow>label[for],.gdrow>label:not([style]){width:96px;flex:none;opacity:.65;font-size:12px}.gdrow input{min-width:0}
.gdh4{margin:14px 0 4px;font-size:13px}
.gddev{line-height:1.8;padding-left:20px;margin:6px 0}.gddevrow{display:flex;align-items:center;gap:18px;margin:10px 0}.gdcode{font:600 30px ui-monospace,Menlo,monospace;letter-spacing:.12em;padding:10px 16px;border:1px solid var(--line);border-radius:10px;user-select:all}.gdqr svg{width:120px;height:120px;background:#fff;padding:4px;border-radius:6px}
.gdpl{display:flex;flex-direction:column;gap:6px;margin:10px 0}.gdpi{display:flex;align-items:center;gap:10px}.gdpi span:first-child{flex:1;display:flex;flex-direction:column}.gdpi small{opacity:.6}
.gdcl{max-height:46vh;overflow:auto;display:flex;flex-direction:column;gap:10px;margin:6px 0 10px}
.gdc{border-left:3px solid var(--acc,#2f7bff);padding:4px 10px}.gdc.done{opacity:.6;border-left-color:var(--line)}
.gdch{display:flex;align-items:center;gap:8px}.gdch small{opacity:.6}.gdca{margin-left:auto;display:flex;gap:4px}.gdca .btn{font-size:11px;padding:2px 8px}
.gdct{white-space:pre-wrap;margin:4px 0}.gdcr{margin:4px 0 4px 14px;font-size:12px}.gdcr small{opacity:.6}
.gdrp{display:flex;gap:6px;margin-top:4px}.gdrp input{flex:1}.gdrp .btn{font-size:11px;padding:2px 8px}
@media (max-width:760px){.gdbt .btn{margin:2px}.gdtab th:nth-child(3),.gdtab td:nth-child(3){display:none}}`;
document.head.appendChild(css);

/* ドライブの一覧の型紙を、開かずにこの端末の一覧へ入れて id を返す（名前の変更・複製で使う） */
async function ensureLocal(f){const id=(f.appProperties||{}).psId;if(id&&GD.conflict[id]){toast('先に、どちらの版を使うか選んでください');return null}if(id&&recent(id))return id;
  const o=await download(f);o.t=Date.parse(f.modifiedTime)||Date.now();const r=putRecent(o);setLink(o.id,{f:f.id,mod:f.modifiedTime,lt:r.t,h:hash(textOf(r))});return o.id}
PS.gdrive={ensureLocal,signIn,signOut,switchTo,refresh,pushOne,openFromDrive,setupDlg,shareDlg,commentDlg,accounts,active,_GD:GD,_cfg:cfg};
})();
