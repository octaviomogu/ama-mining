type SurfaceTile = {name:string;width:number;height:number;lon:number;lat:number;dx:number;dy:number;values:(number|null)[]}
type Point = {lng:number;lat:number;name:string}
type V = [number,number,number]
export function mountTerrain3D(host:HTMLElement, tiles:SurfaceTile[], perimeter:Point[], color:(z:number)=>number[], low:number, high:number) {
 const panel=document.createElement('section');panel.className='rounded-xl border border-zinc-700 bg-zinc-950 p-4 space-y-3';host.append(panel)
 const title=document.createElement('h3');title.className='text-lg font-bold text-amber-400';title.textContent='AMA Terrain 3D · Exploración del relieve';panel.append(title)
 const controls=document.createElement('div');controls.className='flex flex-wrap gap-4 items-center';panel.append(controls)
 const canvas=document.createElement('canvas');canvas.width=1100;canvas.height=650;canvas.className='w-full rounded-lg bg-zinc-900';canvas.style.touchAction='none';canvas.tabIndex=0;canvas.setAttribute('aria-label','Relieve tridimensional interactivo');panel.append(canvas)
 const ctx=canvas.getContext('2d');if(!ctx){panel.textContent='Canvas 3D no disponible.';return}
 const note=document.createElement('p');note.className='text-xs text-zinc-400';note.textContent='Copernicus GLO-30 · vista ortográfica local, malla simplificada. Arrastre para rotar; rueda para acercar. No es un levantamiento topográfico. Líneas y vértices aproximados a la muestra DEM más cercana.';panel.append(note)
 const lon0=perimeter.reduce((s,p)=>s+p.lng,0)/perimeter.length,lat0=perimeter.reduce((s,p)=>s+p.lat,0)/perimeter.length
 const mx=111320*Math.cos(lat0*Math.PI/180),my=111132
 const local=(lon:number,lat:number,z:number):V=>[(lon-lon0)*mx,(lat-lat0)*my,z-low]
 const faces:{v:[V,V,V];rgb:number[]}[]=[];let extent=1
 const step=Math.max(1,Math.ceil(Math.sqrt(tiles.reduce((s,t)=>s+t.width*t.height,0)/18000)))
 for(const t of tiles){
  const xs:number[]=[],ys:number[]=[];for(let x=0;x<t.width-1;x+=step)xs.push(x);xs.push(t.width-1);for(let y=0;y<t.height-1;y+=step)ys.push(y);ys.push(t.height-1)
  const vertex=(x:number,y:number):V|null=>{const z=t.values[y*t.width+x];if(z===null||!Number.isFinite(z))return null;const v=local(t.lon+x*t.dx,t.lat+y*t.dy,z);extent=Math.max(extent,Math.abs(v[0]),Math.abs(v[1]));return v}
  const add=(a:V|null,b:V|null,c:V|null)=>{if(a&&b&&c)faces.push({v:[a,b,c],rgb:color(low+(a[2]+b[2]+c[2])/3)})}
  for(let j=1;j<ys.length;j++)for(let i=1;i<xs.length;i++){const a=vertex(xs[i-1],ys[j-1]),b=vertex(xs[i],ys[j-1]),c=vertex(xs[i],ys[j]),d=vertex(xs[i-1],ys[j]);add(a,b,c);add(a,c,d)}
 }
 const sample=(lon:number,lat:number):V|null=>{for(const t of tiles){const x=Math.round((lon-t.lon)/t.dx),y=Math.round((lat-t.lat)/t.dy);if(x>=0&&x<t.width&&y>=0&&y<t.height){const z=t.values[y*t.width+x];if(z!==null&&Number.isFinite(z))return local(lon,lat,z)}}return null}
 const lines:(V|null)[][]=[];for(let i=0;i<perimeter.length;i++){const a=perimeter[i],b=perimeter[(i+1)%perimeter.length];const n=Math.min(500,Math.max(1,Math.ceil(Math.hypot((b.lng-a.lng)*mx,(b.lat-a.lat)*my)/15)));lines.push(Array.from({length:n+1},(_,j)=>sample(a.lng+(b.lng-a.lng)*j/n,a.lat+(b.lat-a.lat)*j/n)))}
 let yaw=-0.65,pitch=0.65,zoom=1,ex=1
 function draw(){if(!ctx)return;const scale=zoom*250/Math.max(extent,(high-low)*ex/2,1);const co=Math.cos(yaw),si=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch)
  const project=(v:V):V=>{const x=v[0]*co-v[1]*si,y=v[0]*si+v[1]*co,z=(v[2]-(high-low)/2)*ex;return [550+x*scale,325-(y*sp+z*cp)*scale,y*cp-z*sp]}
  ctx.fillStyle='#15171b';ctx.fillRect(0,0,1100,650)
  const sorted=faces.map(f=>{const v=f.v.map(project);return {v,rgb:f.rgb,d:(v[0][2]+v[1][2]+v[2][2])/3}}).sort((a,b)=>b.d-a.d)
  for(const f of sorted){ctx.beginPath();ctx.moveTo(f.v[0][0],f.v[0][1]);ctx.lineTo(f.v[1][0],f.v[1][1]);ctx.lineTo(f.v[2][0],f.v[2][1]);ctx.closePath();ctx.fillStyle=`rgb(${f.rgb.join(',')})`;ctx.fill();ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=.6;ctx.stroke()}
  ctx.strokeStyle='#ffd54a';ctx.lineWidth=2.5;for(const line of lines){ctx.beginPath();let started=false;for(const v of line){if(!v){started=false;continue}const q=project(v);if(started)ctx.lineTo(q[0],q[1]);else ctx.moveTo(q[0],q[1]);started=true}ctx.stroke()}
  ctx.font='bold 13px sans-serif';for(const p of perimeter){const v=sample(p.lng,p.lat);if(!v)continue;const q=project(v);ctx.fillStyle='#ffd54a';ctx.beginPath();ctx.arc(q[0],q[1],4,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#111';ctx.lineWidth=3;ctx.strokeText(p.name,q[0]+6,q[1]-6);ctx.fillText(p.name,q[0]+6,q[1]-6)}
  ctx.fillStyle='#eee';ctx.font='15px sans-serif';ctx.fillText(`Exageración vertical ${ex.toFixed(1)}× · ${faces.length.toLocaleString('es-CL')} triángulos`,20,28)
 }
 const label=document.createElement('label');label.textContent='Exageración vertical ';const range=document.createElement('input');range.type='range';range.min='1';range.max='5';range.step='.5';range.value='1';range.oninput=()=>{ex=Number(range.value);draw()};label.append(range);controls.append(label)
 const reset=document.createElement('button');reset.type='button';reset.className='rounded border border-zinc-600 px-3 py-2';reset.textContent='Restablecer vista';reset.onclick=()=>{yaw=-.65;pitch=.65;zoom=1;ex=1;range.value='1';draw()};controls.append(reset)
 let drag=false;canvas.onpointerdown=e=>{drag=true;canvas.setPointerCapture(e.pointerId)};canvas.onpointerup=canvas.onpointercancel=()=>{drag=false};canvas.onpointermove=e=>{if(drag){yaw+=e.movementX*.008;pitch=Math.max(.12,Math.min(1.55,pitch+e.movementY*.008));draw()}};canvas.onwheel=e=>{e.preventDefault();zoom=Math.max(.4,Math.min(5,zoom*Math.exp(-e.deltaY*.001)));draw()};canvas.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-'].includes(e.key))return;e.preventDefault();if(e.key==='ArrowLeft')yaw-=.1;if(e.key==='ArrowRight')yaw+=.1;if(e.key==='ArrowUp')pitch=Math.min(1.55,pitch+.1);if(e.key==='ArrowDown')pitch=Math.max(.12,pitch-.1);if(e.key==='+')zoom=Math.min(5,zoom*1.1);if(e.key==='-')zoom=Math.max(.4,zoom/1.1);draw()};draw()
}
