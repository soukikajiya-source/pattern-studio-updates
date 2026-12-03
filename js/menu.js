/* イラレと同じ並びのメニューバー（ファイル・編集・オブジェクト・選択・表示・ウィンドウ・ヘルプ）と、2D の下のズーム表示 */
(()=>{
const $=s=>document.querySelector(s);
const K=(key,o)=>()=>{const ae=document.activeElement;if(ae&&/INPUT|TEXTAREA|SELECT/.test(ae.tagName))ae.blur();document.body.dispatchEvent(new KeyboardEvent('keydown',Object.assign({key,code:/^[a-z]$/.test(key)?'Key'+key.toUpperCase():/^[0-9]$/.test(key)?'Digit'+key:'',bubbles:true,cancelable:true},o||{})))};
const M=k=>K(k,{metaKey:true,ctrlKey:false}),MS=k=>K(k,{metaKey:true,shiftKey:true}),MA=k=>K(k,{metaKey:true,altKey:true});
const click=sel=>()=>{let b=null;for(const q of sel.split('|')){b=q.startsWith('txt:')?[...document.querySelectorAll('header.top button,header.top a')].find(x=>x.textContent.trim().startsWith(q.slice(4))):$(q);if(b)break}if(b)b.click()};
const ps=()=>window.__ps,app=()=>ps()&&ps().app;
const tool=t=>()=>{const a=app();if(a&&a.setTool)a.setTool(t)};
const run=c=>()=>{const a=app();if(a&&a.run)try{a.run(c)}catch(e){}};
const act=a=>()=>{const b=document.createElement('button');b.dataset.a=a;b.hidden=true;const p=$('#panel');if(p){p.appendChild(b);b.click();b.remove()}};
const MENUS=[
 ['ファイル',[['新規（ひな形から）…',()=>{location.hash='#home'}],['ライブラリを開く…',click('#libBtn')],0,['書き出し…',click('txt:書き出し|#export')],['SVG をコピー',click('txt:SVGをコピー')],0,['イラレ連携…',click('txt:イラレ連携')],['履歴',click('txt:履歴')]]],
 ['編集',[['取り消し','⌘Z',M('z')],['やり直し','⌘⇧Z',MS('z')],0,['コピー','⌘C',M('c')],['ペースト','⌘V',M('v')],['複製（変形の繰り返し）','⌘D',M('d')],['消去','Delete',K('Delete')],0,['環境設定…',()=>{location.hash='#settings'}],['キーボードショートカット…',()=>{location.hash='#settings'}]]],
 ['オブジェクト',[['変形の繰り返し','⌘D',M('d')],0,['重ね順：最前面へ','⌘⇧]',MS(']')],['重ね順：前面へ','⌘]',M(']')],['重ね順：背面へ','⌘[',M('[')],['重ね順：最背面へ','⌘⇧[',MS('[')],0,['グループ','⌘G',M('g')],['グループ解除','⌘⇧G',MS('g')],0,['ロック','⌘2',M('2')],['すべてをロック解除','⌘⌥2',MA('2')],['隠す','⌘3',M('3')],['すべてを表示','⌘⌥3',MA('3')],0,['パス：連結','⌘J',M('j')],['パス：平均','⌘⌥J',MA('j')],['パス：パスのオフセット…',()=>{const a=app(),P=a&&a.st.pieces.find(q=>q.id===a.sel.p);if(!P){ps().toast('パーツを選んでください');return}a.askNum('オフセットの距離（外側が＋、内側が−）',1,'cm').then(v=>{if(v)a.offsetPiece(P,v)})}],0,['パスファインダー：合体',act('pf-union')],['パスファインダー：前面で型抜き',act('pf-minus')],['パスファインダー：交差',act('pf-intersect')],['パスファインダー：中マド',act('pf-exclude')],['パスファインダー：分割',act('pf-divide')],['パスファインダー：刈り込み',act('pf-trim')],['パスファインダー：合流',act('pf-merge')],['パスファインダー：切り抜き',act('pf-crop')],['パスファインダー：アウトライン',act('pf-outline')],['パスファインダー：背面オブジェクトで型抜き',act('pf-minusBack')]]],
 ['選択',[['すべてを選択','⌘A',()=>{const a=app();const L=a.st.pieces.filter(P=>!P.hidden&&!P.locked).map(P=>P.id);if(L.length)a.select({type:'piece',p:L[0],multi:L.slice(1)})}],['選択を解除','⌘⇧A',()=>app().select({type:null})],0,['なげなわツール','Q',tool('lasso')],['ダイレクト選択ツール','A',tool('direct')]]],
 ['表示',[['アウトライン／プレビュー','⌘Y',M('y')],0,['ズームイン','⌘+',M('=')],['ズームアウト','⌘-',M('-')],['全体を表示','⌘0',M('0')],0,['境界線を隠す／表示','⌘H',M('h')],['バウンディングボックスを隠す／表示','⌘⇧B',MS('b')],['定規','⌘R',M('r')],['ガイドを隠す／表示','⌘;',M(';')],['グリッド',()=>{const a=app();if(!a)return;a.opt.grid=a.opt.grid===false;ps().store.set('opt',a.opt);PS.editor.render()}],0,['スマートガイド',()=>{const a=app();if(!a)return;a.opt.smart=a.opt.smart===false;ps().store.set('opt',a.opt);ps().toast(a.opt.smart===false?'スマートガイド オフ':'スマートガイド オン')}],['ポイントにスナップ',()=>{const a=app();if(!a)return;a.opt.snap_pt=a.opt.snap_pt===false;ps().store.set('opt',a.opt);ps().toast(a.opt.snap_pt===false?'ポイントにスナップ オフ':'ポイントにスナップ オン')}]]],
 ['ウィンドウ',[['プロパティ',()=>{const b=document.querySelector('#dtabs [data-t=panel]');b&&b.click()}],['レイヤー',()=>{const b=document.querySelector('#dtabs [data-t=layers]');b&&b.click()}],['縫製',()=>{const b=document.querySelector('#dtabs [data-t=seams]');b&&b.click()}],['履歴',()=>{const b=document.querySelector('#dtabs [data-t=hist]');b&&b.click()}],0,['アバター編集',()=>{location.hash='#avatar'}],['型紙・3D',()=>{location.hash='#work'}]]],
 ['ヘルプ',[['更新内容',()=>{const b=document.querySelector('#dtabs [data-t=changes]');b&&b.click()}],['ショートカット一覧',()=>{location.hash='#settings'}]]]];
const hb=k=>()=>{const b=document.querySelector(`#home [data-h="${k}"]`);b&&b.click()};
/* ホーム画面ではファイルとヘルプだけ（編集用のメニューは編集画面だけに出す） */
const HOME_MENUS=[['ファイル',[['新規作成（白紙から）',()=>{const b=document.querySelector('#home [data-new="empty"],#home [data-preset="empty"]');if(b)b.click();else app().newFrom&&app().newFrom('empty')}],['ファイルを開く…',hb('open')],['続きから編集',hb('cont')],0,['服のライブラリ',hb('lib')]]],
 ['ヘルプ',[['更新内容',()=>{location.hash='#work';setTimeout(()=>{const b=document.querySelector('#dtabs [data-t=changes]');b&&b.click()},50)}],['ショートカット一覧',()=>{location.hash='#settings'}]]]];
const isHome=()=>document.body.classList.contains('isHome');let curM=MENUS;
function syncMenus(){const nav=$('#mbar');if(!nav)return;const L=isHome()?HOME_MENUS:MENUS;if(L===curM&&nav.children.length===L.length)return;curM=L;document.querySelector('.mdrop')?.remove();nav.innerHTML=L.map(([n],i)=>`<button class="mb" data-mi="${i}">${n}</button>`).join('')}
window.addEventListener('hashchange',()=>setTimeout(syncMenus,0));
function build(){const top=$('header.top');if(!top||$('#mbar'))return;const nav=document.createElement('nav');nav.id='mbar';nav.className='mbar';nav.setAttribute('aria-label','メニュー');
  nav.innerHTML=MENUS.map(([n],i)=>`<button class="mb" data-mi="${i}">${n}</button>`).join('');const brand=$('#brand');brand?brand.after(nav):top.prepend(nav);
  let open=null;const close=()=>{document.querySelector('.mdrop')?.remove();nav.querySelectorAll('.mb.on').forEach(b=>b.classList.remove('on'));open=null};
  const show=b=>{close();const i=+b.dataset.mi,items=curM[i][1];const d=document.createElement('div');d.className='mdrop';d.innerHTML=items.map((x,k)=>x?`<button data-k="${k}"><span>${x[0]}</span>${typeof x[1]==='string'?`<kbd>${x[1]}</kbd>`:''}</button>`:'<hr>').join('');document.body.appendChild(d);const r=b.getBoundingClientRect();d.style.left=r.left+'px';d.style.top=(r.bottom+2)+'px';b.classList.add('on');open=i;
    d.onclick=e=>{const t=e.target.closest('[data-k]');if(!t)return;const x=items[+t.dataset.k];close();const f=typeof x[1]==='function'?x[1]:x[2];setTimeout(()=>f&&f(),0)}};
  nav.addEventListener('click',e=>{const b=e.target.closest('.mb');if(!b)return;if(open===+b.dataset.mi){close();return}show(b)});
  nav.addEventListener('mouseover',e=>{const b=e.target.closest('.mb');if(b&&open!=null&&open!==+b.dataset.mi)show(b)});
  document.addEventListener('pointerdown',e=>{if(open==null)return;if(e.target.closest('.mdrop')||e.target.closest('#mbar'))return;close()},true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&open!=null)close()})}
