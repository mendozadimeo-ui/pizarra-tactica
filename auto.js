"use strict";
/* Análisis táctico: marcado de cancha, detección de jugadores, seguimiento,
   equipos y estadísticas, con edición manual. Todo corre en el navegador. */
(function(){
const $=id=>document.getElementById(id);
const C=()=>window.cv;
const A=window.Auto={};
const S={
  L:105,W:68,pts:{},cur:null,calT:0,calib:null,
  rec:null,step:0.5,teams:[{rgb:[229,72,77]},{rgb:[47,111,237]}],atk:[1,-1],
  show:{players:true,label:"id",trails:false,space:false,lines:false,shape:false,heat:"",ball:true,pitch:"corner"},
  busy:false,cancel:false,sel:null,drag:null,hist:[],ver:0,cvReady:false,sess:null,fit:null
};
const hyp=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

/* ---------- matrices 3x3 ---------- */
const mul=(a,b)=>{const r=new Array(9);for(let i=0;i<3;i++)for(let j=0;j<3;j++)r[i*3+j]=a[i*3]*b[j]+a[i*3+1]*b[3+j]+a[i*3+2]*b[6+j];return r};
const inv=m=>{const[a,b,c,d,e,f,g,h,i]=m;const A1=e*i-f*h,B=f*g-d*i,Cc=d*h-e*g,det=a*A1+b*B+c*Cc;if(Math.abs(det)<1e-14)return null;const k=1/det;
  return[A1*k,(c*h-b*i)*k,(b*f-c*e)*k,B*k,(a*i-c*g)*k,(c*d-a*f)*k,Cc*k,(b*g-a*h)*k,(a*e-b*d)*k]};
const proj=(m,x,y)=>{const w=m[6]*x+m[7]*y+m[8];return w>1e-9||w<-1e-9?[(m[0]*x+m[1]*y+m[2])/w,(m[3]*x+m[4]*y+m[5])/w,w]:[NaN,NaN,0]};
const norm9=m=>m.map(v=>v/m[8]);
const SC2=[2,0,0,0,2,0,0,0,1],SC05=[.5,0,0,0,.5,0,0,0,1];

/* ---------- geometría de la cancha ---------- */
function landmarks(){
  const HL=S.L/2,HW=S.W/2,ay=Math.sqrt(9.15*9.15-5.5*5.5),o={};
  for(const [s,k] of [[-1,"I"],[1,"D"]]){
    const g=s*HL;
    o[k+"cF"]=[g,-HW];o[k+"cN"]=[g,HW];
    o[k+"aFg"]=[g,-20.16];o[k+"aFf"]=[g-s*16.5,-20.16];o[k+"aNg"]=[g,20.16];o[k+"aNf"]=[g-s*16.5,20.16];
    o[k+"pFg"]=[g,-9.16];o[k+"pFf"]=[g-s*5.5,-9.16];o[k+"pNg"]=[g,9.16];o[k+"pNf"]=[g-s*5.5,9.16];
    o[k+"pm"]=[g-s*11,0];o[k+"rF"]=[g-s*16.5,-ay];o[k+"rN"]=[g-s*16.5,ay];
  }
  o.C0=[0,0];o.CF=[0,-HW];o.CN=[0,HW];o.Ct=[0,-9.15];o.Cb=[0,9.15];o.Cl=[-9.15,0];o.Cr=[9.15,0];
  return o;
}
function modelLines(){
  const HL=S.L/2,HW=S.W/2,out=[];
  const seg=(a,b)=>{const n=Math.max(2,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])*2)),p=[];for(let i=0;i<=n;i++)p.push([a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n]);return p};
  const poly=(...q)=>{let r=[];for(let i=1;i<q.length;i++)r=r.concat(seg(q[i-1],q[i]));return r};
  out.push(poly([-HL,-HW],[HL,-HW],[HL,HW],[-HL,HW],[-HL,-HW]),poly([0,-HW],[0,HW]));
  const c=[];for(let i=0;i<=120;i++){const t=i/120*Math.PI*2;c.push([9.15*Math.cos(t),9.15*Math.sin(t)])}out.push(c);
  const a=Math.acos(5.5/9.15);
  for(const s of[-1,1]){
    const g=s*HL;
    for(const[d,w]of[[16.5,20.16],[5.5,9.16]]){const x=g-s*d;out.push(poly([g,-w],[x,-w],[x,w],[g,w]))}
    const arc=[];for(let i=0;i<=40;i++){const t=-a+2*a*i/40;arc.push([g-s*11-s*9.15*Math.cos(t),9.15*Math.sin(t)])}out.push(arc);
  }
  return out;
}

/* ---------- carga perezosa de librerías ---------- */
const loadScript=src=>new Promise((res,rej)=>{const s=document.createElement("script");s.src=src;s.onload=res;s.onerror=()=>rej(new Error("No se pudo cargar "+src));document.head.append(s)});
async function needCV(){
  if(S.cvReady)return;
  await loadScript("lib/opencv.js");
  let c=window.cv;
  if(c&&typeof c.then==="function"){
    /* el módulo de OpenCV se parece a una promesa que se resuelve a sí misma: hay que quitarle «then» para no entrar en un ciclo infinito */
    c=await new Promise((res,rej)=>{c.then(m=>{try{delete m.then}catch(e){}res(m)},rej)});
    window.cv=c;
  }else if(!c.Mat)await new Promise(r=>{c.onRuntimeInitialized=r});
  S.cvReady=true;
}
async function needDetector(){
  if(S.sess)return;
  if(location.protocol==="file:")throw new Error("La detección automática necesita abrir la página desde su dirección web (no desde el archivo). Mientras tanto puedes marcar la cancha y colocar los jugadores a mano.");
  if(!navigator.gpu)throw new Error("Este navegador no tiene WebGPU. Usa Chrome actualizado.");
  await loadScript("lib/ort.webgpu.min.js");
  ort.env.wasm.numThreads=1;ort.env.wasm.wasmPaths=new URL("lib/",location.href).href;
  S.sess=await ort.InferenceSession.create(new URL("lib/rfdetr-small-fp16.onnx",location.href).href,{executionProviders:["webgpu"]});
}

/* ---------- visión por computador ---------- */
function fitHomog(src,dst,method,thr){
  const c=C(),n=src.length,a=c.matFromArray(n,1,c.CV_32FC2,src.flat()),b=c.matFromArray(n,1,c.CV_32FC2,dst.flat()),mask=new c.Mat();
  let H=null,inl=n;
  const m=c.findHomography(a,b,method,thr||3,mask);
  if(!m.empty()){H=norm9(Array.from(m.data64F));if(method!==0&&!mask.empty())inl=c.countNonZero(mask)}
  m.delete();a.delete();b.delete();mask.delete();
  return{H,inl};
}
/* imagen a media resolución: línea blanca, césped y gris */
function analyseImage(src){
  const c=C(),sw=Math.round(src.width/2),sh=Math.round(src.height/2);
  const sm=S.sm||(S.sm=document.createElement("canvas"));sm.width=sw;sm.height=sh;sm.getContext("2d").drawImage(src,0,0,sw,sh);
  const rgba=c.imread(sm),gray=new c.Mat(),rgb=new c.Mat(),hsv=new c.Mat(),grass=new c.Mat();
  c.cvtColor(rgba,gray,c.COLOR_RGBA2GRAY);c.cvtColor(rgba,rgb,c.COLOR_RGBA2RGB);c.cvtColor(rgb,hsv,c.COLOR_RGB2HSV);
  const lo=new c.Mat(sh,sw,hsv.type(),new c.Scalar(25,35,25,0)),hi=new c.Mat(sh,sw,hsv.type(),new c.Scalar(95,255,255,0));
  c.inRange(hsv,lo,hi,grass);
  const k7=c.getStructuringElement(c.MORPH_RECT,new c.Size(7,7)),th=new c.Mat();c.morphologyEx(gray,th,c.MORPH_TOPHAT,k7);
  const k9=c.Mat.ones(9,9,c.CV_8U),gc=new c.Mat();c.morphologyEx(grass,gc,c.MORPH_CLOSE,k9);
  const k3=c.Mat.ones(3,3,c.CV_8U);c.erode(gc,gc,k3);
  const thr=new c.Mat(),line=new c.Mat();c.threshold(th,thr,18,255,c.THRESH_BINARY);c.bitwise_and(thr,gc,line);
  const out={w:sw,h:sh,gray,line:line.data.slice(),grass:grass.data.slice()};
  for(const m of[rgba,rgb,hsv,lo,hi,grass,k7,th,k9,gc,k3,thr,line])m.delete();
  return out;
}
/* ajusta la cancha a las líneas pintadas (Ph: cancha→imagen a media resolución) */
function refine(Ph,img,radii){
  const lines=modelLines();let P=Ph,n=0,med=99,lastSrc=null,lastDst=null;
  for(const r of radii){
    const src=[],dst=[];
    for(const ln of lines){
      const pr=ln.map(q=>proj(P,q[0],q[1]));
      for(let i=0;i<ln.length;i++){
        const a=pr[Math.max(0,i-1)],b=pr[Math.min(ln.length-1,i+1)];
        let dx=b[0]-a[0],dy=b[1]-a[1];const d=Math.hypot(dx,dy);
        if(!(d>1e-6)||!isFinite(d))continue;
        dx/=d;dy/=d;const nx=-dy,ny=dx,q=pr[i];
        if(!isFinite(q[0]))continue;
        let bestAbs=1e9,bo=0;const hits=new Set();
        for(let o=-r;o<=r;o++){
          const x=Math.round(q[0]+o*nx),y=Math.round(q[1]+o*ny);
          if(x<0||y<0||x>=img.w||y>=img.h)continue;
          if(img.line[y*img.w+x]){hits.add(o);if(Math.abs(o)<bestAbs){bestAbs=Math.abs(o);bo=o}}
        }
        if(bestAbs===1e9)continue;
        let sum=bo,cnt=1;
        for(const dir of[-1,1]){let k=bo+dir;while(hits.has(k)&&cnt<12){sum+=k;cnt++;k+=dir}}
        const off=sum/cnt;src.push(ln[i]);dst.push([q[0]+off*nx,q[1]+off*ny]);
      }
    }
    if(src.length<30)return{P,n:0,med:99};
    const f=fitHomog(src,dst,C().RANSAC,3);
    if(!f.H)break;
    P=f.H;n=f.inl;lastSrc=src;lastDst=dst;
  }
  if(lastSrc){
    const e=lastSrc.map((q,i)=>{const p=proj(P,q[0],q[1]);return Math.hypot(p[0]-lastDst[i][0],p[1]-lastDst[i][1])}).sort((a,b)=>a-b);
    med=e[Math.floor(e.length/2)];
  }
  return{P,n,med};
}
/* movimiento de cámara entre dos imágenes (a media resolución) */
function camMotion(prev,cur){
  const c=C(),k=c.Mat.ones(9,9,c.CV_8U),gm=new c.Mat(),pts=new c.Mat();
  const gmat=new c.Mat(prev.h,prev.w,c.CV_8UC1);gmat.data.set(prev.grass);
  c.dilate(gmat,gm,k);
  c.goodFeaturesToTrack(prev.gray,pts,800,0.005,7,gm);
  let A=null;
  if(pts.rows>=8){
    const nxt=new c.Mat(),st=new c.Mat(),err=new c.Mat();
    c.calcOpticalFlowPyrLK(prev.gray,cur.gray,pts,nxt,st,err,new c.Size(25,25),4,new c.TermCriteria(c.TermCriteria_EPS|c.TermCriteria_COUNT,30,0.01));
    const a=[],b=[];
    for(let i=0;i<st.rows;i++)if(st.data[i]){a.push([pts.data32F[i*2],pts.data32F[i*2+1]]);b.push([nxt.data32F[i*2],nxt.data32F[i*2+1]])}
    nxt.delete();st.delete();err.delete();
    if(a.length>=8){const f=fitHomog(a,b,c.RANSAC,2);if(f.H&&f.inl>=8)A=f.H}
  }
  k.delete();gm.delete();pts.delete();gmat.delete();
  return A;
}

