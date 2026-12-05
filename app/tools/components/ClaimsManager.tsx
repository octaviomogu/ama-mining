'use client'

import { useState } from 'react'
import { Grid3X3 } from 'lucide-react'

import {
  generateClaimGrid,
} from '../lib/claims-engine'

import type {
  ClaimGridResult,
} from '../lib/claims-engine'

import {
  evaluateConcession,
} from '../lib/regulatory-engine'

type Props = {
  onApply: (result: ClaimGridResult) => void
}

const INITIAL = {
  name: 'GRUPO DEMO',
  originEast: '450000',
  originNorth: '4200000',
  width: '500',
  height: '200',
  columns: '4',
  rows: '5',
  startNumber: '1',
}

type Field = keyof typeof INITIAL

const FIELDS: {
  key: Field
  label: string
}[] = [
  { key: 'name', label: 'Nombre del grupo' },
  { key: 'originEast', label: 'Este UTM de origen' },
  { key: 'originNorth', label: 'Norte UTM de origen' },
  { key: 'width', label: 'Dimension Este-Oeste (m)' },
  { key: 'height', label: 'Dimension Norte-Sur (m)' },
  { key: 'columns', label: 'Columnas' },
  { key: 'rows', label: 'Filas' },
  { key: 'startNumber', label: 'Numeracion inicial' },
]

