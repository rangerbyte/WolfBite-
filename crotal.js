/* Informe Lobo: lee el número de crotal de una foto. Todo ocurre en el propio móvil: la foto no se envía ni se guarda.
   Lector: Tesseract.js 7 (licencia Apache 2.0), en la carpeta «lector». */
const LECTOR=['tesseract.min.js','worker.min.js','tesseract-core-simd-lstm.wasm.js','eng.traineddata.gz'].map(f=>'lector/'+f);
const CACHE_LECTOR='informelobo-lector-7'; // el mismo nombre que en sw.js
const crotal={k:null,img:null,zona:null,turno:0,worker:null};

// Deja el lector guardado para usarlo sin cobertura
async function guardaLector(){
  if(!self.caches)return;const c=await caches.open(CACHE_LECTOR);
  for(const f of LECTOR)if(!await c.match(f))await c.add(f);
}
function lector(){
  return crotal.worker??=(async()=>{
    if(!self.Tesseract)await new Promise((ok,mal)=>{const s=document.createElement('script');s.src=LECTOR[0];s.onload=ok;s.onerror=()=>{s.remove();mal(Error('lector'))};document.head.append(s)});
    const url=f=>new URL(f,location.href).href;
    const w=await Tesseract.createWorker('eng',1,{workerPath:url(LECTOR[1]),corePath:url(LECTOR[2]),langPath:url('lector'),workerBlobURL:false,cacheMethod:'none',errorHandler:()=>{}});
    await w.setParameters({tessedit_char_whitelist:'ES0123456789',tessedit_pageseg_mode:'7',user_defined_dpi:'150'});return w;
  })().catch(e=>{crotal.worker=null;throw e});
}
function sueltaLector(){const w=crotal.worker;crotal.worker=null;w?.then(x=>x.terminate()).catch(()=>{})}

