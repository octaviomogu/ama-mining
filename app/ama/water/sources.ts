import type {FeatureCollection,Geometry} from 'geojson'
import type {HydroRecord,NatureCategory} from './hydro-analysis'

const DGA='https://rest-sit.mop.gob.cl/arcgis/rest/services/DGA/'
const SMA='https://ideserver.sma.gob.cl/arcgis/rest/services/IDE/Recursos_hidricos_glaciares/MapServer/'
type Kind='context'|'alert'|'monitoring'|'catalog'
type Source={key:string;label:string;short:string;url:string;mode:'point'|'envelope'|'local';color:string;kind:Kind;fields:readonly string[];coverage?:string}
export const SOURCES:readonly Source[]=[
 {key:'restriction',label:'Áreas de restricción y zonas de prohibición',short:'Restricción / prohibición',url:DGA+'Areas_de_Restriccion_y_Zonas_de_Prohibicion/MapServer/0',mode:'point',color:'#f0a84c',kind:'alert',fields:[]},
 {key:'depletion',label:'Agotamiento de aguas superficiales (capa histórica)',short:'Agotamiento histórico',url:DGA+'Declaracion_de_Agotamiento/MapServer/0',mode:'point',color:'#f4df65',kind:'alert',fields:[]},
 {key:'rights',label:'Registros DGA próximos (copia local)',short:'Captaciones DGA',url:'',mode:'local',color:'#56e7dd',kind:'catalog',fields:[]},
 {key:'aquifer',label:'Acuíferos / SHAC — SMA, datos DGA',short:'Acuíferos / SHAC',url:SMA+'6',mode:'point',color:'#aa98ef',kind:'context',fields:['NOM_ACUIF','SHAC','COD_SHAC','TIPO_LIMIT','RES_DGA','F_RES_DGA','FECHA_ACTU'],coverage:'Delimitación administrativa; no equivale a un modelo hidrogeológico físico.'},
 {key:'basin',label:'Cuencas hidrográficas — SMA, datos DGA',short:'Cuencas',url:SMA+'10',mode:'point',color:'#5594ec',kind:'context',fields:['COD_CUEN','NOM_CUEN','AREAKM2','TIPO']},
 {key:'subbasin',label:'Subcuencas BNA — SMA',short:'Subcuencas',url:SMA+'9',mode:'point',color:'#6fc5e9',kind:'context',fields:['COD_CUEN','COD_SUBC','NOM_SUBC']},
 {key:'microbasin',label:'Subsubcuencas BNA — SMA',short:'Subsubcuencas',url:SMA+'8',mode:'point',color:'#68bd9c',kind:'context',fields:['COD_CUEN','COD_SUBC','COD_SSUBC','NOM_SSUBC']},
 {key:'stations',label:'Red hidrométrica DGA',short:'Estaciones',url:DGA+'Red_Hidrometrica/MapServer/0',mode:'envelope',color:'#f59aea',kind:'monitoring',fields:['COD_BNA','NOM_ESTACION','TIPO_ESTACION','VIGENCIA','COMUNA','NOM_CUEN','ALTITUD','FECHA_ACTUALIZACION'],coverage:'Inventario de estaciones; no contiene series de medición en tiempo real. Metadato del servicio: julio 2022.'},
 {key:'wetlands',label:'Acuíferos que alimentan vegas y bofedales protegidos',short:'Vegas / bofedales',url:DGA+'Acuiferos_Protegidos/MapServer/0',mode:'point',color:'#eb986e',kind:'alert',fields:['NOM_VEGA','COD_ACUIFVF','REGION','RES_DGA_INICIAL','RES_DGA_FINAL','F_RES_DGA'],coverage:'Capa histórica de Arica y Parinacota, Tarapacá y Antofagasta; metadato: septiembre 2010.'},
 {key:'reserve',label:'Decretos de caudales de reserva',short:'Reserva de caudales',url:DGA+'Decretos_Caudales_de_Reserva/MapServer/0',mode:'point',color:'#ffb477',kind:'alert',fields:['NOM_RESERVA','TIPO_RESERVA','NATURALEZA','NUM_DECRETO','FECHA_DECRETO','VOL_O_Q','UNIDAD','VIGENTE'],coverage:'Metadato del servicio: marzo 2019; comprobar actos y vigencia.'},
 {key:'scarcity',label:'Decretos de escasez hídrica',short:'Escasez hídrica',url:DGA+'Decretos_Escasez_Hidrica/MapServer/0',mode:'point',color:'#ec8183',kind:'alert',fields:['NOM_TERRITORIO','COMUNA','NUM_DECRETO','FECHA_DECRETO','FECHA_CADUCIDAD','VIGENTE'],coverage:'Comprobar vigencia y alcance en el acto oficial.'},
]
export const FIELD_LABELS:Record<string,string>={NOM_ACUIF:'Acuífero',SHAC:'SHAC',COD_SHAC:'Código SHAC',TIPO_LIMIT:'Tipo de límite',RES_DGA:'Resolución DGA',F_RES_DGA:'Fecha resolución',FECHA_ACTU:'Fecha actualización',COD_CUEN:'Código cuenca',NOM_CUEN:'Cuenca',AREAKM2:'Área registrada (km²)',TIPO:'Tipo',COD_SUBC:'Código subcuenca',NOM_SUBC:'Subcuenca',COD_SSUBC:'Código subsubcuenca',NOM_SSUBC:'Subsubcuenca',COD_BNA:'Código BNA',NOM_ESTACION:'Estación',TIPO_ESTACION:'Tipo de estación',VIGENCIA:'Vigencia informada',COMUNA:'Comuna',ALTITUD:'Altitud registrada',FECHA_ACTUALIZACION:'Fecha actualización',NOM_VEGA:'Vega / bofedal',COD_ACUIFVF:'Código acuífero',REGION:'Región',RES_DGA_INICIAL:'Resolución inicial',RES_DGA_FINAL:'Resolución final',NOM_RESERVA:'Reserva',TIPO_RESERVA:'Tipo reserva',NATURALEZA:'Naturaleza',NUM_DECRETO:'Número decreto',FECHA_DECRETO:'Fecha decreto',VOL_O_Q:'Volumen / caudal registrado',UNIDAD:'Unidad',VIGENTE:'Vigencia informada',NOM_TERRITORIO:'Territorio',FECHA_CADUCIDAD:'Fecha caducidad'}
export type LayerFact={fields:Record<string,string>;lat?:number;lon?:number}
export function validPoint(lat:unknown,lng:unknown):boolean{return typeof lat==='number'&&typeof lng==='number'&&Number.isFinite(lat)&&Number.isFinite(lng)&&lat>=-56.5&&lat<=-17&&lng>=-76.5&&lng<=-66}
export type LayerCheck={key:string;label:string;url:string;count:number|null;geometry?:FeatureCollection;geometryMessage?:string;cutoff?:string;radius?:number;records?:HydroRecord[];totalInRadius?:number;breakdown?:Record<NatureCategory,number>;scope?:string;coverage?:string;facts?:LayerFact[]}
export const RADII=[500,1000,2000,5000,10000] as const
export type ScreenResult={kind:'error'|'ok';message:string;checks?:LayerCheck[];at?:string}
export function stationBounds(lat:number,lng:number,radius:number):[number,number,number,number]{
 const dy=radius/110000,dx=dy/Math.cos(lat*Math.PI/180)
 return [lng-dx,lat-dy,lng+dx,lat+dy]
}
function queryParams(source:Source,lat:number,lng:number,radius:number){
 const envelope=source.mode==='envelope'
 return new URLSearchParams({where:'1=1',geometry:(envelope?stationBounds(lat,lng,radius):[lng,lat]).join(','),geometryType:envelope?'esriGeometryEnvelope':'esriGeometryPoint',inSR:'4326',spatialRel:'esriSpatialRelIntersects'})
}
const obj=(x:unknown):x is Record<string,unknown>=>typeof x==='object'&&x!==null&&!Array.isArray(x)
/** Keep geometries only; no source attributes (names, identifiers, etc.). Bound response complexity. */
export function cleanGeometry(input:unknown):FeatureCollection|null {
 if(!obj(input)||input.type!=='FeatureCollection'||!Array.isArray(input.features)||input.features.length>100)return null
 let budget=20000
 const levels:Record<string,number>={Point:0,MultiPoint:1,LineString:1,MultiLineString:2,Polygon:2,MultiPolygon:3}
 function coords(v:unknown,level:number):boolean{
  if(!Array.isArray(v)||!v.length||v.length>20000)return false
  if(level===0){budget--;return budget>=0&&v.length>=2&&v.length<=3&&v.every(n=>typeof n==='number'&&Number.isFinite(n))&&Math.abs(v[0])<=180&&Math.abs(v[1])<=90}
  return v.every(a=>coords(a,level-1))
 }
 const features:FeatureCollection['features']=[]
 for(const f of input.features){
  if(!obj(f)||!obj(f.geometry)||typeof f.geometry.type!=='string'||!Object.hasOwn(levels,f.geometry.type))return null
  const g=f.geometry
  if(!coords(g.coordinates,levels[g.type as string]))return null
  features.push({type:'Feature',properties:{},geometry:{type:g.type,coordinates:g.coordinates} as Geometry})
 }
 return {type:'FeatureCollection',features}
}
async function boundedJSON(url:string):Promise<unknown>{
 const response=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(7000),redirect:'error'})
 if(!response.ok||!response.body)throw Error('upstream')
 const declared=Number(response.headers.get('content-length')??0)
 if(declared>2_000_000)throw Error('response limit')
 const reader=response.body.getReader();let n=0;const decoder=new TextDecoder();let raw=''
 try{
  for(;;){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>2_000_000){await reader.cancel();throw Error('response limit')}raw+=decoder.decode(value,{stream:true})}
 }finally{reader.releaseLock()}
 return JSON.parse(raw+decoder.decode())
}
export function factsFrom(source:Source,input:unknown):LayerFact[] {
 if(!obj(input)||input.error||!Array.isArray(input.features)||input.features.length>40)return []
 const dateKeys=new Set(['F_RES_DGA','FECHA_ACTU','FECHA_ACTUALIZACION','FECHA_DECRETO','FECHA_CADUCIDAD'])
 return input.features.filter(obj).map(f=>{
  const attrs=obj(f.attributes)?f.attributes:{}
  const fields:Record<string,string>={}
  for(const k of source.fields){
   const raw=attrs[k]
   if(typeof raw==='string')fields[k]=raw.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,250)
   else if(typeof raw==='number'&&Number.isFinite(raw)){
    if(dateKeys.has(k)&&Math.abs(raw)<=8640000000000000){const d=new Date(raw);fields[k]=d.toISOString().slice(0,10)}
    else fields[k]=String(raw)
   }
  }
  const g=obj(f.geometry)?f.geometry:null
  const sr=obj(input.spatialReference)&&Number(input.spatialReference.wkid)===4326
  return source.mode==='envelope'&&sr&&g&&validPoint(g.y,g.x)?{fields,lat:g.y as number,lon:g.x as number}:{fields}
 })
}
export async function queryLayer(source:Source,lat:number,lng:number,radius:number=1000):Promise<LayerCheck>{
 const url=source.url
 const scope=source.mode==='envelope'?'rectángulo aproximado de '+(radius*2/1000)+' × '+(radius*2/1000)+' km':'punto central'
 const base={key:source.key,label:source.label,url,count:null,scope,coverage:source.coverage}
 if(source.mode==='local'||!validPoint(lat,lng)||!RADII.some(r=>r===radius))return base
 const q=queryParams(source,lat,lng,radius)
 try{
  const countQuery=new URLSearchParams(q);countQuery.set('f','json');countQuery.set('returnCountOnly','true');countQuery.set('returnGeometry','false')
  const value=await boundedJSON(url+'/query?'+countQuery)
  if(!obj(value)||value.error||typeof value.count!=='number'||!Number.isSafeInteger(value.count)||value.count<0)return base
  const count=value.count,result:LayerCheck={...base,count}
  if(!count)return result
  const cap=source.fields.length?40:100
  if(count>cap)return {...result,geometryMessage:'Supera el límite de '+cap+' registros; se conservó el conteo. Reduzca el radio cuando corresponda.'}
  try{
   const geo=new URLSearchParams(q)
   const params={f:'json',returnGeometry:'true',returnCountOnly:'false',outSR:'4326',resultRecordCount:String(cap),geometryPrecision:'5',maxAllowableOffset:source.mode==='envelope'?'0':'0.0001',outFields:['OBJECTID',...source.fields].join(',')}
   Object.entries(params).forEach(([k,v])=>geo.set(k,v))
   const raw=await boundedJSON(url+'/query?'+geo)
   const shapes=esriGeometry(raw)
   const facts=source.fields.length?factsFrom(source,raw):undefined
   if(!shapes||shapes.features.length===0||shapes.features.length>cap)return {...result,facts,geometryMessage:'Geometría no disponible; se conservó el conteo.'}
   return {...result,facts,geometry:shapes,geometryMessage:shapes.features.length!==count||(obj(raw)&&raw.exceededTransferLimit===true)?'Geometría parcial; el conteo corresponde a una consulta independiente.':undefined}
  }catch{return {...result,geometryMessage:'Geometría no disponible; se conservó el conteo.'}}
 }catch{return base}
}
export function summarizeChecks(checks:readonly LayerCheck[]):string {
 const incomplete=SOURCES.some(s=>!checks.some(c=>c.key===s.key&&c.count!==null))
 const alert=checks.some(c=>SOURCES.find(s=>s.key===c.key)?.kind==='alert'&&c.count!==null&&c.count>0)
 if(alert)return 'Coincidencias en capas de alerta: requieren revisión de antecedentes y actos vigentes.'+(incomplete?' Algunas fuentes no están disponibles.':'')
 if(incomplete)return 'Información incompleta. No se puede evaluar disponibilidad hídrica.'
 return 'Sin coincidencias en las capas de alerta consultadas en el punto. Los registros de contexto no acreditan disponibilidad hídrica ni ausencia de restricciones.'
}

