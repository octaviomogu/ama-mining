'use server'
import {waterStaff} from './access'
import {queryHydroCatalog} from './hydro-catalog'
import {DEFAULT_FILTER,parseFilter} from './hydro-analysis'
import {SOURCES,RADII,validPoint,queryLayer,summarizeChecks,type ScreenResult} from './sources'
import {PREFIX} from '../../agua/model'
import {STAFF_NEXT,isStatus,validateStaffUpdate} from '../services/service-model'
import {revalidatePath} from 'next/cache'
export async function screenWater(lat:number,lng:number,radius:number=1000,filter:unknown=DEFAULT_FILTER):Promise<ScreenResult>{
 const f=parseFilter(filter);if(!f)return {kind:'error',message:'Filtros inválidos.'}
 if(!RADII.some(r=>r===radius))return {kind:'error',message:'Radio no permitido.'}
 if(!validPoint(lat,lng))return {kind:'error',message:'Ingrese coordenadas WGS84 dentro de la extensión aproximada de Chile continental.'}
 const auth=await waterStaff()
 if(auth.kind!=='staff')return {kind:'error',message:'Acceso exclusivo a equipo AMA autorizado.'}
 const checks:NonNullable<ScreenResult['checks']>=[]
 for(let i=0;i<SOURCES.length;i+=4)checks.push(...await Promise.all(SOURCES.slice(i,i+4).map(s=>s.key==='rights'?queryHydroCatalog(lat,lng,radius,undefined,f):queryLayer(s,lat,lng,radius))))
 return {kind:'ok',message:summarizeChecks(checks),checks,at:new Date().toISOString()}
}
export type UpdateResult={kind:'idle'|'error'|'saved';message:string}
export async function updateWaterCase(_previous:UpdateResult,form:FormData):Promise<UpdateResult>{
 const auth=await waterStaff()
 if(auth.kind!=='staff')return {kind:'error',message:'Acceso exclusivo a equipo AMA autorizado.'}
 const input=validateStaffUpdate(form.get('id'),form.get('status'),form.get('response'),form.get('version'))
 if(!input)return {kind:'error',message:'Revisa los datos y la respuesta antes de guardar.'}
 try {
  const c=auth.client
  const {data:current,error:readError}=await c.from('ama_service_requests').select('status,updated_at').eq('id',input.id).eq('service_code','territorial').like('description',PREFIX+'%').maybeSingle()
  if(readError||!current||current.updated_at!==input.version||!isStatus(current.status)||!STAFF_NEXT[current.status].includes(input.status))return {kind:'error',message:'La solicitud cambió o no permite esta transición. Actualiza el panel.'}
  const {data,error}=await c.from('ama_service_requests').update({status:input.status,response_note:input.response_note}).eq('id',input.id).eq('service_code','territorial').like('description',PREFIX+'%').eq('updated_at',input.version).select('id').maybeSingle()
  if(error||!data)return {kind:'error',message:'No se pudo confirmar la actualización. Recarga el panel antes de reintentar.'}
  revalidatePath('/ama/water');revalidatePath('/agua/solicitudes');revalidatePath('/ama/services');revalidatePath('/ama/services/manage')
  return {kind:'saved',message:'Estado y respuesta actualizados.'}
 }catch{return {kind:'error',message:'No se pudo confirmar la actualización.'}}
}