/* ---- Imagen ---- */
// Las cifras pequeñas y las grandes del crotal se leen mal juntas: se buscan las manchas con forma de letra, se agrupan
// en renglones y cada renglón se dibuja limpio (sin código de barras ni fondo), recto y a tamaño fijo.
function renglones(img,z,ventana){
  const e=Math.min(3,1400/Math.max(z.w,z.h)),W=Math.max(8,Math.round(z.w*e)),H=Math.max(8,Math.round(z.h*e)),n=W*H;
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';
  x.drawImage(img,z.x,z.y,z.w,z.h,0,0,W,H);const p=x.getImageData(0,0,W,H).data,g=new Float32Array(n);
  for(let i=0;i<n;i++)g[i]=.4*p[4*i]+.5*p[4*i+1]+.1*p[4*i+2];
  // Negro = más oscuro que la media de su alrededor (aguanta sombras y brillos)
  const S=new Float64Array((W+1)*(H+1)),r=Math.round(Math.max(W,H)/ventana),neg=new Uint8Array(n);
  for(let y=0;y<H;y++){let f=0;for(let i=0;i<W;i++){f+=g[y*W+i];S[(y+1)*(W+1)+i+1]=S[y*(W+1)+i+1]+f}}
  for(let y=0;y<H;y++)for(let i=0;i<W;i++){const a=Math.max(0,i-r),b=Math.min(W,i+r+1),c=Math.max(0,y-r),d=Math.min(H,y+r+1);
    if(g[y*W+i]*(b-a)*(d-c)<.78*(S[d*(W+1)+b]-S[c*(W+1)+b]-S[d*(W+1)+a]+S[c*(W+1)+a]))neg[y*W+i]=1}
  // Manchas unidas
  const et=new Int32Array(n),pila=new Int32Array(n),M=[];let k=0;
  for(let o=0;o<n;o++){if(!neg[o]||et[o])continue;let t=0,x0=W,x1=0,y0=H,y1=0,c=0;pila[t++]=o;et[o]=++k;
    while(t){const q=pila[--t],i=q%W,y=(q-i)/W;c++;if(i<x0)x0=i;if(i>x1)x1=i;if(y<y0)y0=y;if(y>y1)y1=y;
      for(let dy=-1;dy<2;dy++)for(let dx=-1;dx<2;dx++){const X=i+dx,Y=y+dy,m=Y*W+X;if(X>=0&&Y>=0&&X<W&&Y<H&&neg[m]&&!et[m]){et[m]=k;pila[t++]=m}}}
    const w=x1-x0+1,h=y1-y0+1,re=w/h,ll=c/(w*h);
    if(h>=14&&h<=H*.9&&re>.1&&re<1.15&&ll>.18&&!(ll>.9&&re<.16)&&x0>0&&y0>0&&x1<W-1&&y1<H-1)M.push({k,x0,x1,y0,y1,w,h,cx:(x0+x1)/2,cy:(y0+y1)/2,g:M.length})}
  if(M.length>1500)return[];
  // Renglones: vecinas de altura parecida y casi a la misma altura
  const raiz=i=>{while(M[i].g!==i)i=M[i].g;return i};
  for(let i=0;i<M.length;i++)for(let j=i+1;j<M.length;j++){const a=M[i],b=M[j],h=Math.max(a.h,b.h),dx=Math.abs(a.cx-b.cx);
    if(h/Math.min(a.h,b.h)<1.3&&dx<1.9*h&&Math.abs(a.cy-b.cy)<.12*h+.36*dx)M[raiz(j)].g=raiz(i)}
  const G={};M.forEach((m,i)=>(G[raiz(i)]??=[]).push(m));
  return Object.values(G).filter(l=>l.length>=2&&l.length<=20).map(l=>{
    const mx=l.reduce((s,m)=>s+m.cx,0)/l.length,my=l.reduce((s,m)=>s+m.cy,0)/l.length,sx=l.reduce((s,m)=>s+(m.cx-mx)**2,0);
    const ang=sx?Math.atan(l.reduce((s,m)=>s+(m.cx-mx)*(m.cy-my),0)/sx):0,h=l.map(m=>m.h).sort((a,b)=>a-b)[l.length>>1];
    const x0=Math.min(...l.map(m=>m.x0))-1,y0=Math.min(...l.map(m=>m.y0))-1,w=Math.max(...l.map(m=>m.x1))+2-x0,al=Math.max(...l.map(m=>m.y1))+2-y0;
    const c=document.createElement('canvas');c.width=w;c.height=al;const X=c.getContext('2d'),im=X.createImageData(w,al),ids=new Set(l.map(m=>m.k));
    for(let y=0;y<al;y++)for(let i=0;i<w;i++){const v=ids.has(et[(y+y0)*W+i+x0])?0:255,j=4*(y*w+i);im.data[j]=im.data[j+1]=im.data[j+2]=v;im.data[j+3]=255}
    X.putImageData(im,0,0);
    const f=44/h,s=document.createElement('canvas');s.width=Math.round(w*f+60);s.height=Math.round(44*1.35+50);const Y=s.getContext('2d');
    Y.fillStyle='#fff';Y.fillRect(0,0,s.width,s.height);Y.imageSmoothingQuality='high';Y.translate(s.width/2,s.height/2);Y.rotate(-ang);Y.scale(f,f);Y.drawImage(c,-w/2,-(my-y0)-Math.tan(ang)*(x0+w/2-mx));
    return{cv:s,cx:mx,cy:my,h,x0,x1:x0+w,n:l.length}});
}
// Une los renglones leídos. Un crotal español es ES + 12 cifras
function interpretaCrotal(R){
  let mejor={num:'',n:0,nota:-999};
  // Renglones a la misma altura: de izquierda a derecha; si no, de arriba abajo
  R=R.slice().sort((a,b)=>Math.abs(a.cy-b.cy)<.5*Math.min(a.h,b.h)?a.cx-b.cx:a.cy-b.cy);
  for(let i=0;i<R.length;i++)for(let j=i;j<R.length;j++){
    const L=R.slice(i,j+1),t=L.map(l=>l.t).join(''),es=t.match(/ES(\d{12})$/),d=es?es[1]:t.replace(/\D/g,'');if(!d)continue;
    const nota=L.reduce((s,l)=>s+l.conf,0)/L.length+(d.length===12?100:-Math.abs(12-d.length)*8)+(es?30:0);
    if(nota>mejor.nota)mejor={num:d.length===12?'ES'+d:d,n:d.length,nota}}
  return mejor;
}
async function leeCrotal(img,zona,sigue=()=>true){
  const w=await lector();let mejor={num:'',n:0,nota:-999};
  for(const ventana of[14,7,28]){
    const R=[];
    // Primero los renglones con las letras más grandes; como mucho 8, para no tardar
    for(const l of renglones(img,zona,ventana).sort((a,b)=>b.h*Math.min(b.n,6)-a.h*Math.min(a.n,6)).slice(0,8)){
      if(!sigue())return null;const{data}=await w.recognize(l.cv);
      const t=data.text.replace(/[^ES\d]/g,'');// La confianza que da el lector no es fiable con renglones mixtos: se comprueba que haya tantas letras como manchas
      const dif=Math.abs(t.length-l.n);if(/\d/.test(t)&&dif<=1&&(t.length>2||data.confidence>60))R.push({...l,t,conf:dif?55:90});
    }
    const r=interpretaCrotal(R);if(r.nota>mejor.nota)mejor=r;if(mejor.nota>=180)break;
  }
  return sigue()?mejor:null;
}

