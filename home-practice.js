(()=>{'use strict';
const q=(s,r=document)=>r.querySelector(s),qa=(s,r=document)=>[...r.querySelectorAll(s)];
function setupPracticeLinks(){qa('[data-practice-filter]').forEach(a=>a.addEventListener('click',()=>{q('[data-view="gallery"]')?.click();q('.filter[data-filter="'+a.dataset.practiceFilter+'"]')?.click()}));qa('[data-practice-view]').forEach(a=>a.addEventListener('click',()=>{q('.filter[data-filter="all"]')?.click();q('[data-view="'+a.dataset.practiceView+'"]')?.click()}));const archive=q('.nav-archive');if(!archive)return;function close(){archive.open=false}archive.addEventListener('click',e=>{if(e.target.closest('a'))close()});document.addEventListener('click',e=>{if(archive.open&&!archive.contains(e.target))close()});archive.addEventListener('keydown',e=>{if(e.key==='Escape'){close();q('summary',archive)?.focus()}});window.addEventListener('hashchange',close)}
function setupLens(){
 const host=q('#spatial-lens');if(!host)return;const canvas=q('canvas',host),ctx=canvas?.getContext('2d');if(!ctx)return;
 const demo=host.closest('.spatial-demo'),coordinate=q('#lens-coordinate',demo),metric=q('#lens-metric',demo),status=q('#lens-status',demo),scale=q('.lens-scale',host);
 const rural=host.dataset.context==='rural',lake=host.dataset.context==='lake',harbour=host.dataset.context==='harbour',solar=host.dataset.context==='solar',hydro=rural||lake||harbour||solar,center=rural?[93.95955572,26.95606781]:lake?[77.68823,12.97532]:harbour?[74.69945,13.34758]:solar?[74.84343,12.86912]:[77.59213,12.919],extent=rural?4000:lake?2400:harbour?3000:solar?4000:1100,scaleMeters=hydro?500:200,paper='#f2f3f6',ink='#171917',accent='#b83230';
 const world=40075016.68557849,span=extent/(world*Math.cos(center[1]*Math.PI/180));
 const major=new Set(['motorway','trunk','primary','secondary','tertiary']),rail=new Set(['rail','transit']);
 let w=0,h=0,mode='urban',px=lake?.67:harbour?.63:.5,py=.5,frame=0,features=[],tilesLoaded=false,mapFailed=false,dem=null,demFailed=false,version=0,base,active,template=null,tileZoom=14;
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 function merc(lon,lat){const s=Math.sin(lat*Math.PI/180);return [(lon+180)/360,.5-Math.log((1+s)/(1-s))/(4*Math.PI)]}
 function inverse(x,y){return [x*360-180,Math.atan(Math.sinh(Math.PI*(1-2*y)))*180/Math.PI]}
 const origin=merc(...center);
 const bounds=()=>[origin[0]-span/2,origin[1]-span*h/w/2,origin[0]+span/2,origin[1]+span*h/w/2];
 function project(p){const b=bounds();return [(p[0]-b[0])/span*w,(p[1]-b[1])/span*w]}
 function geo(x,y){const b=bounds();return [b[0]+x/w*span,b[1]+y/w*span]}
 function reader(bytes){
  let i=0;const len=bytes.length;
  function v(){let n=0,f=1,c;do{if(i>=len)throw Error('Truncated vector tile');c=bytes[i++];n+=(c&127)*f;f*=128}while(c&128);return n}
  function block(){const n=v(),end=i+n;if(end>len)throw Error('Bad vector tile field');const d=bytes.subarray(i,end);i=end;return d}
  function skip(t){if(t===0)v();else if(t===1)i+=8;else if(t===2)block();else if(t===5)i+=4;else throw Error('Unsupported PBF field')}
  return {v,block,skip,done:()=>i>=len};
 }
 const decoder=new TextDecoder();
 function fields(data,fn){const r=reader(data);while(!r.done()){const tag=r.v(),id=Math.floor(tag/8),wire=tag%8;if(!fn(id,wire,r))r.skip(wire)}}
 function packed(data){const r=reader(data),out=[];while(!r.done())out.push(r.v());return out}
 function value(data){let val=null;fields(data,(id,t,r)=>{if(id===1&&t===2){val=decoder.decode(r.block());return true}if([4,5,6,7].includes(id)&&t===0){val=r.v();return true}return false});return val}
 function zig(n){return n%2?-(n+1)/2:n/2}
 function tileFeatures(bytes,tx,ty,z){
  const out=[],n=2**z;
  fields(bytes,(id,t,r)=>{
   if(id!==3||t!==2)return false;const layer=r.block(),keys=[],values=[],raw=[];let name='',extent=4096;
   fields(layer,(id,t,r)=>{if(id===1&&t===2){name=decoder.decode(r.block());return true}if(id===2&&t===2){raw.push(r.block());return true}if(id===3&&t===2){keys.push(decoder.decode(r.block()));return true}if(id===4&&t===2){values.push(value(r.block()));return true}if(id===5&&t===0){extent=r.v();return true}return false});
   if(!['building','transportation','water','waterway','landcover','park',...(rural?['landuse']:[])].includes(name))return true;
   for(const data of raw){let tags=[],geom=[],type=0;fields(data,(id,t,r)=>{if(id===2&&t===2){tags=packed(r.block());return true}if(id===3&&t===0){type=r.v();return true}if(id===4&&t===2){geom=packed(r.block());return true}return false});if(type!==2&&type!==3)continue;
    let cls='';for(let i=0;i<tags.length;i+=2)if(keys[tags[i]]==='class')cls=values[tags[i+1]]||'';
    const paths=[];let x=0,y=0,path=null;for(let i=0;i<geom.length;){const v=geom[i++],cmd=v%8,count=Math.floor(v/8);if(cmd===1||cmd===2){for(let j=0;j<count;j++){if(i+1>=geom.length)break;x+=zig(geom[i++]);y+=zig(geom[i++]);if(cmd===1||!path){path=[];paths.push(path)}path.push([(tx+x/extent)/n,(ty+y/extent)/n])}}else if(cmd===7){if(path?.length)path.push(path[0])}else break}
    if(paths.some(p=>p.length>1))out.push({layer:name,type,cls,paths});
   }return true
  });return out
 }
 const vectorCache=new Map(),elevCache=new Map();
 async function source(){if(template)return;const res=await fetch('https://tiles.openfreemap.org/planet');if(!res.ok)throw Error('Map tile index unavailable');const j=await res.json();if(!Array.isArray(j.tiles)||!j.tiles.length)throw Error('Tile URL missing');template=j.tiles[0];tileZoom=Math.min(14,Number(j.maxzoom)||14)}
 function vector(x,y,z){const k=z+'/'+x+'/'+y;if(vectorCache.has(k))return vectorCache.get(k);const url=template.replace('{z}',z).replace('{x}',x).replace('{y}',y).replace('{y}',y);const task=fetch(url).then(r=>{if(!r.ok)throw Error('Tile unavailable');return r.arrayBuffer()}).then(b=>tileFeatures(new Uint8Array(b),x,y,z));vectorCache.set(k,task);return task}
 function extentTiles(z){const b=bounds(),n=2**z,result=[];for(let y=Math.floor(b[1]*n);y<=Math.floor(b[3]*n);y++)for(let x=Math.floor(b[0]*n);x<=Math.floor(b[2]*n);x++)result.push([x,y]);return result}
 function elevTile(x,y){const key=x+'/'+y;if(elevCache.has(key))return elevCache.get(key);const task=new Promise((resolve,reject)=>{let im=new Image();im.crossOrigin='anonymous';im.onload=()=>{try{let c=document.createElement('canvas');c.width=c.height=256;let t=c.getContext('2d',{willReadFrequently:true});t.drawImage(im,0,0,256,256);resolve(t.getImageData(0,0,256,256).data)}catch(e){reject(e)}};im.onerror=reject;im.src='https://s3.amazonaws.com/elevation-tiles-prod/terrarium/15/'+x+'/'+y+'.png'});elevCache.set(key,task);return task}
 async function loadMap(v){try{await source();const data=await Promise.all(extentTiles(tileZoom).map(([x,y])=>vector(x,y,tileZoom)));if(v!==version)return;features=data.flat();if(!features.length)throw Error('Empty vector tiles');tilesLoaded=true;mapFailed=false;host.classList.add('lens-ready');updateStatus();renderLayers()}catch{if(v!==version)return;mapFailed=true;host.classList.add('lens-ready');updateStatus();renderLayers()}}
 async function loadElevation(v){
  const n=48;try{const keys=await Promise.all(extentTiles(15).map(async([x,y])=>[x+'/'+y,await elevTile(x,y)]));if(v!==version)return;const tileMap=new Map(keys),z=[];for(let j=0;j<n;j++)for(let i=0;i<n;i++){const p=geo(i/(n-1)*w,j/(n-1)*h),x=p[0]*32768*256,y=p[1]*32768*256,tx=Math.floor(x/256),ty=Math.floor(y/256),d=tileMap.get(tx+'/'+ty),k=(Math.floor(y)%256*256+Math.floor(x)%256)*4;z.push(d&&d[k+3]?d[k]*256+d[k+1]+d[k+2]/256-32768:NaN)}const valid=z.filter(Number.isFinite);if(!valid.length)throw Error('Empty DEM');dem={n,z,low:Math.min(...valid),high:Math.max(...valid)};demFailed=false;updateStatus();renderLayers()}catch{if(v!==version)return;demFailed=true;updateStatus();renderLayers()}
 }
 function updateStatus(){
  if(mapFailed&&mode!=='terrain'){status.textContent='Vector data unavailable; see linked map.';return}
  if(mode==='terrain'){status.textContent=dem?'5 m contours · approximated from DEM':demFailed?'Elevation data unavailable.':'Elevation data loading…';return}
  status.textContent=tilesLoaded?(mode==='urban'?(rural?'Mapped buildings and residential land; coverage may be incomplete.':solar?'Mapped building footprints; not verified PV installations.':'Mapped structures; coverage may be incomplete.'):(hydro?'Mapped roads, paths and waterways; not a drainage or utility survey.':'Mapped transport lines; no inferred utilities.')):(rural?'Loading village map…':'Loading neighbourhood map…');
 }
 function path(c,f){c.beginPath();for(const line of f.paths){line.forEach((p,i)=>{const a=project(p);i?c.lineTo(...a):c.moveTo(...a)});if(f.type===3)c.closePath()}}
 function fill(c,f,color){path(c,f);c.fillStyle=color;c.fill('evenodd')}
 function stroke(c,f,color,width,dash=[]){path(c,f);c.strokeStyle=color;c.lineWidth=width;c.setLineDash(dash);c.lineJoin='round';c.lineCap='round';c.stroke();c.setLineDash([])}
 function terrain(c){
  if(!dem)return;const {n,z,low,high}=dem,stepX=w/(n-1),stepY=h/(n-1),im=document.createElement('canvas');im.width=im.height=n;const t=im.getContext('2d'),d=t.createImageData(n,n);
  for(let i=0;i<z.length;i++){let p=clamp((z[i]-low)/Math.max(high-low,1),0,1);if(!Number.isFinite(p))p=.5;const shade=i% n>0&&i>=n?clamp((z[i-n]-z[i-1])*.9,-12,12):0;d.data[i*4]=247-p*30+shade;d.data[i*4+1]=244-p*42+shade;d.data[i*4+2]=240-p*45+shade;d.data[i*4+3]=255}t.putImageData(d,0,0);c.drawImage(im,0,0,w,h);
  for(let level=Math.ceil(low/5)*5;level<=high;level+=5){c.beginPath();for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){const a=j*n+i,ids=[a,a+1,a+n+1,a+n],zs=ids.map(k=>z[k]);if(zs.some(v=>!Number.isFinite(v)))continue;const corners=[[i*stepX,j*stepY],[(i+1)*stepX,j*stepY],[(i+1)*stepX,(j+1)*stepY],[i*stepX,(j+1)*stepY]],hits=[];for(let k=0;k<4;k++){const l=(k+1)%4,v=zs[k],u=zs[l];if((v<level)===(u<level)||v===u)continue;const t=(level-v)/(u-v),a=corners[k],b=corners[l];hits.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])])}for(let k=0;k+1<hits.length;k+=2){c.moveTo(...hits[k]);c.lineTo(...hits[k+1])}}c.strokeStyle=level%10===0?'#ab4844':'#c38985';c.lineWidth=level%10===0?1.2:.7;c.stroke()}
 }
 function layer(target,kind){
  const c=target.getContext('2d'),dpr=target.width/w;c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);c.fillStyle=paper;c.fillRect(0,0,w,h);
  if(kind==='terrain')terrain(c);
  const isUrban=kind==='urban',isNet=kind==='network',isTerrain=kind==='terrain';
  for(const f of features)if(f.type===3&&(f.layer==='park'||f.layer==='landcover'&&['grass','wood','forest','scrub'].includes(f.cls)))fill(c,f,isTerrain?'#d9dcd0':'#dce4d9');
  if(rural)for(const f of features)if(f.type===3&&['landuse','landcover'].includes(f.layer)){if(['residential','suburb','neighbourhood','village'].includes(f.cls))fill(c,f,isUrban?'#dca4a0':'#dedde0');else if(['farmland','farm','crop','orchard','grass','wetland','wood'].includes(f.cls))fill(c,f,'#dce4d9')}
  for(const f of features)if(f.type===3&&f.layer==='water')fill(c,f,hydro&&isNet?'#7095ae':'#b3c8d4');
  for(const f of features)if(f.type===3&&f.layer==='building')fill(c,f,isUrban?accent:isNet?'#dbdde1':isTerrain?'#c3bdb9':'#bfc2c8');
  for(const f of features)if(f.type===2&&f.layer==='waterway')stroke(c,f,hydro&&isNet?'#537d99':'#a5bac6',hydro&&isNet?2.3:1.25);
  for(const f of features)if(f.type===2&&f.layer==='transportation'&&!major.has(f.cls)&&!rail.has(f.cls))stroke(c,f,isNet?'#ac7672':'#a6abb3',isNet?1.6:.8);
  for(const f of features)if(f.type===2&&f.layer==='transportation'&&major.has(f.cls))stroke(c,f,isNet?accent:'#8b929b',isNet?3.5:1.75);
  for(const f of features)if(f.type===2&&f.layer==='transportation'&&rail.has(f.cls))stroke(c,f,isNet?ink:'#969ca5',isNet?2.7:1.4,[4,3]);
  if(mapFailed&&!dem){c.fillStyle='#777b84';c.font='12px monospace';c.textAlign='center';c.fillText('Map data unavailable',w/2,h/2)}
 }
 function renderLayers(){if(!w||!h)return;if(!tilesLoaded&&!mapFailed&&!dem)return;const dpr=Math.min(devicePixelRatio||1,2);base=document.createElement('canvas');active=document.createElement('canvas');for(const c of [base,active]){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr)}layer(base,'base');layer(active,mode);schedule()}
 function draw(){frame=0;if(!w||!h)return;const dpr=canvas.width/w;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);ctx.fillStyle=paper;ctx.fillRect(0,0,w,h);if(base)ctx.drawImage(base,0,0,w,h);const x=px*w,y=py*h,r=clamp(w*.205,65,112);if(active){ctx.save();ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.clip();ctx.drawImage(active,0,0,w,h);ctx.restore()}ctx.strokeStyle=ink;ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.stroke();ctx.strokeStyle=accent;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x-6,y);ctx.lineTo(x+6,y);ctx.moveTo(x,y-6);ctx.lineTo(x,y+6);ctx.stroke();const [lon,lat]=inverse(...geo(x,y));coordinate.textContent=lat.toFixed(4)+'°N · '+lon.toFixed(4)+'°E';if(mode==='terrain'){const value=dem?.z[Math.round(py*(dem.n-1))*dem.n+Math.round(px*(dem.n-1))];metric.textContent=Number.isFinite(value)?'≈ '+Math.round(value)+' m · DEM':demFailed?'Elevation unavailable':'Elevation loading…'}else metric.textContent=mode==='urban'?(rural?'Buildings · residential land':'Mapped building footprints'):(hydro?'Roads · paths · waterways':'Road hierarchy · rail')}
 function schedule(){if(!frame)frame=requestAnimationFrame(draw)}
 function resize(){const rect=host.getBoundingClientRect();const nw=rect.width,nh=rect.height;if(!nw||!nh||Math.abs(nw-w)<1&&Math.abs(nh-h)<1)return;w=nw;h=nh;let dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);scale.style.width=(w*scaleMeters/extent)+'px';let v=++version;loadMap(v);loadElevation(v);renderLayers();schedule()}
 function move(e){const r=host.getBoundingClientRect();px=clamp((e.clientX-r.left)/r.width,.07,.93);py=clamp((e.clientY-r.top)/r.height,.07,.93);schedule()}
 host.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'||e.buttons)move(e)});host.addEventListener('pointerdown',move);
 host.addEventListener('keydown',e=>{if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home'].includes(e.key))return;e.preventDefault();const step=e.shiftKey?.09:.03;if(e.key==='Home')px=py=.5;if(e.key==='ArrowLeft')px-=step;if(e.key==='ArrowRight')px+=step;if(e.key==='ArrowUp')py-=step;if(e.key==='ArrowDown')py+=step;px=clamp(px,.07,.93);py=clamp(py,.07,.93);schedule()});
 qa('[data-lens]',demo).forEach(b=>b.addEventListener('click',()=>{mode=b.dataset.lens;qa('[data-lens]',demo).forEach(x=>x.setAttribute('aria-pressed',String(x===b)));updateStatus();renderLayers();schedule()}));
 if(window.ResizeObserver)new ResizeObserver(resize).observe(host);else window.addEventListener('resize',resize);resize();
}
function init(){setupPracticeLinks();setupLens()}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();