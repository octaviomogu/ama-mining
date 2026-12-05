'use client'

import { useMemo, useState } from 'react'

import {
  Scale,
  CheckCircle,
  XCircle,
  Clock,
} from 'lucide-react'

import {
  evaluateConcession,
} from '../lib/regulatory-engine'

import type {
  ConcessionMode,
} from '../lib/regulatory-engine'

import type {
  UTMPoint,
} from '../lib/geo-engine/geometry'

type Props = {
  vertices: UTMPoint[]
  claims?: {
    id: string
    name: string
    vertices: UTMPoint[]
  }[]
  mode: ConcessionMode
  onModeChange: (mode: ConcessionMode) => void
}

const MODES: {
  value: ConcessionMode
  label: string
}[] = [
  {
    value: 'unknown',
    label: 'Sin clasificar',
  },
  {
    value: 'exploration',
    label: 'Concesion de exploracion',
  },
  {
    value: 'exploitation-single',
    label: 'Pertenencia individual',
  },
  {
    value: 'exploitation-group',
    label: 'Grupo de pertenencias',
  },
]

const STATUS = {
  pass: {
    label: 'Conforme',
    color: 'text-green-400',
    Icon: CheckCircle,
  },
  fail: {
    label: 'Observado',
    color: 'text-red-400',
    Icon: XCircle,
  },
  pending: {
    label: 'Pendiente',
    color: 'text-amber-400',
    Icon: Clock,
  },
}

const formatNumber = (
  value: number | null,
  decimals = 2
) => value === null
  ? '-'
  : value.toLocaleString('es-CL', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })

export default function RegulatoryPanel({
  vertices,
  claims = [],
  mode,
  onModeChange,
}: Props) {

  const [expanded, setExpanded] =
    useState(true)

  const report = useMemo(
    () => evaluateConcession(
      mode,
      vertices,
      claims
    ),
    [mode, vertices, claims]
  )

  return (
    <section className="my-6 rounded-2xl border border-[#D4A017]/40 bg-[#121212] p-5">

      <div className="flex flex-wrap items-center justify-between gap-4">

        <div className="flex items-center gap-4">

          <Scale
            size={36}
            className="text-[#D4A017]"
          />

          <div>

            <p className="text-xs tracking-[3px] text-[#D4A017]">
              AMA / LEGAL INTELLIGENCE
            </p>

            <h2 className="mt-2 text-2xl font-black">
              Regulatory Intelligence
            </h2>

            <p className="text-sm text-zinc-400">
              Evaluacion dimensional minera
            </p>

          </div>

        </div>

        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          className="rounded-lg border border-zinc-700 px-4 py-2 text-sm"
        >
          {expanded ? 'Ocultar' : 'Mostrar'}
        </button>

      </div>

      {expanded && (
        <div className="mt-6 space-y-5">

          <label className="block space-y-2">

            <span className="text-sm font-bold">
              Tipo de concesion
            </span>

            <select
              value={mode}
              onChange={event =>
                onModeChange(
                  event.target.value as ConcessionMode
                )
              }
              className="w-full rounded-lg border border-zinc-700 bg-black p-3 text-white"
            >

              {MODES.map(item => (
                <option
                  key={item.value}
                  value={item.value}
                >
                  {item.label}
                </option>
              ))}

            </select>

          </label>

          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">

            {[
              [
                'Superficie',
                `${formatNumber(report.hectares, 4)} ha`,
              ],
              [
                'Perimetro',
                `${formatNumber(report.perimeter)} m`,
              ],
              [
                'Vertices',
                vertices.length,
              ],
              [
                'Pertenencias',
                claims.length,
              ],
            ].map(([label, value]) => (

              <div
                key={label}
                className="rounded-xl border border-zinc-800 bg-black p-4"
              >

                <p className="text-xs text-zinc-400">
                  {label}
                </p>

                <p className="mt-2 text-xl font-bold text-[#D4A017]">
                  {value}
                </p>

              </div>

            ))}

          </div>

          <div className="grid grid-cols-3 gap-3">

            <div className="rounded-lg border border-green-900 p-3">

              <p className="text-xs text-zinc-400">
                Conformes
              </p>

              <p className="text-2xl font-bold text-green-400">
                {report.summary.passed}
              </p>

            </div>

            <div className="rounded-lg border border-red-900 p-3">

              <p className="text-xs text-zinc-400">
                Observados
              </p>

              <p className="text-2xl font-bold text-red-400">
                {report.summary.failed}
              </p>

            </div>

            <div className="rounded-lg border border-amber-900 p-3">

              <p className="text-xs text-zinc-400">
                Pendientes
              </p>

              <p className="text-2xl font-bold text-amber-400">
                {report.summary.pending}
              </p>

            </div>

          </div>

          <div className="max-h-[500px] space-y-2 overflow-auto">

            {report.checks.map((check, index) => {

              const state = STATUS[check.status]

              const Icon = state.Icon

              return (

                <div
                  key={`${check.code}-${index}`}
                  className="rounded-lg border border-zinc-800 bg-black p-4"
                >

                  <div className="flex items-center gap-3">

                    <Icon
                      size={20}
                      className={state.color}
                    />

                    <strong className="flex-1 text-sm">
                      {check.title}
                    </strong>

                    <span className={`text-xs ${state.color}`}>
                      {state.label}
                    </span>

                  </div>

                  <p className="mt-2 text-sm text-zinc-400">
                    {check.message}
                  </p>

                  <p className="mt-2 text-xs text-zinc-500">
                    {check.legalReference}
                  </p>

                </div>

              )
            })}

          </div>

          <div className="rounded-xl border border-zinc-700 bg-black p-4">

            <p className={`font-bold ${STATUS[report.status].color}`}>

              {report.status === 'pass'
                ? 'Conforme en los controles evaluados'
                : report.status === 'fail'
                  ? 'Se detectaron observaciones'
                  : 'Evaluacion parcial o pendiente'}

            </p>

            <p className="mt-2 text-xs leading-relaxed text-zinc-400">

              Evaluacion dimensional preliminar.
              No constituye certificacion legal,
              aprobacion de mensura ni validacion
              oficial de SERNAGEOMIN.

              Las coordenadas originales no son
              modificadas por este motor.

            </p>

            <p className="mt-3 text-xs text-zinc-500">
              Ruleset: {report.ruleset}
            </p>

          </div>

        </div>
      )}

    </section>
  )
}