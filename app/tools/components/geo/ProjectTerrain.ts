import { mountTerrainUltra } from './TerrainUltra'
import { mountTerrainExport } from './TerrainExport'
import { mountEngineering } from './TerrainEngineering'
import { mountTerrain3D } from './Terrain3D'
import type { projectToMap } from '../../lib/map-engine/projection'
import type * as Leaflet from 'leaflet'
type MapData=ReturnType<typeof projectToMap>
type Tile={name:string;width:number;height:number;lon:number;lat:number;dx:number;dy:number;values:(number|null)[]}
export function installTerrain(host:HTMLElement,data:MapData,L:typeof Leaflet,map:Leaflet.Map){
 let disposeUltra:(()=>void)|undefined
 const closeUltra=()=>{disposeUltra?.();disposeUltra=undefined}
 let disposed=false;let request:AbortController|undefined;let layer:Leaflet.LayerGroup|undefined
 const root=document.createElement('section');root.className='rounded-xl border border-amber-400/40 bg-black p-5 space-y-4'
 const add=(tag:string,text:string,cls='')=>{const el=document.createElement(tag);el.textContent=text;el.className=cls;root.append(el);return el}
 add('h3','AMA Terrain · Estudio topográfico','text-2xl font-bold text-amber-400')
 add('p','Copernicus GLO-30 · DSM · WGS84 horizontal · resolución nominal 30 m. Elevaciones referenciales; referencia vertical EGM2008 del producto pendiente de verificación documental. '+(data.projection.approximate?'Transformación histórica aproximada.':''),'text-sm text-zinc-400')
 const button=add('button','Generar superficie topográfica','rounded-lg bg-amber-400 px-5 py-3 font-bold text-black disabled:opacity-40') as HTMLButtonElement;button.type='button'
 const status=add('p','','text-sm text-amber-300');status.setAttribute('role','status')
 const result=add('div','','space-y-3');host.replaceChildren(root)
 const p=data.perimeter
 const inside=(x:number,y:number)=>{let hit=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a.lat>y)!==(b.lat>y)&&x<(b.lng-a.lng)*(y-a.lat)/(b.lat-a.lat)+a.lng)hit=!hit}return hit}
 button.onclick=async()=>{
  if(!window.confirm('Se solicitarán archivos y bloques de Copernicus correspondientes a la ubicación del proyecto. La consulta utiliza la extensión geográfica del entorno; no envía el nombre del proyecto. ¿Continuar?'))return
  request?.abort();const c=new AbortController();request=c;button.disabled=true;closeUltra();layer?.remove();result.replaceChildren();status.textContent='Leyendo superficie DEM...'
  try{
   const xs=p.map(v=>v.lng),ys=p.map(v=>v.lat),pad=0.001
   const bounds=[Math.min(...xs)-pad,Math.min(...ys)-pad,Math.max(...xs)+pad,Math.max(...ys)+pad]
   const r=await fetch('/api/ama/terrain/dem',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(bounds),signal:c.signal,cache:'no-store'})
   const d=await r.json();if(disposed||c.signal.aborted)return;if(!r.ok)throw new Error(d.error||'Error DEM.')
   const tiles=d.tiles as Tile[];if(!Array.isArray(tiles)||!tiles.length)throw new Error('Sin cobertura.')
   let min=Infinity,max=-Infinity,sum=0,count=0,missing=0,lo=Infinity,hi=-Infinity
   for(const t of tiles){if(t.values.length!==t.width*t.height)throw new Error('Raster incompleto.');for(let i=0;i<t.values.length;i++){const z=t.values[i];const x=t.lon+(i%t.width)*t.dx,y=t.lat+Math.floor(i/t.width)*t.dy;if(z!==null){lo=Math.min(lo,z);hi=Math.max(hi,z)}if(inside(x,y)){if(z===null)missing++;else{min=Math.min(min,z);max=Math.max(max,z);sum+=z;count++}}}}
   if(!count)throw new Error('No hay muestras válidas dentro del perímetro.')
   const palette=[[35,85,105],[52,120,83],[161,169,91],[174,125,76],[244,235,215]]
   const color=(z:number)=>{const f=Math.max(0,Math.min(4,(z-lo)/Math.max(hi-lo,0.001)*4));const i=Math.min(3,Math.floor(f));return palette[i].map((v,k)=>Math.round(v+(palette[i+1][k]-v)*(f-i)))}
   const group=L.layerGroup();layer=group
   for(const t of tiles){const canvas=document.createElement('canvas');canvas.width=t.width;canvas.height=t.height;const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Canvas no disponible.');const img=ctx.createImageData(t.width,t.height);t.values.forEach((z,i)=>{if(z===null)return;const rgb=color(z);img.data.set([...rgb,255],i*4)});ctx.putImageData(img,0,0)
    const west=t.lon-t.dx/2,north=t.lat-t.dy/2,east=west+t.width*t.dx,south=north+t.height*t.dy
    L.imageOverlay(canvas.toDataURL(),[[south,west],[north,east]],{opacity:0.85,interactive:false,pane:'tilePane',zIndex:300}).addTo(group)
   }
   group.addTo(map)
   const stats=document.createElement('div');stats.className='grid grid-cols-2 md:grid-cols-4 gap-3';for(const [label,value] of [['Mínima',min],['Máxima',max],['Media muestral',sum/count],['Desnivel',max-min]] as const){const card=document.createElement('div');card.className='rounded-lg bg-zinc-900 p-4';card.textContent=`${label}: ${value.toFixed(1)} m`;stats.append(card)}result.append(stats)
   const legend=document.createElement('div');legend.style.cssText='height:18px;border-radius:4px;background:linear-gradient(to right,#235569,#347853,#a1a95b,#ae7d4c,#f4ebd7)';result.append(legend)
   const range=document.createElement('p');range.textContent=`Escala del entorno: ${lo.toFixed(1)} a ${hi.toFixed(1)} m · ${count} muestras interiores válidas · ${missing} sin dato. Media no ponderada por superficie.`;result.append(range)
   const toggle=document.createElement('button');toggle.type='button';toggle.className='rounded border border-zinc-600 px-4 py-2';toggle.textContent='Ocultar relieve';toggle.onclick=()=>{if(map.hasLayer(group)){group.remove();toggle.textContent='Mostrar relieve'}else{group.addTo(map);toggle.textContent='Ocultar relieve'}};result.append(toggle)
   const opacity=document.createElement('input');opacity.type='range';opacity.min='0';opacity.max='100';opacity.value='85';opacity.setAttribute('aria-label','Opacidad del relieve');opacity.oninput=()=>group.eachLayer(l=>(l as Leaflet.ImageOverlay).setOpacity(Number(opacity.value)/100));result.append(opacity)
   const source=document.createElement('p');source.className='text-xs text-zinc-400';source.textContent='Fuente: Copernicus DEM GLO-30, © DLR e.V. 2010–2014 y © Airbus Defence and Space GmbH 2014–2018; distribuido mediante AWS Open Data. Visualización aproximada en Web Mercator. '+tiles.map(t=>t.name).join(' · ');result.append(source)
   const view3d=document.createElement('button');view3d.type='button';result.append(view3d);const scene=document.createElement('div');result.append(scene)
   view3d.textContent='Visor 3D clásico'
   view3d.className='rounded border border-zinc-600 px-4 py-3'
   const ultra=document.createElement('button');ultra.type='button';ultra.className='rounded-lg bg-amber-400 px-4 py-3 font-bold text-black';ultra.textContent='Abrir terreno 3D Ultra'
   result.insertBefore(ultra,view3d)
   const ultraHost=document.createElement('div');result.insertBefore(ultraHost,scene)
   ultra.onclick=()=>{
    if(disposeUltra){closeUltra();ultra.textContent='Abrir terreno 3D Ultra';return}
    scene.replaceChildren();view3d.textContent='Visor 3D clásico'
    disposeUltra=mountTerrainUltra(ultraHost,tiles,p,data.claims.map(c=>c.vertices),lo,hi)
    ultra.textContent='Cerrar terreno 3D Ultra'
   }
   view3d.onclick=()=>{
    closeUltra();ultra.textContent='Abrir terreno 3D Ultra'
    if(scene.childElementCount){scene.replaceChildren();view3d.textContent='Visor 3D clásico'}
    else{mountTerrain3D(scene,tiles,p,color,lo,hi);view3d.textContent='Cerrar visor clásico'}
   }
   const engineering=document.createElement('div');result.append(engineering);mountEngineering(engineering,tiles,p)
   mountTerrainExport(result,tiles,p,{min,max,mean:sum/count,count,missing},String(d.queriedAt),data.projection.approximate,engineering)
   status.textContent='Superficie cargada. Resultados temporales, no guardados.'
  }catch(e){if(!disposed&&!c.signal.aborted){closeUltra();layer?.remove();result.replaceChildren();status.textContent=e instanceof Error?e.message:'Error DEM.'}}finally{if(!disposed&&!c.signal.aborted)button.disabled=false}
 }
 return()=>{disposed=true;request?.abort();closeUltra();layer?.remove();root.remove()}
}
