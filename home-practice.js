(()=>{'use strict';
const q=(s,r=document)=>r.querySelector(s),qa=(s,r=document)=>[...r.querySelectorAll(s)];
function setupPracticeLinks(){qa('[data-practice-filter]').forEach(a=>a.addEventListener('click',()=>{q('[data-view="gallery"]')?.click();q('.filter[data-filter="'+a.dataset.practiceFilter+'"]')?.click()}));qa('[data-practice-view]').forEach(a=>a.addEventListener('click',()=>{q('.filter[data-filter="all"]')?.click();q('[data-view="'+a.dataset.practiceView+'"]')?.click()}));const archive=q('.nav-archive');if(!archive)return;function close(){archive.open=false}archive.addEventListener('click',e=>{if(e.target.closest('a'))close()});document.addEventListener('click',e=>{if(archive.open&&!archive.contains(e.target))close()});archive.addEventListener('keydown',e=>{if(e.key==='Escape'){close();q('summary',archive)?.focus()}});window.addEventListener('hashchange',close)}
function setupLens(){
 const host=q('#spatial-lens');if(!host)return;
 const coordinate=q('#lens-coordinate'),metric=q('#lens-metric'),status=q('#lens-status'),reveal=q('.lens-reveal',host),cross=q('.lens-crosshair',host),scale=q('.lens-scale',host);
 const center=[77.59213,12.919],paper='#f2f3f6',ink='#171917',accent='#b83230';
 let base,lens,mode='urban',px=.5,py=.5,ready=false,demReady=false,raf=0,terrainGrid=null,demJob=0;
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const width=()=>host.clientWidth,height=()=>host.clientHeight;
 const zoom=()=>15.3+Math.log2(Math.max(320,width())/500);
 const major=['motorway','trunk','primary','secondary','tertiary'],rail=['rail','transit'];
 const classes=arr=>['in',['get','class'],['literal',arr]];
 const fill=(id,layer,color,filter)=>({id,type:'fill',source:'osm','source-layer':layer,...(filter?{filter}:{}),paint:{'fill-color':color}});
 const line=(id,layer,color,w,filter,dash)=>({id,type:'line',source:'osm','source-layer':layer,...(filter?{filter}:{}),layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':color,'line-width':w,...(dash?{'line-dasharray':dash}:{})}});
 function style(active){
  const layers=[{id:'paper',type:'background',paint:{'background-color':paper}},
    fill('green','landcover',active?'#dae0d7':'#e5e8e4',classes(['grass','wood','forest','scrub'])),fill('parks','park',active?'#dce4d9':'#e3e7e1'),
    fill('water','water','#b9ccd7'),line('waterway','waterway','#a5bbc9',1.2),
    fill('buildings','building',active?'#a7a9ac':'#c6c8cc'),
    line('minor','transportation',active?'#9b9fa6':'#bfc1c6',1.1,['all',['==',['geometry-type'],'LineString'],['!',['in',['get','class'],['literal',[...major,...rail]]]]]),
    line('major','transportation',active?'#8a8e95':'#acafb5',2.45,['all',['==',['geometry-type'],'LineString'],classes(major)]),
    line('rail','transportation',active?'#757980':'#a0a4ad',1.6,['all',['==',['geometry-type'],'LineString'],classes(rail)],[2,1.7])];
  if(active){
   layers.splice(1,0,{id:'terrain-shade',type:'hillshade',source:'dem',layout:{visibility:'none'},paint:{'hillshade-exaggeration':.65,'hillshade-shadow-color':'#976765','hillshade-highlight-color':'#ffffff','hillshade-accent-color':'#c9b0a7','hillshade-illumination-direction':315}});
   layers.push({id:'contours',type:'line',source:'contours',layout:{visibility:'none','line-join':'round'},paint:{'line-color':['case',['==',['%',['get','elev'],10],0],accent,'#bd8e87'],'line-width':['case',['==',['%',['get','elev'],10],0],1.45,.85],'line-opacity':.88}});
  }
  return {version:8,sources:{osm:{type:'vector',url:'https://tiles.openfreemap.org/planet',attribution:'© OpenStreetMap contributors · OpenMapTiles · OpenFreeMap'},...(active?{dem:{type:'raster-dem',encoding:'terrarium',tiles:['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],tileSize:256,maxzoom:15},contours:{type:'geojson',data:{type:'FeatureCollection',features:[]}}}:{})},layers};
 }
 function applyMode(){
  if(!ready)return;
  const terrain=mode==='terrain',urban=mode==='urban',net=mode==='network';
  lens.setLayoutProperty('terrain-shade','visibility',terrain?'visible':'none');
  lens.setLayoutProperty('contours','visibility',terrain?'visible':'none');
  lens.setPaintProperty('buildings','fill-color',urban?accent:net?'#dedfe2':'#c7c9cc');
  lens.setPaintProperty('buildings','fill-opacity',urban?.95:net?.57:.48);
  lens.setPaintProperty('minor','line-color',net?'#a56965':urban?'#b8b9bc':'#b1b2b5');
  lens.setPaintProperty('minor','line-width',net?1.55:1);
  lens.setPaintProperty('major','line-color',net?accent:'#8b8d92');
  lens.setPaintProperty('major','line-width',net?3.5:2.1);
  lens.setPaintProperty('rail','line-color',net?ink:'#8f949b');
  lens.setPaintProperty('rail','line-width',net?2.75:1.55);
  schedule();
 }
 function draw(){
  raf=0;if(!width()||!height())return;
  const x=px*width(),y=py*height(),radius=clamp(width()*.205,65,112);
  reveal.style.clipPath='circle('+radius+'px at '+x+'px '+y+'px)';
  cross.style.left=x+'px';cross.style.top=y+'px';cross.style.width=2*radius+'px';cross.style.height=2*radius+'px';
  if(!base||!ready)return;
  const p=base.unproject([x,y]);coordinate.textContent=p.lat.toFixed(4)+'°N · '+p.lng.toFixed(4)+'°E';
  if(mode==='terrain'){
   let value=null;
   if(terrainGrid){const c=base.project(p),i=clamp(Math.round(c.x/width()*(terrainGrid.n-1)),0,terrainGrid.n-1),j=clamp(Math.round(c.y/height()*(terrainGrid.n-1)),0,terrainGrid.n-1);value=terrainGrid.z[j*terrainGrid.n+i]}
   metric.textContent=Number.isFinite(value)?'≈ '+Math.round(value)+' m · DEM':demReady?'Elevation unavailable':'Loading elevation…';
  } else metric.textContent=mode==='urban'?'Mapped building footprints':'Road hierarchy · rail';
 }
 function schedule(){if(!raf)raf=requestAnimationFrame(draw)}
 const tileCache=new Map();
 function tileImage(x,y){
  const key=x+'/'+y;if(tileCache.has(key))return tileCache.get(key);
  const task=new Promise((resolve,reject)=>{const img=new Image();img.crossOrigin='anonymous';img.onload=()=>{try{const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,256,256);resolve(ctx.getImageData(0,0,256,256).data)}catch(e){reject(e)}};img.onerror=reject;img.src='https://s3.amazonaws.com/elevation-tiles-prod/terrarium/15/'+x+'/'+y+'.png';});tileCache.set(key,task);return task;
 }
 function mercator(p){const s=32768*256,t=Math.sin(p.lat*Math.PI/180);return [(p.lng+180)/360*s,(.5-Math.log((1+t)/(1-t))/(4*Math.PI))*s]}
 async function terrain(){
  if(!base||!ready||!width()||!height())return;const generation=++demJob,n=45,points=[],pixels=[],keys=new Map();
  demReady=false;terrainGrid=null;schedule();
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const p=base.unproject([width()*i/(n-1),height()*j/(n-1)]),[x,y]=mercator(p),tx=Math.floor(x/256),ty=Math.floor(y/256);points.push([p.lng,p.lat]);pixels.push([tx,ty,Math.floor(x)%256,Math.floor(y)%256]);let k=tx+'/'+ty;if(!keys.has(k))keys.set(k,tileImage(tx,ty))}
  try{
   const values=new Map(await Promise.all([...keys].map(async([k,v])=>[k,await v])));if(generation!==demJob)return;
   const z=pixels.map(([tx,ty,x,y])=>{const d=values.get(tx+'/'+ty),i=(y*256+x)*4;return d[i+3]?d[i]*256+d[i+1]+d[i+2]/256-32768:NaN});
   const valid=z.filter(Number.isFinite);if(!valid.length)throw Error('No elevations');
   const low=Math.min(...valid),high=Math.max(...valid),features=[];
   // Actual 5 m contour isolines from sampled Terrarium DEM. This is a generalised map, not a survey.
   for(let level=Math.ceil(low/5)*5;level<=high;level+=5){
    const lines=[];
    for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){const a=j*n+i,ids=[a,a+1,a+n+1,a+n],zs=ids.map(k=>z[k]);if(zs.some(v=>!Number.isFinite(v)))continue;let hits=[];for(let k=0;k<4;k++){const l=(k+1)%4,v=zs[k],w=zs[l];if((v<level)===(w<level)||v===w)continue;const t=(level-v)/(w-v),p=points[ids[k]],q=points[ids[l]];hits.push([p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])])}for(let k=0;k+1<hits.length;k+=2)lines.push([hits[k],hits[k+1]])}
    if(lines.length)features.push({type:'Feature',properties:{elev:level},geometry:{type:'MultiLineString',coordinates:lines}});
   }
   lens.getSource('contours')?.setData({type:'FeatureCollection',features});terrainGrid={n,z};demReady=true;if(mode==='terrain')status.textContent='5 m contour intervals · approximate DEM';schedule();
  }catch{if(generation!==demJob)return;demReady=true;if(mode==='terrain')status.textContent='Elevation sampling unavailable; hillshade may still render.';schedule()}
 }
 function move(e){const r=host.getBoundingClientRect();px=clamp((e.clientX-r.left)/r.width,.07,.93);py=clamp((e.clientY-r.top)/r.height,.07,.93);schedule()}
 host.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'||e.buttons)move(e)});host.addEventListener('pointerdown',move);
 host.addEventListener('keydown',e=>{if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home'].includes(e.key))return;e.preventDefault();const step=e.shiftKey?.09:.03;if(e.key==='Home')px=py=.5;if(e.key==='ArrowLeft')px-=step;if(e.key==='ArrowRight')px+=step;if(e.key==='ArrowUp')py-=step;if(e.key==='ArrowDown')py+=step;px=clamp(px,.07,.93);py=clamp(py,.07,.93);schedule()});
 qa('[data-lens]').forEach(b=>b.addEventListener('click',()=>{mode=b.dataset.lens;qa('[data-lens]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));status.textContent=mode==='terrain'?(terrainGrid?'5 m contour intervals · approximate DEM':'Terrain data loading…'):mode==='urban'?'Mapped structures; coverage may be incomplete.':'Mapped transport lines; no inferred utilities.';applyMode();schedule()}));
 function resize(){if(!base||!lens)return;const z=zoom();base.resize();lens.resize();base.jumpTo({center,zoom:z});lens.jumpTo({center,zoom:z});const a=base.project(center),b=base.project([center[0]+200/(111320*Math.cos(center[1]*Math.PI/180)),center[1]]);scale.style.width=Math.abs(b.x-a.x)+'px';schedule();terrain()}
 function failure(){status.textContent='Map service unavailable. Open the neighbourhood map using the source link below.';host.classList.add('lens-unavailable')}
 if(!window.maplibregl){failure();return}
 try{
  const args={center,zoom:zoom(),interactive:false,attributionControl:false,renderWorldCopies:false,dragRotate:false,pitch:0,bearing:0,fadeDuration:0};
  base=new maplibregl.Map({...args,container:q('.lens-base',host),style:style(false)});
  lens=new maplibregl.Map({...args,container:q('.lens-active',host),style:style(true)});
  let baseReady=false,lensReady=false;
  const loaded=()=>{if(!baseReady||!lensReady||ready)return;ready=true;host.classList.remove('lens-unavailable');host.classList.add('lens-ready');status.textContent=mode==='terrain'?'Terrain data loading…':mode==='urban'?'Mapped structures; coverage may be incomplete.':'Mapped transport lines; no inferred utilities.';applyMode();resize();if(window.ResizeObserver)new ResizeObserver(resize).observe(host);else window.addEventListener('resize',resize)};
  base.on('load',()=>{baseReady=true;loaded()});lens.on('load',()=>{lensReady=true;loaded()});
  base.on('error',()=>{if(!ready)status.textContent='Map tiles are taking longer to load.'});lens.on('error',()=>{if(!ready)status.textContent='Map tiles are taking longer to load.'});
  setTimeout(()=>{if(!ready)failure()},20000);
 }catch(e){failure()}
}
function init(){setupPracticeLinks();setupLens()}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();