(()=>{'use strict';
const q=(s,r=document)=>r.querySelector(s),qa=(s,r=document)=>[...r.querySelectorAll(s)];
function setupPracticeLinks(){qa('[data-practice-filter]').forEach(a=>a.addEventListener('click',()=>{q('[data-view="gallery"]')?.click();q('.filter[data-filter="'+a.dataset.practiceFilter+'"]')?.click()}));qa('[data-practice-view]').forEach(a=>a.addEventListener('click',()=>{q('.filter[data-filter="all"]')?.click();q('[data-view="'+a.dataset.practiceView+'"]')?.click()}));const archive=q('.nav-archive');if(!archive)return;function close(){archive.open=false}archive.addEventListener('click',e=>{if(e.target.closest('a'))close()});document.addEventListener('click',e=>{if(archive.open&&!archive.contains(e.target))close()});archive.addEventListener('keydown',e=>{if(e.key==='Escape'){close();q('summary',archive)?.focus()}});window.addEventListener('hashchange',close)}
function setupLens(){
 const canvas=q('#spatial-lens');if(!canvas||!canvas.getContext)return;const ctx=canvas.getContext('2d');if(!ctx)return;
 const coordinate=q('#lens-coordinate'),metric=q('#lens-metric');let width=0,height=0,mode='terrain',px=55,py=50,frame=0;
 const paper='#f3f4f7',ink='#171917',accent='#b83230',soft='#d7dae0',muted='#a3a7af';
 const river=x=>58+7*Math.sin(x/12)+3.6*Math.sin(x/5.6);
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 const elev=(x,y)=>clamp(45+30*Math.sin((x+12)/35)*Math.cos((y-10)/29)+15*Math.sin((x+y)/19)+18*Math.cos((y-80)/13)-16*Math.exp(-Math.pow((y-river(x))/11,2)),0,100);
 const hash=(x,y)=>{const a=Math.sin(x*127.1+y*311.7)*43758.5453;return a-Math.floor(a)};
 const levels=[10,20,30,40,50,60,70,80,90],contours=[];
 // Marching squares on a deterministic synthetic surface.
 for(const level of levels){const segments=[];for(let y=0;y<100;y+=2)for(let x=0;x<100;x+=2){const corners=[[x,y],[x+2,y],[x+2,y+2],[x,y+2]],values=corners.map(p=>elev(p[0],p[1])),hits=[];for(let i=0;i<4;i++){const j=(i+1)%4,a=values[i],b=values[j];if((a<level)===(b<level)||a===b)continue;const t=(level-a)/(b-a);hits.push([corners[i][0]+2*t*(corners[j][0]-corners[i][0])/2,corners[i][1]+2*t*(corners[j][1]-corners[i][1])/2])}for(let k=0;k+1<hits.length;k+=2)segments.push([hits[k],hits[k+1]])}contours.push({level,segments})}
 const parcels=[];for(let y=5;y<98;y+=4)for(let x=4;x<98;x+=4){const z=elev(x,y),d=Math.abs(y-river(x));if(d<5||z>76||z<24||hash(x,y)<.22)continue;const d2=hash(y,x);parcels.push([x+(d2-.5)*.8,y+(hash(x+3,y)-.5)*.6,1.3+1.25*d2,1.2+1.3*hash(y+1,x)])}
 const roads=[[[0,24],[18,30],[36,25],[57,33],[78,27],[100,35]],[[0,78],[22,73],[40,82],[64,75],[82,86],[100,83]],[[22,0],[24,18],[20,38],[27,61],[25,82],[27,100]],[[68,0],[65,24],[72,45],[66,67],[73,84],[77,100]],[[0,48],[18,45],[41,47],[57,55],[75,51],[100,48]],[[43,0],[40,26],[47,50],[41,74],[45,100]]];
 const nodes=[[18,30],[36,25],[57,33],[78,27],[22,73],[40,82],[64,75],[82,86],[20,38],[27,61],[72,45],[66,67],[41,47],[57,55],[75,51],[47,50]];
 function path(points){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]))}
 function grid(){ctx.strokeStyle=soft;ctx.lineWidth=.11;ctx.beginPath();for(let i=0;i<=100;i+=10){ctx.moveTo(i,0);ctx.lineTo(i,100);ctx.moveTo(0,i);ctx.lineTo(100,i)}ctx.stroke()}
 function terrain(emphasis){for(const c of contours){ctx.strokeStyle=emphasis?(c.level%20===0?accent:'#a96865'):'#c5c7cb';ctx.lineWidth=emphasis?(c.level%20===0?.37:.2):.16;ctx.beginPath();for(const [a,b] of c.segments){ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1])}ctx.stroke()}}
 function water(){const p=[];for(let x=0;x<=100;x+=1)p.push([x,river(x)]);path(p);ctx.strokeStyle='#c9d1da';ctx.lineWidth=2.3;ctx.stroke();path(p);ctx.strokeStyle='#a1afbf';ctx.lineWidth=.43;ctx.stroke()}
 function urban(emphasis){ctx.fillStyle=emphasis?accent:'#c2c5c9';for(const [x,y,w,h] of parcels)ctx.fillRect(x,y,w,h);for(const r of roads){path(r);ctx.lineWidth=emphasis?.32:.27;ctx.strokeStyle=emphasis?'#7b5252':'#b0b4ba';ctx.stroke()}}
 function networks(emphasis){for(const r of roads){path(r);ctx.lineWidth=emphasis?.75:.26;ctx.strokeStyle=emphasis?accent:'#b0b4ba';ctx.stroke()}ctx.fillStyle=emphasis?ink:muted;for(const [x,y] of nodes){ctx.beginPath();ctx.arc(x,y,emphasis?1.15:.45,0,Math.PI*2);ctx.fill()}}
 function active(){if(mode==='terrain'){terrain(true);water()}else if(mode==='urban'){terrain(false);water();urban(true)}else{terrain(false);water();urban(false);networks(true)}}
 function draw(){frame=0;if(!width||!height)return;ctx.setTransform(canvas.width/100,0,0,canvas.height/100,0,0);ctx.clearRect(0,0,100,100);ctx.fillStyle=paper;ctx.fillRect(0,0,100,100);grid();terrain(false);water();urban(false);networks(false);
 const rx=19,ry=rx*width/height;ctx.save();ctx.beginPath();ctx.ellipse(px,py,rx,ry,0,0,Math.PI*2);ctx.clip();ctx.fillStyle=paper;ctx.fillRect(0,0,100,100);grid();active();ctx.restore();
 ctx.beginPath();ctx.ellipse(px,py,rx,ry,0,0,Math.PI*2);ctx.strokeStyle=ink;ctx.lineWidth=.3;ctx.stroke();
 ctx.strokeStyle=accent;ctx.lineWidth=.24;ctx.beginPath();ctx.moveTo(px-rx-4,py);ctx.lineTo(px-rx+1,py);ctx.moveTo(px+rx-1,py);ctx.lineTo(px+rx+4,py);ctx.moveTo(px,py-ry-4);ctx.lineTo(px,py-ry+1);ctx.moveTo(px,py+ry-1);ctx.lineTo(px,py+ry+4);ctx.moveTo(px-1.6,py);ctx.lineTo(px+1.6,py);ctx.moveTo(px,py-1.6);ctx.lineTo(px,py+1.6);ctx.stroke();
 // Subtle inner frame registration marks.
 ctx.strokeStyle=muted;ctx.lineWidth=.2;for(const [x,y,dx,dy] of [[2,2,1,1],[98,2,-1,1],[2,98,1,-1],[98,98,-1,-1]]){ctx.beginPath();ctx.moveTo(x+dx*3,y);ctx.lineTo(x,y);ctx.lineTo(x,y+dy*3);ctx.stroke()}
 coordinate.textContent='X '+String(Math.round(px)).padStart(3,'0')+' · Y '+String(Math.round(py)).padStart(3,'0');const z=Math.round(elev(px,py));const d=Math.abs(py-river(px));metric.textContent=mode==='terrain'?'Relative elevation '+z+'/100':mode==='urban'?(d<5?'Water corridor':z>76?'High ground':z<24?'Lowland':'Potential built fabric'):'Network nodes '+nodes.filter(([x,y])=>Math.hypot(x-px,y-py)<21).length+' nearby';
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(draw)}
 function resize(){const rect=canvas.getBoundingClientRect();width=rect.width;height=rect.height;if(!width||!height)return;const dpr=Math.min(window.devicePixelRatio||1,2);canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);schedule()}
 function pointer(e){const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;px=clamp((e.clientX-r.left)/r.width*100,10,90);py=clamp((e.clientY-r.top)/r.height*100,12,88);schedule()}
 canvas.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'||e.buttons)pointer(e)});canvas.addEventListener('pointerdown',pointer);
 canvas.addEventListener('keydown',e=>{const step=e.shiftKey?9:3;if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home'].includes(e.key))return;e.preventDefault();if(e.key==='Home'){px=55;py=50}if(e.key==='ArrowUp')py-=step;if(e.key==='ArrowDown')py+=step;if(e.key==='ArrowLeft')px-=step;if(e.key==='ArrowRight')px+=step;px=clamp(px,10,90);py=clamp(py,12,88);schedule()});
 qa('[data-lens]').forEach(b=>b.addEventListener('click',()=>{mode=b.dataset.lens;qa('[data-lens]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));schedule()}));
 if(window.ResizeObserver)new ResizeObserver(resize).observe(canvas);else window.addEventListener('resize',resize);resize();
}
function init(){setupPracticeLinks();setupLens()}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();