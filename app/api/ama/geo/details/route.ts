import type { NextRequest } from 'next/server'
import { boundedJson, readBoundedJson, PayloadLimitError, MAX_JSON_BYTES } from '../../response-limits'
export const dynamic = 'force-dynamic'
const layers = { '0': 'OBJECTID,ID_CONCESION,NOMBRE,NORTE,ESTE', '1': 'OBJECTID,ID_CONCESION,NOMBRE,SUPERFICIE', '3': 'OBJECTID,ID_CONCESION,ATRIBUTOS1,ATRIBUTOS2' } as const
export async function GET(req: NextRequest) {
 const fail=(error:string,status=400)=>boundedJson({error},status)
 if(process.env.AMA_GEO_ENABLED!=='true')return fail('Catastro deshabilitado.',503)
 const id=req.nextUrl.searchParams.get('id')||'', layer=req.nextUrl.searchParams.get('layer')||''
 if(!/^[0-9]{1,15}$/.test(id)||!Object.prototype.hasOwnProperty.call(layers,layer))return fail('Parametros invalidos.')
 const fields=layers[layer as keyof typeof layers]
 const params=new URLSearchParams({where:`ID_CONCESION = ${id}`,outFields:fields,returnGeometry:'true',outSR:'4326',f:'geojson',resultRecordCount:'500',orderByFields:'OBJECTID ASC',returnTrueCurves:'false'})
 try {
  const r=await fetch(`https://arcgisawa.sernageomin.cl/server/rest/services/VIEW_WGS84/FeatureServer/${layer}/query?${params}`,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(20000)})
  if(!r.ok)return fail('Capa no disponible.',502)
  const d=await readBoundedJson(r,MAX_JSON_BYTES) as {error?:unknown;type?:string;features?:{geometry?:{type?:string};properties?:{ID_CONCESION?:unknown}}[];exceededTransferLimit?:boolean;properties?:{exceededTransferLimit?:boolean}}
  if(!d||d.error||d.type!=='FeatureCollection'||!Array.isArray(d.features)||d.features.length>500)return fail('Respuesta incompatible.',502)
  if(d.features.some((f:{geometry?:{type?:string},properties?:{ID_CONCESION?:unknown}})=>!f||String(f.properties?.ID_CONCESION)!==id||!f.geometry||!(layer==='0'?['Point','MultiPoint']:['Polygon','MultiPolygon']).includes(f.geometry.type||'')))return fail('Geometria o relacion incompatible.',502)
  return boundedJson({collection:d,limited:d.features.length>=500||d.exceededTransferLimit===true||d.properties?.exceededTransferLimit===true})
 }catch(e){return e instanceof PayloadLimitError?fail('Respuesta demasiado grande.',413):fail('No se pudo consultar la capa.',502)}
}
