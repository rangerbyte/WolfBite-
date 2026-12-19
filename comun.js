/* Informe Lobo: definición del impreso, dibujo, PDF y paquete del QR.
   Lo usan index.html (la app) y parte.html (lo que ve quien escanea el QR). */
const APP_VER='V.1.4';
const MESES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const PROVINCIAS=['Ávila','Burgos','León','Palencia','Salamanca','Segovia','Soria','Valladolid','Zamora'];

/* ================= DEFINICIÓN DEL FORMULARIO =================
   Coordenadas en píxeles del impreso original (1654 × 2339, A4 a 200 ppp).
   Textos:   at=[x, línea base, x final]   ·   area=[x0,y0,x1,y1,sangría de la 1.ª línea]
   Casillas: o=[[etiqueta, x centro, y centro],…]  ·  one = solo una, many = varias
   s=1: se recuerda del último informe. w: h=mitad, t=tercio
   ¡OJO! El QR envía los valores en este orden: si se añaden campos, subir PACK_VER. */
const SINO=(x1,x2,y)=>[['SI',x1,y],['NO',x2,y]];
const FORM=[
  {t:'1. Datos del siniestro',f:[
    {k:'reclamante',l:'Reclamante',at:[243,306,768]},
    {k:'nif',l:'NIF/NIE',w:'h',at:[874,307,1084],cap:'characters'},
    {k:'explotacion',l:'Código de explotación',w:'h',at:[1309,307,1528],cap:'characters'},
    {k:'dAviso',l:'Aviso · fecha',t:'date',w:'h',hk:'hAviso',at:[334,355,768]},
    {k:'hAviso',l:'Hora',t:'time',w:'h',dk:'dAviso'},
    {k:'dSiniestro',l:'Siniestro · fecha',t:'date',w:'h',hk:'hSiniestro',at:[1029,356,1528]},
    {k:'hSiniestro',l:'Hora',t:'time',w:'h',dk:'dSiniestro'},
    {k:'paraje',l:'Paraje',at:[198,403,768]},
    {k:'localidad',l:'Localidad',at:[890,404,1528]},
    {k:'termino',l:'Término municipal',mun:1,at:[301,451,768]},
    {k:'provincia',l:'Provincia',s:1,opts:PROVINCIAS,at:[886,452,1528]},
    {k:'datum',l:'Datum',gps:1,w:'h',s:1,opts:['ETRS89','WGS84','ED50'],at:[198,500,458]},
    {k:'huso',l:'Huso',w:'h',s:1,opts:['29','30'],at:[538,501,768]},
    {k:'utmx',l:'UTMX',w:'h',im:'decimal',at:[863,501,1122]},
    {k:'utmy',l:'UTMY',w:'h',im:'decimal',at:[1214,501,1528]},
    {k:'dInspeccion',l:'Inspección · fecha',t:'date',w:'h',hk:'hInspeccion',at:[379,549,768]},
    {k:'hInspeccion',l:'Hora',t:'time',w:'h',dk:'dInspeccion'},
  ]},
  {t:'Terreno y zona',f:[
    {k:'surDuero',l:'Sur del Duero',t:'one',o:SINO(973,1076,541)},
    {k:'terreno',l:'Tipo de terreno',t:'one',o:[['Coto de caza',359,589],['Reserva Regional de Caza',552,589],['Vedado no voluntario',870,589],['Vedado voluntario',1121.5,589]]},
    {k:'mup',l:'El siniestro se ha producido en Monte de Utilidad Pública',t:'one',o:SINO(696,932,636)},
    {k:'mupN',l:'N.º del monte (si la respuesta es SI)',im:'numeric',at:[776,641,880],c:1},
    {k:'pastoreo',l:'Autorización para el pastoreo en Monte de Utilidad Pública',t:'one',o:SINO(696,932,683)},
    {k:'presLobos',l:'Presencia confirmada de lobos en la zona',t:'one',o:SINO(551,654,736)},
    {k:'asilvestrados',l:'Noticias sobre perros asilvestrados en la zona',t:'one',o:SINO(1251,1355,736)},
    {k:'ataZona',l:'Ataques anteriores en la zona',t:'one',o:SINO(509,611,783)},
    {k:'ataZonaEsp',l:'Especie causante (zona)',t:'many',o:[['Perros',1000,783],['Lobos',1133,783]]},
    {k:'ataExp',l:'Ataques anteriores en la explotación',t:'one',o:SINO(509,611,830)},
    {k:'ataExpEsp',l:'Especie causante (explotación)',t:'many',o:[['Perros',1000,828],['Lobos',1133,828]]},
  ]},
  {t:'Explotación y daño',f:[
    {k:'tipoExp',l:'Tipo de explotación',t:'one',o:[['Extensiva',357,880],['Intensiva',525,880],['Semiextensiva',699,880]]},
    {k:'lugar',l:'Lugar del daño',t:'one',o:[['Lugar cerrado',355.5,925.5],['Campo abierto',571.5,925.5],['Prado cercado de piedra',795,926],['Prado cercado de alambre',1114,926]]},
    {k:'pelo',l:'En caso de prados cercados de alambre, ¿se observan restos de pelo?',t:'one',o:SINO(804,906.5,974.5)},
    {k:'peloEsp',l:'Especie (restos de pelo)',t:'many',o:[['Perros',1226,974.5],['Lobos',1367,974.5]]},
    {k:'lucha',l:'¿Se observan indicios de lucha?',t:'one',o:SINO(469,571,1025)},
    {k:'mordeduras',l:'¿Los animales muertos presentan mordeduras?',t:'one',o:SINO(1228.5,1331,1022.5)},
    {k:'mordLugar',l:'Lugar donde presentan las mordeduras',t:'many',o:[['Cuello',571,1073],['Cuartos traseros',737,1073],['Por todo el cuerpo',976,1073]]},
    {k:'comidos',l:'¿Están comidos los animales?',t:'many',o:[['Sólo las tripas',490,1124],['Sólo los cuartos traseros',725,1124],['Casi por completo',1035,1124],['NO',1300.5,1120.5]]},
    {k:'custodia',l:'¿Existen medidas de custodia del ganado?',t:'one',o:SINO(559,661,1172)},
    {k:'medida',l:'Tipo de medida',t:'many',o:[['Pastor eléctrico',305.5,1216.5],['Vallado',507.5,1216.5],['Muro',639.5,1216.5],['Cerca',752.5,1216.5],['Perros de custodia',874,1216.5],['Pastor',1198.5,1217.5],['Otros',1328,1217.5]]},
    {k:'perrosN',l:'N.º perros de custodia',w:'h',im:'numeric',at:[1086,1226,1138],c:1},
    {k:'otrosMed',l:'Otros (cuáles)',w:'h',at:[1408,1224,1526]},
    {k:'circunstancias',l:'Otras circunstancias de interés sobre el siniestro',t:'area',area:[118,1270,1522,1334,0]},
  ]},
  {t:'2. Descripción de los daños',table:1,f:[]},
  {t:'',f:[{k:'observaciones',l:'Otras observaciones',t:'area',area:[118,1649,1522,1694,200]}]},
  {t:'3. Informe del agente medioambiental / agente forestal / celador',f:[
    {k:'especie',l:'A juicio del informante se considera que la especie atacante ha sido',t:'one',o:[['Perros',761,1765],['Lobos',903,1765],['Indeterminado',1047,1765]]},
    {k:'conclusion',l:'En qué basa su conclusión',t:'area',area:[118,1794,1522,1882,250]},
  ]},
  {t:'Lugar y fecha de firma',f:[
    {k:'fLugar',l:'En (lugar)',s:1,at:[512,1951,788],c:1},
    {k:'fDia',l:'Día',w:'t',im:'numeric',at:[834,1951,914],c:1},
    {k:'fMes',l:'Mes',w:'t',t:'mes',at:[960,1951,1102],c:1},
    {k:'fAnio',l:'Año',w:'t',im:'numeric',at:[1146,1951,1252],c:1},
    {k:'fdoA',l:'Fdo.: nombre de quien hace la firma 1',s:1,fdo:0},
    {k:'fdoB',l:'Fdo.: nombre de quien hace la firma 2',s:1,fdo:1},
  ]},
];
// Tabla de daños: 4 filas como en el impreso
const COLS=[['Tipo de ganado',107,363,'h'],['N.º de cabezas afectadas',363,519,'h'],['Identificación (n.º de crotal)',519,773,''],['Edad',773,871,'t'],['Aptitud',871,1086,'t'],['Raza',1086,1247,'t'],['Daño ocasionado: muertas/heridas (describir las lesiones)',1247,1533,'']];
const ROWS=[1454,1502,1550,1599,1647];
const GANADO=['Vacuno','Ovino','Caprino','Equino','Porcino','Gallináceas'];
// Las dos firmas, cada una con el campo de su nombre. Se dibujan justo encima del nombre, en la línea «Fdo.»
const SIGS=[['sigA','Firma 1','fdoA'],['sigB','Firma 2','fdoB']];
const FDO={y:2062,uno:[546,1234],dos:[[546,880],[900,1234]],firma:[1962,2044]}; // firma = [y superior, y inferior]
const FIELDS=FORM.flatMap(s=>s.table?ROWS.slice(1).flatMap((_,r)=>COLS.map((c,i)=>({k:`g${r}${i}`,l:`${c[0]} (fila ${r+1})`,cell:[c[1],ROWS[r],c[2],ROWS[r+1]]}))):s.f);

