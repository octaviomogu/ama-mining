import Link from 'next/link'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { supabaseServer } from '../lib/server'
import ServiceSubmit from './SubmitButton'
import { SERVICES, canCancel, isUUID, serviceLabel, statusLabel, validateRequest } from './service-model'

export const dynamic='force-dynamic'
const path='/ama/services'
const messages:Record<string,string>={
  sent:'Solicitud registrada. Revise su estado en Mis solicitudes.',
  cancelled:'Solicitud cancelada.',
  invalid:'Revise los datos y confirme la autorización de contacto.',
  failed:'No se pudo registrar la solicitud. Revise su sesión, los datos o el límite diario e intente nuevamente.',
  conflict:'No se pudo cancelar. La solicitud puede haber cambiado de estado.'
}

async function createRequest(form:FormData){
  'use server'
  const c=await supabaseServer()
  const {data:{user},error:authError}=await c.auth.getUser()
  if(authError||!user)redirect('/ama/login')
  const input=validateRequest(form.get('service'),form.get('description'),form.get('project'),form.get('consent'))
  if(!input||!user.email)redirect(path+'?result=invalid')
  const {error}=await c.from('ama_service_requests').insert(input)
  if(error)redirect(path+'?result=failed')
  revalidatePath(path)
  redirect(path+'?result=sent')
}

async function cancelRequest(form:FormData){
  'use server'
  const c=await supabaseServer()
  const {data:{user},error:authError}=await c.auth.getUser()
  if(authError||!user)redirect('/ama/login')
  const id=form.get('id'),version=form.get('version')
  if(!isUUID(id)||typeof version!=='string'||version.length>50||!Number.isFinite(Date.parse(version)))redirect(path+'?result=conflict')
  const {data,error}=await c.from('ama_service_requests').update({status:'cancelled'})
    .eq('id',id).eq('requester_id',user.id).in('status',['received','in_review']).eq('updated_at',version).select('id').maybeSingle()
  if(error||!data)redirect(path+'?result=conflict')
  revalidatePath(path)
  redirect(path+'?result=cancelled')
}