/* ---- Pantalla ---- */
const crotalAbierto=()=>$('#mCro').classList.contains('on');
function crotalFoto(k){crotal.k=k;$('#croFile').value='';$('#croFile').click()}
function crotalPinta(r){
  const cv=$('#croCv'),i=crotal.img,x=cv.getContext('2d');if(!i)return;
  if(cv.width!==i.width||cv.height!==i.height){cv.width=i.width;cv.height=i.height}
  x.drawImage(i,0,0);if(!r)return;
  x.fillStyle='#0007';x.fillRect(0,0,i.width,i.height);x.drawImage(i,r.x,r.y,r.w,r.h,r.x,r.y,r.w,r.h);
  x.strokeStyle='#ffd400';x.lineWidth=i.width/150;x.strokeRect(r.x,r.y,r.w,r.h);
}
async function crotalLee(){
  const t=++crotal.turno,inf=$('#croInfo'),i=crotal.img,z=crotal.zona||{x:0,y:0,w:i.width,h:i.height};
  inf.textContent='Leyendo el número…';$('#croNum').value='';
  let r;try{r=await leeCrotal(i,z,()=>t===crotal.turno&&crotalAbierto())}
  catch(e){if(t===crotal.turno)inf.textContent='⚠ No se pudo abrir el lector. La primera vez hace falta conexión. Puedes escribir el número mirando la foto.';return}
  if(!r||$('#croNum').value)return; // ya hay otra lectura en marcha o se ha escrito a mano
  $('#croNum').value=r.num;
  inf.textContent=r.n===12?'Comprueba el número con la foto antes de añadirlo.':(r.n?`⚠ Solo se leen ${r.n} cifras y un crotal suele llevar 12. `:'⚠ No se ha podido leer. ')+'Rodea el número con el dedo en la foto, o escríbelo a mano.';
}
function crotalPon(img){crotal.img=img;crotal.zona=null;crotalPinta();crotalLee()}
$('#croFile').onchange=async e=>{
  const f=e.target.files[0];if(!f)return;let im;const u=URL.createObjectURL(f);
  try{im=await cargaImg(u)}catch(_){alert('No se pudo abrir la foto.');return}finally{URL.revokeObjectURL(u)}
  const s=Math.min(1,2000/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(im.naturalWidth*s);c.height=Math.round(im.naturalHeight*s);
  c.getContext('2d').drawImage(im,0,0,c.width,c.height);
  if(!crotalAbierto()){$('#mCro').classList.add('on');history.pushState({cro:1},'')}
  crotalPon(c);
};
$('#croGira').onclick=()=>{const i=crotal.img;if(!i)return;const c=document.createElement('canvas');c.width=i.height;c.height=i.width;const x=c.getContext('2d');x.translate(c.width,0);x.rotate(Math.PI/2);x.drawImage(i,0,0);crotalPon(c)};
$('#croOtra').onclick=()=>crotalFoto(crotal.k);
function crotalLimpia(){$('#mCro').classList.remove('on');crotal.turno++;crotal.img=crotal.zona=null;$('#croCv').width=$('#croCv').height=1;sueltaLector()}
const crotalCierra=()=>{if(crotalAbierto()){crotalLimpia();history.back()}};
addEventListener('popstate',()=>{if(crotalAbierto())crotalLimpia()});
$('#croX').onclick=crotalCierra;
$('#croOk').onclick=()=>{
  const n=$('#croNum').value.replace(/\s+/g,' ').trim().toUpperCase(),a=(cur.data[crotal.k]||'').trim();
  if(!n){$('#croInfo').textContent='⚠ Escribe el número o rodéalo en la foto.';return}
  const ya=a.toUpperCase().split(/[\s,;]+/).includes(n);
  if(!ya)pon(crotal.k,a?a.replace(/[,;]$/,'')+', '+n:n);toast(ya?'Ese crotal ya estaba en la fila':'Crotal añadido');crotalCierra();
};
// Rodear el número con el dedo
{const cv=$('#croCv');let a=null,id=null;
  const pt=e=>{const b=cv.getBoundingClientRect(),q=(v,t,m)=>Math.max(0,Math.min(m,v/t*m));return[q(e.clientX-b.left,b.width,cv.width),q(e.clientY-b.top,b.height,cv.height)]};
  const caja=e=>{const[x,y]=pt(e);return{x:Math.min(x,a[0]),y:Math.min(y,a[1]),w:Math.abs(x-a[0]),h:Math.abs(y-a[1])}};
  cv.addEventListener('pointerdown',e=>{if(!crotal.img||a||e.button>0)return;e.preventDefault();try{cv.setPointerCapture(e.pointerId)}catch(_){}a=pt(e);id=e.pointerId});
  cv.addEventListener('pointermove',e=>{if(a&&e.pointerId===id)crotalPinta(caja(e))});
  cv.addEventListener('pointerup',e=>{if(!a||e.pointerId!==id)return;const r=caja(e);a=null;if(r.w<cv.width/25||r.h<cv.height/60){crotalPinta(crotal.zona);return}crotal.zona=r;crotalPinta(r);crotalLee()});
  cv.addEventListener('pointercancel',e=>{if(e.pointerId===id){a=null;crotalPinta(crotal.zona)}});
}
