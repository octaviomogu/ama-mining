'use client'

import { useMemo, useState } from 'react'

import {
  generateIrregularGrid,
} from '../lib/claims-engine/irregular'

import type {
  ClaimGridResult,
} from '../lib/claims-engine'

import {
  analyzeGridTopology,
} from '../lib/topology-engine'

import type {
  GridCell,
} from '../lib/topology-engine'

import {
  evaluateConcession,
} from '../lib/regulatory-engine'

type Props = {
  onApply: (result: ClaimGridResult) => void
}

const COLUMNS = 12
const ROWS = 10

const INITIAL = {
  name: 'GRUPO ESCALONADO',
  east: '450000',
  north: '4200000',
  width: '500',
  height: '200',
  start: '1',
}

type Field = keyof typeof INITIAL

const FIELDS: {
  key: Field
  label: string
}[] = [
  { key: 'name', label: 'Nombre del grupo' },
  { key: 'east', label: 'Este UTM de origen' },
  { key: 'north', label: 'Norte UTM de origen' },
  { key: 'width', label: 'Ancho individual (m)' },
  { key: 'height', label: 'Alto individual (m)' },
  { key: 'start', label: 'Numeracion inicial' },
]

function staircase(): GridCell[] {

  const cells: GridCell[] = []

  for (let column = 0; column < 4; column++) {

    const offset = 3 - column

    for (let row = 0; row < 7; row++) {

      cells.push({
        column,
        row: row + offset,
      })
    }
  }

  return cells
}