/* ---------- vídeo ---------- */
const seekEl=(el,t)=>new Promise(res=>{
  if(Math.abs(el.currentTime-t)<1e-4&&el.readyState>=2){res();return}
  const f=()=>{el.removeEventListener("seeked",f);res()};el.addEventListener("seeked",f);el.currentTime=t;
});
function workCanvas(){const w=S.work||(S.work=document.createElement("canvas"));w.width=cvs.width;w.height=cvs.height;return w}
function grab(el){const w=workCanvas();w.getContext("2d",{willReadFrequently:true}).drawImage(el,0,0,w.width,w.height);return w}

/* ---------- detección ---------- */
async function detect(work,img,tileS,thr){
  const Wd=work.width,Hd=work.height,Sz=Math.min(Math.round(tileS*Hd/1080),Wd,Hd),step=Math.round(Sz*0.85);
  const grid=(n)=>{const a=[];for(let x=0;;x+=step){a.push(Math.min(x,n-Sz));if(x+Sz>=n)break}return[...new Set(a)]};
  const xs=grid(Wd),ys=grid(Hd),tiles=[];
  for(const y0 of ys)for(const x0 of xs){
    let g=0,t=0;
    for(let y=Math.floor(y0/2);y<Math.floor((y0+Sz)/2);y+=3)for(let x=Math.floor(x0/2);x<Math.floor((x0+Sz)/2);x+=3){t++;if(img.grass[y*img.w+x])g++}
    if(g/t>0.06)tiles.push([x0,y0]);
  }
  const tc=S.tc||(S.tc=document.createElement("canvas"));tc.width=tc.height=512;
  const tg=tc.getContext("2d",{willReadFrequently:true}),mean=[.485,.456,.406],std=[.229,.224,.225],P=[],B=[];
  const f=new Float32Array(3*512*512);
  for(const[x0,y0]of tiles){
    tg.drawImage(work,x0,y0,Sz,Sz,0,0,512,512);
    const d=tg.getImageData(0,0,512,512).data;
    for(let i=0;i<512*512;i++)for(let k=0;k<3;k++)f[k*262144+i]=(d[i*4+k]/255-mean[k])/std[k];
    const out=await S.sess.run({[S.sess.inputNames[0]]:new ort.Tensor("float32",f,[1,3,512,512])});
    const dets=out.dets.data,lab=out.labels.data,nq=out.dets.dims[1],nc=out.labels.dims[2];
    for(let q=0;q<nq;q++){
      const sp=1/(1+Math.exp(-lab[q*nc+1])),sb=1/(1+Math.exp(-lab[q*nc+37]));
      const w=dets[q*4+2]*Sz,h=dets[q*4+3]*Sz,cx=dets[q*4]*Sz+x0,cy=dets[q*4+1]*Sz+y0;
      const l=cx-w/2-x0,r=cx+w/2-x0,tp=cy-h/2-y0,bt=cy+h/2-y0;
      const cut=(l<2&&x0>0)||(r>Sz-2&&x0+Sz<Wd)||(tp<2&&y0>0)||(bt>Sz-2&&y0+Sz<Hd);
      if(sp>=thr&&!cut&&h>=8&&h<=Hd*0.2)P.push({cx,cy,w,h,sc:sp});
      else if(sb>=0.15&&w<=Wd*0.03&&h<=Wd*0.03&&w>=2)B.push({cx,cy,w,h,sc:sb});
    }
  }
  P.sort((a,b)=>b.sc-a.sc);
  const keep=[];
  for(const d of P){
    if(keep.every(k=>{const iw=Math.min(d.cx+d.w/2,k.cx+k.w/2)-Math.max(d.cx-d.w/2,k.cx-k.w/2),ih=Math.min(d.cy+d.h/2,k.cy+k.h/2)-Math.max(d.cy-d.h/2,k.cy-k.h/2);
      if(iw<=0||ih<=0)return true;const it=iw*ih;return it/(d.w*d.h+k.w*k.h-it)<0.5}))keep.push(d);
  }
  return{persons:keep,balls:B,tiles:tiles.length};
}
function rgb2lab(r,g,b){
  const f=v=>{v/=255;return v>0.04045?Math.pow((v+0.055)/1.055,2.4):v/12.92};
  const R=f(r),G=f(g),Bb=f(b);
  const X=(R*0.4124+G*0.3576+Bb*0.1805)/0.95047,Y=R*0.2126+G*0.7152+Bb*0.0722,Z=(R*0.0193+G*0.1192+Bb*0.9505)/1.08883;
  const h=t=>t>0.008856?Math.cbrt(t):7.787*t+16/116;
  return[116*h(Y)-16,500*(h(X)-h(Y)),200*(h(Y)-h(Z))];
}
const dE=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
function torsoColor(data,W,H,d){
  const x0=clamp(Math.round(d.cx-d.w*0.2),0,W-1),x1=clamp(Math.round(d.cx+d.w*0.2),x0+1,W),y0=clamp(Math.round(d.cy-d.h/2+d.h*0.2),0,H-1),y1=clamp(Math.round(d.cy-d.h/2+d.h*0.5),y0+1,H);
  let r=0,g=0,b=0,n=0;
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const i=(y*W+x)*4,R=data[i],G=data[i+1],B=data[i+2];
    if(G>R*1.15&&G>B*1.15)continue; /* ignora el verde del césped */
    r+=R;g+=G;b+=B;n++}
  return n>3?rgb2lab(r/n,g/n,b/n):null;
}