export default function ClaimsManager({
  onApply,
}: Props) {

  const [form, setForm] = useState(INITIAL)

  const [expanded, setExpanded] =
    useState(true)

  const [preview, setPreview] =
    useState<ClaimGridResult | null>(null)

  const [error, setError] =
    useState('')

  function updateField(
    key: Field,
    value: string
  ) {
    setForm(previous => ({
      ...previous,
      [key]: value,
    }))

    setPreview(null)
    setError('')
  }

  function generate() {
    setError('')
    setPreview(null)

    try {

      for (const field of FIELDS) {
        if (!form[field.key].trim()) {
          throw new Error(
            `Complete: ${field.label}`
          )
        }
      }

      const result = generateClaimGrid({
        name: form.name,
        originEast: Number(form.originEast),
        originNorth: Number(form.originNorth),
        width: Number(form.width),
        height: Number(form.height),
        columns: Number(form.columns),
        rows: Number(form.rows),
        startNumber: Number(form.startNumber),
      })

      setPreview(result)

    } catch (exception) {

      setError(
        exception instanceof Error
          ? exception.message
          : 'Error al generar pertenencias.'
      )
    }
  }

  const regulatory = preview
    ? evaluateConcession(
        'exploitation-group',
        preview.perimeter,
        preview.claims
      )
    : null

  const totalWidth =
    preview
      ? preview.perimeter[1].east -
        preview.perimeter[0].east
      : 1

  const totalHeight =
    preview
      ? preview.perimeter[0].north -
        preview.perimeter[3].north
      : 1

  const scale = Math.min(
    780 / totalWidth,
    420 / totalHeight
  )

  const offsetX =
    (900 - totalWidth * scale) / 2

  const offsetY =
    (540 - totalHeight * scale) / 2

  function project(
    east: number,
    north: number
  ) {
    if (!preview) return { x: 0, y: 0 }

    return {
      x: offsetX +
        (east - preview.perimeter[0].east) * scale,

      y: offsetY +
        (preview.perimeter[0].north - north) * scale,
    }
  }

  return (

    <section className="my-6 rounded-2xl border border-[#D4A017]/40 bg-[#121212] p-5">

      <div className="flex items-center justify-between gap-4">

        <div className="flex items-center gap-4">

          <Grid3X3
            size={36}
            className="text-[#D4A017]"
          />

          <div>

            <p className="text-xs tracking-[3px] text-[#D4A017]">
              AMA / CLAIMS ENGINE
            </p>

            <h2 className="mt-2 text-2xl font-black">
              Claims Manager
            </h2>

            <p className="text-sm text-zinc-400">
              Generador rectangular de pertenencias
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

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">

            {FIELDS.map(field => (

              <label
                key={field.key}
                className="block space-y-2"
              >

                <span className="text-sm font-medium">
                  {field.label}
                </span>

                <input
                  type={
                    field.key === 'name'
                      ? 'text'
                      : 'number'
                  }
                  step="any"
                  value={form[field.key]}
                  onChange={event =>
                    updateField(
                      field.key,
                      event.target.value
                    )
                  }
                  className="w-full rounded-lg border border-zinc-700 bg-black p-3 text-white"
                />

              </label>

            ))}

          </div>

          <p className="text-xs text-zinc-400">
            El origen corresponde al vertice norponiente.
            Numeracion de norte a sur por columnas.
            Las coordenadas deben corresponder al datum
            y huso del proyecto.
          </p>

          <button
            type="button"
            onClick={generate}
            className="w-full rounded-xl bg-[#D4A017] p-3 font-bold text-black"
          >
            Generar vista previa
          </button>

          {error && (
            <p className="rounded-lg border border-red-900 p-3 text-red-400">
              {error}
            </p>
          )}

          {preview && regulatory && (

            <>

              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">

                {[
                  ['Pertenencias', preview.count],
                  ['Cabida individual', `${preview.individualHectares} ha`],
                  ['Cabida total', `${preview.totalHectares} ha`],
                  ['Perimetro exterior', `${2 * (totalWidth + totalHeight)} m`],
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

              <div className="overflow-hidden rounded-xl border border-zinc-700 bg-[#0B111A]">

                <svg
                  viewBox="0 0 900 540"
                  className="w-full"
                >

                  <defs>
                    <pattern
                      id="claims-grid"
                      width="30"
                      height="30"
                      patternUnits="userSpaceOnUse"
                    >
                      <path
                        d="M 30 0 L 0 0 0 30"
                        fill="none"
                        stroke="#263849"
                        strokeWidth="0.5"
                      />
                    </pattern>
                  </defs>

                  <rect
                    width="900"
                    height="540"
                    fill="url(#claims-grid)"
                  />

                  {preview.claims.map(claim => {

                    const nw = project(
                      claim.vertices[0].east,
                      claim.vertices[0].north
                    )

                    const se = project(
                      claim.vertices[2].east,
                      claim.vertices[2].north
                    )

                    const width = se.x - nw.x
                    const height = se.y - nw.y

                    return (

                      <g key={claim.id}>

                        <rect
                          x={nw.x}
                          y={nw.y}
                          width={width}
                          height={height}
                          fill="#D4A017"
                          fillOpacity="0.08"
                          stroke="#D4A017"
                          strokeWidth="0.8"
                        />

                        <title>{claim.name}</title>

                        {width > 20 && height > 16 && (
                          <text
                            x={nw.x + width / 2}
                            y={nw.y + height / 2}
                            fill="white"
                            textAnchor="middle"
                            dominantBaseline="middle"
                            fontSize={
                              Math.min(
                                13,
                                width / 3,
                                height / 2
                              )
                            }
                          >
                            {claim.name.split(' ').pop()}
                          </text>
                        )}

                      </g>

                    )
                  })}

                  <rect
                    x={offsetX}
                    y={offsetY}
                    width={totalWidth * scale}
                    height={totalHeight * scale}
                    fill="none"
                    stroke="#D4A017"
                    strokeWidth="2.5"
                  />

                  <path
                    d="M850 70 V20 L840 36 M850 20 L860 36"
                    stroke="white"
                    fill="none"
                    strokeWidth="2"
                  />

                  <text
                    x="825"
                    y="20"
                    fill="white"
                    fontSize="12"
                  >
                    N UTM
                  </text>

                  <text
                    x="450"
                    y="520"
                    textAnchor="middle"
                    fill="#D4A017"
                    fontSize="14"
                  >
                    {totalWidth} m x {totalHeight} m
                  </text>

                </svg>

              </div>

              <div className="rounded-xl border border-zinc-700 p-4">

                <h3 className="font-bold">
                  Evaluacion dimensional preliminar
                </h3>

                <div className="mt-3 grid grid-cols-3 gap-3">

                  <p className="text-green-400">
                    Conformes: {regulatory.summary.passed}
                  </p>

                  <p className="text-red-400">
                    Observados: {regulatory.summary.failed}
                  </p>

                  <p className="text-amber-400">
                    Pendientes: {regulatory.summary.pending}
                  </p>

                </div>

                <p className="mt-3 text-xs text-zinc-400">
                  Las reglas juridicas requieren revision.
                  La cobertura y topologia general aun
                  no cuentan con validacion independiente.
                </p>

              </div>

              <div className="max-h-80 overflow-auto rounded-xl border border-zinc-700">

                <table className="w-full text-sm">

                  <thead className="sticky top-0 bg-zinc-900 text-left">

                    <tr>
                      <th className="p-3">Pertenencia</th>
                      <th className="p-3">Vertice</th>
                      <th className="p-3">Este UTM</th>
                      <th className="p-3">Norte UTM</th>
                    </tr>

                  </thead>

                  <tbody>

                    {preview.claims.flatMap(claim =>
                      claim.vertices.map((point, index) => (

                        <tr
                          key={`${claim.id}-${index}`}
                          className="border-t border-zinc-800"
                        >

                          <td className="p-3">
                            {claim.name}
                          </td>

                          <td className="p-3">
                            {point.name}
                          </td>

                          <td className="p-3">
                            {point.east.toFixed(3)}
                          </td>

                          <td className="p-3">
                            {point.north.toFixed(3)}
                          </td>

                        </tr>

                      ))
                    )}

                  </tbody>

                </table>

              </div>

              <button
                type="button"
                disabled={regulatory.status === 'fail'}
                onClick={() => onApply(preview)}
                className="w-full rounded-xl bg-[#D4A017] p-3 font-bold text-black disabled:cursor-not-allowed disabled:opacity-40"
              >
                Incorporar grupo al proyecto
              </button>

              <p className="text-xs text-zinc-400">
                Vista previa tecnica. No constituye
                plano oficial de mensura.
              </p>

            </>

          )}

        </div>

      )}

    </section>

  )
}