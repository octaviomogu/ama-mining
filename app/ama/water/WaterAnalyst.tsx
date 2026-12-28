'use client'
import {useEffect,useRef,useState} from 'react'
import type * as Leaflet from 'leaflet'
import 'leaflet/dist/leaflet.css'
import {screenWater} from './actions'
import {SOURCES,RADII,validPoint,stationBounds,FIELD_LABELS,type ScreenResult} from './sources'
import {DEFAULT_FILTER,NATURES,RIGHT_TYPES,REGIONS,natureLabels,rightLabels,makeReport,type HydroFilter,type HydroRecord} from './hydro-analysis'
import HydroSeries from './HydroSeries'
import {mountGeoscience} from '../../geoscience/controls'
import {asGeoJSON,colors,type Layer} from '../../geoscience/layers'
import styles from './water-admin.module.css'
import ui from './hydro-ultra.module.css'
import desk from './professional.module.css'

const groups=[{kind:'context',label:'Contexto hidrográfico'},{kind:'monitoring',label:'Monitoreo'},{kind:'alert',label:'Capas de revisión jurídica'},{kind:'catalog',label:'Catastro de captaciones'}] as const
const number=(v:number)=>v.toLocaleString('es-CL')
export default function WaterAnalyst(){
 const scienceHost=useRef<HTMLDivElement>(null),[science,setScience]=useState<Layer|null>(null)
 useEffect(()=>{const ctrl=new AbortController();if(scienceHost.current)mountGeoscience(scienceHost.current,setScience,ctrl.signal);return()=>ctrl.abort()},[])
 const host=useRef<HTMLDivElement>(null),map=useRef<Leaflet.Map|null>(null),lib=useRef<typeof Leaflet|null>(null),pin=useRef<Leaflet.CircleMarker|null>(null),overlays=useRef<Leaflet.LayerGroup|null>(null)
 const [lat,setLat]=useState(''),[lng,setLng]=useState(''),[radius,setRadius]=useState<number>(1000),[filter,setFilter]=useState<HydroFilter>(DEFAULT_FILTER)
 const [mapError,setMapError]=useState(''),[result,setResult]=useState<ScreenResult|null>(null),[busy,setBusy]=useState(false),[ready,setReady]=useState(false),[visible,setVisible]=useState<string[]>(SOURCES.filter(s=>s.key!=='basin'&&s.key!=='subbasin').map(s=>s.key))
 const [selected,setSelected]=useState<number|null>(null),[expanded,setExpanded]=useState(false)
 const [view,setView]=useState<'search'|'layers'|'results'|'science'|'series'>('search')
 const sequence=useRef(0)
 const a=Number(lat.replace(',','.')),b=Number(lng.replace(',','.')),valid=!!lat.trim()&&!!lng.trim()&&validPoint(a,b)
 const cat=result?.checks?.find(c=>c.key==='rights'),records=cat?.records??[],record=records.find(r=>r.row===selected)
 useEffect(()=>{const m=map.current,L=lib.current;if(!m||!L||!science)return
  const layer=L.geoJSON(asGeoJSON(science),{style:{color:colors[science.kind],weight:2,fillOpacity:.3},onEachFeature:(feature,item)=>{const el=document.createElement('span');el.textContent=feature.properties.name+' · '+science.source;item.bindPopup(el)}}).addTo(m)
  return()=>{layer.remove()}
 },[science,ready])
 function invalidate(){sequence.current++;setResult(null);setBusy(false);setSelected(null)}
 function changeFilter<K extends keyof HydroFilter>(key:K,value:HydroFilter[K]){setFilter(f=>({...f,[key]:value}));invalidate()}
 useEffect(()=>{
  let gone=false;let observer:ResizeObserver|undefined
  void import('leaflet').then(L=>{
   if(gone||!host.current)return
   lib.current=L
   const m=L.map(host.current).setView([-35.5,-71.5],5);map.current=m
   const tile=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap contributors'}).addTo(m)
   tile.on('tileerror',()=>{if(!gone)setMapError('Mapa base no disponible. Puede usar coordenadas manuales.')})
   tile.on('load',()=>{if(!gone)setMapError('')})
   overlays.current=L.layerGroup().addTo(m)
   m.on('click',e=>{setLat(e.latlng.lat.toFixed(6));setLng(e.latlng.lng.toFixed(6));invalidate()})
   observer=new ResizeObserver(()=>m.invalidateSize());observer.observe(host.current);setReady(true)
  }).catch(()=>{if(!gone)setMapError('Mapa no disponible. Puede usar coordenadas manuales.')})
  return()=>{gone=true;observer?.disconnect();map.current?.remove();map.current=null;pin.current=null;overlays.current=null;sequence.current++}
 },[])
 useEffect(()=>{
  const m=map.current,L=lib.current;if(!m||!L)return
  pin.current?.remove();pin.current=null
  if(valid)pin.current=L.circleMarker([a,b],{radius:8,color:'#ffffff',fillColor:'#04b7b6',fillOpacity:1,weight:2,interactive:false}).addTo(m)
 },[a,b,valid,ready])
 useEffect(()=>{
  const L=lib.current,group=overlays.current;if(!L||!group)return
  group.clearLayers()
  if(result?.kind==='ok'&&valid){
   L.circle([a,b],{radius,color:'#86dfe0',weight:1,dashArray:'5 6',fill:false,interactive:false}).addTo(group)
   if(visible.includes('stations')){const [x1,y1,x2,y2]=stationBounds(a,b,radius);L.rectangle([[y1,x1],[y2,x2]],{color:'#f59aea',weight:1,dashArray:'3 5',fill:false,interactive:false}).addTo(group)}
  }
  for(const c of [...(result?.checks??[])].sort((x,y)=>Number(x.key==='rights'||x.key==='stations')-Number(y.key==='rights'||y.key==='stations'))){
   if(!c.geometry||!visible.includes(c.key))continue
   const color=SOURCES.find(s=>s.key===c.key)?.color??'#56e7dd'
   try{
    if(c.key==='rights'){
     for(const r of c.records??[]){
      const active=r.row===selected
      L.circleMarker([r.lat,r.lon],{radius:active?8:5,color:active?'#fff':color,fillColor:color,weight:active?3:1,fillOpacity:.85,bubblingMouseEvents:false})
       .on('click',()=>{setSelected(r.row);setView('results')}).addTo(group)
     }
    }else L.geoJSON(c.geometry,{style:{color,weight:2,opacity:.85,fillOpacity:.06,interactive:false},pointToLayer:(_f,pos)=>L.circleMarker(pos,{radius:5,color,fillColor:color,weight:2,fillOpacity:.9,interactive:false})}).addTo(group)
   }catch{/* source status remains available */}
  }
  pin.current?.bringToFront()
 },[result,visible,ready,a,b,radius,valid,selected])
 async function run(){
  if(!valid)return
  setView('results');const id=++sequence.current;setBusy(true);setResult(null);setSelected(null)
  try{
   const m=map.current
   if(m){const dy=radius/110000,dx=dy/Math.cos(a*Math.PI/180);m.fitBounds([[a-dy,b-dx],[a+dy,b+dx]],{padding:[20,20],maxZoom:16})}
   const r=await screenWater(a,b,radius,filter);if(id===sequence.current)setResult(r)
  }
  catch{if(id===sequence.current)setResult({kind:'error',message:'Consulta no disponible.'})}
  finally{if(id===sequence.current)setBusy(false)}
 }
 function selectRecord(r:HydroRecord){setSelected(r.row);setVisible(v=>v.includes('rights')?v:[...v,'rights']);map.current?.panTo([r.lat,r.lon])}
 function download(){
  if(result?.kind!=='ok'||!result.at||!result.checks||!valid)return
  const blob=new Blob(['\uFEFF',makeReport(a,b,radius,filter,result.at,result.checks,result.message)],{type:'text/plain;charset=utf-8'})
  const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='AMA_Water_Ficha_Preliminar.txt';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
 }
 return <section className={styles.panel+' '+desk.analyst}>
  <header className={ui.heading}><div><h2>AMA Hydrogeological Intelligence</h2><p>Catastro, contexto hidrográfico y revisión territorial</p></div><button type="button" className={ui.secondary} onClick={()=>setExpanded(v=>!v)}>{expanded?'Reducir mapa':'Ampliar mapa'}</button></header>
  <div className={desk.desk}>
   <div className={desk.mapColumn}>
    <div className={ui.mapArea}><div ref={host} aria-label="Mapa de inteligencia hídrica" className={styles.map+' '+(expanded?ui.tallMap:'')}/>{mapError&&<p className={styles.warning} role="status">{mapError}</p>}</div>
    <div className={desk.mapCaption}><p className={styles.note}>El punto o rectángulo se transmite a servicios públicos DGA/SMA; el proveedor del mapa base recibe la zona mostrada. Use solo ubicaciones autorizadas. Círculo celeste: catastro local. Rectángulo rosado: estaciones próximas. Las capas poligonales se consultan en el punto central.</p></div>
   </div>
   <aside className={desk.toolColumn} aria-label="Herramientas de análisis">
    <div className={desk.tabs} role="group" aria-label="Análisis territorial">
     {([['search','Ubicación'],['layers','Capas'],['results','Resultados'],['science','Ingeniería'],['series','Series']] as const).map(([id,label])=><button key={id} type="button" aria-pressed={view===id} onClick={()=>setView(id)}>{label}</button>)}
    </div>
    <div className={desk.scroll}>
     <div hidden={view!=='search'} className={desk.view}><div className={ui.search}><div className={styles.coord}><label>Latitud WGS84<input value={lat} inputMode="decimal" onChange={e=>{setLat(e.target.value);invalidate()}} placeholder="-36.83"/></label><label>Longitud WGS84<input value={lng} inputMode="decimal" onChange={e=>{setLng(e.target.value);invalidate()}} placeholder="-73.05"/></label></div>
   <div className={ui.controls}><label>Radio<select value={radius} onChange={e=>{setRadius(Number(e.target.value));invalidate()}}>{RADII.map(r=><option key={r} value={r}>{r<1000?r+' m':r/1000+' km'}</option>)}</select></label><label>Naturaleza<select value={filter.nature} onChange={e=>changeFilter('nature',e.target.value as HydroFilter['nature'])}>{NATURES.map(n=><option key={n} value={n}>{natureLabels[n]}</option>)}</select></label><label>Tipo de derecho<select value={filter.right} onChange={e=>changeFilter('right',e.target.value as HydroFilter['right'])}>{RIGHT_TYPES.map(n=><option key={n} value={n}>{rightLabels[n]}</option>)}</select></label><label>Región<select value={filter.region} onChange={e=>changeFilter('region',e.target.value)}><option value="">Todas</option>{REGIONS.map(n=><option key={n}>{n}</option>)}</select></label><label>Comuna (nombre exacto)<input maxLength={80} value={filter.commune} onChange={e=>changeFilter('commune',e.target.value)} placeholder="Todas"/></label></div>
   <div className={ui.toolbar}><button type="button" className={styles.primary} disabled={!valid||busy} onClick={run}>{busy?'Consultando…':'Consultar territorio'}</button><button type="button" className={ui.secondary} onClick={()=>{setFilter(DEFAULT_FILTER);invalidate()}}>Limpiar filtros</button></div>
  </div></div>
     <div hidden={view!=='layers'} className={desk.view}><div className={ui.layerGroups}>{groups.map(g=><fieldset key={g.kind}><legend>{g.label}</legend><div className={ui.layers}>{SOURCES.filter(s=>s.kind===g.kind).map(s=><label key={s.key}><input type="checkbox" checked={visible.includes(s.key)} onChange={e=>setVisible(v=>e.target.checked?[...v,s.key]:v.filter(x=>x!==s.key))}/><i className={styles.swatch} style={{background:s.color}}/>{s.short}</label>)}</div></fieldset>)}</div></div>
     <div hidden={view!=='results'} className={desk.view}>
      {busy&&<p role="status">Consultando territorio…</p>}
      {!busy&&!result&&<p className={styles.note}>Selecciona una ubicación y consulta el territorio para ver los antecedentes.</p>}
      {result&&<div className={styles.result}>
   <p role="status" className={styles.warning}><strong>{result.message}</strong></p>
   {cat&&cat.count!==null&&<><div className={ui.kpis}><div><span>Filas en el radio</span><strong>{number(cat.totalInRadius??cat.count)}</strong></div><div><span>Coinciden filtros</span><strong>{number(cat.count)}</strong></div><div><span>Mostradas</span><strong>{number(records.length)}</strong></div></div>
    {cat.breakdown&&<div className={ui.distribution}>{(['ground','surface','unknown'] as const).map(k=><div key={k}><span>{natureLabels[k]}</span><div className={ui.track}><i style={{width:(cat.count?cat.breakdown![k]/cat.count*100:0)+'%'}}/></div><strong>{number(cat.breakdown![k])}</strong></div>)}</div>}
    <section className={ui.inspector}><h3>Captaciones próximas</h3>{records.length===0?<p className={styles.note}>Sin filas coincidentes con los filtros en el catastro georreferenciado.</p>:<div className={ui.recordList}>{records.map(r=><button key={r.row} type="button" aria-pressed={selected===r.row} onClick={()=>selectRecord(r)}><strong>Fila DGA {r.row}</strong><span>{number(r.distance)} m · {r.comuna||'Sin comuna'}</span><small>{r.nature||'Sin clasificación'} · {r.flow||'Sin dato'} {r.unit}</small></button>)}</div>}
    {record&&<div className={ui.detail}><h3>Ficha de captación · {record.row}</h3><dl><dt>Localización</dt><dd>{record.region} / {record.comuna}</dd><dt>Fuente</dt><dd>{record.source||'Sin dato'}</dd><dt>Naturaleza / tipo</dt><dd>{record.nature||'Sin dato'} / {record.rightType||'Sin dato'}</dd><dt>Caudal registrado</dt><dd>{record.flow||'Sin dato'} {record.unit}</dd><dt>Coordenadas WGS84</dt><dd>{record.lat}, {record.lon}</dd><dt>UTM original</dt><dd>E {record.east||'—'} / N {record.north||'—'} · huso {record.zone||'—'} · datum {record.datum||'—'}</dd><dt>Transformación</dt><dd>EPSG {record.epsg??'—'} · precisión nominal de operación {record.accuracy===null?'No indicada':record.accuracy+' m'}</dd><dt>Renuncia / transacción</dt><dd>{record.renuncia||'Sin dato'} / {record.transaccion||'Sin dato'}</dd></dl><p className={styles.note}>Fila de origen, no identificador jurídico del expediente. Verificar el registro oficial.</p><button type="button" className={ui.secondary} onClick={()=>setSelected(null)}>Cerrar ficha</button></div>}
    </section></>}
   <div className={ui.evidence}>{groups.filter(g=>g.kind!=='catalog').map(g=><section key={g.kind}><h3>{g.label}</h3>{result.checks?.filter(c=>SOURCES.find(s=>s.key===c.key)?.kind===g.kind).map(c=><article key={c.key} className={ui.evidenceCard}><a href={c.url} target="_blank" rel="noreferrer">{c.label}</a><strong>{c.count===null?'Fuente no disponible':number(c.count)+' coincidencias'}</strong><small>Alcance: {c.scope??'punto central'}</small>{c.coverage&&<small>{c.coverage}</small>}{c.geometryMessage&&<small>{c.geometryMessage}</small>}{c.facts&&c.facts.length>0&&<details><summary>Ver antecedentes ({c.facts.length})</summary><div className={ui.facts}>{c.facts.map((f,i)=><div key={i}><dl>{Object.entries(f.fields).filter(([,v])=>v!=='').map(([k,v])=><div key={k}><dt>{FIELD_LABELS[k]??k}</dt><dd>{v}</dd></div>)}</dl>{f.lat!==undefined&&f.lon!==undefined&&<button className={ui.secondary} type="button" onClick={()=>{if(f.lat!==undefined&&f.lon!==undefined){setVisible(v=>v.includes(c.key)?v:[...v,c.key]);map.current?.panTo([f.lat,f.lon])}}}>Localizar estación</button>}</div>)}</div></details>}</article>)}</section>)}</div>
   {cat&&<article className={styles.source}><a href={cat.url} target="_blank" rel="noreferrer">{cat.label}</a><span>{cat.count===null?'Fuente no disponible':number(cat.count)+' filas filtradas'}</span>{cat.cutoff&&<small>Corte DGA: {cat.cutoff} · Radio: {cat.radius} m</small>}{cat.geometryMessage&&<small>{cat.geometryMessage}</small>}</article>}
   {result.kind==='ok'&&<button type="button" className={ui.secondary} onClick={download}>Descargar ficha preliminar (.txt)</button>}
   <p className={styles.note}>Consulta referencial: no acredita disponibilidad hídrica, dominio ni vigencia. No se suman caudales con unidades distintas.</p>
  </div>}
     </div>
     <div hidden={view!=='science'} className={desk.view}><div ref={scienceHost}/></div>
     <div hidden={view!=='series'} className={desk.view}><HydroSeries stations={Array.from(new Map((result?.checks?.find(c=>c.key==='stations')?.facts??[]).filter(f=>f.fields.COD_BNA).map(f=>[f.fields.COD_BNA,{code:f.fields.COD_BNA,name:f.fields.NOM_ESTACION??'Estación'}] as const)).values())}/></div>
    </div>
   </aside>
  </div>
 </section>
}
