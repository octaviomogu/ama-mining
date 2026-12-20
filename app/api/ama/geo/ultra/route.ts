import type { NextRequest } from 'next/server'
import { boundedJson, readBoundedJson, PayloadLimitError, MAX_JSON_BYTES } from '../../response-limits'
import { buildQuery, parsePage, QueryError, SOURCE, type QuerySpec, type PageData } from '../../../../tools/lib/geo-engine/ultra'
import { UltraCache } from '../../../../tools/lib/geo-engine/ultra-cache'
export const dynamic='force-dynamic'
export const runtime='nodejs'
const cache=new UltraCache()
const inflight=new Map<string,Promise<PageData>>()
class BusyError extends Error {}
async function query(spec:QuerySpec):Promise<PageData>{
 const key=spec.mode+'|'+spec.params.toString()
 if(spec.cacheSeconds&&!spec.refresh){
  const hit=cache.get(key)
  if(hit)return {...JSON.parse(hit) as PageData,cached:true}
 }
 const old=inflight.get(key)
 if(old)return old
 if(inflight.size>=6)throw new BusyError('Catastro ocupado. Espere unos segundos y vuelva a consultar.')
 const job=(async()=>{
  const start=Date.now()
  const response=await fetch(SOURCE+'?'+spec.params.toString(),{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(20000)})
  if(!response.ok)throw new Error('Servicio catastral externo no disponible.')
  const validated=parsePage(spec,await readBoundedJson(response,MAX_JSON_BYTES))
  const data:PageData={...validated,queriedAt:new Date().toISOString(),sourceMs:Date.now()-start,cached:false}
  if(spec.cacheSeconds)cache.set(key,JSON.stringify(data),spec.cacheSeconds)
  return data
 })()
 inflight.set(key,job)
 try{return await job}finally{if(inflight.get(key)===job)inflight.delete(key)}
}
export async function GET(request:NextRequest){
 if(process.env.AMA_GEO_ENABLED!=='true')return boundedJson({error:'Catastro deshabilitado.'},503)
 try{
  const spec=buildQuery(request.nextUrl.searchParams)
  return boundedJson(await query(spec))
 }catch(error){
  if(error instanceof QueryError)return boundedJson({error:error.message},400)
  if(error instanceof BusyError)return boundedJson({error:error.message},429,{'Retry-After':'3'})
  if(error instanceof PayloadLimitError)return boundedJson({error:'Respuesta demasiado grande; acerque el mapa.'},413)
  const known=error instanceof Error?error.message:''
  const message=known.startsWith('Respuesta demasiado grande')?known:known.startsWith('Geometría incompatible')?known:'No se pudo consultar SERNAGEOMIN. La fuente puede estar temporalmente lenta o no disponible.'
  return boundedJson({error:message},502)
 }
}