/* ---------- análisis completo ---------- */
async function analyze(){
  if(S.busy)return;
  if(still)return say("El análisis automático es para videos; en una imagen puedes dibujar.");
  if(!S.calib)return say("Primero marca la cancha (botón «1. Marcar cancha»).");
  const[mode,tileS0,step0]=$("aQual").value.split("|"),tileS=+tileS0,step=+step0,doDetect=tileS>0;
  const t0=S.calib.t,t1=Math.min(outT||video.duration,video.duration);
  if(t1-t0<step)return say("El recorte es muy corto: pon el final después del cuadro donde marcaste la cancha.");
  S.busy=true;S.cancel=false;setBusy(true);
  const gen=S.gen,old=S.rec,oldAtk=S.atk.slice(),oldTeams=JSON.parse(JSON.stringify(S.teams)),oldFound=S.teamsFound;
  let partial=false;
  const status=m=>{$("aStatus").textContent=m};
  let av=null;
  try{
    status("Cargando OpenCV…");await needCV();
    if(doDetect){status("Cargando el modelo de detección…");await needDetector()}
    av=document.createElement("video");av.muted=true;av.src=video.src;
    await new Promise((r,j)=>{av.onloadeddata=r;av.onerror=()=>j(new Error("No se pudo leer el video"))});
    const n=Math.floor((t1-t0)/step+1e-6)+1,recs=[],tStart=performance.now();
    let P=S.calib.P.slice(),prev=null;
    for(let i=0;i<n;i++){
      if(S.gen!==gen)return;
      if(S.cancel){if(recs.length<2)throw new Error("Análisis cancelado.");partial=true;break}
      const t=t0+i*step;
      let img,work;
      if(i===0){await seekEl(av,t+0.001);work=grab(av);img=analyseImage(work);prev=img}
      else{
        const sub=Math.max(1,Math.ceil(step/0.1));
        for(let k=1;k<=sub;k++){
          await seekEl(av,t0+(i-1)*step+step*k/sub+0.001);work=grab(av);
          const cur=analyseImage(work),Am=camMotion(prev,cur);
          if(Am)P=norm9(mul(mul(SC2,mul(Am,SC05)),P));
          prev.gray.delete();prev=cur;
        }
        img=prev;
      }
      /* corrige con las líneas pintadas */
      const rf=refine(mul(SC05,P),img,[10,6,4,3]);
      if(rf.n>=40&&rf.med<3)P=norm9(mul(SC2,rf.P));
      const rec={t,P:P.slice(),d:[],ball:[],fit:{n:rf.n,med:rf.med}};
      if(doDetect){
        const data=work.getContext("2d").getImageData(0,0,work.width,work.height).data,Pi=inv(P);
        const r=await detect(work,img,tileS,0.3);
        const HL=S.L/2+1.5,HW=S.W/2+1.5;
        for(const d of r.persons){
          const g=proj(Pi,d.cx,d.cy+d.h/2);
          if(!isFinite(g[0])||Math.abs(g[0])>HL||Math.abs(g[1])>HW)continue;
          rec.d.push({px:d.cx,py:d.cy+d.h/2,bw:d.w,bh:d.h,x:g[0],y:g[1],sc:d.sc,lab:torsoColor(data,work.width,work.height,d)});
        }
        for(const b of r.balls){const g=proj(Pi,b.cx,b.cy+b.h/2);if(isFinite(g[0])&&b.sc>=0.25&&Math.abs(g[0])<=S.L/2-0.3&&Math.abs(g[1])<=S.W/2-0.3)rec.ball.push({px:b.cx,py:b.cy,x:g[0],y:g[1],sc:b.sc})}
      }
      recs.push(rec);
      const el=(performance.now()-tStart)/1000,eta=el/(i+1)*(n-i-1);
      status(`Analizando ${i+1}/${n} · quedan ~${Math.ceil(eta/60*10)/10} min`);
      await new Promise(r=>setTimeout(r,0));
    }
    if(prev)prev.gray.delete();
    if(S.gen!==gen)return;
    status("Siguiendo jugadores y equipos…");
    S.step=step;S.rec=recs;
    track();teams();ballTrack();
    if(old)mergeParts(old,oldTeams,oldAtk,oldFound);
    derive();
    S.ver++;persist();
    const np=recs.reduce((a,r)=>a+r.pl.length,0)/recs.length;
    status(`Listo: ${recs.length} cuadros, ${np.toFixed(1)} jugadores por cuadro.`);
    say(partial?"Análisis detenido: guardé lo que alcanzó a analizar.":"Análisis terminado. Usa los botones «Ver» para mostrar cada cosa.");
    $("vPl").classList.add("on");S.show.players=true;
    setTool("pmove");A.snap();
  }catch(e){
    status("");say(String(e.message||e));
    if(S.gen===gen&&S.rec&&!S.rec[0].pl)S.rec=old;
  }finally{
    if(av){av.removeAttribute("src");av.load()}
    S.busy=false;setBusy(false);dirty=true;renderStats();
  }
}

/* une el tramo nuevo con lo ya analizado; lo que se repite se reemplaza */
function mergeParts(old,oldTeams,oldAtk,oldFound){
  const recs=S.rec,a=recs[0].t-S.step/2,b=recs[recs.length-1].t+S.step/2;
  const keep=old.filter(r=>r.t<a||r.t>b);
  if(!keep.length)return;
  const top=keep.reduce((m,r)=>r.pl.reduce((n,p)=>Math.max(n,p.id),m),0);
  const d=(x,y)=>Math.hypot(x[0]-y[0],x[1]-y[1],x[2]-y[2]),n=S.teams;
  const swap=oldFound&&S.teamsFound&&d(n[0].rgb,oldTeams[1].rgb)+d(n[1].rgb,oldTeams[0].rgb)<d(n[0].rgb,oldTeams[0].rgb)+d(n[1].rgb,oldTeams[1].rgb);
  recs.forEach(r=>r.pl.forEach(p=>{p.id+=top;if(swap&&p.team<2)p.team=1-p.team}));
  if(oldFound){S.teams=oldTeams;S.teamsFound=true}
  S.atk=oldAtk;$("aAtk").value=String(oldAtk[0]);
  S.rec=keep.concat(recs).sort((x,y)=>x.t-y.t);
}
const joined=(a,b)=>b.t-a.t<=1.01;

/* ---------- seguimiento de jugadores (en metros) ---------- */
const dEn=(a,b)=>a&&b?dE(a,b):0;
function track(){
  const R=S.rec,dt=S.step;
  let nextId=1;const live=[],all=[];
  for(const r of R){
    r.pl=[];const used=new Set(),dets=r.d.map((d,i)=>({d,i})),cand=[];
    for(const tr of live){
      const h=r.t-tr.t,px=tr.x+tr.vx*Math.min(h,1),py=tr.y+tr.vy*Math.min(h,1),gate=2.2+6*h;
      for(const o of dets){const dd=Math.hypot(o.d.x-px,o.d.y-py);if(dd<=gate)cand.push([dd+0.12*dEn(tr.lab,o.d.lab),tr,o])}
    }
    cand.sort((a,b)=>a[0]-b[0]);const taken=new Set();
    const add=(tr,o)=>{r.pl.push({id:tr.id,x:o.d.x,y:o.d.y,px:o.d.px,py:o.d.py,lab:o.d.lab,team:2});tr.n++;tr.t1=r.t;tr.x1=o.d.x;tr.y1=o.d.y};
    for(const[,tr,o]of cand){
      if(taken.has(tr)||used.has(o.i))continue;taken.add(tr);used.add(o.i);
      const h=r.t-tr.t,vx=(o.d.x-tr.x)/h,vy=(o.d.y-tr.y)/h;
      tr.vx=0.5*vx+0.5*tr.vx;tr.vy=0.5*vy+0.5*tr.vy;tr.x=o.d.x;tr.y=o.d.y;tr.t=r.t;
      if(o.d.lab)tr.lab=tr.lab?tr.lab.map((v,k)=>0.8*v+0.2*o.d.lab[k]):o.d.lab.slice();
      add(tr,o);
    }
    for(const o of dets){if(used.has(o.i))continue;
      const tr={id:nextId++,x:o.d.x,y:o.d.y,vx:0,vy:0,t:r.t,t0:r.t,x0:o.d.x,y0:o.d.y,n:0,lab:o.d.lab?o.d.lab.slice():null};
      live.push(tr);all.push(tr);add(tr,o)}
    for(let i=live.length-1;i>=0;i--)if(r.t-live[i].t>Math.max(3,dt*6))live.splice(i,1);
  }
  /* une fragmentos: el final de uno con el inicio de otro (huecos de hasta 5 s) */
  const pairs=[];
  for(const a of all)for(const b of all){
    if(a===b)continue;const g=b.t0-a.t;if(g<=0||g>5)continue;
    const d=Math.hypot(b.x0-(a.x+a.vx*Math.min(g,1)),b.y0-(a.y+a.vy*Math.min(g,1))),lim=2+5*g;if(d>lim)continue;
    const c=dEn(a.lab,b.lab);if(c>22)continue;pairs.push([d/lim+c/22,a,b]);
  }
  pairs.sort((x,y)=>x[0]-y[0]);
  const parent=new Map(all.map(t=>[t,t])),next=new Set(),prevS=new Set();
  const root=t=>{while(parent.get(t)!==t)t=parent.get(t);return t};
  for(const[,a,b]of pairs){if(next.has(a)||prevS.has(b))continue;next.add(a);prevS.add(b);parent.set(b,root(a))}
  const remap=new Map(all.map(t=>[t.id,root(t).id]));
  /* dos pistas unidas nunca deben coincidir en el mismo cuadro */
  R.forEach(r=>{const seen=new Set();r.pl=r.pl.filter(p=>{p.id=remap.get(p.id);if(seen.has(p.id))return false;seen.add(p.id);return true})});
  const cnt=new Map();R.forEach(r=>r.pl.forEach(p=>cnt.set(p.id,(cnt.get(p.id)||0)+1)));
  const minHits=R.length>=6?3:2;R.forEach(r=>{r.pl=r.pl.filter(p=>cnt.get(p.id)>=minHits)});
}

