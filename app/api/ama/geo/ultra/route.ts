import { NextRequest, NextResponse } from 'next/server'
import { buildQuery, parsePage, QueryError, SOURCE, type QuerySpec, type PageData } from '../../../../tools/lib/geo-engine/ultra'
import { UltraCache } from '../../../../tools/lib/geo-engine/ultra-cache'
export const dynamic='force-dynamic'
export const runtime='nodejs'
const cache=new UltraCache()
const inflight=new Map<string,Promise<PageData>>()
const MAX_BYTES=8_000_000
const headers={'Cache-Control':'no-store'}
class BusyError extends Error {}
async function readBounded(r:Response):Promise<unknown>{
 const expected=Number(r.headers.get('content-length')||0)
 if(expected>MAX_BYTES)throw new Error('Respuesta demasiado grande; acerque el mapa.')
 if(!r.body)throw new Error('Respuesta vacía.')
 const reader=r.body.getReader(), decoder=new TextDecoder()
 let size=0,source=''
 try{
  for(;;){
   const {done,value}=await reader.read();if(done)break
   size+=value?.byteLength||0
   if(size>MAX_BYTES){await reader.cancel();throw new Error('Respuesta demasiado grande; acerque el mapa.')}
   source+=decoder.decode(value,{stream:true})
  }
  source+=decoder.decode()
 }finally{reader.releaseLock()}
 return JSON.parse(source)
}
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
  const validated=parsePage(spec,await readBounded(response))
  const data:PageData={...validated,queriedAt:new Date().toISOString(),sourceMs:Date.now()-start,cached:false}
  if(spec.cacheSeconds)cache.set(key,JSON.stringify(data),spec.cacheSeconds)
  return data
 })()
 inflight.set(key,job)
 try{return await job}finally{if(inflight.get(key)===job)inflight.delete(key)}
}
export async function GET(request:NextRequest){
 if(process.env.AMA_GEO_ENABLED!=='true')return NextResponse.json({error:'Catastro deshabilitado.'},{status:503,headers})
 try{
  const spec=buildQuery(request.nextUrl.searchParams)
  return NextResponse.json(await query(spec),{headers})
 }catch(error){
  if(error instanceof QueryError)return NextResponse.json({error:error.message},{status:400,headers})
  if(error instanceof BusyError)return NextResponse.json({error:error.message},{status:429,headers:{...headers,'Retry-After':'3'}})
  const known=error instanceof Error?error.message:''
  const message=known.startsWith('Respuesta demasiado grande')?known:known.startsWith('Geometría incompatible')?known:'No se pudo consultar SERNAGEOMIN. La fuente puede estar temporalmente lenta o no disponible.'
  return NextResponse.json({error:message},{status:502,headers})
 }
}