// ArcGIS 10.2: ESRI JSON, not GeoJSON. Only declared geographic output accepted.
// Clockwise shells, counterclockwise holes. Ambiguous topology fails closed.
export function esriGeometry(input:unknown):FeatureCollection|null {
 if(!obj(input)||input.error||!Array.isArray(input.features)||input.features.length>100||!obj(input.spatialReference)||![4326].includes(Number(input.spatialReference.wkid)))return null
 type P=[number,number];type Ring=P[]
 let budget=20000
 const point=(p:unknown):p is P=>Array.isArray(p)&&p.length===2&&p.every(n=>typeof n==='number'&&Number.isFinite(n))&&Math.abs(p[0])<=180&&Math.abs(p[1])<=90&&--budget>=0
 const area=(r:Ring)=>r.slice(1).reduce((a,p,i)=>a+r[i][0]*p[1]-p[0]*r[i][1],0)/2
 const inside=(p:P,r:Ring)=>{let yes=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])yes=!yes}return yes}
 const features:FeatureCollection['features']=[]
 for(const f of input.features){
  if(!obj(f)||!obj(f.geometry))return null
  const g=f.geometry
  if(input.geometryType==='esriGeometryPolygon'&&Array.isArray(g.rings)){
   const shells:{ring:Ring;area:number;holes:Ring[]}[]=[],holes:Ring[]=[]
   for(const r of g.rings){
    if(!Array.isArray(r)||r.length<4||!r.every(point)||r[0][0]!==r[r.length-1][0]||r[0][1]!==r[r.length-1][1])return null
    const a=area(r);if(Math.abs(a)<1e-14)return null
    if(a<0)shells.push({ring:r,area:-a,holes:[]});else holes.push(r)
   }
   if(!shells.length||shells.length+holes.length>128||shells.reduce((sum,s)=>sum+s.ring.length,0)*holes.reduce((sum,h)=>sum+h.length,0)>1000000)return null
   for(const h of holes){const matches=shells.filter(s=>h.every(p=>inside(p,s.ring))).sort((a,b)=>a.area-b.area);if(!matches.length)return null;matches[0].holes.push(h)}
   const polys=shells.map(s=>[s.ring.slice().reverse(),...s.holes.map(h=>h.slice().reverse())])
   features.push({type:'Feature',properties:{},geometry:polys.length===1?{type:'Polygon',coordinates:polys[0]}:{type:'MultiPolygon',coordinates:polys}})
  }else if(input.geometryType==='esriGeometryPoint'&&point([g.x,g.y])){
   features.push({type:'Feature',properties:{},geometry:{type:'Point',coordinates:[g.x as number,g.y as number]}})
  }else return null
 }
 return cleanGeometry({type:'FeatureCollection',features})
}
