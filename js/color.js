/* カラーピッカー（イラレと同じ考え方）：色相の帯と彩度・明度の四角、HSB・RGB・CMYK・# の欄、スポイト、スウォッチ（自分で作って保存できる）
   ・アプリの中の色の欄（input[type=color]）を押すと、ブラウザの色選びではなくこれが開く
   ・PS.colorPick(初めの色, 決めた時の関数, 出す位置の要素) でも開ける */
(()=>{
const A=()=>window.__ps&&window.__ps.app;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const hex2rgb=h=>{const m=/^#?([0-9a-f]{6})$/i.exec(h||'');if(!m)return null;const n=parseInt(m[1],16);return[n>>16,n>>8&255,n&255]};
const rgb2hex=(r,g,b)=>'#'+[r,g,b].map(v=>clamp(Math.round(v),0,255).toString(16).padStart(2,'0')).join('');
const rgb2hsb=(r,g,b)=>{r/=255;g/=255;b/=255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;let h=0;if(d){if(mx===r)h=((g-b)/d)%6;else if(mx===g)h=(b-r)/d+2;else h=(r-g)/d+4;h*=60;if(h<0)h+=360}return[h,mx?d/mx*100:0,mx*100]};
const hsb2rgb=(h,s,v)=>{s/=100;v/=100;const c=v*s,x=c*(1-Math.abs((h/60)%2-1)),m=v-c;let r=0,g=0,b=0;if(h<60)[r,g,b]=[c,x,0];else if(h<120)[r,g,b]=[x,c,0];else if(h<180)[r,g,b]=[0,c,x];else if(h<240)[r,g,b]=[0,x,c];else if(h<300)[r,g,b]=[x,0,c];else[r,g,b]=[c,0,x];return[(r+m)*255,(g+m)*255,(b+m)*255]};
const rgb2cmyk=(r,g,b)=>{r/=255;g/=255;b/=255;const k=1-Math.max(r,g,b);if(k>=1)return[0,0,0,100];return[(1-r-k)/(1-k)*100,(1-g-k)/(1-k)*100,(1-b-k)/(1-k)*100,k*100]};
const cmyk2rgb=(c,m,y,k)=>[255*(1-c/100)*(1-k/100),255*(1-m/100)*(1-k/100),255*(1-y/100)*(1-k/100)];
const BASE=['#000000','#ffffff','#808080','#c0c0c0','#ff0000','#ff8000','#ffff00','#80ff00','#00ff00','#00ffff','#0080ff','#0000ff','#8000ff','#ff00ff','#ff0080','#804000','#f5e6c8','#1a2a4a','#2f5d3a','#7a1f2b'];
let open=null;
function pick(init,done,anchor,opt){opt=opt||{};if(open)open.close(false);const app=A();let rgb=hex2rgb(init)||[0,0,0],hsb=rgb2hsb(...rgb);const start=rgb2hex(...rgb);
  const d=document.createElement('div');d.className='cpk';d.innerHTML=`<div class="cph"><b>${opt.title||'カラーピッカー'}</b><button class="cpx" data-x aria-label="閉じる">×</button></div>
  <div class="cpb"><div class="cpsv"><canvas width="200" height="160"></canvas><i class="cpd"></i></div><div class="cphu"><canvas width="16" height="160"></canvas><i class="cpd2"></i></div>
  <div class="cpf"><div class="cpsw2"><span class="cpnew" title="新しい色"></span><span class="cpold" title="元の色（押すと戻す）"></span></div>
  <div class="cpg">${['H','S','B'].map((k,i)=>`<label>${k}<input data-f="hsb${i}" inputmode="decimal"><i>${i?'%':'°'}</i></label>`).join('')}${['R','G','B'].map((k,i)=>`<label>${k}<input data-f="rgb${i}" inputmode="decimal"></label>`).join('')}</div>
  <div class="cpg">${['C','M','Y','K'].map((k,i)=>`<label>${k}<input data-f="cmyk${i}" inputmode="decimal"><i>%</i></label>`).join('')}</div>
  <label class="cphex">#<input data-f="hex" maxlength="7" spellcheck="false"></label>
  <button class="btn cpeye" data-eye title="スポイト：画面の色を拾う">スポイト</button></div></div>
  <div class="cpsl"><div class="cpst">スウォッチ <button class="cpadd" data-add title="今の色をスウォッチに追加">＋ 追加</button></div><div class="cpss"></div></div>
  <div class="btns"><button class="btn" data-x>キャンセル</button><button class="btn primary" data-ok>OK</button></div>`;
  document.body.appendChild(d);
  const r0=anchor&&anchor.getBoundingClientRect?anchor.getBoundingClientRect():null,r=r0&&r0.width?r0:{left:innerWidth/2-20,bottom:innerHeight/2-200,top:innerHeight/2-200};
  const W=d.offsetWidth,H=d.offsetHeight;d.style.left=clamp(r.left-W/2+20,6,innerWidth-W-6)+'px';d.style.top=clamp(r.bottom+6,6,innerHeight-H-6)+'px';
  const sv=d.querySelector('.cpsv canvas'),hu=d.querySelector('.cphu canvas'),q=s=>d.querySelector(s),F=k=>q(`[data-f="${k}"]`);
  {const g=hu.getContext('2d'),gr=g.createLinearGradient(0,0,0,160);for(let i=0;i<=6;i++)gr.addColorStop(i/6,`hsl(${360-i*60},100%,50%)`);g.fillStyle=gr;g.fillRect(0,0,16,160)}
  const drawSV=()=>{const g=sv.getContext('2d');g.fillStyle=`hsl(${hsb[0]},100%,50%)`;g.fillRect(0,0,200,160);let gr=g.createLinearGradient(0,0,200,0);gr.addColorStop(0,'#fff');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,200,160);gr=g.createLinearGradient(0,0,0,160);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'#000');g.fillStyle=gr;g.fillRect(0,0,200,160)};
  const sws=()=>{const L=(app&&app.opt.swatches)||[];q('.cpss').innerHTML=[...L.map(c=>`<button class="cpsw mine" data-c="${c}" style="background:${c}" title="${c}（右クリックで削除）"></button>`),...BASE.map(c=>`<button class="cpsw" data-c="${c}" style="background:${c}" title="${c}"></button>`)].join('')};
  const upd=skip=>{const hx=rgb2hex(...rgb),cm=rgb2cmyk(...rgb);q('.cpnew').style.background=hx;q('.cpold').style.background=start;
    const set=(k,v)=>{const e=F(k);if(e&&e!==skip)e.value=v};hsb.forEach((v,i)=>set('hsb'+i,Math.round(v)));rgb.forEach((v,i)=>set('rgb'+i,Math.round(v)));cm.forEach((v,i)=>set('cmyk'+i,Math.round(v)));set('hex',hx.slice(1));
    q('.cpd').style.left=(hsb[1]/100*200)+'px';q('.cpd').style.top=((1-hsb[2]/100)*160)+'px';q('.cpd2').style.top=((1-hsb[0]/360)*160)+'px';drawSV();if(opt.live)opt.live(hx)};
  const fromHSB=()=>{rgb=hsb2rgb(...hsb)},fromRGB=()=>{const h0=hsb[0];hsb=rgb2hsb(...rgb);if(!hsb[1])hsb[0]=h0};
  const drag=(el,f)=>el.addEventListener('pointerdown',e=>{el.setPointerCapture(e.pointerId);const mv=ev=>{const b=el.getBoundingClientRect();f(clamp((ev.clientX-b.left)/b.width,0,1),clamp((ev.clientY-b.top)/b.height,0,1))};mv(e);const up=()=>{el.removeEventListener('pointermove',mv);el.removeEventListener('pointerup',up)};el.addEventListener('pointermove',mv);el.addEventListener('pointerup',up)});
  drag(q('.cpsv'),(x,y)=>{hsb[1]=x*100;hsb[2]=(1-y)*100;fromHSB();upd()});drag(q('.cphu'),(x,y)=>{hsb[0]=(1-y)*360%360;if(y>=1)hsb[0]=0;fromHSB();upd()});
  d.addEventListener('input',e=>{const f=e.target.dataset.f;if(!f)return;const v=e.target.value.trim();
    if(f==='hex'){const h=hex2rgb('#'+v.replace(/^#/,''));if(h){rgb=h;fromRGB();upd(e.target)}return}if(v===''||isNaN(+v))return;const n=+v,i=+f.slice(-1);
    if(f.startsWith('hsb')){hsb[i]=clamp(n,0,i?100:360);fromHSB()}else if(f.startsWith('rgb')){rgb[i]=clamp(n,0,255);fromRGB()}else{const cm=rgb2cmyk(...rgb);cm[i]=clamp(n,0,100);rgb=cmyk2rgb(...cm);fromRGB()}upd(e.target)});
  d.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();close(true)}if(e.key==='Escape'){e.preventDefault();close(false)}
    const t=e.target;if(t.dataset&&t.dataset.f&&t.dataset.f!=='hex'&&(e.key==='ArrowUp'||e.key==='ArrowDown')){e.preventDefault();t.value=(+t.value||0)+(e.key==='ArrowUp'?1:-1)*(e.shiftKey?10:1);t.dispatchEvent(new Event('input',{bubbles:true}))}});
  d.addEventListener('click',e=>{const t=e.target;if(t.closest('[data-x]')){close(false);return}if(t.closest('[data-ok]')){close(true);return}if(t.closest('.cpold')){rgb=hex2rgb(start);fromRGB();upd();return}
    const sw=t.closest('[data-c]');if(sw){rgb=hex2rgb(sw.dataset.c);fromRGB();upd();if(e.detail>1)close(true);return}
    if(t.closest('[data-add]')&&app){const hx=rgb2hex(...rgb),L=app.opt.swatches||(app.opt.swatches=[]);if(!L.includes(hx)){L.unshift(hx);app.opt.swatches=L.slice(0,48);window.__ps.store.set('opt',app.opt)}sws();return}
    if(t.closest('[data-eye]')){if(window.EyeDropper){d.style.visibility='hidden';new EyeDropper().open().then(r=>{rgb=hex2rgb(r.sRGBHex)||rgb;fromRGB();upd()}).catch(()=>{}).finally(()=>{d.style.visibility=''})}else{window.__ps.toast('このブラウザではスポイトが使えません（Mac のアプリ版では使えます）')}}});
  d.addEventListener('contextmenu',e=>{const sw=e.target.closest('.cpsw.mine');if(!sw||!app)return;e.preventDefault();app.opt.swatches=(app.opt.swatches||[]).filter(c=>c!==sw.dataset.c);window.__ps.store.set('opt',app.opt);sws()});
  const outside=e=>{if(!d.contains(e.target))close(true)};setTimeout(()=>document.addEventListener('pointerdown',outside,true),0);
  function close(ok){if(!d.isConnected)return;document.removeEventListener('pointerdown',outside,true);d.remove();open=null;const hx=rgb2hex(...rgb);if(ok){if(hx!==start||opt.always)done(hx)}else if(opt.live)opt.live(start)}
  open={close};sws();upd();const h0=F('hex');h0&&h0.focus();h0&&h0.select();return open}
PS.colorPick=pick;PS.color={hex2rgb,rgb2hex,rgb2hsb,hsb2rgb,rgb2cmyk,cmyk2rgb};
/* アプリの中の色の欄を押したら、このピッカーを開く（環境設定で「Mac の色選び」に戻せる） */
document.addEventListener('click',e=>{const inp=e.target.closest&&e.target.closest('input[type=color]');if(!inp||inp.classList.contains('nocp')||inp.disabled)return;const app=A();if(app&&app.opt&&app.opt.sysColor)return;e.preventDefault();
  const lab=inp.closest('.row')&&inp.closest('.row').querySelector('label');pick(inp.value,v=>{inp.value=v;inp.dispatchEvent(new Event('input',{bubbles:true}));inp.dispatchEvent(new Event('change',{bubbles:true}))},inp,{title:lab?lab.textContent.trim():'カラーピッカー'})},true);
})();