export default function IrregularClaimsManager({
  onApply,
}: Props) {

  const [expanded, setExpanded] =
    useState(true)

  const [form, setForm] =
    useState(INITIAL)

  const [cells, setCells] =
    useState<GridCell[]>(staircase)

  const [error, setError] =
    useState('')

  const [preview, setPreview] =
    useState<ClaimGridResult | null>(null)

  const selected = useMemo(
    () => new Set(
      cells.map(
        cell => `${cell.column},${cell.row}`
      )
    ),
    [cells]
  )

  const ordered = useMemo(
    () => [...cells].sort(
      (a, b) =>
        a.column - b.column ||
        a.row - b.row
    ),
    [cells]
  )

  const numbers = useMemo(
    () => new Map(
      ordered.map((cell, index) => [
        `${cell.column},${cell.row}`,
        index + 1,
      ])
    ),
    [ordered]
  )

  const topology = useMemo(() => {

    try {

      return {
        result: analyzeGridTopology(cells),
        error: '',
      }

    } catch (exception) {

      return {
        result: null,
        error:
          exception instanceof Error
            ? exception.message
            : 'Error topologico.',
      }
    }

  }, [cells])

  const width = Number(form.width)
  const height = Number(form.height)

  const dimensionsValid =
    Number.isFinite(width) &&
    Number.isFinite(height) &&
    width > 0 &&
    height > 0

  const individualArea =
    dimensionsValid
      ? width * height / 10000
      : 0

  const perimeterLength =
    topology.result && dimensionsValid
      ? topology.result.horizontalEdges * width +
        topology.result.verticalEdges * height
      : 0

  const factor = dimensionsValid
    ? Math.min(
        840 / (COLUMNS * width),
        470 / (ROWS * height)
      )
    : 1

  const cellWidth =
    dimensionsValid ? width * factor : 60

  const cellHeight =
    dimensionsValid ? height * factor : 40

  const offsetX =
    (900 - COLUMNS * cellWidth) / 2

  const offsetY =
    (540 - ROWS * cellHeight) / 2

  function resetPreview() {
    setPreview(null)
    setError('')
  }

  function update(
    key: Field,
    value: string
  ) {

    setForm(previous => ({
      ...previous,
      [key]: value,
    }))

    resetPreview()
  }

  function toggle(
    column: number,
    row: number
  ) {

    setCells(previous => {

      const exists = previous.some(
        cell =>
          cell.column === column &&
          cell.row === row
      )

      return exists
        ? previous.filter(
            cell =>
              cell.column !== column ||
              cell.row !== row
          )
        : [...previous, { column, row }]
    })

    resetPreview()
  }

  function replaceCells(next: GridCell[]) {
    setCells(next)
    resetPreview()
  }

  function generate() {

    resetPreview()

    try {

      for (const field of FIELDS) {

        if (!form[field.key].trim()) {
          throw new Error(
            `Complete: ${field.label}`
          )
        }
      }

      const result = generateIrregularGrid({
        name: form.name,
        originEast: Number(form.east),
        originNorth: Number(form.north),
        width,
        height,
        startNumber: Number(form.start),
        cells,
      })

      setPreview(result)

    } catch (exception) {

      setError(
        exception instanceof Error
          ? exception.message
          : 'Error de generacion.'
      )
    }
  }

  const regulatory = useMemo(
    () => preview
      ? evaluateConcession(
          preview.count === 1
            ? 'exploitation-single'
            : 'exploitation-group',
          preview.perimeter,
          preview.claims
        )
      : null,
    [preview]
  )

  return (

    <section className="my-6 rounded-2xl border border-[#D4A017]/40 bg-[#121212] p-5">

      <div className="flex items-center justify-between">

        <div>

          <p className="text-xs tracking-[3px] text-[#D4A017]">
            AMA / TOPOLOGY ENGINE
          </p>

          <h2 className="mt-2 text-2xl font-black">
            Irregular Claims Studio
          </h2>

          <p className="text-sm text-zinc-400">
            Generador de grupos escalonados
          </p>

        </div>

        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          className="rounded-lg border border-zinc-700 px-4 py-2"
        >
          {expanded ? 'Ocultar' : 'Mostrar'}
        </button>

      </div>

      {expanded && (

        <div className="mt-6 space-y-5">

          <div className="grid gap-4 md:grid-cols-3">

            {FIELDS.map(field => (

              <label
                key={field.key}
                className="block space-y-2"
              >

                <span className="text-sm text-zinc-400">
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
                    update(
                      field.key,
                      event.target.value
                    )
                  }
                  className="w-full rounded-lg border border-zinc-700 bg-black p-3 text-white"
                />

              </label>

            ))}

          </div>

          <div className="flex flex-wrap gap-2">

            <button
              type="button"
              onClick={() =>
                replaceCells(staircase())
              }
              className="rounded-lg border border-[#D4A017] px-4 py-2 text-[#D4A017]"
            >
              Ejemplo escalonado
            </button>

            <button
              type="button"
              onClick={() =>
                replaceCells(
                  Array.from(
                    { length: COLUMNS * ROWS },
                    (_, index) => ({
                      column: index % COLUMNS,
                      row: Math.floor(index / COLUMNS),
                    })
                  )
                )
              }
              className="rounded-lg border border-zinc-700 px-4 py-2"
            >
              Seleccionar todas
            </button>

            <button
              type="button"
              onClick={() => replaceCells([])}
              className="rounded-lg border border-zinc-700 px-4 py-2"
            >
              Limpiar
            </button>

          </div>

          <p className="text-sm text-zinc-400">
            Seleccione las celdas para construir
            el grupo. El origen corresponde a
            la esquina norponiente de la cuadricula.
            Las coordenadas deben pertenecer al
            datum y huso del proyecto.
          </p>

          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">

            {[
              ['Pertenencias', cells.length],
              ['Cabida individual', `${individualArea.toFixed(4)} ha`],
              ['Cabida total', `${(individualArea * cells.length).toFixed(4)} ha`],
              ['Perimetro', topology.result && dimensionsValid
                ? `${perimeterLength.toFixed(2)} m`
                : '-'],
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

              {Array.from(
                { length: COLUMNS * ROWS },
                (_, index) => {

                  const column = index % COLUMNS

                  const row =
                    Math.floor(index / COLUMNS)

                  const key = `${column},${row}`

                  const active = selected.has(key)

                  const x =
                    offsetX + column * cellWidth

                  const y =
                    offsetY + row * cellHeight

                  return (

                    <g
                      key={key}
                      role="button"
                      tabIndex={0}
                      aria-label={
                        `Columna ${column + 1}, fila ${row + 1}`
                      }
                      aria-pressed={active}
                      onClick={() => toggle(column, row)}
                      onKeyDown={event => {

                        if (
                          event.key === 'Enter' ||
                          event.key === ' '
                        ) {
                          event.preventDefault()
                          toggle(column, row)
                        }
                      }}
                      className="cursor-pointer"
                    >

                      <rect
                        x={x}
                        y={y}
                        width={cellWidth}
                        height={cellHeight}
                        fill={
                          active
                            ? '#D4A017'
                            : '#172330'
                        }
                        fillOpacity={
                          active ? 0.25 : 0.6
                        }
                        stroke={
                          active
                            ? '#D4A017'
                            : '#344352'
                        }
                        strokeWidth="0.8"
                      />

                      {active &&
                        cellWidth > 18 &&
                        cellHeight > 14 && (

                        <text
                          x={x + cellWidth / 2}
                          y={y + cellHeight / 2}
                          fill="white"
                          fontSize={
                            Math.min(
                              12,
                              cellWidth / 3,
                              cellHeight / 2
                            )
                          }
                          textAnchor="middle"
                          dominantBaseline="middle"
                          pointerEvents="none"
                        >
                          {
                            Number.isSafeInteger(
                              Number(form.start)
                            ) &&
                            Number(form.start) >= 1
                              ? Number(form.start) +
                                (numbers.get(key) ?? 1) - 1
                              : '-'
                          }
                        </text>

                      )}

                    </g>

                  )
                }
              )}

              {topology.result && (

                <polygon
                  points={
                    topology.result.boundary.map(
                      point =>
                        `${offsetX + point.x * cellWidth},${offsetY + point.y * cellHeight}`
                    ).join(' ')
                  }
                  fill="none"
                  stroke="#FACC15"
                  strokeWidth="2.5"
                  pointerEvents="none"
                />

              )}

              <path
                d="M875 45 V10 L868 23 M875 10 L882 23"
                stroke="white"
                fill="none"
                pointerEvents="none"
              />

              <text
                x="835"
                y="15"
                fill="white"
                fontSize="10"
              >
                N UTM
              </text>

            </svg>

          </div>

          <div
            className={
              topology.result
                ? 'rounded-xl border border-green-900 p-4 text-green-400'
                : 'rounded-xl border border-red-900 p-4 text-red-400'
            }
          >

            {topology.result
              ? `Contorno de cuadricula valido: ${topology.result.boundary.length} vertices exteriores.`
              : topology.error}

          </div>

          <button
            type="button"
            disabled={
              !topology.result ||
              !dimensionsValid
            }
            onClick={generate}
            className="w-full rounded-xl bg-[#D4A017] p-3 font-bold text-black disabled:opacity-40"
          >
            Generar grupo minero
          </button>

          {error && (
            <p className="text-red-400">
              {error}
            </p>
          )}

          {preview && regulatory && (

            <div className="space-y-4">

              <h3 className="font-bold">
                Coordenadas del perimetro exterior
              </h3>

              <div className="max-h-80 overflow-auto rounded-xl border border-zinc-700">

                <table className="w-full text-sm">

                  <thead className="bg-zinc-900 text-left">

                    <tr>
                      <th className="p-3">Vertice</th>
                      <th className="p-3">Este UTM</th>
                      <th className="p-3">Norte UTM</th>
                    </tr>

                  </thead>

                  <tbody>

                    {preview.perimeter.map(point => (

                      <tr
                        key={point.name}
                        className="border-t border-zinc-800"
                      >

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

                    ))}

                  </tbody>

                </table>

              </div>

              <div className="rounded-xl border border-zinc-700 p-4">

                <h3 className="font-bold">
                  Evaluacion dimensional preliminar
                </h3>

                <div className="mt-3 grid grid-cols-3 gap-2">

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

              </div>

              <button
                type="button"
                disabled={regulatory.status === 'fail'}
                onClick={() => onApply(preview)}
                className="w-full rounded-xl bg-[#D4A017] p-3 font-bold text-black disabled:opacity-40"
              >
                Incorporar grupo al proyecto
              </button>

            </div>

          )}

          <p className="text-xs text-zinc-400">
            Motor experimental de cuadricula uniforme.
            No constituye certificacion legal ni
            aprobacion oficial de mensura.
          </p>

        </div>

      )}

    </section>
  )
}