/* ---------- equipos por color de camiseta ---------- */
function teamsAssign(R){
  const by=new Map();R.forEach(r=>r.pl.forEach(p=>{if(p.lab){let a=by.get(p.id);if(!a)by.set(p.id,a=[]);a.push(p.lab)}}));
  const items=[];for(const[id,a]of by){if(a.length<2)continue;items.push({id,w:a.length,c:[0,1,2].map(k=>a.map(v=>v[k]).sort((x,y)=>x-y)[a.length>>1])})}
  const assign=new Map();if(items.length<6)return assign;
  const K=Math.min(4,items.length);let best=null;
  for(let s=0;s<items.length;s++){ /* k-means con peso por duración, varias semillas */
    let c=[items[s].c];while(c.length<K){let far=null,fd=-1;for(const it of items){const d=Math.min(...c.map(q=>dE(it.c,q)));if(d>fd){fd=d;far=it}}c.push(far.c)}
    let g;for(let it=0;it<25;it++){
      g=c.map(()=>[]);items.forEach(v=>{let k=0,bd=1e9;c.forEach((q,j)=>{const d=dE(v.c,q);if(d<bd){bd=d;k=j}});g[k].push(v)});
      c=g.map((a,j)=>{const W=a.reduce((s,v)=>s+v.w,0);return W?[0,1,2].map(k=>a.reduce((s,v)=>s+v.c[k]*v.w,0)/W):c[j]});
    }
    const cost=items.reduce((s,v)=>s+v.w*Math.min(...c.map(q=>dE(v.c,q))),0);
    if(!best||cost<best.cost)best={cost,c,g};
  }
  const {c,g}=best,w=g.map(a=>a.reduce((s,v)=>s+v.w,0));
  /* equipo A = grupo más pesado; equipo B = el más pesado que esté bien separado de A; el resto, "otros" */
  const ord=c.map((_,j)=>j).filter(j=>w[j]>0).sort((x,y)=>w[y]-w[x]);
  const iA=ord[0],iB=ord.find(j=>j!==iA&&dE(c[j],c[iA])>=25);
  if(iB===undefined)return assign;
  const team=j=>j===iA||dE(c[j],c[iA])<14&&dE(c[j],c[iA])<dE(c[j],c[iB])?0:j===iB||dE(c[j],c[iB])<14?1:2;
  g.forEach((a,j)=>a.forEach(v=>{const k=team(j);assign.set(v.id,k<2&&dE(v.c,c[k?iB:iA])>20?2:k)}));
  return assign;
}
function teams(){
  const R=S.rec,assign=teamsAssign(R);
  if(assign.size){
    const mx=[0,0],mn=[0,0];
    for(const p of R[0].pl){const t=assign.get(p.id);if(t===0||t===1){mx[t]+=p.x;mn[t]++}}
    if(mn[0]&&mn[1]&&mx[0]/mn[0]>mx[1]/mn[1])for(const[id,t]of assign)if(t<2)assign.set(id,1-t);
    const rgbOf=t=>{let r=0,gg=0,b=0,n=0;
      for(const rr of R)for(const p of rr.pl)if(assign.get(p.id)===t&&p.lab){const q=lab2rgb(p.lab);r+=q[0];gg+=q[1];b+=q[2];n++}
      return n?[r/n,gg/n,b/n].map(Math.round):null};
    for(const t of[0,1]){const q=rgbOf(t);if(q)S.teams[t].rgb=lighten(q)}
  }
  R.forEach(r=>r.pl.forEach(p=>{p.team=assign.has(p.id)?assign.get(p.id):2;delete p.lab}));
  S.atk=[1,-1];$("aAtk").value="1";
  S.teamsFound=assign.size>0;
}
function lab2rgb(l){
  const fy=(l[0]+16)/116,fx=fy+l[1]/500,fz=fy-l[2]/200,f=t=>t>0.2069?t*t*t:(t-16/116)/7.787;
  const X=f(fx)*0.95047,Y=f(fy),Z=f(fz)*1.08883;
  const lin=[3.2406*X-1.5372*Y-0.4986*Z,-0.9689*X+1.8758*Y+0.0415*Z,0.0557*X-0.204*Y+1.057*Z];
  return lin.map(v=>255*clamp(v<=0.0031308?12.92*v:1.055*Math.pow(v,1/2.4)-0.055,0,1));
}
function lighten(c){const L=0.299*c[0]+0.587*c[1]+0.114*c[2];if(L>=110)return c;const k=(110-L)/(255-L);return c.map(v=>Math.round(v+(255-v)*k))}
const teamCss=(t,a=1)=>{const c=t===2?[200,200,200]:S.teams[t].rgb;return`rgba(${c[0]},${c[1]},${c[2]},${a})`};

/* ---------- balón ---------- */
function ballTrack(){
  const R=S.rec;let prev=null;
  for(const r of R){
    let best=null,bs=-1;
    for(const b of r.ball){
      let s=b.sc;
      if(prev&&r.t-prev.t<=2.2){const d=Math.hypot(b.x-prev.x,b.y-prev.y);if(d>40*(r.t-prev.t)+3)continue;s+=0.5*Math.max(0,1-d/(25*(r.t-prev.t)+3))}
      if(s>bs){bs=s;best=b}
    }
    r.ball=best?{px:best.px,py:best.py,x:best.x,y:best.y}:null;
    if(r.ball)prev={x:r.ball.x,y:r.ball.y,t:r.t};
  }
  const ok=(a,b)=>a&&b&&Math.hypot(a.x-b.x,a.y-b.y)<=40*Math.abs(R[R.indexOf(b.r)].t-R[R.indexOf(a.r)].t)+3;
  const bl=R.map(r=>r.ball?Object.assign({r},r.ball):null);
  R.forEach((r,i)=>{
    if(!r.ball)return;
    const a=bl[i],p=i>0&&bl[i-1],n=i<R.length-1&&bl[i+1];
    const linked=(p&&ok(p,a))||(n&&ok(a,n));
    const still=(p&&Math.hypot(a.x-p.x,a.y-p.y)<1)||(n&&Math.hypot(a.x-n.x,a.y-n.y)<1);
    const near=r.pl.some(q=>Math.hypot(q.x-a.x,q.y-a.y)<3);
    if(!linked||(still&&!near))r.ball=null;
  });
}

/* ---------- estadísticas ---------- */
function derive(){
  const R=S.rec;if(!R)return;
  const by=new Map();
  R.forEach((r,i)=>r.pl.forEach(p=>{let a=by.get(p.id);if(!a)by.set(p.id,a=[]);a.push([i,p])}));
  S.tracks=new Map();
  for(const[id,arr]of by){
    let top=0,sprints=0,run=0,runT=0;
    arr.forEach(([i,p],k)=>{
      const a=arr[k-1],b=arr[k+1];let v=null;
      const ca=a&&a[0]===i-1&&joined(R[i-1],R[i]),cb=b&&b[0]===i+1&&joined(R[i],R[i+1]);
      if(ca&&cb)v=hyp(b[1],a[1])/(R[i+1].t-R[i-1].t);
      else if(cb)v=hyp(b[1],p)/(R[i+1].t-R[i].t);
      else if(ca)v=hyp(p,a[1])/(R[i].t-R[i-1].t);
      p.sp=v!=null&&v<=12?v:null;
      if(p.sp!=null){top=Math.max(top,p.sp);
        if(p.sp>=7){run++;if(run===1)runT=R[i].t}
        else{if(run&&R[i-1].t-runT+S.step>=1)sprints++;run=0}}
    });
    if(run&&arr.length&&R[arr[arr.length-1][0]].t-runT+S.step>=1)sprints++;
    S.tracks.set(id,{id,team:arr[0][1].team,top,sprints,n:arr.length});
  }
  const poss=[0,0],pass=[0,0];let last=null,before=null;
  for(const r of R){
    if(before&&!joined(before,r))last=null;before=r;
    r.own=null;
    if(r.ball){let bd=2.5;for(const p of r.pl)if(p.team<2){const d=Math.hypot(p.x-r.ball.x,p.y-r.ball.y);if(d<bd){bd=d;r.own={id:p.id,team:p.team}}}}
    if(r.own){poss[r.own.team]++;if(last&&last.team===r.own.team&&last.id!==r.own.id)pass[r.own.team]++;last=r.own}
    r.cum={poss:poss.slice(),pass:pass.slice()};
    r._sp=null;
  }
  S.heat=null;S.ver++;
}
function attackDirs(){return S.atk}
function outfield(r,team){
  const pl=r.pl.filter(p=>p.team===team);if(pl.length<2)return{pl:[],gk:null};
  const dir=S.atk[team],gx=-dir*S.L/2,dep=p=>(p.x-gx)*dir;
  pl.sort((a,b)=>dep(a)-dep(b));
  let gk=null;
  if(pl.length>=2&&dep(pl[0])<=16.5&&dep(pl[1])-dep(pl[0])>=3){gk=pl[0];pl.shift()}
  return{pl,gk};
}
function spaceOf(r){
  if(r._sp&&r._spv===S.ver)return r._sp;
  const L=Math.floor(S.L),W=Math.floor(S.W),grid=new Uint8Array(L*W),pl=r.pl.filter(p=>p.team<2);
  const n=[0,0];pl.forEach(p=>n[p.team]++);
  const res={grid,share:null,L,W};
  if(n[0]>=3&&n[1]>=3){
    const cnt=[0,0];let vis=0;
    for(let j=0;j<W;j++)for(let i=0;i<L;i++){
      const x=i+0.5-L/2,y=j+0.5-W/2,q=proj(r.P,x,y);
      if(!(q[2]>0)||q[0]<0||q[1]<0||q[0]>cvs.width||q[1]>cvs.height)continue;
      vis++;
      let b=1e9,bt=-1,tie=false;
      for(const p of pl){const d=(p.x-x)*(p.x-x)+(p.y-y)*(p.y-y);if(d<b-1e-9){b=d;bt=p.team;tie=false}else if(Math.abs(d-b)<=1e-9&&p.team!==bt)tie=true}
      if(!tie){grid[j*L+i]=bt+1;cnt[bt]++}
    }
    if(vis)res.share=[cnt[0]/vis,cnt[1]/vis];
  }
  r._sp=res;r._spv=S.ver;return res;
}
function hull(pts){
  const p=pts.map(q=>[q.x,q.y]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);if(p.length<3)return p;
  const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),lo=[],up=[];
  for(const q of p){while(lo.length>=2&&cr(lo[lo.length-2],lo[lo.length-1],q)<=0)lo.pop();lo.push(q)}
  for(let i=p.length-1;i>=0;i--){const q=p[i];while(up.length>=2&&cr(up[up.length-2],up[up.length-1],q)<=0)up.pop();up.push(q)}
  lo.pop();up.pop();return lo.concat(up);
}
function shapeOf(r,team){
  const o=outfield(r,team);if(o.pl.length<4)return null;
  const h=hull(o.pl);if(h.length<3)return null;
  let area=0;for(let i=0;i<h.length;i++){const a=h[i],b=h[(i+1)%h.length];area+=a[0]*b[1]-b[0]*a[1]}
  const xs=o.pl.map(p=>p.x),ys=o.pl.map(p=>p.y),dir=S.atk[team],gx=-dir*S.L/2;
  const back=o.pl.reduce((m,p)=>(p.x-gx)*dir<(m.x-gx)*dir?p:m,o.pl[0]),depth=(back.x-gx)*dir;
  /* la línea solo se muestra si la defensa completa cabe en la imagen */
  let vis=true;
  for(const yy of[-S.W/2+0.5,S.W/2-0.5]){const q=proj(r.P,back.x-dir*5,yy);if(!(q[2]>0)||q[0]<0||q[1]<0||q[0]>cvs.width||q[1]>cvs.height)vis=false}
  return{hull:h,width:Math.max(...ys)-Math.min(...ys),length:Math.max(...xs)-Math.min(...xs),area:Math.abs(area)/2,line:{x:back.x,depth,vis},n:o.pl.length};
}
function heatOf(team){
  if(!S.rec)return null;
  S.heat=S.heat||{};if(S.heat[team]&&S.heat.v===S.ver)return S.heat[team];
  if(S.heat.v!==S.ver){S.heat={v:S.ver}}
  const L=Math.floor(S.L),W=Math.floor(S.W),g=new Float32Array(L*W),sg=3;let mx=0;
  for(const r of S.rec)for(const p of r.pl)if(p.team===team){
    const ci=Math.floor(p.x+L/2),cj=Math.floor(p.y+W/2);
    for(let j=Math.max(0,cj-8);j<=Math.min(W-1,cj+8);j++)for(let i=Math.max(0,ci-8);i<=Math.min(L-1,ci+8);i++){
      const d2=(i+0.5-L/2-p.x)**2+(j+0.5-W/2-p.y)**2;g[j*L+i]+=Math.exp(-d2/(2*sg*sg))}
  }
  for(const v of g)mx=Math.max(mx,v);
  S.heat[team]={g,mx,L,W};return S.heat[team];
}

