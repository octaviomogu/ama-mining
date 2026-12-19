// Read-only smoke/latency test against the local AMA app, using a fixed public sample.
const base='http://localhost:3000/api/ama/geo/ultra'
const filters={types:'EXPLORACION,EXPLOTACION',states:'CONSTITUIDA,EN TRAMITE'}
const bbox='-73.3,-39.9,-73.1,-39.7'
async function query(label,p){
 const t=performance.now()
 const response=await fetch(base+'?'+new URLSearchParams(p),{cache:'no-store',signal:AbortSignal.timeout(26000)})
 const raw=await response.text();let d
 try{d=JSON.parse(raw)}catch{throw new Error('Respuesta no JSON. Compruebe el servidor local.')}
 if(!response.ok)throw new Error(label+' HTTP '+response.status+': '+(d.error||'consulta fallida'))
 const count=d.rows?.length??d.collection?.features?.length??d.communes?.length??0
 console.log(`${label} | ${Math.round(performance.now()-t)} ms | upstream ${d.cached?'cache':d.sourceMs+' ms'} | ${Buffer.byteLength(raw)} bytes | ${count} registros | parcial: ${Boolean(d.limited??d.directoryLimited)}`)
 return d
}
try{
 const directory=await query('DIRECTORY',{mode:'directory'})
 const name=directory.communes?.find(s=>s.toUpperCase()==='VALDIVIA')??'VALDIVIA'
 const search=await query('COMUNA / ATRIBUTOS',{mode:'search',...filters,commune:name,offset:'0'})
 if(!Array.isArray(search.rows)||search.collection)throw new Error('Respuesta de busqueda incompatible')
 const p={mode:'viewport',...filters,bbox,offset:'0'}
 const cold=await query('MAPA / REFRESH',{...p,refresh:'1'})
 const warm=await query('MAPA / REPETICION',p)
 if(!cold.collection||!warm.collection)throw new Error('Respuesta de mapa incompatible')
 console.log('CACHE HIT: '+Boolean(warm.cached))
 console.log('AMA GEO LIVE: RESPONSES OK (sample only; no SLA or coverage certification)')
}catch(e){console.error('AMA GEO LIVE FAILED: '+e.message);process.exitCode=1}
