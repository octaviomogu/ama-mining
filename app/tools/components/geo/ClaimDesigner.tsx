'use client'
import {useEffect,useMemo,useState} from 'react'
import type * as Leaflet from 'leaflet'
import {createDesignProject,encodeTransfer,makeCandidate,rectangleFromCorners,TRANSFER_KEY,type Candidate} from '../../lib/claim-designer/design'
import type {DesignMode,FitPolicy} from '../../lib/claim-designer/dimensions'
import {toGeographic,type GeographicPoint} from '../../lib/map-engine/projection'
import {downloadProject} from '../../lib/project-engine'
type Props={map:Leaflet.Map|null;L:typeof Leaflet|null;commune:string;onDrawing:(value:boolean)=>void}
const secondary='rounded-lg border border-zinc-600 px-3 py-2 text-sm font-semibold disabled:opacity-40'
const primary='rounded-lg bg-amber-400 px-4 py-3 text-sm font-bold text-black disabled:opacity-40'
const input='w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2'
const fmt=(n:number,d=0)=>n.toLocaleString('es-CL',{minimumFractionDigits:d,maximumFractionDigits:d})
const modes:Record<DesignMode,string>={exploration:'Exploración · pedimento','exploitation-single':'Explotación · una pertenencia','exploitation-group':'Explotación · grupo regular'}
export default function ClaimDesigner({map,L,commune,onDrawing}:Props){
 const [expanded,setExpanded]=useState(false),[drawing,setDrawing]=useState(false),[method,setMethod]=useState<'rectangle'|'polygon'>('rectangle')
 const [clicks,setClicks]=useState<GeographicPoint[]>([]),[finished,setFinished]=useState(false)
 const [mode,setMode]=useState<DesignMode>('exploration'),[policy,setPolicy]=useState<FitPolicy>('cover')
 const [name,setName]=useState(''),[place,setPlace]=useState(''),[accept,setAccept]=useState(false),[error,setError]=useState('')
 const raw=useMemo(()=>method==='rectangle'&&clicks.length===2?rectangleFromCorners(clicks[0],clicks[1]):clicks,[method,clicks])
 const computation=useMemo<{candidate:Candidate|null;error:string}>(()=>{
  if(!finished||raw.length<3)return {candidate:null,error:''}
  try{return {candidate:makeCandidate(raw,mode,policy),error:''}}
  catch(e){return {candidate:null,error:e instanceof Error?e.message:'No se pudo ajustar el dibujo.'}}
 },[finished,raw,mode,policy])
 const candidate=computation.candidate
 useEffect(()=>{setAccept(false);setError('')},[candidate,name,place])
 useEffect(()=>{onDrawing(drawing);return()=>onDrawing(false)},[drawing,onDrawing])
 useEffect(()=>{
  if(!map||!drawing)return
  const host=map.getContainer(),prior=host.style.cursor,wasDouble=map.doubleClickZoom.enabled()
  host.classList.add('ama-claim-drawing');host.style.cursor='crosshair';map.doubleClickZoom.disable()
  const clicked=(event:Leaflet.LeafletMouseEvent)=>{
   const p={lat:event.latlng.lat,lng:event.latlng.lng}
   setClicks(old=>method==='rectangle'?(old.length>=2?old:[...old,p]):old.length>=40?old:[...old,p])
  }
  map.on('click',clicked)
  return()=>{map.off('click',clicked);host.classList.remove('ama-claim-drawing');host.style.cursor=prior;if(wasDouble)map.doubleClickZoom.enable()}
 },[map,drawing,method])
 useEffect(()=>{
  if(method==='rectangle'&&clicks.length===2&&drawing){setDrawing(false);setFinished(true)}
 },[method,clicks.length,drawing])
 useEffect(()=>{
  if(!map||!L||!expanded)return
  const layer=L.layerGroup().addTo(map)
  try{
   const pts=raw.map(p=>L.latLng(p.lat,p.lng))
   if(pts.length>=3&&finished)L.polygon(pts,{color:'#f8fafc',weight:2,dashArray:'6 5',fillOpacity:0.05,interactive:false}).addTo(layer)
   else if(pts.length>=2)L.polyline(pts,{color:'#f8fafc',weight:2,dashArray:'6 5',interactive:false}).addTo(layer)
   for(const p of pts)L.circleMarker(p,{radius:3,color:'#fff',fillOpacity:0.8,interactive:false}).addTo(layer)
   if(candidate){
    L.polygon(candidate.mapVertices.map(p=>L.latLng(p.lat,p.lng)),{color:'#ffbf00',weight:4,fillOpacity:0.14,interactive:false}).addTo(layer)
    if(candidate.mode==='exploitation-group'){
     const f=candidate.fit
     const edge=(east1:number,north1:number,east2:number,north2:number)=>{
      const p=toGeographic({name:'A',east:east1,north:north1},candidate.crs)
      const q=toGeographic({name:'B',east:east2,north:north2},candidate.crs)
      L.polyline([L.latLng(p.lat,p.lng),L.latLng(q.lat,q.lng)],{color:'#ffbf00',weight:1.5,dashArray:'4 3',interactive:false}).addTo(layer)
     }
     for(let i=1;i<f.columns;i++)edge(f.minEast+i*f.cellWidth,f.minNorth,f.minEast+i*f.cellWidth,f.maxNorth)
     for(let i=1;i<f.rows;i++)edge(f.minEast,f.minNorth+i*f.cellHeight,f.maxEast,f.minNorth+i*f.cellHeight)
    }
    L.circleMarker([candidate.mapCenter.lat,candidate.mapCenter.lng],{radius:5,color:'#ffbf00',fillOpacity:1,interactive:false}).addTo(layer)
   }
  }catch{setAccept(false);setError('No fue posible mostrar el diseño; redibuje antes de continuar.')}
  return()=>{layer.remove()}
 },[map,L,expanded,raw,finished,candidate])
 function begin(next:'rectangle'|'polygon'){
  setMethod(next);setClicks([]);setFinished(false);setDrawing(true);setError('');setAccept(false);map?.closePopup();map?.getContainer().scrollIntoView({block:'center',behavior:'smooth'})
 }
 function reset(){setDrawing(false);setClicks([]);setFinished(false);setAccept(false);setError('')}
 function open(){if(!expanded){setPlace(commune);setExpanded(true)}else{reset();setExpanded(false)}}
 function complete(){if(method==='polygon'&&clicks.length>=3){setDrawing(false);setFinished(true)}}
 function send(download:boolean){
  setError('')
  if(!candidate||!accept||!name.trim()||error.startsWith('No fue posible mostrar el diseño'))return
  try{
   const project=createDesignProject(candidate,name,place)
   if(download){downloadProject(project);return}
   const data=encodeTransfer(project)
   // Same-tab, same-origin, short-lived transfer; never a query parameter or a server record.
   sessionStorage.setItem(TRANSFER_KEY,data)
   window.location.assign('/tools/plan-studio/polygon?claimDesigner=1')
  }catch(e){setError((e instanceof Error?e.message:'No se pudo transferir.')+' Puede descargar el archivo .AMA como alternativa.')}
 }
 return <section className="rounded-xl border border-amber-400/50 bg-[#121212] p-4 space-y-3">
  <style>{'.ama-claim-drawing .leaflet-interactive{pointer-events:none !important;}'}</style>
  <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-bold">Diseñar concesión minera</h2><p className="text-sm text-zinc-400">Seleccione un terreno y prepare un nuevo proyecto preliminar.</p></div><button type="button" className={primary} disabled={!map||!L} onClick={open}>{expanded?'Cerrar diseñador':'Dibujar concesión'}</button></div>
  {expanded&&<>
   <div className="grid gap-3 sm:grid-cols-2">
    <label className="block text-sm">Tipo de proyecto<select className={input+' mt-1'} value={mode} onChange={e=>{setAccept(false);setMode(e.target.value as DesignMode)}}>{Object.entries(modes).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
    <label className="block text-sm">Ajuste geométrico<select className={input+' mt-1'} value={policy} onChange={e=>{setAccept(false);setPolicy(e.target.value as FitPolicy)}}><option value="cover">Abarcar todo lo dibujado</option><option value="nearest">Dimensiones más cercanas (puede recortar)</option></select></label>
   </div>
   <div className="flex flex-wrap items-center gap-2">
    <button type="button" className={secondary} disabled={!map} onClick={()=>begin('rectangle')}>Rectángulo · 2 esquinas</button>
    <button type="button" className={secondary} disabled={!map} onClick={()=>begin('polygon')}>Polígono libre</button>
    {drawing&&method==='polygon'&&<button type="button" className={primary} disabled={clicks.length<3} onClick={complete}>Terminar dibujo</button>}
    {drawing&&<button type="button" className={secondary} disabled={!clicks.length} onClick={()=>setClicks(old=>old.slice(0,-1))}>Deshacer punto</button>}
    <button type="button" className={secondary} disabled={!clicks.length&&!drawing} onClick={reset}>Limpiar</button>
   </div>
   <p role="status" className="text-sm text-zinc-300">{drawing?(method==='rectangle'?(clicks.length?'Marque la esquina opuesta sobre el mapa.':'Marque la primera esquina sobre el mapa.'):'Marque los vértices sobre el mapa ('+clicks.length+'/40) y termine el dibujo.'):finished?'Blanco: selección original. Amarillo: propuesta ajustada.':'Elija una herramienta de dibujo y haga clic sobre el mapa.'}</p>
   {computation.error&&<p role="alert" className="text-sm text-amber-400">{computation.error}</p>}
   {candidate&&<>
    <div className="grid gap-2 grid-cols-2 lg:grid-cols-4 text-sm">
     <div className="rounded-lg border border-zinc-700 p-3"><p className="text-zinc-400">Área dibujada</p><strong>{fmt(candidate.rawHectares,2)} ha</strong></div>
     <div className="rounded-lg border border-amber-400/60 p-3"><p className="text-zinc-400">Propuesta</p><strong className="text-lg text-amber-400">{fmt(candidate.fit.hectares)} ha</strong></div>
     <div className="rounded-lg border border-zinc-700 p-3"><p className="text-zinc-400">Este-Oeste × Norte-Sur</p><strong>{fmt(candidate.fit.width)} × {fmt(candidate.fit.height)} m</strong></div>
     <div className="rounded-lg border border-zinc-700 p-3"><p className="text-zinc-400">Datum / Huso</p><strong>{candidate.crs.datum} / {candidate.crs.zone}</strong></div>
    </div>
    <p className="text-sm">{candidate.fit.covers?'La propuesta abarca la selección.':'La propuesta no abarca toda la selección.'} Diferencia de superficie: {fmt(candidate.fit.hectares-candidate.rawHectares,2)} ha. Centro: E {fmt(candidate.fit.east)} · N {fmt(candidate.fit.north)} m (ajuste a 10 m).</p>
    {mode==='exploitation-group'&&<p className="text-sm">{candidate.fit.count} pertenencias de {fmt(candidate.fit.cellWidth*candidate.fit.cellHeight/10000,2)} ha cada una · {candidate.fit.columns} columnas × {candidate.fit.rows} filas. Cuadrícula amarilla discontinua: pertenencias propuestas.</p>}
    <div className="grid gap-3 sm:grid-cols-2">
     <label className="block text-sm">Nombre del proyecto<input className={input+' mt-1'} value={name} maxLength={60} onChange={e=>{setAccept(false);setName(e.target.value)}} placeholder="Ej. AMA 1"/></label>
     <label className="block text-sm">Comuna indicada (verificar)<input className={input+' mt-1'} value={place} maxLength={100} onChange={e=>{setAccept(false);setPlace(e.target.value)}} placeholder="Comuna del proyecto"/></label>
    </div>
    <p className="text-sm text-amber-300">Anteproyecto: transformación histórica aproximada y dimensiones iniciales comprobadas. No acredita disponibilidad jurídica ni sustituye una mensura. El ajuste puede abarcar terrenos adicionales. Verifique los antecedentes con un profesional.</p>
    <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={accept} onChange={e=>setAccept(e.target.checked)} className="mt-1"/>Revisé el perímetro amarillo, el datum y el huso. Acepto transferir este diseño preliminar, sujeto a revisión profesional.</label>
    <div className="flex flex-wrap gap-2"><button type="button" className={primary} disabled={!accept||!name.trim()||error.startsWith('No fue posible mostrar el diseño')} onClick={()=>send(false)}>Continuar en AMA Mining Studio</button><button type="button" className={secondary} disabled={!accept||!name.trim()||error.startsWith('No fue posible mostrar el diseño')} onClick={()=>send(true)}>Descargar borrador .AMA</button></div>
   </>}
   {error&&<p role="alert" className="text-sm text-red-400">{error}</p>}
  </>}
 </section>
}
