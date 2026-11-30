/* 人体モデル：符号付き距離関数（SDF）でなめらかな体を作り、
   同じ距離場を格子に焼いて「表示メッシュ（Surface Nets）」と「布の衝突判定」の両方に使う */
(()=>{
const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25};
function ell(px,py,pz,c,r){const x=(px-c[0])/r[0],y=(py-c[1])/r[1],z=(pz-c[2])/r[2],k0=Math.sqrt(x*x+y*y+z*z),x1=x/r[0],y1=y/r[1],z1=z/r[2],k1=Math.sqrt(x1*x1+y1*y1+z1*z1)||1e-9;return k0*(k0-1)/k1}
function rc(px,py,pz,a,b,r1,r2){const bx=b[0]-a[0],by=b[1]-a[1],bz=b[2]-a[2],l2=bx*bx+by*by+bz*bz,rr=r1-r2,a2=l2-rr*rr,il2=1/l2;
  const ax=px-a[0],ay=py-a[1],az=pz-a[2],y=ax*bx+ay*by+az*bz,z=y-l2,qx=ax*l2-bx*y,qy=ay*l2-by*y,qz=az*l2-bz*y,x2=qx*qx+qy*qy+qz*qz,y2=y*y*l2,z2=z*z*l2,k=Math.sign(rr)*rr*rr*x2;
  if(Math.sign(z)*a2*z2>k)return Math.sqrt(x2+z2)*il2-r2;if(Math.sign(y)*a2*y2<k)return Math.sqrt(x2+y2)*il2-r1;return(Math.sqrt(x2*a2*il2)+y*rr)*il2-r1}
const RX=(C,k)=>{const rx=C/(2*Math.PI*Math.sqrt((1+k*k)/2))/100;return[rx,rx*k]};
const DEF={height:165,inseam:72,shoulder:38,arm:53,neck:34,B:84,W:66,H:90,thigh:52,upperArm:26,armAngle:50,elbow:0,armFwd:0,legSpread:0,form:'f'};
function define(o0){
  const o=Object.assign({},DEF,o0),{B,W,H}=o;
  /* 縦方向：股下より下は脚、上は胴〜頭として、標準体（身長165・股下76）の座標を伸縮する */
  const Yc=.76,Yt=1.656,ins=o.inseam/100,Ht=o.height/100,fL=ins/Yc,fT=(Ht-ins)/(Yt-Yc);
  const map=y=>y<=Yc?y*fL:ins+(y-Yc)*fT,inv=Y=>Y<=ins?Y/fL:Yc+(Y-ins)/fT,fs=Math.min(fL,fT);
  const sx=o.shoulder/38,al=o.arm/53,ra=o.upperArm/26,rt=o.thigh/52,rn=o.neck/34;
  const spec=[[1.405,36,.9],[1.37,B*.70,.58],[1.33,B*.88,.60],[1.27,B*.93,.64],[1.21,B*.91,.68],[1.13,(B*.9+W)/2,.70],[1.04,W,.72],[.97,(W+H)/2,.72],[.90,H*.96,.70],[.82,H*.93,.74],[.76,H*.80,.78]];
  const rows=spec.map(([y,c,k])=>{const [rx,rz]=RX(c,k);return{y,rx,rz}});
  const at=y=>{let i=0;while(i<rows.length-2&&rows[i+1].y>y)i++;const A=rows[i],Bq=rows[i+1],t=(A.y-y)/(A.y-Bq.y);return{rx:A.rx+(Bq.rx-A.rx)*t,rz:A.rz+(Bq.rz-A.rz)*t}};
  const a=o.armAngle*Math.PI/180,arm=[];const bs=o.form==='m'?0:Math.max(.25,Math.min(1.1,(B-W-8)/24));
  const zB=at(1.21).rz,zH=at(.88).rz,hx=at(.86).rx*.52;
  for(const s of [1,-1]){const d=[s*Math.sin(a),-Math.cos(a),0],S=[s*.163*sx,1.325,-.005],E=[S[0]+d[0]*.28*al,S[1]+d[1]*.28*al,.0],eb=(o.elbow||0)*Math.PI/180,d2=[d[0]*Math.cos(eb),d[1]*Math.cos(eb),Math.sin(eb)],Wr=[E[0]+d2[0]*.25*al,E[1]+d2[1]*.25*al,.01+d2[2]*.25*al],Hd=[Wr[0]+d2[0]*.16,Wr[1]+d2[1]*.16,Wr[2]+.005+d2[2]*.16];
    const Sw=[S[0],map(S[1]),S[2]],Ew=[E[0],map(E[1]),E[2]],dl=Math.hypot(Ew[0]-Sw[0],Ew[1]-Sw[1]),dw=[(Ew[0]-Sw[0])/dl,(Ew[1]-Sw[1])/dl,0];
    arm.push({s,d,S,E,W:Wr,Hd,Sw,dw})}
  const sdfB=(x,y,z)=>{
    /* 胴体：楕円断面のロフト */
    const top=rows[0].y,bot=rows[rows.length-1].y,yc=Math.max(bot,Math.min(top,y)),r=at(yc),q=Math.sqrt((x/r.rx)**2+(z/r.rz)**2),rho=Math.sqrt(x*x+z*z);
    let dt=q>=1?rho*(1-1/q):(q-1)*Math.min(r.rx,r.rz);const dy=y>top?y-top:y<bot?bot-y:0;if(dy>0)dt=Math.sqrt(Math.max(dt,0)**2+dy*dy);
    let d=dt;
    d=bs<=0?d:smin(d,ell(x,y,z,[.085,1.205,zB-.022],[.066*(.75+.3*bs),.06*(.8+.25*bs),.05*(.6+.45*bs)]),.05);
    d=bs<=0?d:smin(d,ell(x,y,z,[-.085,1.205,zB-.022],[.066*(.75+.3*bs),.06*(.8+.25*bs),.05*(.6+.45*bs)]),.05);
    d=smin(d,ell(x,y,z,[.066,.875,-zH*.5],[.08,.085,.06]),.05);d=smin(d,ell(x,y,z,[-.066,.875,-zH*.5],[.08,.085,.06]),.05);
    d=smin(d,rc(x,y,z,[0,1.36,-.012],[0,1.47,-.002],.059*rn,.051*rn),.03);
    d=smin(d,ell(x,y,z,[0,1.552,.008],[.076,.104,.094]),.025);d=smin(d,ell(x,y,z,[0,1.54,.094],[.011,.022,.016]),.012);d=smin(d,ell(x,y,z,[.077,1.55,-.004],[.011,.028,.019]),.01);d=smin(d,ell(x,y,z,[-.077,1.55,-.004],[.011,.028,.019]),.01);d=smin(d,ell(x,y,z,[0,1.488,.03],[.055,.045,.058]),.03);
    for(const A of arm){const s=A.s;
      d=smin(d,rc(x,y,z,[s*.03,1.418,-.012],[s*.15*sx,1.357,-.008],.046,.042),.035);
      d=smin(d,ell(x,y,z,[s*.17*sx,1.33,-.002],[.058*ra,.064,.058*ra]),.03);
      d=smin(d,rc(x,y,z,A.S,A.E,.046*ra,.035*ra),.025);d=smin(d,rc(x,y,z,A.E,A.W,.036*(.5+.5*ra),.026),.02);d=smin(d,rc(x,y,z,A.W,A.Hd,.029,.019),.015);
      d=smin(d,rc(x,y,z,[s*hx,.83,0],[s*.1,.47,.006],.08*rt,.05*(.5+.5*rt)),.03);
      d=smin(d,ell(x,y,z,[s*.1,.335,-.014],[.045,.1,.047]),.03);
      d=smin(d,rc(x,y,z,[s*.1,.47,.006],[s*.094,.085,0],.048,.031),.02);
      d=smin(d,rc(x,y,z,[s*.092,.06,-.012],[s*.102,.026,.15],.038,.024),.02)}
    return d};
  const sdf=(x,Y,z)=>sdfB(x,inv(Y),z)*fs;
  return{sdf,rows,arm,at,map,inv,o,Ht};
}
/* 距離場を格子に焼く */
function bake(o){
  const M=define(o),h=.012,xr=Math.max(...M.arm.map(A=>Math.abs(A.Hd[0])))+.08,x0=-xr,y0=-.012,z0=-.23,nx=Math.ceil(2*xr/h)+1,ny=Math.ceil((M.Ht+.04)/h)+1,nz=Math.ceil((Math.max(.27,...M.arm.map(A=>A.Hd[2]+.09))-z0)/h)+1;
  const D=new Float32Array(nx*ny*nz);let p=0;
  for(let k=0;k<nz;k++){const z=z0+k*h;for(let j=0;j<ny;j++){const y=y0+j*h;for(let i=0;i<nx;i++)D[p++]=M.sdf(x0+i*h,y,z)}}
  const id=(i,j,k)=>i+nx*(j+ny*k),GX=new Float32Array(D.length),GY=new Float32Array(D.length),GZ=new Float32Array(D.length);
  for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const q=id(i,j,k);
    const xm=i>0?D[id(i-1,j,k)]:D[q],xp=i<nx-1?D[id(i+1,j,k)]:D[q],ym=j>0?D[id(i,j-1,k)]:D[q],yp=j<ny-1?D[id(i,j+1,k)]:D[q],zm=k>0?D[id(i,j,k-1)]:D[q],zp=k<nz-1?D[id(i,j,k+1)]:D[q];
    let gx=xp-xm,gy=yp-ym,gz=zp-zm;const l=Math.hypot(gx,gy,gz)||1;GX[q]=gx/l;GY[q]=gy/l;GZ[q]=gz/l}
  const out={M,h,x0,y0,z0,nx,ny,nz,D,GX,GY,GZ,g:[0,0,0]};
  /* 3重線形補間で距離と法線を返す */
  out.sample=(x,y,z)=>{const fx=(x-x0)/h,fy=(y-y0)/h,fz=(z-z0)/h;if(fx<0||fy<0||fz<0||fx>=nx-1||fy>=ny-1||fz>=nz-1)return 1;
    const i=fx|0,j=fy|0,k=fz|0,u=fx-i,v=fy-j,w=fz-k,b=i+nx*(j+ny*k),sx=1,sy=nx,sz=nx*ny;
    const c=[b,b+sx,b+sy,b+sx+sy,b+sz,b+sx+sz,b+sy+sz,b+sx+sy+sz],wt=[(1-u)*(1-v)*(1-w),u*(1-v)*(1-w),(1-u)*v*(1-w),u*v*(1-w),(1-u)*(1-v)*w,u*(1-v)*w,(1-u)*v*w,u*v*w];
    let d=0,gx=0,gy=0,gz=0;for(let m=0;m<8;m++){const q=c[m],t=wt[m];d+=D[q]*t;gx+=GX[q]*t;gy+=GY[q]*t;gz+=GZ[q]*t}
    const l=Math.hypot(gx,gy,gz)||1;out.g[0]=gx/l;out.g[1]=gy/l;out.g[2]=gz/l;return d};
  return out;
}
/* Surface Nets でメッシュ化 */
function mesh(F){
  const {nx,ny,nz,D,h,x0,y0,z0}=F,id=(i,j,k)=>i+nx*(j+ny*k),cell=new Int32Array((nx-1)*(ny-1)*(nz-1)).fill(-1),cid=(i,j,k)=>i+(nx-1)*(j+(ny-1)*k);
  const pos=[],nrm=[],idx=[];const E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]],CO=[[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1]];
  const v=new Float32Array(8);
  for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){let m=0;
    for(let c=0;c<8;c++){v[c]=D[id(i+CO[c][0],j+CO[c][1],k+CO[c][2])];if(v[c]<0)m|=1<<c}
    if(m===0||m===255)continue;let sx=0,sy=0,sz=0,n=0;
    for(const [a,b] of E){if((v[a]<0)===(v[b]<0))continue;const t=v[a]/(v[a]-v[b]);sx+=CO[a][0]+(CO[b][0]-CO[a][0])*t;sy+=CO[a][1]+(CO[b][1]-CO[a][1])*t;sz+=CO[a][2]+(CO[b][2]-CO[a][2])*t;n++}
    const X=x0+(i+sx/n)*h,Y=y0+(j+sy/n)*h,Z=z0+(k+sz/n)*h;cell[cid(i,j,k)]=pos.length/3;pos.push(X,Y,Z);F.sample(X,Y,Z);nrm.push(F.g[0],F.g[1],F.g[2])}
  const quad=(a,b,c,d,flip)=>{if(a<0||b<0||c<0||d<0)return;if(!flip)idx.push(a,c,b,a,d,c);else idx.push(a,b,c,a,c,d)};
  for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=0;i<nx-1;i++){const a=D[id(i,j,k)],b=D[id(i+1,j,k)];if((a<0)===(b<0))continue;
    quad(cell[cid(i,j-1,k-1)],cell[cid(i,j,k-1)],cell[cid(i,j,k)],cell[cid(i,j-1,k)],a<0)}
  for(let k=1;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=1;i<nx-1;i++){const a=D[id(i,j,k)],b=D[id(i,j+1,k)];if((a<0)===(b<0))continue;
    quad(cell[cid(i-1,j,k-1)],cell[cid(i-1,j,k)],cell[cid(i,j,k)],cell[cid(i,j,k-1)],a<0)}
  for(let k=0;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const a=D[id(i,j,k)],b=D[id(i,j,k+1)];if((a<0)===(b<0))continue;
    quad(cell[cid(i-1,j-1,k)],cell[cid(i,j-1,k)],cell[cid(i,j,k)],cell[cid(i-1,j,k)],a<0)}
  return{pos:new Float32Array(pos),nrm:new Float32Array(nrm),idx:new Uint32Array(idx)};
}
PS.body={bake,mesh,define,DEF};
})();
