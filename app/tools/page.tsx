import Link from 'next/link'
import { publicMetadata } from '../corporate/seo'
import { ArrowRight, Calculator, DraftingCompass, Globe2, Layers, MapPin, ShieldCheck, FileCheck, FilePlus } from 'lucide-react'
import { ROUTES, TOOL_SECTIONS, type ToolIcon } from '../ama/experience/navigation'

export const metadata=publicMetadata('/tools','Herramientas técnicas de AMA Mining Studio','Herramientas de ingeniería, coordenadas, planos y gestión minera, organizadas por tarea.')
const icons = {project:FilePlus,plan:FileCheck,cad:DraftingCompass,layers:Layers,pin:MapPin,globe:Globe2,map:Globe2,calculator:Calculator} satisfies Record<ToolIcon,typeof FilePlus>

export default function ToolsPage(){
 return <main className="mx-auto max-w-7xl px-4 py-9 sm:px-7 sm:py-12">
  <header className="flex flex-wrap items-end justify-between gap-4"><div><h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Herramientas técnicas</h1><p className="mt-3 max-w-2xl text-lg leading-relaxed text-zinc-300">Encuentra la herramienta adecuada según tu tarea. No necesitas abrir un proyecto para convertir coordenadas o calcular patentes.</p></div><Link href={ROUTES.workspace} prefetch={false} className="rounded-lg border border-amber-400 px-5 py-3 font-semibold text-amber-300 hover:bg-amber-400/10">Mi espacio de trabajo</Link></header>
  <nav aria-label="Categorías de herramientas" className="mt-7 flex flex-wrap gap-2">
   {TOOL_SECTIONS.map((section,i)=><a key={section.title} href={'#tool-group-'+i} className="rounded-xl border border-zinc-700 px-4 py-3 text-sm font-medium text-zinc-200 hover:border-amber-400 focus-visible:outline-2 focus-visible:outline-amber-400">{section.title}</a>)}
  </nav>
  <div className="mt-9 space-y-10">
   {TOOL_SECTIONS.map((section,i)=><section key={section.title} id={'tool-group-'+i} className="scroll-mt-36" aria-labelledby={'title-group-'+i}>
    <h2 id={'title-group-'+i} className="text-2xl font-semibold">{section.title}</h2><p className="mt-1 leading-relaxed text-zinc-400">{section.intro}</p>
    <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{section.tools.map(tool=>{const Icon=icons[tool.icon];return <Link href={tool.href} key={tool.href} prefetch={false} className="flex min-h-36 items-start gap-4 rounded-2xl border border-zinc-800 bg-[#111315] p-5 hover:border-amber-400 focus-visible:outline-2 focus-visible:outline-amber-400">
     <Icon size={27} className="mt-1 shrink-0 text-amber-400"/><div className="flex-1"><h3 className="text-lg font-bold">{tool.title}</h3><p className="mt-2 text-sm leading-relaxed text-zinc-300">{tool.description}</p><span className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-amber-300">Abrir herramienta <ArrowRight size={15}/></span></div>
     </Link>})}</div>
   </section>)}
  </div>
  <section className="mt-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-[#111315] p-5"><div><h2 className="font-semibold">¿Necesitas apoyo profesional?</h2><p className="mt-1 text-sm text-zinc-300">Solicita asistencia técnica o legal a AMA.</p></div><Link href={ROUTES.services} prefetch={false} className="rounded-xl bg-amber-400 px-5 py-3 font-bold text-black hover:bg-amber-300">Solicitar servicio</Link></section>
  <p className="mt-7 flex items-start gap-3 text-sm leading-relaxed text-zinc-400"><ShieldCheck size={22} className="shrink-0 text-amber-400"/>Los resultados son referenciales y requieren revisión profesional para usos oficiales.</p>
 </main>
}