/* ---------- interpolación en el tiempo ---------- */
function frameAt(t){
  const R=S.rec;if(!R||!R.length||S.busy)return null;
  if(t<R[0].t-1e-3||t>R[R.length-1].t+1.01)return null;
  let i=0;while(i<R.length-1&&R[i+1].t<=t+1e-6)i++;
  const a=R[i],b=R[i+1]&&joined(a,R[i+1])?R[i+1]:null;
  if(!b&&t>a.t+S.step*0.5)return null;
  if(!b)return{a,b:null,u:0,near:a,i,P:a.P,t};
  const u=clamp((t-a.t)/(b.t-a.t),0,1);
  return{a,b,u,near:u<0.5?a:b,i:u<0.5?i:i+1,P:a.P.map((v,k)=>v+(b.P[k]-v)*u),t};
}
function playersAt(F){
  const map=new Map(F.b?F.b.pl.map(p=>[p.id,p]):[]);
  return F.near.pl.map(p=>{
    const o=F.near===F.a?map.get(p.id):F.a.pl.find(q=>q.id===p.id);
    let x=p.x,y=p.y;
    if(o){const p0=F.near===F.a?p:o,p1=F.near===F.a?o:p;x=p0.x+(p1.x-p0.x)*F.u;y=p0.y+(p1.y-p0.y)*F.u}
    return{id:p.id,team:p.team,x,y,sp:p.sp,src:p};
  });
}
function ballAt(F){
  const a=F.a.ball,b=F.b&&F.b.ball;
  if(a&&b)return{x:a.x+(b.x-a.x)*F.u,y:a.y+(b.y-a.y)*F.u};
  return F.near.ball?{x:F.near.ball.x,y:F.near.ball.y}:null;
}

/* ---------- dibujo sobre el video ---------- */
const unit=()=>cvs.width/1280;
function ringPath(g,P,x,y,r){
  g.beginPath();
  for(let i=0;i<=20;i++){const t=i/20*Math.PI*2,q=proj(P,x+r*Math.cos(t),y+r*Math.sin(t));if(!isFinite(q[0]))return false;i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])}
  return true;
}
A.under=function(g,t){
  const F=frameAt(t);S.F=F;if(!F)return;
  const P=F.P,u=unit(),pl=playersAt(F);
  if(S.show.space){
    const sp=spaceOf(F.near);
    if(sp.share){
      g.save();g.globalAlpha=0.3;
      for(let j=0;j<sp.W;j+=2)for(let i=0;i<sp.L;i+=2){
        const v=sp.grid[j*sp.L+i];if(!v)continue;
        const x0=i-sp.L/2,y0=j-sp.W/2,q=[proj(P,x0,y0),proj(P,x0+2,y0),proj(P,x0+2,y0+2),proj(P,x0,y0+2)];
        if(q.some(a=>!(a[2]>0)))continue;
        g.fillStyle=teamCss(v-1);g.beginPath();q.forEach((a,k)=>k?g.lineTo(a[0],a[1]):g.moveTo(a[0],a[1]));g.fill();
      }
      g.restore();
    }
  }
  if(S.show.shape)for(const tm of[0,1]){
    const sh=shapeOf(F.near,tm);if(!sh)continue;
    g.save();g.strokeStyle=teamCss(tm);g.fillStyle=teamCss(tm,0.12);g.lineWidth=3*u;g.setLineDash([10*u,6*u]);
    g.beginPath();sh.hull.forEach((q,k)=>{const a=proj(P,q[0],q[1]);k?g.lineTo(a[0],a[1]):g.moveTo(a[0],a[1])});g.closePath();g.fill();g.stroke();g.restore();
  }
  if(S.show.lines)for(const tm of[0,1]){
    const sh=shapeOf(F.near,tm);if(!sh||!sh.line.vis)continue;
    const a=proj(P,sh.line.x,-S.W/2),b=proj(P,sh.line.x,S.W/2);
    g.save();g.strokeStyle=teamCss(tm);g.lineWidth=4*u;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();g.restore();
  }
  if(S.show.trails){
    const byId=new Map();
    for(const r of S.rec){if(r.t>t+1e-6||r.t<t-4)continue;for(const p of r.pl){let a=byId.get(p.id);if(!a)byId.set(p.id,a=[]);a.push(p)}}
    g.save();g.lineWidth=3*u;g.lineJoin="round";
    for(const p of pl){
      const a=byId.get(p.id)||[];if(a.length<1)continue;
      g.strokeStyle=teamCss(p.team,0.8);g.beginPath();
      a.concat([{x:p.x,y:p.y}]).forEach((q,k)=>{const c=proj(P,q.x,q.y);k?g.lineTo(c[0],c[1]):g.moveTo(c[0],c[1])});g.stroke();
    }
    g.restore();
  }
  if(S.show.players){
    g.save();g.lineWidth=3*u;
    for(const p of pl){
      if(!ringPath(g,P,p.x,p.y,0.7))continue;
      const sel=S.sel&&S.sel.id===p.id;
      g.fillStyle=teamCss(p.team,0.32);g.fill();g.strokeStyle=sel?"#fff":teamCss(p.team);g.lineWidth=(sel?5:3)*u;g.stroke();
      if(S.show.label!=="none"){
        const f=proj(P,p.x,p.y),top=proj(P,p.x,p.y-1.1);
        const txt=S.show.label==="speed"?(p.sp!=null?String(Math.round(p.sp*3.6)):""):String(p.id);
        if(txt){
          g.font=`bold ${15*u}px system-ui,sans-serif`;g.textAlign="center";g.textBaseline="bottom";
          const ty=Math.min(f[1],top[1])-6*u;
          g.lineWidth=4*u;g.strokeStyle="rgba(0,0,0,.75)";g.strokeText(txt,f[0],ty);
          g.fillStyle=S.show.label==="speed"&&p.sp>=7?"#ffb020":"#fff";g.fillText(txt,f[0],ty);
        }
      }
    }
    g.restore();
  }
  if(S.show.ball){
    const b=ballAt(F);
    if(b){const q=proj(P,b.x,b.y);g.save();g.beginPath();g.arc(q[0],q[1],7*u,0,7);g.fillStyle="#fff";g.fill();g.lineWidth=3*u;g.strokeStyle="#111";g.stroke();g.restore()}
  }
};
function hud(g,F,x,y,w,u){
  const c=F.near.cum;if(!c)return 0;
  const tot=c.poss[0]+c.poss[1],pc=i=>tot?Math.round(100*c.poss[i]/tot)+"%":"–";
  g.save();g.fillStyle="rgba(10,15,13,.82)";g.fillRect(x,y,w,52*u);
  g.font=`bold ${15*u}px system-ui,sans-serif`;g.textBaseline="middle";
  g.textAlign="left";g.fillStyle="#9fb2aa";g.fillText(window.tr?tr("Posesión"):"Posesión",x+8*u,y+14*u);g.fillText(window.tr?tr("Pases"):"Pases",x+8*u,y+38*u);
  g.textAlign="right";
  g.fillStyle=teamCss(0);g.fillText(pc(0),x+w*0.66,y+14*u);g.fillText(String(c.pass[0]),x+w*0.66,y+38*u);
  g.fillStyle=teamCss(1);g.fillText(pc(1),x+w-8*u,y+14*u);g.fillText(String(c.pass[1]),x+w-8*u,y+38*u);
  g.restore();return 52*u;
}
A.over=function(g,t){
  const F=S.F;
  if(S.tool==="calib"||tool==="calib")drawCalib(g);
  if(!F)return;
  const u=unit();
  hud(g,F,cvs.width-190*u-12*u,12*u,190*u,u);
  if(S.show.pitch==="corner"||(S.show.pitch==="side"&&!rec)){
    const w=Math.round(cvs.width*0.3),h=Math.round(w*S.W/S.L+12*u),x=12*u,y=cvs.height-h-12*u;
    g.save();pitchPanel(g,x,y,w,h,F);g.restore();
  }
};

