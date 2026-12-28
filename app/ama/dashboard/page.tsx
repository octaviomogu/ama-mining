import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowRight, Building2, Calculator, FilePlus, FolderOpen, Globe2, ShieldCheck } from 'lucide-react'
import { supabaseServer } from '../lib/server'
import { ROUTES, cloudLink } from '../experience/navigation'

export const dynamic='force-dynamic'
const cards=[
 {title:'Recuperar proyecto',desc:'Abre tu biblioteca de proyectos en nube.',href:cloudLink(),icon:FolderOpen},
 {title:'Consultar catastro',desc:'Busca concesiones y explora el territorio.',href:ROUTES.cadastre,icon:Globe2},
 {title:'Herramientas técnicas',desc:'UTM, datum, mensura, CAD y patentes.',href:ROUTES.tools,icon:Calculator},
 {title:'Servicios profesionales',desc:'Solicita asistencia y revisa tus respuestas.',href:ROUTES.services,icon:ShieldCheck},
 {title:'Mis organizaciones',desc:'Consulta o crea tu espacio empresarial.',href:ROUTES.organizations,icon:Building2},
] as const

export default async function Dashboard(){
 const client=await supabaseServer()
 const {data:{user},error}=await client.auth.getUser()
 if(error||!user)redirect(ROUTES.login)
 const [{data:projects,error:projectError},{data:staff,error:staffError}]=await Promise.all([
  client.from('ama_projects').select('id,name,updated_at,organization_id').order('updated_at',{ascending:false}).limit(50),
  client.rpc('ama_is_service_staff')
 ])
 async function logout(){
  'use server'
  const client=await supabaseServer()
  const {data:{user}}=await client.auth.getUser()
  if(!user)redirect(ROUTES.login)
  const {error}=await client.auth.signOut({scope:'local'})
  if(error)throw new Error('No se pudo cerrar la sesión')
  redirect(ROUTES.login)
 }
 const person=typeof user.user_metadata?.full_name==='string'?user.user_metadata.full_name.trim().split(/\s+/)[0]:''
 return <section className="space-y-8">
   <div className="flex flex-wrap items-start justify-between gap-4">
     <div className="min-w-0"><h1 className="break-words text-3xl font-bold tracking-tight sm:text-4xl">{person?`Bienvenido/a, ${person}`:'Mi espacio de trabajo'}</h1><p className="mt-2 break-all text-sm text-zinc-400">{user.email}</p></div>
     <form action={logout}><button className="min-h-11 rounded-lg border border-zinc-700 px-4 py-2 font-medium hover:border-amber-400 focus-visible:outline-2 focus-visible:outline-amber-400">Cerrar sesión</button></form>
   </div>
   <Link href={ROUTES.project} prefetch={false} className="group flex items-center gap-4 rounded-2xl bg-amber-400 p-5 text-black hover:bg-amber-300 sm:p-7 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
     <FilePlus size={32} className="shrink-0"/><div className="flex-1"><h2 className="text-2xl font-bold">Nuevo proyecto minero</h2><p className="mt-1 text-base text-black/80">Inicia desde coordenadas, un documento o un Shapefile.</p></div><ArrowRight size={24} className="shrink-0"/>
   </Link>
   <section aria-label="AMA Water" className="grid gap-3 sm:grid-cols-2">
    <Link href="/agua" prefetch={false} className="rounded-xl border border-teal-500/60 bg-[#102f40] p-5 text-white hover:border-teal-300"><h2 className="text-xl font-bold">AMA Water</h2><p className="mt-2 text-sm text-teal-100">Solicita evaluación hídrica en Chile y revisa tus solicitudes.</p></Link>
    {!staffError&&staff===true&&<Link href="/ama/water" prefetch={false} className="rounded-xl border border-teal-500/60 bg-[#102f40] p-5 text-white hover:border-teal-300"><h2 className="text-xl font-bold">Centro profesional Water</h2><p className="mt-2 text-sm text-teal-100">Visor, antecedentes, ingeniería y atención de solicitudes.</p></Link>}
   </section>
   <section aria-labelledby="recent">
    <div className="flex flex-wrap items-center justify-between gap-3"><h2 id="recent" className="text-2xl font-semibold">Proyectos recientes</h2><Link href={cloudLink()} prefetch={false} className="font-medium text-amber-300 underline underline-offset-4">Abrir biblioteca</Link></div>
    {projectError?<p role="alert" className="mt-4 rounded-xl border border-amber-400/40 p-4 text-amber-200">No se pudieron consultar los proyectos. Intenta nuevamente.</p>:
     !projects?.length?<p className="mt-4 rounded-xl border border-zinc-800 bg-[#111315] p-5 text-zinc-300">Todavía no tienes proyectos guardados en este espacio.</p>:
     <ul className="mt-4 divide-y divide-zinc-800 overflow-hidden rounded-xl border border-zinc-800 bg-[#111315]">
      {projects.map(p=><li key={p.id}><Link href={cloudLink(p.id)} prefetch={false} className="flex min-h-16 items-center gap-3 px-4 py-3 hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-amber-400">
        <FolderOpen size={22} className="shrink-0 text-amber-300"/><div className="min-w-0 flex-1"><span className="block break-words font-medium">{p.name}</span><span className="block text-sm text-zinc-400">{p.organization_id?'Organización':'Personal'} · {new Date(p.updated_at).toLocaleDateString('es-CL',{timeZone:'America/Santiago'})}</span></div><span className="text-sm font-medium text-amber-300">Recuperar</span><ArrowRight size={17}/></Link></li>)}
     </ul>}
   </section>
   <section aria-labelledby="actions"><h2 id="actions" className="text-2xl font-semibold">Herramientas y servicios</h2><div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
    {cards.map(({title,desc,href,icon:Icon})=><Link key={title} href={href} prefetch={false} className="flex min-h-32 flex-col gap-3 rounded-xl border border-zinc-800 bg-[#111315] p-5 hover:border-amber-400 focus-visible:outline-2 focus-visible:outline-amber-400"><Icon size={23} className="text-amber-400"/><h3 className="font-bold">{title}</h3><p className="text-sm leading-relaxed text-zinc-300">{desc}</p></Link>)}
    {!staffError&&staff===true&&<Link href={ROUTES.manage} prefetch={false} className="flex min-h-32 flex-col gap-3 rounded-xl border border-amber-400/60 bg-[#17170f] p-5 hover:border-amber-300 focus-visible:outline-2 focus-visible:outline-amber-400"><ShieldCheck size={23} className="text-amber-400"/><h3 className="font-bold">Bandeja de atención AMA</h3><p className="text-sm leading-relaxed text-zinc-300">Revisa y responde las solicitudes recibidas.</p></Link>}
   </div></section>
 </section>
}
