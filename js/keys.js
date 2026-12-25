/* キーボードショートカットの設定（イラレの「キーボードショートカット」と同じ）
   ツール・メニューの項目・そのほかの操作に、好きなキーを割り当てられる（⇧ ⌘ ⌥ ⌃ との組み合わせもOK）。
   設定は app.opt.keys に保存（このパソコンの中だけ）。値が '' のときは「キーなし」。
   しくみ：押したキーが自分で割り当てたキーなら、その操作を実行（ツール・メニューは直接、そのほかは元のキーを押したことにする）。
   元のキーは、ほかに使っていなければ効かなくする。 */
(()=>{
const ps=()=>window.__ps,app=()=>ps()&&ps().app;
const isMac=/Mac|iP(hone|ad|od)/.test(navigator.platform||navigator.userAgent||'');
const MODS='⌃⌥⇧⌘';
const CODE={Space:'Space',Tab:'Tab',Enter:'Enter',NumpadEnter:'Enter',Backspace:'⌫',Delete:'⌦',Escape:'Esc',ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',BracketLeft:'[',BracketRight:']',Semicolon:';',Quote:"'",Comma:',',Period:'.',Slash:'/',Backslash:'\\',Minus:'-',Equal:'=',Backquote:'`',IntlYen:'¥',IntlRo:'_',Home:'Home',End:'End',PageUp:'PageUp',PageDown:'PageDown',NumpadAdd:'Num+',NumpadSubtract:'Num-',NumpadMultiply:'Num*',NumpadDivide:'Num/',NumpadDecimal:'Num.'};
const keyName=e=>{const c=e.code||'';if(/^Key[A-Z]$/.test(c))return c[3];if(/^Digit\d$/.test(c))return c[5];if(/^Numpad\d$/.test(c))return'Num'+c[6];if(/^F\d{1,2}$/.test(c))return c;if(CODE[c])return CODE[c];const k=e.key||'';return k.length===1?k.toUpperCase():k};
const comboOf=e=>{const m=(isMac&&e.ctrlKey?'⌃':'')+(e.altKey?'⌥':'')+(e.shiftKey?'⇧':'')+(e.metaKey||(!isMac&&e.ctrlKey)?'⌘':'');return m+keyName(e)};
const isModKey=e=>['Shift','Meta','Alt','Control','CapsLock','OS','Fn','AltGraph'].includes(e.key);
/* 「⌘⇧Z」「Delete」「~」などの書き方を、そろえた形（⌃⌥⇧⌘の順＋キー）にする */
const ALIAS={'+':['','='],'"':['',"'"],Delete:['','⌦'],Del:['','⌦'],'~':['⇧','`'],'?':['⇧','/'],'<':['⇧',','],'>':['⇧','.'],'_':['⇧','-'],':':['⇧',';'],'{':['⇧','['],'}':['⇧',']'],'|':['⇧','\\'],' ':['','Space']};
const norm=s=>{if(!s)return'';s=String(s);let i=0,m='';while(i<s.length&&MODS.includes(s[i]))m+=s[i++];let k=s.slice(i);if(ALIAS[k]){m+=ALIAS[k][0];k=ALIAS[k][1]}if(k.length===1)k=k.toUpperCase();return [...MODS].filter(c=>m.includes(c)).join('')+k};
/* そろえた形から、ブラウザのキーイベントを作るための key / code */
const SYN={Space:[' ','Space'],Tab:['Tab','Tab'],Enter:['Enter','Enter'],'⌫':['Backspace','Backspace'],'⌦':['Delete','Delete'],Esc:['Escape','Escape'],'↑':['ArrowUp','ArrowUp'],'↓':['ArrowDown','ArrowDown'],'←':['ArrowLeft','ArrowLeft'],'→':['ArrowRight','ArrowRight'],'[':['[','BracketLeft'],']':[']','BracketRight'],';':[';','Semicolon'],"'":["'",'Quote'],',':[',','Comma'],'.':['.','Period'],'/':['/','Slash'],'\\':['\\','Backslash'],'-':['-','Minus'],'=':['=','Equal'],'`':['`','Backquote']};
const SHIFTED={'[':'{',']':'}',';':':',"'":'"',',':'<','.':'>','/':'?','\\':'|','-':'_','=':'+','`':'~','1':'!','2':'@','3':'#','4':'$','5':'%','6':'^','7':'&','8':'*','9':'(','0':')'};
const evInit=c=>{let i=0,m='';while(i<c.length&&MODS.includes(c[i]))m+=c[i++];const k=c.slice(i),sh=m.includes('⇧');let key=k,code='';
  if(/^[A-Z]$/.test(k)){key=sh?k:k.toLowerCase();code='Key'+k}else if(/^\d$/.test(k)){key=sh?SHIFTED[k]:k;code='Digit'+k}else if(/^Num\d$/.test(k)){key=k[3];code='Numpad'+k[3]}else if(/^F\d{1,2}$/.test(k)){key=k;code=k}else if(SYN[k]){[key,code]=SYN[k];if(sh&&SHIFTED[key])key=SHIFTED[key]}
  return{key,code,ctrlKey:m.includes('⌃')||(!isMac&&m.includes('⌘')),altKey:m.includes('⌥'),shiftKey:sh,metaKey:isMac&&m.includes('⌘'),bubbles:true,cancelable:true}};
/* 画面に出すときの書き方 */
const disp=c=>c?c.replace(/Space$/,'Space'):'';

/* ---- メニュー以外の操作（キーでしか呼べないもの） ---- */
const XTRA=[
 ['x:space','シミュレーション再生／停止（2Dでは押したままドラッグで画面の移動）','Space'],
 ['x:fit','全体を表示（2D）','F'],
 ['x:cmdline','コマンドラインに入力','/'],
 ['x:guideMk','ガイドを作成','⌘5'],['x:guideRel','ガイドを解除','⌥⌘5'],
 ['x:docSetup','ドキュメント設定','⌥⌘P'],
 ['x:indiv','個別に変形','⌥⇧⌘D'],
 ['x:newLy','新規レイヤー','⌘L'],['x:newLyO','新規レイヤー（オプションを出す）','⌥⌘L'],
 ['x:only3','3Dだけ表示','⌃⌘1'],['x:only2','2Dだけ表示','⌃⌘2'],['x:both','2Dと3Dを並べる','⌃⌘3'],
 ['x:txUp','文字を大きく（文字を選んでいるとき）','⇧⌘.'],['x:txDn','文字を小さく（文字を選んでいるとき）','⇧⌘,'],
 ['x:arrDots','配置点の表示／非表示（3Dの配置点ツール）','⇧A'],
 ...[['2','正面'],['8','背面'],['4','右側面'],['6','左側面'],['5','上'],['0','下'],['1','右ななめ前'],['3','左ななめ前'],['9','右ななめ後ろ'],['7','左ななめ後ろ']].map(([k,n])=>['x:view'+k,'3Dの視点：'+n,k]),
 ['x:fsToggle','塗りと線：どちらを編集するか切り替え','',()=>app().fsToggle&&app().fsToggle()],
 ['x:fsSwap','塗りと線を入れ替え','',()=>app().fsSwap&&app().fsSwap()],
 ['x:fsDef','初期設定の塗りと線','',()=>app().fsDefault&&app().fsDefault()],
];
/* 全部の項目：{id, label, group, def（そろえた形）, scope: '2'|'3'|'c', run?, menu?} */
let ALL=null;
const build=()=>{const a=app();if(!a||!a.keyTools)return null;const {TL,TL3,DEFK}=a.keyTools(),L=[];
  for(const t of TL)L.push({id:'2:'+t[0],label:t[1],group:'2Dツール',def:norm(DEFK['2:'+t[0]]),scope:'2',tool:t[0]});
  for(const t of TL3)L.push({id:'3:'+t[0],label:t[1],group:'3Dツール',def:norm(DEFK['3:'+t[0]]),scope:'3',tool:t[0]});
  const seen=new Set();
  for(const [mn,sub,x] of (PS.menuFlat?PS.menuFlat():[])){const d=typeof x[1]==='string'?x[1]:'',f=typeof x[1]==='function'?x[1]:x[2];if(!f)continue;if(/^[A-Z]$/.test(d))continue;/* 「なげなわツール Q」などはツールの方で変える */
    const id='m:'+mn+'/'+(sub?sub+'/':'')+x[0];if(seen.has(id))continue;seen.add(id);L.push({id,label:x[0],group:'メニュー：'+mn+(sub?' ▶ '+sub.replace(/\//g,' ▶ '):''),def:norm(d),raw:d,scope:'c',run:f,menu:1})}
  for(const [id,label,d,f] of XTRA)if(!d||!L.some(y=>y.menu&&y.def===norm(d)))L.push({id,label,group:'そのほかの操作',def:norm(d),raw:d,scope:'c',run:f});
  /* 消去は delete（⌫）でも ⌦ でも */const del=L.find(x=>x.id==='m:編集/消去');if(del)del.def2='⌦';
  return L};
const all=()=>ALL||(ALL=build())||[];
const K=()=>{const a=app();return(a&&a.opt&&a.opt.keys)||{}};
const user=x=>Object.prototype.hasOwnProperty.call(K(),x.id);
const eff=x=>{const k=K();return user(x)?norm(k[x.id]):x.def};
/* 同じキーでぶつかるか（2Dツールと3Dツールは別の画面なので同じキーでもよい） */
const clashes=(x,y)=>x!==y&&(x.scope===y.scope||x.scope==='c'||y.scope==='c');
let MAP=null,BLOCK=null;
/* ⌫／⌦ だけのキーは、いつでも「選んだ物を消す」（イラレと同じ）。ほかへ割り当てたり外したりできない。前に割り当ててあった分は元に戻す */const DEL=c=>c==='⌫'||c==='⌦',DELID='m:編集/消去';
const freeDel=()=>{const k=K();if(k[DELID]==='')delete k[DELID];for(const id of Object.keys(k))if(DEL(norm(k[id])))delete k[id]};
const rebuild=()=>{freeDel();MAP=new Map();BLOCK=new Set();for(const x of all()){const c=eff(x);if(c){if(!MAP.has(c))MAP.set(c,[]);MAP.get(c).push(x)}}
  for(const x of all())if(user(x)){for(const d of [x.def,x.def2])if(d&&!MAP.has(d))BLOCK.add(d)}};
const typing=t=>t&&t.matches&&t.matches('textarea,select,[contenteditable],[contenteditable] *,input:not([type]),input[type=text],input[type=number],input[type=search],input[type=email],input[type=password],input[type=url],input[type=tel]');

/* ---- キーの記録（設定画面のボタンを押した後） ---- */
let REC=null;
const recStop=()=>{if(!REC)return;const b=REC.btn;REC=null;if(b&&b.isConnected){b.classList.remove('rec');draw()}};
const setKey=(id,c)=>{const a=app();if(!a)return;const x=all().find(y=>y.id===id);if(!x)return;const k=a.opt.keys||(a.opt.keys={});
  let moved=[];if(c){for(const y of all())if(clashes(x,y)&&eff(y)===c){moved.push(y);k[y.id]=''}}
  if(c===x.def)delete k[id];else k[id]=c;
  for(const y of moved)if(y.def===''&&k[y.id]==='')delete k[y.id];
  save();if(moved.length)ps().toast(`「${disp(c)}」を「${moved.map(y=>y.label).join('」「')}」から外して、「${x.label}」に割り当てました`)};
const save=()=>{const a=app();ps().store.set('opt',a.opt);ps().store.set('keys',a.opt.keys||{});/* 保存できたか読み直して確かめる */try{const chk=JSON.parse(localStorage.getItem('ps2.opt')||'{}');if(JSON.stringify(chk.keys||{})!==JSON.stringify(a.opt.keys||{}))ps().toast('ショートカットを保存できませんでした');else ps().toast('ショートカットを保存しました')}catch(e){}rebuild();a.keysChanged&&a.keysChanged();draw()};
addEventListener('keydown',e=>{
  if(REC){if(!e.isTrusted)return;e.preventDefault();e.stopImmediatePropagation();
    if(isModKey(e)){REC.btn.textContent=(comboOf(e).replace(/[^⌃⌥⇧⌘]/g,'')||'')+'…';return}
    if(e.key==='Escape'&&!e.shiftKey&&!e.metaKey&&!e.ctrlKey&&!e.altKey){recStop();return}
    const id=REC.id,c0=comboOf(e);REC=null;/* 記録中の delete は「キーなし」にする（消去だけは初期のキーに戻す） */setKey(id,!DEL(c0)?c0:id===DELID?(all().find(y=>y.id===id)||{}).def||'':'');return}
  if(!e.isTrusted||e.isComposing||isModKey(e))return;
  if(typing(e.target))return;if(document.body.classList.contains('isHome'))return;
  const a=app();if(!a||!a.keyTools)return;if(!MAP)rebuild();
  const c=comboOf(e);if(DEL(c))return;const L=MAP.get(c);
  if(L){const U=L.filter(user);if(!U.length)return;/* 初期のキーのままなら、いつもどおり */
    const cmd=U.find(x=>x.scope==='c');
    if(!cmd){const ok=a.keyTool&&a.keyTool(U.filter(x=>x.scope==='2').map(x=>x.tool),U.filter(x=>x.scope==='3').map(x=>x.tool),e);if(ok){e.preventDefault();e.stopImmediatePropagation()}return}
    e.preventDefault();e.stopImmediatePropagation();
    if(cmd.run){if(cmd.menu&&e.repeat&&!/ズーム/.test(cmd.label))return;try{cmd.run()}catch(err){console.warn(err)}return}
    if(cmd.def){const init=evInit(cmd.def);init.repeat=e.repeat;const tg=e.target&&e.target.dispatchEvent?e.target:document.body;UP.set(e.code,{tg,init});tg.dispatchEvent(new KeyboardEvent('keydown',init))}
    return}
  if(BLOCK.has(c)){e.preventDefault();e.stopImmediatePropagation()}},true);
/* 置き換えたキーを離したら、元のキーも離したことにする（Space の画面移動・ツールの一時切り替え用） */
const UP=new Map();
addEventListener('keyup',e=>{if(!e.isTrusted)return;const u=UP.get(e.code);if(!u)return;UP.delete(e.code);u.tg.dispatchEvent(new KeyboardEvent('keyup',{...u.init,repeat:false}))},true);
addEventListener('pointerdown',e=>{if(REC&&!e.target.closest('[data-krec]'))recStop()},true);

/* ---- 設定画面 ---- */
let box=null,q='';const open=new Set(['2Dツール']);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function draw(){if(!box||!box.isConnected)return;if(!MAP)rebuild();const L=all(),nq=q.trim().toLowerCase(),G=[];
  for(const x of L){if(nq&&!(x.label.toLowerCase().includes(nq)||disp(eff(x)).toLowerCase().includes(nq)||x.group.toLowerCase().includes(nq)))continue;let g=G.find(y=>y[0]===x.group);if(!g)G.push(g=[x.group,[]]);g[1].push(x)}
  const row=x=>{const c=eff(x),dup=c&&(MAP.get(c)||[]).some(y=>clashes(x,y));return`<div class="krow${user(x)?' kchg':''}${dup?' kdup':''}"><span class="kl">${esc(x.label)}</span><button type="button" class="kbtn" data-krec="${esc(x.id)}" title="押してから、割り当てたいキーを押す">${c?esc(disp(c)):'<i>なし</i>'}</button><button type="button" class="kmini" data-kclr="${esc(x.id)}" title="キーなしにする"${c?'':' disabled'}>×</button><button type="button" class="kmini" data-kdef="${esc(x.id)}" title="初期のキー（${esc(disp(x.def)||'なし')}）に戻す"${user(x)?'':' disabled'}>↺</button></div>`};
  const n=Object.keys(K()).length;
  box.querySelector('.klist').innerHTML=G.length?G.map(([g,xs])=>`<details data-kg="${esc(g)}"${nq||open.has(g)?' open':''}><summary>${esc(g)} <small>${xs.length}</small></summary>${xs.map(row).join('')}</details>`).join(''):'<p class="note">見つかりません</p>';
  const r=box.querySelector('[data-kresetall]');if(r)r.disabled=!n;const cn=box.querySelector('.kcount');if(cn)cn.textContent=n?`変更したキー：${n}個`:''}
const html=()=>`<div class="kset"><h3>キーボードショートカット</h3><p class="note">キーのボタンを押してから、割り当てたいキーを押します（⇧ ⌘ ⌥ ⌃ との組み合わせもOK）。Esc でやめる・× か delete でキーなし・↺ で初期のキーに戻す。ほかで使っているキーを割り当てると、そちらからは外れます（2Dツールと3Dツールは別の画面なので同じキーを使えます）。⌘Q・⌘W などブラウザが使うキーは割り当てられないことがあります。</p><div class="ktop"><input type="search" class="kfind" placeholder="探す（例：ペン、縫製、⌘J）" spellcheck="false"><span class="kcount note"></span></div><div class="klist"></div><div class="btns"><button type="button" class="btn" data-kresetall>すべて初期設定に戻す</button></div></div>`;
const mount=el=>{box=el;if(!box)return;ALL=null;rebuild();
  const f=box.querySelector('.kfind');f.value=q;f.addEventListener('input',()=>{q=f.value;draw()});
  box.addEventListener('toggle',e=>{const d=e.target.closest&&e.target.closest('details[data-kg]');if(d&&!q.trim())d.open?open.add(d.dataset.kg):open.delete(d.dataset.kg)},true);
  box.addEventListener('click',e=>{const a=app();if(!a)return;const r=e.target.closest('[data-krec]');
    if(r){if(REC&&REC.id===r.dataset.krec){recStop();return}recStop();REC={id:r.dataset.krec,btn:r};r.classList.add('rec');r.textContent='キーを押す…';return}
    const cl=e.target.closest('[data-kclr]');if(cl){const k=a.opt.keys||(a.opt.keys={});const x=all().find(y=>y.id===cl.dataset.kclr);if(x){if(x.def==='')delete k[x.id];else k[x.id]=''}save();return}
    const df=e.target.closest('[data-kdef]');if(df){const k=a.opt.keys||(a.opt.keys={}),x=all().find(y=>y.id===df.dataset.kdef);delete k[df.dataset.kdef];
      /* 初期のキーをほかで使っていたら、そちらから外す */if(x&&x.def){for(const y of all())if(clashes(x,y)&&user(y)&&norm(k[y.id])===x.def){if(y.def==='')delete k[y.id];else k[y.id]=''}}
      save();return}
    if(e.target.closest('[data-kresetall]')){a.opt.keys={};save();ps().toast('ショートカットをすべて初期設定に戻しました');return}});
  draw()};
/* メニュー・コマンド検索に出すキー */
const menuKey=(mn,x,sub)=>{const d=typeof x[1]==='string'?x[1]:'';if(/^[A-Z]$/.test(d)){const a=app(),t=a&&a.keyTools&&a.keyTools().TL.find(t=>t[1]&&x[0].startsWith(t[1]));return t?t[2]:d}
  const y=all().find(z=>z.id==='m:'+mn+'/'+(sub?sub+'/':'')+x[0]);if(!y)return d;const c=eff(y);return c===y.def?d:disp(c)};
const keyOf=id=>{const x=all().find(y=>y.id===id);return x?disp(eff(x)):''};
/* キーの書き方を Mac 式にそろえる（⌃⌥⇧⌘ の順・delete は ⌫）。キーでない文字（「ダブルクリック」など）はそのまま */
const pretty=s=>{if(!s)return'';s=String(s).replace(/−/g,'-');const m=/^([⌃⌥⇧⌘]*)(.+)$/.exec(s);if(!m)return s;const k=m[2];if(!/^([A-Za-z0-9]|F\d{1,2}|[\[\];'",.\/\\`=+\-~]|Delete|Del|Backspace|⌫|⌦|Tab|Space|Esc|Enter|Return|[↑↓←→]|Num.)$/.test(k))return s;let n=norm(s.replace(/(Backspace|Delete|Del)$/,'⌫'));if(k==='+')n=n.replace(/=$/,'+');return n};
PS.keys={html,mount,menuKey,keyOf,norm,comboOf,pretty,reset:()=>{ALL=null;MAP=null}};
})();
