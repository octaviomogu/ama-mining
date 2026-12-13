"use client"
import {useEffect,useRef,useState} from 'react'
import type * as Leaflet from 'leaflet'
import 'leaflet/dist/leaflet.css'
const types=['EXPLORACION','EXPLOTACION']
const states=['CONSTITUIDA','EN TRAMITE','ELIMINADA']
export default function CadastreViewer(){
 const host=useRef<HTMLDivElement>(null),map=useRef<Leaflet.Map|null>(null),lib=useRef<typeof Leaflet|null>(null),layer=useRef<Leaflet.GeoJSON|null>(null),request=useRef<AbortController|null>(null)
 const [selected,setSelected]=useState<Record<string,unknown>|null>(null),[results,setResults]=useState<Record<string,unknown>[]>([])
 const detailLayers=useRef<Record<string,Leaflet.GeoJSON>>({})
 const [detailRequest,setDetailRequest]=useState('')
 const [detailStatus,setDetailStatus]=useState<Record<string,string>>({})
 const [visible,setVisible]=useState<string[]>(['0','1','3'])
 const selectedId=String(selected?.ID_CONCESION??'')
 const [ready,setReady]=useState(false),[q,setQ]=useState(''),[field,setField]=useState('NOMBRE'),[t,setT]=useState(types),[s,setS]=useState(states.slice(0,2)),[opacity,setOpacity]=useState(80),[status,setStatus]=useState('Inicializando mapa...'),[busy,setBusy]=useState(false)
 useEffect(()=>{let disposed=false;let observer:ResizeObserver|undefined;void import('leaflet').then(L=>{if(disposed||!host.current)return;lib.current=L;const m=L.map(host.current).setView([-36.83,-73.05],12);map.current=m;const osm=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; OpenStreetMap contributors'}).addTo(m);const satellite=L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,attribution:'Tiles &copy; Esri, Maxar, Earthstar Geographics and GIS User Community'});L.control.layers({'Mapa':osm,'Satélite':satellite}).addTo(m);L.control.scale({imperial:false}).addTo(m);observer=new ResizeObserver(()=>m.invalidateSize());observer.observe(host.current);setReady(true);setStatus('Seleccione filtros y consulte el mapa.');}).catch(()=>{if(!disposed)setStatus('Error inicializando mapa.')});return()=>{disposed=true;request.current?.abort();observer?.disconnect();map.current?.remove();map.current=null;layer.current=null}},[])
 useEffect(()=>{layer.current?.setStyle({opacity:opacity/100,fillOpacity:opacity/300})},[opacity])
 async function query(search:boolean){const m=map.current,L=lib.current;if(!m||!L)return;request.current?.abort();const c=new AbortController();request.current=c;setBusy(true);setSelected(null);setResults([]);setStatus('Consultando SERNAGEOMIN...');layer.current?.remove();layer.current=null;try{const p=new URLSearchParams({types:t.join(','),states:s.join(','),field});if(search){if(q.trim().length<3)throw new Error('Ingrese al menos tres caracteres.');p.set('q',q.trim())}else{const b=m.getBounds();p.set('bbox',[b.getWest(),b.getSouth(),b.getEast(),b.getNorth()].join(','))}const r=await fetch('/api/ama/geo?'+p,{signal:c.signal});const d=await r.json();if(c.signal.aborted)return;if(!r.ok)throw new Error(d.error||'Consulta fallida.');const g=L.geoJSON(d.collection,{style:f=>({color:f?.properties?.SITUACION_CONCESION==='ELIMINADA'?'#94a3b8':f?.properties?.TIPO_CONCESION==='EXPLORACION'?'#38bdf8':'#22c55e',dashArray:f?.properties?.SITUACION_CONCESION==='EN TRAMITE'?'6 4':undefined,weight:2,opacity:opacity/100,fillOpacity:opacity/300}),onEachFeature:(f,l)=>{const root=document.createElement('div');for(const k of ['NOMBRE','NUMERO_ROL','DV_ROL','TIPO_CONCESION','SITUACION_CONCESION','HECTAREAS','COMUNA','TITULAR_NOMBRE','DATUM','HUSO','FECHA_ACTUALIZACION']){const row=document.createElement('div');row.textContent=k+': '+String(f.properties?.[k]??'Sin dato');root.appendChild(row)}l.bindPopup(root);l.on('click',()=>setSelected(f.properties??{}))}}).addTo(m);layer.current=g;g.setStyle({opacity:opacity/100,fillOpacity:opacity/300});setResults(d.collection.features.map((f:{properties?:Record<string,unknown>})=>f.properties??{}));if(search&&g.getBounds().isValid())m.fitBounds(g.getBounds(),{maxZoom:16});setStatus(`${d.collection.features.length} registros. ${d.limited?'Resultado posiblemente incompleto: refine la consulta. ':''}Consulta: ${new Date(d.queriedAt).toLocaleString('es-CL')}`)}catch(e){if(!c.signal.aborted)setStatus(e instanceof Error?e.message:'Error de consulta.')}finally{if(!c.signal.aborted)setBusy(false)}}
 useEffect(()=>{
  setDetailRequest('');setDetailStatus({});setVisible(['0','1','3'])
 },[selectedId])
 useEffect(()=>{
  const m=map.current,L=lib.current
  if(!m||!L||detailRequest!==selectedId||!/^\d{1,15}$/.test(selectedId))return
  const c=new AbortController()
  const configs=[{id:'0',color:'#facc15'},{id:'1',color:'#38bdf8'},{id:'3',color:'#f97316'}]
  setDetailStatus({'0':'Consultando...','1':'Consultando...','3':'Consultando...'})
  for(const config of configs)void (async()=>{
   try{
    const r=await fetch('/api/ama/geo/details?'+new URLSearchParams({id:selectedId,layer:config.id}),{signal:c.signal})
    const d=await r.json();if(c.signal.aborted)return
    if(!r.ok)throw new Error(d.error||'Consulta fallida')
    const g=L.geoJSON(d.collection,{style:()=>({color:config.color,weight:2,fillOpacity:0.12}),pointToLayer:(_f,ll)=>L.circleMarker(ll,{radius:5,color:config.color,fillOpacity:0.9}),onEachFeature:(f,l)=>{
     const root=document.createElement('div');for(const [k,value] of Object.entries(f.properties??{})){const row=document.createElement('div');row.textContent=k+': '+String(value??'Sin dato');root.appendChild(row)}l.bindPopup(root)
    }})
    detailLayers.current[config.id]=g;g.addTo(m)
    setDetailStatus(prev=>({...prev,[config.id]:`${d.collection.features.length} elementos${d.limited?' (posiblemente incompleto)':''}`}))
   }catch(e){if(!c.signal.aborted)setDetailStatus(prev=>({...prev,[config.id]:e instanceof Error?e.message:'Error de consulta'}))}
  })()
  return()=>{c.abort();for(const g of Object.values(detailLayers.current))g.remove();detailLayers.current={}}
 },[selectedId,detailRequest])
 useEffect(()=>{const m=map.current;if(!m)return;for(const [id,g] of Object.entries(detailLayers.current)){if(visible.includes(id)){if(!m.hasLayer(g))g.addTo(m)}else g.remove()}},[visible,detailStatus])
 const toggle=(a:string[],v:string)=>a.includes(v)?a.filter(x=>x!==v):[...a,v]
 const button='rounded-lg border border-zinc-700 px-4 py-3 text-sm font-semibold disabled:opacity-40'
 function selectResult(row:Record<string,unknown>){setSelected(row);layer.current?.eachLayer(l=>{const f=l as Leaflet.Polygon & {feature?:{properties?:Record<string,unknown>}};if(f.feature?.properties?.OBJECTID===row.OBJECTID&&row.OBJECTID!=null){const b=f.getBounds?.();if(b?.isValid())map.current?.fitBounds(b,{maxZoom:16,padding:[30,30]});l.openPopup()}})}
 return <main className="mx-auto max-w-[1920px] p-4 md:p-6 space-y-4">
 <header><p className="text-xs tracking-[3px] text-amber-400">AMA / GEOSPATIAL INTELLIGENCE · V0.8.2</p><h1 className="text-3xl font-black">AMA Geo <span className="text-amber-400">Multilayer Intelligence</span></h1><p className="text-sm text-zinc-400">Catastro SERNAGEOMIN · Beta interna · Consulta referencial</p></header>
 <div className="grid gap-4 lg:grid-cols-[340px_minmax(0,1fr)]">
 <aside className="space-y-4 rounded-xl border border-zinc-800 bg-[#121212] p-4">
 <h2 className="text-xl font-bold">Buscar concesiones</h2>
 <form className="space-y-3" onSubmit={e=>{e.preventDefault();void query(true)}}><select aria-label="Campo" value={field} onChange={e=>setField(e.target.value)} className="w-full rounded-lg bg-zinc-900 border border-zinc-700 p-3">{[['NOMBRE','Nombre'],['NUMERO_ROL','Rol minero'],['TITULAR_NOMBRE','Titular'],['COMUNA','Comuna']].map(([v,label])=><option key={v} value={v}>{label}</option>)}</select><input aria-label="Busqueda" placeholder="Ej. Valdivia" value={q} onChange={e=>setQ(e.target.value)} className="w-full border border-zinc-700 rounded-lg bg-black p-3"/><button disabled={!ready||busy} className="w-full rounded-lg bg-amber-400 text-black font-bold p-3 disabled:opacity-40">Buscar</button></form>
 <button type="button" disabled={!ready||busy} onClick={()=>void query(false)} className={button+' w-full'}>Consultar área visible</button>
 <fieldset className="space-y-2"><legend className="font-bold mb-2">Tipo de concesión</legend>{types.map(x=><label className="flex gap-2 items-center" key={x}><input type="checkbox" checked={t.includes(x)} onChange={()=>setT(toggle(t,x))}/> {x}</label>)}</fieldset>
 <fieldset className="space-y-2"><legend className="font-bold mb-2">Situación catastral</legend>{states.map(x=><label className="flex gap-2 items-center" key={x}><input type="checkbox" checked={s.includes(x)} onChange={()=>setS(toggle(s,x))}/> {x}</label>)}</fieldset>
 <label className="block">Opacidad: {opacity}%<input className="w-full accent-amber-400" type="range" min="10" max="100" value={opacity} onChange={e=>setOpacity(Number(e.target.value))}/></label>
 <p role="status" className="text-sm text-amber-300">{status}</p>
 <div className="max-h-64 overflow-auto space-y-1"><h3 className="font-bold">Resultados ({results.length})</h3>{results.map((r,i)=><button type="button" key={i} onClick={()=>selectResult(r)} className="block w-full text-left rounded border border-zinc-700 p-2 hover:border-amber-400"><strong>{String(r.NOMBRE??'Sin nombre')}</strong><span className="block text-xs text-zinc-400">{String(r.NUMERO_ROL??'')} · {String(r.SITUACION_CONCESION??'')}</span></button>)}</div>
 </aside><section className="min-w-0 space-y-3"><div className="flex flex-wrap gap-3 items-center"><button type="button" className={button} onClick={()=>{const el=host.current;if(!el)return;const action=document.fullscreenElement?document.exitFullscreen():el.requestFullscreen();void action.catch(()=>setStatus('Pantalla completa no disponible.'))}}>Pantalla completa</button><span className="text-sky-400">■ Exploración</span><span className="text-green-400">■ Explotación</span><span className="text-zinc-400">■ Eliminada</span><span className="text-sm">Línea discontinua: en trámite</span></div><div ref={host} className="relative z-0 h-[72vh] min-h-[420px] rounded-xl bg-zinc-900 fullscreen:h-screen"/>
 {selected&&<section className="rounded-xl border border-zinc-700 p-4 space-y-3"><h2 className="font-bold">Capas de la concesión seleccionada</h2><button type="button" disabled={!/^\d{1,15}$/.test(selectedId)} className={button} onClick={()=>{setVisible(['0','1','3']);setDetailRequest(selectedId)}}>Consultar capas asociadas</button>{!/^\d{1,15}$/.test(selectedId)&&<p>ID_CONCESION no disponible o incompatible.</p>}{[['0','Vértices'],['1','Pertenencias'],['3','Demasías']].map(([id,label])=><label key={id} className="flex gap-2 items-center"><input type="checkbox" checked={visible.includes(id)} onChange={()=>setVisible(a=>toggle(a,id))}/>{label}: {detailStatus[id]??'Sin consultar'}</label>)}</section>}
 {selected&&<section className="rounded-xl border border-amber-400/40 p-4"><h2 className="text-xl font-bold text-amber-400">{String(selected.NOMBRE??'Concesión')}</h2><dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 mt-3">{[['NUMERO_ROL','Rol'],['DV_ROL','DV'],['TIPO_CONCESION','Tipo'],['SITUACION_CONCESION','Situación'],['HECTAREAS','Superficie registrada (ha)'],['COMUNA','Comuna'],['TITULAR_NOMBRE','Titular'],['DATUM','Datum informado'],['HUSO','Huso'],['FECHA_ACTUALIZACION','Actualización fuente']].map(([k,label])=><div key={k}><dt className="text-xs text-zinc-400">{label}</dt><dd className="break-words">{String(selected[k]??'Sin dato')}</dd></div>)}</dl></section>}
 </section></div><p className="text-sm text-zinc-400">Fuente: SERNAGEOMIN, VIEW_WGS84 / capas 0, 1, 2 y 3. Máximo 100 concesiones y 500 elementos por capa asociada. Los filtros se aplican al consultar nuevamente. No acredita disponibilidad jurídica. Datum original mostrado sin reinterpretar.</p></main>
}
