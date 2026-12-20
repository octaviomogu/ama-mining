import type { NextRequest } from 'next/server'
import { boundedJson, readBoundedJson, PayloadLimitError, MAX_JSON_BYTES } from '../response-limits'
export const dynamic = 'force-dynamic'
const base = 'https://arcgisawa.sernageomin.cl/server/rest/services/VIEW_WGS84/FeatureServer/2/query'
const fields = 'OBJECTID,NUMERO_ROL,DV_ROL,NOMBRE,HECTAREAS,SITUACION_CONCESION,TIPO_CONCESION,DATUM,HUSO,COMUNA,TITULAR_NOMBRE,ID_CONCESION,FECHA_ACTUALIZACION'
export async function GET(req: NextRequest) {
  if (process.env.AMA_GEO_ENABLED !== 'true') return boundedJson({error:'Catastro deshabilitado.'},503)
  const p=req.nextUrl.searchParams
  const q=(p.get('q')||'').trim().toUpperCase()
  const field=p.get('field')||'NOMBRE'
  const allowed=['NOMBRE','NUMERO_ROL','TITULAR_NOMBRE','COMUNA']
  const types=(p.get('types')||'').split(',').filter(x=>['EXPLORACION','EXPLOTACION'].includes(x))
  const states=(p.get('states')||'').split(',').filter(x=>['CONSTITUIDA','EN TRAMITE','ELIMINADA'].includes(x))
  const fail=(error:string,status=400)=>boundedJson({error},status)
  if(!types.length||!states.length||!allowed.includes(field))return fail('Filtros invalidos.')
  const list=(a:string[])=>a.map(x=>"'"+x+"'").join(',')
  let where=`TIPO_CONCESION IN (${list(types)}) AND SITUACION_CONCESION IN (${list(states)})`
  const params=new URLSearchParams({outFields:fields,returnGeometry:'true',outSR:'4326',f:'geojson',resultRecordCount:'100',orderByFields:'OBJECTID ASC'})
  if(q){if(q.length<3||q.length>80||! /^[\p{L}\p{N} .-]+$/u.test(q))return fail('Busqueda de 3 a 80 caracteres: letras, numeros, espacios, puntos y guiones.')
    where+=` AND ${field} LIKE '%${q}%'`
  }else{
    const b=(p.get('bbox')||'').split(',').map(Number)
    if(b.length!==4||!b.every(Number.isFinite)||b[0]<-180||b[2]>180||b[1]<-80||b[3]>0||b[2]<=b[0]||b[3]<=b[1]||b[2]-b[0]>1||b[3]-b[1]>1)return fail('Acerque el mapa: area maxima de un grado por lado.')
    params.set('geometry',b.join(','));params.set('geometryType','esriGeometryEnvelope');params.set('inSR','4326');params.set('spatialRel','esriSpatialRelIntersects')
  }
  params.set('where',where)
  try{
    const r=await fetch(base+'?'+params,{cache:'no-store',signal:AbortSignal.timeout(20000),redirect:'error'})
    if(!r.ok)return fail('Servicio catastral no disponible.',502)
    const data=await readBoundedJson(r,MAX_JSON_BYTES) as {error?:unknown;type?:string;features?:unknown[];exceededTransferLimit?:boolean}
    if(data.error||data.type!=='FeatureCollection'||!Array.isArray(data.features))return fail('Respuesta catastral incompatible.',502)
    return boundedJson({collection:data,limited:data.features.length>=100||data.exceededTransferLimit===true,queriedAt:new Date().toISOString()})
  }catch(e){return e instanceof PayloadLimitError?fail('Respuesta demasiado grande. Reduzca el área.',413):fail('No se pudo consultar SERNAGEOMIN.',502)}
}
