import {parseLayer,MAX_BYTES,type Layer} from './layers'
export const argentina={
 name:'SEGEMAR · Geología 1:5.000.000 (2018)',
 layer:'sigam:e5M.UnidadesGeologicas',
 endpoint:'https://sigam.segemar.gov.ar/geoserver217/ows',
 metadata:'https://sigam.segemar.gov.ar/geonetwork39/srv/api/records/06260779a05b7002d5aec215a7642e79c37ba66b',
 license:'https://creativecommons.org/licenses/by/4.0/',
 credit:'SEGEMAR, Etcheverría et al. (2018), Geología 1:5.000.000, CC BY 4.0; selección y atributos reducidos por AMA.'
} as const
export const chileMetadata='https://geoportal.cl/geoportal/catalog/44166/unidades-geologicas'
export function buildQuery(lat:number,lon:number,radius:number){
 if(![lat,lon,radius].every(Number.isFinite)||lat < -56||lat > -21||lon < -74||lon > -53||radius<1||radius>25)throw Error('Use coordenadas continentales aproximadas de Argentina y radio de 1–25 km.')
 const dy=radius/110.574,dx=radius/(111.32*Math.cos(lat*Math.PI/180))
 const bounds=[lon-dx,lat-dy,lon+dx,lat+dy]
 const q=new URLSearchParams({service:'WFS',version:'1.0.0',request:'GetFeature',typeName:argentina.layer,srsName:'EPSG:4326',bbox:bounds.map(v=>v.toFixed(6)).join(',')+',EPSG:4326',outputFormat:'application/json',maxFeatures:'301'})
 return argentina.endpoint+'?'+q
}
export function normalizeOfficial(raw:string):{layer:Layer|null;geojson:string;count:number}{
 const obj=JSON.parse(raw)
 if(obj?.type!=='FeatureCollection'||!Array.isArray(obj.features)||obj.features.length>300||obj.exceededTransferLimit===true)throw Error('Respuesta no compatible o supera 300 entidades.')
 for(const key of ['totalFeatures','numberMatched']){
  if(typeof obj[key]==='number'&&(!Number.isSafeInteger(obj[key])||obj[key]>obj.features.length))throw Error('Respuesta incompleta: reduzca el radio.')
 }
 if(obj.crs!==undefined&&obj.crs!==null){
  const name=obj.crs?.properties?.name
  if(typeof name!=='string'||!(/^(?:EPSG:4326|urn:ogc:def:crs:EPSG::4326|urn:ogc:def:crs:OGC:1\.3:CRS84|CRS:84|OGC:CRS84)$/i.test(name)))throw Error('CRS de respuesta no reconocido.')
 }
 const features=obj.features.map((f: any,i:number)=>{
  const p=f?.properties??{}
  const field=Object.keys(p).find(k=>/^(nombre|unidad|name|nom_unidad|nom_unid|sigla|cod_unidad|cd_unidad|denominacion|nom_unigeo)$/i.test(k)&&typeof p[k]==='string'&&p[k].trim())
  return {type:f?.type,properties:{name:field?String(p[field]).slice(0,120):'Unidad cartográfica '+(i+1)},geometry:f?.geometry}
 })
 const geojson=JSON.stringify({type:'FeatureCollection',features})
 if(new TextEncoder().encode(geojson).length>MAX_BYTES)throw Error('Geometría supera 2 MB; recorte el archivo en SIG antes de importar.')
 return {layer:features.length?parseLayer(geojson,'geology',argentina.credit):null,geojson,count:features.length}
}
export async function fetchOfficial(lat:number,lon:number,radius:number,signal?:AbortSignal,fetcher:typeof fetch=fetch){
 const url=buildQuery(lat,lon,radius)
 const signals=[AbortSignal.timeout(25000),...(signal?[signal]:[])]
 const response=await fetcher(url,{signal:AbortSignal.any(signals),redirect:'error',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer'})
 if(!response.ok||!response.body)throw Error('Fuente no disponible (HTTP '+response.status+').')
 const reader=response.body.getReader();let size=0;const decoder=new TextDecoder('utf-8',{fatal:true});let raw=''
 try{while(true){const {value,done}=await reader.read();if(done)break;if(!value)continue;size+=value.length;if(size>8_000_000)throw Error('Respuesta de fuente supera 8 MB.');raw+=decoder.decode(value,{stream:true})}raw+=decoder.decode()}
 finally{await reader.cancel().catch(()=>{});reader.releaseLock()}
 return normalizeOfficial(raw)
}
