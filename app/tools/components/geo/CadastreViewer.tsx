"use client"
import {useCallback,useEffect,useRef,useState} from 'react'
import ClaimDesigner from './ClaimDesigner'
import type * as Leaflet from 'leaflet'
import {TYPES,STATES,FIELDS,MAX_MAP_PAGES,PAGE_MAP,PAGE_SEARCH,parseBBox,roundedBBox,chosenCommune,objectId,type BBox,type Row,type PageData} from '../../lib/geo-engine/ultra'
import 'leaflet/dist/leaflet.css'

const endpoint='/api/ama/geo/ultra'
const fieldNames:Record<string,string>={NOMBRE:'Nombre',NUMERO_ROL:'Rol minero',TITULAR_NOMBRE:'Titular'}
const detailConfigs=[{id:'0',label:'Vértices',color:'#facc15'},{id:'1',label:'Pertenencias',color:'#38bdf8'},{id:'3',label:'Demasías',color:'#f97316'}]
const fields=[['NUMERO_ROL','Rol'],['DV_ROL','DV'],['TIPO_CONCESION','Tipo'],['SITUACION_CONCESION','Situación'],['HECTAREAS','Superficie registrada (ha)'],['COMUNA','Comuna'],['TITULAR_NOMBRE','Titular'],['DATUM','Datum informado'],['HUSO','Huso'],['FECHA_ACTUALIZACION','Actualización fuente']]
const panel='rounded-xl border p-4 bg-[#121212] border-zinc-700'
const button='rounded-lg border border-zinc-600 px-4 py-2.5 text-sm font-semibold disabled:opacity-40'
const action='rounded-lg bg-amber-400 text-black font-bold px-4 py-3 disabled:opacity-40'
const inputStyle='w-full rounded-lg bg-zinc-900 border border-zinc-700 p-3'
const toggle=(a:string[],v:string)=>a.includes(v)?a.filter(x=>x!==v):[...a,v]
const display=(x:unknown)=>x==null||x===''?'Sin dato':String(x)
const time=(value:string)=>new Date(value).toLocaleString('es-CL')
function fieldValue(key:string,value:unknown){
 if(key==='FECHA_ACTUALIZACION'&&typeof value==='number'&&Number.isFinite(value)){
  const date=new Date(value);if(Number.isFinite(date.getTime()))return date.toISOString().slice(0,10)
 }
 return display(value)
}
type Snapshot={bbox:BBox;key:string}
type SearchSpec={commune:string;q:string;field:string;types:string[];states:string[];offset:number;locate:boolean}
type MapState={kind:'idle'|'loading'|'ready'|'partial'|'error'|'disabled'|'busy'|'invalid';count:number;message:string;queriedAt?:string;elapsed?:number;cached?:boolean}
type SearchState={rows:Row[];nextOffset:number|null;limited:boolean;loading:boolean;message:string;queriedAt?:string}
const emptySearch:SearchState={rows:[],nextOffset:null,limited:false,loading:false,message:'Busque por comuna, nombre, rol o titular.'}

