'use server'
import { supabaseServer } from '../ama/lib/server'
import { validateRequest } from '../ama/services/service-model'
import { readDraft,requestDescription } from './model'
import { revalidatePath } from 'next/cache'
export type Result={kind:'idle'|'auth'|'error'|'sent';message:string;reference?:string}
export async function sendWaterRequest(_previous:Result,form:FormData):Promise<Result>{
 const draft=readDraft(form)
 const request=draft&&validateRequest('territorial',requestDescription(draft),'',form.get('consent'))
 if(!request)return {kind:'error',message:'Revise los datos y confirme su autorización de contacto.'}
 if(!process.env.NEXT_PUBLIC_SUPABASE_URL||!process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)return {kind:'error',message:'La atención en línea no está habilitada en este entorno. No se ha enviado la solicitud.'}
 try{
  const c=await supabaseServer()
  const {data:{user},error:authError}=await c.auth.getUser()
  if(authError||!user?.email)return {kind:'auth',message:'Inicie sesión con su cuenta AMA en una pestaña nueva. Regrese aquí y envíe nuevamente.'}
  const {data,error}=await c.from('ama_service_requests').insert(request).select('id').single()
  if(error||!data?.id)return {kind:'error',message:'No se pudo confirmar el registro. Antes de reintentar, revise Mis solicitudes.'}
  revalidatePath('/agua/solicitudes');revalidatePath('/ama/services');revalidatePath('/ama/services/manage');revalidatePath('/ama/water')
  return {kind:'sent',message:'Solicitud registrada en la bandeja de atención AMA.',reference:String(data.id).slice(0,8).toUpperCase()}
 }catch{return {kind:'error',message:'Servicio temporalmente no disponible. No se pudo confirmar el envío.'}}
}