/* ================= UTILIDADES ================= */
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
// «EAM» (n.º de agente) siempre en mayúsculas, suelto o seguido de números: eam0248 → EAM0248
const eam=s=>typeof s==='string'?s.replace(/(?<![\p{L}\d])eam(?!\p{L})/giu,'EAM'):s;
const pad=n=>String(n).padStart(2,'0');
const fmtDate=v=>{if(!v)return'';const[y,m,d]=String(v).split('-');return`${d}/${m}/${y}`};
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove('on'),2200)}
const download=f=>{const a=document.createElement('a'),u=URL.createObjectURL(f);a.href=u;a.download=f.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)};

// Grados (WGS84, equivalente a ETRS89 a estos efectos) → UTM en metros, hemisferio norte. Serie de Krüger, error < 1 mm
function aUTM(lat,lon,huso){
  const G=Math.PI/180,f=1/298.257222101,n=f/(2-f),e=2*Math.sqrt(n)/(1+n),A=6378137/(1+n)*(1+n*n/4+n**4/64);
  const s=Math.sin(lat*G),l=(lon-(huso*6-183))*G,t=Math.sinh(Math.atanh(s)-e*Math.atanh(e*s));
  const xi=Math.atan2(t,Math.cos(l)),et=Math.atanh(Math.sin(l)/Math.hypot(1,t));
  const al=[n/2-2*n*n/3+5*n**3/16,13*n*n/48-3*n**3/5,61*n**3/240];let x=et,y=xi;
  al.forEach((a,i)=>{const m=2*(i+1);x+=a*Math.cos(m*xi)*Math.sinh(m*et);y+=a*Math.sin(m*xi)*Math.cosh(m*et)});
  return{x:500000+.9996*A*x,y:.9996*A*y};
}