/* 2D の左下：ズーム率（イラレのステータスバー） */
function zoomBar(){const cv=$('#cv');if(!cv||$('#zbar'))return;const z=document.createElement('div');z.id='zbar';z.className='zbar';z.innerHTML='<input id="zpct" aria-label="ズーム率" value="100%"><button class="zb" data-z="-" title="ズームアウト">−</button><button class="zb" data-z="+" title="ズームイン">＋</button><button class="zb" data-z="fit" title="全体を表示">全体</button>';cv.appendChild(z);
  const E=()=>PS.editor,svg=$('#svg'),pct=()=>{const e=E();if(!e||!e.view||!svg.clientWidth)return 100;return svg.clientWidth/e.view.w/(96/2.54)*100};
  const upd=()=>{const i=$('#zpct');if(i&&document.activeElement!==i)i.value=Math.round(pct())+'%'};setInterval(upd,400);
  z.addEventListener('click',e=>{const b=e.target.closest('[data-z]');if(!b)return;const ed=E();if(b.dataset.z==='fit'){ed.fit();ed.render()}else ed.zoom(b.dataset.z==='+'?1/1.25:1.25);upd()});
  $('#zpct').addEventListener('keydown',e=>{if(e.key!=='Enter')return;e.preventDefault();const v=parseFloat(e.target.value);if(v>0){const ed=E();ed.zoom(pct()/v)}e.target.blur();upd()})}
const init=()=>{build();zoomBar();syncMenus()};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(init,50));else setTimeout(init,50);
})();