/* ---------- cancha 2D ---------- */
function pitchPanel(g,x0,y0,w,h,F){
  const m=8,k=Math.min((w-2*m)/S.L,(h-2*m)/S.W),ox=x0+(w-S.L*k)/2,oy=y0+(h-S.W*k)/2;
  const X=px=>ox+(px+S.L/2)*k,Y=py=>oy+(py+S.W/2)*k,u=Math.max(1,k/6);
  g.fillStyle="#0f1d15";g.fillRect(x0,y0,w,h);
  g.fillStyle="#1d5c34";g.fillRect(ox,oy,S.L*k,S.W*k);
  g.strokeStyle="rgba(255,255,255,.85)";g.lineWidth=Math.max(1,k*0.25);
  g.strokeRect(ox,oy,S.L*k,S.W*k);
  g.beginPath();g.moveTo(X(0),oy);g.lineTo(X(0),oy+S.W*k);g.stroke();
  g.beginPath();g.arc(X(0),Y(0),9.15*k,0,7);g.stroke();
  for(const s of[-1,1]){
    const gx=s*S.L/2;
    for(const[d,wd]of[[16.5,20.16],[5.5,9.16]]){const xx=gx-s*d;g.strokeRect(Math.min(X(gx),X(xx)),Y(-wd),Math.abs(X(xx)-X(gx)),2*wd*k)}
  }
  const P=F.P,pl=playersAt(F);
  const heat=S.show.heat===""?null:heatOf(+S.show.heat);
  if(heat){
    for(let j=0;j<heat.W;j++)for(let i=0;i<heat.L;i++){const v=heat.g[j*heat.L+i]/(heat.mx||1);if(v<0.05)continue;
      g.fillStyle=`rgba(${S.teams[+S.show.heat].rgb.join(",")},${(v*0.75).toFixed(2)})`;g.fillRect(ox+i*k,oy+j*k,k+0.5,k+0.5)}
  }
  if(S.show.space){
    const sp=spaceOf(F.near);
    if(sp.share){g.globalAlpha=0.35;for(let j=0;j<sp.W;j++)for(let i=0;i<sp.L;i++){const v=sp.grid[j*sp.L+i];if(!v)continue;g.fillStyle=teamCss(v-1);g.fillRect(ox+i*k,oy+j*k,k+0.5,k+0.5)}g.globalAlpha=1}
  }
  /* zona fuera de la cámara */
  g.fillStyle="rgba(0,0,0,.22)";
  for(let j=0;j<S.W;j+=2)for(let i=0;i<S.L;i+=2){
    const q=proj(P,i+1-S.L/2,j+1-S.W/2);
    if(!(q[2]>0)||q[0]<0||q[1]<0||q[0]>cvs.width||q[1]>cvs.height)g.fillRect(ox+i*k,oy+j*k,2*k+0.5,2*k+0.5);
  }
  for(const tm of[0,1]){
    const sh=(S.show.shape||S.show.lines)?shapeOf(F.near,tm):null;if(!sh)continue;
    g.strokeStyle=teamCss(tm);g.lineWidth=Math.max(1.5,k*0.3);
    if(S.show.shape){g.setLineDash([4,3]);g.beginPath();sh.hull.forEach((q,i)=>i?g.lineTo(X(q[0]),Y(q[1])):g.moveTo(X(q[0]),Y(q[1])));g.closePath();g.stroke();g.setLineDash([])}
    if(S.show.lines&&sh.line.vis){g.beginPath();g.moveTo(X(sh.line.x),Y(-S.W/2));g.lineTo(X(sh.line.x),Y(S.W/2));g.lineWidth=Math.max(2,k*0.5);g.stroke()}
  }
  if(S.show.trails){
    const byId=new Map();
    for(const r of S.rec){if(r.t>F.t+1e-6||r.t<F.t-4)continue;for(const p of r.pl){let a=byId.get(p.id);if(!a)byId.set(p.id,a=[]);a.push(p)}}
    g.lineWidth=Math.max(1.5,k*0.3);
    for(const p of pl){const a=byId.get(p.id)||[];g.strokeStyle=teamCss(p.team,.8);g.beginPath();a.concat([p]).forEach((q,i)=>i?g.lineTo(X(q.x),Y(q.y)):g.moveTo(X(q.x),Y(q.y)));g.stroke()}
  }
  if(S.show.players)for(const p of pl){
    g.beginPath();g.arc(X(p.x),Y(p.y),Math.max(3,k*0.9),0,7);g.fillStyle=teamCss(p.team);g.fill();
    g.lineWidth=1.5;g.strokeStyle=S.sel&&S.sel.id===p.id?"#fff":"#111";g.stroke();
    if(S.show.label!=="none"&&k>=5){g.fillStyle="#fff";g.font=`bold ${Math.max(9,k*1.3)}px system-ui,sans-serif`;g.textAlign="center";g.textBaseline="bottom";
      g.fillText(S.show.label==="speed"?(p.sp!=null?Math.round(p.sp*3.6):""):p.id,X(p.x),Y(p.y)-k*1.1)}
  }
  if(S.show.ball){const b=ballAt(F);if(b){g.beginPath();g.arc(X(b.x),Y(b.y),Math.max(2.5,k*0.6),0,7);g.fillStyle="#fff";g.fill();g.lineWidth=1.5;g.strokeStyle="#111";g.stroke()}}
}
/* exportación «al lado» */
A.sideOn=()=>S.show.pitch==="side"&&!!S.rec;
A.sideCanvas=()=>{
  const c=S.side||(S.side=document.createElement("canvas"));
  c.width=Math.round(cvs.width+cvs.height*0.98);c.height=cvs.height;return c;
};
A.compose=function(){
  if(!rec||!A.sideOn()||!S.F)return;
  const c=S.side;if(!c||c.width!==Math.round(cvs.width+cvs.height*0.98))return;
  const g=c.getContext("2d"),pw=c.width-cvs.width;
  g.fillStyle="#0f1412";g.fillRect(0,0,c.width,c.height);
  g.drawImage(cvs,0,0);
  const ph=Math.round(pw*S.W/S.L+16);
  pitchPanel(g,cvs.width,0,pw,ph,S.F);
  const u=unit();hud(g,S.F,cvs.width+12*u,ph+12*u,pw-24*u,u);
};

/* ---------- calibración manual ---------- */
function drawCalib(g){
  const u=unit(),lm=landmarks();
  g.save();
  const fit=S.fit;
  if(fit&&fit.P){
    g.strokeStyle="rgba(255,60,60,.95)";g.lineWidth=2.5*u;
    for(const ln of modelLines()){
      g.beginPath();let pen=false;
      for(const q of ln){const a=proj(fit.P,q[0],q[1]);
        if(!(a[2]>0)||Math.abs(a[0])>6000||Math.abs(a[1])>6000){pen=false;continue}
        pen?g.lineTo(a[0],a[1]):g.moveTo(a[0],a[1]);pen=true}
      g.stroke();
    }
  }
  g.font=`bold ${14*u}px system-ui,sans-serif`;g.textBaseline="bottom";
  for(const[k,p]of Object.entries(S.pts)){
    g.strokeStyle="#ffe14d";g.lineWidth=3*u;g.beginPath();g.moveTo(p[0]-9*u,p[1]);g.lineTo(p[0]+9*u,p[1]);g.moveTo(p[0],p[1]-9*u);g.lineTo(p[0],p[1]+9*u);g.stroke();
    g.fillStyle="#ffe14d";g.fillText(k,p[0]+8*u,p[1]-6*u);
  }
  g.restore();
}
const calCv=()=>$("calCv");
function drawDiagram(){
  const c=calCv();if(!c)return;const g=c.getContext("2d"),w=c.width,h=c.height,m=12,k=Math.min((w-2*m)/S.L,(h-2*m)/S.W);
  const X=x=>w/2+x*k,Y=y=>h/2+y*k;
  g.fillStyle="#1d5c34";g.fillRect(0,0,w,h);g.strokeStyle="#fff";g.lineWidth=1.2;
  g.strokeRect(X(-S.L/2),Y(-S.W/2),S.L*k,S.W*k);g.beginPath();g.moveTo(X(0),Y(-S.W/2));g.lineTo(X(0),Y(S.W/2));g.stroke();
  g.beginPath();g.arc(X(0),Y(0),9.15*k,0,7);g.stroke();
  for(const s of[-1,1])for(const[d,wd]of[[16.5,20.16],[5.5,9.16]]){const gx=s*S.L/2,xx=gx-s*d;g.strokeRect(Math.min(X(gx),X(xx)),Y(-wd),Math.abs(X(xx)-X(gx)),2*wd*k)}
  g.fillStyle="#cfe9d8";g.font="10px system-ui";g.textAlign="center";g.fillText(window.tr?tr("▲ banda lejana (arriba en la imagen)"):"▲ banda lejana (arriba en la imagen)",w/2,10);
  for(const[name,p]of Object.entries(landmarks())){
    g.beginPath();g.arc(X(p[0]),Y(p[1]),S.cur===name?6:4,0,7);
    g.fillStyle=S.cur===name?"#ffe14d":S.pts[name]?"#3ddc84":"#fff";g.fill();g.strokeStyle="#000";g.lineWidth=1;g.stroke();
  }
}
function calibStatus(m){$("calMsg").textContent=m}
function refit(){
  const lm=landmarks(),names=Object.keys(S.pts);S.fit=null;
  if(names.length<4){calibStatus(`Puntos marcados: ${names.length}. Necesito al menos 4, repartidos por la cancha.`);return}
  const f=fitHomog(names.map(n=>lm[n]),names.map(n=>S.pts[n]),names.length>4?C().RANSAC:0,10);
  if(!f.H){calibStatus("Esos puntos no forman una cancha válida. Revisa que no estén en línea recta.");return}
  const q=[proj(f.H,-10,-10),proj(f.H,10,-10),proj(f.H,10,10)],cr=(q[1][0]-q[0][0])*(q[2][1]-q[0][1])-(q[1][1]-q[0][1])*(q[2][0]-q[0][0]);
  if(!(cr>0)){calibStatus("El ajuste sale en espejo: revisa que el lado de arriba del diagrama sea la banda lejana.");return}
  S.fit={P:f.H,inl:f.inl};calibStatus(`Ajuste con ${f.inl} de ${names.length} puntos. Revisa las líneas rojas y pulsa «Ajustar a las líneas».`);
}
async function snapToLines(){
  if(!S.fit)return calibStatus("Marca primero 4 puntos o más.");
  calibStatus("Ajustando a las líneas pintadas…");
  await needCV();
  await seekEl(video,S.calT);
  const img=analyseImage(grab(video)),rf=refine(mul(SC05,S.fit.P),img,[16,10,6,4,3]);img.gray.delete();
  if(rf.n<40||rf.med>3){calibStatus("No pude ajustar a las líneas con estos puntos. Corrige los puntos o usa «Guardar cancha» tal cual.");return}
  S.fit={P:norm9(mul(SC2,rf.P)),inl:rf.n};dirty=true;
  calibStatus(`Ajustado a las líneas (error ${rf.med.toFixed(1)} px). Si coincide, pulsa «Guardar cancha».`);
}
function saveCalib(){
  if(!S.fit)return calibStatus("Todavía no hay un ajuste válido.");
  S.calib={t:S.calT,P:S.fit.P.slice()};S.sel=null;persist();
  calibStatus("Cancha guardada. Ahora pulsa «2. Analizar recorte».");
  $("aStatus").textContent="Cancha lista en "+fmt(S.calT)+".";
  if(inT>S.calT){inT=S.calT;changed()}
  dirty=true;
}