/* ================= COMPOSICIÓN (la misma para pantalla y PDF) ================= */
const PW=1654,PH=2339,INK='#0b2a8a';
// Anchos de Helvetica, para que el texto ocupe lo mismo en pantalla y en el PDF
const HW=[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
const WIN={'€':128,'…':133,'‘':145,'’':146,'“':147,'”':148,'•':149,'–':150,'—':151};
// Deja solo los caracteres que existen en la letra del PDF
const limpia=s=>[...eam(String(s??'')).normalize('NFC')].map(c=>c==='\n'||WIN[c]||(c>=' '&&c<='~')||(c>='\xa0'&&c<='ÿ')?c:c==='\t'||c==='\r'?' ':(c.normalize('NFD')[0]>' '&&c.normalize('NFD')[0]<='~'?c.normalize('NFD')[0]:'')).join('');
const anchoC=c=>{if(c==='í'||c==='ì'||c==='ï'||c==='î')return 278;const n=(c>'~'?c.normalize('NFD')[0]:c).charCodeAt(0);
  return HW[n-32]??({'º':365,'ª':370,'¿':611,'¡':333,'·':278,'°':400,'—':1000,'…':1000,'‘':222,'’':222,'“':333,'”':333,'•':350}[c]||584)};
const ancho=(s,size)=>{let w=0;for(const c of s)w+=anchoC(c);return w*size/1000};
function partir(txt,size,w,sang){ // reparte el texto en líneas
  const out=[];
  for(const par of txt.split('\n')){let ln='';const max=()=>w-(out.length?0:sang);
    for(let p of par.split(/ +/)){
      if(ancho(ln?ln+' '+p:p,size)<=max()){ln=ln?ln+' '+p:p;continue}
      if(ln){out.push(ln);ln=''}
      while(ancho(p,size)>max()){let n=1;while(n<p.length&&ancho(p.slice(0,n+1),size)<=max())n++;out.push(p.slice(0,n));p=p.slice(n);if(!p)break}
      ln=p}
    out.push(ln)}
  return out;
}
// Devuelve {ops, largos}: lo que hay que dibujar y los campos cuyo texto no cabe en su hueco
function componer(d){
  const ops=[],largos=[],FS=23;
  const text=(s,x,y,size)=>{if(s)ops.push({s,x,y,size,w:ancho(s,size)})};
  const linea=(s,[x0,y,x1],centro,l)=>{s=limpia(s).replace(/\n/g,' ').trim();if(!s)return;let z=FS;while(z>12&&ancho(s,z)>x1-x0)z-=.5;
    if(ancho(s,z)>x1-x0){largos.push(l);while(s.length>1&&ancho(s+'…',z)>x1-x0)s=s.slice(0,-1);s+='…'}
    text(s,centro?x0+(x1-x0-ancho(s,z))/2:x0,y,z)};
  const bloque=(s,x0,y0,x1,y1,sang,medio,l)=>{s=limpia(s).trim();if(!s)return;const h=y1-y0,w=x1-x0;let z=FS-1,L;
    for(;;z-=.5){L=partir(s,z,w,sang);if(L.length*z*1.14<=h||z<=11)break}
    const n=Math.floor(h/(z*1.14));if(L.length>n){largos.push(l);L=L.slice(0,n);L[n-1]=L[n-1].slice(0,-1)+'…'}
    const top=medio?y0+(h-L.length*z*1.14)/2:y0;
    L.forEach((t,i)=>text(t,medio?x0+(w-ancho(t,z))/2:x0+(i?0:sang),top+z*(.9+1.14*i),z))};
  for(const f of FIELDS){const v=d[f.k];
    if(f.o){f.o.forEach(([,x,y],i)=>{if(f.t==='one'?v===i:(v>>i)&1){const r=8;
      ops.push({p:[x-r,y-r,x+r,y+r],lw:3.6},{p:[x-r,y+r,x+r,y-r],lw:3.6})}});continue}
    if(f.hk)linea([fmtDate(v),d[f.hk]&&d[f.hk]+' h'].filter(Boolean).join('   '),f.at,0,f.l);
    else if(f.at)linea(v,f.at,f.c,f.l);
    else if(f.area)bloque(v,...f.area,0,f.l);
    else if(f.cell)bloque(v,f.cell[0]+6,f.cell[1]+3,f.cell[2]-6,f.cell[3]-3,0,1,f.l);
  }
  // «Fdo.»: cada firma encima de su nombre. Repartidos si hay dos firmantes, centrado si solo hay uno
  const dos=SIGS.every(([k,,n])=>d[k]?.s?.length||String(d[n]??'').trim());
  for(const[j,[k,,n]]of SIGS.entries()){const[zx0,zx1]=dos?FDO.dos[j]:FDO.uno,z=[zx0,FDO.firma[0],zx1,FDO.firma[1]];
    linea(d[n],[zx0,FDO.y,zx1],1,'Nombre '+(j+1));
    const st=d[k]?.s;if(!st?.length)continue;
    let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const p of st)for(let i=0;i<p.length;i+=2){x0=Math.min(x0,p[i]);x1=Math.max(x1,p[i]);y0=Math.min(y0,p[i+1]);y1=Math.max(y1,p[i+1])}
    const e=Math.min(.334,(z[2]-z[0])/(x1-x0||1),(z[3]-z[1])/(y1-y0||1));
    const ox=(z[0]+z[2])/2-(x0+x1)/2*e,oy=(z[1]+z[3])/2-(y0+y1)/2*e;
    for(const p of st)ops.push({p:p.map((v,i)=>v*e+(i&1?oy:ox)),lw:2.8})}
  return{ops,largos};
}
function trazo(x,p){x.beginPath();x.moveTo(p[0],p[1]);if(p.length===2)x.lineTo(p[0]+.01,p[1]);for(let i=2;i<p.length;i+=2)x.lineTo(p[i],p[i+1]);x.stroke()}
function cargaImg(src){return new Promise((r,j)=>{const i=new Image();i.onload=()=>r(i);i.onerror=j;i.src=src})}
async function dibujar(d){
  const E=1.5,cv=document.createElement('canvas');cv.width=PW*E;cv.height=Math.round(PH*E);
  const x=cv.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,cv.width,cv.height);x.imageSmoothingQuality='high';
  x.drawImage(await cargaImg(IMPRESO),0,0,cv.width,cv.height);x.scale(E,E);
  x.fillStyle=x.strokeStyle=INK;x.lineCap=x.lineJoin='round';
  const{ops,largos}=componer(d);
  for(const o of ops){if(o.p){x.lineWidth=o.lw;trazo(x,o.p)}else{x.font=`${o.size}px Helvetica, Arial, sans-serif`;x.fillText(o.s,o.x,o.y,o.w+1)}}
  return{cv,largos};
}