type SearchParams=Promise<{result?:string|string[]}>
export default async function ServicesPage({searchParams}:{searchParams:SearchParams}){
  const c=await supabaseServer()
  const {data:{user},error:authError}=await c.auth.getUser()
  if(authError||!user)redirect('/ama/login')
  const [{data:projects,error:projectsError},{data:requests,error:requestsError},{data:staff,error:staffError}]=await Promise.all([
    c.from('ama_projects').select('id,name').eq('owner_id',user.id).order('updated_at',{ascending:false}).limit(100),
    c.from('ama_service_requests').select('id,service_code,description,project_id,status,response_note,created_at,updated_at')
      .eq('requester_id',user.id).order('created_at',{ascending:false}).limit(100),
    c.rpc('ama_is_service_staff')
  ])
  const result=(await searchParams).result
  const message=typeof result==='string'&&Object.prototype.hasOwnProperty.call(messages,result)?messages[result]:undefined
  return <section className="space-y-7">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <Link href="/ama/dashboard" className="text-sm text-neutral-400 hover:text-white">← Mi espacio de trabajo</Link>
      {!staffError&&staff===true&&<Link href="/ama/services/manage" className="rounded-lg border border-amber-400/50 px-4 py-2 text-amber-400 font-medium">Bandeja de atención AMA</Link>}
    </div>
    <div>
      <h1 className="text-3xl font-bold tracking-tight">Servicios profesionales</h1>
      <p className="mt-2 text-neutral-400">Solicite asistencia técnica o legal al equipo AMA.</p>
    </div>
    {message&&<p role="status" className="rounded-lg border border-amber-400/50 bg-neutral-900 px-4 py-3 text-amber-200">{message}</p>}
    <div className="rounded-xl border border-neutral-800 bg-neutral-900/50 p-5 sm:p-7">
      <h2 className="text-xl font-semibold">Solicitar un servicio</h2>
      {requestsError||!user.email?<p role="alert" className="mt-4 text-amber-200">No se puede registrar una solicitud en este momento. Verifique la conexión o la instalación del módulo.</p>:
      <form action={createRequest} className="mt-5 grid gap-5">
        <label className="grid gap-2 text-sm font-medium">¿Qué servicio necesita?
          <select name="service" required defaultValue="" className="w-full rounded-lg border border-neutral-700 bg-neutral-950 p-3 text-base">
            <option value="" disabled>Seleccione un servicio</option>
            {SERVICES.map(s=><option key={s.code} value={s.code}>{s.label}</option>)}
          </select>
        </label>
        <label className="grid gap-2 text-sm font-medium">Proyecto propio (opcional)
          <select name="project" defaultValue="" className="w-full rounded-lg border border-neutral-700 bg-neutral-950 p-3 text-base">
            <option value="">Sin asociar un proyecto</option>
            {projects?.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <span className="text-xs font-normal text-neutral-400">{projectsError?'No se pudieron cargar sus proyectos. Puede solicitar sin asociar uno.':'Solo se guarda una referencia; no se envía la geometría ni el contenido del proyecto.'}</span>
        </label>
        <label className="grid gap-2 text-sm font-medium">Cuéntenos qué necesita
          <textarea name="description" required minLength={10} maxLength={1500} rows={4} placeholder="Ej.: Necesito revisar un plano de mensura antes de presentarlo." className="w-full resize-y rounded-lg border border-neutral-700 bg-neutral-950 p-3 text-base"/>
          <span className="text-xs font-normal text-neutral-400">No incluya coordenadas confidenciales, claves ni documentos privados.</span>
        </label>
        <label className="flex gap-3 text-sm leading-relaxed">
          <input type="checkbox" name="consent" required className="mt-1 h-5 w-5 accent-amber-400 shrink-0"/>
          <span>Autorizo al equipo AMA a revisar esta solicitud y contactarme a través del correo de mi cuenta. Esto no implica un pago ni la contratación de un servicio.</span>
        </label>
        <ServiceSubmit pendingLabel="Enviando…" className="w-full rounded-lg bg-amber-400 px-5 py-3 font-bold text-black sm:w-fit">Enviar solicitud</ServiceSubmit>
      </form>}
    </div>
    <div className="space-y-3">
      <h2 className="text-xl font-semibold">Mis solicitudes</h2>
      {requestsError?<p role="alert" className="text-amber-200">No se pudieron consultar sus solicitudes.</p>:!requests?.length?<p className="rounded-lg border border-neutral-800 p-5 text-neutral-400">Aún no ha realizado solicitudes.</p>:
      requests.map(r=>{
        const project=projects?.find(p=>p.id===r.project_id)
        return <article key={r.id} className="rounded-xl border border-neutral-800 p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">{serviceLabel(r.service_code)}</h3><span className="rounded-full bg-amber-400/10 px-3 py-1 text-sm text-amber-300">{statusLabel(r.status)}</span></div>
          <p className="text-xs text-neutral-400">{new Date(r.created_at).toLocaleString('es-CL',{timeZone:'America/Santiago'})} · Ref. {r.id.slice(0,8).toUpperCase()}</p>
          {r.project_id&&<p className="text-sm text-neutral-400">Proyecto: {project?.name??'Referencia guardada'}</p>}
          <p className="whitespace-pre-wrap break-words text-sm">{r.description}</p>
          {r.response_note&&<div className="rounded-lg bg-neutral-900 p-4"><h4 className="font-medium text-amber-300">Respuesta AMA</h4><p className="mt-2 whitespace-pre-wrap break-words text-sm">{r.response_note}</p></div>}
          {canCancel(r.status)&&<form action={cancelRequest}><input type="hidden" name="id" value={r.id}/><input type="hidden" name="version" value={r.updated_at}/><ServiceSubmit pendingLabel="Cancelando…" confirmText="¿Cancelar esta solicitud?" className="text-sm text-neutral-400 underline hover:text-white">Cancelar solicitud</ServiceSubmit></form>}
        </article>
      })}
    </div>
  </section>
}
