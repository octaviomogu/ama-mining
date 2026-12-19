'use client'

import { useState, useRef, useLayoutEffect } from 'react'

import type { GeneratedProject } from '../../lib/ama-core'
import { isDesignerProject } from '../../lib/claim-designer/design'

import {
  preparePlan,
  createProfessionalPDF,
} from '../../lib/plan-engine/professional-plan'

import type {
  PlanOptions,
} from '../../lib/plan-engine/professional-plan'

import {
  STANDARD_SCALES,
} from '../../lib/plan-engine/scale'

type Props = {
  generated: GeneratedProject | null
  current: boolean
}

const field =
  'w-full rounded-lg border border-zinc-700 bg-black px-3 py-2 text-white'

function PlanSession({
  generated,
}: {
  generated: GeneratedProject
}) {
  const cartographicDraft = isDesignerProject(generated.project)
  const [options, setOptions] = useState<PlanOptions>({
    legal: generated.project.metadata.concessionType === 'exploration' ? { name: generated.project.metadata.name, region: generated.project.metadata.region, province: '', commune: generated.project.metadata.commune, place: '', date: '', registration: '', court: generated.project.metadata.court, role: generated.project.metadata.caseNumber, linked: '', confirmed: false } : undefined,
    format: 'A3',
    orientation: 'landscape',
    scale: 'auto',
    owner: generated.project.metadata.owner,
    expert: generated.project.metadata.expert,
    location: [
      generated.project.metadata.commune,
      generated.project.metadata.region,
    ].filter(Boolean).join(', '),
  })

  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const active = useRef(false)

  useLayoutEffect(() => {
    active.current = true

    return () => {
      active.current = false
    }
  }, [])

  function update<K extends keyof PlanOptions>(
    key: K,
    value: PlanOptions[K]
  ) {
    setOptions(old => ({ ...old, ...(old.legal && key !== 'legal' ? {legal:{...old.legal,confirmed:false}} : {}), [key]: value }))
    setError('')
  }

  let plan: ReturnType<typeof preparePlan> | null = null
  let planError = ''

  try {
    plan = preparePlan(generated, options)
  } catch (err) {
    planError = err instanceof Error
      ? err.message
      : 'Configuracion invalida.'
  }

  async function download() {
    if (!plan || busy) return

    setBusy(true)
    setError('')

    try {
      const doc = await createProfessionalPDF(
        generated,
        cartographicDraft && options.legal ? {...options,legal:{...options.legal,confirmed:false}} : options
      )

      if (!active.current) return

      const filename = (options.legal?.name.trim() || generated.project.metadata.name)
        .replace(/[^a-zA-Z0-9_-]+/g, '_')

      doc.save(filename + (cartographicDraft ? '_BORRADOR_AMA.pdf' : '_PLANO_AMA.pdf'))

    } catch (err) {
      if (active.current) {
        setError(
          err instanceof Error
            ? err.message
            : 'No fue posible generar el PDF.'
        )
      }
    } finally {
      if (active.current) setBusy(false)
    }
  }

  return (
    <div className="space-y-5">

      <div>
        <h2 className="text-xl font-bold text-[#D4A017]">
          Professional Plan Studio
        </h2>

        <p className="mt-2 text-sm text-zinc-400">
          PDF vectorial a escala real / Revision{' '}
          {generated.id.slice(0, 8)}
        </p>
        {cartographicDraft && <p className="mt-2 text-sm text-amber-400">Diseño cartográfico preliminar: PDF de revisión, no plano de mensura ni documento legal terminado.</p>}
      </div>

      <div className="grid gap-4 xl:grid-cols-[280px_minmax(0,1fr)]">

        <div className="space-y-4 rounded-xl border border-zinc-800 bg-[#121212] p-4">

          <fieldset disabled={busy} className="space-y-4">

            {options.legal ? <p className="text-sm">Oficio horizontal · 330 × 217 mm</p> : <>
            <label className="block text-sm">
              Formato de papel
              <select
                className={field}
                value={options.format}
                onChange={e => update(
                  'format',
                  e.target.value as PlanOptions['format']
                )}
              >
                {['A4','A3','A2','A1','A0'].map(f =>
                  <option key={f}>{f}</option>
                )}
              </select>
            </label>

            <label className="block text-sm">
              Orientacion
              <select
                className={field}
                value={options.orientation}
                onChange={e => update(
                  'orientation',
                  e.target.value as PlanOptions['orientation']
                )}
              >
                <option value="landscape">Horizontal</option>
                <option value="portrait">Vertical</option>
              </select>
            </label>

            </>}
            <label className="block text-sm">
              Escala
              <select
                className={field}
                value={options.scale}
                onChange={e => update(
                  'scale',
                  e.target.value === 'auto'
                    ? 'auto'
                    : Number(e.target.value)
                )}
              >
                <option value="auto">Automatica</option>

                {STANDARD_SCALES.map(s =>
                  <option key={s} value={s}>
                    1:{s.toLocaleString('es-CL')}
                  </option>
                )}
              </select>
            </label>

            {([
              ['owner','Titular'],
              ['expert','Profesional responsable'],
              ['location','Ubicacion'],
            ] as const).map(([key,label]) => (
              <label key={key} className="block text-sm">
                {label}
                <input
                  className={field}
                  maxLength={120}
                  value={options[key]}
                  onChange={e => update(key,e.target.value)}
                />
              </label>
            ))}

            {options.legal && <div className="space-y-3">
              {([['name','Nombre oficial'],['region','Región'],['province','Provincia'],['commune','Comuna'],['place','Lugar'],['date','Fecha pedimento'],['registration','Inscripción y registro'],['court','Juzgado'],['role','Rol']] as const).map(([key,label])=><label key={key} className="block text-sm">{label}<input className={field} value={options.legal![key]} onChange={e=>update('legal',{...options.legal!,[key]:e.target.value,confirmed:false})}/></label>)}
              <label className="block text-sm">Vértice ligado<select className={field} value={options.legal.linked} onChange={e=>update('legal',{...options.legal!,linked:e.target.value,confirmed:false})}><option value="">Seleccionar vértice según solicitud</option>{generated.project.geometry.perimeter.map((v,i)=><option key={i} value={v.name}>{v.name}</option>)}</select></label>
              {!options.legal.linked && <p className="text-sm text-amber-300">Seleccione el vértice ligado para dibujar la conexión del punto medio. Sin este dato se emitirá un borrador.</p>}
              <label className="flex gap-2"><input type="checkbox" disabled={cartographicDraft} checked={!cartographicDraft && options.legal.confirmed} onChange={e=>update('legal',{...options.legal!,confirmed:e.target.checked})}/> Confirmo los antecedentes y la ligazón según la solicitud.</label>
            </div>}
          </fieldset>

          <button
            type="button"
            disabled={!plan || busy}
            onClick={download}
            className="w-full rounded-lg bg-[#D4A017] px-4 py-3 font-bold text-black disabled:opacity-40"
          >
            {busy ? 'Generando PDF...' : cartographicDraft || (options.legal && (!options.legal.confirmed || !options.legal.linked)) ? 'DESCARGAR BORRADOR PDF' : 'DESCARGAR PLANO PDF'}
          </button>

          {(error || planError) && (
            <p className="text-sm text-red-400">
              {error || planError}
            </p>
          )}

        </div>

        <div className="min-w-0 rounded-xl border border-zinc-800 bg-zinc-900 p-4">

          {plan && (
            <>
              <div className="mb-4 flex flex-wrap gap-4 text-sm">

                <span>
                  {plan.paper.width} x {plan.paper.height} mm
                </span>

                <span className="font-bold text-[#D4A017]">
                  1:{plan.scale.toLocaleString('es-CL')}
                </span>

              </div>

              <svg
                viewBox={`0 0 ${plan.paper.width} ${plan.paper.height}`}
                className="block w-full bg-white"
              >
                <rect
                  x={5} y={5}
                  width={plan.paper.width-10}
                  height={plan.paper.height-10}
                  fill="none"
                  stroke="#222"
                  strokeWidth={0.35}
                />

                <text x={10} y={14} fontSize={4} fill="#111">
                  AMA MINING / PLANO PRELIMINAR
                </text>

                <rect
                  {...plan.frame}
                  fill="none"
                  stroke="#888"
                  strokeWidth={0.25}
                />

                {plan.project.geometry.claims.map(claim => (
                  <polygon
                    key={claim.id}
                    points={claim.vertices.map(v => {
                      const p = plan.projection.project(
                        v.east,v.north
                      )
                      return `${p.x},${p.y}`
                    }).join(' ')}
                    fill="#dceaf2"
                    fillOpacity={0.3}
                    stroke="#527c9b"
                    strokeWidth={0.25}
                  />
                ))}

                <polygon
                  points={plan.project.geometry.perimeter.map(v => {
                    const p = plan.projection.project(
                      v.east,v.north
                    )
                    return `${p.x},${p.y}`
                  }).join(' ')}
                  fill="none"
                  stroke="#111"
                  strokeWidth={0.55}
                />

                {plan.project.geometry.perimeter.map((v,i) => {
                  const p = plan.projection.project(
                    v.east,v.north
                  )

                  return (
                    <g key={i}>
                      <circle
                        cx={p.x}
                        cy={p.y}
                        r={0.65}
                        fill="#111"
                      />
                      <text
                        x={p.x+1.5}
                        y={p.y-1.5}
                        fontSize={2.5}
                        fill="#111"
                      >
                        {v.name}
                      </text>
                    </g>
                  )
                })}

                {plan.project.geometry.points.map(v => {
                  const p = plan.projection.project(
                    v.east,v.north
                  )

                  return (
                    <g key={v.id}>
                      <circle
                        cx={p.x}
                        cy={p.y}
                        r={1.2}
                        stroke="#a04c20"
                        fill="none"
                        strokeWidth={0.3}
                      />
                      <text
                        x={p.x+2}
                        y={p.y-2}
                        fontSize={2.5}
                        fill="#a04c20"
                      >
                        {v.name}
                      </text>
                    </g>
                  )
                })}

                <text
                  x={10}
                  y={plan.paper.height-52}
                  fontSize={4}
                  fontWeight="bold"
                  fill="#111"
                >
                  {plan.project.metadata.name}
                </text>

                <text
                  x={10}
                  y={plan.paper.height-40}
                  fontSize={3}
                  fill="#111"
                >
                  {generated.geometry.hectares.toFixed(2)} ha
                </text>

                <text
                  x={10}
                  y={plan.paper.height-30}
                  fontSize={3}
                  fill="#111"
                >
                  {plan.project.crs.datum} / UTM{' '}
                  {plan.project.crs.zone}
                </text>

                <text
                  x={10}
                  y={plan.paper.height-20}
                  fontSize={3}
                  fill="#111"
                >
                  Escala 1:{plan.scale}
                </text>

              </svg>

              <p className="mt-3 text-xs text-zinc-400">
                Vista geometrica simplificada.
                El PDF de exploración integra el cajetín y las coordenadas en una lámina. La vista previa es solo geométrica.
              </p>
            </>
          )}

        </div>

      </div>

      <p className="text-xs text-zinc-500">
        Documento preliminar. No constituye certificacion
        normativa ni reemplaza la revision del profesional.
        Los datos del cajetin se aplican al PDF, no modifican
        el proyecto AMA original.
      </p>

    </div>
  )
}

export default function ProfessionalPlanStudio({
  generated,
  current,
}: Props) {
  if (!generated || !current) {
    return (
      <div className="rounded-xl border border-zinc-800 p-6">
        Genere o actualice el proyecto integral para
        preparar el plano tecnico.
      </div>
    )
  }

  return (
    <PlanSession
      key={generated.id}
      generated={generated}
    />
  )
}
