/* Generador de códigos QR (corrección L). Adaptado del Parte de Cuadrilla. */
const QR=(()=>{
  const ECC=[-1,7,10,15,20,26,18,20,24,30,18,20,24,26,30,22,24,28,30,28,28,28,28,30,30,26,28,30,30,30,30,30,30,30,30,30,30,30,30,30,30];
  const BLK=[-1,1,1,1,1,1,2,2,2,2,4,4,4,4,4,6,6,6,6,7,8,8,9,9,10,12,12,12,13,14,15,16,17,18,19,19,20,21,22,24,25];
  const bit=(x,i)=>((x>>>i)&1)!==0;
  const rawMods=v=>{let r=(16*v+128)*v+64;if(v>=2){const n=Math.floor(v/7)+2;r-=(25*n-10)*n-55;if(v>=7)r-=36}return r};
  const dataCw=v=>Math.floor(rawMods(v)/8)-ECC[v]*BLK[v];
  const mul=(x,y)=>{let z=0;for(let i=7;i>=0;i--){z=(z<<1)^((z>>>7)*0x11D);z^=((y>>>i)&1)*x}return z};
  function rsDiv(deg){const r=new Array(deg).fill(0);r[deg-1]=1;let root=1;
    for(let i=0;i<deg;i++){for(let j=0;j<r.length;j++){r[j]=mul(r[j],root);if(j+1<r.length)r[j]^=r[j+1]}root=mul(root,2)}return r}
  function rsRem(data,div){const r=div.map(()=>0);for(const b of data){const f=b^r.shift();r.push(0);div.forEach((c,i)=>r[i]^=mul(c,f))}return r}
  function alignPos(v){if(v===1)return[];const n=Math.floor(v/7)+2,step=Math.floor((v*8+n*3+5)/(n*4-4))*2,r=[];
    for(let p=v*4+10;r.length<n-1;p-=step)r.unshift(p);r.unshift(6);return r}
  return function encode(bytes,alnum){ // bytes: principio del enlace; alnum: datos en modo alfanumérico
    let v=1;for(;v<=40;v++){if(4+(v<10?8:16)+8*bytes.length+4+(v<10?9:v<27?11:13)+Math.ceil(alnum.length*5.5)<=dataCw(v)*8)break}
    if(v>40)throw new Error('Demasiados datos para un QR');
    // bits de datos
    const bb=[];const put=(val,n)=>{for(let i=n-1;i>=0;i--)bb.push((val>>>i)&1)};
    put(4,4);put(bytes.length,v<10?8:16);for(const b of bytes)put(b,8);
    const AN='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:';put(2,4);put(alnum.length,v<10?9:v<27?11:13);
    for(let i=0;i<alnum.length;i+=2){const a=AN.indexOf(alnum[i]);if(i+1<alnum.length)put(a*45+AN.indexOf(alnum[i+1]),11);else put(a,6)}
    const cap=dataCw(v)*8;put(0,Math.min(4,cap-bb.length));put(0,(8-bb.length%8)%8);
    for(let p=0xEC;bb.length<cap;p^=0xEC^0x11)put(p,8);
    const data=[];for(let i=0;i<bb.length;i+=8)data.push(parseInt(bb.slice(i,i+8).join(''),2));
    // bloques + corrección de errores + intercalado
    const nb=BLK[v],el=ECC[v],raw=Math.floor(rawMods(v)/8),ns=nb-raw%nb,sl=Math.floor(raw/nb),div=rsDiv(el),blocks=[];
    for(let i=0,k=0;i<nb;i++){const d=data.slice(k,k+sl-el+(i<ns?0:1));k+=d.length;const e=rsRem(d,div);if(i<ns)d.push(0);blocks.push(d.concat(e))}
    const cw=[];for(let i=0;i<blocks[0].length;i++)blocks.forEach((b,j)=>{if(i!==sl-el||j>=ns)cw.push(b[i])});
    // matriz
    const S=v*4+17,M=Array.from({length:S},()=>new Array(S).fill(false)),F=Array.from({length:S},()=>new Array(S).fill(false));
    const setF=(x,y,d)=>{M[y][x]=d;F[y][x]=true};
    for(let i=0;i<S;i++){setF(6,i,i%2===0);setF(i,6,i%2===0)}
    for(const[cx,cy]of[[3,3],[S-4,3],[3,S-4]])for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){
      const d=Math.max(Math.abs(dx),Math.abs(dy)),xx=cx+dx,yy=cy+dy;if(xx>=0&&xx<S&&yy>=0&&yy<S)setF(xx,yy,d!==2&&d!==4)}
    const ap=alignPos(v),na=ap.length;
    for(let i=0;i<na;i++)for(let j=0;j<na;j++){if((i===0&&j===0)||(i===0&&j===na-1)||(i===na-1&&j===0))continue;
      for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)setF(ap[i]+dx,ap[j]+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1)}
    const fmt=mask=>{const d=(1<<3)|mask;let r=d;for(let i=0;i<10;i++)r=(r<<1)^((r>>>9)*0x537);const b=((d<<10)|r)^0x5412;
      for(let i=0;i<=5;i++)setF(8,i,bit(b,i));setF(8,7,bit(b,6));setF(8,8,bit(b,7));setF(7,8,bit(b,8));
      for(let i=9;i<15;i++)setF(14-i,8,bit(b,i));for(let i=0;i<8;i++)setF(S-1-i,8,bit(b,i));
      for(let i=8;i<15;i++)setF(8,S-15+i,bit(b,i));setF(8,S-8,true)};
    fmt(0);
    if(v>=7){let r=v;for(let i=0;i<12;i++)r=(r<<1)^((r>>>11)*0x1F25);const b=(v<<12)|r;
      for(let i=0;i<18;i++){const c=bit(b,i),a=S-11+i%3,bb2=Math.floor(i/3);setF(a,bb2,c);setF(bb2,a,c)}}
    let i=0;for(let right=S-1;right>=1;right-=2){if(right===6)right=5;
      for(let vert=0;vert<S;vert++)for(let j=0;j<2;j++){const x=right-j,up=((right+1)&2)===0,y=up?S-1-vert:vert;
        if(!F[y][x]&&i<cw.length*8){M[y][x]=bit(cw[i>>>3],7-(i&7));i++}}}
    const mf=[(x,y)=>(x+y)%2===0,(x,y)=>y%2===0,(x,y)=>x%3===0,(x,y)=>(x+y)%3===0,(x,y)=>(Math.floor(x/3)+Math.floor(y/2))%2===0,
      (x,y)=>x*y%2+x*y%3===0,(x,y)=>(x*y%2+x*y%3)%2===0,(x,y)=>((x+y)%2+x*y%3)%2===0];
    const applyMask=m=>{for(let y=0;y<S;y++)for(let x=0;x<S;x++)if(!F[y][x]&&mf[m](x,y))M[y][x]=!M[y][x]};
    const penalty=()=>{let p=0,dark=0;
      for(let y=0;y<S;y++){let rc=1,cc=1;for(let x=0;x<S;x++){if(M[y][x])dark++;
        if(x>0){if(M[y][x]===M[y][x-1]){rc++;if(rc===5)p+=3;else if(rc>5)p++}else rc=1;
          if(M[x][y]===M[x-1][y]){cc++;if(cc===5)p+=3;else if(cc>5)p++}else cc=1}}}
      for(let y=0;y<S-1;y++)for(let x=0;x<S-1;x++){const c=M[y][x];if(c===M[y][x+1]&&c===M[y+1][x]&&c===M[y+1][x+1])p+=3}
      return p+Math.floor(Math.abs(dark*20-S*S*10)/(S*S))*10};
    let best=0,bp=Infinity;for(let m=0;m<8;m++){applyMask(m);fmt(m);const p=penalty();if(p<bp){bp=p;best=m}applyMask(m)}
    applyMask(best);fmt(best);
    return{size:S,version:v,get:(x,y)=>M[y][x]};
  };
})();
function drawQR(cv,q){const B=4,sc=Math.max(4,Math.floor(1000/(q.size+2*B)));cv.width=cv.height=(q.size+2*B)*sc;
  const x=cv.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,cv.width,cv.height);x.fillStyle='#000';
  for(let yy=0;yy<q.size;yy++)for(let xx=0;xx<q.size;xx++)if(q.get(xx,yy))x.fillRect((xx+B)*sc,(yy+B)*sc,sc,sc)}