/* ---------- interacción ---------- */
function nearestRec(t){const R=S.rec;if(!R||!R.length)return null;let b=R[0];for(const r of R)if(Math.abs(r.t-t)<Math.abs(b.t-t))b=r;return b}
A.snap=function(dir){
  const R=S.rec;if(!R)return;
  let t=video.currentTime,i=R.indexOf(nearestRec(t));
  if(dir)i=clamp(i+dir,0,R.length-1);
  if(Math.abs(R[i].t-t)>1e-3){hold=null;video.pause();video.currentTime=R[i].t}
  S.sel=null;dirty=true;
};
function hitPlayer(p,F){
  let best=null,bd=28*unit();
  for(const q of F.near.pl){const d=Math.hypot(q.px-p[0],q.py-p[1]-0);const d2=Math.hypot(q.px-p[0],q.py-p[1]);if(d2<bd){bd=d2;best=q}}
  return best;
}
function recPoint(r,p){const g=proj(inv(r.P),p[0],p[1]);return isFinite(g[0])?g:null}
A.pointer=function(type,p){
  if(mode!=="video"||!videoName)return false;
  if(tool==="calib"){
    if(type==="down"){
      if(!S.cvReady){calibStatus("Todavía cargando OpenCV, espera unos segundos.");return true}
      if(!S.cur){calibStatus("Primero toca un punto del diagrama (derecha) y luego el mismo punto en el video.");return true}
      if(Object.keys(S.pts).length&&Math.abs(S.calT-video.currentTime)>1e-3){S.pts={};S.fit=null}
      S.calT=video.currentTime;S.pts[S.cur]=p;S.cur=null;refit();drawDiagram();
    }
    return true;
  }
  if(tool!=="pmove"&&tool!=="padd"&&tool!=="pball")return false;
  if(!S.rec)return type==="down"?(say("Primero analiza el recorte (aunque sea «solo cámara»)."),true):true;
  if(type==="down"){
    let F=frameAt(video.currentTime);
    if(!F||Math.abs(F.near.t-video.currentTime)>1e-3){A.snap();F=frameAt(video.currentTime)}
    if(!F)return true;
    const r=F.near;
    if(tool==="pball"){
      pushHist(r);const g=recPoint(r,p);if(!g)return true;
      r.ball={x:g[0],y:g[1],px:p[0],py:p[1]};derive();persist();renderStats();return true;
    }
    if(tool==="padd"){
      pushHist(r);const g=recPoint(r,p);if(!g)return true;
      const id=Math.max(0,...S.rec.flatMap(q=>q.pl.map(z=>z.id)))+1,team=+$("aTeam").value;
      r.pl.push({id,x:g[0],y:g[1],px:p[0],py:p[1],team});derive();persist();renderStats();return true;
    }
    const hit=hitPlayer(p,F);
    S.sel=hit||null;
    if(hit){pushHist(r);S.drag={p:hit,r}}
    $("aTeam").value=hit?String(hit.team):$("aTeam").value;
    renderStats();return true;
  }
  if(type==="move"&&S.drag){
    const{p:pl,r}=S.drag,g=recPoint(r,p);if(g){pl.px=p[0];pl.py=p[1];pl.x=g[0];pl.y=g[1]}return true;
  }
  if(type==="up"&&S.drag){S.drag=null;derive();persist();renderStats();return true}
  return type!=="up"||false;
};
function pushHist(r){S.hist.push({r,pl:JSON.parse(JSON.stringify(r.pl)),ball:r.ball?{...r.ball}:null});if(S.hist.length>40)S.hist.shift()}
A.undoEdit=function(){const h=S.hist.pop();if(!h)return say("No hay ediciones de jugadores que deshacer.");h.r.pl=h.pl;h.r.ball=h.ball;S.sel=null;derive();persist();renderStats();dirty=true};
A.removeSel=function(){
  if(!S.rec)return false;
  if(tool==="pball"){const F=frameAt(video.currentTime);if(!F)return false;pushHist(F.near);F.near.ball=null;derive();persist();renderStats();dirty=true;return true}
  if(!S.sel||(tool!=="pmove"&&tool!=="padd"))return false;
  const F=frameAt(video.currentTime);if(!F)return false;
  pushHist(F.near);F.near.pl=F.near.pl.filter(q=>q.id!==S.sel.id);S.sel=null;derive();persist();renderStats();dirty=true;return true;
};
function setSelTeam(t){
  if(!S.sel||!S.rec)return say("Toca un jugador con «Editar jugadores» para cambiarle el equipo.");
  for(const r of S.rec)for(const p of r.pl)if(p.id===S.sel.id)p.team=t;
  derive();persist();renderStats();dirty=true;
}

/* ---------- panel de estadísticas ---------- */
function renderStats(){
  const box=$("statbox");if(!box)return;box.textContent="";
  if(!S.rec){box.textContent="Marca la cancha y analiza el recorte para ver estadísticas.";return}
  const F=frameAt(video.currentTime)||{near:S.rec[0],t:S.rec[0].t,P:S.rec[0].P,a:S.rec[0],b:null};
  const r=F.near,sp=spaceOf(r),c=r.cum||{poss:[0,0],pass:[0,0]},tot=c.poss[0]+c.poss[1];
  const rows=[["",["Equipo A","Equipo B"]]];
  rows.push(["Jugadores en cuadro",[0,1].map(t=>r.pl.filter(p=>p.team===t).length)]);
  rows.push(["Posesión",[0,1].map(t=>tot?Math.round(100*c.poss[t]/tot)+"%":"–")]);
  rows.push(["Pases",[0,1].map(t=>c.pass[t])]);
  rows.push(["Espacio (visible)",[0,1].map(t=>sp.share?Math.round(sp.share[t]*100)+"%":"–")]);
  const sh=[0,1].map(t=>shapeOf(r,t));
  rows.push(["Ancho",sh.map(s=>s?s.width.toFixed(0)+" m":"–")]);
  rows.push(["Largo",sh.map(s=>s?s.length.toFixed(0)+" m":"–")]);
  rows.push(["Área",sh.map(s=>s?s.area.toFixed(0)+" m²":"–")]);
  rows.push(["Línea defensiva",sh.map(s=>s?(s.line.vis?s.line.depth.toFixed(0)+" m":"fuera de cuadro"):"–")]);
  const tt=[0,1].map(t=>[...S.tracks.values()].filter(x=>x.team===t));
  rows.push(["Velocidad máx.",tt.map(a=>a.length?Math.round(Math.max(...a.map(x=>x.top))*3.6)+" km/h":"–")]);
  rows.push(["Sprints",tt.map(a=>a.reduce((s,x)=>s+x.sprints,0))]);
  const tb=document.createElement("table");tb.style.cssText="width:100%;border-collapse:collapse;font-size:12px";
  rows.forEach(([name,vals],i)=>{
    const tr=document.createElement("tr");
    const th=document.createElement("td");th.textContent=name;th.style.cssText="color:#93a69e;padding:3px 0";tr.append(th);
    vals.forEach((v,k)=>{const td=document.createElement("td");td.textContent=v;td.style.cssText="text-align:right;padding:3px 0 3px 6px;font-weight:600;color:"+(i?"#e8efec":teamCss(k));tr.append(td)});
    tb.append(tr);
  });
  box.append(tb);
  const note=document.createElement("p");note.style.cssText="color:#93a69e;font-size:11px;margin:8px 0 0";
  note.textContent="Mide solo lo que sale en cámara. El balón casi nunca se detecta solo: usa «Marcar balón» para posesión y pases. Son aproximados."+(S.teamsFound?"":" No pude separar los equipos por color: usa «Editar jugadores» para asignarlos.");
  box.append(note);
}

