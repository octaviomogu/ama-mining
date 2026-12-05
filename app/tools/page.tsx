import Link from 'next/link'
import type { Metadata } from 'next'
import {
  ArrowRight,
  Calculator,
  DraftingCompass,
  Globe2,
  Layers,
  MapPin,
  ShieldCheck,
  FileCheck,
} from 'lucide-react'

export const metadata: Metadata = {
  title: 'Mining Studio',
  description: 'Plataforma de ingenieria, geomatica y gestion minera de AMA.',
}

const geoTools = [
  {
    title: 'Conversión UTM',
    description: 'Coordenadas geográficas y proyectadas.',
    href: '/tools/geo-tools?tab=coords',
    icon: MapPin,
  },
  {
    title: 'Transformación de datum',
    description: 'WGS84, PSAD56 y SAD69.',
    href: '/tools/geo-tools?tab=datum',
    icon: Globe2,
  },
  {
    title: 'SHP a Mensura',
    description: 'Vértices, superficies y perímetros.',
    href: '/tools/geo-tools?tab=mensura',
    icon: Layers,
  },
]

export default function ToolsPage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-[#050505] text-white">

      <div className="pointer-events-none absolute top-0 right-0 w-[500px] h-[500px] rounded-full bg-[#D4A017]/10 blur-[150px]" />

      <div className="relative max-w-7xl mx-auto px-5 md:px-10 py-12 md:py-20">

        <div className="mb-14">
          <div className="text-[#D4A017] text-xs font-bold tracking-[4px] uppercase mb-5">
            Project Atlas / Digital Solutions
          </div>

          <h1 className="text-5xl md:text-8xl font-black tracking-tight mb-6">
            Mining <span className="text-[#D4A017]">Studio.</span>
          </h1>

          <p className="text-zinc-400 text-lg md:text-xl leading-relaxed max-w-3xl">
            Ingeniería, geomática y gestión minera en un solo lugar.
            Tecnología especializada para profesionales y empresas de la industria minera.
          </p>
        </div>

        <div className="flex items-center gap-3 mb-6">
          <div className="w-8 h-px bg-[#D4A017]" />
          <h2 className="text-sm uppercase tracking-[3px] text-zinc-400 font-semibold">
            Herramientas profesionales
          </h2>
        </div>

        <div className="grid md:grid-cols-2 gap-6 mb-10">

          <Link
            href="/tools/mori-cad"
            className="group rounded-[28px] border border-zinc-800 hover:border-[#D4A017] bg-gradient-to-br from-[#191919] to-[#101010] p-8 md:p-10 transition-all hover:-translate-y-1"
          >
            <div className="flex justify-between items-start mb-8">
              <div className="bg-[#D4A017]/10 rounded-2xl p-4">
                <DraftingCompass size={36} className="text-[#D4A017]" />
              </div>
              <span className="text-xs text-zinc-400 border border-zinc-700 rounded-full px-3 py-1">
                Beta
              </span>
            </div>

            <div className="text-[#D4A017] text-xs tracking-[3px] mb-3">
              INGENIERÍA Y DISEÑO
            </div>

            <h2 className="text-3xl md:text-4xl font-black mb-4">
              MORI CAD
            </h2>

            <p className="text-zinc-400 leading-relaxed mb-8">
              Editor técnico 2D online. Dibujo, capas y exportación
              de geometrías para trabajos profesionales.
            </p>

            <div className="flex items-center justify-between text-[#D4A017] font-semibold">
              Abrir editor
              <ArrowRight size={20} />
            </div>
          </Link>

          <Link
            href="/tools/patentes"
            className="group rounded-[28px] border border-zinc-800 hover:border-[#D4A017] bg-gradient-to-br from-[#191919] to-[#101010] p-8 md:p-10 transition-all hover:-translate-y-1"
          >
            <div className="flex justify-between items-start mb-8">
              <div className="bg-[#D4A017]/10 rounded-2xl p-4">
                <Calculator size={36} className="text-[#D4A017]" />
              </div>
              <span className="text-xs text-zinc-400 border border-zinc-700 rounded-full px-3 py-1">
                V2.0
              </span>
            </div>

            <div className="text-[#D4A017] text-xs tracking-[3px] mb-3">
              GESTIÓN MINERA
            </div>

            <h2 className="text-3xl md:text-4xl font-black mb-4">
              Patentes y Rebajas
            </h2>

            <p className="text-zinc-400 leading-relaxed mb-8">
              Simulación financiera, diagnóstico jurídico y evaluación
              de carteras de concesiones mineras.
            </p>

            <div className="flex items-center justify-between text-[#D4A017] font-semibold">
              Abrir simulador
              <ArrowRight size={20} />
            </div>
          </Link>

        </div>

        <section className="rounded-[28px] border border-zinc-800 bg-[#121212] p-6 md:p-10 mb-10">

          <div className="flex items-center gap-5 mb-8">
            <div className="bg-[#D4A017]/10 rounded-2xl p-4">
              <Globe2 size={36} className="text-[#D4A017]" />
            </div>

            <div>
              <h2 className="text-2xl md:text-3xl font-black">
                AMA Geo Engine
              </h2>
              <p className="text-zinc-400 mt-2">
                Centro de herramientas geoespaciales.
              </p>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            {geoTools.map((tool) => {
              const Icon = tool.icon

              return (
                <Link
                  key={tool.href}
                  href={tool.href}
                  className="group bg-[#0A0A0A] rounded-2xl border border-zinc-800 hover:border-[#D4A017] p-6 transition-all"
                >
                  <Icon size={25} className="text-[#D4A017] mb-5" />
                  <h3 className="font-bold text-lg mb-2">
                    {tool.title}
                  </h3>
                  <p className="text-sm text-zinc-400 mb-5">
                    {tool.description}
                  </p>
                  <span className="flex items-center gap-2 text-sm text-[#D4A017]">
                    Abrir <ArrowRight size={15} />
                  </span>
                </Link>
              )
            })}
          </div>
        </section>

        <div className="flex items-center gap-3 mb-6">
          <div className="w-8 h-px bg-[#D4A017]" />
          <h2 className="text-sm uppercase tracking-[3px] text-zinc-400 font-semibold">
            Próximos desarrollos
          </h2>
        </div>

        <div className="grid md:grid-cols-2 gap-6 mb-12">

          <div className="rounded-[28px] border border-zinc-800 bg-[#101010] p-8">
            <Layers size={32} className="text-[#D4A017] mb-5" />
            <span className="text-xs text-zinc-500 uppercase tracking-widest">
              En desarrollo
            </span>
            <h3 className="text-2xl font-black mt-3 mb-3">
              AMA SHP Studio
            </h3>
            <p className="text-zinc-400 leading-relaxed">
              Generación, edición y validación de archivos Shapefile
              para documentación técnica minera.
            </p>
          </div>

          <Link
  href="/tools/plan-studio/polygon"
  className="group block rounded-[28px] border border-[#D4A017]/60 bg-[#121212] p-8 transition hover:border-[#D4A017] hover:bg-[#19170F]"
>
  <div className="mb-5 flex items-center justify-between">
    <svg
      width="42"
      height="42"
      viewBox="0 0 48 48"
      fill="none"
      stroke="#D4A017"
      strokeWidth="2"
    >
      <polygon points="5,8 29,8 29,18 43,18 43,40 17,40 17,28 5,28" />
      <circle cx="5" cy="8" r="3" fill="#D4A017" />
      <circle cx="43" cy="40" r="3" fill="#D4A017" />
    </svg>

    <span className="rounded-full border border-[#D4A017]/40 px-3 py-1 text-xs text-[#D4A017]">
      BETA 0.3
    </span>
  </div>

  <p className="text-xs tracking-[3px] text-[#D4A017]">
    AMA PROFESSIONAL WORKSPACE
  </p>

  <h2 className="mt-3 text-2xl font-black text-white">
    Polygon Studio
  </h2>

  <p className="mt-3 text-sm leading-relaxed text-zinc-400">
    Diseña, reconstruye, geolocaliza y exporta
    concesiones mineras desde un entorno integrado.
  </p>

  <div className="mt-5 grid grid-cols-2 gap-2 text-xs text-zinc-300">
    <span>Importación documental</span>
    <span>Geometrías complejas</span>
    <span>Cartografía y satélite</span>
    <span>Exportación Shapefile</span>
    <span>Capas de mensura</span>
    <span>Proyectos AMA</span>
  </div>

  <div className="mt-6 rounded-xl bg-[#D4A017] px-5 py-3 text-center font-bold text-black">
    Abrir Polygon Studio
  </div>
</Link>

<Link
  href="/tools/plan-studio"
  className="group block rounded-[28px] border border-zinc-800 hover:border-[#D4A017] bg-[#101010] p-8 transition-all hover:-translate-y-1"
>
  <div className="flex justify-between items-start mb-5">
    <FileCheck size={32} className="text-[#D4A017]" />
    <span className="text-xs text-[#D4A017] border border-[#D4A017]/40 rounded-full px-3 py-1">
      Beta 0.1
    </span>
  </div>

  <span className="text-xs text-[#D4A017] uppercase tracking-widest">
    Ingeniería minera
  </span>

  <h3 className="text-2xl font-black mt-3 mb-3">
    AMA Plan Studio
  </h3>

  <p className="text-zinc-400 leading-relaxed mb-6">
    Generador paramétrico de planos de exploración minera.
    Coordenadas UTM, vértices, superficies, distancias
    y azimuts. Exportación CSV y SVG.
  </p>

  <div className="flex items-center justify-between text-[#D4A017] font-semibold">
    Abrir Plan Studio
    <ArrowRight size={20} />
  </div>
</Link>

        </div>

        <div className="flex items-start gap-4 rounded-2xl border border-zinc-800 bg-[#101010] p-6">
          <ShieldCheck size={24} className="text-[#D4A017] shrink-0" />
          <p className="text-zinc-400 text-xs leading-relaxed">
            Las transformaciones geodésicas, simulaciones y antecedentes
            técnicos son referenciales. Los resultados requieren revisión
            profesional y validación normativa para usos oficiales.
          </p>
        </div>

        <footer className="mt-14 pt-8 border-t border-zinc-800 flex flex-wrap justify-between gap-5">
          <div>
            <div className="font-black text-xl tracking-[4px]">
              AMA<span className="text-[#D4A017]">.</span>
            </div>
            <p className="text-xs text-zinc-500 mt-2">
              Andes Mining Advisory © 2026
            </p>
          </div>

          <Link href="/" className="text-sm text-[#D4A017]">
            Volver a la web corporativa
          </Link>
        </footer>

      </div>
    </main>
  )
}