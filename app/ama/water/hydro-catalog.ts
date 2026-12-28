// Server-only by usage: imported only by authenticated server action. Local preview.
import {readFile,stat} from 'node:fs/promises'
import {join} from 'node:path'
import {homedir} from 'node:os'
import {createHash} from 'node:crypto'
import type {LayerCheck} from './sources'
import {DEFAULT_FILTER,parseFilter,matchesFilter,natureCategory} from './hydro-analysis'

const SOURCE='https://dga.mop.gob.cl/derechos-de-agua/derechos-registrados/'
const SIZE=.25,MAX=100
const SNAPSHOT='230d3178e5480797f4ef1d5913968257df15080112312740b099337e1f359ad1'
export function distanceMeters(lat:number,lon:number,a:number,b:number){
 const r=Math.PI/180,x=(a-lat)*r,y=(b-lon)*r
 const h=Math.sin(x/2)**2+Math.cos(lat*r)*Math.cos(a*r)*Math.sin(y/2)**2
 return 6371008.8*2*Math.asin(Math.sqrt(Math.min(1,Math.max(0,h))))
}
async function bounded(path:string,max:number){
 const info=await stat(path);if(!info.isFile()||info.size>max)throw Error('invalid data size')
 const b=await readFile(path);if(b.length>max)throw Error('invalid data size')
 return b
}
type Tile={count:number;bytes:number;sha256:string}
type Row={row:number;lat:number;lon:number;comuna:string;nature:string;flow:string;unit:string;region:string;type:string;source:string;datum:string;zone:string;east:string;north:string;epsg:number;accuracy:number;renuncia:string;transaccion:string}
type Manifest={schema:number;sourceSha256:string;cutoff:string;tileSize:number;counts:{total:number;mapped:number};tiles:Record<string,Tile>}
const txt=(v:unknown)=>typeof v==='string'?v.slice(0,100):''
export async function queryHydroCatalog(lat:number,lon:number,radius:number=1000,dir=join(homedir(),'.ama-hydro','catalog-v020'),filter:unknown=DEFAULT_FILTER):Promise<LayerCheck>{
 const base:LayerCheck={key:'rights',label:'Registros DGA próximos (copia local)',url:SOURCE,count:null}
 if(process.env.VERCEL||process.env.NODE_ENV==='production'&&!process.env.AMA_HYDRO_LOCAL_PREVIEW)return {...base,geometryMessage:'Catastro local no habilitado en este entorno.'}
 if(!Number.isFinite(lat)||!Number.isFinite(lon)||lat< -56.5||lat> -17||lon< -76.5||lon> -66||![500,1000,2000,5000,10000].includes(radius))return base
 const f=parseFilter(filter);if(!f)return {...base,geometryMessage:'Filtros no válidos.'}
 try{
  const m=JSON.parse((await bounded(join(dir,'manifest.json'),1_000_000)).toString()) as Manifest
  if(m.schema!==1||m.sourceSha256!==SNAPSHOT||m.cutoff!=='2026-11-12'||m.tileSize!==SIZE||m.counts.total!==161864||!Number.isSafeInteger(m.counts.mapped)||!m.tiles||Object.values(m.tiles).reduce((a,v)=>a+v.count,0)!==m.counts.mapped)throw Error('invalid manifest')
  // Conservative bounding rectangle, exact great-circle distance after.
  const dy=radius/110000,dx=radius/(110000*Math.cos((Math.abs(lat)+dy)*Math.PI/180))
  const results:{r:Row;d:number}[]=[]
  for(let i=Math.floor((lat-dy)/SIZE);i<=Math.floor((lat+dy)/SIZE);i++)for(let j=Math.floor((lon-dx)/SIZE);j<=Math.floor((lon+dx)/SIZE);j++){
   const key=i+'_'+j,t=m.tiles[key];if(!t)continue
   if(!Number.isSafeInteger(t.bytes)||t.bytes<2||t.bytes>8_000_000||!Number.isSafeInteger(t.count)||t.count<1||!/^[a-f0-9]{64}$/.test(t.sha256))throw Error('invalid tile index')
   const raw=await bounded(join(dir,'tiles',key+'.json'),t.bytes)
   if(raw.length!==t.bytes||createHash('sha256').update(raw).digest('hex')!==t.sha256)throw Error('tile integrity')
   const rows=JSON.parse(raw.toString()) as Row[]
   if(!Array.isArray(rows)||rows.length!==t.count)throw Error('tile count')
   for(const r of rows){
    if(!Number.isSafeInteger(r.row)||!Number.isFinite(r.lat)||!Number.isFinite(r.lon)||Math.floor(r.lat/SIZE)!==i||Math.floor(r.lon/SIZE)!==j)throw Error('bad coordinate')
    const d=distanceMeters(lat,lon,r.lat,r.lon);if(d<=radius)results.push({r,d})
   }
  }
  results.sort((a,b)=>a.d-b.d||a.r.row-b.r.row)
  const filtered=results.filter(({r})=>matchesFilter({nature:txt(r.nature),type:txt(r.type),region:txt(r.region),comuna:txt(r.comuna)},f))
  const breakdown={ground:0,surface:0,unknown:0}
  for(const {r} of filtered)breakdown[natureCategory(txt(r.nature))]++
  const display=filtered.slice(0,MAX)
  return {...base,count:filtered.length,totalInRadius:results.length,breakdown,cutoff:m.cutoff,radius,geometryMessage:'Registros (no derechos únicos). Cobertura georreferenciada: '+m.counts.mapped.toLocaleString('es-CL')+' de '+m.counts.total.toLocaleString('es-CL')+'. '+(filtered.length>MAX?'Se dibujan los 100 más próximos. ':'')+'No certifica disponibilidad ni dominio.',
   records:display.map(({r,d})=>({row:r.row,comuna:txt(r.comuna),nature:txt(r.nature),flow:txt(r.flow),unit:txt(r.unit),distance:Math.round(d),lat:r.lat,lon:r.lon,region:txt(r.region),rightType:txt(r.type),source:txt(r.source),datum:txt(r.datum),zone:txt(r.zone),east:txt(r.east),north:txt(r.north),epsg:Number.isSafeInteger(r.epsg)?r.epsg:null,accuracy:Number.isFinite(r.accuracy)?r.accuracy:null,renuncia:txt(r.renuncia),transaccion:txt(r.transaccion)})),
   geometry:{type:'FeatureCollection',features:display.map(({r})=>({type:'Feature',properties:{row:r.row},geometry:{type:'Point',coordinates:[r.lon,r.lat]}}))}}
 }catch{return {...base,geometryMessage:'Catastro local ausente o no íntegro; no se informa un conteo.'}}
}