/* ================= PDF (A4 vertical, sin librerías) =================
   Fondo: el impreso original sin pérdida. Datos: texto y trazos vectoriales. */
function crearPDF(d,titulo){
  const png=Uint8Array.from(atob(IMPRESO.split(',')[1]),c=>c.charCodeAt(0)),dv=new DataView(png.buffer),idat=[];
  for(let i=8;i<png.length;){const n=dv.getUint32(i);if(String.fromCharCode(...png.slice(i+4,i+8))==='IDAT')idat.push(png.slice(i+8,i+8+n));i+=n+12}
  const W=595.28,H=841.89,k=W/PW,f=n=>n.toFixed(2),X=v=>f(v*k),Y=v=>f(H-v*k);
  const hex=s=>'<'+[...s].map(c=>(WIN[c]||c.charCodeAt(0)).toString(16).padStart(2,'0')).join('')+'>';
  const u16=s=>'<FEFF'+Array.from({length:s.length},(_,i)=>s.charCodeAt(i).toString(16).padStart(4,'0')).join('')+'>';
  let c=`q ${W} 0 0 ${f(PH*k)} 0 ${Y(PH)} cm /Im0 Do Q\n0.043 0.165 0.541 rg 0.043 0.165 0.541 RG 1 J 1 j\n`;
  for(const o of componer(d).ops){
    if(o.p){const p=o.p.length===2?[...o.p,o.p[0]+.01,o.p[1]]:o.p;c+=`${f(o.lw*k)} w `;for(let i=0;i<p.length;i+=2)c+=`${X(p[i])} ${Y(p[i+1])} ${i?'l':'m'} `;c+='S\n'}
    else c+=`BT /F1 ${f(o.size*k)} Tf ${X(o.x)} ${Y(o.y)} Td ${hex(o.s)} Tj ET\n`}
  const enc=new TextEncoder(),parts=[],offs=[];let len=0;
  const add=p=>{const b=typeof p==='string'?enc.encode(p):p;parts.push(b);len+=b.length};
  const obj=(n,...body)=>{offs[n]=len;add(`${n} 0 obj\n`);body.forEach(add);add('\nendobj\n')};
  add('%PDF-1.4\n');add(new Uint8Array([37,226,227,207,211,10]));
  obj(1,'<</Type/Catalog/Pages 2 0 R>>');
  obj(2,'<</Type/Pages/Kids[3 0 R]/Count 1>>');
  obj(3,`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]/Resources<</XObject<</Im0 4 0 R>>/Font<</F1 6 0 R>>>>/Contents 5 0 R>>`);
  obj(4,`<</Type/XObject/Subtype/Image/Width ${PW}/Height ${PH}/ColorSpace/DeviceGray/BitsPerComponent 1/Filter/FlateDecode/DecodeParms<</Predictor 15/Colors 1/BitsPerComponent 1/Columns ${PW}>>/Length ${idat.reduce((s,b)=>s+b.length,0)}>>\nstream\n`,...idat,'\nendstream');
  obj(5,`<</Length ${c.length}>>\nstream\n${c}\nendstream`);
  obj(6,'<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>');
  obj(7,`<</Title${u16(titulo)}/Creator(Informe Lobo ${APP_VER})>>`);
  const x=len;add('xref\n0 8\n0000000000 65535 f \n'+[1,2,3,4,5,6,7].map(n=>String(offs[n]).padStart(10,'0')+' 00000 n \n').join(''));
  add(`trailer\n<</Size 8/Root 1 0 R/Info 7 0 R>>\nstartxref\n${x}\n%%EOF\n`);
  return new Blob(parts,{type:'application/pdf'});
}
// Informe Lobo_<término municipal>_<fecha del siniestro AAMMDD>_<firma MMDDhhmm>
function nombrePDF(d){
  const n=new Date(),h=d.sigT?new Date(d.sigT):n,mi=MESES.indexOf(d.fMes);
  const lugar=String(d.termino||d.localidad||'').replace(/[\\/:*?"<>|\s]+/g,' ').trim().slice(0,40)||'Sin término';
  const fecha=d.dSiniestro?String(d.dSiniestro).slice(2).replace(/-/g,''):'sin fecha';
  return`Informe Lobo_${lugar}_${fecha}_${pad(mi>=0?mi+1:n.getMonth()+1)}${pad(parseInt(d.fDia)||n.getDate())}${pad(h.getHours())}${pad(h.getMinutes())}`;
}
const archivoPDF=d=>{const t=nombrePDF(d);return new File([crearPDF(d,t)],t+'.pdf',{type:'application/pdf'})};

/* ================= PAQUETE DEL QR ================= */
const PACK_VER=1;
// Cada 2 bytes → 3 caracteres del juego «alfanumérico» del QR (aprovecha mejor el código que base64)
const A41='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-/:*$';
const b41={enc:b=>{let s='';for(let i=0;i<b.length;i+=2){const two=i+1<b.length;let n=two?b[i]*256+b[i+1]:b[i];for(let j=0;j<(two?3:2);j++){s+=A41[n%41];n=Math.floor(n/41)}}return s},
  dec:t=>{const o=[];for(let i=0;i<t.length;i+=3){const g=t.slice(i,i+3);let n=0;for(let j=g.length-1;j>=0;j--){const v=A41.indexOf(g[j]);if(v<0)throw Error('carácter');n=n*41+v}if(g.length===3)o.push(n>>8,n&255);else o.push(n)}return new Uint8Array(o)}};
async function zip(b,m){const st=new Blob([b]).stream().pipeThrough(m?new CompressionStream('deflate'):new DecompressionStream('deflate'));return new Uint8Array(await new Response(st).arrayBuffer())}
function rdp(p,eps){if(p.length<=4)return p;const n=p.length/2,ax=p[0],ay=p[1],bx=p[2*n-2],by=p[2*n-1],L=Math.hypot(bx-ax,by-ay);let md=0,mi=0;
  for(let i=1;i<n-1;i++){const dx=p[2*i]-ax,dy=p[2*i+1]-ay,d=L?Math.abs(dy*(bx-ax)-dx*(by-ay))/L:Math.hypot(dx,dy);if(d>md){md=d;mi=i}}
  return md>eps?rdp(p.slice(0,2*mi+2),eps).slice(0,-2).concat(rdp(p.slice(2*mi),eps)):[ax,ay,bx,by]}
// eps: simplificación de las firmas (null = sin firmas)
async function empaquetar(d,eps){
  const vals=[...FIELDS.map(f=>d[f.k]??''),d.sigT||0],js=new TextEncoder().encode(JSON.stringify(vals)),out=[js.length>>8,js.length&255,...js];
  for(const[k]of SIGS){const S=eps==null?[]:d[k]?.s||[];out.push(S.length>>8,S.length&255);
    for(const st of S){const q=rdp(st.map(v=>v/1000*255),eps).map(v=>Math.max(0,Math.min(255,Math.round(v)))),n=q.length/2;out.push(n>>8,n&255,q[0],q[1]);for(let i=2;i<q.length;i++)out.push((q[i]-q[i-2]+128)&255)}}
  return b41.enc(new Uint8Array([PACK_VER,...await zip(new Uint8Array(out),1)]));
}
async function desempaquetar(t){
  const raw=b41.dec(t);if(raw[0]!==PACK_VER)throw Error('versión');
  const b=await zip(raw.slice(1),0),jl=b[0]<<8|b[1],vals=JSON.parse(new TextDecoder().decode(b.slice(2,2+jl))),d={};let i=2+jl;
  FIELDS.forEach((f,j)=>{if(vals[j]!==''&&vals[j]!=null)d[f.k]=f.o?Number(vals[j]):String(vals[j])});d.sigT=Number(vals[FIELDS.length])||0;
  for(const[k]of SIGS){let n=b[i]<<8|b[i+1];i+=2;const S=[];
    while(n-->0){const m=b[i]<<8|b[i+1];i+=2;const st=Array.from(b.slice(i,i+2*m));i+=2*m;for(let j=2;j<st.length;j++)st[j]=(st[j-2]+st[j]-128)&255;S.push(st.map(v=>v/255*1000))}
    if(S.length)d[k]={s:S}}
  return d;
}
