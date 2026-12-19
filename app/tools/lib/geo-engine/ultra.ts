// This module is shared by the public viewer and its isolated API. No project geometry.
export const TYPES=['EXPLORACION','EXPLOTACION'] as const
export const STATES=['CONSTITUIDA','EN TRAMITE','ELIMINADA'] as const
export const FIELDS=['NOMBRE','NUMERO_ROL','TITULAR_NOMBRE'] as const
export const PAGE_MAP=150, PAGE_SEARCH=50, MAX_MAP_PAGES=4, MAX_SEARCH_OFFSET=4950, MAX_SPAN=1
export const SOURCE='https://arcgisawa.sernageomin.cl/server/rest/services/VIEW_WGS84/FeatureServer/2/query'
export const OUT_FIELDS='OBJECTID,NUMERO_ROL,DV_ROL,NOMBRE,HECTAREAS,SITUACION_CONCESION,TIPO_CONCESION,DATUM,HUSO,COMUNA,TITULAR_NOMBRE,ID_CONCESION,FECHA_ACTUALIZACION'
export type BBox=[number,number,number,number]
export type Mode='directory'|'viewport'|'search'|'extent'|'feature'
export type Row=Record<string,unknown>
export type QuerySpec={mode:Mode;params:URLSearchParams;offset:number;size:number;refresh:boolean;cacheSeconds:number}
export type PageData={
 mode:Mode;queriedAt:string;sourceMs:number;cached:boolean;
 communes?:string[];directoryLimited?:boolean;rows?:Row[];
 collection?:{type:'FeatureCollection';features:Array<{type:'Feature';geometry:{type:'Polygon'|'MultiPolygon';coordinates:unknown};properties:Row}>};
 extent?:BBox|null;nextOffset?:number|null;limited?:boolean;
}
export class QueryError extends Error { constructor(message:string){super(message);this.name='QueryError'} }
const invalid=(message:string):never=>{throw new QueryError(message)}
function text(value:string,max:number){
 const v=value.trim().normalize('NFC')
 if(v.length>max||! /^[\p{L}\p{N} .,'’()/-]*$/u.test(v)) invalid('Texto de búsqueda inválido.')
 return v
}
function quote(value:string){return "'"+value.replace(/'/g,"''")+"'"}
function selections(params:URLSearchParams,key:string,allowed:readonly string[]){
 const raw=(params.get(key)||'').split(',')
 if(!raw.length||raw.some(v=>!allowed.includes(v))) invalid('Seleccione tipos y situaciones válidos.')
 return allowed.filter(v=>raw.includes(v))
}
export function parseBBox(raw:string):BBox {
 if(!raw||raw.split(',').length!==4||raw.split(',').some(v=>!v.trim()))invalid('Área visible inválida.')
 const b=raw.split(',').map(Number) as BBox
 if(!b.every(Number.isFinite)||b[0]<-180||b[2]>180||b[1]<-85||b[3]>0||b[0]>=b[2]||b[1]>=b[3])invalid('Área visible fuera de rango.')
 if(b[2]-b[0]>MAX_SPAN+1e-9||b[3]-b[1]>MAX_SPAN+1e-9)invalid('Acérquese al mapa: el área detallada admite un grado por lado.')
 return b
}
export function roundedBBox(b:BBox):BBox {
 const scale=10000
 return [Math.floor(b[0]*scale)/scale,Math.floor(b[1]*scale)/scale,Math.ceil(b[2]*scale)/scale,Math.ceil(b[3]*scale)/scale]
}
export function objectId(value:unknown):number|null {
 if(typeof value!=='number'&&typeof value!=='string')return null
 if(typeof value==='string'&&!/^[1-9]\d{0,15}$/.test(value))return null
 const id=Number(value);return Number.isSafeInteger(id)&&id>0?id:null
}
export function normalizeName(value:string){return value.normalize('NFD').replace(/\p{M}/gu,'').trim().toUpperCase()}
export function chosenCommune(value:string,communes:readonly string[]){
 const name=value.trim();if(!name)return ''
 return communes.find(c=>normalizeName(c)===normalizeName(name))??name.toUpperCase()
}
export function buildQuery(input:URLSearchParams):QuerySpec {
 const mode=input.get('mode') as Mode
 const refresh=input.get('refresh')==='1'
 if(!['directory','viewport','search','extent','feature'].includes(mode))invalid('Modo inválido.')
 const params=new URLSearchParams({f:mode==='viewport'||mode==='feature'?'geojson':'json'})
 if(mode==='directory'){
  params.set('where','COMUNA IS NOT NULL');params.set('outFields','COMUNA');params.set('returnDistinctValues','true');params.set('returnGeometry','false');params.set('orderByFields','COMUNA ASC');params.set('resultRecordCount','500')
  return {mode,params,offset:0,size:500,refresh,cacheSeconds:21600}
 }
 if(mode==='feature'){
  const id=objectId(input.get('id'));if(id===null)invalid('Identificador inválido.')
  params.set('where','OBJECTID = '+id);params.set('outFields',OUT_FIELDS);params.set('returnGeometry','true');params.set('outSR','4326');params.set('returnTrueCurves','false');params.set('resultRecordCount','1')
  return {mode,params,offset:0,size:1,refresh,cacheSeconds:0}
 }
 const types=selections(input,'types',TYPES),states=selections(input,'states',STATES)
 let where='TIPO_CONCESION IN ('+types.map(quote).join(',')+') AND SITUACION_CONCESION IN ('+states.map(quote).join(',')+')'
 const commune=text(input.get('commune')||'',100)
 if(commune)where+=' AND COMUNA = '+quote(commune)
 let q=''
 if(mode==='search'||mode==='extent'){
  q=text(input.get('q')||'',80).toUpperCase()
  const field=input.get('field')||'NOMBRE'
  if(!FIELDS.includes(field as typeof FIELDS[number]))invalid('Campo de búsqueda inválido.')
  if(q.length&&q.length<3)invalid('Escriba al menos tres caracteres.')
  if(!q&&!commune)invalid('Seleccione una comuna o escriba una búsqueda.')
  if(q)where+=' AND '+field+' LIKE '+quote(q+'%')
 }
 params.set('where',where)
 if(mode==='extent'){
  params.set('returnExtentOnly','true');params.set('outSR','4326');params.set('returnGeometry','false')
  return {mode,params,offset:0,size:0,refresh,cacheSeconds:0}
 }
 if(mode==='viewport'){
  const b=parseBBox(input.get('bbox')||'')
  params.set('geometry',b.join(','));params.set('geometryType','esriGeometryEnvelope');params.set('inSR','4326');params.set('spatialRel','esriSpatialRelIntersects');params.set('outSR','4326');params.set('returnTrueCurves','false')
 }
 const size=mode==='viewport'?PAGE_MAP:PAGE_SEARCH
 const max=mode==='viewport'?PAGE_MAP*(MAX_MAP_PAGES-1):MAX_SEARCH_OFFSET
 const raw=input.get('offset')||'0'
 if(!/^\d{1,5}$/.test(raw))invalid('Página inválida.')
 const offset=Number(raw)
 if(offset>max||offset%size!==0)invalid('Página fuera del límite de consulta.')
 params.set('outFields',OUT_FIELDS);params.set('returnGeometry',mode==='viewport'?'true':'false')
 params.set('resultOffset',String(offset));params.set('resultRecordCount',String(size));params.set('orderByFields','OBJECTID ASC')
 return {mode,params,offset,size,refresh,cacheSeconds:mode==='viewport'?120:0}
}
function record(value:unknown):Row {
 if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('Respuesta catastral incompatible.')
 return value as Row
}
function array(value:unknown):unknown[] {if(!Array.isArray(value))throw new Error('Respuesta catastral incompatible.');return value}
function attrs(value:unknown):Row {
 const a=record(value)
 if(!Object.prototype.hasOwnProperty.call(a,'OBJECTID')||objectId(a.OBJECTID)===null)throw new Error('Registro sin identificador válido.')
 const safe:Row={}
 for(const field of OUT_FIELDS.split(',')){
  if(!Object.prototype.hasOwnProperty.call(a,field))continue
  const v=a[field]
  if(v===null||typeof v==='string'||typeof v==='boolean'||(typeof v==='number'&&Number.isFinite(v)))safe[field]=v
 }
 return safe
}
function ring(value:unknown):boolean {
 if(!Array.isArray(value)||value.length<4)return false
 return value.every(p=>Array.isArray(p)&&p.length>=2&&typeof p[0]==='number'&&typeof p[1]==='number'&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&Math.abs(p[0])<=180&&Math.abs(p[1])<=90)
}
function polygon(value:unknown):boolean{return Array.isArray(value)&&value.length>0&&value.every(ring)}
export function parsePage(spec:QuerySpec,raw:unknown):Omit<PageData,'queriedAt'|'sourceMs'|'cached'>{
 const d=record(raw)
 if(d.error)throw new Error('La fuente catastral rechazó la consulta.')
 if(spec.mode==='extent'){
  if(d.extent===null||d.count===0)return {mode:spec.mode,extent:null}
  const e=record(d.extent),b=[e.xmin,e.ymin,e.xmax,e.ymax]
  if(!b.every(x=>typeof x==='number'&&Number.isFinite(x)))throw new Error('Extensión incompatible.')
  const bounds=b as BBox
  if(bounds[0]<-180||bounds[2]>180||bounds[1]<-90||bounds[3]>90||bounds[2]<bounds[0]||bounds[3]<bounds[1])throw new Error('Extensión fuera de rango.')
  return {mode:spec.mode,extent:bounds}
 }
 const features=array(d.features)
 if(features.length>spec.size)throw new Error('La fuente superó el límite de respuesta.')
 const properties=d.properties&&typeof d.properties==='object'?d.properties as Row:{}
 // Treat a full page as possibly incomplete even if the transfer flag is omitted.
 const hasMore=d.exceededTransferLimit===true||properties.exceededTransferLimit===true||features.length===spec.size
 if(spec.mode==='directory'){
  const names=features.map(f=>record(record(f).attributes).COMUNA).filter((x):x is string=>typeof x==='string'&&x.trim().length>0&&x.length<=100)
  const communes=[...new Set(names)].sort((a,b)=>a.localeCompare(b,'es'))
  return {mode:spec.mode,communes,directoryLimited:hasMore}
 }
 const max=spec.mode==='viewport'?PAGE_MAP*(MAX_MAP_PAGES-1):MAX_SEARCH_OFFSET
 const nextOffset=hasMore&&spec.offset+spec.size<=max?spec.offset+spec.size:null
 if(spec.mode==='search')return {mode:spec.mode,rows:features.map(f=>attrs(record(f).attributes)),nextOffset,limited:hasMore}
 if(d.type!=='FeatureCollection')throw new Error('GeoJSON incompatible.')
 const geo=features.map(f=>{
  const f0=record(f),g=record(f0.geometry),p=attrs(f0.properties)
  if(f0.type!=='Feature')throw new Error('Elemento geoespacial incompatible.')
  if(g.type==='Polygon'&&polygon(g.coordinates))return {type:'Feature' as const,geometry:{type:'Polygon' as const,coordinates:g.coordinates},properties:p}
  if(g.type==='MultiPolygon'&&Array.isArray(g.coordinates)&&g.coordinates.length>0&&g.coordinates.every(polygon))return {type:'Feature' as const,geometry:{type:'MultiPolygon' as const,coordinates:g.coordinates},properties:p}
  throw new Error('Geometría incompatible en la fuente; reduzca el área o informe el problema.')
 })
 if(spec.mode==='feature'){
  const id=Number(spec.params.get('where')?.split(' = ')[1])
  if(geo.some(f=>objectId(f.properties.OBJECTID)!==id)||geo.length>1)throw new Error('La fuente devolvió una concesión distinta.')
  return {mode:spec.mode,collection:{type:'FeatureCollection',features:geo},nextOffset:null,limited:false}
 }
 return {mode:spec.mode,collection:{type:'FeatureCollection',features:geo},nextOffset,limited:hasMore}
}