class GeoQueryFailure extends Error {readonly status:number;constructor(status:number,message:string){super(message);this.status=status}}
function failureKind(error:unknown):MapState['kind']{return error instanceof GeoQueryFailure?(error.status===503?'disabled':error.status===429?'busy':error.status===400?'invalid':'error'):'error'}
async function getPage(p:URLSearchParams,signal:AbortSignal):Promise<PageData>{
 const r=await fetch(endpoint+'?'+p,{signal,cache:'no-store'})
 const value=await r.json()
 if(!r.ok)throw new GeoQueryFailure(r.status,value.error||'Consulta no disponible.')
 return value as PageData
}
function filters(types:string[],states:string[],commune:string){return {types:types.join(','),states:states.join(','),commune}}
function popup(row:Row){
 const root=document.createElement('div')
 const title=document.createElement('strong');title.textContent=display(row.NOMBRE);root.appendChild(title)
 for(const [k,label] of fields){const div=document.createElement('div');div.textContent=label+': '+fieldValue(k,row[k]);root.appendChild(div)}
 return root
}
function styleFor(row:Row|undefined,opacity:number){
 return {color:row?.SITUACION_CONCESION==='ELIMINADA'?'#94a3b8':row?.TIPO_CONCESION==='EXPLORACION'?'#38bdf8':'#22c55e',dashArray:row?.SITUACION_CONCESION==='EN TRAMITE'?'6 4':undefined,weight:2,opacity:opacity/100,fillOpacity:opacity/300}
}
export default function CadastreViewer(){
 const host=useRef<HTMLDivElement>(null),map=useRef<Leaflet.Map|null>(null),lib=useRef<typeof Leaflet|null>(null)
 const drawingActive=useRef(false)
 const handleDrawing=useCallback((active:boolean)=>{drawingActive.current=active;if(active)map.current?.closePopup()},[])
 const visibleLayer=useRef<Leaflet.GeoJSON|null>(null),selectedLayer=useRef<Leaflet.GeoJSON|null>(null)
 const mapRequest=useRef<AbortController|null>(null),searchRequest=useRef<AbortController|null>(null),lastForce=useRef(-1)
 const detailLayers=useRef<Record<string,Leaflet.GeoJSON>>({})
 const [ready,setReady]=useState(false),[mapError,setMapError]=useState('')
 const [view,setView]=useState<Snapshot|null>(null)
 const [mapInfo,setMapInfo]=useState<MapState>({kind:'idle',count:0,message:'Inicializando mapa...'})
 const [types,setTypes]=useState<string[]>([...TYPES]),[states,setStates]=useState<string[]>(STATES.slice(0,2))
 const [opacity,setOpacity]=useState(80), positiveOpacity=useRef(80)
 const [refresh,setRefresh]=useState({seq:0,force:false})
 const [periodic,setPeriodic]=useState(false)
 const [communes,setCommunes]=useState<string[]>([]),[directoryStatus,setDirectoryStatus]=useState('Cargando comunas...')
 const [directoryReload,setDirectoryReload]=useState(0)
 const [communeDraft,setCommuneDraft]=useState(''),[activeCommune,setActiveCommune]=useState('')
 const [q,setQ]=useState(''),[field,setField]=useState<string>('NOMBRE')
 const [searchSpec,setSearchSpec]=useState<SearchSpec|null>(null),[search,setSearch]=useState<SearchState>(emptySearch)
 const [locateStatus,setLocateStatus]=useState('')
 const [selected,setSelected]=useState<Row|null>(null),[target,setTarget]=useState<{id:number}|null>(null)
 const [selectionStatus,setSelectionStatus]=useState('')
 const [detailRequest,setDetailRequest]=useState(0),[detailStatus,setDetailStatus]=useState<Record<string,string>>({})
 const [shownDetails,setShownDetails]=useState(['0','1','3'])
 const selectedId=String(selected?.ID_CONCESION??'')
 const selectedOID=objectId(selected?.OBJECTID)
 function clearSelection(){setTarget(null);setSelected(null);setSelectionStatus('');setDetailRequest(0);setDetailStatus({});setShownDetails(['0','1','3']);selectedLayer.current?.remove();selectedLayer.current=null}
 function chooseRow(row:Row,locate:boolean){
  selectedLayer.current?.remove();selectedLayer.current=null
  setSelected(row);setDetailRequest(0);setDetailStatus({});setShownDetails(['0','1','3'])
  const id=objectId(row.OBJECTID)
  if(locate&&id!==null){setSelectionStatus('Localizando concesión...');setTarget({id})}
  else{setTarget(null);setSelectionStatus('')}
 }
 // Map setup remains independent of filter state.
 useEffect(()=>{
  let disposed=false;let observer:ResizeObserver|undefined;let localMap:Leaflet.Map|undefined
  void import('leaflet').then(L=>{
   if(disposed||!host.current)return
   lib.current=L;const m=L.map(host.current).setView([-36.83,-73.05],12);localMap=m;map.current=m
   const osm=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; OpenStreetMap contributors'}).addTo(m)
   const satellite=L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,attribution:'Tiles &copy; Esri, Maxar, Earthstar Geographics and GIS User Community'})
   L.control.layers({'Mapa':osm,'Satélite':satellite}).addTo(m);L.control.scale({imperial:false}).addTo(m)
   const snapshot=()=>{
    if(disposed)return
    const b=m.getBounds()
    const bbox=roundedBBox([b.getWest(),b.getSouth(),b.getEast(),b.getNorth()])
    const key=bbox.join(',')
    setView(prev=>prev?.key===key?prev:{bbox,key})
   }
   const moving=()=>{
    if(disposed)return
    mapRequest.current?.abort();visibleLayer.current?.remove();visibleLayer.current=null
    setView(null);setMapInfo({kind:'idle',count:0,message:'Desplazando mapa...'})
   }
   m.on('movestart',moving);m.on('moveend',snapshot)
   observer=new ResizeObserver(()=>{if(!disposed)m.invalidateSize({debounceMoveend:true})});observer.observe(host.current)
   setReady(true);snapshot()
  }).catch(()=>{if(!disposed){setReady(false);setMapError('No fue posible inicializar el mapa.')}})
  return()=>{disposed=true;mapRequest.current?.abort();observer?.disconnect();localMap?.remove();map.current=null;lib.current=null;visibleLayer.current=null;selectedLayer.current=null}
 },[])
 useEffect(()=>{
  positiveOpacity.current=opacity
  visibleLayer.current?.setStyle(f=>styleFor(f?.properties as Row|undefined,opacity))
 },[opacity])
 useEffect(()=>{
  const c=new AbortController()
  setDirectoryStatus('Cargando comunas...')
  void getPage(new URLSearchParams({mode:'directory',refresh:directoryReload?'1':'0'}),c.signal).then(d=>{
   if(c.signal.aborted)return
   const list=d.communes??[];setCommunes(list)
   setDirectoryStatus(d.directoryLimited?'Lista parcial de la fuente; puede escribir otra comuna.':list.length?list.length+' comunas informadas por el catastro.':'Lista no disponible; escriba una comuna.')
  }).catch(()=>{if(!c.signal.aborted)setDirectoryStatus('Lista no disponible; escriba la comuna o reintente.')})
  return()=>c.abort()
 },[directoryReload])
 useEffect(()=>{
  if(!periodic)return
  const id=window.setInterval(()=>{if(document.visibilityState==='visible')setRefresh(old=>({seq:old.seq+1,force:false}))},120000)
  return()=>window.clearInterval(id)
 },[periodic])
 // A viewport change cancels old work; render each validated page as it arrives.
 useEffect(()=>{
  const m=map.current,L=lib.current
  if(!ready||!m||!L||!view)return
  mapRequest.current?.abort();visibleLayer.current?.remove();visibleLayer.current=null
  if(!types.length||!states.length){setMapInfo({kind:'idle',count:0,message:'Seleccione al menos un tipo y una situación.'});return}
  try{parseBBox(view.bbox.join(','))}catch{setMapInfo({kind:'idle',count:0,message:'Acérquese al mapa para visualizar concesiones. La vista detallada admite hasta un grado por lado.'});return}
  const c=new AbortController();mapRequest.current=c
  let ownLayer:Leaflet.GeoJSON|null=null
  setMapInfo({kind:'loading',count:0,message:'Preparando área visible...'})
  const timer=window.setTimeout(()=>{
   void (async()=>{
    const force=refresh.force&&lastForce.current!==refresh.seq
    if(force)lastForce.current=refresh.seq
    const started=performance.now();let count=0,oldest='',allCached=true,duplicate=false,offset=0
    const seen=new Set<number>()
    try{
     const g=L.geoJSON(undefined,{style:f=>styleFor(f?.properties as Row|undefined,positiveOpacity.current),onEachFeature:(f,l)=>{
      const row=(f.properties??{}) as Row;l.bindPopup(popup(row));l.on('click',()=>{if(drawingActive.current){l.closePopup();return}chooseRow(row,false)})
     }}).addTo(m)
     ownLayer=g;visibleLayer.current=g
     for(let page=0;page<MAX_MAP_PAGES;page++){
      const d=await getPage(new URLSearchParams({mode:'viewport',...filters(types,states,activeCommune),bbox:view.bbox.join(','),offset:String(offset),refresh:force?'1':'0'}),c.signal)
      if(c.signal.aborted)return
      if(!d.collection)throw new Error('Respuesta sin geometrías.')
      allCached=allCached&&d.cached
      if(!oldest||d.queriedAt<oldest)oldest=d.queriedAt
      const unique=d.collection.features.filter(f=>{
       const id=objectId(f.properties.OBJECTID)
       if(id===null||seen.has(id)){duplicate=true;return false}
       seen.add(id);return true
      })
      g.addData({...d.collection,features:unique} as unknown as Parameters<Leaflet.GeoJSON['addData']>[0])
      count+=unique.length
      const next=d.nextOffset
      const more=next!=null
      const partial=duplicate||(!more&&d.limited===true)
      setMapInfo({kind:more?'loading':partial?'partial':'ready',count,queriedAt:oldest,cached:allCached,elapsed:Math.round(performance.now()-started),
       message:more?'Cargando más concesiones del área...':partial?'Vista parcial. Acerque el mapa para consultar todos los registros del sector.':count?'Área consultada.':'Sin concesiones para estos filtros en el área consultada.'})
      if(next==null)return
      offset=next
     }
     if(!c.signal.aborted)setMapInfo({kind:'partial',count,queriedAt:oldest,cached:allCached,elapsed:Math.round(performance.now()-started),message:'Límite de vista alcanzado. Acerque el mapa.'})
    }catch(error){
     if(!c.signal.aborted)setMapInfo({kind:count?'partial':failureKind(error),count,queriedAt:oldest||undefined,elapsed:Math.round(performance.now()-started),message:(count?'Vista parcial. ':'')+(error instanceof Error?error.message:'Error de consulta.')})
    }
   })()
  },400)
  return()=>{c.abort();window.clearTimeout(timer);ownLayer?.remove();if(visibleLayer.current===ownLayer)visibleLayer.current=null}
 },[ready,view,types,states,activeCommune,refresh])
 // Attribute searches use a separate request and do not download polygons.
 useEffect(()=>{
  if(!searchSpec)return
  searchRequest.current?.abort()
  const c=new AbortController();searchRequest.current=c
  const p=new URLSearchParams({...filters(searchSpec.types,searchSpec.states,searchSpec.commune),q:searchSpec.q,field:searchSpec.field})
  setSearch({rows:[],nextOffset:null,limited:false,loading:true,message:'Buscando registros...'})
  setLocateStatus('')
  void getPage(new URLSearchParams({...Object.fromEntries(p),mode:'search',offset:String(searchSpec.offset)}),c.signal).then(d=>{
   if(c.signal.aborted)return
   const rows=d.rows??[]
   setSearch({rows,nextOffset:d.nextOffset??null,limited:d.limited===true,loading:false,message:rows.length?'Resultados de la página '+(searchSpec.offset/PAGE_SEARCH+1)+'.':d.limited?'Sin registros en esta página; puede haber más.':'Sin registros en esta página.',queriedAt:d.queriedAt})
  }).catch(e=>{if(!c.signal.aborted)setSearch({...emptySearch,message:e instanceof Error?e.message:'Error de búsqueda.'})})
  if(searchSpec.locate){
   setLocateStatus('Buscando extensión de la comuna...')
   void getPage(new URLSearchParams({...Object.fromEntries(p),mode:'extent'}),c.signal).then(d=>{
    if(c.signal.aborted)return
    const b=d.extent,m=map.current,L=lib.current
    if(!b||!m||!L){setLocateStatus('No se encontró extensión para esos filtros.');return}
    m.fitBounds(L.latLngBounds([b[1],b[0]],[b[3],b[2]]),{maxZoom:13,padding:[22,22]})
    setLocateStatus('Comuna localizada. Acerque el mapa si el área es extensa.')
   }).catch(()=>{if(!c.signal.aborted)setLocateStatus('No se pudo localizar automáticamente; puede navegar o seleccionar un resultado.')})
  }
  return()=>c.abort()
 },[searchSpec])
 // Locate one result using its exact source geometry, never the search-list extent.
 useEffect(()=>{
  const m=map.current,L=lib.current
  if(!target||!m||!L)return
  const c=new AbortController();let g:Leaflet.GeoJSON|undefined
  void getPage(new URLSearchParams({mode:'feature',id:String(target.id)}),c.signal).then(d=>{
   if(c.signal.aborted)return
   if(!d.collection?.features.length){setSelectionStatus('La geometría ya no está disponible en la fuente.');return}
   g=L.geoJSON(d.collection as unknown as Parameters<typeof L.geoJSON>[0],{style:{color:'#ffbf00',weight:4,fillOpacity:0.12},interactive:false}).addTo(m)
   selectedLayer.current=g
   if(g.getBounds().isValid())m.fitBounds(g.getBounds(),{maxZoom:16,padding:[28,28]})
   setSelectionStatus('Geometría de la concesión localizada.')
  }).catch(e=>{if(!c.signal.aborted)setSelectionStatus(e instanceof Error?e.message:'No se pudo localizar.')})
  return()=>{c.abort();g?.remove();if(selectedLayer.current===g)selectedLayer.current=null}
 },[target])
 useEffect(()=>{
  const m=map.current,L=lib.current
  if(!m||!L||!detailRequest||!/^\d{1,15}$/.test(selectedId))return
  const c=new AbortController()
  setDetailStatus({'0':'Consultando...','1':'Consultando...','3':'Consultando...'})
  for(const config of detailConfigs)void (async()=>{
   try{
    const r=await fetch('/api/ama/geo/details?'+new URLSearchParams({id:selectedId,layer:config.id}),{signal:c.signal,cache:'no-store'})
    const d=await r.json();if(c.signal.aborted)return
    if(!r.ok)throw new Error(d.error||'Consulta fallida')
    const g=L.geoJSON(d.collection,{style:()=>({color:config.color,weight:2,fillOpacity:0.12}),pointToLayer:(_f,ll)=>L.circleMarker(ll,{radius:5,color:config.color,fillOpacity:0.9}),onEachFeature:(f,l)=>{
     const root=document.createElement('div')
     for(const [k,value] of Object.entries(f.properties??{})){const div=document.createElement('div');div.textContent=k+': '+display(value);root.appendChild(div)}
     l.bindPopup(root)
    }})
    detailLayers.current[config.id]=g
    setDetailStatus(old=>({...old,[config.id]:d.collection.features.length+' elementos'+(d.limited?' (posiblemente incompleto)':'')}))
   }catch(e){if(!c.signal.aborted)setDetailStatus(old=>({...old,[config.id]:e instanceof Error?e.message:'Error de consulta'}))}
  })()
  return()=>{c.abort();for(const layer of Object.values(detailLayers.current))layer.remove();detailLayers.current={}}
 },[selectedId,selectedOID,detailRequest])
 useEffect(()=>{
  const m=map.current;if(!m)return
  for(const [id,g] of Object.entries(detailLayers.current)){if(shownDetails.includes(id)){if(!m.hasLayer(g))g.addTo(m)}else g.remove()}
 },[shownDetails,detailStatus])
 function resetSearch(){searchRequest.current?.abort();setSearchSpec(null);setSearch(emptySearch);setLocateStatus('');clearSelection()}
 function startSearch(communeOnly:boolean){
  searchRequest.current?.abort();setSearchSpec(null);setLocateStatus('')
  const commune=chosenCommune(communeDraft,communes),query=communeOnly?'':q.trim()
  if(!commune&&!query){setSearch({...emptySearch,message:'Indique una comuna o una búsqueda.'});return}
  if(query&&query.length<3){setSearch({...emptySearch,message:'Escriba al menos tres caracteres.'});return}
  if(!types.length||!states.length){setSearch({...emptySearch,message:'Seleccione tipos y situaciones.'});return}
  clearSelection();setActiveCommune(commune);setCommuneDraft(commune)
  if(communeOnly)setQ('')
  setSearchSpec({commune,q:query,field,types:[...types],states:[...states],offset:0,locate:Boolean(commune&&!query)})
 }
 function browse(page:number){
  if(searchSpec&&page>=0&&!search.loading){searchRequest.current?.abort();setSearchSpec({...searchSpec,offset:page,locate:false});clearSelection()}
 }
 return <main className="mx-auto max-w-[1920px] space-y-4 p-4 md:p-6">
  <header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold tracking-widest text-amber-400">AMA TECHNOLOGY</p><h1 className="mt-1 text-3xl font-black md:text-4xl">AMA Geo Ultra</h1><p className="mt-1 text-sm text-zinc-400">Catastro minero de Chile · SERNAGEOMIN · Consulta referencial</p></div><div className="flex flex-wrap gap-2"><button type="button" className={button} disabled={!ready} onClick={()=>setRefresh(old=>({seq:old.seq+1,force:true}))}>Actualizar mapa</button><button type="button" className={button} disabled={!ready} onClick={()=>{const el=host.current;if(!el)return;const request=document.fullscreenElement?document.exitFullscreen():el.requestFullscreen();void request.catch(()=>setMapError('Pantalla completa no disponible.'))}}>Pantalla completa</button></div></header>
  <div className="grid gap-4 lg:grid-cols-[350px_minmax(0,1fr)]">
   <aside className={panel+' space-y-5'}>
    <section className="space-y-3">
     <h2 className="text-lg font-semibold">Localización territorial</h2>
     <label className="block text-sm font-medium">Comuna<input className={inputStyle+' mt-1'} list="ama-geo-communes" value={communeDraft} onChange={e=>setCommuneDraft(e.target.value)} placeholder="Ej. Puerto Varas" maxLength={100}/></label>
     <datalist id="ama-geo-communes">{communes.map(name=><option value={name} key={name}/>)}</datalist>
     <p className="text-xs text-zinc-400">{directoryStatus} <button type="button" className="underline" onClick={()=>setDirectoryReload(x=>x+1)}>Recargar</button></p>
     <button type="button" className={action+' w-full'} disabled={!ready||!communeDraft.trim()} onClick={()=>startSearch(true)}>Ir a comuna y consultar</button>
     <div className="flex items-center justify-between gap-2 text-sm"><span>{activeCommune?'En mapa: '+activeCommune:'Mapa: todas las comunas'}</span>{activeCommune&&<button type="button" className="text-amber-400 underline" onClick={()=>{setCommuneDraft('');setActiveCommune('');setQ('');resetSearch()}}>Quitar filtro</button>}</div>
     {locateStatus&&<p role="status" className="text-xs text-zinc-400">{locateStatus}</p>}
    </section>
    <section className="space-y-3 border-t border-zinc-700 pt-4">
     <h2 className="text-lg font-semibold">Buscar concesión</h2>
     <form className="space-y-2" onSubmit={e=>{e.preventDefault();startSearch(false)}}>
      <label className="block text-sm">Campo<select className={inputStyle+' mt-1'} value={field} onChange={e=>setField(e.target.value)}>{FIELDS.map(f=><option value={f} key={f}>{fieldNames[f]}</option>)}</select></label>
      <label className="block text-sm">Texto inicial<input className={inputStyle+' mt-1'} value={q} onChange={e=>setQ(e.target.value)} placeholder="Nombre, rol o titular" maxLength={80}/></label>
      <p className="text-xs text-zinc-400">Búsqueda por inicio de texto. Puede combinarla con la comuna.</p>
      <button className={button+' w-full'} disabled={!ready||search.loading}>Buscar</button>
     </form>
    </section>
    <section className="space-y-3 border-t border-zinc-700 pt-4">
     <h2 className="text-lg font-semibold">Filtros del catastro</h2>
     <fieldset className="space-y-2"><legend className="mb-1 text-sm font-semibold">Tipo</legend>{TYPES.map(x=><label key={x} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={types.includes(x)} onChange={()=>{setTypes(a=>toggle(a,x));resetSearch()}}/>{x==='EXPLORACION'?'Exploración':'Explotación'}</label>)}</fieldset>
     <fieldset className="space-y-2"><legend className="mb-1 text-sm font-semibold">Situación</legend>{STATES.map(x=><label key={x} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={states.includes(x)} onChange={()=>{setStates(a=>toggle(a,x));resetSearch()}}/>{x==='EN TRAMITE'?'En trámite':x==='CONSTITUIDA'?'Constituida':'Eliminada'}</label>)}</fieldset>
     <label className="block text-sm">Opacidad: {opacity}%<input className="w-full accent-amber-400" type="range" min="10" max="100" value={opacity} onChange={e=>setOpacity(Number(e.target.value))}/></label>
     <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={periodic} onChange={e=>setPeriodic(e.target.checked)}/>Actualizar cada 2 minutos (pestaña visible)</label>
    </section>
    <section className="space-y-3 border-t border-zinc-700 pt-4">
     <h2 className="text-lg font-semibold">Resultados de búsqueda</h2>
     <p className="text-sm text-zinc-400" role="status">{search.message}</p>
     {search.queriedAt&&<p className="text-xs text-zinc-400">Consultado: {time(search.queriedAt)}</p>}
     <div className="max-h-80 overflow-y-auto space-y-2">{search.rows.map(row=><button type="button" key={String(row.OBJECTID)} onClick={()=>chooseRow(row,true)} className={button+' block w-full text-left'}><strong>{display(row.NOMBRE)}</strong><span className="block text-xs text-zinc-400">{display(row.NUMERO_ROL)} · {display(row.COMUNA)}</span><span className="block text-xs">{display(row.SITUACION_CONCESION)}</span></button>)}</div>
     {searchSpec&&<div className="flex items-center justify-between gap-2"><button className={button} disabled={search.loading||searchSpec.offset===0} onClick={()=>browse(searchSpec.offset-PAGE_SEARCH)}>Anterior</button><span className="text-xs text-zinc-400">Pág. {searchSpec.offset/PAGE_SEARCH+1}</span><button className={button} disabled={search.loading||search.nextOffset==null} onClick={()=>{if(search.nextOffset!=null)browse(search.nextOffset)}}>Siguiente</button></div>}
     {search.limited&&search.nextOffset==null&&<p className="text-xs text-amber-400">Límite de consulta alcanzado; refine la búsqueda.</p>}
    </section>
   </aside>
   <section className="min-w-0 space-y-3">
    <ClaimDesigner map={ready?map.current:null} L={ready?lib.current:null} commune={activeCommune} onDrawing={handleDrawing}/>
    <div className={panel+' space-y-2'}>
     <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-bold">{mapInfo.kind==='ready'||mapInfo.kind==='partial'||mapInfo.count>0?mapInfo.count.toLocaleString('es-CL')+' concesiones del área visible':'Catastro del área visible'}</h2><span className="rounded border border-zinc-700 px-2 py-1 text-sm">{mapInfo.kind==='loading'?'Consultando':mapInfo.kind==='partial'?'Vista parcial':mapInfo.kind==='disabled'?'Deshabilitado':mapInfo.kind==='busy'?'Servicio ocupado':mapInfo.kind==='invalid'?'Revise la consulta':mapInfo.kind==='error'?'Error de fuente':mapInfo.kind==='ready'?'Área consultada':'Navegación'}</span></div>
     <p role="status" className={['error','partial','disabled','busy','invalid'].includes(mapInfo.kind)?'text-sm text-amber-400':'text-sm text-zinc-400'}>{mapError||mapInfo.message}</p>
     <p className="text-xs text-zinc-400">{mapInfo.queriedAt?'Consulta más antigua del área: '+time(mapInfo.queriedAt)+(mapInfo.cached?' · Caché reciente':''):'Sin datos consultados para esta vista.'}{mapInfo.elapsed!=null?' · '+(mapInfo.elapsed/1000).toFixed(2)+' s en el visor':''}</p>
    </div>
    <div className="relative"><div ref={host} className="relative z-0 h-[68vh] min-h-[480px] rounded-xl bg-zinc-900 fullscreen:h-screen"/>{!ready&&<div className="absolute inset-0 flex items-center justify-center text-zinc-400">{mapError||'Inicializando mapa...'}</div>}</div>
    <div className="flex flex-wrap items-center gap-4 text-sm"><span><span style={{color:'#38bdf8'}}>■</span> Exploración</span><span><span style={{color:'#22c55e'}}>■</span> Explotación</span><span><span style={{color:'#94a3b8'}}>■</span> Eliminada</span><span>Línea discontinua: en trámite</span></div>
    {selected&&<section className={panel+' space-y-3'}>
     <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-bold text-amber-400">{display(selected.NOMBRE)}</h2><button className={button} onClick={clearSelection}>Cerrar ficha</button></div>
     {selectionStatus&&<p role="status" className="text-sm text-zinc-400">{selectionStatus}</p>}
     <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{fields.map(([k,label])=><div key={k}><dt className="text-xs text-zinc-400">{label}</dt><dd className="break-words">{fieldValue(k,selected[k])}</dd></div>)}</dl>
     <div className="border-t border-zinc-700 pt-3"><h3 className="mb-2 font-semibold">Capas asociadas</h3><button className={button} disabled={!/^\d{1,15}$/.test(selectedId)} onClick={()=>{setShownDetails(['0','1','3']);setDetailRequest(old=>old+1)}}>Consultar vértices, pertenencias y demasías</button>{detailConfigs.map(c=><label key={c.id} className="mt-2 flex items-center gap-2 text-sm"><input type="checkbox" checked={shownDetails.includes(c.id)} onChange={()=>setShownDetails(a=>toggle(a,c.id))}/>{c.label}: {detailStatus[c.id]??'Sin consultar'}</label>)}</div>
    </section>}
    <div className={panel+' text-xs leading-relaxed text-zinc-400'}>Fuente: SERNAGEOMIN VIEW_WGS84. El mapa carga hasta {PAGE_MAP*MAX_MAP_PAGES} concesiones por área visible, por páginas; si la vista es parcial se indicará. Consulte sectores más pequeños para mayor detalle. La hora de consulta no es la fecha de actualización oficial. Catastro referencial; no acredita disponibilidad jurídica. Los proyectos y las geometrías originales de AMA Core no se modifican.</div>
   </section>
  </div>
 </main>
}
