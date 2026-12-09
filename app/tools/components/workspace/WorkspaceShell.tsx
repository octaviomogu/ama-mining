'use client'

import { useState } from 'react'
import type { ReactNode } from 'react'

import {
  FolderOpen,
  Pentagon,
  Grid3X3,
  Layers,
  Scale,
  ShieldCheck,
  Map,
  FileText,
  Download,
} from 'lucide-react'

export type WorkspaceTab =
  | 'project'
  | 'geometry'
  | 'claims'
  | 'layers'
  | 'regulatory'
  | 'integrity'
  | 'map'
  | 'cad'
  | 'plans'
  | 'export'

const NAVIGATION = [
  {
    id: 'project',
    label: 'Proyecto',
    icon: FolderOpen,
  },
  {
    id: 'geometry',
    label: 'Geometría',
    icon: Pentagon,
  },
  {
    id: 'claims',
    label: 'Pertenencias',
    icon: Grid3X3,
  },
  {
    id: 'layers',
    label: 'Capas',
    icon: Layers,
  },
  {
    id: 'regulatory',
    label: 'Normativa',
    icon: Scale,
  },
  {
    id: 'integrity',
    label: 'Integridad',
    icon: ShieldCheck,
  },
  {
    id: 'map',
    label: 'Mapa',
    icon: Map,
  },
  {
    id: 'cad',
    label: 'MORI CAD',
    icon: Pentagon,
  },
  {
    id: 'plans',
    label: 'Planos PDF',
    icon: FileText,
  },
  {
    id: 'export',
    label: 'Descargar archivos',
    icon: Download,
  },
] as const

type Props = {
  name: string
  datum: string
  zone: string
  hectares: number | null
  perimeter: number | null
  vertices: number
  claims: number
  valid: boolean
  panels: Record<WorkspaceTab, ReactNode>
  active: WorkspaceTab
  onActiveChange: (tab: WorkspaceTab) => void
  generation: ReactNode
  generated: boolean
}

function format(value: number | null) {
  if (value === null) return '--'

  return value.toLocaleString('es-CL', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

export default function WorkspaceShell({
  name,
  datum,
  zone,
  hectares,
  perimeter,
  vertices,
  claims,
  valid,
  panels,
  active,
  onActiveChange,
  generation,
  generated,
}: Props) {

  const [resultTab, setResultTab] = useState<WorkspaceTab>('map')
  const preparation = NAVIGATION.slice(0, 4)
  const results = NAVIGATION.slice(4)

  function navigation(items: readonly (typeof NAVIGATION)[number][], selected: WorkspaceTab, select: (tab: WorkspaceTab) => void) {
    return <nav className="flex flex-wrap gap-2" aria-label="Módulos del proyecto">
      {items.map(item => <button key={item.id} type="button" aria-pressed={selected === item.id} onClick={() => select(item.id)} className={'flex min-h-12 items-center gap-2 rounded-lg border px-4 py-3 text-base font-medium focus-visible:outline-2 focus-visible:outline-[#D4A017] ' + (selected === item.id ? 'border-[#D4A017] bg-[#D4A017]/10 text-[#D4A017]' : 'border-zinc-700 text-zinc-200 hover:border-[#D4A017]')}><item.icon size={20}/>{item.label}</button>)}
    </nav>
  }

  return (

    <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-[#080808]">

      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 bg-[#101010] px-5 py-4">

        <div>

          <p className="text-[10px] font-bold tracking-[3px] text-[#D4A017]">
            AMA MINING STUDIO / V0.5
          </p>

          <h2 className="mt-1 text-xl font-bold">
            Professional Workspace
          </h2>

        </div>

        <div className="text-right">

          <p className="font-semibold text-[#D4A017]">
            {name || 'Sin nombre'}
          </p>

          <p className="text-xs text-zinc-400">
            {datum} / UTM {zone}
          </p>

        </div>

      </div>

      <section id="ama-preparation" className="scroll-mt-24 space-y-5 p-4 md:p-6">
        <p className="font-bold text-[#D4A017]">PASO 2</p>
        <h2 className="text-2xl font-bold">Prepare y revise su proyecto</h2>
        {navigation(preparation, active, onActiveChange)}
        {preparation.map(item => <section key={item.id} hidden={active !== item.id} className={active === item.id ? 'min-w-0 space-y-4' : 'hidden'}>{panels[item.id]}</section>)}
        <p className="text-base text-zinc-300">{valid ? 'Geometría válida. Revise el nombre, tipo y sistema de coordenadas antes de generar.' : 'Ingrese o importe los vértices para continuar.'}</p>
      </section>
      <section className="border-t border-zinc-800 p-4 md:p-6">
        <p className="font-bold text-[#D4A017]">PASO 3</p>
        <h2 className="mb-3 mt-2 text-2xl font-bold">Genere su proyecto integral</h2>
        {generation}
      </section>
      <section id="ama-results" className="scroll-mt-24 space-y-5 border-t border-zinc-800 p-4 md:p-6">
        <p className="font-bold text-[#D4A017]">PASO 4</p>
        <h2 className="text-2xl font-bold">Resultados y documentos</h2>
        {!generated && <p className="text-base text-zinc-300">Genere o actualice el proyecto para obtener sus resultados. Puede revisar la normativa preliminar antes de generar.</p>}
        {navigation(results, resultTab, setResultTab)}
        {results.map(item => <section key={item.id} hidden={resultTab !== item.id} className={resultTab === item.id ? 'min-w-0 space-y-4' : 'hidden'}>{panels[item.id]}</section>)}
      </section>

      <footer className="grid grid-cols-2 gap-3 border-t border-zinc-800 bg-[#101010] px-5 py-4 text-xs sm:grid-cols-4">

        {[
          ['Superficie', format(hectares) + ' ha'],
          ['Perimetro', format(perimeter) + ' m'],
          ['Vertices', String(vertices)],
          ['Pertenencias', String(claims)],
        ].map(([label, value]) => (

          <div key={label}>

            <p className="text-zinc-500">
              {label}
            </p>

            <p className="mt-1 font-bold text-[#D4A017]">
              {value}
            </p>

          </div>

        ))}

      </footer>

    </div>

  )
}