/* ---------- persistencia ---------- */
const rnd=(a,n=2)=>a.map(v=>+v.toFixed(n));
A.serialize=function(){
  if(!S.calib)return null;
  return{v:1,L:S.L,W:S.W,calib:S.calib?{t:S.calib.t,P:rnd(S.calib.P,6)}:null,step:S.step,atk:S.atk,teams:S.teams,teamsFound:S.teamsFound,
    rec:S.rec?S.rec.map(r=>({t:+r.t.toFixed(3),P:rnd(r.P,6),ball:r.ball?{x:+r.ball.x.toFixed(2),y:+r.ball.y.toFixed(2),px:Math.round(r.ball.px),py:Math.round(r.ball.py)}:null,
      pl:r.pl.map(p=>({id:p.id,x:+p.x.toFixed(2),y:+p.y.toFixed(2),px:Math.round(p.px),py:Math.round(p.py),team:p.team}))})):null};
};
A.load=function(d){
  if(!d||d.v!==1)return;
  try{
    S.L=d.L;S.W=d.W;S.calib=d.calib;S.step=d.step;S.atk=d.atk;S.teams=d.teams;S.teamsFound=d.teamsFound;
    S.rec=d.rec?d.rec.map(r=>({t:r.t,P:r.P,ball:r.ball,pl:r.pl,d:[]})):null;
    if(S.rec)derive();
    $("aAtk").value=String(S.atk[0]);$("aL").value=S.L;$("aW").value=S.W;
    $("aStatus").textContent=S.rec?`Análisis cargado: ${S.rec.length} cuadros.`:"Cancha cargada.";
    renderStats();dirty=true;
  }catch(e){say("No pude cargar el análisis guardado.")}
};
/* IndexedDB: un análisis largo no cabe en localStorage */
let dbP=null;
const db=()=>dbP||(dbP=new Promise((res,rej)=>{const q=indexedDB.open("pizarra",1);q.onupgradeneeded=()=>q.result.createObjectStore("auto");q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)}));
const idb=(mode,fn)=>db().then(d=>new Promise((res,rej)=>{const tx=d.transaction("auto",mode),q=fn(tx.objectStore("auto"));tx.oncomplete=()=>res(q.result);tx.onerror=tx.onabort=()=>rej(tx.error)}));
function persist(){
  if(!videoName)return;
  const name=videoName,d=A.serialize();
  idb("readwrite",o=>d?o.put(d,name):o.delete(name)).then(()=>localStorage.removeItem("pizarra:auto:"+name)).catch(()=>say("No pude guardar el análisis en este navegador: usa «Guardar proyecto»."));
}
A.restore=async function(){
  const name=videoName,gen=S.gen;
  try{
    let d=await idb("readonly",o=>o.get(name)).catch(()=>null);
    if(!d)d=JSON.parse(localStorage.getItem("pizarra:auto:"+name));
    if(d&&S.gen===gen&&videoName===name)A.load(d);
  }catch(e){}
};
A.clear=function(){
  if(S.busy||!S.rec)return;
  if(!confirm(window.tr?tr("¿Borrar el análisis de este video?"):"¿Borrar el análisis de este video?"))return;
  S.rec=null;S.tracks=null;S.hist=[];S.sel=null;S.F=null;S.heat=null;persist();$("aStatus").textContent="";renderStats();dirty=true;
};
A.reset=function(){
  S.gen=(S.gen||0)+1;S.cancel=true;S.rec=null;S.calib=null;S.fit=null;S.pts={};S.cur=null;S.sel=null;S.hist=[];S.tracks=null;S.F=null;S.heat=null;
  if($("aStatus"))$("aStatus").textContent="";renderStats();
};

/* ---------- interfaz ---------- */
function setBusy(on){
  for(const id of["aCal","aRun","aEdit","aAdd","aBall","aDel","aPrev","aNext","aUndo","aQual"])$(id).disabled=on;
  $("aCancel").hidden=!on;
}
A.toolChanged=function(t){
  S.tool=t;
  $("calbox").hidden=t!=="calib";
  if(t==="calib"){
    drawDiagram();
    if(!S.cvReady){calibStatus("Cargando OpenCV (10 MB, solo la primera vez)…");needCV().then(()=>{calibStatus("Toca un punto del diagrama y luego ese mismo punto en el video (necesito 4 o más).");refit()}).catch(e=>calibStatus(String(e.message||e)))}
    else if(!Object.keys(S.pts).length)calibStatus("Toca un punto del diagrama y luego ese mismo punto en el video (necesito 4 o más).");
  }
  if(t==="pmove"||t==="padd"||t==="pball")A.snap();
  dirty=true;
};
function buildUI(){
  const bar=document.createElement("div");bar.className="bar";bar.id="autobar";
  bar.innerHTML=`<b>Análisis</b>
  <button id="aCal" data-t="calib">1. Marcar cancha</button>
  <select id="aQual" title="Calidad y velocidad">
    <option value="rapido|720|0.5">Rápido (2 por segundo)</option>
    <option value="normal|720|0.34">Normal (3 por segundo)</option>
    <option value="fino|540|0.34">Detallado (más lento)</option>
    <option value="cam|0|0.5">Solo cámara: jugadores a mano</option></select>
  <button id="aRun">2. Analizar recorte</button><button id="aClear">Borrar análisis</button><button id="aCancel" hidden>Cancelar análisis</button>
  <span id="aStatus" style="color:#3ddc84"></span>
  <div class="sep"></div><span>Ver:</span>
  <button id="vPl" class="on">Jugadores</button>
  <select id="vLab"><option value="id">Número</option><option value="speed">Velocidad</option><option value="none">Sin etiqueta</option></select>
  <button id="vTr">Rastros</button><button id="vSp">Espacio</button><button id="vLn">Línea defensiva</button><button id="vSh">Forma</button>
  <select id="vHeat"><option value="">Sin calor</option><option value="0">Calor equipo A</option><option value="1">Calor equipo B</option></select>
  <button id="vBall" class="on">Balón</button>
  <select id="vPitch"><option value="corner">Cancha 2D en la esquina</option><option value="side">Cancha 2D al lado (al exportar)</option><option value="off">Sin cancha 2D</option></select>
  <div class="sep"></div>
  <button id="aEdit" data-t="pmove">Editar jugadores</button><button id="aAdd" data-t="padd">Agregar jugador</button><button id="aBall" data-t="pball" title="Clic donde está el balón en cada cuadro analizado">Marcar balón</button>
  <select id="aTeam"><option value="0">Equipo A</option><option value="1">Equipo B</option><option value="2">Otro</option></select>
  <button id="aDel">Quitar jugador</button><button id="aUndo">Deshacer edición</button>
  <button id="aPrev">◂ cuadro analizado</button><button id="aNext">cuadro analizado ▸</button>
  <select id="aAtk" title="Hacia dónde ataca el equipo A"><option value="1">A ataca →</option><option value="-1">A ataca ←</option></select>`;
  document.getElementById("tools").after(bar);
  const side=document.getElementById("side"),panel=document.createElement("div");
  panel.innerHTML=`<div id="calbox" hidden style="border:1px solid #2b3833;border-radius:6px;padding:8px;margin-bottom:10px">
    <h2>Marcar la cancha</h2>
    <canvas id="calCv" width="240" height="160" style="width:100%;border-radius:4px;cursor:pointer"></canvas>
    <p id="calMsg" style="font-size:12px;color:#93a69e;margin:6px 0"></p>
    <div style="display:flex;gap:6px;align-items:center;font-size:12px">Largo <input id="aL" type="number" value="105" min="90" max="120" step="1"> Ancho <input id="aW" type="number" value="68" min="45" max="90" step="1"></div>
    <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px"><button id="cSnap">Ajustar a las líneas</button><button id="cSave">Guardar cancha</button><button id="cClear">Quitar puntos</button></div></div>
    <h2>Estadísticas</h2><div id="statbox" style="font-size:12px;color:#93a69e"></div>`;
  side.prepend(panel);
  const bind=(id,fn)=>$(id).addEventListener("click",fn);
  bind("aRun",analyze);bind("aCancel",()=>{S.cancel=true});
  for(const b of document.querySelectorAll("#autobar [data-t]"))b.onclick=()=>setTool(b.dataset.t);
  const tog=(id,key)=>bind(id,()=>{S.show[key]=!S.show[key];$(id).classList.toggle("on",S.show[key]);dirty=true});
  tog("vPl","players");tog("vTr","trails");tog("vSp","space");tog("vLn","lines");tog("vSh","shape");tog("vBall","ball");
  $("vLab").onchange=e=>{S.show.label=e.target.value;dirty=true};
  $("vHeat").onchange=e=>{S.show.heat=e.target.value;dirty=true};
  $("vPitch").onchange=e=>{S.show.pitch=e.target.value;dirty=true};
  $("aAtk").onchange=e=>{S.atk=[+e.target.value,-+e.target.value];S.ver++;if(S.rec)derive();renderStats();dirty=true};
  $("aTeam").onchange=e=>{if(S.sel)setSelTeam(+e.target.value)};
  bind("aDel",()=>{if(!A.removeSel())say("Con «Editar jugadores», toca un jugador y luego «Quitar jugador». Con «Marcar balón», quita el balón del cuadro.")});
  bind("aUndo",A.undoEdit);bind("aPrev",()=>A.snap(-1));bind("aNext",()=>A.snap(1));
  bind("cSnap",snapToLines);bind("cSave",saveCalib);
  bind("aClear",()=>A.clear());
  bind("cClear",()=>{S.pts={};S.fit=null;S.cur=null;drawDiagram();calibStatus("Puntos borrados.");dirty=true});
  $("aL").onchange=()=>{S.L=clamp(+$("aL").value||105,90,120);S.fit=null;refit();drawDiagram();dirty=true};
  $("aW").onchange=()=>{S.W=clamp(+$("aW").value||68,45,90);S.fit=null;refit();drawDiagram();dirty=true};
  calCv().addEventListener("click",e=>{
    const c=calCv(),r=c.getBoundingClientRect(),x=(e.clientX-r.left)*c.width/r.width,y=(e.clientY-r.top)*c.height/r.height,m=12,k=Math.min((c.width-2*m)/S.L,(c.height-2*m)/S.W);
    let best=null,bd=14;
    for(const[n,p]of Object.entries(landmarks())){const d=Math.hypot(c.width/2+p[0]*k-x,c.height/2+p[1]*k-y);if(d<bd){bd=d;best=n}}
    if(best){if(e.shiftKey){delete S.pts[best];refit()}else{S.cur=best;calibStatus("Ahora toca ese punto en el video.")}drawDiagram();dirty=true}
  });
  addEventListener("langchange",()=>{dirty=true;if(S.rec)renderStats()});
  if(location.protocol==="file:")$("aStatus").textContent="Abierto como archivo: la detección automática solo funciona desde la dirección web.";
  renderStats();
}
A.state=S;A.needCV=needCV;A.needDetector=needDetector;
const _setTool=window.setTool;
window.setTool=function(t){_setTool(t);A.toolChanged(t)};
let lastIdx=-2;
const _paint=A.over;
A.over=function(g,t){_paint(g,t);const i=S.F?S.F.i:-1;if(i!==lastIdx){lastIdx=i;renderStats()}};
buildUI();
})();
