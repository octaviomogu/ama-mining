import Link from 'next/link'
import Image from 'next/image'
import { publicMetadata } from '../corporate/seo'
import { ArrowRight, FileCheck, Globe2, Layers, ShieldCheck } from 'lucide-react'
import { ROUTES } from './experience/navigation'

export const metadata=publicMetadata('/ama','AMA Mining Studio: software para ingeniería minera','Crea proyectos mineros, consulta el catastro, estudia el terreno y prepara documentación técnica con AMA Mining Studio.')

const features = [
  {title:'AMA Water · Chile',description:'Solicita una evaluación hídrica y sigue tu caso con el equipo profesional.',href:'/agua',icon:Globe2},
  {title:'Diseña tu proyecto',description:'Parte desde coordenadas, documentos o archivos geoespaciales y prepara planos y capas.',href:ROUTES.project,icon:FileCheck},
  {title:'Consulta el territorio',description:'Busca concesiones y revisa su contexto catastral. Analiza superposiciones desde tu proyecto.',href:ROUTES.cadastre,icon:Globe2},
  {title:'Estudia el terreno',description:'Visualiza elevaciones, pendientes, perfiles y relieve 3D desde tu proyecto generado.',href:ROUTES.project,icon:Layers},
  {title:'Solicita asistencia profesional',description:'Contacta al equipo AMA para trabajos técnicos o legales y sigue la respuesta.',href:ROUTES.services,icon:ShieldCheck},
] as const

export default function StudioLanding(){
 return <div className="space-y-12 sm:space-y-16">
  <section className="ama-keep-dark relative isolate overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-900">
    <Image src="/images/mining-about.png" alt="" fill sizes="(max-width: 1280px) 100vw, 1280px" className="object-cover object-center opacity-75" preload />
    <div className="absolute inset-0 bg-gradient-to-r from-black via-black/85 to-black/45" />
    <div className="relative max-w-3xl px-6 py-14 sm:px-12 sm:py-20 lg:px-16 lg:py-24">
      <p className="mb-5 text-sm font-semibold tracking-[.13em] text-amber-300">AMA MINING STUDIO</p>
      <h1 className="text-4xl font-extrabold leading-tight tracking-tight sm:text-6xl lg:text-7xl">La ingeniería minera,<br className="hidden sm:block"/> <span className="text-amber-400">simplificada.</span></h1>
      <p className="mt-6 max-w-2xl text-lg leading-relaxed text-zinc-100 sm:text-xl">Crea tu proyecto minero, estudia el territorio y prepara documentación técnica desde un solo lugar.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href={ROUTES.workspace} prefetch={false} className="inline-flex min-h-14 items-center gap-3 rounded-xl bg-amber-400 px-6 py-3 font-bold text-black hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">Ingresar a Studio <ArrowRight size={20}/></Link>
        <Link href={ROUTES.tools} prefetch={false} className="inline-flex min-h-14 items-center rounded-xl border border-zinc-300 bg-black/50 px-6 py-3 font-semibold hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-amber-400">Explorar herramientas</Link>
      </div>
      <p className="mt-5 text-sm text-zinc-200">Consulta herramientas públicas sin cuenta. Inicia sesión para usar tu espacio privado y los servicios profesionales.</p>
    </div>
  </section>
  <section aria-labelledby="workflows">
    <h2 id="workflows" className="text-2xl font-bold tracking-tight sm:text-3xl">¿Qué necesitas hacer?</h2>
    <div className="mt-6 grid gap-4 sm:grid-cols-2">
      {features.map(({title,description,href,icon:Icon})=><Link key={title} href={href} prefetch={false} className="group flex flex-col items-start gap-4 rounded-2xl border border-zinc-800 bg-[#111315] p-6 hover:border-amber-400 focus-visible:outline-2 focus-visible:outline-amber-400">
        <Icon size={28} className="text-amber-400" aria-hidden="true"/>
        <h3 className="text-xl font-bold">{title}</h3><p className="flex-1 leading-relaxed text-zinc-300">{description}</p>
        <span className="inline-flex items-center gap-2 font-semibold text-amber-300">Abrir <ArrowRight size={17}/></span>
      </Link>)}
    </div>
  </section>
  <div className="rounded-2xl border border-zinc-800 p-5 text-sm leading-relaxed text-zinc-300">
    <ShieldCheck size={20} className="mb-2 text-amber-400"/>
    Los resultados cartográficos, topográficos y las transformaciones deben revisarse antes de emplearse con fines oficiales. Entorno de validación: utiliza datos de prueba.
  </div>
  <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800 pb-6 pt-5 text-sm text-zinc-300">
    <span>Andes Mining Advisory · AMA Technology</span>
    <Link className="text-amber-300 underline underline-offset-4" href={ROUTES.corporate}>Web corporativa AMA Mining</Link>
  </footer>
 </div>
}
