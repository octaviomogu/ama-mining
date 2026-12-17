import Link from 'next/link'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { supabaseServer } from '../../lib/server'
import ServiceSubmit from '../SubmitButton'
import { STAFF_NEXT,isStatus,serviceLabel,statusLabel,validateStaffUpdate } from '../service-model'

export const dynamic='force-dynamic'
const path='/ama/services/manage'
const messages:Record<string,string>={saved:'Solicitud actualizada.',invalid:'Revise el estado y la respuesta antes de guardar.',conflict:'No se pudo guardar: la solicitud pudo haber cambiado o la transición no está permitida.'}

async function authorizedClient(){
  const c=await supabaseServer()
  const {data:{user},error:authError}=await c.auth.getUser()
  if(authError||!user)redirect('/ama/login')
  const {data:staff,error}=await c.rpc('ama_is_service_staff')
  if(error||staff!==true)redirect('/ama/services')
  return c
}
async function updateRequest(form:FormData){
  'use server'
  const c=await authorizedClient()
  const input=validateStaffUpdate(form.get('id'),form.get('status'),form.get('response'),form.get('version'))
  if(!input)redirect(path+'?result=invalid')
  const {data,error}=await c.from('ama_service_requests').update({status:input.status,response_note:input.response_note})
    .eq('id',input.id).eq('updated_at',input.version).select('id').maybeSingle()
  if(error||!data)redirect(path+'?result=conflict')
  revalidatePath(path);revalidatePath('/ama/services')
  redirect(path+'?result=saved')
}

export default async function ManagePage({searchParams}:{searchParams:Promise<{result?:string|string[]}>}){
  const c=await authorizedClient()
  const {data,error}=await c.from('ama_service_requests')
    .select('id,service_code,description,contact_email,project_id,status,response_note,created_at,updated_at')
    .order('created_at',{ascending:false}).limit(100)
  const result=(await searchParams).result
  const message=typeof result==='string'&&Object.prototype.hasOwnProperty.call(messages,result)?messages[result]:undefined
  return <section className="space-y-6">
    <Link href="/ama/services" className="text-sm text-neutral-400 hover:text-white">← Servicios profesionales</Link>
    <div><h1 className="text-3xl font-bold">Bandeja de atención AMA</h1><p className="mt-2 text-neutral-400">Solicitudes recibidas y respuestas del equipo autorizado.</p></div>
    {message&&<p role="status" className="rounded-lg border border-amber-400/50 bg-neutral-900 p-3 text-amber-200">{message}</p>}
    {error?<p role="alert" className="text-amber-200">No se pudieron consultar las solicitudes.</p>:!data?.length?<p className="rounded-xl border border-neutral-800 p-5 text-neutral-400">No hay solicitudes recibidas.</p>:
      data.map(r=>{
        const currentStatus:unknown=r.status
        const available=isStatus(currentStatus)?STAFF_NEXT[currentStatus]:[]
        return <article key={r.id} className="space-y-4 rounded-xl border border-neutral-800 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-semibold">{serviceLabel(r.service_code)}</h2><span className="rounded-full bg-amber-400/10 px-3 py-1 text-sm text-amber-300">{statusLabel(r.status)}</span></div>
          <p className="text-sm text-neutral-400">{new Date(r.created_at).toLocaleString('es-CL',{timeZone:'America/Santiago'})} · Ref. {r.id.slice(0,8).toUpperCase()}</p>
          <p className="break-all text-sm">Contacto: {r.contact_email}</p>
          <p className="whitespace-pre-wrap break-words">{r.description}</p>
          {r.project_id&&<p className="text-xs text-neutral-400">Proyecto asociado. La geometría y los archivos no han sido compartidos.</p>}
          {available.length?<form action={updateRequest} className="grid gap-3 rounded-lg bg-neutral-900 p-4">
            <input type="hidden" name="id" value={r.id}/><input type="hidden" name="version" value={r.updated_at}/>
            <label className="grid gap-2 text-sm">Estado<select name="status" defaultValue={r.status} className="rounded-lg border border-neutral-700 bg-neutral-950 p-3">{available.map(s=><option key={s} value={s}>{statusLabel(s)}</option>)}</select></label>
            <label className="grid gap-2 text-sm">Respuesta visible para el solicitante<textarea name="response" maxLength={2000} rows={3} defaultValue={r.response_note} className="rounded-lg border border-neutral-700 bg-neutral-950 p-3" placeholder="Indique próximos pasos o respuesta comercial."/></label>
            <ServiceSubmit pendingLabel="Guardando…" className="w-fit rounded-lg bg-amber-400 px-4 py-2 font-bold text-black">Guardar respuesta</ServiceSubmit>
          </form>:r.response_note?<p className="whitespace-pre-wrap break-words rounded-lg bg-neutral-900 p-4 text-sm">{r.response_note}</p>:null}
        </article>
      })
    }
  </section>
}
